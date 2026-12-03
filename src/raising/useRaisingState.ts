import { useCallback, useEffect, useState } from 'react'
import {
  getMonsterAnswerState,
  saveMonsterAnswer,
  subscribeToMonsterAnswers,
  unsubscribeFromMonsterAnswers,
} from '../data/raisingService'
import type { MonsterAnswerState } from '../types/raising'

export function useRaisingState(roomId: string) {
  const [answers, setAnswers] = useState<MonsterAnswerState[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setAnswers(await getMonsterAnswerState(roomId))
      setError(null)
    } catch {
      setError('育成の記録を読み込めませんでした。')
    } finally {
      setIsLoading(false)
    }
  }, [roomId])

  useEffect(() => {
    const timeoutId = window.setTimeout(() => void load(), 0)
    return () => window.clearTimeout(timeoutId)
  }, [load])

  useEffect(() => {
    const channel = subscribeToMonsterAnswers(roomId, () => void load())
    return () => {
      void unsubscribeFromMonsterAnswers(channel)
    }
  }, [load, roomId])

  async function saveAnswer(questionDate: string, answer: string) {
    setIsSaving(true)
    setError(null)
    try {
      await saveMonsterAnswer(roomId, questionDate, answer)
      await load()
    } catch (cause) {
      setError('回答を保存できませんでした。少し待ってからもう一度お試しください。')
      throw cause
    } finally {
      setIsSaving(false)
    }
  }

  return { answers, error, isLoading, isSaving, saveAnswer }
}
