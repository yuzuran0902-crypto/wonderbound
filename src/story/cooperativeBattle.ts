import type { BattleDifficulty } from './battlePreferences'
import type { TimingJudgement } from './battleTiming'
import type { CharacterKey } from '../types/room'

export type BattleCommandKey =
  | 'gale_slash'
  | 'single_stroke'
  | 'shatter_strike'
  | 'guardian'
  | 'magic_bolt'
  | 'mana_release'
  | 'mana_enchant'
  | 'barrier'
  | 'wait'

export type EnemyIntent = 'normal' | 'heavy' | 'guard' | 'exposed'
export type BattleKind = 'skirmish' | 'decisive'

export type BattleCommand = {
  character: CharacterKey
  effect: 'attack' | 'break' | 'guard' | 'support'
  key: Exclude<BattleCommandKey, 'wait'>
  label: string
  power: number
  successWidth: number
  timingDuration: number
}

export type BattleAction = {
  character: CharacterKey
  command: BattleCommandKey
  judgement: TimingJudgement
}

export type TurnResolution = {
  comboKey: 'azure_verdant' | 'spellbreaker' | 'twin_guard' | 'twin_fang' | null
  comboLabel: string | null
  damageDealt: number
  damageTaken: number
  defenseBroken: boolean
  perfectPair: boolean
}

export const BATTLE_COMMANDS: Record<Exclude<BattleCommandKey, 'wait'>, BattleCommand> = {
  gale_slash: { character: 'green_swordsman', effect: 'attack', key: 'gale_slash', label: '疾風斬り', power: 42, successWidth: 0.4, timingDuration: 1_250 },
  single_stroke: { character: 'green_swordsman', effect: 'attack', key: 'single_stroke', label: '一閃', power: 82, successWidth: 0.12, timingDuration: 950 },
  shatter_strike: { character: 'green_swordsman', effect: 'break', key: 'shatter_strike', label: '破砕撃', power: 28, successWidth: 0.25, timingDuration: 1_080 },
  guardian: { character: 'green_swordsman', effect: 'guard', key: 'guardian', label: '守護', power: 0, successWidth: 0.45, timingDuration: 1_350 },
  magic_bolt: { character: 'blue_mage', effect: 'attack', key: 'magic_bolt', label: '魔弾', power: 38, successWidth: 0.35, timingDuration: 1_200 },
  mana_release: { character: 'blue_mage', effect: 'attack', key: 'mana_release', label: '魔力解放', power: 78, successWidth: 0.1, timingDuration: 900 },
  mana_enchant: { character: 'blue_mage', effect: 'support', key: 'mana_enchant', label: '魔力付与', power: 0, successWidth: 0.25, timingDuration: 1_080 },
  barrier: { character: 'blue_mage', effect: 'guard', key: 'barrier', label: '結界', power: 0, successWidth: 0.45, timingDuration: 1_350 },
}

const COMBOS = {
  'mana_enchant+single_stroke': { key: 'azure_verdant', label: '蒼翠の一閃', damage: 72, reduction: 0 },
  'magic_bolt+shatter_strike': { key: 'spellbreaker', label: '破魔連撃', damage: 52, reduction: 0 },
  'barrier+guardian': { key: 'twin_guard', label: '双護結界', damage: 0, reduction: 0.72 },
  'mana_release+single_stroke': { key: 'twin_fang', label: '双牙の轟撃', damage: 94, reduction: 0 },
} as const

const DIFFICULTY: Record<BattleDifficulty, { speed: number; width: number }> = {
  easy: { speed: 1.2, width: 1.25 },
  normal: { speed: 1, width: 1 },
  hard: { speed: 0.82, width: 0.8 },
}

export function getCommandsForCharacter(character: CharacterKey) {
  return Object.values(BATTLE_COMMANDS).filter((command) => command.character === character)
}

export function getCommandTimingConfig(
  commandKey: Exclude<BattleCommandKey, 'wait'>,
  difficulty: BattleDifficulty,
  seed: number,
  turn: number,
) {
  const command = BATTLE_COMMANDS[commandKey]
  const adjustment = DIFFICULTY[difficulty]
  const mixed = Math.abs((seed * 31 + turn * 17 + commandKey.length * 13) % 1_000)
  return {
    center: 0.2 + (mixed / 1_000) * 0.6,
    duration: Math.round(command.timingDuration * adjustment.speed),
    width: Math.min(0.5, command.successWidth * adjustment.width),
  }
}

