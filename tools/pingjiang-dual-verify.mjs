import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'

const outDir = process.argv[2] || 'qa/sdd/SZ-03/SZ-03-03/interlock-3d/dual-layer-v1'
const entry = process.argv[3] || 'index.html'
mkdirSync(outDir, { recursive: true })

const sha = p => createHash('sha256').update(readFileSync(p)).digest('hex')
const browser = await chromium.launch({
  channel: existsSync(chromium.executablePath()) ? undefined : 'chrome',
  args: ['--enable-unsafe-swiftshader']
})

const report = {
  entry,
  htmlSha: sha(entry),
  pingjiangSha: existsSync('pingjiang-north.js') ? sha('pingjiang-north.js') : null,
  bytes: {
    html: readFileSync(entry).byteLength,
    pingjiang: existsSync('pingjiang-north.js') ? readFileSync('pingjiang-north.js').byteLength : 0
  },
  errors: [],
  externalRequests: [],
  checks: {},
  shots: []
}

try {
  const fileUrl = pathToFileURL(entry).href

  // ── 1. Desktop 1280×800: Overworld Pingjiang belt + HD-2D actors + Seamless Dual-Layer ──
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, offline: true, hasTouch: false })
  page.setDefaultTimeout(20000)
  page.on('pageerror', e => report.errors.push('desktop-pageerror: ' + String(e)))
  page.on('console', m => { if (m.type() === 'error') report.errors.push('desktop-console: ' + m.text()) })
  page.on('request', r => {
    const u = r.url()
    if (!u.startsWith('file:') && !u.startsWith('data:') && !u.startsWith('blob:')) {
      report.externalRequests.push(u)
    }
  })

  const saveKey = '18city/suzhou/sample/1'
  await page.goto(fileUrl)
  await page.evaluate(k => localStorage.setItem(k, JSON.stringify({ version: 1, city: 'suzhou', birth: 'pingjiang', choices: [] })), saveKey)
  await page.reload()
  await page.waitForFunction(() => window.__CITY__ && window.__CITY__.spritesReady(), { timeout: 15000 })
  await page.waitForTimeout(200)

  const shot = async (p, name) => {
    const dst = join(outDir, name)
    await p.screenshot({ path: dst, type: 'jpeg', quality: 92 })
    report.shots.push(name)
  }

  report.checks.overworldActors = await page.evaluate(() => window.__CITY__.actorCount)
  assert(report.checks.overworldActors >= 20, 'HD-2D 全城角色数偏少: ' + report.checks.overworldActors)
  await shot(page, '01_overworld_pingjiang_birth.jpg')

  // 查看平江路中段（积庆桥 + 画铺）与旋转视角，验证粉墙黛瓦、乌篷船、船夫与 8 向精灵
  await page.locator('#nav').click()
  await page.locator('[data-target=studio]').click()
  await page.waitForTimeout(160)
  await shot(page, '02_overworld_pingjiang_jijing_bridge.jpg')

  // 导航至拙政园水榭并略微拉远，俯瞰平江路北口跨街青石黛瓦牌坊与平江北段河街风貌
  await page.locator('#nav').click()
  await page.locator('[data-target=garden]').click()
  await page.locator('#minus').click()
  await page.locator('#minus').click()
  await page.waitForTimeout(220)
  await shot(page, '02b_overworld_pingjiang_north_arch.jpg')
  await page.locator('#nav').click()
  await page.locator('[data-target=studio]').click()
  await page.waitForTimeout(120)

  // 点击平江路画铺，验证详情卡内入口排在 #act 之后
  await page.locator('#pin-studio').click()
  await page.waitForTimeout(140)
  const detailButtons = await page.locator('#detail button').evaluateAll(els => els.map(e => e.id))
  assert.deepEqual(detailButtons, ['back', 'act', 'detail-roam'])
  await shot(page, '03_overworld_studio_detail.jpg')

  // 执行一次主线画铺行动，确保非空三日生活状态跨层保持一致
  await page.locator('#act').click()
  await page.locator('main:not([data-traveling])').waitFor({ timeout: 15000 })
  await page.waitForTimeout(180)
  const saveBefore = await page.evaluate(k => localStorage.getItem(k), saveKey)
  assert.deepEqual(JSON.parse(saveBefore).choices, ['studio'])
  const statsBefore = await page.locator('#stats').innerText()
  assert.match(statsBefore, /48 币\s*精力 69\s*画艺 1/)
  await shot(page, '04_overworld_after_studio.jpg')

  // ── 2. 一键进入平江路北段 1:1 实景街区（首次按需加载 pingjiang-north.js）──
  const tEnter1 = Date.now()
  await page.locator('#enter-pingjiang').click()
  await page.waitForFunction(() => window.__ROAM__ && document.getElementById('roam-loading').hidden, { timeout: 30000 })
  const enter1Ms = Date.now() - tEnter1
  await page.evaluate(() => window.__ROAM__.renderNow())
  await page.waitForTimeout(200)

  const roam0 = await page.evaluate(() => window.__ROAM__.getState())
  assert.equal(roam0.active, true)
  assert.equal(roam0.npcCount, 21)
  assert.match(roam0.lifeText, /第 1 天.*48 币.*精力 69.*画艺 1/)
  report.checks.enter1Ms = enter1Ms
  report.checks.roamInitial = roam0
  await shot(page, '05_roam_spawn_with_life_hud.jpg')

  // 测试 C08 右键转盘旋转视角
  await page.mouse.move(640, 400)
  await page.mouse.down({ button: 'right' })
  await page.mouse.move(760, 450, { steps: 6 })
  await page.mouse.up({ button: 'right' })
  const afterOrbit = await page.evaluate(() => window.__ROAM__.getState())
  assert(afterOrbit.camYaw < roam0.camYaw - 0.25 && afterOrbit.camElev > roam0.camElev + 0.08, '实景层右键旋转未生效')
  report.checks.roamOrbitOk = true

  // 测试 A* 跨越东麒麟桥（apexY > 0.55）并实拍桥顶
  const pathOk = await page.evaluate(() => {
    window.__ROAM__.teleportUV(-0.3, 44.0, 0.145)
    return window.__ROAM__.walkToUV(-4.5, -45.5)
  })
  assert.equal(pathOk, true, '东麒麟桥跨区 A* 寻路返回 false')
  const bridgeSim = await page.evaluate(() => window.__ROAM__.stepSim(26.0, 1 / 24))
  assert(bridgeSim.maxY > 0.55, '跨东麒麟桥最高点异常: ' + bridgeSim.maxY)
  assert(bridgeSim.framesSeen.length >= 3, '实景行走未循环三态帧: ' + JSON.stringify(bridgeSim.framesSeen))
  report.checks.bridgeSim = bridgeSim

  await page.evaluate(() => {
    window.__ROAM__.teleportUV(-2.5, -36.4, 2.8)
    window.__ROAM__.setHeroFrame(1)
    window.__ROAM__.setCamera({ camU: -9.8, camV: -36.2, camY: 1.55, lookU: -2.5, lookV: -36.4, lookY: 0.68 })
  })
  await page.waitForTimeout(160)
  await shot(page, '06_roam_qilin_bridge_apex.jpg')

  // 测试走到北口牌坊触发自动返回提示条
  await page.evaluate(() => {
    window.__ROAM__.teleportUV(-0.5, 55.6, 3.0)
    window.__ROAM__.setHeroFrame(0)
    window.__ROAM__.setCamera({ u: -0.5, v: 55.6, y: 0.62, yaw: 0.16, elev: 0.36, dist: 5.8, follow: false })
  })
  await page.waitForTimeout(180)
  const nearNorth = await page.evaluate(() => window.__ROAM__.getState())
  assert.equal(nearNorth.boundaryVisible, true, '北口牌坊未弹出返回全城提示')
  await shot(page, '07_roam_north_boundary_prompt.jpg')

  // 点击边界提示条返回大苏州全城，断言存档字节级一致
  await page.locator('#roam-boundary-exit').click()
  await page.waitForFunction(() => !window.__CITY__.inRoam() && document.getElementById('roam-layer').hidden)
  await page.waitForTimeout(180)
  const saveAfter1 = await page.evaluate(k => localStorage.getItem(k), saveKey)
  assert.equal(saveAfter1, saveBefore, '返回大苏州后存档发生漂移')
  assert.equal(await page.locator('#stats').innerText(), statsBefore)
  await shot(page, '08_overworld_returned.jpg')

  // 二次进入平江实景应直接瞬切复用实例，并用 Esc 返回
  const tEnter2 = Date.now()
  await page.locator('#enter-pingjiang').click()
  await page.waitForFunction(() => window.__CITY__.inRoam() && document.getElementById('roam-loading').hidden)
  report.checks.enter2Ms = Date.now() - tEnter2
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !window.__CITY__.inRoam() && document.getElementById('roam-layer').hidden)
  assert.equal(await page.evaluate(k => localStorage.getItem(k), saveKey), saveBefore)
  report.checks.escExitOk = true
  await page.close()

  // ── 3. Mobile Portrait 390×844: 检查平江出生点布局、遮挡琥珀剪影与触屏进出 ──
  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, offline: true })
  mobile.setDefaultTimeout(20000)
  mobile.on('pageerror', e => report.errors.push('mobile-pageerror: ' + String(e)))
  mobile.on('console', m => { if (m.type() === 'error') report.errors.push('mobile-console: ' + m.text()) })
  mobile.on('request', r => {
    const u = r.url()
    if (!u.startsWith('file:') && !u.startsWith('data:') && !u.startsWith('blob:')) {
      report.externalRequests.push(u)
    }
  })

  await mobile.goto(fileUrl)
  await mobile.evaluate(k => localStorage.setItem(k, JSON.stringify({ version: 1, city: 'suzhou', birth: 'pingjiang', choices: [] })), saveKey)
  await mobile.reload()
  await mobile.waitForFunction(() => window.__CITY__ && window.__CITY__.spritesReady(), { timeout: 15000 })
  await mobile.waitForTimeout(200)
  await shot(mobile, '09_mobile_overworld_pingjiang.jpg')

  // 旋转至建筑遮挡主角，核验 #ffc44f HD-2D 剪影并实拍
  const amber = () => mobile.locator('canvas').evaluate(canvas => {
    const gl = canvas.getContext('webgl2'), pixels = new Uint8Array(40 * 60 * 4)
    gl.readPixels(canvas.width / 2 - 20, canvas.height / 2 - 30, 40, 60, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    let count = 0
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i] > 251 && Math.abs(pixels[i + 1] - 196) < 3 && Math.abs(pixels[i + 2] - 79) < 3) count++
    }
    return count
  })
  let occ = 0
  for (let round = 0; round < 2 && occ <= 100; round++) {
    if (round) for (let k = 0; k < 2; k++) await mobile.keyboard.press('t')
    for (let s = 0; s < 6 && occ <= 100; s++) {
      await mobile.locator('#spin').tap()
      occ = await amber()
    }
  }
  report.checks.mobileOcclusionAmberPx = occ
  assert(occ > 100, '移动端 HD-2D 遮挡琥珀剪影像素不足: ' + occ)
  await shot(mobile, '10_mobile_hd2d_occlusion.jpg')
  await mobile.close()

  assert.deepEqual(report.errors, [], '存在页面错误: ' + JSON.stringify(report.errors))
  assert.deepEqual(report.externalRequests, [], '存在外部网络请求: ' + JSON.stringify(report.externalRequests))
  report.pass = true
  console.log('DUAL-LAYER VERIFY PASS:', JSON.stringify(report.checks))
} finally {
  writeFileSync(join(outDir, 'dual-verify.json'), JSON.stringify(report, null, 2) + '\n')
  await browser.close()
}
