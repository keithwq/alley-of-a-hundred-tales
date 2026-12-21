import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'

const outDir = process.argv[2] || 'qa/sdd/SZ-03/SZ-03-03/interlock-3d/shops-v1'
const entry = process.argv[3] || 'index.html'
mkdirSync(outDir, { recursive: true })

const sha = p => createHash('sha256').update(readFileSync(p)).digest('hex')
const browser = await chromium.launch({
  channel: existsSync(chromium.executablePath()) ? undefined : 'chrome',
  args: ['--enable-unsafe-swiftshader']
})

const SAVE_KEY = '18city/suzhou/sample/1'
const FAN_KEY = '18city/suzhou/sample/1/fan'

const report = {
  entry,
  htmlSha: sha(entry),
  pingjiangSha: existsSync('pingjiang-north.js') ? sha('pingjiang-north.js') : null,
  errors: [],
  externalRequests: [],
  checks: {},
  shots: []
}

function guardPage(page, tag) {
  page.setDefaultTimeout(20000)
  page.on('pageerror', e => report.errors.push(`${tag}-pageerror: ${e}`))
  page.on('console', m => {
    if (m.type() === 'error') report.errors.push(`${tag}-console: ${m.text()}`)
  })
  page.on('request', r => {
    const u = r.url()
    if (!u.startsWith('file:') && !u.startsWith('data:') && !u.startsWith('blob:')) {
      report.externalRequests.push(`${tag}: ${u}`)
    }
  })
}

async function shot(page, name) {
  const dst = join(outDir, name)
  await page.screenshot({ path: dst, type: 'jpeg', quality: 92 })
  report.shots.push(name)
}

