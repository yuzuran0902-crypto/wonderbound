import { describe, expect, it } from 'vitest'
import { GAME_CONFIG } from './game'

describe('GAME_CONFIG', () => {
  it('keeps the announced adventure start date', () => {
    expect(GAME_CONFIG.adventureStartDate).toBe('2026.12.22')
  })
})
