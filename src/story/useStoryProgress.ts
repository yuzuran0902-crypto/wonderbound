import { useCallback, useEffect, useState } from 'react'
import {
  getStoryState,
  openStoryEvent,
  saveStoryChoice,
  subscribeToStoryProgress,
  unsubscribeFromStoryProgress,
} from '../data/storyService'
import type { StoryCatalogEntry, StoryChoiceRecord, StoryEventContent, StoryEventProgress } from '../types/story'

export function useStoryProgress(roomId: string) {
  const [progress, setProgress] = useState<StoryEventProgress[]>([])
  const [catalog, setCatalog] = useState<StoryCatalogEntry[]>([])
  const [choices, setChoices] = useState<StoryChoiceRecord[]>([])
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const state = await getStoryState(roomId)
      setProgress(state.progress)
      setCatalog(state.catalog)
      setChoices(state.choices)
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

  async function openEvent(eventKey: string): Promise<StoryEventContent> {
    try {
      const content = await openStoryEvent(roomId, eventKey)
      await load()
      return content
    } catch (cause) {
      setError('物語を開けませんでした。時間をおいて、もう一度お試しください。')
      throw cause
    }
  }

  async function choose(eventKey: string, choiceKey: string) {
    try {
      const savedChoice = await saveStoryChoice(roomId, eventKey, choiceKey)
      await load()
      return savedChoice
    } catch (cause) {
      setError('選択を記録できませんでした。もう一度お試しください。')
      throw cause
    }
  }

  return { catalog, choices, error, progress, openEvent, choose }
}
