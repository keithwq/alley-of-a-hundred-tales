const BEATS = [
  {
    stage: '① 淋水焖煎',
    prompt: '指针落入金绿火候区时点击「淋水盖锅」',
    btn: '淋水盖锅',
    center: 0.45,
    half: 0.16,
    speed: 0.85,
    visual: { lidClosed: true, brownness: 0.22, steamBoost: 1.25, garnish: false }
  },
  {
    stage: '② 听声控火 (1/3)',
    prompt: '锅底滋滋作响，趁声响落入甜区转锅控火',
    btn: '转锅控火 (1/3)',
    center: 0.62,
    half: 0.14,
    speed: 1.05,
    visual: { lidClosed: true, brownness: 0.48, steamBoost: 1.55, garnish: false }
  },
  {
    stage: '② 听声控火 (2/3)',
    prompt: '水汽渐浓，第二拍听声转锅受热均匀',
    btn: '转锅控火 (2/3)',
    center: 0.36,
    half: 0.13,
    speed: 1.18,
    visual: { lidClosed: true, brownness: 0.74, steamBoost: 1.75, garnish: false }
  },
  {
    stage: '② 听声控火 (3/3)',
    prompt: '听见脆响收汁，稳稳把握最后一拍火候',
    btn: '听声收汁 (3/3)',
    center: 0.68,
    half: 0.125,
    speed: 1.25,
    visual: { lidClosed: true, brownness: 0.94, steamBoost: 1.35, garnish: false }
  },
  {
    stage: '③ 撒葱起锅',
    prompt: '掀盖撒芝麻葱花，趁焦香出锅装盘！',
    btn: '撒葱起锅',
    center: 0.50,
    half: 0.15,
    speed: 1.08,
    visual: { lidClosed: false, brownness: 1.0, steamBoost: 0.55, garnish: true }
  }
]

export function scorePanfriedHit(pos, zoneCenter, zoneHalfWidth) {
  const half = Math.max(0.02, zoneHalfWidth)
  const dist = Math.abs(pos - zoneCenter)
  if (dist <= half) {
    const ratio = dist / half
    return Math.round(100 - 28 * ratio * ratio)
  }
  const over = (dist - half) / half
  return Math.max(18, Math.round(70 * Math.exp(-over * 1.15)))
}

export function classifyPanfriedScore(avgScore) {
  if (avgScore >= 82) return 'perfect'
  if (avgScore >= 55) return 'great'
  return 'good'
}

export function openPanfriedMinigame(hostEl, { onVisual, onComplete, onCancel } = {}) {
  hostEl.innerHTML = `
    <div class="panfried-dock" role="dialog" aria-label="听声起锅灶台帮工">
      <div class="panfried-head">
        <span class="panfried-stage" id="pf-stage"></span>
        <span class="panfried-dots" id="pf-dots"></span>
        <button type="button" class="shop-close-sm" id="pf-cancel">暂歇</button>
      </div>
      <p class="panfried-prompt" id="pf-prompt"></p>
      <div class="panfried-track">
        <div class="panfried-zone" id="pf-zone"></div>
        <div class="panfried-cursor" id="pf-cursor"></div>
      </div>
      <div class="panfried-foot">
        <span class="panfried-feedback" id="pf-feedback">按空格键或点下方按钮</span>
        <button type="button" class="shop-primary panfried-btn" id="pf-hit"></button>
      </div>
    </div>
  `

  const stageEl = hostEl.querySelector('#pf-stage')
  const dotsEl = hostEl.querySelector('#pf-dots')
  const promptEl = hostEl.querySelector('#pf-prompt')
  const zoneEl = hostEl.querySelector('#pf-zone')
  const cursorEl = hostEl.querySelector('#pf-cursor')
  const fbEl = hostEl.querySelector('#pf-feedback')
  const hitBtn = hostEl.querySelector('#pf-hit')
  const cancelBtn = hostEl.querySelector('#pf-cancel')

  let beatIdx = 0
  let pos = 0.12
  let dir = 1
  let closed = false
  let doneTimeout = 0
  let rafId = 0
  let prevTs = performance.now()
  const scores = []

  onVisual?.({ lidClosed: false, brownness: 0.05, steamBoost: 0.45, garnish: false })

  function syncBeatUI() {
    const b = BEATS[beatIdx]
    if (!b) return
    stageEl.textContent = b.stage
    promptEl.textContent = b.prompt
    hitBtn.textContent = b.btn
    zoneEl.style.left = ((b.center - b.half) * 100).toFixed(2) + '%'
    zoneEl.style.width = (b.half * 200).toFixed(2) + '%'
    dotsEl.innerHTML = BEATS.map((_, i) =>
      `<i class="${i < beatIdx ? 'done' : i === beatIdx ? 'now' : ''}"></i>`
    ).join('')
  }
  syncBeatUI()

  function tick(ts) {
    if (closed) return
    const dt = Math.min(0.05, Math.max(0.001, (ts - prevTs) / 1000))
    prevTs = ts
    const b = BEATS[beatIdx]
    if (b) {
      pos += dir * b.speed * dt
      if (pos >= 0.96) { pos = 0.96; dir = -1 }
      else if (pos <= 0.04) { pos = 0.04; dir = 1 }
      cursorEl.style.left = (pos * 100).toFixed(2) + '%'
    }
    rafId = requestAnimationFrame(tick)
  }
  rafId = requestAnimationFrame(tick)

  function finish() {
    if (closed) return
    const avg = Math.round(scores.reduce((a, b) => a + b, 0) / Math.max(1, scores.length))
    const tier = classifyPanfriedScore(avg)
    close()
    onComplete?.({ tier, score: avg, scores: [...scores] })
  }

  function triggerBeat(overridePos = null) {
    if (closed || beatIdx >= BEATS.length) return
    const b = BEATS[beatIdx]
    const samplePos = typeof overridePos === 'number' ? overridePos : pos
    const sc = scorePanfriedHit(samplePos, b.center, b.half)
    scores.push(sc)
    onVisual?.(b.visual)

    fbEl.textContent = sc >= 84
      ? `火候绝佳！(${sc}分)`
      : sc >= 60
        ? `节奏稳妥 (${sc}分)`
        : `火候稍偏 (${sc}分)`
    fbEl.className = 'panfried-feedback ' + (sc >= 84 ? 'good' : sc >= 60 ? 'ok' : 'warn')

    beatIdx++
    if (beatIdx >= BEATS.length) {
      hitBtn.disabled = true
      dotsEl.innerHTML = BEATS.map(() => '<i class="done"></i>').join('')
      doneTimeout = setTimeout(finish, 420)
    } else {
      syncBeatUI()
    }
  }

  function close() {
    if (closed) return
    closed = true
    if (rafId) cancelAnimationFrame(rafId)
    if (doneTimeout) clearTimeout(doneTimeout)
    hostEl.innerHTML = ''
  }

  hitBtn.addEventListener('click', () => triggerBeat())
  cancelBtn.addEventListener('click', () => {
    close()
    onCancel?.()
  })

  function handleKey(e) {
    if (closed) return false
    if (e.code === 'Space') {
      e.preventDefault()
      if (!e.repeat) triggerBeat()
      return true
    }
    return false
  }

  function autoPlayForTest() {
    while (!closed && beatIdx < BEATS.length) {
      const b = BEATS[beatIdx]
      triggerBeat(b.center)
    }
    if (!closed) {
      clearTimeout(doneTimeout)
      finish()
    }
  }

  return { close, handleKey, triggerBeat, autoPlayForTest }
}
