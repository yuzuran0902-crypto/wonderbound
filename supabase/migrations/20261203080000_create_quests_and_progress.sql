begin;

create table public.quests (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 80),
  quest_type text not null check (quest_type in ('daily', 'weekly', 'monthly', 'free', 'urgent')),
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.quest_completions (
  id uuid primary key default gen_random_uuid(),
  quest_id uuid not null references public.quests(id) on delete cascade,
  room_id uuid not null references public.rooms(id) on delete cascade,
  period_key text not null,
  xp_awarded integer not null check (xp_awarded >= 0),
  completed_by uuid not null references public.profiles(id) on delete restrict,
  completed_at timestamptz not null default now(),
  unique (quest_id, period_key)
);

create table public.adventure_progress (
  room_id uuid primary key references public.rooms(id) on delete cascade,
  total_xp integer not null default 0 check (total_xp >= 0),
  updated_at timestamptz not null default now()
);

create index quests_room_id_idx on public.quests(room_id);
create index quest_completions_room_id_idx on public.quest_completions(room_id);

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

  if new.quest_type <> old.quest_type and exists (
    select 1 from public.quest_completions where quest_id = old.id
  ) then
    raise exception 'Completed quest type cannot be changed' using errcode = '22023';
  end if;

  return new;
end;
$$;

create trigger protect_quest_identity_before_update
before update on public.quests
for each row execute function private.protect_quest_identity();

insert into public.adventure_progress (room_id)
select rooms.id from public.rooms
on conflict (room_id) do nothing;

alter table public.quests enable row level security;
alter table public.quest_completions enable row level security;
alter table public.adventure_progress enable row level security;

create policy "quests_select_room_members"
on public.quests for select to authenticated
using (private.is_room_member(room_id));

create policy "quests_insert_room_members"
on public.quests for insert to authenticated
with check (private.is_room_member(room_id) and created_by = auth.uid());

create policy "quests_update_room_members"
on public.quests for update to authenticated
using (private.is_room_member(room_id))
with check (private.is_room_member(room_id));

create policy "quest_completions_select_room_members"
on public.quest_completions for select to authenticated
using (private.is_room_member(room_id));

create policy "adventure_progress_select_room_members"
on public.adventure_progress for select to authenticated
using (private.is_room_member(room_id));

revoke all on public.quests, public.quest_completions, public.adventure_progress from anon;
grant select, insert, update on public.quests to authenticated;
grant select on public.quest_completions, public.adventure_progress to authenticated;

create or replace function private.quest_period_key(target_type text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case target_type
    when 'daily' then to_char(now() at time zone 'Asia/Tokyo', 'YYYY-MM-DD')
    when 'weekly' then to_char(now() at time zone 'Asia/Tokyo', 'IYYY-"W"IW')
    when 'monthly' then to_char(now() at time zone 'Asia/Tokyo', 'YYYY-MM')
    else 'once'
  end;
$$;

create or replace function private.quest_xp(target_type text)
returns integer
language sql
immutable
security definer
set search_path = ''
as $$
  select case target_type
    when 'daily' then 5
    when 'weekly' then 20
    when 'monthly' then 50
    when 'free' then 20
    when 'urgent' then 10
    else 0
  end;
$$;

revoke all on function private.quest_period_key(text) from public;
revoke all on function private.quest_xp(text) from public;
grant execute on function private.quest_period_key(text) to authenticated;
grant execute on function private.quest_xp(text) to authenticated;

create or replace function public.complete_quest(p_quest_id uuid)
returns table(total_xp integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_room_id uuid;
  v_quest_type text;
  v_period_key text;
  v_xp integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select quests.room_id, quests.quest_type
  into v_room_id, v_quest_type
  from public.quests
  where quests.id = p_quest_id
  for update;

  if v_room_id is null or not private.is_room_member(v_room_id) then
    raise exception 'Quest not found' using errcode = 'P0002';
  end if;

  v_period_key := private.quest_period_key(v_quest_type);
  v_xp := private.quest_xp(v_quest_type);

  insert into public.quest_completions (
    quest_id, room_id, period_key, xp_awarded, completed_by
  ) values (
    p_quest_id, v_room_id, v_period_key, v_xp, auth.uid()
  );

  insert into public.adventure_progress (room_id, total_xp)
  values (v_room_id, v_xp)
  on conflict (room_id) do update
  set total_xp = public.adventure_progress.total_xp + excluded.total_xp,
      updated_at = now()
  returning adventure_progress.total_xp into total_xp;

  return next;
end;
$$;

create or replace function public.undo_quest_completion(p_quest_id uuid)
returns table(total_xp integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_room_id uuid;
  v_quest_type text;
  v_period_key text;
  v_xp integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select quests.room_id, quests.quest_type
  into v_room_id, v_quest_type
  from public.quests
  where quests.id = p_quest_id
  for update;

  if v_room_id is null or not private.is_room_member(v_room_id) then
    raise exception 'Quest not found' using errcode = 'P0002';
  end if;

  v_period_key := private.quest_period_key(v_quest_type);

  delete from public.quest_completions
  where quest_completions.quest_id = p_quest_id
    and quest_completions.period_key = v_period_key
  returning quest_completions.xp_awarded into v_xp;

  if v_xp is null then
    raise exception 'Completion not found' using errcode = 'P0002';
  end if;

  update public.adventure_progress
  set total_xp = greatest(0, adventure_progress.total_xp - v_xp),
      updated_at = now()
  where adventure_progress.room_id = v_room_id
  returning adventure_progress.total_xp into total_xp;

  return next;
end;
$$;

create or replace function public.delete_quest(p_quest_id uuid)
returns table(total_xp integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_room_id uuid;
  v_removed_xp integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  select quests.room_id
  into v_room_id
  from public.quests
  where quests.id = p_quest_id
  for update;

  if v_room_id is null or not private.is_room_member(v_room_id) then
    raise exception 'Quest not found' using errcode = 'P0002';
  end if;

  select coalesce(sum(quest_completions.xp_awarded), 0)
  into v_removed_xp
  from public.quest_completions
  where quest_completions.quest_id = p_quest_id;

  delete from public.quests where quests.id = p_quest_id;

  update public.adventure_progress
  set total_xp = greatest(0, adventure_progress.total_xp - v_removed_xp),
      updated_at = now()
  where adventure_progress.room_id = v_room_id
  returning adventure_progress.total_xp into total_xp;

  return next;
end;
$$;

revoke all on function public.complete_quest(uuid) from public;
revoke all on function public.undo_quest_completion(uuid) from public;
revoke all on function public.delete_quest(uuid) from public;
grant execute on function public.complete_quest(uuid) to authenticated;
grant execute on function public.undo_quest_completion(uuid) to authenticated;
grant execute on function public.delete_quest(uuid) to authenticated;

alter publication supabase_realtime add table public.quests;
alter publication supabase_realtime add table public.quest_completions;
alter publication supabase_realtime add table public.adventure_progress;

commit;
