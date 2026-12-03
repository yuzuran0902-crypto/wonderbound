import type { RealtimeChannel } from '@supabase/supabase-js'
import type { MonsterAnswerState } from '../types/raising'
import { supabase } from './supabase'

type MonsterAnswerStateRow = {
  question_date: string
  monster_index: number
  my_answer: string | null
  partner_submitted: boolean
  partner_answer: string | null
  updated_at: string | null
}

function getClient() {
  if (!supabase) throw new Error('Supabase is not configured')
  return supabase
}

export async function getMonsterAnswerState(roomId: string): Promise<MonsterAnswerState[]> {
  const { data, error } = await getClient().rpc('get_monster_answer_state', { p_room_id: roomId })
  if (error) throw error
  return ((data ?? []) as MonsterAnswerStateRow[]).map((row) => ({
    questionDate: row.question_date,
    monsterIndex: row.monster_index,
    myAnswer: row.my_answer,
    partnerSubmitted: row.partner_submitted,
    partnerAnswer: row.partner_answer,
    updatedAt: row.updated_at,
  }))
}

export async function saveMonsterAnswer(roomId: string, questionDate: string, answer: string) {
  const { error } = await getClient().rpc('save_monster_answer', {
    p_room_id: roomId,
    p_question_date: questionDate,
    p_answer: answer.trim(),
  })
  if (error) throw error
}

export function subscribeToMonsterAnswers(roomId: string, onChange: () => void): RealtimeChannel {
  return getClient()
    .channel(`monster-answers:${roomId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'monster_answer_status', filter: `room_id=eq.${roomId}` },
      onChange,
    )
    .subscribe()
}

export async function unsubscribeFromMonsterAnswers(channel: RealtimeChannel) {
  await getClient().removeChannel(channel)
}
