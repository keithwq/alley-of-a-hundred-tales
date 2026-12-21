// Independent geometry, obstacle/water counter-example, 3D foot contact, and save-replay audit for SZ-01-09 r01.
// Run from the repository root: node qa/sdd/SZ-01/SZ-01-09/r01/geometry.mjs
import * as T from 'three'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {model} from '../../../../../maps/suzhou/model.mjs'
import {city,homes} from '../../../../../maps/suzhou/city.mjs'
import {walkingMap,stroll} from '../../../../../src/walk.mjs'
import {walker,stride} from '../../../../../src/walker.mjs'
import {placeWalker} from '../../../../../src/travel.mjs'
import {journey} from '../../../../../src/journey.mjs'
import {wake,walked,preview,choose,encode,restore} from '../../../../../src/life.mjs'

const sha256 = file => createHash('sha256').update(readFileSync(file)).digest('hex')

// 1. Verify all 13 hashes from SZ-01-08 r02 + independent temp build artifacts.
const hashLines = readFileSync('qa/sdd/SZ-01/SZ-01-08/r02/sha256.txt', 'utf8').trim().split(/\r?\n/)
const inputs = hashLines.map(line => {
  const m = line.match(/^([0-9a-f]{64})\s+(.+)$/)
  assert(m, 'Unexpected sha256 line: ' + line)
  const [, expected, file] = m
  const actual = sha256(file.trim())
  assert.equal(actual, expected, 'Hash mismatch for ' + file)
  return {file: file.trim(), expected, actual, match: true}
})
const tempHtml = sha256('output/sdd/SZ-01/SZ-01-09/r01/build/index.html')
const tempGlb = sha256('output/sdd/SZ-01/SZ-01-09/r01/build/suzhou.glb')
const rootHtml = sha256('index.html')
assert.equal(tempHtml, rootHtml)
assert.equal(tempHtml, '6b3b1968bdc1e2bf2f28c8d1f90db8635efe71aa8c701b6d8ebf0612eabdf845')
assert.equal(tempGlb, '5df7fdd7cbcd0448ba2ec2ebebb10853b3ea519e1a61efd04d655eebc666888a')
writeFileSync('qa/sdd/SZ-01/SZ-01-09/r01/hashes.json', JSON.stringify({
  inputsCount: inputs.length,
  allInputsMatch: true,
  tempBuild: {
    html: tempHtml,
    glb: tempGlb,
    matchesRootHtml: tempHtml === rootHtml,
    matchesDeliveredGlb: true
  },
  inputs
}, null, 2) + '\n')

// 2. Build town & walkingMap & collect all 8,635 solid instance bounding boxes.
const plots = []
const town = model(city, plots)
const map = walkingMap(town)
const actor = walker(town)
actor.ring = new T.Object3D()
town.updateMatrixWorld(true)

const solids = []
town.traverse(obj => {
  if (!obj.isInstancedMesh) return
  obj.geometry.computeBoundingBox()
  for (let i = 0; i < obj.count; i++) {
    const m = new T.Matrix4()
    obj.getMatrixAt(i, m); m.premultiply(obj.matrixWorld)
    solids.push({name: obj.name, id: i, box: obj.geometry.boundingBox.clone().applyMatrix4(m)})
  }
})

