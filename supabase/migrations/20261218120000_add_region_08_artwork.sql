begin;

insert into private.game_artwork_assets (
  asset_key, object_path, unlock_kind, unlock_event_key, monster_index, monster_stage
)
values
  ('region_08_background_01', 'region-08/region-08-background-01.png', 'story', 'region_08_event_01', null, null),
  ('region_08_background_02', 'region-08/region-08-background-02.png', 'story', 'region_08_event_02', null, null),
  ('region_08_npc_01', 'region-08/region-08-npc-01.png', 'story', 'region_08_event_01', null, null),
  ('region_08_npc_02', 'region-08/region-08-npc-02.png', 'story', 'region_08_event_02', null, null),
  ('region_08_encounter_01', 'region-08/region-08-encounter-01.png', 'story', 'region_08_event_03', null, null),
  ('region_08_prop_01', 'region-08/region-08-prop-01.png', 'story', 'region_08_event_01', null, null),
  ('region_08_prop_02', 'region-08/region-08-prop-02.png', 'story', 'region_08_event_02', null, null),
  ('region_08_prop_03', 'region-08/region-08-prop-03.png', 'story', 'region_08_event_02', null, null)
on conflict (asset_key) do nothing;

commit;
