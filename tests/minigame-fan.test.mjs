import test from 'node:test'
import assert from 'node:assert/strict'
import {
  FAN_W,
  FAN_H,
  FAN_GUIDE_POINTS,
  FAN_BLOOM_TARGETS,
  evaluateFanWork,
  serializeFanArt,
  deserializeFanArt
} from '../src/minigame-fan.mjs'

test('MINIGAME-FAN-1 描摹+点染+盖印评分分档：perfect / great / good 保底', () => {
  assert.equal(FAN_W, 560)
  assert.equal(FAN_H, 340)
  assert.ok(FAN_GUIDE_POINTS.length >= 18)
  assert.equal(FAN_BLOOM_TARGETS.length, 5)

  // Perfect: 覆盖全部引导点 + 5处点彩 + 盖印
  const resPerfect = evaluateFanWork({
    strokes: [FAN_GUIDE_POINTS.map(p => [p.x, p.y])],
    blooms: FAN_BLOOM_TARGETS.map(b => ({ x: b.x, y: b.y, c: b.color })),
    stamped: true
  })
  assert.equal(resPerfect.tier, 'perfect')
  assert.ok(resPerfect.score >= 82)
  assert.ok(resPerfect.coverage >= 0.95)

  // Great: 约一半引导点 + 3处点彩 + 盖印
  const halfPts = FAN_GUIDE_POINTS.slice(0, Math.floor(FAN_GUIDE_POINTS.length * 0.5))
  const resGreat = evaluateFanWork({
    strokes: [halfPts.map(p => [p.x, p.y])],
    blooms: FAN_BLOOM_TARGETS.slice(0, 3).map(b => ({ x: b.x, y: b.y, c: b.color })),
    stamped: true
  })
  assert.equal(resGreat.tier, 'great')
  assert.ok(resGreat.score >= 52 && resGreat.score < 82)

  // Good: 寥寥几笔 + 盖印（保底不卡关）
  const resGood = evaluateFanWork({
    strokes: [[[200, 190], [220, 190]]],
    blooms: [],
    stamped: true
  })
  assert.equal(resGood.tier, 'good')
  assert.ok(resGood.score > 0 && resGood.score < 52)
})

test('MINIGAME-FAN-2 扇面笔迹序列化往返一致，损坏或非法数据安全返回 null', () => {
  const art = {
    strokes: [[[180.4, 188.6], [240.2, 166.9], [310.7, 175.1]]],
    blooms: [{ x: 162, y: 154, c: '#e6a82e' }],
    stamped: true
  }
  const text = serializeFanArt(art)
  assert.ok(typeof text === 'string' && text.length < 8192)
  const parsed = deserializeFanArt(text)
  assert.deepEqual(parsed, {
    v: 1,
    strokes: [[[180, 189], [240, 167], [311, 175]]],
    blooms: [{ x: 162, y: 154, c: '#e6a82e' }],
    stamped: true
  })

  for (const bad of [
    null,
    '',
    '{broken',
    '{}',
    JSON.stringify({ v: 2, strokes: [], blooms: [], stamped: true }),
    JSON.stringify({ v: 1, strokes: [[[-10, 100]]], blooms: [], stamped: true }),
    JSON.stringify({ v: 1, strokes: [[[NaN, 100]]], blooms: [], stamped: true }),
    JSON.stringify({ v: 1, strokes: [], blooms: [{ x: 999, y: 100, c: '#e6a82e' }], stamped: true }),
    JSON.stringify({ v: 1, strokes: [], blooms: [{ x: 100, y: 100, c: 'bad' }], stamped: true })
  ]) {
    assert.equal(deserializeFanArt(bad), null)
  }
})