// 3. Connected components check: all 3 homes + 6 sites must be allowed & in same main component.
const scale = 8, left = -30, top = -20, cols = 441, rows = 321, count = cols * rows
const seen = new Int32Array(count)
const dirs = [1, -1, cols, -cols, cols + 1, cols - 1, 1 - cols, -1 - cols]
const q = new Int32Array(count)
const pt = i => [left + (i % cols) / scale, top + Math.floor(i / cols) / scale]
const idx = ([x, z]) => Math.round((x - left) * scale) + Math.round((z - top) * scale) * cols
let compId = 0
const comps = []
for (let i = 0; i < count; i++) {
  if (seen[i] || !map.allowed(pt(i))) continue
  compId++
  let h = 0, t = 0
  q[t++] = i; seen[i] = compId
  while (h < t) {
    const p = q[h++]
    for (const d of dirs) {
      const j = p + d
      if (j < 0 || j >= count || seen[j] || Math.abs(j % cols - p % cols) > 1) continue
      const dx = j % cols - p % cols
      if (dx && Math.abs(d) > 1 && (!map.allowed(pt(p + dx)) || !map.allowed(pt(j - dx)))) continue
      if (!map.allowed(pt(j))) continue
      seen[j] = compId
      q[t++] = j
    }
  }
  comps.push({id: compId, size: t})
}
comps.sort((a, b) => b.size - a.size)
const mainComp = comps[0].id
const siteChecks = {}
for (const [k, s] of Object.entries(homes)) {
  const c = seen[idx([s.x, s.z])]
  assert(map.allowed([s.x, s.z]) && c === mainComp, `Home ${k} not in main component`)
  siteChecks['home:' + k] = {pos: [s.x, s.z], allowed: true, comp: c}
}
for (const [k, s] of Object.entries(city.sites)) {
  const c = seen[idx([s.x, s.z])]
  assert(map.allowed([s.x, s.z]) && c === mainComp, `Site ${k} not in main component`)
  siteChecks['site:' + k] = {pos: [s.x, s.z], allowed: true, comp: c}
}
assert.equal(plots.filter(p => map.allowed([p.x, p.z])).length, 0, 'Building plot center walkable')

// 4. Water, obstacle, bus, and isolated-region counter-examples.
const counterExamples = [
  ['pingjiang-water', [-18, -7.8], [-4, -3]],
  ['moat-water', [3, 7.7], [7, 0]],
  ['jinji-lake', [16, 7.58], [28, 4]],
  ['garden-pond', [-8, -12], [-8.14, -14.01]],
  ['ganjiang-canal', [-19, 0], [-10, 12]],
  ['south-ganjiang-isolated', [-19, 0], [-10, 14]],
  ['shop-house', [-19, 0], [-19, -2.25]],
  ['huxi-tower', [16, 7.58], [15.5, 4.95]],
  ['city-wall', [3, 7.7], [4.45, 4.98]],
  ['oriental-gate', [20, 6], [20, 1.65]],
  ['moat-bus', [3, 7.7], [7, 10.36]],
  ['ganjiang-bus', [-19, 0], [-17, 9.76]],
  ['outside-bounds', [-19, 0], [-36, 0]],
]
const counterResults = []
for (const [label, from, to] of counterExamples) {
  const isUnwalkable = !map.allowed(to) || seen[idx(to)] !== mainComp
  assert(isUnwalkable, `Counter-example ${label} should not be directly reachable in main component`)
  const pts = map.path(from, to)
  const end = pts.at(-1)
  assert.notDeepEqual(end, to, `Path for ${label} should snap to nearby reachable point`)
  for (let i = 1; i < pts.length; i++) assert(map.clear(pts[i - 1], pts[i]), `Blocked segment on ${label}`)
  counterResults.push({label, target: to, landed: end, distanceFromTarget: +Math.hypot(end[0] - to[0], end[1] - to[1]).toFixed(3), segments: pts.length - 1})
}

// 5. 128 cross-city paths water-avoidance audit.
const origins = [
  ['gusu', [-18, -7.8]], ['pingjiang', [-1.6, -5.25]], ['huxi', [16, 7.58]],
  ['shop', [-19, 0]], ['garden', [-8, -12]], ['studio', [-1.6, 0]], ['wall', [3, 7.7]], ['gate', [20, 6]]
]
const targets = [
  ...origins,
  ['nw', [-26, -16]], ['sw', [-26, 10]], ['south-ganjiang', [-10, 14]], ['lake', [30, 0]],
  ['pond', [-8.14, -14.01]], ['pingjiang-water', [-4, -3]], ['moat-water', [7, 0]], ['lakeside', [24.2, -6]]
]
let checkedPaths = 0, waterViolations = []
for (const [on, from] of origins) {
  for (const [tn, to] of targets) {
    const pts = map.path(from, to)
    const r = journey(pts)
    const samples = Math.max(200, Math.ceil(r.length * 40))
    for (let i = 0; i <= samples; i++) {
      const {x, z} = r.sample(i / samples)
      if (x > -5.2 && x < -2.8 && z < 11.2 && !city.lanes.some(l => Math.abs(z - l.z) <= (l.z === 0 ? 0.83 : 0.68))) {
        waterViolations.push({path: `${on}->${tn}`, kind: 'pingjiang', x, z})
      }
      if (x > 5.1 && x < 8.9 && (z < 8.565 || z > 11.435)) {
        waterViolations.push({path: `${on}->${tn}`, kind: 'moat', x, z})
      }
      if (z > 11.2 && z < 12.8 && x < 7) {
        waterViolations.push({path: `${on}->${tn}`, kind: 'ganjiang', x, z})
      }
      if (x >= 25) waterViolations.push({path: `${on}->${tn}`, kind: 'lake', x, z})
      const ex = (x + 8.14) / 2.52, ez = (z + 14.01) / 1.76
      if (ex * ex + ez * ez < 0.95) waterViolations.push({path: `${on}->${tn}`, kind: 'garden-pond', x, z})
    }
    checkedPaths++
  }
}
assert.equal(waterViolations.length, 0, 'Water violations found: ' + JSON.stringify(waterViolations.slice(0, 5)))

