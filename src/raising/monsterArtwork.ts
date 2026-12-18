export function getMonsterArtworkPath(monsterIndex: number, stage: number) {
  if (![1, 2, 3, 4].includes(monsterIndex) || stage < 1 || stage > 8 || !Number.isInteger(stage)) return undefined
  const index = String(monsterIndex).padStart(2, '0')
  return `monster-${index}/monster-${index}-stage-${String(stage).padStart(2, '0')}.png`
}
