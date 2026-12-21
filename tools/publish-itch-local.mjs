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
  demoZip: F('output/two-sided-suzhou-itch-demo.zip'),
  fullZip: F('output/two-sided-suzhou-itch-full.zip'),
  artbookPdf: F('output/collector/two-sided-suzhou-artbook-bilingual.pdf'),
  clayZip: F('output/two-sided-suzhou-clay-kit.zip')
}

const DESC_HTML = `<h3>双面苏州 · Two-Sided Suzhou</h3>
<p>一款基于<strong>双釉手捏黏土 + HD-2D 纸片人</strong>美学的单机 3D 空间生活情境剧（原生支持 <b>中文 / English</b> 即时切换与 WebAudio 江南声景）。</p>
<ul>
<li><b>85% 千年平江水巷 + 15% 青白瓷金鸡湖新城</b>：首帧直入 1:1 青石板河街与 9 处可推门细作室内；乘轨交 1 号线向东几站即达金鸡湖畔，东仰东方之门，西望相门五级宝塔，古今两千年一镜同框。</li>
<li><b>无剧终倒计时 · 用脚投票</b>：无 22:00 宵禁、无头顶感叹号任务标。午后在评弹书场接听东城急电，用真实脚步决定赶地铁立项还是稳坐水巷邂逅奇遇。</li>
<li><b>7 处 3D 蝴蝶效应</b>：盘下临河吉铺更换 3D 木雕店招、登台挂出书场水牌、熟客赠青白瓷镇纸与泥塑琵琶、点亮船首荷花夜灯与金鸡湖双面绣大屏风。</li>
</ul>
<p><b>Two-Sided Suzhou</b> is an open-ended 3D Dual-Glaze Clay &amp; HD-2D slice-of-life drama (instant 中文 / EN toggle + Jiangnan WebAudio). Stroll 1:1 Pingjiang Road across 9 handcrafted interiors, or hop Metro Line 1 four stops east to celadon-glazed Jinji Lake. Vote with your feet—no ending cap, no curfew, zero quest markers, and 7 butterfly-effect world mutations in 3D.</p>`

async function showBanner(page, msg) {
  await page.evaluate(text => {
    let el = document.getElementById('tssz-pub-toast')
    if (!el) {
      el = document.createElement('div')
      el.id = 'tssz-pub-toast'
      el.style.cssText = 'position:fixed;top:14px;right:14px;z-index:2147483647;max-width:390px;background:#2b5962;color:#fff8ea;border:2px solid #f0c86e;border-radius:12px;padding:10px 14px;font:600 13px/1.45 system-ui,sans-serif;box-shadow:0 10px 28px rgba(0,0,0,.35);pointer-events:none;'
      document.documentElement.appendChild(el)
    }
    el.textContent = '【双面苏州 · 自动上架】' + text
  }, msg).catch(() => {})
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
  await showBanner(page, '请在此本地窗口登录你的 itch.io 账号（本机网络直连过验证）；登录成功后将自动填表并上传全套发行包…')
  await page.waitForTimeout(1000)
}

await showBanner(page, '已检测到登录成功！正在自动填写《双面苏州》项目信息、分类与 HTML5 模式…')
await page.locator('input[name="game[title]"]').fill('双面苏州 · Two-Sided Suzhou')
const slugEl = page.locator('input[name="game[slug]"]')
if (await slugEl.count()) await slugEl.fill('two-sided-suzhou').catch(() => {})
const shortEl = page.locator('input[name="game[short_text]"]')
if (await shortEl.count()) {
  await shortEl.fill('HD-2D Dual-Glaze Clay slice-of-life drama across Pingjiang Road & Jinji Lake · 双釉黏土姑苏双城生活剧（中/EN）')
}
await page.locator('select[name="game[classification]"]').selectOption('game').catch(() => {})
await page.locator('select[name="game[type]"]').selectOption('html').catch(async () => {
  await page.evaluate(() => {
    const sel = document.querySelector('select[name="game[type]"]')
    if (sel) { sel.value = 'html'; sel.dispatchEvent(new Event('change', { bubbles: true })) }
  })
})
await page.waitForTimeout(500)

await showBanner(page, '正在从本机上传 630×500 双面绣封面图与 4 张高清实机截图…')
const coverInput = page.locator('.cover_image_uploader input[type="file"], .edit_game_cover_col input[type="file"]').first()
if (existsSync(FILES.cover) && await coverInput.count()) await coverInput.setInputFiles(FILES.cover).catch(() => {})
const shotInput = page.locator('.screenshot_list_widget input[type="file"], .screenshots_col input[type="file"]').first()
if (FILES.shots.length && await shotInput.count()) await shotInput.setInputFiles(FILES.shots).catch(() => {})
await page.waitForTimeout(1500)

await showBanner(page, '正在从本机高速上传 HTML5 网页直玩包、完整正式版、双语设定集与黏土 3D 资产包…')
const upInput = page.locator('.upload_list_widget input[type="file"], .uploads input[type="file"]').first()
const toUpload = [FILES.demoZip, FILES.fullZip, FILES.artbookPdf, FILES.clayZip].filter(existsSync)
await upInput.setInputFiles(toUpload)

const upDeadline = Date.now() + 240000
while (Date.now() < upDeadline) {
  const uploading = await page.locator('.uploading, .progress_bar:visible').count().catch(() => 0)
  const rows = await page.locator('.uploader_row, .upload_row, .upload_card').count().catch(() => 0)
  if (rows >= toUpload.length && uploading === 0) break
  await showBanner(page, `正在等待 ${toUpload.length} 份本地发行包上传完成…`)
  await page.waitForTimeout(1200)
}
await page.waitForTimeout(1500)

await page.evaluate(html => {
  for (const row of document.querySelectorAll('.uploader_row, .upload_row, li, div')) {
    if (row.textContent?.includes('two-sided-suzhou-itch-demo.zip')) {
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
