begin;

create table private.game_artwork_assets (
  asset_key text primary key check (asset_key ~ '^[a-z0-9][a-z0-9_-]{2,79}$'),
  object_path text not null unique check (object_path ~ '^[a-z0-9][a-z0-9_/-]+\.png$'),
  unlock_kind text not null check (unlock_kind in ('story', 'monster')),
  unlock_event_key text references private.story_content(event_key) on delete restrict,
  monster_index smallint check (monster_index between 1 and 6),
  monster_stage smallint check (monster_stage between 1 and 8),
  created_at timestamptz not null default now(),
  check (
    (unlock_kind = 'story' and unlock_event_key is not null and monster_index is null and monster_stage is null)
    or
    (unlock_kind = 'monster' and unlock_event_key is null and monster_index is not null and monster_stage is not null)
  )
);

alter table private.game_artwork_assets enable row level security;
revoke all on private.game_artwork_assets from anon, authenticated;

insert into private.game_artwork_assets (
  asset_key, object_path, unlock_kind, unlock_event_key, monster_index, monster_stage
)
values
  ('opening_hill_night', 'opening/opening-hill-night.png', 'story', 'opening', null, null),
  ('opening_road_dawn', 'opening/opening-road-dawn.png', 'story', 'opening', null, null),
  ('opening_support_01', 'opening/opening-support-01.png', 'story', 'opening', null, null),
  ('opening_support_02', 'opening/opening-support-02.png', 'story', 'opening', null, null),
  ('opening_support_03', 'opening/opening-support-03.png', 'story', 'opening', null, null),
  ('region_01_hills_day', 'region-01/region-01-hills-day.png', 'story', 'region_01_event_01', null, null),
  ('region_01_field_day', 'region-01/region-01-field-day.png', 'story', 'region_01_event_01', null, null),
  ('region_01_npc_01', 'region-01/region-01-npc-01.png', 'story', 'region_01_event_01', null, null),
  ('region_01_npc_02', 'region-01/region-01-npc-02.png', 'story', 'region_01_event_01', null, null),
  ('region_01_encounter_01', 'region-01/region-01-encounter-01.png', 'story', 'region_01_event_03', null, null),
  ('region_01_encounter_02', 'region-01/region-01-encounter-02.png', 'story', 'region_01_event_03', null, null),
  ('region_01_prop_01', 'region-01/region-01-prop-01.png', 'story', 'region_01_event_02', null, null),
  ('region_01_prop_02', 'region-01/region-01-prop-02.png', 'story', 'region_01_event_01', null, null),
  ('monster_01_stage_01', 'monster-01/monster-01-stage-01.png', 'monster', null, 1, 1),
  ('monster_01_stage_02', 'monster-01/monster-01-stage-02.png', 'monster', null, 1, 2),
  ('monster_01_stage_03', 'monster-01/monster-01-stage-03.png', 'monster', null, 1, 3),
  ('monster_01_stage_04', 'monster-01/monster-01-stage-04.png', 'monster', null, 1, 4),
  ('monster_01_stage_05', 'monster-01/monster-01-stage-05.png', 'monster', null, 1, 5),
  ('monster_01_stage_06', 'monster-01/monster-01-stage-06.png', 'monster', null, 1, 6),
  ('monster_01_stage_07', 'monster-01/monster-01-stage-07.png', 'monster', null, 1, 7),
  ('monster_01_stage_08', 'monster-01/monster-01-stage-08.png', 'monster', null, 1, 8);

create or replace function private.current_monster_stage(p_room_id uuid, p_monster_index integer)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  with period as (
    select
      (date '2026-12-22' + make_interval(months => (p_monster_index - 1) * 2))::date as starts_on,
      case
        when p_monster_index = 6 then date '2027-12-22'
        else (date '2026-12-22' + make_interval(months => p_monster_index * 2))::date
      end as ends_on
  ), paired as (
    select count(*)::integer as paired_days
    from (
      select status.question_date
      from public.monster_answer_status status
      where status.room_id = p_room_id
        and status.monster_index = p_monster_index
      group by status.question_date
      having count(distinct status.user_id) >= 2
    ) paired_dates
  )
  select case
    when (now() at time zone 'Asia/Tokyo')::date < period.starts_on then 0
    else 1 + least(
      7,
      (least((now() at time zone 'Asia/Tokyo')::date, period.ends_on - 1) - period.starts_on) / 7,
      paired.paired_days / 3
    )
  end
  from period cross join paired;
$$;

create or replace function private.can_read_game_artwork(p_object_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from private.game_artwork_assets artwork
    join public.room_members membership on membership.user_id = auth.uid()
    join public.rooms room on room.id = membership.room_id
    left join public.adventure_progress progress on progress.room_id = room.id
    left join private.story_content story
      on artwork.unlock_kind = 'story'
     and story.event_key = artwork.unlock_event_key
    where artwork.object_path = p_object_path
      and (
        (
          artwork.unlock_kind = 'story'
          and story.unlock_date <= (now() at time zone 'Asia/Tokyo')::date
          and story.required_level <= least(100, floor(coalesce(progress.total_xp, 0)::numeric / 50)::integer + 1)
        )
        or
        (
          artwork.unlock_kind = 'monster'
          and private.current_monster_stage(room.id, artwork.monster_index) >= artwork.monster_stage
        )
      )
  );
$$;

revoke all on function private.current_monster_stage(uuid, integer) from public;
revoke all on function private.can_read_game_artwork(text) from public;
grant execute on function private.can_read_game_artwork(text) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'game-artwork',
  'game-artwork',
  false,
  2097152,
  array['image/png']
);

create policy "game_artwork_select_unlocked"
on storage.objects for select to authenticated
using (
  bucket_id = 'game-artwork'
  and private.can_read_game_artwork(name)
);

commit;
