export const FAN_W = 560
export const FAN_H = 340
export const FAN_PIVOT = { x: 280, y: 380, rIn: 115, rOut: 342, maxTheta: 0.92 }
export const FAN_STAMP_BOX = { x: 368, y: 198, w: 46, h: 46 }

// 引导采样点：江南粉墙屋脊 + 拱桥轮廓 + 水波（全部落在扇面弧区内部）
export const FAN_GUIDE_POINTS = [
  // 左岸粉墙黛瓦屋脊
  { x: 136, y: 196 }, { x: 150, y: 184 }, { x: 166, y: 173 }, { x: 182, y: 184 },
  { x: 196, y: 196 }, { x: 152, y: 210 }, { x: 184, y: 210 },
  // 中心拱桥弧线与桥身
  { x: 204, y: 204 }, { x: 222, y: 186 }, { x: 242, y: 170 }, { x: 262, y: 158 },
  { x: 282, y: 154 }, { x: 302, y: 158 }, { x: 322, y: 170 }, { x: 342, y: 186 },
  { x: 358, y: 204 },
  // 桥洞与河面水波
  { x: 254, y: 204 }, { x: 282, y: 192 }, { x: 310, y: 204 },
  { x: 214, y: 224 }, { x: 252, y: 228 }, { x: 292, y: 226 }, { x: 332, y: 224 },
  // 远山与柳枝点景
  { x: 230, y: 132 }, { x: 282, y: 120 }, { x: 334, y: 130 }
]

export const FAN_BLOOM_TARGETS = [
  { id: 'b1', x: 162, y: 154, color: '#e6a82e', label: '金桂' },
  { id: 'b2', x: 196, y: 112, color: '#e6a82e', label: '金桂' },
  { id: 'b3', x: 356, y: 108, color: '#3f8f82', label: '石青' },
  { id: 'b4', x: 404, y: 146, color: '#de6b78', label: '荷韵' },
  { id: 'b5', x: 282, y: 92, color: '#de6b78', label: '荷韵' }
]

const VALID_HEX = /^#[0-9a-fA-F]{6}$/

function isPointFiniteInCanvas(x, y) {
  return Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x <= FAN_W && y >= 0 && y <= FAN_H
}

function downsampleStroke(pts, maxPts = 28) {
  if (pts.length <= maxPts) return pts
  const out = [pts[0]]
  const step = (pts.length - 1) / (maxPts - 1)
  for (let i = 1; i < maxPts - 1; i++) {
    out.push(pts[Math.round(i * step)])
  }
  out.push(pts[pts.length - 1])
  return out
}

export function evaluateFanWork({ strokes = [], blooms = [], stamped = false } = {}) {
  const flat = []
  for (const s of strokes) {
    if (!Array.isArray(s)) continue
    for (const pt of s) {
      if (Array.isArray(pt) && pt.length >= 2) flat.push({ x: pt[0], y: pt[1] })
      else if (pt && typeof pt.x === 'number' && typeof pt.y === 'number') flat.push(pt)
    }
  }
  let hits = 0
  for (const gp of FAN_GUIDE_POINTS) {
    for (const pt of flat) {
      if (Math.hypot(pt.x - gp.x, pt.y - gp.y) <= 30) {
        hits++
        break
      }
    }
  }
  const coverage = FAN_GUIDE_POINTS.length ? hits / FAN_GUIDE_POINTS.length : 0
  const strokePts = Math.min(1, coverage / 0.72) * 52
  const bloomPts = (Math.min(5, Array.isArray(blooms) ? blooms.length : 0) / 5) * 33
  const stampPts = stamped ? 15 : 0
  const score = Math.min(100, Math.round(strokePts + bloomPts + stampPts))
  const tier = score >= 82 ? 'perfect' : score >= 52 ? 'great' : 'good'
  return { score, coverage: Number(coverage.toFixed(3)), tier }
}

