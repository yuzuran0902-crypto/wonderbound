begin;

insert into private.game_artwork_assets (
  asset_key, object_path, unlock_kind, unlock_event_key, monster_index, monster_stage
)
values
  ('region_02_background_01', 'region-02/region-02-background-01.png', 'story', 'region_02_event_01', null, null),
  ('region_02_background_02', 'region-02/region-02-background-02.png', 'story', 'region_02_event_02', null, null),
  ('region_02_npc_01', 'region-02/region-02-npc-01.png', 'story', 'region_02_event_01', null, null),
  ('region_02_npc_02', 'region-02/region-02-npc-02.png', 'story', 'region_02_event_01', null, null),
  ('region_02_encounter_01', 'region-02/region-02-encounter-01.png', 'story', 'region_02_event_03', null, null),
  ('region_02_prop_01', 'region-02/region-02-prop-01.png', 'story', 'region_02_event_02', null, null),
  ('region_02_prop_02', 'region-02/region-02-prop-02.png', 'story', 'region_02_event_02', null, null),
  ('region_02_prop_03', 'region-02/region-02-prop-03.png', 'story', 'region_02_event_04', null, null)
on conflict (asset_key) do nothing;

commit;
