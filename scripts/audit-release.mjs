import { readFile, readdir, stat } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'

const distRoot = new URL('../dist/', import.meta.url)
const migrationsRoot = new URL('../supabase/migrations/', import.meta.url)

const requiredPublicAssets = [
  'assets/backgrounds/camp-night.png',
  'assets/backgrounds/opening-village-night.png',
  'assets/backgrounds/title-journey-night.webp',
  'assets/characters/protagonist-blue.png',
  'assets/characters/protagonist-green.png',
  'assets/effects/battle-effect-dust.png',
  'assets/effects/battle-effect-impact.png',
  'assets/effects/battle-effect-magic-bolt.png',
  'assets/effects/battle-effect-shield.png',
  'assets/effects/battle-effect-slash.png',
  'assets/effects/battle-effect-sparks.png',
  'assets/effects/battle-effect-speed-lines.png',
  'assets/effects/battle-effect-victory-glow.png',
  'assets/icons/apple-touch-icon.png',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/maps/world-map.png',
  'assets/weapons/weapon-staff-stage-01.png',
  'assets/weapons/weapon-sword-stage-01.png',
]

const forbiddenArtifactPatterns = [
  /(^|\/)manifest\.json$/i,
  /(^|\/).*sprite.*sheet/i,
  /(^|\/)monster-\d+/i,
  /(^|\/)opening-support/i,
  /(^|\/)region-\d+/i,
  /\.(?:map|sql|b64|gz)$/i,
]

const secretPatterns = [
  /sb_secret_[A-Za-z0-9_-]+/,
  /service[_-]?role\s*[:=]\s*["'][^"']+/i,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
]

const errors = []

const distFiles = await listFiles(distRoot)
const distPaths = distFiles.map((path) => toPosix(relative(distRoot.pathname, path)))

for (const requiredAsset of requiredPublicAssets) {
  if (!distPaths.includes(requiredAsset)) errors.push(`必須公開素材がありません: ${requiredAsset}`)
}

for (const path of distPaths) {
  if (forbiddenArtifactPatterns.some((pattern) => pattern.test(path))) {
    errors.push(`公開禁止の成果物が含まれています: ${path}`)
  }
}

const publicImages = distPaths.filter((path) => /\.(?:png|jpe?g|webp|gif|svg)$/i.test(path))
const unexpectedImages = publicImages.filter((path) => !requiredPublicAssets.includes(path))
for (const path of unexpectedImages) errors.push(`許可台帳にない公開画像です: ${path}`)

for (const path of distFiles.filter((file) => /\.(?:html|js|css|json|txt)$/i.test(file))) {
  const content = await readFile(path, 'utf8')
  const relativePath = toPosix(relative(distRoot.pathname, path))
  for (const pattern of secretPatterns) {
    if (pattern.test(content)) errors.push(`秘密情報らしい文字列を検出しました: ${relativePath}`)
  }
  for (const token of content.match(/[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g) ?? []) {
    if (jwtRole(token) === 'service_role') errors.push(`service_role JWTを検出しました: ${relativePath}`)
  }
}

for (const path of distFiles) {
  const size = (await stat(path)).size
  const relativePath = toPosix(relative(distRoot.pathname, path))
  if (/\.js$/i.test(path) && size > 500 * 1024) errors.push(`JavaScriptが500KiBを超えています: ${relativePath}`)
  if (/\.(?:png|jpe?g|webp)$/i.test(path) && size > 2 * 1024 * 1024) errors.push(`画像が2MiBを超えています: ${relativePath}`)
}

const migrationFiles = (await readdir(migrationsRoot)).filter((name) => name.endsWith('.sql')).sort()
const migrations = (
  await Promise.all(migrationFiles.map((name) => readFile(new URL(name, migrationsRoot), 'utf8')))
).join('\n')

const securityDefinerCount = countMatches(migrations, /\bsecurity\s+definer\b/gi)
const lockedSearchPathCount = countMatches(migrations, /\bset\s+search_path\s*=\s*''/gi)
if (securityDefinerCount !== lockedSearchPathCount) {
  errors.push(`SECURITY DEFINER ${securityDefinerCount}件に対し、固定search_pathは${lockedSearchPathCount}件です`)
}

const createdTables = [...migrations.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?(public|private)\.([a-z0-9_]+)/gi)]
  .map((match) => `${match[1]}.${match[2]}`)
for (const table of createdTables) {
  const rlsPattern = new RegExp(`alter\\s+table\\s+${escapeRegExp(table)}\\s+enable\\s+row\\s+level\\s+security`, 'i')
  if (!rlsPattern.test(migrations)) errors.push(`RLSが有効化されていません: ${table}`)
}

if (errors.length > 0) {
  console.error('Release audit failed:')
  for (const error of errors) console.error(`- ${error}`)
  process.exitCode = 1
} else {
  console.log(`Release audit passed: ${distPaths.length} files, ${publicImages.length} approved images, ${createdTables.length} RLS tables.`)
}

async function listFiles(rootUrl) {
  const rootPath = rootUrl.pathname
  const entries = await readdir(rootPath, { withFileTypes: true })
  const nested = await Promise.all(entries.map(async (entry) => {
    const path = join(rootPath, entry.name)
    return entry.isDirectory() ? listFiles(new URL(`${path}${sep}`, 'file:')) : [path]
  }))
  return nested.flat()
}

function countMatches(value, pattern) {
  return [...value.matchAll(pattern)].length
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function toPosix(value) {
  return value.split(sep).join('/')
}

function jwtRole(token) {
  try {
    return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')).role
  } catch {
    return null
  }
}
