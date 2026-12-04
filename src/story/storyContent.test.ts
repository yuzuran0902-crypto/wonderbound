import { describe, expect, it } from 'vitest'
import { parseStoryEventContent } from './storyContent'

const baseContent = {
  eventKey: 'opening',
  kind: 'opening',
  regionLabel: null,
  title: 'テスト',
  scenes: [{ id: 'scene-1', type: 'narration', text: '本文', backdrop: 'night' }],
}

describe('parseStoryEventContent', () => {
  it('accepts a valid story event', () => {
    expect(parseStoryEventContent(baseContent)).toEqual(baseContent)
  })

  it('accepts a choice with at least two complete options', () => {
    const content = {
      ...baseContent,
      scenes: [
        {
          id: 'choice-1',
          type: 'choice',
          text: '選択',
          backdrop: 'city',
          options: [
            { id: 'a', label: 'A', response: 'Aの結果' },
            { id: 'b', label: 'B', response: 'Bの結果' },
          ],
        },
      ],
    }

    expect(parseStoryEventContent(content)).toEqual(content)
  })

  it('rejects malformed protected content', () => {
    expect(() => parseStoryEventContent({ ...baseContent, scenes: [] })).toThrow('物語データの形式')
    expect(() =>
      parseStoryEventContent({
        ...baseContent,
        scenes: [{ id: 'choice-1', type: 'choice', text: '選択', backdrop: 'city', options: [] }],
      }),
    ).toThrow('物語データの形式')
  })
})
