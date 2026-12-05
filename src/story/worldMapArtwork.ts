export const WORLD_MAP_ARTWORK_PATH = 'assets/maps/world-map.png'

export function getWorldMapArtworkUrl(baseUrl = import.meta.env.BASE_URL) {
  return `${baseUrl}${WORLD_MAP_ARTWORK_PATH}`
}
