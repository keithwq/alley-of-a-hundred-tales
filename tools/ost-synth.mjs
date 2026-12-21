import { mkdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const SR = 44100
const outDir = 'output/collector/ost'
mkdirSync(outDir, { recursive: true })

// Deterministic PRNG for reproducible mastering & SHA256
let seed = 0x535a3034
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return (seed / 0xffffffff) * 2 - 1
}

function makeStereoBuffers(seconds) {
  const n = Math.floor(SR * seconds)
  return { n, L: new Float32Array(n), R: new Float32Array(n) }
}

// Add soft stereo filtered canal-water & breeze ambience
function addWaterAmbience(buf, level = 0.032, oarEverySec = 0) {
  let b0L = 0, b1L = 0, b2L = 0, lpL = 0
  let b0R = 0, b1R = 0, b2R = 0, lpR = 0
  for (let i = 0; i < buf.n; i++) {
    const t = i / SR
    const swell = 0.72 + 0.28 * Math.sin(t * 0.42)
    const wL = rand(), wR = rand()
    b0L = 0.997 * b0L + wL * 0.099; b1L = 0.963 * b1L + wL * 0.296; b2L = 0.57 * b2L + wL * 1.05
    b0R = 0.997 * b0R + wR * 0.099; b1R = 0.963 * b1R + wR * 0.296; b2R = 0.57 * b2R + wR * 1.05
    lpL += 0.048 * (((b0L + b1L + b2L) * 0.06) - lpL)
    lpR += 0.046 * (((b0R + b1R + b2R) * 0.06) - lpR)
    buf.L[i] += lpL * level * swell
    buf.R[i] += lpR * level * swell
  }
  if (oarEverySec > 0) {
    for (let t0 = 2.2; t0 < buf.n / SR - 2.5; t0 += oarEverySec) {
      const i0 = Math.floor(t0 * SR), dur = Math.floor(0.46 * SR)
      let filt = 0
      for (let k = 0; k < dur && i0 + k < buf.n; k++) {
        const dt = k / SR
        const env = Math.sin(Math.min(1, dt / 0.09) * Math.PI * 0.5) * Math.exp(-dt * 6.8)
        const f = 158 * Math.exp(-dt * 2.6)
        const body = Math.sin(2 * Math.PI * f * dt) * 0.036
        filt += 0.08 * (rand() * 0.055 - filt)
        const s = (body + filt) * env
        buf.L[i0 + k] += s * 0.86
        buf.R[i0 + k] += s * 1.04
      }
    }
  }
}

// Silk-string Pipa / Guzheng pluck with warm body resonance & optional pitch bend
function addPluck(buf, t0, freq, dur, vol = 0.18, pan = 0, kind = 'pipa', bend = 0) {
  const i0 = Math.floor(t0 * SR), len = Math.floor(dur * SR)
  const panL = Math.cos((pan + 1) * Math.PI * 0.25)
  const panR = Math.sin((pan + 1) * Math.PI * 0.25)
  let phase1 = 0, phase2 = 0, phase3 = 0, phase4 = 0
  for (let k = 0; k < len && i0 + k < buf.n; k++) {
    const dt = k / SR
    const atk = Math.min(1, dt / (kind === 'celadon' ? 0.016 : 0.006))
    const fNow = freq * (1 + bend * Math.sin(Math.min(1, dt / 0.28) * Math.PI))
    phase1 += (2 * Math.PI * fNow) / SR
    let sample = 0
    if (kind === 'celadon') {
      phase2 += (2 * Math.PI * fNow * 2.002) / SR
      phase3 += (2 * Math.PI * fNow * 3.985) / SR
      phase4 += (2 * Math.PI * fNow * 6.12) / SR
      const e1 = Math.exp(-dt * 1.45), e2 = Math.exp(-dt * 2.6), e3 = Math.exp(-dt * 4.8)
      sample = (Math.sin(phase1) * 0.62 * e1 + Math.sin(phase2) * 0.24 * e2 + Math.sin(phase3) * 0.10 * e3 + Math.sin(phase4) * 0.04 * Math.exp(-dt * 8)) * atk
    } else if (kind === 'sanxian') {
      phase2 += (2 * Math.PI * fNow * 2.0) / SR
      phase3 += (2 * Math.PI * fNow * 3.0) / SR
      const dec = Math.exp(-dt * 4.6)
      sample = (Math.sin(phase1) * 0.56 + Math.sin(phase2) * 0.28 * Math.exp(-dt * 6) + Math.sin(phase3) * 0.16 * Math.exp(-dt * 9)) * dec * atk
    } else {
      // Pipa / Guzheng silk harmonic decay
      phase2 += (2 * Math.PI * fNow * 2.001) / SR
      phase3 += (2 * Math.PI * fNow * 3.003) / SR
      phase4 += (2 * Math.PI * fNow * 4.006) / SR
      const transient = dt < 0.025 ? rand() * 0.12 * (1 - dt / 0.025) : 0
      sample = (
        Math.sin(phase1) * 0.54 * Math.exp(-dt * 2.35) +
        Math.sin(phase2) * 0.26 * Math.exp(-dt * 3.8) +
        Math.sin(phase3) * 0.13 * Math.exp(-dt * 5.6) +
        Math.sin(phase4) * 0.07 * Math.exp(-dt * 8.2) +
        transient
      ) * atk
    }
    buf.L[i0 + k] += sample * vol * panL
    buf.R[i0 + k] += sample * vol * panR
  }
}

