const PRIMARY_EFFECTS = [
  'assets/effects/battle-effect-slash.png',
  'assets/effects/battle-effect-magic-bolt.png',
] as const

const REACTION_EFFECTS = [
  'assets/effects/battle-effect-impact.png',
  'assets/effects/battle-effect-shield.png',
] as const

const ACCENT_EFFECTS = [
  'assets/effects/battle-effect-sparks.png',
  'assets/effects/battle-effect-dust.png',
  'assets/effects/battle-effect-speed-lines.png',
  'assets/effects/battle-effect-victory-glow.png',
] as const

function battleSeed(eventKey: string, sceneIndex: number) {
  let seed = sceneIndex >>> 0
  for (const character of eventKey) seed = (Math.imul(seed, 31) + character.charCodeAt(0)) >>> 0
  return seed
}

export function getBattleEffectPaths(eventKey: string, sceneIndex: number) {
  const seed = battleSeed(eventKey, sceneIndex)
  return [
    PRIMARY_EFFECTS[seed % PRIMARY_EFFECTS.length],
    REACTION_EFFECTS[Math.floor(seed / PRIMARY_EFFECTS.length) % REACTION_EFFECTS.length],
    ACCENT_EFFECTS[Math.floor(seed / (PRIMARY_EFFECTS.length * REACTION_EFFECTS.length)) % ACCENT_EFFECTS.length],
  ] as const
}
