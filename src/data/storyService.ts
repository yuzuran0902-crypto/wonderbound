import type { RealtimeChannel } from '@supabase/supabase-js'
import type { StoryEventProgress } from '../types/story'
import { supabase } from './supabase'

type StoryProgressRow = {
  event_key: string
  viewed_at: string
  first_viewed_by: string
}

function getClient() {
  if (!supabase) throw new Error('Supabase is not configured')
  return supabase
}

export async function getStoryProgress(roomId: string): Promise<StoryEventProgress[]> {
  const { data, error } = await getClient()
    .from('story_event_progress')
    .select('event_key, viewed_at, first_viewed_by')
    .eq('room_id', roomId)
    .order('viewed_at')
  if (error) throw error
  return ((data ?? []) as StoryProgressRow[]).map((row) => ({
    eventKey: row.event_key,
    viewedAt: row.viewed_at,
    firstViewedBy: row.first_viewed_by,
  }))
}

export async function markStoryEventViewed(roomId: string, eventKey: string) {
  const { error } = await getClient().rpc('mark_story_event_viewed', {
    p_room_id: roomId,
    p_event_key: eventKey,
  })
  if (error) throw error
}

export function subscribeToStoryProgress(roomId: string, onChange: () => void): RealtimeChannel {
  return getClient()
    .channel(`story:${roomId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'story_event_progress', filter: `room_id=eq.${roomId}` },
      onChange,
    )
    .subscribe()
}

export async function unsubscribeFromStoryProgress(channel: RealtimeChannel) {
  await getClient().removeChannel(channel)
}
