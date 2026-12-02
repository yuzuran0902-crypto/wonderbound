begin;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 30),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  invite_code text not null unique check (invite_code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  owner_id uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);

create table public.room_members (
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  role text not null check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

create index room_members_room_id_idx on public.room_members(room_id);

alter table public.profiles enable row level security;
alter table public.rooms enable row level security;
alter table public.room_members enable row level security;

create or replace function private.is_room_member(target_room_id uuid, target_user_id uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.room_members
    where room_id = target_room_id and user_id = target_user_id
  );
$$;

create or replace function private.users_share_room(first_user_id uuid, second_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.room_members first_member
    join public.room_members second_member using (room_id)
    where first_member.user_id = first_user_id
      and second_member.user_id = second_user_id
  );
$$;

revoke all on function private.is_room_member(uuid, uuid) from public;
revoke all on function private.users_share_room(uuid, uuid) from public;
grant execute on function private.is_room_member(uuid, uuid) to authenticated;
grant execute on function private.users_share_room(uuid, uuid) to authenticated;

create policy "profiles_select_room_members"
on public.profiles for select to authenticated
using (id = auth.uid() or private.users_share_room(auth.uid(), id));

create policy "profiles_insert_self"
on public.profiles for insert to authenticated
with check (id = auth.uid());

create policy "profiles_update_self"
on public.profiles for update to authenticated
using (id = auth.uid()) with check (id = auth.uid());

create policy "rooms_select_members"
on public.rooms for select to authenticated
using (private.is_room_member(id));

create policy "room_members_select_members"
on public.room_members for select to authenticated
using (private.is_room_member(room_id));

revoke all on public.profiles, public.rooms, public.room_members from anon;
grant select, insert, update on public.profiles to authenticated;
grant select on public.rooms, public.room_members to authenticated;

create or replace function public.create_room(p_display_name text)
returns table(room_id uuid, invite_code text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_room_id uuid;
  v_invite_code text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if char_length(trim(p_display_name)) not between 1 and 30 then
    raise exception 'Display name must be between 1 and 30 characters' using errcode = '22023';
  end if;

  if exists (select 1 from public.room_members where user_id = auth.uid()) then
    raise exception 'User already belongs to a room' using errcode = '23505';
  end if;

  insert into public.profiles (id, display_name)
  values (auth.uid(), trim(p_display_name))
  on conflict (id) do update
  set display_name = excluded.display_name, updated_at = now();

  loop
    select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', floor(random() * 32)::integer + 1, 1), '')
    into v_invite_code
    from generate_series(1, 6);
    exit when not exists (select 1 from public.rooms where rooms.invite_code = v_invite_code);
  end loop;

  insert into public.rooms (invite_code, owner_id)
  values (v_invite_code, auth.uid())
  returning id into v_room_id;

  insert into public.room_members (room_id, user_id, role)
  values (v_room_id, auth.uid(), 'owner');

  return query select v_room_id, v_invite_code;
end;
$$;

create or replace function public.join_room(p_invite_code text, p_display_name text)
returns table(room_id uuid, invite_code text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_room_id uuid;
  v_invite_code text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if char_length(trim(p_display_name)) not between 1 and 30 then
    raise exception 'Display name must be between 1 and 30 characters' using errcode = '22023';
  end if;

  if exists (select 1 from public.room_members where user_id = auth.uid()) then
    raise exception 'User already belongs to a room' using errcode = '23505';
  end if;

  select rooms.id, rooms.invite_code
  into v_room_id, v_invite_code
  from public.rooms
  where rooms.invite_code = upper(trim(p_invite_code))
  for update;

  if v_room_id is null then
    raise exception 'Room not found' using errcode = 'P0002';
  end if;

  if (select count(*) from public.room_members where room_id = v_room_id) >= 2 then
    raise exception 'Room is full' using errcode = 'P0001';
  end if;

  insert into public.profiles (id, display_name)
  values (auth.uid(), trim(p_display_name))
  on conflict (id) do update
  set display_name = excluded.display_name, updated_at = now();

  insert into public.room_members (room_id, user_id, role)
  values (v_room_id, auth.uid(), 'member');

  return query select v_room_id, v_invite_code;
end;
$$;

revoke all on function public.create_room(text) from public;
revoke all on function public.join_room(text, text) from public;
grant execute on function public.create_room(text) to authenticated;
grant execute on function public.join_room(text, text) to authenticated;

alter publication supabase_realtime add table public.room_members;

commit;
