begin;

create table public.quest_approval_requests (
  id uuid primary key default gen_random_uuid(),
  quest_id uuid not null references public.quests(id) on delete cascade,
  room_id uuid not null references public.rooms(id) on delete cascade,
  period_key text not null,
  xp_pending integer not null check (xp_pending >= 0),
  requested_by uuid not null references public.profiles(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'cancelled')),
  requested_at timestamptz not null default now(),
  reviewed_by uuid references public.profiles(id) on delete restrict,
  reviewed_at timestamptz,
  unique (quest_id, period_key),
  check ((status = 'pending' and reviewed_by is null and reviewed_at is null) or status <> 'pending')
);

create index quest_approval_requests_room_status_idx
on public.quest_approval_requests(room_id, status, requested_at);

alter table public.quest_approval_requests enable row level security;

create policy "quest_approval_requests_select_room_members"
on public.quest_approval_requests for select to authenticated
using (private.is_room_member(room_id));

revoke all on public.quest_approval_requests from anon;
grant select on public.quest_approval_requests to authenticated;

create or replace function private.protect_quest_identity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.room_id <> old.room_id or new.created_by <> old.created_by then
    raise exception 'Quest ownership cannot be changed' using errcode = '22023';
  end if;

  if new.quest_type <> old.quest_type and (
    exists (select 1 from public.quest_completions where quest_id = old.id)
    or exists (
      select 1 from public.quest_approval_requests
      where quest_id = old.id and status = 'pending'
    )
  ) then
    raise exception 'Quest with completion history or pending approval cannot change type' using errcode = '22023';
  end if;

  return new;
end;
$$;

