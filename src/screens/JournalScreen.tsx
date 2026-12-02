import { Panel } from '../components/Panel'
import { ScreenHeader } from '../components/ScreenHeader'

const questTypes = [
  ['一日のページ', 'デイリー'],
  ['今週のしおり', 'ウィークリー'],
  ['今月の章', 'マンスリー'],
  ['自由な余白', '自由クエスト'],
] as const

export function JournalScreen() {
  return (
    <main className="screen">
      <ScreenHeader
        eyebrow="JOURNAL"
        title="冒険の手帳"
        description="現実の小さな挑戦を、ふたりの冒険の記録に。"
      />
      <Panel className="journal-panel">
        <div className="journal-panel__binding" aria-hidden="true" />
        <div className="journal-list">
          {questTypes.map(([title, label]) => (
            <div className="journal-row" key={title}>
              <span className="journal-row__mark" aria-hidden="true" />
              <div>
                <h2>{title}</h2>
                <p>{label}</p>
              </div>
              <span className="journal-row__status">準備中</span>
            </div>
          ))}
        </div>
      </Panel>
      <p className="screen-footnote">手帳に書き込む準備をしています。</p>
    </main>
  )
}
