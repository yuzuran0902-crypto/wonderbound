import { Panel } from '../components/Panel'
import { ScreenHeader } from '../components/ScreenHeader'

export function StoryScreen() {
  return (
    <main className="screen">
      <ScreenHeader
        eyebrow="STORY"
        title="世界の物語"
        description="十二の土地へ続く道をたどり、出会いを重ねる。"
      />
      <Panel className="map-preview">
        <div className="map-preview__route" aria-hidden="true" />
        <span className="map-point map-point--one" aria-hidden="true" />
        <span className="map-point map-point--two" aria-hidden="true" />
        <span className="map-point map-point--three" aria-hidden="true" />
        <div className="map-preview__seal">
          <span aria-hidden="true">✦</span>
          <strong>世界地図</strong>
          <small>冒険開始の日にひらかれる</small>
        </div>
      </Panel>
      <p className="screen-footnote">地図をひらく準備をしています。</p>
    </main>
  )
}
