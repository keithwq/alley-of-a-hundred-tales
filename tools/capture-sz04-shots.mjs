import { chromium } from 'playwright'
import { mkdirSync, writeFileSync, readFileSync, statSync, existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const outDir = 'output/sz04-showcase'
const part = process.env.SHOT_PART || 'all'
mkdirSync(outDir, { recursive: true })

const browser = await chromium.launch({
  channel: existsSync(chromium.executablePath()) ? undefined : 'chrome',
  args: ['--enable-unsafe-swiftshader']
})

const errors = []
const shots = []

async function pickFirstChoice(page, spaceId, hsId) {
  await page.evaluate(([s, h]) => {
    window.__TSSZ__.openDrama(s, h)
    document.querySelector('#tssz-modal button[data-cidx="0"]')?.click()
  }, [spaceId, hsId])
}

async function frameVerifyAndSnap(page, camSpec, checkPoints, filename, label) {
  let actualCam = camSpec
  if (camSpec === 'AUTO_STREET_PLAQUE') {
    actualCam = await page.evaluate(() => {
      window.__TSSZ__.setCleanMode(true)
      return window.__TSSZ__.aimStreetPlaqueClear()
    })
    assert.ok(actualCam, 'Failed to find clear walkable street camera for W1 plaque')
  } else {
    await page.evaluate(spec => {
      window.__TSSZ__.setCleanMode(true)
      window.__TSSZ__.setCamera(spec)
    }, camSpec)
  }
  await page.waitForTimeout(60)

  const projected = []
  for (const pt of checkPoints) {
    const p = await page.evaluate(([x, y, z]) => window.__TSSZ__.projectWorld(x, y, z), pt.xyz)
    assert.ok(p.nx >= 0.05 && p.nx <= 0.95 && p.ny >= 0.06 && p.ny <= 0.92 && p.z < 1,
      `${filename} prop ${pt.name} out of breathing frame: ${JSON.stringify(p)}`)
    projected.push({ name: pt.name, nx: Number(p.nx.toFixed(3)), ny: Number(p.ny.toFixed(3)) })
  }

  const path = `${outDir}/${filename}`
  await page.screenshot({ path, type: 'jpeg', quality: 95 })
  const bytes = statSync(path).size
  assert.ok(bytes > 35000, `Screenshot ${filename} unexpectedly small (${bytes} B)`)
  shots.push({ filename, label, bytes, cleanScenic: true, camera: actualCam, projected })
}

try {
  const page = await browser.newPage({
    viewport: { width: 1600, height: 960 },
    offline: true,
    deviceScaleFactor: 1
  })
  page.on('pageerror', e => errors.push('PAGEERROR: ' + String(e)))
  page.on('console', e => { if (e.type() === 'error') errors.push('CONSOLE: ' + e.text()) })

  await page.goto(pathToFileURL('index.html').href)
  await page.waitForFunction(() => Boolean(window.__TSSZ__ && document.getElementById('boot-splash')?.hidden), { timeout: 20000 })
  await page.waitForTimeout(50)

  // 1. 摆渡至北段并走到 W1 临河铺位门前
  await page.evaluate(() => {
    window.__TSSZ__.enterSpace('waterway')
    window.__TSSZ__.openDrama('waterway', 'oar_stern')
    document.querySelector('button[data-cidx="1"]')?.click()
  })
  await page.waitForTimeout(40)

  await page.evaluate(() => {
    const btns = [...document.querySelectorAll('#space-strip .space-pill')]
    btns.find(b => b.textContent.includes('临河铺位'))?.click()
  })
  await page.waitForFunction(() => window.__TSSZ__.getState().currentSpaceId === 'lease_shop', { timeout: 12000 })

  // 2. 盘下「听雨茶器肆」并跑通 3 日 9 幕熟客连续剧
  await pickFirstChoice(page, 'lease_shop', 'counter')
  for (let i = 0; i < 4; i++) await pickFirstChoice(page, 'lease_shop', 'counter')
  for (let i = 0; i < 4; i++) await pickFirstChoice(page, 'lease_shop', 'counter')
  for (let i = 0; i < 3; i++) await pickFirstChoice(page, 'lease_shop', 'counter')

  if (part !== '2') await frameVerifyAndSnap(
    page,
    { target: [0.25, 1.32, -1.34], yaw: -0.07, elev: 0.14, dist: 5.08 },
    [
      { name: 'plaque', xyz: [0, 2.36, -2.66] },
      { name: 'river_window_gable', xyz: [-1.76, 1.65, -2.66] },
      { name: 'celadon_paperweight', xyz: [-0.32, 1.18, -1.20] },
      { name: 'clay_pipa', xyz: [1.36, 1.18, -0.92] }
    ],
    '01-lease-shop-pipa-paperweight-lanterns.jpg',
    '纯景精调图01 · 听雨茶器肆：推近提亮青白瓷镇纸与素陶琵琶受光面、木匾中轴呼应与花窗多层水影金波'
  )

  await page.evaluate(() => window.__TSSZ__.exitSpace())
  await page.waitForTimeout(40)
  let st = await page.evaluate(() => window.__TSSZ__.getState())
  const toNight = st.minutes < 1215 ? (1215 - st.minutes) : (1440 - st.minutes + 1215)
  await page.evaluate(m => window.__TSSZ__.advanceMinutes(m), toNight)
  if (part !== '2') await frameVerifyAndSnap(
    page,
    'AUTO_STREET_PLAQUE',
    [
      { name: 'street_plaque', xyz: [-5.05, 1.99, -23.97] },
      { name: 'south_alley_corridor', xyz: [-1.98, 2.15, -11.35] }
    ],
    '02-pingjiang-street-welcome-lanterns-night.jpg',
    '纯景精调图02 · 平江夜巷清朗长街：柔和面光提亮迎客木匾双灯、清朗月色飞檐层次与收拢中轴红灯水波走廊'
  )

  await page.evaluate(() => window.__TSSZ__.enterSpace('back_alley'))
  await pickFirstChoice(page, 'back_alley', 'lantern_nook')
  await page.evaluate(() => window.__TSSZ__.enterSpace('curio'))
  await pickFirstChoice(page, 'curio', 'counter')
  if (part !== '2') await frameVerifyAndSnap(
    page,
    { target: [0.04, 1.35, -1.43], yaw: 0.06, elev: 0.21, dist: 4.24 },
    [
      { name: 'scroll_center', xyz: [0, 0.90, -1.31] },
      { name: 'cinnabar_paste', xyz: [1.02, 0.92, -1.15] },
      { name: 'curio_plaque', xyz: [0, 2.38, -2.68] }
    ],
    '03-curio-unfurled-double-sided-scroll.jpg',
    '纯景精调图03 · 松影古玩铺通透鉴宝：推近居中 1.09x 水影《姑苏古今双面图》锦轴、镇尺印盒与通透博古架青瓷'
  )
  if (part === '1') {
    writeFileSync(`${outDir}/part1.json`, JSON.stringify(shots, null, 2))
    console.log('SZ04_V6_PART1_DONE'); process.exit(0)
  }

  await page.evaluate(() => window.__TSSZ__.enterSpace('waterway'))
  await pickFirstChoice(page, 'waterway', 'oar_stern')
  await frameVerifyAndSnap(
    page,
    { target: [0.20, 1.56, -2.90], yaw: 0.56, elev: 0.07, dist: 5.68 },
    [
      { name: 'lotus_lamp_l', xyz: [-0.60, 0.75, -2.26] },
      { name: 'lotus_lamp_r', xyz: [0.60, 0.75, -2.26] },
      { name: 'stone_bridge_arch', xyz: [0, 2.25, -5.35] },
      { name: 'waterway_pagoda_skyline', xyz: [-2.15, 4.2, -9.2] }
    ],
    '04-waterway-sculling-boat-lotus-lamps.jpg',
    '纯景精调图04 · 东麒麟桥清朗夜航：推近面光提亮手捏双层莲灯、多层粉金河波倒影与居中暖光古塔石拱桥'
  )

  // 图05（v6 清朗流光精调版）：湖滨青白瓷艺术馆推近对称中轴 1.0x 金丝双面绣圆屏 + 双层暮湖波光长窗
  await page.evaluate(() => {
    window.__TSSZ__.exitSpace()
    const cur = window.__TSSZ__.getState().minutes
    const toDusk = cur < 1035 ? (1035 - cur) : (1440 - cur + 1035)
    window.__TSSZ__.advanceMinutes(toDusk)
    window.__TSSZ__.rideMetro(true)
    window.__TSSZ__.finishMetroNow()
    window.__TSSZ__.enterSpace('east_gallery')
  })
  await pickFirstChoice(page, 'east_gallery', 'curator_podium')
  await frameVerifyAndSnap(
    page,
    { target: [0, 1.43, -0.86], yaw: -0.05, elev: 0.11, dist: 4.34 },
    [
      { name: 'silk_screen_center', xyz: [0, 1.64, -0.78] },
      { name: 'pavilion_plaque', xyz: [0, 2.46, -2.66] }
    ],
    '05-east-gallery-gold-silk-screen.jpg',
    '纯景精调图05 · 湖滨青白瓷艺术馆：中轴推近 1.0x 柔光金丝双面绣大圆屏、通透苏扇展台与双层暮湖金波全景窗'
  )

  // 图06（v6 清朗流光精调版）：金鸡湖黄昏推近中轴 1.08x 青白瓷铭文碑 + 七带湖面霞光波影 + 清朗古今双塔门拱
  await page.evaluate(() => window.__TSSZ__.exitSpace())
  await frameVerifyAndSnap(
    page,
    { target: [1.18, 5.88, -10.3], yaw: -0.055, elev: -0.125, dist: 27.2 },
    [
      { name: 'celadon_stele', xyz: [1.72, 1.48, -4.15] },
      { name: 'gate_of_orient_crown', xyz: [8.5, 15.6, -15.5] },
      { name: 'ancient_pagoda_skyline', xyz: [-6.4, 6.2, -21.5] }
    ],
    '06-east-promenade-celadon-exhibit-stele.jpg',
    '纯景精调图06 · 金鸡湖清朗暮色同框：中轴推近 1.08x 青白瓷「古今双面夜」碑、七带湖面霞光倒影与古塔东方之门同辉'
  )

  st = await page.evaluate(() => window.__TSSZ__.getState())
  assert.deepEqual(errors, [], '浏览器运行报错: ' + errors.join('; '))
  const summary = {
    browser: browser.version(),
    resolution: '1600x960',
    pureScenicV3: true,
    pureScenicV4: true,
    pureScenicV5: true,
    pureScenicV6: true,
    finalMutations: st.worldMutations,
    shots: part === '2' && existsSync(`${outDir}/part1.json`) ? [...JSON.parse(readFileSync(`${outDir}/part1.json`, 'utf8')), ...shots] : shots
  }
  writeFileSync(`${outDir}/sz04-report.json`, JSON.stringify(summary, null, 2) + '\n')
  console.log('SZ04_PURE_SCENIC_V6_DONE')
} finally {
  await browser.close()
}