export function serializeFanArt(artData) {
  const rawStrokes = Array.isArray(artData?.strokes) ? artData.strokes.slice(0, 60) : []
  const strokes = []
  for (const s of rawStrokes) {
    if (!Array.isArray(s) || s.length === 0) continue
    const clean = []
    for (const pt of downsampleStroke(s, 26)) {
      const px = Array.isArray(pt) ? pt[0] : pt?.x
      const py = Array.isArray(pt) ? pt[1] : pt?.y
      if (!isPointFiniteInCanvas(px, py)) continue
      clean.push([Math.round(px), Math.round(py)])
    }
    if (clean.length > 0) strokes.push(clean)
  }
  const rawBlooms = Array.isArray(artData?.blooms) ? artData.blooms.slice(0, 32) : []
  const blooms = []
  for (const b of rawBlooms) {
    if (!b || !isPointFiniteInCanvas(b.x, b.y)) continue
    const c = typeof b.c === 'string' && VALID_HEX.test(b.c) ? b.c : '#e6a82e'
    blooms.push({ x: Math.round(b.x), y: Math.round(b.y), c })
  }
  return JSON.stringify({ v: 1, strokes, blooms, stamped: Boolean(artData?.stamped) })
}

export function deserializeFanArt(text) {
  if (typeof text !== 'string' || !text.trim()) return null
  try {
    const raw = JSON.parse(text)
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) || raw.v !== 1) return null
    if (!Array.isArray(raw.strokes) || raw.strokes.length > 80) return null
    if (!Array.isArray(raw.blooms) || raw.blooms.length > 40) return null
    if (typeof raw.stamped !== 'boolean') return null

    const strokes = []
    for (const s of raw.strokes) {
      if (!Array.isArray(s) || s.length > 100) return null
      const pts = []
      for (const pt of s) {
        if (!Array.isArray(pt) || pt.length !== 2 || !isPointFiniteInCanvas(pt[0], pt[1])) return null
        pts.push([Math.round(pt[0]), Math.round(pt[1])])
      }
      if (pts.length > 0) strokes.push(pts)
    }

    const blooms = []
    for (const b of raw.blooms) {
      if (!b || typeof b !== 'object' || !isPointFiniteInCanvas(b.x, b.y)) return null
      if (typeof b.c !== 'string' || !VALID_HEX.test(b.c)) return null
      blooms.push({ x: Math.round(b.x), y: Math.round(b.y), c: b.c })
    }

    return { v: 1, strokes, blooms, stamped: raw.stamped }
  } catch {
    return null
  }
}

export function defaultFallbackFanArt() {
  return {
    v: 1,
    strokes: [
      [[136, 196], [150, 184], [166, 173], [182, 184], [196, 196]],
      [[204, 204], [228, 180], [260, 159], [282, 154], [306, 159], [336, 180], [358, 204]],
      [[214, 224], [252, 228], [292, 226], [332, 224]],
      [[230, 132], [282, 120], [334, 130]]
    ],
    blooms: FAN_BLOOM_TARGETS.map(b => ({ x: b.x, y: b.y, c: b.color })),
    stamped: true
  }
}

function traceFanSectorPath(ctx) {
  const { x: cx, y: cy, rIn, rOut, maxTheta } = FAN_PIVOT
  const a0 = -Math.PI / 2 - maxTheta
  const a1 = -Math.PI / 2 + maxTheta
  ctx.beginPath()
  ctx.arc(cx, cy, rOut, a0, a1, false)
  ctx.arc(cx, cy, rIn, a1, a0, true)
  ctx.closePath()
}

