export type RoomRole = 'owner' | 'member'

export type RoomMember = {
  userId: string
  displayName: string
  role: RoomRole
  joinedAt: string
}

export type RoomState = {
  id: string
  inviteCode: string
  createdAt: string
  members: RoomMember[]
}
