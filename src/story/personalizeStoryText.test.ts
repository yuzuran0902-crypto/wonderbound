import { describe, expect, it } from 'vitest'
import { personalizeStoryText } from './personalizeStoryText'

const names = { green: 'ゆず', blue: 'らん' }

describe('personalizeStoryText', () => {
  it('replaces role labels with the assigned player names', () => {
    expect(personalizeStoryText('緑の剣士と青の魔法使い。', names)).toBe('ゆずとらん。')
    expect(personalizeStoryText('緑の子が青の子を見る。', names)).toBe('ゆずがらんを見る。')
  })

  it('does not reinterpret replacement characters inside player names', () => {
    expect(personalizeStoryText('緑の剣士。', { green: '$&', blue: '青' })).toBe('$&。')
  })
})
