import { describe, expect, it } from 'vitest'
import type { QuestApprovalRequest } from '../types/quest'
import { getPendingQuestRequests, getQuestRequestForPeriod, getRequestsForPartnerReview } from './questApproval'

const request = (overrides: Partial<QuestApprovalRequest> = {}): QuestApprovalRequest => ({
  id: 'request-1',
  questId: 'quest-1',
  roomId: 'room-1',
  periodKey: '2026-12-22',
  xpPending: 5,
  requestedBy: 'user-1',
  status: 'pending',
  requestedAt: '2026-12-22T00:00:00Z',
  reviewedBy: null,
  reviewedAt: null,
  ...overrides,
})

describe('quest approval state', () => {
  it('keeps expired-period requests pending until the partner reviews them', () => {
    const oldRequest = request({ periodKey: '2026-12-22' })
    expect(getPendingQuestRequests([oldRequest])).toEqual([oldRequest])
  })

  it('never offers a request to its own requester for approval', () => {
    const requests = [request(), request({ id: 'request-2', requestedBy: 'user-2' })]
    expect(getRequestsForPartnerReview(requests, 'user-1').map((item) => item.id)).toEqual(['request-2'])
  })

  it('separates the same quest across period keys', () => {
    const requests = [request(), request({ id: 'request-2', periodKey: '2026-12-23' })]
    expect(getQuestRequestForPeriod(requests, 'quest-1', '2026-12-23')?.id).toBe('request-2')
  })
})
