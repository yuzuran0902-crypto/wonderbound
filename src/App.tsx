import { useState } from 'react'
import { GameShell } from './components/GameShell'
import { HomeScreen } from './screens/HomeScreen'
import { JournalScreen } from './screens/JournalScreen'
import { RaisingScreen } from './screens/RaisingScreen'
import { StoryScreen } from './screens/StoryScreen'
import { TitleScreen } from './screens/TitleScreen'
import { WorkshopScreen } from './screens/WorkshopScreen'
import type { ScreenId } from './types/navigation'

export function App() {
  const [hasEntered, setHasEntered] = useState(false)
  const [activeScreen, setActiveScreen] = useState<ScreenId>('home')

  if (!hasEntered) {
    return <TitleScreen onEnter={() => setHasEntered(true)} />
  }

  const screens: Record<ScreenId, React.ReactNode> = {
    home: <HomeScreen />,
    journal: <JournalScreen />,
    story: <StoryScreen />,
    raising: <RaisingScreen />,
    workshop: <WorkshopScreen />,
  }

  return (
    <GameShell activeScreen={activeScreen} onNavigate={setActiveScreen}>
      {screens[activeScreen]}
    </GameShell>
  )
}
