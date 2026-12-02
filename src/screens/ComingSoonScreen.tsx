import { BrandLockup } from '../components/BrandLockup'
import { GAME_CONFIG } from '../config/game'

export function ComingSoonScreen() {
  return (
    <main className="coming-soon">
      <div className="coming-soon__content">
        <BrandLockup />
        <p className="coming-soon__date">
          <time dateTime="2026-12-22">{GAME_CONFIG.adventureStartDate}</time>
        </p>
        <p className="coming-soon__message">Coming Soon</p>
      </div>
    </main>
  )
}
