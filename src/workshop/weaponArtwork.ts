export type WeaponArtworkType = 'sword' | 'staff'

export function getWeaponArtwork(type: WeaponArtworkType, stage: number) {
  if (!Number.isInteger(stage) || stage < 1 || stage > 7) return undefined
  const filename = `weapon-${type}-stage-${String(stage).padStart(2, '0')}.png`
  return stage === 1
    ? { publicPath: `assets/weapons/${filename}` }
    : { privatePath: `weapons-v3/${filename}` }
}
