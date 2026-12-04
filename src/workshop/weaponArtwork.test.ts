import { describe, expect, it } from 'vitest'
import { getWeaponArtworkPath } from './weaponArtwork'

describe('getWeaponArtworkPath', () => {
  it('maps both starter weapons to public artwork', () => {
    expect(getWeaponArtworkPath('sword')).toBe('assets/weapons/weapon-sword-stage-01.png')
    expect(getWeaponArtworkPath('staff')).toBe('assets/weapons/weapon-staff-stage-01.png')
  })
})
