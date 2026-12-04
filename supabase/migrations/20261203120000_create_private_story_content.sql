begin;

create table private.story_content (
  event_key text primary key,
  content_kind text not null check (content_kind in ('opening', 'region', 'ending')),
  region_index smallint check (region_index between 1 and 12),
  event_index smallint check (event_index between 1 and 4),
  region_label text,
  event_title text not null,
  unlock_date date not null,
  required_level integer not null default 1 check (required_level between 1 and 100),
  content jsonb not null check (jsonb_typeof(content->'scenes') = 'array'),
  created_at timestamptz not null default now(),
  check (
    (content_kind = 'region' and region_index is not null and event_index is not null and region_label is not null)
    or (content_kind in ('opening', 'ending') and region_index is null and event_index is null)
  )
);

alter table private.story_content enable row level security;
revoke all on private.story_content from anon, authenticated;

alter table public.story_event_progress
drop constraint if exists story_event_progress_event_key_check;

alter table public.story_event_progress
add constraint story_event_progress_event_key_check
check (
  event_key in ('opening', 'ending')
  or event_key ~ '^region_(0[1-9]|1[0-2])_event_0[1-4]$'
);

create table public.story_choices (
  room_id uuid not null references public.rooms(id) on delete cascade,
  event_key text not null,
  choice_key text not null check (char_length(choice_key) between 1 and 80),
  chosen_by uuid not null references public.profiles(id) on delete restrict,
  chosen_at timestamptz not null default now(),
  primary key (room_id, event_key)
);

alter table public.story_choices enable row level security;

create policy "story_choices_select_room_members"
on public.story_choices for select to authenticated
using (private.is_room_member(room_id));

revoke all on public.story_choices from anon;
grant select on public.story_choices to authenticated;

create or replace function public.get_story_catalog(p_room_id uuid)
returns table (
  event_key text,
  content_kind text,
  region_index integer,
  event_index integer,
  region_label text,
  event_title text,
  unlock_date date
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_level integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not private.is_room_member(p_room_id) then
    raise exception 'Room not found' using errcode = 'P0002';
  end if;

  select least(100, floor(coalesce(progress.total_xp, 0)::numeric / 50)::integer + 1)
  into v_level
  from public.rooms
  left join public.adventure_progress progress on progress.room_id = rooms.id
  where rooms.id = p_room_id;

  return query
  select
    story.event_key,
    story.content_kind,
    story.region_index::integer,
    story.event_index::integer,
    story.region_label,
    story.event_title,
    story.unlock_date
  from private.story_content story
  where story.unlock_date <= (now() at time zone 'Asia/Tokyo')::date
    and story.required_level <= v_level
  order by story.unlock_date, story.region_index nulls first, story.event_index nulls first;
end;
$$;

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

  return jsonb_build_object(
    'eventKey', v_story.event_key,
    'kind', v_story.content_kind,
    'regionLabel', v_story.region_label,
    'title', v_story.event_title,
    'scenes', v_story.content->'scenes'
  );
end;
$$;

create or replace function public.save_story_choice(
  p_room_id uuid,
  p_event_key text,
  p_choice_key text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_content jsonb;
  v_saved_choice text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not private.is_room_member(p_room_id) then
    raise exception 'Room not found' using errcode = 'P0002';
  end if;
  if not exists (
    select 1 from public.story_event_progress
    where room_id = p_room_id and event_key = p_event_key
  ) then
    raise exception 'Story event has not been opened' using errcode = 'P0001';
  end if;

  select story.content into v_content
  from private.story_content story
  where story.event_key = p_event_key;

  if not exists (
    select 1
    from jsonb_array_elements(v_content->'scenes') scene,
         jsonb_array_elements(coalesce(scene->'options', '[]'::jsonb)) option
    where option->>'id' = p_choice_key
  ) then
    raise exception 'Invalid story choice' using errcode = '22023';
  end if;

  insert into public.story_choices (room_id, event_key, choice_key, chosen_by)
  values (p_room_id, p_event_key, p_choice_key, auth.uid())
  on conflict (room_id, event_key) do nothing;

  select choice.choice_key into v_saved_choice
  from public.story_choices choice
  where choice.room_id = p_room_id and choice.event_key = p_event_key;
  return v_saved_choice;
end;
$$;

revoke all on function public.get_story_catalog(uuid) from public;
revoke all on function public.open_story_event(uuid, text) from public;
revoke all on function public.save_story_choice(uuid, text, text) from public;
grant execute on function public.get_story_catalog(uuid) to authenticated;
grant execute on function public.open_story_event(uuid, text) to authenticated;
grant execute on function public.save_story_choice(uuid, text, text) to authenticated;

alter publication supabase_realtime add table public.story_choices;

commit;
