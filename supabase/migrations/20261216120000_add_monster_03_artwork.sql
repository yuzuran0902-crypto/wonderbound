begin;

insert into private.game_artwork_assets (
  asset_key, object_path, unlock_kind, unlock_event_key, monster_index, monster_stage
)
values
  ('monster_03_stage_01', 'monster-03/monster-03-stage-01.png', 'monster', null, 3, 1),
  ('monster_03_stage_02', 'monster-03/monster-03-stage-02.png', 'monster', null, 3, 2),
  ('monster_03_stage_03', 'monster-03/monster-03-stage-03.png', 'monster', null, 3, 3),
  ('monster_03_stage_04', 'monster-03/monster-03-stage-04.png', 'monster', null, 3, 4),
  ('monster_03_stage_05', 'monster-03/monster-03-stage-05.png', 'monster', null, 3, 5),
  ('monster_03_stage_06', 'monster-03/monster-03-stage-06.png', 'monster', null, 3, 6),
  ('monster_03_stage_07', 'monster-03/monster-03-stage-07.png', 'monster', null, 3, 7),
  ('monster_03_stage_08', 'monster-03/monster-03-stage-08.png', 'monster', null, 3, 8)
on conflict (asset_key) do nothing;

commit;