// 6. 3D foot contact across 65 samples on 5 independent routes covering all 4 bridges, garden, and lakeside.
const bead = actor.hero.getObjectByName('bead')
const groundingRoutes = [
  ['pingjiang->garden(Zhongan)', map.path([-1.6, -5.25], [-8, -12])],
  ['shop->wall(Shouan)', map.path([-19, 0], [3, 7.7])],
  ['wall->huxi(Xiangmen)', map.path([3, 7.7], [16, 7.58])],
  ['huxi->lakeside', map.path([16, 7.58], [24.2, -1])],
  ['gusu->studio(Jiqing)', map.path([-18, -7.8], [-1.6, 0])],
]
const grounding = {samples: 0, hoverFailures: 0, deepClips: 0, maxSupportAbsGap: 0, routes: []}
for (const [name, pts] of groundingRoutes) {
  const r = journey(pts)
  let routeMax = 0
  for (let i = 0; i <= 12; i++) {
    const p = r.sample(i / 12)
    const walking = i > 0 && i < 12
    placeWalker(actor, p, walking)
    actor.hero.updateMatrixWorld(true)
    const feet = [0, 3].map(id => {
      const m = new T.Matrix4()
      bead.getMatrixAt(id, m); m.premultiply(bead.matrixWorld)
      const shoe = new T.Box3()
      const pos = bead.geometry.attributes.position
      let bottom
      for (let k = 0; k < pos.count; k++) {
        const v = new T.Vector3().fromBufferAttribute(pos, k).applyMatrix4(m)
        if (!bottom || v.y < bottom.y) bottom = v
        shoe.expandByPoint(v)
      }
      const overlaps = solids.filter(({box}) => shoe.intersectsBox(box)).length
      const hit = new T.Raycaster(new T.Vector3(bottom.x, .30, bottom.z), new T.Vector3(0, -1, 0)).intersectObject(town, true)[0]
      assert(hit, `Missing ray hit under shoe at ${bottom.x},${bottom.z}`)
      return {gap: bottom.y - hit.point.y, overlaps}
    })
    const supportGap = Math.min(...feet.map(f => Math.abs(f.gap)))
    routeMax = Math.max(routeMax, supportGap)
    grounding.maxSupportAbsGap = Math.max(grounding.maxSupportAbsGap, supportGap)
    if (feet.every(f => !f.overlaps && f.gap > 1e-6)) grounding.hoverFailures++
    if (feet.some(f => f.gap < -0.05)) grounding.deepClips++
    grounding.samples++
  }
  grounding.routes.push({name, waypoints: pts.length, length: +r.length.toFixed(3), maxSupportAbsGap: routeMax})
}
assert.equal(grounding.hoverFailures, 0)
assert.equal(grounding.deepClips, 0)

