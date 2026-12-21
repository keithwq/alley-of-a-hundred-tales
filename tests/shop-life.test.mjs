import test from 'node:test'
import assert from 'node:assert/strict'
import { wake, preview, choose, walked, encode, restore, previewShop, commitShop } from '../src/life.mjs'

test('SHOP-LIFE-1 无店内记录时 encode 逐字节不含 shops 键，兼容旧档', () => {
  const s0 = wake('pingjiang')
  const json0 = encode(s0)
  assert.equal('shops' in JSON.parse(json0), false)
  assert.equal(json0, '{"version":1,"birth":"pingjiang","city":"suzhou","choices":[]}')

  const s1 = choose(s0, preview(s0, 'shop'))
  const json1 = encode(s1)
  assert.equal('shops' in JSON.parse(json1), false)
  assert.deepEqual(restore(json1), s1)
})

test('SHOP-LIFE-2 三店结算联动主线：生煎打工、绿豆汤回血、苏扇解锁面试与跨日重置', () => {
  let s = wake('gusu')

  // 1. 东方之门初始因 art===0 被拦截
  assert.match(preview(s, 'gate').why, /写生|画/)

  // 2. 生煎包铺打工 great (+26 币, -18 精力, +60 分)
  const pWork = previewShop(s, { shop: 'panfried', kind: 'work', option: 'great' })
  assert.equal(pWork.ok, true)
  s = commitShop(s, { shop: 'panfried', kind: 'work', option: 'great', rev: pWork.rev })
  assert.deepEqual([s.cash, s.energy, s.at], [62, 72, 540])
  assert.equal(s.log.length, 1)
  assert.equal(s.log[0].shop, 'panfried')

  // 旧 rev 不可重复提交
  assert.equal(commitShop(s, { shop: 'panfried', kind: 'work', option: 'great', rev: pWork.rev }), s)

  // 3. 绿豆汤铺点桂花鸡头米甜汤 (-18 币, +45 精力截断至 100, +30 分)
  const pBuy = previewShop(s, { shop: 'sweetsoup', kind: 'buy', option: 'gorgon_soup' })
  assert.equal(pBuy.ok, true)
  s = commitShop(s, { shop: 'sweetsoup', kind: 'buy', option: 'gorgon_soup', rev: pBuy.rev })
  assert.deepEqual([s.cash, s.energy, s.at], [44, 100, 570])

  // 4. 苏扇手作铺绘扇 (+20 币, -12 精力, +45 分, art+1, friends+1, keepsakes=['suzhou_fan'])
  const pFan = previewShop(s, { shop: 'suzhoufan', kind: 'minigame', option: 'perfect' })
  assert.equal(pFan.ok, true)
  s = commitShop(s, { shop: 'suzhoufan', kind: 'minigame', option: 'perfect', rev: pFan.rev })
  assert.deepEqual([s.cash, s.energy, s.at, s.art, s.friends], [64, 88, 615, 1, 1])
  assert.deepEqual(s.keepsakes, ['suzhou_fan'])

  // 5. 苏扇画艺 +1 后，大地图东方之门面试解锁
  assert.equal(preview(s, 'gate').why, '')

  // 6. 重载逐字段一致
  const saved = encode(s)
  assert.deepEqual(restore(saved), s)

  // 7. 回家过夜到第 2 天：当日次数清零，但保留纪念品与画艺
  s = choose(s, preview(s, 'home'))
  assert.equal(s.day, 2)
  assert.equal(s.energy, 100)
  assert.deepEqual(s.shopCountsToday, {})
  assert.deepEqual(s.keepsakes, ['suzhou_fan'])
  assert.equal(previewShop(s, { shop: 'panfried', kind: 'work', option: 'good' }).remainingToday, 2)
  assert.equal(previewShop(s, { shop: 'suzhoufan', kind: 'minigame', option: 'good' }).friends, 0)
  assert.equal(previewShop(s, { shop: 'suzhoufan', kind: 'minigame', option: 'good' }).art, 1)
  assert.deepEqual(restore(encode(s)), s)
})

