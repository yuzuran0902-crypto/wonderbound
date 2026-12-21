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
})
