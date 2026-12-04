#!/usr/bin/env node

import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { basename, extname, join, resolve } from 'node:path'
import sharp from 'sharp'

function fail(message) {
  console.error(`asset pipeline: ${message}`)
  process.exit(1)
}

function parseArgs(argv) {
  const values = new Map()
  const flags = new Set()
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index]
    if (!token.startsWith('--')) fail(`unknown argument: ${token}`)
    if (['--force', '--require-alpha', '--trim-alpha'].includes(token)) {
      flags.add(token)
      continue
    }
    const value = argv[index + 1]
    if (!value || value.startsWith('--')) fail(`missing value for ${token}`)
    values.set(token, value)
    index += 1
  }
  return { values, flags }
}

function integer(value, name) {
  const parsed = Number.parseInt(value ?? '', 10)
  if (!Number.isInteger(parsed) || parsed < 1) fail(`${name} must be a positive integer`)
  return parsed
}

const { values, flags } = parseArgs(process.argv.slice(2))
const input = resolve(values.get('--input') ?? '')
const outputDir = resolve(values.get('--output-dir') ?? '')
const columns = integer(values.get('--columns'), '--columns')
const rows = integer(values.get('--rows'), '--rows')
const names = (values.get('--names') ?? '').split(',').map((name) => name.trim()).filter(Boolean)
const maxSize = values.has('--max-size') ? integer(values.get('--max-size'), '--max-size') : null

if (!values.get('--input') || !existsSync(input)) fail(`input does not exist: ${input}`)
if (!values.get('--output-dir')) fail('--output-dir is required')
if (names.length !== columns * rows) fail(`--names needs exactly ${columns * rows} comma-separated values`)
if (names.some((name) => basename(name) !== name || extname(name) !== '.png')) fail('every output name must be a plain .png filename')
if (new Set(names).size !== names.length) fail('output names must be unique')

const sourceMetadata = await sharp(input).metadata()
const source = {
  width: sourceMetadata.width,
  height: sourceMetadata.height,
  hasAlpha: sourceMetadata.hasAlpha,
}
if (!source.width || !source.height) fail(`could not read image metadata: ${input}`)
if (source.width % columns !== 0 || source.height % rows !== 0) {
  fail(`source ${source.width}x${source.height} is not divisible by ${columns}x${rows}`)
}
if (flags.has('--require-alpha') && !source.hasAlpha) fail('source sheet does not contain an alpha channel')

const cellWidth = source.width / columns
const cellHeight = source.height / rows
mkdirSync(outputDir, { recursive: true })

const assets = []
for (let row = 0; row < rows; row += 1) {
  for (let column = 0; column < columns; column += 1) {
    const index = row * columns + column
    const output = join(outputDir, names[index])
    if (existsSync(output) && !flags.has('--force')) fail(`refusing to overwrite ${output}; pass --force to replace it`)
    if (existsSync(output)) rmSync(output)

    let pipeline = sharp(input).extract({
      left: column * cellWidth,
      top: row * cellHeight,
      width: cellWidth,
      height: cellHeight,
    })
    if (flags.has('--trim-alpha')) {
      if (!source.hasAlpha) fail('--trim-alpha requires a source with an alpha channel')
      pipeline = pipeline.trim({ background: { r: 0, g: 0, b: 0, alpha: 0 } })
    }
    if (maxSize) {
      pipeline = pipeline.resize({ width: maxSize, height: maxSize, fit: 'inside', withoutEnlargement: true })
    }
    await pipeline.png({ compressionLevel: 9, palette: false }).toFile(output)

    const processedMetadata = await sharp(output).metadata()
    const processed = {
      width: processedMetadata.width,
      height: processedMetadata.height,
      hasAlpha: processedMetadata.hasAlpha,
    }
    if (flags.has('--require-alpha') && !processed.hasAlpha) fail(`alpha channel was lost while processing ${output}`)
    assets.push({
      name: names[index],
      row,
      column,
      width: processed.width,
      height: processed.height,
      hasAlpha: processed.hasAlpha,
    })
  }
}

const manifest = {
  source: basename(input),
  sourceWidth: source.width,
  sourceHeight: source.height,
  columns,
  rows,
  cellWidth,
  cellHeight,
  assets,
}
writeFileSync(join(outputDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`)
console.log(JSON.stringify(manifest, null, 2))
