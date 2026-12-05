import { describe, expect, it } from 'vitest'
import { getWorldMapArtworkUrl, WORLD_MAP_ARTWORK_PATH } from './worldMapArtwork'

describe('world map artwork', () => {
  it('uses the public spoiler-safe map asset', () => {
    expect(WORLD_MAP_ARTWORK_PATH).toBe('assets/maps/world-map.png')
    expect(getWorldMapArtworkUrl('/wonderbound/')).toBe('/wonderbound/assets/maps/world-map.png')
  })
})
