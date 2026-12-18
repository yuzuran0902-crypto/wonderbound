export function getEvolutionDuration(
  kind: 'weapon' | 'monster' | 'growth',
  reducedMotion: boolean,
  powerSaving: boolean,
) {
  if (reducedMotion || powerSaving) return 650
  return kind === 'growth' ? 1500 : 4800
}

export function getEvolutionParticleCount(
  kind: 'weapon' | 'monster' | 'growth',
  intensity: number,
  compact: boolean,
) {
  if (compact) return 4
  if (kind === 'growth') return 6
  return Math.min(24, 10 + Math.max(1, intensity) * 2)
}