create or replace function public.request_quest_completion(p_quest_id uuid)
returns table(request_id uuid, request_status text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_room_id uuid;
  v_quest_type text;
  v_period_key text;
  v_xp integer;
  v_existing public.quest_approval_requests%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select room_id, quest_type into v_room_id, v_quest_type
  from public.quests where id = p_quest_id for update;

  if v_room_id is null or not private.is_room_member(v_room_id) then
    raise exception 'Quest not found' using errcode = 'P0002';
  end if;

  v_period_key := private.quest_period_key(v_quest_type);
  v_xp := private.quest_xp(v_quest_type);

  if exists (
    select 1 from public.quest_completions
    where quest_id = p_quest_id and period_key = v_period_key
  ) then
    raise exception 'Quest already completed for this period' using errcode = '23505';
  end if;

  insert into public.quest_approval_requests (
    quest_id, room_id, period_key, xp_pending, requested_by
  ) values (
    p_quest_id, v_room_id, v_period_key, v_xp, auth.uid()
  )
  on conflict (quest_id, period_key) do update
  set requested_by = excluded.requested_by,
      xp_pending = excluded.xp_pending,
      status = 'pending',
      requested_at = now(),
      reviewed_by = null,
      reviewed_at = null
  where quest_approval_requests.status in ('rejected', 'cancelled')
  returning id, status into request_id, request_status;

  if request_id is not null then
    return next;
    return;
  end if;

  select * into v_existing from public.quest_approval_requests
  where quest_id = p_quest_id and period_key = v_period_key;

  if v_existing.status = 'pending' and v_existing.requested_by = auth.uid() then
    request_id := v_existing.id;
    request_status := v_existing.status;
    return next;
    return;
  end if;

  if v_existing.status = 'pending' then
    raise exception 'Another member already requested this quest' using errcode = '23505';
  end if;

  raise exception 'Quest already completed for this period' using errcode = '23505';
end;
$$;

create or replace function private.approve_quest_request_internal(p_request_id uuid, p_reviewer uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request public.quest_approval_requests%rowtype;
  v_total_xp integer;
begin
  select * into v_request from public.quest_approval_requests
  where id = p_request_id for update;

  if v_request.id is null or v_request.status <> 'pending' then
    raise exception 'Pending request not found' using errcode = 'P0002';
  end if;
  if v_request.requested_by = p_reviewer then
    raise exception 'Requesters cannot approve their own quest' using errcode = '42501';
  end if;
  if not private.is_room_member(v_request.room_id) then
    raise exception 'Room membership required' using errcode = '42501';
  end if;

  insert into public.quest_completions (
    quest_id, room_id, period_key, xp_awarded, completed_by
  ) values (
    v_request.quest_id, v_request.room_id, v_request.period_key,
    v_request.xp_pending, v_request.requested_by
  );

  insert into public.adventure_progress (room_id, total_xp)
  values (v_request.room_id, v_request.xp_pending)
  on conflict (room_id) do update
  set total_xp = public.adventure_progress.total_xp + excluded.total_xp,
      updated_at = now()
  returning total_xp into v_total_xp;

  update public.quest_approval_requests
  set status = 'approved', reviewed_by = p_reviewer, reviewed_at = now()
  where id = v_request.id;

  return v_total_xp;
end;
$$;

create or replace function public.approve_quest_request(p_request_id uuid)
returns table(total_xp integer)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  total_xp := private.approve_quest_request_internal(p_request_id, auth.uid());
  return next;
end;
$$;

create or replace function public.approve_all_quest_requests(p_room_id uuid)
returns table(approved_count integer, total_xp integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request_id uuid;
begin
  if auth.uid() is null or not private.is_room_member(p_room_id) then
    raise exception 'Room membership required' using errcode = '42501';
  end if;
  approved_count := 0;
  select coalesce(progress.total_xp, 0) into total_xp
  from public.adventure_progress progress where progress.room_id = p_room_id;

  for v_request_id in
    select id from public.quest_approval_requests
    where room_id = p_room_id and status = 'pending' and requested_by <> auth.uid()
    order by requested_at, id
    for update skip locked
  loop
    total_xp := private.approve_quest_request_internal(v_request_id, auth.uid());
    approved_count := approved_count + 1;
  end loop;
  return next;
end;
$$;

create or replace function public.reject_quest_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare v_request public.quest_approval_requests%rowtype;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  select * into v_request from public.quest_approval_requests where id = p_request_id for update;
  if v_request.id is null or v_request.status <> 'pending' then raise exception 'Pending request not found' using errcode = 'P0002'; end if;
  if v_request.requested_by = auth.uid() then raise exception 'Requesters cannot reject their own quest' using errcode = '42501'; end if;
  if not private.is_room_member(v_request.room_id) then raise exception 'Room membership required' using errcode = '42501'; end if;
  update public.quest_approval_requests
  set status = 'rejected', reviewed_by = auth.uid(), reviewed_at = now()
  where id = p_request_id;
end;
$$;

create or replace function public.cancel_quest_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare v_request public.quest_approval_requests%rowtype;
begin
  if auth.uid() is null then raise exception 'Authentication required' using errcode = '28000'; end if;
  select * into v_request from public.quest_approval_requests where id = p_request_id for update;
  if v_request.id is null or v_request.status <> 'pending' then raise exception 'Pending request not found' using errcode = 'P0002'; end if;
  if v_request.requested_by <> auth.uid() then raise exception 'Only the requester can cancel' using errcode = '42501'; end if;
  update public.quest_approval_requests
  set status = 'cancelled', reviewed_by = auth.uid(), reviewed_at = now()
  where id = p_request_id;
end;
$$;

create or replace function public.complete_quest(p_quest_id uuid)
returns table(total_xp integer)
language plpgsql
security definer
set search_path = ''
as $$
begin
  raise exception 'Partner approval is required' using errcode = '42501';
end;
$$;

create or replace function public.undo_quest_completion(p_quest_id uuid)
returns table(total_xp integer)
language plpgsql
security definer
set search_path = ''
as $$
begin
  raise exception 'Approved completions cannot be returned to pending' using errcode = '42501';
end;
$$;

revoke all on function public.request_quest_completion(uuid) from public;
revoke all on function public.approve_quest_request(uuid) from public;
revoke all on function public.approve_all_quest_requests(uuid) from public;
revoke all on function public.reject_quest_request(uuid) from public;
revoke all on function public.cancel_quest_request(uuid) from public;
revoke all on function private.approve_quest_request_internal(uuid, uuid) from public;
grant execute on function public.request_quest_completion(uuid) to authenticated;
grant execute on function public.approve_quest_request(uuid) to authenticated;
grant execute on function public.approve_all_quest_requests(uuid) to authenticated;
grant execute on function public.reject_quest_request(uuid) to authenticated;
grant execute on function public.cancel_quest_request(uuid) to authenticated;

alter publication supabase_realtime add table public.quest_approval_requests;

commit;
