type SupabaseAuthFailure = {
  code?: string
  message?: string
  status?: number
}

export type FriendlyAuthError = {
  isRateLimited: boolean
  message: string
}

export function getFriendlyAuthError(error: unknown): FriendlyAuthError {
  const failure = error as SupabaseAuthFailure
  const isRateLimited =
    failure?.status === 429 ||
    failure?.code === 'over_email_send_rate_limit' ||
    failure?.message?.toLowerCase().includes('email rate limit') === true

  if (isRateLimited) {
    return {
      isRateLimited: true,
      message: '無料メール送信の上限（1時間に2通）に達しました。1時間ほど待ってから、もう一度だけお試しください。',
    }
  }

  return {
    isRateLimited: false,
    message: '案内の送信に失敗しました。通信状況を確認して、少し待ってからもう一度お試しください。',
  }
}
