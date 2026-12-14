import { useGameAudio } from '../audio/audioStore'

export function SoundToggle({ compact = false }: { compact?: boolean }) {
  const { isMuted, toggle } = useGameAudio()
  const actionLabel = isMuted ? '音をつける' : '音を消す'

  return (
    <button
      aria-label={actionLabel}
      aria-pressed={!isMuted}
      className={`sound-toggle${compact ? ' sound-toggle--compact' : ''}`}
      data-muted={isMuted}
      onClick={toggle}
      type="button"
    >
      <span aria-hidden="true">♪</span>
      <span className="sound-toggle__label">音 {isMuted ? 'OFF' : 'ON'}</span>
    </button>
  )
}
