import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { HD2DClayActor } from './hd2d.mjs'
import { populateExpandedRoom } from './interiors-extra.mjs'
import { celadonMat } from './east-slice.mjs'

export const ALL_INTERIOR_IDS = [
  'loft', 'panfried', 'sweetsoup', 'teahouse', 'suzhoufan',
  'curio', 'lease_shop', 'waterway', 'back_alley', 'east_office', 'east_gallery'
]

export function smoothClayGeo(raw) {
  if (raw.getAttribute('uv')) raw.deleteAttribute('uv')
  if (raw.getAttribute('normal')) raw.deleteAttribute('normal')
  const welded = mergeVertices(raw, 1e-4)
  if (welded !== raw) raw.dispose()
  welded.computeVertexNormals()
  return welded
}

function clayMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.82,
    metalness: opts.metalness ?? 0.02,
    ...(opts.emissive ? { emissive: opts.emissive, emissiveIntensity: opts.emissiveIntensity ?? 0.25 } : {}),
    ...(opts.transparent ? { transparent: true, opacity: opts.opacity ?? 0.9 } : {})
  })
}

function makeRoundedBox(w, h, d, r = 0.06, seg = 2) {
  const rad = Math.min(r, Math.min(w, h, d) * 0.45)
  return smoothClayGeo(new RoundedBoxGeometry(w, h, d, seg, rad))
}

function makeRoundedCyl(rTop, rBot, h, radialSeg = 18) {
  return smoothClayGeo(new THREE.CylinderGeometry(rTop, rBot, h, radialSeg, 1))
}

function makeClaySphere(r = 1, wSeg = 16, hSeg = 12) {
  return smoothClayGeo(new THREE.SphereGeometry(r, wSeg, hSeg))
}

function makeClayTorus(r, tube, rSeg = 10, tSeg = 24) {
  return smoothClayGeo(new THREE.TorusGeometry(r, tube, rSeg, tSeg))
}

function makeClayBowl(rOuter = 0.16, height = 0.11, radialSeg = 18) {
  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(rOuter * 0.42, 0),
    new THREE.Vector2(rOuter * 0.50, height * 0.16),
    new THREE.Vector2(rOuter * 0.88, height * 0.56),
    new THREE.Vector2(rOuter, height * 0.96),
    new THREE.Vector2(rOuter * 0.92, height),
    new THREE.Vector2(rOuter * 0.78, height * 0.86),
    new THREE.Vector2(rOuter * 0.42, height * 0.28),
    new THREE.Vector2(0.001, height * 0.22)
  ]
  return smoothClayGeo(new THREE.LatheGeometry(pts, radialSeg))
}

function drawPlaqueTex(title, subtitle, bgHex, borderHex, vertical = false) {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = vertical ? 140 : 340
  c.height = vertical ? 340 : 84
  const ctx = c.getContext('2d')
  ctx.fillStyle = bgHex
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.strokeStyle = borderHex
  ctx.lineWidth = 3
  ctx.strokeRect(5, 5, c.width - 10, c.height - 10)
  ctx.fillStyle = '#f8dea0'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if (vertical) {
    const chars = String(title || '').replace(/\s+/g, '').slice(0, 9).split('')
    ctx.font = 'bold 26px "STKaiti", "Kaiti", "Microsoft YaHei", serif'
    const stepY = Math.min(30, (c.height - 76) / Math.max(1, chars.length))
    chars.forEach((ch, i) => ctx.fillText(ch, c.width / 2, 42 + i * stepY))
  } else {
    ctx.font = 'bold 32px "STKaiti", "Kaiti", "Microsoft YaHei", serif'
    ctx.fillText(title, c.width / 2, subtitle ? 32 : 42)
    if (subtitle) {
      ctx.fillStyle = '#e7d5b0'
      ctx.font = '15px "Microsoft YaHei", sans-serif'
      ctx.fillText(subtitle, c.width / 2, 62)
    }
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function makePlaqueMesh(title, subtitle, bgHex = '#2c221d', borderHex = '#e8b956', opts = {}) {
  const vertical = Boolean(opts.vertical)
  const w = vertical ? 0.64 : (opts.width || 1.96)
  const h = vertical ? 1.64 : (opts.height || 0.56)
  const group = new THREE.Group()
  const frame = new THREE.Mesh(makeRoundedBox(w, h, 0.08, 0.04, 2), clayMat(borderHex, { roughness: 0.58, metalness: 0.12 }))
  frame.name = 'plaque_frame'
  frame.castShadow = true
  group.add(frame)

  const board = new THREE.Mesh(makeRoundedBox(w - 0.14, h - 0.12, 0.09, 0.03, 2), clayMat(bgHex, { roughness: 0.72 }))
  board.name = 'plaque_board'
  group.add(board)

  const faceGeo = new THREE.PlaneGeometry(w - 0.22, h - 0.18)
  const tex = drawPlaqueTex(title, subtitle, bgHex, borderHex, vertical)
  const faceMat = tex ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.74, metalness: 0.04 }) : clayMat(bgHex, { roughness: 0.74 })
  const face = new THREE.Mesh(faceGeo, faceMat)
  face.name = 'plaque_face'
  face.position.z = 0.052
  group.add(face)
  group.userData.updatePlaque = (nextTitle, nextSub = subtitle) => {
    const nextTex = drawPlaqueTex(nextTitle, nextSub, bgHex, borderHex, vertical)
    if (nextTex) {
      if (face.material.map) face.material.map.dispose()
      face.material.map = nextTex
      face.material.needsUpdate = true
    }
  }
  return group
}

function addMesh(parent, name, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, shadow = true) {
  const m = new THREE.Mesh(geo, mat)
  m.name = name
  m.position.set(x, y, z)
  m.rotation.set(rx, ry, rz)
  m.castShadow = shadow
  m.receiveShadow = true
  parent.add(m)
  return m
}

export function makeLantern(color = 0xc8422e, goldColor = 0xe8b956, emHex = 0x7c2010, emInt = 0.38) {
  const g = new THREE.Group()
  const bodyGeo = makeClaySphere(0.22, 16, 12)
  bodyGeo.scale(1, 0.88, 1)
  const bodyMat = clayMat(color, { roughness: 0.65, emissive: emHex, emissiveIntensity: emInt })
  addMesh(g, 'lantern_body', bodyGeo, bodyMat, 0, 0, 0, 0, 0, 0, false)
  const capGeo = makeRoundedCyl(0.11, 0.11, 0.05, 14)
  addMesh(g, 'lantern_top', capGeo, clayMat(goldColor, { roughness: 0.55 }), 0, 0.19, 0, 0, 0, 0, false)
  addMesh(g, 'lantern_bot', capGeo, clayMat(goldColor, { roughness: 0.55 }), 0, -0.19, 0, 0, 0, 0, false)
  const cordGeo = makeRoundedCyl(0.015, 0.015, 0.36, 8)
  addMesh(g, 'lantern_cord', cordGeo, clayMat(0x523426), 0, 0.37, 0, 0, 0, 0, false)
  const tasselGeo = makeRoundedCyl(0.024, 0.04, 0.18, 10)
  addMesh(g, 'lantern_tassel', tasselGeo, clayMat(0xd64830), 0, -0.29, 0, 0, 0, 0, false)
  g.userData.bodyMat = bodyMat
  return g
}

