import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { HD2DClayActor } from './hd2d.mjs'
import { makeStelePlaqueTex } from './sz04-textures.mjs'

function smoothGeo(raw) {
  if (raw.getAttribute('uv')) raw.deleteAttribute('uv')
  if (raw.getAttribute('normal')) raw.deleteAttribute('normal')
  const welded = mergeVertices(raw, 1e-4)
  if (welded !== raw) raw.dispose()
  welded.computeVertexNormals()
  return welded
}

export function celadonMat(color = '#eef5f3', opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.28,
    metalness: opts.metalness ?? 0.06,
    ...(opts.emissive ? { emissive: opts.emissive, emissiveIntensity: opts.emissiveIntensity ?? 0.22 } : {}),
    ...(opts.transparent ? { transparent: true, opacity: opts.opacity ?? 0.88 } : {})
  })
}

function bisqueMat(color = '#f4efe4', opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.84,
    metalness: opts.metalness ?? 0.02
  })
}

function rBox(w, h, d, r = 0.08, seg = 2) {
  const rad = Math.min(r, Math.min(w, h, d) * 0.45)
  return smoothGeo(new RoundedBoxGeometry(w, h, d, seg, rad))
}

function rCyl(rt, rb, h, seg = 20) {
  return smoothGeo(new THREE.CylinderGeometry(rt, rb, h, seg, 1))
}

function put(parent, name, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, shadow = true) {
  const m = new THREE.Mesh(geo, mat)
  m.name = name
  m.position.set(x, y, z)
  m.rotation.set(rx, ry, rz)
  m.castShadow = shadow
  m.receiveShadow = true
  parent.add(m)
  return m
}

export function makeGateOfOrientMonument(scale = 1) {
  const g = new THREE.Group()
  g.scale.setScalar(scale)
  const porcelain = celadonMat('#e4f1ef', { roughness: 0.24, metalness: 0.08 })
  const jadeRib = celadonMat('#78aeb4', { roughness: 0.22, metalness: 0.10 })
  const warmCrown = celadonMat('#f6f8f4', { roughness: 0.26 })

  put(g, 'orient_leg_n', rBox(2.4, 11.5, 2.1, 0.55, 2), porcelain, -2.15, 5.75, 0)
  put(g, 'orient_leg_s', rBox(2.4, 11.5, 2.1, 0.55, 2), porcelain, 2.15, 5.75, 0)
  put(g, 'orient_arch_top', rBox(6.7, 2.8, 2.15, 0.72, 2), warmCrown, 0, 11.6, 0)
  put(g, 'orient_arch_bridge', rBox(4.2, 1.3, 1.9, 0.45, 2), jadeRib, 0, 9.75, 0)
  for (let i = 0; i < 4; i++) {
    put(g, 'orient_band_' + i, rBox(2.48, 0.18, 2.18, 0.05, 1), jadeRib, -2.15, 2.4 + i * 2.2, 0)
    put(g, 'orient_band_r_' + i, rBox(2.48, 0.18, 2.18, 0.05, 1), jadeRib, 2.15, 2.4 + i * 2.2, 0)
  }
  return g
}

