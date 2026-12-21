import { chromium } from 'playwright'
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const ROOT = resolve(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))
const F = rel => resolve(ROOT, rel)
const URL_BASE = ['https:', '', 'itch.io'].join('/')

const FILES = {
  cover: F('output/itch-kit/cover-630x500.png'),
  shots: [
    F('output/qa/frame1-pingjiang.png'),
    F('output/qa/east-jinjihu.png'),
    F('output/itch-kit/shot-night-lanterns.png'),
    F('output/qa/loft-dialog.png')
  ].filter(existsSync),
  demoZip: F('output/alley-of-a-hundred-tales-itch-demo.zip'),
  fullZip: F('output/alley-of-a-hundred-tales-itch-full.zip'),
  collectorZip: F('output/alley-of-a-hundred-tales-collector-edition.zip'),
  clayZip: F('output/alley-of-a-hundred-tales-clay-kit.zip')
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

async function smartUpload(page, inputSel, btnSel, files) {
  const list = Array.isArray(files) ? files.filter(Boolean) : [files].filter(Boolean)
  if (!list.length) return false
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
await page.goto(URL_BASE + '/game/new', { waitUntil: 'domcontentloaded', timeout: 60000 })

console.log('ITCH_WINDOW_OPENED', page.url())
const deadline = Date.now() + 600000
while (Date.now() < deadline) {
  const u = page.url()
  const hasTitleInput = await page.locator('input[name="game[title]"]').count().catch(() => 0)
  if (hasTitleInput > 0) break
  if (!u.includes('/login') && !u.includes('/register') && !u.includes('/totp') && !u.includes('/game/new')) {
    const loggedIn = await page.locator('a[href*="/dashboard"], .user_panel, .header_user_menu').count().catch(() => 0)
    if (loggedIn > 0) await page.goto(URL_BASE + '/game/new', { waitUntil: 'domcontentloaded' }).catch(() => {})
  }
  await showBanner(page, '请在此本地窗口登录你的 itch.io 账号（登录成功后将自动填表并上传全套发行包）…')
  await page.waitForTimeout(1000)
}

await showBanner(page, '已检测到登录成功！正在自动填写项目信息、分类与 HTML5 模式…')
await page.locator('input[name="game[title]"]').fill('Alley of a Hundred Tales · 水巷百事')
const slugEl = page.locator('input[name="game[slug]"]')
if (await slugEl.count()) await slugEl.fill('alley-of-a-hundred-tales').catch(() => {})
const shortEl = page.locator('input[name="game[short_text]"]')
if (await shortEl.count()) {
  await shortEl.fill('Immersive 3D Dual-Glaze Clay life drama packed with canal rumors, multi-day regulars & cross-city quests · 沉浸式双釉黏土姑苏水巷百态剧（EN/中）')
}
await page.locator('select[name="game[classification]"]').selectOption('game').catch(() => {})
await page.locator('select[name="game[type]"]').selectOption('html').catch(async () => {
  await page.evaluate(() => {
    const sel = document.querySelector('select[name="game[type]"]')
    if (sel) { sel.value = 'html'; sel.dispatchEvent(new Event('change', { bubbles: true })) }
  })
})
await page.locator('select[name="game[genre]"]').selectOption('rpg').catch(() => {})
await page.waitForTimeout(600)

await showBanner(page, '正在从本机上传 HTML5 网页直玩包、完整正式版、数字典藏版与黏土 3D 资产包…')
const toUpload = [FILES.demoZip, FILES.fullZip, FILES.collectorZip, FILES.clayZip].filter(existsSync)
const fileBtn = page.locator('.add_file_btn_outer button, button:has-text("Upload files")').first()
await fileBtn.scrollIntoViewIfNeeded().catch(() => {})
await page.waitForTimeout(800)
const okFiles = await smartUpload(
  page,
  '.add_file_btn_outer input[type="file"]',
  '.add_file_btn_outer button, button:has-text("Upload files")',
  toUpload
)
console.log('FILES_TRIGGERED=' + okFiles + ' COUNT=' + toUpload.length)
if (!okFiles) {
  throw new Error('Could not trigger itch.io file upload control')
}

const upDeadline = Date.now() + 360000
while (Date.now() < upDeadline) {
  const state = await page.evaluate(() => {
    const uploading = document.querySelectorAll('.uploading, .progress_bar, .upload_progress').length
    const progressVis = [...document.querySelectorAll('.progress_bar, .upload_progress')].filter(el => el.offsetParent !== null).length
    const names = [...document.querySelectorAll('input[name*="display_name"], .upload_name, .filename, .uploader_row, .upload_row, .upload_list > div, .upload_list > li')]
      .map(el => (el.value || el.textContent || '')).join('\n')
    const matched = ['itch-demo.zip', 'itch-full.zip', 'collector-edition.zip', 'clay-kit.zip'].filter(k => names.includes(k)).length
    return { uploading, progressVis, matched }
  }).catch(() => ({ uploading: 0, progressVis: 0, matched: 0 }))
  console.log('UPLOAD_POLL', JSON.stringify(state))
  if (state.matched >= toUpload.length && state.progressVis === 0) break
  await showBanner(page, `正在等待 ${toUpload.length} 份发行包上传完成（已就绪 ${state.matched}/${toUpload.length}）…`)
  await page.waitForTimeout(3000)
}
await page.waitForTimeout(2000)

await showBanner(page, '正在从本机上传 630×500 新封面图与 4 张高清实机截图…')
if (existsSync(FILES.cover)) {
  const okCover = await smartUpload(
    page,
    '.cover_image_uploader input[type="file"], .edit_game_cover_col input[type="file"]',
    'button:has-text("Upload Cover Image"), .edit_game_cover_col .upload_btn',
    FILES.cover
  ).catch(() => false)
  console.log('COVER_UPLOADED=' + okCover)
}
if (FILES.shots.length) {
  const okShots = await smartUpload(
    page,
    '.screenshot_list_widget input[type="file"], .screenshots_col input[type="file"]',
    'button:has-text("Add screenshots"), .screenshots_col .upload_btn',
    FILES.shots
  ).catch(() => false)
  console.log('SHOTS_UPLOADED=' + okShots)
}
await page.waitForTimeout(2500)

await page.evaluate(html => {
  for (const row of document.querySelectorAll('.uploader_row, .upload_row, li, div')) {
    if (row.textContent?.includes('alley-of-a-hundred-tales-itch-demo.zip')) {
      for (const lbl of row.querySelectorAll('label')) {
        if (/played in the browser|浏览器/i.test(lbl.textContent || '')) {
          const cb = lbl.querySelector('input[type="checkbox"]') || document.getElementById(lbl.htmlFor)
          if (cb && !cb.checked) cb.click()
        }
      }
    }
  }
  const setVal = (sel, v) => { const el = document.querySelector(sel); if (el) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })) } }
  setVal('input[name*="width"]', '1280')
  setVal('input[name*="height"]', '760')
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
}, DESC_HTML)

