const CACHE_LIFETIME_MS = 55 * 60 * 1_000

type CacheEntry = { expiresAt: number; url: string }

const cache = new Map<string, CacheEntry>()
const pending = new Map<string, Promise<string>>()

export function getCachedArtworkUrl(path: string, loader: () => Promise<string>, now = Date.now()) {
  const cached = cache.get(path)
  if (cached && cached.expiresAt > now) return Promise.resolve(cached.url)

  const existingRequest = pending.get(path)
  if (existingRequest) return existingRequest

  const request = loader()
    .then((url) => {
      cache.set(path, { expiresAt: now + CACHE_LIFETIME_MS, url })
      return url
    })
    .finally(() => pending.delete(path))
  pending.set(path, request)
  return request
}

export function clearArtworkUrlCache() {
  cache.clear()
  pending.clear()
}
