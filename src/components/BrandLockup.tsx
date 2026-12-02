import { GAME_CONFIG } from '../config/game'

export function BrandLockup() {
  return (
    <header className="brand-lockup">
      <h1>{GAME_CONFIG.title}</h1>
      <p>{GAME_CONFIG.subtitle}</p>
    </header>
  )
}
