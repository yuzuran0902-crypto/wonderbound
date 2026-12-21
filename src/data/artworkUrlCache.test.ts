import { beforeEach, describe, expect, it, vi } from 'vitest'
import { clearArtworkUrlCache, getCachedArtworkUrl } from './artworkUrlCache'

describe('private artwork URL cache', () => {
  beforeEach(clearArtworkUrlCache)

  it('reuses one signed URL for repeated scenes with the same artwork', async () => {
    const loader = vi.fn(async () => 'signed-url')

    await expect(getCachedArtworkUrl('same-background', loader, 1_000)).resolves.toBe('signed-url')
    await expect(getCachedArtworkUrl('same-background', loader, 2_000)).resolves.toBe('signed-url')
    expect(loader).toHaveBeenCalledTimes(1)
  })

  it('shares an in-flight request and refreshes after the cache expires', async () => {
    const loader = vi.fn(async () => `signed-url-${loader.mock.calls.length}`)
    const first = getCachedArtworkUrl('background', loader, 1_000)
    const second = getCachedArtworkUrl('background', loader, 1_000)

    await expect(Promise.all([first, second])).resolves.toEqual(['signed-url-1', 'signed-url-1'])
    await expect(getCachedArtworkUrl('background', loader, 56 * 60 * 1_000)).resolves.toBe('signed-url-2')
    expect(loader).toHaveBeenCalledTimes(2)
  })
})
