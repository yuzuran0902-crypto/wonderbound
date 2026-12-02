import { describe, expect, it } from 'vitest'
import { NAVIGATION_ITEMS } from './navigation'

describe('NAVIGATION_ITEMS', () => {
  it('contains the five basic game screens in the intended order', () => {
    expect(NAVIGATION_ITEMS.map((item) => item.id)).toEqual([
      'home',
      'journal',
      'story',
      'raising',
      'workshop',
    ])
  })
})
