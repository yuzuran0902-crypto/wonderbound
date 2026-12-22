begin;

create table private.story_content_revisions (
  revision text not null check (revision ~ '^v[0-9]+$'),
  event_key text not null,
  content_kind text not null check (content_kind in ('opening', 'region', 'ending')),
  region_index smallint check (region_index between 1 and 12),
  event_index smallint check (event_index between 1 and 8),
  region_label text,
  event_title text not null,
  unlock_date date not null,
  required_level integer not null check (required_level between 1 and 100),
  content jsonb not null,
  created_at timestamptz not null default now(),
  primary key (revision, event_key),
  check (
    (content_kind = 'region' and region_index is not null and event_index is not null and region_label is not null)
    or (content_kind in ('opening', 'ending') and region_index is null and event_index is null)
  )
);

alter table private.story_content_revisions enable row level security;
revoke all on private.story_content_revisions from anon, authenticated;

insert into private.story_content_revisions (
  revision,
  event_key,
  content_kind,
  region_index,
  event_index,
  region_label,
  event_title,
  unlock_date,
  required_level,
  content
)
select
  'v1',
  event_key,
  content_kind,
  region_index,
  event_index,
  region_label,
  event_title,
  unlock_date,
  required_level,
  content
from private.story_content
on conflict (revision, event_key) do nothing;

create table private.story_revision_state (
  singleton boolean primary key default true check (singleton),
  active_revision text not null check (active_revision ~ '^v[0-9]+$'),
  activated_at timestamptz not null default now()
);

alter table private.story_revision_state enable row level security;
revoke all on private.story_revision_state from anon, authenticated;

insert into private.story_revision_state (singleton, active_revision)
values (true, 'v1')
on conflict (singleton) do nothing;

create table private.room_story_event_revisions (
  room_id uuid not null references public.rooms(id) on delete cascade,
  event_key text not null,
  revision text not null,
  pinned_at timestamptz not null default now(),
  primary key (room_id, event_key),
  foreign key (revision, event_key)
    references private.story_content_revisions(revision, event_key)
    on delete restrict
);

alter table private.room_story_event_revisions enable row level security;
revoke all on private.room_story_event_revisions from anon, authenticated;

insert into private.room_story_event_revisions (room_id, event_key, revision)
select progress.room_id, progress.event_key, 'v1'
from public.story_event_progress progress
join private.story_content_revisions revision
  on revision.revision = 'v1'
 and revision.event_key = progress.event_key
on conflict (room_id, event_key) do nothing;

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
    current_story.event_key,
    coalesce(pinned_story.content_kind, current_story.content_kind),
    coalesce(pinned_story.region_index, current_story.region_index)::integer,
    coalesce(pinned_story.event_index, current_story.event_index)::integer,
    coalesce(pinned_story.region_label, current_story.region_label),
    coalesce(pinned_story.event_title, current_story.event_title),
    coalesce(pinned_story.unlock_date, current_story.unlock_date)
  from private.story_content current_story
  left join private.room_story_event_revisions assignment
    on assignment.room_id = p_room_id
   and assignment.event_key = current_story.event_key
  left join private.story_content_revisions pinned_story
    on pinned_story.revision = assignment.revision
   and pinned_story.event_key = assignment.event_key
  where coalesce(pinned_story.unlock_date, current_story.unlock_date) <= (now() at time zone 'Asia/Tokyo')::date
    and coalesce(pinned_story.required_level, current_story.required_level) <= v_level
  order by
    coalesce(pinned_story.unlock_date, current_story.unlock_date),
    coalesce(pinned_story.region_index, current_story.region_index) nulls first,
    coalesce(pinned_story.event_index, current_story.event_index) nulls first;
end;
$$;

create or replace function public.open_story_event(p_room_id uuid, p_event_key text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_revision text;
  v_story private.story_content_revisions%rowtype;
  v_level integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if not private.is_room_member(p_room_id) then
    raise exception 'Room not found' using errcode = 'P0002';
  end if;

  select assignment.revision into v_revision
  from private.room_story_event_revisions assignment
  where assignment.room_id = p_room_id
    and assignment.event_key = p_event_key;

  if v_revision is null then
    select state.active_revision into v_revision
    from private.story_revision_state state
    where state.singleton;
  end if;

  select * into v_story
  from private.story_content_revisions story
  where story.revision = v_revision
    and story.event_key = p_event_key;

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

  insert into private.room_story_event_revisions (room_id, event_key, revision)
  values (p_room_id, p_event_key, v_revision)
  on conflict (room_id, event_key) do nothing;

  select assignment.revision into v_revision
  from private.room_story_event_revisions assignment
  where assignment.room_id = p_room_id
    and assignment.event_key = p_event_key;

  select * into v_story
  from private.story_content_revisions story
  where story.revision = v_revision
    and story.event_key = p_event_key;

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
  v_revision text;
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

  select assignment.revision into v_revision
  from private.room_story_event_revisions assignment
  where assignment.room_id = p_room_id
    and assignment.event_key = p_event_key;

  if v_revision is null then
    select state.active_revision into v_revision
    from private.story_revision_state state
    where state.singleton;
  end if;

  select story.content into v_content
  from private.story_content_revisions story
  where story.revision = v_revision
    and story.event_key = p_event_key;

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

create or replace function public.mark_story_event_viewed(p_room_id uuid, p_event_key text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.open_story_event(p_room_id, p_event_key);
end;
$$;

revoke all on function public.get_story_catalog(uuid) from public;
revoke all on function public.open_story_event(uuid, text) from public;
revoke all on function public.save_story_choice(uuid, text, text) from public;
revoke all on function public.mark_story_event_viewed(uuid, text) from public;
grant execute on function public.get_story_catalog(uuid) to authenticated;
grant execute on function public.open_story_event(uuid, text) to authenticated;
grant execute on function public.save_story_choice(uuid, text, text) to authenticated;
grant execute on function public.mark_story_event_viewed(uuid, text) to authenticated;

commit;
