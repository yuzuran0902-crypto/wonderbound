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

  it('allows eight story events per region without weakening server-side unlock checks', () => {
    expect(migrations).toMatch(/story_content_event_index_check[\s\S]*?event_index between 1 and 8/i)
    expect(migrations).toMatch(/event_key ~ '\^region_\(0\[1-9\]\|1\[0-2\]\)_event_0\[1-8\]\$'/i)
    expect(migrations).toMatch(/v_required_level := \(\(v_region - 1\) \* 8\) \+ v_event/i)
  })

  it('enforces different character assignments inside one room', () => {
    expect(migrations).toMatch(/create unique index room_members_room_character_unique[\s\S]*?on public\.room_members\(room_id, character_key\)[\s\S]*?where character_key is not null/i)
    expect(migrations).toMatch(/character_key in \('green_swordsman', 'blue_mage'\)/i)
  })

  it('stores story reads per user while keeping one shared choice', () => {
    expect(migrations).toMatch(/create table public\.story_event_reads[\s\S]*?primary key \(room_id, event_key, user_id\)/i)
    expect(migrations).toMatch(/create table public\.story_choices[\s\S]*?primary key \(room_id, event_key\)/i)
    expect(migrations).toMatch(/on conflict \(room_id, event_key\) do nothing/i)
  })

  it('pins started events to their original manuscript revision', () => {
    expect(migrations).toMatch(/create table private\.story_content_revisions[\s\S]*?primary key \(revision, event_key\)/i)
    expect(migrations).toMatch(/create table private\.room_story_event_revisions[\s\S]*?primary key \(room_id, event_key\)/i)
    expect(migrations).toMatch(/from public\.story_event_progress progress[\s\S]*?'v1'/i)
    expect(migrations).toMatch(/from private\.room_story_event_revisions assignment[\s\S]*?assignment\.room_id = p_room_id/i)
    expect(migrations).toMatch(/create table private\.room_story_event_revision_history[\s\S]*?from_revision[\s\S]*?to_revision/i)
  })

  it('requires a different room member to approve quest XP atomically', () => {
    expect(migrations).toMatch(/create table public\.quest_approval_requests[\s\S]*?unique \(quest_id, period_key\)/i)
    expect(migrations).toMatch(/if v_request\.requested_by = p_reviewer then[\s\S]*?cannot approve their own quest/i)
    expect(migrations).toMatch(/insert into public\.quest_completions[\s\S]*?insert into public\.adventure_progress/i)
    expect(migrations).toMatch(/create or replace function public\.complete_quest[\s\S]*?Partner approval is required/i)
  })

  it('serializes duplicate and batch quest approvals', () => {
    expect(migrations).toMatch(/select \* into v_request from public\.quest_approval_requests[\s\S]*?for update/i)
    expect(migrations).toMatch(/for update skip locked/i)
    expect(migrations).toMatch(/status = 'pending' and requested_by <> auth\.uid\(\)/i)
  })

  it('keeps cooperative commands private until both players lock them', () => {
    expect(migrations).toMatch(/create table private\.battle_turn_actions/i)
    expect(migrations).toMatch(/when action\.user_id = auth\.uid\(\) or v_all_commands_locked then action\.command_key/i)
    expect(migrations).toMatch(/battle_sessions_active_room_key_unique[\s\S]*?where status in \('waiting', 'active', 'paused'\)/i)
  })

  it('resolves cooperative timing and damage in one server transaction', () => {
    expect(migrations).toMatch(/create or replace function public\.update_cooperative_battle/i)
    expect(migrations).toMatch(/for update[\s\S]*?v_server_judgement[\s\S]*?update public\.battle_sessions set[\s\S]*?enemy_hp = greatest/i)
    expect(migrations).toMatch(/status = 'paused'[\s\S]*?resume_phase = phase/i)
  })
})