export function renderFanCanvas(canvas, artData, opts = {}) {
  if (!canvas) return
  canvas.width = FAN_W
  canvas.height = FAN_H
  const ctx = canvas.getContext('2d')
  const data = artData || defaultFallbackFanArt()

  ctx.clearRect(0, 0, FAN_W, FAN_H)
  ctx.fillStyle = '#efe3c6'
  ctx.fillRect(0, 0, FAN_W, FAN_H)

  // 扇骨阴影
  ctx.save()
  ctx.strokeStyle = 'rgba(116, 74, 42, 0.42)'
  ctx.lineWidth = 4
  for (let i = 0; i <= 8; i++) {
    const t = i / 8
    const ang = -Math.PI / 2 + (t - 0.5) * 2 * FAN_PIVOT.maxTheta
    ctx.beginPath()
    ctx.moveTo(FAN_PIVOT.x + Math.cos(ang) * 40, FAN_PIVOT.y + Math.sin(ang) * 40)
    ctx.lineTo(FAN_PIVOT.x + Math.cos(ang) * (FAN_PIVOT.rIn + 12), FAN_PIVOT.y + Math.sin(ang) * (FAN_PIVOT.rIn + 12))
    ctx.stroke()
  }
  ctx.restore()

  // 裁剪在扇面宣纸区内绘制
  ctx.save()
  traceFanSectorPath(ctx)
  const paper = ctx.createRadialGradient(FAN_PIVOT.x, FAN_PIVOT.y - 40, 90, FAN_PIVOT.x, FAN_PIVOT.y - 40, 350)
  paper.addColorStop(0, '#fcf7e8')
  paper.addColorStop(1, '#f3e7ca')
  ctx.fillStyle = paper
  ctx.fill()
  ctx.clip()

  // 宣纸折痕暗纹
  ctx.strokeStyle = 'rgba(155, 118, 74, 0.14)'
  ctx.lineWidth = 1.5
  for (let i = 1; i < 14; i++) {
    const t = i / 14
    const ang = -Math.PI / 2 + (t - 0.5) * 2 * FAN_PIVOT.maxTheta
    ctx.beginPath()
    ctx.moveTo(FAN_PIVOT.x + Math.cos(ang) * FAN_PIVOT.rIn, FAN_PIVOT.y + Math.sin(ang) * FAN_PIVOT.rIn)
    ctx.lineTo(FAN_PIVOT.x + Math.cos(ang) * FAN_PIVOT.rOut, FAN_PIVOT.y + Math.sin(ang) * FAN_PIVOT.rOut)
    ctx.stroke()
  }

  // 淡墨引导线（仅在交互绘制阶段开启 showGuide）
  if (opts.showGuide) {
    ctx.save()
    ctx.strokeStyle = 'rgba(72, 62, 54, 0.24)'
    ctx.lineWidth = 3
    ctx.setLineDash([6, 6])
    ctx.beginPath()
    ctx.moveTo(136, 196); ctx.lineTo(166, 173); ctx.lineTo(196, 196)
    ctx.moveTo(204, 204); ctx.quadraticCurveTo(282, 116, 358, 204)
    ctx.moveTo(214, 224); ctx.quadraticCurveTo(282, 232, 332, 224)
    ctx.moveTo(230, 132); ctx.quadraticCurveTo(282, 112, 334, 130)
    ctx.stroke()
    ctx.restore()
  }

  // 水彩桂荷晕染点彩
  for (const b of data.blooms || []) {
    const grad = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, 22)
    grad.addColorStop(0, b.c + 'dd')
    grad.addColorStop(0.55, b.c + '77')
    grad.addColorStop(1, b.c + '00')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(b.x, b.y, 22, 0, Math.PI * 2)
    ctx.fill()
  }

  // 玩家水墨笔迹
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const stroke of data.strokes || []) {
    if (!stroke.length) continue
    ctx.strokeStyle = '#2d2825'
    ctx.lineWidth = 4.2
    ctx.beginPath()
    ctx.moveTo(stroke[0][0], stroke[0][1])
    for (let i = 1; i < stroke.length; i++) {
      ctx.lineTo(stroke[i][0], stroke[i][1])
    }
    if (stroke.length === 1) ctx.lineTo(stroke[0][0] + 0.5, stroke[0][1] + 0.5)
    ctx.stroke()
  }

  // 星标提示点（步骤 2 开启）
  if (opts.showBloomHints) {
    for (const t of FAN_BLOOM_TARGETS) {
      ctx.save()
      ctx.strokeStyle = t.color
      ctx.fillStyle = 'rgba(255,250,234,0.86)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(t.x, t.y, 11, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = t.color
      ctx.font = 'bold 12px "Microsoft YaHei", sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('✦', t.x, t.y + 1)
      ctx.restore()
    }
  }

  // 印章框引导（步骤 3 且尚未盖印时）
  if (opts.showStampHint && !data.stamped) {
    ctx.save()
    ctx.strokeStyle = '#c8422e'
    ctx.lineWidth = 2
    ctx.setLineDash([4, 3])
    ctx.strokeRect(FAN_STAMP_BOX.x, FAN_STAMP_BOX.y, FAN_STAMP_BOX.w, FAN_STAMP_BOX.h)
    ctx.fillStyle = '#c8422e'
    ctx.font = 'bold 11px "STKaiti", serif'
    ctx.textAlign = 'center'
    ctx.fillText('点此落印', FAN_STAMP_BOX.x + FAN_STAMP_BOX.w / 2, FAN_STAMP_BOX.y + FAN_STAMP_BOX.h + 13)
    ctx.restore()
  }

  // 「姑苏十八」朱砂黏土印章
  if (data.stamped) {
    const { x, y, w, h } = FAN_STAMP_BOX
    ctx.save()
    ctx.fillStyle = '#c63f2c'
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, 7)
    ctx.fill()
    ctx.strokeStyle = '#fff3df'
    ctx.lineWidth = 1.6
    ctx.strokeRect(x + 3, y + 3, w - 6, h - 6)
    ctx.fillStyle = '#fff7e8'
    ctx.font = 'bold 15px "STKaiti", "Kaiti", serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('姑苏', x + w / 2, y + 15)
    ctx.fillText('十八', x + w / 2, y + 32)
    ctx.restore()
  }

  ctx.restore()

  // 描金扇沿
  ctx.save()
  traceFanSectorPath(ctx)
  ctx.strokeStyle = '#c9933c'
  ctx.lineWidth = 3.5
  ctx.stroke()
  ctx.restore()
}