function makeTableAndStools(woodMat, seatMat, round = false) {
  const g = new THREE.Group()
  if (round) {
    addMesh(g, 'table_top', makeRoundedCyl(0.46, 0.45, 0.07, 20), woodMat, 0, 0.66, 0)
    addMesh(g, 'table_col', makeRoundedCyl(0.09, 0.11, 0.58, 14), woodMat, 0, 0.33, 0)
    addMesh(g, 'table_base', makeRoundedCyl(0.28, 0.30, 0.07, 18), woodMat, 0, 0.035, 0)
  } else {
    addMesh(g, 'table_top', makeRoundedBox(0.92, 0.07, 0.82, 0.03, 2), woodMat, 0, 0.66, 0)
    const legGeo = makeRoundedBox(0.08, 0.62, 0.08, 0.025, 1)
    for (const [lx, lz] of [[-0.36, -0.31], [0.36, -0.31], [-0.36, 0.31], [0.36, 0.31]]) {
      addMesh(g, 'table_leg', legGeo, woodMat, lx, 0.31, lz)
    }
  }
  const stoolTopGeo = makeRoundedCyl(0.18, 0.17, 0.06, 16)
  const stoolLegGeo = makeRoundedCyl(0.045, 0.055, 0.36, 10)
  for (const [sx, sz] of [[0, -0.62], [0, 0.62]]) {
    const st = new THREE.Group()
    st.position.set(sx, 0, sz)
    addMesh(st, 'stool_seat', stoolTopGeo, seatMat, 0, 0.38, 0)
    addMesh(st, 'stool_leg', stoolLegGeo, woodMat, 0, 0.18, 0)
    g.add(st)
  }
  return g
}

function makeLatticeWindow(frameMat, paneMat, width = 1.85, height = 1.38) {
  const g = new THREE.Group()
  addMesh(g, 'win_glow', makeRoundedBox(width - 0.1, height - 0.1, 0.04, 0.02, 1), paneMat, 0, 0, -0.02, 0, 0, 0, false)
  const hBar = makeRoundedBox(width, 0.07, 0.09, 0.02, 1)
  const vBar = makeRoundedBox(0.07, height, 0.09, 0.02, 1)
  addMesh(g, 'win_top', hBar, frameMat, 0, height / 2 - 0.035, 0.02)
  addMesh(g, 'win_bot', hBar, frameMat, 0, -height / 2 + 0.035, 0.02)
  addMesh(g, 'win_left', vBar, frameMat, -width / 2 + 0.035, 0, 0.02)
  addMesh(g, 'win_right', vBar, frameMat, width / 2 - 0.035, 0, 0.02)
  const innerV = makeRoundedBox(0.04, height - 0.12, 0.06, 0.015, 1)
  const innerH = makeRoundedBox(width - 0.12, 0.04, 0.06, 0.015, 1)
  for (const ix of [-width * 0.24, 0, width * 0.24]) {
    addMesh(g, 'win_mullion_v', innerV, frameMat, ix, 0, 0.02)
  }
  for (const iy of [-height * 0.22, height * 0.22]) {
    addMesh(g, 'win_mullion_h', innerH, frameMat, 0, iy, 0.02)
  }
  return g
}

function makeFoldingFanProp(ribMat, leafMat, scale = 1) {
  const g = new THREE.Group()
  g.scale.setScalar(scale)
  const ribGeo = makeRoundedBox(0.024, 0.34, 0.014, 0.006, 1)
  const angles = [-0.88, -0.58, -0.29, 0, 0.29, 0.58, 0.88]
  for (const a of angles) {
    const r = new THREE.Mesh(ribGeo, ribMat)
    r.name = 'fan_rib'
    r.position.set(Math.sin(a) * 0.16, Math.cos(a) * 0.16, -0.008)
    r.rotation.z = -a
    r.castShadow = true
    g.add(r)
  }
  // Curved ribbed fan leaf built with indexed sector triangles
  const leafGeo = makeFanSectorGeo(0.15, 0.34, 1.9, 14, 0.008)
  const leaf = new THREE.Mesh(leafGeo, leafMat)
  leaf.name = 'fan_prop_leaf'
  leaf.position.set(0, 0, 0.006)
  leaf.castShadow = true
  leaf.receiveShadow = true
  g.add(leaf)
  return g
}

