import { chromium } from 'playwright'
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { renderCoverAndPart1 } from './artbook-part1.mjs'
import { renderPart2 } from './artbook-part2.mjs'

const outDir = 'output/collector'
mkdirSync(outDir, { recursive: true })

const ostManifest = JSON.parse(readFileSync('output/collector/ost/ost-manifest.json', 'utf8'))
const imgCache = new Map()
function imgUri(name) {
  if (!imgCache.has(name)) {
    const b64 = readFileSync(`output/sz04-showcase/${name}`).toString('base64')
    imgCache.set(name, `data:image/jpeg;base64,${b64}`)
  }
  return imgCache.get(name)
}

const CSS = `
:root {
  --bg: #fbf8f1;
  --primary: #1f3f47;
  --accent: #9c4a1d;
  --surface: #f2ece0;
  --border: #d6cab4;
  --text: #1f2933;
  --muted: #475569;
}
@page {
  size: A4;
  margin: 18mm 16mm 20mm;
  background: var(--bg);
  @bottom-left {
    content: "双面苏州古建与风物电子图册 · Two-Sided Suzhou Collector Artbook";
    font-family: "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
    font-size: 9.5pt;
    color: var(--muted);
  }
  @bottom-right {
    content: "Page " counter(page) " of " counter(pages);
    font-family: "Segoe UI", sans-serif;
    font-size: 9.5pt;
    color: var(--muted);
  }
}
@page :first {
  @bottom-left { content: none; }
  @bottom-right { content: none; }
}
*, *::before, *::after { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: transparent; }
body {
  font-family: "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  font-size: 11pt;
  line-height: 1.58;
  letter-spacing: normal;
  color: var(--text);
}
@media screen {
  html, body { background: var(--bg); }
  body { max-width: 860px; margin: 0 auto; padding: 28px 34px; }
}
main.document-flow { width: 100%; }
header.cover-toc { break-after: page; page-break-after: always; padding-top: 2px; }
.seal-row { display: flex; align-items: center; gap: 14px; margin-bottom: 12px; }
.kicker-zh { font-size: 10.5pt; font-weight: 700; color: var(--accent); }
.kicker-en { font-size: 9.5pt; font-weight: 600; color: var(--muted); }
h1 {
  font-family: "Georgia", "Songti SC", "STSong", "SimSun", serif;
  font-size: 23.5pt; font-weight: 700; line-height: 1.24; color: var(--primary); margin: 0 0 10px;
}
.h1-en { display: block; font-size: 14pt; font-weight: 600; color: var(--accent); margin-top: 4px; }
.lead-bi { font-size: 10.8pt; line-height: 1.55; margin: 0 0 12px; }
.en-inline { color: #334155; font-size: 10.5pt; }
.hero-plate { margin: 8px 0 12px; }
.hero-plate img { width: 78%; height: auto; margin: 0 auto; object-fit: contain; border-radius: 6px; border: 1px solid var(--border); display: block; }
.toc-block { border-top: 2px solid var(--primary); border-bottom: 1px solid var(--border); padding: 8px 0 6px; margin-top: 6px; }
.toc-heading { font-size: 11.5pt; font-weight: 700; color: var(--primary); margin-bottom: 5px; }
.toc-row { display: flex; align-items: baseline; gap: 8px; margin: 3.5px 0; font-size: 10.5pt; }
.toc-row a { color: var(--text); text-decoration: none; font-weight: 600; }
.toc-row .dots { flex: 1; border-bottom: 1px dotted #94a3b8; margin: 0 4px; }
.toc-row .pg { font-weight: 700; color: var(--primary); font-variant-numeric: tabular-nums; }
section { margin-bottom: 18px; break-inside: auto; }
h2 {
  font-family: "Georgia", "Songti SC", "STSong", "SimSun", serif;
  font-size: 16pt; font-weight: 700; color: var(--primary);
  margin: 16px 0 8px; padding-bottom: 5px; border-bottom: 2px solid var(--primary);
  break-after: avoid; page-break-after: avoid;
}
p { margin: 0 0 8px; }
.en-p { font-size: 10.5pt; line-height: 1.5; color: #334155; margin-bottom: 12px; }
code { font-family: Consolas, monospace; font-size: 10pt; background: var(--surface); padding: 1px 5px; border-radius: 3px; }
figure { margin: 12px 0 16px; break-inside: avoid; page-break-inside: avoid; }
figure img { width: 92%; height: auto; margin: 0 auto; object-fit: contain; border-radius: 6px; border: 1px solid var(--border); display: block; }
figcaption { font-size: 9.5pt; line-height: 1.45; color: var(--muted); margin-top: 6px; text-align: left; }
table { width: 100%; border-collapse: collapse; margin: 12px 0 16px; break-inside: auto; }
tr { break-inside: avoid; page-break-inside: avoid; }
th, td { padding: 8px 10px; font-size: 10pt; text-align: left; vertical-align: top; overflow-wrap: break-word; }
th { background: var(--primary); color: #ffffff; font-weight: 700; border-bottom: 2px solid var(--primary); }
td { border-bottom: 1px solid var(--border); }
tbody tr:nth-child(even) { background: var(--surface); }
th.num, td.num { text-align: right; font-variant-numeric: tabular-nums; }
.en-cell { font-size: 9.5pt; color: var(--muted); }
`

