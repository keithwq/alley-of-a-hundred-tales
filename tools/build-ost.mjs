import { writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { outDir, makeStereoBuffers, addWaterAmbience, addPluck, addPipaTremolo, addFluteOrPad, masterAndEncodeWav } from './ost-synth.mjs'

const sha = b => createHash('sha256').update(b).digest('hex')

// Pentatonic frequencies (Hz)
const G_PENTA = [196.00, 220.00, 246.94, 293.66, 329.63, 392.00, 440.00, 493.88, 587.33, 659.25, 783.99]
const C_PENTA = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00]
const F_PENTA = [174.61, 196.00, 220.00, 261.63, 293.66, 349.23, 392.00, 440.00, 523.25, 587.33, 698.46, 880.00]

const TRACK_SPECS = [
  {
    id: '01',
    file: '01-pingjiang-dawn-osmanthus.wav',
    titleZh: '平江晨市与桂花微澜',
    titleEn: 'Pingjiang Dawn & Osmanthus Ripples',
    modeZh: 'G 宫五声 · 竹笛晨露 / 丝弦古筝 / 枕河微澜',
    modeEn: 'G-Gong Pentatonic · Bamboo Dizi, Silk Guzheng & Morning Canal',
    durationSec: 38,
    reverb: 0.26,
    render(buf) {
      addWaterAmbience(buf, 0.036, 6.2)
      const phrase = [5, 6, 7, 9, 7, 6, 5, 3, 5, 6, 4, 3, 2, 3, 5, 5]
      for (let bar = 0; bar < 6; bar++) {
        const baseT = 1.6 + bar * 5.8
        addFluteOrPad(buf, baseT, G_PENTA[0], 5.4, 0.075, 0, true)
        for (let s = 0; s < 8; s++) {
          const idx = phrase[(bar * 3 + s) % phrase.length]
          addPluck(buf, baseT + s * 0.68, G_PENTA[idx], 1.35, 0.16, (s % 2 ? 0.28 : -0.28), 'pipa', 0.008)
        }
        addFluteOrPad(buf, baseT + 0.9, G_PENTA[phrase[(bar * 2 + 1) % phrase.length]], 2.1, 0.11, 0.18, false)
        addFluteOrPad(buf, baseT + 3.2, G_PENTA[phrase[(bar * 2 + 4) % phrase.length]], 2.2, 0.10, -0.14, false)
      }
    }
  },
  {
    id: '02',
    file: '02-qingyin-teahouse-pingtan.wav',
    titleZh: '清音书场·临水评弹',
    titleEn: 'Waterside Pingtan at Qingyin Teahouse',
    modeZh: 'C 宫五声 · 琵琶轮指 / 三弦对答 / 临水茶座',
    modeEn: 'C-Gong Pentatonic · Pipa Tremolo, Sanxian Dialogue & Teahouse',
    durationSec: 40,
    reverb: 0.20,
    render(buf) {
      addWaterAmbience(buf, 0.018, 0)
      const motif = [5, 6, 7, 8, 7, 5, 4, 3, 5, 4, 2, 3, 1, 2, 3, 5]
      for (let bar = 0; bar < 8; bar++) {
        const t0 = 1.4 + bar * 4.6
        if (bar % 2 === 1) addPipaTremolo(buf, t0 + 0.2, C_PENTA[motif[bar % motif.length]], 1.45, 0.12, -0.25)
        for (let k = 0; k < 8; k++) {
          const n = C_PENTA[motif[(bar * 2 + k) % motif.length]]
          addPluck(buf, t0 + k * 0.55, n, 0.88, 0.18, -0.24, 'pipa', k % 3 === 0 ? 0.014 : 0)
          if (k % 2 === 0) addPluck(buf, t0 + k * 0.55 + 0.26, n * 0.5, 0.62, 0.15, 0.26, 'sanxian')
        }
      }
    }
  },
  {
    id: '03',
    file: '03-qilin-bridge-night-oar.wav',
    titleZh: '东麒麟桥夜航莲灯',
    titleEn: 'Night Sculling & Lotus Lamps by Qilin Bridge',
    modeZh: 'A 羽清商夜调 · 摇橹水波 / 素陶琵琶慢板 / 河灯微光',
    modeEn: 'A-Yu Nocturne · Sculling Oar, Bisque-Clay Pipa & Lotus Reflections',
    durationSec: 40,
    reverb: 0.34,
    render(buf) {
      addWaterAmbience(buf, 0.044, 4.4)
      const notes = [1, 3, 4, 6, 4, 3, 1, 0, 1, 4, 6, 7, 6, 4, 3, 1]
      for (let bar = 0; bar < 6; bar++) {
        const t0 = 1.8 + bar * 6.1
        addFluteOrPad(buf, t0, G_PENTA[1] * 0.5, 5.8, 0.085, 0, true)
        for (let k = 0; k < 6; k++) {
          const f = G_PENTA[notes[(bar * 2 + k) % notes.length]]
          addPluck(buf, t0 + k * 0.96, f, 1.75, 0.16, -0.18 + (k % 3) * 0.16, 'pipa', 0.011)
        }
        addPluck(buf, t0 + 2.4, G_PENTA[8], 2.4, 0.09, 0.32, 'celadon')
      }
    }
  },
  {
    id: '04',
    file: '04-jinji-lake-celadon-dusk.wav',
    titleZh: '金鸡湖西·青白瓷暮色',
    titleEn: 'Celadon Twilight on Jinji Lake',
    modeZh: 'F 宫开阔五声 · 青白瓷钟磬泛音 / 暮湖霞光和弦',
    modeEn: 'F-Gong Open Pentatonic · Celadon Porcelain Harmonics & Dusk Horizon',
    durationSec: 38,
    reverb: 0.36,
    render(buf) {
      addWaterAmbience(buf, 0.016, 0)
      const chords = [[0, 3, 6, 8], [2, 5, 7, 10], [1, 4, 6, 9], [3, 5, 8, 11]]
      for (let bar = 0; bar < 6; bar++) {
        const t0 = 1.5 + bar * 5.8
        const ch = chords[bar % chords.length]
        addFluteOrPad(buf, t0, F_PENTA[ch[0]], 5.5, 0.09, -0.15, true)
        addFluteOrPad(buf, t0 + 0.3, F_PENTA[ch[1]], 5.2, 0.07, 0.15, true)
        ch.forEach((idx, i) => {
          addPluck(buf, t0 + i * 0.74, F_PENTA[idx] * 2, 2.6, 0.13, -0.35 + i * 0.24, 'celadon')
          addPluck(buf, t0 + 2.9 + i * 0.68, F_PENTA[ch[3 - i]] * 2, 2.3, 0.11, 0.32 - i * 0.22, 'celadon')
        })
      }
    }
  },
  {
    id: '05',
    file: '05-dual-glaze-suzhou-finale.wav',
    titleZh: '古今双面夜（双釉合璧终曲）',
    titleEn: 'Dual-Glaze Suzhou Nocturne (West & East Duet)',
    modeZh: 'C 宫双城交响 · 西岸素陶琵琶竹笛 × 东岸青白瓷泛音合奏',
    modeEn: 'C-Gong Dual-City Finale · Pingjiang Pipa & Dizi Meet Jinji Celadon Bells',
    durationSec: 42,
    reverb: 0.32,
    render(buf) {
      addWaterAmbience(buf, 0.025, 7.6)
      const duet = [5, 7, 8, 9, 8, 7, 5, 3, 4, 5, 7, 8, 7, 5, 6, 5]
      for (let bar = 0; bar < 7; bar++) {
        const t0 = 1.6 + bar * 5.5
        addFluteOrPad(buf, t0, C_PENTA[0] * 0.5, 5.2, 0.09, 0, true)
        if (bar >= 2) addPipaTremolo(buf, t0 + 2.6, C_PENTA[5], 1.6, 0.10, -0.28)
        for (let k = 0; k < 8; k++) {
          const f = C_PENTA[duet[(bar * 2 + k) % duet.length]]
          addPluck(buf, t0 + k * 0.66, f, 1.25, 0.16, -0.32, 'pipa', 0.009)
          if (k % 2 === 1) addPluck(buf, t0 + k * 0.66 + 0.18, f * 2, 2.1, 0.12, 0.34, 'celadon')
        }
        addFluteOrPad(buf, t0 + 1.1, C_PENTA[duet[(bar + 3) % duet.length]], 2.4, 0.10, 0.05, false)
      }
    }
  }
]

