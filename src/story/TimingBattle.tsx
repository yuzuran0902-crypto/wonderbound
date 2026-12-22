import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useGameAudio } from '../audio/audioStore'
import { useDisplayPreferences } from '../config/displayPreferences'
import {
  getCooperativeBattleState,
  prepareCooperativeBattle,
  subscribeToCooperativeBattle,
  unsubscribeFromCooperativeBattle,
  updateCooperativeBattle,
} from '../data/battleService'
import type { CooperativeBattleState } from '../types/battle'
import type { CharacterKey } from '../types/room'
import { BATTLE_DIFFICULTY_LABELS, useBattleDifficulty } from './battlePreferences'
import {
  BATTLE_COMMANDS,
  getBattleStartingStats,
  getCommandTimingConfig,
  getCommandsForCharacter,
  getEnemyIntent,
  getEnemyStage,
  resolveBattleTurn,
  stableBattleSeed,
  type BattleCommandKey,
  type EnemyIntent,
} from './cooperativeBattle'
import { getTimingCursorPosition, judgeBattleTiming, type TimingJudgement } from './battleTiming'

type TimingBattleProps = {
  battleKey?: string
  characterKey?: CharacterKey
  mode?: 'solo' | 'cooperative'
  onComplete: () => void
  practice?: boolean
  roomId?: string
  userId?: string
  weaponStage?: number
}

const INTENT_LABELS: Record<EnemyIntent, string> = {
  normal: '攻撃の構え',
  heavy: '強い攻撃が来る！',
  guard: '守りを固めている',
  exposed: '弱点が見えている！',
}

const COMBO_LABELS = {
  azure_verdant: '蒼翠の一閃',
  spellbreaker: '破魔連撃',
  twin_guard: '双護結界',
  twin_fang: '双牙の轟撃',
} as const

const RESULT_LABELS: Record<TimingJudgement, string> = { hit: 'GOOD', miss: 'MISS', perfect: 'PERFECT' }

export function TimingBattle(props: TimingBattleProps) {
  const cooperative = props.mode === 'cooperative' || (!props.practice && Boolean(props.roomId && props.userId && props.characterKey))
  if (cooperative && props.roomId && props.userId && props.characterKey) {
    return <RealtimeCommandBattle {...props} characterKey={props.characterKey} roomId={props.roomId} userId={props.userId} />
  }
  return <SoloCommandBattle {...props} characterKey={props.characterKey ?? 'green_swordsman'} />
}

function BattleFrame({ children, difficultyLabel, enemyHp, enemyMaxHp, enemyStage, partyHp, partyMaxHp, practice, turn, weaponStage }: {
  children: ReactNode
  difficultyLabel: string
  enemyHp: number
  enemyMaxHp: number
  enemyStage: number
  partyHp: number
  partyMaxHp: number
  practice: boolean
  turn: number
  weaponStage: number
}) {
  return (
    <section aria-label="協力コマンドバトル" className="timing-battle command-battle" data-weapon-stage={weaponStage}>
      <div className="timing-battle__heading">
        <div><small>{practice ? 'BATTLE PRACTICE' : 'CO-OP BATTLE'} · {difficultyLabel}</small><h3>TURN {turn} · 敵の段階 {enemyStage}</h3></div>
      </div>
      <div className="command-battle__status" aria-label="戦闘状況">
        <HpMeter label="敵" max={enemyMaxHp} value={enemyHp} />
        <HpMeter label="ふたり" max={partyMaxHp} value={partyHp} />
      </div>
      {children}
    </section>
  )
}

function HpMeter({ label, max, value }: { label: string; max: number; value: number }) {
  return <div className="command-battle__hp"><span>{label}</span><div aria-valuemax={max} aria-valuemin={0} aria-valuenow={value} role="progressbar"><i style={{ width: `${Math.max(0, value / max) * 100}%` }} /></div><strong>{value}</strong></div>
}

