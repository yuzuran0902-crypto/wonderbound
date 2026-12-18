import { useCallback, useEffect, useState } from 'react'

const REDUCED_MOTION_KEY = 'wonderbound:reduced-motion'
const POWER_SAVING_KEY = 'wonderbound:power-saving'
const PREFERENCE_EVENT = 'wonderbound:display-preferences'

function readBoolean(key: string) {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(key) === 'true'
  } catch {
    return false
  }
}

function writeBoolean(key: string, value: boolean) {
  try {
    window.localStorage.setItem(key, String(value))
    window.dispatchEvent(new Event(PREFERENCE_EVENT))
  } catch {
    // The preference still applies until this page is closed.
  }
}

export function useDisplayPreferences() {
  const [reducedMotion, setReducedMotionState] = useState(() => readBoolean(REDUCED_MOTION_KEY))
  const [powerSaving, setPowerSavingState] = useState(() => readBoolean(POWER_SAVING_KEY))
  const [systemReducedMotion, setSystemReducedMotion] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => {
      setReducedMotionState(readBoolean(REDUCED_MOTION_KEY))
      setPowerSavingState(readBoolean(POWER_SAVING_KEY))
      setSystemReducedMotion(media.matches)
    }
    window.addEventListener(PREFERENCE_EVENT, sync)
    media.addEventListener('change', sync)
    return () => {
      window.removeEventListener(PREFERENCE_EVENT, sync)
      media.removeEventListener('change', sync)
    }
  }, [])

  const setReducedMotion = useCallback((value: boolean) => {
    setReducedMotionState(value)
    writeBoolean(REDUCED_MOTION_KEY, value)
  }, [])
  const setPowerSaving = useCallback((value: boolean) => {
    setPowerSavingState(value)
    writeBoolean(POWER_SAVING_KEY, value)
  }, [])

  return {
    reducedMotion: reducedMotion || systemReducedMotion,
    reducedMotionSetting: reducedMotion,
    powerSaving,
    setReducedMotion,
    setPowerSaving,
  }
}
