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

export function getStoryArtwork(content: StoryEventContent, sceneIndex: number): StoryArtwork {
  if (content.kind === 'opening' && sceneIndex === 0) {
    return {
      background: { publicPath: 'assets/backgrounds/opening-village-night.png' },
      characters: [],
    }
  }

  if (content.eventKey === 'opening') {
    const background = sceneIndex >= 7
      ? { privatePath: 'opening/opening-road-dawn.png' }
      : { privatePath: 'opening/opening-hill-night.png' }
    const characters = sceneIndex === 1
      ? [publicCharacter('protagonist-green.png')]
      : sceneIndex === 2 || sceneIndex === 5
        ? [publicCharacter('protagonist-blue.png')]
        : sceneIndex === 3
          ? [privateCharacter('opening-support-01.png'), privateCharacter('opening-support-02.png'), privateCharacter('opening-support-03.png')]
          : sceneIndex === 4
            ? [privateCharacter('opening-support-01.png')]
            : sceneIndex === 7
              ? [publicCharacter('protagonist-green.png')]
              : sceneIndex === 8
                ? [publicCharacter('protagonist-green.png'), publicCharacter('protagonist-blue.png')]
                : []
    return { background, characters }
  }

  if (content.eventKey.startsWith('region_01_')) {
    const characters = content.eventKey === 'region_01_event_01'
      ? sceneIndex === 1
        ? [regionAsset('region-01', 'region-01-npc-01.png', 'character')]
        : sceneIndex === 3
          ? [regionAsset('region-01', 'region-01-npc-02.png', 'character')]
          : sceneIndex === 4
            ? [regionAsset('region-01', 'region-01-prop-02.png', 'prop')]
            : []
      : content.eventKey === 'region_01_event_02'
        ? sceneIndex === 1
          ? [regionAsset('region-01', 'region-01-npc-02.png', 'character')]
          : sceneIndex === 2
            ? [regionAsset('region-01', 'region-01-prop-01.png', 'prop')]
            : sceneIndex === 3
              ? [regionAsset('region-01', 'region-01-npc-01.png', 'character')]
              : []
        : content.eventKey === 'region_01_event_03'
          ? sceneIndex <= 1
            ? [regionAsset('region-01', 'region-01-encounter-01.png', 'encounter')]
            : sceneIndex === 2
              ? [regionAsset('region-01', 'region-01-npc-02.png', 'character')]
              : sceneIndex === 3
                ? [regionAsset('region-01', 'region-01-encounter-02.png', 'encounter')]
                : []
          : content.eventKey === 'region_01_event_04'
            ? sceneIndex === 1
              ? [regionAsset('region-01', 'region-01-npc-01.png', 'character')]
              : sceneIndex === 2
                ? [regionAsset('region-01', 'region-01-prop-02.png', 'prop')]
                : sceneIndex === 3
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
      ? sceneIndex === 1
        ? [regionAsset('region-02', 'region-02-npc-01.png', 'character')]
        : sceneIndex === 3
          ? [regionAsset('region-02', 'region-02-npc-02.png', 'character')]
          : []
      : content.eventKey === 'region_02_event_02'
        ? sceneIndex === 1
          ? [regionAsset('region-02', 'region-02-npc-02.png', 'character')]
          : sceneIndex === 2
            ? [regionAsset('region-02', 'region-02-prop-01.png', 'prop')]
            : sceneIndex === 3
              ? [regionAsset('region-02', 'region-02-npc-01.png', 'character')]
              : sceneIndex === 4
                ? [regionAsset('region-02', 'region-02-prop-02.png', 'prop')]
                : []
        : content.eventKey === 'region_02_event_03'
          ? sceneIndex <= 1
            ? [regionAsset('region-02', 'region-02-encounter-01.png', 'encounter')]
            : sceneIndex === 2
              ? [regionAsset('region-02', 'region-02-npc-02.png', 'character')]
              : sceneIndex === 4
                ? [regionAsset('region-02', 'region-02-prop-02.png', 'prop')]
                : []
          : content.eventKey === 'region_02_event_04'
            ? sceneIndex === 1
              ? [regionAsset('region-02', 'region-02-npc-01.png', 'character')]
              : sceneIndex >= 2
                ? [regionAsset('region-02', 'region-02-prop-03.png', 'prop')]
                : []
            : []
    return {
      background: {
        privatePath: sceneIndex === 4 && content.eventKey !== 'region_02_event_04'
          ? 'region-02/region-02-background-02.png'
          : 'region-02/region-02-background-01.png',
      },
      characters,
    }
  }

  if (content.eventKey.startsWith('region_03_')) {
    const characters = content.eventKey === 'region_03_event_01'
      ? sceneIndex === 1
        ? [regionAsset('region-03', 'region-03-npc-01.png', 'character')]
        : sceneIndex === 3
          ? [regionAsset('region-03', 'region-03-npc-02.png', 'character')]
          : []
      : content.eventKey === 'region_03_event_02'
        ? sceneIndex === 1
          ? [regionAsset('region-03', 'region-03-npc-02.png', 'character')]
          : sceneIndex === 2
            ? [regionAsset('region-03', 'region-03-prop-01.png', 'prop')]
            : sceneIndex === 3
              ? [regionAsset('region-03', 'region-03-npc-01.png', 'character')]
              : sceneIndex === 4
                ? [regionAsset('region-03', 'region-03-prop-02.png', 'prop')]
                : []
        : content.eventKey === 'region_03_event_03'
          ? sceneIndex <= 1
            ? [regionAsset('region-03', 'region-03-encounter-01.png', 'encounter')]
            : sceneIndex === 2
              ? [regionAsset('region-03', 'region-03-npc-02.png', 'character')]
              : sceneIndex === 4
                ? [regionAsset('region-03', 'region-03-prop-02.png', 'prop')]
                : []
          : content.eventKey === 'region_03_event_04'
            ? sceneIndex === 1
              ? [regionAsset('region-03', 'region-03-npc-01.png', 'character')]
              : sceneIndex >= 2
                ? [regionAsset('region-03', 'region-03-prop-03.png', 'prop')]
                : []
            : []
    return {
      background: {
        privatePath: sceneIndex === 4 && content.eventKey !== 'region_03_event_04'
          ? 'region-03/region-03-background-02.png'
          : 'region-03/region-03-background-01.png',
      },
      characters,
    }
  }

  if (content.eventKey.startsWith('region_04_')) {
    const characters = content.eventKey === 'region_04_event_01'
      ? sceneIndex === 1
        ? [regionAsset('region-04', 'region-04-npc-01.png', 'character')]
        : sceneIndex === 3
          ? [regionAsset('region-04', 'region-04-npc-02.png', 'character')]
          : []
      : content.eventKey === 'region_04_event_02'
        ? sceneIndex === 1
          ? [regionAsset('region-04', 'region-04-npc-02.png', 'character')]
          : sceneIndex === 2
            ? [regionAsset('region-04', 'region-04-prop-01.png', 'prop')]
            : sceneIndex === 3
              ? [regionAsset('region-04', 'region-04-npc-01.png', 'character')]
              : sceneIndex === 4
                ? [regionAsset('region-04', 'region-04-prop-02.png', 'prop')]
                : []
        : content.eventKey === 'region_04_event_03'
          ? sceneIndex <= 1
            ? [regionAsset('region-04', 'region-04-encounter-01.png', 'encounter')]
            : sceneIndex === 2
              ? [regionAsset('region-04', 'region-04-npc-02.png', 'character')]
              : sceneIndex === 4
                ? [regionAsset('region-04', 'region-04-prop-02.png', 'prop')]
                : []
          : content.eventKey === 'region_04_event_04'
            ? sceneIndex === 1
              ? [regionAsset('region-04', 'region-04-npc-01.png', 'character')]
              : sceneIndex >= 2
                ? [regionAsset('region-04', 'region-04-prop-03.png', 'prop')]
                : []
            : []
    return {
      background: {
        privatePath: sceneIndex === 4 && content.eventKey !== 'region_04_event_04'
          ? 'region-04/region-04-background-02.png'
          : 'region-04/region-04-background-01.png',
      },
      characters,
    }
  }

  if (content.eventKey.startsWith('region_05_')) {
    const characters = content.eventKey === 'region_05_event_01'
      ? sceneIndex === 1
        ? [regionAsset('region-05', 'region-05-npc-01.png', 'character')]
        : sceneIndex === 3
          ? [regionAsset('region-05', 'region-05-npc-02.png', 'character')]
          : []
      : content.eventKey === 'region_05_event_02'
        ? sceneIndex === 1
          ? [regionAsset('region-05', 'region-05-npc-02.png', 'character')]
          : sceneIndex === 2
            ? [regionAsset('region-05', 'region-05-prop-01.png', 'prop')]
            : sceneIndex === 3
              ? [regionAsset('region-05', 'region-05-npc-01.png', 'character')]
              : sceneIndex === 4
                ? [regionAsset('region-05', 'region-05-prop-02.png', 'prop')]
                : []
        : content.eventKey === 'region_05_event_03'
          ? sceneIndex <= 1
            ? [regionAsset('region-05', 'region-05-encounter-01.png', 'encounter')]
            : sceneIndex === 2
              ? [regionAsset('region-05', 'region-05-npc-02.png', 'character')]
              : sceneIndex === 4
                ? [regionAsset('region-05', 'region-05-prop-02.png', 'prop')]
                : []
          : content.eventKey === 'region_05_event_04'
            ? sceneIndex === 1
              ? [regionAsset('region-05', 'region-05-npc-01.png', 'character')]
              : sceneIndex >= 2
                ? [regionAsset('region-05', 'region-05-prop-03.png', 'prop')]
                : []
            : []
    return {
      background: {
        privatePath: sceneIndex === 4 && content.eventKey !== 'region_05_event_04'
          ? 'region-05/region-05-background-02.png'
          : 'region-05/region-05-background-01.png',
      },
      characters,
    }
  }

  return { characters: [] }
}
