// Independent offline browser verification for SZ-01-09 r01 (retesting SZ-01-08 r02).
// Run from the repository root: node qa/sdd/SZ-01/SZ-01-09/r01/verify.mjs
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {saveKey,restore} from '../../../../../src/life.mjs'

const entry = process.argv[2] || 'output/sdd/SZ-01/SZ-01-09/r01/build/index.html'
const outDir = 'qa/sdd/SZ-01/SZ-01-09/r01'
mkdirSync(outDir, {recursive: true})

const entryHash = createHash('sha256').update(readFileSync(entry)).digest('hex')
assert.equal(entryHash, '6b3b1968bdc1e2bf2f28c8d1f90db8635efe71aa8c701b6d8ebf0612eabdf845', 'Temp build HTML hash mismatch')

const report = {
  entry,
  entryHash,
  node: process.version,
  chromium: null,
  scenarios: {},
  errors: [],
  external: [],
  warnings: []
}

const browser = await chromium.launch({
  channel: existsSync(chromium.executablePath()) ? undefined : 'chrome',
  args: ['--enable-unsafe-swiftshader']
})
report.chromium = browser.version()

function attachListeners(page, tag) {
  const rec = {errors: [], external: [], warnings: []}
  page.on('pageerror', e => { rec.errors.push(String(e)); report.errors.push(`${tag}: ${e}`) })
  page.on('console', m => {
    if (m.type() === 'error') { rec.errors.push(m.text()); report.errors.push(`${tag}: ${m.text()}`) }
    else if (m.type() === 'warning') { rec.warnings.push(m.text()); report.warnings.push(`${tag}: ${m.text()}`) }
  })
  page.on('request', r => {
    if (!r.url().startsWith('file:')) { rec.external.push(r.url()); report.external.push(`${tag}: ${r.url()}`) }
  })
  return rec
}

async function addClockShim(page) {
  await page.addInitScript(() => {
    let queue = []
    window.requestAnimationFrame = fn => { queue.push(fn); return queue.length }
    window.cancelAnimationFrame = () => {}
    let now = 0
    window.advance = ms => {
      now += ms
      const callbacks = queue
      queue = []
      for (const f of callbacks) f(now)
    }
  })
}

async function readState(page) {
  return page.evaluate(key => {
    const m = document.querySelector('main'), canvas = document.querySelector('canvas')
    const raw = localStorage.getItem(key)
    let save = null
    try { save = raw ? JSON.parse(raw) : null } catch { save = raw }
    return {
      pos: [+m.dataset.x, +m.dataset.z],
      walking: m.hasAttribute('data-walking'),
      traveling: m.hasAttribute('data-traveling'),
      following: m.hasAttribute('data-following'),
      view: JSON.parse(canvas.dataset.view),
      projection: JSON.parse(canvas.dataset.projection),
      stats: document.querySelector('#stats').innerText.replace(/\s+/g, ' ').trim(),
      clock: document.querySelector('#clock').innerText.replace(/\s+/g, ' ').trim(),
      note: document.querySelector('#note').innerText.replace(/\s+/g, ' ').trim(),
      viewpoint: document.querySelector('#viewpoint').hidden ? '' : document.querySelector('#viewpoint').innerText,
      error: document.querySelector('#error').hidden ? '' : document.querySelector('#error').innerText,
      save
    }
  }, saveKey)
}

async function projectWorld(page, x, z, y = 0.06) {
  return page.evaluate(([x, z, y]) => {
    const [cx, cy, cz, span, yaw, elev] = JSON.parse(document.querySelector('canvas').dataset.view)
    const a = yaw * Math.PI / 180, b = elev * Math.PI / 180
    const u = innerWidth / 2 + ((x - cx) * Math.cos(a) - (z - cz) * Math.sin(a)) * innerWidth / span
    const v = innerHeight / 2 + (((x - cx) * Math.sin(a) + (z - cz) * Math.cos(a)) * Math.sin(b) - (y - cy) * Math.cos(b)) * innerWidth / span
    const el = document.elementFromPoint(u, v)
    return {u, v, tag: el?.tagName ?? null, id: el?.id ?? '', cls: el?.className ?? ''}
  }, [x, z, y])
}

