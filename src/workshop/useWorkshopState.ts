import { useCallback, useEffect, useState } from 'react'
import {
  createCraftRecord,
  deleteCraftRecord,
  getCraftRecords,
  subscribeToCraftRecords,
  unsubscribeFromCraftRecords,
  updateCraftRecord,
} from '../data/workshopService'
import type { CraftRecord, CraftRecordInput } from '../types/workshop'

export function useWorkshopState(roomId: string, userId: string) {
  const [records, setRecords] = useState<CraftRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setRecords(await getCraftRecords(roomId))
      setError(null)
    } catch {
      setError('工房の記録を読み込めませんでした。')
    } finally {
      setIsLoading(false)
    }
  }, [roomId])

  useEffect(() => {
    const timeoutId = window.setTimeout(() => void load(), 0)
    return () => window.clearTimeout(timeoutId)
  }, [load])

  useEffect(() => {
    const channel = subscribeToCraftRecords(roomId, () => void load())
    return () => {
      void unsubscribeFromCraftRecords(channel)
    }
  }, [load, roomId])

  const runAction = useCallback(async (action: () => Promise<void>) => {
    setIsSaving(true)
    setError(null)
    try {
      await action()
      await load()
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : ''
      if (message.includes('Photo is too large')) setError('写真は5MB以内にしてください。')
      else if (message.includes('Unsupported photo type')) setError('JPEG、PNG、WebP形式の写真を選んでください。')
      else setError('工房の記録を保存できませんでした。少し待ってからもう一度お試しください。')
      throw cause
    } finally {
      setIsSaving(false)
    }
  }, [load])

  return {
    records,
    error,
    isLoading,
    isSaving,
    create: (input: CraftRecordInput, photo: File | null) => runAction(() => createCraftRecord(roomId, userId, input, photo)),
    update: (record: CraftRecord, input: CraftRecordInput, photo: File | null, removePhoto: boolean) =>
      runAction(() => updateCraftRecord(record, input, photo, removePhoto)),
    remove: (record: CraftRecord) => runAction(() => deleteCraftRecord(record)),
  }
}
