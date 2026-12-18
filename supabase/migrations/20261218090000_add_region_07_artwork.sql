begin;

insert into private.game_artwork_assets (
  asset_key, object_path, unlock_kind, unlock_event_key, monster_index, monster_stage
)
values
  ('region_07_background_01', 'region-07/region-07-background-01.png', 'story', 'region_07_event_01', null, null),
  ('region_07_background_02', 'region-07/region-07-background-02.png', 'story', 'region_07_event_02', null, null),
  ('region_07_npc_01', 'region-07/region-07-npc-01.png', 'story', 'region_07_event_01', null, null),
  ('region_07_npc_02', 'region-07/region-07-npc-02.png', 'story', 'region_07_event_02', null, null),
  ('region_07_encounter_01', 'region-07/region-07-encounter-01.png', 'story', 'region_07_event_03', null, null),
  ('region_07_prop_01', 'region-07/region-07-prop-01.png', 'story', 'region_07_event_01', null, null),
  ('region_07_prop_02', 'region-07/region-07-prop-02.png', 'story', 'region_07_event_01', null, null),
  ('region_07_prop_03', 'region-07/region-07-prop-03.png', 'story', 'region_07_event_02', null, null)
on conflict (asset_key) do nothing;

commit;
