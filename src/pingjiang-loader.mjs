import { gunzipSync } from 'fflate'

function decodeGzipBase64(b64) {
  const binStr = atob(b64)
  const gzBytes = new Uint8Array(binStr.length)
  for (let i = 0; i < binStr.length; i++) gzBytes[i] = binStr.charCodeAt(i)
  const raw = gunzipSync(gzBytes)
  return raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)
}

function loadLocalBootScript(src = './pingjiang-north.js') {
  if (typeof window !== 'undefined' && window.__PINGJIANG_BOOT_DATA__) {
    return Promise.resolve(window.__PINGJIANG_BOOT_DATA__)
  }
  return new Promise((resolve, reject) => {
    const el = document.createElement('script')
    el.src = src
    el.onload = () => {
      if (window.__PINGJIANG_BOOT_DATA__) resolve(window.__PINGJIANG_BOOT_DATA__)
      else reject(new Error('Missing __PINGJIANG_BOOT_DATA__ in local fallback bundle'))
    }
    el.onerror = () => reject(new Error('Failed to load local Pingjiang asset script'))
    document.head.appendChild(el)
  })
}

export async function loadPingjiangAssets() {
  const isFileProtocol = typeof window !== 'undefined' && window.location?.protocol === 'file:'
  if (!isFileProtocol && typeof fetch === 'function') {
    try {
      const [glbRes, navRes, actRes] = await Promise.all([
        fetch('./assets/pingjiang.glb'),
        fetch('./assets/pingjiang-nav.json'),
        fetch('./assets/pingjiang-actors.json')
      ])
      if (glbRes.ok && navRes.ok && actRes.ok) {
        const [glbBuffer, nav, actors] = await Promise.all([
          glbRes.arrayBuffer(),
          navRes.json(),
          actRes.json()
        ])
        return { glbBuffer, nav, actors }
      }
    } catch {}
  }

  const boot = await loadLocalBootScript()
  return {
    glbBuffer: decodeGzipBase64(boot.glbGzipBase64),
    nav: boot.nav,
    actors: boot.actors
  }
}
