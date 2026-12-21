import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { gunzipSync } from 'fflate'
import { HD2DClayActor, createTextureBank, makeShadowTexture, wrapPi } from './hd2d.mjs'
import { SHOPS, SHOP_LIST } from './shop-rules.mjs'
import { buildShopInterior } from './shop-interiors.mjs'
import { openPanfriedMinigame } from './minigame-panfried.mjs'
import {
  openFanStoryDialog,
  openFanPaintMinigame,
  openFanInspectModal,
  serializeFanArt,
  deserializeFanArt,
  renderFanCanvas,
  FAN_W,
  FAN_H
} from './minigame-fan.mjs'

/* global PINGJIANG_BOOT */
const BOOT = PINGJIANG_BOOT
const NAV = BOOT.nav
const ACTORS = BOOT.actors

const CA = Math.cos(NAV.gridAngle)
const SA = Math.sin(NAV.gridAngle)
const SCALE = NAV.scale

function uvToWorld(u, v) {
  const xm = u * CA - v * SA
  const ym = u * SA + v * CA
  return { x: xm * SCALE, z: -ym * SCALE }
}

function worldToUV(x, z) {
  const xm = x / SCALE
  const ym = -z / SCALE
  return {
    u: xm * CA + ym * SA,
    v: -xm * SA + ym * CA
  }
}

function cellIndex(iu, iv) {
  if (iu < 0 || iu >= NAV.nu || iv < 0 || iv >= NAV.nv) return -1
  return iv * NAV.nu + iu
}

function cellY(iu, iv) {
  const idx = cellIndex(iu, iv)
  if (idx < 0) return -999
  return NAV.y[idx]
}

function isWalkableCell(iu, iv) {
  return cellY(iu, iv) > -900
}

function uvToCellFloat(u, v) {
  return {
    gu: (u - NAV.u0) / NAV.step,
    gv: (v - NAV.v0) / NAV.step
  }
}

function cellToUV(iu, iv) {
  return {
    u: NAV.u0 + iu * NAV.step,
    v: NAV.v0 + iv * NAV.step
  }
}

function isWalkableUV(u, v) {
  const { gu, gv } = uvToCellFloat(u, v)
  const iu = Math.round(gu)
  const iv = Math.round(gv)
  if (!isWalkableCell(iu, iv)) return false
  const i0 = Math.floor(gu)
  const j0 = Math.floor(gv)
  let ok = 0
  for (let dj = 0; dj <= 1; dj++) {
    for (let di = 0; di <= 1; di++) {
      if (isWalkableCell(i0 + di, j0 + dj)) ok++
    }
  }
  return ok >= 2
}

function nearestWalkableCell(u, v, maxRadius = 18) {
  const { gu, gv } = uvToCellFloat(u, v)
  const cU = THREE.MathUtils.clamp(Math.round(gu), 0, NAV.nu - 1)
  const cV = THREE.MathUtils.clamp(Math.round(gv), 0, NAV.nv - 1)
  if (isWalkableCell(cU, cV)) {
    const uv = cellToUV(cU, cV)
    return { iu: cU, iv: cV, u: uv.u, v: uv.v, y: cellY(cU, cV) }
  }
  let best = null
  let bestD2 = Infinity
  for (let r = 1; r <= maxRadius; r++) {
    for (let dv = -r; dv <= r; dv++) {
      for (let du = -r; du <= r; du++) {
        if (Math.abs(du) !== r && Math.abs(dv) !== r) continue
        const iu = cU + du
        const iv = cV + dv
        if (!isWalkableCell(iu, iv)) continue
        const uv = cellToUV(iu, iv)
        const d2 = (uv.u - u) * (uv.u - u) + (uv.v - v) * (uv.v - v)
        if (d2 < bestD2) {
          bestD2 = d2
          best = { iu, iv, u: uv.u, v: uv.v, y: cellY(iu, iv) }
        }
      }
    }
    if (best && r >= 2) break
  }
  return best
}

function sampleNavY(u, v) {
  const { gu, gv } = uvToCellFloat(u, v)
  const i0 = Math.floor(gu)
  const j0 = Math.floor(gv)
  const fx = THREE.MathUtils.clamp(gu - i0, 0, 1)
  const fv = THREE.MathUtils.clamp(gv - j0, 0, 1)
  const corners = [
    [i0, j0, (1 - fx) * (1 - fv)],
    [i0 + 1, j0, fx * (1 - fv)],
    [i0, j0 + 1, (1 - fx) * fv],
    [i0 + 1, j0 + 1, fx * fv]
  ]
  let wSum = 0
  let ySum = 0
  for (const [iu, iv, w] of corners) {
    const cy = cellY(iu, iv)
    if (cy > -900) {
      wSum += w
      ySum += cy * w
    }
  }
  if (wSum > 1e-4) return ySum / wSum
  const near = nearestWalkableCell(u, v, 8)
  return near ? near.y : 0.08
}

class MinHeap {
  constructor() { this.a = [] }
  push(node) {
    const a = this.a
    a.push(node)
    let i = a.length - 1
    while (i > 0) {
      const p = (i - 1) >> 1
      if (a[p].f <= a[i].f) break
      ;[a[p], a[i]] = [a[i], a[p]]
      i = p
    }
  }
  pop() {
    const a = this.a
    const top = a[0]
    const last = a.pop()
    if (a.length > 0) {
      a[0] = last
      let i = 0
      const n = a.length
      while (true) {
        let m = i
        const l = i * 2 + 1
        const r = l + 1
        if (l < n && a[l].f < a[m].f) m = l
        if (r < n && a[r].f < a[m].f) m = r
        if (m === i) break
        ;[a[m], a[i]] = [a[i], a[m]]
        i = m
      }
    }
    return top
  }
  get size() { return this.a.length }
}

function hasLineOfSightUV(u0, v0, u1, v1) {
  const dist = Math.hypot(u1 - u0, v1 - v0)
  const steps = Math.max(2, Math.ceil(dist / 0.18))
  let prevY = sampleNavY(u0, v0)
  for (let s = 1; s <= steps; s++) {
    const t = s / steps
    const u = u0 + (u1 - u0) * t
    const v = v0 + (v1 - v0) * t
    const { gu, gv } = uvToCellFloat(u, v)
    const iu = Math.round(gu)
    const iv = Math.round(gv)
    if (!isWalkableCell(iu, iv)) return false
    if (!isWalkableCell(Math.floor(gu), Math.floor(gv)) || !isWalkableCell(Math.ceil(gu), Math.ceil(gv))) {
      return false
    }
    const curY = cellY(iu, iv)
    if (Math.abs(curY - prevY) > 0.25) return false
    prevY = curY
  }
  return true
}

function findPathUV(uStart, vStart, uGoal, vGoal) {
  const start = nearestWalkableCell(uStart, vStart, 16)
  const goal = nearestWalkableCell(uGoal, vGoal, 16)
  if (!start || !goal) return null

  const N = NAV.nu * NAV.nv
  const sIdx = start.iv * NAV.nu + start.iu
  const gIdx = goal.iv * NAV.nu + goal.iu
  if (sIdx === gIdx) return [{ u: goal.u, v: goal.v }]

  const gScore = new Float32Array(N)
  gScore.fill(1e9)
  const parent = new Int32Array(N)
  parent.fill(-1)
  const closed = new Uint8Array(N)

  const h = (iu, iv) => {
    const dx = Math.abs(iu - goal.iu)
    const dy = Math.abs(iv - goal.iv)
    return (dx + dy) + (Math.SQRT2 - 2) * Math.min(dx, dy)
  }

  gScore[sIdx] = 0
  const open = new MinHeap()
  open.push({ idx: sIdx, f: h(start.iu, start.iv) })

  const dirs = [
    [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
    [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]
  ]

  let found = false
  while (open.size > 0) {
    const cur = open.pop()
    const cIdx = cur.idx
    if (closed[cIdx]) continue
    if (cIdx === gIdx) { found = true; break }
    closed[cIdx] = 1

    const ciu = cIdx % NAV.nu
    const civ = (cIdx / NAV.nu) | 0
    const cy = NAV.y[cIdx]

    for (const [du, dv, cost] of dirs) {
      const niu = ciu + du
      const niv = civ + dv
      if (!isWalkableCell(niu, niv)) continue
      if (du !== 0 && dv !== 0) {
        if (!isWalkableCell(ciu + du, civ) || !isWalkableCell(ciu, civ + dv)) continue
      }
      const nIdx = niv * NAV.nu + niu
      if (closed[nIdx]) continue
      const ny = NAV.y[nIdx]
      if (Math.abs(ny - cy) > 0.25) continue

      const ng = gScore[cIdx] + cost
      if (ng < gScore[nIdx]) {
        gScore[nIdx] = ng
        parent[nIdx] = cIdx
        open.push({ idx: nIdx, f: ng + h(niu, niv) })
      }
    }
  }

  if (!found) return null

  const rawPts = []
  let p = gIdx
  while (p !== -1 && p !== sIdx) {
    const iu = p % NAV.nu
    const iv = (p / NAV.nu) | 0
    rawPts.push(cellToUV(iu, iv))
    p = parent[p]
  }
  rawPts.push({ u: uStart, v: vStart })
  rawPts.reverse()

  const smoothed = []
  let anchor = 0
  while (anchor < rawPts.length - 1) {
    let farthest = rawPts.length - 1
    while (farthest > anchor + 1) {
      if (hasLineOfSightUV(rawPts[anchor].u, rawPts[anchor].v, rawPts[farthest].u, rawPts[farthest].v)) {
        break
      }
      farthest--
    }
    smoothed.push(rawPts[farthest])
    anchor = farthest
  }
  return smoothed
}

function decodeGlbBuffer(b64) {
  const binStr = atob(b64)
  const gzBytes = new Uint8Array(binStr.length)
  for (let i = 0; i < binStr.length; i++) gzBytes[i] = binStr.charCodeAt(i)
  const raw = gunzipSync(gzBytes)
  return raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)
}

