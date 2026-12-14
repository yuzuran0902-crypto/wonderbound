import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = new URL('../', import.meta.url)
const outputDirectory = new URL('public/assets/icons/', root)
const greenPath = new URL('public/assets/characters/protagonist-green.png', root)
const bluePath = new URL('public/assets/characters/protagonist-blue.png', root)

await mkdir(outputDirectory, { recursive: true })

const [green, blue] = await Promise.all([
  sharp(fileURLToPath(greenPath)).resize({ width: 250, height: 340, fit: 'inside' }).png().toBuffer(),
  sharp(fileURLToPath(bluePath)).resize({ width: 250, height: 340, fit: 'inside' }).png().toBuffer(),
])

const icon = sharp({
  create: { width: 512, height: 512, channels: 4, background: '#172c25' },
}).composite([
  { input: green, left: 28, top: 118 },
  { input: blue, left: 234, top: 118 },
])

const source = await icon.png({ palette: true, colours: 128 }).toBuffer()
await Promise.all([
  sharp(source).resize(512, 512).png({ palette: true, colours: 128 }).toFile(fileURLToPath(new URL('icon-512.png', outputDirectory))),
  sharp(source).resize(192, 192).png({ palette: true, colours: 128 }).toFile(fileURLToPath(new URL('icon-192.png', outputDirectory))),
  sharp(source).resize(180, 180).png({ palette: true, colours: 128 }).toFile(fileURLToPath(new URL('apple-touch-icon.png', outputDirectory))),
])
