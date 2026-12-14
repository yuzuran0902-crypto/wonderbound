begin;

alter table public.room_members
add column character_key text
check (character_key in ('green_swordsman', 'blue_mage'));

create unique index room_members_room_character_unique
on public.room_members(room_id, character_key)
where character_key is not null;

create or replace function public.choose_room_character(p_room_id uuid, p_character_key text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not private.is_room_member(p_room_id) then
    raise exception 'Room not found' using errcode = 'P0002';
  end if;
  if p_character_key not in ('green_swordsman', 'blue_mage') then
    raise exception 'Invalid character' using errcode = '22023';
  end if;
  if exists (
    select 1
    from public.room_members
    where room_id = p_room_id
      and character_key = p_character_key
      and user_id <> auth.uid()
  ) then
    raise exception 'Character already selected' using errcode = '23505';
  end if;

  update public.room_members
  set character_key = p_character_key
  where room_id = p_room_id and user_id = auth.uid();

  return p_character_key;
end;
$$;

revoke all on function public.choose_room_character(uuid, text) from public;
grant execute on function public.choose_room_character(uuid, text) to authenticated;

create table public.story_event_reads (
  room_id uuid not null references public.rooms(id) on delete cascade,
  event_key text not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (room_id, event_key, user_id),
  foreign key (room_id, event_key)
    references public.story_event_progress(room_id, event_key)
    on delete cascade
);

insert into public.story_event_reads (room_id, event_key, user_id, viewed_at)
select room_id, event_key, first_viewed_by, viewed_at
from public.story_event_progress
on conflict do nothing;

alter table public.story_event_reads enable row level security;

create policy "story_event_reads_select_self"
on public.story_event_reads for select to authenticated
using (user_id = auth.uid() and private.is_room_member(room_id));

revoke all on public.story_event_reads from anon;
grant select on public.story_event_reads to authenticated;

create or replace function public.open_story_event(p_room_id uuid, p_event_key text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_story private.story_content%rowtype;
  v_level integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not private.is_room_member(p_room_id) then
    raise exception 'Room not found' using errcode = 'P0002';
  end if;

  select * into v_story from private.story_content where event_key = p_event_key;
  if v_story.event_key is null then
    raise exception 'Story event not found' using errcode = 'P0002';
  end if;
  if (now() at time zone 'Asia/Tokyo')::date < v_story.unlock_date then
    raise exception 'Story event is not available yet' using errcode = 'P0001';
  end if;

  select least(100, floor(coalesce(progress.total_xp, 0)::numeric / 50)::integer + 1)
  into v_level
  from public.rooms
  left join public.adventure_progress progress on progress.room_id = rooms.id
  where rooms.id = p_room_id;

  if v_level < v_story.required_level then
    raise exception 'Adventure level is too low' using errcode = 'P0001';
  end if;

  insert into public.story_event_progress (room_id, event_key, first_viewed_by)
  values (p_room_id, p_event_key, auth.uid())
  on conflict (room_id, event_key) do nothing;

  insert into public.story_event_reads (room_id, event_key, user_id)
  values (p_room_id, p_event_key, auth.uid())
  on conflict (room_id, event_key, user_id) do nothing;

  return jsonb_build_object(
    'eventKey', v_story.event_key,
    'kind', v_story.content_kind,
    'regionLabel', v_story.region_label,
    'title', v_story.event_title,
    'scenes', v_story.content->'scenes'
  );
end;
$$;

alter publication supabase_realtime add table public.story_event_reads;

commit;
