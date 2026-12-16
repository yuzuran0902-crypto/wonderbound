begin;

insert into private.game_artwork_assets (
  asset_key, object_path, unlock_kind, unlock_event_key, monster_index, monster_stage
)
values
  ('region_04_background_01', 'region-04/region-04-background-01.png', 'story', 'region_04_event_01', null, null),
  ('region_04_background_02', 'region-04/region-04-background-02.png', 'story', 'region_04_event_02', null, null),
  ('region_04_npc_01', 'region-04/region-04-npc-01.png', 'story', 'region_04_event_01', null, null),
  ('region_04_npc_02', 'region-04/region-04-npc-02.png', 'story', 'region_04_event_01', null, null),
  ('region_04_encounter_01', 'region-04/region-04-encounter-01.png', 'story', 'region_04_event_03', null, null),
  ('region_04_prop_01', 'region-04/region-04-prop-01.png', 'story', 'region_04_event_02', null, null),
  ('region_04_prop_02', 'region-04/region-04-prop-02.png', 'story', 'region_04_event_02', null, null),
  ('region_04_prop_03', 'region-04/region-04-prop-03.png', 'story', 'region_04_event_04', null, null)
on conflict (asset_key) do nothing;

commit;
