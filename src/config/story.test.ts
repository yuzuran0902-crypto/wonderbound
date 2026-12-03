import { describe, expect, it } from 'vitest'
import { formatRegionUnlockDate, isRegionDateUnlocked, REGIONS } from './story'

describe('story region schedule', () => {
  it('creates twelve regions from December 2026 through November 2027', () => {
    expect(REGIONS).toHaveLength(12)
    expect(REGIONS[0].unlockDate).toBe('2026-12-22')
    expect(REGIONS[11].unlockDate).toBe('2027-11-22')
  })

  it('assigns four events every eight levels', () => {
    expect(REGIONS[0].events.map((event) => event.requiredLevel)).toEqual([1, 3, 5, 7])
    expect(REGIONS[11].events.map((event) => event.requiredLevel)).toEqual([89, 91, 93, 95])
  })

  it('unlocks regions at midnight in Japan', () => {
    expect(isRegionDateUnlocked(REGIONS[0], new Date('2026-12-21T14:59:59Z'))).toBe(false)
    expect(isRegionDateUnlocked(REGIONS[0], new Date('2026-12-21T15:00:00Z'))).toBe(true)
  })

  it('formats the Japanese release date', () => {
    expect(formatRegionUnlockDate(REGIONS[1].unlockDate)).toBe('2027年1月22日')
  })
})
