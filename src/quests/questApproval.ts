import type { QuestApprovalRequest } from '../types/quest'

export function getPendingQuestRequests(requests: QuestApprovalRequest[]) {
  return requests.filter((request) => request.status === 'pending')
}

export function getRequestsForPartnerReview(requests: QuestApprovalRequest[], userId: string) {
  return getPendingQuestRequests(requests).filter((request) => request.requestedBy !== userId)
}

export function getQuestRequestForPeriod(
  requests: QuestApprovalRequest[],
  questId: string,
  periodKey: string,
) {
  return requests.find((request) => request.questId === questId && request.periodKey === periodKey)
}
