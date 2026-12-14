import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AudioProvider } from '../audio/AudioProvider'
import { SettingsScreen } from './SettingsScreen'

describe('SettingsScreen', () => {
  it('shows the saved role and separate music and effects controls', () => {
    const html = renderToStaticMarkup(
      <AudioProvider>
        <SettingsScreen characterKey="blue_mage" onClose={() => undefined} onSignOut={async () => undefined} />
      </AudioProvider>,
    )

    expect(html).toContain('青の魔法使い')
    expect(html).toContain('BGM音量')
    expect(html).toContain('効果音量')
    expect(html).toContain('音 ON')
  })
})
