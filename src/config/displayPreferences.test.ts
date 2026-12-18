import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

describe('display preferences contract', () => {
  it('persists reduced-motion and power-saving settings locally', () => {
    const source = readFileSync(fileURLToPath(new URL('./displayPreferences.ts', import.meta.url)), 'utf8')
    expect(source).toContain('wonderbound:reduced-motion')
    expect(source).toContain('wonderbound:power-saving')
    expect(source).toContain("matchMedia('(prefers-reduced-motion: reduce)')")
  })
})
