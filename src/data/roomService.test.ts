import { describe, expect, it } from 'vitest'
import { normalizeInviteCode } from './roomService'

describe('normalizeInviteCode', () => {
  it('uppercases and removes ambiguous or unsupported characters', () => {
    expect(normalizeInviteCode('ab-i0o29xyz')).toBe('AB29XY')
  })

  it('limits the invite code to six characters', () => {
    expect(normalizeInviteCode('ABCDEFGH')).toBe('ABCDEF')
  })
})
