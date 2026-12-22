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
    expect(artwork.characters).toHaveLength(1)
    expect(artwork.characters.every((item) => item.privatePath?.startsWith('opening/'))).toBe(true)
  })

  it('keeps approved artwork aligned when revised scenes are inserted', () => {
    const opening = content('opening')
    opening.scenes = [
      { id: 'opening_scene_01', type: 'narration', text: 'test', backdrop: 'village' },
      { id: 'opening_insert_05', type: 'narration', text: 'test', backdrop: 'village' },
    ]
    expect(getStoryArtwork(opening, 1).background?.privatePath).toBe('opening/opening-road-dawn.png')

    const region = content('region_01_event_01', 'region')
    region.scenes = [
      { id: 'region_01_event_01_insert_01', type: 'narration', text: 'test', backdrop: 'village' },
      { id: 'region_01_event_01_scene_02', type: 'dialogue', text: 'test', backdrop: 'village' },
    ]
    expect(getStoryArtwork(region, 1).characters[0]).toEqual({
      privatePath: 'region-01/region-01-npc-01.png',
      role: 'character',
    })
  })

  it('reuses protected artwork for the official second manuscript revision', () => {
    const opening = content('opening')
    opening.scenes = [
      { id: 'opening_rev2_scene_01', type: 'narration', text: 'test', backdrop: 'night' },
      { id: 'opening_rev2_scene_02', type: 'dialogue', speaker: '緑の子', text: 'test', backdrop: 'night' },
    ]
    expect(getStoryArtwork(opening, 0).background?.publicPath).toBe('assets/backgrounds/opening-village-night.png')
    expect(getStoryArtwork(opening, 1).characters[0]?.publicPath).toBe('assets/characters/protagonist-green.png')

    const battle = content('region_02_event_06', 'region')
    battle.scenes = [{ id: 'region_02_event_06_rev2_scene_03', type: 'battle', text: 'test', backdrop: 'city' }]
    expect(getStoryArtwork(battle, 0)).toEqual({
      background: { privatePath: 'region-02/region-02-background-02.png' },
      characters: [{ privatePath: 'region-02/region-02-encounter-01.png', role: 'encounter' }],
    })

    const laterDialogue = content('region_09_event_08', 'region')
    laterDialogue.scenes = [{ id: 'region_09_event_08_rev2_scene_02', type: 'dialogue', speaker: 'test', text: 'test', backdrop: 'night' }]
    const laterArtwork = getStoryArtwork(laterDialogue, 0)
    expect(laterArtwork.background?.privatePath).toBe('region-09-v2/region-09-background-02.png')
    expect(laterArtwork.characters[0]?.privatePath).toMatch(/^region-09-v2\/region-09-npc-0[12]\.png$/)
  })

  it('keeps the third-revision opening on the approved opening artwork', () => {
    const opening = content('opening')
    opening.scenes = [
      { id: 'opening_rev3_scene_01', type: 'narration', text: 'test', backdrop: 'night' },
      { id: 'opening_rev3_scene_02', type: 'dialogue', speaker: '青の子', text: 'test', backdrop: 'night' },
      { id: 'opening_rev3_scene_03', type: 'narration', text: 'test', backdrop: 'village' },
    ]

    expect(getStoryArtwork(opening, 0).background?.publicPath).toBe('assets/backgrounds/opening-village-night.png')
    expect(getStoryArtwork(opening, 1).characters[0]?.publicPath).toBe('assets/characters/protagonist-blue.png')
    expect(getStoryArtwork(opening, 2).background?.privatePath).toBe('opening/opening-road-dawn.png')
  })

  it('reuses approved regional artwork for third-revision bridge scenes', () => {
    const revised = content('region_01_event_01', 'region')
    revised.scenes = [
      { id: 'region_01_event_01_rev3_bridge_01', type: 'narration', text: 'test', backdrop: 'village' },
      { id: 'region_01_event_01_rev3_bridge_02', type: 'dialogue', speaker: 'test', text: 'test', backdrop: 'village' },
    ]

    expect(getStoryArtwork(revised, 0)).toEqual({
      background: { privatePath: 'region-01/region-01-hills-day.png' },
      characters: [],
    })
    expect(getStoryArtwork(revised, 1).characters[0]?.privatePath).toMatch(/^region-01\/region-01-npc-0[12]\.png$/)
  })

  it('keeps fourth-revision scenes on existing artwork and adds the shared route treatment', () => {
    const opening = content('opening')
    opening.scenes = [
      { id: 'opening_rev4_scene_21', type: 'narration', text: 'test', backdrop: 'village' },
      { id: 'opening_rev4_scene_29', type: 'narration', text: 'test', backdrop: 'village' },
    ]

    expect(getStoryArtwork(opening, 0)).toEqual({
      background: { publicPath: 'assets/backgrounds/opening-village-night.png' },
      routeOverlay: { alignment: 'right', privatePath: 'opening-v4/opening-route-blocked-v1.png', variant: 'blocked' },
      characters: [],
    })
    expect(getStoryArtwork(opening, 1).background?.privatePath).toBe('opening/opening-road-dawn.png')
    expect(getStoryArtwork(opening, 1).routeOverlay).toEqual({ alignment: 'right', privatePath: 'opening-v4/opening-route-gap-v1.png', variant: 'gap' })

    opening.scenes = [{ id: 'opening_rev4_scene_25', type: 'narration', text: '地図', backdrop: 'village' }]
    expect(getStoryArtwork(opening, 0).mapProp).toEqual({ privatePath: 'opening-v4/opening-travel-map-v1.png' })

    const region = content('region_01_event_01', 'region')
    region.scenes = [{ id: 'region_01_event_01_rev4_route_01', type: 'dialogue', speaker: 'test', text: 'test', backdrop: 'village' }]
    expect(getStoryArtwork(region, 0).background?.privatePath).toBe('region-01/region-01-hills-day.png')
    expect(getStoryArtwork(region, 0).routeOverlay?.privatePath).toBe('opening-v4/opening-route-gap-v1.png')
    expect(getStoryArtwork(region, 0).routeOverlay?.alignment).toBe('right')
    expect(getStoryArtwork(region, 0).characters[0]?.privatePath).toMatch(/^region-01\/region-01-npc-0[12]\.png$/)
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

  it('reuses protected first-region artwork for the added second half', () => {
    const expanded = content('region_01_event_06', 'region')
    expanded.scenes = [
      { id: 'region_01_event_06_scene_02', type: 'narration', text: 'test', backdrop: 'field' },
    ]
    const artwork = getStoryArtwork(expanded, 0)

    expect(artwork.background?.privatePath).toBe('region-01/region-01-field-day.png')
    expect(artwork.characters[0]).toEqual({
      privatePath: 'region-01/region-01-encounter-02.png',
      role: 'encounter',
    })
  })

  it('maps second-region assets without exposing story content', () => {
    expect(getStoryArtwork(content('region_02_event_02', 'region'), 2).characters[0]).toEqual({
      privatePath: 'region-02/region-02-prop-01.png',
      role: 'prop',
    })
    expect(getStoryArtwork(content('region_02_event_03', 'region'), 1).characters[0]?.role).toBe('encounter')
    expect(getStoryArtwork(content('region_02_event_04', 'region'), 3).characters[0]?.privatePath).toBe('region-02/region-02-prop-03.png')
  })

  it('keeps second-region artwork aligned when revised scenes are inserted', () => {
    const revised = content('region_02_event_02', 'region')
    revised.scenes = [
      { id: 'region_02_event_02_insert_01', type: 'narration', text: 'test', backdrop: 'city' },
      { id: 'region_02_event_02_scene_03', type: 'narration', text: 'test', backdrop: 'city' },
    ]
    expect(getStoryArtwork(revised, 1).characters[0]).toEqual({
      privatePath: 'region-02/region-02-prop-01.png',
      role: 'prop',
    })
  })

  it('maps third-region assets without exposing story content', () => {
    expect(getStoryArtwork(content('region_03_event_02', 'region'), 2).characters[0]).toEqual({
      privatePath: 'region-03/region-03-prop-01.png',
      role: 'prop',
    })
    expect(getStoryArtwork(content('region_03_event_03', 'region'), 1).characters[0]?.role).toBe('encounter')
    expect(getStoryArtwork(content('region_03_event_04', 'region'), 3).characters[0]?.privatePath).toBe('region-03/region-03-prop-03.png')
  })

  it('keeps third-region artwork aligned when revised scenes are inserted', () => {
    const revised = content('region_03_event_03', 'region')
    revised.scenes = [
      { id: 'region_03_event_03_insert_01', type: 'narration', text: 'test', backdrop: 'city' },
      { id: 'region_03_event_03_scene_05', type: 'narration', text: 'test', backdrop: 'city' },
    ]
    expect(getStoryArtwork(revised, 1).characters[0]).toEqual({
      privatePath: 'region-03/region-03-prop-02.png',
      role: 'prop',
    })
    expect(getStoryArtwork(revised, 1).background?.privatePath).toBe('region-03/region-03-background-02.png')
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

  it('keeps fourth-region artwork aligned when revised scenes are inserted', () => {
    const revised = content('region_04_event_04', 'region')
    revised.scenes = [
      { id: 'region_04_event_04_insert_01', type: 'narration', text: 'test', backdrop: 'water' },
      { id: 'region_04_event_04_scene_03', type: 'choice', text: 'test', backdrop: 'water', options: [
        { id: 'a', label: 'a', response: 'a' },
        { id: 'b', label: 'b', response: 'b' },
      ] },
    ]
    expect(getStoryArtwork(revised, 1).characters[0]).toEqual({
      privatePath: 'region-04/region-04-prop-03.png',
      role: 'prop',
    })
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

  it('keeps fifth-region artwork aligned when revised scenes are inserted', () => {
    const revised = content('region_05_event_01', 'region')
    revised.scenes = [
      { id: 'region_05_event_01_insert_01', type: 'narration', text: 'test', backdrop: 'ruins' },
      { id: 'region_05_event_01_scene_04', type: 'narration', text: 'test', backdrop: 'ruins' },
    ]
    expect(getStoryArtwork(revised, 1).characters[0]).toEqual({
      privatePath: 'region-05/region-05-npc-02.png',
      role: 'character',
    })
  })

  it('maps sixth-region assets without exposing story content', () => {
    expect(getStoryArtwork(content('region_06_event_02', 'region'), 2).characters[0]).toEqual({
      privatePath: 'region-06/region-06-prop-01.png',
      role: 'prop',
    })
    expect(getStoryArtwork(content('region_06_event_03', 'region'), 1).characters[0]?.role).toBe('encounter')
    expect(getStoryArtwork(content('region_06_event_04', 'region'), 3).characters[0]?.privatePath).toBe('region-06/region-06-prop-03.png')
  })

  it('keeps sixth-region artwork aligned when revised scenes are inserted', () => {
    const revised = content('region_06_event_02', 'region')
    revised.scenes = [
      { id: 'region_06_event_02_insert_02', type: 'dialogue', text: 'test', backdrop: 'interior' },
      { id: 'region_06_event_02_insert_04', type: 'narration', text: 'test', backdrop: 'night' },
    ]
    expect(getStoryArtwork(revised, 0).characters[0]).toEqual({
      privatePath: 'region-06/region-06-npc-02.png',
      role: 'character',
    })
    expect(getStoryArtwork(revised, 1).background?.privatePath).toBe('region-06/region-06-background-02.png')
  })

  it('maps seventh-region assets without exposing story content', () => {
    expect(getStoryArtwork(content('region_07_event_01', 'region'), 1).characters[0]).toEqual({
      privatePath: 'region-07/region-07-npc-01.png',
      role: 'character',
    })
    expect(getStoryArtwork(content('region_07_event_03', 'region'), 1).characters[0]?.role).toBe('encounter')
    expect(getStoryArtwork(content('region_07_event_04', 'region'), 2).characters[0]?.privatePath).toBe('region-07/region-07-prop-02.png')
  })

  it('keeps seventh-region artwork aligned when revised scenes are inserted', () => {
    const revised = content('region_07_event_02', 'region')
    revised.scenes = [
      { id: 'region_07_event_02_insert_02', type: 'dialogue', text: 'test', backdrop: 'village' },
      { id: 'region_07_event_02_insert_03', type: 'narration', text: 'test', backdrop: 'village' },
      { id: 'region_07_event_02_scene_05', type: 'narration', text: 'test', backdrop: 'night' },
    ]
    expect(getStoryArtwork(revised, 0).characters[0]).toEqual({
      privatePath: 'region-07/region-07-npc-02.png',
      role: 'character',
    })
    expect(getStoryArtwork(revised, 1).characters[0]?.privatePath).toBe('region-07/region-07-prop-03.png')
    expect(getStoryArtwork(revised, 2).background?.privatePath).toBe('region-07/region-07-background-02.png')
  })

  it('maps eighth-region assets without exposing story content', () => {
    expect(getStoryArtwork(content('region_08_event_01', 'region'), 1).characters[0]).toEqual({
      privatePath: 'region-08/region-08-npc-01.png',
      role: 'character',
    })
    expect(getStoryArtwork(content('region_08_event_03', 'region'), 1).characters[0]?.role).toBe('encounter')
    expect(getStoryArtwork(content('region_08_event_04', 'region'), 2).characters[0]?.privatePath).toBe('region-08/region-08-prop-01.png')
  })

  it('keeps eighth-region artwork aligned when revised scenes are inserted', () => {
    const revised = content('region_08_event_02', 'region')
    revised.scenes = [
      { id: 'region_08_event_02_insert_03', type: 'narration', text: 'test', backdrop: 'night' },
      { id: 'region_08_event_02_scene_04', type: 'dialogue', text: 'test', backdrop: 'snow' },
      { id: 'region_08_event_02_scene_05', type: 'narration', text: 'test', backdrop: 'night' },
    ]
    expect(getStoryArtwork(revised, 0).characters[0]).toEqual({
      privatePath: 'region-08/region-08-prop-03.png',
      role: 'prop',
    })
    expect(getStoryArtwork(revised, 1).characters[0]?.privatePath).toBe('region-08/region-08-npc-02.png')
    expect(getStoryArtwork(revised, 2).background?.privatePath).toBe('region-08/region-08-background-02.png')
  })

  it('maps ninth-region assets without exposing story content', () => {
    expect(getStoryArtwork(content('region_09_event_01', 'region'), 1).characters[0]).toEqual({
      privatePath: 'region-09-v2/region-09-npc-01.png',
      role: 'character',
    })
    expect(getStoryArtwork(content('region_09_event_03', 'region'), 1).characters[0]?.role).toBe('encounter')
    expect(getStoryArtwork(content('region_09_event_04', 'region'), 2).characters[0]?.privatePath).toBe('region-09-v2/region-09-prop-03.png')
  })

  it('keeps ninth-region artwork aligned when revised scenes are inserted', () => {
    const revised = content('region_09_event_02', 'region')
    revised.scenes = [
      { id: 'region_09_event_02_insert_02', type: 'dialogue', text: 'test', backdrop: 'desert' },
      { id: 'region_09_event_02_insert_03', type: 'narration', text: 'test', backdrop: 'night' },
      { id: 'region_09_event_02_scene_05', type: 'narration', text: 'test', backdrop: 'night' },
    ]
    expect(getStoryArtwork(revised, 0).characters[0]).toEqual({
      privatePath: 'region-09-v2/region-09-npc-02.png',
      role: 'character',
    })
    expect(getStoryArtwork(revised, 1).characters[0]?.privatePath).toBe('region-09-v2/region-09-prop-02.png')
    expect(getStoryArtwork(revised, 2).background?.privatePath).toBe('region-09-v2/region-09-background-02.png')
  })

  it('maps first-region dialogue and prop scenes without exposing later regions', () => {
    expect(getStoryArtwork(content('region_01_event_01', 'region'), 1).characters[0]).toEqual({
      privatePath: 'region-01/region-01-npc-01.png',
      role: 'character',
    })
    expect(getStoryArtwork(content('region_01_event_02', 'region'), 2).characters[0]?.role).toBe('prop')
  })
})
