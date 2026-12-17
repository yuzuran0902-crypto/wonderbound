import type { StoryEventContent } from '../types/story'

export type StoryArtwork = {
  background?: { publicPath?: string; privatePath?: string }
  characters: Array<{
    publicPath?: string
    privatePath?: string
    role?: 'character' | 'encounter' | 'prop'
  }>
}

const publicCharacter = (name: string) => ({ publicPath: `assets/characters/${name}` })
const privateCharacter = (name: string) => ({ privatePath: `opening/${name}` })
const regionAsset = (region: string, name: string, role: 'character' | 'encounter' | 'prop') => ({
  privatePath: `${region}/${name}`,
  role,
})
const OPENING_DAWN_SCENE_IDS = new Set([
  'opening_insert_05',
  'opening_scene_08',
  'opening_insert_06',
  'opening_insert_07',
  'opening_scene_09',
])
const OPENING_CHARACTERS: Record<string, StoryArtwork['characters']> = {
  opening_scene_02: [publicCharacter('protagonist-green.png')],
  opening_scene_03: [publicCharacter('protagonist-blue.png')],
  opening_insert_01: [privateCharacter('opening-support-01.png'), privateCharacter('opening-support-02.png'), privateCharacter('opening-support-03.png')],
  opening_scene_04: [privateCharacter('opening-support-01.png')],
  opening_insert_02: [publicCharacter('protagonist-blue.png'), privateCharacter('opening-support-02.png'), privateCharacter('opening-support-03.png')],
  opening_scene_05: [privateCharacter('opening-support-01.png')],
  opening_scene_06: [publicCharacter('protagonist-blue.png')],
  opening_insert_03: [publicCharacter('protagonist-green.png'), publicCharacter('protagonist-blue.png')],
  opening_insert_04: [publicCharacter('protagonist-blue.png')],
  opening_insert_05: [privateCharacter('opening-support-01.png'), privateCharacter('opening-support-02.png'), privateCharacter('opening-support-03.png')],
  opening_scene_08: [publicCharacter('protagonist-green.png')],
  opening_insert_06: [privateCharacter('opening-support-01.png')],
  opening_insert_07: [publicCharacter('protagonist-green.png'), publicCharacter('protagonist-blue.png'), privateCharacter('opening-support-01.png')],
  opening_scene_09: [publicCharacter('protagonist-green.png'), publicCharacter('protagonist-blue.png')],
}

