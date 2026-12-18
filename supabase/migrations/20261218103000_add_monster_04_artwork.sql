begin;

insert into private.game_artwork_assets (
  asset_key, object_path, unlock_kind, unlock_event_key, monster_index, monster_stage
)
values
  ('monster_04_stage_01', 'monster-04/monster-04-stage-01.png', 'monster', null, 4, 1),
  ('monster_04_stage_02', 'monster-04/monster-04-stage-02.png', 'monster', null, 4, 2),
  ('monster_04_stage_03', 'monster-04/monster-04-stage-03.png', 'monster', null, 4, 3),
  ('monster_04_stage_04', 'monster-04/monster-04-stage-04.png', 'monster', null, 4, 4),
  ('monster_04_stage_05', 'monster-04/monster-04-stage-05.png', 'monster', null, 4, 5),
  ('monster_04_stage_06', 'monster-04/monster-04-stage-06.png', 'monster', null, 4, 6),
  ('monster_04_stage_07', 'monster-04/monster-04-stage-07.png', 'monster', null, 4, 7),
  ('monster_04_stage_08', 'monster-04/monster-04-stage-08.png', 'monster', null, 4, 8)
on conflict (asset_key) do nothing;

commit;
