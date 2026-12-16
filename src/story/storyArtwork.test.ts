import { describe, expect, it } from 'vitest'
import type { StoryEventContent } from '../types/story'
import { getStoryArtwork } from './storyArtwork'

function content(eventKey: string, kind: StoryEventContent['kind'] = 'opening'): StoryEventContent {
  return {
    eventKey,
    kind,
    regionLabel: null,
    title: 'test',
    scenes: [{ id: 'one', type: 'narration', text: 'test', backdrop: 'night' }],
  }
}

describe('getStoryArtwork', () => {
  it('keeps the approved opening preview artwork public', () => {
    expect(getStoryArtwork(content('opening-preview'), 0).background?.publicPath).toBe('assets/backgrounds/opening-village-night.png')
  })

  it('uses private paths for unreleased opening artwork', () => {
    const artwork = getStoryArtwork(content('opening'), 3)
    expect(artwork.background?.privatePath).toBe('opening/opening-hill-night.png')
    expect(artwork.characters).toHaveLength(3)
    expect(artwork.characters.every((item) => item.privatePath?.startsWith('opening/'))).toBe(true)
  })

  it('uses private region artwork for completed regions', () => {
    const first = getStoryArtwork(content('region_01_event_03', 'region'), 1)
    const later = getStoryArtwork(content('region_02_event_01', 'region'), 0)
    expect(first.background?.privatePath).toBe('region-01/region-01-field-day.png')
    expect(first.characters).toEqual([
      { privatePath: 'region-01/region-01-encounter-01.png', role: 'encounter' },
    ])
    expect(later.background?.privatePath).toBe('region-02/region-02-background-01.png')
  })

  it('maps second-region assets without exposing story content', () => {
    expect(getStoryArtwork(content('region_02_event_02', 'region'), 2).characters[0]).toEqual({
      privatePath: 'region-02/region-02-prop-01.png',
      role: 'prop',
    })
    expect(getStoryArtwork(content('region_02_event_03', 'region'), 1).characters[0]?.role).toBe('encounter')
    expect(getStoryArtwork(content('region_02_event_04', 'region'), 3).characters[0]?.privatePath).toBe('region-02/region-02-prop-03.png')
  })

  it('maps third-region assets without exposing story content', () => {
    expect(getStoryArtwork(content('region_03_event_02', 'region'), 2).characters[0]).toEqual({
      privatePath: 'region-03/region-03-prop-01.png',
      role: 'prop',
    })
    expect(getStoryArtwork(content('region_03_event_03', 'region'), 1).characters[0]?.role).toBe('encounter')
    expect(getStoryArtwork(content('region_03_event_04', 'region'), 3).characters[0]?.privatePath).toBe('region-03/region-03-prop-03.png')
  })

  it('maps fourth-region assets without exposing story content', () => {
    expect(getStoryArtwork(content('region_04_event_02', 'region'), 2).characters[0]).toEqual({
      privatePath: 'region-04/region-04-prop-01.png',
      role: 'prop',
    })
    expect(getStoryArtwork(content('region_04_event_03', 'region'), 1).characters[0]?.role).toBe('encounter')
    expect(getStoryArtwork(content('region_04_event_04', 'region'), 3).characters[0]?.privatePath).toBe('region-04/region-04-prop-03.png')
    expect(getStoryArtwork(content('region_04_event_02', 'region'), 4).background?.privatePath).toBe('region-04/region-04-background-02.png')
  })

  it('maps fifth-region assets without exposing story content', () => {
    expect(getStoryArtwork(content('region_05_event_02', 'region'), 2).characters[0]).toEqual({
      privatePath: 'region-05/region-05-prop-01.png',
      role: 'prop',
    })
    expect(getStoryArtwork(content('region_05_event_03', 'region'), 1).characters[0]?.role).toBe('encounter')
    expect(getStoryArtwork(content('region_05_event_04', 'region'), 3).characters[0]?.privatePath).toBe('region-05/region-05-prop-03.png')
    expect(getStoryArtwork(content('region_05_event_02', 'region'), 4).background?.privatePath).toBe('region-05/region-05-background-02.png')
  })

  it('maps first-region dialogue and prop scenes without exposing later regions', () => {
    expect(getStoryArtwork(content('region_01_event_01', 'region'), 1).characters[0]).toEqual({
      privatePath: 'region-01/region-01-npc-01.png',
      role: 'character',
    })
    expect(getStoryArtwork(content('region_01_event_02', 'region'), 2).characters[0]?.role).toBe('prop')
  })
})
