import * as THREE from 'three'
import { celadonMat, makeGateOfOrientMonument } from './east-slice.mjs'
import { makeScrollSilkTex, makeCircularSilkScreenTex } from './sz04-textures.mjs'

export function populateExpandedRoom(shopId, scene, kit) {
  const {
    clayMat,
    addMesh,
    makeRoundedBox,
    makeRoundedCyl,
    makeClaySphere,
    makeClayTorus,
    makeClayBowl,
    makePlaqueMesh,
    makeLantern,
    makeTableAndStools,
    makeLatticeWindow,
    makeFoldingFanProp,
    buildShell
  } = kit

  const bounds = { minX: -3.05, maxX: 3.05, minZ: -2.25, maxZ: 2.38 }
  const spawn = { x: 0, z: 1.45, yaw: Math.PI }
  let obstacles = []
  let hotspots = []
  let npcSpecs = []
  let clickableMeshes = []
  let onUpdateRoom = () => {}
  let setPlaqueText = () => {}
  let setWaterBillText = () => {}
  let setTimePeriod = () => {}

  if (shopId === 'loft') {
    const { floor, woodMat, warmGlow } = buildShell(scene, {
      bgHex: '#efe6d5',
      floorColor: '#b99368',
      tileAltColor: '#ab8459',
      wallColor: '#fbf6ec',
      wainscotColor: '#6d4730',
      timberColor: '#4c3020',
      trimColor: '#c7b89c'
    })
    clickableMeshes = [floor]

    const plaque = makePlaqueMesh('桂花小院', '枕水木阁楼 · 姑苏起居处', '#33251d', '#e8b956')
    plaque.position.set(0, 2.38, -2.68)
    scene.add(plaque)

    const winPaneMat = clayMat('#fff7df', { roughness: 0.72, emissive: 0xffe4a0, emissiveIntensity: 0.45 })
    const win = makeLatticeWindow(woodMat, winPaneMat, 2.45, 1.42)
    win.position.set(0.35, 1.68, -2.68)
    scene.add(win)

    addMesh(scene, 'osmanthus_branch', makeRoundedCyl(0.04, 0.06, 1.25, 10), clayMat('#5c402c'), 1.05, 1.55, -2.62, 0, 0, 0.45, false)
    for (const [ox, oy] of [[0.78, 1.82], [1.08, 1.95], [1.26, 1.72]]) {
      addMesh(scene, 'osmanthus_leaf', makeClaySphere(0.18, 10, 8), clayMat('#669b54'), ox, oy, -2.61, 0, 0, 0, false)
      addMesh(scene, 'osmanthus_bloom', makeClaySphere(0.055, 8, 6), clayMat('#f2b63d'), ox - 0.06, oy - 0.04, -2.56, 0, 0, 0, false)
    }

    addMesh(scene, 'bed_frame', makeRoundedBox(1.55, 0.42, 2.25, 0.06, 2), clayMat('#734930'), -2.22, 0.21, -0.55)
    addMesh(scene, 'bed_mattress', makeRoundedBox(1.44, 0.16, 2.12, 0.05, 2), clayMat('#f4ede0'), -2.22, 0.48, -0.55)
    addMesh(scene, 'bed_quilt', makeRoundedBox(1.42, 0.12, 1.32, 0.05, 2), clayMat('#6b938b'), -2.22, 0.56, -0.22)
    addMesh(scene, 'bed_pillow', makeRoundedBox(0.84, 0.13, 0.42, 0.05, 2), clayMat('#e8c987'), -2.22, 0.58, -1.28)

    addMesh(scene, 'loft_desk', makeRoundedBox(1.95, 0.76, 0.88, 0.05, 2), clayMat('#875637'), 0.65, 0.38, -1.62)
    addMesh(scene, 'almanac_book', makeRoundedBox(0.46, 0.05, 0.34, 0.015, 1), clayMat('#335864'), 0.45, 0.79, -1.56)
    addMesh(scene, 'tea_mug', makeClayBowl(0.09, 0.11, 14), clayMat('#88b5a7'), 0.98, 0.77, -1.54)
    addMesh(scene, 'suitcase', makeRoundedBox(0.76, 0.48, 0.32, 0.05, 2), clayMat('#8f5438'), 2.55, 0.24, 0.55, 0, -0.35, 0)

    obstacles = [
      { minX: -3.05, maxX: -1.32, minZ: -1.82, maxZ: 0.72 },
      { minX: -0.45, maxX: 1.78, minZ: -2.25, maxZ: -1.04 },
      { minX: 2.05, maxX: 3.05, minZ: 0.05, maxZ: 1.05 }
    ]
    hotspots = [
      { id: 'window_desk', kind: 'action', label: '临窗书案 · 来历心境与姑苏履历', labelEn: 'Window Desk · Origin & Almanac', x: 0.65, z: -0.58, radius: 0.92, focus: { x: 0.65, y: 0.92, z: -1.62 } },
      { id: 'bed_rest', kind: 'inspect', label: '枕水木榻 · 小憩切换晨午昏夜', labelEn: 'Timber Daybed · Rest to Any Hour', x: -0.92, z: -0.45, radius: 0.88, focus: { x: -2.1, y: 0.65, z: -0.55 } },
      { id: 'exit', kind: 'exit', label: '下楼推门 · 步入平江路水巷', labelEn: 'Step Out onto Pingjiang Road', x: 0, z: 2.22, radius: 0.68, focus: { x: 0, y: 0.45, z: 2.22 } }
    ]
    npcSpecs = [
      { id: 'loft_neighbor', kind: 'hanfu_girl', x: 2.35, y: 0, z: -1.35, yaw: -0.45, hotspotId: 'window_desk' }
    ]
    setTimePeriod = period => {
      const night = period === 'night'
      winPaneMat.color.set(night ? '#2c3d55' : period === 'dusk' ? '#ffd09b' : '#fff7df')
      warmGlow.intensity = night ? 1.85 : 1.35
    }
  } else if (shopId === 'teahouse') {
    const { floor, woodMat } = buildShell(scene, {
      bgHex: '#efe5d2',
      floorColor: '#9c7853',
      tileAltColor: '#8d6a47',
      wallColor: '#fbf5e8',
      wainscotColor: '#5b3926',
      timberColor: '#42281a',
      trimColor: '#c8b698'
    })
    clickableMeshes = [floor]

    const plaque = makePlaqueMesh('清音书场', '临水评弹 · 明前春茶', '#38211a', '#e8b956')
    plaque.position.set(-0.45, 2.38, -2.68)
    scene.add(plaque)

    addMesh(scene, 'pingtan_stage', makeRoundedBox(3.15, 0.34, 1.42, 0.06, 2), clayMat('#6e432b'), -0.55, 0.17, -1.78)
    addMesh(scene, 'stage_table', makeRoundedBox(1.36, 0.68, 0.56, 0.04, 2), clayMat('#9b3428'), -0.55, 0.68, -1.76)
    addMesh(scene, 'stage_screen', makeRoundedBox(2.25, 1.28, 0.08, 0.03, 1), clayMat('#ead9b7'), -0.55, 1.32, -2.42)

    const pipaMat = clayMat('#c98744')
    const pb = addMesh(scene, 'pipa_body', makeClaySphere(0.20, 14, 10), pipaMat, -0.95, 1.15, -1.72)
    pb.scale.set(0.85, 1.35, 0.38)
    addMesh(scene, 'pipa_neck', makeRoundedCyl(0.025, 0.03, 0.42, 10), pipaMat, -0.88, 1.46, -1.72, 0, 0, -0.22)

    const waterBillBoard = makePlaqueMesh('今日玉蜻蜓', '临水书场', '#78221b', '#e8b956', { vertical: true })
    waterBillBoard.position.set(1.42, 1.45, -2.35)
    scene.add(waterBillBoard)
    addMesh(scene, 'water_bill_post', makeRoundedCyl(0.05, 0.06, 1.55, 12), woodMat, 1.42, 0.78, -2.38)
    setWaterBillText = (title, sub = '') => waterBillBoard.userData.updatePlaque?.(title, sub)

    const canalWin = makeLatticeWindow(woodMat, clayMat('#dff0ee', { roughness: 0.68, emissive: 0xbde2dc, emissiveIntensity: 0.42 }), 2.65, 1.48)
    canalWin.rotation.y = Math.PI / 2
    canalWin.position.set(-3.40, 1.65, 0.15)
    scene.add(canalWin)

    const teaTableWood = clayMat('#7f5033')
    const stoolWood = clayMat('#a6744e')
    const winTable = makeTableAndStools(teaTableWood, stoolWood, true)
    winTable.position.set(-2.05, 0, 0.45)
    scene.add(winTable)
    addMesh(scene, 'yixing_teapot', makeClaySphere(0.09, 12, 10), clayMat('#7b3f2c'), -2.05, 0.74, 0.45)

    const eastTable = makeTableAndStools(teaTableWood, stoolWood, true)
    eastTable.position.set(2.05, 0, 0.55)
    scene.add(eastTable)

    for (const lx of [-1.85, 1.85]) {
      const lan = makeLantern(0xc8422e, 0xe8b956)
      lan.position.set(lx, 2.42, -0.65)
      scene.add(lan)
    }

    obstacles = [
      { minX: -2.35, maxX: 1.75, minZ: -2.55, maxZ: -0.98 },
      { minX: -2.85, maxX: -1.28, minZ: -0.32, maxZ: 1.22 },
      { minX: 1.28, maxX: 2.85, minZ: -0.22, maxZ: 1.32 }
    ]
    hotspots = [
      { id: 'window_tea', kind: 'action', label: '临水茶座 · 品碧螺春听评弹（跨城来电分岔）', labelEn: 'Canal Window Table · Tea & Cross-City Call', x: -0.88, z: 0.45, radius: 0.9, focus: { x: -2.05, y: 0.85, z: 0.45 } },
      { id: 'water_bill', kind: 'inspect', label: '朱漆书场水牌 · 察看曲目与登台试演', labelEn: 'Wooden Stage Bill · Audition & Update 3D Bill', x: 1.35, z: -0.58, radius: 0.88, focus: { x: 1.42, y: 1.35, z: -2.35 } },
      { id: 'exit', kind: 'exit', label: '走出茶馆 · 回到平江路', labelEn: 'Step Out onto Pingjiang Road', x: 0, z: 2.22, radius: 0.65, focus: { x: 0, y: 0.45, z: 2.22 } }
    ]
    npcSpecs = [
      { id: 'teahouse_artist_npc', kind: 'hanfu_girl', x: -0.55, y: 0.34, z: -2.12, yaw: 0.05, hotspotId: 'water_bill' },
      { id: 'teahouse_master_gu', kind: 'suzhou_uncle', x: 1.88, y: 0, z: -1.65, yaw: -0.35, hotspotId: 'water_bill' },
      { id: 'teahouse_collector', kind: 'tea_tourist', x: 2.45, y: 0, z: 0.55, yaw: -1.45, hotspotId: 'window_tea' }
    ]
  } else if (shopId === 'curio') {
    const { floor } = buildShell(scene, {
      bgHex: '#e8e0d2',
      floorColor: '#7f6956',
      tileAltColor: '#705b4a',
      wallColor: '#f5efe2',
      wainscotColor: '#4c3222',
      timberColor: '#3a2418',
      trimColor: '#b7a68e'
    })
    clickableMeshes = [floor]

    const plaque = makePlaqueMesh('松影古玩', '旧籍碑帖 · 印谱掌眼', '#261d18', '#d9a84e')
    plaque.position.set(0, 2.38, -2.68)
    scene.add(plaque)

    const shelfWood = clayMat('#4f3120')
    for (const sx of [-2.85, 2.85]) {
      addMesh(scene, 'curio_shelf', makeRoundedBox(0.62, 2.25, 3.2, 0.05, 2), shelfWood, sx, 1.12, -0.45)
      for (let i = 0; i < 4; i++) {
        addMesh(scene, 'book_stack_' + i, makeRoundedBox(0.36, 0.18, 0.48, 0.02, 1), clayMat(i % 2 ? '#3b586e' : '#8c5f3c'), sx, 0.55 + i * 0.48, -1.2 + i * 0.45)
        addMesh(scene, 'celadon_vase_' + i, makeRoundedCyl(0.08, 0.11, 0.30, 14), clayMat('#8cb4a8', { roughness: 0.42 }), sx, 0.62 + i * 0.48, -0.5 + (i % 2) * 0.4)
      }
    }

    addMesh(scene, 'appraisal_desk', makeRoundedBox(3.25, 0.84, 1.04, 0.05, 2), shelfWood, 0, 0.42, -1.42)
    addMesh(scene, 'folio_scroll', makeRoundedBox(0.58, 0.05, 0.38, 0.015, 1), clayMat('#f4ead2'), -0.55, 0.88, -1.38)
    addMesh(scene, 'stone_seal', makeRoundedBox(0.12, 0.20, 0.12, 0.02, 1), clayMat('#c48945'), 0.98, 0.94, -1.34)
    const scrollGroup = new THREE.Group()
    scrollGroup.name = 'curio_double_scroll_group'; scrollGroup.visible = false
    scrollGroup.position.set(0.0, 0.888, -1.31)
    scrollGroup.rotation.x = 0.20
    scrollGroup.scale.setScalar(1.13)
    addMesh(scrollGroup, 'brocade_backing', makeRoundedBox(1.56, 0.028, 0.68, 0.01, 1), clayMat('#4a2d54', { roughness: 0.82 }), 0, 0, 0)
    const scTex = makeScrollSilkTex()
    const silkPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.30, 0.54), scTex ? new THREE.MeshStandardMaterial({ map: scTex, roughness: 0.36, emissive: 0xfff1d0, emissiveIntensity: 0.11 }) : clayMat('#fbf3de'))
    silkPlane.rotation.x = -Math.PI / 2; silkPlane.position.set(0, 0.022, 0); scrollGroup.add(silkPlane)
    addMesh(scrollGroup, 'roller_l', makeRoundedCyl(0.036, 0.036, 0.76, 14), clayMat('#d6a444'), -0.78, 0.026, 0, Math.PI / 2, 0, 0)
    addMesh(scrollGroup, 'roller_r', makeRoundedCyl(0.036, 0.036, 0.76, 14), clayMat('#d6a444'), 0.78, 0.026, 0, Math.PI / 2, 0, 0)
    for (const wx of [-0.42, 0.42]) addMesh(scrollGroup, 'brass_weight', makeRoundedBox(0.24, 0.022, 0.036, 0.006, 1), celadonMat('#e2b548', { roughness: 0.30, metalness: 0.24 }), wx, 0.032, -0.24)
    addMesh(scrollGroup, 'cinnabar_box', makeRoundedCyl(0.115, 0.125, 0.068, 16), clayMat('#b22e22'), 0.94, 0.034, 0.15)
    addMesh(scrollGroup, 'cinnabar_paste', makeRoundedCyl(0.085, 0.085, 0.072, 14), clayMat('#de3c2b', { emissive: 0x991d11, emissiveIntensity: 0.36 }), 0.94, 0.038, 0.15)
    const deskLampGlow = new THREE.PointLight(0xffe4aa, 2.25, 6.2, 1.32)
    deskLampGlow.position.set(-0.04, 0.98, 0.38)
    const shelfCoolFill = new THREE.PointLight(0xdaf0ff, 1.45, 7.8, 1.3)
    shelfCoolFill.position.set(0, 2.05, 0.35)
    scrollGroup.add(deskLampGlow, shelfCoolFill)
    scene.add(scrollGroup)

    obstacles = [
      { minX: -3.1, maxX: -2.2, minZ: -2.2, maxZ: 1.35 },
      { minX: 2.2, maxX: 3.1, minZ: -2.2, maxZ: 1.35 },
      { minX: -1.85, maxX: 1.85, minZ: -2.15, maxZ: -0.75 }
    ]
    hotspots = [
      { id: 'counter', kind: 'action', label: '鉴宝长案 · 与许掌柜掌眼论道（行商线）', labelEn: 'Appraisal Desk · Authenticate Curios', x: 0, z: -0.28, radius: 0.92, focus: { x: 0, y: 0.92, z: -1.42 } },
      { id: 'exit', kind: 'exit', label: '走出古玩铺 · 回到平江路', labelEn: 'Step Out onto Pingjiang Road', x: 0, z: 2.22, radius: 0.65, focus: { x: 0, y: 0.45, z: 2.22 } }
    ]
    npcSpecs = [
      { id: 'curio_broker_xu', kind: 'suzhou_uncle', x: 0, y: 0.16, z: -2.18, yaw: 0.04, hotspotId: 'counter' }
    ]
  } else if (shopId === 'lease_shop') {
    const { floor, woodMat } = buildShell(scene, {
      bgHex: '#eee7d8',
      floorColor: '#b79772',
      tileAltColor: '#a68663',
      wallColor: '#fbf6ec',
      wainscotColor: '#66432e',
      timberColor: '#4a2f20',
      trimColor: '#cbbba0'
    })
    clickableMeshes = [floor]

    const shopPlaque = makePlaqueMesh('吉铺招租', '临河旺铺 · 寻有缘掌柜', '#2c221d', '#e8b956', { width: 2.35 })
    shopPlaque.position.set(0, 2.36, -2.66)
    scene.add(shopPlaque)
    setPlaqueText = (title, sub) => shopPlaque.userData.updatePlaque?.(title, sub)

    const riverWin = makeLatticeWindow(woodMat, clayMat('#d6ecea', { roughness: 0.55, emissive: 0xb4ded8, emissiveIntensity: 0.46, transparent: true, opacity: 0.74 }), 2.25, 1.40)
    riverWin.position.set(-1.76, 1.65, -2.66)
    scene.add(riverWin)
    addMesh(scene, 'win_sky_backdrop', makeRoundedBox(2.18, 1.32, 0.03, 0.01, 1), clayMat('#c4e2e0', { emissive: 0xa4d4d2, emissiveIntensity: 0.38 }), -1.76, 1.65, -2.74, 0, 0, 0, false)
    addMesh(scene, 'win_distant_wall', makeRoundedBox(0.98, 0.44, 0.04, 0.01, 1), clayMat('#f4efe4'), -1.98, 1.34, -2.71, 0, 0, 0, false)
    addMesh(scene, 'win_distant_roof', makeRoundedBox(1.14, 0.16, 0.05, 0.02, 1), clayMat('#353c43'), -1.98, 1.62, -2.70, 0, 0, 0.04, false)
    addMesh(scene, 'win_canal_lantern', makeClaySphere(0.06, 10, 8), clayMat('#e44830', { emissive: 0xffa048, emissiveIntensity: 0.95 }), -1.30, 1.48, -2.70, 0, 0, 0, false)
    addMesh(scene, 'win_water_refl', makeRoundedBox(0.56, 0.08, 0.04, 0.01, 1), clayMat('#ffca72', { emissive: 0xffae46, emissiveIntensity: 0.88 }), -1.32, 1.14, -2.70, 0, 0, 0, false)
    addMesh(scene, 'win_water_refl2', makeRoundedBox(0.38, 0.06, 0.04, 0.01, 1), clayMat('#ffd98c', { emissive: 0xffb852, emissiveIntensity: 0.82 }), -1.56, 1.05, -2.70, 0, 0, 0, false)

    addMesh(scene, 'shop_counter', makeRoundedBox(3.45, 0.88, 0.98, 0.05, 2), clayMat('#73482e'), 0.45, 0.44, -1.35)
    for (const dx of [0.18, 0.42, 0.64]) {
      addMesh(scene, 'vessel_sample', makeClayBowl(0.09, 0.09, 14), clayMat('#9ec4b8', { roughness: 0.26 }), dx, 0.91, -1.32)
    }
    const pwGroup = new THREE.Group(); pwGroup.name = 'lease_celadon_paperweight'; pwGroup.visible = false
    pwGroup.position.set(-0.32, 0.885, -1.20); pwGroup.rotation.y = 0.20; pwGroup.scale.setScalar(1.12)
    addMesh(pwGroup, 'pw_silk_mat', makeRoundedBox(0.72, 0.016, 0.48, 0.008, 1), clayMat('#f5ead0'), 0, 0.008, 0)
    addMesh(pwGroup, 'pw_plinth', makeRoundedBox(0.55, 0.068, 0.36, 0.02, 1), clayMat('#3e2518'), 0, 0.044, 0)
    const miniOrient = makeGateOfOrientMonument(0.082); miniOrient.position.set(0, 0.078, 0); pwGroup.add(miniOrient)
    const pwLight = new THREE.PointLight(0xe4f9ff, 1.45, 4.2, 1.35); pwLight.position.set(-0.05, 0.98, 0.48); pwGroup.add(pwLight)
    scene.add(pwGroup)
    const cpGroup = new THREE.Group(); cpGroup.name = 'lease_clay_pipa'; cpGroup.visible = false
    cpGroup.position.set(1.36, 0, -0.92); cpGroup.rotation.y = -0.52; cpGroup.scale.setScalar(1.08); const pSp = new THREE.PointLight(0xffe6b3, 1.35, 4.5, 1.35); pSp.position.set(0.2, 1.65, 0.65); cpGroup.add(pSp)
    addMesh(cpGroup, 'pipa_ped', makeRoundedCyl(0.30, 0.34, 0.82, 16), clayMat('#523220'), 0, 0.41, 0)
    addMesh(cpGroup, 'pipa_mat', makeRoundedCyl(0.26, 0.26, 0.025, 16), clayMat('#e8c67c'), 0, 0.83, 0)
    const bpMat = clayMat('#e4a66b', { roughness: 0.74 }), darkWood = clayMat('#3b2013')
    const pB = addMesh(cpGroup, 'gift_pipa', makeClaySphere(0.30, 16, 12), bpMat, 0, 1.20, 0); pB.scale.set(0.86, 1.38, 0.38)
    addMesh(cpGroup, 'gift_rosette', makeClaySphere(0.065, 10, 8), clayMat('#8c2f23'), 0, 1.25, 0.108)
    addMesh(cpGroup, 'gift_neck', makeRoundedCyl(0.036, 0.046, 0.58, 10), bpMat, 0.07, 1.64, 0, 0, 0, -0.18)
    addMesh(cpGroup, 'pipa_bridge', makeRoundedBox(0.20, 0.034, 0.045, 0.01, 1), darkWood, -0.01, 1.06, 0.11)
    for (const sx of [-0.048, -0.016, 0.016, 0.048]) addMesh(cpGroup, 'pipa_str', makeRoundedCyl(0.006, 0.006, 0.78, 6), clayMat('#fae29d'), sx + 0.03, 1.42, 0.112, 0, 0, -0.12, false)
    for (const py of [1.72, 1.84]) addMesh(cpGroup, 'pipa_peg', makeRoundedCyl(0.014, 0.014, 0.20, 8), darkWood, 0.11, py, 0, 0, 0, Math.PI / 2)
    scene.add(cpGroup)
    const intLans = new THREE.Group(); intLans.name = 'lease_interior_lanterns'; intLans.visible = false
    for (const lx of [-1.62, 1.62]) {
      const l = makeLantern(0xeb9e2b, 0xfff3c4, 0xde8416, 1.16); l.scale.setScalar(1.05); l.position.set(lx, 2.12, -1.92)
      const lg = new THREE.PointLight(0xffbd58, 1.68, 6.5, 1.35); lg.position.set(lx, 1.92, -1.68)
      intLans.add(l, lg)
    }
    const counterFrontFill = new THREE.PointLight(0xfff2d8, 1.42, 7.5, 1.35)
    counterFrontFill.position.set(0.35, 1.72, 0.75)
    intLans.add(counterFrontFill)
    scene.add(intLans)

    const guestTable = makeTableAndStools(clayMat('#875638'), clayMat('#aa7a55'), true)
    guestTable.position.set(-1.95, 0, 0.65)
    scene.add(guestTable)

    obstacles = [
      { minX: -1.45, maxX: 2.35, minZ: -2.05, maxZ: -0.72 },
      { minX: -2.75, maxX: -1.18, minZ: -0.12, maxZ: 1.42 }
    ]
    hotspots = [
      { id: 'counter', kind: 'action', label: '掌柜柜台 · 盘店换匾或坐堂迎客', labelEn: 'Shop Counter · Lease Storefront or Host Guests', x: 0.45, z: -0.22, radius: 0.94, focus: { x: 0.45, y: 0.95, z: -1.35 } },
      { id: 'exit', kind: 'exit', label: '走出铺面 · 回到平江路', labelEn: 'Step Out onto Pingjiang Road', x: 0, z: 2.22, radius: 0.65, focus: { x: 0, y: 0.45, z: 2.22 } }
    ]
    npcSpecs = [
      { id: 'lease_host_npc', kind: 'suzhou_uncle', x: 1.35, y: 0.16, z: -2.12, yaw: -0.15, hotspotId: 'counter' },
      { id: 'lease_visitor_npc', kind: 'tea_tourist', x: -2.35, y: 0, z: 0.65, yaw: 1.35, hotspotId: 'counter' }
    ]
  } else if (shopId === 'waterway') {
    scene.background = new THREE.Color('#d7e7e4')
    const wHemi = new THREE.HemisphereLight(0xf6fbfa, 0x8ea9a2, 0.88)
    scene.add(wHemi)
    const sun = new THREE.DirectionalLight(0xfff2d9, 1.75)
    sun.position.set(5, 9, 6)
    sun.castShadow = true
    scene.add(sun, sun.target)

    const waterMat = clayMat('#5d9991', { roughness: 0.20, metalness: 0.10 })
    addMesh(scene, 'canal_water', makeRoundedBox(16.8, 0.24, 18.5, 0.06, 1), waterMat, 0, -0.32, -3.2, 0, 0, 0, false)
    // East Qilin stone arch bridge + flanking Pingjiang whitewashed gable & pagoda skyline
    addMesh(scene, 'bg_stone_arch', makeClayTorus(2.55, 0.34, 12, 28), clayMat('#969b98'), 0, 0.12, -5.35)
    addMesh(scene, 'bg_bridge_deck', makeRoundedBox(6.2, 0.34, 1.15, 0.06, 2), clayMat('#8a908d'), 0, 2.48, -5.35)
    const bridgeGlow = new THREE.PointLight(0xff9c4a, 2.1, 10.5, 1.35); bridgeGlow.position.set(0, 2.25, -4.85); scene.add(bridgeGlow)
    for (const bx of [-2.15, 2.15]) {
      const bl = makeLantern(0xd6402b, 0xf2c45a, 0xb82b18, 1.25); bl.scale.setScalar(0.84); bl.position.set(bx, 2.18, -4.95); scene.add(bl)
    }
    const bankWinMat = clayMat('#ffe4a0', { roughness: 0.55, emissive: 0xffbf5e, emissiveIntensity: 0.35 })
    const wallBisque = clayMat('#ece5d8'), tileDark = clayMat('#2f363e'), bankStone = clayMat('#7c8280')
    for (const side of [-1, 1]) {
      addMesh(scene, 'canal_embankment', makeRoundedBox(1.8, 0.52, 14.5, 0.06, 1), bankStone, side * 4.15, -0.04, -4.2, 0, 0, 0, false)
      for (const [idx, bz] of [[-2.6, 0], [-5.2, 1], [-7.8, 2]].map(([z, i]) => [i, z])) {
        const h = 2.25 + (idx % 2) * 0.42, x0 = side * 4.35
        addMesh(scene, 'bank_house_' + idx, makeRoundedBox(2.05, h, 2.35, 0.06, 2), wallBisque, x0, h * 0.5 + 0.16, bz)
        addMesh(scene, 'bank_roof_' + idx, makeRoundedBox(2.38, 0.42, 2.58, 0.08, 2), tileDark, x0, h + 0.32, bz, 0, 0, side * -0.10)
        addMesh(scene, 'horse_gable_' + idx, makeRoundedBox(2.12, 0.48, 0.18, 0.04, 1), wallBisque, x0, h + 0.56, bz + 1.15)
        addMesh(scene, 'bank_win_' + idx, makeRoundedBox(0.08, 0.62, 0.78, 0.02, 1), bankWinMat, side * 3.31, 1.32, bz, 0, 0, 0, false)
      }
    }
    for (let t = 0; t < 4; t++) {
      const pw = 1.45 - t * 0.22, py = 1.45 + t * 0.92
      addMesh(scene, 'waterway_pagoda_' + t, makeRoundedBox(pw, 0.72, pw, 0.05, 1), wallBisque, -2.15, py, -9.2)
      addMesh(scene, 'waterway_pagoda_eave_' + t, makeRoundedBox(pw * 1.32, 0.22, pw * 1.32, 0.06, 1), tileDark, -2.15, py + 0.42, -9.2)
    }
    const pagodaGlow = new THREE.PointLight(0xffc97a, 1.55, 9.5, 1.35); pagodaGlow.position.set(-1.65, 3.85, -7.85); scene.add(pagodaGlow)
    const riverReflMat = new THREE.MeshBasicMaterial({ color: 0xffad58, transparent: true, opacity: 0.24 })
    const canalFill = new THREE.PointLight(0xffcd8a, 0, 15.0, 1.28); canalFill.position.set(0, 2.65, -3.25); scene.add(canalFill)
    const lotusReflMat = new THREE.MeshBasicMaterial({ color: 0xffa6bd, transparent: true, opacity: 0.42 })
    for (const [rx, rz, rw, rd] of [[-2.05, -4.65, 0.72, 1.35], [2.05, -4.65, 0.72, 1.35], [0, -4.85, 1.95, 0.56], [0, -3.65, 1.45, 0.28], [-2.9, -3.1, 0.48, 1.55], [2.9, -3.1, 0.48, 1.55], [-2.9, -5.7, 0.48, 1.55], [2.9, -5.7, 0.48, 1.55]]) {
      const rf = new THREE.Mesh(new THREE.PlaneGeometry(rw, rd), riverReflMat)
      rf.rotation.x = -Math.PI * 0.5; rf.position.set(rx, -0.194, rz); scene.add(rf)
    }
    setTimePeriod = period => {
      if (period === 'night') {
        scene.background.set('#233b52'); waterMat.color.set('#245566'); wHemi.intensity = 0.84; sun.intensity = 1.06; sun.color.set('#b4d6fc')
        bankWinMat.emissiveIntensity = 1.05; bridgeGlow.intensity = 2.65; pagodaGlow.intensity = 2.15; canalFill.intensity = 2.15
        riverReflMat.opacity = 0.40; lotusReflMat.opacity = 0.42
      } else if (period === 'dusk') {
        scene.background.set('#e8b594'); waterMat.color.set('#46797a'); wHemi.intensity = 0.74; sun.intensity = 1.52; sun.color.set('#ffa668')
        bankWinMat.emissiveIntensity = 0.65; bridgeGlow.intensity = 1.55; pagodaGlow.intensity = 1.05; canalFill.intensity = 0.85
        riverReflMat.opacity = 0.20; lotusReflMat.opacity = 0.22
      } else {
        scene.background.set('#d7e7e4'); waterMat.color.set('#5d9991'); wHemi.intensity = 0.88; sun.intensity = 1.75; sun.color.set('#fff2d9')
        bankWinMat.emissiveIntensity = 0.22; bridgeGlow.intensity = 0.35; pagodaGlow.intensity = 0; canalFill.intensity = 0
        riverReflMat.opacity = 0.09; lotusReflMat.opacity = 0.08
      }
    }
    const pierFloor = addMesh(scene, 'stone_pier', makeRoundedBox(3.6, 0.34, 1.65, 0.06, 2), clayMat('#9ba09d'), 0, -0.12, 1.95, 0, 0, 0, false)

    const boatGroup = new THREE.Group()
    scene.add(boatGroup)
    const hullMat = clayMat('#633e28')
    const boatDeck = addMesh(boatGroup, 'boat_deck', makeRoundedBox(2.75, 0.22, 4.45, 0.08, 2), clayMat('#9e6c45'), 0, -0.08, -0.45, 0, 0, 0, false)
    addMesh(boatGroup, 'boat_rail_l', makeRoundedBox(0.16, 0.36, 4.25, 0.05, 1), hullMat, -1.32, 0.14, -0.45)
    addMesh(boatGroup, 'boat_rail_r', makeRoundedBox(0.16, 0.36, 4.25, 0.05, 1), hullMat, 1.32, 0.14, -0.45)
    addMesh(boatGroup, 'boat_canopy', makeRoundedCyl(1.32, 1.32, 1.85, 18), clayMat('#3e352f'), 0, 1.14, -0.15, Math.PI / 2, 0, 0)
    addMesh(boatGroup, 'cabin_tea_table', makeRoundedBox(0.86, 0.44, 0.72, 0.04, 2), hullMat, 0, 0.24, -0.45)
    const lotusBow = new THREE.Group(); lotusBow.name = 'waterway_lotus_bow_group'; lotusBow.visible = false
    lotusBow.position.set(0, 0.31, -2.26); lotusBow.scale.setScalar(1.08)
    for (const lx of [-0.58, 0.58]) {
      addMesh(lotusBow, 'lotus_post', makeRoundedCyl(0.035, 0.045, 0.38, 10), hullMat, lx, 0.12, 0)
      addMesh(lotusBow, 'lotus_pad', makeRoundedCyl(0.28, 0.22, 0.05, 14), clayMat('#4a9461'), lx, 0.31, 0)
      addMesh(lotusBow, 'lotus_petals_outer', makeClayBowl(0.24, 0.16, 14), clayMat('#f287a1', { roughness: 0.76, emissive: 0xea6889, emissiveIntensity: 0.68 }), lx, 0.36, 0)
      addMesh(lotusBow, 'lotus_petals_inner', makeClayBowl(0.16, 0.14, 12), clayMat('#ffd1dd', { roughness: 0.74, emissive: 0xf498af, emissiveIntensity: 0.76 }), lx, 0.42, 0)
      addMesh(lotusBow, 'lotus_core', makeClaySphere(0.09, 12, 10), clayMat('#fff3b8', { emissive: 0xf8c448, emissiveIntensity: 1.22 }), lx, 0.50, 0, 0, 0, 0, false)
      const lrf = new THREE.Mesh(new THREE.CircleGeometry(0.48, 16), lotusReflMat)
      lrf.rotation.x = -Math.PI * 0.5; lrf.scale.set(0.9, 1.35, 1); lrf.position.set(lx * 1.08, -0.50, -0.26); lotusBow.add(lrf)
    }
    const lGlow = new THREE.PointLight(0xffba72, 2.55, 8.5, 1.3); lGlow.position.set(0, 0.74, -0.05)
    const bowFrontFill = new THREE.PointLight(0xffe7ba, 1.65, 6.8, 1.35); bowFrontFill.position.set(0.95, 1.15, 0.95)
    lotusBow.add(lGlow, bowFrontFill)
    boatGroup.add(lotusBow)

    clickableMeshes = [pierFloor, boatDeck]
    bounds.minX = -1.15; bounds.maxX = 1.15; bounds.minZ = -2.15; bounds.maxZ = 2.38
    spawn.x = 0; spawn.z = 1.85
    obstacles = [{ minX: -0.58, maxX: 0.58, minZ: -1.02, maxZ: -0.08 }]
    hotspots = [
      { id: 'oar_stern', kind: 'action', label: '船尾摇橹 · 听沈船娘唱吴歌与水路摆渡', labelEn: 'Boat Stern · River Ballads & Ferry', x: 0, z: -1.55, radius: 0.9, focus: { x: 0, y: 0.75, z: -2.1 } },
      { id: 'exit', kind: 'exit', label: '踏上东麒麟桥石埠 · 回街面', labelEn: 'Step Ashore onto Qilin Stone Pier', x: 0, z: 2.15, radius: 0.68, focus: { x: 0, y: 0.35, z: 2.15 } }
    ]
    npcSpecs = [{ id: 'canal_boatwoman', kind: 'boatman', x: -0.35, y: 0.04, z: -2.28, yaw: 0.12, hotspotId: 'oar_stern' }]
    onUpdateRoom = (_dt, simTime) => { boatGroup.position.y = Math.sin(simTime * 1.6) * 0.025; lGlow.intensity = 2.48 + Math.sin(simTime * 2.4) * 0.24 }
  } else if (shopId === 'back_alley') {
    const { floor, warmGlow } = buildShell(scene, {
      bgHex: '#cfd6d8',
      floorColor: '#6d7375',
      tileAltColor: '#5d6366',
      wallColor: '#dedbd2',
      wainscotColor: '#575b56',
      timberColor: '#3d332c',
      trimColor: '#838782'
    })
    clickableMeshes = [floor]

    for (const [jx, jz] of [[-2.45, -1.65], [-1.98, -1.78], [-2.25, -1.22], [2.35, -1.55]]) {
      addMesh(scene, 'wine_jar', makeClaySphere(0.24, 14, 10), clayMat('#6b442e'), jx, 0.24, jz)
      addMesh(scene, 'jar_lid', makeRoundedCyl(0.11, 0.13, 0.07, 12), clayMat('#b83b2d'), jx, 0.47, jz)
    }
    const alleyTable = makeTableAndStools(clayMat('#583b28'), clayMat('#6e4c36'), false)
    alleyTable.position.set(0.35, 0, -1.25)
    scene.add(alleyTable)

    const amberLantern = makeLantern(0xe89b38, 0x4b3322)
    amberLantern.position.set(-0.85, 2.18, -2.15)
    scene.add(amberLantern)
    const amberLight = new THREE.PointLight(0xffa43b, 0.25, 7.5, 1.5)
    amberLight.position.set(-0.85, 1.95, -1.95)
    scene.add(amberLight)

    setTimePeriod = period => {
      const night = period === 'night' || period === 'dusk'
      scene.background.set(night ? '#1c2430' : '#cfd6d8')
      warmGlow.intensity = night ? 0.45 : 1.05
      amberLight.intensity = night ? 2.45 : 0.2
    }

    obstacles = [
      { minX: -3.05, maxX: -1.55, minZ: -2.25, maxZ: -0.82 },
      { minX: -0.45, maxX: 1.15, minZ: -1.95, maxZ: -0.55 },
      { minX: 1.85, maxX: 3.05, minZ: -2.15, maxZ: -1.05 }
    ]
    hotspots = [
      { id: 'lantern_nook', kind: 'action', label: '琥珀风灯酒桌 · 察看暗巷灯号与市井说和', labelEn: 'Amber Lantern Table · Street Arbitration', x: 0.35, z: 0.02, radius: 0.95, focus: { x: 0.1, y: 0.95, z: -1.35 } },
      { id: 'exit', kind: 'exit', label: '走出暗巷 · 回到平江街口', labelEn: 'Slip Out to Pingjiang Street', x: 0, z: 2.22, radius: 0.65, focus: { x: 0, y: 0.45, z: 2.22 } }
    ]
    npcSpecs = [{ id: 'alley_brother_lu', kind: 'suzhou_uncle', x: 0.35, y: 0, z: -2.02, yaw: 0.05, hotspotId: 'lantern_nook' }]
  } else if (shopId === 'east_office') {
    const { floor } = buildShell(scene, {
      bgHex: '#dff0f2',
      floorColor: '#e4efee',
      tileAltColor: '#d3e5e3',
      wallColor: '#f3f9f8',
      wainscotColor: '#bed6d4',
      timberColor: '#7eaeb3',
      trimColor: '#9fc5c7',
      glaze: 'celadon'
    })
    clickableMeshes = [floor]

    const plaque = makePlaqueMesh('金鸡湖西·双城企划室', 'CELADON SKYLINE STUDIO', '#284a52', '#bfe2df', { width: 2.45 })
    plaque.position.set(0, 2.44, -2.66)
    scene.add(plaque)

    addMesh(scene, 'lake_backdrop', makeRoundedBox(5.6, 1.55, 0.06, 0.02, 1), celadonMat('#cbe5ea', { emissive: 0x9fd0da, emissiveIntensity: 0.35 }), 0, 1.52, -2.72, 0, 0, 0, false)
    const gateModel = makeGateOfOrientMonument(0.11)
    gateModel.position.set(0.85, 0.78, -2.60)
    scene.add(gateModel)
    addMesh(scene, 'west_wall_silhouette', makeRoundedBox(1.25, 0.34, 0.08, 0.03, 1), clayMat('#556168'), -1.45, 0.94, -2.63, 0, 0, 0, false)

    addMesh(scene, 'celadon_board_table', makeRoundedBox(3.15, 0.12, 1.18, 0.06, 2), celadonMat('#eef7f6', { roughness: 0.22 }), 0, 0.76, -0.88)
    addMesh(scene, 'table_pedestal_l', makeRoundedCyl(0.16, 0.24, 0.72, 16), celadonMat('#8bb7bc'), -0.95, 0.36, -0.88)
    addMesh(scene, 'table_pedestal_r', makeRoundedCyl(0.16, 0.24, 0.72, 16), celadonMat('#8bb7bc'), 0.95, 0.36, -0.88)
    for (const cx of [-0.85, 0, 0.85]) {
      addMesh(scene, 'pour_over_cup', makeClayBowl(0.065, 0.075, 14), celadonMat('#78aeb4'), cx, 0.83, -0.88)
    }

    obstacles = [{ minX: -1.85, maxX: 1.85, minZ: -1.95, maxZ: -0.15 }]
    hotspots = [
      { id: 'board_table', kind: 'action', label: '青白瓷会议席 · 与林总监推进双城企划', labelEn: 'Celadon Board Table · Pitch with Director Lin', x: 0, z: 0.32, radius: 0.96, focus: { x: 0, y: 0.95, z: -0.95 } },
      { id: 'exit', kind: 'exit', label: '步出写字楼 · 回到金鸡湖亲水长廊', labelEn: 'Step Out to Jinji Lake Promenade', x: 0, z: 2.22, radius: 0.68, focus: { x: 0, y: 0.45, z: 2.22 } }
    ]
    npcSpecs = [
      { id: 'east_director_lin', kind: 'tea_tourist', x: -0.45, y: 0.08, z: -1.95, yaw: 0.08, hotspotId: 'board_table' },
      { id: 'east_partner_guest', kind: 'hanfu_girl', x: 0.65, y: 0.08, z: -1.95, yaw: -0.12, hotspotId: 'board_table' }
    ]
  } else if (shopId === 'east_gallery') {
    const { floor } = buildShell(scene, {
      bgHex: '#e6f3f1',
      floorColor: '#edf5f4',
      tileAltColor: '#dcebe9',
      wallColor: '#f8fcfb',
      wainscotColor: '#c7dedc',
      timberColor: '#86b5b8',
      trimColor: '#abcfd0',
      glaze: 'celadon'
    })
    clickableMeshes = [floor]

    const plaque = makePlaqueMesh('双面绣姑苏 · 湖滨艺术馆', 'DOUBLE-SILK SUZHOU PAVILION', '#25474e', '#d6ece9', { width: 2.55 })
    plaque.position.set(0, 2.46, -2.66)
    scene.add(plaque)

    addMesh(scene, 'gallery_sky_window', makeRoundedBox(5.5, 1.42, 0.05, 0.02, 1), celadonMat('#cae4e8', { emissive: 0xa4d4dc, emissiveIntensity: 0.32 }), 0, 1.50, -2.72, 0, 0, 0, false)
    addMesh(scene, 'gallery_dusk_band', makeRoundedBox(5.4, 0.32, 0.06, 0.02, 1), celadonMat('#f0ca9e', { emissive: 0xebb878, emissiveIntensity: 0.34 }), 0, 1.02, -2.70, 0, 0, 0, false)
    addMesh(scene, 'gallery_west_gable', makeRoundedBox(1.38, 0.36, 0.07, 0.03, 1), clayMat('#525e66'), -1.85, 0.98, -2.66, 0, 0, 0, false)
    addMesh(scene, 'gallery_west_pagoda', makeRoundedCyl(0.10, 0.24, 0.68, 8), clayMat('#4a555d'), -1.42, 1.30, -2.66, 0, 0, 0, false)
    addMesh(scene, 'gallery_east_refl', makeRoundedBox(1.45, 0.10, 0.07, 0.02, 1), celadonMat('#ffd898', { emissive: 0xffba62, emissiveIntensity: 0.52 }), 1.75, 0.92, -2.66, 0, 0, 0, false)

    addMesh(scene, 'center_plinth', makeRoundedCyl(1.12, 1.22, 0.72, 24), celadonMat('#dfeeec', { roughness: 0.22, metalness: 0.06 }), 0, 0.36, -0.78)
    const miniGate = makeGateOfOrientMonument(0.08)
    miniGate.position.set(0.46, 0.72, -0.78)
    scene.add(miniGate)
    addMesh(scene, 'mini_pingjiang_bridge', makeClayTorus(0.36, 0.08, 10, 22), clayMat('#d8cfc0', { roughness: 0.86 }), -0.68, 0.74, -0.78)
    const silkGrp = new THREE.Group(); silkGrp.name = 'east_gallery_silk_screen_group'; silkGrp.visible = false
    silkGrp.position.set(0, 0.74, -0.78); silkGrp.scale.setScalar(1.06)
    addMesh(silkGrp, 'rw_base', makeRoundedBox(1.48, 0.15, 0.42, 0.05, 2), clayMat('#49271e', { roughness: 0.48 }), 0, 0.075, 0)
    addMesh(silkGrp, 'rw_pillar_l', makeRoundedCyl(0.04, 0.05, 0.52, 10), clayMat('#5c2f23', { roughness: 0.48 }), -0.52, 0.32, 0)
    addMesh(silkGrp, 'rw_pillar_r', makeRoundedCyl(0.04, 0.05, 0.52, 10), clayMat('#5c2f23', { roughness: 0.48 }), 0.52, 0.32, 0)
    addMesh(silkGrp, 'rw_ring', makeClayTorus(0.76, 0.068, 14, 34), clayMat('#5c2f23', { roughness: 0.46 }), 0, 0.90, 0)
    addMesh(silkGrp, 'gold_inner_ring', makeClayTorus(0.70, 0.024, 10, 32), celadonMat('#f0c45a', { emissive: 0xd4982c, emissiveIntensity: 0.40 }), 0, 0.90, 0)
    const silkTex = makeCircularSilkScreenTex()
    const silkMat = silkTex ? new THREE.MeshStandardMaterial({ map: silkTex, roughness: 0.30, side: THREE.DoubleSide, emissive: 0xffe8b4, emissiveIntensity: 0.13 }) : celadonMat('#fff6dc')
    const silkDisc = new THREE.Mesh(new THREE.CircleGeometry(0.69, 44), silkMat)
    silkDisc.position.set(0, 0.90, 0); silkGrp.add(silkDisc)
    const sSpot = new THREE.PointLight(0xffe5aa, 2.08, 7.6, 1.32); sSpot.position.set(-0.10, 1.62, 1.12)
    const cRim = new THREE.PointLight(0xc2f2f8, 1.28, 7.2, 1.35); cRim.position.set(0.85, 1.48, -0.55)
    silkGrp.add(sSpot, cRim)
    scene.add(silkGrp)

    for (const gx of [-2.35, 2.35]) {
      addMesh(scene, 'side_plinth', makeRoundedBox(0.76, 0.88, 0.76, 0.12, 2), celadonMat('#cfe3e1'), gx, 0.44, -0.65)
      const fanProp = makeFoldingFanProp(clayMat('#7c4c2e'), clayMat('#f8eed4'), 0.86)
      fanProp.position.set(gx, 0.96, -0.65)
      scene.add(fanProp)
    }

    obstacles = [
      { minX: -1.32, maxX: 1.32, minZ: -1.98, maxZ: 0.42 },
      { minX: -2.85, maxX: -1.82, minZ: -1.18, maxZ: -0.12 },
      { minX: 1.82, maxX: 2.85, minZ: -1.18, maxZ: -0.12 }
    ]
    hotspots = [
      { id: 'curator_podium', kind: 'action', label: '中央双釉展台 · 与主策展人 Clara 对接双城特展', labelEn: 'Dual-Glaze Plinth · Curate with Clara Shen', x: 0, z: 0.92, radius: 0.95, focus: { x: 0, y: 0.96, z: -0.78 } },
      { id: 'exit', kind: 'exit', label: '步出展厅 · 回到金鸡湖亲水长廊', labelEn: 'Step Out to Jinji Lake Promenade', x: 0, z: 2.22, radius: 0.68, focus: { x: 0, y: 0.45, z: 2.22 } }
    ]
    npcSpecs = [{ id: 'east_curator_clara', kind: 'hanfu_girl', x: 1.52, y: 0, z: -0.82, yaw: -0.65, hotspotId: 'curator_podium' }]
  }

  return {
    bounds,
    spawn,
    obstacles,
    hotspots,
    npcSpecs,
    clickableMeshes,
    onUpdateRoom,
    setPlaqueText,
    setWaterBillText,
    setTimePeriod
  }
}
