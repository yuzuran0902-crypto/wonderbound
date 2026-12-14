import { createContext, useContext } from 'react'
import type { GameSound } from './score'

export type GameAudioContextValue = {
  effectsVolume: number
  isMuted: boolean
  musicVolume: number
  play: (sound: GameSound) => void
  setEffectsVolume: (volume: number) => void
  setMusicVolume: (volume: number) => void
  toggle: () => void
  unlock: () => void
}

export const GameAudioContext = createContext<GameAudioContextValue | null>(null)

export function useGameAudio() {
  const value = useContext(GameAudioContext)
  if (!value) throw new Error('useGameAudio must be used within AudioProvider')
  return value
}
