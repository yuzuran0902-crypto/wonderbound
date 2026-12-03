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
import { useQuestState } from './quests/useQuestState'
import { useRaisingState } from './raising/useRaisingState'
import { useStoryProgress } from './story/useStoryProgress'
import { useWorkshopState } from './workshop/useWorkshopState'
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
      {(room) => <GameExperience onSignOut={signOut} room={room} userId={session.user.id} />}
    </RoomGate>
  )
}

type GameExperienceProps = {
  onSignOut: () => Promise<void>
  room: RoomState
  userId: string
}

function GameExperience({ onSignOut, room, userId }: GameExperienceProps) {
  const [activeScreen, setActiveScreen] = useState<ScreenId>('home')
  const journal = useQuestState(room.id, userId)
  const raising = useRaisingState(room.id)
  const story = useStoryProgress(room.id)
  const workshop = useWorkshopState(room.id, userId)
  const partnerName = room.members.find((member) => member.userId !== userId)?.displayName ?? '相手'

  const screens: Record<ScreenId, React.ReactNode> = {
    home: <HomeScreen level={journal.level} room={room} totalXp={journal.totalXp} />,
    journal: <JournalScreen journal={journal} />,
    story: <StoryScreen level={journal.level} story={story} />,
    raising: <RaisingScreen partnerName={partnerName} raising={raising} />,
    workshop: <WorkshopScreen workshop={workshop} />,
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
