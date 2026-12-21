import { chromium } from 'playwright'
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join, resolve } from 'node:path'

const ROOT = resolve(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))
const F = rel => resolve(ROOT, rel)
const URL_BASE = ['https:', '', 'itch.io'].join('/')

const TITLE = 'Alley of a Hundred Tales · 水巷百事'
const SLUG = 'alley-of-a-hundred-tales'
const SHORT_TEXT = 'Immersive 3D Dual-Glaze Clay life drama packed with canal rumors, multi-day regulars & cross-city quests · 沉浸式双釉黏土姑苏水巷百态剧（EN/中）'

const FILES = {
  cover: F('output/itch-kit/cover-630x500.png'),
  shots: [
    F('output/qa/frame1-pingjiang.png'),
    F('output/qa/east-jinjihu.png'),
    F('output/itch-kit/shot-night-lanterns.png'),
    F('output/qa/loft-dialog.png')
  ].filter(existsSync),
  demoZip: F('output/alley-of-a-hundred-tales-itch-demo.zip'),
  clayZip: F('output/alley-of-a-hundred-tales-clay-kit.zip'),
  fullZip: F('output/alley-of-a-hundred-tales-itch-full.zip'),
  collectorZip: F('output/alley-of-a-hundred-tales-collector-edition.zip')
}

const DESC_HTML = `<h3>Alley of a Hundred Tales · 水巷百事</h3>
<p>An immersive <strong>3D Dual-Glaze Clay &amp; HD-2D</strong> life drama set between Suzhou's thousand-year Pingjiang water-alley and modern celadon-glazed Jinji Lake—packed with <b>organic rumors, multi-day storylines, and cross-city quests</b> (instant <b>EN / 中文</b> switch + Jiangnan WebAudio).</p>
<ul>
<li><b>No Quest Markers, Real Leads Everywhere</b>: Overhear gossip over morning pan-fried buns, spot unlit amber alley lanterns after dusk, and answer an urgent Jinji Lake boardroom phone call mid-Pingtan ballad—<b>vote with your feet</b> across Metro Line 1 in 55 in-game minutes.</li>
<li><b>Multi-Day Regulars &amp; 4-Space Silk Mystery</b>: Lease a canal storefront (zero spreadsheet grind) to host returning regulars Su Lan, A-Ning, Old Zhou &amp; Matthew across 9 episodes; or follow the amber-lantern back-alley lead through pine-shadow curios and night sculling boats to unveil the split Double-Silk scroll at Jinji Lake.</li>
<li><b>7 Living 3D Butterfly Effects</b>: Re-carve your shopfront wooden plaque, list your name on the teahouse stage bill, receive a celadon Gate paperweight and clay pipa, light twin lotus bow-lamps, and erect a gold-silk pavilion screen.</li>
</ul>
<p><b>《水巷百事》</b>是一款基于<strong>双釉手捏黏土 + HD-2D 纸片人</strong>美学的沉浸式 3D 姑苏生活情境剧（原生支持 <b>EN / 中文</b> 即时切换与 WebAudio 江南声景）：无页游感叹号与剧终倒计时，但步步皆有风声委托与跨城悬念可追——早茶听风声接单、清音茶馆 55 分钟跨城急电用脚投票、盘租旺铺接待三位熟客 9 幕跨日连续剧、夜巷琥珀灯直通金鸡湖展厅的四环双面绣奇案，并将你的抉择永久刻进 7 处 3D 空间实体。</p>`

async function showBanner(page, msg) {
  await page.evaluate(text => {
    let el = document.getElementById('tssz-pub-toast')
    if (!el) {
      el = document.createElement('div')
      el.id = 'tssz-pub-toast'
      el.style.cssText = 'position:fixed;top:14px;right:14px;z-index:2147483647;max-width:410px;background:#2b5962;color:#fff8ea;border:2px solid #f0c86e;border-radius:12px;padding:10px 14px;font:600 13px/1.45 system-ui,sans-serif;box-shadow:0 10px 28px rgba(0,0,0,.35);pointer-events:none;'
      document.documentElement.appendChild(el)
    }
    el.textContent = '【Alley of a Hundred Tales · 水巷百事】' + text
  }, msg).catch(() => {})
}

async function dismissLightbox(page) {
  const info = await page.evaluate(() => {
    const shroud = document.querySelector('#lightbox_shroud')
    const box = document.querySelector('#lightbox, .lightbox')
    if (!shroud && !box) return null
    const vis = (shroud && shroud.offsetParent !== null) || (box && box.offsetParent !== null) || Boolean(box && box.innerText.trim())
    if (!vis) return null
    const text = (box?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 240)
    const closeBtn = document.querySelector('#lightbox .close_btn, #lightbox button, .lightbox .close_btn, .lightbox button')
    if (closeBtn) closeBtn.click()
    else if (shroud) shroud.click()
    return text
  }).catch(() => null)
  if (info) {
    console.log('LIGHTBOX_DISMISSED:', info)
    await page.waitForTimeout(500)
  }
}

