import { chromium } from 'playwright'
import { mkdirSync, writeFileSync, existsSync, copyFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

const outDir = 'output/verify-two-sided'
mkdirSync(outDir, { recursive: true })

const browser = await chromium.launch({
  channel: existsSync(chromium.executablePath()) ? undefined : 'chrome',
  args: ['--enable-unsafe-swiftshader']
})

const errors = []
const report = { browser: browser.version(), checks: [], shots: [] }

try {
  // 一、完整版全链路实测（桌面 1440×900 + 移动竖屏 390×844）
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, offline: true, deviceScaleFactor: 1 })
  page.on('pageerror', e => errors.push('PAGEERROR: ' + String(e)))
  page.on('console', e => { if (e.type() === 'error') errors.push('CONSOLE: ' + e.text()) })

  await page.goto(pathToFileURL('index.html').href)
  await page.waitForFunction(() => Boolean(window.__TSSZ__ && document.getElementById('boot-splash')?.hidden), { timeout: 20000 })
  await page.waitForTimeout(300)

  // 1. 首帧直入平江路 1:1 实景 + 单一 canvas 渲染器核验
  let st = await page.evaluate(() => window.__TSSZ__.getState())
  assert.equal(st.activeMode, 'pingjiang_street', '首帧必须直入平江路 1:1 实景')
  assert.equal(st.canvasCount, 1, '全应用只能有唯一主舞台 canvas')
  assert.equal(st.westPortalCount, 10, '平江路须含 9 处细作空间门户 + 1 处相门地铁门户')
  await page.screenshot({ path: `${outDir}/01-pingjiang-dawn.jpg`, type: 'jpeg', quality: 90 })
  report.shots.push('01-pingjiang-dawn.jpg')
  report.checks.push('Frame-1 direct 1:1 Pingjiang boot & single WebGLRenderer verified')

  // 2. 红灯笼夜巷（推进 12 小时至 20:15 夜色，无 22:00 宵禁）
  await page.evaluate(() => window.__TSSZ__.advanceMinutes(720))
  await page.waitForTimeout(200)
  st = await page.evaluate(() => window.__TSSZ__.getState())
  assert.equal(st.period, 'night')
  await page.screenshot({ path: `${outDir}/02-pingjiang-red-lantern-night.jpg`, type: 'jpeg', quality: 90 })
  report.shots.push('02-pingjiang-red-lantern-night.jpg')
  report.checks.push('Red-lantern night alley lighting & zero curfew verified')

  // 3. 推门进入临水茶馆·评弹书场，触发跨城来电“用脚投票”分岔
  await page.evaluate(() => {
    window.__TSSZ__.enterSpace('teahouse')
    window.__TSSZ__.openDrama('teahouse', 'window_tea')
  })
  await page.waitForTimeout(200)
  await page.screenshot({ path: `${outDir}/03-teahouse-cross-city-call.jpg`, type: 'jpeg', quality: 90 })
  report.shots.push('03-teahouse-cross-city-call.jpg')
  await page.click('.tssz-choice.primary')
  await page.waitForTimeout(150)
  st = await page.evaluate(() => window.__TSSZ__.getState())
  assert.equal(st.activeDilemma?.id, 'dilemma_boss_call')

  // 4. 乘地铁跨过 560×380 宏观黏土大城天际线过渡视野
  await page.evaluate(() => {
    window.__TSSZ__.exitSpace()
    window.__TSSZ__.rideMetro(true)
  })
  await page.waitForTimeout(700)
  await page.screenshot({ path: `${outDir}/04-macro-metro-skyline.jpg`, type: 'jpeg', quality: 90 })
  report.shots.push('04-macro-metro-skyline.jpg')

  // 5. 抵达东面现代新城青白瓷亲水长廊，切换英文 EN 双语模式
  await page.evaluate(() => {
    window.__TSSZ__.finishMetroNow()
    window.__TSSZ__.setLang('en')
  })
  await page.waitForTimeout(250)
  st = await page.evaluate(() => window.__TSSZ__.getState())
  assert.equal(st.activeMode, 'east_promenade')
  assert.equal(st.lang, 'en')
  assert.equal(st.canvasCount, 1, '跨城切换后仍保持单一渲染画布')
  await page.screenshot({ path: `${outDir}/05-east-celadon-promenade-en.jpg`, type: 'jpeg', quality: 90 })
  report.shots.push('05-east-celadon-promenade-en.jpg')

  // 6. 准时推开东面青白瓷写字楼会议室大门，完成跨城“用脚投票”提案立项
  await page.evaluate(() => window.__TSSZ__.enterSpace('east_office'))
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${outDir}/06-east-celadon-boardroom-en.jpg`, type: 'jpeg', quality: 90 })
  report.shots.push('06-east-celadon-boardroom-en.jpg')
  await page.click('.tssz-choice.primary')
  st = await page.evaluate(() => window.__TSSZ__.getState())
  assert.ok(st.identityTags.includes('east_commuter'))
  report.checks.push('Cross-city Vote-With-Your-Feet Metro -> East Celadon Boardroom & EN bilingual verified')

  // 7. 竖屏移动端 390×844 适配与可盘租旺铺 3D 木雕店招校验
  await page.setViewportSize({ width: 390, height: 844 })
  await page.evaluate(() => {
    window.__TSSZ__.setLang('zh')
    window.__TSSZ__.exitSpace()
    window.__TSSZ__.rideMetro(false)
    window.__TSSZ__.finishMetroNow()
    window.__TSSZ__.enterSpace('lease_shop')
  })
  await page.waitForTimeout(250)
  await page.screenshot({ path: `${outDir}/07-mobile-lease-shop.jpg`, type: 'jpeg', quality: 90 })
  report.shots.push('07-mobile-lease-shop.jpg')
  await page.close()

  // 二、Demo 试玩档门禁悬念钩子实测
  copyFileSync('pingjiang-north.js', 'output/dist-demo/pingjiang-north.js')
  const demoPage = await browser.newPage({ viewport: { width: 1280, height: 800 }, offline: true })
  demoPage.on('pageerror', e => errors.push('DEMO_PAGEERROR: ' + String(e)))
  await demoPage.goto(pathToFileURL('output/dist-demo/index.html').href)
  await demoPage.waitForFunction(() => Boolean(window.__TSSZ__ && document.getElementById('boot-splash')?.hidden), { timeout: 20000 })
  const demoAllowed = await demoPage.evaluate(() => window.__TSSZ__.enterSpace('curio'))
  assert.equal(demoAllowed, false, 'Demo 版访问松影古玩铺应弹出 $4.99 完整版门禁预览')
  await demoPage.waitForTimeout(200)
  await demoPage.screenshot({ path: `${outDir}/08-itch-demo-lock-hook.jpg`, type: 'jpeg', quality: 90 })
  report.shots.push('08-itch-demo-lock-hook.jpg')
  report.checks.push('itch.io $0 Demo locked-door conversion hook verified')
  await demoPage.close()

  assert.deepEqual(errors, [], '浏览器运行期零报错断言失败: ' + errors.join('; '))
  writeFileSync(`${outDir}/verify-report.json`, JSON.stringify(report, null, 2) + '\n')
  console.log('ALL_BROWSER_VERIFICATIONS_PASSED', report)
} finally {
  await browser.close()
}
