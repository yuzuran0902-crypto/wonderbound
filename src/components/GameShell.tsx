import type { ReactNode } from 'react'
import { GAME_CONFIG } from '../config/game'
import type { ScreenId } from '../types/navigation'
import { GameNavigation } from './GameNavigation'
import { SoundToggle } from './SoundToggle'

type GameShellProps = {
  activeScreen: ScreenId
  children: ReactNode
  memberCount: number
  onNavigate: (screen: ScreenId) => void
  onSignOut: () => Promise<void>
}

export function GameShell({ activeScreen, children, memberCount, onNavigate, onSignOut }: GameShellProps) {
  return (
    <div className="game-shell">
      <header className="game-header">
        <div>
          <p className="game-header__eyebrow">{GAME_CONFIG.title}</p>
          <p className="game-header__subtitle">{GAME_CONFIG.subtitle}</p>
        </div>
        <div className="game-header__actions">
          <SoundToggle compact />
          <span className="room-count">{memberCount}/2人</span>
          <button className="sign-out-button" onClick={() => void onSignOut()} type="button">
            退出
          </button>
        </div>
      </header>
      <div className="game-shell__main">{children}</div>
      <GameNavigation activeScreen={activeScreen} onNavigate={onNavigate} />
    </div>
  )
}
