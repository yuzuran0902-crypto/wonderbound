import { useMemo, useState } from 'react'
import { useGameAudio } from '../audio/audioStore'
import { Panel } from '../components/Panel'
import { ScreenHeader } from '../components/ScreenHeader'
import { formatRegionUnlockDate, isRegionDateUnlocked, REGIONS } from '../config/story'
import { StoryPlayer } from '../story/StoryPlayer'
import { getWorldMapArtworkUrl } from '../story/worldMapArtwork'
import type { useStoryProgress } from '../story/useStoryProgress'
import type { StoryEventContent } from '../types/story'
import type { StoryEventConfig } from '../config/story'
import type { StoryPlayerNames } from '../story/personalizeStoryText'
import type { CharacterKey } from '../types/room'

type StoryController = ReturnType<typeof useStoryProgress>
const EVENT_ROLE_LABELS = [
  '冒険のはじまり',
  '出会いと発見',
  '最初の戦い',
  '深まる出来事',
  '新たな展開',
  '本戦',
  '決着への道',
  '共有選択と決着',
] as const

export function StoryScreen({ characterKey, level, playerNames, roomId, story, userId, weaponStage }: {
  characterKey?: CharacterKey
  level: number
  playerNames: StoryPlayerNames
  roomId?: string
  story: StoryController
  userId?: string
  weaponStage: number
}) {
  const { play } = useGameAudio()
  const firstAvailableRegion = REGIONS.find((region) => isRegionDateUnlocked(region)) ?? REGIONS[0]
  const [selectedRegionId, setSelectedRegionId] = useState(firstAvailableRegion.id)
  const [activeContent, setActiveContent] = useState<StoryEventContent | null>(null)
  const [isOpening, setIsOpening] = useState(false)
  const selectedRegion = REGIONS.find((region) => region.id === selectedRegionId) ?? REGIONS[0]
  const viewedEventKeys = useMemo(() => new Set(story.progress.map((item) => item.eventKey)), [story.progress])
  const regionCatalog = story.catalog.filter((item) => item.kind === 'region' && item.regionIndex === selectedRegion.index)
  const selectedRegionLabel = regionCatalog[0]?.regionLabel ?? selectedRegion.label
  const opening = story.catalog.find((item) => item.kind === 'opening')
  const ending = story.catalog.find((item) => item.kind === 'ending')
  const isDateUnlocked = isRegionDateUnlocked(selectedRegion)

  async function openEvent(eventKey: string) {
    setIsOpening(true)
    try {
      presentContent(await story.openEvent(eventKey))
    } catch {
      // The shared error message is rendered below.
    } finally {
      setIsOpening(false)
    }
  }

  function presentContent(content: StoryEventContent) {
    play(content.scenes[0]?.type === 'battle' ? 'battle' : 'story')
    setActiveContent(content)
  }

  function eventTitle(event: StoryEventConfig) {
    return regionCatalog.find((item) => item.eventKey === event.id)?.eventTitle ?? event.title
  }

  return (
    <main className="screen">
      <ScreenHeader
        eyebrow="STORY"
        title="世界の物語"
        description="十二の土地へ続く道をたどり、出会いを重ねる。"
      />

      {opening ? (
        <button className="story-special story-special--opening" disabled={isOpening} onClick={() => void openEvent(opening.eventKey)} type="button">
          <span>OPENING</span>
          <strong>{opening.eventTitle}</strong>
          <small>{viewedEventKeys.has(opening.eventKey) ? 'もう一度見る' : '物語をはじめる'} ▶</small>
        </button>
      ) : story.preview ? (
        <button className="story-special story-special--preview" disabled={isOpening} onClick={() => presentContent(story.preview!)} type="button">
          <span>OPENING PREVIEW</span>
          <strong>{story.preview.title}</strong>
          <small>最初の場面を見る ▶</small>
        </button>
      ) : null}

      <Panel className="world-map">
        <img
          alt=""
          aria-hidden="true"
          className="world-map__artwork"
          draggable="false"
          onError={(event) => { event.currentTarget.hidden = true }}
          src={getWorldMapArtworkUrl()}
        />
        <div className="world-map__route" aria-hidden="true" />
        <div className="world-map__regions">
          {REGIONS.map((region) => {
            const dateUnlocked = isRegionDateUnlocked(region)
            const viewedCount = region.events.filter((event) => viewedEventKeys.has(event.id)).length
            const catalogLabel = story.catalog.find((item) => item.regionIndex === region.index)?.regionLabel
            return (
              <button
                aria-label={`${catalogLabel ?? region.label} ${dateUnlocked ? '解放済み' : formatRegionUnlockDate(region.unlockDate) + '解放'}`}
                aria-pressed={selectedRegion.id === region.id}
                data-active={selectedRegion.id === region.id}
                data-unlocked={dateUnlocked}
                key={region.id}
                onClick={() => setSelectedRegionId(region.id)}
                type="button"
              >
                <span>{region.index}</span>
                <small>{dateUnlocked ? `${viewedCount}/${region.events.length}` : '錠'}</small>
              </button>
            )
          })}
        </div>
      </Panel>

      <Panel className="region-panel">
        <div className="region-panel__heading">
          <div>
            <p>REGION {String(selectedRegion.index).padStart(2, '0')}</p>
            <h2>{selectedRegionLabel}</h2>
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
            {selectedRegion.events.map((event, eventIndex) => {
              const levelUnlocked = level >= event.requiredLevel
              const viewed = viewedEventKeys.has(event.id)
              return (
                <button disabled={!levelUnlocked || isOpening} key={event.id} onClick={() => void openEvent(event.id)} type="button">
                  <span className="story-event-list__number">{event.id.slice(-2)}</span>
                  <span className="story-event-list__body">
                    <strong>{eventTitle(event)}</strong>
                    <small>{EVENT_ROLE_LABELS[eventIndex]}・{viewed ? '閲覧済み' : levelUnlocked ? '再生できます' : `Lv.${event.requiredLevel}で解放`}</small>
                  </span>
                  <span className="story-event-list__status">{viewed ? '✓' : levelUnlocked ? '▶' : '錠'}</span>
                </button>
              )
            })}
          </div>
        )}
      </Panel>

      {ending ? (
        <button className="story-special story-special--ending" disabled={isOpening} onClick={() => void openEvent(ending.eventKey)} type="button">
          <span>ENDING</span>
          <strong>{ending.eventTitle}</strong>
          <small>{viewedEventKeys.has(ending.eventKey) ? 'もう一度見る' : '最後の頁をひらく'} ▶</small>
        </button>
      ) : null}

      {story.error ? <p className="form-error journal-error" role="alert">{story.error}</p> : null}
      <p className="screen-footnote">まだ見ぬ土地の名と物語は、解放の日まで大切にしまわれています。</p>

      {activeContent ? (
        <StoryPlayer
          content={activeContent}
          initialChoice={story.choices.find((choice) => choice.eventKey === activeContent.eventKey)?.choiceKey ?? null}
          key={activeContent.eventKey}
          onChoose={(choiceKey) => story.choose(activeContent.eventKey, choiceKey)}
          onClose={() => setActiveContent(null)}
          playerNames={playerNames}
          characterKey={characterKey}
          roomId={roomId}
          userId={userId}
          weaponStage={weaponStage}
        />
      ) : null}
    </main>
  )
}
