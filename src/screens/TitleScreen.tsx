import { BrandLockup } from '../components/BrandLockup'
import { SoundToggle } from '../components/SoundToggle'
import { GAME_CONFIG } from '../config/game'
import { useGameAudio } from '../audio/audioStore'

type TitleScreenProps = {
  onEnter: () => void
}

export function TitleScreen({ onEnter }: TitleScreenProps) {
  const { play, unlock } = useGameAudio()

  function enter() {
    unlock()
    play('confirm')
    onEnter()
  }

  return (
    <main className="title-screen">
      <div
        className="title-screen__background"
        aria-hidden="true"
        style={{ backgroundImage: `url(${import.meta.env.BASE_URL}assets/backgrounds/title-journey-night.webp)` }}
      />
      <div className="title-screen__stars" aria-hidden="true" />
      <div className="title-screen__content">
        <BrandLockup />
        <div className="title-screen__party" aria-label="緑の剣士と青の魔法使い">
          <img
            alt=""
            className="title-screen__hero title-screen__hero--green"
            src={`${import.meta.env.BASE_URL}assets/characters/protagonist-green.png`}
          />
          <span className="title-screen__lantern" aria-hidden="true" />
          <img
            alt=""
            className="title-screen__hero title-screen__hero--blue"
            src={`${import.meta.env.BASE_URL}assets/characters/protagonist-blue.png`}
          />
        </div>
        <button className="primary-button" onClick={enter} type="button">
          冒険の支度をする
        </button>
        <SoundToggle />
        <p className="title-screen__date">
          冒険開始 <time dateTime="2026-12-22">{GAME_CONFIG.adventureStartDate}</time>
        </p>
      </div>
    </main>
  )
}