async function mount(container, ctx) {
  container.innerHTML = `
    <canvas class="roam-canvas" aria-label="平江路北段 1:1 实景街区，左键点击寻路，左键拖拽平移，右键拖动换视角，滚轮缩放，按 Esc 返回大苏州全城"></canvas>
    <div class="roam-hud-top">
      <div class="roam-left">
        <button class="roam-exit-btn" id="roam-exit" title="返回大苏州全城 (Esc)">← 返回大苏州全城</button>
        <div class="roam-panel">
          <div class="roam-title" id="roam-title">平江路北段 · 1:1 实景街区</div>
          <div class="roam-sub" id="roam-pos">平江青石板街 · 海拔 0.18m</div>
          <div class="roam-life" id="roam-life"></div>
        </div>
      </div>
      <div class="roam-lm-wrap" id="roam-lm-bar">
        <button class="roam-pill active" id="roam-follow">跟随视角</button>
      </div>
    </div>
    <div class="roam-toast" id="roam-toast" role="status"></div>
    <div class="roam-boundary" id="roam-boundary" hidden>
      <span id="roam-boundary-text">已至平江路北口牌坊</span>
      <button id="roam-boundary-exit">返回大苏州全城</button>
    </div>
    <div class="roam-door-prompt" id="roam-door-prompt" hidden>
      <div class="roam-door-meta">
        <strong id="roam-door-title"></strong>
        <small id="roam-door-sub"></small>
      </div>
      <button type="button" id="roam-door-btn"></button>
    </div>
    <div class="roam-tasting" id="roam-tasting" hidden>
      <p id="roam-tasting-text"></p>
      <small>点击或稍候继续逛街</small>
    </div>
    <div class="roam-hud-bot">
      <div class="roam-hint" id="roam-hint">左键点击寻路 · 左键拖拽平移 · 右键/中键/Shift+左键转视角 · 滚轮缩放 · WASD 行走 · Esc 返回全城</div>
    </div>
    <div class="roam-modal" id="roam-modal" hidden></div>
    <div class="roam-curtain" id="roam-curtain"></div>
  `

  const canvas = container.querySelector('.roam-canvas')
  const exitBtn = container.querySelector('#roam-exit')
  const titleEl = container.querySelector('#roam-title')
  const posLabelEl = container.querySelector('#roam-pos')
  const lifeEl = container.querySelector('#roam-life')
  const followBtnEl = container.querySelector('#roam-follow')
  const lmWrap = container.querySelector('#roam-lm-bar')
  const toastEl = container.querySelector('#roam-toast')
  const boundaryEl = container.querySelector('#roam-boundary')
  const boundaryTextEl = container.querySelector('#roam-boundary-text')
  const boundaryExitBtn = container.querySelector('#roam-boundary-exit')
  const doorPromptEl = container.querySelector('#roam-door-prompt')
  const doorTitleEl = container.querySelector('#roam-door-title')
  const doorSubEl = container.querySelector('#roam-door-sub')
  const doorBtnEl = container.querySelector('#roam-door-btn')
  const tastingEl = container.querySelector('#roam-tasting')
  const tastingTextEl = container.querySelector('#roam-tasting-text')
  const hintEl = container.querySelector('#roam-hint')
  const modalEl = container.querySelector('#roam-modal')
  const curtainEl = container.querySelector('#roam-curtain')

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.85))
  renderer.setSize(window.innerWidth, window.innerHeight, false)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.04
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0xdfebf2)
  scene.fog = new THREE.Fog(0xe4ecf0, 48, 108)

  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.24

  scene.add(new THREE.HemisphereLight(0xfffcf5, 0xc7bdb0, 0.62))

  const sun = new THREE.DirectionalLight(0xfff1d8, 2.20)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.camera.near = 6
  sun.shadow.camera.far = 115
  const sBound = 24
  sun.shadow.camera.left = -sBound
  sun.shadow.camera.right = sBound
  sun.shadow.camera.top = sBound
  sun.shadow.camera.bottom = -sBound
  sun.shadow.bias = -0.00045
  sun.shadow.normalBias = 0.025
  scene.add(sun)
  scene.add(sun.target)

  function followSun(cx, cy, cz, force = false) {
    sun.position.set(cx - 28, cy + 44, cz + 22)
    sun.target.position.set(cx, cy, cz)
    sun.target.updateMatrixWorld()
    if (force) renderer.shadowMap.needsUpdate = true
  }

  // 解压确定性 gzip GLB（零网络请求）
  const glbBuffer = decodeGlbBuffer(BOOT.glbGzipBase64)
  const loader = new GLTFLoader()
  const gltf = await new Promise((resolve, reject) => loader.parse(glbBuffer, '', resolve, reject))

  const worldGroup = gltf.scene
  const clickableMeshes = []
  worldGroup.traverse(obj => {
    if (!obj.isMesh) return
    if (obj.name.includes('Clay') || (obj.material && obj.material.name === 'clay_vcol')) {
      obj.castShadow = true
      obj.receiveShadow = true
      clickableMeshes.push(obj)
    } else if (obj.name.includes('Water')) {
      obj.receiveShadow = true
    }
  })
  scene.add(worldGroup)

  // 复用主入口已解码的 8 张 HD-2D 精灵图
  const baseTex = createTextureBank(ctx.spriteImages)
  const shadowTex = makeShadowTexture()

  const heroActor = new HD2DClayActor({
    id: 'hero_18',
    kind: 'hero_18',
    frameTexs: [baseTex.hero_18, baseTex.hero_18_stepA, baseTex.hero_18_stepB],
    height: 1.08,
    facingYaw: ACTORS.heroSpawn.facingYaw,
    shadowTex
  })
  let heroU = ACTORS.heroSpawn.u
  let heroV = ACTORS.heroSpawn.v
  let heroY = sampleNavY(heroU, heroV)
  const syncHeroWorld = () => {
    const w = uvToWorld(heroU, heroV)
    heroY = sampleNavY(heroU, heroV)
    heroActor.group.position.set(w.x, heroY, w.z)
  }
  syncHeroWorld()
  scene.add(heroActor.group)

  const npcs = []
  ACTORS.boatmen.forEach((b, idx) => {
    const act = new HD2DClayActor({
      id: b.id,
      kind: 'boatman',
      frameTexs: [baseTex.boatman],
      height: 0.98,
      facingYaw: b.facingYaw,
      shadowTex,
      bobPhase: idx * 1.25
    })
    act.basePos = new THREE.Vector3(b.x, b.y, b.z)
    act.group.position.copy(act.basePos)
    scene.add(act.group)
    npcs.push(act)
  })

  ACTORS.shopkeepers.forEach((s, idx) => {
    const act = new HD2DClayActor({
      id: s.id,
      kind: 'shopkeeper',
      frameTexs: [baseTex.shopkeeper],
      height: 1.04,
      facingYaw: s.facingYaw,
      shadowTex,
      bobPhase: idx * 0.9
    })
    act.basePos = new THREE.Vector3(s.x, s.y, s.z)
    act.group.position.copy(act.basePos)
    scene.add(act.group)
    npcs.push(act)
  })

  ACTORS.ambient.forEach((a, idx) => {
    const tex = baseTex[a.kind] || baseTex.tea_tourist
    const h = a.kind === 'suzhou_uncle' ? 1.10 : 1.06
    const act = new HD2DClayActor({
      id: a.id,
      kind: a.kind,
      frameTexs: [tex],
      height: h,
      facingYaw: a.facingYaw,
      shadowTex,
      bobPhase: idx * 1.7
    })
    act.basePos = new THREE.Vector3(a.x, a.y, a.z)
    act.group.position.copy(act.basePos)
    scene.add(act.group)
    npcs.push(act)
  })

  const DOOR_TRIGGER_DIST = 1.18
  const shopDoorways = []
  const shopDoorHitMeshes = []
  const doorRingGeo = new THREE.TorusGeometry(0.38, 0.04, 8, 28)
  doorRingGeo.rotateX(Math.PI * 0.5)
  const doorGlowGeo = new THREE.CircleGeometry(0.34, 24)
  doorGlowGeo.rotateX(-Math.PI * 0.5)

  SHOP_LIST.forEach((shop, idx) => {
    const sk = ACTORS.shopkeepers.find(a => a.id === shop.actorId)
    if (!sk) return
    const skUV = worldToUV(sk.x, sk.z)
    const doorCell = nearestWalkableCell(skUV.u, skUV.v, 14)
    if (!doorCell) return
    const doorW = uvToWorld(doorCell.u, doorCell.v)

    const dRingMat = new THREE.MeshBasicMaterial({ color: 0xf4b644, transparent: true, opacity: 0.92 })
    const dRing = new THREE.Mesh(doorRingGeo, dRingMat)
    dRing.position.set(doorW.x, doorCell.y + 0.024, doorW.z)
    dRing.userData.shopId = shop.id
    scene.add(dRing)

    const dDiscMat = new THREE.MeshBasicMaterial({ color: 0xffe8a6, transparent: true, opacity: 0.34, depthWrite: false })
    const dDisc = new THREE.Mesh(doorGlowGeo, dDiscMat)
    dDisc.position.set(doorW.x, doorCell.y + 0.014, doorW.z)
    dDisc.userData.shopId = shop.id
    scene.add(dDisc)

    const npcAct = npcs.find(n => n.id === shop.actorId)
    if (npcAct) {
      npcAct.mesh.userData.shopId = shop.id
      shopDoorHitMeshes.push(npcAct.mesh)
    }
    shopDoorHitMeshes.push(dRing, dDisc)
    shopDoorways.push({
      shop,
      u: doorCell.u,
      v: doorCell.v,
      x: doorW.x,
      y: doorCell.y,
      z: doorW.z,
      ring: dRing,
      disc: dDisc,
      phase: idx * 1.4
    })
  })

  const targetMarker = new THREE.Group()
  const ringGeo = new THREE.RingGeometry(0.16, 0.24, 28)
  ringGeo.rotateX(-Math.PI * 0.5)
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xe8b956,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false
  })
  const ringMesh = new THREE.Mesh(ringGeo, ringMat)
  const dotGeo = new THREE.CircleGeometry(0.075, 20)
  dotGeo.rotateX(-Math.PI * 0.5)
  const dotMat = new THREE.MeshBasicMaterial({
    color: 0xf7efd8,
    transparent: true,
    opacity: 0.9,
    depthWrite: false
  })
  targetMarker.add(ringMesh, new THREE.Mesh(dotGeo, dotMat))
  targetMarker.visible = false
  scene.add(targetMarker)

  const camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.2, 220)
  let camYaw = 0.16
  let camElev = 0.42
  let camDist = 6.2
  let followCamera = true
  const camTarget = heroActor.group.position.clone().add(new THREE.Vector3(0, 0.52, 0))

  function updateCameraTransform() {
    const cd = Math.cos(camElev) * camDist
    const cy = Math.sin(camElev) * camDist
    camera.position.set(
      camTarget.x + Math.sin(camYaw) * cd,
      camTarget.y + cy,
      camTarget.z + Math.cos(camYaw) * cd
    )
    camera.lookAt(camTarget)
  }
  updateCameraTransform()
  followSun(heroActor.group.position.x, heroActor.group.position.y, heroActor.group.position.z, true)

  let active = true
  let rafId = 0
  let activePath = []
  let walkAccum = 0
  let isMoving = false
  let stepCycleIndex = 0
  let simTime = 0
  let heroLockFrame = null
  const WALK_SPEED_BL = 2.05
  const STEP_HALF_BL = 0.18
  const SEQ = [0, 1, 0, 2]

  let mode = 'street'
  let currentShopId = null
  let currentInterior = null
  const interiorCache = new Map()
  let savedStreetCam = null
  let nearShopId = null
  let pendingDoorShopId = null

  let activeModal = null
  let modalOpen = false
  let tastingTimer = 0
  let onTastingWalkArrive = null
  let intHeroX = 0
  let intHeroZ = 1.45
  let intPath = []
  let intWalkAccum = 0
  let intIsMoving = false
  let intPendingHotspot = null
  let savedInteriorCam = null
  let nearHotspot = null
  let curtainTimer = 0

  let lastLandmarkId = null
  let toastTimer = 0

  function showToast(msg, dur = 2.8) {
    toastEl.textContent = msg
    toastEl.classList.add('show')
    toastTimer = dur
  }

  function playCurtain() {
    curtainEl.classList.add('active')
    if (curtainTimer) clearTimeout(curtainTimer)
    curtainTimer = setTimeout(() => curtainEl.classList.remove('active'), 210)
  }

  function syncLifeBar() {
    if (!ctx.getLifeSummary) return
    const info = ctx.getLifeSummary()
    lifeEl.textContent = `第 ${info.day} 天 ${info.timeText} · ${info.cash} 币 · 精力 ${info.energy} · 画艺 ${info.art}`
  }
  syncLifeBar()

  const lmBtns = []
  for (const lm of ACTORS.landmarks) {
    const btn = document.createElement('button')
    btn.className = 'roam-pill roam-lm-btn'
    btn.dataset.id = lm.id
    btn.textContent = lm.name
    btn.addEventListener('click', () => {
      if (mode === 'interior') return
      followCamera = true
      pendingDoorShopId = null
      walkToUV(lm.u, lm.v)
      showToast('前往 · ' + lm.name, 2.0)
    })
    lmWrap.appendChild(btn)
    lmBtns.push(btn)
  }

  const shopPills = []
  for (const d of shopDoorways) {
    const btn = document.createElement('button')
    btn.className = 'roam-pill roam-shop-pill'
    btn.dataset.shop = d.shop.id
    btn.innerHTML = `<span class="shop-badge">${d.shop.badge}</span>${d.shop.shortName}`
    btn.addEventListener('click', () => {
      if (mode === 'interior') return
      const hp = heroActor.group.position
      if (Math.hypot(hp.x - d.x, hp.z - d.z) <= DOOR_TRIGGER_DIST) {
        enterShop(d.shop.id)
      } else {
        followCamera = true
        pendingDoorShopId = d.shop.id
        walkToUV(d.u, d.v)
        showToast('前往 · ' + d.shop.name, 2.2)
      }
    })
    lmWrap.appendChild(btn)
    shopPills.push(btn)
  }

  function hideTasting() {
    tastingTimer = 0
    tastingEl.hidden = true
  }
  tastingEl.addEventListener('click', hideTasting)

  function restoreInteriorCamera() {
    if (!savedInteriorCam) return
    camYaw = savedInteriorCam.camYaw
    camElev = savedInteriorCam.camElev
    camDist = savedInteriorCam.camDist
    followCamera = savedInteriorCam.followCamera
    camTarget.copy(savedInteriorCam.target)
    savedInteriorCam = null
    updateCameraTransform()
    renderNow()
  }

  function closeActiveModal() {
    if (!modalOpen && !activeModal) return
    activeModal?.close?.()
    activeModal = null
    modalOpen = false
    modalEl.classList.remove('dock-bottom')
    modalEl.innerHTML = ''
    modalEl.hidden = true
    restoreInteriorCamera()
    updateHUD()
  }

  function syncFanDisplayInRoom() {
    const fanRoom = interiorCache.get('suzhoufan')
    if (!fanRoom) return
    const savedArt = deserializeFanArt(ctx.loadFanArt?.())
    const keepsakes = ctx.getLifeState?.()?.keepsakes || []
    if (savedArt || keepsakes.includes('suzhou_fan')) {
      const c = document.createElement('canvas')
      c.width = FAN_W
      c.height = FAN_H
      renderFanCanvas(c, savedArt, { showGuide: false, showBloomHints: false, showStampHint: false })
      fanRoom.setDisplayFanCanvas(c)
    } else {
      fanRoom.setDisplayFanCanvas(null)
    }
  }

  function openSimpleCard({ title, subtitle = '', bodyHtml, actionsHtml, onMount }) {
    closeActiveModal()
    modalOpen = true
    modalEl.classList.remove('dock-bottom')
    modalEl.hidden = false
    keys.clear()
    modalEl.innerHTML = `
      <div class="shop-card" role="dialog" aria-label="${title}">
        <div class="shop-card-head">
          <div><h3>${title}</h3>${subtitle ? `<small>${subtitle}</small>` : ''}</div>
          <button type="button" class="shop-close-sm" id="sc-close" aria-label="关闭">×</button>
        </div>
        <div class="shop-card-body">${bodyHtml}</div>
        <div class="shop-card-foot">${actionsHtml}</div>
      </div>
    `
    modalEl.querySelector('#sc-close')?.addEventListener('click', closeActiveModal)
    activeModal = {
      type: 'card',
      close: () => { modalEl.innerHTML = '' },
      handleKey: () => false
    }
    onMount?.(modalEl)
    updateHUD()
  }

  function openPanfriedFlow() {
    const p = ctx.previewShop?.({ shop: 'panfried', kind: 'work', option: 'good' })
    const used = ctx.getLifeState?.()?.shopCountsToday?.['panfried:work'] || 0
    const blocked = p && !p.ok
    openSimpleCard({
      title: '苏式生煎包铺 · 灶台帮工',
      subtitle: `生煎师傅（今日已打 ${used}/${SHOPS.panfried.dailyLimit} 班）`,
      bodyHtml: `
        <p>“正赶上早市人旺，替我盯一锅听声收汁、撒芝麻葱花，工钱现结！”</p>
        <div class="shop-chips">
          <span class="shop-chip">耗时 60 分</span>
          <span class="shop-chip">精力 -18</span>
          <span class="shop-chip accent">报酬 +18 ~ +34 币</span>
        </div>
        ${blocked ? `<p class="shop-warn">${p.why}</p>` : ''}
      `,
      actionsHtml: `
        <button type="button" class="shop-secondary" id="pf-preview-cancel">先逛逛</button>
        <button type="button" class="shop-primary" id="pf-preview-start" ${blocked ? 'disabled' : ''}>系上围裙开工</button>
      `,
      onMount: host => {
        host.querySelector('#pf-preview-cancel')?.addEventListener('click', closeActiveModal)
        host.querySelector('#pf-preview-start')?.addEventListener('click', () => {
          if (blocked) return
          savedInteriorCam = {
            camYaw,
            camElev,
            camDist,
            followCamera,
            target: camTarget.clone()
          }
          followCamera = false
          camTarget.set(0.05, 1.06, -1.38)
          camYaw = 0.08
          camElev = 0.56
          camDist = window.innerWidth < 720 ? 4.4 : 3.9
          updateCameraTransform()
          renderNow()

          modalOpen = true
          modalEl.classList.add('dock-bottom')
          modalEl.hidden = false
          const game = openPanfriedMinigame(modalEl, {
            onVisual: v => currentInterior?.setSkilletState(v),
            onCancel: () => {
              currentInterior?.setSkilletState({ lidClosed: false, brownness: 0.25, steamBoost: 0.7, garnish: false })
              closeActiveModal()
            },
            onComplete: ({ tier, score }) => {
              const res = ctx.commitShop?.({ shop: 'panfried', kind: 'work', option: tier })
              syncLifeBar()
              const tierInfo = SHOPS.panfried.workTiers[tier]
              if (res?.ok) {
                openSimpleCard({
                  title: `生煎出锅 · ${tierInfo.title}`,
                  subtitle: `火候评分 ${score} 分`,
                  bodyHtml: `
                    <p>“${tierInfo.comment}”</p>
                    <div class="shop-chips">
                      <span class="shop-chip accent">铜钱 +${tierInfo.cash}</span>
                      <span class="shop-chip">精力 -18</span>
                      <span class="shop-chip">耗时 +60 分</span>
                    </div>
                  `,
                  actionsHtml: `<button type="button" class="shop-primary" id="pf-done-ok">收下工钱</button>`,
                  onMount: h => h.querySelector('#pf-done-ok')?.addEventListener('click', () => {
                    currentInterior?.setSkilletState({ lidClosed: false, brownness: 0.25, steamBoost: 0.7, garnish: false })
                    closeActiveModal()
                  })
                })
                activeModal.type = 'panfried_result'
              } else {
                const retryP = ctx.previewShop?.({ shop: 'panfried', kind: 'work', option: tier })
                openSimpleCard({
                  title: '未能结算工钱',
                  bodyHtml: `<p class="shop-warn">${retryP?.why || '当前无法结算此次帮工。'}</p>`,
                  actionsHtml: `<button type="button" class="shop-primary" id="pf-fail-ok">知道了</button>`,
                  onMount: h => h.querySelector('#pf-fail-ok')?.addEventListener('click', closeActiveModal)
                })
              }
            }
          })
          activeModal = { type: 'panfried', ...game }
          updateHUD()
        })
      }
    })
    activeModal.type = 'panfried_preview'
  }

  function openSweetsoupFlow() {
    const items = SHOPS.sweetsoup.menu
    const previews = Object.fromEntries(items.map(it => [
      it.id,
      ctx.previewShop?.({ shop: 'sweetsoup', kind: 'buy', option: it.id }) || { ok: true, effectiveEnergy: it.energy, why: '', fullEnergyNote: '' }
    ]))
    const gridHtml = items.map(it => {
      const p = previews[it.id]
      const eText = p.fullEnergyNote ? '解馋微甜' : `精力 +${it.energy}`
      return `
        <button type="button" class="shop-menu-item" data-item="${it.id}" ${p.ok ? '' : 'disabled'}>
          <div class="shop-menu-top">
            <strong>${it.name}</strong>
            <span class="shop-price">${-it.cash} 币</span>
          </div>
          <p>${it.desc}</p>
          <div class="shop-menu-meta">
            <span>${it.mins} 分钟</span>
            <span class="shop-energy">${eText}</span>
          </div>
          ${p.ok ? (p.fullEnergyNote ? `<small class="shop-note">${p.fullEnergyNote}</small>` : '') : `<small class="shop-why">${p.why}</small>`}
        </button>
      `
    }).join('')

    openSimpleCard({
      title: '苏式绿豆汤糖水铺 · 点单木牌',
      subtitle: '绿豆汤掌柜 · 下单后请往东侧临窗木桌落座品尝',
      bodyHtml: `<div class="shop-menu-grid">${gridHtml}</div>`,
      actionsHtml: `<button type="button" class="shop-secondary" id="ss-cancel">再看看</button>`,
      onMount: host => {
        host.querySelector('#ss-cancel')?.addEventListener('click', closeActiveModal)
        host.querySelectorAll('[data-item]').forEach(btn => {
          btn.addEventListener('click', () => {
            const itemId = btn.dataset.item
            const item = SHOPS.sweetsoup.menuById[itemId]
            const p = previews[itemId]
            if (!item || !p?.ok) return
            const res = ctx.commitShop?.({ shop: 'sweetsoup', kind: 'buy', option: itemId, rev: p.rev })
            if (!res?.ok) {
              openSweetsoupFlow()
              return
            }
            syncLifeBar()
            closeActiveModal()
            const seat = currentInterior?.serveDish(itemId)
            if (seat) {
              const path = currentInterior.findPath(intHeroX, intHeroZ, seat.x, seat.z)
              intPath = path && path.length ? path : [{ x: seat.x, z: seat.z }]
              intPendingHotspot = null
              onTastingWalkArrive = () => {
                currentInterior.heroActor.facingYaw = seat.yaw
                const deltaText = p.effectiveEnergy > 0 ? `精力 +${p.effectiveEnergy}` : '清甜解馋'
                tastingTextEl.textContent = `${item.name} · ${item.bubble}（${deltaText}）`
                tastingEl.hidden = false
                tastingTimer = 3.6
              }
            }
            renderNow()
          })
        })
      }
    })
    activeModal.type = 'sweetsoup_menu'
  }

  function openSuzhoufanFlow(forceInspect = false) {
    const savedArt = deserializeFanArt(ctx.loadFanArt?.())
    const lifeState = ctx.getLifeState?.()
    const keepsakes = lifeState?.keepsakes || []
    const hasSavedFan = Boolean(savedArt || keepsakes.includes('suzhou_fan'))

    if (forceInspect) {
      closeActiveModal()
      modalOpen = true
      modalEl.hidden = false
      keys.clear()
      const modal = openFanInspectModal(modalEl, {
        artData: savedArt,
        onClose: closeActiveModal
      })
      activeModal = { type: 'fan_inspect', ...modal }
      updateHUD()
      return
    }

    const preview = ctx.previewShop?.({ shop: 'suzhoufan', kind: 'minigame', option: 'good' })
    closeActiveModal()
    modalOpen = true
    modalEl.hidden = false
    keys.clear()
    const story = openFanStoryDialog(modalEl, {
      lifeState,
      shopkeeperImg: ctx.spriteImages?.shopkeeper,
      preview,
      hasSavedFan,
      onClose: closeActiveModal,
      onInspectFan: () => openSuzhoufanFlow(true),
      onStartGame: ({ practice }) => {
        modalOpen = true
        modalEl.hidden = false
        const paint = openFanPaintMinigame(modalEl, {
          practice,
          onCancel: closeActiveModal,
          onComplete: ({ tier, score, artData, canvas: finishedCanvas }) => {
            ctx.saveFanArt?.(serializeFanArt(artData))
            currentInterior?.setDisplayFanCanvas(finishedCanvas)
            const tierInfo = SHOPS.suzhoufan.fanTiers[tier]

            if (!practice) {
              const res = ctx.commitShop?.({ shop: 'suzhoufan', kind: 'minigame', option: tier })
              syncLifeBar()
              if (res?.ok) {
                openSimpleCard({
                  title: `苏扇落架 · ${tierInfo.title}`,
                  subtitle: `绘扇评分 ${score} 分`,
                  bodyHtml: `
                    <p>“${tierInfo.comment}”</p>
                    <div class="shop-chips">
                      <span class="shop-chip accent">润笔费 +${tierInfo.cash} 币</span>
                      <span class="shop-chip accent">画艺 +1</span>
                      <span class="shop-chip">精力 -12 · 45 分</span>
                    </div>
                  `,
                  actionsHtml: `<button type="button" class="shop-primary" id="fan-view-3d">欣赏 3D 展架成品</button>`,
                  onMount: h => h.querySelector('#fan-view-3d')?.addEventListener('click', () => {
                    closeActiveModal()
                    followCamera = false
                    camTarget.set(1.65, 1.05, -0.78)
                    camYaw = -0.20
                    camElev = 0.36
                    camDist = window.innerWidth < 720 ? 5.6 : 4.2
                    updateCameraTransform()
                    renderNow()
                  })
                })
                activeModal.type = 'fan_result'
                return
              }
            }

            openSimpleCard({
              title: `自由练习成扇 · ${tierInfo.title}`,
              subtitle: `绘扇评分 ${score} 分 · 作品已陈列于东侧木座`,
              bodyHtml: `<p>“${tierInfo.comment}”<br><small>本次为自由练习，未消耗时间与精力，新扇面已实时挂上展架。</small></p>`,
              actionsHtml: `<button type="button" class="shop-primary" id="fan-view-3d">欣赏 3D 展架成品</button>`,
              onMount: h => h.querySelector('#fan-view-3d')?.addEventListener('click', () => {
                closeActiveModal()
                followCamera = false
                camTarget.set(1.65, 1.05, -0.78)
                camYaw = -0.20
                camElev = 0.36
                camDist = window.innerWidth < 720 ? 5.6 : 4.2
                updateCameraTransform()
                renderNow()
              })
            })
            activeModal.type = 'fan_result'
          }
        })
        activeModal = { type: 'fan_paint', ...paint }
        updateHUD()
      }
    })
    activeModal = { type: 'fan_story', ...story }
    updateHUD()
  }

  function triggerHotspot(hs) {
    if (!hs || mode !== 'interior' || !currentInterior) return
    if (hs.kind === 'exit') {
      exitShop()
      return
    }
    if (currentShopId === 'panfried') openPanfriedFlow()
    else if (currentShopId === 'sweetsoup') openSweetsoupFlow()
    else if (currentShopId === 'suzhoufan') openSuzhoufanFlow(hs.id === 'gallery')
  }

  function enterShop(shopId) {
    if (!SHOPS[shopId]) return false
    closeActiveModal()
    hideTasting()
    activePath = []
    targetMarker.visible = false
    pendingDoorShopId = null

    if (mode === 'street') {
      savedStreetCam = {
        camYaw,
        camElev,
        camDist,
        followCamera,
        target: camTarget.clone()
      }
    }

    let room = interiorCache.get(shopId)
    if (!room) {
      room = buildShopInterior(shopId, { texBank: baseTex, shadowTex })
      interiorCache.set(shopId, room)
    }
    currentInterior = room
    currentShopId = shopId
    mode = 'interior'

    intHeroX = room.spawn.x
    intHeroZ = room.spawn.z
    intPath = []
    intWalkAccum = 0
    intIsMoving = false
    intPendingHotspot = null
    nearHotspot = null
    onTastingWalkArrive = null
    room.heroActor.group.position.set(intHeroX, 0, intHeroZ)
    room.heroActor.facingYaw = room.spawn.yaw
    room.heroActor.setAnimFrame(0)

    if (shopId === 'suzhoufan') syncFanDisplayInRoom()

    followCamera = true
    camYaw = 0.0
    camElev = 0.44
    camDist = window.innerWidth < 720 ? 9.4 : 7.8
    camTarget.set(intHeroX, 0.72, intHeroZ - 0.55)

    exitBtn.textContent = '← 走出店铺 · 回到平江路'
    titleEl.textContent = SHOPS[shopId].name
    hintEl.textContent = '点击地板走动 · 点击光圈交互 · 右键转视角 · Esc 走出店铺'
    lmWrap.hidden = true
    boundaryEl.hidden = true

    playCurtain()
    syncLifeBar()
    updateHUD()
    renderNow()
    return true
  }

  function exitShop() {
    if (mode !== 'interior') return false
    closeActiveModal()
    hideTasting()
    onTastingWalkArrive = null
    intPendingHotspot = null
    intPath = []
    mode = 'street'
    currentShopId = null
    currentInterior = null
    nearHotspot = null

    if (savedStreetCam) {
      camYaw = savedStreetCam.camYaw
      camElev = savedStreetCam.camElev
      camDist = savedStreetCam.camDist
      followCamera = savedStreetCam.followCamera
      camTarget.copy(savedStreetCam.target)
      savedStreetCam = null
    }

    exitBtn.textContent = '← 返回大苏州全城'
    titleEl.textContent = '平江路北段 · 1:1 实景街区'
    hintEl.textContent = '左键点击寻路 · 左键拖拽平移 · 右键/中键/Shift+左键转视角 · 滚轮缩放 · WASD 行走 · Esc 返回全城'
    lmWrap.hidden = false

    const hp = heroActor.group.position
    followSun(hp.x, hp.y, hp.z, true)
    playCurtain()
    syncLifeBar()
    updateHUD()
    renderNow()
    return true
  }

  doorBtnEl.addEventListener('click', () => {
    if (mode === 'street' && nearShopId) enterShop(nearShopId)
    else if (mode === 'interior' && nearHotspot) triggerHotspot(nearHotspot)
  })

  function updateHUD() {
    if (mode === 'interior' && currentInterior) {
      posLabelEl.textContent = nearHotspot ? nearHotspot.label : `${SHOPS[currentShopId].doorHint}`
      followBtnEl.classList.toggle('active', followCamera)
      boundaryEl.hidden = true
      if (!modalOpen && nearHotspot && tastingEl.hidden) {
        doorTitleEl.textContent = nearHotspot.label
        doorSubEl.textContent = nearHotspot.kind === 'exit' ? '按 E / Enter 或点击走出店铺' : '按 E / Enter 或点击交互'
        doorBtnEl.textContent = nearHotspot.kind === 'exit' ? '走出店铺' : '上前交互'
        doorPromptEl.hidden = false
      } else {
        doorPromptEl.hidden = true
      }
      return
    }

    let nearLm = null
    for (const lm of ACTORS.landmarks) {
      if (Math.hypot(heroU - lm.u, heroV - lm.v) <= lm.r) {
        nearLm = lm
        break
      }
    }
    for (const btn of lmBtns) {
      btn.classList.toggle('active', Boolean(nearLm && btn.dataset.id === nearLm.id))
    }
    if (nearLm && nearLm.id !== lastLandmarkId && simTime > 0.25) {
      showToast('已抵达 · ' + nearLm.name)
    }
    if (nearLm) lastLandmarkId = nearLm.id
    const altM = (heroY * 2.0).toFixed(2)
    const zoneName = nearLm ? nearLm.name : (heroY > 0.22 ? '拱桥坡道' : '平江青石板街')
    posLabelEl.textContent = zoneName + ' · 海拔 ' + altM + 'm'
    followBtnEl.classList.toggle('active', followCamera)

    const hp = heroActor.group.position
    let nearestDoor = null
    let bestD = DOOR_TRIGGER_DIST
    for (const d of shopDoorways) {
      const dist = Math.hypot(hp.x - d.x, hp.z - d.z)
      if (dist <= bestD) {
        bestD = dist
        nearestDoor = d
      }
    }
    nearShopId = nearestDoor ? nearestDoor.shop.id : null
    for (const btn of shopPills) {
      btn.classList.toggle('active', Boolean(nearShopId && btn.dataset.shop === nearShopId))
    }
    if (nearestDoor && !modalOpen) {
      doorTitleEl.textContent = `${nearestDoor.shop.name} · ${nearestDoor.shop.badge}`
      doorSubEl.textContent = nearestDoor.shop.doorHint + ' · 按 E / Enter 推门'
      doorBtnEl.textContent = '推门进店'
      doorPromptEl.hidden = false
    } else {
      doorPromptEl.hidden = true
    }

    // 北口牌坊或南端出口自动提示返回全城
    if (heroV >= 54.5) {
      boundaryTextEl.textContent = '已至平江路北口牌坊 · 可返回大苏州继续行程'
      boundaryEl.hidden = false
    } else if (heroV <= -49.5) {
      boundaryTextEl.textContent = '已至东麒麟巷南端 · 可返回大苏州继续行程'
      boundaryEl.hidden = false
    } else {
      boundaryEl.hidden = true
    }
  }

  function requestExit() {
    if (!active) return
    if (mode === 'interior') {
      exitShop()
      return
    }
    ctx.onExit?.()
  }
  exitBtn.addEventListener('click', requestExit)
  boundaryExitBtn.addEventListener('click', () => {
    if (!active) return
    ctx.onExit?.()
  })

  followBtnEl.addEventListener('click', () => {
    followCamera = !followCamera
    if (followCamera) {
      const targetPos = mode === 'interior' && currentInterior
        ? currentInterior.heroActor.group.position
        : heroActor.group.position
      camTarget.set(targetPos.x, targetPos.y + 0.55, targetPos.z)
    }
    updateHUD()
  })

  function walkToUV(u, v) {
    heroLockFrame = null
    const pathPts = findPathUV(heroU, heroV, u, v)
    if (!pathPts || pathPts.length === 0) return false
    activePath = pathPts
    const dest = pathPts[pathPts.length - 1]
    const dw = uvToWorld(dest.u, dest.v)
    const dy = sampleNavY(dest.u, dest.v)
    targetMarker.position.set(dw.x, dy + 0.018, dw.z)
    targetMarker.visible = true
    return true
  }

  const keys = new Set()
  const onKeyDown = e => {
    if (!active) return
    if (e.code === 'Escape') {
      e.preventDefault()
      if (modalOpen) closeActiveModal()
      else if (!tastingEl.hidden) hideTasting()
      else if (mode === 'interior') exitShop()
      else requestExit()
      return
    }
    if (modalOpen) {
      activeModal?.handleKey?.(e)
      return
    }
    if ((e.code === 'Enter' || e.code === 'KeyE') && !e.repeat) {
      if (mode === 'street' && nearShopId) {
        e.preventDefault()
        enterShop(nearShopId)
        return
      }
      if (mode === 'interior' && nearHotspot) {
        e.preventDefault()
        triggerHotspot(nearHotspot)
        return
      }
    }
    if (e.code === 'KeyF') {
      e.preventDefault()
      followCamera = true
      const targetPos = mode === 'interior' && currentInterior
        ? currentInterior.heroActor.group.position
        : heroActor.group.position
      camTarget.set(targetPos.x, targetPos.y + 0.52, targetPos.z)
      updateHUD()
      return
    }
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyR', 'KeyT', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault()
    }
    keys.add(e.code)
  }
  const onKeyUp = e => {
    keys.delete(e.code)
  }
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)

  let dragMode = null
  let activePointerId = null
  let downX = 0
  let downY = 0
  let lastX = 0
  let lastY = 0
  let movedPx = 0
  const touchPts = new Map()
  let lastPinchDist = 0
  const raycaster = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  const fallbackPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.075)
  const interiorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  const planeHit = new THREE.Vector3()

  function endPointerGesture(e) {
    if (e && e.pointerType === 'touch') {
      touchPts.delete(e.pointerId)
      if (touchPts.size < 2) lastPinchDist = 0
    }
    if (!dragMode) return
    if (e && e.pointerId !== undefined && e.pointerId !== activePointerId) return
    const wasLeftClick = Boolean(e && e.type === 'pointerup' && dragMode === 'left' && movedPx <= 6)
    const pid = activePointerId
    dragMode = null
    activePointerId = null
    canvas.classList.remove('turning')
    try { if (pid !== null) canvas.releasePointerCapture(pid) } catch {}
    if (!wasLeftClick || !active || modalOpen) return

    const rect = canvas.getBoundingClientRect()
    ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
    ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
    raycaster.setFromCamera(ndc, camera)

    if (mode === 'interior' && currentInterior) {
      const intNpcMeshes = currentInterior.npcs.filter(n => n.hotspotId).map(n => n.mesh)
      const hsHits = raycaster.intersectObjects([...currentInterior.hotspotMeshes, ...intNpcMeshes], false)
      if (hsHits.length > 0 && hsHits[0].object.userData.hotspotId) {
        const hs = currentInterior.hotspots.find(h => h.id === hsHits[0].object.userData.hotspotId)
        if (hs) {
          if (Math.hypot(intHeroX - hs.x, intHeroZ - hs.z) <= hs.radius) {
            triggerHotspot(hs)
          } else {
            followCamera = true
            onTastingWalkArrive = null
            intPendingHotspot = hs
            const p = currentInterior.findPath(intHeroX, intHeroZ, hs.x, hs.z)
            intPath = p && p.length ? p : [{ x: hs.x, z: hs.z }]
          }
          return
        }
      }
      const floorHits = raycaster.intersectObjects(currentInterior.clickableMeshes, false)
      let pickPt = floorHits.length > 0 ? floorHits[0].point : null
      if (!pickPt && raycaster.ray.intersectPlane(interiorPlane, planeHit)) {
        pickPt = planeHit
      }
      if (pickPt) {
        followCamera = true
        onTastingWalkArrive = null
        intPendingHotspot = null
        const p = currentInterior.findPath(intHeroX, intHeroZ, pickPt.x, pickPt.z)
        if (p && p.length) intPath = p
      }
      return
    }

    const doorHits = raycaster.intersectObjects(shopDoorHitMeshes, false)
    if (doorHits.length > 0 && doorHits[0].object.userData.shopId) {
      const sid = doorHits[0].object.userData.shopId
      const d = shopDoorways.find(x => x.shop.id === sid)
      if (d) {
        const hp = heroActor.group.position
        if (Math.hypot(hp.x - d.x, hp.z - d.z) <= DOOR_TRIGGER_DIST) {
          enterShop(sid)
        } else {
          followCamera = true
          pendingDoorShopId = sid
          walkToUV(d.u, d.v)
          showToast('走向店门 · ' + d.shop.name, 2.0)
        }
        return
      }
    }

    const hits = raycaster.intersectObjects(clickableMeshes, false)
    let pickPt = null
    if (hits.length > 0 && hits[0].point.y <= 0.95) {
      pickPt = hits[0].point
    } else if (raycaster.ray.intersectPlane(fallbackPlane, planeHit)) {
      pickPt = planeHit
    }
    if (pickPt) {
      const { u, v } = worldToUV(pickPt.x, pickPt.z)
      const near = nearestWalkableCell(u, v, 14)
      if (near) {
        followCamera = true
        pendingDoorShopId = null
        walkToUV(near.u, near.v)
      }
    }
  }

  container.addEventListener('contextmenu', e => {
    if (active) e.preventDefault()
  })

  canvas.addEventListener('mousedown', e => {
    if (active && (e.button === 1 || e.button === 2)) e.preventDefault()
  })

  canvas.addEventListener('pointerdown', e => {
    if (!active || modalOpen) return
    if (e.pointerType === 'touch') {
      touchPts.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (touchPts.size === 2) {
        const [a, b] = [...touchPts.values()]
        lastPinchDist = Math.hypot(a.x - b.x, a.y - b.y)
        dragMode = 'pinch'
        activePointerId = null
        return
      }
    }
    const orbitButton = e.button === 2 || e.button === 1 || (e.button === 0 && e.shiftKey)
    if (!orbitButton && e.button !== 0) return
    e.preventDefault()
    downX = lastX = e.clientX
    downY = lastY = e.clientY
    movedPx = 0
    activePointerId = e.pointerId
    dragMode = orbitButton ? 'orbit' : 'left'
    if (dragMode === 'orbit') canvas.classList.add('turning')
    try { canvas.setPointerCapture(e.pointerId) } catch {}
  })

  window.addEventListener('pointermove', e => {
    if (!active || modalOpen) return
    if (e.pointerType === 'touch' && touchPts.has(e.pointerId)) {
      touchPts.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (touchPts.size === 2) {
        const [a, b] = [...touchPts.values()]
        const dist = Math.hypot(a.x - b.x, a.y - b.y)
        if (lastPinchDist > 8 && dist > 8) {
          const minD = mode === 'interior' ? 5.6 : 3.2
          const maxD = mode === 'interior' ? 10.2 : 42
          camDist = THREE.MathUtils.clamp(camDist * (lastPinchDist / dist), minD, maxD)
          updateCameraTransform()
        }
        lastPinchDist = dist
        return
      }
    }
    if (!dragMode || e.pointerId !== activePointerId) return
    if (e.pointerType === 'mouse' && e.buttons === 0) {
      endPointerGesture(e)
      return
    }
    const dx = e.clientX - lastX
    const dy = e.clientY - lastY
    lastX = e.clientX
    lastY = e.clientY
    movedPx = Math.max(movedPx, Math.hypot(e.clientX - downX, e.clientY - downY))

    if (dragMode === 'orbit') {
      if (dx !== 0 || dy !== 0) {
        if (mode === 'interior') {
          camYaw = THREE.MathUtils.clamp(camYaw - dx * 0.0055, -0.85, 0.85)
          camElev = THREE.MathUtils.clamp(camElev + dy * 0.0045, 0.28, 0.88)
        } else {
          camYaw = wrapPi(camYaw - dx * 0.0055)
          camElev = THREE.MathUtils.clamp(camElev + dy * 0.0045, 0.22, 1.18)
        }
        updateCameraTransform()
      }
    } else if (dragMode === 'left') {
      if (movedPx <= 6) return
      canvas.classList.add('turning')
      followCamera = false
      const panScale = camDist * 0.0014
      const rx = Math.cos(camYaw)
      const rz = -Math.sin(camYaw)
      const fx = -Math.sin(camYaw)
      const fz = -Math.cos(camYaw)
      camTarget.x -= (rx * dx - fx * dy) * panScale
      camTarget.z -= (rz * dx - fz * dy) * panScale
      if (mode === 'interior') {
        camTarget.x = THREE.MathUtils.clamp(camTarget.x, -3.2, 3.2)
        camTarget.z = THREE.MathUtils.clamp(camTarget.z, -2.5, 2.5)
      }
      updateCameraTransform()
      updateHUD()
    }
  })

  window.addEventListener('pointerup', endPointerGesture)
  window.addEventListener('pointercancel', endPointerGesture)
  window.addEventListener('blur', () => {
    keys.clear()
    touchPts.clear()
    endPointerGesture()
  })

  canvas.addEventListener('wheel', e => {
    if (!active || modalOpen) return
    e.preventDefault()
    const minD = mode === 'interior' ? 5.6 : 3.2
    const maxD = mode === 'interior' ? 10.2 : 42
    camDist = THREE.MathUtils.clamp(camDist * (1 + Math.sign(e.deltaY) * 0.08), minD, maxD)
  }, { passive: false })

  function stepInterior(dt) {
    if (!currentInterior) return
    if (tastingTimer > 0) {
      tastingTimer -= dt
      if (tastingTimer <= 0) hideTasting()
    }

    if (!modalOpen) {
      let camTurn = 0
      let camPitch = 0
      if (keys.has('KeyQ')) camTurn += 1
      if (keys.has('KeyR')) camPitch += 1
      if (keys.has('KeyT')) camPitch -= 1
      if (camTurn !== 0) camYaw = THREE.MathUtils.clamp(camYaw + camTurn * 1.6 * dt, -0.85, 0.85)
      if (camPitch !== 0) camElev = THREE.MathUtils.clamp(camElev + camPitch * 1.1 * dt, 0.28, 0.88)
    }

    let inR = 0
    let inF = 0
    if (!modalOpen) {
      if (keys.has('KeyW') || keys.has('ArrowUp')) inF += 1
      if (keys.has('KeyS') || keys.has('ArrowDown')) inF -= 1
      if (keys.has('KeyD') || keys.has('ArrowRight')) inR += 1
      if (keys.has('KeyA') || keys.has('ArrowLeft')) inR -= 1
    }

    let moveX = 0
    let moveZ = 0
    const INT_SPEED = 2.35

    if (inR !== 0 || inF !== 0) {
      intPath = []
      intPendingHotspot = null
      onTastingWalkArrive = null
      followCamera = true
      const fx = -Math.sin(camYaw)
      const fz = -Math.cos(camYaw)
      const rx = Math.cos(camYaw)
      const rz = -Math.sin(camYaw)
      let vx = fx * inF + rx * inR
      let vz = fz * inF + rz * inR
      const len = Math.hypot(vx, vz) || 1
      vx /= len
      vz /= len
      const step = INT_SPEED * dt
      const clamped = currentInterior.clampWalk(intHeroX + vx * step, intHeroZ + vz * step, intHeroX, intHeroZ)
      moveX = clamped.x - intHeroX
      moveZ = clamped.z - intHeroZ
      intHeroX = clamped.x
      intHeroZ = clamped.z
      intIsMoving = Math.hypot(moveX, moveZ) > 1e-5
    } else if (intPath.length > 0) {
      let budget = INT_SPEED * dt
      while (budget > 1e-5 && intPath.length > 0) {
        const wp = intPath[0]
        const dx = wp.x - intHeroX
        const dz = wp.z - intHeroZ
        const dist = Math.hypot(dx, dz)
        if (dist <= budget) {
          moveX += dx
          moveZ += dz
          intHeroX = wp.x
          intHeroZ = wp.z
          budget -= dist
          intPath.shift()
        } else {
          const f = budget / dist
          moveX += dx * f
          moveZ += dz * f
          intHeroX += dx * f
          intHeroZ += dz * f
          budget = 0
        }
      }
      intIsMoving = Math.hypot(moveX, moveZ) > 1e-5
      if (intPath.length === 0) {
        if (intPendingHotspot) {
          const hs = intPendingHotspot
          intPendingHotspot = null
          triggerHotspot(hs)
        } else if (onTastingWalkArrive) {
          const fn = onTastingWalkArrive
          onTastingWalkArrive = null
          fn()
        }
      }
    } else {
      intIsMoving = false
    }

    currentInterior.heroActor.group.position.set(intHeroX, 0, intHeroZ)
    const stepDist = Math.hypot(moveX, moveZ)
    if (intIsMoving && stepDist > 1e-4) {
      const targetYaw = Math.atan2(moveX, moveZ)
      const diff = wrapPi(targetYaw - currentInterior.heroActor.facingYaw)
      currentInterior.heroActor.facingYaw = wrapPi(currentInterior.heroActor.facingYaw + diff * Math.min(1, dt * 14))
      intWalkAccum += stepDist
      currentInterior.heroActor.setAnimFrame(SEQ[Math.floor(intWalkAccum / 0.24) % 4])
    } else {
      currentInterior.heroActor.setAnimFrame(0)
    }

    let bestHs = null
    let bestDist = Infinity
    for (const hs of currentInterior.hotspots) {
      const d = Math.hypot(intHeroX - hs.x, intHeroZ - hs.z)
      if (d <= hs.radius && d < bestDist) {
        bestDist = d
        bestHs = hs
      }
    }
    nearHotspot = bestHs

    if (followCamera && !modalOpen) {
      const lerpT = Math.min(1, dt * 7.5)
      camTarget.x += (THREE.MathUtils.clamp(intHeroX * 0.45, -1.6, 1.6) - camTarget.x) * lerpT
      camTarget.y += (0.76 - camTarget.y) * lerpT
      camTarget.z += (THREE.MathUtils.clamp(intHeroZ * 0.42 - 0.55, -1.4, 0.8) - camTarget.z) * lerpT
    }
    updateCameraTransform()
    currentInterior.update(dt, simTime, camYaw, camElev)
    updateHUD()
  }

  function stepSim(dt) {
    simTime += dt
    if (toastTimer > 0) {
      toastTimer -= dt
      if (toastTimer <= 0) toastEl.classList.remove('show')
    }

    if (mode === 'interior') {
      stepInterior(dt)
      return
    }

    let camTurn = 0
    let camPitch = 0
    if (keys.has('KeyQ')) camTurn += 1
    if (keys.has('KeyE')) camTurn -= 1
    if (keys.has('KeyR')) camPitch += 1
    if (keys.has('KeyT')) camPitch -= 1
    if (camTurn !== 0) camYaw = wrapPi(camYaw + camTurn * 1.8 * dt)
    if (camPitch !== 0) camElev = THREE.MathUtils.clamp(camElev + camPitch * 1.1 * dt, 0.22, 1.18)

    let inR = 0
    let inF = 0
    if (keys.has('KeyW') || keys.has('ArrowUp')) inF += 1
    if (keys.has('KeyS') || keys.has('ArrowDown')) inF -= 1
    if (keys.has('KeyD') || keys.has('ArrowRight')) inR += 1
    if (keys.has('KeyA') || keys.has('ArrowLeft')) inR -= 1

    let moveX = 0
    let moveZ = 0

    if (inR !== 0 || inF !== 0) {
      heroLockFrame = null
      activePath = []
      pendingDoorShopId = null
      targetMarker.visible = false
      followCamera = true

      const fx = -Math.sin(camYaw)
      const fz = -Math.cos(camYaw)
      const rx = Math.cos(camYaw)
      const rz = -Math.sin(camYaw)
      let vx = fx * inF + rx * inR
      let vz = fz * inF + rz * inR
      const len = Math.hypot(vx, vz) || 1
      vx /= len
      vz /= len

      const stepBL = WALK_SPEED_BL * dt
      const curW = uvToWorld(heroU, heroV)
      const candUV = worldToUV(curW.x + vx * stepBL, curW.z + vz * stepBL)
      if (isWalkableUV(candUV.u, candUV.v) && Math.abs(sampleNavY(candUV.u, candUV.v) - heroY) <= 0.25) {
        moveX = vx * stepBL
        moveZ = vz * stepBL
        heroU = candUV.u
        heroV = candUV.v
      } else {
        const uSlide = worldToUV(curW.x + vx * stepBL, curW.z)
        const vSlide = worldToUV(curW.x, curW.z + vz * stepBL)
        if (isWalkableUV(uSlide.u, uSlide.v) && Math.abs(sampleNavY(uSlide.u, uSlide.v) - heroY) <= 0.25) {
          moveX = vx * stepBL
          heroU = uSlide.u
          heroV = uSlide.v
        } else if (isWalkableUV(vSlide.u, vSlide.v) && Math.abs(sampleNavY(vSlide.u, vSlide.v) - heroY) <= 0.25) {
          moveZ = vz * stepBL
          heroU = vSlide.u
          heroV = vSlide.v
        } else {
          const du = candUV.u - heroU
          const dv = candUV.v - heroV
          if (Math.abs(du) > 1e-5 && isWalkableUV(heroU + du, heroV)) {
            const wNext = uvToWorld(heroU + du, heroV)
            moveX = wNext.x - curW.x
            moveZ = wNext.z - curW.z
            heroU += du
          } else if (Math.abs(dv) > 1e-5 && isWalkableUV(heroU, heroV + dv)) {
            const wNext = uvToWorld(heroU, heroV + dv)
            moveX = wNext.x - curW.x
            moveZ = wNext.z - curW.z
            heroV += dv
          }
        }
      }
      isMoving = Math.hypot(moveX, moveZ) > 1e-5
    } else if (activePath.length > 0) {
      let budget = WALK_SPEED_BL * dt
      while (budget > 1e-5 && activePath.length > 0) {
        const curW = uvToWorld(heroU, heroV)
        const wp = activePath[0]
        const wpW = uvToWorld(wp.u, wp.v)
        const dx = wpW.x - curW.x
        const dz = wpW.z - curW.z
        const dist = Math.hypot(dx, dz)
        if (dist <= budget) {
          moveX += dx
          moveZ += dz
          heroU = wp.u
          heroV = wp.v
          budget -= dist
          activePath.shift()
        } else {
          const frac = budget / dist
          moveX += dx * frac
          moveZ += dz * frac
          const nextUV = worldToUV(curW.x + dx * frac, curW.z + dz * frac)
          heroU = nextUV.u
          heroV = nextUV.v
          budget = 0
        }
      }
      isMoving = Math.hypot(moveX, moveZ) > 1e-5
      if (activePath.length === 0) {
        targetMarker.visible = false
        if (pendingDoorShopId) {
          const arrivedId = pendingDoorShopId
          pendingDoorShopId = null
          showToast('已到「' + SHOPS[arrivedId].name + '」门前，点按推门进店')
        }
      }
    } else {
      isMoving = false
    }

    syncHeroWorld()

    const stepDist = Math.hypot(moveX, moveZ)
    if (isMoving && stepDist > 1e-4) {
      const targetYaw = Math.atan2(moveX, moveZ)
      const diff = wrapPi(targetYaw - heroActor.facingYaw)
      const maxTurn = Math.min(1, dt * 14)
      heroActor.facingYaw = wrapPi(heroActor.facingYaw + diff * maxTurn)

      walkAccum += stepDist
      stepCycleIndex = Math.floor(walkAccum / STEP_HALF_BL) % 4
      heroActor.setAnimFrame(SEQ[stepCycleIndex])
      followSun(heroActor.group.position.x, heroActor.group.position.y, heroActor.group.position.z, true)
    } else if (heroLockFrame !== null) {
      heroActor.setAnimFrame(heroLockFrame)
    } else {
      heroActor.setAnimFrame(0)
    }

    if (targetMarker.visible) {
      const p = (simTime * 2.2) % 1
      const sc = 0.82 + 0.36 * Math.sin(p * Math.PI)
      ringMesh.scale.set(sc, sc, sc)
      ringMat.opacity = 0.9 - 0.35 * p
    }
    for (const d of shopDoorways) {
      const p = 0.92 + 0.1 * Math.sin(simTime * 3.0 + d.phase)
      d.ring.scale.set(p, 1, p)
    }

    if (followCamera) {
      const lerpT = Math.min(1, dt * 7.5)
      const dest = heroActor.group.position
      camTarget.x += (dest.x - camTarget.x) * lerpT
      camTarget.y += (dest.y + 0.55 - camTarget.y) * lerpT
      camTarget.z += (dest.z - camTarget.z) * lerpT
    }
    updateCameraTransform()

    heroActor.updateView(camYaw, camElev)
    for (const npc of npcs) {
      if (npc.kind === 'boatman') {
        npc.group.position.y = npc.basePos.y + Math.sin(simTime * 1.65 + npc.bobPhase) * 0.012
      }
      npc.updateView(camYaw, camElev)
    }
    updateHUD()
  }

  function renderNow() {
    updateCameraTransform()
    if (mode === 'interior' && currentInterior) {
      currentInterior.update(0, simTime, camYaw, camElev)
      renderer.shadowMap.needsUpdate = true
      renderer.render(currentInterior.scene, camera)
      return
    }
    heroActor.updateView(camYaw, camElev)
    for (const npc of npcs) npc.updateView(camYaw, camElev)
    renderer.render(scene, camera)
  }

  function resize() {
    camera.aspect = window.innerWidth / window.innerHeight
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.85))
    renderer.setSize(window.innerWidth, window.innerHeight, false)
    if (active) renderNow()
  }
  window.addEventListener('resize', resize)

  function setCamera({ u, v, y, yaw, elev, dist, camU, camV, camY, lookU, lookV, lookY, follow = false }) {
    followCamera = follow
    if (typeof camU === 'number' && typeof camV === 'number' && typeof lookU === 'number' && typeof lookV === 'number') {
      const cp = uvToWorld(camU, camV)
      const lp = uvToWorld(lookU, lookV)
      const cy = typeof camY === 'number' ? camY : 0.9
      const ly = typeof lookY === 'number' ? lookY : 0.5
      camTarget.set(lp.x, ly, lp.z)
      const dx = cp.x - lp.x
      const dy = cy - ly
      const dz = cp.z - lp.z
      const horiz = Math.hypot(dx, dz) || 1e-4
      camYaw = wrapPi(Math.atan2(dx, dz))
      camElev = Math.atan2(dy, horiz)
      camDist = Math.hypot(dx, dy, dz)
    } else {
      if (typeof u === 'number' && typeof v === 'number') {
        const w = uvToWorld(u, v)
        const ty = typeof y === 'number' ? y : sampleNavY(u, v) + 0.55
        camTarget.set(w.x, ty, w.z)
      }
      if (typeof yaw === 'number') camYaw = yaw
      if (typeof elev === 'number') camElev = elev
      if (typeof dist === 'number') camDist = dist
    }
    updateCameraTransform()
    if (mode === 'street') {
      const hp = heroActor.group.position
      followSun(hp.x, hp.y, hp.z, true)
    }
    renderNow()
  }

  let prevTs = performance.now()
  function animate(ts) {
    if (!active) return
    const dt = Math.min(0.05, Math.max(0.001, (ts - prevTs) / 1000))
    prevTs = ts
    stepSim(dt)
    renderNow()
    rafId = requestAnimationFrame(animate)
  }

  function pause() {
    active = false
    if (rafId) {
      cancelAnimationFrame(rafId)
      rafId = 0
    }
    keys.clear()
    touchPts.clear()
    endPointerGesture()
  }

  function resume() {
    syncLifeBar()
    syncFanDisplayInRoom()
    active = true
    resize()
    updateHUD()
    renderNow()
    prevTs = performance.now()
    if (!rafId) rafId = requestAnimationFrame(animate)
  }

  function getState() {
    return {
      active,
      mode,
      shopId: currentShopId,
      nearShopId,
      nearHotspotId: nearHotspot ? nearHotspot.id : null,
      modalOpen,
      interiorHero: mode === 'interior' ? [Number(intHeroX.toFixed(3)), Number(intHeroZ.toFixed(3))] : null,
      u: Number(heroU.toFixed(3)),
      v: Number(heroV.toFixed(3)),
      y: Number(heroY.toFixed(4)),
      facingYaw: Number(heroActor.facingYaw.toFixed(3)),
      animFrame: heroActor.animFrame,
      stepCycleIndex,
      isMoving,
      pathRemaining: activePath.length,
      walkAccum: Number(walkAccum.toFixed(3)),
      toastVisible: toastEl.classList.contains('show'),
      toastText: toastEl.textContent,
      posLabel: posLabelEl.textContent,
      lifeText: lifeEl.textContent,
      boundaryVisible: !boundaryEl.hidden,
      npcCount: npcs.length,
      camYaw: Number(camYaw.toFixed(3)),
      camElev: Number(camElev.toFixed(3)),
      camDist: Number(camDist.toFixed(3)),
      followCamera,
      camTarget: [Number(camTarget.x.toFixed(3)), Number(camTarget.y.toFixed(3)), Number(camTarget.z.toFixed(3))]
    }
  }

  const api = {
    worldToUV,
    actors: ACTORS,
    getState,
    walkToUV,
    enterShop,
    exitShop,
    openShopInteraction(hotspotId = null) {
      if (mode !== 'interior' || !currentInterior) return false
      const hs = hotspotId
        ? currentInterior.hotspots.find(h => h.id === hotspotId)
        : currentInterior.hotspots.find(h => h.kind === 'action')
      if (!hs) return false
      triggerHotspot(hs)
      return true
    },
    getActiveModal: () => ({ type: activeModal?.type || null, modalOpen }),
    getInteriorStats: () => currentInterior?.stats() || null,
    teleportUV(u, v, facingYaw = null) {
      heroLockFrame = null
      activePath = []
      pendingDoorShopId = null
      targetMarker.visible = false
      const near = nearestWalkableCell(u, v, 8)
      heroU = near ? near.u : u
      heroV = near ? near.v : v
      if (facingYaw !== null) heroActor.facingYaw = facingYaw
      syncHeroWorld()
      camTarget.set(heroActor.group.position.x, heroActor.group.position.y + 0.55, heroActor.group.position.z)
      followSun(heroActor.group.position.x, heroActor.group.position.y, heroActor.group.position.z, true)
      updateHUD()
      renderNow()
    },
    setHeroFrame(f) {
      heroLockFrame = f
      heroActor.setAnimFrame(f)
      renderNow()
    },
    stepSim(totalSec, stepDt = 1 / 30) {
      let rem = totalSec
      let maxY = heroY
      const framesSeen = new Set([heroActor.animFrame])
      while (rem > 1e-6) {
        const d = Math.min(stepDt, rem)
        stepSim(d)
        if (heroY > maxY) maxY = heroY
        framesSeen.add(heroActor.animFrame)
        rem -= d
      }
      renderNow()
      return { maxY: Number(maxY.toFixed(4)), framesSeen: [...framesSeen].sort() }
    },
    setCamera,
    renderNow,
    clearToast() {
      toastTimer = 0
      toastEl.classList.remove('show')
      updateHUD()
    },
    findPathUV,
    exit: requestExit,
    pause,
    resume,
    resize
  }

  window.__ROAM__ = api
  updateHUD()
  renderNow()
  rafId = requestAnimationFrame(animate)
  return api
}

window.__PINGJIANG_ROAM__ = { mount }
