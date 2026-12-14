import { useState } from 'react'
import { getFriendlyAuthError } from '../auth/authErrors'
import { BrandLockup } from '../components/BrandLockup'
import { SoundToggle } from '../components/SoundToggle'

type AuthScreenProps = {
  onRequestMagicLink: (email: string) => Promise<void>
}

export function AuthScreen({ onRequestMagicLink }: AuthScreenProps) {
  const [email, setEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSent, setIsSent] = useState(false)
  const [isRateLimited, setIsRateLimited] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSubmitting(true)
    setError(null)
    try {
      await onRequestMagicLink(email.trim())
      setIsSent(true)
    } catch (requestError) {
      const friendlyError = getFriendlyAuthError(requestError)
      setError(friendlyError.message)
      setIsRateLimited(friendlyError.isRateLimited)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="gateway-screen gateway-screen--auth">
      <div className="gateway-card">
        <BrandLockup />
        <div className="gateway-card__body">
          <p className="gateway-eyebrow">SIGN IN</p>
          <h2>冒険者のしるし</h2>
          {isSent ? (
            <div className="success-message" role="status">
              <span aria-hidden="true">✦</span>
              <p>メールを送りました。最新のメールにあるリンクを、一度だけ開いてください。</p>
            </div>
          ) : (
            <form className="gateway-form" onSubmit={handleSubmit}>
              <label htmlFor="email">メールアドレス</label>
              <input
                autoComplete="email"
                id="email"
                name="email"
                onChange={(event) => setEmail(event.target.value)}
                required
                type="email"
                value={email}
              />
              <p className="form-help">パスワードは不要です。ログイン用のリンクをメールで送ります。</p>
              {error ? <p className="form-error" role="alert">{error}</p> : null}
              <button className="primary-button primary-button--wide" disabled={isSubmitting || isRateLimited} type="submit">
                {isSubmitting ? '送っています…' : isRateLimited ? '時間を置いてお試しください' : '案内を受け取る'}
              </button>
            </form>
          )}
          <SoundToggle />
        </div>
      </div>
    </main>
  )
}
