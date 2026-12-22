import { useEffect, useRef, useState } from 'react'
import { useGameAudio } from '../audio/audioStore'
import { useDisplayPreferences } from '../config/displayPreferences'
import { BATTLE_DIFFICULTY_LABELS, useBattleDifficulty } from './battlePreferences'
import {
  BATTLE_REQUIRED_HITS,
  BATTLE_ROUND_COUNT,
  getBattleRoundConfig,
  getTimingCursorPosition,
  judgeBattleTiming,
  type TimingJudgement,
} from './battleTiming'

type BattlePhase = 'active' | 'result' | 'won' | 'lost'

const RESULT_LABELS: Record<TimingJudgement, string> = {
  perfect: 'パーフェクト！',
  hit: '成功！',
  miss: 'おしい！',
}

export function TimingBattle({ onComplete, practice = false }: { onComplete: () => void; practice?: boolean }) {
  const { play } = useGameAudio()
  const { difficulty } = useBattleDifficulty()
  const { powerSaving, reducedMotion } = useDisplayPreferences()
  const simplified = powerSaving || reducedMotion
  const [attempts, setAttempts] = useState(0)
  const [hits, setHits] = useState(0)
  const [lastResult, setLastResult] = useState<TimingJudgement | null>(null)
  const [phase, setPhase] = useState<BattlePhase>('active')
  const [runKey, setRunKey] = useState(0)
  const startedAt = useRef(0)
  const roundIndex = Math.min(attempts, BATTLE_ROUND_COUNT - 1)
  const config = getBattleRoundConfig(roundIndex, difficulty)

  useEffect(() => {
    if (phase === 'active') startedAt.current = performance.now()
  }, [phase, runKey])

  function attack() {
    if (phase !== 'active') return
    const position = simplified
      ? config.center
      : getTimingCursorPosition(performance.now() - startedAt.current, config.duration)
    const result = judgeBattleTiming(position, config.center, config.width)
    const successful = result !== 'miss'
    const nextHits = hits + (successful ? 1 : 0)
    const nextAttempts = attempts + 1
    setLastResult(result)
    setHits(nextHits)
    setAttempts(nextAttempts)
    play('battle')

    if (nextAttempts < BATTLE_ROUND_COUNT) {
      setPhase('result')
      return
    }
    if (nextHits >= BATTLE_REQUIRED_HITS) {
      setPhase('won')
      play('confirm')
      onComplete()
    } else {
      setPhase('lost')
    }
  }

  function nextRound() {
    setPhase('active')
    setRunKey((key) => key + 1)
  }

  function retry() {
    setAttempts(0)
    setHits(0)
    setLastResult(null)
    setPhase('active')
    setRunKey((key) => key + 1)
  }

  return (
    <section aria-label="タイミングバトル" className="timing-battle" data-phase={phase}>
      <div className="timing-battle__heading">
        <div>
          <small>{practice ? 'BATTLE PRACTICE' : 'TIMING BATTLE'} · {BATTLE_DIFFICULTY_LABELS[difficulty]}</small>
          <h3>{phase === 'won' ? '戦闘勝利！' : '光る範囲をねらおう'}</h3>
        </div>
        <span>成功 {hits} / {BATTLE_REQUIRED_HITS}</span>
      </div>

      {phase === 'active' ? (
        <>
          <p>{simplified ? '動きを減らす設定中です。ボタンで攻撃します。' : '光る範囲に印が重なった瞬間にタップ！'}</p>
          <div
            aria-label={`第${roundIndex + 1}撃のタイミングバー`}
            className="timing-battle__bar"
            role="img"
          >
            <span
              className="timing-battle__target"
              style={{ left: `${(config.center - config.width / 2) * 100}%`, width: `${config.width * 100}%` }}
            />
            <span
              className="timing-battle__cursor"
              data-static={simplified}
              key={runKey}
              style={simplified
                ? { left: `${config.center * 100}%` }
                : { animationDuration: `${config.duration}ms` }}
            />
          </div>
          <button className="primary-button primary-button--wide" onClick={attack} type="button">
            {simplified ? '攻撃する' : '今だ！ 攻撃'}
          </button>
        </>
      ) : null}

      {phase === 'result' && lastResult ? (
        <div aria-live="polite" className="timing-battle__result" data-result={lastResult}>
          <strong>{RESULT_LABELS[lastResult]}</strong>
          <button className="secondary-button" onClick={nextRound} type="button">次の一撃へ</button>
        </div>
      ) : null}

      {phase === 'lost' ? (
        <div aria-live="polite" className="timing-battle__result" data-result="miss">
          <strong>あと少し！</strong>
          <p>何度でもやり直せます。</p>
          <button className="secondary-button" onClick={retry} type="button">もう一度挑戦</button>
        </div>
      ) : null}

      {phase === 'won' ? practice ? (
        <div aria-live="polite" className="timing-battle__result" data-result="perfect">
          <strong>練習成功！</strong>
          <button className="secondary-button" onClick={retry} type="button">もう一度試す</button>
        </div>
      ) : <p aria-live="polite" className="timing-battle__victory">勝利しました。「つづける」で物語へ戻れます。</p> : null}
    </section>
  )
}
