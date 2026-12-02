import type { ReactNode } from 'react'
import { GAME_CONFIG } from '../config/game'
import type { ScreenId } from '../types/navigation'
import { GameNavigation } from './GameNavigation'

type GameShellProps = {
  activeScreen: ScreenId
  children: ReactNode
  onNavigate: (screen: ScreenId) => void
}

export function GameShell({ activeScreen, children, onNavigate }: GameShellProps) {
  return (
    <div className="game-shell">
      <header className="game-header">
        <div>
          <p className="game-header__eyebrow">{GAME_CONFIG.title}</p>
          <p className="game-header__subtitle">{GAME_CONFIG.subtitle}</p>
        </div>
        <div className="game-header__emblem" aria-hidden="true">
          ✦
        </div>
      </header>
      <div className="game-shell__main">{children}</div>
      <GameNavigation activeScreen={activeScreen} onNavigate={onNavigate} />
    </div>
  )
}
