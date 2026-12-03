import { describe, expect, it } from 'vitest'
import {
  getActiveMonster,
  getAvailableQuestionDates,
  getMonsterGrowthStage,
  getQuestionForDate,
  MONSTERS,
} from './raising'
import type { MonsterAnswerState } from '../types/raising'

function pairedAnswer(questionDate: string): MonsterAnswerState {
  return {
    questionDate,
    monsterIndex: 1,
    myAnswer: '自分の回答',
    partnerSubmitted: true,
    partnerAnswer: '相手の回答',
    updatedAt: null,
  }
}

describe('monster raising schedule', () => {
  it('releases six monsters every two months', () => {
    expect(MONSTERS).toHaveLength(6)
    expect(MONSTERS[0].releaseDate).toBe('2026-12-22')
    expect(MONSTERS[5].releaseDate).toBe('2027-10-22')
    expect(MONSTERS[5].endDate).toBe('2027-12-22')
  })

  it('selects the active monster in Japan time', () => {
    expect(getActiveMonster(new Date('2026-12-21T14:59:59Z'))).toBeNull()
    expect(getActiveMonster(new Date('2026-12-21T15:00:00Z'))?.index).toBe(1)
    expect(getActiveMonster(new Date('2027-02-21T15:00:00Z'))?.index).toBe(2)
  })

  it('grows once per week after every three paired answers', () => {
    const answers = ['2026-12-22', '2026-12-23', '2026-12-24'].map(pairedAnswer)
    expect(getMonsterGrowthStage(MONSTERS[0], answers, new Date('2026-12-28T14:59:59Z'))).toBe(1)
    expect(getMonsterGrowthStage(MONSTERS[0], answers, new Date('2026-12-28T15:00:00Z'))).toBe(2)
  })

  it('never penalizes missed days or grows beyond eight stages', () => {
    const answers = Array.from({ length: 30 }, (_, index) => pairedAnswer(`2027-01-${String(index + 1).padStart(2, '0')}`))
    expect(getMonsterGrowthStage(MONSTERS[0], answers, new Date('2027-02-20T15:00:00Z'))).toBe(8)
  })

  it('keeps past questions available and assigns stable prompts', () => {
    expect(getAvailableQuestionDates(MONSTERS[0], new Date('2026-12-23T15:00:00Z'))).toEqual([
      '2026-12-24',
      '2026-12-23',
      '2026-12-22',
    ])
    expect(getQuestionForDate('2026-12-22')).toBe(getQuestionForDate('2026-12-22'))
  })
})
