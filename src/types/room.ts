export type RoomRole = 'owner' | 'member'
export type CharacterKey = 'green_swordsman' | 'blue_mage'

export type RoomMember = {
  userId: string
  displayName: string
  role: RoomRole
  characterKey: CharacterKey | null
  joinedAt: string
}

export type RoomState = {
  id: string
  inviteCode: string
  createdAt: string
  members: RoomMember[]
}
