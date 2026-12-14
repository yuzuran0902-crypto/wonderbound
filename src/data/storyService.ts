import type { RealtimeChannel } from '@supabase/supabase-js'
import type {
  StoryCatalogEntry,
  StoryChoiceRecord,
  StoryEventContent,
  StoryEventProgress,
} from '../types/story'
import { parseStoryEventContent } from '../story/storyContent'
import { supabase } from './supabase'

type StoryProgressRow = { event_key: string; viewed_at: string }
type StoryCatalogRow = {
  event_key: string
  content_kind: StoryCatalogEntry['kind']
  region_index: number | null
  event_index: number | null
  region_label: string | null
  event_title: string
  unlock_date: string
}
type StoryChoiceRow = { event_key: string; choice_key: string; chosen_at: string }

function getClient() {
  if (!supabase) throw new Error('Supabase is not configured')
  return supabase
}

export async function getStoryState(roomId: string, userId: string) {
  const client = getClient()
  const [progressResult, catalogResult, choiceResult] = await Promise.all([
    client.from('story_event_reads').select('event_key, viewed_at').eq('room_id', roomId).eq('user_id', userId).order('viewed_at'),
    client.rpc('get_story_catalog', { p_room_id: roomId }),
    client.from('story_choices').select('event_key, choice_key, chosen_at').eq('room_id', roomId),
  ])
  if (progressResult.error) throw progressResult.error
  if (catalogResult.error) throw catalogResult.error
  if (choiceResult.error) throw choiceResult.error

  return {
    progress: ((progressResult.data ?? []) as StoryProgressRow[]).map((row): StoryEventProgress => ({
      eventKey: row.event_key,
      viewedAt: row.viewed_at,
    })),
    catalog: ((catalogResult.data ?? []) as StoryCatalogRow[]).map((row): StoryCatalogEntry => ({
      eventKey: row.event_key,
      kind: row.content_kind,
      regionIndex: row.region_index,
      eventIndex: row.event_index,
      regionLabel: row.region_label,
      eventTitle: row.event_title,
      unlockDate: row.unlock_date,
    })),
    choices: ((choiceResult.data ?? []) as StoryChoiceRow[]).map((row): StoryChoiceRecord => ({
      eventKey: row.event_key,
      choiceKey: row.choice_key,
      chosenAt: row.chosen_at,
    })),
  }
}

export async function openStoryEvent(roomId: string, eventKey: string): Promise<StoryEventContent> {
  const { data, error } = await getClient().rpc('open_story_event', { p_room_id: roomId, p_event_key: eventKey })
  if (error) throw error
  return parseStoryEventContent(data)
}

export async function getOpeningPreview(roomId: string): Promise<StoryEventContent> {
  const { data, error } = await getClient().rpc('get_opening_preview', { p_room_id: roomId })
  if (error) throw error
  return parseStoryEventContent(data)
}

export async function saveStoryChoice(roomId: string, eventKey: string, choiceKey: string) {
  const { data, error } = await getClient().rpc('save_story_choice', {
    p_room_id: roomId,
    p_event_key: eventKey,
    p_choice_key: choiceKey,
  })
  if (error) throw error
  return data as string
}

export function subscribeToStoryProgress(roomId: string, onChange: () => void): RealtimeChannel {
  return getClient()
    .channel(`story:${roomId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'story_event_reads', filter: `room_id=eq.${roomId}` }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'story_choices', filter: `room_id=eq.${roomId}` }, onChange)
    .subscribe()
}

export async function unsubscribeFromStoryProgress(channel: RealtimeChannel) {
  await getClient().removeChannel(channel)
}
