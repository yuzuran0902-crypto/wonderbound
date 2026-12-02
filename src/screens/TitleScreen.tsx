import { BrandLockup } from '../components/BrandLockup'
import { GAME_CONFIG } from '../config/game'

type TitleScreenProps = {
  onEnter: () => void
}

export function TitleScreen({ onEnter }: TitleScreenProps) {
  return (
    <main className="title-screen">
      <div className="title-screen__stars" aria-hidden="true" />
      <div className="title-screen__hills title-screen__hills--back" aria-hidden="true" />
      <div className="title-screen__hills title-screen__hills--front" aria-hidden="true" />
      <div className="title-screen__content">
        <BrandLockup />
        <div className="title-screen__party" aria-label="緑の剣士と青の魔法使い">
          <span className="traveler traveler--green" aria-hidden="true" />
          <span className="title-screen__lantern" aria-hidden="true" />
          <span className="traveler traveler--blue" aria-hidden="true" />
        </div>
        <button className="primary-button" onClick={onEnter} type="button">
          冒険の支度をする
        </button>
        <p className="title-screen__date">
          冒険開始 <time dateTime="2026-12-22">{GAME_CONFIG.adventureStartDate}</time>
        </p>
      </div>
    </main>
  )
}
