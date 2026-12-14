import type { RealtimeChannel } from '@supabase/supabase-js'
import type { CharacterKey, RoomMember, RoomRole, RoomState } from '../types/room'
import { supabase } from './supabase'

type MembershipRow = {
  room_id: string
  role: RoomRole
  rooms: {
    id: string
    invite_code: string
    created_at: string
  } | null
}

type MemberRow = {
  user_id: string
  role: RoomRole
  character_key: CharacterKey | null
  joined_at: string
  profiles: {
    display_name: string
  } | null
}

function getClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured')
  }

  return supabase
}

export async function getRoomState(userId: string): Promise<RoomState | null> {
  const client = getClient()
  const { data: membershipData, error: membershipError } = await client
    .from('room_members')
    .select('room_id, role, rooms(id, invite_code, created_at)')
    .eq('user_id', userId)
    .maybeSingle()

  if (membershipError) throw membershipError
  if (!membershipData) return null

  const membership = membershipData as unknown as MembershipRow
  if (!membership.rooms) return null

  const { data: memberData, error: memberError } = await client
    .from('room_members')
    .select('user_id, role, character_key, joined_at, profiles(display_name)')
    .eq('room_id', membership.room_id)
    .order('joined_at')

  if (memberError) throw memberError

  const members: RoomMember[] = ((memberData ?? []) as unknown as MemberRow[]).map((member) => ({
    userId: member.user_id,
    displayName: member.profiles?.display_name ?? '旅人',
    role: member.role,
    characterKey: member.character_key,
    joinedAt: member.joined_at,
  }))

  return {
    id: membership.rooms.id,
    inviteCode: membership.rooms.invite_code,
    createdAt: membership.rooms.created_at,
    members,
  }
}

export async function createRoom(displayName: string) {
  const client = getClient()
  const { error } = await client.rpc('create_room', { p_display_name: displayName })
  if (error) throw error
}

export async function joinRoom(inviteCode: string, displayName: string) {
  const client = getClient()
  const { error } = await client.rpc('join_room', {
    p_invite_code: normalizeInviteCode(inviteCode),
    p_display_name: displayName,
  })
  if (error) throw error
}

export async function chooseRoomCharacter(roomId: string, characterKey: CharacterKey) {
  const { error } = await getClient().rpc('choose_room_character', {
    p_room_id: roomId,
    p_character_key: characterKey,
  })
  if (error) throw error
}

export function normalizeInviteCode(value: string) {
  return value.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, '').slice(0, 6)
}

export function subscribeToRoom(roomId: string, onChange: () => void): RealtimeChannel {
  const client = getClient()
  return client
    .channel(`room:${roomId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'room_members', filter: `room_id=eq.${roomId}` },
      onChange,
    )
    .subscribe()
}

export async function unsubscribeFromRoom(channel: RealtimeChannel) {
  await getClient().removeChannel(channel)
}
