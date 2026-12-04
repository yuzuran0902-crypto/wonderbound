export function getMonsterArtworkPath(monsterIndex: number, stage: number) {
  if (monsterIndex !== 1 || stage < 1 || stage > 8 || !Number.isInteger(stage)) return undefined
  return `monster-01/monster-01-stage-${String(stage).padStart(2, '0')}.png`
}