test('SHOP-LIFE-3 散步与糖水回血交错重载零漂移（4组Review边界）', () => {
  // Case A: 开局 90 -> 喝鸡头米满 100 -> 散步耗 92（剩 8）
  let a = wake('gusu')
  a = commitShop(a, { shop: 'sweetsoup', kind: 'buy', option: 'gorgon_soup' })
  a = walked(a, { x: 24, z: -20, distance: 92 * 6 })
  assert.equal(a.energy, 8)
  const ra = restore(encode(a))
  assert.deepEqual(ra, a)
  assert.equal(ra.energy, 8)

  // Case B: 开局 90 -> 打工(-18→72) -> 喝鸡头米(+45→100) -> 散步耗 80（剩 20）
  let b = wake('gusu')
  b = commitShop(b, { shop: 'panfried', kind: 'work', option: 'good' })
  b = commitShop(b, { shop: 'sweetsoup', kind: 'buy', option: 'gorgon_soup' })
  b = walked(b, { x: 24, z: -20, distance: 80 * 6 })
  assert.equal(b.energy, 20)
  const rb = restore(encode(b))
  assert.deepEqual(rb, b)
  assert.equal(rb.energy, 20)

  // Case C: 开局 90 -> 散步 20 至 (24,-20) -> 喝鸡头米(+45→100, 保留 spot) -> 散步 30 至 (26,-15)（剩 70）
  let c = wake('gusu')
  c = walked(c, { x: 24, z: -20, distance: 20 * 6 })
  c = commitShop(c, { shop: 'sweetsoup', kind: 'buy', option: 'gorgon_soup' })
  assert.deepEqual(c.spot, { x: 24, z: -20 })
  assert.equal(c.walk, undefined)
  c = walked(c, { x: 26, z: -15, distance: 30 * 6 })
  assert.equal(c.energy, 70)
  assert.equal(c.spot, undefined)
  const rc = restore(encode(c))
  assert.deepEqual(rc, c)
  assert.equal(rc.energy, 70)

  // Case D: 散步至 (24,-20) -> 喝绿豆汤 -> 不再散步 -> 重载后保留 spot
  let d = wake('gusu')
  d = walked(d, { x: 24, z: -20, distance: 20 * 6 })
  d = commitShop(d, { shop: 'sweetsoup', kind: 'buy', option: 'mung_bean' })
  const rd = restore(encode(d))
  assert.deepEqual(rd, d)
  assert.deepEqual(rd.spot, { x: 24, z: -20 })
  assert.equal(rd.walk, undefined)
})

test('SHOP-LIFE-4 三日高频消费不误杀（55次<=126），越界与篡改存档严格拒绝', () => {
  let s = wake('gusu')
  // 给足初始资金通过合法打工：3 天每天两班 perfect = 6 * 34 = +204 币，期间高频喝薄荷冰绿豆汤（-8币/+20分）
  let count = 0
  for (let d = 1; d <= 3; d++) {
    s = commitShop(s, { shop: 'panfried', kind: 'work', option: 'perfect' }); count++
    s = commitShop(s, { shop: 'panfried', kind: 'work', option: 'perfect' }); count++
    // 每天 17 次 20 分钟甜汤 = 340 分钟（480+120+340=940 <= 1320），总计 19*3 = 57 次店内行动
    for (let k = 0; k < 17; k++) {
      s = commitShop(s, { shop: 'sweetsoup', kind: 'buy', option: 'mung_bean' })
      count++
    }
    if (d < 3) s = choose(s, preview(s, 'home'))
  }
  assert(count >= 55 && count <= 126, '行动数应落在 [55, 126]: ' + count)
  assert.deepEqual(restore(encode(s)), s)

  // 超过 126 条上限必须拒绝
  const over = Array.from({ length: 127 }, () => ({ step: 0, shop: 'sweetsoup', kind: 'buy', option: 'mung_bean' }))
  assert.throws(() => restore(JSON.stringify({ version: 1, city: 'suzhou', choices: [], shops: over })), /店内记录不符/)

  // 非单调 step、越界 step、超精力 entry.walk、非法 option、结局后行动均拒绝
  assert.throws(() => restore(JSON.stringify({
    version: 1, city: 'suzhou', choices: ['shop'],
    shops: [
      { step: 1, shop: 'panfried', kind: 'work', option: 'good' },
      { step: 0, shop: 'panfried', kind: 'work', option: 'good' }
    ]
  })), /店内记录不符/)

  assert.throws(() => restore(JSON.stringify({
    version: 1, city: 'suzhou', choices: [],
    shops: [{ step: 1, shop: 'panfried', kind: 'work', option: 'good' }]
  })), /店内记录不符/)

  assert.throws(() => restore(JSON.stringify({
    version: 1, city: 'suzhou', choices: [],
    shops: [{ step: 0, shop: 'sweetsoup', kind: 'buy', option: 'mung_bean', walk: { x: 24, z: -20, spent: 95 } }]
  })), /店内记录不符/)

  assert.throws(() => restore(JSON.stringify({
    version: 1, city: 'suzhou', choices: [],
    shops: [{ step: 0, shop: 'sweetsoup', kind: 'buy', option: 'bad_item' }]
  })), /店内记录不符/)

  assert.throws(() => restore(JSON.stringify({
    version: 1, city: 'suzhou', choices: ['home', 'home', 'home'],
    shops: [{ step: 3, shop: 'panfried', kind: 'work', option: 'good' }]
  })), /店内记录不符/)
})
