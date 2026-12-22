import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AudioProvider } from '../audio/AudioProvider'
import { StoryScreen } from './StoryScreen'

describe('StoryScreen world map', () => {
  it('keeps all twelve region controls above the public map artwork', () => {
    const html = renderToStaticMarkup(
      <AudioProvider>
        <StoryScreen
          level={1}
          playerNames={{ blue: '青担当', green: '緑担当' }}
          weaponStage={1}
          story={{
            catalog: [],
            choices: [],
            error: null,
            preview: null,
            progress: [],
            openEvent: async () => { throw new Error('not used') },
            choose: async () => '',
          }}
        />
      </AudioProvider>,
    )

    expect(html.match(/data-unlocked=/g)).toHaveLength(12)
    expect(html.match(/aria-pressed=/g)).toHaveLength(12)
    expect(html).toContain('aria-pressed="true"')
    expect(html).toContain('class="world-map__artwork"')
    expect(html).toContain('src="/assets/maps/world-map.png"')
    expect(html).toContain('冒険のはじまり')
    expect(html).toContain('出会いと発見')
    expect(html).toContain('最初の戦い')
    expect(html).toContain('深まる出来事')
    expect(html).toContain('新たな展開')
    expect(html).toContain('本戦')
    expect(html).toContain('決着への道')
    expect(html).toContain('共有選択と決着')
  })
})