function drawKeeperPortrait(canvas, img) {
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#f3e7ce'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  if (img && img.naturalWidth > 0) {
    const colW = img.naturalWidth / 5
    const h = img.naturalHeight
    ctx.drawImage(img, 0, 0, colW, h * 0.72, 4, 4, canvas.width - 8, canvas.height - 8)
  } else {
    ctx.fillStyle = '#5a3d2d'
    ctx.beginPath()
    ctx.arc(canvas.width / 2, canvas.height / 2, 26, 0, Math.PI * 2)
    ctx.fill()
  }
}

export function openFanStoryDialog(hostEl, {
  lifeState,
  shopkeeperImg,
  preview,
  hasSavedFan,
  onStartGame,
  onInspectFan,
  onClose
} = {}) {
  let closed = false
  let act = hasSavedFan ? 'revisit' : 0
  let branchReply = ''

  const hasArt = (lifeState?.art || 0) > 0
  const hasFriends = (lifeState?.friends || 0) > 0
  const easterEgg = hasArt || hasFriends
    ? '看你指节上还带着微墨，定是刚印过画，笔底正带姑苏的温润气。'
    : '你背着空画夹走了这么久，其实一直惦记着重拾画笔吧？'

  const branches = [
    {
      id: 'ahe',
      label: '“阿禾最近还好吗？”',
      reply: '“她前几日还来添过松烟墨，嘴上说着‘某人当年没回信’，眼睛倒一直往平江北口望呢。这扇你画好，她准一眼认得出。”'
    },
    {
      id: 'craft',
      label: '“这柄竹骨折扇有什么讲究？”',
      reply: '“老玉竹骨配熟宣扇面，最讲究三步：先用淡墨勾出小桥粉墙的筋骨，再点染金桂与荷色，最后在右角押一方朱砂小印。”'
    },
    {
      id: 'restart',
      label: '“我想重新认真画一幅。”',
      reply: '“好一句‘重新认真画’！十八岁最不缺的就是再起一笔的胆气。案上笔墨颜料都研好了，放手去画吧！”'
    }
  ]

  function render() {
    if (closed) return
    const practice = Boolean(preview && !preview.ok && preview.practice)
    const hardBlocked = Boolean(preview && !preview.ok && !preview.practice)
    const chipsHtml = practice
      ? `<span class="shop-chip warn">${preview.why}（免费自由练习）</span>`
      : hardBlocked
        ? `<span class="shop-chip warn">${preview.why}</span>`
        : `<span class="shop-chip">耗时 45 分</span><span class="shop-chip">精力 -12</span><span class="shop-chip">润笔费 +8~20 币</span>` +
          (preview?.art ? '<span class="shop-chip accent">画艺 +1</span>' : '') +
          (preview?.friends ? '<span class="shop-chip accent">阿禾好感 +1 · 纪念折扇</span>' : '')

    let bodyHtml = ''
    let actionsHtml = ''

    if (act === 'revisit') {
      bodyHtml = `
        <p class="fan-speech">“你亲手绘的那柄苏扇就陈列在东侧木座上，连风吹过扇面都带着桂花香。”</p>
        <div class="shop-chips">${chipsHtml}</div>
      `
      actionsHtml = `
        <button type="button" class="shop-secondary" id="fan-inspect">细赏旧作</button>
        ${hardBlocked ? '' : `<button type="button" class="shop-primary" id="fan-go">${practice ? '自由练习画扇' : '再次提笔画扇'}</button>`}
      `
    } else if (act === 0) {
      bodyHtml = `
        <p class="fan-speech">“十八岁背着画夹走进平江路，我一眼就认得。半年前阿禾托我留下一柄空白竹骨折扇，说等一个肯落笔的人。”</p>
        <p class="fan-speech sub">${easterEgg}</p>
        <div class="fan-choices">
          ${branches.map(b => `<button type="button" class="fan-choice-btn" data-branch="${b.id}">${b.label}</button>`).join('')}
        </div>
      `
      actionsHtml = `<button type="button" class="shop-secondary" id="fan-later">暂辞</button>`
    } else {
      bodyHtml = `
        <p class="fan-speech">${branchReply}</p>
        <div class="shop-chips">${chipsHtml}</div>
      `
      actionsHtml = `
        <button type="button" class="shop-secondary" id="fan-back-branch">换个话题</button>
        ${hardBlocked ? '' : `<button type="button" class="shop-primary" id="fan-go">${practice ? '自由练习画扇' : '提笔绘扇'}</button>`}
      `
    }

    hostEl.innerHTML = `
      <div class="shop-card fan-dialog" role="dialog" aria-label="苏扇非遗手作铺对话">
        <div class="fan-dialog-head">
          <canvas class="fan-portrait" width="84" height="84" aria-hidden="true"></canvas>
          <div>
            <h3>苏扇老掌柜 · 十八岁的空白折扇</h3>
            <small>苏扇非遗手作铺 · 平江路西排</small>
          </div>
          <button type="button" class="shop-close-sm" id="fan-close" aria-label="关闭">×</button>
        </div>
        <div class="fan-dialog-body">${bodyHtml}</div>
        <div class="fan-dialog-foot">${actionsHtml}</div>
      </div>
    `
    drawKeeperPortrait(hostEl.querySelector('.fan-portrait'), shopkeeperImg)

    hostEl.querySelector('#fan-close')?.addEventListener('click', () => { close(); onClose?.() })
    hostEl.querySelector('#fan-later')?.addEventListener('click', () => { close(); onClose?.() })
    hostEl.querySelector('#fan-back-branch')?.addEventListener('click', () => { act = 0; render() })
    hostEl.querySelectorAll('[data-branch]').forEach(btn => {
      btn.addEventListener('click', () => {
        const b = branches.find(x => x.id === btn.dataset.branch)
        if (!b) return
        branchReply = b.reply
        act = 1
        render()
      })
    })
    hostEl.querySelector('#fan-inspect')?.addEventListener('click', () => {
      close()
      onInspectFan?.()
    })
    hostEl.querySelector('#fan-go')?.addEventListener('click', () => {
      close()
      onStartGame?.({ practice })
    })
  }

  function close() {
    if (closed) return
    closed = true
    hostEl.innerHTML = ''
  }

  function handleKey() {
    return false
  }

  render()
  return { close, handleKey }
}

