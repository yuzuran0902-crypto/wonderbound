export type StoryEventProgress = {
  eventKey: string
  viewedAt: string
  firstViewedBy: string
}

export type StoryCatalogEntry = {
  eventKey: string
  kind: 'opening' | 'region' | 'ending'
  regionIndex: number | null
  eventIndex: number | null
  regionLabel: string | null
  eventTitle: string
  unlockDate: string
}

export type StoryChoiceRecord = {
  eventKey: string
  choiceKey: string
  chosenAt: string
}

export type StoryOption = {
  id: string
  label: string
  response: string
}

export type StoryScene = {
  id: string
  type: 'narration' | 'dialogue' | 'battle' | 'choice'
  speaker?: string
  text: string
  backdrop: string
  options?: StoryOption[]
}

export type StoryEventContent = {
  eventKey: string
  kind: 'opening' | 'region' | 'ending'
  regionLabel: string | null
  title: string
  scenes: StoryScene[]
}
