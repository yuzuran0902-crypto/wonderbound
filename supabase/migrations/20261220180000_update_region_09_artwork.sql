begin;

update private.game_artwork_assets
set object_path = 'region-09-v2/' || regexp_replace(object_path, '^region-09(-v[0-9]+)?/', '')
where asset_key in (
  'region_09_background_01',
  'region_09_background_02',
  'region_09_npc_01',
  'region_09_npc_02',
  'region_09_encounter_01',
  'region_09_prop_01',
  'region_09_prop_02',
  'region_09_prop_03'
);

do $$
begin
  if (
    select count(*)
    from private.game_artwork_assets
    where asset_key like 'region_09_%'
      and object_path like 'region-09-v2/%'
  ) <> 8 then
    raise exception 'Expected 8 versioned region artwork rows';
  end if;
end;
$$;

commit;
