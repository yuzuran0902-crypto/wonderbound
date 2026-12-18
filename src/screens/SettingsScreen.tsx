import { SoundToggle } from '../components/SoundToggle'
import { useGameAudio } from '../audio/audioStore'
import { useDisplayPreferences } from '../config/displayPreferences'
import type { CharacterKey } from '../types/room'

const CHARACTER_LABELS: Record<CharacterKey, string> = {
  green_swordsman: '緑の剣士',
  blue_mage: '青の魔法使い',
}

export function SettingsScreen({ characterKey, onClose, onSignOut }: {
  characterKey: CharacterKey
  onClose: () => void
  onSignOut: () => Promise<void>
}) {
  const { effectsVolume, musicVolume, setEffectsVolume, setMusicVolume } = useGameAudio()
  const { powerSaving, reducedMotionSetting, setPowerSaving, setReducedMotion } = useDisplayPreferences()

  return (
    <div aria-labelledby="settings-title" aria-modal="true" className="settings-screen" role="dialog">
      <button aria-label="設定を閉じる" className="settings-screen__backdrop" onClick={onClose} type="button" />
      <section className="settings-card">
        <header>
          <div><p>SETTINGS</p><h2 id="settings-title">設定</h2></div>
          <button aria-label="設定を閉じる" onClick={onClose} type="button">×</button>
        </header>
        <div className="settings-card__body">
          <div className="settings-row"><span>担当</span><strong>{CHARACTER_LABELS[characterKey]}</strong></div>
          <div className="settings-audio">
            <SoundToggle />
            <label htmlFor="music-volume"><span>BGM音量</span><strong>{Math.round(musicVolume * 100)}%</strong></label>
            <input id="music-volume" max="100" min="0" onChange={(event) => setMusicVolume(Number(event.target.value) / 100)} type="range" value={Math.round(musicVolume * 100)} />
            <label htmlFor="effects-volume"><span>効果音量</span><strong>{Math.round(effectsVolume * 100)}%</strong></label>
            <input id="effects-volume" max="100" min="0" onChange={(event) => setEffectsVolume(Number(event.target.value) / 100)} type="range" value={Math.round(effectsVolume * 100)} />
          </div>
          <div className="settings-accessibility">
            <label><span>動きを減らす</span><input checked={reducedMotionSetting} onChange={(event) => setReducedMotion(event.target.checked)} type="checkbox" /></label>
            <label><span>省電力モード</span><input checked={powerSaving} onChange={(event) => setPowerSaving(event.target.checked)} type="checkbox" /></label>
          </div>
          <p className="panel__note">音量、ミュート、表示設定は、この端末に保存されます。</p>
          <button className="secondary-button" onClick={() => void onSignOut()} type="button">ログアウト</button>
        </div>
      </section>
    </div>
  )
}
