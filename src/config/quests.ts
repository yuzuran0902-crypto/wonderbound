import type { QuestType } from '../types/quest'

export const XP_PER_LEVEL = 50
export const MAX_LEVEL = 100

export const QUEST_TYPE_CONFIG: Record<QuestType, { label: string; note: string; xp: number }> = {
  daily: { label: 'デイリー', note: '毎日0時に更新', xp: 5 },
  weekly: { label: 'ウィークリー', note: '毎週月曜に更新', xp: 20 },
  monthly: { label: 'マンスリー', note: '毎月1日に更新', xp: 50 },
  free: { label: '自由', note: 'いつか叶えたい一度きりの挑戦', xp: 20 },
  urgent: { label: '緊急', note: 'すぐに片づけたい一度きりの用事', xp: 10 },
}

export const QUEST_TYPES: QuestType[] = ['daily', 'urgent', 'weekly', 'monthly', 'free']
const QUEST_TYPE_RANK = Object.fromEntries(
  QUEST_TYPES.map((questType, index) => [questType, index]),
) as Record<QuestType, number>

export function compareQuestTypes(first: QuestType, second: QuestType) {
  return QUEST_TYPE_RANK[first] - QUEST_TYPE_RANK[second]
}

export function sortQuestsByType<T extends { createdAt: string; type: QuestType }>(quests: readonly T[]) {
  return [...quests].sort((first, second) => (
    compareQuestTypes(first.type, second.type)
    || first.createdAt.localeCompare(second.createdAt)
  ))
}

export function getLevelProgress(totalXp: number) {
  const cappedXp = Math.max(0, totalXp)
  const level = Math.min(MAX_LEVEL, Math.floor(cappedXp / XP_PER_LEVEL) + 1)
  const isMaxLevel = level === MAX_LEVEL
  return {
    level,
    isMaxLevel,
    xpIntoLevel: isMaxLevel ? XP_PER_LEVEL : cappedXp % XP_PER_LEVEL,
    xpToNextLevel: isMaxLevel ? 0 : XP_PER_LEVEL - (cappedXp % XP_PER_LEVEL),
  }
}
