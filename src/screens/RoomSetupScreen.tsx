import { useState } from 'react'
import { normalizeInviteCode } from '../data/roomService'
import { SoundToggle } from '../components/SoundToggle'

type RoomSetupScreenProps = {
  error: string | null
  onCreate: (displayName: string) => Promise<void>
  onJoin: (inviteCode: string, displayName: string) => Promise<void>
  onSignOut: () => Promise<void>
}

type SetupMode = 'create' | 'join'

function getFriendlyError(error: unknown) {
  const message = error instanceof Error ? error.message : ''
  if (message.includes('Room not found')) return '招待コードが見つかりません。もう一度ご確認ください。'
  if (message.includes('Room is full')) return 'この部屋にはすでに2人の冒険者がいます。'
  if (message.includes('already belongs')) return 'この冒険者はすでに別の部屋へ参加しています。'
  return '部屋を準備できませんでした。少し待ってからもう一度お試しください。'
}

export function RoomSetupScreen({ error: loadError, onCreate, onJoin, onSignOut }: RoomSetupScreenProps) {
  const [mode, setMode] = useState<SetupMode>('create')
  const [displayName, setDisplayName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(loadError)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSubmitting(true)
    setError(null)
    try {
      if (mode === 'create') {
        await onCreate(displayName.trim())
      } else {
        await onJoin(inviteCode, displayName.trim())
      }
    } catch (submitError) {
      setError(getFriendlyError(submitError))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="gateway-screen">
      <div className="gateway-card gateway-card--room">
        <div className="gateway-card__body">
          <p className="gateway-eyebrow">SHARED ROOM</p>
          <h1>ふたりの部屋</h1>
          <p className="gateway-description">どちらかひとりが部屋を作り、もうひとりが招待コードで参加します。</p>
          <div className="mode-switch" aria-label="部屋の準備方法">
            <button data-active={mode === 'create'} onClick={() => setMode('create')} type="button">部屋を作る</button>
            <button data-active={mode === 'join'} onClick={() => setMode('join')} type="button">招待コードで参加</button>
          </div>
          <form className="gateway-form" onSubmit={handleSubmit}>
            <label htmlFor="display-name">冒険者の呼び名</label>
            <input
              autoComplete="nickname"
              id="display-name"
              maxLength={30}
              minLength={1}
              onChange={(event) => setDisplayName(event.target.value)}
              required
              value={displayName}
            />
            {mode === 'join' ? (
              <>
                <label htmlFor="invite-code">6文字の招待コード</label>
                <input
                  autoCapitalize="characters"
                  className="invite-input"
                  id="invite-code"
                  maxLength={6}
                  minLength={6}
                  onChange={(event) => setInviteCode(normalizeInviteCode(event.target.value))}
                  pattern="[A-HJ-NP-Z2-9]{6}"
                  required
                  value={inviteCode}
                />
              </>
            ) : null}
            {error ? <p className="form-error" role="alert">{error}</p> : null}
            <button className="primary-button primary-button--wide" disabled={isSubmitting} type="submit">
              {isSubmitting ? '準備しています…' : mode === 'create' ? '部屋を作る' : '部屋に入る'}
            </button>
          </form>
          <button className="text-button" onClick={() => void onSignOut()} type="button">別のメールで入り直す</button>
          <SoundToggle />
        </div>
      </div>
    </main>
  )
}
