import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { useGameAudio } from '../audio/audioStore'
import { useDisplayPreferences } from '../config/displayPreferences'
import { getEvolutionDuration, getEvolutionParticleCount } from './evolutionTiming'

export function EvolutionOverlay({
  before,
  after,
  beforeLabel,
  afterLabel,
  intensity = 1,
  kind,
  onClose,
}: {
  before: ReactNode
  after: ReactNode
  beforeLabel: string
  afterLabel: string
  intensity?: number
  kind: 'weapon' | 'monster' | 'growth'
  onClose: () => void
}) {
  const { play } = useGameAudio()
  const { powerSaving, reducedMotion } = useDisplayPreferences()
  const [complete, setComplete] = useState(false)
  const compact = powerSaving || reducedMotion
  const duration = getEvolutionDuration(kind, reducedMotion, powerSaving)
  const particleCount = getEvolutionParticleCount(kind, intensity, compact)

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setComplete(true)
      play(kind === 'growth' ? 'confirm' : 'evolution')
    }, duration)
    return () => window.clearTimeout(timeout)
  }, [duration, kind, play])

  function skip() {
    if (!complete) {
      setComplete(true)
      play(kind === 'growth' ? 'confirm' : 'evolution')
    }
  }

  return (
    <div
      aria-labelledby="evolution-title"
      aria-modal="true"
      className="evolution-overlay"
      data-compact={compact}
      data-complete={complete}
      data-kind={kind}
      role="dialog"
      style={{ '--evolution-duration': `${duration}ms` } as CSSProperties}
    >
      <div className="evolution-overlay__backdrop" />
      <div className="evolution-overlay__particles" aria-hidden="true">
        {Array.from({ length: particleCount }, (_, index) => (
          <i
            key={index}
            style={{
              '--particle-angle': `${index * (360 / particleCount)}deg`,
              '--particle-delay': `${index * 55}ms`,
            } as CSSProperties}
          />
        ))}
      </div>
      <div className="evolution-overlay__circle" aria-hidden="true" />
      {!complete ? (
        <section className="evolution-stage">
          <h2 id="evolution-title">{kind === 'growth' ? '成長しています' : kind === 'weapon' ? '武器進化' : '形態進化'}</h2>
          <div className="evolution-stage__subject evolution-stage__subject--before">{before}</div>
          <div className="evolution-stage__subject evolution-stage__subject--after">{after}</div>
          <button className="evolution-skip" onClick={skip} type="button">演出をスキップ</button>
        </section>
      ) : (
        <section className="evolution-result">
          <p>EVOLUTION COMPLETE</p>
          <h2 id="evolution-title">進化完了</h2>
          <div className="evolution-comparison">
            <div><span>{beforeLabel}</span>{before}</div>
            <b aria-hidden="true">→</b>
            <div><span>{afterLabel}</span>{after}</div>
          </div>
          <button className="primary-button" onClick={onClose} type="button">戻る</button>
        </section>
      )}
    </div>
  )
}
