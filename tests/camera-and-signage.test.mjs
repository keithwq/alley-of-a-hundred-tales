import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { createCameraRig } from '../src/camera-rig.mjs'
import { mountStreetSignage } from '../src/street-signage.mjs'

test('camera-rig pulls in ahead of both front-facing walls and backface overhangs', () => {
  const cam = new THREE.PerspectiveCamera(38, 16 / 9, 0.18, 220)
  const rig = createCameraRig(cam)
  const target = new THREE.Vector3(0, 0.8, 0)

  const wallFront = new THREE.Mesh(new THREE.BoxGeometry(6, 4, 0.3), new THREE.MeshBasicMaterial())
  wallFront.position.set(0, 1.8, 2.0)
  wallFront.updateMatrixWorld()

  const r1 = rig.apply(target, 0, 0.18, 4.2, 0.016, [wallFront], true)
  assert.equal(r1.occluded, true)
  assert.ok(cam.position.z < 1.86, `expected camera in front of wall z=1.85, got ${cam.position.z}`)

  const overhang = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ side: THREE.FrontSide }))
  overhang.rotation.x = -Math.PI * 0.5
  overhang.position.set(0, 1.45, 0)
  overhang.updateMatrixWorld()

  const r2 = rig.apply(target, 0, 0.45, 4.5, 0.016, [overhang], true)
  assert.equal(r2.occluded, true)
  assert.ok(cam.position.y < 1.45, `expected camera below single-sided roof eave y=1.45, got ${cam.position.y}`)

  const r3 = rig.apply(target, 0, 0.22, 4.15, 1.2, [], false)
  assert.ok(r3.renderDist > 3.9, 'expected smooth spring-back when unobstructed')
})

test('street-signage mounts 9 clickable 3D wooden plaques with noOcclude and bilingual sync', () => {
  const pjScene = new THREE.Scene()
  const pjPortalMeshes = []
  const ACTORS = {
    shopkeepers: [
      { id: 'shop_E6', x: 2.6, y: 0.1, z: 0.68, facingYaw: -1.4258 },
      { id: 'shop_E2', x: -0.72, y: 0.1, z: -21.27, facingYaw: -1.4258 },
      { id: 'shop_W2a', x: -4.67, y: 0.1, z: -18.52, facingYaw: 1.7158 },
      { id: 'shop_W3', x: -3.93, y: 0.1, z: -10.8, facingYaw: 1.7158 },
      { id: 'shop_QL', x: 11.87, y: 0.08, z: 20.58, facingYaw: 0.145 }
    ],
    landmarks: [
      { id: 'e5_court', xyz: [1.58, 0.1, -4.78] },
      { id: 'w5_tea', xyz: [-0.25, 0.09, 0.04] },
      { id: 'qilin', xyz: [1.4, 0.76, 18.24] },
      { id: 'plaza', xyz: [10.68, 0.08, 22.95] }
    ]
  }
  const sig = mountStreetSignage({ pjScene, ACTORS, pjPortalMeshes })
  assert.equal(sig.entries.length, 9)
  assert.ok(pjPortalMeshes.length >= 18)
  assert.ok(pjPortalMeshes.every(m => m.isMesh && m.userData.noOcclude && m.userData.portalId))
  sig.syncSignageLang('en')
  sig.syncSignageLang('zh')
})
