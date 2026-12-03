import { describe, expect, it } from 'vitest'
import { getFriendlyAuthError } from './authErrors'

describe('getFriendlyAuthError', () => {
  it('explains the hosted email limit for 429 responses', () => {
    const result = getFriendlyAuthError({ status: 429, code: 'over_email_send_rate_limit' })
    expect(result.isRateLimited).toBe(true)
    expect(result.message).toContain('1時間に2通')
  })

  it('uses a generic message for unrelated failures', () => {
    expect(getFriendlyAuthError(new Error('network failed')).isRateLimited).toBe(false)
  })
})
