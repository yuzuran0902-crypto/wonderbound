import { useState } from 'react'
import { SoundToggle } from '../components/SoundToggle'
import { useGameAudio } from '../audio/audioStore'
import { useDisplayPreferences } from '../config/displayPreferences'
import type { CharacterKey } from '../types/room'
import { BATTLE_DIFFICULTY_LABELS, useBattleDifficulty } from '../story/battlePreferences'
import { TimingBattle } from '../story/TimingBattle'

const CHARACTER_LABELS: Record<CharacterKey, string> = {
  green_swordsman: '緑の剣士',
  blue_mage: '青の魔法使い',
}

export function SettingsScreen({ characterKey, onClose, onSignOut, roomId, userId, weaponStage = 1 }: {
  characterKey: CharacterKey
  onClose: () => void
  onSignOut: () => Promise<void>
  roomId?: string
  userId?: string
  weaponStage?: number
}) {
  const { effectsVolume, musicVolume, setEffectsVolume, setMusicVolume } = useGameAudio()
  const { powerSaving, reducedMotionSetting, setPowerSaving, setReducedMotion } = useDisplayPreferences()
  const { difficulty, setDifficulty } = useBattleDifficulty()
  const [showBattlePractice, setShowBattlePractice] = useState(false)
  const [practiceMode, setPracticeMode] = useState<'solo' | 'cooperative'>('solo')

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
          <section className="battle-practice-panel">
            <div>
              <small>BATTLE PRACTICE</small>
              <h3>戦闘練習</h3>
              <p>ここでの結果は物語・経験値・進行状況に影響しません。</p>
            </div>
            <div aria-label="戦闘難易度" className="battle-difficulty" role="group">
              {(['easy', 'normal', 'hard'] as const).map((option) => (
                <button
                  aria-pressed={difficulty === option}
                  key={option}
                  onClick={() => setDifficulty(option)}
                  type="button"
                >
                  {BATTLE_DIFFICULTY_LABELS[option]}
                </button>
              ))}
            </div>
            <p className="battle-practice-panel__hint">選んだ難易度は本編の戦闘にも反映され、この端末に保存されます。</p>
            <div aria-label="練習人数" className="battle-practice-mode" role="group">
              <button aria-pressed={practiceMode === 'solo'} onClick={() => { setPracticeMode('solo'); setShowBattlePractice(false) }} type="button">1人で操作練習</button>
              <button aria-pressed={practiceMode === 'cooperative'} disabled={!roomId || !userId} onClick={() => { setPracticeMode('cooperative'); setShowBattlePractice(false) }} type="button">2人で連携練習</button>
            </div>
            <button className="secondary-button" onClick={() => setShowBattlePractice((current) => !current)} type="button">
              {showBattlePractice ? '練習を閉じる' : '戦闘を試す'}
            </button>
            {showBattlePractice ? (
              <TimingBattle
                characterKey={characterKey}
                key={`${difficulty}:${practiceMode}`}
                mode={practiceMode}
                onComplete={() => undefined}
                practice
                roomId={roomId}
                userId={userId}
                weaponStage={weaponStage}
              />
            ) : null}
          </section>
          <p className="panel__note">音量、ミュート、表示設定は、この端末に保存されます。</p>
          <button className="secondary-button" onClick={() => void onSignOut()} type="button">ログアウト</button>
        </div>
      </section>
    </div>
  )
}
