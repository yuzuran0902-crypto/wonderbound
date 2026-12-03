import { describe, expect, it } from 'vitest'
import { getQuestPeriodKey } from './questPeriods'

describe('getQuestPeriodKey', () => {
  it('uses Japan time for daily and monthly periods', () => {
    const date = new Date('2026-12-21T15:30:00.000Z')
    expect(getQuestPeriodKey('daily', date)).toBe('2026-12-22')
    expect(getQuestPeriodKey('monthly', date)).toBe('2026-12')
  })

  it('starts weekly periods on Monday in Japan', () => {
    expect(getQuestPeriodKey('weekly', new Date('2026-12-20T14:59:00.000Z'))).toBe('2026-W51')
    expect(getQuestPeriodKey('weekly', new Date('2026-12-20T15:00:00.000Z'))).toBe('2026-W52')
  })

  it('uses a single lifetime period for free and urgent quests', () => {
    expect(getQuestPeriodKey('free')).toBe('once')
    expect(getQuestPeriodKey('urgent')).toBe('once')
  })
})