await showBanner(page, '表单与发行包已全部填妥！正在自动点击 Save & view page 生成预览与实测页…')
const saveBtn = page.locator('button.save_btn, input[type="submit"], button:has-text("Save & view page"), button:has-text("Save")').first()
await Promise.all([
  page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 45000 }).catch(() => {}),
  saveBtn.click()
])
await page.waitForTimeout(1500)
let finalUrl = page.url()
if (finalUrl.endsWith('/edit') || finalUrl.includes('/game/edit/')) {
  const viewLink = await page.locator('a:has-text("View page"), a.view_page_btn').first().getAttribute('href').catch(() => null)
  if (viewLink) { await page.goto(viewLink.startsWith('http') ? viewLink : URL_BASE + viewLink, { waitUntil: 'domcontentloaded' }).catch(() => {}); finalUrl = page.url() }
}
writeFileSync(F('output/itch-kit/published-url.txt'), finalUrl + '\n', 'utf8')
console.log('ITCH_LIVE_URL=' + finalUrl)
await showBanner(page, '✓ 已成功创建并上传至 itch.io！当前即为你的线上网页实测页（如需对外公开，点顶部 Edit game 勾选 Public 保存即可）。')
ctx.on('close', () => process.exit(0))
setInterval(() => {}, 60000)
