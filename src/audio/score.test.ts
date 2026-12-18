import { describe, expect, it } from 'vitest'
import { MAIN_THEME, midiToFrequency, SOUND_PATTERNS } from './score'

describe('game audio score', () => {
  it('keeps the two main-theme voices aligned and distinct', () => {
    const greenNotes = MAIN_THEME.green.flatMap((note) => note === null ? [] : [note])
    const blueNotes = MAIN_THEME.blue.flatMap((note) => note === null ? [] : [note])
    expect(MAIN_THEME.green).toHaveLength(32)
    expect(MAIN_THEME.blue).toHaveLength(MAIN_THEME.green.length)
    expect(Math.min(...greenNotes)).toBeGreaterThan(Math.max(...blueNotes))
  })

  it('converts the concert pitch reference accurately', () => {
    expect(midiToFrequency(69)).toBe(440)
    expect(midiToFrequency(81)).toBe(880)
  })

  it('provides short, quiet patterns for every required effect', () => {
    expect(Object.keys(SOUND_PATTERNS)).toEqual(['navigate', 'story', 'confirm', 'battle', 'evolution'])
    Object.values(SOUND_PATTERNS).flat().forEach((tone) => {
      expect(tone.duration).toBeLessThanOrEqual(0.2)
      expect(tone.gain).toBeLessThan(0.05)
    })
  })
})