export function getStoryArtwork(content: StoryEventContent, sceneIndex: number): StoryArtwork {
  const sceneId = content.scenes[sceneIndex]?.id ?? `${content.eventKey}_scene_${String(sceneIndex + 1).padStart(2, '0')}`

  if (content.kind === 'opening' && sceneIndex === 0) {
    return {
      background: { publicPath: 'assets/backgrounds/opening-village-night.png' },
      characters: [],
    }
  }

  if (content.eventKey === 'opening') {
    const background = OPENING_DAWN_SCENE_IDS.has(sceneId)
      ? { privatePath: 'opening/opening-road-dawn.png' }
      : { privatePath: 'opening/opening-hill-night.png' }
    return { background, characters: OPENING_CHARACTERS[sceneId] ?? [] }
  }

  if (content.eventKey.startsWith('region_01_')) {
    const characters = content.eventKey === 'region_01_event_01'
      ? sceneId === 'region_01_event_01_scene_02'
        ? [regionAsset('region-01', 'region-01-npc-01.png', 'character')]
        : sceneId === 'region_01_event_01_scene_04'
          ? [regionAsset('region-01', 'region-01-npc-02.png', 'character')]
          : sceneId === 'region_01_event_01_scene_05'
            ? [regionAsset('region-01', 'region-01-prop-02.png', 'prop')]
            : []
      : content.eventKey === 'region_01_event_02'
        ? sceneId === 'region_01_event_02_scene_02'
          ? [regionAsset('region-01', 'region-01-npc-02.png', 'character')]
          : sceneId === 'region_01_event_02_scene_03'
            ? [regionAsset('region-01', 'region-01-prop-01.png', 'prop')]
            : sceneId === 'region_01_event_02_scene_04'
              ? [regionAsset('region-01', 'region-01-npc-01.png', 'character')]
              : []
        : content.eventKey === 'region_01_event_03'
          ? sceneId === 'region_01_event_03_scene_01' || sceneId === 'region_01_event_03_scene_02'
            ? [regionAsset('region-01', 'region-01-encounter-01.png', 'encounter')]
            : sceneId === 'region_01_event_03_scene_03'
              ? [regionAsset('region-01', 'region-01-npc-02.png', 'character')]
              : sceneId === 'region_01_event_03_scene_04'
                ? [regionAsset('region-01', 'region-01-encounter-02.png', 'encounter')]
                : []
          : content.eventKey === 'region_01_event_04'
            ? sceneId === 'region_01_event_04_scene_02'
              ? [regionAsset('region-01', 'region-01-npc-01.png', 'character')]
              : sceneId === 'region_01_event_04_scene_03'
                ? [regionAsset('region-01', 'region-01-prop-02.png', 'prop')]
                : sceneId === 'region_01_event_04_scene_04'
                  ? [regionAsset('region-01', 'region-01-prop-01.png', 'prop')]
                  : []
            : []
    return {
      background: {
        privatePath: content.eventKey === 'region_01_event_03'
          ? 'region-01/region-01-field-day.png'
          : 'region-01/region-01-hills-day.png',
      },
      characters,
    }
  }

  if (content.eventKey.startsWith('region_02_')) {
    const characters = content.eventKey === 'region_02_event_01'
      ? sceneId === 'region_02_event_01_scene_02' || sceneId === 'region_02_event_01_scene_05'
        ? [regionAsset('region-02', 'region-02-npc-01.png', 'character')]
        : sceneId === 'region_02_event_01_insert_03'
          ? [regionAsset('region-02', 'region-02-npc-02.png', 'character')]
          : []
      : content.eventKey === 'region_02_event_02'
        ? sceneId === 'region_02_event_02_scene_02'
          ? [regionAsset('region-02', 'region-02-npc-02.png', 'character')]
          : sceneId === 'region_02_event_02_scene_03'
            ? [regionAsset('region-02', 'region-02-prop-01.png', 'prop')]
            : sceneId === 'region_02_event_02_scene_04'
              ? [regionAsset('region-02', 'region-02-npc-01.png', 'character')]
              : sceneId === 'region_02_event_02_scene_05'
                ? [regionAsset('region-02', 'region-02-prop-02.png', 'prop')]
                : []
        : content.eventKey === 'region_02_event_03'
          ? sceneId === 'region_02_event_03_scene_01' || sceneId === 'region_02_event_03_scene_02'
            ? [regionAsset('region-02', 'region-02-encounter-01.png', 'encounter')]
            : sceneId === 'region_02_event_03_scene_03'
              ? [regionAsset('region-02', 'region-02-npc-02.png', 'character')]
              : sceneId === 'region_02_event_03_scene_05'
                ? [regionAsset('region-02', 'region-02-prop-02.png', 'prop')]
                : []
          : content.eventKey === 'region_02_event_04'
            ? sceneId === 'region_02_event_04_scene_02'
              ? [regionAsset('region-02', 'region-02-npc-01.png', 'character')]
              : sceneId === 'region_02_event_04_scene_03' || sceneId === 'region_02_event_04_scene_04'
                ? [regionAsset('region-02', 'region-02-prop-03.png', 'prop')]
                : []
            : []
    return {
      background: {
        privatePath: sceneId.endsWith('_scene_05') && content.eventKey !== 'region_02_event_04'
          ? 'region-02/region-02-background-02.png'
          : 'region-02/region-02-background-01.png',
      },
      characters,
    }
  }

  if (content.eventKey.startsWith('region_03_')) {
    const characters = content.eventKey === 'region_03_event_01'
      ? sceneId === 'region_03_event_01_scene_02'
        ? [regionAsset('region-03', 'region-03-npc-01.png', 'character')]
        : sceneId === 'region_03_event_01_scene_04'
          ? [regionAsset('region-03', 'region-03-npc-02.png', 'character')]
          : []
      : content.eventKey === 'region_03_event_02'
        ? sceneId === 'region_03_event_02_scene_02'
          ? [regionAsset('region-03', 'region-03-npc-01.png', 'character')]
          : sceneId === 'region_03_event_02_scene_03'
            ? [regionAsset('region-03', 'region-03-prop-01.png', 'prop')]
            : sceneId === 'region_03_event_02_scene_04'
              ? [regionAsset('region-03', 'region-03-npc-02.png', 'character')]
              : sceneId === 'region_03_event_02_scene_05'
                ? [regionAsset('region-03', 'region-03-prop-02.png', 'prop')]
                : []
        : content.eventKey === 'region_03_event_03'
          ? sceneId === 'region_03_event_03_scene_01' || sceneId === 'region_03_event_03_scene_02'
            ? [regionAsset('region-03', 'region-03-encounter-01.png', 'encounter')]
            : sceneId === 'region_03_event_03_scene_03'
              ? [regionAsset('region-03', 'region-03-npc-02.png', 'character')]
              : sceneId === 'region_03_event_03_scene_05'
                ? [regionAsset('region-03', 'region-03-prop-02.png', 'prop')]
                : []
          : content.eventKey === 'region_03_event_04'
            ? sceneId === 'region_03_event_04_scene_02'
              ? [regionAsset('region-03', 'region-03-npc-01.png', 'character')]
              : sceneId === 'region_03_event_04_scene_03' || sceneId === 'region_03_event_04_scene_04'
                ? [regionAsset('region-03', 'region-03-prop-03.png', 'prop')]
                : []
            : []
    return {
      background: {
        privatePath: sceneId.endsWith('_scene_05') && content.eventKey !== 'region_03_event_04'
          ? 'region-03/region-03-background-02.png'
          : 'region-03/region-03-background-01.png',
      },
      characters,
    }
  }

  if (content.eventKey.startsWith('region_04_')) {
    const characters = content.eventKey === 'region_04_event_01'
      ? sceneId === 'region_04_event_01_scene_02'
        ? [regionAsset('region-04', 'region-04-npc-01.png', 'character')]
        : sceneId === 'region_04_event_01_scene_04'
          ? [regionAsset('region-04', 'region-04-npc-02.png', 'character')]
          : []
      : content.eventKey === 'region_04_event_02'
        ? sceneId === 'region_04_event_02_scene_02'
          ? [regionAsset('region-04', 'region-04-npc-02.png', 'character')]
          : sceneId === 'region_04_event_02_scene_03'
            ? [regionAsset('region-04', 'region-04-prop-01.png', 'prop')]
            : sceneId === 'region_04_event_02_scene_04'
              ? [regionAsset('region-04', 'region-04-npc-01.png', 'character')]
              : sceneId === 'region_04_event_02_scene_05'
                ? [regionAsset('region-04', 'region-04-prop-02.png', 'prop')]
                : []
        : content.eventKey === 'region_04_event_03'
          ? sceneId === 'region_04_event_03_scene_01' || sceneId === 'region_04_event_03_scene_02'
            ? [regionAsset('region-04', 'region-04-encounter-01.png', 'encounter')]
            : sceneId === 'region_04_event_03_scene_03'
              ? [regionAsset('region-04', 'region-04-npc-02.png', 'character')]
              : sceneId === 'region_04_event_03_scene_05'
                ? [regionAsset('region-04', 'region-04-prop-02.png', 'prop')]
                : []
          : content.eventKey === 'region_04_event_04'
            ? sceneId === 'region_04_event_04_scene_02'
              ? [regionAsset('region-04', 'region-04-npc-01.png', 'character')]
              : sceneId === 'region_04_event_04_scene_03' || sceneId === 'region_04_event_04_scene_04'
                ? [regionAsset('region-04', 'region-04-prop-03.png', 'prop')]
                : []
            : []
    return {
      background: {
        privatePath: sceneId.endsWith('_scene_05') && content.eventKey !== 'region_04_event_04'
          ? 'region-04/region-04-background-02.png'
          : 'region-04/region-04-background-01.png',
      },
      characters,
    }
  }

  if (content.eventKey.startsWith('region_05_')) {
    const characters = content.eventKey === 'region_05_event_01'
      ? sceneId === 'region_05_event_01_scene_02'
        ? [regionAsset('region-05', 'region-05-npc-01.png', 'character')]
        : sceneId === 'region_05_event_01_scene_04'
          ? [regionAsset('region-05', 'region-05-npc-02.png', 'character')]
          : []
      : content.eventKey === 'region_05_event_02'
        ? sceneId === 'region_05_event_02_scene_02'
          ? [regionAsset('region-05', 'region-05-npc-02.png', 'character')]
          : sceneId === 'region_05_event_02_scene_03'
            ? [regionAsset('region-05', 'region-05-prop-01.png', 'prop')]
            : sceneId === 'region_05_event_02_scene_04'
              ? [regionAsset('region-05', 'region-05-npc-01.png', 'character')]
              : sceneId === 'region_05_event_02_scene_05'
                ? [regionAsset('region-05', 'region-05-prop-02.png', 'prop')]
                : []
        : content.eventKey === 'region_05_event_03'
          ? sceneId === 'region_05_event_03_scene_01' || sceneId === 'region_05_event_03_scene_02'
            ? [regionAsset('region-05', 'region-05-encounter-01.png', 'encounter')]
            : sceneId === 'region_05_event_03_scene_03'
              ? [regionAsset('region-05', 'region-05-npc-02.png', 'character')]
              : sceneId === 'region_05_event_03_scene_05'
                ? [regionAsset('region-05', 'region-05-prop-02.png', 'prop')]
                : []
          : content.eventKey === 'region_05_event_04'
            ? sceneId === 'region_05_event_04_scene_02'
              ? [regionAsset('region-05', 'region-05-npc-01.png', 'character')]
              : sceneId === 'region_05_event_04_scene_03' || sceneId === 'region_05_event_04_scene_04'
                ? [regionAsset('region-05', 'region-05-prop-03.png', 'prop')]
                : []
            : []
    return {
      background: {
        privatePath: sceneId.endsWith('_scene_05') && content.eventKey !== 'region_05_event_04'
          ? 'region-05/region-05-background-02.png'
          : 'region-05/region-05-background-01.png',
      },
      characters,
    }
  }

  if (content.eventKey.startsWith('region_06_')) {
    const characters = content.eventKey === 'region_06_event_01'
      ? sceneId === 'region_06_event_01_scene_02' || sceneId === 'region_06_event_01_scene_04'
        ? [regionAsset('region-06', 'region-06-npc-01.png', 'character')]
        : sceneId === 'region_06_event_01_scene_05'
          ? [regionAsset('region-06', 'region-06-prop-03.png', 'prop')]
          : []
      : content.eventKey === 'region_06_event_02'
        ? sceneId === 'region_06_event_02_scene_01' || sceneId === 'region_06_event_02_insert_01' || sceneId === 'region_06_event_02_scene_03' || sceneId === 'region_06_event_02_insert_06'
          ? [regionAsset('region-06', 'region-06-prop-01.png', 'prop')]
          : sceneId === 'region_06_event_02_insert_02'
            ? [regionAsset('region-06', 'region-06-npc-02.png', 'character')]
            : sceneId === 'region_06_event_02_scene_05' || sceneId === 'region_06_event_02_insert_04'
              ? [regionAsset('region-06', 'region-06-prop-02.png', 'prop')]
              : sceneId === 'region_06_event_02_scene_02' || sceneId === 'region_06_event_02_scene_04'
                ? [regionAsset('region-06', 'region-06-npc-01.png', 'character')]
                : []
        : content.eventKey === 'region_06_event_03'
          ? sceneId === 'region_06_event_03_scene_01' || sceneId === 'region_06_event_03_scene_02' || sceneId === 'region_06_event_03_insert_01' || sceneId === 'region_06_event_03_insert_02' || sceneId === 'region_06_event_03_scene_04'
            ? [regionAsset('region-06', 'region-06-encounter-01.png', 'encounter')]
            : sceneId === 'region_06_event_03_scene_03' || sceneId === 'region_06_event_03_insert_03'
              ? [regionAsset('region-06', 'region-06-npc-01.png', 'character')]
              : sceneId === 'region_06_event_03_scene_05'
                ? [regionAsset('region-06', 'region-06-prop-02.png', 'prop')]
                : sceneId === 'region_06_event_03_insert_04'
                  ? [regionAsset('region-06', 'region-06-prop-03.png', 'prop')]
                  : []
          : content.eventKey === 'region_06_event_04'
            ? sceneId === 'region_06_event_04_scene_02'
              ? [regionAsset('region-06', 'region-06-npc-01.png', 'character')]
              : sceneId === 'region_06_event_04_insert_03'
                ? [regionAsset('region-06', 'region-06-prop-01.png', 'prop')]
                : [regionAsset('region-06', 'region-06-prop-03.png', 'prop')]
            : []
    return {
      background: {
        privatePath: content.scenes[sceneIndex]?.backdrop === 'night'
          ? 'region-06/region-06-background-02.png'
          : 'region-06/region-06-background-01.png',
      },
      characters,
    }
  }

  return { characters: [] }
}