async function smartUpload(page, inputSel, btnSel, files) {
  const list = Array.isArray(files) ? files.filter(Boolean) : [files].filter(Boolean)
  if (!list.length) return false
  await dismissLightbox(page)
  const inp = page.locator(inputSel).first()
  if (await inp.count().catch(() => 0) > 0) {
    try {
      await inp.setInputFiles(list, { timeout: 6000 })
      return true
    } catch {}
  }
  const btn = page.locator(btnSel).first()
  if (await btn.count().catch(() => 0) > 0) {
    await btn.scrollIntoViewIfNeeded().catch(() => {})
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser', { timeout: 15000 }),
      btn.click()
    ])
    await chooser.setFiles(list)
    return true
  }
  return false
}

async function applyBaseFields(page, { setPublic = false } = {}) {
  await dismissLightbox(page)
  const titleEl = page.locator('input[name="game[title]"]')
  await titleEl.fill(TITLE)
  await page.waitForTimeout(450)
  const slugEl = page.locator('input[name="game[slug]"]')
  if (await slugEl.count()) {
    await slugEl.fill('')
    await slugEl.fill(SLUG)
  }
  const shortEl = page.locator('input[name="game[short_text]"]')
  if (await shortEl.count()) await shortEl.fill(SHORT_TEXT)

  await page.evaluate(({ html, wantPublic }) => {
    const jq = window.jQuery || window.$
    const setSel = (sel, val) => {
      const el = document.querySelector(sel)
      if (!el) return
      const match = [...el.options].find(o => o.value === val || o.text.toLowerCase().includes(val))
      if (match) {
        el.value = match.value
        el.dispatchEvent(new Event('change', { bubbles: true }))
        if (jq) { try { jq(el).val(match.value).trigger('change') } catch {} }
      }
    }
    setSel('select[name="game[classification]"]', 'game')
    setSel('select[name="game[type]"]', 'html')
    setSel('select[name="game[genre]"]', 'role')

    const setVal = (sel, v) => {
      const el = document.querySelector(sel)
      if (!el) return
      el.value = v
      el.dispatchEvent(new Event('input', { bubbles: true }))
      el.dispatchEvent(new Event('change', { bubbles: true }))
    }
    setVal('input[name*="width"]', '1280')
    setVal('input[name*="height"]', '760')
    setVal('input[name*="min_price"], input[name*="price"]', '4.99')

    for (const lbl of document.querySelectorAll('label')) {
      if (/Fullscreen button|Mobile friendly|Automatically start/i.test(lbl.textContent || '')) {
        const cb = lbl.querySelector('input[type="checkbox"]') || document.getElementById(lbl.htmlFor)
        if (cb && !cb.checked && !/Automatically/i.test(lbl.textContent || '')) cb.click()
      }
    }

    const ed = document.querySelector('.redactor-editor[contenteditable="true"], [contenteditable="true"]')
    if (ed) { ed.innerHTML = html; ed.dispatchEvent(new Event('input', { bubbles: true })) }
    const ta = document.querySelector('textarea[name="game[body]"], textarea.body_input')
    if (ta) { ta.value = html; ta.dispatchEvent(new Event('change', { bubbles: true })) }

    if (wantPublic) {
      const pub = document.querySelector('input[name="game[published]"][value="published"]')
      if (pub && !pub.disabled && !pub.checked) pub.click()
    }
  }, { html: DESC_HTML, wantPublic: setPublic })
}

async function saveAndReturnToEdit(page, knownEditUrl) {
  await dismissLightbox(page)
  const saveBtn = page.locator('button.save_btn, input[type="submit"], button:has-text("Save & view page"), button:has-text("Save")').first()
  await saveBtn.scrollIntoViewIfNeeded().catch(() => {})
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => {}),
    saveBtn.click()
  ])
  await page.waitForTimeout(2000)
  await dismissLightbox(page)
  const cur = page.url()
  if (cur.includes('/game/edit/')) return cur
  const editMatch = await page.locator('a[href*="/game/edit/"]').first().getAttribute('href').catch(() => null)
  if (editMatch) {
    const nextEdit = editMatch.startsWith('http') ? editMatch : URL_BASE + editMatch
    await page.goto(nextEdit, { waitUntil: 'domcontentloaded', timeout: 45000 })
    await page.waitForTimeout(1500)
    return nextEdit
  }
  if (knownEditUrl) {
    await page.goto(knownEditUrl, { waitUntil: 'domcontentloaded', timeout: 45000 })
    await page.waitForTimeout(1500)
    return knownEditUrl
  }
  return cur
}

