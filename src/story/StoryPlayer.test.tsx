import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { AudioProvider } from '../audio/AudioProvider'
import { StoryPlayer } from './StoryPlayer'

describe('StoryPlayer return controls', () => {
  it('offers a clearly labelled way back to the story screen', () => {
    const html = renderToStaticMarkup(
      <AudioProvider>
        <StoryPlayer
          content={{
            eventKey: 'opening',
            kind: 'opening',
            regionLabel: null,
            title: '物語',
            scenes: [{ id: 'scene-1', type: 'narration', text: '場面', backdrop: 'opening' }],
          }}
          initialChoice={null}
          onChoose={async () => ''}
          onClose={vi.fn()}
          playerNames={{ blue: '青担当', green: '緑担当' }}
          weaponStage={1}
        />
      </AudioProvider>,
    )

    expect(html.match(/ストーリーに戻る/g)).toHaveLength(3)
    expect(html).toContain('class="story-player__return"')
  })

  it('requires the timing battle before a battle scene can continue', () => {
    const html = renderToStaticMarkup(
      <AudioProvider>
        <StoryPlayer
          content={{
            eventKey: 'region-event',
            kind: 'region',
            regionLabel: '地域',
            title: '挑戦',
            scenes: [{ id: 'battle-1', type: 'battle', text: '戦闘', backdrop: 'battle' }],
          }}
          initialChoice={null}
          onChoose={async () => ''}
          onClose={vi.fn()}
          playerNames={{ blue: '青担当', green: '緑担当' }}
          weaponStage={1}
        />
      </AudioProvider>,
    )

    expect(html).toContain('協力コマンドバトル')
    expect(html).toContain('疾風斬り')
    expect(html).toContain('一閃')
    expect(html).toContain('disabled=""')
    expect(html).toContain('戦闘中')
  })

  it('offers a disabled previous-scene control on the first scene and a lightweight map prop', () => {
    const html = renderToStaticMarkup(
      <AudioProvider>
        <StoryPlayer
          content={{
            eventKey: 'opening',
            kind: 'opening',
            regionLabel: null,
            title: '物語',
            scenes: [{ id: 'opening_rev3_scene_01', type: 'narration', text: '地図', backdrop: 'night' }],
          }}
          initialChoice={null}
          onChoose={async () => ''}
          onClose={vi.fn()}
          playerNames={{ blue: '青担当', green: '緑担当' }}
          weaponStage={1}
        />
      </AudioProvider>,
    )

    expect(html).toContain('class="story-scene__map-prop"')
    expect(html).toContain('data-variant="familiar"')
    expect(html).toMatch(/<button class="story-player__previous" disabled=""[^>]*>← ひとつ戻る<\/button>/)
  })
})
