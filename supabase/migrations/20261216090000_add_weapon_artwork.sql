begin;

create table private.weapon_artwork_assets (
  asset_key text primary key check (asset_key ~ '^[a-z0-9][a-z0-9_-]{2,79}$'),
  object_path text not null unique check (object_path ~ '^[a-z0-9][a-z0-9_/-]+\.png$'),
  weapon_type text not null check (weapon_type in ('sword', 'staff')),
  weapon_stage smallint not null check (weapon_stage between 2 and 7),
  created_at timestamptz not null default now(),
  unique (weapon_type, weapon_stage)
);

alter table private.weapon_artwork_assets enable row level security;
revoke all on private.weapon_artwork_assets from anon, authenticated;

insert into private.weapon_artwork_assets (asset_key, object_path, weapon_type, weapon_stage)
values
  ('weapon_sword_stage_02', 'weapons/weapon-sword-stage-02.png', 'sword', 2),
  ('weapon_sword_stage_03', 'weapons/weapon-sword-stage-03.png', 'sword', 3),
  ('weapon_sword_stage_04', 'weapons/weapon-sword-stage-04.png', 'sword', 4),
  ('weapon_sword_stage_05', 'weapons/weapon-sword-stage-05.png', 'sword', 5),
  ('weapon_sword_stage_06', 'weapons/weapon-sword-stage-06.png', 'sword', 6),
  ('weapon_sword_stage_07', 'weapons/weapon-sword-stage-07.png', 'sword', 7),
  ('weapon_staff_stage_02', 'weapons/weapon-staff-stage-02.png', 'staff', 2),
  ('weapon_staff_stage_03', 'weapons/weapon-staff-stage-03.png', 'staff', 3),
  ('weapon_staff_stage_04', 'weapons/weapon-staff-stage-04.png', 'staff', 4),
  ('weapon_staff_stage_05', 'weapons/weapon-staff-stage-05.png', 'staff', 5),
  ('weapon_staff_stage_06', 'weapons/weapon-staff-stage-06.png', 'staff', 6),
  ('weapon_staff_stage_07', 'weapons/weapon-staff-stage-07.png', 'staff', 7)
on conflict (asset_key) do nothing;

create or replace function private.current_weapon_stage(p_room_id uuid)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select least(7, greatest(1, count(*)::integer + 1))
  from public.craft_records records
  where records.room_id = p_room_id;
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
  ) or exists (
    select 1
    from private.weapon_artwork_assets artwork
    join public.room_members membership on membership.user_id = auth.uid()
    join public.rooms room on room.id = membership.room_id
    where artwork.object_path = p_object_path
      and private.current_weapon_stage(room.id) >= artwork.weapon_stage
  );
$$;

revoke all on function private.current_weapon_stage(uuid) from public;
revoke all on function private.can_read_game_artwork(text) from public;
grant execute on function private.can_read_game_artwork(text) to authenticated;

commit;