export function openFanPaintMinigame(hostEl, { practice = false, onComplete, onCancel } = {}) {
  let closed = false
  let step = 1 // 1: 勾桥, 2: 点染, 3: 盖印
  let brushColor = '#e6a82e'
  const strokes = []
  const blooms = []
  let stamped = false
  let drawingStroke = null
  let activePid = null

  hostEl.innerHTML = `
    <div class="shop-card fan-paint-card" role="dialog" aria-label="苏扇画扇描金小游戏">
      <div class="fan-paint-head">
        <div>
          <h3>苏扇画扇描金${practice ? ' · 自由练习' : ''}</h3>
          <div class="fan-steps" id="fp-steps">
            <span class="now" data-step="1">① 水墨勾桥</span>
            <span data-step="2">② 点染桂荷</span>
            <span data-step="3">③ 落款盖印</span>
          </div>
        </div>
        <button type="button" class="shop-close-sm" id="fp-cancel">收笔</button>
      </div>
      <p class="fan-step-tip" id="fp-tip"></p>
      <div class="fan-paint-wrap">
        <canvas class="fan-canvas" id="fp-canvas" width="${FAN_W}" height="${FAN_H}"></canvas>
      </div>
      <div class="fan-tools" id="fp-tools"></div>
      <div class="fan-paint-foot">
        <button type="button" class="shop-secondary" id="fp-clear">重绘本步</button>
        <div class="fan-foot-right">
          <button type="button" class="shop-secondary" id="fp-next"></button>
          <button type="button" class="shop-primary" id="fp-finish" hidden>成扇落架</button>
        </div>
      </div>
    </div>
  `

  const canvas = hostEl.querySelector('#fp-canvas')
  const tipEl = hostEl.querySelector('#fp-tip')
  const toolsEl = hostEl.querySelector('#fp-tools')
  const stepsEl = hostEl.querySelector('#fp-steps')
  const nextBtn = hostEl.querySelector('#fp-next')
  const finishBtn = hostEl.querySelector('#fp-finish')
  const clearBtn = hostEl.querySelector('#fp-clear')
  const cancelBtn = hostEl.querySelector('#fp-cancel')

  function canvasCoords(e) {
    const r = canvas.getBoundingClientRect()
    const x = ((e.clientX - r.left) / Math.max(1, r.width)) * FAN_W
    const y = ((e.clientY - r.top) / Math.max(1, r.height)) * FAN_H
    return [Math.max(0, Math.min(FAN_W, x)), Math.max(0, Math.min(FAN_H, y))]
  }

  function redraw() {
    renderFanCanvas(
      canvas,
      { strokes, blooms, stamped },
      {
        showGuide: step === 1,
        showBloomHints: step === 2,
        showStampHint: step === 3
      }
    )
  }

  function syncUI() {
    stepsEl.querySelectorAll('span').forEach(el => {
      const s = Number(el.dataset.step)
      el.className = s < step ? 'done' : s === step ? 'now' : ''
    })
    if (step === 1) {
      tipEl.textContent = '按住拖动沿淡墨虚线勾勒小桥与粉墙檐角（鼠标或单指皆可）'
      toolsEl.innerHTML = `<span class="fan-tool-note">已绘 ${strokes.length} 笔 · 勾画完成后点击「下一步」</span>`
      nextBtn.hidden = false
      nextBtn.textContent = '下一步：点染桂荷'
      finishBtn.hidden = true
    } else if (step === 2) {
      tipEl.textContent = '挑选颜料色，点击扇面星标位置点染金桂与荷色晕彩'
      const swatches = [
        ['#e6a82e', '金桂黄'],
        ['#3f8f82', '石青绿'],
        ['#de6b78', '荷花红']
      ]
      toolsEl.innerHTML = swatches.map(([c, label]) =>
        `<button type="button" class="fan-swatch ${brushColor === c ? 'active' : ''}" data-col="${c}"><i style="background:${c}"></i>${label}</button>`
      ).join('') + `<span class="fan-tool-note">已点染 ${blooms.length}/5 处</span>`
      toolsEl.querySelectorAll('[data-col]').forEach(b => {
        b.addEventListener('click', () => {
          brushColor = b.dataset.col
          syncUI()
        })
      })
      nextBtn.hidden = false
      nextBtn.textContent = '下一步：落款盖印'
      finishBtn.hidden = true
    } else {
      tipEl.textContent = stamped
        ? '朱砂小印落款已成！点击「成扇落架」把这柄苏扇请上展架'
        : '点击扇面右下朱砂虚线框（或下方按钮），盖下「姑苏十八」印章'
      toolsEl.innerHTML = `<button type="button" class="fan-stamp-btn ${stamped ? 'done' : ''}" id="fp-stamp">${stamped ? '已盖「姑苏十八」印' : '盖「姑苏十八」朱砂印'}</button>`
      toolsEl.querySelector('#fp-stamp')?.addEventListener('click', () => {
        stamped = true
        redraw()
        syncUI()
      })
      nextBtn.hidden = true
      finishBtn.hidden = false
      finishBtn.disabled = !stamped
    }
    redraw()
  }

  canvas.addEventListener('pointerdown', e => {
    if (closed) return
    e.preventDefault()
    const [x, y] = canvasCoords(e)
    if (step === 1) {
      activePid = e.pointerId
      try { canvas.setPointerCapture(e.pointerId) } catch {}
      drawingStroke = [[x, y]]
      strokes.push(drawingStroke)
      redraw()
    } else if (step === 2) {
      let bx = x
      let by = y
      for (const t of FAN_BLOOM_TARGETS) {
        if (Math.hypot(x - t.x, y - t.y) <= 24) {
          bx = t.x; by = t.y
          break
        }
      }
      blooms.push({ x: bx, y: by, c: brushColor })
      syncUI()
    } else if (step === 3) {
      stamped = true
      syncUI()
    }
  })

  canvas.addEventListener('pointermove', e => {
    if (closed || step !== 1 || !drawingStroke || e.pointerId !== activePid) return
    const [x, y] = canvasCoords(e)
    const last = drawingStroke[drawingStroke.length - 1]
    if (!last || Math.hypot(x - last[0], y - last[1]) >= 4) {
      drawingStroke.push([x, y])
      redraw()
    }
  })

  const endStroke = e => {
    if (activePid !== null && e.pointerId === activePid) {
      try { canvas.releasePointerCapture(activePid) } catch {}
      activePid = null
      drawingStroke = null
      syncUI()
    }
  }
  canvas.addEventListener('pointerup', endStroke)
  canvas.addEventListener('pointercancel', endStroke)

  clearBtn.addEventListener('click', () => {
    if (step === 1) strokes.length = 0
    else if (step === 2) blooms.length = 0
    else stamped = false
    syncUI()
  })

  nextBtn.addEventListener('click', () => {
    if (step < 3) {
      step++
      syncUI()
    }
  })

  finishBtn.addEventListener('click', () => {
    if (!stamped || closed) return
    const artData = JSON.parse(serializeFanArt({ strokes, blooms, stamped }))
    const res = evaluateFanWork(artData)
    const cleanCanvas = document.createElement('canvas')
    renderFanCanvas(cleanCanvas, artData, { showGuide: false, showBloomHints: false, showStampHint: false })
    close()
    onComplete?.({
      tier: res.tier,
      score: res.score,
      coverage: res.coverage,
      artData,
      canvas: cleanCanvas
    })
  })

  cancelBtn.addEventListener('click', () => {
    close()
    onCancel?.()
  })

  function close() {
    if (closed) return
    closed = true
    hostEl.innerHTML = ''
  }

  function handleKey() {
    return false
  }

  syncUI()
  return { close, handleKey, getGuidePoints: () => FAN_GUIDE_POINTS }
}

