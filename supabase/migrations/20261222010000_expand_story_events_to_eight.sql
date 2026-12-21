begin;

alter table private.story_content
drop constraint if exists story_content_event_index_check;

alter table private.story_content
add constraint story_content_event_index_check
check (event_index between 1 and 8);

alter table public.story_event_progress
drop constraint if exists story_event_progress_event_key_check;

alter table public.story_event_progress
add constraint story_event_progress_event_key_check
check (
  event_key in ('opening', 'ending')
  or event_key ~ '^region_(0[1-9]|1[0-2])_event_0[1-8]$'
);

create or replace function public.mark_story_event_viewed(p_room_id uuid, p_event_key text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_region integer;
  v_event integer;
  v_unlock_date date;
  v_required_level integer;
  v_level integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if not private.is_room_member(p_room_id) then
    raise exception 'Room not found' using errcode = 'P0002';
  end if;

  if p_event_key !~ '^region_(0[1-9]|1[0-2])_event_0[1-8]$' then
    raise exception 'Invalid story event' using errcode = '22023';
  end if;

  v_region := substr(p_event_key, 8, 2)::integer;
  v_event := substr(p_event_key, 17, 2)::integer;
  v_unlock_date := (date '2026-12-22' + make_interval(months => v_region - 1))::date;
  v_required_level := ((v_region - 1) * 8) + v_event;

  select least(100, floor(coalesce(adventure_progress.total_xp, 0)::numeric / 50)::integer + 1)
  into v_level
  from public.rooms
  left join public.adventure_progress on adventure_progress.room_id = rooms.id
  where rooms.id = p_room_id;

  if (now() at time zone 'Asia/Tokyo')::date < v_unlock_date then
    raise exception 'Region is not available yet' using errcode = 'P0001';
  end if;

  if v_level < v_required_level then
    raise exception 'Adventure level is too low' using errcode = 'P0001';
  end if;

  insert into public.story_event_progress (room_id, event_key, first_viewed_by)
  values (p_room_id, p_event_key, auth.uid())
  on conflict (room_id, event_key) do nothing;
end;
$$;

revoke all on function public.mark_story_event_viewed(uuid, text) from public;
grant execute on function public.mark_story_event_viewed(uuid, text) to authenticated;

commit;
