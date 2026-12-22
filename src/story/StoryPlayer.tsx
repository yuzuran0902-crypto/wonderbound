import { useEffect, useMemo, useState } from 'react'
import { useGameAudio } from '../audio/audioStore'
import { WeaponLoadout } from '../components/WeaponLoadout'
import { getPrivateArtworkUrl } from '../data/artworkService'
import type { StoryEventContent, StoryOption } from '../types/story'
import { getBattleEffectPaths } from './battleEffects'
import { getStoryArtwork } from './storyArtwork'
import { personalizeStoryText, type StoryPlayerNames } from './personalizeStoryText'
import { TimingBattle } from './TimingBattle'
import type { CharacterKey } from '../types/room'

export function StoryPlayer({ characterKey, content, initialChoice, onChoose, onClose, playerNames, roomId, userId, weaponStage }: {
  characterKey?: CharacterKey
  content: StoryEventContent
  initialChoice: string | null
  onChoose: (choiceKey: string) => Promise<string>
  onClose: () => void
  playerNames: StoryPlayerNames
  roomId?: string
  userId?: string
  weaponStage: number
}) {
  const { play } = useGameAudio()
  const [sceneIndex, setSceneIndex] = useState(0)
  const [choiceKey, setChoiceKey] = useState(initialChoice)
  const [isChoosing, setIsChoosing] = useState(false)
  const [completedBattleSceneId, setCompletedBattleSceneId] = useState<string | null>(null)
  const scene = content.scenes[sceneIndex]
  const isLastScene = sceneIndex === content.scenes.length - 1
  const selectedOption = scene?.options?.find((option) => option.id === choiceKey) ?? null
  const isBattleComplete = scene?.type !== 'battle' || completedBattleSceneId === scene.id
  const artwork = useMemo(() => getStoryArtwork(content, sceneIndex), [content, sceneIndex])
  const artworkKey = `${content.eventKey}:${sceneIndex}`
  const privateBackgroundPath = artwork.background?.privatePath
  const publicUrl = (path: string) => `${import.meta.env.BASE_URL}${path}`
  const publicBackgroundUrl = artwork.background?.publicPath ? publicUrl(artwork.background.publicPath) : undefined
  const publicCharacterUrls = artwork.characters.flatMap((item) => item.publicPath ? [{ url: publicUrl(item.publicPath), role: item.role ?? 'character' }] : [])
  const [privateBackgroundUrls, setPrivateBackgroundUrls] = useState<Record<string, string>>({})
  const [privateArtwork, setPrivateArtwork] = useState<{
    key: string
    characters: Array<{ url: string; role: 'character' | 'encounter' | 'prop' }>
    mapPropUrl?: string
    routeOverlayUrl?: string
  }>()
  const currentPrivateArtwork = privateArtwork?.key === artworkKey ? privateArtwork : undefined
  const backgroundUrl = (privateBackgroundPath ? privateBackgroundUrls[privateBackgroundPath] : undefined) ?? publicBackgroundUrl
  const characterUrls = [...publicCharacterUrls, ...(currentPrivateArtwork?.characters ?? [])]
  const battleEffectPaths = scene?.type === 'battle' ? getBattleEffectPaths(content.eventKey, sceneIndex) : []
  const showsGreenHero = artwork.characters.some((item) => item.publicPath?.endsWith('protagonist-green.png'))
  const showsBlueHero = artwork.characters.some((item) => item.publicPath?.endsWith('protagonist-blue.png'))
  const showsMapProp = content.eventKey === 'opening' && scene?.text.includes('地図')

  useEffect(() => {
    let active = true
    if (!privateBackgroundPath) return () => { active = false }
    void getPrivateArtworkUrl(privateBackgroundPath)
      .then((url) => {
        if (!active) return
        setPrivateBackgroundUrls((current) => current[privateBackgroundPath] ? current : { ...current, [privateBackgroundPath]: url })
      })
      .catch(() => undefined)
    return () => { active = false }
  }, [privateBackgroundPath])

  useEffect(() => {
    let active = true
    const privateCharacterPaths = artwork.characters.flatMap((item) => item.privatePath ? [item.privatePath] : [])
    const mapPropPath = artwork.mapProp?.privatePath
    const routeOverlayPath = artwork.routeOverlay?.privatePath
    if (privateCharacterPaths.length === 0 && !mapPropPath && !routeOverlayPath) return () => { active = false }

    async function loadPrivateArtwork() {
      try {
        const privateCharacters = await Promise.all(artwork.characters.flatMap((item) => item.privatePath ? [
            getPrivateArtworkUrl(item.privatePath)
              .then((url) => ({ url, role: item.role ?? 'character' as const }))
              .catch(() => null),
          ] : []))
        const [mapPropUrl, routeOverlayUrl] = await Promise.all([
          mapPropPath ? getPrivateArtworkUrl(mapPropPath).catch(() => undefined) : undefined,
          routeOverlayPath ? getPrivateArtworkUrl(routeOverlayPath).catch(() => undefined) : undefined,
        ])
        if (!active) return
        setPrivateArtwork({
          key: artworkKey,
          characters: privateCharacters.filter((item): item is NonNullable<typeof item> => item !== null),
          mapPropUrl,
          routeOverlayUrl,
        })
      } catch {
        // Keep the public image or CSS fallback when a private asset is unavailable.
      }
    }

    void loadPrivateArtwork()
    return () => { active = false }
  }, [artwork, artworkKey])

  async function choose(option: StoryOption) {
    setIsChoosing(true)
    try {
      setChoiceKey(await onChoose(option.id))
      play('confirm')
    } finally {
      setIsChoosing(false)
    }
  }

  function continueStory() {
    if (isLastScene) {
      play('confirm')
      onClose()
      return
    }
    const nextScene = content.scenes[sceneIndex + 1]
    play(nextScene?.type === 'battle' ? 'battle' : 'story')
    setSceneIndex((index) => index + 1)
  }

  function previousScene() {
    if (sceneIndex === 0) return
    play('navigate')
    setSceneIndex((index) => Math.max(0, index - 1))
  }

  function returnToStory() {
    play('navigate')
    onClose()
  }

  if (!scene) return null

  return (
    <div aria-labelledby="story-player-title" aria-modal="true" className="story-player story-player--full" role="dialog">
      <button aria-label="ストーリーに戻る" className="story-player__backdrop" onClick={returnToStory} type="button" />
      <article className="story-player__page story-player__page--scene">
        <header className="story-player__header">
          <div>
            <p>{content.kind === 'region' ? content.regionLabel : content.kind === 'opening' ? 'OPENING' : 'ENDING'}</p>
            <h2 id="story-player-title">{content.title}</h2>
          </div>
          <button className="story-player__return" onClick={returnToStory} type="button">← ストーリーに戻る</button>
        </header>

        <div
          className="story-scene"
          data-backdrop={scene.backdrop}
          data-has-artwork={Boolean(backgroundUrl)}
          data-type={scene.type}
          key={`background-${backgroundUrl ?? scene.backdrop}`}
          style={backgroundUrl ? { backgroundImage: `url(${backgroundUrl})` } : undefined}
        >
          {artwork.routeOverlay ? currentPrivateArtwork?.routeOverlayUrl
            ? <img alt="" aria-hidden="true" className="story-scene__route-overlay" data-alignment={artwork.routeOverlay.alignment} data-variant={artwork.routeOverlay.variant} src={currentPrivateArtwork.routeOverlayUrl} />
            : <div aria-hidden="true" className="story-scene__route-overlay story-scene__route-overlay--fallback" data-alignment={artwork.routeOverlay.alignment} data-variant={artwork.routeOverlay.variant} /> : null}
          {currentPrivateArtwork?.mapPropUrl ? (
            <img alt="" aria-hidden="true" className="story-scene__map-artwork" src={currentPrivateArtwork.mapPropUrl} />
          ) : showsMapProp ? (
            <div aria-hidden="true" className="story-scene__map-prop" data-variant={scene.backdrop === 'night' ? 'familiar' : 'changed'}>
              <i />
              <i />
              <i />
            </div>
          ) : null}
          {characterUrls.length > 0 ? (
            <div className="story-scene__characters" aria-hidden="true" data-count={characterUrls.length}>
              {characterUrls.map(({ url, role }) => <img alt="" data-role={role} key={url} src={url} />)}
            </div>
          ) : null}
          {scene.type === 'battle' ? (
            <div className="story-battle-effects" aria-hidden="true">
              {battleEffectPaths.map((path, index) => (
                <img
                  alt=""
                  data-slot={index + 1}
                  key={path}
                  onError={(event) => { event.currentTarget.hidden = true }}
                  src={publicUrl(path)}
                />
              ))}
            </div>
          ) : null}
          {scene.type === 'battle' || showsGreenHero || showsBlueHero ? (
            <WeaponLoadout
              className="story-weapon-loadout"
              showStaff={scene.type === 'battle' || showsBlueHero}
              showSword={scene.type === 'battle' || showsGreenHero}
              stage={weaponStage}
            />
          ) : null}
          {scene.type === 'battle' && !characterUrls.some((item) => item.role === 'encounter') ? <div className="story-scene__battle" aria-hidden="true"><i /><b>⚔</b><i /></div> : !backgroundUrl ? <span aria-hidden="true">✦</span> : null}
        </div>

        <div className="story-script" key={`script-${scene.id}`}>
          {scene.speaker ? <p className="story-script__speaker">{personalizeStoryText(scene.speaker, playerNames)}</p> : null}
          <p className="story-script__text">{personalizeStoryText(scene.text, playerNames)}</p>

          {scene.type === 'battle' ? (
            <TimingBattle
              battleKey={content.eventKey}
              characterKey={characterKey}
              onComplete={() => setCompletedBattleSceneId(scene.id)}
              roomId={roomId}
              userId={userId}
              weaponStage={weaponStage}
            />
          ) : null}

          {scene.type === 'choice' && !selectedOption ? (
            <div className="story-options" aria-label="遊びの提案">
              <p>ふたりで相談し、どちらかひとりが確定してください。先に確定した内容が共有されます。</p>
              {scene.options?.map((option) => (
                <button disabled={isChoosing} key={option.id} onClick={() => void choose(option)} type="button">
                  {personalizeStoryText(option.label, playerNames)}
                </button>
              ))}
            </div>
          ) : null}

          {scene.type === 'choice' && selectedOption ? (
            <div className="story-choice-result">
              <small>ふたりが選んだ提案</small>
              <strong>{personalizeStoryText(selectedOption.label, playerNames)}</strong>
              <p>{personalizeStoryText(selectedOption.response, playerNames)}</p>
            </div>
          ) : null}
        </div>

        <footer className="story-player__footer">
          <span>{sceneIndex + 1} / {content.scenes.length}</span>
          <div className="story-player__actions">
            <button className="story-player__previous" disabled={sceneIndex === 0} onClick={previousScene} type="button">← ひとつ戻る</button>
            <button
              className="primary-button"
              disabled={(scene.type === 'choice' && !selectedOption) || !isBattleComplete}
              onClick={continueStory}
              type="button"
            >
              {!isBattleComplete ? '戦闘中' : isLastScene ? 'ストーリーに戻る' : 'つづける'}
            </button>
          </div>
        </footer>
      </article>
    </div>
  )
}
