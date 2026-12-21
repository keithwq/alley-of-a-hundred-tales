import assert from 'node:assert/strict'
import test from 'node:test'
import { performance } from 'node:perf_hooks'
import { city, homes } from '../maps/suzhou/city.mjs'
import { model } from '../maps/suzhou/model.mjs'
import { walkingMap } from '../src/walk.mjs'

function sampleRoadRatio(points, isRoad, step = 0.5) {
  let total = 0
  let onRoadLen = 0
  for (let i = 1; i < points.length; i++) {
    const [x0, z0] = points[i - 1]
    const [x1, z1] = points[i]
    const segLen = Math.hypot(x1 - x0, z1 - z0)
    if (segLen === 0) continue
    const n = Math.max(1, Math.ceil(segLen / step))
    const slice = segLen / n
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n
      const x = x0 + (x1 - x0) * t
      const z = z0 + (z1 - z0) * t
      total += slice
      if (isRoad([x, z])) onRoadLen += slice
    }
  }
  return total > 0 ? onRoadLen / total : 0
}

test('walkingMap tracks Suzhou paved roads, reopens Pingjiang bridges, and keeps site paths on roads', () => {
  const town = model()
  const map = walkingMap(town)
  const coord = id => {
    const entry = homes[id] ?? city.sites[id]
    assert.ok(entry, `missing coord for ${id}`)
    return [entry.x, entry.z]
  }

  assert.equal(typeof map.onRoad, 'function', 'walkingMap must expose onRoad(point)')

  // Key sites & paved roads should register as onRoad
  assert.equal(map.onRoad(coord('gusu')), true, 'gusu should be on road')
  assert.equal(map.onRoad(coord('shop')), true, 'shop should be on road')
  assert.equal(map.onRoad(coord('studio')), true, 'studio should be on road')
  assert.equal(map.onRoad(coord('gate')), true, 'gate should be on road')

  // Off-road lawn / park points must NOT register as onRoad
  assert.equal(map.onRoad([-18, 20]), false, 'park lawn [-18, 20] should be off road')
  assert.equal(map.onRoad([50, -30]), false, 'lawn/green [50, -30] should be off road')

  // Narrow Pingjiang bridges (众安桥 z=-40, 积庆桥 z=-22, 寿安桥 z=-4) must be allowed & onRoad
  assert.equal(map.allowed([22, -40]), true, '众安桥 centerline [22, -40] should be allowed')
  assert.equal(map.onRoad([22, -40]), true, '众安桥 centerline [22, -40] should be onRoad')
  assert.equal(map.allowed([22, -22]), true, '积庆桥 centerline [22, -22] should be allowed')
  assert.equal(map.onRoad([22, -22]), true, '积庆桥 centerline [22, -22] should be onRoad')
  assert.equal(map.allowed([22, -4]), true, '寿安桥 centerline [22, -4] should be allowed')
  assert.equal(map.onRoad([22, -4]), true, '寿安桥 centerline [22, -4] should be onRoad')

  const checks = [
    ['gusu', 'shop', 0.95],
    ['gusu', 'studio', 0.95],
    ['pingjiang', 'garden', 0.95],
    ['huxi', 'gate', 0.95],
    ['shop', 'gate', 0.95],
    ['studio', 'wall', 0.88]
  ]

  for (const [fromId, toId, minRatio] of checks) {
    const t0 = performance.now()
    const pts = map.path(coord(fromId), coord(toId))
    const elapsed = performance.now() - t0
    assert.ok(pts.length >= 2, `${fromId}->${toId} must produce a polyline`)
    const ratio = sampleRoadRatio(pts, map.onRoad)
    assert.ok(
      ratio >= minRatio,
      `${fromId}->${toId} road ratio ${ratio.toFixed(3)} < ${minRatio}`
    )
    assert.ok(elapsed < 80, `${fromId}->${toId} took ${elapsed.toFixed(1)}ms >= 80ms`)
  }

  // Starting off-road should step onto a road and stay largely on road afterward
  const offPts = map.path([-18, 20], coord('studio'))
  const offRatio = sampleRoadRatio(offPts, map.onRoad)
  assert.ok(
    offRatio >= 0.70,
    `off-road [-18,20]->studio road ratio ${offRatio.toFixed(3)} < 0.70`
  )
})
