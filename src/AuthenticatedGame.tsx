import { useState } from 'react'
import { useGameAudio } from './audio/audioStore'
import { AuthProvider } from './auth/AuthContext'
import { RoomGate } from './auth/RoomGate'
import { useAuth } from './auth/authStore'
import { GameShell } from './components/GameShell'
import { LoadingScreen } from './components/LoadingScreen'
import { useQuestState } from './quests/useQuestState'
import { useRaisingState } from './raising/useRaisingState'
import { AuthScreen } from './screens/AuthScreen'
import { HomeScreen } from './screens/HomeScreen'
import { JournalScreen } from './screens/JournalScreen'
import { RaisingScreen } from './screens/RaisingScreen'
import { StoryScreen } from './screens/StoryScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { WorkshopScreen } from './screens/WorkshopScreen'
import { useStoryProgress } from './story/useStoryProgress'
import type { ScreenId } from './types/navigation'
import type { RoomState } from './types/room'
import { useWorkshopState } from './workshop/useWorkshopState'
import { getWeaponStage } from './config/workshop'

export function AuthenticatedGame() {
  return (
    <AuthProvider>
      <AuthenticatedSession />
    </AuthProvider>
  )
}

function AuthenticatedSession() {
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
  const [showSettings, setShowSettings] = useState(false)
  const { play } = useGameAudio()
  const journal = useQuestState(room.id, userId)
  const raising = useRaisingState(room.id)
  const story = useStoryProgress(room.id, userId)
  const workshop = useWorkshopState(room.id, userId)
  const weaponStage = getWeaponStage(workshop.records)
  const partnerName = room.members.find((member) => member.userId !== userId)?.displayName ?? '相手'
  const characterKey = room.members.find((member) => member.userId === userId)?.characterKey
  const storyPlayerNames = {
    green: room.members.find((member) => member.characterKey === 'green_swordsman')?.displayName ?? '緑の剣士',
    blue: room.members.find((member) => member.characterKey === 'blue_mage')?.displayName ?? '青の魔法使い',
  }

  const screens: Record<ScreenId, React.ReactNode> = {
    home: <HomeScreen level={journal.level} room={room} totalXp={journal.totalXp} weaponStage={weaponStage} />,
    journal: <JournalScreen journal={journal} />,
    story: <StoryScreen characterKey={characterKey ?? undefined} level={journal.level} playerNames={storyPlayerNames} roomId={room.id} story={story} userId={userId} weaponStage={weaponStage} />,
    raising: <RaisingScreen partnerName={partnerName} raising={raising} />,
    workshop: <WorkshopScreen workshop={workshop} />,
  }

  function navigate(screen: ScreenId) {
    if (screen !== activeScreen) play('navigate')
    setActiveScreen(screen)
  }

  return (
    <GameShell
      activeScreen={activeScreen}
      memberCount={room.members.length}
      onNavigate={navigate}
      onOpenSettings={() => setShowSettings(true)}
    >
      {screens[activeScreen]}
      {showSettings && characterKey ? (
        <SettingsScreen characterKey={characterKey} onClose={() => setShowSettings(false)} onSignOut={onSignOut} roomId={room.id} userId={userId} weaponStage={weaponStage} />
      ) : null}
    </GameShell>
  )
}
