begin;

insert into private.game_artwork_assets (
  asset_key, object_path, unlock_kind, unlock_event_key, monster_index, monster_stage
)
values
  ('region_03_background_01', 'region-03/region-03-background-01.png', 'story', 'region_03_event_01', null, null),
  ('region_03_background_02', 'region-03/region-03-background-02.png', 'story', 'region_03_event_02', null, null),
  ('region_03_npc_01', 'region-03/region-03-npc-01.png', 'story', 'region_03_event_01', null, null),
  ('region_03_npc_02', 'region-03/region-03-npc-02.png', 'story', 'region_03_event_01', null, null),
  ('region_03_encounter_01', 'region-03/region-03-encounter-01.png', 'story', 'region_03_event_03', null, null),
  ('region_03_prop_01', 'region-03/region-03-prop-01.png', 'story', 'region_03_event_02', null, null),
  ('region_03_prop_02', 'region-03/region-03-prop-02.png', 'story', 'region_03_event_02', null, null),
  ('region_03_prop_03', 'region-03/region-03-prop-03.png', 'story', 'region_03_event_04', null, null)
on conflict (asset_key) do nothing;

commit;
