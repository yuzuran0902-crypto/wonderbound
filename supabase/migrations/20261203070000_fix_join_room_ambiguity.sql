begin;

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

  if (select count(*) from public.room_members where room_members.room_id = v_room_id) >= 2 then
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

revoke all on function public.join_room(text, text) from public;
grant execute on function public.join_room(text, text) to authenticated;

commit;
