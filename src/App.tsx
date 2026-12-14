import { lazy, Suspense, useState } from 'react'
import { LoadingScreen } from './components/LoadingScreen'
import { TitleScreen } from './screens/TitleScreen'

const AuthenticatedGame = lazy(() =>
  import('./AuthenticatedGame').then((module) => ({ default: module.AuthenticatedGame })),
)

export function App() {
  const [hasEntered, setHasEntered] = useState(false)

  if (!hasEntered) {
    return <TitleScreen onEnter={() => setHasEntered(true)} />
  }

  return (
    <Suspense fallback={<LoadingScreen message="冒険の支度を整えています" />}>
      <AuthenticatedGame />
    </Suspense>
  )
}
