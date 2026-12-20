import { describe, expect, it } from 'vitest'
import { getMonsterArtworkPath } from './monsterArtwork'

describe('getMonsterArtworkPath', () => {
  it('maps all eight stages of the first companion', () => {
    expect(getMonsterArtworkPath(1, 1)).toBe('monster-01/monster-01-stage-01.png')
    expect(getMonsterArtworkPath(1, 7)).toBe('monster-01/monster-01-stage-07-v2.png')
    expect(getMonsterArtworkPath(1, 8)).toBe('monster-01/monster-01-stage-08.png')
  })

  it('maps all eight stages of the second companion', () => {
    expect(getMonsterArtworkPath(2, 1)).toBe('monster-02/monster-02-stage-01.png')
    expect(getMonsterArtworkPath(2, 8)).toBe('monster-02/monster-02-stage-08.png')
  })

  it('maps all eight stages of the third companion', () => {
    expect(getMonsterArtworkPath(3, 1)).toBe('monster-03/monster-03-stage-01.png')
    expect(getMonsterArtworkPath(3, 8)).toBe('monster-03/monster-03-stage-08.png')
  })

  it('maps all eight stages of the fourth companion', () => {
    expect(getMonsterArtworkPath(4, 1)).toBe('monster-04/monster-04-stage-01.png')
    expect(getMonsterArtworkPath(4, 8)).toBe('monster-04/monster-04-stage-08.png')
  })

  it('keeps the egg, invalid stages, and later companions on CSS fallback', () => {
    expect(getMonsterArtworkPath(1, 0)).toBeUndefined()
    expect(getMonsterArtworkPath(1, 9)).toBeUndefined()
    expect(getMonsterArtworkPath(5, 1)).toBeUndefined()
  })
})
