import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { GameAudioContext } from './audioStore'
import type { GameAudioContextValue } from './audioStore'
import type { GameSound } from './score'

const MUTED_STORAGE_KEY = 'wonderbound:audio-muted'
type GameAudioEngine = typeof import('./gameAudio')['gameAudio']
let audioPromise: Promise<GameAudioEngine> | null = null

function loadAudio() {
  audioPromise ??= import('./gameAudio')
    .then((module) => module.gameAudio)
    .catch((cause) => {
      audioPromise = null
      throw cause
    })
  return audioPromise
}

function updateLoadedAudio(update: (audio: GameAudioEngine) => void) {
  if (audioPromise) void audioPromise.then(update).catch(() => undefined)
}

function readMutedPreference() {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(MUTED_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

function writeMutedPreference(isMuted: boolean) {
  try {
    window.localStorage.setItem(MUTED_STORAGE_KEY, String(isMuted))
  } catch {
    // Audio still works when storage is unavailable.
  }
}

export function AudioProvider({ children }: { children: ReactNode }) {
  const [isMuted, setIsMuted] = useState(readMutedPreference)
  const mutedRef = useRef(isMuted)

  useEffect(() => {
    mutedRef.current = isMuted
    updateLoadedAudio((audio) => audio.setMuted(isMuted))
  }, [isMuted])

  useEffect(() => {
    const handleVisibility = () => updateLoadedAudio((audio) => audio.setPageHidden(document.hidden))
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [])

  const play = useCallback((sound: GameSound) => {
    updateLoadedAudio((audio) => audio.play(sound))
  }, [])
  const unlock = useCallback(() => {
    const muted = mutedRef.current
    void loadAudio().then((audio) => {
      audio.setMuted(muted)
      audio.unlock()
    }).catch(() => undefined)
  }, [])
  const toggle = useCallback(() => {
    const nextMuted = !mutedRef.current
    mutedRef.current = nextMuted
    writeMutedPreference(nextMuted)
    setIsMuted(nextMuted)
    if (nextMuted) updateLoadedAudio((audio) => audio.setMuted(true))
    else void loadAudio().then((audio) => {
      audio.setMuted(false)
      audio.unlock()
    }).catch(() => undefined)
  }, [])

  const value = useMemo<GameAudioContextValue>(
    () => ({ isMuted, play, toggle, unlock }),
    [isMuted, play, toggle, unlock],
  )

  return <GameAudioContext.Provider value={value}>{children}</GameAudioContext.Provider>
}
