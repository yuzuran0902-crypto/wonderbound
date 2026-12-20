begin;

update private.weapon_artwork_assets
set object_path = 'weapons-v3/' || regexp_replace(object_path, '^weapons(-v[0-9]+)?/', '')
where asset_key in (
  'weapon_sword_stage_02',
  'weapon_sword_stage_03',
  'weapon_sword_stage_04',
  'weapon_sword_stage_05',
  'weapon_sword_stage_06',
  'weapon_sword_stage_07',
  'weapon_staff_stage_02',
  'weapon_staff_stage_03',
  'weapon_staff_stage_04',
  'weapon_staff_stage_05',
  'weapon_staff_stage_06',
  'weapon_staff_stage_07'
);

update private.game_artwork_assets
set object_path = 'monster-01/monster-01-stage-07-v2.png'
where asset_key = 'monster_01_stage_07';

do $$
begin
  if (select count(*) from private.weapon_artwork_assets where object_path like 'weapons-v3/%') <> 12 then
    raise exception 'Expected 12 versioned weapon artwork rows';
  end if;
  if not exists (
    select 1 from private.game_artwork_assets
    where asset_key = 'monster_01_stage_07'
      and object_path = 'monster-01/monster-01-stage-07-v2.png'
  ) then
    raise exception 'Expected versioned monster artwork row';
  end if;
end;
$$;

commit;
