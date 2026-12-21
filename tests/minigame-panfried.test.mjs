import test from 'node:test'
import assert from 'node:assert/strict'
import { scorePanfriedHit, classifyPanfriedScore } from '../src/minigame-panfried.mjs'

test('MINIGAME-PAN-1 单拍判定分值：中心满分、甜区边缘>65、远处保底>0', () => {
  assert.equal(scorePanfriedHit(0.5, 0.5, 0.14), 100)
  const edge = scorePanfriedHit(0.64, 0.5, 0.14)
  assert.ok(edge > 65 && edge < 85, '甜区边缘分应大于 65: ' + edge)
  const far = scorePanfriedHit(0.02, 0.5, 0.14)
  assert.ok(far > 0 && far < 45, '偏离甜区应大于 0 保底: ' + far)
})

test('MINIGAME-PAN-2 评分档位划分准确', () => {
  assert.equal(classifyPanfriedScore(90), 'perfect')
  assert.equal(classifyPanfriedScore(82), 'perfect')
  assert.equal(classifyPanfriedScore(65), 'great')
  assert.equal(classifyPanfriedScore(55), 'great')
  assert.equal(classifyPanfriedScore(20), 'good')
})
