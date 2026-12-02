import { Panel } from '../components/Panel'
import { ScreenHeader } from '../components/ScreenHeader'

export function HomeScreen() {
  return (
    <main className="screen">
      <ScreenHeader
        eyebrow="CAMP"
        title="旅の拠点"
        description="次の冒険へ向かう前に、ふたりの旅支度を整える場所。"
      />
      <Panel className="camp-scene">
        <div className="camp-scene__moon" aria-hidden="true" />
        <div className="camp-scene__party" aria-hidden="true">
          <span className="mini-traveler mini-traveler--green" />
          <span className="camp-scene__fire" />
          <span className="mini-traveler mini-traveler--blue" />
        </div>
        <p className="camp-scene__caption">小さな火を囲んで、旅立ちの日を待っている。</p>
      </Panel>
      <div className="status-grid">
        <Panel title="冒険の記録">
          <p className="status-value">準備中</p>
          <p className="panel__note">レベルと進行状況は今後ここに表示されます。</p>
        </Panel>
        <Panel title="旅の仲間">
          <p className="status-value">まだ出会っていない</p>
          <p className="panel__note">育成中の仲間は今後ここに現れます。</p>
        </Panel>
      </div>
    </main>
  )
}
