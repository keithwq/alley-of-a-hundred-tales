// 轻量零外部音频依赖 WebAudio 江南声景引擎（水巷摇橹、晨夜环境、评弹三弦琵琶动机、青白瓷空间泛音与交互音效）
export function createSoundscape() {
  let ctx = null
  let master = null
  let waterGain = null
  let timerId = 0
  let muted = false
  let currentZone = 'west' // 'west' | 'teahouse' | 'east' | 'transit'
  let currentPeriod = 'dawn'

  const PENTATONIC_WEST = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25]
  const PENTATONIC_EAST = [392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00]

  function ensureContext() {
    if (ctx || typeof window === 'undefined') return ctx
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = muted ? 0 : 0.28
    master.connect(ctx.destination)

    // 柔和粉红噪声模拟平江河水微澜与水巷风声
    const len = ctx.sampleRate * 2
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buf.getChannelData(0)
    let b0 = 0, b1 = 0, b2 = 0
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1
      b0 = 0.99765 * b0 + white * 0.099046
      b1 = 0.96300 * b1 + white * 0.296516
      b2 = 0.57000 * b2 + white * 1.052691
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.06
    }
    const noise = ctx.createBufferSource()
    noise.buffer = buf
    noise.loop = true

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 420
    filter.Q.value = 0.85

    waterGain = ctx.createGain()
    waterGain.gain.value = 0.22
    noise.connect(filter)
    filter.connect(waterGain)
    waterGain.connect(master)
    noise.start()

    startMotifLoop()
    return ctx
  }

  function unlock() {
    const c = ensureContext()
    if (c && c.state === 'suspended') c.resume().catch(() => {})
  }

  function playPluck(freq, dur = 0.65, tone = 'pipa', vol = 0.18) {
    if (!ctx || muted || ctx.state !== 'running') return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const sub = ctx.createOscillator()
    const filt = ctx.createBiquadFilter()
    const g = ctx.createGain()

    if (tone === 'celadon') {
      osc.type = 'sine'
      sub.type = 'triangle'
      sub.frequency.value = freq * 2
      filt.type = 'lowpass'
      filt.frequency.setValueAtTime(1900, now)
    } else {
      osc.type = 'triangle'
      sub.type = 'sawtooth'
      sub.frequency.value = freq * 1.003
      filt.type = 'lowpass'
      filt.frequency.setValueAtTime(2400, now)
      filt.frequency.exponentialRampToValueAtTime(520, now + dur)
    }
    osc.frequency.setValueAtTime(freq, now)

    g.gain.setValueAtTime(0.0001, now)
    g.gain.linearRampToValueAtTime(vol, now + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur)

    osc.connect(filt)
    sub.connect(filt)
    filt.connect(g)
    g.connect(master)
    osc.start(now)
    sub.start(now)
    osc.stop(now + dur + 0.02)
    sub.stop(now + dur + 0.02)
  }

  function playOarSplash() {
    if (!ctx || muted || ctx.state !== 'running') return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(165, now)
    osc.frequency.exponentialRampToValueAtTime(78, now + 0.28)
    g.gain.setValueAtTime(0.001, now)
    g.gain.linearRampToValueAtTime(0.055, now + 0.05)
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.3)
    osc.connect(g)
    g.connect(master)
    osc.start(now)
    osc.stop(now + 0.32)
  }

  function startMotifLoop() {
    if (timerId) clearInterval(timerId)
    let step = 0
    timerId = setInterval(() => {
      if (!ctx || muted || ctx.state !== 'running') return
      step++
      if (currentZone === 'teahouse') {
        const note = PENTATONIC_WEST[(step * 3 + (step % 2)) % PENTATONIC_WEST.length]
        playPluck(note, 0.72, 'pipa', 0.20)
        if (step % 3 === 0) setTimeout(() => playPluck(note * 1.25, 0.45, 'pipa', 0.12), 190)
      } else if (currentZone === 'east') {
        if (step % 2 === 0) {
          const note = PENTATONIC_EAST[(step * 2) % PENTATONIC_EAST.length]
          playPluck(note, 1.15, 'celadon', 0.11)
        }
      } else {
        if (step % 2 === 1) {
          const note = PENTATONIC_WEST[(step * 5) % PENTATONIC_WEST.length]
          playPluck(note, 0.8, 'pipa', currentPeriod === 'night' ? 0.10 : 0.13)
        }
        if (step % 4 === 0) playOarSplash()
      }
    }, 1350)
  }

  return {
    unlock,
    isMuted: () => muted,
    toggleMute() {
      unlock()
      muted = !muted
      if (master && ctx) {
        master.gain.setTargetAtTime(muted ? 0 : 0.28, ctx.currentTime, 0.06)
      }
      return muted
    },
    setSceneMood(zone, period = 'dawn') {
      currentZone = zone
      currentPeriod = period
      if (waterGain && ctx) {
        const target = zone === 'east' ? 0.10 : zone === 'teahouse' ? 0.14 : 0.24
        waterGain.gain.setTargetAtTime(target, ctx.currentTime, 0.2)
      }
    },
    sfxStep() {
      playPluck(currentZone === 'east' ? 210 : 145, 0.06, 'celadon', 0.045)
    },
    sfxDoor() {
      playPluck(220, 0.18, 'pipa', 0.14)
      setTimeout(() => playPluck(330, 0.22, 'pipa', 0.12), 70)
    },
    sfxChoice() {
      playPluck(523.25, 0.24, 'celadon', 0.13)
    },
    sfxPhoneRing() {
      playPluck(659.25, 0.16, 'celadon', 0.2)
      setTimeout(() => playPluck(783.99, 0.22, 'celadon', 0.2), 160)
    }
  }
}
