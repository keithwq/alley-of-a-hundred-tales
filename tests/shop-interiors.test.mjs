import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { buildShopInterior, smoothClayGeo } from '../src/shop-interiors.mjs'

function makeDummyTexBank() {
  const names = ['hero_18', 'hero_18_stepA', 'hero_18_stepB', 'shopkeeper', 'hanfu_girl', 'tea_tourist', 'suzhou_uncle', 'boatman']
  return Object.fromEntries(names.map(n => [n, new THREE.Texture()]))
}

test('SHOP-INT-1 smoothClayGeo 焊接顶点并生成有效索引与平滑法线', () => {
  const raw = new THREE.BoxGeometry(1, 1, 1)
  const smooth = smoothClayGeo(raw)
  assert.ok(smooth.index, '必须生成索引缓冲区')
  assert.equal(smooth.getAttribute('uv'), undefined, '应剥离 uv 属性以便按空间位置焊接')
  const pos = smooth.getAttribute('position')
  const norm = smooth.getAttribute('normal')
  assert.ok(pos && norm)
  assert.equal(pos.count, 8, '立方体焊接后应合并为 8 个角顶点')
  assert.ok(norm.array.every(Number.isFinite))
})

test('SHOP-INT-2 三间独立 3D 黏土室内满足几何完整性、面数预算与可行走寻路', () => {
  const texBank = makeDummyTexBank()
  const obstacleProbes = {
    panfried: [[0, -1.55], [-2.15, 0.75], [2.15, 0.75]],
    sweetsoup: [[0, -1.65], [2.05, -0.35], [1.95, 1.08]],
    suzhoufan: [[-0.2, -0.75], [2.25, -0.85], [-2.75, -0.4]]
  }

  for (const shopId of ['panfried', 'sweetsoup', 'suzhoufan']) {
    const room = buildShopInterior(shopId, { texBank, shadowTex: null, fanCanvas: null })
    assert.equal(room.id, shopId)
    assert.ok(room.scene.isScene)
    assert.ok(room.heroActor)
    assert.ok(room.npcs.length >= 1)
    assert.ok(room.hotspots.length >= 2)
    assert.ok(room.clickableMeshes.length >= 1)

    const stats = room.stats()
    assert.ok(stats.triangles > 1500 && stats.triangles < 35000, `${shopId} 三角面超标: ${stats.triangles}`)

    let meshCount = 0
    room.scene.traverse(obj => {
      if (!obj.isMesh) return
      meshCount++
      const g = obj.geometry
      assert.ok(g.index, `${shopId} mesh "${obj.name}" 缺少索引`)
      const pos = g.getAttribute('position')
      const norm = g.getAttribute('normal')
      assert.ok(pos && norm, `${shopId} mesh "${obj.name}" 缺少 position/normal`)
      assert.ok(pos.array.every(Number.isFinite), `${shopId} mesh "${obj.name}" position 含非有限值`)
      assert.ok(norm.array.every(Number.isFinite), `${shopId} mesh "${obj.name}" normal 含非有限值`)
    })
    assert.equal(stats.meshes, meshCount)

    assert.equal(room.isWalkable(room.spawn.x, room.spawn.z), true, `${shopId} spawn 不可走`)
    for (const hs of room.hotspots) {
      assert.equal(room.isWalkable(hs.x, hs.z), true, `${shopId} hotspot ${hs.id} 不可走`)
      const path = room.findPath(room.spawn.x, room.spawn.z, hs.x, hs.z)
      assert.ok(path && path.length > 0, `${shopId} spawn 到 ${hs.id} 寻路失败`)
      for (const pt of path) {
        assert.equal(room.isWalkable(pt.x, pt.z), true, `${shopId} 路径点穿障: ${JSON.stringify(pt)}`)
      }
    }

    for (const [ox, oz] of obstacleProbes[shopId]) {
      assert.equal(room.isWalkable(ox, oz), false, `${shopId} 家具中心 (${ox}, ${oz}) 不应可行走`)
    }

    room.update(0.016, 1.25, 0.12, 0.44)
  }

  assert.throws(() => buildShopInterior('nonexistent', { texBank }))
})

test('SHOP-INT-3 三店专属动态演出接口：锅盖变色、糖水端碗落座、苏扇展架切换', () => {
  const texBank = makeDummyTexBank()

  const pan = buildShopInterior('panfried', { texBank, shadowTex: null })
  pan.setSkilletState({ lidClosed: true, brownness: 0.72, steamBoost: 1.6, garnish: true })
  pan.update(0.03, 2.0, 0, 0.44)
  pan.setSkilletState({ lidClosed: false, brownness: 1.0, steamBoost: 0.5, garnish: true })
  pan.update(0.03, 2.5, 0, 0.44)

  const soup = buildShopInterior('sweetsoup', { texBank, shadowTex: null })
  assert.ok(soup.npcs.length >= 2, '绿豆汤铺应含掌柜与临窗顾客')
  for (const itemId of ['mung_bean', 'osmanthus_porridge', 'ceramic_yogurt', 'gorgon_soup']) {
    const seat = soup.serveDish(itemId)
    assert.ok(seat && Number.isFinite(seat.x) && Number.isFinite(seat.z))
    assert.equal(soup.isWalkable(seat.x, seat.z), true, `甜品落座点不可站立: ${itemId}`)
    soup.update(0.03, 3.0, 0, 0.44)
  }

  const fan = buildShopInterior('suzhoufan', { texBank, shadowTex: null })
  fan.setDisplayFanCanvas(null)
  fan.update(0.03, 1.5, 0, 0.44)
})
