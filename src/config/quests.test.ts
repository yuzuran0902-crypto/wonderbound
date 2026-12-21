import { describe, expect, it } from 'vitest'
import { getLevelProgress, QUEST_TYPE_CONFIG, QUEST_TYPES } from './quests'

describe('getLevelProgress', () => {
  it('levels up every 50 XP', () => {
    expect(getLevelProgress(0)).toMatchObject({ level: 1, xpIntoLevel: 0, xpToNextLevel: 50 })
    expect(getLevelProgress(49)).toMatchObject({ level: 1, xpIntoLevel: 49, xpToNextLevel: 1 })
    expect(getLevelProgress(50)).toMatchObject({ level: 2, xpIntoLevel: 0, xpToNextLevel: 50 })
  })

  it('caps the shared level at 100', () => {
    expect(getLevelProgress(999_999)).toMatchObject({ level: 100, isMaxLevel: true, xpToNextLevel: 0 })
  })
})

describe('quest XP rewards', () => {
  it('awards 20 XP for free quests and 10 XP for urgent quests', () => {
    expect(QUEST_TYPE_CONFIG.free.xp).toBe(20)
    expect(QUEST_TYPE_CONFIG.urgent.xp).toBe(10)
  })

  it('shows quest types in the agreed journal order', () => {
    expect(QUEST_TYPES).toEqual(['daily', 'urgent', 'weekly', 'monthly', 'free'])
  })
})
