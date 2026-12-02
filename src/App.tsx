import { useState } from 'react'
import { AuthProvider } from './auth/AuthContext'
import { RoomGate } from './auth/RoomGate'
import { useAuth } from './auth/authStore'
import { GameShell } from './components/GameShell'
import { LoadingScreen } from './components/LoadingScreen'
import { HomeScreen } from './screens/HomeScreen'
import { AuthScreen } from './screens/AuthScreen'
import { JournalScreen } from './screens/JournalScreen'
import { RaisingScreen } from './screens/RaisingScreen'
import { StoryScreen } from './screens/StoryScreen'
import { TitleScreen } from './screens/TitleScreen'
import { WorkshopScreen } from './screens/WorkshopScreen'
import type { ScreenId } from './types/navigation'
import type { RoomState } from './types/room'

export function App() {
  const [hasEntered, setHasEntered] = useState(false)

  if (!hasEntered) {
    return <TitleScreen onEnter={() => setHasEntered(true)} />
  }

  return (
    <AuthProvider>
      <AuthenticatedGame />
    </AuthProvider>
  )
}

function AuthenticatedGame() {
  const { error, isConfigured, isLoading, requestMagicLink, session, signOut } = useAuth()

  if (!isConfigured) {
    return <LoadingScreen message="データ接続の設定が必要です" />
  }

  if (isLoading) {
    return <LoadingScreen message="冒険者のしるしを確かめています" />
  }

  if (!session) {
    return <AuthScreen onRequestMagicLink={requestMagicLink} />
  }

  if (error) {
    return <LoadingScreen message="ログイン状態を確認できませんでした" />
  }

  return (
    <RoomGate>
      {(room) => <GameExperience onSignOut={signOut} room={room} />}
    </RoomGate>
  )
}

type GameExperienceProps = {
  onSignOut: () => Promise<void>
  room: RoomState
}

function GameExperience({ onSignOut, room }: GameExperienceProps) {
  const [activeScreen, setActiveScreen] = useState<ScreenId>('home')

  const screens: Record<ScreenId, React.ReactNode> = {
    home: <HomeScreen room={room} />,
    journal: <JournalScreen />,
    story: <StoryScreen />,
    raising: <RaisingScreen />,
    workshop: <WorkshopScreen />,
  }

  return (
    <GameShell
      activeScreen={activeScreen}
      memberCount={room.members.length}
      onNavigate={setActiveScreen}
      onSignOut={onSignOut}
    >
      {screens[activeScreen]}
    </GameShell>
  )
}
