create table public.battle_sessions (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  battle_key text not null check (battle_key = 'practice' or battle_key ~ '^region_(0[1-9]|1[0-2])_event_(03|06)$'),
  battle_kind text not null check (battle_kind in ('skirmish', 'decisive', 'practice')),
  status text not null default 'waiting' check (status in ('waiting', 'active', 'paused', 'victory', 'defeat')),
  phase text not null default 'ready' check (phase in ('ready', 'telegraph', 'command', 'timing', 'resolving', 'finished')),
  resume_phase text check (resume_phase in ('telegraph', 'command', 'timing', 'resolving')),
  phase_deadline timestamptz,
  turn_number integer not null default 1 check (turn_number > 0),
  enemy_hp integer not null check (enemy_hp >= 0),
  enemy_max_hp integer not null check (enemy_max_hp > 0),
  party_hp integer not null check (party_hp >= 0),
  party_max_hp integer not null check (party_max_hp > 0),
  enemy_stage smallint not null default 1 check (enemy_stage between 1 and 3),
  enemy_stage_count smallint not null check (enemy_stage_count between 2 and 3),
  battle_seed integer not null,
  weapon_stage smallint not null check (weapon_stage between 1 and 7),
  last_resolution jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index battle_sessions_active_room_key_unique
on public.battle_sessions(room_id, battle_key)
where status in ('waiting', 'active', 'paused');

create index battle_sessions_room_created_idx
on public.battle_sessions(room_id, created_at desc);

create table public.battle_participants (
  session_id uuid not null references public.battle_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  character_key text not null check (character_key in ('green_swordsman', 'blue_mage')),
  ready boolean not null default false,
  command_locked boolean not null default false,
  timing_locked boolean not null default false,
  connected boolean not null default true,
  last_seen_at timestamptz not null default now(),
  primary key (session_id, user_id),
  unique (session_id, character_key)
);

create table private.battle_turn_actions (
  session_id uuid not null references public.battle_sessions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  turn_number integer not null,
  character_key text not null check (character_key in ('green_swordsman', 'blue_mage')),
  command_key text not null check (command_key in ('gale_slash', 'single_stroke', 'shatter_strike', 'guardian', 'magic_bolt', 'mana_release', 'mana_enchant', 'barrier', 'wait')),
  judgement text check (judgement in ('miss', 'hit', 'perfect')),
  timing_position numeric check (timing_position between 0 and 1),
  submitted_at timestamptz not null default now(),
  primary key (session_id, user_id, turn_number)
);

alter table public.battle_sessions enable row level security;
alter table public.battle_participants enable row level security;
alter table private.battle_turn_actions enable row level security;

create policy "battle_sessions_select_room_members"
on public.battle_sessions for select to authenticated
using (private.is_room_member(room_id));

create policy "battle_participants_select_room_members"
on public.battle_participants for select to authenticated
using (
  exists (
    select 1 from public.battle_sessions session
    where session.id = battle_participants.session_id
      and private.is_room_member(session.room_id)
  )
);

revoke all on public.battle_sessions, public.battle_participants from anon, authenticated;
revoke all on private.battle_turn_actions from public, anon, authenticated;
grant select on public.battle_sessions, public.battle_participants to authenticated;

create or replace function private.battle_command_power(p_command text)
returns integer
language sql
immutable
security definer
set search_path = ''
as $$
  select case p_command
    when 'gale_slash' then 42
    when 'single_stroke' then 82
    when 'shatter_strike' then 28
    when 'magic_bolt' then 38
    when 'mana_release' then 78
    else 0
  end;
$$;

create or replace function private.battle_judgement_multiplier(p_judgement text)
returns numeric
language sql
immutable
security definer
set search_path = ''
as $$
  select case p_judgement when 'perfect' then 1.45 when 'hit' then 1 else 0 end;
$$;

create or replace function public.get_cooperative_battle_state(p_session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_session public.battle_sessions%rowtype;
  v_all_commands_locked boolean;
  v_result jsonb;
begin
  select * into v_session from public.battle_sessions where id = p_session_id;
  if v_session.id is null or not private.is_room_member(v_session.room_id) then
    raise exception 'Battle is not available';
  end if;

  select count(*) = 2 and bool_and(command_locked)
  into v_all_commands_locked
  from public.battle_participants
  where session_id = p_session_id;

  select jsonb_build_object(
    'id', v_session.id,
    'roomId', v_session.room_id,
    'battleKey', v_session.battle_key,
    'battleKind', v_session.battle_kind,
    'status', v_session.status,
    'phase', v_session.phase,
    'deadline', v_session.phase_deadline,
    'turn', v_session.turn_number,
    'enemyHp', v_session.enemy_hp,
    'enemyMaxHp', v_session.enemy_max_hp,
    'partyHp', v_session.party_hp,
    'partyMaxHp', v_session.party_max_hp,
    'enemyStage', v_session.enemy_stage,
    'enemyStageCount', v_session.enemy_stage_count,
    'seed', v_session.battle_seed,
    'weaponStage', v_session.weapon_stage,
    'lastResolution', v_session.last_resolution,
    'participants', coalesce((
      select jsonb_agg(jsonb_build_object(
        'userId', participant.user_id,
        'characterKey', participant.character_key,
        'ready', participant.ready,
        'commandLocked', participant.command_locked,
        'timingLocked', participant.timing_locked,
        'connected', participant.connected,
        'command', case
          when action.user_id = auth.uid() or v_all_commands_locked then action.command_key
          else null
        end,
        'judgement', case
          when participant.timing_locked and (action.user_id = auth.uid() or (
            select count(*) = 2 and bool_and(timing_locked)
            from public.battle_participants locked
            where locked.session_id = p_session_id
          )) then action.judgement
          else null
        end
      ) order by participant.character_key)
      from public.battle_participants participant
      left join private.battle_turn_actions action
        on action.session_id = participant.session_id
       and action.user_id = participant.user_id
       and action.turn_number = v_session.turn_number
      where participant.session_id = p_session_id
    ), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

create or replace function public.prepare_cooperative_battle(
  p_room_id uuid,
  p_battle_key text,
  p_weapon_stage integer default 1
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_character text;
  v_kind text;
  v_enemy_hp integer;
  v_party_hp integer;
  v_stages integer;
  v_session_id uuid;
  v_seed integer;
begin
  select character_key into v_character
  from public.room_members
  where room_id = p_room_id and user_id = auth.uid();

  if v_character is null then raise exception 'A character assignment is required'; end if;
  if p_battle_key <> 'practice' and p_battle_key !~ '^region_(0[1-9]|1[0-2])_event_(03|06)$' then
    raise exception 'Invalid battle key';
  end if;

  v_kind := case when p_battle_key = 'practice' then 'practice' when p_battle_key ~ 'event_06$' then 'decisive' else 'skirmish' end;
  v_enemy_hp := case when v_kind = 'decisive' then 1080 else 680 end;
  v_party_hp := case when v_kind = 'decisive' then 220 else 150 end;
  v_stages := case when v_kind = 'decisive' then 3 else 2 end;
  v_seed := abs(hashtext(p_battle_key));

  select id into v_session_id
  from public.battle_sessions
  where room_id = p_room_id and battle_key = p_battle_key and status in ('waiting', 'active', 'paused')
  order by created_at desc limit 1;

  if v_session_id is null then
    insert into public.battle_sessions (
      room_id, battle_key, battle_kind, enemy_hp, enemy_max_hp, party_hp, party_max_hp,
      enemy_stage_count, battle_seed, weapon_stage
    ) values (
      p_room_id, p_battle_key, v_kind, v_enemy_hp, v_enemy_hp, v_party_hp, v_party_hp,
      v_stages, v_seed, greatest(1, least(7, p_weapon_stage))
    ) returning id into v_session_id;
  end if;

  insert into public.battle_participants (session_id, user_id, character_key)
  values (v_session_id, auth.uid(), v_character)
  on conflict (session_id, user_id) do update
  set connected = true, last_seen_at = now();

  return public.get_cooperative_battle_state(v_session_id);
end;
$$;

create or replace function public.update_cooperative_battle(
  p_session_id uuid,
  p_action text,
  p_command text default null,
  p_judgement text default null,
  p_timing_position numeric default null,
  p_difficulty text default 'normal'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_session public.battle_sessions%rowtype;
  v_participant public.battle_participants%rowtype;
  v_all boolean;
  v_damage numeric := 0;
  v_taken integer := 13;
  v_combo text;
  v_perfect_pair boolean := false;
  v_guard_count integer := 0;
  v_intent text;
  v_enemy_stage integer;
  v_stage_multiplier numeric;
  v_enchant numeric := 1;
  v_pair text;
  v_resolution jsonb;
  v_resume text;
  v_command text;
  v_center numeric;
  v_width numeric;
  v_server_judgement text;
begin
  select * into v_session from public.battle_sessions where id = p_session_id for update;
  if v_session.id is null then raise exception 'Battle is not available'; end if;
  select * into v_participant from public.battle_participants
  where session_id = p_session_id and user_id = auth.uid() for update;
  if v_participant.user_id is null or not private.is_room_member(v_session.room_id) then
    raise exception 'Battle is not available';
  end if;

  update public.battle_participants
  set last_seen_at = now(), connected = case when p_action = 'disconnect' then false else true end
  where session_id = p_session_id and user_id = auth.uid();

  update public.battle_participants set connected = false
  where session_id = p_session_id and connected and last_seen_at < now() - interval '18 seconds';

  if v_session.status = 'active' and exists (
    select 1 from public.battle_participants where session_id = p_session_id and not connected
  ) and p_action <> 'disconnect' then
    update public.battle_sessions set status = 'paused', resume_phase = phase, phase_deadline = null, updated_at = now()
    where id = p_session_id;
    return public.get_cooperative_battle_state(p_session_id);
  end if;

  if p_action = 'retry' and v_session.status in ('victory', 'defeat') then
    delete from private.battle_turn_actions where session_id = p_session_id;
    update public.battle_participants set ready = false, command_locked = false, timing_locked = false, connected = true, last_seen_at = now()
    where session_id = p_session_id;
    update public.battle_sessions set status = 'waiting', phase = 'ready', resume_phase = null, phase_deadline = null,
      turn_number = 1, enemy_hp = enemy_max_hp, party_hp = party_max_hp, enemy_stage = 1, last_resolution = null, updated_at = now()
    where id = p_session_id;
    return public.get_cooperative_battle_state(p_session_id);
  elsif p_action = 'disconnect' then
    if v_session.status = 'active' then
      update public.battle_sessions
      set status = 'paused', resume_phase = phase, phase_deadline = null, updated_at = now()
      where id = p_session_id;
    end if;
    return public.get_cooperative_battle_state(p_session_id);
  elsif p_action = 'reconnect' and v_session.status = 'paused' then
    select count(*) = 2 and bool_and(connected) into v_all
    from public.battle_participants where session_id = p_session_id;
    if v_all then
      v_resume := coalesce(v_session.resume_phase, 'telegraph');
      update public.battle_sessions set
        status = 'active', phase = v_resume, resume_phase = null,
        phase_deadline = now() + case v_resume when 'telegraph' then interval '2 seconds' when 'command' then interval '5 seconds' when 'timing' then interval '8 seconds' else interval '2.5 seconds' end,
        updated_at = now()
      where id = p_session_id;
    end if;
    return public.get_cooperative_battle_state(p_session_id);
  elsif p_action in ('reconnect', 'heartbeat') then
    if v_session.status = 'waiting' then
      select count(*) = 2 and bool_and(ready and connected) into v_all
      from public.battle_participants where session_id = p_session_id;
      if v_all then
        update public.battle_sessions set status = 'active', phase = 'telegraph', phase_deadline = now() + interval '2 seconds', updated_at = now()
        where id = p_session_id;
      end if;
    end if;
    return public.get_cooperative_battle_state(p_session_id);
  elsif p_action = 'ready' and v_session.phase = 'ready' then
    update public.battle_participants set ready = true where session_id = p_session_id and user_id = auth.uid();
    select count(*) = 2 and bool_and(ready and connected) into v_all from public.battle_participants where session_id = p_session_id;
    if v_all then
      update public.battle_sessions set status = 'active', phase = 'telegraph', phase_deadline = now() + interval '2 seconds', updated_at = now()
      where id = p_session_id;
    end if;
  elsif p_action = 'command' and v_session.phase = 'command' then
    if v_session.phase_deadline <= now() then raise exception 'Command selection time expired'; end if;
    if p_command not in ('gale_slash', 'single_stroke', 'shatter_strike', 'guardian', 'magic_bolt', 'mana_release', 'mana_enchant', 'barrier') then
      raise exception 'Invalid command';
    end if;
    if (v_participant.character_key = 'green_swordsman' and p_command not in ('gale_slash', 'single_stroke', 'shatter_strike', 'guardian'))
      or (v_participant.character_key = 'blue_mage' and p_command not in ('magic_bolt', 'mana_release', 'mana_enchant', 'barrier')) then
      raise exception 'Command does not belong to this character';
    end if;
    if v_participant.command_locked then raise exception 'Command is already locked'; end if;
    insert into private.battle_turn_actions (session_id, user_id, turn_number, character_key, command_key)
    values (p_session_id, auth.uid(), v_session.turn_number, v_participant.character_key, p_command)
    on conflict (session_id, user_id, turn_number) do nothing;
    update public.battle_participants set command_locked = true where session_id = p_session_id and user_id = auth.uid();
    select count(*) = 2 and bool_and(command_locked) into v_all from public.battle_participants where session_id = p_session_id;
    if v_all then
      update public.battle_sessions set phase = 'timing', phase_deadline = now() + interval '8 seconds', updated_at = now() where id = p_session_id;
    end if;
  elsif p_action = 'timing' and v_session.phase = 'timing' then
    if v_session.phase_deadline <= now() then raise exception 'Timing input expired'; end if;
    if p_judgement not in ('miss', 'hit', 'perfect') or p_timing_position not between 0 and 1 or p_difficulty not in ('easy', 'normal', 'hard') then
      raise exception 'Invalid timing result';
    end if;
    if not v_participant.command_locked or v_participant.timing_locked then raise exception 'Timing is not available'; end if;
    select command_key into v_command from private.battle_turn_actions
    where session_id = p_session_id and user_id = auth.uid() and turn_number = v_session.turn_number;
    v_center := 0.2 + ((abs(mod(v_session.battle_seed::bigint * 31 + v_session.turn_number::bigint * 17 + length(v_command)::bigint * 13, 1000)))::numeric / 1000) * 0.6;
    v_width := case v_command
      when 'gale_slash' then 0.40 when 'single_stroke' then 0.12 when 'shatter_strike' then 0.25 when 'guardian' then 0.45
      when 'magic_bolt' then 0.35 when 'mana_release' then 0.10 when 'mana_enchant' then 0.25 when 'barrier' then 0.45 else 0 end;
    v_width := least(0.5, v_width * case p_difficulty when 'easy' then 1.25 when 'hard' then 0.8 else 1 end);
    v_server_judgement := case
      when abs(p_timing_position - v_center) <= v_width * 0.16 then 'perfect'
      when abs(p_timing_position - v_center) <= v_width / 2 then 'hit'
      else 'miss' end;
    update private.battle_turn_actions set judgement = v_server_judgement, timing_position = p_timing_position, submitted_at = now()
    where session_id = p_session_id and user_id = auth.uid() and turn_number = v_session.turn_number;
    update public.battle_participants set timing_locked = true where session_id = p_session_id and user_id = auth.uid();
  elsif p_action <> 'advance' then
    raise exception 'Action is not available in the current phase';
  end if;

  select * into v_session from public.battle_sessions where id = p_session_id for update;

  if p_action = 'advance' and v_session.phase = 'telegraph' and v_session.phase_deadline <= now() then
    update public.battle_sessions set phase = 'command', phase_deadline = now() + interval '5 seconds', updated_at = now() where id = p_session_id;
  elsif p_action = 'advance' and v_session.phase = 'command' and v_session.phase_deadline <= now() then
    insert into private.battle_turn_actions (session_id, user_id, turn_number, character_key, command_key, judgement)
    select p_session_id, participant.user_id, v_session.turn_number, participant.character_key, 'wait', 'miss'
    from public.battle_participants participant
    where participant.session_id = p_session_id and not participant.command_locked
    on conflict do nothing;
    update public.battle_participants set command_locked = true, timing_locked = true where session_id = p_session_id and not command_locked;
    update public.battle_sessions set phase = 'timing', phase_deadline = now() + interval '8 seconds', updated_at = now() where id = p_session_id;
  elsif p_action = 'advance' and v_session.phase = 'timing' and v_session.phase_deadline <= now() then
    update private.battle_turn_actions set judgement = 'miss', timing_position = 0
    where session_id = p_session_id and turn_number = v_session.turn_number and judgement is null;
    update public.battle_participants set timing_locked = true where session_id = p_session_id and not timing_locked;
  elsif p_action = 'advance' and v_session.phase = 'resolving' and v_session.phase_deadline <= now() then
    if v_session.enemy_hp <= 0 then
      update public.battle_sessions set status = 'victory', phase = 'finished', phase_deadline = null, updated_at = now() where id = p_session_id;
    elsif v_session.party_hp <= 0 then
      update public.battle_sessions set status = 'defeat', phase = 'finished', phase_deadline = null, updated_at = now() where id = p_session_id;
    else
      update public.battle_sessions set phase = 'telegraph', phase_deadline = now() + interval '2 seconds', turn_number = turn_number + 1, last_resolution = null, updated_at = now() where id = p_session_id;
      update public.battle_participants set command_locked = false, timing_locked = false where session_id = p_session_id;
    end if;
  end if;

  select * into v_session from public.battle_sessions where id = p_session_id for update;
  select count(*) = 2 and bool_and(timing_locked) into v_all from public.battle_participants where session_id = p_session_id;

  if v_session.phase = 'timing' and v_all then
    v_intent := case
      when v_session.enemy_stage >= 3 then (array['heavy','guard','normal','exposed'])[(abs(v_session.battle_seed + v_session.turn_number * 7 + v_session.enemy_stage * 3) % 4) + 1]
      when v_session.enemy_stage = 2 then (array['normal','heavy','guard','exposed'])[(abs(v_session.battle_seed + v_session.turn_number * 7 + v_session.enemy_stage * 3) % 4) + 1]
      else (array['normal','guard','normal','heavy','exposed'])[(abs(v_session.battle_seed + v_session.turn_number * 7 + v_session.enemy_stage * 3) % 5) + 1]
    end;
    select string_agg(command_key, '+' order by command_key) filter (where judgement <> 'miss'),
      bool_and(judgement = 'perfect'),
      count(*) filter (where command_key in ('guardian', 'barrier') and judgement <> 'miss'),
      max(case when command_key = 'mana_enchant' and judgement <> 'miss' then case when judgement = 'perfect' then 1.65 else 1.4 end else 1 end)
    into v_pair, v_perfect_pair, v_guard_count, v_enchant
    from private.battle_turn_actions
    where session_id = p_session_id and turn_number = v_session.turn_number and command_key <> 'wait'
    having count(*) > 0;

    select coalesce(sum(
      private.battle_command_power(command_key)
      * private.battle_judgement_multiplier(judgement)
      * case when character_key = 'green_swordsman' then v_enchant else 1 end
    ), 0) into v_damage
    from private.battle_turn_actions
    where session_id = p_session_id and turn_number = v_session.turn_number;

    if v_pair = 'mana_enchant+single_stroke' then v_combo := 'azure_verdant'; v_damage := v_damage + 72;
    elsif v_pair = 'magic_bolt+shatter_strike' then v_combo := 'spellbreaker'; v_damage := v_damage + 52;
    elsif v_pair = 'barrier+guardian' then v_combo := 'twin_guard';
    elsif v_pair = 'mana_release+single_stroke' then v_combo := 'twin_fang'; v_damage := v_damage + 94;
    end if;

    if v_perfect_pair and v_combo is not null then v_damage := v_damage * 1.22; end if;
    if v_intent = 'guard' and position('shatter_strike' in coalesce(v_pair, '')) = 0 then v_damage := v_damage * 0.55; end if;
    if v_intent = 'exposed' then v_damage := v_damage * 1.35; end if;
    v_stage_multiplier := 1 + (v_session.weapon_stage - 1) * 0.07;
    v_damage := round(v_damage * v_stage_multiplier);
    v_taken := case when v_intent = 'heavy' then 24 when v_intent = 'exposed' then 7 else 13 end;
    if v_combo = 'twin_guard' then v_taken := round(v_taken * 0.1); else v_taken := round(v_taken * greatest(0.18, 1 - v_guard_count * 0.32)); end if;

    v_enemy_stage := case
      when v_session.enemy_stage_count = 3 and (v_session.enemy_hp - v_damage)::numeric / v_session.enemy_max_hp <= 0.34 then 3
      when v_session.enemy_stage_count = 3 and (v_session.enemy_hp - v_damage)::numeric / v_session.enemy_max_hp <= 0.67 then 2
      when v_session.enemy_stage_count = 2 and (v_session.enemy_hp - v_damage)::numeric / v_session.enemy_max_hp <= 0.5 then 2
      else 1 end;
    v_resolution := jsonb_build_object('damageDealt', v_damage, 'damageTaken', v_taken, 'comboKey', v_combo, 'perfectPair', v_perfect_pair, 'intent', v_intent, 'stageChanged', v_enemy_stage <> v_session.enemy_stage);
    update public.battle_sessions set
      phase = 'resolving', phase_deadline = now() + interval '2.5 seconds',
      enemy_hp = greatest(0, enemy_hp - v_damage::integer), party_hp = greatest(0, party_hp - v_taken),
      enemy_stage = v_enemy_stage, last_resolution = v_resolution, updated_at = now()
    where id = p_session_id;
  end if;

  return public.get_cooperative_battle_state(p_session_id);
end;
$$;

revoke all on function public.get_cooperative_battle_state(uuid) from public, anon;
revoke all on function public.prepare_cooperative_battle(uuid, text, integer) from public, anon;
revoke all on function public.update_cooperative_battle(uuid, text, text, text, numeric, text) from public, anon;
grant execute on function public.get_cooperative_battle_state(uuid) to authenticated;
grant execute on function public.prepare_cooperative_battle(uuid, text, integer) to authenticated;
grant execute on function public.update_cooperative_battle(uuid, text, text, text, numeric, text) to authenticated;
revoke all on function private.battle_command_power(text) from public, anon, authenticated;
revoke all on function private.battle_judgement_multiplier(text) from public, anon, authenticated;

alter publication supabase_realtime add table public.battle_sessions;
alter publication supabase_realtime add table public.battle_participants;
