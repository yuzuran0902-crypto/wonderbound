begin;

insert into private.game_artwork_assets (
  asset_key, object_path, unlock_kind, unlock_event_key, monster_index, monster_stage
)
values
  ('region_05_background_01', 'region-05/region-05-background-01.png', 'story', 'region_05_event_01', null, null),
  ('region_05_background_02', 'region-05/region-05-background-02.png', 'story', 'region_05_event_02', null, null),
  ('region_05_npc_01', 'region-05/region-05-npc-01.png', 'story', 'region_05_event_01', null, null),
  ('region_05_npc_02', 'region-05/region-05-npc-02.png', 'story', 'region_05_event_01', null, null),
  ('region_05_encounter_01', 'region-05/region-05-encounter-01.png', 'story', 'region_05_event_03', null, null),
  ('region_05_prop_01', 'region-05/region-05-prop-01.png', 'story', 'region_05_event_02', null, null),
  ('region_05_prop_02', 'region-05/region-05-prop-02.png', 'story', 'region_05_event_02', null, null),
  ('region_05_prop_03', 'region-05/region-05-prop-03.png', 'story', 'region_05_event_04', null, null)
on conflict (asset_key) do nothing;

commit;
