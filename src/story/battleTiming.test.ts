import { describe, expect, it } from 'vitest'
import {
  BATTLE_REQUIRED_HITS,
  BATTLE_ROUND_COUNT,
  getBattleRoundConfig,
  getTimingCursorPosition,
  judgeBattleTiming,
} from './battleTiming'

describe('battle timing', () => {
  it('moves the cursor back and forth across the timing bar', () => {
    expect(getTimingCursorPosition(0, 1_000)).toBe(0)
    expect(getTimingCursorPosition(500, 1_000)).toBe(0.5)
    expect(getTimingCursorPosition(1_000, 1_000)).toBe(1)
    expect(getTimingCursorPosition(1_500, 1_000)).toBe(0.5)
  })

  it('distinguishes perfect, successful, and missed attacks', () => {
    expect(judgeBattleTiming(0.5, 0.5, 0.2)).toBe('perfect')
    expect(judgeBattleTiming(0.58, 0.5, 0.2)).toBe('hit')
    expect(judgeBattleTiming(0.75, 0.5, 0.2)).toBe('miss')
  })

  it('uses three increasingly demanding rounds and requires two hits', () => {
    expect(BATTLE_ROUND_COUNT).toBe(3)
    expect(BATTLE_REQUIRED_HITS).toBe(2)
    expect(getBattleRoundConfig(2).width).toBeLessThan(getBattleRoundConfig(0).width)
    expect(getBattleRoundConfig(99)).toEqual(getBattleRoundConfig(2))
  })

  it('adjusts target width and speed without changing the normal setting', () => {
    const easy = getBattleRoundConfig(0, 'easy')
    const normal = getBattleRoundConfig(0, 'normal')
    const hard = getBattleRoundConfig(0, 'hard')

    expect(normal).toEqual({ center: 0.32, duration: 1_250, width: 0.24 })
    expect(easy.width).toBeGreaterThan(normal.width)
    expect(easy.duration).toBeGreaterThan(normal.duration)
    expect(hard.width).toBeLessThan(normal.width)
    expect(hard.duration).toBeLessThan(normal.duration)
  })
})
