import { describe, expect, it } from 'vitest'
import { getWeaponMaterial, getWeaponStage, getWeaponStageNames, MAX_WEAPON_STAGE, WEAPON_MATERIALS } from './workshop'

describe('weapon evolution', () => {
  it('uses a distinct structural material for every stage', () => {
    expect(WEAPON_MATERIALS).toEqual(['木', '石', '銅', '鋼鉄', '黄金', '魔法結晶', 'ダイヤモンド'])
    expect(getWeaponMaterial(1)).toBe('木')
    expect(getWeaponMaterial(7)).toBe('ダイヤモンド')
  })

  it('starts at stage one and gains one stage per craft record', () => {
    expect(getWeaponStage(0)).toBe(1)
    expect(getWeaponStage(1)).toBe(2)
    expect(getWeaponStage(5)).toBe(6)
  })

  it('keeps accepting records after the seventh stage', () => {
    expect(getWeaponStage(6)).toBe(MAX_WEAPON_STAGE)
    expect(getWeaponStage(20)).toBe(MAX_WEAPON_STAGE)
  })

  it('provides names for the sword and staff at every stage', () => {
    expect(getWeaponStageNames(1)).toEqual({ sword: 'はじまりの剣', staff: 'はじまりの杖' })
    expect(getWeaponStageNames(7)).toEqual({ sword: 'ふたりの剣', staff: 'ふたりの杖' })
  })
})