function CommandGrid({ characterKey, disabled, onSelect }: { characterKey: CharacterKey; disabled?: boolean; onSelect: (command: Exclude<BattleCommandKey, 'wait'>) => void }) {
  return (
    <div aria-label="コマンド選択" className="command-battle__commands" role="group">
      {getCommandsForCharacter(characterKey).map((command) => <button disabled={disabled} key={command.key} onClick={() => onSelect(command.key)} type="button"><strong>{command.label}</strong><small>成功範囲 {Math.round(command.successWidth * 100)}%</small></button>)}
    </div>
  )
}

function TimingGauge({ command, onJudge, seed, turn }: { command: Exclude<BattleCommandKey, 'wait'>; onJudge: (judgement: TimingJudgement, position: number) => void; seed: number; turn: number }) {
  const { difficulty } = useBattleDifficulty()
  const { powerSaving, reducedMotion } = useDisplayPreferences()
  const simplified = powerSaving || reducedMotion
  const startedAt = useRef(0)
  const [locked, setLocked] = useState(false)
  const config = getCommandTimingConfig(command, difficulty, seed, turn)

  useEffect(() => { startedAt.current = performance.now() }, [command, seed, turn])

  function tap() {
    if (locked) return
    const position = simplified ? config.center : getTimingCursorPosition(performance.now() - startedAt.current, config.duration)
    setLocked(true)
    onJudge(judgeBattleTiming(position, config.center, config.width), position)
  }

  return (
    <div className="command-battle__timing">
      <p><strong>{BATTLE_COMMANDS[command].label}</strong> · {simplified ? '動きを減らした操作です' : '光る範囲でタップ！'}</p>
      <div aria-label="タイミングゲージ" className="timing-battle__bar" role="img">
        <span className="timing-battle__target" style={{ left: `${(config.center - config.width / 2) * 100}%`, width: `${config.width * 100}%` }} />
        <span className="timing-battle__cursor" data-static={simplified} style={simplified ? { left: `${config.center * 100}%` } : { animationDuration: `${config.duration}ms` }} />
      </div>
      <button className="primary-button primary-button--wide" disabled={locked} onClick={tap} type="button">今だ！</button>
    </div>
  )
}

function SoloCommandBattle({ characterKey, onComplete, practice = false, weaponStage = 1 }: TimingBattleProps & { characterKey: CharacterKey }) {
  const { play } = useGameAudio()
  const { difficulty } = useBattleDifficulty()
  const seed = stableBattleSeed('solo-practice')
  const stats = getBattleStartingStats('skirmish')
  const [enemyHp, setEnemyHp] = useState(practice ? 260 : stats.enemyHp)
  const enemyMaxHp = practice ? 260 : stats.enemyHp
  const [partyHp, setPartyHp] = useState(70)
  const [turn, setTurn] = useState(1)
  const [phase, setPhase] = useState<'command' | 'timing' | 'result' | 'victory' | 'defeat'>('command')
  const [command, setCommand] = useState<Exclude<BattleCommandKey, 'wait'> | null>(null)
  const [result, setResult] = useState<ReturnType<typeof resolveBattleTurn> | null>(null)
  const intent = getEnemyIntent(seed, turn, getEnemyStage(enemyHp, enemyMaxHp, 2))

  function judge(judgement: TimingJudgement) {
    if (!command) return
    const partnerCharacter: CharacterKey = characterKey === 'green_swordsman' ? 'blue_mage' : 'green_swordsman'
    const partnerCommands = getCommandsForCharacter(partnerCharacter)
    const partnerCommand = partnerCommands[(seed + turn * 3) % partnerCommands.length]
    const resolution = resolveBattleTurn({
      actions: [
        { character: characterKey, command, judgement },
        { character: partnerCharacter, command: partnerCommand.key, judgement: turn % 3 === 0 ? 'perfect' : 'hit' },
      ], enemyIntent: intent, weaponStage,
    })
    const nextEnemyHp = Math.max(0, enemyHp - resolution.damageDealt)
    const nextPartyHp = Math.max(0, partyHp - resolution.damageTaken)
    setEnemyHp(nextEnemyHp); setPartyHp(nextPartyHp); setResult(resolution); play('battle')
    if (nextEnemyHp === 0) { setPhase('victory'); play('confirm'); onComplete() }
    else if (nextPartyHp === 0) setPhase('defeat')
    else setPhase('result')
  }

  function nextTurn() { setTurn((current) => current + 1); setCommand(null); setResult(null); setPhase('command') }
  function retry() { setEnemyHp(enemyMaxHp); setPartyHp(70); setTurn(1); setCommand(null); setResult(null); setPhase('command') }

  return (
    <BattleFrame difficultyLabel={BATTLE_DIFFICULTY_LABELS[difficulty]} enemyHp={enemyHp} enemyMaxHp={enemyMaxHp} enemyStage={getEnemyStage(enemyHp, enemyMaxHp, 2)} partyHp={partyHp} partyMaxHp={70} practice={practice} turn={turn} weaponStage={weaponStage}>
      {phase === 'command' ? <><Intent intent={intent} /><p>5秒を意識して、自分の技を選びます。</p><CommandGrid characterKey={characterKey} onSelect={(selected) => { setCommand(selected); setPhase('timing') }} /></> : null}
      {phase === 'timing' && command ? <TimingGauge command={command} onJudge={judge} seed={seed} turn={turn} /> : null}
      {phase === 'result' && result ? <Resolution command={command} result={result} onNext={nextTurn} /> : null}
      {phase === 'victory' ? <FinishPanel practice={practice} result="victory" onRetry={retry} /> : null}
      {phase === 'defeat' ? <FinishPanel practice={practice} result="defeat" onRetry={retry} /> : null}
    </BattleFrame>
  )
}