const manifest = []
for (const tr of TRACK_SPECS) {
  const sb = makeStereoBuffers(tr.durationSec)
  tr.render(sb)
  const wav = masterAndEncodeWav(sb, tr.reverb)
  const diskPath = `${outDir}/${tr.file}`
  writeFileSync(diskPath, wav)
  manifest.push({
    id: tr.id,
    file: tr.file,
    titleZh: tr.titleZh,
    titleEn: tr.titleEn,
    modeZh: tr.modeZh,
    modeEn: tr.modeEn,
    durationSec: tr.durationSec,
    sampleRate: 44100,
    channels: 2,
    bitDepth: 16,
    bytes: wav.byteLength,
    sha256: sha(wav)
  })
}

writeFileSync(`${outDir}/ost-manifest.json`, JSON.stringify(manifest, null, 2) + '\n')

const readmeLines = [
  '# 《水巷百事》江南水巷评弹与青白瓷原声音乐集',
  '# Alley of a Hundred Tales · Original Dual-Glaze Soundtrack (44.1 kHz / 16-bit Stereo WAV)',
  '',
  '本原声包收录于 7.99 美元数字典藏档（Digital Collector Edition），基于项目内 WebAudio 双釉声景基因离线精混母带制成：西岸千年平江路采用丝弦琵琶轮指、三弦、江南竹笛与枕河摇橹水波；东岸金鸡湖采用非谐波青白瓷钟磬泛音与暮色空间混响。',
  '',
  '| # | 曲目 · Track | 调式与配器 · Musical Palette | 时长 | 文件名 |',
  '| :- | :--- | :--- | --: | :--- |',
  ...manifest.map(m => `| ${m.id} | **${m.titleZh}** / *${m.titleEn}* | ${m.modeZh} | 0:${String(m.durationSec).padStart(2, '0')} | \`${m.file}\` |`),
  '',
  '- 离线试听：双击同目录下的 `ost-player.html` 即可在浏览器离线播放全部无损 WAV 曲目。'
]
writeFileSync(`${outDir}/TRACKLIST-README.md`, readmeLines.join('\n') + '\n')

