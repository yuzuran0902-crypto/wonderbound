import type { BattleDifficulty } from './battlePreferences'

export const BATTLE_ROUND_COUNT = 3
export const BATTLE_REQUIRED_HITS = 2

const ROUND_CONFIG = [
  { center: 0.32, duration: 1_250, width: 0.24 },
  { center: 0.64, duration: 1_100, width: 0.2 },
  { center: 0.46, duration: 950, width: 0.17 },
] as const

export type TimingJudgement = 'perfect' | 'hit' | 'miss'

const DIFFICULTY_MULTIPLIERS: Record<BattleDifficulty, { duration: number; width: number }> = {
  easy: { duration: 1.22, width: 1.3 },
  normal: { duration: 1, width: 1 },
  hard: { duration: 0.82, width: 0.78 },
}

export function getBattleRoundConfig(roundIndex: number, difficulty: BattleDifficulty = 'normal') {
  const base = ROUND_CONFIG[Math.max(0, Math.min(ROUND_CONFIG.length - 1, roundIndex))]
  const multiplier = DIFFICULTY_MULTIPLIERS[difficulty]
  return {
    center: base.center,
    duration: Math.round(base.duration * multiplier.duration),
    width: Math.min(0.4, base.width * multiplier.width),
  }
}

export function getTimingCursorPosition(elapsedMs: number, durationMs: number) {
  if (durationMs <= 0) return 0
  const progress = (Math.max(0, elapsedMs) % (durationMs * 2)) / durationMs
  return progress <= 1 ? progress : 2 - progress
}

export function judgeBattleTiming(position: number, center: number, width: number): TimingJudgement {
  const distance = Math.abs(position - center)
  if (distance <= width * 0.16) return 'perfect'
  if (distance <= width / 2) return 'hit'
  return 'miss'
}
