import { chromium } from 'playwright'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const isTour = process.argv.includes('--tour')
const dir = mkdtempSync(join(tmpdir(), 'tssz-app-'))
const q = (isTour ? '?tour=1&v=' : '?v=') + Date.now()
const url = new URL('../index.html', import.meta.url).href + q
const ctx = await chromium.launchPersistentContext(dir, {
  channel: 'chrome',
  headless: false,
  viewport: null,
  ignoreDefaultArgs: ['--enable-automation'],
  args: ['--test-type', '--no-first-run', '--no-default-browser-check', '--window-size=1420,890', `--app=${url}`]
})
const pg = ctx.pages()[0] || await ctx.newPage()
if (!pg.url().includes('index.html')) await pg.goto(url, { waitUntil: 'domcontentloaded' })
await pg.waitForFunction(() => Boolean(window.__TSSZ__), null, { timeout: 12000 })
await pg.bringToFront()
console.log('LIVE_WINDOW_READY', pg.url())
ctx.on('close', () => process.exit(0))
setInterval(() => {}, 60000)
