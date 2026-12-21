import { mkdirSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright'

mkdirSync(new URL('../output/itch-kit', import.meta.url), { recursive: true })
const pOut = n => new URL(`../output/itch-kit/${n}`, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
const pQa = n => new URL(`../output/qa/${n}`, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
const url = new URL('../index.html', import.meta.url).href + '?v=' + Date.now()

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--test-type', '--enable-webgl', '--ignore-gpu-blocklist'] })
try {
  const page = await browser.newPage({ viewport: { width: 1400, height: 860 } })
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => Boolean(window.__TSSZ__?.resetFresh), null, { timeout: 12000 })
  await page.evaluate(() => {
    const a = window.__TSSZ__
    a.resetFresh(420)
    const run = (sp, hs, cid) => { a.enterSpace(sp); a.openDrama(sp, hs); document.querySelector(`.tssz-choice[data-cid="${cid}"]`)?.click(); a.closeModal() }
    run('lease_shop', 'counter', 'lease_tea_vessel')
    for (const id of ['serve_architect_warm', 'help_apprentice', 'folio_act1_keep']) run('lease_shop', 'counter', id)
    run('lease_shop', 'counter', 'advance_next_day_guest')
    for (const id of ['sulan_act2_collab', 'aning_act2_water_tempo', 'folio_act2_bilingual']) run('lease_shop', 'counter', id)
    run('lease_shop', 'counter', 'advance_next_day_guest')
    for (const id of ['sulan_act3_lanterns', 'aning_act3_pipa_gift', 'folio_act3_lotus_lit']) run('lease_shop', 'counter', id)
    const s = a.getState(); a.advanceMinutes(((20 * 60 + 25) - s.minutes + 1440) % 1440)
    a.exitSpace(); a.aimStreetPlaqueClear(); a.setCleanMode(true)
  })
  await page.waitForTimeout(200)
  await page.screenshot({ path: pOut('shot-night-lanterns.png') })

  const bWest = 'data:image/png;base64,' + readFileSync(pQa('frame1-pingjiang.png')).toString('base64')
  const bEast = 'data:image/png;base64,' + readFileSync(pQa('east-jinjihu.png')).toString('base64')
  const cov = await browser.newPage({ viewport: { width: 630, height: 500 } })
  await cov.setContent(`<body style="margin:0;width:630px;height:500px;overflow:hidden;position:relative;font-family:'PingFang SC','Microsoft YaHei',sans-serif;background:#222">
    <img src="${bWest}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.26);transform-origin:32% 54%;clip-path:polygon(0 0,62% 0,42% 100%,0 100%)">
    <img src="${bEast}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.26);transform-origin:68% 48%;clip-path:polygon(62% 0,100% 0,100% 100%,42% 100%)">
    <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(18,22,26,.08) 0%,rgba(18,22,26,.18) 56%,rgba(18,22,26,.82) 100%)"></div>
    <svg viewBox="0 0 630 500" style="position:absolute;inset:0"><line x1="390" y1="0" x2="265" y2="500" stroke="#f0c86e" stroke-width="3"/></svg>
    <div style="position:absolute;left:22px;bottom:20px;right:22px;display:flex;align-items:flex-end;justify-content:space-between;color:#fff8ea">
      <div style="display:flex;align-items:center;gap:12px">
        <div style="width:54px;height:54px;border-radius:12px;background:#b9402e;border:2px solid #f2cf92;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:800;line-height:1.1"><span style="font-size:15px">水巷</span><span style="font-size:13px">百事</span></div>
        <div><div style="font-size:22.5px;font-weight:800;letter-spacing:.3px;text-shadow:0 2px 10px rgba(0,0,0,.55)">Alley of a Hundred Tales</div><div style="font-size:14px;color:#f3d692;font-weight:700">水巷百事 · HD-2D Dual-Glaze Clay Drama</div></div>
      </div>
      <span style="background:rgba(43,89,98,.92);border:1px solid #9ad0d2;padding:5px 11px;border-radius:999px;font-size:11.5px;font-weight:700">HTML5 · EN / 中</span>
    </div></body>`)
  await cov.waitForTimeout(150)
  await cov.screenshot({ path: pOut('cover-630x500.png') })
  console.log('ITCH_MEDIA_OK')
} finally {
  await browser.close()
}