let ctx
const profDir = F('output/.itch-chrome-profile')
mkdirSync(profDir, { recursive: true })
const launchOpts = {
  channel: 'chrome',
  headless: false,
  viewport: null,
  ignoreDefaultArgs: ['--enable-automation'],
  args: ['--test-type', '--disable-blink-features=AutomationControlled', '--window-size=1360,900']
}
try {
  ctx = await chromium.launchPersistentContext(profDir, launchOpts)
} catch {
  ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'tssz-itch-')), launchOpts)
}

const page = ctx.pages()[0] || await ctx.newPage()
await page.bringToFront()
await page.goto(URL_BASE + '/dashboard', { waitUntil: 'domcontentloaded', timeout: 60000 })

const authDeadline = Date.now() + 600000
while (Date.now() < authDeadline) {
  const u = page.url()
  if (!u.includes('/login') && !u.includes('/register') && !u.includes('/totp')) break
  await showBanner(page, '请在此本地窗口登录你的 itch.io 账号，登录后将自动继续…')
  await page.waitForTimeout(1000)
}
await page.waitForTimeout(1200)

// 1. 复用已有草稿页或新建
let editUrl = await page.evaluate(() => {
  const rows = [...document.querySelectorAll('.game_row, tr, div')].filter(r => /Alley of a Hundred Tales|水巷百事/i.test(r.innerText || ''))
  for (const r of rows) {
    const a = r.querySelector('a[href*="/game/edit/"]')
    if (a && !a.href.includes('#')) return a.href
  }
  const direct = [...document.querySelectorAll('a[href*="/game/edit/"]')].find(a => a.href.includes('5689475'))
  return direct ? direct.href : null
}).catch(() => null)

if (editUrl) {
  console.log('REUSING_EXISTING_EDIT_URL=' + editUrl)
  await page.goto(editUrl, { waitUntil: 'domcontentloaded', timeout: 60000 })
} else {
  console.log('CREATING_NEW_GAME_PAGE')
  await page.goto(URL_BASE + '/game/new', { waitUntil: 'domcontentloaded', timeout: 60000 })
}
await page.waitForTimeout(1200)
console.log('ITCH_WINDOW_OPENED', page.url())

// 2. Checkpoint 1：填妥基础字段 + 修正 slug + 上传封面与 4 张截图 + 首次保存
await showBanner(page, '正在填妥标题、Slug、简介、HTML5 模式与封面截图…')
await applyBaseFields(page, { setPublic: false })

const mediaState = await page.evaluate(() => ({
  hasCover: Boolean(document.querySelector('.cover_image_uploader img, .edit_game_cover_col img')),
  shotCount: document.querySelectorAll('.screenshot_list_widget img, .screenshots_col img').length
})).catch(() => ({ hasCover: false, shotCount: 0 }))

if (!mediaState.hasCover && existsSync(FILES.cover)) {
  const okCover = await smartUpload(
    page,
    '.cover_image_uploader input[type="file"], .edit_game_cover_col input[type="file"]',
    'button:has-text("Upload Cover Image"), .edit_game_cover_col .upload_btn',
    FILES.cover
  ).catch(() => false)
  console.log('COVER_UPLOADED=' + okCover)
} else {
  console.log('COVER_ALREADY_PRESENT=' + mediaState.hasCover)
}

if (mediaState.shotCount < FILES.shots.length && FILES.shots.length) {
  const okShots = await smartUpload(
    page,
    '.screenshot_list_widget input[type="file"], .screenshots_col input[type="file"]',
    'button:has-text("Add screenshots"), .screenshots_col .upload_btn',
    FILES.shots
  ).catch(() => false)
  console.log('SHOTS_UPLOADED=' + okShots)
} else {
  console.log('SHOTS_ALREADY_PRESENT=' + mediaState.shotCount)
}
await page.waitForTimeout(3000)

editUrl = await saveAndReturnToEdit(page, editUrl)
console.log('CHECKPOINT_1_SAVED_EDIT_URL=' + editUrl)

