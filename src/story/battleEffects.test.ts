import { describe, expect, it } from 'vitest'
import { getBattleEffectPaths } from './battleEffects'

describe('getBattleEffectPaths', () => {
  it('returns one primary, reaction, and accent effect deterministically', () => {
    const effects = getBattleEffectPaths('region_01_event_01', 2)

    expect(effects).toHaveLength(3)
    expect(effects[0]).toMatch(/battle-effect-(slash|magic-bolt)\.png$/)
    expect(effects[1]).toMatch(/battle-effect-(impact|shield)\.png$/)
    expect(effects[2]).toMatch(/battle-effect-(sparks|dust|speed-lines|victory-glow)\.png$/)
    expect(getBattleEffectPaths('region_01_event_01', 2)).toEqual(effects)
  })

  it('keeps every common effect available across story scenes', () => {
    const paths = new Set(
      Array.from({ length: 64 }, (_, index) => getBattleEffectPaths(`event_${index}`, index)).flat(),
    )

    expect(paths).toEqual(new Set([
      'assets/effects/battle-effect-slash.png',
      'assets/effects/battle-effect-magic-bolt.png',
      'assets/effects/battle-effect-impact.png',
      'assets/effects/battle-effect-shield.png',
      'assets/effects/battle-effect-sparks.png',
      'assets/effects/battle-effect-dust.png',
      'assets/effects/battle-effect-speed-lines.png',
      'assets/effects/battle-effect-victory-glow.png',
    ]))
  })
})