function buildHtml(pageNums) {
  return `<!DOCTYPE html><html lang="zh-Hans"><head><meta charset="utf-8"><title>双面苏州古建与风物电子图册 · Two-Sided Suzhou Artbook</title><style>${CSS}</style></head><body><main class="document-flow">${renderCoverAndPart1({ imgUri, pageNums })}${renderPart2({ imgUri, ostManifest })}</main></body></html>`
}

function extractPdfDestPages(pdfBuf) {
  const s = pdfBuf.toString('latin1')
  const pages = [...s.matchAll(/(\d+)\s+0\s+obj\b[\s\S]*?\/Type\s*\/Page\b/g)].map(m => m[1])
  const out = {}
  for (const m of s.matchAll(/\/(sec-\d)\s*\[\s*(\d+)\s+0\s+R/g)) {
    out[m[1]] = pages.indexOf(m[2]) + 1
  }
  return { totalPages: pages.length, pageNums: out }
}

const browser = await chromium.launch({ channel: existsSync(chromium.executablePath()) ? undefined : 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 794, height: 1123 } })
  await page.setContent(buildHtml({}), { waitUntil: 'load' })
  await page.emulateMedia({ media: 'print' })

  const qa = await page.evaluate(() => {
    const imgs = [...document.querySelectorAll('img')]
    const allLoaded = imgs.every(i => i.complete && i.naturalWidth === 1600 && i.naturalHeight === 960)
    const overflowX = document.documentElement.scrollWidth - document.documentElement.clientWidth
    const sizes = [...document.querySelectorAll('p,td,th,figcaption,a,.kicker-en')].map(el => parseFloat(getComputedStyle(el).fontSize))
    return { imgCount: imgs.length, allLoaded, overflowX, minPt: Number((Math.min(...sizes) * 0.75).toFixed(2)) }
  })
  assert.ok(qa.allLoaded && qa.imgCount === 6, 'Artbook 1600x960 high-res plates failed to load')
  assert.ok(qa.overflowX <= 2, `Horizontal overflow detected: ${qa.overflowX}px`)
  assert.ok(qa.minPt >= 9.4, `Typography floor violated: ${qa.minPt}pt`)

  const pass1 = extractPdfDestPages(await page.pdf({ format: 'A4', printBackground: false, preferCSSPageSize: true }))
  assert.equal(pass1.pageNums['sec-1'], 2, `Cover + TOC must fit cleanly on Page 1, got sec-1 on page ${pass1.pageNums['sec-1']}`)

  const finalHtml = buildHtml(pass1.pageNums)
  writeFileSync(`${outDir}/artbook-preview.html`, finalHtml)
  await page.setContent(finalHtml, { waitUntil: 'load' })
  const pdfBytes = await page.pdf({ format: 'A4', printBackground: true, preferCSSPageSize: true })
  const pass2 = extractPdfDestPages(pdfBytes)
  assert.deepEqual(pass2.pageNums, pass1.pageNums, 'Pass 2 TOC page numbers shifted')

  const pdfPath = `${outDir}/two-sided-suzhou-artbook-bilingual.pdf`
  writeFileSync(pdfPath, pdfBytes)
  const report = {
    pdfPath,
    bytes: pdfBytes.byteLength,
    sizeMB: Number((pdfBytes.byteLength / 1048576).toFixed(2)),
    pages: pass2.totalPages,
    sha256: createHash('sha256').update(pdfBytes).digest('hex'),
    tocVerifiedPages: pass2.pageNums,
    qa
  }
  writeFileSync(`${outDir}/artbook-report.json`, JSON.stringify(report, null, 2) + '\n')
  console.log('ARTBOOK_PDF_DONE', report)
} finally {
  await browser.close()
}
