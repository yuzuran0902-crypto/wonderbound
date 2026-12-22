begin;

insert into private.game_artwork_assets (
  asset_key,
  object_path,
  unlock_kind,
  unlock_event_key,
  monster_index,
  monster_stage
)
values
  ('opening_v4_route_blocked', 'opening-v4/opening-route-blocked-v1.png', 'story', 'opening', null, null),
  ('opening_v4_route_gap', 'opening-v4/opening-route-gap-v1.png', 'story', 'opening', null, null),
  ('opening_v4_travel_map', 'opening-v4/opening-travel-map-v1.png', 'story', 'opening', null, null)
on conflict (asset_key) do update set
  object_path = excluded.object_path,
  unlock_kind = excluded.unlock_kind,
  unlock_event_key = excluded.unlock_event_key,
  monster_index = excluded.monster_index,
  monster_stage = excluded.monster_stage;

commit;
