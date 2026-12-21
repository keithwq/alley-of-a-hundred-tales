import test from 'node:test'
import assert from 'node:assert/strict'
import {
  FAN_ART_KEY,
  MAX_SHOP_ACTIONS,
  KEEPSAKE_NAMES,
  SHOPS,
  SHOP_LIST,
  countShopToday,
  validateShopAction,
  previewShopAction
} from '../src/shop-rules.mjs'

const baseState = () => ({
  version: 1,
  birth: 'gusu',
  city: 'suzhou',
  rev: 0,
  day: 1,
  at: 480,
  place: 'home',
  cash: 36,
  energy: 90,
  art: 0,
  friends: 0,
  offer: false,
  done: [],
  log: [],
  ending: '',
  shopActions: [],
  shopCountsToday: {},
  keepsakes: []
})

test('SHOP-RULES-1 常量目录与选项校验准确', () => {
  assert.equal(FAN_ART_KEY, '18city/suzhou/sample/1/fan')
  assert.equal(MAX_SHOP_ACTIONS, 126)
  assert.equal(KEEPSAKE_NAMES.suzhou_fan, '平江绘扇')
  assert.deepEqual(SHOP_LIST.map(s => s.id), ['panfried', 'sweetsoup', 'suzhoufan'])

  assert.equal(validateShopAction({ shop: 'panfried', kind: 'work', option: 'good' }), '')
  assert.equal(validateShopAction({ shop: 'sweetsoup', kind: 'buy', option: 'gorgon_soup' }), '')
  assert.equal(validateShopAction({ shop: 'suzhoufan', kind: 'minigame', option: 'perfect' }), '')

  assert.notEqual(validateShopAction(null), '')
  assert.notEqual(validateShopAction({ shop: 'unknown', kind: 'work', option: 'good' }), '')
  assert.notEqual(validateShopAction({ shop: 'panfried', kind: 'buy', option: 'good' }), '')
  assert.notEqual(validateShopAction({ shop: 'sweetsoup', kind: 'buy', option: 'ice_cream' }), '')
  assert.notEqual(validateShopAction({ shop: 'suzhoufan', kind: 'minigame', option: 'legend' }), '')
})

test('SHOP-RULES-2 生煎包铺打工档位、精力耗时与每日两班限制', () => {
  const s0 = baseState()
  for (const [tier, cash] of [['good', 18], ['great', 26], ['perfect', 34]]) {
    const p = previewShopAction(s0, { shop: 'panfried', kind: 'work', option: tier })
    assert.equal(p.ok, true)
    assert.equal(p.why, '')
    assert.equal(p.mins, 60)
    assert.equal(p.cash, cash)
    assert.equal(p.energy, -18)
    assert.equal(p.effectiveEnergy, -18)
    assert.equal(p.remainingToday, 2)
  }

  const s1 = { ...s0, shopCountsToday: { 'panfried:work': 1 } }
  assert.equal(countShopToday(s1, 'panfried', 'work'), 1)
  const p2 = previewShopAction(s1, { shop: 'panfried', kind: 'work', option: 'great' })
  assert.equal(p2.ok, true)
  assert.equal(p2.remainingToday, 1)

  const s2 = { ...s0, shopCountsToday: { 'panfried:work': 2 } }
  const p3 = previewShopAction(s2, { shop: 'panfried', kind: 'work', option: 'perfect' })
  assert.equal(p3.ok, false)
  assert.match(p3.why, /两班|明/)
})

