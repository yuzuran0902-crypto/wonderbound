import { describe, expect, it } from 'vitest'
import {
  getBattleKind,
  getBattleStartingStats,
  getCommandTimingConfig,
  getCommandsForCharacter,
  getEnemyIntent,
  getEnemyStage,
  resolveBattleTurn,
  stableBattleSeed,
} from './cooperativeBattle'

describe('cooperative battle rules', () => {
  it('offers four distinct commands to each character', () => {
    expect(getCommandsForCharacter('green_swordsman').map((command) => command.label)).toEqual(['疾風斬り', '一閃', '破砕撃', '守護'])
    expect(getCommandsForCharacter('blue_mage').map((command) => command.label)).toEqual(['魔弾', '魔力解放', '魔力付与', '結界'])
  })

  it('keeps high-power commands riskier and varies the target position', () => {
    const stable = getCommandTimingConfig('gale_slash', 'normal', 8, 1)
    const risky = getCommandTimingConfig('single_stroke', 'normal', 8, 1)
    expect(risky.width).toBeLessThan(stable.width)
    expect(getCommandTimingConfig('gale_slash', 'normal', 8, 2).center).not.toBe(stable.center)
  })

  it('gives decisive battles a third enemy stage without only inflating hit points', () => {
    expect(getBattleKind('region_01_event_03')).toBe('skirmish')
    expect(getBattleKind('region_01_event_06')).toBe('decisive')
    const decisive = getBattleStartingStats('decisive')
    expect(decisive.stages).toBe(3)
    expect(getEnemyStage(300, decisive.enemyHp, decisive.stages)).toBe(3)
  })

  it('activates a discovered combo only when both players succeed', () => {
    const combo = resolveBattleTurn({
      actions: [
        { character: 'green_swordsman', command: 'single_stroke', judgement: 'hit' },
        { character: 'blue_mage', command: 'mana_enchant', judgement: 'perfect' },
      ],
      enemyIntent: 'normal',
      weaponStage: 1,
    })
    expect(combo.comboLabel).toBe('蒼翠の一閃')
    expect(combo.damageDealt).toBeGreaterThan(150)

    const failed = resolveBattleTurn({
      actions: [
        { character: 'green_swordsman', command: 'single_stroke', judgement: 'miss' },
        { character: 'blue_mage', command: 'mana_enchant', judgement: 'perfect' },
      ],
      enemyIntent: 'normal',
      weaponStage: 1,
    })
    expect(failed.comboLabel).toBeNull()
  })

  it('uses weapon evolution and defensive coordination in the result', () => {
    const base = resolveBattleTurn({
      actions: [{ character: 'green_swordsman', command: 'gale_slash', judgement: 'hit' }],
      enemyIntent: 'normal',
      weaponStage: 1,
    })
    const evolved = resolveBattleTurn({
      actions: [{ character: 'green_swordsman', command: 'gale_slash', judgement: 'hit' }],
      enemyIntent: 'normal',
      weaponStage: 7,
    })
    const guarded = resolveBattleTurn({
      actions: [
        { character: 'green_swordsman', command: 'guardian', judgement: 'hit' },
        { character: 'blue_mage', command: 'barrier', judgement: 'hit' },
      ],
      enemyIntent: 'heavy',
      weaponStage: 1,
    })
    expect(evolved.damageDealt).toBeGreaterThan(base.damageDealt)
    expect(guarded.comboLabel).toBe('双護結界')
    expect(guarded.damageTaken).toBeLessThan(5)
  })

  it('keeps all 24 stable-command battles within the target action ranges', () => {
    for (let region = 1; region <= 12; region += 1) {
      for (const event of [3, 6]) {
        const key = `region_${String(region).padStart(2, '0')}_event_${String(event).padStart(2, '0')}`
        const kind = getBattleKind(key)
        const stats = getBattleStartingStats(kind)
        const seed = stableBattleSeed(key)
        let enemyHp = stats.enemyHp
        let turn = 0
        while (enemyHp > 0 && turn < 30) {
          turn += 1
          const stage = getEnemyStage(enemyHp, stats.enemyHp, stats.stages)
          const resolution = resolveBattleTurn({
            actions: [
              { character: 'green_swordsman', command: 'gale_slash', judgement: 'hit' },
              { character: 'blue_mage', command: 'magic_bolt', judgement: 'hit' },
            ],
            enemyIntent: getEnemyIntent(seed, turn, stage),
            weaponStage: 1,
          })
          enemyHp -= resolution.damageDealt
        }
        expect(turn).toBeGreaterThanOrEqual(kind === 'decisive' ? 12 : 8)
        expect(turn).toBeLessThanOrEqual(kind === 'decisive' ? 18 : 12)
      }
    }
  })
})
