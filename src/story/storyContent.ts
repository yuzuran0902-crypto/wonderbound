import type { StoryEventContent, StoryOption, StoryScene } from '../types/story'

const STORY_KINDS = new Set(['opening', 'region', 'ending'])
const SCENE_TYPES = new Set(['narration', 'dialogue', 'battle', 'choice'])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isOption(value: unknown): value is StoryOption {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.label === 'string' &&
    typeof value.response === 'string'
  )
}

function isScene(value: unknown): value is StoryScene {
  if (!isRecord(value)) return false
  if (
    typeof value.id !== 'string' ||
    typeof value.type !== 'string' ||
    !SCENE_TYPES.has(value.type) ||
    typeof value.text !== 'string' ||
    typeof value.backdrop !== 'string'
  ) {
    return false
  }

  if (value.speaker !== undefined && typeof value.speaker !== 'string') return false
  if (value.type === 'choice') {
    return Array.isArray(value.options) && value.options.length >= 2 && value.options.every(isOption)
  }
  return value.options === undefined
}

export function parseStoryEventContent(value: unknown): StoryEventContent {
  if (
    !isRecord(value) ||
    typeof value.eventKey !== 'string' ||
    typeof value.kind !== 'string' ||
    !STORY_KINDS.has(value.kind) ||
    (value.regionLabel !== null && typeof value.regionLabel !== 'string') ||
    typeof value.title !== 'string' ||
    !Array.isArray(value.scenes) ||
    value.scenes.length === 0 ||
    !value.scenes.every(isScene)
  ) {
    throw new Error('物語データの形式が正しくありません。')
  }

  return value as StoryEventContent
}
