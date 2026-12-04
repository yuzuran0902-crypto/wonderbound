import { useState } from 'react'
import type { StoryEventContent, StoryOption } from '../types/story'

export function StoryPlayer({ content, initialChoice, onChoose, onClose }: {
  content: StoryEventContent
  initialChoice: string | null
  onChoose: (choiceKey: string) => Promise<string>
  onClose: () => void
}) {
  const [sceneIndex, setSceneIndex] = useState(0)
  const [choiceKey, setChoiceKey] = useState(initialChoice)
  const [isChoosing, setIsChoosing] = useState(false)
  const scene = content.scenes[sceneIndex]
  const isLastScene = sceneIndex === content.scenes.length - 1
  const selectedOption = scene?.options?.find((option) => option.id === choiceKey) ?? null
  const sceneArtwork = content.kind === 'opening' && sceneIndex === 0
    ? `${import.meta.env.BASE_URL}assets/backgrounds/opening-village-night.png`
    : undefined

  async function choose(option: StoryOption) {
    setIsChoosing(true)
    try {
      setChoiceKey(await onChoose(option.id))
    } finally {
      setIsChoosing(false)
    }
  }

  if (!scene) return null

  return (
    <div aria-labelledby="story-player-title" aria-modal="true" className="story-player story-player--full" role="dialog">
      <button aria-label="物語を閉じる" className="story-player__backdrop" onClick={onClose} type="button" />
      <article className="story-player__page story-player__page--scene">
        <header className="story-player__header">
          <div>
            <p>{content.kind === 'region' ? content.regionLabel : content.kind === 'opening' ? 'OPENING' : 'ENDING'}</p>
            <h2 id="story-player-title">{content.title}</h2>
          </div>
          <button aria-label="物語を閉じる" onClick={onClose} type="button">×</button>
        </header>

        <div
          className="story-scene"
          data-backdrop={scene.backdrop}
          data-has-artwork={Boolean(sceneArtwork)}
          data-type={scene.type}
          key={`art-${scene.id}`}
          style={sceneArtwork ? { backgroundImage: `url(${sceneArtwork})` } : undefined}
        >
          {scene.type === 'battle' ? <div className="story-scene__battle" aria-hidden="true"><i /><b>⚔</b><i /></div> : !sceneArtwork ? <span aria-hidden="true">✦</span> : null}
        </div>

        <div className="story-script" key={`script-${scene.id}`}>
          {scene.speaker ? <p className="story-script__speaker">{scene.speaker}</p> : null}
          <p className="story-script__text">{scene.text}</p>

          {scene.type === 'choice' && !selectedOption ? (
            <div className="story-options" aria-label="遊びの提案">
              {scene.options?.map((option) => (
                <button disabled={isChoosing} key={option.id} onClick={() => void choose(option)} type="button">
                  {option.label}
                </button>
              ))}
            </div>
          ) : null}

          {scene.type === 'choice' && selectedOption ? (
            <div className="story-choice-result">
              <small>ふたりが選んだ提案</small>
              <strong>{selectedOption.label}</strong>
              <p>{selectedOption.response}</p>
            </div>
          ) : null}
        </div>

        <footer className="story-player__footer">
          <span>{sceneIndex + 1} / {content.scenes.length}</span>
          <button
            className="primary-button"
            disabled={scene.type === 'choice' && !selectedOption}
            onClick={isLastScene ? onClose : () => setSceneIndex((index) => index + 1)}
            type="button"
          >
            {isLastScene ? '物語を閉じる' : 'つづける'}
          </button>
        </footer>
      </article>
    </div>
  )
}
