export type CraftRecord = {
  id: string
  roomId: string
  title: string
  craftDate: string
  notes: string
  photoPath: string | null
  photoUrl: string | null
  createdBy: string
  createdAt: string
  updatedAt: string
}

export type CraftRecordInput = {
  title: string
  craftDate: string
  notes: string
}