export function getBattleKind(eventKey: string): BattleKind {
  return /event_06$/.test(eventKey) ? 'decisive' : 'skirmish'
}

export function getBattleStartingStats(kind: BattleKind) {
  return kind === 'decisive'
    ? { enemyHp: 1_080, partyHp: 220, stages: 3 }
    : { enemyHp: 680, partyHp: 150, stages: 2 }
}

export function getEnemyStage(enemyHp: number, maxEnemyHp: number, stages: number) {
  const ratio = Math.max(0, enemyHp) / Math.max(1, maxEnemyHp)
  if (stages === 3) return ratio <= 0.34 ? 3 : ratio <= 0.67 ? 2 : 1
  return ratio <= 0.5 ? 2 : 1
}

export function getEnemyIntent(seed: number, turn: number, stage: number): EnemyIntent {
  const intents: EnemyIntent[] = stage >= 3
    ? ['heavy', 'guard', 'normal', 'exposed']
    : stage === 2
      ? ['normal', 'heavy', 'guard', 'exposed']
      : ['normal', 'guard', 'normal', 'heavy', 'exposed']
  return intents[Math.abs(seed + turn * 7 + stage * 3) % intents.length]
}

export function resolveBattleTurn({
  actions,
  enemyIntent,
  weaponStage,
}: {
  actions: BattleAction[]
  enemyIntent: EnemyIntent
  weaponStage: number
}): TurnResolution {
  const active = actions.filter((action) => action.command !== 'wait' && action.judgement !== 'miss')
  const actionFor = (character: CharacterKey) => active.find((action) => action.character === character)
  const sword = actionFor('green_swordsman')
  const mage = actionFor('blue_mage')
  const sortedPair = [sword?.command, mage?.command].filter(Boolean).sort().join('+') as keyof typeof COMBOS
  const combo = COMBOS[sortedPair]
  const perfectPair = active.length === 2 && active.every((action) => action.judgement === 'perfect')
  const stageMultiplier = 1 + (Math.max(1, Math.min(7, weaponStage)) - 1) * 0.07
  const judgementMultiplier = (judgement: TimingJudgement) => judgement === 'perfect' ? 1.45 : judgement === 'hit' ? 1 : 0
  const enchant = mage?.command === 'mana_enchant' ? (mage.judgement === 'perfect' ? 1.65 : 1.4) : 1
  const defenseBroken = sword?.command === 'shatter_strike'
  let damageDealt = active.reduce((total, action) => {
    const command = BATTLE_COMMANDS[action.command as Exclude<BattleCommandKey, 'wait'>]
    const characterBoost = action.character === 'green_swordsman' ? enchant : 1
    return total + command.power * judgementMultiplier(action.judgement) * characterBoost
  }, 0)
  damageDealt += combo?.damage ?? 0
  if (perfectPair && combo) damageDealt *= 1.22
  if (enemyIntent === 'guard' && !defenseBroken) damageDealt *= 0.55
  if (enemyIntent === 'exposed') damageDealt *= 1.35
  damageDealt *= stageMultiplier

  const successfulGuards = active.filter((action) => BATTLE_COMMANDS[action.command as Exclude<BattleCommandKey, 'wait'>].effect === 'guard').length
  const baseEnemyDamage = enemyIntent === 'heavy' ? 24 : enemyIntent === 'exposed' ? 7 : 13
  const guardReduction = Math.min(0.82, successfulGuards * 0.32 + (combo?.reduction ?? 0))
  const damageTaken = Math.max(0, Math.round(baseEnemyDamage * (1 - guardReduction)))

  return {
    comboKey: combo?.key ?? null,
    comboLabel: combo?.label ?? null,
    damageDealt: Math.max(0, Math.round(damageDealt)),
    damageTaken,
    defenseBroken,
    perfectPair,
  }
}

export function stableBattleSeed(eventKey: string) {
  return [...eventKey].reduce((seed, character) => ((seed * 33) ^ character.charCodeAt(0)) >>> 0, 5381)
}
