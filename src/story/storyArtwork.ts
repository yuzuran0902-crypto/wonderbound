import type { StoryEventContent } from '../types/story'

export type StoryArtwork = {
  background?: { publicPath?: string; privatePath?: string }
  routeOverlay?: { alignment: 'center' | 'right'; privatePath: string; variant: 'blocked' | 'gap' }
  mapProp?: { privatePath: string }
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

function stableArtworkVariant(value: string) {
  let total = 0
  for (const character of value) total = (Math.imul(total, 31) + character.charCodeAt(0)) >>> 0
  return total % 2 === 0 ? 1 : 2
}

function getCurrentRevisionArtwork(content: StoryEventContent, sceneIndex: number): StoryArtwork | undefined {
  const scene = content.scenes[sceneIndex]
  if (!scene || !/_rev[234]_/.test(scene.id)) return undefined
  const mapProp = /_rev4_/.test(scene.id) && scene.text.includes('地図')
    ? { privatePath: 'opening-v4/opening-travel-map-v1.png' }
    : undefined

  if (content.eventKey === 'opening') {
    const v4SceneNumber = Number(/^opening_rev4_scene_(\d+)$/.exec(scene.id)?.[1] ?? 0)
    const routeVariant: 'blocked' | 'gap' | undefined = v4SceneNumber >= 21
      ? (v4SceneNumber <= 28 ? 'blocked' : 'gap')
      : undefined
    const routeOverlay = routeVariant ? {
      alignment: 'right' as const,
      privatePath: `opening-v4/opening-route-${routeVariant}-v1.png`,
      variant: routeVariant,
    } : undefined
    if (sceneIndex === 0) {
      return { background: { publicPath: 'assets/backgrounds/opening-village-night.png' }, routeOverlay, mapProp, characters: [] }
    }

    const background = scene.backdrop === 'night'
      ? { privatePath: 'opening/opening-hill-night.png' }
      : { privatePath: 'opening/opening-road-dawn.png' }
    if (scene.type !== 'dialogue') return { background, routeOverlay, mapProp, characters: [] }
    if (scene.speaker === '緑の子') return { background, routeOverlay, mapProp, characters: [publicCharacter('protagonist-green.png')] }
    if (scene.speaker === '青の子') return { background, routeOverlay, mapProp, characters: [publicCharacter('protagonist-blue.png')] }
    const supportIndex = (sceneIndex % 3) + 1
    return { background, routeOverlay, mapProp, characters: [privateCharacter(`opening-support-0${supportIndex}.png`)] }
  }

  const routeOverlay = scene.id.includes('_rev4_route_') ? {
    alignment: content.eventKey.startsWith('region_01_') ? 'right' as const : 'center' as const,
    privatePath: 'opening-v4/opening-route-gap-v1.png',
    variant: 'gap' as const,
  } : undefined

  const eventMatch = /^region_(\d{2})_event_(\d{2})$/.exec(content.eventKey)
  if (!eventMatch) return { routeOverlay, mapProp, characters: [] }
  const regionIndex = Number(eventMatch[1])
  const eventIndex = Number(eventMatch[2])
  if (regionIndex < 1 || regionIndex > 9) return { routeOverlay, mapProp, characters: [] }

  const regionNumber = String(regionIndex).padStart(2, '0')
  const regionFolder = regionIndex === 9 ? 'region-09-v2' : `region-${regionNumber}`
  const background = regionIndex === 1
    ? {
        privatePath: [3, 6].includes(eventIndex)
          ? 'region-01/region-01-field-day.png'
          : 'region-01/region-01-hills-day.png',
      }
    : {
        privatePath: `${regionFolder}/region-${regionNumber}-background-${scene.backdrop === 'night' || eventIndex === 6 ? '02' : '01'}.png`,
      }

  if (scene.type === 'battle') {
    const encounterName = regionIndex === 1 && eventIndex === 6
      ? 'region-01-encounter-02.png'
      : `region-${regionNumber}-encounter-01.png`
    return { background, routeOverlay, mapProp, characters: [regionAsset(regionFolder, encounterName, 'encounter')] }
  }

  if (scene.type === 'dialogue' && scene.speaker) {
    const npcVariant = stableArtworkVariant(scene.speaker)
    return {
      background,
      routeOverlay,
      mapProp,
      characters: [regionAsset(regionFolder, `region-${regionNumber}-npc-0${npcVariant}.png`, 'character')],
    }
  }

  return { background, routeOverlay, mapProp, characters: [] }
}

export function getStoryArtwork(content: StoryEventContent, sceneIndex: number): StoryArtwork {
  const sceneId = content.scenes[sceneIndex]?.id ?? `${content.eventKey}_scene_${String(sceneIndex + 1).padStart(2, '0')}`
  const currentRevisionArtwork = getCurrentRevisionArtwork(content, sceneIndex)
  if (currentRevisionArtwork) return currentRevisionArtwork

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
            : content.eventKey === 'region_01_event_05'
              ? sceneId.endsWith('_scene_02') || sceneId.endsWith('_scene_07')
                ? [regionAsset('region-01', 'region-01-npc-01.png', 'character')]
                : sceneId.endsWith('_scene_04')
                  ? [regionAsset('region-01', 'region-01-prop-02.png', 'prop')]
                  : []
              : content.eventKey === 'region_01_event_06'
                ? sceneId.endsWith('_scene_02') || sceneId.endsWith('_scene_06')
                  ? [regionAsset('region-01', 'region-01-encounter-02.png', 'encounter')]
                  : sceneId.endsWith('_scene_04')
                    ? [regionAsset('region-01', 'region-01-npc-02.png', 'character')]
                    : []
                : content.eventKey === 'region_01_event_07'
                  ? sceneId.endsWith('_scene_02')
                    ? [regionAsset('region-01', 'region-01-npc-01.png', 'character')]
                    : sceneId.endsWith('_scene_05')
                      ? [regionAsset('region-01', 'region-01-npc-02.png', 'character')]
                      : sceneId.endsWith('_scene_07')
                        ? [regionAsset('region-01', 'region-01-prop-01.png', 'prop')]
                        : []
                  : content.eventKey === 'region_01_event_08'
                    ? sceneId.endsWith('_scene_02')
                      ? [regionAsset('region-01', 'region-01-npc-01.png', 'character')]
                      : sceneId.endsWith('_scene_04')
                        ? [regionAsset('region-01', 'region-01-npc-02.png', 'character')]
                        : sceneId.endsWith('_scene_07')
                          ? [regionAsset('region-01', 'region-01-prop-02.png', 'prop')]
                          : []
                    : []
    return {
      background: {
        privatePath: content.eventKey === 'region_01_event_03' || content.eventKey === 'region_01_event_06'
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

  if (content.eventKey.startsWith('region_07_')) {
    const npcOneSceneIds = new Set([
      'region_07_event_01_scene_02',
      'region_07_event_01_scene_04',
      'region_07_event_02_scene_02',
      'region_07_event_03_scene_03',
      'region_07_event_03_insert_04',
      'region_07_event_04_scene_02',
    ])
    const npcTwoSceneIds = new Set(['region_07_event_02_insert_02'])
    const encounterSceneIds = new Set([
      'region_07_event_03_scene_01',
      'region_07_event_03_scene_02',
      'region_07_event_03_insert_01',
      'region_07_event_03_insert_02',
    ])
    const propOneSceneIds = new Set([
      'region_07_event_01_scene_01',
      'region_07_event_01_insert_01',
      'region_07_event_01_insert_03',
      'region_07_event_03_scene_04',
      'region_07_event_04_scene_01',
      'region_07_event_04_scene_04',
    ])
    const propTwoSceneIds = new Set([
      'region_07_event_01_scene_05',
      'region_07_event_02_insert_04',
      'region_07_event_04_scene_03',
    ])
    const propThreeSceneIds = new Set([
      'region_07_event_02_insert_03',
      'region_07_event_02_scene_05',
      'region_07_event_03_insert_03',
      'region_07_event_03_scene_05',
      'region_07_event_04_insert_03',
    ])
    const characters = npcOneSceneIds.has(sceneId)
      ? [regionAsset('region-07', 'region-07-npc-01.png', 'character')]
      : npcTwoSceneIds.has(sceneId)
        ? [regionAsset('region-07', 'region-07-npc-02.png', 'character')]
        : encounterSceneIds.has(sceneId)
          ? [regionAsset('region-07', 'region-07-encounter-01.png', 'encounter')]
          : propOneSceneIds.has(sceneId)
            ? [regionAsset('region-07', 'region-07-prop-01.png', 'prop')]
            : propTwoSceneIds.has(sceneId)
              ? [regionAsset('region-07', 'region-07-prop-02.png', 'prop')]
              : propThreeSceneIds.has(sceneId)
                ? [regionAsset('region-07', 'region-07-prop-03.png', 'prop')]
                : []
    return {
      background: {
        privatePath: content.scenes[sceneIndex]?.backdrop === 'night'
          ? 'region-07/region-07-background-02.png'
          : 'region-07/region-07-background-01.png',
      },
      characters,
    }
  }

  if (content.eventKey.startsWith('region_08_')) {
    const npcOneSceneIds = new Set([
      'region_08_event_01_scene_02',
      'region_08_event_01_scene_04',
      'region_08_event_02_scene_02',
      'region_08_event_03_scene_03',
      'region_08_event_04_scene_02',
    ])
    const npcTwoSceneIds = new Set([
      'region_08_event_01_insert_05',
      'region_08_event_02_scene_04',
      'region_08_event_04_insert_04',
    ])
    const encounterSceneIds = new Set([
      'region_08_event_03_scene_01',
      'region_08_event_03_scene_02',
      'region_08_event_03_insert_01',
      'region_08_event_03_insert_02',
    ])
    const propOneSceneIds = new Set([
      'region_08_event_01_scene_01',
      'region_08_event_01_insert_01',
      'region_08_event_01_scene_03',
      'region_08_event_01_insert_02',
      'region_08_event_01_insert_03',
      'region_08_event_01_scene_05',
      'region_08_event_01_insert_04',
      'region_08_event_01_insert_06',
      'region_08_event_02_scene_03',
      'region_08_event_02_insert_04',
      'region_08_event_03_insert_03',
      'region_08_event_04_scene_01',
      'region_08_event_04_insert_01',
      'region_08_event_04_scene_03',
      'region_08_event_04_insert_03',
      'region_08_event_04_scene_04',
    ])
    const propTwoSceneIds = new Set([
      'region_08_event_02_scene_01',
      'region_08_event_02_insert_01',
      'region_08_event_02_insert_02',
      'region_08_event_02_scene_05',
      'region_08_event_02_insert_05',
      'region_08_event_04_insert_02',
    ])
    const propThreeSceneIds = new Set([
      'region_08_event_02_insert_03',
      'region_08_event_03_scene_04',
      'region_08_event_03_scene_05',
    ])
    const characters = npcOneSceneIds.has(sceneId)
      ? [regionAsset('region-08', 'region-08-npc-01.png', 'character')]
      : encounterSceneIds.has(sceneId)
        ? [regionAsset('region-08', 'region-08-encounter-01.png', 'encounter')]
        : npcTwoSceneIds.has(sceneId)
          ? [regionAsset('region-08', 'region-08-npc-02.png', 'character')]
          : propOneSceneIds.has(sceneId)
            ? [regionAsset('region-08', 'region-08-prop-01.png', 'prop')]
            : propTwoSceneIds.has(sceneId)
              ? [regionAsset('region-08', 'region-08-prop-02.png', 'prop')]
              : propThreeSceneIds.has(sceneId)
                ? [regionAsset('region-08', 'region-08-prop-03.png', 'prop')]
                : []
    return {
      background: {
        privatePath: content.scenes[sceneIndex]?.backdrop === 'night'
          ? 'region-08/region-08-background-02.png'
          : 'region-08/region-08-background-01.png',
      },
      characters,
    }
  }

  if (content.eventKey.startsWith('region_09_')) {
    const npcOneSceneIds = new Set([
      'region_09_event_01_scene_02',
      'region_09_event_01_scene_04',
      'region_09_event_02_scene_02',
      'region_09_event_03_scene_03',
      'region_09_event_04_scene_02',
    ])
    const npcTwoSceneIds = new Set(['region_09_event_02_insert_02'])
    const encounterSceneIds = new Set([
      'region_09_event_03_scene_01',
      'region_09_event_03_scene_02',
      'region_09_event_03_insert_01',
      'region_09_event_03_insert_02',
    ])
    const propOneSceneIds = new Set([
      'region_09_event_01_scene_01',
      'region_09_event_01_insert_01',
      'region_09_event_01_scene_03',
      'region_09_event_01_insert_02',
      'region_09_event_01_scene_05',
    ])
    const propTwoSceneIds = new Set([
      'region_09_event_02_scene_01',
      'region_09_event_02_insert_01',
      'region_09_event_02_scene_03',
      'region_09_event_02_scene_04',
      'region_09_event_02_insert_03',
      'region_09_event_02_scene_05',
    ])
    const propThreeSceneIds = new Set([
      'region_09_event_03_scene_04',
      'region_09_event_03_scene_05',
      'region_09_event_03_insert_03',
      'region_09_event_04_scene_01',
      'region_09_event_04_insert_01',
      'region_09_event_04_insert_02',
      'region_09_event_04_scene_03',
      'region_09_event_04_insert_03',
      'region_09_event_04_scene_04',
    ])
    const characters = npcOneSceneIds.has(sceneId)
      ? [regionAsset('region-09-v2', 'region-09-npc-01.png', 'character')]
      : npcTwoSceneIds.has(sceneId)
        ? [regionAsset('region-09-v2', 'region-09-npc-02.png', 'character')]
        : encounterSceneIds.has(sceneId)
          ? [regionAsset('region-09-v2', 'region-09-encounter-01.png', 'encounter')]
          : propOneSceneIds.has(sceneId)
            ? [regionAsset('region-09-v2', 'region-09-prop-01.png', 'prop')]
            : propTwoSceneIds.has(sceneId)
              ? [regionAsset('region-09-v2', 'region-09-prop-02.png', 'prop')]
              : propThreeSceneIds.has(sceneId)
                ? [regionAsset('region-09-v2', 'region-09-prop-03.png', 'prop')]
                : []
    return {
      background: {
        privatePath: content.scenes[sceneIndex]?.backdrop === 'night'
          ? 'region-09-v2/region-09-background-02.png'
          : 'region-09-v2/region-09-background-01.png',
      },
      characters,
    }
  }

  return { characters: [] }
}
