import type { TimingJudgement } from '../story/battleTiming'
import type { BattleCommandKey, BattleKind } from '../story/cooperativeBattle'
import type { CharacterKey } from './room'

export type CooperativeBattlePhase = 'ready' | 'telegraph' | 'command' | 'timing' | 'resolving' | 'finished'
export type CooperativeBattleStatus = 'waiting' | 'active' | 'paused' | 'victory' | 'defeat'

export type CooperativeBattleParticipant = {
  characterKey: CharacterKey
  command: BattleCommandKey | null
  commandLocked: boolean
  connected: boolean
  judgement: TimingJudgement | null
  ready: boolean
  timingLocked: boolean
  userId: string
}

export type BattleResolution = {
  comboKey: 'azure_verdant' | 'spellbreaker' | 'twin_guard' | 'twin_fang' | null
  damageDealt: number
  damageTaken: number
  intent: 'normal' | 'heavy' | 'guard' | 'exposed'
  perfectPair: boolean
  stageChanged: boolean
}

export type CooperativeBattleState = {
  battleKey: string
  battleKind: BattleKind | 'practice'
  deadline: string | null
  enemyHp: number
  enemyMaxHp: number
  enemyStage: number
  enemyStageCount: number
  id: string
  lastResolution: BattleResolution | null
  participants: CooperativeBattleParticipant[]
  partyHp: number
  partyMaxHp: number
  phase: CooperativeBattlePhase
  roomId: string
  seed: number
  status: CooperativeBattleStatus
  turn: number
  weaponStage: number
}
