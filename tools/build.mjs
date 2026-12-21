import { build } from 'esbuild'
import { readFileSync as read, writeFileSync as write, mkdirSync, existsSync, copyFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { gzipSync } from 'fflate'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { model } from '../maps/suzhou/model.mjs'
import { verify } from '../maps/suzhou/verify.mjs'
import { city } from '../maps/suzhou/city.mjs'
import { SPRITE_NAMES } from '../src/hd2d.mjs'

const dir = process.argv[2] || 'output/build'
const tierArg = (process.argv[3] || process.env.BUILD_TIER || 'full').toLowerCase()
const tier = tierArg === 'demo' ? 'demo' : 'full'

mkdirSync(dir, { recursive: true })
mkdirSync(join(dir, 'assets'), { recursive: true })
verify(city)

const hash = b => createHash('sha256').update(b).digest('hex')
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}

const source = model()
const macroGlb = Buffer.from(await new GLTFExporter().parseAsync(source, { binary: true }))

const sprites = Object.fromEntries(SPRITE_NAMES.map(name => [
  name, 'data:image/png;base64,' + read('src/sprites/atlas_' + name + '.png').toString('base64')
]))

const { outputFiles } = await build({
  define: {
    SPRITE_ATLASES: JSON.stringify(sprites),
    BUILD_TIER: JSON.stringify(tier)
  },
  entryPoints: ['src/main.mjs'],
  bundle: true,
  write: false,
  minify: true,
  format: 'iife',
  legalComments: 'inline',
  target: 'es2022'
})

const html = read('src/page.html', 'utf8')
  .replace('/*style*/', () => read('src/style.css', 'utf8'))
  .replace('/*app*/', () => outputFiles[0].text.replaceAll('</script', '<\\/script'))
  .replace('<!--license-->', () => '<!--' + read('node_modules/three/LICENSE', 'utf8') + '-->')

const pjDir = 'output/sdd/SZ-03/SZ-03-03/interlock-3d/pingjiang-roam-v1'
const pjGlbPath = join(pjDir, 'pingjiang-roam-base.glb')
const pjNavPath = join(pjDir, 'navgrid.json')
const pjActPath = join(pjDir, 'actors_roam.json')
if (!existsSync(pjGlbPath) || !existsSync(pjNavPath) || !existsSync(pjActPath)) {
  throw Error('缺少平江 1:1 归档源资产: ' + pjDir)
}

copyFileSync(pjGlbPath, join(dir, 'assets/pingjiang.glb'))
copyFileSync(pjNavPath, join(dir, 'assets/pingjiang-nav.json'))
copyFileSync(pjActPath, join(dir, 'assets/pingjiang-actors.json'))
write(join(dir, 'assets/suzhou-macro.glb'), macroGlb)
write(join(dir, 'index.html'), html)

if (!process.argv[2]) {
  const pjGlbGz = gzipSync(new Uint8Array(read(pjGlbPath)), { level: 6, mtime: 0 })
  const localBoot = {
    glbGzipBase64: Buffer.from(pjGlbGz).toString('base64'),
    nav: JSON.parse(read(pjNavPath, 'utf8')),
    actors: JSON.parse(read(pjActPath, 'utf8'))
  }
  const localFallbackJs = 'window.__PINGJIANG_BOOT_DATA__=' + JSON.stringify(localBoot) + ';\n'
  write('index.html', html)
  write('pingjiang-north.js', localFallbackJs)
}

const pjGlbBytes = read(pjGlbPath)
const report = {
  project: 'alley-of-a-hundred-tales',
  tier,
  city: city.id,
  hashes: {
    html: hash(Buffer.from(html)),
    pingjiangGlb: hash(pjGlbBytes),
    macroGlb: hash(macroGlb)
  },
  bytes: {
    html: Buffer.byteLength(html),
    pingjiangGlb: pjGlbBytes.byteLength,
    macroGlb: macroGlb.byteLength
  }
}
write(join(dir, 'report.json'), JSON.stringify(report, null, 2) + '\n')
console.log(report)
