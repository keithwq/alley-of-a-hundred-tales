import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { spriteSlice, walkFrame, wrapPi, SPRITE_NAMES } from '../src/hd2d.mjs'
import { clayKit } from '../clay/kit.mjs'
import { clayCity, PINGJIANG_PAL } from '../maps/suzhou/clay-city.mjs'
import { readFileSync } from 'node:fs'

test('HD2D-1 5 视角切面与 8 向镜像计算正确覆盖 360° 含跨越 ±π 边界', () => {
  const rad = d => d * Math.PI / 180
  // 正面 (0°) 与背面 (180°) 不镜像
  assert.deepEqual(spriteSlice(0, rad(0)), { col: 0, mirror: false, repeatX: 0.2, offsetX: 0 })
  assert.deepEqual(spriteSlice(0, rad(180)), { col: 4, mirror: false, repeatX: 0.2, offsetX: 0.8 })
  assert.deepEqual(spriteSlice(0, rad(-180)), { col: 4, mirror: false, repeatX: 0.2, offsetX: 0.8 })

  // 右前 / 左前 (45° vs -45°)：同为 col=1，rel>0 水平镜像
  const r45 = spriteSlice(0, rad(45))
  const l45 = spriteSlice(0, rad(-45))
  assert.equal(r45.col, 1)
  assert.equal(r45.mirror, true)
  assert.equal(r45.repeatX, -0.2)
  assert(Math.abs(r45.offsetX - 0.4) < 1e-9)
  assert.equal(l45.col, 1)
  assert.equal(l45.mirror, false)
  assert.equal(l45.repeatX, 0.2)
  assert(Math.abs(l45.offsetX - 0.2) < 1e-9)

  // 正侧 (90° vs -90°) 与后侧 (135° vs -135°)
  assert.equal(spriteSlice(0, rad(90)).col, 2)
  assert.equal(spriteSlice(0, rad(90)).mirror, true)
  assert.equal(spriteSlice(0, rad(-90)).mirror, false)
  assert.equal(spriteSlice(0, rad(135)).col, 3)
  assert.equal(spriteSlice(0, rad(135)).mirror, true)
  assert.equal(spriteSlice(0, rad(-135)).mirror, false)

  // 跨越 ±π 连续性：面向 170°，相机在 -170°（相对角 +20° -> 正面 col=0）
  assert.equal(spriteSlice(rad(170), rad(-170)).col, 0)
  assert(Math.abs(wrapPi(rad(370)) - rad(10)) < 1e-9)
})

test('HD2D-2 四帧步态 [0, 1, 0, 2] 按路程循环，静止回 0 帧，8 张图集入仓完整', () => {
  assert.equal(walkFrame(0.5, false, 0.32), 0)
  assert.deepEqual(
    [0.05, 0.35, 0.70, 1.00, 1.35].map(d => walkFrame(d, true, 0.32)),
    [0, 1, 0, 2, 0]
  )
  assert.equal(SPRITE_NAMES.length, 8)
  for (const name of SPRITE_NAMES) {
    const buf = readFileSync('src/sprites/atlas_' + name + '.png')
    // 校验 PNG 文件头与有效体量
    assert.deepEqual([...buf.subarray(0, 4)], [0x89, 0x50, 0x4e, 0x47])
    assert(buf.byteLength > 100000, '精灵图集异常偏小: ' + name)
  }
})

test('HD2D-3 大地图平江路带风貌统调严禁红橙瓦/鲜绿瓦/条纹棚且保留 InstancedMesh 与通行净宽', () => {
  const kit = clayKit()
  const c = clayCity(kit)
  c.ord_house(0, 0, { dir: 270, style: 'pingjiang' })
  c.ord_shop(6, 0, { dir: 270, style: 'pingjiang' })
  c.teahouse(12, 0, { dir: 270, style: 'pingjiang' })
  c.cafe_bookstore(18, 0, { dir: 270, mode: 'cafe', style: 'pingjiang' })
  c.shantang_arch(24, 0, { dir: 0, style: 'pingjiang', openBase: true })
  c.canal_life(30, 0)
  const g = kit.finish('pj-check')

  const forbidden = ['#d99341', '#f07b6c', '#7ebce0', '#219990', '#b8634a', '#c77155', '#ffd369'].map(
    h => new T.Color(h)
  )
  const tmp = new T.Color()
  for (const mesh of g.children) {
    assert(mesh.isInstancedMesh && mesh.geometry.index && mesh.instanceColor)
    for (let i = 0; i < mesh.count; i++) {
      mesh.getColorAt(i, tmp)
      for (const bad of forbidden) {
        const dist = Math.hypot(tmp.r - bad.r, tmp.g - bad.g, tmp.b - bad.b)
        assert(dist > 0.02, `平江路统调模型出现禁用色 ${tmp.getHexString()} ≈ ${bad.getHexString()}`)
      }
    }
  }

  // 验证跨街牌坊 openBase 留出中央 >= 2.6u 净空不阻步行
  const archKit = clayKit()
  clayCity(archKit).shantang_arch(0, 0, { dir: 0, style: 'pingjiang', openBase: true })
  const arch = archKit.finish('pj-arch')
  arch.updateMatrixWorld(true)
  const mat = new T.Matrix4()
  const box = new T.Box3()
  for (const mesh of arch.children) {
    mesh.geometry.computeBoundingBox()
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, mat)
      box.copy(mesh.geometry.boundingBox).applyMatrix4(mat)
      if (box.min.y < 1.8) {
        assert(box.max.x <= -1.3 || box.min.x >= 1.3, '跨街牌坊柱脚侵入平江路步行净空: ' + JSON.stringify(box))
      }
    }
  }
  assert.equal(PINGJIANG_PAL.wall.length, 4)
  assert.equal(PINGJIANG_PAL.roof.length, 4)
})
