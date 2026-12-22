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
    expect(html).toContain('戦闘練習')
    expect(html).toContain('戦闘を試す')
    expect(html).toContain('やさしい')
    expect(html).toContain('標準')
    expect(html).toContain('むずかしい')
    expect(html).toContain('1人で操作練習')
    expect(html).toContain('2人で連携練習')
    expect(html).toContain('物語・経験値・進行状況に影響しません')
  })
})
