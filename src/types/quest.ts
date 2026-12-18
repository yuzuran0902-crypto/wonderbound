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

export type QuestApprovalStatus = 'pending' | 'approved' | 'rejected' | 'cancelled'

export type QuestApprovalRequest = {
  id: string
  questId: string
  roomId: string
  periodKey: string
  xpPending: number
  requestedBy: string
  status: QuestApprovalStatus
  requestedAt: string
  reviewedBy: string | null
  reviewedAt: string | null
}

export type QuestState = {
  quests: Quest[]
  completions: QuestCompletion[]
  approvalRequests: QuestApprovalRequest[]
  totalXp: number
}
