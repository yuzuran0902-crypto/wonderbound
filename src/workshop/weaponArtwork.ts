export type WeaponArtworkType = 'sword' | 'staff'

const WEAPON_ARTWORK_PATHS: Record<WeaponArtworkType, string> = {
  sword: 'assets/weapons/weapon-sword-stage-01.png',
  staff: 'assets/weapons/weapon-staff-stage-01.png',
}

export function getWeaponArtworkPath(type: WeaponArtworkType) {
  return WEAPON_ARTWORK_PATHS[type]
}
