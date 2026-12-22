import { describe, expect, it } from 'vitest'
import { getLevelProgress, QUEST_TYPE_CONFIG, QUEST_TYPES, sortQuestsByType } from './quests'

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

  it('sorts the displayed quest list by type and then creation time', () => {
    const quests = [
      { createdAt: '2026-12-22T03:00:00Z', id: 'free', type: 'free' as const },
      { createdAt: '2026-12-22T04:00:00Z', id: 'daily-later', type: 'daily' as const },
      { createdAt: '2026-12-22T02:00:00Z', id: 'monthly', type: 'monthly' as const },
      { createdAt: '2026-12-22T01:00:00Z', id: 'urgent', type: 'urgent' as const },
      { createdAt: '2026-12-22T00:00:00Z', id: 'weekly', type: 'weekly' as const },
      { createdAt: '2026-12-21T23:00:00Z', id: 'daily-earlier', type: 'daily' as const },
    ]

    expect(sortQuestsByType(quests).map((quest) => quest.id)).toEqual([
      'daily-earlier',
      'daily-later',
      'urgent',
      'weekly',
      'monthly',
      'free',
    ])
  })
})
