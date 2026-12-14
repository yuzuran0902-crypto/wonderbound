/// <reference types="node" />

import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { QUEST_TYPE_CONFIG, XP_PER_LEVEL } from './quests'

const migrationsDirectory = fileURLToPath(new URL('../../supabase/migrations/', import.meta.url))
const migrations = readdirSync(migrationsDirectory)
  .filter((name) => name.endsWith('.sql'))
  .sort()
  .map((name) => readFileSync(`${migrationsDirectory}/${name}`, 'utf8'))
  .join('\n')

describe('frontend and database progression contract', () => {
  it('keeps every quest reward equal to the protected database calculation', () => {
    const definitions = [...migrations.matchAll(
      /create\s+or\s+replace\s+function\s+private\.quest_xp\([^)]*\)[\s\S]*?as\s+\$\$([\s\S]*?)\$\$;/gi,
    )]
    const latestDefinition = definitions.at(-1)?.[1]

    expect(latestDefinition).toBeDefined()
    for (const [questType, config] of Object.entries(QUEST_TYPE_CONFIG)) {
      expect(latestDefinition).toMatch(new RegExp(`when\\s+'${questType}'\\s+then\\s+${config.xp}\\b`, 'i'))
    }
  })

  it('keeps the database story level calculation at 50 XP per level', () => {
    const storyLevelCalculations = migrations.match(/floor\(coalesce\(progress\.total_xp, 0\)::numeric \/ 50\)/g) ?? []

    expect(XP_PER_LEVEL).toBe(50)
    expect(storyLevelCalculations.length).toBeGreaterThanOrEqual(2)
  })
})
