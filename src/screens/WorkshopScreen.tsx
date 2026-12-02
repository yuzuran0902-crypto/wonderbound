import { Panel } from '../components/Panel'
import { ScreenHeader } from '../components/ScreenHeader'

export function WorkshopScreen() {
  return (
    <main className="screen">
      <ScreenHeader
        eyebrow="WORKSHOP"
        title="ものづくり工房"
        description="ふたりで作ったものが、剣と杖に新しい物語を刻む。"
      />
      <div className="weapon-grid">
        <Panel className="weapon-card weapon-card--green">
          <span className="weapon-icon weapon-icon--sword" aria-hidden="true" />
          <p className="weapon-card__owner">緑の剣士</p>
          <h2>はじまりの剣</h2>
          <p className="panel__note">進化の記録はまだありません。</p>
        </Panel>
        <Panel className="weapon-card weapon-card--blue">
          <span className="weapon-icon weapon-icon--staff" aria-hidden="true" />
          <p className="weapon-card__owner">青の魔法使い</p>
          <h2>はじまりの杖</h2>
          <p className="panel__note">進化の記録はまだありません。</p>
        </Panel>
      </div>
      <Panel className="craft-preview" title="ものづくりの記録">
        <p>ふたりの最初の作品を記録する場所。</p>
        <span className="locked-label">準備中</span>
      </Panel>
      <p className="screen-footnote">記録と進化の準備をしています。</p>
    </main>
  )
}
