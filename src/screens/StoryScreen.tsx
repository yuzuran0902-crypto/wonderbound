import { useMemo, useState } from 'react'
import { Panel } from '../components/Panel'
import { ScreenHeader } from '../components/ScreenHeader'
import { formatRegionUnlockDate, isRegionDateUnlocked, REGIONS } from '../config/story'
import type { useStoryProgress } from '../story/useStoryProgress'
import type { StoryEventConfig } from '../config/story'

type StoryController = ReturnType<typeof useStoryProgress>

export function StoryScreen({ level, story }: { level: number; story: StoryController }) {
  const firstAvailableRegion = REGIONS.find((region) => isRegionDateUnlocked(region)) ?? REGIONS[0]
  const [selectedRegionId, setSelectedRegionId] = useState(firstAvailableRegion.id)
  const [activeEvent, setActiveEvent] = useState<StoryEventConfig | null>(null)
  const [isOpening, setIsOpening] = useState(false)
  const selectedRegion = REGIONS.find((region) => region.id === selectedRegionId) ?? REGIONS[0]
  const viewedEventKeys = useMemo(() => new Set(story.progress.map((item) => item.eventKey)), [story.progress])
  const isDateUnlocked = isRegionDateUnlocked(selectedRegion)

  async function openEvent(event: StoryEventConfig) {
    setIsOpening(true)
    try {
      await story.markViewed(event.id)
      setActiveEvent(event)
    } catch {
      // The shared error message is rendered below.
    } finally {
      setIsOpening(false)
    }
  }

  return (
    <main className="screen">
      <ScreenHeader
        eyebrow="STORY"
        title="世界の物語"
        description="十二の土地へ続く道をたどり、出会いを重ねる。"
      />
      <Panel className="world-map">
        <div className="world-map__route" aria-hidden="true" />
        <div className="world-map__regions">
          {REGIONS.map((region) => {
            const dateUnlocked = isRegionDateUnlocked(region)
            const viewedCount = region.events.filter((event) => viewedEventKeys.has(event.id)).length
            return (
              <button
                aria-label={`${region.label} ${dateUnlocked ? '解放済み' : formatRegionUnlockDate(region.unlockDate) + '解放'}`}
                data-active={selectedRegion.id === region.id}
                data-unlocked={dateUnlocked}
                key={region.id}
                onClick={() => setSelectedRegionId(region.id)}
                type="button"
              >
                <span>{region.index}</span>
                <small>{dateUnlocked ? `${viewedCount}/4` : '錠'}</small>
              </button>
            )
          })}
        </div>
      </Panel>

      <Panel className="region-panel">
        <div className="region-panel__heading">
          <div>
            <p>REGION {String(selectedRegion.index).padStart(2, '0')}</p>
            <h2>{selectedRegion.label}</h2>
          </div>
          <span>{formatRegionUnlockDate(selectedRegion.unlockDate)}</span>
        </div>
        {!isDateUnlocked ? (
          <div className="region-lock-message">
            <span aria-hidden="true">♢</span>
            <p>この土地へ続く道は、まだ霧の向こうにあります。</p>
          </div>
        ) : (
          <div className="story-event-list">
            {selectedRegion.events.map((event) => {
              const levelUnlocked = level >= event.requiredLevel
              const viewed = viewedEventKeys.has(event.id)
              return (
                <button
                  disabled={!levelUnlocked || isOpening}
                  key={event.id}
                  onClick={() => void openEvent(event)}
                  type="button"
                >
                  <span className="story-event-list__number">{event.id.slice(-2)}</span>
                  <span className="story-event-list__body">
                    <strong>{event.title}</strong>
                    <small>{viewed ? '閲覧済み' : levelUnlocked ? '再生できます' : `Lv.${event.requiredLevel}で解放`}</small>
                  </span>
                  <span className="story-event-list__status">{viewed ? '✓' : levelUnlocked ? '▶' : '錠'}</span>
                </button>
              )
            })}
          </div>
        )}
      </Panel>
      {story.error ? <p className="form-error journal-error" role="alert">{story.error}</p> : null}
      <p className="screen-footnote">地域名と物語本文は、シナリオ制作時にこの地図へ収められます。</p>

      {activeEvent ? (
        <div aria-labelledby="story-player-title" aria-modal="true" className="story-player" role="dialog">
          <div className="story-player__backdrop" onClick={() => setActiveEvent(null)} />
          <article className="story-player__page">
            <p>STORY PREVIEW</p>
            <h2 id="story-player-title">{selectedRegion.label}・{activeEvent.title}</h2>
            <div className="story-player__scene" aria-hidden="true"><span>✦</span></div>
            <p className="story-player__text">
              この出来事の物語は、まだ白紙の羊皮紙に眠っています。再生の仕組みだけが先に整いました。
            </p>
            <button className="primary-button primary-button--wide" onClick={() => setActiveEvent(null)} type="button">
              地図へ戻る
            </button>
          </article>
        </div>
      ) : null}
    </main>
  )
}