export function buildEastModernSlice({ texBank, shadowTex = null } = {}) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#dceef2')
  scene.fog = new THREE.Fog('#dceef2', 42, 118)

  const hemi = new THREE.HemisphereLight(0xf5fcff, 0xb8cecc, 0.82)
  scene.add(hemi)

  const sun = new THREE.DirectionalLight(0xfff8eb, 2.05)
  sun.position.set(-22, 34, 18)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  const sb = 22
  Object.assign(sun.shadow.camera, { left: -sb, right: sb, top: sb, bottom: -sb, near: 4, far: 95 })
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.025
  scene.add(sun, sun.target)

  const lakeMat = celadonMat('#7fb8c0', { roughness: 0.18, metalness: 0.12 })
  put(scene, 'jinji_lake', rBox(96, 0.4, 84, 0.1, 1), lakeMat, 12, -0.36, -12, 0, 0, 0, false)

  const promenadeFloor = put(
    scene,
    'east_promenade_floor',
    rBox(24, 0.42, 20, 0.12, 2),
    celadonMat('#edf4f2', { roughness: 0.32 }),
    0, -0.21, 0, 0, 0, 0, false
  )
  const timberDeck = put(
    scene,
    'lakeside_boardwalk',
    rBox(22, 0.08, 3.6, 0.03, 1),
    bisqueMat('#c9a87c', { roughness: 0.72 }),
    0, 0.01, -7.4, 0, 0, 0, false
  )

  const railMat = celadonMat('#cfe2e0', { roughness: 0.26 })
  const lampGlows = []
  for (let x = -9; x <= 9; x += 3) {
    put(scene, 'lake_post', rCyl(0.11, 0.13, 0.92, 14), railMat, x, 0.46, -9.0)
    const orbMat = celadonMat('#fff6dc', { roughness: 0.2, emissive: 0xffd28a, emissiveIntensity: 0.35 })
    put(scene, 'lake_orb', smoothGeo(new THREE.SphereGeometry(0.18, 14, 10)), orbMat, x, 1.04, -9.0, 0, 0, 0, false)
    lampGlows.push(orbMat)
  }
  put(scene, 'lake_rail_bar', rBox(18.6, 0.10, 0.12, 0.04, 1), railMat, 0, 0.82, -9.0)

  const gate = makeGateOfOrientMonument(1.25)
  gate.position.set(8.5, -0.1, -15.5)
  gate.rotation.y = -0.28
  scene.add(gate)

  const ancientHorizon = new THREE.Group()
  ancientHorizon.position.set(-14.2, 0, -13.2)
  ancientHorizon.rotation.y = 0.42
  scene.add(ancientHorizon)
  put(ancientHorizon, 'xiangmen_wall', rBox(2.2, 3.2, 16.5, 0.18, 2), bisqueMat('#7a7e80', { roughness: 0.88 }), 0, 1.5, 0)
  for (let z = -6.5; z <= 6.5; z += 1.85) {
    put(ancientHorizon, 'crenel', rBox(0.65, 0.55, 0.85, 0.08, 1), bisqueMat('#6d7174'), 0.72, 3.32, z)
  }
  put(ancientHorizon, 'xiangmen_tower_base', rBox(2.8, 1.9, 4.6, 0.14, 2), bisqueMat('#f4efe3'), -0.4, 3.95, 0)
  put(ancientHorizon, 'xiangmen_tower_roof', rBox(3.7, 0.82, 5.5, 0.22, 2), bisqueMat('#33383e'), -0.4, 5.2, 0)

  const distantPagoda = new THREE.Group()
  distantPagoda.position.set(-6.4, 0, -21.5)
  scene.add(distantPagoda)
  for (let t = 0; t < 5; t++) {
    const w = 2.25 - t * 0.28, y = 1.1 + t * 1.38
    put(distantPagoda, 'pagoda_core_' + t, rBox(w * 0.78, 1.18, w * 0.78, 0.08, 1), bisqueMat('#efe9dc'), 0, y, 0)
    put(distantPagoda, 'pagoda_eave_' + t, rBox(w * 1.24, 0.30, w * 1.24, 0.09, 1), bisqueMat('#363c42'), 0, y + 0.66, 0)
  }
  put(distantPagoda, 'pagoda_finial', rCyl(0.06, 0.18, 1.15, 10), celadonMat('#e8b84e'), 0, 8.35, 0)
  const pagodaDuskGlow = new THREE.PointLight(0xffcf82, 0, 18, 1.25); pagodaDuskGlow.position.set(-5.6, 5.2, -19.0); scene.add(pagodaDuskGlow)
  const gateDuskGlow = new THREE.PointLight(0xffe0b5, 0, 24, 1.25); gateDuskGlow.position.set(8.2, 7.2, -13.0); scene.add(gateDuskGlow)
  const lakeReflMat = new THREE.MeshBasicMaterial({ color: 0xffd092, transparent: true, opacity: 0 })
  for (const [rx, rz, rw, rd] of [[8.2, -12.6, 5.2, 2.2], [8.2, -10.8, 3.8, 1.1], [8.2, -9.6, 2.6, 0.65], [1.6, -13.6, 8.8, 0.95], [1.2, -11.4, 6.2, 0.55], [-5.8, -15.6, 3.0, 1.6], [-5.8, -13.2, 2.1, 0.8]]) {
    const lr = new THREE.Mesh(new THREE.PlaneGeometry(rw, rd), lakeReflMat)
    lr.rotation.x = -Math.PI * 0.5; lr.position.set(rx, -0.145, rz); scene.add(lr)
  }

  put(scene, 'celadon_office_pavilion', rBox(6.4, 5.6, 4.4, 0.45, 2), celadonMat('#e7f2f0', { roughness: 0.26 }), -5.8, 2.8, 4.8)
  put(scene, 'office_canopy', rBox(3.8, 0.24, 1.6, 0.1, 2), celadonMat('#86b8be'), -5.8, 2.35, 2.15)
  put(scene, 'celadon_art_pavilion', rBox(6.8, 4.4, 4.4, 0.65, 2), celadonMat('#f2f8f7', { roughness: 0.24 }), 5.8, 2.2, 4.8)
  put(scene, 'gallery_arch_canopy', rCyl(1.8, 1.8, 1.5, 20), celadonMat('#98c5c8'), 5.8, 2.2, 2.2, Math.PI / 2, 0, 0)
  put(scene, 'metro_portal_roof', rBox(3.4, 1.85, 2.4, 0.28, 2), celadonMat('#4e8f97', { roughness: 0.3 }), 0, 0.92, 7.6)
  put(scene, 'metro_sign_band', rBox(2.8, 0.28, 0.14, 0.05, 1), celadonMat('#ffd87a', { emissive: 0xd99b26, emissiveIntensity: 0.4 }), 0, 1.52, 6.38)

  const exhibitStele = new THREE.Group()
  exhibitStele.name = 'east_promenade_exhibit_stele'
  exhibitStele.visible = false
  exhibitStele.position.set(1.72, 0, -4.15)
  exhibitStele.rotation.y = -0.10
  exhibitStele.scale.setScalar(1.08)
  put(exhibitStele, 'stele_plinth', rBox(1.42, 0.28, 0.78, 0.07, 2), celadonMat('#78b0b6', { roughness: 0.22 }), 0, 0.14, 0)
  put(exhibitStele, 'stele_body', rBox(1.08, 2.28, 0.26, 0.10, 2), celadonMat('#f1f9f7', { roughness: 0.19, metalness: 0.08 }), 0, 1.36, 0)
  put(exhibitStele, 'stele_crown', smoothGeo(new THREE.TorusGeometry(0.34, 0.055, 10, 24)), celadonMat('#f2c862', { emissive: 0xd99e32, emissiveIntensity: 0.46 }), 0, 2.58, 0)
  const stTex = makeStelePlaqueTex()
  const stFace = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 1.50), stTex ? new THREE.MeshStandardMaterial({ map: stTex, roughness: 0.28, emissive: 0xffe8aa, emissiveIntensity: 0.09 }) : celadonMat('#20444b'))
  stFace.position.set(0, 1.36, 0.145)
  const stLight = new THREE.PointLight(0xffe6ad, 2.15, 7.6, 1.32)
  stLight.position.set(0.10, 1.62, 1.45)
  exhibitStele.add(stFace, stLight)
  scene.add(exhibitStele)

  const bounds = { minX: -10.2, maxX: 10.2, minZ: -8.2, maxZ: 8.2 }
  const obstacles = [
    { minX: -9.3, maxX: -2.3, minZ: 2.3, maxZ: 7.4 },
    { minX: 2.1, maxX: 9.5, minZ: 2.3, maxZ: 7.4 },
    { minX: -2.0, maxX: 2.0, minZ: 6.2, maxZ: 8.5 }
  ]

  const portals = [
    { id: 'east_office', kind: 'space', x: -5.8, z: 1.55, radius: 1.72, color: 0x4ea6ad, title: { zh: '青白瓷写字楼 · 双城企划会议室', en: 'Celadon Office · Dual-City Boardroom' }, sub: { zh: '按 E 或点击推门进入会议室', en: 'Press E or tap to enter boardroom' } },
    { id: 'east_gallery', kind: 'space', x: 5.8, z: 1.55, radius: 1.72, color: 0xe2a94b, title: { zh: '湖滨现代商业与风物艺术展厅', en: 'Lakeside Contemporary Art Pavilion' }, sub: { zh: '按 E 或点击步入双面绣特展厅', en: 'Press E or tap to enter pavilion' } },
    { id: 'metro_west', kind: 'transit_west', x: 0, z: 5.35, radius: 1.72, color: 0x52a888, title: { zh: '轨交 1 号线 · 东方之门站 → 相门/平江路', en: 'Metro Line 1 · Return to Pingjiang Water-Alley' }, sub: { zh: '几站地铁跨回千年平江水巷', en: 'Ride 4 stops back to historic Pingjiang Road' } },
    { id: 'skyline_overlook', kind: 'overlook', x: 0, z: -7.1, radius: 1.85, color: 0x76b6c4, title: { zh: '湖滨凭栏 · 一镜同框古今两千年', en: 'Lakeside Overlook · Two Millennia in One Frame' }, sub: { zh: '东仰东方之门青白瓷拱，西望相门古城垛影', en: 'Frame Gate of the Orient & historic Xiangmen together' } }
  ]

  const portalMeshes = [], portalRings = []
  const ringGeo = smoothGeo(new THREE.TorusGeometry(0.60, 0.050, 8, 28))
  ringGeo.rotateX(Math.PI / 2)
  const padGeo = smoothGeo(new THREE.CylinderGeometry(0.78, 0.78, 0.016, 24))
  portals.forEach(p => {
    const m = new THREE.Mesh(ringGeo, celadonMat(p.color, { emissive: p.color, emissiveIntensity: 0.52 }))
    m.position.set(p.x, 0.045, p.z); m.userData.portalId = p.id
    const pad = new THREE.Mesh(padGeo, new THREE.MeshBasicMaterial({ color: p.color, transparent: true, opacity: 0.18, depthWrite: false }))
    pad.position.set(p.x, 0.024, p.z); pad.userData.portalId = p.id
    scene.add(m, pad); portalMeshes.push(m, pad); portalRings.push(m)
  })

  const heroActor = new HD2DClayActor({
    id: 'hero_east',
    kind: 'hero_18',
    frameTexs: [texBank.hero_18, texBank.hero_18_stepA, texBank.hero_18_stepB],
    height: 1.38,
    facingYaw: Math.PI,
    shadowTex,
    silhouetteColor: 0x76c4c8
  })
  const spawn = { x: 0, z: 3.9, yaw: Math.PI }
  heroActor.group.position.set(spawn.x, 0, spawn.z)
  scene.add(heroActor.group)

  const npcSpecs = [[-3.2, -5.8, 'tea_tourist', 0.4, null], [3.8, -6.2, 'hanfu_girl', -0.6, null], [-5.8, 2.0, 'shopkeeper', 0.05, 'east_office']]
  const npcs = npcSpecs.map(([x, z, kind, yaw, portalId], idx) => {
    const act = new HD2DClayActor({
      id: 'east_npc_' + idx,
      kind,
      frameTexs: [texBank[kind] || texBank.tea_tourist],
      height: 1.34,
      facingYaw: yaw,
      shadowTex,
      bobPhase: idx * 1.3
    })
    act.group.position.set(x, 0, z)
    if (portalId && act.mesh) { act.mesh.userData.portalId = portalId; portalMeshes.push(act.mesh) }
    scene.add(act.group)
    return act
  })

  const isWalkable = (x, z) => {
    if (x < bounds.minX || x > bounds.maxX || z < bounds.minZ || z > bounds.maxZ) return false
    for (const o of obstacles) {
      if (x >= o.minX && x <= o.maxX && z >= o.minZ && z <= o.maxZ) return false
    }
    return true
  }
  const clampWalk = (nx, nz, px, pz) => {
    const x = THREE.MathUtils.clamp(nx, bounds.minX, bounds.maxX)
    const z = THREE.MathUtils.clamp(nz, bounds.minZ, bounds.maxZ)
    if (isWalkable(x, z)) return { x, z }
    if (isWalkable(x, pz)) return { x, z: pz }
    if (isWalkable(px, z)) return { x: px, z }
    return { x: px, z: pz }
  }

  function setTimePeriod(period) {
    if (period === 'night') {
      scene.background.set('#223952'); scene.fog.color.set('#253c56'); lakeMat.color.set('#2f6478')
      hemi.intensity = 0.78; sun.intensity = 0.92; sun.color.set('#a8d0f8')
      pagodaDuskGlow.intensity = 2.55; gateDuskGlow.intensity = 2.88; lakeReflMat.opacity = 0.40
      for (const m of lampGlows) m.emissiveIntensity = 1.25
    } else if (period === 'dusk') {
      scene.background.set('#f2cba8'); scene.fog.color.set('#f0c7a4'); lakeMat.color.set('#62a5b4')
      hemi.intensity = 0.88; sun.intensity = 1.85; sun.color.set('#ffb672')
      pagodaDuskGlow.intensity = 2.48; gateDuskGlow.intensity = 2.80; lakeReflMat.opacity = 0.38
      for (const m of lampGlows) m.emissiveIntensity = 0.98
    } else if (period === 'dawn') {
      scene.background.set('#e2eff2'); scene.fog.color.set('#e2eff2'); lakeMat.color.set('#7fb8c0')
      hemi.intensity = 0.80; sun.intensity = 1.78; sun.color.set('#fff1dc')
      pagodaDuskGlow.intensity = 0.25; gateDuskGlow.intensity = 0.30; lakeReflMat.opacity = 0.10
      for (const m of lampGlows) m.emissiveIntensity = 0.25
    } else {
      scene.background.set('#dceef2'); scene.fog.color.set('#dceef2'); lakeMat.color.set('#7fb8c0')
      hemi.intensity = 0.88; sun.intensity = 2.14; sun.color.set('#fff9ee')
      pagodaDuskGlow.intensity = 0; gateDuskGlow.intensity = 0; lakeReflMat.opacity = 0.08
      for (const m of lampGlows) m.emissiveIntensity = 0.18
    }
  }

  function update(simTime, camYaw, camElev) {
    heroActor.updateView(camYaw, camElev)
    for (const n of npcs) n.updateView(camYaw, camElev)
    portalRings.forEach((m, idx) => {
      const s = 0.93 + 0.09 * Math.sin(simTime * 3 + idx)
      m.scale.set(s, 1, s)
    })
  }

  return { scene, heroActor, npcs, spawn, bounds, portals, portalMeshes, exhibitStele, clickableMeshes: [promenadeFloor, timberDeck], isWalkable, clampWalk, setTimePeriod, update }
}
