type LoadingScreenProps = {
  message: string
}

export function LoadingScreen({ message }: LoadingScreenProps) {
  return (
    <main className="gateway-screen" aria-live="polite">
      <div className="loading-mark" aria-hidden="true">✦</div>
      <p>{message}</p>
    </main>
  )
}
