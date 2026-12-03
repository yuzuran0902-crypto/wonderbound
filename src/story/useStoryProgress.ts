import { useCallback, useEffect, useState } from 'react'
import {
  getStoryProgress,
  markStoryEventViewed,
  subscribeToStoryProgress,
  unsubscribeFromStoryProgress,
} from '../data/storyService'
import type { StoryEventProgress } from '../types/story'

export function useStoryProgress(roomId: string) {
  const [progress, setProgress] = useState<StoryEventProgress[]>([])
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setProgress(await getStoryProgress(roomId))
      setError(null)
    } catch {
      setError('物語の記録を読み込めませんでした。')
    }
  }, [roomId])

  useEffect(() => {
    const timeoutId = window.setTimeout(() => void load(), 0)
    return () => window.clearTimeout(timeoutId)
  }, [load])

  useEffect(() => {
    const channel = subscribeToStoryProgress(roomId, () => void load())
    return () => {
      void unsubscribeFromStoryProgress(channel)
    }
  }, [load, roomId])

  return {
    error,
    progress,
    markViewed: async (eventKey: string) => {
      try {
        await markStoryEventViewed(roomId, eventKey)
        await load()
      } catch (cause) {
        setError('物語を開けませんでした。時間をおいて、もう一度お試しください。')
        throw cause
      }
    },
  }
}
