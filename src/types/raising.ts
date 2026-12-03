export type MonsterAnswerState = {
  questionDate: string
  monsterIndex: number
  myAnswer: string | null
  partnerSubmitted: boolean
  partnerAnswer: string | null
  updatedAt: string | null
}

export type MonsterConfig = {
  index: number
  label: string
  releaseDate: string
  endDate: string
}
