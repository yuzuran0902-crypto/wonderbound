import { useState } from 'react'
import { SoundToggle } from '../components/SoundToggle'
import type { CharacterKey, RoomState } from '../types/room'

const CHARACTER_OPTIONS: Array<{
  key: CharacterKey
  name: string
  description: string
  image: string
}> = [
  {
    key: 'green_swordsman',
    name: '緑の剣士',
    description: '剣を手に、ひらめきを力へ変える冒険者。',
    image: 'assets/characters/protagonist-green.png',
  },
  {
    key: 'blue_mage',
    name: '青の魔法使い',
    description: '杖を手に、静かな知恵で道を照らす冒険者。',
    image: 'assets/characters/protagonist-blue.png',
  },
]

export function CharacterSelectScreen({ room, userId, onChoose, onSignOut }: {
  room: RoomState
  userId: string
  onChoose: (characterKey: CharacterKey) => Promise<void>
  onSignOut: () => Promise<void>
}) {
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const selectedByPartner = new Set(
    room.members.filter((member) => member.userId !== userId).flatMap((member) => member.characterKey ? [member.characterKey] : []),
  )

  async function choose(characterKey: CharacterKey) {
    setIsSaving(true)
    setError(null)
    try {
      await onChoose(characterKey)
    } catch {
      setError('担当を決められませんでした。相手の選択を確認して、もう一度お試しください。')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <main className="gateway-screen character-select-screen">
      <div className="gateway-card gateway-card--character">
        <div className="gateway-card__body">
          <p className="gateway-eyebrow">CHOOSE YOUR ROLE</p>
          <h1>担当する冒険者</h1>
          <p className="gateway-description">ふたりで別々の冒険者を担当します。一度選ぶと、このアカウントに保存されます。</p>
          <div className="character-options">
            {CHARACTER_OPTIONS.map((option) => {
              const unavailable = selectedByPartner.has(option.key)
              return (
                <button
                  className="character-option"
                  data-character={option.key}
                  disabled={isSaving || unavailable}
                  key={option.key}
                  onClick={() => void choose(option.key)}
                  type="button"
                >
                  <img alt="" src={`${import.meta.env.BASE_URL}${option.image}`} />
                  <span><strong>{option.name}</strong><small>{unavailable ? '相手が担当しています' : option.description}</small></span>
                </button>
              )
            })}
          </div>
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          <button className="text-button" onClick={() => void onSignOut()} type="button">別のメールで入り直す</button>
          <SoundToggle />
        </div>
      </div>
    </main>
  )
}
