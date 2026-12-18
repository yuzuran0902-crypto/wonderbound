import { useCallback, useEffect, useMemo, useState } from 'react'
import { getLevelProgress } from '../config/quests'
import {
  approveAllQuestRequests,
  approveQuestRequest,
  cancelQuestRequest,
  createQuest,
  deleteQuest,
  getQuestState,
  rejectQuestRequest,
  requestQuestCompletion,
  subscribeToQuests,
  unsubscribeFromQuests,
  updateQuest,
} from '../data/questService'
import type { QuestState, QuestType } from '../types/quest'

const EMPTY_STATE: QuestState = { quests: [], completions: [], approvalRequests: [], totalXp: 0 }

export function useQuestState(roomId: string, userId: string) {
  const [state, setState] = useState<QuestState>(EMPTY_STATE)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setState(await getQuestState(roomId))
      setError(null)
    } catch {
      setError('手帳を読み込めませんでした。通信状況を確認してください。')
    } finally {
      setIsLoading(false)
    }
  }, [roomId])

  useEffect(() => {
    const timeoutId = window.setTimeout(() => void load(), 0)
    return () => window.clearTimeout(timeoutId)
  }, [load])

  useEffect(() => {
    const channel = subscribeToQuests(roomId, () => void load())
    return () => {
      void unsubscribeFromQuests(channel)
    }
  }, [load, roomId])

  const runAction = useCallback(async (action: () => Promise<void>) => {
    setError(null)
    try {
      await action()
      await load()
    } catch (actionError) {
      const message = actionError instanceof Error ? actionError.message : ''
      if (message.includes('duplicate key')) {
        setError('このクエストは、今回の期間ですでに達成済みです。')
      } else if (message.includes('completion history or pending approval') || message.includes('Completed quest type cannot be changed')) {
        setError('達成記録または承認待ちのあるクエストは、種類を変更できません。')
      } else {
        setError('手帳を更新できませんでした。少し待ってからもう一度お試しください。')
      }
      throw actionError
    }
  }, [load])

  const actions = useMemo(() => ({
    create: (title: string, type: QuestType) => runAction(() => createQuest(roomId, userId, title, type)),
    update: (questId: string, title: string, type: QuestType) => runAction(() => updateQuest(questId, title, type)),
    remove: (questId: string) => runAction(() => deleteQuest(questId)),
    requestCompletion: (questId: string) => runAction(() => requestQuestCompletion(questId)),
    approveRequest: (requestId: string) => runAction(() => approveQuestRequest(requestId)),
    approveAll: () => runAction(() => approveAllQuestRequests(roomId)),
    rejectRequest: (requestId: string) => runAction(() => rejectQuestRequest(requestId)),
    cancelRequest: (requestId: string) => runAction(() => cancelQuestRequest(requestId)),
  }), [roomId, runAction, userId])

  return {
    ...state,
    ...getLevelProgress(state.totalXp),
    currentUserId: userId,
    actions,
    error,
    isLoading,
  }
}
