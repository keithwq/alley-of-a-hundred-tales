import { readFileSync as read, writeFileSync as write, mkdirSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { zipSync, unzipSync, strToU8 } from 'fflate'
import assert from 'node:assert/strict'

const sha = b => createHash('sha256').update(b).digest('hex')

console.log('Building itch.io DEMO tier...')
execFileSync(process.execPath, ['tools/build.mjs', 'output/dist-demo', 'demo'], { stdio: 'inherit' })

console.log('Building itch.io FULL tier...')
execFileSync(process.execPath, ['tools/build.mjs', 'output/dist-full', 'full'], { stdio: 'inherit' })

function packItchHtml5(zipName, distDir, { includeOfflineFallback = false } = {}) {
  const runtimeFiles = [
    ['index.html', `${distDir}/index.html`],
    ['assets/pingjiang.glb', `${distDir}/assets/pingjiang.glb`],
    ['assets/pingjiang-nav.json', `${distDir}/assets/pingjiang-nav.json`],
    ['assets/pingjiang-actors.json', `${distDir}/assets/pingjiang-actors.json`]
  ]
  if (includeOfflineFallback) {
    runtimeFiles.push(['pingjiang-north.js', 'pingjiang-north.js'])
    if (existsSync('启动水巷百事.cmd')) runtimeFiles.push(['启动水巷百事.cmd', '启动水巷百事.cmd'])
  }
  const entries = {}
  const hashes = {}
  for (const [zipPath, diskPath] of runtimeFiles) {
    const bytes = read(diskPath)
    entries[zipPath] = bytes
    hashes[zipPath] = sha(bytes)
  }
  entries['SHA256.json'] = strToU8(JSON.stringify(hashes, null, 2))

  const outPath = `output/${zipName}.zip`
  const zipped = zipSync(entries, { level: 9, mtime: new Date(2026, 11, 20, 0, 0, 0) })
  write(outPath, zipped)

  const unpacked = unzipSync(read(outPath))
  for (const [f, h] of Object.entries(hashes)) {
    assert.equal(sha(unpacked[f]), h, `Hash mismatch on ${f}`)
  }
  const mb = Number((zipped.byteLength / (1024 * 1024)).toFixed(2))
  const maxMb = includeOfflineFallback ? 26 : 16.5
  assert.ok(mb >= 5 && mb <= maxMb, `itch.io package size out of target budget: ${mb} MB`)
  return {
    name: zipName,
    path: outPath,
    files: Object.keys(hashes).length,
    bytes: zipped.byteLength,
    sizeMB: mb,
    sha256: sha(zipped)
  }
}

function packClayAssetKit() {
  const kitFiles = [
    'clay/README.md',
    'clay/blender_clay.py',
    'clay/kit.mjs',
    'clay/pigments.blend',
    'clay/recipe.json',
    'clay/refs/town-2.5d-v1.png',
    'clay/refs/post-reference.png',
    'clay/prompts/suzhou-01.txt'
  ]
  const entries = {}
  const hashes = {}
  for (const f of kitFiles) {
    const bytes = read(f)
    entries[f] = bytes
    hashes[f] = sha(bytes)
  }
  entries['SHA256.json'] = strToU8(JSON.stringify(hashes, null, 2))
  const outPath = 'output/alley-of-a-hundred-tales-clay-kit.zip'
  const zipped = zipSync(entries, { level: 9, mtime: new Date(2026, 11, 20, 0, 0, 0) })
  write(outPath, zipped)
  return {
    name: 'alley-of-a-hundred-tales-clay-kit',
    path: outPath,
    files: kitFiles.length,
    bytes: zipped.byteLength,
    sizeMB: Number((zipped.byteLength / (1024 * 1024)).toFixed(2)),
    sha256: sha(zipped)
  }
}

function packCustomArchive(zipName, pairs, level = 6) {
  const entries = {}, hashes = {}
  for (const [zipPath, diskPath] of pairs) {
    const bytes = read(diskPath)
    entries[zipPath] = bytes
    hashes[zipPath] = sha(bytes)
  }
  entries['SHA256.json'] = strToU8(JSON.stringify(hashes, null, 2))
  const outPath = `output/${zipName}.zip`
  const zipped = zipSync(entries, { level, mtime: new Date(2026, 11, 20, 0, 0, 0) })
  write(outPath, zipped)
  return {
    name: zipName,
    path: outPath,
    files: pairs.length,
    bytes: zipped.byteLength,
    sizeMB: Number((zipped.byteLength / (1024 * 1024)).toFixed(2)),
    sha256: sha(zipped)
  }
}

mkdirSync('output', { recursive: true })
const summary = [
  packItchHtml5('alley-of-a-hundred-tales-itch-demo', 'output/dist-demo'),
  packItchHtml5('alley-of-a-hundred-tales-itch-full', 'output/dist-full', { includeOfflineFallback: true }),
  packClayAssetKit()
]

const artbookPdf = 'output/collector/alley-of-a-hundred-tales-artbook-bilingual.pdf'
const ostManifestPath = 'output/collector/ost/ost-manifest.json'
if (existsSync(artbookPdf) && existsSync(ostManifestPath)) {
  const ostList = JSON.parse(read(ostManifestPath, 'utf8'))
  const ostPairs = [
    ...ostList.map(m => [`OST/${m.file}`, `output/collector/ost/${m.file}`]),
    ['OST/ost-player.html', 'output/collector/ost/ost-player.html'],
    ['OST/TRACKLIST-README.md', 'output/collector/ost/TRACKLIST-README.md'],
    ['OST/ost-manifest.json', ostManifestPath]
  ]
  summary.push(packCustomArchive('alley-of-a-hundred-tales-ost-pack', ostPairs, 6))
  summary.push(packCustomArchive('alley-of-a-hundred-tales-collector-edition', [
    ['Alley-of-a-Hundred-Tales-Artbook-Bilingual.pdf', artbookPdf],
    ['Artbook-Web-Preview.html', 'output/collector/artbook-preview.html'],
    ...ostPairs
  ], 6))
}

write('output/packages.json', JSON.stringify(summary, null, 2) + '\n')
console.log(summary)