try {
  const fileUrl = pathToFileURL(entry).href

  // ── 1. Desktop 1280×720 Full 3-Shop Loop & Reload Persistence ──
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, offline: true, hasTouch: false })
  guardPage(page, 'desktop')

  await page.goto(fileUrl)
  await page.evaluate(k => localStorage.setItem(k, JSON.stringify({ version: 1, city: 'suzhou', birth: 'pingjiang', choices: [] })), SAVE_KEY)
  await page.reload()
  await page.waitForFunction(() => window.__CITY__ && window.__CITY__.spritesReady())

  await page.locator('#enter-pingjiang').click()
  await page.waitForFunction(() => window.__ROAM__ && document.getElementById('roam-loading').hidden, { timeout: 30000 })

  const shopPillCount = await page.locator('.roam-shop-pill').count()
  assert.equal(shopPillCount, 3, '平江街顶部应有 3 个店铺快捷胶囊')

  // 站在生煎包铺门前光圈并截屏
  await page.evaluate(() => {
    window.__ROAM__.teleportUV(1.5, -2.0, 1.45)
    window.__ROAM__.setCamera({ u: 0.3, v: -2.0, y: 0.65, yaw: 0.16, elev: 0.50, dist: 6.2, follow: false })
  })
  await page.waitForTimeout(200)
  const streetNear = await page.evaluate(() => window.__ROAM__.getState())
  assert.equal(streetNear.mode, 'street')
  assert.equal(streetNear.nearShopId, 'panfried')
  assert.equal(await page.locator('#roam-door-prompt').isHidden(), false)
  await shot(page, '01_street_shop_doors.jpg')

  // 推门进入生煎包铺
  await page.locator('#roam-door-btn').click()
  await page.waitForTimeout(280)
  const panState = await page.evaluate(() => window.__ROAM__.getState())
  const panStats = await page.evaluate(() => window.__ROAM__.getInteriorStats())
  assert.equal(panState.mode, 'interior')
  assert.equal(panState.shopId, 'panfried')
  assert.ok(panStats.triangles > 1500 && panStats.triangles < 35000, '生煎室内面数超标: ' + panStats.triangles)
  report.checks.panfriedStats = panStats
  await shot(page, '02_interior_panfried.jpg')

  // 发起灶台打工并完成 3 阶段操作
  await page.evaluate(() => window.__ROAM__.openShopInteraction())
  await page.locator('#pf-preview-start').click()
  await page.waitForTimeout(220)
  await page.locator('#pf-hit').click()
  await page.waitForTimeout(160)
  await page.locator('#pf-hit').click()
  await page.waitForTimeout(260)
  await shot(page, '03_minigame_panfried.jpg')
  await page.locator('#pf-hit').click()
  await page.waitForTimeout(140)
  await page.locator('#pf-hit').click()
  await page.waitForTimeout(140)
  await page.locator('#pf-hit').click()
  await page.locator('#pf-done-ok').waitFor({ timeout: 5000 })
  const lifeAfterPan = await page.evaluate(() => window.__CITY__.lifeState())
  assert.ok(lifeAfterPan.cash >= 54 && lifeAfterPan.cash <= 70, '生煎工钱异常: ' + lifeAfterPan.cash)
  assert.equal(lifeAfterPan.energy, 72)
  assert.equal(lifeAfterPan.at, 540)
  report.checks.lifeAfterPan = { cash: lifeAfterPan.cash, energy: lifeAfterPan.energy, at: lifeAfterPan.at }
  await page.locator('#pf-done-ok').click()
  await page.waitForTimeout(160)

  // 退出生煎包铺，进入绿豆汤糖水铺
  await page.evaluate(() => {
    window.__ROAM__.exitShop()
    window.__ROAM__.enterShop('sweetsoup')
  })
  await page.waitForTimeout(280)
  const soupStats = await page.evaluate(() => window.__ROAM__.getInteriorStats())
  assert.ok(soupStats.triangles > 1500 && soupStats.triangles < 35000, '绿豆汤室内面数超标: ' + soupStats.triangles)
  report.checks.sweetsoupStats = soupStats
  await shot(page, '04_interior_sweetsoup.jpg')

  // 点「桂花鸡头米甜汤」并走到临窗木桌品尝
  await page.evaluate(() => window.__ROAM__.openShopInteraction())
  await page.locator('[data-item="gorgon_soup"]').click()
  await page.evaluate(() => window.__ROAM__.stepSim(2.4, 1 / 30))
  await page.waitForTimeout(180)
  assert.equal(await page.locator('#roam-tasting').isHidden(), false, '未显示甜汤品尝气泡')
  const lifeAfterSoup = await page.evaluate(() => window.__CITY__.lifeState())
  assert.equal(lifeAfterSoup.cash, lifeAfterPan.cash - 18)
  assert.equal(lifeAfterSoup.energy, 100)
  assert.equal(lifeAfterSoup.at, 570)
  report.checks.lifeAfterSoup = { cash: lifeAfterSoup.cash, energy: lifeAfterSoup.energy, at: lifeAfterSoup.at }
  await shot(page, '05_sweetsoup_tasting.jpg')

  // 退出绿豆汤铺，进入苏扇非遗手作铺
  await page.evaluate(() => {
    window.__ROAM__.exitShop()
    window.__ROAM__.enterShop('suzhoufan')
  })
  await page.waitForTimeout(280)
  const fanStats = await page.evaluate(() => window.__ROAM__.getInteriorStats())
  assert.ok(fanStats.triangles > 1500 && fanStats.triangles < 35000, '苏扇室内面数超标: ' + fanStats.triangles)
  report.checks.suzhoufanStats = fanStats
  await shot(page, '06_interior_suzhoufan.jpg')

  // 触发老掌柜「十八岁的空白折扇」特殊剧情
  await page.evaluate(() => window.__ROAM__.openShopInteraction())
  await page.waitForTimeout(180)
  await shot(page, '07_fan_story_dialog.jpg')
  await page.locator('[data-branch]').first().click()
  await page.locator('#fan-go').click()
  await page.waitForTimeout(160)

  // Step 1: 真实鼠标拖绘沿引导点描摹小桥屋脊
  const box = await page.locator('#fp-canvas').boundingBox()
  assert.ok(box && box.width > 200)
  const toScreen = (cx, cy) => [box.x + (cx / 560) * box.width, box.y + (cy / 340) * box.height]
  const bridgePts = [[136, 196], [166, 173], [196, 196], [204, 204], [242, 170], [282, 154], [322, 170], [358, 204]]
  const [sx0, sy0] = toScreen(...bridgePts[0])
  await page.mouse.move(sx0, sy0)
  await page.mouse.down()
  for (let i = 1; i < bridgePts.length; i++) {
    const [px, py] = toScreen(...bridgePts[i])
    await page.mouse.move(px, py, { steps: 4 })
  }
  await page.mouse.up()

  // Step 2: 点染桂荷 5 处
  await page.locator('#fp-next').click()
  const bloomCoords = [[162, 154], [196, 112], [356, 108], [404, 146], [282, 92]]
  for (let i = 0; i < bloomCoords.length; i++) {
    if (i === 2) await page.locator('.fan-swatch').nth(1).click()
    if (i === 3) await page.locator('.fan-swatch').nth(2).click()
    const [bx, by] = toScreen(...bloomCoords[i])
    await page.mouse.click(bx, by)
  }
  await page.waitForTimeout(160)
  await shot(page, '08_minigame_fan_paint.jpg')

  // Step 3: 盖朱砂印并完成成扇落架
  await page.locator('#fp-next').click()
  await page.locator('#fp-stamp').click()
  await page.locator('#fp-finish').click()
  await page.locator('#fan-view-3d').waitFor({ timeout: 5000 })

  const lifeAfterFan = await page.evaluate(() => window.__CITY__.lifeState())
  assert.equal(lifeAfterFan.art, 1)
  assert.equal(lifeAfterFan.friends, 1)
  assert.ok(lifeAfterFan.keepsakes.includes('suzhou_fan'))
  const fanArtSaved = await page.evaluate(k => localStorage.getItem(k), FAN_KEY)
  assert.ok(fanArtSaved && fanArtSaved.length > 20, '伴生画扇笔迹未持久化')
  report.checks.lifeAfterFan = {
    cash: lifeAfterFan.cash,
    energy: lifeAfterFan.energy,
    art: lifeAfterFan.art,
    friends: lifeAfterFan.friends,
    keepsakes: lifeAfterFan.keepsakes,
    fanBytes: fanArtSaved.length
  }

  await page.locator('#fan-view-3d').click()
  await page.waitForTimeout(260)
  await shot(page, '09_fan_displayed_3d.jpg')

  // 按 Esc 逐层退出（先退室内回平江街 -> 再退平江街回大苏州）
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => window.__ROAM__.getState().mode === 'street')
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !window.__CITY__.inRoam())

  // 在大苏州打开「手记」核对 3 条店内日志与纪念徽章
  await page.locator('#diary').click()
  const logCount = await page.locator('#inside .log').count()
  const diaryText = await page.locator('#inside').innerText()
  assert.equal(logCount, 3)
  assert.match(diaryText, /平江绘扇/)
  assert.match(diaryText, /生煎包铺/)
  assert.match(diaryText, /绿豆汤糖水铺/)
  await page.locator('#dismiss').click()

  // 刷新页面验证持久化和东方之门面试解锁
  const savedStats = await page.locator('#stats').innerText()
  await page.reload()
  await page.waitForFunction(() => window.__CITY__ && window.__CITY__.spritesReady())
  assert.equal(await page.locator('#stats').innerText(), savedStats)
  assert.ok(await page.evaluate(k => localStorage.getItem(k), FAN_KEY))
  await page.locator('#places').click()
  await page.locator('[data-id="gate"]').click()
  assert.equal(await page.locator('#act').isEnabled(), true, '苏扇画艺 +1 后东方之门面试应已解锁')
  await page.locator('#back').click()
  report.checks.reloadVerified = true
  await page.close()

  // ── 2. Edge Cases: Curfew + Disabled Storage + Restart Cleanup ──
  const edgePage = await browser.newPage({ viewport: { width: 1280, height: 720 }, offline: true })
  guardPage(edgePage, 'edge')
  // 2a: 三日结局后点「再回到十八岁」应清空伴生画扇键
  await edgePage.goto(fileUrl)
  await edgePage.evaluate(([sk, fk]) => {
    localStorage.setItem(sk, JSON.stringify({ version: 1, city: 'suzhou', birth: 'pingjiang', choices: ['home', 'home', 'home'] }))
    localStorage.setItem(fk, JSON.stringify({ v: 1, strokes: [[[150, 180], [220, 170]]], blooms: [], stamped: true }))
  }, [SAVE_KEY, FAN_KEY])
  await edgePage.reload()
  await edgePage.waitForFunction(() => window.__CITY__ && window.__CITY__.spritesReady())
  await edgePage.locator('#diary').click()
  await edgePage.locator('#again').click()
  assert.equal(await edgePage.evaluate(k => localStorage.getItem(k), FAN_KEY), null, '重开新档应清空伴生画扇键')

  // 2b: 宵禁 (at=1317) + 存储禁写容错
  await edgePage.evaluate(sk => {
    localStorage.setItem(sk, JSON.stringify({
      version: 1, city: 'suzhou', birth: 'pingjiang',
      choices: ['shop', 'studio', 'wall'],
      shops: [
        { step: 0, shop: 'panfried', kind: 'work', option: 'perfect' },
        { step: 0, shop: 'panfried', kind: 'work', option: 'perfect' },
        ...Array.from({ length: 14 }, () => ({ step: 3, shop: 'sweetsoup', kind: 'buy', option: 'mung_bean' }))
      ]
    }))
  }, SAVE_KEY)
  await edgePage.addInitScript(() => {
    Storage.prototype.setItem = function () { throw new Error('storage disabled') }
    Storage.prototype.removeItem = function () { throw new Error('storage disabled') }
  })
  await edgePage.reload()
  await edgePage.waitForFunction(() => window.__CITY__ && window.__CITY__.spritesReady())
  assert.equal(await edgePage.evaluate(() => window.__CITY__.lifeState().at), 1317)
  await edgePage.locator('#enter-pingjiang').click()
  await edgePage.waitForFunction(() => window.__ROAM__ && document.getElementById('roam-loading').hidden, { timeout: 30000 })
  await edgePage.evaluate(() => {
    window.__ROAM__.enterShop('sweetsoup')
    window.__ROAM__.openShopInteraction()
  })
  assert.equal(await edgePage.locator('[data-item="mung_bean"]').isDisabled(), true, '21:57 宵禁后点糖水应被拦截')
  await edgePage.evaluate(() => {
    window.__ROAM__.exitShop()
    window.__ROAM__.enterShop('suzhoufan')
    window.__ROAM__.openShopInteraction()
  })
  await edgePage.locator('[data-branch]').first().click()
  await edgePage.locator('#fan-go').click()
  await edgePage.locator('#fp-next').click()
  await edgePage.locator('#fp-next').click()
  await edgePage.locator('#fp-stamp').click()
  await edgePage.locator('#fp-finish').click()
  await edgePage.locator('#fan-view-3d').waitFor({ timeout: 5000 })
  report.checks.curfewAndStorageGuardOk = true
  await edgePage.close()

  // ── 3. Mobile 390×844 Touch Layout & Responsive Verification ──
  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, offline: true })
  guardPage(mobile, 'mobile')
  await mobile.goto(fileUrl)
  await mobile.evaluate(k => localStorage.setItem(k, JSON.stringify({ version: 1, city: 'suzhou', birth: 'pingjiang', choices: [] })), SAVE_KEY)
  await mobile.reload()
  await mobile.waitForFunction(() => window.__CITY__ && window.__CITY__.spritesReady())

  await mobile.locator('#enter-pingjiang').tap()
  await mobile.waitForFunction(() => window.__ROAM__ && document.getElementById('roam-loading').hidden, { timeout: 30000 })
  await mobile.evaluate(() => {
    window.__ROAM__.enterShop('sweetsoup')
    window.__ROAM__.openShopInteraction()
  })
  await mobile.waitForTimeout(220)
  const mobScroll1 = await mobile.evaluate(() => document.documentElement.scrollWidth)
  assert.ok(mobScroll1 <= 390, '移动端糖水点单卡横向溢出: ' + mobScroll1)
  await shot(mobile, '10_mobile_interior_shop.jpg')

  await mobile.evaluate(() => {
    window.__ROAM__.exitShop()
    window.__ROAM__.enterShop('suzhoufan')
    window.__ROAM__.openShopInteraction()
  })
  await mobile.locator('[data-branch]').first().tap()
  await mobile.locator('#fan-go').tap()
  await mobile.waitForTimeout(220)
  const mobCanvasRect = await mobile.locator('#fp-canvas').boundingBox()
  const mobScroll2 = await mobile.evaluate(() => document.documentElement.scrollWidth)
  assert.ok(mobScroll2 <= 390, '移动端画扇界面横向溢出: ' + mobScroll2)
  assert.ok(mobCanvasRect && mobCanvasRect.width <= 370 && mobCanvasRect.height >= 160, '移动端画扇画布尺寸异常: ' + JSON.stringify(mobCanvasRect))
  await shot(mobile, '11_mobile_fan_game.jpg')
  report.checks.mobileResponsiveOk = true
  await mobile.close()

  assert.deepEqual(report.errors, [], '存在页面错误: ' + JSON.stringify(report.errors))
  assert.deepEqual(report.externalRequests, [], '存在外部请求: ' + JSON.stringify(report.externalRequests))
  report.pass = true
  console.log('SHOPS VERIFY PASS:', JSON.stringify(report.checks))
} finally {
  writeFileSync(join(outDir, 'shops-verify.json'), JSON.stringify(report, null, 2) + '\n')
  await browser.close()
}
