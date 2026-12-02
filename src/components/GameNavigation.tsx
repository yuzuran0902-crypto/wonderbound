import { NAVIGATION_ITEMS } from '../config/navigation'
import type { ScreenId } from '../types/navigation'

type GameNavigationProps = {
  activeScreen: ScreenId
  onNavigate: (screen: ScreenId) => void
}

export function GameNavigation({ activeScreen, onNavigate }: GameNavigationProps) {
  return (
    <nav className="game-navigation" aria-label="冒険のメニュー">
      {NAVIGATION_ITEMS.map((item) => (
        <button
          className="game-navigation__item"
          data-active={activeScreen === item.id}
          key={item.id}
          onClick={() => onNavigate(item.id)}
          type="button"
          aria-current={activeScreen === item.id ? 'page' : undefined}
        >
          <span className="game-navigation__symbol" aria-hidden="true">
            {item.symbol}
          </span>
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  )
}
