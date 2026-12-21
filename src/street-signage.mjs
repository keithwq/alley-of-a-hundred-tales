import * as THREE from 'three'
import { makePlaqueMesh, makeLantern } from './shop-interiors.mjs'

const SIGN_DEFS = [
  { id: 'loft', anchor: 'lm', ref: 'e5_court', zh: ['桂花小院', '枕水阁楼'], en: ['Osmanthus Loft', 'Waterside Home'], bg: '#38271e', fg: '#f0c66d', pos: lm => [1.08, lm.xyz[1] + 1.82, lm.xyz[2] + 0.06], yaw: -1.4258, lantern: 0xea9e34 },
  { id: 'panfried', anchor: 'sk', ref: 'shop_E6', zh: ['沈记生煎', '苏式早茶'], en: ['Shen Pan-Fried', 'Morning Tea'], bg: '#42261c', fg: '#efc05e', fwd: 0.64, dy: 1.82, lantern: 0xd9562b },
  { id: 'sweetsoup', anchor: 'sk', ref: 'shop_E2', zh: ['周氏糖水', '薄荷鸡头米'], en: ['Zhou Sweet Soup', 'Gorgon & Mint'], bg: '#244744', fg: '#e9f2dc', fwd: 0.64, dy: 1.82 },
  { id: 'teahouse', anchor: 'lm', ref: 'w5_tea', zh: ['清音书场', '临水评弹'], en: ['Pingtan Hall', 'Suzhou Ballad'], bg: '#5e1f19', fg: '#f2c86c', pos: lm => [lm.xyz[0] + 0.42, lm.xyz[1] + 1.92, lm.xyz[2] - 0.12], yaw: 1.7158 },
  { id: 'suzhoufan', anchor: 'sk', ref: 'shop_W2a', zh: ['清风扇庄', '苏绣木刻'], en: ['Fan Atelier', 'Silk & Woodcut'], bg: '#2e3840', fg: '#efd38e', fwd: 0.66, dy: 1.84 },
  { id: 'curio', anchor: 'sk', ref: 'shop_W3', zh: ['松影古玩', '旧籍印谱'], en: ['Pine Curios', 'Rare Folios'], bg: '#2b2520', fg: '#dfc17a', fwd: 0.66, dy: 1.84 },
  { id: 'waterway', anchor: 'lm', ref: 'qilin', zh: ['平江船埠', '摇橹水路'], en: ['Canal Boat Dock', 'Oar Ferry'], bg: '#23424d', fg: '#e5eef0', pos: lm => [lm.xyz[0] - 0.62, lm.xyz[1] + 0.92, lm.xyz[2] - 0.48], yaw: -0.35, post: true },
  { id: 'back_alley', anchor: 'sk', ref: 'shop_QL', zh: ['悬桥暗巷', '入夜亮灯'], en: ['Dusk Back-Alley', 'Night Lanterns'], bg: '#272026', fg: '#e8b35c', fwd: 0.58, dy: 1.76, lantern: 0xe28a2e },
  { id: 'metro_east', anchor: 'lm', ref: 'plaza', zh: ['轨交 1 号线', '往金鸡湖'], en: ['Metro Line 1', 'To Jinji Lake'], bg: '#245860', fg: '#e8fbf8', pos: lm => [lm.xyz[0] - 0.55, lm.xyz[1] + 1.56, lm.xyz[2] - 0.45], yaw: -0.22, post: true }
]

export function mountStreetSignage({ pjScene, ACTORS, pjPortalMeshes }) {
  const entries = []
  const postMat = new THREE.MeshStandardMaterial({ color: 0x4b382c, roughness: 0.85 })
  for (const def of SIGN_DEFS) {
    let x = 0, y = 0, z = 0, yaw = def.yaw || 0
    if (def.anchor === 'sk') {
      const sk = ACTORS.shopkeepers.find(a => a.id === def.ref)
      if (!sk) continue
      yaw = sk.facingYaw
      x = sk.x + Math.sin(yaw) * (def.fwd || 0.64)
      y = sk.y + (def.dy || 1.82)
      z = sk.z + Math.cos(yaw) * (def.fwd || 0.64)
    } else {
      const lm = ACTORS.landmarks.find(l => l.id === def.ref)
      if (!lm) continue
      ;[x, y, z] = def.pos(lm)
    }
    const plaque = makePlaqueMesh(def.zh[0], def.zh[1], def.bg, def.fg, { width: 1.34, height: 0.42 })
    plaque.position.set(x, y, z)
    plaque.rotation.y = yaw
    plaque.userData.portalId = def.id
    plaque.userData.noOcclude = true
    plaque.traverse(c => {
      c.userData.portalId = def.id
      c.userData.noOcclude = true
      if (c.isMesh) pjPortalMeshes.push(c)
    })
    pjScene.add(plaque)

    if (def.post) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 1.48, 8), postMat)
      post.position.set(x, y - 0.78, z)
      post.userData.noOcclude = true
      pjScene.add(post)
    }
    if (def.lantern) {
      const lan = makeLantern(def.lantern, 0xffe7a8, 0x9e3218, 0.72)
      lan.scale.setScalar(0.58)
      lan.position.set(x - Math.cos(yaw) * 0.78, y - 0.14, z + Math.sin(yaw) * 0.78)
      lan.traverse(c => { c.userData.noOcclude = true })
      pjScene.add(lan)
    }
    entries.push({ def, plaque })
  }

  function syncSignageLang(lang) {
    const isEn = lang === 'en'
    for (const { def, plaque } of entries) {
      const t = isEn ? def.en : def.zh
      plaque.userData.updatePlaque?.(t[0], t[1], def.bg, def.fg)
    }
  }

  return { entries, syncSignageLang }
}
