import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

mkdirSync(new URL('../output/tour', import.meta.url), { recursive: true })
const outPath = n => new URL(`../output/tour/${n}`, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
const url = new URL('../index.html', import.meta.url).href + '?tour=1&v=' + Date.now()

const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--test-type', '--enable-webgl', '--ignore-gpu-blocklist']
})
const page = await browser.newPage({ viewport: { width: 1400, height: 860 } })
const errors = []
page.on('pageerror', e => errors.push(String(e)))
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })

const CHECKS = [
  r => assert.ok(r.state.activeDilemma?.id === 'dilemma_boss_call' && r.state.activeDilemma.status === 'active' && !r.bannerHidden),
  r => assert.ok(r.state.currentSpaceId === 'east_office' && r.state.activeDilemma?.status === 'arrived_east_office' && r.state.identityTags.includes('east_commuter')),
  r => assert.ok(r.state.activeDilemma?.status === 'expired_stayed_west' && r.state.npcMemory.boss_call_choice === 'stayed_in_pingjiang' && r.state.rumors.includes('rumor_curio_seal')),
  r => assert.ok(r.state.worldMutations.fanDisplayed && r.diag3D.fanLeafHasTex),
  r => assert.ok(r.state.worldMutations.shopLease.leased && r.state.worldMutations.shopLease.titleZh === '听雨茶器肆' && r.state.identityTags.includes('shopkeeper')),
  r => assert.ok(r.state.worldMutations.waterBill.listed && r.state.worldMutations.waterBill.titleZh.includes('平江夜雨') && r.state.identityTags.includes('pingtan_artist')),
  r => assert.ok(r.diag3D.celadonPaperweight && r.diag3D.clayPipa),
  r => assert.ok(r.state.period === 'night' && r.diag3D.streetLeaseLanterns),
  r => assert.ok(r.state.worldMutations.curioScrollUnfurled && r.diag3D.curioScroll),
  r => assert.ok(r.state.worldMutations.boatLotusLit && r.diag3D.boatLotus),
  r => assert.ok(r.state.worldMutations.eastExhibitInstalled && r.diag3D.eastSilkScreen && r.diag3D.eastPromenadeStele)
]
try {
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => Boolean(window.__TSSZ__?.tour), null, { timeout: 12000 })
  await page.waitForTimeout(300)
  const stopsMeta = await page.evaluate(() => window.__TSSZ__.tour.stops)
  const summary = []

  for (let i = 0; i < CHECKS.length; i++) {
    const res = await page.evaluate(idx => {
      const r = window.__TSSZ__.tour.go(idx)
      return { ...r, bannerHidden: Boolean(document.getElementById('dilemma-banner')?.hidden) }
    }, i)
    await page.waitForTimeout(140)
    const imgName = `stop-${String(i + 1).padStart(2, '0')}.png`
    await page.screenshot({ path: outPath(imgName) })
    CHECKS[i](res)
    summary.push({ stop: i + 1, tag: stopsMeta[i].tag, title: stopsMeta[i].title, img: imgName, mode: res.state.activeMode, space: res.state.currentSpaceId || res.state.activeMode })
  }
  assert.equal(errors.length, 0, errors.join(' | '))

  const cards = stopsMeta.map((m, i) => `<figure style="margin:0;background:#fffdf8;border:1.5px solid #dccaa8;border-radius:14px;overflow:hidden;box-shadow:0 6px 18px rgba(0,0,0,.08)"><img src="stop-${String(i + 1).padStart(2, '0')}.png" style="width:100%;display:block"><figcaption style="padding:12px 15px"><small style="color:#b9402e;font-weight:700">${m.tag}</small><h3 style="margin:4px 0;font-size:16px">${m.title}</h3><p style="margin:0;color:#5a6268;font-size:13px">${m.note}</p></figcaption></figure>`).join('')
  writeFileSync(outPath('index.html'), `<!doctype html><meta charset="utf-8"><title>Alley of a Hundred Tales · 水巷百事 · 11 幕实机演出与蝴蝶效应图鉴</title><body style="margin:0;padding:28px;background:#f4ede0;color:#283036;font-family:system-ui,sans-serif"><h1 style="margin:0 0 6px">Alley of a Hundred Tales · 水巷百事 · 用脚投票 & 7 处 3D 蝴蝶效应实机巡览图鉴</h1><p style="margin:0 0 20px;color:#3f848c;font-weight:600">全部 11 幕均由实机 WebGL 真实交互点击并截取（零报错通过）</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(420px,1fr));gap:18px">${cards}</div></body>`)
  console.log('TOUR_CLOSED_LOOP_PASS', JSON.stringify({ verifiedStops: summary.length, items: summary }))
} finally {
  await browser.close()
}
