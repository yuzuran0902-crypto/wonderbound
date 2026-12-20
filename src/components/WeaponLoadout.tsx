import { useEffect, useState } from 'react'
import { getPrivateArtworkUrl } from '../data/artworkService'
import { getWeaponArtwork, type WeaponArtworkType } from '../workshop/weaponArtwork'

export function WeaponLoadout({
  className = '',
  showStaff = true,
  showSword = true,
  stage,
}: {
  className?: string
  showStaff?: boolean
  showSword?: boolean
  stage: number
}) {
  return (
    <div aria-hidden="true" className={`weapon-loadout ${className}`.trim()} data-stage={stage}>
      {showSword ? <WeaponSprite stage={stage} type="sword" /> : null}
      {showStaff ? <WeaponSprite stage={stage} type="staff" /> : null}
    </div>
  )
}

function WeaponSprite({ stage, type }: { stage: number; type: WeaponArtworkType }) {
  const artwork = getWeaponArtwork(type, stage)
  const [resolved, setResolved] = useState<{ path: string; url: string }>()
  const privateUrl = artwork?.privatePath && resolved?.path === artwork.privatePath ? resolved.url : undefined

  useEffect(() => {
    let active = true
    if (!artwork?.privatePath) return () => { active = false }
    const path = artwork.privatePath
    void getPrivateArtworkUrl(artwork.privatePath)
      .then((url) => { if (active) setResolved({ path, url }) })
      .catch(() => undefined)
    return () => { active = false }
  }, [artwork?.privatePath])

  const url = artwork?.publicPath
    ? `${import.meta.env.BASE_URL}${artwork.publicPath}`
    : privateUrl

  return url ? (
    <img alt="" data-weapon={type} src={url} />
  ) : (
    <i className={`weapon-icon weapon-icon--${type}`} data-stage={stage} />
  )
}