function RealtimeCommandBattle({ battleKey = 'practice', characterKey, onComplete, practice = false, roomId, userId, weaponStage = 1 }: TimingBattleProps & { characterKey: CharacterKey; roomId: string; userId: string }) {
  const { play } = useGameAudio()
  const { difficulty } = useBattleDifficulty()
  const [battle, setBattle] = useState<CooperativeBattleState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [countdown, setCountdown] = useState<number | null>(null)
  const completedRef = useRef(false)
  const sessionId = battle?.id

  const load = useCallback(async (id: string) => {
    try { setBattle(await getCooperativeBattleState(id)); setError(null) }
    catch { setError('戦闘の同期に失敗しました。通信状況を確認してください。') }
  }, [])

  useEffect(() => {
    let active = true
    void prepareCooperativeBattle(roomId, battleKey, weaponStage).then((state) => { if (active) setBattle(state) }).catch(() => { if (active) setError('協力戦闘を準備できませんでした。少し待ってから再度お試しください。') })
    return () => { active = false }
  }, [battleKey, roomId, weaponStage])

  useEffect(() => {
    if (!sessionId) return
    const channel = subscribeToCooperativeBattle(sessionId, () => void load(sessionId))
    return () => { void unsubscribeFromCooperativeBattle(channel) }
  }, [load, sessionId])

  useEffect(() => {
    if (!sessionId) return
    const onVisibility = () => { void updateCooperativeBattle(sessionId, document.hidden ? 'disconnect' : 'reconnect').then(setBattle).catch(() => undefined) }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [sessionId])

  useEffect(() => {
    if (!sessionId) return
    const heartbeat = window.setInterval(() => {
      if (!document.hidden) void updateCooperativeBattle(sessionId, 'heartbeat').then(setBattle).catch(() => undefined)
    }, 8_000)
    return () => window.clearInterval(heartbeat)
  }, [sessionId])

  useEffect(() => {
    if (!battle?.deadline || battle.status !== 'active') return
    const updateCountdown = () => setCountdown(Math.max(0, Math.ceil((Date.parse(battle.deadline!) - Date.now()) / 1_000)))
    updateCountdown()
    const timer = window.setInterval(() => {
      updateCountdown()
      if (Date.parse(battle.deadline!) <= Date.now()) void updateCooperativeBattle(battle.id, 'advance').then(setBattle).catch(() => undefined)
    }, 250)
    return () => window.clearInterval(timer)
  }, [battle?.deadline, battle?.id, battle?.phase, battle?.status])

  useEffect(() => {
    if (battle?.status === 'victory' && !completedRef.current) { completedRef.current = true; play('confirm'); onComplete() }
  }, [battle?.status, onComplete, play])

  const act = useCallback(async (action: Parameters<typeof updateCooperativeBattle>[1], options?: Parameters<typeof updateCooperativeBattle>[2]) => {
    if (!battle || busy) return
    setBusy(true)
    try { setBattle(await updateCooperativeBattle(battle.id, action, options)); setError(null) }
    catch { setError('操作を同期できませんでした。もう一度お試しください。') }
    finally { setBusy(false) }
  }, [battle, busy])

  const me = battle?.participants.find((participant) => participant.userId === userId)
  const partner = battle?.participants.find((participant) => participant.userId !== userId)
  const intent = battle ? getEnemyIntent(battle.seed, battle.turn, battle.enemyStage) : 'normal'
  const partnerStatus = !partner ? '参加待ち'
    : battle?.phase === 'command' ? partner.commandLocked ? 'コマンド確定' : '選択中'
      : battle?.phase === 'timing' ? partner.timingLocked ? '操作完了' : '操作中'
        : partner.ready ? '準備完了' : '待機中'

  if (!battle) return <section className="timing-battle command-battle"><p>{error ?? '協力戦闘を準備しています…'}</p></section>

  return (
    <BattleFrame difficultyLabel={BATTLE_DIFFICULTY_LABELS[difficulty]} enemyHp={battle.enemyHp} enemyMaxHp={battle.enemyMaxHp} enemyStage={battle.enemyStage} partyHp={battle.partyHp} partyMaxHp={battle.partyMaxHp} practice={practice} turn={battle.turn} weaponStage={battle.weaponStage}>
      <div className="command-battle__partner" data-ready={Boolean(partner?.ready)}><span>{partner ? partner.connected ? '相手は接続中' : '相手との通信が中断中' : '相手の参加を待っています'}</span><strong>{partnerStatus}</strong></div>
      {error ? <p className="form-error" role="alert">{error}</p> : null}
      {battle.status === 'paused' ? <div className="command-battle__notice"><strong>戦闘を一時停止しました</strong><p>2人の接続が戻ると同じターンから再開します。</p><button className="secondary-button" onClick={() => void act('reconnect')} type="button">再接続する</button></div> : null}
      {battle.phase === 'ready' ? <div className="command-battle__notice"><strong>2人で準備</strong><p>双方が準備完了を押すと始まります。</p><button className="primary-button" disabled={busy || me?.ready} onClick={() => void act('ready')} type="button">{me?.ready ? '相手を待っています' : '準備完了'}</button></div> : null}
      {battle.phase === 'telegraph' ? <><Intent intent={intent} /><Countdown seconds={countdown} /></> : null}
      {battle.phase === 'command' ? <><Intent intent={intent} /><Countdown seconds={countdown} />{me?.commandLocked ? <Locked label="コマンド確定。相手を待っています" /> : <CommandGrid characterKey={characterKey} disabled={busy} onSelect={(command) => void act('command', { command })} />}</> : null}
      {battle.phase === 'timing' ? me?.timingLocked || !me?.command || me.command === 'wait'
        ? <Locked label={me?.command === 'wait' ? '時間切れのため、このターンは待機します' : 'タイミング確定。相手を待っています'} />
        : <><Countdown seconds={countdown} /><TimingGauge command={me.command} onJudge={(judgement, timingPosition) => { play('battle'); void act('timing', { difficulty, judgement, timingPosition }) }} seed={battle.seed} turn={battle.turn} /></> : null}
      {battle.phase === 'resolving' && battle.lastResolution ? <ServerResolution resolution={battle.lastResolution} participants={battle.participants} /> : null}
      {battle.status === 'victory' ? <FinishPanel onRetry={practice ? () => void act('retry') : undefined} practice={practice} result="victory" /> : null}
      {battle.status === 'defeat' ? <FinishPanel onRetry={() => void act('retry')} practice={practice} result="defeat" /> : null}
    </BattleFrame>
  )
}

function Intent({ intent }: { intent: EnemyIntent }) { return <div aria-live="polite" className="command-battle__intent" data-intent={intent}><small>ENEMY</small><strong>{INTENT_LABELS[intent]}</strong></div> }
function Countdown({ seconds }: { seconds: number | null }) { return seconds === null ? null : <p aria-live="polite" className="command-battle__countdown">残り {seconds} 秒</p> }
function Locked({ label }: { label: string }) { return <div aria-live="polite" className="command-battle__notice"><strong>{label}</strong><span className="command-battle__waiting" aria-hidden="true">•••</span></div> }

function Resolution({ command, result, onNext }: { command: Exclude<BattleCommandKey, 'wait'> | null; result: ReturnType<typeof resolveBattleTurn>; onNext: () => void }) {
  return <div className="command-battle__resolution" data-combo={Boolean(result.comboLabel)}>{command ? <BattleActionEffects combo={Boolean(result.comboLabel)} commands={[command]} /> : null}<strong>{result.comboLabel ?? 'ふたりの攻撃！'}</strong><p>敵に {result.damageDealt} · 受けたダメージ {result.damageTaken}</p><button className="secondary-button" onClick={onNext} type="button">次の行動へ</button></div>
}

function ServerResolution({ participants, resolution }: { participants: CooperativeBattleState['participants']; resolution: NonNullable<CooperativeBattleState['lastResolution']> }) {
  return (
    <div aria-live="polite" className="command-battle__resolution" data-combo={Boolean(resolution.comboKey)}>
      <BattleActionEffects combo={Boolean(resolution.comboKey)} commands={participants.flatMap((participant) => participant.command && participant.command !== 'wait' ? [participant.command] : [])} />
      <div className="command-battle__revealed">{participants.map((participant) => <span key={participant.userId}><b>{participant.command && participant.command !== 'wait' ? BATTLE_COMMANDS[participant.command].label : '待機'}</b><small>{participant.judgement ? RESULT_LABELS[participant.judgement] : ''}</small></span>)}</div>
      <strong>{resolution.comboKey ? COMBO_LABELS[resolution.comboKey] : 'ふたりの行動！'}</strong><p>敵に {resolution.damageDealt} · 受けたダメージ {resolution.damageTaken}</p>{resolution.stageChanged ? <small>敵の行動が変化した！</small> : null}
    </div>
  )
}

function BattleActionEffects({ commands, combo }: { commands: Array<Exclude<BattleCommandKey, 'wait'>>; combo: boolean }) {
  const { powerSaving, reducedMotion } = useDisplayPreferences()
  const publicUrl = (path: string) => `${import.meta.env.BASE_URL}${path}`
  const effectPath = (command: Exclude<BattleCommandKey, 'wait'>) => {
    if (command === 'guardian' || command === 'barrier') return 'assets/effects/battle-effect-shield.png'
    if (command === 'magic_bolt' || command === 'mana_release' || command === 'mana_enchant') return 'assets/effects/battle-effect-magic-bolt.png'
    if (command === 'shatter_strike') return 'assets/effects/battle-effect-impact.png'
    return 'assets/effects/battle-effect-slash.png'
  }
  return <div aria-hidden="true" className="command-battle__effects" data-combo={combo} data-simplified={powerSaving || reducedMotion}>{commands.map((command, index) => <img alt="" data-character={BATTLE_COMMANDS[command].character} key={`${command}:${index}`} src={publicUrl(effectPath(command))} />)}{combo ? <img alt="" data-accent="combo" src={publicUrl('assets/effects/battle-effect-victory-glow.png')} /> : null}</div>
}

function FinishPanel({ onRetry, practice, result }: { onRetry?: () => void; practice: boolean; result: 'victory' | 'defeat' }) {
  return <div aria-live="polite" className="command-battle__finish" data-result={result}><strong>{result === 'victory' ? practice ? '練習成功！' : '戦闘勝利！' : '力を合わせて再挑戦！'}</strong><p>{result === 'victory' ? practice ? '結果は物語や経験値に影響しません。' : '「つづける」で物語へ戻れます。' : '戦闘直前からやり直せます。'}</p>{onRetry ? <button className="secondary-button" onClick={onRetry} type="button">もう一度試す</button> : null}</div>
}