function makeFanSectorGeo(rIn = 0.18, rOut = 0.58, arcRad = 2.05, segs = 28, foldAmp = 0.012) {
  const radSteps = 5
  const positions = []
  const uvs = []
  const indices = []
  for (let j = 0; j <= radSteps; j++) {
    const rho = j / radSteps
    const r = rIn + rho * (rOut - rIn)
    const cR = 115 + rho * (342 - 115)
    for (let i = 0; i <= segs; i++) {
      const t = i / segs
      const angle = (t - 0.5) * arcRad
      const zWave = Math.sin(t * Math.PI * 10) * foldAmp
      positions.push(Math.sin(angle) * r, Math.cos(angle) * r, zWave)

      const theta = (t - 0.5) * 1.84
      const cx = 280 + Math.sin(theta) * cR
      const cy = 380 - Math.cos(theta) * cR
      uvs.push(cx / 560, 1 - cy / 340)
    }
  }
  const stride = segs + 1
  for (let j = 0; j < radSteps; j++) {
    for (let i = 0; i < segs; i++) {
      const a = j * stride + i
      const b = a + stride
      const c = a + 1
      const d = b + 1
      indices.push(a, c, b, b, c, d)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function buildWalkGrid(bounds, obstacles, step = 0.25) {
  const cols = Math.floor((bounds.maxX - bounds.minX) / step) + 1
  const rows = Math.floor((bounds.maxZ - bounds.minZ) / step) + 1
  const isBlocked = (x, z) => {
    if (x < bounds.minX || x > bounds.maxX || z < bounds.minZ || z > bounds.maxZ) return true
    for (const o of obstacles) {
      if (x >= o.minX && x <= o.maxX && z >= o.minZ && z <= o.maxZ) return true
    }
    return false
  }
  const isWalkable = (x, z) => !isBlocked(x, z)
  const clampWalk = (nx, nz, px, pz) => {
    const x = THREE.MathUtils.clamp(nx, bounds.minX, bounds.maxX)
    const z = THREE.MathUtils.clamp(nz, bounds.minZ, bounds.maxZ)
    if (isWalkable(x, z)) return { x, z }
    if (isWalkable(x, pz)) return { x, z: pz }
    if (isWalkable(px, z)) return { x: px, z }
    return { x: px, z: pz }
  }
  const toCell = (x, z) => ({
    c: THREE.MathUtils.clamp(Math.round((x - bounds.minX) / step), 0, cols - 1),
    r: THREE.MathUtils.clamp(Math.round((z - bounds.minZ) / step), 0, rows - 1)
  })
  const cellPos = (c, r) => ({
    x: bounds.minX + c * step,
    z: bounds.minZ + r * step
  })
  const nearestCell = (x, z) => {
    const base = toCell(x, z)
    const p0 = cellPos(base.c, base.r)
    if (isWalkable(p0.x, p0.z)) return base
    for (let rad = 1; rad <= 10; rad++) {
      let best = null
      let bestD = Infinity
      for (let dr = -rad; dr <= rad; dr++) {
        for (let dc = -rad; dc <= rad; dc++) {
          if (Math.abs(dr) !== rad && Math.abs(dc) !== rad) continue
          const c = base.c + dc
          const r = base.r + dr
          if (c < 0 || c >= cols || r < 0 || r >= rows) continue
          const cp = cellPos(c, r)
          if (!isWalkable(cp.x, cp.z)) continue
          const d = Math.hypot(cp.x - x, cp.z - z)
          if (d < bestD) { bestD = d; best = { c, r } }
        }
      }
      if (best) return best
    }
    return null
  }
  const findPath = (x0, z0, x1, z1) => {
    const s = nearestCell(x0, z0)
    const g = nearestCell(x1, z1)
    if (!s || !g) return null
    const N = cols * rows
    const sIdx = s.r * cols + s.c
    const gIdx = g.r * cols + g.c
    if (sIdx === gIdx) {
      const gp = cellPos(g.c, g.r)
      return [{ x: isWalkable(x1, z1) ? x1 : gp.x, z: isWalkable(x1, z1) ? z1 : gp.z }]
    }
    const gScore = new Float32Array(N).fill(1e9)
    const fScore = new Float32Array(N).fill(1e9)
    const parent = new Int32Array(N).fill(-1)
    const closed = new Uint8Array(N)
    const open = [sIdx]
    gScore[sIdx] = 0
    fScore[sIdx] = Math.hypot(g.c - s.c, g.r - s.r)
    const dirs = [
      [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
      [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]
    ]
    let found = false
    while (open.length > 0) {
      let bestI = 0
      for (let i = 1; i < open.length; i++) {
        if (fScore[open[i]] < fScore[open[bestI]]) bestI = i
      }
      const cur = open.splice(bestI, 1)[0]
      if (closed[cur]) continue
      if (cur === gIdx) { found = true; break }
      closed[cur] = 1
      const cc = cur % cols
      const cr = (cur / cols) | 0
      for (const [dc, dr, w] of dirs) {
        const nc = cc + dc
        const nr = cr + dr
        if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue
        const nIdx = nr * cols + nc
        if (closed[nIdx]) continue
        const np = cellPos(nc, nr)
        if (!isWalkable(np.x, np.z)) continue
        if (dc !== 0 && dr !== 0) {
          const p1 = cellPos(cc + dc, cr)
          const p2 = cellPos(cc, cr + dr)
          if (!isWalkable(p1.x, p1.z) || !isWalkable(p2.x, p2.z)) continue
        }
        const ng = gScore[cur] + w
        if (ng < gScore[nIdx]) {
          gScore[nIdx] = ng
          fScore[nIdx] = ng + Math.hypot(g.c - nc, g.r - nr)
          parent[nIdx] = cur
          open.push(nIdx)
        }
      }
    }
    if (!found) return null
    const pts = []
    let p = gIdx
    while (p !== -1 && p !== sIdx) {
      const c = p % cols
      const r = (p / cols) | 0
      pts.push(cellPos(c, r))
      p = parent[p]
    }
    pts.reverse()
    if (isWalkable(x1, z1) && pts.length > 0) {
      pts[pts.length - 1] = { x: x1, z: z1 }
    }
    return pts
  }

  return { isWalkable, clampWalk, findPath }
}

function buildShell(scene, { bgHex, floorColor, tileAltColor, wallColor, wainscotColor, timberColor, trimColor, glaze = 'bisque' }) {
  const matFn = glaze === 'celadon' ? celadonMat : clayMat
  const rBase = glaze === 'celadon' ? 0.28 : 0.84
  const baseBg = new THREE.Color(bgHex); scene.background = baseBg.clone()
  const hemi = new THREE.HemisphereLight(glaze === 'celadon' ? 0xf2fbfa : 0xfff9ee, glaze === 'celadon' ? 0xb5c9c7 : 0xcab9a3, 0.84); scene.add(hemi)

  const sun = new THREE.DirectionalLight(glaze === 'celadon' ? 0xf7fcff : 0xfff1d6, 1.85)
  sun.position.set(4.2, 8.8, 6.2)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.camera.near = 1
  sun.shadow.camera.far = 24
  sun.shadow.camera.left = -6
  sun.shadow.camera.right = 6
  sun.shadow.camera.top = 6
  sun.shadow.camera.bottom = -6
  sun.shadow.bias = -0.00045
  sun.shadow.normalBias = 0.025
  scene.add(sun)
  scene.add(sun.target)

  const warmGlow = new THREE.PointLight(glaze === 'celadon' ? 0xd9f2f0 : 0xffcb82, 1.35, 11, 1.4)
  warmGlow.position.set(0, 2.45, -0.75)
  warmGlow.castShadow = false
  scene.add(warmGlow)
  scene.userData.applyShellPeriod = p => { const c = glaze === 'celadon'; if (p === 'night') { scene.background.copy(baseBg).lerp(new THREE.Color(c ? '#355366' : '#4c3d33'), 0.38); hemi.intensity = 0.78; sun.intensity = 1.05; warmGlow.intensity = 2.08 } else if (p === 'dusk') { scene.background.copy(baseBg).lerp(new THREE.Color('#f0c296'), 0.24); hemi.intensity = 0.82; sun.intensity = 1.66; warmGlow.intensity = 1.70 } else { scene.background.copy(baseBg); hemi.intensity = 0.86; sun.intensity = p === 'dawn' ? 1.80 : 1.94; warmGlow.intensity = 1.34 } }

  const shell = new THREE.Group()
  shell.name = 'dollhouse_shell'
  scene.add(shell)

  const floorMat = matFn(floorColor, { roughness: rBase + 0.02 })
  const floor = addMesh(shell, 'interior_floor', makeRoundedBox(7.2, 0.26, 5.8, 0.06, 2), floorMat, 0, -0.13, 0, 0, 0, 0, false)

  const tileGeo = makeRoundedBox(0.84, 0.025, 0.84, 0.012, 1)
  const tileMatA = matFn(tileAltColor, { roughness: rBase })
  for (let ix = -3; ix <= 3; ix++) {
    for (let iz = -2; iz <= 2; iz++) {
      if ((ix + iz) % 2 === 0) {
        addMesh(shell, 'floor_tile', tileGeo, tileMatA, ix * 0.92, -0.002, iz * 0.92, 0, 0, 0, false)
      }
    }
  }

  const wallMat = matFn(wallColor, { roughness: rBase })
  const wainMat = matFn(wainscotColor, { roughness: rBase })
  const woodMat = matFn(timberColor, { roughness: rBase })
  const trimMat = matFn(trimColor, { roughness: rBase })

  // North, West, East cutaway plaster walls
  addMesh(shell, 'wall_north', makeRoundedBox(7.36, 3.16, 0.24, 0.06, 2), wallMat, 0, 1.56, -2.86)
  addMesh(shell, 'wall_west', makeRoundedBox(0.24, 3.16, 5.86, 0.06, 2), wallMat, -3.56, 1.56, 0)
  addMesh(shell, 'wall_east', makeRoundedBox(0.24, 3.16, 5.86, 0.06, 2), wallMat, 3.56, 1.56, 0)

  // Wood wainscoting
  addMesh(shell, 'wain_north', makeRoundedBox(6.88, 0.86, 0.06, 0.025, 1), wainMat, 0, 0.43, -2.72)
  addMesh(shell, 'wain_west', makeRoundedBox(0.06, 0.86, 5.42, 0.025, 1), wainMat, -3.42, 0.43, 0)
  addMesh(shell, 'wain_east', makeRoundedBox(0.06, 0.86, 5.42, 0.025, 1), wainMat, 3.42, 0.43, 0)

  // Timber pillars & top beams
  const colGeo = makeRoundedCyl(0.11, 0.12, 3.16, 14)
  for (const [cx, cz] of [[-3.44, -2.74], [3.44, -2.74], [-3.44, 2.74], [3.44, 2.74]]) {
    addMesh(shell, 'timber_pillar', colGeo, woodMat, cx, 1.58, cz)
  }
  addMesh(shell, 'beam_north', makeRoundedBox(7.16, 0.18, 0.18, 0.04, 1), woodMat, 0, 3.06, -2.72)
  addMesh(shell, 'beam_west', makeRoundedBox(0.18, 0.18, 5.64, 0.04, 1), woodMat, -3.44, 3.06, 0)
  addMesh(shell, 'beam_east', makeRoundedBox(0.18, 0.18, 5.64, 0.04, 1), woodMat, 3.44, 3.06, 0)

  // South threshold & woven exit mat
  addMesh(shell, 'south_threshold', makeRoundedBox(7.24, 0.09, 0.22, 0.035, 1), trimMat, 0, 0.045, 2.80)
  addMesh(shell, 'exit_mat', makeRoundedBox(1.36, 0.024, 0.72, 0.012, 1), clayMat(0xd4b686, { roughness: 0.88 }), 0, 0.012, 2.22)

  return { floor, woodMat, wallMat, trimMat, warmGlow }
}

function buildHotspotMarkers(scene, hotspots) {
  const hotspotMeshes = []
  const rings = []
  for (const hs of hotspots) {
    hs.radius = Math.max(hs.radius || 0.9, hs.kind === 'exit' ? 0.86 : 1.08)
    const color = hs.kind === 'exit' ? 0x62aa94 : hs.kind === 'inspect' ? 0xd98758 : 0xe8b956
    const ringGeo = smoothClayGeo(new THREE.TorusGeometry(0.42, 0.036, 8, 28))
    ringGeo.rotateX(Math.PI / 2)
    const ringMat = clayMat(color, { roughness: 0.55, emissive: color, emissiveIntensity: 0.42 })
    const ring = new THREE.Mesh(ringGeo, ringMat)
    ring.name = 'hotspot_' + hs.id
    ring.position.set(hs.x, 0.038, hs.z)
    ring.userData.hotspotId = hs.id
    scene.add(ring)

    // Generous invisible-ish floor pad or soft inner disc for easy clicking
    const padGeo = smoothClayGeo(new THREE.CylinderGeometry(0.58, 0.58, 0.016, 20))
    const padMat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.75,
      transparent: true,
      opacity: 0.24
    })
    const pad = new THREE.Mesh(padGeo, padMat)
    pad.name = 'hotspot_pad_' + hs.id
    pad.position.set(hs.x, 0.028, hs.z)
    pad.userData.hotspotId = hs.id
    scene.add(pad)

    hotspotMeshes.push(ring, pad)
    rings.push({ ring, pad, hs, baseY: 0.038 })
  }
  return { hotspotMeshes, rings }
}

function createHeroAndNpcs(scene, texBank, shadowTex, spawn, npcSpecs) {
  const heroActor = new HD2DClayActor({
    id: 'hero_interior',
    kind: 'hero_18',
    frameTexs: [texBank.hero_18, texBank.hero_18_stepA, texBank.hero_18_stepB],
    height: 1.28,
    facingYaw: spawn.yaw,
    shadowTex,
    silhouetteColor: 0xffc44f
  })
  heroActor.group.position.set(spawn.x, 0, spawn.z)
  scene.add(heroActor.group)

  const npcs = npcSpecs.map((spec, idx) => {
    const tex = texBank[spec.kind] || texBank.shopkeeper
    const actor = new HD2DClayActor({
      id: spec.id,
      kind: spec.kind,
      frameTexs: [tex],
      height: 1.24,
      facingYaw: spec.yaw,
      shadowTex,
      bobPhase: idx * 1.1
    })
    actor.group.position.set(spec.x, spec.y || 0, spec.z)
    actor.hotspotId = spec.hotspotId || null
    if (spec.hotspotId) actor.mesh.userData.hotspotId = spec.hotspotId
    scene.add(actor.group)
    return actor
  })

  return { heroActor, npcs }
}

export function buildShopInterior(shopId, { texBank, shadowTex = null, fanCanvas = null } = {}) {
  if (!ALL_INTERIOR_IDS.includes(shopId)) {
    throw Error('未知空间室内: ' + shopId)
  }

  const scene = new THREE.Scene()
  const bounds = { minX: -3.05, maxX: 3.05, minZ: -2.25, maxZ: 2.38 }
  let obstacles = []
  let hotspots = []
  const spawn = { x: 0, z: 1.45, yaw: Math.PI }
  let npcSpecs = []
  let onUpdateRoom = () => {}
  let setSkilletState = () => {}
  let serveDish = () => ({ x: 1.05, z: 1.08, yaw: Math.PI * 0.5 })
  let setDisplayFanCanvas = () => {}
  let setPlaqueText = () => {}
  let setWaterBillText = () => {}
  let setTimePeriod = () => {}
  let clickableMeshes = []

  if (shopId === 'panfried') {
    const { floor, woodMat } = buildShell(scene, {
      bgHex: '#f3e7d5',
      floorColor: '#8d908e',
      tileAltColor: '#7b7f7e',
      wallColor: '#faf5ea',
      wainscotColor: '#6b422d',
      timberColor: '#4c2e20',
      trimColor: '#9c968b'
    })
    clickableMeshes = [floor]

    const plaque = makePlaqueMesh('姑苏生煎', '听声起锅 · 灶台帮工', '#2e2019', '#e8b956')
    plaque.position.set(0, 2.32, -2.68)
    scene.add(plaque)

    // Two warm red palace lanterns
    for (const lx of [-1.85, 1.85]) {
      const lan = makeLantern(0xc8422e, 0xe8b956)
      lan.position.set(lx, 2.38, -2.05)
      scene.add(lan)
    }

    // Chestnut明档 counter
    const counterMat = clayMat('#5c3826', { roughness: 0.78 })
    const stoneTopMat = clayMat('#ded6c8', { roughness: 0.80 })
    addMesh(scene, 'counter_body', makeRoundedBox(5.1, 0.86, 1.12, 0.05, 2), counterMat, 0, 0.43, -1.52)
    addMesh(scene, 'counter_top', makeRoundedBox(5.22, 0.09, 1.22, 0.035, 2), stoneTopMat, 0, 0.89, -1.52)

    // Left 3-tier bamboo steamer tower + saucer stack
    const bambooMat = clayMat('#cfa468', { roughness: 0.84 })
    const bambooRimMat = clayMat('#9a6d3a', { roughness: 0.82 })
    for (let t = 0; t < 3; t++) {
      addMesh(scene, 'steamer_tier_' + t, makeRoundedCyl(0.32, 0.32, 0.16, 18), bambooMat, -1.72, 1.01 + t * 0.17, -1.48)
      addMesh(scene, 'steamer_rim_' + t, makeClayTorus(0.325, 0.02, 8, 24), bambooRimMat, -1.72, 1.08 + t * 0.17, -1.48, Math.PI / 2)
    }
    addMesh(scene, 'steamer_lid', makeClaySphere(0.31, 16, 10), bambooMat, -1.72, 1.46, -1.48)
    scene.children.at(-1).scale.set(1, 0.32, 1)

    const porcelainMat = clayMat('#edf3f4', { roughness: 0.68 })
    const blueRimMat = clayMat('#356791', { roughness: 0.72 })
    for (let s = 0; s < 4; s++) {
      addMesh(scene, 'plate_stack_' + s, makeClayBowl(0.15, 0.05, 16), s % 2 ? porcelainMat : blueRimMat, -1.08, 0.94 + s * 0.04, -1.36)
    }

    // Hero cast-iron skillet with 14 plump clay buns, wooden lid, steam bubbles, garnish
    const skilletGroup = new THREE.Group()
    skilletGroup.position.set(0.05, 0.94, -1.38)
    scene.add(skilletGroup)

    const ironMat = clayMat('#2a2d32', { roughness: 0.45, metalness: 0.24 })
    addMesh(skilletGroup, 'skillet_base', makeRoundedCyl(0.68, 0.64, 0.14, 24), ironMat, 0, 0.07, 0)
    addMesh(skilletGroup, 'skillet_rim', makeClayTorus(0.66, 0.042, 10, 28), ironMat, 0, 0.13, 0, Math.PI / 2)
    addMesh(skilletGroup, 'skillet_oil', makeRoundedCyl(0.60, 0.60, 0.02, 22), clayMat('#c99442', { roughness: 0.48 }), 0, 0.105, 0, 0, 0, 0, false)

    const rawColor = new THREE.Color('#f7eed6')
    const goldenColor = new THREE.Color('#df9238')
    const bunGeo = makeClaySphere(0.095, 12, 9)
    bunGeo.scale(1, 0.74, 1)
    const bunEntries = []
    const bunCoords = [[0, 0]]
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      bunCoords.push([Math.cos(a) * 0.22, Math.sin(a) * 0.22])
    }
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.25
      bunCoords.push([Math.cos(a) * 0.44, Math.sin(a) * 0.44])
    }
    const greenScallionMat = clayMat('#459944', { roughness: 0.80 })
    const sesameMat = clayMat('#2b241d', { roughness: 0.82 })
    const speckGeo = makeClaySphere(0.015, 8, 6)
    const garnishGroup = new THREE.Group()
    garnishGroup.visible = false
    skilletGroup.add(garnishGroup)

    bunCoords.forEach(([bx, bz], idx) => {
      const mat = clayMat('#f7eed6', { roughness: 0.78 })
      const bun = addMesh(skilletGroup, 'bun_' + idx, bunGeo, mat, bx, 0.155, bz)
      bunEntries.push({ mesh: bun, mat, baseY: 0.155, phase: idx * 0.65 })
      addMesh(garnishGroup, 'scallion_' + idx, speckGeo, greenScallionMat, bx + 0.02, 0.225, bz - 0.01)
      addMesh(garnishGroup, 'sesame_' + idx, speckGeo, sesameMat, bx - 0.02, 0.222, bz + 0.02)
    })

    // Liftable wooden lid
    const lidGroup = new THREE.Group()
    lidGroup.position.set(0, 0.62, -0.32)
    skilletGroup.add(lidGroup)
    const lidMat = clayMat('#b87c47', { roughness: 0.78 })
    addMesh(lidGroup, 'skillet_lid', makeRoundedCyl(0.66, 0.68, 0.05, 22), lidMat, 0, 0, 0)
    addMesh(lidGroup, 'skillet_lid_knob', makeRoundedCyl(0.06, 0.08, 0.10, 12), clayMat('#663e27'), 0, 0.07, 0)

    // 12 clay steam bubbles
    const steamMat = clayMat('#ffffff', { roughness: 0.88, transparent: true, opacity: 0.78 })
    const steamGeo = makeClaySphere(0.058, 10, 8)
    const steamBubbles = []
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      const r = 0.15 + (i % 3) * 0.15
      const b = addMesh(skilletGroup, 'steam_' + i, steamGeo, steamMat, Math.cos(a) * r, 0.28 + (i % 4) * 0.12, Math.sin(a) * r, 0, 0, 0, false)
      steamBubbles.push({ mesh: b, phase: i / 12, rx: Math.cos(a) * r, rz: Math.sin(a) * r })
    }

    // Right seasoning jars + cash box
    addMesh(scene, 'jar_1', makeRoundedCyl(0.08, 0.09, 0.18, 14), clayMat('#c75a3a'), 1.38, 1.02, -1.42)
    addMesh(scene, 'jar_2', makeRoundedCyl(0.08, 0.09, 0.16, 14), clayMat('#d6a545'), 1.62, 1.01, -1.42)
    addMesh(scene, 'cash_box', makeRoundedBox(0.42, 0.20, 0.30, 0.03, 1), clayMat('#7c4d32'), 2.02, 1.03, -1.42)

    // Front 2 square tables + stools
    const tableWood = clayMat('#7a4b30', { roughness: 0.80 })
    const stoolWood = clayMat('#9b6946', { roughness: 0.82 })
    for (const tx of [-2.15, 2.15]) {
      const tGroup = makeTableAndStools(tableWood, stoolWood, false)
      tGroup.position.set(tx, 0, 0.75)
      scene.add(tGroup)
    }

    obstacles = [
      { minX: -2.75, maxX: 2.75, minZ: -2.4, maxZ: -0.78 },
      { minX: -2.95, maxX: -1.35, minZ: 0.05, maxZ: 1.45 },
      { minX: 1.35, maxX: 2.95, minZ: 0.05, maxZ: 1.45 }
    ]
    hotspots = [
      { id: 'work', kind: 'action', label: '生煎灶台 · 尝鲜或帮厨（可跳过手操）', labelEn: 'Bun Skillet · Eat or Tend Batch', x: 0.05, z: -0.45, radius: 0.9, focus: { x: 0.05, y: 0.98, z: -1.38 } },
      { id: 'gossip_table', kind: 'inspect', label: '早茶拼桌 · 偷听邻桌街坊风声', labelEn: 'Morning-Tea Table · Overhear Alley Rumors', x: -1.08, z: 0.75, radius: 0.85, focus: { x: -2.15, y: 0.82, z: 0.75 } },
      { id: 'exit', kind: 'exit', label: '走出店铺 · 回到平江路', labelEn: 'Step Out onto Pingjiang Road', x: 0, z: 2.22, radius: 0.65, focus: { x: 0, y: 0.45, z: 2.22 } }
    ]
    npcSpecs = [
      { id: 'panfried_keeper', kind: 'shopkeeper', x: -0.88, y: 0.24, z: -2.25, yaw: 0.1, hotspotId: 'work' },
      { id: 'panfried_uncle', kind: 'suzhou_uncle', x: -2.15, y: 0, z: -0.12, yaw: 0.35, hotspotId: 'gossip_table' }
    ]

    const skilletTarget = { lidClosed: false, brownness: 0.25, steamBoost: 0.7, garnish: false }
    const skilletCur = { lidY: 0.62, lidRotX: -0.68, brownness: 0.25, steamBoost: 0.7 }

    setSkilletState = next => {
      if (typeof next.lidClosed === 'boolean') skilletTarget.lidClosed = next.lidClosed
      if (typeof next.brownness === 'number') skilletTarget.brownness = THREE.MathUtils.clamp(next.brownness, 0, 1)
      if (typeof next.steamBoost === 'number') skilletTarget.steamBoost = THREE.MathUtils.clamp(next.steamBoost, 0.2, 2.2)
      if (typeof next.garnish === 'boolean') {
        skilletTarget.garnish = next.garnish
        garnishGroup.visible = next.garnish
      }
    }

    onUpdateRoom = (dt, simTime) => {
      const k = Math.min(1, dt * 8)
      const wantLidY = skilletTarget.lidClosed ? 0.245 : 0.64
      const wantLidRot = skilletTarget.lidClosed ? 0 : -0.72
      skilletCur.lidY += (wantLidY - skilletCur.lidY) * k
      skilletCur.lidRotX += (wantLidRot - skilletCur.lidRotX) * k
      skilletCur.brownness += (skilletTarget.brownness - skilletCur.brownness) * Math.min(1, dt * 5)
      skilletCur.steamBoost += (skilletTarget.steamBoost - skilletCur.steamBoost) * k

      lidGroup.position.set(0, skilletCur.lidY, skilletTarget.lidClosed ? 0 : -0.34)
      lidGroup.rotation.x = skilletCur.lidRotX

      for (const b of bunEntries) {
        b.mat.color.copy(rawColor).lerp(goldenColor, skilletCur.brownness)
        const sizzle = skilletCur.steamBoost > 1 ? Math.sin(simTime * 11 + b.phase) * 0.01 : 0
        b.mesh.position.y = b.baseY + Math.max(0, sizzle)
      }
      for (const s of steamBubbles) {
        const cyc = (simTime * 0.45 * skilletCur.steamBoost + s.phase) % 1
        const minY = skilletTarget.lidClosed ? 0.30 : 0.25
        const radialScale = skilletTarget.lidClosed ? 1.25 : 1.0
        s.mesh.position.set(
          s.rx * radialScale + Math.sin(simTime * 2.2 + s.phase * 6) * 0.05,
          minY + cyc * 0.68,
          s.rz * radialScale
        )
        const sc = 0.55 + Math.sin(cyc * Math.PI) * 0.85
        s.mesh.scale.setScalar(sc)
      }
    }
  } else if (shopId === 'sweetsoup') {
    const { floor, woodMat } = buildShell(scene, {
      bgHex: '#e8efe9',
      floorColor: '#c9a67a',
      tileAltColor: '#8ba89c',
      wallColor: '#faf7ef',
      wainscotColor: '#5c4132',
      timberColor: '#452e22',
      trimColor: '#c4b89d'
    })
    clickableMeshes = [floor]

    const plaque = makePlaqueMesh('姑苏糖水', '六宫格浇头 · 红铜糖粥', '#1f4e45', '#f3d98f')
    plaque.position.set(-0.6, 2.32, -2.68)
    scene.add(plaque)

    // Celadon pendant lamps
    for (const lx of [-1.4, 0.85]) {
      const lamp = makeLantern(0x5ea395, 0xf2d98f)
      lamp.position.set(lx, 2.42, -1.65)
      scene.add(lamp)
    }

    // East wall Suzhou carved lattice window + bamboo courtyard suggestion
    const win = makeLatticeWindow(woodMat, clayMat('#fff9e2', { roughness: 0.72, emissive: 0xffe8b0, emissiveIntensity: 0.48 }), 2.35, 1.48)
    win.rotation.y = -Math.PI / 2
    win.position.set(3.40, 1.72, 0.25)
    scene.add(win)

    const bambooStemMat = clayMat('#6da859', { roughness: 0.78 })
    for (const bz of [-0.25, 0.45, 0.82]) {
      addMesh(scene, 'window_bamboo', makeRoundedCyl(0.032, 0.04, 1.35, 10), bambooStemMat, 3.31, 1.70, bz, 0, 0, 0.08, false)
    }

    // North 6-grid topping bar + red-copper porridge pot + ceramic yogurt bottles
    const barMat = clayMat('#7c5238', { roughness: 0.78 })
    const topMat = clayMat('#f4ecdb', { roughness: 0.76 })
    addMesh(scene, 'bar_body', makeRoundedBox(3.75, 0.86, 1.12, 0.05, 2), barMat, -0.72, 0.43, -1.62)
    addMesh(scene, 'bar_top', makeRoundedBox(3.86, 0.09, 1.22, 0.035, 2), topMat, -0.72, 0.89, -1.62)

    const toppingColors = ['#58b37b', '#f4ebd4', '#d8584a', '#7c3c24', '#86be69', '#f0bd48']
    const bowlGeo = makeClayBowl(0.16, 0.11, 16)
    const fillGeo = makeClaySphere(0.11, 12, 8)
    fillGeo.scale(1, 0.45, 1)
    for (let i = 0; i < 6; i++) {
      const col = i % 3
      const row = Math.floor(i / 3)
      const bx = -1.98 + col * 0.40
      const bz = -1.80 + row * 0.36
      addMesh(scene, 'topping_bowl_' + i, bowlGeo, clayMat('#e6efe9', { roughness: 0.72 }), bx, 0.935, bz)
      addMesh(scene, 'topping_fill_' + i, fillGeo, clayMat(toppingColors[i]), bx, 0.99, bz)
    }

    // Red-copper porridge pot with gentle steam
    const copperMat = clayMat('#b85934', { roughness: 0.44, metalness: 0.24 })
    addMesh(scene, 'copper_pot', makeRoundedCyl(0.28, 0.24, 0.28, 18), copperMat, -0.35, 1.08, -1.58)
    addMesh(scene, 'copper_rim', makeClayTorus(0.28, 0.03, 8, 22), copperMat, -0.35, 1.21, -1.58, Math.PI / 2)
    addMesh(scene, 'copper_soup', makeRoundedCyl(0.25, 0.25, 0.03, 18), clayMat('#8a4220', { roughness: 0.50 }), -0.35, 1.19, -1.58, 0, 0, 0, false)
    const potSteamMat = clayMat('#ffffff', { roughness: 0.88, transparent: true, opacity: 0.72 })
    const potSteamGeo = makeClaySphere(0.042, 8, 6)
    const potSteams = []
    for (let i = 0; i < 6; i++) {
      const m = addMesh(scene, 'pot_steam_' + i, potSteamGeo, potSteamMat, -0.35, 1.3 + i * 0.08, -1.58, 0, 0, 0, false)
      potSteams.push({ mesh: m, phase: i / 6 })
    }

    // 4 red-cord white porcelain yogurt bottles
    const bottleMat = clayMat('#f6f8fa', { roughness: 0.62 })
    const capRedMat = clayMat('#cf4636', { roughness: 0.78 })
    for (let b = 0; b < 4; b++) {
      const bx = 0.22 + b * 0.22
      const bz = -1.54 + (b % 2) * 0.16
      addMesh(scene, 'yogurt_bottle_' + b, makeRoundedCyl(0.055, 0.072, 0.19, 14), bottleMat, bx, 1.03, bz)
      addMesh(scene, 'yogurt_cap_' + b, makeRoundedCyl(0.058, 0.058, 0.03, 12), capRedMat, bx, 1.13, bz)
    }

    // Two east window round tables
    const tableWood = clayMat('#8e5a38', { roughness: 0.80 })
    const seatWood = clayMat('#b88459', { roughness: 0.82 })
    const npcTable = makeTableAndStools(tableWood, seatWood, true)
    npcTable.position.set(2.05, 0, -0.35)
    scene.add(npcTable)

    const playerTable = makeTableAndStools(tableWood, seatWood, true)
    playerTable.position.set(1.95, 0, 1.08)
    scene.add(playerTable)

    // 4 switchable served 3D dishes on playerTable
    const dishRoot = new THREE.Group()
    dishRoot.position.set(1.95, 0.70, 1.08)
    scene.add(dishRoot)

    const dishModels = {}
    const makeBowlDish = (name, bowlCol, soupCol, toppingCol) => {
      const g = new THREE.Group()
      addMesh(g, name + '_bowl', makeClayBowl(0.15, 0.10, 16), clayMat(bowlCol, { roughness: 0.68 }), 0, 0, 0)
      addMesh(g, name + '_soup', makeRoundedCyl(0.125, 0.10, 0.03, 14), clayMat(soupCol, { roughness: 0.52 }), 0, 0.068, 0, 0, 0, 0, false)
      addMesh(g, name + '_garnish', makeClaySphere(0.045, 10, 8), clayMat(toppingCol), 0, 0.09, 0)
      g.visible = false
      dishRoot.add(g)
      return g
    }
    dishModels.mung_bean = makeBowlDish('mung_bean', '#e6f1ee', '#67bd86', '#f2e8cc')
    dishModels.osmanthus_porridge = makeBowlDish('osmanthus_porridge', '#f4ead7', '#9c4e28', '#f2bd46')
    dishModels.gorgon_soup = makeBowlDish('gorgon_soup', '#f5f0e2', '#e8b959', '#fff7e6')

    const yogGroup = new THREE.Group()
    addMesh(yogGroup, 'served_yogurt_body', makeRoundedCyl(0.068, 0.088, 0.22, 16), bottleMat, 0, 0.11, 0)
    addMesh(yogGroup, 'served_yogurt_cap', makeRoundedCyl(0.072, 0.072, 0.035, 14), capRedMat, 0, 0.225, 0)
    addMesh(yogGroup, 'served_yogurt_spoon', makeRoundedBox(0.025, 0.18, 0.016, 0.008, 1), clayMat('#e8dec6'), 0.12, 0.02, 0.04, Math.PI / 2, 0, 0.4)
    yogGroup.visible = false
    dishRoot.add(yogGroup)
    dishModels.ceramic_yogurt = yogGroup

    let dishPop = 1
    serveDish = itemId => {
      for (const [id, grp] of Object.entries(dishModels)) {
        grp.visible = id === itemId
      }
      dishPop = 0.05
      return { x: 1.05, z: 1.08, yaw: Math.PI * 0.5 }
    }

    obstacles = [
      { minX: -2.85, maxX: 1.35, minZ: -2.4, maxZ: -0.82 },
      { minX: 1.35, maxX: 2.95, minZ: -1.05, maxZ: 0.30 },
      { minX: 1.35, maxX: 2.95, minZ: 0.48, maxZ: 1.68 }
    ]
    hotspots = [
      { id: 'order', kind: 'action', label: '六宫格吧台 · 点姑苏甜品', x: -0.45, z: -0.45, radius: 0.9, focus: { x: -0.45, y: 0.95, z: -1.5 } },
      { id: 'exit', kind: 'exit', label: '走出店铺 · 回到平江路', x: 0, z: 2.22, radius: 0.65, focus: { x: 0, y: 0.45, z: 2.22 } }
    ]
    npcSpecs = [
      { id: 'sweetsoup_keeper', kind: 'shopkeeper', x: -0.95, y: 0.24, z: -2.25, yaw: 0.05, hotspotId: 'order' },
      { id: 'sweetsoup_guest', kind: 'hanfu_girl', x: 2.55, y: 0, z: -0.35, yaw: -Math.PI * 0.5 }
    ]

    onUpdateRoom = (dt, simTime) => {
      if (dishPop < 1) {
        dishPop = Math.min(1, dishPop + dt * 4.5)
        const ease = 1 - Math.pow(1 - dishPop, 3)
        dishRoot.scale.setScalar(0.35 + 0.65 * ease)
      }
      for (const s of potSteams) {
        const cyc = (simTime * 0.4 + s.phase) % 1
        s.mesh.position.set(-0.35 + Math.sin(simTime * 2 + s.phase * 6) * 0.06, 1.24 + cyc * 0.45, -1.58)
        s.mesh.scale.setScalar(0.5 + Math.sin(cyc * Math.PI) * 0.7)
      }
    }
  } else if (shopId === 'suzhoufan') {
    const { floor, woodMat } = buildShell(scene, {
      bgHex: '#f1ebdd',
      floorColor: '#c7a072',
      tileAltColor: '#b99062',
      wallColor: '#faf6ec',
      wainscotColor: '#64402c',
      timberColor: '#482d20',
      trimColor: '#c9bc9f'
    })
    clickableMeshes = [floor]

    const plaque = makePlaqueMesh('姑苏苏扇', '空白折扇 · 绘扇描金', '#3a271c', '#e8b956')
    plaque.position.set(-0.1, 2.34, -2.68)
    scene.add(plaque)

    // North-east begonia lattice window
    const win = makeLatticeWindow(woodMat, clayMat('#fff8e2', { roughness: 0.74, emissive: 0xffeba8, emissiveIntensity: 0.42 }), 1.75, 1.32)
    win.position.set(2.15, 1.78, -2.66)
    scene.add(win)

    const lan = makeLantern(0xd6963e, 0x5c3622)
    lan.position.set(-1.95, 2.38, -2.05)
    scene.add(lan)

    // West & North-west display racks holding 7 sculpted clay folding fans
    const rackMat = clayMat('#663e28', { roughness: 0.78 })
    addMesh(scene, 'west_rack_back', makeRoundedBox(0.34, 2.05, 2.75, 0.04, 2), rackMat, -3.22, 1.05, -0.5)
    const shelfGeo = makeRoundedBox(0.42, 0.06, 2.65, 0.02, 1)
    for (const sy of [0.58, 1.16, 1.72]) {
      addMesh(scene, 'west_rack_shelf', shelfGeo, rackMat, -3.14, sy, -0.5)
    }
    const fanPalette = ['#f8eed4', '#d8e7e1', '#f3d9cf', '#f6e4b8', '#e6e8f2', '#efe3c6', '#e4eed8']
    const ribMat = clayMat('#7c4c2e', { roughness: 0.76 })
    for (let i = 0; i < 7; i++) {
      const row = i < 4 ? 1 : 2
      const col = i < 4 ? i : i - 4
      const fProp = makeFoldingFanProp(ribMat, clayMat(fanPalette[i], { roughness: 0.80 }), 0.78)
      fProp.rotation.y = Math.PI / 2
      fProp.position.set(-3.04, row === 1 ? 1.24 : 1.80, -1.42 + col * 0.62)
      scene.add(fProp)
    }

    // Central Suzhou elm painting desk
    const deskMat = clayMat('#9b653d', { roughness: 0.78 })
    addMesh(scene, 'desk_top', makeRoundedBox(2.30, 0.08, 1.00, 0.035, 2), deskMat, -0.2, 0.78, -0.75)
    const legGeo = makeRoundedBox(0.10, 0.76, 0.10, 0.03, 1)
    for (const [lx, lz] of [[-1.22, -1.12], [0.82, -1.12], [-1.22, -0.38], [0.82, -0.38]]) {
      addMesh(scene, 'desk_leg', legGeo, deskMat, lx, 0.38, lz)
    }

    // Desk accessories: blank xuan-paper fan, inkstone, brush rack, celadon water pot, 3 pigment dishes
    const deskFan = makeFoldingFanProp(ribMat, clayMat('#fbf5e4', { roughness: 0.84 }), 0.92)
    deskFan.rotation.x = -Math.PI / 2
    deskFan.position.set(-0.35, 0.84, -0.66)
    scene.add(deskFan)

    addMesh(scene, 'inkstone', makeRoundedBox(0.24, 0.04, 0.16, 0.015, 1), clayMat('#2b2f36', { roughness: 0.62 }), 0.25, 0.84, -0.72)
    addMesh(scene, 'water_pot', makeClayBowl(0.08, 0.09, 14), clayMat('#80b3a4', { roughness: 0.65 }), 0.56, 0.82, -0.78)
    addMesh(scene, 'brush_stand', makeRoundedBox(0.26, 0.22, 0.06, 0.015, 1), woodMat, 0.45, 0.93, -1.04)
    for (const [px, col] of [[0.14, '#3d8b80'], [0.32, '#e6a82e'], [0.50, '#d2524c']]) {
      addMesh(scene, 'pigment_dish', makeClayBowl(0.065, 0.032, 12), clayMat('#f6f2e8', { roughness: 0.70 }), px, 0.825, -0.52)
      addMesh(scene, 'pigment_fill', makeClaySphere(0.04, 10, 6), clayMat(col), px, 0.845, -0.52)
    }

    // East carved display pedestal holding player's custom canvas-textured folding fan
    const pedX = 2.25
    const pedZ = -0.85
    addMesh(scene, 'pedestal_base', makeRoundedBox(0.92, 0.82, 0.78, 0.05, 2), rackMat, pedX, 0.41, pedZ)
    addMesh(scene, 'pedestal_plinth', makeRoundedBox(0.68, 0.08, 0.46, 0.025, 1), clayMat('#d6b984', { roughness: 0.74 }), pedX, 0.86, pedZ)

    const displayGroup = new THREE.Group()
    displayGroup.position.set(pedX, 0.94, pedZ)
    displayGroup.rotation.y = -0.35
    scene.add(displayGroup)

    const displayFanMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.80,
      metalness: 0.02,
      side: THREE.DoubleSide
    })
    const displayLeafGeo = makeFanSectorGeo(0.18, 0.58, 2.05, 28, 0.012)
    const displayLeafMesh = new THREE.Mesh(displayLeafGeo, displayFanMat)
    displayLeafMesh.name = 'display_fan_leaf'
    displayLeafMesh.position.set(0, 0.02, 0.014)
    displayLeafMesh.castShadow = true
    displayLeafMesh.receiveShadow = true
    displayGroup.add(displayLeafMesh)

    const dRibGeo = makeRoundedBox(0.028, 0.58, 0.018, 0.008, 1)
    for (const a of [-0.95, -0.62, -0.30, 0, 0.30, 0.62, 0.95]) {
      const r = new THREE.Mesh(dRibGeo, ribMat)
      r.name = 'display_fan_rib'
      r.position.set(Math.sin(a) * 0.28, 0.02 + Math.cos(a) * 0.28, -0.012)
      r.rotation.z = -a
      r.castShadow = true
      displayGroup.add(r)
    }

    const pedestalSpot = new THREE.PointLight(0xffdca0, 0.9, 3.2, 1.5)
    pedestalSpot.position.set(pedX - 0.15, 1.85, pedZ + 0.55)
    pedestalSpot.castShadow = false
    scene.add(pedestalSpot)

    let activeTex = null
    setDisplayFanCanvas = canvas => {
      if (activeTex) {
        activeTex.dispose()
        activeTex = null
      }
      if (canvas) {
        activeTex = new THREE.CanvasTexture(canvas)
        activeTex.colorSpace = THREE.SRGBColorSpace
        activeTex.needsUpdate = true
        displayFanMat.map = activeTex
        displayFanMat.color.setHex(0xffffff)
        pedestalSpot.intensity = 1.45
      } else {
        displayFanMat.map = null
        displayFanMat.color.setHex(0xf9f1dc)
        pedestalSpot.intensity = 0.65
      }
      displayFanMat.needsUpdate = true
    }
    if (fanCanvas) setDisplayFanCanvas(fanCanvas)
    else setDisplayFanCanvas(null)

    obstacles = [
      { minX: -3.2, maxX: -2.1, minZ: -2.0, maxZ: 1.15 },
      { minX: -1.55, maxX: 1.15, minZ: -1.45, maxZ: -0.05 },
      { minX: 1.68, maxX: 2.85, minZ: -1.45, maxZ: -0.25 }
    ]
    hotspots = [
      { id: 'craft', kind: 'action', label: '原木画案 · 与老掌柜聊苏扇', x: -0.2, z: 0.35, radius: 0.95, focus: { x: -0.2, y: 0.95, z: -0.78 } },
      { id: 'gallery', kind: 'inspect', label: '新作木座 · 细赏绘扇陈列', x: 2.05, z: 0.15, radius: 0.85, focus: { x: 2.25, y: 1.16, z: -0.85 } },
      { id: 'exit', kind: 'exit', label: '走出店铺 · 回到平江路', x: 0, z: 2.22, radius: 0.65, focus: { x: 0, y: 0.45, z: 2.22 } }
    ]
    npcSpecs = [
      { id: 'suzhoufan_keeper', kind: 'shopkeeper', x: -0.2, y: 0.16, z: -1.78, yaw: 0.02, hotspotId: 'craft' }
    ]
  } else {
    const extra = populateExpandedRoom(shopId, scene, {
      clayMat, addMesh, makeRoundedBox, makeRoundedCyl, makeClaySphere, makeClayTorus,
      makeClayBowl, makePlaqueMesh, makeLantern, makeTableAndStools, makeLatticeWindow,
      makeFoldingFanProp, buildShell
    })
    Object.assign(bounds, extra.bounds)
    Object.assign(spawn, extra.spawn)
    obstacles = extra.obstacles
    hotspots = extra.hotspots
    npcSpecs = extra.npcSpecs
    clickableMeshes = extra.clickableMeshes
    onUpdateRoom = extra.onUpdateRoom
    setPlaqueText = extra.setPlaqueText
    setWaterBillText = extra.setWaterBillText
    setTimePeriod = extra.setTimePeriod
  }

  const { hotspotMeshes, rings } = buildHotspotMarkers(scene, hotspots)
  const { heroActor, npcs } = createHeroAndNpcs(scene, texBank, shadowTex, spawn, npcSpecs)
  for (const n of npcs) { if (n.hotspotId && n.mesh) hotspotMeshes.push(n.mesh) }
  const _rmP = setTimePeriod; setTimePeriod = p => { scene.userData.applyShellPeriod?.(p); _rmP?.(p) }
  const nav = buildWalkGrid(bounds, obstacles, 0.25)

  function update(dt, simTime, camYaw, camElev) {
    heroActor.updateView(camYaw, camElev)
    for (const npc of npcs) npc.updateView(camYaw, camElev)
    for (let i = 0; i < rings.length; i++) {
      const { ring } = rings[i]
      const pulse = 0.92 + 0.08 * Math.sin(simTime * 3.2 + i * 1.4)
      ring.scale.set(pulse, 1, pulse)
    }
    onUpdateRoom(dt, simTime)
  }

  function stats() {
    let triangles = 0
    let meshes = 0
    scene.traverse(obj => {
      if (!obj.isMesh) return
      meshes++
      const g = obj.geometry
      if (g.index) triangles += g.index.count / 3
      else if (g.getAttribute('position')) triangles += g.getAttribute('position').count / 3
    })
    return { triangles: Math.round(triangles), meshes }
  }

  return {
    id: shopId,
    scene,
    heroActor,
    npcs,
    spawn,
    bounds,
    obstacles,
    hotspots,
    clickableMeshes,
    hotspotMeshes,
    isWalkable: nav.isWalkable,
    clampWalk: nav.clampWalk,
    findPath: nav.findPath,
    update,
    setSkilletState,
    serveDish,
    setDisplayFanCanvas,
    setPlaqueText,
    setWaterBillText,
    setTimePeriod,
    stats
  }
}
