import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { LoadingScreen } from '../components/LoadingScreen'
import {
  chooseRoomCharacter,
  createRoom,
  getRoomState,
  joinRoom,
  subscribeToRoom,
  unsubscribeFromRoom,
} from '../data/roomService'
import { RoomSetupScreen } from '../screens/RoomSetupScreen'
import { CharacterSelectScreen } from '../screens/CharacterSelectScreen'
import type { RoomState } from '../types/room'
import { useAuth } from './authStore'

type RoomGateProps = {
  children: (room: RoomState) => ReactNode
}

export function RoomGate({ children }: RoomGateProps) {
  const { session, signOut } = useAuth()
  const [room, setRoom] = useState<RoomState | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const roomId = room?.id

  const loadRoom = useCallback(async () => {
    if (!session) return
    try {
      setError(null)
      setRoom(await getRoomState(session.user.id))
    } catch {
      setError('共有ルームを読み込めませんでした。通信状況を確認してください。')
    } finally {
      setIsLoading(false)
    }
  }, [session])

  useEffect(() => {
    const timeoutId = window.setTimeout(() => void loadRoom(), 0)
    return () => window.clearTimeout(timeoutId)
  }, [loadRoom])

  useEffect(() => {
    if (!roomId) return
    const channel = subscribeToRoom(roomId, () => void loadRoom())
    return () => {
      void unsubscribeFromRoom(channel)
    }
  }, [loadRoom, roomId])

  if (isLoading) return <LoadingScreen message="ふたりの部屋を探しています" />

  if (!room) {
    return (
      <RoomSetupScreen
        error={error}
        onCreate={async (displayName) => {
          await createRoom(displayName)
          await loadRoom()
        }}
        onJoin={async (inviteCode, displayName) => {
          await joinRoom(inviteCode, displayName)
          await loadRoom()
        }}
        onSignOut={signOut}
      />
    )
  }

  const currentMember = room.members.find((member) => member.userId === session?.user.id)
  if (session && currentMember && !currentMember.characterKey) {
    return (
      <CharacterSelectScreen
        room={room}
        userId={session.user.id}
        onChoose={async (characterKey) => {
          await chooseRoomCharacter(room.id, characterKey)
          await loadRoom()
        }}
        onSignOut={signOut}
      />
    )
  }

  return children(room)
}
