import type { RealtimeChannel } from '@supabase/supabase-js'
import type { BattleCommandKey } from '../story/cooperativeBattle'
import type { TimingJudgement } from '../story/battleTiming'
import type { BattleDifficulty } from '../story/battlePreferences'
import type { CooperativeBattleState } from '../types/battle'
import { supabase } from './supabase'

function getClient() {
  if (!supabase) throw new Error('Supabase is not configured')
  return supabase
}

function stateFrom(value: unknown) {
  return value as CooperativeBattleState
}

export async function prepareCooperativeBattle(roomId: string, battleKey: string, weaponStage: number) {
  const { data, error } = await getClient().rpc('prepare_cooperative_battle', {
    p_battle_key: battleKey,
    p_room_id: roomId,
    p_weapon_stage: weaponStage,
  })
  if (error) throw error
  return stateFrom(data)
}

export async function getCooperativeBattleState(sessionId: string) {
  const { data, error } = await getClient().rpc('get_cooperative_battle_state', { p_session_id: sessionId })
  if (error) throw error
  return stateFrom(data)
}

export async function updateCooperativeBattle(
  sessionId: string,
  action: 'ready' | 'command' | 'timing' | 'advance' | 'disconnect' | 'reconnect' | 'retry' | 'heartbeat',
  options: { command?: BattleCommandKey; difficulty?: BattleDifficulty; judgement?: TimingJudgement; timingPosition?: number } = {},
) {
  const { data, error } = await getClient().rpc('update_cooperative_battle', {
    p_action: action,
    p_command: options.command ?? null,
    p_difficulty: options.difficulty ?? 'normal',
    p_judgement: options.judgement ?? null,
    p_session_id: sessionId,
    p_timing_position: options.timingPosition ?? null,
  })
  if (error) throw error
  return stateFrom(data)
}

export function subscribeToCooperativeBattle(sessionId: string, onChange: () => void): RealtimeChannel {
  return getClient()
    .channel(`cooperative-battle:${sessionId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'battle_sessions', filter: `id=eq.${sessionId}` }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'battle_participants', filter: `session_id=eq.${sessionId}` }, onChange)
    .subscribe()
}

export async function unsubscribeFromCooperativeBattle(channel: RealtimeChannel) {
  await getClient().removeChannel(channel)
}
