import { describe, expect, it } from 'vitest'
import { getWeaponArtwork } from './weaponArtwork'

describe('getWeaponArtwork', () => {
  it('maps both starter weapons to public artwork', () => {
    expect(getWeaponArtwork('sword', 1)).toEqual({ publicPath: 'assets/weapons/weapon-sword-stage-01.png' })
    expect(getWeaponArtwork('staff', 1)).toEqual({ publicPath: 'assets/weapons/weapon-staff-stage-01.png' })
  })

  it('maps evolved weapons to protected artwork paths', () => {
    expect(getWeaponArtwork('sword', 2)).toEqual({ privatePath: 'weapons-v3/weapon-sword-stage-02.png' })
    expect(getWeaponArtwork('staff', 7)).toEqual({ privatePath: 'weapons-v3/weapon-staff-stage-07.png' })
  })

  it('rejects stages outside the seven-stage progression', () => {
    expect(getWeaponArtwork('sword', 0)).toBeUndefined()
    expect(getWeaponArtwork('staff', 8)).toBeUndefined()
  })
})
