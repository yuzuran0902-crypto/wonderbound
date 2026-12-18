begin;

insert into private.game_artwork_assets (
  asset_key, object_path, unlock_kind, unlock_event_key, monster_index, monster_stage
)
values
  ('region_09_background_01', 'region-09/region-09-background-01.png', 'story', 'region_09_event_01', null, null),
  ('region_09_background_02', 'region-09/region-09-background-02.png', 'story', 'region_09_event_02', null, null),
  ('region_09_npc_01', 'region-09/region-09-npc-01.png', 'story', 'region_09_event_01', null, null),
  ('region_09_npc_02', 'region-09/region-09-npc-02.png', 'story', 'region_09_event_02', null, null),
  ('region_09_encounter_01', 'region-09/region-09-encounter-01.png', 'story', 'region_09_event_03', null, null),
  ('region_09_prop_01', 'region-09/region-09-prop-01.png', 'story', 'region_09_event_01', null, null),
  ('region_09_prop_02', 'region-09/region-09-prop-02.png', 'story', 'region_09_event_02', null, null),
  ('region_09_prop_03', 'region-09/region-09-prop-03.png', 'story', 'region_09_event_04', null, null)
on conflict (asset_key) do nothing;

commit;
