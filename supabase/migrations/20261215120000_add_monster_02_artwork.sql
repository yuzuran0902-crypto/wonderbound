begin;

insert into private.game_artwork_assets (
  asset_key, object_path, unlock_kind, unlock_event_key, monster_index, monster_stage
)
values
  ('monster_02_stage_01', 'monster-02/monster-02-stage-01.png', 'monster', null, 2, 1),
  ('monster_02_stage_02', 'monster-02/monster-02-stage-02.png', 'monster', null, 2, 2),
  ('monster_02_stage_03', 'monster-02/monster-02-stage-03.png', 'monster', null, 2, 3),
  ('monster_02_stage_04', 'monster-02/monster-02-stage-04.png', 'monster', null, 2, 4),
  ('monster_02_stage_05', 'monster-02/monster-02-stage-05.png', 'monster', null, 2, 5),
  ('monster_02_stage_06', 'monster-02/monster-02-stage-06.png', 'monster', null, 2, 6),
  ('monster_02_stage_07', 'monster-02/monster-02-stage-07.png', 'monster', null, 2, 7),
  ('monster_02_stage_08', 'monster-02/monster-02-stage-08.png', 'monster', null, 2, 8)
on conflict (asset_key) do nothing;

commit;
