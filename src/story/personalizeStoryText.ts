export type StoryPlayerNames = {
  blue: string
  green: string
}

const GREEN_LABELS = ['緑の剣士', '緑の子']
const BLUE_LABELS = ['青の魔法使い', '青の子']

export function personalizeStoryText(text: string, names: StoryPlayerNames) {
  let personalized = text
  for (const label of GREEN_LABELS) personalized = personalized.replaceAll(label, () => names.green)
  for (const label of BLUE_LABELS) personalized = personalized.replaceAll(label, () => names.blue)
  return personalized
}
