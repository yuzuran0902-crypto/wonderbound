import { describe, expect, it } from 'vitest'
import { getEvolutionDuration, getEvolutionParticleCount } from './evolutionTiming'

describe('getEvolutionDuration', () => {
  it('keeps full evolution inside the requested four-to-six-second window', () => {
    expect(getEvolutionDuration('weapon', false, false)).toBe(4800)
    expect(getEvolutionDuration('monster', false, false)).toBe(4800)
  })

  it('uses a shorter cue for ordinary growth', () => {
    expect(getEvolutionDuration('growth', false, false)).toBe(1500)
  })

  it('shortens every animation for reduced-motion and power-saving modes', () => {
    expect(getEvolutionDuration('weapon', true, false)).toBe(650)
    expect(getEvolutionDuration('monster', false, true)).toBe(650)
  })

  it('adds particles as full evolution stages rise without burdening compact mode', () => {
    expect(getEvolutionParticleCount('weapon', 2, false)).toBe(14)
    expect(getEvolutionParticleCount('weapon', 7, false)).toBe(24)
    expect(getEvolutionParticleCount('growth', 8, false)).toBe(6)
    expect(getEvolutionParticleCount('monster', 7, true)).toBe(4)
  })
})
