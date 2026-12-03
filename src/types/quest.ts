export type QuestType = 'daily' | 'weekly' | 'monthly' | 'free' | 'urgent'

export type Quest = {
  id: string
  roomId: string
  title: string
  type: QuestType
  createdBy: string
  createdAt: string
  updatedAt: string
}

export type QuestCompletion = {
  id: string
  questId: string
  periodKey: string
  xpAwarded: number
  completedBy: string
  completedAt: string
}

export type QuestState = {
  quests: Quest[]
  completions: QuestCompletion[]
  totalXp: number
}
