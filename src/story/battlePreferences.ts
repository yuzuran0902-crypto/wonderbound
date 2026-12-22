import { useCallback, useEffect, useState } from 'react'

export type BattleDifficulty = 'easy' | 'normal' | 'hard'

const STORAGE_KEY = 'wonderbound:battle-difficulty'
const PREFERENCE_EVENT = 'wonderbound:battle-difficulty-change'
const DIFFICULTIES = new Set<BattleDifficulty>(['easy', 'normal', 'hard'])

export const BATTLE_DIFFICULTY_LABELS: Record<BattleDifficulty, string> = {
  easy: 'やさしい',
  normal: '標準',
  hard: 'むずかしい',
}

function readDifficulty(): BattleDifficulty {
  if (typeof window === 'undefined') return 'normal'
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY) as BattleDifficulty | null
    return saved && DIFFICULTIES.has(saved) ? saved : 'normal'
  } catch {
    return 'normal'
  }
}

function writeDifficulty(difficulty: BattleDifficulty) {
  try {
    window.localStorage.setItem(STORAGE_KEY, difficulty)
    window.dispatchEvent(new Event(PREFERENCE_EVENT))
  } catch {
    // Keep the selected value until this page is closed when storage is unavailable.
  }
}

export function useBattleDifficulty() {
  const [difficulty, setDifficultyState] = useState<BattleDifficulty>(readDifficulty)

  useEffect(() => {
    const sync = () => setDifficultyState(readDifficulty())
    window.addEventListener(PREFERENCE_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(PREFERENCE_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  const setDifficulty = useCallback((next: BattleDifficulty) => {
    setDifficultyState(next)
    writeDifficulty(next)
  }, [])

  return { difficulty, setDifficulty }
}
