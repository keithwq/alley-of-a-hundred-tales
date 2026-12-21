/* global SPRITE_ATLASES, BUILD_TIER */
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { light as macroLight, followShadow, texture as clayGrainTexture } from '../clay/kit.mjs'
import { model as buildMacroCityModel } from '../maps/suzhou/model.mjs'
import { createTextureBank, makeShadowTexture, wrapPi } from './hd2d.mjs'
import { UI_TEXT, getLang, setLang, toggleLang, onLangChange, tx } from './i18n.mjs'
import {
  WORLD_SAVE_KEY,
  ALMANAC_SAVE_KEY,
  FAN_ART_SAVE_KEY,
  createInitialWorldState,
  advanceWorldTime,
  applyWalkStep,
  recordSpaceVisit,
  getStreetStandingSummary,
  getStreetWhisperHint,
  formatClock,
  totalWorldMinutes,
  encodeWorldState,
  restoreWorldState,
  createEmptyAlmanac,
  mergeAlmanac
} from './world-state.mjs'
import { SPACES, WEST_SPACE_LIST, EAST_SPACE_LIST, isSpaceAccessible } from './drama-engine.mjs'
import { buildShopInterior } from './shop-interiors.mjs'
import { buildEastModernSlice } from './east-slice.mjs'
import { createSoundscape } from './audio.mjs'
import { loadPingjiangAssets } from './pingjiang-loader.mjs'
import { createPingjiangNav } from './pingjiang-nav.mjs'
import { buildPingjiangStreetStage } from './pingjiang-world.mjs'
import { createOverlayController } from './ui-overlay.mjs'
import { createCameraRig } from './camera-rig.mjs'
import { mountTourDirector } from './tour-director.mjs'
import { deserializeFanArt, renderFanCanvas, FAN_W, FAN_H } from './minigame-fan.mjs'

const TIER = typeof BUILD_TIER === 'string' ? BUILD_TIER : 'full'
const $ = id => document.getElementById(id)

function loadSprites() {
  const images = {}
  const entries = Object.entries(SPRITE_ATLASES)
  let doneCount = 0
  return new Promise(resolve => {
    for (const [name, url] of entries) {
      const img = new Image()
      images[name] = img
      const finish = () => { if (++doneCount === entries.length) resolve(images) }
      img.onload = finish
      img.onerror = finish
      img.src = url
    }
  })
}

const readStorage = k => { try { return window.localStorage?.getItem(k) ?? null } catch { return null } }
const writeStorage = (k, v) => {
  try {
    if (v == null) window.localStorage?.removeItem(k)
    else window.localStorage?.setItem(k, v)
  } catch {}
}

