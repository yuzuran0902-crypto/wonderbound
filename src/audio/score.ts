export type GameSound = 'navigate' | 'story' | 'confirm' | 'battle' | 'evolution'

export type SoundTone = {
  midi: number
  offset: number
  duration: number
  gain: number
  wave: 'sine' | 'triangle' | 'square' | 'sawtooth'
}

export const MAIN_THEME = {
  tempo: 92,
  green: [
    67, null, 71, 74, 69, null, 72, 76,
    71, 69, 67, null, 74, 72, 71, null,
    67, 69, 71, 74, 76, null, 74, 71,
    72, 71, 69, null, 66, 69, 67, null,
  ],
  blue: [
    55, null, null, null, 62, null, null, null,
    59, null, null, null, 60, null, null, null,
    55, null, null, null, 64, null, null, null,
    62, null, null, null, 50, null, 55, null,
  ],
} as const

export const THEME_STEP_SECONDS = 60 / MAIN_THEME.tempo / 2

export const SOUND_PATTERNS: Record<GameSound, readonly SoundTone[]> = {
  navigate: [
    { midi: 72, offset: 0, duration: 0.06, gain: 0.026, wave: 'triangle' },
    { midi: 76, offset: 0.055, duration: 0.08, gain: 0.022, wave: 'sine' },
  ],
  story: [
    { midi: 67, offset: 0, duration: 0.12, gain: 0.028, wave: 'sine' },
    { midi: 74, offset: 0.09, duration: 0.18, gain: 0.024, wave: 'triangle' },
  ],
  confirm: [
    { midi: 67, offset: 0, duration: 0.1, gain: 0.03, wave: 'triangle' },
    { midi: 71, offset: 0.075, duration: 0.12, gain: 0.028, wave: 'triangle' },
    { midi: 74, offset: 0.15, duration: 0.2, gain: 0.026, wave: 'sine' },
  ],
  battle: [
    { midi: 50, offset: 0, duration: 0.1, gain: 0.038, wave: 'sawtooth' },
    { midi: 45, offset: 0.07, duration: 0.13, gain: 0.035, wave: 'square' },
    { midi: 55, offset: 0.16, duration: 0.18, gain: 0.028, wave: 'triangle' },
  ],
  evolution: [
    { midi: 60, offset: 0, duration: 0.16, gain: 0.026, wave: 'sine' },
    { midi: 67, offset: 0.12, duration: 0.2, gain: 0.028, wave: 'triangle' },
    { midi: 72, offset: 0.26, duration: 0.18, gain: 0.03, wave: 'sine' },
    { midi: 79, offset: 0.44, duration: 0.2, gain: 0.025, wave: 'triangle' },
  ],
}

export function midiToFrequency(midi: number) {
  return 440 * (2 ** ((midi - 69) / 12))
}
