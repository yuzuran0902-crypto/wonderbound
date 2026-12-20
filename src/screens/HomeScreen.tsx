import { useState } from 'react'
import { Panel } from '../components/Panel'
import { ScreenHeader } from '../components/ScreenHeader'
import { WeaponLoadout } from '../components/WeaponLoadout'
import type { RoomState } from '../types/room'

type HomeScreenProps = {
  level: number
  room: RoomState
  totalXp: number
  weaponStage: number
}

export function HomeScreen({ level, room, totalXp, weaponStage }: HomeScreenProps) {
  const [hasCopied, setHasCopied] = useState(false)
  const partner = room.members.find((member) => member.role === 'member')

  async function copyInviteCode() {
    await navigator.clipboard.writeText(room.inviteCode)
    setHasCopied(true)
    window.setTimeout(() => setHasCopied(false), 1800)
  }

  return (
    <main className="screen">
      <ScreenHeader
        eyebrow="CAMP"
        title="旅の拠点"
        description="次の冒険へ向かう前に、ふたりの旅支度を整える場所。"
      />
      <Panel className="camp-scene">
        <div
          className="camp-scene__art"
          style={{ backgroundImage: `url(${import.meta.env.BASE_URL}assets/backgrounds/camp-night.png)` }}
          aria-hidden="true"
        />
        <div className="camp-scene__party" aria-hidden="true">
          <img className="camp-scene__hero camp-scene__hero--green" src={`${import.meta.env.BASE_URL}assets/characters/protagonist-green.png`} />
          <span className="camp-scene__fire" />
          <img className="camp-scene__hero camp-scene__hero--blue" src={`${import.meta.env.BASE_URL}assets/characters/protagonist-blue.png`} />
        </div>
        <WeaponLoadout className="camp-scene__loadout" stage={weaponStage} />
        <p className="camp-scene__caption">小さな火を囲んで、旅立ちの日を待っている。</p>
      </Panel>
      <div className="status-grid">
        <Panel title="冒険の記録">
          <p className="status-value">Lv. {level}</p>
          <p className="panel__note">共有経験値 {totalXp} XP</p>
        </Panel>
        <Panel title="旅の仲間">
          <p className="status-value">{partner ? partner.displayName : 'もうひとりを待っています'}</p>
          <p className="panel__note">{room.members.length}/2人が、この部屋へ参加しています。</p>
        </Panel>
      </div>
      {room.members.length < 2 ? (
        <Panel className="invite-panel" title="もうひとりを招待する">
          <p className="invite-panel__code" aria-label={`招待コード ${room.inviteCode}`}>{room.inviteCode}</p>
          <button className="secondary-button" onClick={() => void copyInviteCode()} type="button">
            {hasCopied ? 'コピーしました' : '招待コードをコピー'}
          </button>
          <p className="panel__note">このコードは、一緒に冒険する相手だけに伝えてください。</p>
        </Panel>
      ) : null}
    </main>
  )
}
