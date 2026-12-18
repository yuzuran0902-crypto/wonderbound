import type { CraftRecord } from '../types/workshop'

export const MAX_WEAPON_STAGE = 7

export const WEAPON_STAGES = [
  { sword: 'はじまりの剣', staff: 'はじまりの杖' },
  { sword: '芽吹きの剣', staff: '芽吹きの杖' },
  { sword: '結びの剣', staff: '結びの杖' },
  { sword: '光紡ぎの剣', staff: '光紡ぎの杖' },
  { sword: '星渡りの剣', staff: '星渡りの杖' },
  { sword: '想いの剣', staff: '想いの杖' },
  { sword: 'ふたりの剣', staff: 'ふたりの杖' },
] as const

export const WEAPON_MATERIALS = ['木', '石', '銅', '鋼鉄', '黄金', '魔法結晶', 'ダイヤモンド'] as const

export function getWeaponStage(records: CraftRecord[] | number) {
  const count = typeof records === 'number' ? records : records.length
  return Math.min(MAX_WEAPON_STAGE, Math.max(1, count + 1))
}

export function getWeaponStageNames(stage: number) {
  return WEAPON_STAGES[Math.min(MAX_WEAPON_STAGE, Math.max(1, stage)) - 1]
}

export function getWeaponMaterial(stage: number) {
  return WEAPON_MATERIALS[Math.min(MAX_WEAPON_STAGE, Math.max(1, stage)) - 1]
}
