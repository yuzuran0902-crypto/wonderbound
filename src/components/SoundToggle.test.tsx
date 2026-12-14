import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AudioProvider } from '../audio/AudioProvider'
import { SoundToggle } from './SoundToggle'

describe('SoundToggle', () => {
  it('announces the enabled sound state without starting playback', () => {
    const html = renderToStaticMarkup(
      <AudioProvider>
        <SoundToggle />
      </AudioProvider>,
    )

    expect(html).toContain('aria-label="音を消す"')
    expect(html).toContain('aria-pressed="true"')
    expect(html).toContain('音 ON')
  })
})
