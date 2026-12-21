import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'

mkdirSync(new URL('../output/qa', import.meta.url), { recursive: true })
const htmlUrl = new URL('../index.html', import.meta.url).href + '?qa=' + Date.now()
const outPath = n => new URL(`../output/qa/${n}`, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--test-type', '--enable-webgl', '--ignore-gpu-blocklist']
})
const page = await browser.newPage({ viewport: { width: 1400, height: 860 } })
const errors = []
page.on('pageerror', e => errors.push(String(e)))
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })

async function analyzePng(buf) {
  const b64 = 'data:image/png;base64,' + buf.toString('base64')
  return page.evaluate(async src => {
    const img = new Image(); img.src = src; await img.decode()
    const c = document.createElement('canvas'); c.width = 140; c.height = 86
    const g = c.getContext('2d'); g.drawImage(img, 0, 0, 140, 86)
    const d = g.getImageData(0, 0, 140, 86).data
    let sum = 0, dark = 0, n = 0
    for (let y = 12; y <= 70; y++) {
      for (let x = 0; x < 140; x++) {
        const i = (y * 140 + x) * 4
        const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
        sum += l; n++; if (l < 42) dark++
      }
    }
    return { meanLuma: Number((sum / n).toFixed(1)), darkRatio: Number((dark / n).toFixed(3)) }
  }, b64)
}

try {
  await page.goto(htmlUrl, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => Boolean(window.__TSSZ__?.getCameraDiag), null, { timeout: 12000 })
  await page.waitForTimeout(380)

  const diag = await page.evaluate(() => {
    const d = window.__TSSZ__.getCameraDiag(), hp = d.heroPos
    const heroProj = window.__TSSZ__.projectWorld(hp[0], hp[1] + 0.55, hp[2])
    return { ...d, heroProj, stripHidden: Boolean(document.getElementById('space-strip')?.hidden) }
  })
  const px1 = await analyzePng(await page.screenshot({ path: outPath('frame1-pingjiang.png') }))
  assert.equal(diag.losBlocked, false, JSON.stringify(diag))
  assert.ok(Math.abs(diag.heroUV.u) <= 1.25, `u=${diag.heroUV.u}`)
  assert.ok(diag.heroProj.nx >= 0.3 && diag.heroProj.nx <= 0.7 && diag.heroProj.ny >= 0.42 && diag.heroProj.ny <= 0.92)
  assert.equal(diag.stripHidden, true)
  assert.ok(diag.streetSignCount >= 11)
  assert.ok(px1.meanLuma >= 82 && px1.darkRatio < 0.24, JSON.stringify(px1))

  const orbitBad = await page.evaluate(() => {
    const bad = []
    for (let i = 0; i < 8; i++) {
      const yaw = -Math.PI + (i * Math.PI) / 4
      window.__TSSZ__.setCamera({ yaw, elev: 0.22, dist: 4.15 })
      const c = window.__TSSZ__.getCameraDiag()
      if (c.losBlocked) bad.push({ yaw: Number(yaw.toFixed(2)), hits: c.hitCount })
    }
    window.__TSSZ__.setCamera({ yaw: -0.145, elev: 0.22, dist: 4.15 })
    return bad
  })
  assert.equal(orbitBad.length, 0, JSON.stringify(orbitBad))

  const dir = await page.evaluate(() => {
    window.__TSSZ__.toggleDirectory(true)
    const s = document.getElementById('space-strip'), n = s.querySelectorAll('.space-pill').length
    window.__TSSZ__.toggleDirectory(false)
    return { n, hiddenAfter: s.hidden }
  })
  assert.equal(dir.n, 9)
  assert.equal(dir.hiddenAfter, true)

  const loft = await page.evaluate(() => {
    window.__TSSZ__.enterSpace('loft'); window.__TSSZ__.openDrama('loft', 'bed_rest')
    const r = document.querySelector('.tssz-dialog').getBoundingClientRect()
    return {
      grid2: Boolean(document.querySelector('.tssz-dialog-choices.grid-2')),
      ratio: Number((r.height / window.innerHeight).toFixed(3)),
      hudOp: getComputedStyle(document.querySelector('.hud-actions')).opacity
    }
  })
  await page.screenshot({ path: outPath('loft-dialog.png') })
  assert.ok(loft.grid2 && loft.ratio <= 0.45 && loft.hudOp === '0', JSON.stringify(loft))

  const east = await page.evaluate(() => {
    window.__TSSZ__.closeModal(); window.__TSSZ__.exitSpace()
    window.__TSSZ__.rideMetro(true); window.__TSSZ__.finishMetroNow()
    return {
      gate: window.__TSSZ__.projectWorld(8.5, 15.8, -15.5),
      pagoda: window.__TSSZ__.projectWorld(-6.4, 8.5, -21.5)
    }
  })
  const pxE = await analyzePng(await page.screenshot({ path: outPath('east-jinjihu.png') }))
  assert.ok(east.gate.nx > 0.5 && east.pagoda.nx < 0.5 && pxE.meanLuma >= 95)
  assert.equal(errors.length, 0, errors.join(' | '))
  console.log('VISUAL_QA_PASS', JSON.stringify({ heroUV: diag.heroUV, px1, pxE, loftRatio: loft.ratio, signs: diag.streetSignCount }))
} finally {
  await browser.close()
}
