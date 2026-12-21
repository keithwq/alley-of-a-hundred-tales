import { createServer } from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname, join, normalize, resolve } from 'node:path'

const ROOT = resolve(process.cwd())
const PORT = Number(process.env.PORT || 8188)
const HOST = '127.0.0.1'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.pdf': 'application/pdf'
}

const REDIRECTS = {
  '/gallery': '/output/sz04-showcase/gallery.html',
  '/ost': '/output/collector/ost/ost-player.html',
  '/artbook': '/output/collector/alley-of-a-hundred-tales-artbook-bilingual.pdf',
  '/artbook-html': '/output/collector/artbook-preview.html'
}

const ROUTES = {
  '/': 'output/build/index.html',
  '/index.html': 'output/build/index.html',
  '/demo': 'output/build-demo/index.html'
}

function resolveFile(urlPath) {
  if (ROUTES[urlPath]) {
    const mapped = resolve(ROOT, ROUTES[urlPath])
    if (existsSync(mapped)) return mapped
  }
  if (urlPath.startsWith('/assets/')) {
    const buildAsset = resolve(ROOT, 'output/build', '.' + urlPath)
    if (existsSync(buildAsset)) return buildAsset
  }
  const safeRel = normalize(decodeURIComponent(urlPath)).replace(/^(\.\.(\/|\\|$))+/, '')
  const candidate = resolve(ROOT, '.' + (safeRel.startsWith('/') || safeRel.startsWith('\\') ? safeRel : '/' + safeRel))
  if (!candidate.startsWith(ROOT)) return null
  if (existsSync(candidate) && statSync(candidate).isDirectory()) {
    const idx = join(candidate, 'index.html')
    return existsSync(idx) ? idx : null
  }
  return existsSync(candidate) ? candidate : null
}

const server = createServer((req, res) => {
  const urlObj = new URL(req.url || '/', `http://${HOST}:${PORT}`)
  if (REDIRECTS[urlObj.pathname]) {
    res.writeHead(302, { Location: REDIRECTS[urlObj.pathname] })
    res.end()
    return
  }
  const filePath = resolveFile(urlObj.pathname)
  if (!filePath) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('404 Not Found: ' + urlObj.pathname)
    return
  }
  const stat = statSync(filePath)
  const mime = MIME[extname(filePath).toLowerCase()] || 'application/octet-stream'
  const range = req.headers.range
  if (range && stat.size > 0) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range)
    if (m) {
      const start = m[1] ? Number(m[1]) : 0
      const end = m[2] ? Math.min(stat.size - 1, Number(m[2])) : stat.size - 1
      if (start <= end && start < stat.size) {
        res.writeHead(206, {
          'Content-Type': mime,
          'Content-Range': `bytes ${start}-${end}/${stat.size}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': end - start + 1,
          'Cache-Control': 'no-cache'
        })
        createReadStream(filePath, { start, end }).pipe(res)
        return
      }
    }
  }
  res.writeHead(200, {
    'Content-Type': mime,
    'Content-Length': stat.size,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-cache'
  })
  createReadStream(filePath).pipe(res)
})

server.listen(PORT, HOST, () => {
  console.log(`Alley of a Hundred Tales local server ready at http://${HOST}:${PORT}/`)
})