function addPipaTremolo(buf, t0, freq, dur, vol = 0.13, pan = -0.15) {
  const step = 0.072
  for (let dt = 0, idx = 0; dt < dur; dt += step, idx++) {
    const swell = Math.sin((dt / dur) * Math.PI)
    addPluck(buf, t0 + dt, freq, 0.34, vol * (0.45 + 0.65 * swell), pan + (idx % 2) * 0.06, 'pipa')
  }
}

// Breathy Jiangnan Bamboo Flute (Dizi) & warm silk pad
function addFluteOrPad(buf, t0, freq, dur, vol = 0.10, pan = 0.1, isPad = false) {
  const i0 = Math.floor(t0 * SR), len = Math.floor(dur * SR)
  const panL = Math.cos((pan + 1) * Math.PI * 0.25)
  const panR = Math.sin((pan + 1) * Math.PI * 0.25)
  let ph1 = 0, ph2 = 0, ph3 = 0, breath = 0
  for (let k = 0; k < len && i0 + k < buf.n; k++) {
    const dt = k / SR
    const u = dt / dur
    const env = Math.sin(Math.min(1, dt / (isPad ? 0.55 : 0.18)) * Math.PI * 0.5) * Math.sin(Math.min(1, (1 - u) / 0.25) * Math.PI * 0.5)
    const vib = isPad ? 0.0015 * Math.sin(2 * Math.PI * 3.2 * dt) : 0.0055 * Math.sin(2 * Math.PI * 5.4 * dt) * Math.min(1, dt / 0.35)
    const f = freq * (1 + vib)
    ph1 += (2 * Math.PI * f) / SR
    ph2 += (2 * Math.PI * f * 2) / SR
    ph3 += (2 * Math.PI * f * 3) / SR
    breath += 0.09 * (rand() * (isPad ? 0.006 : 0.035) - breath)
    const s = (Math.sin(ph1) * 0.66 + Math.sin(ph2) * (isPad ? 0.20 : 0.26) + Math.sin(ph3) * 0.08 + breath) * env * vol
    buf.L[i0 + k] += s * panL
    buf.R[i0 + k] += s * panR
  }
}

// Stereo water-alley reflection reverb + master fade & peak normalization (-1.5 dBFS)
function masterAndEncodeWav(buf, reverbMix = 0.24) {
  const tapsL = [[1319, 0.34], [2903, 0.24], [5231, 0.16], [8837, 0.10]]
  const tapsR = [[1493, 0.34], [3187, 0.24], [5653, 0.16], [9413, 0.10]]
  const wetL = new Float32Array(buf.n), wetR = new Float32Array(buf.n)
  for (let i = 0; i < buf.n; i++) {
    let accL = 0, accR = 0
    for (const [d, g] of tapsL) if (i >= d) accL += (buf.L[i - d] + wetR[i - d] * 0.32) * g
    for (const [d, g] of tapsR) if (i >= d) accR += (buf.R[i - d] + wetL[i - d] * 0.32) * g
    wetL[i] = accL; wetR[i] = accR
  }
  let peak = 0.001
  const fadeIn = Math.floor(1.4 * SR), fadeOut = Math.floor(2.6 * SR)
  for (let i = 0; i < buf.n; i++) {
    let env = 1
    if (i < fadeIn) env = i / fadeIn
    else if (i > buf.n - fadeOut) env = (buf.n - i) / fadeOut
    buf.L[i] = (buf.L[i] * (1 - reverbMix * 0.35) + wetL[i] * reverbMix) * env
    buf.R[i] = (buf.R[i] * (1 - reverbMix * 0.35) + wetR[i] * reverbMix) * env
    const m = Math.max(Math.abs(buf.L[i]), Math.abs(buf.R[i]))
    if (m > peak) peak = m
  }
  const gain = 0.84 / peak
  const pcmBytes = buf.n * 4
  const wav = Buffer.alloc(44 + pcmBytes)
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + pcmBytes, 4); wav.write('WAVE', 8)
  wav.write('fmt ', 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22)
  wav.writeUInt32LE(SR, 24); wav.writeUInt32LE(SR * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34)
  wav.write('data', 36); wav.writeUInt32LE(pcmBytes, 40)
  let off = 44
  for (let i = 0; i < buf.n; i++) {
    const sL = Math.max(-32767, Math.min(32767, Math.round(buf.L[i] * gain * 32767)))
    const sR = Math.max(-32767, Math.min(32767, Math.round(buf.R[i] * gain * 32767)))
    wav.writeInt16LE(sL, off); wav.writeInt16LE(sR, off + 2); off += 4
  }
  return wav
}

export { SR, outDir, makeStereoBuffers, addWaterAmbience, addPluck, addPipaTremolo, addFluteOrPad, masterAndEncodeWav }
