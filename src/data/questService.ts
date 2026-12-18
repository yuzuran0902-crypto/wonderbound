import type { RealtimeChannel } from '@supabase/supabase-js'
import type { Quest, QuestApprovalRequest, QuestApprovalStatus, QuestCompletion, QuestState, QuestType } from '../types/quest'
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

type ApprovalRow = {
  id: string
  quest_id: string
  room_id: string
  period_key: string
  xp_pending: number
  requested_by: string
  status: QuestApprovalStatus
  requested_at: string
  reviewed_by: string | null
  reviewed_at: string | null
}

function getClient() {
  if (!supabase) throw new Error('Supabase is not configured')
  return supabase
}

export async function getQuestState(roomId: string): Promise<QuestState> {
  const client = getClient()
  const [questResult, completionResult, approvalResult, progressResult] = await Promise.all([
    client.from('quests').select('*').eq('room_id', roomId).order('created_at'),
    client.from('quest_completions').select('*').eq('room_id', roomId).order('completed_at'),
    client.from('quest_approval_requests').select('*').eq('room_id', roomId).order('requested_at'),
    client.from('adventure_progress').select('total_xp').eq('room_id', roomId).maybeSingle(),
  ])

  if (questResult.error) throw questResult.error
  if (completionResult.error) throw completionResult.error
  if (approvalResult.error) throw approvalResult.error
  if (progressResult.error) throw progressResult.error

  return {
    quests: ((questResult.data ?? []) as QuestRow[]).map(mapQuest),
    completions: ((completionResult.data ?? []) as CompletionRow[]).map(mapCompletion),
    approvalRequests: ((approvalResult.data ?? []) as ApprovalRow[]).map(mapApproval),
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

export async function requestQuestCompletion(questId: string) {
  const { error } = await getClient().rpc('request_quest_completion', { p_quest_id: questId })
  if (error) throw error
}

export async function approveQuestRequest(requestId: string) {
  const { error } = await getClient().rpc('approve_quest_request', { p_request_id: requestId })
  if (error) throw error
}

export async function approveAllQuestRequests(roomId: string) {
  const { error } = await getClient().rpc('approve_all_quest_requests', { p_room_id: roomId })
  if (error) throw error
}

export async function rejectQuestRequest(requestId: string) {
  const { error } = await getClient().rpc('reject_quest_request', { p_request_id: requestId })
  if (error) throw error
}

export async function cancelQuestRequest(requestId: string) {
  const { error } = await getClient().rpc('cancel_quest_request', { p_request_id: requestId })
  if (error) throw error
}

export function subscribeToQuests(roomId: string, onChange: () => void): RealtimeChannel {
  return getClient()
    .channel(`quests:${roomId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'quests', filter: `room_id=eq.${roomId}` }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'quest_completions', filter: `room_id=eq.${roomId}` }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'quest_approval_requests', filter: `room_id=eq.${roomId}` }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'adventure_progress', filter: `room_id=eq.${roomId}` }, onChange)
    .subscribe()
}

function mapApproval(row: ApprovalRow): QuestApprovalRequest {
  return {
    id: row.id,
    questId: row.quest_id,
    roomId: row.room_id,
    periodKey: row.period_key,
    xpPending: row.xp_pending,
    requestedBy: row.requested_by,
    status: row.status,
    requestedAt: row.requested_at,
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at,
  }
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
