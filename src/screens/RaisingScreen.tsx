import { Panel } from '../components/Panel'
import { ScreenHeader } from '../components/ScreenHeader'

export function RaisingScreen() {
  return (
    <main className="screen">
      <ScreenHeader
        eyebrow="COMPANION"
        title="ふたりの育成室"
        description="同じ問いに向き合いながら、小さな仲間を見守る。"
      />
      <Panel className="raising-panel">
        <div className="nest" aria-hidden="true">
          <span className="nest__egg" />
        </div>
        <div>
          <p className="raising-panel__label">最初の出会い</p>
          <p className="raising-panel__date">2026.12.22</p>
          <p className="panel__note">毎日の質問と成長の記録は、冒険開始後にここへ並びます。</p>
        </div>
      </Panel>
      <Panel className="question-preview" title="今日の問い">
        <p>冒険が始まるまで、もう少し。</p>
        <span className="locked-label">準備中</span>
      </Panel>
      <p className="screen-footnote">毎日の問いと育成の準備をしています。</p>
    </main>
  )
}