async function boot() {
  const sound = createSoundscape()
  let almanac = createEmptyAlmanac()
  try {
    const rawAlm = readStorage(ALMANAC_SAVE_KEY)
    if (rawAlm) almanac = JSON.parse(rawAlm)
  } catch {}

  let state = createInitialWorldState({ tier: TIER })
  try {
    const rawWorld = readStorage(WORLD_SAVE_KEY)
    if (rawWorld) state = restoreWorldState(rawWorld, { tier: TIER })
  } catch {}
  almanac = mergeAlmanac(almanac, state)

  const canvas = $('stage-canvas')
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

  const envTex = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
  const [spriteImages, pjData] = await Promise.all([loadSprites(), loadPingjiangAssets()])
  const texBank = createTextureBank(spriteImages)
  const shadowTex = makeShadowTexture()
  const navPJ = createPingjiangNav(pjData.nav)

  const pj = await buildPingjiangStreetStage({
    pjData,
    navPJ,
    texBank,
    shadowTex,
    envTex,
    initialState: state
  })

  let heroU = pj.startCell.u
  let heroV = pj.startCell.v
  let heroY = navPJ.sampleNavY(heroU, heroV)
  const syncPjHero = () => {
    const w = navPJ.uvToWorld(heroU, heroV)
    heroY = navPJ.sampleNavY(heroU, heroV)
    pj.pjHero.group.position.set(w.x, heroY, w.z)
  }
  syncPjHero()

  const eastSlice = buildEastModernSlice({ texBank, shadowTex })
  eastSlice.scene.environment = envTex
  eastSlice.scene.environmentIntensity = 0.36
  let eastHeroX = eastSlice.spawn.x
  let eastHeroZ = eastSlice.spawn.z
  let eastTarget = null

  let macroStage = null
  function ensureMacroStage() {
    if (macroStage) return macroStage
    const mScene = new THREE.Scene()
    const town = buildMacroCityModel()
    clayGrainTexture(town.children[0].material)
    mScene.add(town)
    const mSun = macroLight(mScene, renderer)
    const mCam = new THREE.OrthographicCamera(-36, 36, 22, -22, 0.1, 520)
    macroStage = { scene: mScene, sun: mSun, camera: mCam }
    return macroStage
  }

  let activeMode = 'pingjiang_street'
  let directoryOpen = false
  let bypassRig = false
  const perspCam = new THREE.PerspectiveCamera(38, window.innerWidth / Math.max(1, window.innerHeight), 0.18, 220)
  const camRig = createCameraRig(perspCam)
  let camYaw = -0.145, camElev = 0.22, camDist = 4.15, goalYaw = -0.145, goalElev = 0.22, goalDist = 4.15, followCam = true
  const snapCam = (y, e, d) => { camYaw = goalYaw = y; camElev = goalElev = e; camDist = goalDist = d }
  const camTarget = pj.pjHero.group.position.clone().add(new THREE.Vector3(0, 0.72, 0))

  function syncPerspCamera(dt = 0.016, instant = false) {
    const occluders = (activeMode === 'pingjiang_street' && !bypassRig) ? pj.pjClickable : null
    return camRig.apply(camTarget, camYaw, camElev, camDist, dt, occluders, instant)
  }
  function followPjSun(force = false) {
    const p = pj.pjHero.group.position
    pj.pjSun.position.set(p.x - 28, p.y + 42, p.z + 22)
    pj.pjSun.target.position.copy(p)
    pj.pjSun.target.updateMatrixWorld()
    if (force) renderer.shadowMap.needsUpdate = true
  }
  syncPerspCamera(0.016, true)
  followPjSun(true)
  let returnExteriorMode = 'pingjiang_street'
  let currentSpaceId = null
  let currentRoom = null
  const roomCache = new Map()
  let savedExteriorCam = null

  let pjPath = [], pendingPortalId = null, nearPortal = null
  let intHeroX = 0, intHeroZ = 1.45, intPath = [], pendingHotspot = null, nearHotspot = null, onArriveCallback = null
  let walkAccum = 0, simTime = 0, transitAnim = null, toastTimer = 0, tastingTimer = 0, ripTimer = 0
  const ripMat = new THREE.MeshBasicMaterial({ color: 0xf5c458, side: THREE.DoubleSide, transparent: true, opacity: 0, depthWrite: false })
  const ripMesh = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.27, 24), ripMat); ripMesh.rotation.x = -Math.PI * 0.5
  const pingRipple = (sc, pt, col = 0xf5c458) => { ripMat.color.setHex(col); ripMesh.position.set(pt.x, pt.y + 0.032, pt.z); sc.add(ripMesh); ripTimer = 0.42 }

  const showToast = (msg, sec = 2.6) => {
    const el = $('hud-toast')
    el.textContent = msg
    el.classList.add('show')
    toastTimer = sec
  }
  const flashCurtain = () => {
    const c = $('stage-curtain')
    c.classList.add('active')
    setTimeout(() => c.classList.remove('active'), 210)
  }

  function setNamedVisible(sc, nm, flag) {
    const o = sc?.getObjectByName?.(nm)
    if (o) o.visible = Boolean(flag)
  }

  function syncWorldMutations3D() {
    const lang = getLang(), wm = state.worldMutations
    const lease = wm.shopLease
    const pTitle = lang === 'en' ? lease.titleEn : lease.titleZh
    const pSub = lang === 'en' ? lease.subEn : lease.subZh
    pj.streetLeasePlaque.userData.updatePlaque?.(pTitle, pSub)
    pj.streetSignage?.syncSignageLang(lang)
    const leaseRoom = roomCache.get('lease_shop')
    leaseRoom?.setPlaqueText?.(pTitle, pSub)
    const decor = wm.shopDecor || {}
    if (pj.streetLeaseLanterns) pj.streetLeaseLanterns.visible = Boolean(decor.lanternPair)
    if (leaseRoom) {
      setNamedVisible(leaseRoom.scene, 'lease_celadon_paperweight', decor.celadonPaperweight)
      setNamedVisible(leaseRoom.scene, 'lease_clay_pipa', decor.clayPipa)
      setNamedVisible(leaseRoom.scene, 'lease_interior_lanterns', decor.lanternPair)
    }
    setNamedVisible(roomCache.get('curio')?.scene, 'curio_double_scroll_group', wm.curioScrollUnfurled)
    setNamedVisible(roomCache.get('waterway')?.scene, 'waterway_lotus_bow_group', wm.boatLotusLit)
    setNamedVisible(roomCache.get('east_gallery')?.scene, 'east_gallery_silk_screen_group', wm.eastExhibitInstalled)
    setNamedVisible(eastSlice.scene, 'east_promenade_exhibit_stele', wm.eastExhibitInstalled)

    const wb = wm.waterBill
    const wTitle = lang === 'en' ? wb.titleEn : wb.titleZh
    pj.streetWaterBill.userData.updatePlaque?.(wTitle, '')
    roomCache.get('teahouse')?.setWaterBillText?.(wTitle, '')

    const fanRoom = roomCache.get('suzhoufan')
    if (fanRoom) {
      const savedArt = deserializeFanArt(readStorage(FAN_ART_SAVE_KEY))
      if (savedArt || wm.fanDisplayed) {
        const c = document.createElement('canvas')
        c.width = FAN_W; c.height = FAN_H
        renderFanCanvas(c, savedArt, { showGuide: false, showBloomHints: false, showStampHint: false })
        fanRoom.setDisplayFanCanvas(c)
      }
    }
    renderer.shadowMap.needsUpdate = true
  }

  function syncLightingForPeriod() {
    pj.applyPeriodLighting(state.period)
    eastSlice.setTimePeriod(state.period)
    currentRoom?.setTimePeriod?.(state.period)
    renderer.shadowMap.needsUpdate = true
    const mood = currentSpaceId === 'teahouse'
      ? 'teahouse'
      : (activeMode === 'east_promenade' || currentSpaceId?.startsWith('east_'))
        ? 'east'
        : 'west'
    sound.setSceneMood(mood, state.period)
  }

  function commitState(next) {
    state = next
    almanac = mergeAlmanac(almanac, state)
    writeStorage(WORLD_SAVE_KEY, encodeWorldState(state))
    writeStorage(ALMANAC_SAVE_KEY, JSON.stringify(almanac))
    syncWorldMutations3D()
    syncLightingForPeriod()
    refreshHUD()
  }

  const overlay = createOverlayController({
    modalEl: $('tssz-modal'),
    getState: () => state,
    setState: commitState,
    getAlmanac: () => almanac,
    resetNewLife: () => {
      const fresh = createInitialWorldState({ origin: state.origin, tier: TIER })
      activeMode = 'pingjiang_street'; currentSpaceId = null; currentRoom = null; directoryOpen = false
      heroU = pj.startCell.u; heroV = pj.startCell.v
      syncPjHero()
      snapCam(-0.145, 0.22, 4.15); followCam = true
      camTarget.copy(pj.pjHero.group.position).add(new THREE.Vector3(0, 0.72, 0))
      syncPerspCamera(0.016, true); followPjSun(true)
      commitState(fresh)
    },
    loadFanArt: () => readStorage(FAN_ART_SAVE_KEY),
    saveFanArt: text => writeStorage(FAN_ART_SAVE_KEY, text),
    sound,
    onRoomVisual: (kind, payload) => {
      if (kind === 'panfried_skillet') currentRoom?.setSkilletState?.(payload)
      else if (kind === 'panfried_reset') currentRoom?.setSkilletState?.({ lidClosed: false, brownness: 0.3, steamBoost: 0.7, garnish: false })
      else if (kind === 'fan_canvas') {
        if (payload) currentRoom?.setDisplayFanCanvas?.(payload)
        else syncWorldMutations3D()
      } else if (kind === 'fan_story_default') syncWorldMutations3D()
      renderer.shadowMap.needsUpdate = true
    },
    onSpecialAction: (act, payload) => {
      if (act === 'serve_sweet_dish' && currentRoom) {
        const seat = currentRoom.serveDish(payload.itemId)
        if (seat) {
          const p = currentRoom.findPath(intHeroX, intHeroZ, seat.x, seat.z)
          intPath = p && p.length ? p : [{ x: seat.x, z: seat.z }]
          onArriveCallback = () => {
            currentRoom.heroActor.facingYaw = seat.yaw
            $('tasting-text').textContent = `${tx(payload.item.name)} · ${tx(payload.item.bubble)}`
            $('tasting-bubble').hidden = false
            tastingTimer = 3.6
          }
        }
      } else if (act === 'ferry_to_north') {
        exitSpace()
        const arch = pj.ACTORS.landmarks.find(l => l.id === 'archway') || { u: -0.5, v: 52 }
        const cell = navPJ.nearestWalkableCell(arch.u, arch.v, 10)
        if (cell) {
          heroU = cell.u; heroV = cell.v; syncPjHero()
          camTarget.copy(pj.pjHero.group.position).add(new THREE.Vector3(0, 0.55, 0))
          followPjSun(true)
        }
      }
    },
    onModalStateChange: () => refreshHUD()
  })

  function enterSpace(spaceId) {
    if (!SPACES[spaceId]) return false
    if (!isSpaceAccessible(spaceId, state)) {
      overlay.openDemoLockModal(spaceId)
      return false
    }
    overlay.close(); directoryOpen = false
    pjPath = []; eastTarget = null; pendingPortalId = null; nearPortal = null
    if (activeMode === 'pingjiang_street' || activeMode === 'east_promenade') {
      returnExteriorMode = activeMode
      savedExteriorCam = { camYaw, camElev, camDist, followCam, target: camTarget.clone() }
    }
    let room = roomCache.get(spaceId)
    if (!room) {
      room = buildShopInterior(spaceId, { texBank, shadowTex })
      roomCache.set(spaceId, room)
    }
    currentRoom = room; currentSpaceId = spaceId; activeMode = 'interior'
    intHeroX = room.spawn.x; intHeroZ = room.spawn.z
    intPath = []; pendingHotspot = null; nearHotspot = null; onArriveCallback = null
    room.heroActor.group.position.set(intHeroX, 0, intHeroZ)
    room.heroActor.facingYaw = room.spawn.yaw
    room.heroActor.setAnimFrame(0)
    followCam = true; snapCam(0, 0.28, window.innerWidth < 720 ? 8.4 : 6.65)
    camTarget.set(intHeroX, 1.06, intHeroZ * 0.38 - 0.68); syncPerspCamera(0.016, true); room.update(0, simTime, camYaw, camElev)
    sound.sfxDoor(); flashCurtain()
    commitState(recordSpaceVisit(state, spaceId, 'interior'))
    if (
      spaceId === 'east_office' &&
      state.activeDilemma?.id === 'dilemma_boss_call' &&
      state.activeDilemma?.status === 'active' &&
      totalWorldMinutes(state) <= state.activeDilemma.deadlineTotalMins
    ) {
      setTimeout(() => overlay.openSpatialDrama('east_office', 'board_table'), 260)
    }
    return true
  }

  function exitSpace() {
    if (activeMode !== 'interior') return false
    overlay.close()
    intPath = []; pendingHotspot = null; nearHotspot = null; nearPortal = null
    activeMode = returnExteriorMode; currentSpaceId = null; currentRoom = null
    if (savedExteriorCam) {
      snapCam(savedExteriorCam.camYaw, savedExteriorCam.camElev, savedExteriorCam.camDist); followCam = savedExteriorCam.followCam
      camTarget.copy(savedExteriorCam.target); savedExteriorCam = null
    }
    syncPerspCamera(0.016, true)
    sound.sfxDoor(); flashCurtain()
    commitState(recordSpaceVisit(state, activeMode, activeMode))
    return true
  }

  function startMacroTransit(destMode, { peekOnly = false } = {}) {
    overlay.close(); directoryOpen = false
    nearPortal = null; nearHotspot = null
    ensureMacroStage()
    const goingEast = destMode === 'east_promenade'
    activeMode = 'macro_transit'
    transitAnim = {
      fromX: goingEast ? 28 : 124,
      fromZ: goingEast ? -16 : 12,
      toX: peekOnly ? 68 : (goingEast ? 124 : 28),
      toZ: peekOnly ? -4 : (goingEast ? 12 : -16),
      elapsed: 0,
      duration: peekOnly ? 2.0 : 2.5,
      destMode,
      peekOnly
    }
    sound.sfxDoor(); refreshHUD()
  }

  function finishMacroTransit() {
    if (!transitAnim) return
    const { destMode, peekOnly } = transitAnim
    nearPortal = null; nearHotspot = null
    transitAnim = null; activeMode = destMode; currentSpaceId = null; currentRoom = null
    if (!peekOnly) state = advanceWorldTime(state, 20)
    if (destMode === 'east_promenade') {
      eastHeroX = 0; eastHeroZ = 1.6
      eastSlice.heroActor.group.position.set(eastHeroX, 0, eastHeroZ)
      snapCam(-0.04, -0.03, 18.2); followCam = false
      camTarget.set(0.45, 5.15, 1.35)
    } else {
      snapCam(-0.145, 0.22, 4.15); followCam = true
      camTarget.copy(pj.pjHero.group.position).add(new THREE.Vector3(0, 0.72, 0))
      followPjSun(true)
    }
    syncPerspCamera(0.016, true); eastSlice.update(simTime, camYaw, camElev)
    flashCurtain()
    commitState(recordSpaceVisit(state, destMode, destMode))
  }

  function rebuildSpaceStrip() {
    const lang = getLang()
    const strip = $('space-strip')
    strip.innerHTML = ''
    const isExt = activeMode === 'pingjiang_street' || activeMode === 'east_promenade'
    const dirBtn = $('btn-directory')
    if (dirBtn) {
      dirBtn.hidden = !isExt
      dirBtn.classList.toggle('active', Boolean(isExt && directoryOpen))
      dirBtn.setAttribute('aria-expanded', String(Boolean(isExt && directoryOpen)))
      dirBtn.textContent = lang === 'en' ? (directoryOpen ? 'Guide ▴' : 'Guide') : (directoryOpen ? '导览 ▴' : '街巷导览')
    }
    if (!isExt || !directoryOpen || overlay.isOpen()) { strip.hidden = true; return }
    strip.hidden = false
    const list = activeMode === 'east_promenade' ? EAST_SPACE_LIST : WEST_SPACE_LIST
    for (const sp of list) {
      const unlocked = isSpaceAccessible(sp.id, state)
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = `space-pill ${sp.zone === 'east' ? 'east' : ''} ${unlocked ? '' : 'locked'}`
      btn.textContent = `${tx(sp.shortName, lang)}${unlocked ? '' : ' 🔒'}`
      btn.addEventListener('click', () => {
        sound.unlock()
        directoryOpen = false
        rebuildSpaceStrip()
        if (activeMode === 'pingjiang_street') {
          const portal = pj.pjPortals.find(p => p.id === sp.id)
          if (!portal) return
          if (Math.hypot(pj.pjHero.group.position.x - portal.x, pj.pjHero.group.position.z - portal.z) <= 1.68) enterSpace(sp.id)
          else {
            const p = navPJ.findPathUV(heroU, heroV, portal.u, portal.v)
            if (p) { pjPath = p; pendingPortalId = sp.id; followCam = true; showToast(`${lang === 'en' ? 'Walking to' : '前往'} · ${tx(sp.name, lang)}`) }
          }
        } else if (activeMode === 'east_promenade') {
          const p = eastSlice.portals.find(x => x.id === sp.id)
          if (!p) return
          if (Math.hypot(eastHeroX - p.x, eastHeroZ - p.z) <= p.radius) enterSpace(sp.id)
          else { eastTarget = { x: p.x, z: p.z, portalId: p.id }; followCam = true }
        }
      })
      strip.appendChild(btn)
    }
  }

  function refreshHUD() {
    const lang = getLang()
    const isEast = activeMode === 'east_promenade' || currentSpaceId?.startsWith('east_')
    $('app-shell').classList.toggle('east-theme', Boolean(isEast))
    $('seal-main').textContent = tx(UI_TEXT.sealMain, lang)
    $('seal-sub').textContent = tx(UI_TEXT.sealSub, lang)
    $('hud-tier-pill').hidden = TIER !== 'demo'
    $('hud-tier-pill').textContent = tx(UI_TEXT.demoBadge, lang)
    $('hud-stage-title').textContent = (activeMode === 'interior' && currentSpaceId)
      ? tx(SPACES[currentSpaceId].name, lang)
      : tx(UI_TEXT.stages[activeMode] || UI_TEXT.stages.pingjiang_street, lang)

    const isOpen = overlay.isOpen(), isExt = activeMode === 'pingjiang_street' || activeMode === 'east_promenade'
    $('app-shell').classList.toggle('modal-open', isOpen)
    $('hud-clock-line').textContent = `${tx(UI_TEXT.dayFmt, lang)(state.day)} ${formatClock(state.minutes)} · ${tx(UI_TEXT.periods[state.period], lang)} · ${lang === 'en' ? '¥' + state.cash : state.cash + ' 文'}`
    $('hud-stats-line').hidden = true

    const exitBtn = $('btn-exit-room')
    exitBtn.hidden = activeMode !== 'interior' && !(activeMode === 'macro_transit' && transitAnim?.peekOnly)
    exitBtn.textContent = activeMode === 'macro_transit' ? (lang === 'en' ? '← Back' : '← 返回') : (lang === 'en' ? '← Exit' : '← 出屋')

    $('btn-transit').hidden = !isExt
    $('btn-transit').textContent = isEast ? (lang === 'en' ? '← Pingjiang' : '回平江路') : (lang === 'en' ? 'Jinji Lake →' : '去金鸡湖')
    $('btn-skyline').hidden = true
    $('btn-time').hidden = !isExt
    $('btn-time').textContent = lang === 'en' ? '+2h' : '小憩 +2h'
    $('btn-almanac').textContent = lang === 'en' ? 'Almanac' : '履历'
    $('btn-audio').textContent = sound.isMuted() ? (lang === 'en' ? 'Muted' : '静音') : (lang === 'en' ? 'Audio' : '声景')
    $('btn-lang').textContent = tx(UI_TEXT.hud.langBtn, lang)
    $('hud-controls-tip').textContent = getStreetWhisperHint(state, lang)

    const dil = state.activeDilemma
    if (dil && dil.status === 'active') {
      const left = Math.max(0, dil.deadlineTotalMins - totalWorldMinutes(state))
      $('dilemma-banner').hidden = false
      $('dilemma-title').textContent = `${tx(dil.title, lang)} (${left} min)`
      $('dilemma-desc').textContent = tx(dil.desc, lang)
    } else $('dilemma-banner').hidden = true

    const dp = $('door-prompt')
    if (overlay.isOpen() || activeMode === 'macro_transit') dp.hidden = true
    else if (activeMode === 'interior' && nearHotspot) {
      $('door-title').textContent = lang === 'en' ? (nearHotspot.labelEn || nearHotspot.label) : nearHotspot.label
      $('door-sub').textContent = nearHotspot.kind === 'exit' ? (lang === 'en' ? 'Press E or tap to step out' : '按 E 或点击推门出屋') : (lang === 'en' ? 'Press E or tap to interact' : '按 E 或点击搭话')
      $('door-btn').textContent = nearHotspot.kind === 'exit' ? tx(UI_TEXT.hud.exitRoom, lang) : tx(UI_TEXT.hud.talkInteract, lang)
      dp.hidden = false
    } else if (activeMode === 'pingjiang_street' && nearPortal && (nearPortal.kind === 'transit_east' || nearPortal.space)) {
      if (nearPortal.kind === 'transit_east') {
        $('door-title').textContent = lang === 'en' ? 'Xiangmen Metro Line 1 → Jinji Lake East' : '相门轨交 1 号线 → 东面金鸡湖新城'
        $('door-sub').textContent = lang === 'en' ? '4 stops east (~20 min)' : '向东几站（耗时 20 分钟）直抵青白瓷现代新城'
        $('door-btn').textContent = tx(UI_TEXT.hud.transitToEast, lang)
      } else {
        const sp = nearPortal.space
        $('door-title').textContent = tx(sp.name, lang)
        $('door-sub').textContent = tx(sp.doorHint, lang)
        $('door-btn').textContent = tx(isSpaceAccessible(sp.id, state) ? UI_TEXT.hud.enterDoor : UI_TEXT.hud.lockedDoor, lang)
      }
      dp.hidden = false
    } else if (activeMode === 'east_promenade' && nearPortal && nearPortal.title) {
      $('door-title').textContent = tx(nearPortal.title, lang)
      $('door-sub').textContent = tx(nearPortal.sub, lang)
      $('door-btn').textContent = nearPortal.kind === 'transit_west' ? tx(UI_TEXT.hud.transitToWest, lang) : nearPortal.kind === 'overlook' ? (lang === 'en' ? 'Frame Dual Skyline' : '定格古今同框') : tx(UI_TEXT.hud.enterDoor, lang)
      dp.hidden = false
    } else dp.hidden = true

    rebuildSpaceStrip()
  }

  function triggerPortalOrHotspot() {
    if (activeMode === 'interior' && nearHotspot) {
      if (nearHotspot.kind === 'exit') exitSpace()
      else overlay.openSpatialDrama(currentSpaceId, nearHotspot.id)
    } else if (activeMode === 'pingjiang_street' && nearPortal) {
      if (nearPortal.kind === 'transit_east') startMacroTransit('east_promenade')
      else enterSpace(nearPortal.id)
    } else if (activeMode === 'east_promenade' && nearPortal) {
      if (nearPortal.kind === 'transit_west') startMacroTransit('pingjiang_street')
      else if (nearPortal.kind === 'overlook') {
        followCam = false; camTarget.set(1.2, 4.9, -4.5); goalYaw = -0.14; goalElev = 0.02; goalDist = 16.5
        showToast(getLang() === 'en' ? 'East: Celadon Gate of the Orient · West: Historic Xiangmen' : '东仰东方之门青白瓷拱，西望相门千年城垣——古今两千年一镜同框')
      } else enterSpace(nearPortal.id)
    }
  }

  $('btn-exit-room').addEventListener('click', () => { sound.unlock(); activeMode === 'macro_transit' ? finishMacroTransit() : exitSpace() })
  $('btn-directory')?.addEventListener('click', () => { sound.unlock(); directoryOpen = !directoryOpen; rebuildSpaceStrip() })
  $('btn-transit').addEventListener('click', () => {
    sound.unlock()
    if (activeMode === 'interior') exitSpace()
    startMacroTransit(activeMode === 'east_promenade' ? 'pingjiang_street' : 'east_promenade')
  })
  $('btn-skyline').addEventListener('click', () => {
    sound.unlock()
    const back = (activeMode === 'east_promenade' || currentSpaceId?.startsWith('east_')) ? 'east_promenade' : 'pingjiang_street'
    if (activeMode === 'interior') exitSpace()
    startMacroTransit(back, { peekOnly: true })
  })
  $('btn-time').addEventListener('click', () => { sound.unlock(); sound.sfxChoice(); commitState(advanceWorldTime(state, 120, { energyDelta: 12 })) })
  $('btn-almanac').addEventListener('click', () => { sound.unlock(); overlay.openAlmanacModal() })
  $('btn-audio').addEventListener('click', () => { sound.toggleMute(); refreshHUD() })
  $('btn-lang').addEventListener('click', () => { sound.unlock(); toggleLang() })
  $('door-btn').addEventListener('click', () => { sound.unlock(); triggerPortalOrHotspot() })
  $('tasting-bubble').addEventListener('click', () => { $('tasting-bubble').hidden = true })
  onLangChange(() => { syncWorldMutations3D(); refreshHUD() })

  const keys = new Set(), raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2()
  let drag = null

  window.addEventListener('keydown', e => {
    if (e.key === 'F5' || ((e.ctrlKey || e.metaKey) && e.code === 'KeyR')) {
      e.preventDefault(); window.location.reload(); return
    }
    if (e.key === 'Escape') {
      if (overlay.isOpen()) overlay.close()
      else if (directoryOpen) { directoryOpen = false; rebuildSpaceStrip() }
      else if (activeMode === 'interior') exitSpace()
      else if (activeMode === 'macro_transit') finishMacroTransit()
      return
    }
    if (overlay.isOpen()) return
    if (e.code === 'Tab' || e.code === 'KeyM') {
      if (activeMode === 'pingjiang_street' || activeMode === 'east_promenade') {
        e.preventDefault(); directoryOpen = !directoryOpen; rebuildSpaceStrip(); return
      }
    }
    if (e.code === 'KeyV') { $('app-shell').classList.toggle('clean-scenic'); return }
    keys.add(e.code)
    if (e.code === 'KeyE' || e.code === 'Enter') triggerPortalOrHotspot()
  })
  window.addEventListener('keyup', e => keys.delete(e.code))
  canvas.addEventListener('contextmenu', e => e.preventDefault())
  canvas.addEventListener('wheel', e => { e.preventDefault(); goalDist = THREE.MathUtils.clamp(goalDist + e.deltaY * 0.007, 2.0, 24.0) }, { passive: false })

  canvas.addEventListener('pointerdown', e => {
    sound.unlock()
    if (directoryOpen) { directoryOpen = false; rebuildSpaceStrip() }
    if (overlay.isOpen() || activeMode === 'macro_transit') return
    canvas.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, startX: e.clientX, startY: e.clientY, lastX: e.clientX, lastY: e.clientY, moved: false, orbit: e.button === 2 || e.button === 1 || e.shiftKey }
  })
  canvas.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) { if (overlay.isOpen() || activeMode === 'macro_transit') { canvas.style.cursor = ''; return } const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); raycaster.setFromCamera(ndc, perspCam); const ls = activeMode === 'interior' && currentRoom ? currentRoom.hotspotMeshes : activeMode === 'east_promenade' ? eastSlice.portalMeshes : pj.pjPortalMeshes; canvas.style.cursor = raycaster.intersectObjects(ls, false).length > 0 ? 'pointer' : ''; return }
    const dx = e.clientX - drag.lastX, dy = e.clientY - drag.lastY
    drag.lastX = e.clientX; drag.lastY = e.clientY
    if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 5) drag.moved = true
    if (!drag.moved) return
    if (drag.orbit) {
      goalYaw = wrapPi(goalYaw - dx * 0.0075)
      goalElev = THREE.MathUtils.clamp(goalElev + dy * 0.006, -0.14, 1.08)
    } else {
      followCam = false
      const s = camDist * 0.0022, rx = Math.cos(camYaw), rz = -Math.sin(camYaw), fx = -Math.sin(camYaw), fz = -Math.cos(camYaw)
      camTarget.x -= (rx * dx - fx * dy) * s
      camTarget.z -= (rz * dx - fz * dy) * s
    }
  })
  canvas.addEventListener('pointerup', e => {
    if (!drag || drag.id !== e.pointerId) return
    const wasClick = !drag.moved && !drag.orbit
    drag = null
    if (!wasClick || overlay.isOpen() || activeMode === 'macro_transit') return
    const rect = canvas.getBoundingClientRect()
    ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
    ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1
    raycaster.setFromCamera(ndc, perspCam)

    if (activeMode === 'interior' && currentRoom) {
      const hsHits = raycaster.intersectObjects(currentRoom.hotspotMeshes, false)
      if (hsHits.length > 0) {
        const hs = currentRoom.hotspots.find(h => h.id === hsHits[0].object.userData.hotspotId)
        if (hs) {
          if (Math.hypot(intHeroX - hs.x, intHeroZ - hs.z) <= hs.radius) { nearHotspot = hs; triggerPortalOrHotspot() }
          else { const p = currentRoom.findPath(intHeroX, intHeroZ, hs.x, hs.z); if (p) { intPath = p; pendingHotspot = hs; followCam = true } }
          return
        }
      }
      const fHits = raycaster.intersectObjects(currentRoom.clickableMeshes, false)
      if (fHits.length > 0) {
        const p = currentRoom.findPath(intHeroX, intHeroZ, fHits[0].point.x, fHits[0].point.z)
        if (p) { intPath = p; pendingHotspot = null; followCam = true; pingRipple(currentRoom.scene, fHits[0].point) }
      }
    } else if (activeMode === 'pingjiang_street') {
      const pHits = raycaster.intersectObjects(pj.pjPortalMeshes, false)
      if (pHits.length > 0) {
        const portal = pj.pjPortals.find(p => p.id === pHits[0].object.userData.portalId)
        if (portal) {
          if (Math.hypot(pj.pjHero.group.position.x - portal.x, pj.pjHero.group.position.z - portal.z) <= 1.68) { nearPortal = portal; triggerPortalOrHotspot() }
          else { const p = navPJ.findPathUV(heroU, heroV, portal.u, portal.v); if (p) { pjPath = p; pendingPortalId = portal.id; followCam = true } }
          return
        }
      }
      const hits = raycaster.intersectObjects(pj.pjClickable, false)
      if (hits.length > 0) {
        const uv = navPJ.worldToUV(hits[0].point.x, hits[0].point.z)
        const p = navPJ.findPathUV(heroU, heroV, uv.u, uv.v)
        if (p) { pjPath = p; pendingPortalId = null; followCam = true; pingRipple(pj.pjScene, hits[0].point) }
      }
    } else if (activeMode === 'east_promenade') {
      const pHits = raycaster.intersectObjects(eastSlice.portalMeshes, false)
      if (pHits.length > 0) {
        const portal = eastSlice.portals.find(p => p.id === pHits[0].object.userData.portalId)
        if (portal) {
          if (Math.hypot(eastHeroX - portal.x, eastHeroZ - portal.z) <= portal.radius) { nearPortal = portal; triggerPortalOrHotspot() }
          else { eastTarget = { x: portal.x, z: portal.z, portalId: portal.id }; followCam = true }
          return
        }
      }
      const hits = raycaster.intersectObjects(eastSlice.clickableMeshes, false)
      if (hits.length > 0) {
        const cl = eastSlice.clampWalk(hits[0].point.x, hits[0].point.z, eastHeroX, eastHeroZ)
        eastTarget = { x: cl.x, z: cl.z, portalId: null }; followCam = true; pingRipple(eastSlice.scene, { x: cl.x, y: 0.01, z: cl.z }, 0x66c6cc)
      }
    }
  })

  const SEQ = [0, 1, 0, 2]
  function stepSimulation(dt) {
    simTime += dt; if (ripTimer > 0) { ripTimer = Math.max(0, ripTimer - dt); const k = 1 - ripTimer / 0.42; ripMesh.scale.setScalar(0.55 + k * 1.35); ripMat.opacity = (1 - k) * 0.78 } else ripMat.opacity = 0
    if (toastTimer > 0 && (toastTimer -= dt) <= 0) $('hud-toast').classList.remove('show')
    $('hud-controls-tip').parentElement.classList.toggle('faded', simTime > 6.5 || overlay.isOpen() || !$('door-prompt').hidden)
    if (tastingTimer > 0 && (tastingTimer -= dt) <= 0) $('tasting-bubble').hidden = true

    if (activeMode === 'macro_transit' && transitAnim && macroStage) {
      transitAnim.elapsed += dt
      const t = Math.min(1, transitAnim.elapsed / transitAnim.duration)
      const ease = t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2
      const cx = transitAnim.fromX + (transitAnim.toX - transitAnim.fromX) * ease
      const cz = transitAnim.fromZ + (transitAnim.toZ - transitAnim.fromZ) * ease
      const aspect = window.innerWidth / Math.max(1, window.innerHeight)
      const halfH = transitAnim.peekOnly ? 44 : 32, halfW = halfH * aspect
      Object.assign(macroStage.camera, { left: -halfW, right: halfW, top: halfH, bottom: -halfH })
      macroStage.camera.updateProjectionMatrix()
      macroStage.camera.position.set(cx - 58, 76, cz + 68)
      macroStage.camera.lookAt(cx, 0, cz)
      followShadow(macroStage.sun, { x: cx, z: cz }, halfW * 2, renderer, true)
      if (t >= 1 && !transitAnim.peekOnly) finishMacroTransit()
      return
    }

    let inF = 0, inR = 0
    if (!overlay.isOpen()) {
      if (keys.has('KeyW') || keys.has('ArrowUp')) inF += 1
      if (keys.has('KeyS') || keys.has('ArrowDown')) inF -= 1
      if (keys.has('KeyD') || keys.has('ArrowRight')) inR += 1
      if (keys.has('KeyA') || keys.has('ArrowLeft')) inR -= 1
      if (keys.has('KeyQ')) goalYaw = wrapPi(goalYaw + 1.65 * dt)
      if (keys.has('KeyR')) goalYaw = wrapPi(goalYaw - 1.65 * dt)
    }
    const camK = 1 - Math.exp(-dt * 14); camYaw = wrapPi(camYaw + wrapPi(goalYaw - camYaw) * camK); camElev += (goalElev - camElev) * camK; camDist += (goalDist - camDist) * camK
    const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight')

    if (activeMode === 'interior' && currentRoom) {
      let mx = 0, mz = 0
      const SPD = sprint ? 3.65 : 2.80
      if (inF !== 0 || inR !== 0) {
        intPath = []; pendingHotspot = null; followCam = true
        const vx = -Math.sin(camYaw) * inF + Math.cos(camYaw) * inR
        const vz = -Math.cos(camYaw) * inF - Math.sin(camYaw) * inR
        const L = Math.hypot(vx, vz) || 1
        const cl = currentRoom.clampWalk(intHeroX + (vx / L) * SPD * dt, intHeroZ + (vz / L) * SPD * dt, intHeroX, intHeroZ)
        mx = cl.x - intHeroX; mz = cl.z - intHeroZ; intHeroX = cl.x; intHeroZ = cl.z
      } else if (intPath.length > 0) {
        const wp = intPath[0], dx = wp.x - intHeroX, dz = wp.z - intHeroZ, dist = Math.hypot(dx, dz), step = SPD * dt
        if (dist <= step) { mx = dx; mz = dz; intHeroX = wp.x; intHeroZ = wp.z; intPath.shift() }
        else { mx = (dx / dist) * step; mz = (dz / dist) * step; intHeroX += mx; intHeroZ += mz }
        if (intPath.length === 0) {
          if (pendingHotspot) { nearHotspot = pendingHotspot; pendingHotspot = null; triggerPortalOrHotspot() }
          else if (onArriveCallback) { const fn = onArriveCallback; onArriveCallback = null; fn() }
        }
      }
      currentRoom.heroActor.group.position.set(intHeroX, 0, intHeroZ)
      const sd = Math.hypot(mx, mz)
      if (sd > 1e-4) {
        currentRoom.heroActor.facingYaw = Math.atan2(mx, mz)
        walkAccum += sd
        currentRoom.heroActor.setAnimFrame(SEQ[Math.floor(walkAccum / 0.24) % 4])
      } else currentRoom.heroActor.setAnimFrame(0)

      let best = null, bestD = Infinity
      for (const hs of currentRoom.hotspots) {
        const d = Math.hypot(intHeroX - hs.x, intHeroZ - hs.z)
        if (d <= hs.radius && d < bestD) { best = hs; bestD = d }
      }
      if (best !== nearHotspot) { nearHotspot = best; refreshHUD() }
      if (followCam) {
        const wantY = overlay.isOpen() ? 0.58 : 1.06
        camTarget.x += (THREE.MathUtils.clamp(intHeroX * 0.45, -1.6, 1.6) - camTarget.x) * Math.min(1, dt * 7)
        camTarget.y += (wantY - camTarget.y) * Math.min(1, dt * 8)
        camTarget.z += (THREE.MathUtils.clamp(intHeroZ * 0.38 - 0.68, -1.45, 0.55) - camTarget.z) * Math.min(1, dt * 7.5)
      }
      syncPerspCamera(dt); currentRoom.update(dt, simTime, camYaw, camElev)
      return
    }

    if (activeMode === 'east_promenade') {
      let mx = 0, mz = 0
      const SPD = sprint ? 4.65 : 3.45
      if (inF !== 0 || inR !== 0) {
        eastTarget = null; followCam = true
        const vx = -Math.sin(camYaw) * inF + Math.cos(camYaw) * inR
        const vz = -Math.cos(camYaw) * inF - Math.sin(camYaw) * inR
        const L = Math.hypot(vx, vz) || 1
        const cl = eastSlice.clampWalk(eastHeroX + (vx / L) * SPD * dt, eastHeroZ + (vz / L) * SPD * dt, eastHeroX, eastHeroZ)
        mx = cl.x - eastHeroX; mz = cl.z - eastHeroZ; eastHeroX = cl.x; eastHeroZ = cl.z
      } else if (eastTarget) {
        const dx = eastTarget.x - eastHeroX, dz = eastTarget.z - eastHeroZ, dist = Math.hypot(dx, dz), step = SPD * dt
        if (dist <= step) {
          mx = dx; mz = dz; eastHeroX = eastTarget.x; eastHeroZ = eastTarget.z
          const pid = eastTarget.portalId; eastTarget = null
          if (pid) { nearPortal = eastSlice.portals.find(p => p.id === pid) || null; triggerPortalOrHotspot() }
        } else {
          const cl = eastSlice.clampWalk(eastHeroX + (dx / dist) * step, eastHeroZ + (dz / dist) * step, eastHeroX, eastHeroZ)
          mx = cl.x - eastHeroX; mz = cl.z - eastHeroZ; eastHeroX = cl.x; eastHeroZ = cl.z
          if (Math.hypot(mx, mz) < 1e-4) eastTarget = null
        }
      }
      eastSlice.heroActor.group.position.set(eastHeroX, 0, eastHeroZ)
      const sd = Math.hypot(mx, mz)
      if (sd > 1e-4) {
        eastSlice.heroActor.facingYaw = Math.atan2(mx, mz); walkAccum += sd
        eastSlice.heroActor.setAnimFrame(SEQ[Math.floor(walkAccum / 0.28) % 4])
      } else eastSlice.heroActor.setAnimFrame(0)

      let best = null, bestD = Infinity
      for (const p of eastSlice.portals) {
        const d = Math.hypot(eastHeroX - p.x, eastHeroZ - p.z)
        if (d <= p.radius && d < bestD) { best = p; bestD = d }
      }
      if (best !== nearPortal) { nearPortal = best; refreshHUD() }
      if (followCam) {
        if (goalElev < 0.08) { goalElev = 0.22; goalDist = Math.min(goalDist, 12.2) }
        camTarget.x += (eastHeroX - camTarget.x) * Math.min(1, dt * 6.5)
        camTarget.y += (1.45 - camTarget.y) * Math.min(1, dt * 6.5)
        camTarget.z += (eastHeroZ - 1.4 - camTarget.z) * Math.min(1, dt * 6.5)
      }
      syncPerspCamera(dt); eastSlice.update(simTime, camYaw, camElev)
      return
    }

    let mx = 0, mz = 0
    const SPD = sprint ? 4.35 : 3.15
    if (inF !== 0 || inR !== 0) {
      pjPath = []; pendingPortalId = null; followCam = true
      const vx = -Math.sin(camYaw) * inF + Math.cos(camYaw) * inR
      const vz = -Math.cos(camYaw) * inF - Math.sin(camYaw) * inR
      const L = Math.hypot(vx, vz) || 1
      const curW = navPJ.uvToWorld(heroU, heroV)
      const cand = navPJ.worldToUV(curW.x + (vx / L) * SPD * dt, curW.z + (vz / L) * SPD * dt)
      if (navPJ.isWalkableUV(cand.u, cand.v) && Math.abs(navPJ.sampleNavY(cand.u, cand.v) - heroY) <= 0.25) {
        mx = (vx / L) * SPD * dt; mz = (vz / L) * SPD * dt; heroU = cand.u; heroV = cand.v
      }
    } else if (pjPath.length > 0) {
      const curW = navPJ.uvToWorld(heroU, heroV), wp = pjPath[0], wpW = navPJ.uvToWorld(wp.u, wp.v)
      const dx = wpW.x - curW.x, dz = wpW.z - curW.z, dist = Math.hypot(dx, dz), step = SPD * dt
      if (dist <= step) { mx = dx; mz = dz; heroU = wp.u; heroV = wp.v; pjPath.shift() }
      else {
        mx = (dx / dist) * step; mz = (dz / dist) * step
        const nuv = navPJ.worldToUV(curW.x + mx, curW.z + mz); heroU = nuv.u; heroV = nuv.v
      }
      if (pjPath.length === 0 && pendingPortalId) {
        const pid = pendingPortalId; pendingPortalId = null
        nearPortal = pj.pjPortals.find(p => p.id === pid) || null
        if (nearPortal) triggerPortalOrHotspot()
      }
    }
    syncPjHero()
    const sd = Math.hypot(mx, mz)
    if (sd > 1e-4) {
      pj.pjHero.facingYaw = Math.atan2(mx, mz); walkAccum += sd
      pj.pjHero.setAnimFrame(SEQ[Math.floor(walkAccum / 0.22) % 4])
      state = applyWalkStep(state, sd); followPjSun(true)
    } else pj.pjHero.setAnimFrame(0)

    let bestP = null, bestD = Infinity
    for (const p of pj.pjPortals) {
      const d = Math.hypot(pj.pjHero.group.position.x - p.x, pj.pjHero.group.position.z - p.z)
      if (d <= 1.68 && d < bestD) { bestP = p; bestD = d }
    }
    if (bestP !== nearPortal) { nearPortal = bestP; refreshHUD() }
    if (followCam) {
      const hp = pj.pjHero.group.position
      camTarget.x += (hp.x - camTarget.x) * Math.min(1, dt * 7.5)
      camTarget.y += (hp.y + 0.72 - camTarget.y) * Math.min(1, dt * 7.5)
      camTarget.z += (hp.z - camTarget.z) * Math.min(1, dt * 7.5)
    }
    syncPerspCamera(dt)
    pj.pjHero.updateView(camYaw, camElev)
    pj.pjNpcs.forEach(n => {
      if (n.kind === 'boatman') n.group.position.y = n.basePos.y + Math.sin(simTime * 1.6 + n.bobPhase) * 0.012
      n.updateView(camYaw, camElev)
    })
    pj.pjPortals.forEach((p, i) => {
      const sc = 0.92 + 0.09 * Math.sin(simTime * 3 + i)
      p.ring.scale.set(sc, 1, sc)
    })
  }

  function renderFrame() {
    if (activeMode === 'macro_transit' && macroStage) renderer.render(macroStage.scene, macroStage.camera)
    else if (activeMode === 'interior' && currentRoom) renderer.render(currentRoom.scene, perspCam)
    else if (activeMode === 'east_promenade') renderer.render(eastSlice.scene, perspCam)
    else renderer.render(pj.pjScene, perspCam)
  }

  window.addEventListener('resize', () => {
    perspCam.aspect = window.innerWidth / Math.max(1, window.innerHeight)
    perspCam.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.85))
    renderer.setSize(window.innerWidth, window.innerHeight, false)
    renderFrame()
  })

  syncWorldMutations3D(); syncLightingForPeriod(); refreshHUD()
  $('boot-splash').hidden = true

  let prevTs = performance.now()
  function loop(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - prevTs) / 1000))
    prevTs = ts
    stepSimulation(dt); renderFrame()
    requestAnimationFrame(loop)
  }
  renderFrame()
  requestAnimationFrame(loop)

  window.__TSSZ__ = {
    tier: TIER,
    getState: () => ({
      ...state,
      activeMode,
      currentSpaceId,
      lang: getLang(),
      canvasCount: document.querySelectorAll('canvas#stage-canvas').length,
      totalCanvases: document.querySelectorAll('canvas').length,
      westPortalCount: pj.pjPortals.length,
      eastPortalCount: eastSlice.portals.length
    }),
    enterSpace,
    exitSpace,
    rideMetro: toEast => startMacroTransit(toEast ? 'east_promenade' : 'pingjiang_street'),
    finishMetroNow: finishMacroTransit,
    setLang,
    advanceMinutes: mins => commitState(advanceWorldTime(state, mins)),
    openDrama: (spaceId, hsId) => overlay.openSpatialDrama(spaceId, hsId),
    openAlmanac: () => overlay.openAlmanacModal(),
    closeModal: () => overlay.close(),
    setCleanMode: on => { $('app-shell').classList.toggle('clean-scenic', Boolean(on)) },
    projectWorld: (x, y, z) => {
      const v = new THREE.Vector3(x, y, z).project(perspCam)
      return { nx: (v.x + 1) * 0.5, ny: (1 - v.y) * 0.5, z: v.z }
    },
    toggleDirectory: open => {
      directoryOpen = typeof open === 'boolean' ? open : !directoryOpen
      rebuildSpaceStrip()
      return directoryOpen
    },
    getCameraDiag: () => {
      const rc = new THREE.Raycaster()
      const a = perspCam.position.clone(), b = camTarget.clone()
      const d = b.clone().sub(a), len = d.length()
      let hits = 0
      if (activeMode === 'pingjiang_street' && len > 0.25) {
        rc.set(a, d.clone().divideScalar(len)); rc.near = 0.05; rc.far = len - 0.18
        hits += rc.intersectObjects(pj.pjClickable, true).filter(h => h.point.y >= b.y - 0.10 && !h.object?.userData?.noOcclude).length
        rc.set(b, d.clone().divideScalar(-len)); rc.near = 0.18; rc.far = len - 0.05
        hits += rc.intersectObjects(pj.pjClickable, true).filter(h => h.point.y >= b.y - 0.10 && !h.object?.userData?.noOcclude).length
      }
      return {
        mode: activeMode,
        directoryOpen,
        heroUV: { u: Number(heroU.toFixed(2)), v: Number(heroV.toFixed(2)) },
        heroPos: pj.pjHero.group.position.toArray().map(n => Number(n.toFixed(3))),
        camPos: a.toArray().map(n => Number(n.toFixed(3))),
        camTarget: b.toArray().map(n => Number(n.toFixed(3))),
        yaw: Number(camYaw.toFixed(3)),
        elev: Number(camElev.toFixed(3)),
        wantDist: Number(camDist.toFixed(3)),
        actualDist: Number(len.toFixed(3)),
        losBlocked: hits > 0,
        hitCount: hits,
        streetSignCount: (pj.streetSignage?.entries?.length || 0) + 2
      }
    },
    setCamera: ({ yaw, elev, dist, target, raw = false } = {}) => {
      followCam = false; bypassRig = Boolean(raw)
      if (typeof yaw === 'number') camYaw = goalYaw = yaw
      if (typeof elev === 'number') camElev = goalElev = elev
      if (typeof dist === 'number') camDist = goalDist = dist
      if (Array.isArray(target) && target.length === 3) camTarget.set(target[0], target[1], target[2])
      syncPerspCamera(0.016, true)
      bypassRig = false
      renderFrame()
    },
    aimStreetPlaqueClear: () => {
      const p = pj.streetLeasePlaque.position
      const pYaw = pj.streetLeasePlaque.rotation.y || 1.50
      const pFront = new THREE.Vector3(p.x + Math.sin(pYaw) * 0.24, p.y - 0.08, p.z + Math.cos(pYaw) * 0.24)
      const puv = navPJ.worldToUV(p.x, p.z)
      const rc = new THREE.Raycaster()
      const clearTo = (a, b) => {
        const dir = b.clone().sub(a), len = dir.length()
        rc.set(a, dir.normalize()); rc.far = Math.max(0.1, len - 0.30)
        return rc.intersectObjects(pj.pjClickable, true).length === 0
      }
      let best = null, bestScore = -1e9
      for (const dv of [7.0, 8.0, 6.0, 9.0, 5.0, -7.0, -8.5, -10.0]) {
        const sgn = Math.sign(dv)
        const vistaW = navPJ.uvToWorld(-0.4, puv.v - sgn * 26)
        const vistaPt = new THREE.Vector3(vistaW.x, 1.95, vistaW.z)
        const midW = navPJ.uvToWorld(0.1, puv.v - sgn * 10)
        const midPt = new THREE.Vector3(midW.x, 1.45, midW.z)
        for (const cu of [0.9, 1.2, 0.5, 0.1, -0.3]) {
          const cv = puv.v + dv
          if (!navPJ.isWalkableUV(cu, cv)) continue
          const cw = navPJ.uvToWorld(cu, cv)
          const cp = new THREE.Vector3(cw.x, navPJ.sampleNavY(cu, cv) + 1.26, cw.z)
          if (!clearTo(cp, pFront) || !clearTo(cp, midPt)) continue
          for (const wPlaque of [0.76, 0.68, 0.82, 0.60]) {
            const wV = 1 - wPlaque
            const tgt = new THREE.Vector3(p.x * wPlaque + vistaPt.x * wV, 1.62, p.z * wPlaque + vistaPt.z * wV)
            const dx = cp.x - tgt.x, dy = cp.y - tgt.y, dz = cp.z - tgt.z
            const dist = Math.hypot(dx, dy, dz)
            const elev = Math.asin(THREE.MathUtils.clamp(dy / Math.max(0.1, dist), -0.5, 0.5))
            const yaw = Math.atan2(dx, dz)
            followCam = false; camYaw = yaw; camElev = elev; camDist = dist
            camTarget.copy(tgt); syncPerspCamera()
            const pr = new THREE.Vector3(p.x, p.y, p.z).project(perspCam)
            const vr = vistaPt.clone().project(perspCam)
            const nx = (pr.x + 1) * 0.5, ny = (1 - pr.y) * 0.5
            const vnx = (vr.x + 1) * 0.5, vny = (1 - vr.y) * 0.5
            if (nx < 0.22 || nx > 0.78 || ny < 0.18 || ny > 0.62 || pr.z >= 1) continue
            if (vnx < 0.18 || vnx > 0.82 || vny < 0.20 || vny > 0.74 || vr.z >= 1) continue
            const sep = Math.abs(nx - vnx)
            const score = 100 + (dv > 0 ? 45 : 0) - Math.abs(sep - 0.36) * 40 - Math.abs(nx - 0.62) * 32 - Math.abs(ny - 0.36) * 24
            if (score > bestScore) {
              bestScore = score
              best = { yaw: Number(yaw.toFixed(4)), elev: Number(elev.toFixed(4)), dist: Number(dist.toFixed(3)), target: [Number(tgt.x.toFixed(3)), Number(tgt.y.toFixed(3)), Number(tgt.z.toFixed(3))] }
            }
          }
        }
      }
      if (!best) {
        best = { yaw: 2.87, elev: -0.04, dist: 5.25, target: [p.x + 0.28, 1.61, p.z + 2.15] }
      }
      followCam = false; camYaw = best.yaw; camElev = best.elev; camDist = best.dist
      camTarget.set(best.target[0], best.target[1], best.target[2])
      syncPerspCamera(0.016, true); renderFrame()
      return best
    },
    resetFresh: (cashOverride = 180) => {
      overlay.close(); directoryOpen = false
      const fresh = { ...createInitialWorldState({ origin: state.origin, tier: TIER }), cash: cashOverride }
      activeMode = 'pingjiang_street'; currentSpaceId = null; currentRoom = null
      heroU = pj.startCell.u; heroV = pj.startCell.v; syncPjHero()
      snapCam(-0.145, 0.22, 4.15); followCam = true
      camTarget.copy(pj.pjHero.group.position).add(new THREE.Vector3(0, 0.72, 0))
      syncPerspCamera(0.016, true); followPjSun(true)
      commitState(fresh)
    },
    focusNamed3D: (name, { yaw = 0, elev = 0.22, dist = 3.8 } = {}) => {
      const sc = activeMode === 'interior' && currentRoom ? currentRoom.scene : activeMode === 'east_promenade' ? eastSlice.scene : pj.pjScene
      const obj = sc?.getObjectByName?.(name)
      if (!obj) return false
      const box = new THREE.Box3().setFromObject(obj)
      const ctr = box.isEmpty() ? obj.getWorldPosition(new THREE.Vector3()) : box.getCenter(new THREE.Vector3())
      followCam = false; camYaw = goalYaw = yaw; camElev = goalElev = elev; camDist = goalDist = dist
      camTarget.copy(ctr); syncPerspCamera(0.016, true); renderFrame()
      return ctr.toArray().map(n => Number(n.toFixed(3)))
    },
    inspect3D: () => {
      const rsc = currentRoom?.scene
      const vis = nm => Boolean(rsc?.getObjectByName?.(nm)?.visible)
      const fanLeaf = rsc?.getObjectByName?.('display_fan_leaf')
      return {
        streetLeaseLanterns: Boolean(pj.streetLeaseLanterns?.visible),
        eastPromenadeStele: Boolean(eastSlice.scene.getObjectByName('east_promenade_exhibit_stele')?.visible),
        roomId: currentSpaceId,
        fanLeafHasTex: Boolean(fanLeaf?.material?.map),
        celadonPaperweight: vis('lease_celadon_paperweight'),
        clayPipa: vis('lease_clay_pipa'),
        interiorLanterns: vis('lease_interior_lanterns'),
        curioScroll: vis('curio_double_scroll_group'),
        boatLotus: vis('waterway_lotus_bow_group'),
        eastSilkScreen: vis('east_gallery_silk_screen_group')
      }
    }
  }
  mountTourDirector(window.__TSSZ__)
}

boot().catch(err => {
  console.error(err)
  const b = $('error-banner')
  if (b) { b.hidden = false; b.textContent = '场景初始化异常：' + (err?.message || err) }
})
