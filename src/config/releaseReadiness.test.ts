import { describe, expect, it } from 'vitest'
import { QUEST_TYPE_CONFIG, XP_PER_LEVEL } from './quests'
import { REGIONS } from './story'

const CONSERVATIVE_MONTH = {
  dailyCompletions: 30,
  weeklyCompletions: 4,
  monthlyCompletions: 1,
  freeCompletions: 4,
  urgentCompletions: 4,
}

describe('release progression balance', () => {
  it('keeps all 12 monthly regions and 96 events within the level cap', () => {
    expect(REGIONS).toHaveLength(12)
    expect(REGIONS.flatMap((region) => region.events)).toHaveLength(96)
    expect(Math.max(...REGIONS.flatMap((region) => region.events.map((event) => event.requiredLevel)))).toBeLessThanOrEqual(100)
  })

  it('unlocks each region on the 22nd at one-month intervals', () => {
    expect(REGIONS.map((region) => region.unlockDate)).toEqual([
      '2026-12-22',
      '2027-01-22',
      '2027-02-22',
      '2027-03-22',
      '2027-04-22',
      '2027-05-22',
      '2027-06-22',
      '2027-07-22',
      '2027-08-22',
      '2027-09-22',
      '2027-10-22',
      '2027-11-22',
    ])
  })

  it('lets the opening month reach its last event with regular play and four free quests', () => {
    const firstRegionTargetXp = (REGIONS[0].events.at(-1)!.requiredLevel - 1) * XP_PER_LEVEL
    const regularXp = conservativeRegularXp()

    expect(regularXp).toBe(280)
    expect(regularXp + 4 * QUEST_TYPE_CONFIG.free.xp).toBeGreaterThanOrEqual(firstRegionTargetXp)
  })

  it('supports the eight-level monthly pace without changing the agreed rewards', () => {
    const monthlyTargetXp = 8 * XP_PER_LEVEL
    const achievableXp = conservativeRegularXp()
      + CONSERVATIVE_MONTH.freeCompletions * QUEST_TYPE_CONFIG.free.xp
      + CONSERVATIVE_MONTH.urgentCompletions * QUEST_TYPE_CONFIG.urgent.xp

    expect(achievableXp).toBe(monthlyTargetXp)
    expect(achievableXp * 12).toBeGreaterThanOrEqual((96 - 1) * XP_PER_LEVEL)
  })
})

function conservativeRegularXp() {
  return CONSERVATIVE_MONTH.dailyCompletions * QUEST_TYPE_CONFIG.daily.xp
    + CONSERVATIVE_MONTH.weeklyCompletions * QUEST_TYPE_CONFIG.weekly.xp
    + CONSERVATIVE_MONTH.monthlyCompletions * QUEST_TYPE_CONFIG.monthly.xp
}