export function openFanInspectModal(hostEl, { artData, onClose } = {}) {
  let closed = false
  hostEl.innerHTML = `
    <div class="shop-card fan-inspect-card" role="dialog" aria-label="细赏平江绘扇">
      <div class="fan-dialog-head">
        <div>
          <h3>案头陈列 · 平江绘扇</h3>
          <small>${artData ? '你亲手绘制并落款陈列的作品' : '姑苏小桥桂花扇（店藏雅品）'}</small>
        </div>
        <button type="button" class="shop-close-sm" id="fi-close">×</button>
      </div>
      <div class="fan-paint-wrap">
        <canvas class="fan-canvas" id="fi-canvas" width="${FAN_W}" height="${FAN_H}"></canvas>
      </div>
      <div class="fan-dialog-foot">
        <button type="button" class="shop-primary" id="fi-ok">收起赏看</button>
      </div>
    </div>
  `
  renderFanCanvas(hostEl.querySelector('#fi-canvas'), artData, {
    showGuide: false,
    showBloomHints: false,
    showStampHint: false
  })
  const dismiss = () => {
    if (closed) return
    closed = true
    hostEl.innerHTML = ''
    onClose?.()
  }
  hostEl.querySelector('#fi-close')?.addEventListener('click', dismiss)
  hostEl.querySelector('#fi-ok')?.addEventListener('click', dismiss)
  return {
    close: () => {
      if (closed) return
      closed = true
      hostEl.innerHTML = ''
    },
    handleKey: () => false
  }
}