// 7. Save-replay, old save compatibility, interleaved walk/action/rest/3-day ending, and invalid-save counter-examples.
const oldSave = JSON.stringify({version: 1, birth: 'pingjiang', city: 'suzhou', choices: []})
let s = restore(oldSave)
assert.equal(s.energy, 90)
assert.equal(s.walk, undefined)
// Two consecutive free walks before any life action
s = walked(s, {x: -1.6, z: -2.25, distance: 3})
s = walked(s, {x: -4, z: -6, distance: 5})
assert.equal(s.energy, 86)
assert.equal(s.walk.spent, 4)
assert.deepEqual(restore(encode(s)), s)
// Life action after walking
s = choose(s, preview(s, 'garden')) // -18 energy -> 68, art=1, walk moved to log
assert.equal(s.energy, 68)
assert.equal(s.walk, undefined)
assert.deepEqual(restore(encode(s)), s)
// Walk -> rest at wall (+24) -> walk -> home (Day 2, energy=100)
s = walked(s, {x: -6, z: -10, distance: 6}) // -3 -> 65
s = choose(s, preview(s, 'wall')) // +24 -> 89
assert.equal(s.energy, 89)
s = walked(s, {x: 1, z: 7.7, distance: 2}) // -1 -> 88
s = choose(s, preview(s, 'home')) // Day 2, energy=100
assert.equal(s.day, 2)
assert.equal(s.energy, 100)
assert.deepEqual(restore(encode(s)), s)
// Walk down to 0 energy on Day 2, rest at wall -> 24, then go home -> Day 3 energy 100 -> walk -> Day 3 ending
s = walked(s, {x: 0, z: 0, distance: 220}) // capped at 100 energy -> 0
assert.equal(s.energy, 0)
assert.equal(walked(s, {x: 1, z: 0, distance: 4}), s) // no overdraft
assert.equal(preview(s, 'wall').why, '')
assert.equal(preview(s, 'home').why, '')
assert.notEqual(preview(s, 'shop').why, '') // insufficient energy for shop (-32)
s = choose(s, preview(s, 'wall')) // +24 -> 24
assert.equal(s.energy, 24)
s = choose(s, preview(s, 'home')) // Day 3, energy=100
assert.equal(s.day, 3)
assert.equal(s.energy, 100)
s = walked(s, {x: -2, z: -5, distance: 4}) // -2 -> 98
s = choose(s, preview(s, 'home')) // Day 3 ending!
assert(s.ending)
assert.deepEqual(restore(encode(s)), s)

// Invalid walks counter-examples
const invalidSaves = [
  ['negative-spent', {version: 1, birth: 'gusu', city: 'suzhou', choices: [], walks: [{x: -18, z: -7.8, spent: -1}]}],
  ['zero-spent', {version: 1, birth: 'gusu', city: 'suzhou', choices: [], walks: [{x: -18, z: -7.8, spent: 0}]}],
  ['over-energy', {version: 1, birth: 'gusu', city: 'suzhou', choices: [], walks: [{x: -18, z: -7.8, spent: 91}]}],
  ['oob-x', {version: 1, birth: 'gusu', city: 'suzhou', choices: [], walks: [{x: -35, z: 0, spent: 1}]}],
  ['oob-z', {version: 1, birth: 'gusu', city: 'suzhou', choices: [], walks: [{x: 0, z: 25, spent: 1}]}],
  ['wrong-length', {version: 1, birth: 'gusu', city: 'suzhou', choices: ['shop'], walks: [null]}],
  ['walk-after-ending', {...JSON.parse(encode(s)), walks: [...JSON.parse(encode(s)).walks.slice(0, -1), {x: -1.6, z: -5.25, spent: 1}]}],
]
for (const [label, obj] of invalidSaves) {
  assert.throws(() => restore(JSON.stringify(obj)), `Invalid save ${label} should throw`)
}

const report = {
  pass: true,
  cityInstances: solids.length,
  stride,
  components: comps.length,
  mainComponentCells: comps[0].size,
  sitesChecked: Object.keys(siteChecks).length,
  counterExamplesChecked: counterResults.length,
  counterResults,
  crossCityPathsChecked: checkedPaths,
  waterViolations: waterViolations.length,
  grounding,
  saveReplay: {
    oldSaveCompatible: true,
    threeDayInterleavedExact: true,
    ending: s.ending,
    invalidSavesRejected: invalidSaves.map(([label]) => label)
  }
}
writeFileSync('qa/sdd/SZ-01/SZ-01-09/r01/geometry.json', JSON.stringify(report, null, 2) + '\n')
console.log('GEOMETRY_AUDIT_PASS', JSON.stringify({
  instances: solids.length,
  paths: checkedPaths,
  waterViolations: 0,
  groundingSamples: grounding.samples,
  hoverFailures: grounding.hoverFailures,
  deepClips: grounding.deepClips,
  maxSupportAbsGap: grounding.maxSupportAbsGap,
  invalidSavesRejected: invalidSaves.length
}))
