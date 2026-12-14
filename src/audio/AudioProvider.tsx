import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { GameAudioContext } from './audioStore'
import type { GameAudioContextValue } from './audioStore'
import type { GameSound } from './score'

const MUTED_STORAGE_KEY = 'wonderbound:audio-muted'
const MUSIC_VOLUME_STORAGE_KEY = 'wonderbound:audio-music-volume'
const EFFECTS_VOLUME_STORAGE_KEY = 'wonderbound:audio-effects-volume'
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

function readVolumePreference(key: string) {
  if (typeof window === 'undefined') return 1
  try {
    const value = Number(window.localStorage.getItem(key))
    return Number.isFinite(value) && value >= 0 && value <= 1 ? value : 1
  } catch {
    return 1
  }
}

function writeVolumePreference(key: string, volume: number) {
  try {
    window.localStorage.setItem(key, String(volume))
  } catch {
    // Audio still works when storage is unavailable.
  }
}

export function AudioProvider({ children }: { children: ReactNode }) {
  const [isMuted, setIsMuted] = useState(readMutedPreference)
  const [musicVolume, setMusicVolumeState] = useState(() => readVolumePreference(MUSIC_VOLUME_STORAGE_KEY))
  const [effectsVolume, setEffectsVolumeState] = useState(() => readVolumePreference(EFFECTS_VOLUME_STORAGE_KEY))
  const mutedRef = useRef(isMuted)
  const musicVolumeRef = useRef(musicVolume)
  const effectsVolumeRef = useRef(effectsVolume)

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
      audio.setMusicVolume(musicVolumeRef.current)
      audio.setEffectsVolume(effectsVolumeRef.current)
      audio.setMuted(muted)
      audio.unlock()
    }).catch(() => undefined)
  }, [])
  const setMusicVolume = useCallback((volume: number) => {
    const nextVolume = Math.min(1, Math.max(0, volume))
    musicVolumeRef.current = nextVolume
    writeVolumePreference(MUSIC_VOLUME_STORAGE_KEY, nextVolume)
    setMusicVolumeState(nextVolume)
    updateLoadedAudio((audio) => audio.setMusicVolume(nextVolume))
  }, [])
  const setEffectsVolume = useCallback((volume: number) => {
    const nextVolume = Math.min(1, Math.max(0, volume))
    effectsVolumeRef.current = nextVolume
    writeVolumePreference(EFFECTS_VOLUME_STORAGE_KEY, nextVolume)
    setEffectsVolumeState(nextVolume)
    updateLoadedAudio((audio) => audio.setEffectsVolume(nextVolume))
  }, [])
  const toggle = useCallback(() => {
    const nextMuted = !mutedRef.current
    mutedRef.current = nextMuted
    writeMutedPreference(nextMuted)
    setIsMuted(nextMuted)
    if (nextMuted) updateLoadedAudio((audio) => audio.setMuted(true))
    else void loadAudio().then((audio) => {
      audio.setMusicVolume(musicVolumeRef.current)
      audio.setEffectsVolume(effectsVolumeRef.current)
      audio.setMuted(false)
      audio.unlock()
    }).catch(() => undefined)
  }, [])

  const value = useMemo<GameAudioContextValue>(
    () => ({ effectsVolume, isMuted, musicVolume, play, setEffectsVolume, setMusicVolume, toggle, unlock }),
    [effectsVolume, isMuted, musicVolume, play, setEffectsVolume, setMusicVolume, toggle, unlock],
  )

  return <GameAudioContext.Provider value={value}>{children}</GameAudioContext.Provider>
}
