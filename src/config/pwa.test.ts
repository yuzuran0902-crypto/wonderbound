/// <reference types="node" />

import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const root = new URL('../../', import.meta.url)

describe('home screen installation metadata', () => {
  it('keeps the deployed base path and required icons in the web app manifest', () => {
    const manifest = JSON.parse(readFileSync(new URL('public/manifest.webmanifest', root), 'utf8')) as {
      start_url: string
      scope: string
      display: string
      icons: Array<{ src: string; sizes: string }>
    }

    expect(manifest.start_url).toBe('/wonderbound/')
    expect(manifest.scope).toBe('/wonderbound/')
    expect(manifest.display).toBe('standalone')
    expect(manifest.icons.map((icon) => icon.sizes)).toEqual(['192x192', '512x512'])
    for (const icon of manifest.icons) {
      expect(existsSync(fileURLToPath(new URL(`public/${icon.src}`, root)))).toBe(true)
    }
  })
})
