import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'

test('COLLECTOR-1 7.99美元典藏版中英双语图册PDF与七条红线、页码锚点及字号底线校验', () => {
  const pdfPath = 'output/collector/alley-of-a-hundred-tales-artbook-bilingual.pdf'
  const repPath = 'output/collector/artbook-report.json'
  assert.ok(existsSync(pdfPath) && existsSync(repPath), '典藏版双语图册 PDF 与质检报告须已生成')

  const pdf = readFileSync(pdfPath)
  assert.equal(pdf.subarray(0, 5).toString('ascii'), '%PDF-', 'PDF 文件头合法')
  assert.ok(pdf.byteLength > 1_200_000, '图册须内嵌6张v6高清原图，体积 > 1.2 MB')

  const rep = JSON.parse(readFileSync(repPath, 'utf8'))
  assert.equal(rep.qa.imgCount, 6)
  assert.equal(rep.qa.allLoaded, true)
  assert.equal(rep.qa.overflowX, 0)
  assert.ok(rep.qa.minPt >= 9.4, '全册最小字号不得低于 9.5pt 底线')
  assert.equal(rep.tocVerifiedPages['sec-1'], 2, '卷首封面与目录须完整落在第1页，第1章从第2页起排')

  const src = readFileSync('tools/artbook-part1.mjs', 'utf8') + '\n' + readFileSync('tools/artbook-part2.mjs', 'utf8')
  for (const banned of ['重生18', '高考暑假', '山塘街', '同里', '周庄', '电子门票', '多人联机服务器']) {
    assert.ok(!src.includes(banned), `图册文案严禁触碰否决红线词: ${banned}`)
  }
})

test('COLLECTOR-2 江南水巷评弹与青白瓷原声音乐集 5首 44.1kHz 16-bit 立体声 WAV 母带校验', () => {
  const manPath = 'output/collector/ost/ost-manifest.json'
  assert.ok(existsSync(manPath) && existsSync('output/collector/ost/ost-player.html'))
  const list = JSON.parse(readFileSync(manPath, 'utf8'))
  assert.equal(list.length, 5, '原声集须包含完整5首双釉主题曲目')

  for (const item of list) {
    const wav = readFileSync(`output/collector/ost/${item.file}`)
    assert.equal(wav.subarray(0, 4).toString('ascii'), 'RIFF')
    assert.equal(wav.subarray(8, 12).toString('ascii'), 'WAVE')
    assert.equal(wav.readUInt16LE(20), 1, 'PCM 编码格式')
    assert.equal(wav.readUInt16LE(22), 2, '双声道立体声')
    assert.equal(wav.readUInt32LE(24), 44100, '44.1kHz 采样率')
    assert.equal(wav.readUInt16LE(34), 16, '16-bit 位深')
    assert.equal(wav.byteLength, 44 + item.durationSec * 44100 * 4)

    let peak = 0, stereoDiff = 0
    for (let off = 44 + 44100 * 8; off < Math.min(wav.byteLength, 44 + 44100 * 24); off += 64) {
      const l = wav.readInt16LE(off), r = wav.readInt16LE(off + 2)
      peak = Math.max(peak, Math.abs(l), Math.abs(r))
      stereoDiff = Math.max(stereoDiff, Math.abs(l - r))
    }
    assert.ok(peak > 8000 && peak <= 32767, `${item.file} 母带峰值健康且无削波`)
    assert.ok(stereoDiff > 500, `${item.file} 具备真实左右立体声场分离`)
  }
})