const playerHtml = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>Alley of a Hundred Tales · 水巷百事原声离线播放器</title>
<style>body{margin:0;padding:36px 20px;background:#f7f2e7;color:#1f2933;font-family:"PingFang SC","Microsoft YaHei","Segoe UI",sans-serif}
.wrap{max-width:780px;margin:0 auto;background:#fffdf8;border:1px solid #d9ccb4;border-radius:14px;padding:28px 32px;box-shadow:0 10px 28px rgba(31,63,71,.08)}
h1{margin:0 0 6px;color:#1f3f47;font-size:22px}p.sub{margin:0 0 22px;color:#52606d;font-size:13.5px}
.tr{border:1px solid #e4dac7;border-radius:10px;padding:14px 16px;margin-bottom:12px;background:#faf6ec}
.tr strong{color:#1f3f47;font-size:15px}.tr em{color:#8c5424;font-style:normal;font-size:13px;margin-left:8px}
.meta{font-size:12.5px;color:#52606d;margin:4px 0 10px}audio{width:100%;height:36px}</style>
<body><div class="wrap"><h1>《水巷百事》江南水巷评弹与青白瓷原声音乐集</h1>
<p class="sub">Alley of a Hundred Tales Original Dual-Glaze Soundtrack · 44.1 kHz / 16-bit Uncompressed Stereo WAV</p>
${manifest.map(m => `<div class="tr"><div><strong>${m.id} · ${m.titleZh}</strong><em>${m.titleEn}</em></div><div class="meta">${m.modeZh} · 0:${m.durationSec}</div><audio controls preload="metadata" src="${m.file}"></audio></div>`).join('\n')}
</div></body></html>\n`
writeFileSync(`${outDir}/ost-player.html`, playerHtml)
console.log('OST_BUILD_DONE', manifest.map(m => `${m.file} (${(m.bytes / 1048576).toFixed(2)} MB)`))
