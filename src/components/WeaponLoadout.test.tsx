import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { WeaponLoadout } from './WeaponLoadout'

describe('WeaponLoadout', () => {
  it('renders both public wooden starter weapons as separate layers', () => {
    const html = renderToStaticMarkup(<WeaponLoadout stage={1} />)
    expect(html).toContain('assets/weapons/weapon-sword-stage-01.png')
    expect(html).toContain('assets/weapons/weapon-staff-stage-01.png')
  })

  it('keeps a CSS fallback while protected evolved artwork is loading', () => {
    const html = renderToStaticMarkup(<WeaponLoadout stage={7} />)
    expect(html).toContain('weapon-icon--sword')
    expect(html).toContain('weapon-icon--staff')
  })
})