test('SHOP-RULES-3 绿豆汤铺4款价目、精力100封顶与满精力仍可品尝', () => {
  const s = baseState()
  const expected = [
    ['mung_bean', 20, -8, 22],
    ['osmanthus_porridge', 25, -10, 28],
    ['ceramic_yogurt', 20, -12, 32],
    ['gorgon_soup', 30, -18, 45]
  ]
  for (const [id, mins, cash, energy] of expected) {
    const p = previewShopAction(s, { shop: 'sweetsoup', kind: 'buy', option: id })
    assert.equal(p.ok, true)
    assert.equal(p.mins, mins)
    assert.equal(p.cash, cash)
    assert.equal(p.energy, energy)
    assert.equal(p.effectiveEnergy, Math.min(energy, 10))
  }

  const nearFull = { ...s, energy: 95 }
  assert.equal(previewShopAction(nearFull, { shop: 'sweetsoup', kind: 'buy', option: 'gorgon_soup' }).effectiveEnergy, 5)

  const full = { ...s, energy: 100 }
  const pFull = previewShopAction(full, { shop: 'sweetsoup', kind: 'buy', option: 'mung_bean' })
  assert.equal(pFull.ok, true)
  assert.equal(pFull.effectiveEnergy, 0)
  assert.match(pFull.fullEnergyNote, /精力已满/)

  const poor = { ...s, cash: 5 }
  const pPoor = previewShopAction(poor, { shop: 'sweetsoup', kind: 'buy', option: 'mung_bean' })
  assert.equal(pPoor.ok, false)
  assert.match(pPoor.why, /生煎/)
})

test('SHOP-RULES-4 苏扇手作铺润笔费、首画纪念与每日练习模式', () => {
  const s0 = baseState()
  for (const [tier, cash] of [['good', 8], ['great', 14], ['perfect', 20]]) {
    const p = previewShopAction(s0, { shop: 'suzhoufan', kind: 'minigame', option: tier })
    assert.equal(p.ok, true)
    assert.equal(p.practice, false)
    assert.equal(p.mins, 45)
    assert.equal(p.cash, cash)
    assert.equal(p.energy, -12)
    assert.equal(p.art, 1)
    assert.equal(p.friends, 1)
    assert.equal(p.keepsake, 'suzhou_fan')
  }

  // 次日再画：保留纪念品不重复加好友/纪念品，但仍可获每日画艺+1
  const nextDay = { ...s0, day: 2, keepsakes: ['suzhou_fan'], shopCountsToday: {} }
  const pNext = previewShopAction(nextDay, { shop: 'suzhoufan', kind: 'minigame', option: 'great' })
  assert.equal(pNext.ok, true)
  assert.equal(pNext.art, 1)
  assert.equal(pNext.friends, 0)
  assert.equal(pNext.keepsake, '')

  // 当日已完成正式绘扇后自动切换自由练习模式
  const doneToday = { ...s0, keepsakes: ['suzhou_fan'], shopCountsToday: { 'suzhoufan:minigame': 1 } }
  const pPractice = previewShopAction(doneToday, { shop: 'suzhoufan', kind: 'minigame', option: 'perfect' })
  assert.equal(pPractice.ok, false)
  assert.equal(pPractice.practice, true)
  assert.match(pPractice.why, /练习/)
})

test('SHOP-RULES-5 统一拦截：结局封存、22:00宵禁、缺精力、未知指令', () => {
  const s = baseState()

  const ended = { ...s, ending: '沿河的两份约定' }
  const pEnd1 = previewShopAction(ended, { shop: 'panfried', kind: 'work', option: 'good' })
  assert.equal(pEnd1.ok, false)
  assert.match(pEnd1.why, /封存/)
  const pEnd2 = previewShopAction(ended, { shop: 'suzhoufan', kind: 'minigame', option: 'good' })
  assert.equal(pEnd2.ok, false)
  assert.equal(pEnd2.practice, true)

  const late = { ...s, at: 1290 }
  const pLate = previewShopAction(late, { shop: 'panfried', kind: 'work', option: 'good' })
  assert.equal(pLate.ok, false)
  assert.match(pLate.why, /十点|过夜/)

  const exact22 = { ...s, at: 1260 }
  assert.equal(previewShopAction(exact22, { shop: 'panfried', kind: 'work', option: 'good' }).ok, true)

  const tired = { ...s, energy: 10 }
  const pTired = previewShopAction(tired, { shop: 'panfried', kind: 'work', option: 'good' })
  assert.equal(pTired.ok, false)
  assert.match(pTired.why, /绿豆汤|过夜/)

  const pBad = previewShopAction(s, { shop: 'nope', kind: 'work', option: 'good' })
  assert.equal(pBad.ok, false)
  assert.notEqual(pBad.why, '')
})