async function clickWorld(page, x, z, {y = 0.06, touch = false} = {}) {
  const pt = await projectWorld(page, x, z, y)
  assert.equal(pt.tag, 'CANVAS', `Projected click for (${x},${z},${y}) hit ${pt.tag}#${pt.id}.${pt.cls} at (${pt.u.toFixed(1)},${pt.v.toFixed(1)})`)
  if (touch) await page.touchscreen.tap(pt.u, pt.v)
  else await page.mouse.click(pt.u, pt.v)
  return pt
}

async function seedAndReload(page, raw) {
  await page.evaluate(([k, r]) => {
    localStorage.clear()
    localStorage.setItem(k, JSON.stringify(r))
  }, [saveKey, raw])
  await page.reload()
}

try {
  // =========================================================================
  // SCENARIO 1: Desktop 1536x1024, pingjiang birth (empty choices old save)
  // =========================================================================
  {
    const ctx = await browser.newContext({viewport: {width: 1536, height: 1024}, hasTouch: false, offline: true})
    const p = await ctx.newPage()
    const diag = attachListeners(p, 'desktop')
    await addClockShim(p)
    await p.goto(pathToFileURL(entry).href)
    const oldSave = {city: 'suzhou', version: 1, birth: 'pingjiang', choices: []}
    await seedAndReload(p, oldSave)
    const step = ms => p.evaluate(ms => window.advance(ms), ms)
    const log = []
    const snap = async (name, shot = false) => {
      const st = await readState(p)
      log.push({name, ...st})
      if (shot) await p.screenshot({path: `${outDir}/${name}.jpg`, type: 'jpeg', quality: 90})
      return st
    }

    const open = await snap('desktop-open')
    assert.deepEqual(open.pos, [-1.6, -5.25])
    assert.match(open.stats, /36 币/)
    assert.match(open.stats, /精力 90\s/)
    assert.equal(open.clock, '第 1 天 08:00')
    assert.equal('walks' in open.save, false)

    // Non-walk gestures: drag-out-and-back, pan, right-drag, right-click in place, shift-drag, wheel, WASD/Q/E
    await p.mouse.move(760, 500)
    await p.mouse.down({button: 'left'})
    await p.mouse.move(880, 560, {steps: 3})
    await p.mouse.move(760, 500, {steps: 3})
    await p.mouse.up({button: 'left'})

    await p.mouse.move(760, 500)
    await p.mouse.down({button: 'left'})
    await p.mouse.move(890, 560, {steps: 3})
    await p.mouse.up({button: 'left'})

    await p.mouse.move(760, 500)
    await p.mouse.down({button: 'right'})
    await p.mouse.move(860, 540, {steps: 3})
    await p.mouse.up({button: 'right'})

    await p.mouse.click(760, 500, {button: 'right'})

    await p.keyboard.down('Shift')
    await p.mouse.move(760, 500)
    await p.mouse.down({button: 'left'})
    await p.mouse.move(820, 520, {steps: 2})
    await p.mouse.up({button: 'left'})
    await p.keyboard.up('Shift')

    await p.mouse.move(760, 500)
    await p.mouse.wheel(0, 180)
    await p.keyboard.press('KeyD')
    await p.keyboard.press('KeyQ')
    await p.keyboard.press('KeyE')
    await step(0); await step(2000)

    const afterGestures = await snap('desktop-after-gestures')
    assert.deepEqual(afterGestures.save, open.save)
    assert.deepEqual(afterGestures.pos, open.pos)
    assert(!afterGestures.walking)
    assert.notDeepEqual(afterGestures.view, open.view)

    // Locate via F key
    await p.keyboard.press('KeyF')
    const located = await snap('desktop-located')
    assert(located.projection.every(n => Math.abs(n) < 0.002))

    // G1: Direct click open ground south on Pingjiang Rd (-1.6, -2.5), then reroute west across Zhong'an Bridge (-10.2, -6)
    await clickWorld(p, -1.6, -2.5, {y: 0.077})
    await step(0); await step(350)
    const mid1 = await snap('desktop-walk-south')
    assert(mid1.walking && mid1.pos[1] > -5.25 && mid1.pos[1] < -2.5)
    assert.deepEqual(mid1.save.choices, [])

    await clickWorld(p, -6.1, -6.3, {y: 0.06})
    await step(0)
    const rerouted = await snap('desktop-reroute', true)
    assert.deepEqual(rerouted.pos, mid1.pos, 'Reroute must start from exact current position')
    assert(rerouted.walking)

    // Advance until crossing Zhong'an Bridge (x near -4, z near -6)
    let onBridge = null
    for (let k = 0; k < 50; k++) {
      await step(140)
      const st = await readState(p)
      if (Math.abs(st.pos[0] + 4) < 0.55 && Math.abs(st.pos[1] + 6) < 0.45) {
        onBridge = await snap('desktop-zhongan', true)
        break
      }
      if (!st.walking) break
    }
    assert(onBridge, 'Hero should cross Zhongan Bridge (x≈-4, z≈-6), final pos=' + JSON.stringify((await readState(p)).pos))

    // G3: Detach camera by left-drag mid-walk, verify hero keeps walking while camera stays detached, then F resumes follow
    await p.mouse.move(760, 500)
    await p.mouse.down({button: 'left'})
    await p.mouse.move(620, 440, {steps: 3})
    await p.mouse.up({button: 'left'})
    const detached = await snap('desktop-detached')
    assert(!detached.following)
    await step(350)
    const detachedWalked = await snap('desktop-detached-walked')
    assert(detachedWalked.pos[0] < detached.pos[0], 'Hero must keep walking while camera is detached')
    assert.deepEqual(detachedWalked.view, detached.view, 'Detached camera must stay where user moved it')

    await p.keyboard.press('KeyF')
    const resumed = await snap('desktop-resumed')
    assert(resumed.following)
    assert(resumed.projection.every(n => Math.abs(n) < 0.002))

    await step(10000); await step(5000)
    const arrivedBridge = await snap('desktop-arrived-west')
    assert(!arrivedBridge.walking)
    assert(Math.hypot(arrivedBridge.pos[0] + 6.1, arrivedBridge.pos[1] + 6.3) < 0.25)
    assert(arrivedBridge.projection.every(n => Math.abs(n) < 0.002), 'Follow should keep hero centered on arrival')
    assert.equal(arrivedBridge.clock, open.clock)
    assert.equal(restore(JSON.stringify(arrivedBridge.save)).cash, 36)
    const energyAfterWalk = restore(JSON.stringify(arrivedBridge.save)).energy
    assert(Math.abs(90 - energyAfterWalk - arrivedBridge.save.walks[0].spent) < 1e-6)

    // G2 live 3D raycast counter-example 1: click directly on Garden Pond water (-9.5, -14.0, west of pin-garden)
    await p.evaluate(() => { document.querySelector('#nav').click(); document.querySelector('[data-target=garden]').click() })
    await clickWorld(p, -9.5, -14.0, {y: 0.14})
    await step(0); await step(15000); await step(5000)
    const pondEdge = await snap('desktop-pond-edge', true)
    assert(!pondEdge.walking)
    const ex = (pondEdge.pos[0] + 8.14) / 2.52, ez = (pondEdge.pos[1] + 14.01) / 1.76
    assert(ex * ex + ez * ez >= 0.95, `Hero stepped into garden pond at ${pondEdge.pos}`)
    assert.match(pondEdge.note, /这里不能直接站立，走到附近的空地/)

    // G2 live 3D raycast counter-example 2: click directly on house roof (-8.74, -8.83, y=2.1)
    await clickWorld(p, -8.74, -8.83, {y: 2.1})
    await step(0); await step(15000); await step(5000)
    const houseEdge = await snap('desktop-house-edge')
    assert(!houseEdge.walking)
    assert(Math.abs(houseEdge.pos[0] + 8.74) > 1.2 || Math.abs(houseEdge.pos[1] + 8.83) > 0.9, `Hero entered house at ${houseEdge.pos}`)
    assert.match(houseEdge.note, /这里不能直接站立，走到附近的空地/)

    // G3: Preview garden -> cancel -> confirm from street -> adversarial click during confirmed trip -> reload
    await p.evaluate(() => { document.querySelector('#places').click(); document.querySelector('[data-id=garden]').click(); document.querySelector('#back').click() })
    const afterCancel = await snap('desktop-after-cancel')
    assert.deepEqual(afterCancel.save, houseEdge.save)
    assert.deepEqual(afterCancel.pos, houseEdge.pos)

    await p.evaluate(() => { document.querySelector('#places').click(); document.querySelector('[data-id=garden]').click(); document.querySelector('#act').click() })
    const tripStart = await snap('desktop-trip-start')
    assert(tripStart.traveling)
    assert.deepEqual(tripStart.pos, houseEdge.pos, 'Confirmed life action must depart from walked street position')
    const saveDuringTrip = tripStart.save

    // Adversarial click on canvas during confirmed life action trip: must be ignored!
    await step(0); await step(250)
    const tripMid = await readState(p)
    assert(tripMid.traveling)
    await clickWorld(p, -10.5, -10.5, {y: 0.06})
    await step(150)
    const afterTripClick = await snap('desktop-trip-after-click')
    assert(afterTripClick.traveling, 'Click during confirmed trip must not cancel trip')
    assert(!afterTripClick.walking, 'Click during confirmed trip must not start stroll')
    assert.deepEqual(afterTripClick.save, saveDuringTrip, 'Click during confirmed trip must not alter save')

    await step(15000); await step(5000)
    const tripEnd = await snap('desktop-trip-end')
    assert(!tripEnd.traveling)
    assert.deepEqual(tripEnd.pos, [-8, -12])
    assert.deepEqual(tripEnd.save.choices, ['garden'])
    assert.equal(tripEnd.save.walks.length, 2)
    assert.equal(tripEnd.save.walks[1], null)
    const restoredTrip = restore(JSON.stringify(tripEnd.save))
    assert.equal(restoredTrip.art, 1)
    assert.equal(restoredTrip.cash, 28)

    await p.reload()
    const tripReload = await snap('desktop-trip-reload')
    assert.deepEqual(tripReload.pos, tripEnd.pos)
    assert.equal(tripReload.stats, tripEnd.stats)
    assert.deepEqual(tripReload.save, tripEnd.save)

    // G1: Walk in panorama (wide) mode & locate back
    await p.evaluate(() => { document.querySelector('#nav').click(); document.querySelector('[data-target=wide]').click() })
    const wideBefore = await snap('desktop-wide-before')
    assert.equal(wideBefore.viewpoint, '苏州 · 全景')
    await clickWorld(p, -12, -10, {y: 0.06})
    await step(0); await step(1500)
    const wideMid = await snap('desktop-wide-walk')
    assert(wideMid.walking || Math.hypot(wideMid.pos[0] + 8, wideMid.pos[1] + 12) > 0.5)
    assert.equal(wideMid.viewpoint, '苏州 · 全景', 'Walking from panorama keeps panorama view')
    await p.evaluate(() => document.querySelector('#locate').click())
    const wideLocate = await snap('desktop-wide-locate')
    assert(wideLocate.projection.every(n => Math.abs(n) < 0.002))

    report.scenarios.desktop = {pass: true, steps: log.length, diag, highlights: {
      open: open.pos, mid1: mid1.pos, onBridge: onBridge.pos, arrivedBridge: arrivedBridge.pos,
      pondEdge: pondEdge.pos, houseEdge: houseEdge.pos, tripEnd: tripEnd.pos, energyAfterWalk,
      restoredArt: restoredTrip.art, restoredCash: restoredTrip.cash
    }}
    await ctx.close()
    console.log('SCENARIO 1 desktop OK')
  }

  // =========================================================================
  // SCENARIO 2: Simulated Touch Portrait 390x844, huxi birth (Jinji Lake & Xiangmen Bridge)
  // =========================================================================
  {
    const ctx = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, offline: true})
    const p = await ctx.newPage()
    const diag = attachListeners(p, 'portrait')
    await addClockShim(p)
    await p.goto(pathToFileURL(entry).href)
    const seed = {city: 'suzhou', version: 1, birth: 'huxi', choices: []}
    await seedAndReload(p, seed)
    const step = ms => p.evaluate(ms => window.advance(ms), ms)
    const snap = async (name, shot = false) => {
      const st = await readState(p)
      if (shot) await p.screenshot({path: `${outDir}/${name}.jpg`, type: 'jpeg', quality: 90})
      return st
    }

    const open = await snap('portrait-open')
    assert.deepEqual(open.pos, [16, 7.58])
    assert.match(open.stats, /精力 90\s/)

    // Single-finger drag + two-finger pinch/rotate via CDP: must NOT trigger walking
    const cdp = await ctx.newCDPSession(p)
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: 195, y: 420, id: 1}]})
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: 120, y: 460, id: 1}]})
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []})
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: 145, y: 420, id: 1}, {x: 245, y: 420, id: 2}]})
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: 115, y: 400, id: 1}, {x: 275, y: 440, id: 2}]})
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []})
    await step(0); await step(3000)

    const afterTouch = await snap('portrait-after-touch')
    assert.deepEqual(afterTouch.save, open.save)
    assert.deepEqual(afterTouch.pos, open.pos)
    assert(!afterTouch.walking)
    assert.notDeepEqual(afterTouch.view, open.view)

    await p.evaluate(() => document.querySelector('#locate').click())

    // Tap open street east of Huxi -> mid-walk tap Jinji Lake water -> stops at lake shore!
    await clickWorld(p, 18.5, 8.8, {y: 0.08, touch: true})
    await step(0); await step(400)
    const mid = await snap('portrait-mid')
    assert(mid.walking && mid.pos[0] > 16)

    // Switch view to Oriental Gate so Jinji Lake water at (26.5, 6) is clearly visible, tap water!
    await p.evaluate(() => { document.querySelector('#nav').click(); document.querySelector('[data-target=gate]').click() })
    await clickWorld(p, 26.5, 6, {y: -0.29, touch: true})
    await step(0); await step(20000); await step(5000)
    const lakeEdge = await snap('portrait-lakeside', true)
    assert(!lakeEdge.walking)
    assert(lakeEdge.pos[0] < 24.75, `Hero stepped into Jinji Lake at ${lakeEdge.pos}`)
    assert.match(lakeEdge.note, /这里不能直接站立，走到附近的空地/)

    // Now tap Xiangmen west side (3, 9.0) across Xiangmen Bridge (past teal bus at 7, 10.36)!
    await p.evaluate(() => { document.querySelector('#nav').click(); document.querySelector('[data-target=wall]').click() })
    await clickWorld(p, 3, 9.0, {y: 0.08, touch: true})
    let onXiangmen = null
    for (let k = 0; k < 120; k++) {
      await step(120)
      const st = await readState(p)
      if (st.pos[0] > 5.4 && st.pos[0] < 8.6) {
        assert(Math.abs(st.pos[1] - 10) < 1.1, `Moat crossing outside bridge at ${st.pos}`)
        if (!onXiangmen && Math.abs(st.pos[0] - 7) < 0.8) {
          onXiangmen = await snap('portrait-xiangmen-bridge', true)
        }
      }
      if (!st.walking) break
    }
    assert(onXiangmen, 'Hero should cross Xiangmen Bridge (x≈7, z≈9.2)')
    await step(15000)
    const westBank = await snap('portrait-west-bank')
    assert(!westBank.walking)
    assert(Math.hypot(westBank.pos[0] - 3, westBank.pos[1] - 9.0) < 0.15)
    assert.equal(westBank.clock, open.clock)
    assert.equal(restore(JSON.stringify(westBank.save)).cash, 36)
    assert.deepEqual(westBank.save.choices, [])

    await p.reload()
    const reloaded = await snap('portrait-reloaded')
    assert.deepEqual(reloaded.pos, westBank.pos)
    assert.equal(reloaded.stats, westBank.stats)

    // Confirm wall rest from walked position
    const energyBeforeWall = restore(JSON.stringify(reloaded.save)).energy
    await p.evaluate(() => { document.querySelector('#places').click(); document.querySelector('[data-id=wall]').click(); document.querySelector('#act').click() })
    const wallStart = await snap('portrait-wall-start')
    assert.deepEqual(wallStart.pos, westBank.pos)
    await step(0); await step(15000)
    const wallDone = await snap('portrait-wall-done')
    assert(!wallDone.traveling)
    assert.deepEqual(wallDone.pos, [3, 7.7])
    const energyAfterWall = restore(JSON.stringify(wallDone.save)).energy
    assert(Math.abs(energyAfterWall - Math.min(100, energyBeforeWall + 24)) < 1e-6)
    await p.reload()
    assert.equal((await snap('portrait-wall-reload')).stats, wallDone.stats)

    report.scenarios.portrait = {pass: true, diag, highlights: {
      lakeEdge: lakeEdge.pos, onXiangmen: onXiangmen.pos, westBank: westBank.pos,
      energyBeforeWall: +energyBeforeWall.toFixed(3), energyAfterWall: +energyAfterWall.toFixed(3)
    }}
    await ctx.close()
    console.log('SCENARIO 2 portrait OK')
  }

  // =========================================================================
  // SCENARIO 3: Simulated Touch Landscape 844x390, gusu birth
  // =========================================================================
  {
    const ctx = await browser.newContext({viewport: {width: 844, height: 390}, hasTouch: true, isMobile: true, offline: true})
    const p = await ctx.newPage()
    const diag = attachListeners(p, 'landscape')
    await addClockShim(p)
    await p.goto(pathToFileURL(entry).href)
    const seed = {city: 'suzhou', version: 1, birth: 'gusu', choices: []}
    await seedAndReload(p, seed)
    const step = ms => p.evaluate(ms => window.advance(ms), ms)
    const snap = async (name, shot = false) => {
      const st = await readState(p)
      if (shot) await p.screenshot({path: `${outDir}/${name}.jpg`, type: 'jpeg', quality: 90})
      return st
    }

    const open = await snap('landscape-open')
    assert.deepEqual(open.pos, [-18, -7.8])

    // Two-finger pinch must NOT walk
    const cdp = await ctx.newCDPSession(p)
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: 370, y: 195, id: 1}, {x: 470, y: 195, id: 2}]})
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: 330, y: 195, id: 1}, {x: 510, y: 195, id: 2}]})
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []})
    await step(0); await step(2000)
    const afterPinch = await snap('landscape-after-pinch')
    assert.deepEqual(afterPinch.save, open.save)
    assert(!afterPinch.walking)

    await p.evaluate(() => document.querySelector('#locate').click())
    await clickWorld(p, -13.5, -7.8, {y: 0.06, touch: true})
    await step(0); await step(450)
    const mid = await snap('landscape-walk', true)
    assert(mid.walking && mid.pos[0] > -18 && mid.pos[0] < -13.5)

    // Reroute west to non-preset point (-21.2, -7.8)
    await clickWorld(p, -21.2, -7.8, {y: 0.06, touch: true})
    await step(0)
    const turned = await snap('landscape-turned')
    assert.deepEqual(turned.pos, mid.pos)
    await step(10000); await step(5000)
    const stopped = await snap('landscape-reroute', true)
    assert(!stopped.walking)
    assert(Math.hypot(stopped.pos[0] + 21.2, stopped.pos[1] + 7.8) < 0.15)
    const expectedCost = (Math.hypot(mid.pos[0] + 18, mid.pos[1] + 7.8) + Math.hypot(stopped.pos[0] - mid.pos[0], stopped.pos[1] - mid.pos[1])) / 2
    assert(Math.abs(stopped.save.walks[0].spent - expectedCost) < 0.002)
    assert.equal(stopped.clock, open.clock)

    await p.reload()
    const reloaded = await snap('landscape-reloaded')
    assert.deepEqual(reloaded.pos, stopped.pos)
    assert.equal(reloaded.stats, stopped.stats)

    report.scenarios.landscape = {pass: true, diag, highlights: {
      mid: mid.pos, stopped: stopped.pos, spent: stopped.save.walks[0].spent, expectedCost: +expectedCost.toFixed(6)
    }}
    await ctx.close()
    console.log('SCENARIO 3 landscape OK')
  }

  // =========================================================================
  // SCENARIO 4: Real Wall Clock 1280x800 (reroute + double reload + post-reload walk + exhaustion + rest/home)
  // =========================================================================
  {
    const ctx = await browser.newContext({viewport: {width: 1280, height: 800}, hasTouch: false, offline: true})
    const p = await ctx.newPage()
    const diag = attachListeners(p, 'realtime')
    await p.goto(pathToFileURL(entry).href)
    await seedAndReload(p, {city: 'suzhou', version: 1, birth: 'gusu', choices: []})

    await p.evaluate(() => {
      window.trace = []
      const m = document.querySelector('main')
      new MutationObserver(() => window.trace.push([+m.dataset.x, +m.dataset.z])).observe(m, {attributes: true, attributeFilter: ['data-x']})
    })

    // Walk east along Old Street (-12.5, -7.8) in real time
    await clickWorld(p, -12.5, -7.8, {y: 0.06})
    await p.waitForFunction(() => +document.querySelector('main').dataset.x > -17.3, null, {polling: 25, timeout: 10000})
    const beforeTurn = await readState(p)

    // Reroute west (-23.0, -7.8) in real time
    await clickWorld(p, -23.0, -7.8, {y: 0.06})
    await p.waitForFunction(x0 => +document.querySelector('main').dataset.x < x0 - 0.6, beforeTurn.pos[0], {polling: 25, timeout: 10000})

    // Reload mid-walk (twice!)
    await p.reload()
    const reload1 = await readState(p)
    assert(!reload1.walking)
    assert(reload1.save.walks?.[0]?.spent > 0)
    assert(reload1.pos[0] > -22.9 && reload1.pos[0] < beforeTurn.pos[0])
    assert.equal(reload1.clock, '第 1 天 08:00')
    assert.deepEqual(reload1.save.choices, [])

    await p.reload()
    const reload2 = await readState(p)
    assert.deepEqual(reload2.pos, reload1.pos)
    assert.equal(reload2.stats, reload1.stats)
    assert.deepEqual(reload2.save, reload1.save)

    // Walk a second straight unobstructed leg AFTER reload to verify monotonic energy (no double-charge of pre-reload walk)
    const spent1 = reload2.save.walks[0].spent
    const leg2TargetX = reload2.pos[0] > -20 ? -22.2 : -15.5
    await clickWorld(p, leg2TargetX, -7.8, {y: 0.06})
    await p.waitForFunction(() => !document.querySelector('main').hasAttribute('data-walking'), null, {polling: 30, timeout: 15000})
    const afterLeg2 = await readState(p)
    const leg2Dist = Math.hypot(afterLeg2.pos[0] - reload2.pos[0], afterLeg2.pos[1] - reload2.pos[1])
    const spent2 = afterLeg2.save.walks[0].spent
    assert(Math.abs((spent2 - spent1) - leg2Dist / 2) < 0.005, `Expected delta ${(leg2Dist/2).toFixed(4)}, got ${(spent2-spent1).toFixed(4)}`)

    // Energy exhaustion (remaining 0.8 energy -> walks 1.6 units -> stops at 0 -> click blocked -> rest & home recover!)
    await seedAndReload(p, {city: 'suzhou', version: 1, birth: 'gusu', choices: [], walks: [{x: -18, z: -7.8, spent: 89.2}]})
    const low = await readState(p)
    assert.match(low.stats, /精力 0\.8\s/)
    await clickWorld(p, -12.5, -7.8, {y: 0.06})
    await p.waitForFunction(() => !document.querySelector('main').hasAttribute('data-walking'), null, {polling: 30, timeout: 10000})
    const tired = await readState(p)
    await p.screenshot({path: `${outDir}/realtime-tired.jpg`, type: 'jpeg', quality: 90})
    assert.match(tired.stats, /精力 0\s/)
    assert(Math.abs(tired.pos[0] - (-16.4)) < 0.05, `Expected stop around x=-16.4, got ${tired.pos}`)
    assert.match(tired.note, /走累了/)

    // Clicking again at 0 energy must NOT move or overdraft
    await clickWorld(p, -13.5, -7.8, {y: 0.06})
    await p.waitForTimeout(350)
    const stillTired = await readState(p)
    assert.deepEqual(stillTired.pos, tired.pos)
    assert.equal(restore(JSON.stringify(stillTired.save)).energy, 0)

    // Recovery Path A: wall rest (+24 energy) -> can walk again!
    await p.evaluate(() => { document.querySelector('#places').click(); document.querySelector('[data-id=wall]').click(); document.querySelector('#act').click() })
    await p.waitForFunction(() => !document.querySelector('main').hasAttribute('data-traveling'), null, {polling: 50, timeout: 15000})
    const afterWall = await readState(p)
    assert.match(afterWall.stats, /精力 24\s/)
    await clickWorld(p, 1.5, 7.7, {y: 0.06})
    await p.waitForFunction(() => !document.querySelector('main').hasAttribute('data-walking'), null, {polling: 30, timeout: 10000})
    const walkedAfterWall = await readState(p)
    assert(walkedAfterWall.pos[0] < 2.2, 'Should be able to walk again after wall rest')

    // Recovery Path B: from 0 energy, go home -> Day 2 08:00 energy 100 -> reload -> can walk again!
    await seedAndReload(p, {city: 'suzhou', version: 1, birth: 'gusu', choices: [], walks: [{x: -16.4, z: -7.8, spent: 90}]})
    await p.evaluate(() => { document.querySelector('#places').click(); document.querySelector('[data-id=home]').click(); document.querySelector('#act').click() })
    await p.waitForFunction(() => !document.querySelector('main').hasAttribute('data-traveling'), null, {polling: 50, timeout: 15000})
    const day2 = await readState(p)
    assert.equal(day2.clock, '第 2 天 08:00')
    assert.match(day2.stats, /精力 100\s/)
    await p.reload()
    const day2Reload = await readState(p)
    assert.equal(day2Reload.clock, day2.clock)
    assert.equal(day2Reload.stats, day2.stats)

    report.scenarios.realtime = {pass: true, diag, highlights: {
      beforeTurn: beforeTurn.pos, reload1: reload1.pos, spent1: +spent1.toFixed(4),
      afterLeg2: afterLeg2.pos, spent2: +spent2.toFixed(4), tiredPos: tired.pos,
      afterWallStats: afterWall.stats, day2Clock: day2.clock, day2Stats: day2.stats
    }}
    await ctx.close()
    console.log('SCENARIO 4 realtime OK')
  }

  // =========================================================================
  // SCENARIO 5: Storage unavailable (setItem throws) & corrupted walks save
  // =========================================================================
  {
    const ctx = await browser.newContext({viewport: {width: 1280, height: 800}, hasTouch: false, offline: true})
    const p = await ctx.newPage()
    const diag = attachListeners(p, 'storage')
    await p.goto(pathToFileURL(entry).href)
    await seedAndReload(p, {city: 'suzhou', version: 1, birth: 'gusu', choices: []})

    // Case A: localStorage.setItem throws QuotaExceededError during walk
    await p.evaluate(() => {
      Storage.prototype.setItem = () => { throw new DOMException('QuotaExceeded', 'QuotaExceededError') }
    })
    await clickWorld(p, -15.5, -7.8, {y: 0.06})
    await p.waitForFunction(() => !document.querySelector('main').hasAttribute('data-walking'), null, {polling: 30, timeout: 10000})
    const deniedWalk = await readState(p)
    await p.screenshot({path: `${outDir}/denied-walk.jpg`, type: 'jpeg', quality: 90})
    assert(Math.hypot(deniedWalk.pos[0] + 15.5, deniedWalk.pos[1] + 7.8) < 0.15)
    assert.match(deniedWalk.error, /本次进度未保存/)
    assert.match(deniedWalk.stats, /精力 88\.8|精力 88\.7/)

    // Case B: Corrupted walks save on boot -> warns & does NOT overwrite original localStorage value
    const ctx2 = await browser.newContext({viewport: {width: 1280, height: 800}, hasTouch: false, offline: true})
    const p2 = await ctx2.newPage()
    const diag2 = attachListeners(p2, 'corrupt')
    await p2.goto(pathToFileURL(entry).href)
    const badRaw = JSON.stringify({version: 1, birth: 'gusu', city: 'suzhou', choices: [], walks: [{x: -18, z: -7.8, spent: -5}]})
    await p2.evaluate(([k, v]) => localStorage.setItem(k, v), [saveKey, badRaw])
    await p2.reload()
    const corruptBoot = await readState(p2)
    assert.match(corruptBoot.error, /旧存档无法读取/)
    const rawStill = await p2.evaluate(k => localStorage.getItem(k), saveKey)
    assert.equal(rawStill, badRaw, 'Corrupted save must not be overwritten')

    report.scenarios.storage = {pass: true, diag, diag2, highlights: {
      deniedPos: deniedWalk.pos, deniedError: deniedWalk.error, deniedStats: deniedWalk.stats,
      corruptError: corruptBoot.error, corruptPreserved: rawStill === badRaw
    }}
    await ctx.close()
    await ctx2.close()
    console.log('SCENARIO 5 storage OK')
  }

  assert.deepEqual(report.errors, [], 'Page/console errors: ' + JSON.stringify(report.errors))
  assert.deepEqual(report.external, [], 'External requests: ' + JSON.stringify(report.external))
  report.pass = true
  console.log('ALL_SCENARIOS_PASS')
} finally {
  writeFileSync(`${outDir}/summary.json`, JSON.stringify(report, null, 2) + '\n')
  await browser.close()
}