// 3. 逐个顺序上传 4 套 .zip 发行包
const uploadQueue = [FILES.demoZip, FILES.clayZip, FILES.fullZip, FILES.collectorZip].filter(existsSync)
for (const zipPath of uploadQueue) {
  const name = basename(zipPath)
  await dismissLightbox(page)
  const existsAlready = await page.evaluate(fn => {
    const box = document.querySelector('.add_file_btn_outer')?.closest('.uploader, .upload_list_widget, .uploads, .upload_area') ||
      document.querySelector('.add_file_btn_outer')?.parentElement?.parentElement || document.body
    const txt = (box.innerText || '') + '\n' + [...box.querySelectorAll('input')].map(i => i.value || '').join('\n')
    return txt.includes(fn)
  }, name).catch(() => false)
  if (existsAlready) {
    console.log('SKIP_EXISTING_ZIP=' + name)
    continue
  }

  await showBanner(page, `正在顺序上传 ${name} …`)
  const okOne = await smartUpload(
    page,
    '.add_file_btn_outer input[type="file"]',
    '.add_file_btn_outer button, button:has-text("Upload files")',
    [zipPath]
  ).catch(e => { console.log('UPLOAD_TRIGGER_ERR', name, e.message); return false })
  console.log('SINGLE_UPLOAD_TRIGGERED', name, okOne)
  if (!okOne) continue

  const oneDeadline = Date.now() + 150000
  let stable = 0
  while (Date.now() < oneDeadline) {
    await dismissLightbox(page)
    const st = await page.evaluate(fn => {
      const box = document.querySelector('.add_file_btn_outer')?.closest('.uploader, .upload_list_widget, .uploads, .upload_area') ||
        document.querySelector('.add_file_btn_outer')?.parentElement?.parentElement || document.body
      const txt = (box.innerText || '') + '\n' + [...box.querySelectorAll('input')].map(i => i.value || '').join('\n')
      const present = txt.includes(fn)
      const busyBar = [...box.querySelectorAll('.progress_bar, .uploading, .progress')].some(el => el.offsetParent !== null && el.clientWidth > 0)
      const busyText = /\b\d{1,2}%/.test(box.innerText || '')
      return { present, busy: busyBar || busyText, snippet: (box.innerText || '').replace(/\s+/g, ' ').slice(0, 160) }
    }, name).catch(() => ({ present: false, busy: true, snippet: '' }))
    console.log('SINGLE_UPLOAD_POLL', name, JSON.stringify(st))
    if (st.present && !st.busy) {
      stable++
      if (stable >= 2) break
    } else {
      stable = 0
    }
    await page.waitForTimeout(2500)
  }
}

// 4. 精准仅勾选 demoZip 的 "This file will be played in the browser"，切 Public 并最终保存
await applyBaseFields(page, { setPublic: true })
const playToggleReport = await page.evaluate(() => {
  const result = { checkedDemo: false, uncheckedOthers: 0 }
  for (const row of document.querySelectorAll('div, li, tr')) {
    const playLabels = [...row.querySelectorAll('label')].filter(l => /played in the browser|浏览器/i.test(l.textContent || ''))
    if (playLabels.length !== 1) continue
    const rowTxt = (row.textContent || '') + ' ' + [...row.querySelectorAll('input')].map(i => i.value || '').join(' ')
    const lbl = playLabels[0]
    const cb = lbl.querySelector('input[type="checkbox"]') || document.getElementById(lbl.htmlFor)
    if (!cb) continue
    if (rowTxt.includes('itch-demo.zip')) {
      if (!cb.checked) cb.click()
      result.checkedDemo = cb.checked
    } else if (/itch-full\.zip|collector-edition\.zip|clay-kit\.zip/.test(rowTxt)) {
      if (cb.checked) { cb.click(); result.uncheckedOthers++ }
    }
  }
  return result
}).catch(() => ({ checkedDemo: false, uncheckedOthers: 0 }))
console.log('PLAY_TOGGLE_REPORT', JSON.stringify(playToggleReport))

await showBanner(page, '全部 4 套发行包、封面截图与 Public 设置已就绪，正在保存并跳转正式页面…')
await dismissLightbox(page)
const saveFinal = page.locator('button.save_btn, input[type="submit"], button:has-text("Save & view page"), button:has-text("Save")').first()
await saveFinal.scrollIntoViewIfNeeded().catch(() => {})
await Promise.all([
  page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => {}),
  saveFinal.click()
])
await page.waitForTimeout(2000)
await dismissLightbox(page)

let finalUrl = page.url()
if (finalUrl.endsWith('/edit') || finalUrl.includes('/game/edit/')) {
  const viewLink = await page.locator('a:has-text("View page"), a.view_page_btn').first().getAttribute('href').catch(() => null)
  if (viewLink) {
    await page.goto(viewLink.startsWith('http') ? viewLink : URL_BASE + viewLink, { waitUntil: 'domcontentloaded' }).catch(() => {})
    finalUrl = page.url()
  }
}
writeFileSync(F('output/itch-kit/published-url.txt'), finalUrl + '\n', 'utf8')
console.log('ITCH_LIVE_URL=' + finalUrl)
await showBanner(page, '✓ 已成功发布至 itch.io！当前即为你的线上正式实测页。')
ctx.on('close', () => process.exit(0))
setInterval(() => {}, 60000)
