import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { HD2DClayActor } from './hd2d.mjs'
import { WEST_SPACE_LIST, isSpaceAccessible } from './drama-engine.mjs'
import { makePlaqueMesh, makeLantern } from './shop-interiors.mjs'
import { mountStreetSignage } from './street-signage.mjs'

export async function buildPingjiangStreetStage({
  pjData,
  navPJ,
  texBank,
  shadowTex,
  envTex,
  initialState
}) {
  const ACTORS = pjData.actors
  const pjScene = new THREE.Scene()
  pjScene.background = new THREE.Color(0xdfebf2)
  pjScene.fog = new THREE.Fog(0xe4ecf0, 44, 106)
  pjScene.environment = envTex
  pjScene.environmentIntensity = 0.24

  const pjHemi = new THREE.HemisphereLight(0xfffcf5, 0xc7bdb0, 0.66)
  pjScene.add(pjHemi)
  const pjSun = new THREE.DirectionalLight(0xfff1d8, 2.15)
  pjSun.castShadow = true
  pjSun.shadow.mapSize.set(2048, 2048)
  const sb = 24
  Object.assign(pjSun.shadow.camera, { near: 6, far: 115, left: -sb, right: sb, top: sb, bottom: -sb })
  pjSun.shadow.bias = -0.00045
  pjSun.shadow.normalBias = 0.025
  pjScene.add(pjSun, pjSun.target)

  const gltf = await new Promise((res, rej) => new GLTFLoader().parse(pjData.glbBuffer, '', res, rej))
  const pjClickable = []
  gltf.scene.traverse(obj => {
    if (!obj.isMesh) return
    if (obj.name.includes('Clay') || obj.material?.name === 'clay_vcol') {
      obj.castShadow = true
      obj.receiveShadow = true
      pjClickable.push(obj)
    } else if (obj.name.includes('Water')) {
      obj.receiveShadow = true
    }
  })
  pjScene.add(gltf.scene)

  const streetLanterns = []
  const streetNightLights = []
  const streetReflMat = new THREE.MeshBasicMaterial({ color: 0xffa64d, transparent: true, opacity: 0 })
  for (const vPos of [48, 41, 34, 27, 20, 14, 8, -4, -18, -32, -44]) {
    const w = navPJ.uvToWorld(-2.15, vPos)
    const gy = navPJ.sampleNavY(0, vPos)
    const lan = makeLantern(0xc83e2b, 0xe8b956, 0xa82814, 0.25)
    lan.scale.setScalar(0.78)
    lan.position.set(w.x, gy + 2.42, w.z)
    pjScene.add(lan)
    streetLanterns.push(lan)
    const refl = new THREE.Mesh(new THREE.CircleGeometry(0.64, 16), streetReflMat)
    refl.rotation.x = -Math.PI * 0.5
    refl.scale.set(0.85, 1.55, 1)
    const rw = navPJ.uvToWorld(-0.75, vPos)
    refl.position.set(rw.x, gy + 0.014, rw.z)
    pjScene.add(refl)
  }
  for (const vPos of [40, 26, 12, -4, -20, -36]) {
    const w = navPJ.uvToWorld(-1.0, vPos)
    const pt = new THREE.PointLight(0xff9c52, 0, 17, 1.35)
    pt.position.set(w.x, 2.45, w.z)
    pjScene.add(pt)
    streetNightLights.push(pt)
  }

  const w1Actor = ACTORS.shopkeepers.find(a => a.id === 'shop_W1')
  const streetLeasePlaque = makePlaqueMesh('吉铺招租', '临河旺铺', '#2c221d', '#e8b956', { width: 1.94, height: 0.56 })
  const streetLeaseLanterns = new THREE.Group()
  streetLeaseLanterns.name = 'street_lease_lanterns'
  streetLeaseLanterns.visible = false
  if (w1Actor) {
    const fx = Math.sin(w1Actor.facingYaw), fz = Math.cos(w1Actor.facingYaw)
    streetLeasePlaque.position.set(w1Actor.x + fx * 0.84, w1Actor.y + 1.90, w1Actor.z + fz * 0.84)
    streetLeasePlaque.rotation.y = w1Actor.facingYaw - 0.28
    pjScene.add(streetLeasePlaque)

    streetLeaseLanterns.position.set(w1Actor.x + fx * 0.88, w1Actor.y + 1.74, w1Actor.z + fz * 0.88)
    streetLeaseLanterns.rotation.y = w1Actor.facingYaw - 0.24
    for (const lx of [-1.18, 1.18]) {
      const wl = makeLantern(0xeb9b2a, 0xfff1c0, 0xd97f14, 1.16)
      wl.scale.setScalar(0.96)
      wl.position.set(lx, 0, 0.10)
      const glow = new THREE.PointLight(0xffb650, 3.35, 14.0, 1.32)
      glow.position.set(lx, -0.08, 0.36)
      streetLeaseLanterns.add(wl, glow)
    }
    const plaqueFill = new THREE.PointLight(0xffe8ba, 1.75, 7.2, 1.35)
    plaqueFill.position.set(0, 0.24, 1.05)
    streetLeaseLanterns.add(plaqueFill)
    pjScene.add(streetLeaseLanterns)
  }

  const teaLm = ACTORS.landmarks.find(l => l.id === 'w5_tea')
  const streetWaterBill = makePlaqueMesh('今日玉蜻蜓', '', '#78221b', '#e8b956', { vertical: true })
  streetWaterBill.scale.setScalar(0.72)
  if (teaLm) {
    streetWaterBill.position.set(teaLm.xyz[0] - 0.85, teaLm.xyz[1] + 0.95, teaLm.xyz[2] + 0.45)
    streetWaterBill.rotation.y = 0.35
    pjScene.add(streetWaterBill)
  }

  const startCell = navPJ.nearestWalkableCell(0.2, 8.8, 10) || navPJ.nearestWalkableCell(ACTORS.heroSpawn.u, ACTORS.heroSpawn.v, 12) || { u: ACTORS.heroSpawn.u, v: ACTORS.heroSpawn.v }

  const pjHero = new HD2DClayActor({
    id: 'hero_pj',
    kind: 'hero_18',
    frameTexs: [texBank.hero_18, texBank.hero_18_stepA, texBank.hero_18_stepB],
    height: 1.08,
    facingYaw: 2.55,
    shadowTex
  })
  pjScene.add(pjHero.group)

  const pjNpcs = []
  const spawnStreetNpc = (spec, kindOverride, h, bobIdx) => {
    const kind = kindOverride || spec.kind || 'tea_tourist'
    const act = new HD2DClayActor({
      id: spec.id,
      kind,
      frameTexs: [texBank[kind] || texBank.tea_tourist],
      height: h,
      facingYaw: spec.facingYaw,
      shadowTex,
      bobPhase: bobIdx
    })
    act.basePos = new THREE.Vector3(spec.x, spec.y, spec.z)
    act.group.position.copy(act.basePos)
    pjScene.add(act.group)
    pjNpcs.push(act)
    return act
  }
  ACTORS.boatmen.forEach((b, i) => spawnStreetNpc(b, 'boatman', 0.98, i * 1.25))
  ACTORS.shopkeepers.forEach((s, i) => spawnStreetNpc(s, 'shopkeeper', 1.04, i * 0.9))
  ACTORS.ambient.forEach((a, i) => spawnStreetNpc(a, a.kind, a.kind === 'suzhou_uncle' ? 1.10 : 1.06, i * 1.7))

  const pjPortals = []
  const pjPortalMeshes = []
  const ringGeo = new THREE.TorusGeometry(0.46, 0.044, 8, 28)
  ringGeo.rotateX(Math.PI * 0.5)
  const padGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.014, 24)

  for (const sp of WEST_SPACE_LIST) {
    let rawU = 0, rawV = 0, matchedSk = null
    if (sp.anchorType === 'actor') {
      const sk = ACTORS.shopkeepers.find(a => a.id === sp.anchorId)
      if (!sk) continue
      const uv = navPJ.worldToUV(sk.x, sk.z)
      rawU = uv.u; rawV = uv.v
      matchedSk = pjNpcs.find(n => n.id === sk.id) || null
    } else {
      const lm = ACTORS.landmarks.find(l => l.id === sp.anchorId)
      if (!lm) continue
      rawU = lm.u; rawV = lm.v
    }
    const cell = navPJ.nearestWalkableCell(rawU, rawV, 14)
    if (!cell) continue
    const w = navPJ.uvToWorld(cell.u, cell.v)
    const col = isSpaceAccessible(sp.id, initialState) ? 0xf2b644 : 0xc47b5a
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.92 }))
    ring.position.set(w.x, cell.y + 0.026, w.z); ring.userData.portalId = sp.id
    const pad = new THREE.Mesh(padGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.18, depthWrite: false }))
    pad.position.set(w.x, cell.y + 0.018, w.z); pad.userData.portalId = sp.id
    pjScene.add(ring, pad); pjPortalMeshes.push(ring, pad)
    if (matchedSk?.mesh) { matchedSk.mesh.userData.portalId = sp.id; pjPortalMeshes.push(matchedSk.mesh) }
    pjPortals.push({ id: sp.id, kind: 'space', space: sp, u: cell.u, v: cell.v, x: w.x, y: cell.y, z: w.z, ring, pad })
  }

  const plazaLm = ACTORS.landmarks.find(l => l.id === 'plaza') || { u: 14.5, v: -48.5 }
  const metroCell = navPJ.nearestWalkableCell(plazaLm.u, plazaLm.v, 14)
  if (metroCell) {
    const mw = navPJ.uvToWorld(metroCell.u, metroCell.v)
    const mRing = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x4ea8ad, transparent: true, opacity: 0.95 }))
    mRing.position.set(mw.x, metroCell.y + 0.028, mw.z); mRing.userData.portalId = 'metro_east'
    const mPad = new THREE.Mesh(padGeo, new THREE.MeshBasicMaterial({ color: 0x4ea8ad, transparent: true, opacity: 0.20, depthWrite: false }))
    mPad.position.set(mw.x, metroCell.y + 0.019, mw.z); mPad.userData.portalId = 'metro_east'
    pjScene.add(mRing, mPad); pjPortalMeshes.push(mRing, mPad)
    pjPortals.push({ id: 'metro_east', kind: 'transit_east', u: metroCell.u, v: metroCell.v, x: mw.x, y: metroCell.y, z: mw.z, ring: mRing, pad: mPad })
  }
  streetLeasePlaque.traverse(c => { c.userData.portalId = 'lease_shop'; c.userData.noOcclude = true; if (c.isMesh) pjPortalMeshes.push(c) })
  const streetSignage = mountStreetSignage({ pjScene, ACTORS, pjPortalMeshes })

  function applyPeriodLighting(p) {
    if (p === 'night') {
      pjScene.background.set(0x253d58); pjScene.fog.color.set(0x28425e)
      pjHemi.intensity = 0.90; pjSun.intensity = 1.12; pjSun.color.set(0xbad8fa)
      streetLanterns.forEach(l => { if (l.userData.bodyMat) l.userData.bodyMat.emissiveIntensity = 1.48 })
      streetNightLights.forEach(l => { l.intensity = 3.35 })
      streetReflMat.color.set(0xffa64d); streetReflMat.opacity = 0.40
    } else if (p === 'dusk') {
      pjScene.background.set(0xefb995); pjScene.fog.color.set(0xefb995)
      pjHemi.intensity = 0.66; pjSun.intensity = 1.62; pjSun.color.set(0xffa463)
      streetLanterns.forEach(l => { if (l.userData.bodyMat) l.userData.bodyMat.emissiveIntensity = 0.86 })
      streetNightLights.forEach(l => { l.intensity = 1.42 })
      streetReflMat.color.set(0xff9f50); streetReflMat.opacity = 0.22
    } else if (p === 'dawn') {
      pjScene.background.set(0xe4eef2); pjScene.fog.color.set(0xe6eff2)
      pjHemi.intensity = 0.72; pjSun.intensity = 1.82; pjSun.color.set(0xffe8c8)
      streetLanterns.forEach(l => { if (l.userData.bodyMat) l.userData.bodyMat.emissiveIntensity = 0.22 })
      streetNightLights.forEach(l => { l.intensity = 0 })
      streetReflMat.color.set(0xffe8be); streetReflMat.opacity = 0.09
    } else {
      pjScene.background.set(0xddebf2); pjScene.fog.color.set(0xe2ecf0)
      pjHemi.intensity = 0.78; pjSun.intensity = 2.22; pjSun.color.set(0xfff5e4)
      streetLanterns.forEach(l => { if (l.userData.bodyMat) l.userData.bodyMat.emissiveIntensity = 0.14 })
      streetNightLights.forEach(l => { l.intensity = 0 })
      streetReflMat.color.set(0xfff5d8); streetReflMat.opacity = 0.07
    }
  }

  return { ACTORS, pjScene, pjSun, pjHero, pjNpcs, pjClickable, pjPortals, pjPortalMeshes, startCell, streetLeasePlaque, streetLeaseLanterns, streetWaterBill, streetSignage, applyPeriodLighting }
}
