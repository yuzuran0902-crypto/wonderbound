import type { RealtimeChannel } from '@supabase/supabase-js'
import type { Quest, QuestCompletion, QuestState, QuestType } from '../types/quest'
import { supabase } from './supabase'

type QuestRow = {
  id: string
  room_id: string
  title: string
  quest_type: QuestType
  created_by: string
  created_at: string
  updated_at: string
}

type CompletionRow = {
  id: string
  quest_id: string
  period_key: string
  xp_awarded: number
  completed_by: string
  completed_at: string
}

function getClient() {
  if (!supabase) throw new Error('Supabase is not configured')
  return supabase
}

export async function getQuestState(roomId: string): Promise<QuestState> {
  const client = getClient()
  const [questResult, completionResult, progressResult] = await Promise.all([
    client.from('quests').select('*').eq('room_id', roomId).order('created_at'),
    client.from('quest_completions').select('*').eq('room_id', roomId).order('completed_at'),
    client.from('adventure_progress').select('total_xp').eq('room_id', roomId).maybeSingle(),
  ])

  if (questResult.error) throw questResult.error
  if (completionResult.error) throw completionResult.error
  if (progressResult.error) throw progressResult.error

  return {
    quests: ((questResult.data ?? []) as QuestRow[]).map(mapQuest),
    completions: ((completionResult.data ?? []) as CompletionRow[]).map(mapCompletion),
    totalXp: progressResult.data?.total_xp ?? 0,
  }
}

export async function createQuest(roomId: string, userId: string, title: string, type: QuestType) {
  const { error } = await getClient().from('quests').insert({
    room_id: roomId,
    created_by: userId,
    title: title.trim(),
    quest_type: type,
  })
  if (error) throw error
}

export async function updateQuest(questId: string, title: string, type: QuestType) {
  const { error } = await getClient()
    .from('quests')
    .update({ title: title.trim(), quest_type: type, updated_at: new Date().toISOString() })
    .eq('id', questId)
  if (error) throw error
}

export async function deleteQuest(questId: string) {
  const { error } = await getClient().rpc('delete_quest', { p_quest_id: questId })
  if (error) throw error
}

export async function completeQuest(questId: string) {
  const { error } = await getClient().rpc('complete_quest', { p_quest_id: questId })
  if (error) throw error
}

export async function undoQuestCompletion(questId: string) {
  const { error } = await getClient().rpc('undo_quest_completion', { p_quest_id: questId })
  if (error) throw error
}

export function subscribeToQuests(roomId: string, onChange: () => void): RealtimeChannel {
  return getClient()
    .channel(`quests:${roomId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'quests', filter: `room_id=eq.${roomId}` }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'quest_completions', filter: `room_id=eq.${roomId}` }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'adventure_progress', filter: `room_id=eq.${roomId}` }, onChange)
    .subscribe()
}

export async function unsubscribeFromQuests(channel: RealtimeChannel) {
  await getClient().removeChannel(channel)
}

function mapQuest(row: QuestRow): Quest {
  return {
    id: row.id,
    roomId: row.room_id,
    title: row.title,
    type: row.quest_type,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapCompletion(row: CompletionRow): QuestCompletion {
  return {
    id: row.id,
    questId: row.quest_id,
    periodKey: row.period_key,
    xpAwarded: row.xp_awarded,
    completedBy: row.completed_by,
    completedAt: row.completed_at,
  }
}
