import * as THREE from 'three'

export function makeScrollSilkTex() {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = 1536; c.height = 672
  const g = c.getContext('2d')

  const bg = g.createLinearGradient(0, 0, 1536, 0)
  bg.addColorStop(0, '#faf0d7')
  bg.addColorStop(0.52, '#f1e5ca')
  bg.addColorStop(1, '#d3eae5')
  g.fillStyle = bg
  g.fillRect(0, 0, 1536, 672)

  // Subtle woven xuan-silk texture lines
  g.strokeStyle = 'rgba(165, 132, 82, 0.08)'
  g.lineWidth = 1
  for (let y = 18; y < 654; y += 8) {
    g.beginPath(); g.moveTo(18, y); g.lineTo(1518, y); g.stroke()
  }

  // Brocade gold & rosewood double border
  g.strokeStyle = '#c99635'; g.lineWidth = 14
  g.strokeRect(20, 20, 1496, 632)
  g.strokeStyle = '#7e5224'; g.lineWidth = 4
  g.strokeRect(40, 40, 1456, 592)

  // Distant ancient pagoda silhouette on the west mist horizon
  g.fillStyle = 'rgba(92, 102, 110, 0.42)'
  for (let t = 0; t < 5; t++) {
    const w = 64 - t * 9, y = 248 - t * 28
    g.fillRect(142 - w * 0.5, y, w, 18)
    g.beginPath()
    g.moveTo(142 - w * 0.72, y + 4)
    g.quadraticCurveTo(142, y - 12, 142 + w * 0.72, y + 4)
    g.closePath(); g.fill()
  }

  // Left: Pingjiang stepped horse-head gables, whitewashed walls & red lanterns
  g.fillStyle = '#323941'
  g.beginPath(); g.moveTo(176, 308); g.lineTo(342, 204); g.lineTo(508, 308); g.closePath(); g.fill()
  g.fillRect(172, 256, 22, 54); g.fillRect(490, 256, 22, 54)
  g.fillStyle = '#fdfaf2'
  g.fillRect(206, 308, 272, 142)
  g.fillStyle = '#5c3b25'
  g.fillRect(304, 346, 78, 104)
  for (const lx of [268, 416]) {
    g.fillStyle = '#d63d2a'; g.beginPath(); g.arc(lx, 334, 21, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#ffea9f'; g.beginPath(); g.arc(lx, 334, 9, 0, Math.PI * 2); g.fill()
  }

  // Weeping willow branches over the canal
  g.strokeStyle = '#629354'; g.lineWidth = 5
  for (let w = 0; w < 8; w++) {
    g.beginPath()
    g.moveTo(518 + w * 19, 168)
    g.quadraticCurveTo(498 + w * 22, 294, 512 + w * 18, 402)
    g.stroke()
  }

  // 3-arch Jiangnan stone bridge & water arch reflection
  g.fillStyle = '#68706e'
  g.beginPath(); g.arc(642, 486, 168, Math.PI, 0, false); g.lineTo(810, 512); g.lineTo(474, 512); g.closePath(); g.fill()
  g.fillStyle = '#f2ead6'
  g.beginPath(); g.arc(642, 514, 102, Math.PI, 0, false); g.fill()
  g.strokeStyle = 'rgba(110, 118, 116, 0.36)'; g.lineWidth = 10
  g.beginPath(); g.arc(642, 520, 96, 0, Math.PI, false); g.stroke()

  // Lantern & Gate golden water-reflection shimmers
  for (const rx of [268, 416, 1120, 1256]) {
    g.fillStyle = 'rgba(232, 156, 52, 0.28)'
    g.fillRect(rx - 22, 536, 44, 12); g.fillRect(rx - 14, 558, 28, 9)
  }

  // Silk canal-to-lake waves in jade & 24k gold thread
  for (let i = 0; i < 6; i++) {
    g.strokeStyle = i % 2 === 0 ? '#3f928b' : '#d6a036'
    g.lineWidth = 6.8
    g.beginPath()
    g.moveTo(64, 526 + i * 18)
    g.bezierCurveTo(480, 496 + i * 18, 990, 554 + i * 18, 1472, 520 + i * 18)
    g.stroke()
  }

  // Right: Golden dusk halo & Celadon Gate of the Orient skyline
  g.fillStyle = 'rgba(240, 184, 74, 0.38)'
  g.beginPath(); g.arc(1188, 254, 148, 0, Math.PI * 2); g.fill()
  g.fillStyle = 'rgba(72, 148, 156, 0.38)'
  g.fillRect(980, 398, 92, 96); g.fillRect(1318, 376, 104, 118)

  g.strokeStyle = '#297b85'; g.lineWidth = 54; g.lineCap = 'round'
  g.beginPath()
  g.moveTo(1072, 492); g.lineTo(1110, 178); g.quadraticCurveTo(1188, 104, 1266, 178); g.lineTo(1304, 492)
  g.stroke()
  g.strokeStyle = '#eab342'; g.lineWidth = 15
  g.beginPath()
  g.moveTo(1084, 484); g.lineTo(1118, 186); g.quadraticCurveTo(1188, 122, 1258, 186); g.lineTo(1292, 484)
  g.stroke()

  // Cinnabar collector seals & high-clarity ink calligraphy title
  g.fillStyle = '#bc2d21'
  g.fillRect(68, 66, 66, 76)
  g.fillRect(1400, 68, 64, 64)
  g.fillStyle = '#fff7e4'
  g.font = 'bold 31px "STKaiti", "Kaiti", "Microsoft YaHei", serif'
  g.textAlign = 'center'
  g.fillText('织造', 101, 115)
  g.fillText('双面', 1432, 111)

  g.fillStyle = '#2c1a0e'
  g.font = 'bold 56px "STKaiti", "Kaiti", "Microsoft YaHei", serif'
  g.fillText('姑 苏 古 今 双 面 图', 768, 118)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

export function makeCircularSilkScreenTex() {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = 1024; c.height = 1024
  const g = c.getContext('2d')

  const rad = g.createRadialGradient(512, 430, 50, 512, 512, 498)
  rad.addColorStop(0, '#fffdf5')
  rad.addColorStop(0.58, '#f7ecd3')
  rad.addColorStop(1, '#cce5e1')
  g.fillStyle = rad
  g.fillRect(0, 0, 1024, 1024)

  g.strokeStyle = '#d8a237'; g.lineWidth = 22
  g.beginPath(); g.arc(512, 512, 478, 0, Math.PI * 2); g.stroke()
  g.strokeStyle = '#734626'; g.lineWidth = 6
  g.beginPath(); g.arc(512, 512, 452, 0, Math.PI * 2); g.stroke()

  // Warm sun-moon silk halo uniting ancient & modern Suzhou
  g.fillStyle = 'rgba(242, 182, 68, 0.38)'
  g.beginPath(); g.arc(512, 342, 162, 0, Math.PI * 2); g.fill()

  // Distant ancient pagoda silhouette on left horizon
  g.fillStyle = 'rgba(84, 96, 104, 0.45)'
  for (let t = 0; t < 5; t++) {
    const w = 52 - t * 7, y = 432 - t * 24
    g.fillRect(156 - w * 0.5, y, w, 15)
  }

  // Left: Pingjiang horse-head gables, red lanterns & stone bridge
  g.fillStyle = '#333a42'
  g.beginPath(); g.moveTo(148, 504); g.lineTo(288, 402); g.lineTo(426, 504); g.closePath(); g.fill()
  g.fillRect(146, 460, 18, 46); g.fillRect(410, 460, 18, 46)
  g.fillStyle = '#fdf9ef'; g.fillRect(178, 504, 212, 124)
  g.fillStyle = '#d63b27'; g.beginPath(); g.arc(402, 534, 23, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#ffeba6'; g.beginPath(); g.arc(402, 534, 9, 0, Math.PI * 2); g.fill()

  g.fillStyle = '#68706e'
  g.beginPath(); g.arc(388, 686, 150, Math.PI, 0, false); g.fill()
  g.fillStyle = '#f6edd8'
  g.beginPath(); g.arc(388, 690, 86, Math.PI, 0, false); g.fill()
  g.strokeStyle = 'rgba(104, 112, 110, 0.35)'; g.lineWidth = 9
  g.beginPath(); g.arc(388, 698, 82, 0, Math.PI, false); g.stroke()

  // Right: Celadon & gold-thread Gate of the Orient + water reflection shimmer
  g.strokeStyle = '#2c808a'; g.lineWidth = 54; g.lineCap = 'round'
  g.beginPath()
  g.moveTo(598, 676); g.lineTo(632, 330); g.quadraticCurveTo(708, 248, 784, 330); g.lineTo(818, 676)
  g.stroke()
  g.strokeStyle = '#eab23e'; g.lineWidth = 17
  g.beginPath()
  g.moveTo(608, 668); g.lineTo(640, 338); g.quadraticCurveTo(708, 268, 776, 338); g.lineTo(808, 668)
  g.stroke()
  for (const rx of [402, 622, 794]) {
    g.fillStyle = 'rgba(230, 158, 54, 0.30)'
    g.fillRect(rx - 24, 704, 48, 12); g.fillRect(rx - 15, 732, 30, 9)
  }

  for (let i = 0; i < 6; i++) {
    g.strokeStyle = i % 2 === 0 ? '#42958e' : '#da9f34'
    g.lineWidth = 8.5
    g.beginPath()
    g.moveTo(116, 718 + i * 31)
    g.bezierCurveTo(360, 686 + i * 31, 664, 750 + i * 31, 908, 712 + i * 31)
    g.stroke()
  }

  g.fillStyle = '#bc2e22'; g.fillRect(468, 122, 88, 88)
  g.fillStyle = '#fff8e5'
  g.font = 'bold 42px "STKaiti", "Kaiti", "Microsoft YaHei", serif'
  g.textAlign = 'center'
  g.fillText('双面', 512, 180)
  g.fillStyle = '#5c3b16'
  g.font = 'bold 26px "STKaiti", "Microsoft YaHei", serif'
  g.fillText('古 今 同 框 · SUZHOU', 512, 244)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

export function makeStelePlaqueTex() {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = 512; c.height = 768
  const g = c.getContext('2d')

  const bg = g.createLinearGradient(0, 0, 0, 768)
  bg.addColorStop(0, '#183b42')
  bg.addColorStop(0.5, '#214d56')
  bg.addColorStop(1, '#15343b')
  g.fillStyle = bg
  g.fillRect(0, 0, 512, 768)

  g.strokeStyle = '#f0c45c'; g.lineWidth = 14
  g.strokeRect(22, 22, 468, 724)
  g.strokeStyle = 'rgba(196, 236, 232, 0.55)'; g.lineWidth = 4
  g.strokeRect(40, 40, 432, 688)

  g.shadowColor = 'rgba(255, 206, 104, 0.45)'
  g.shadowBlur = 12
  g.fillStyle = '#ffe7aa'
  g.textAlign = 'center'
  g.font = 'bold 80px "STKaiti", "Kaiti", "Microsoft YaHei", serif'
  ;['古', '今', '双', '面', '夜'].forEach((ch, idx) => {
    g.fillText(ch, 256, 144 + idx * 104)
  })
  g.shadowBlur = 0
  g.fillStyle = '#d4f2ee'
  g.font = 'bold 31px "Segoe UI", system-ui, sans-serif'
  g.fillText('DUAL-GLAZE SUZHOU', 256, 688)

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}
