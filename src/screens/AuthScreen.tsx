import { useState } from 'react'
import { BrandLockup } from '../components/BrandLockup'

type AuthScreenProps = {
  onRequestMagicLink: (email: string) => Promise<void>
}

export function AuthScreen({ onRequestMagicLink }: AuthScreenProps) {
  const [email, setEmail] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSent, setIsSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSubmitting(true)
    setError(null)
    try {
      await onRequestMagicLink(email.trim())
      setIsSent(true)
    } catch {
      setError('案内の送信に失敗しました。少し待ってからもう一度お試しください。')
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
              <p>メールを送りました。届いたリンクを開くと、この場所へ戻れます。</p>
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
              <button className="primary-button primary-button--wide" disabled={isSubmitting} type="submit">
                {isSubmitting ? '送っています…' : '案内を受け取る'}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  )
}
