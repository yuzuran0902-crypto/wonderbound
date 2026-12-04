import type { StoryEventContent } from '../types/story'

export type StoryArtwork = {
  background?: { publicPath?: string; privatePath?: string }
  characters: Array<{ publicPath?: string; privatePath?: string }>
}

const publicCharacter = (name: string) => ({ publicPath: `assets/characters/${name}` })
const privateCharacter = (name: string) => ({ privatePath: `opening/${name}` })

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
    return {
      background: {
        privatePath: content.eventKey === 'region_01_event_03'
          ? 'region-01/region-01-field-day.png'
          : 'region-01/region-01-hills-day.png',
      },
      characters: [],
    }
  }

  return { characters: [] }
}
