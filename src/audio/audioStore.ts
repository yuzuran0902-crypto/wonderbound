import { createContext, useContext } from 'react'
import type { GameSound } from './score'

export type GameAudioContextValue = {
  isMuted: boolean
  play: (sound: GameSound) => void
  toggle: () => void
  unlock: () => void
}

export const GameAudioContext = createContext<GameAudioContextValue | null>(null)

export function useGameAudio() {
  const value = useContext(GameAudioContext)
  if (!value) throw new Error('useGameAudio must be used within AudioProvider')
  return value
}
