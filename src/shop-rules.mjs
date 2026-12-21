export const FAN_ART_KEY = '18city/suzhou/sample/1/fan'
export const MAX_SHOP_ACTIONS = 126
export const KEEPSAKE_NAMES = {
  suzhou_fan: '平江绘扇'
}

const SWEETS_MENU = [
  {
    id: 'mung_bean',
    name: '薄荷冰绿豆汤',
    mins: 20,
    cash: -8,
    energy: 22,
    desc: '苏式清凉招牌：软糯绿豆配薄荷露、冬瓜糖与红绿丝，一口解乏。',
    bubble: '冰凉薄荷漫开来，整条平江路的风都轻了些。',
    story: '坐在临窗小桌边喝了碗薄荷冰绿豆汤，暑气和脚底的酸胀散了一半。'
  },
  {
    id: 'osmanthus_porridge',
    name: '红糖桂花糖粥',
    mins: 25,
    cash: -10,
    energy: 28,
    desc: '红铜锅里慢熬出的浓稠赤豆米粥，浇一勺金桂糖浆，温润熨帖。',
    bubble: '红糖桂花香往鼻尖钻，胃里瞬间暖融融的。',
    story: '红铜锅盛出一碗红糖桂花糖粥，糯米香里裹着淡淡桂花蜜味。'
  },
  {
    id: 'ceramic_yogurt',
    name: '手工白瓷酸奶',
    mins: 20,
    cash: -12,
    energy: 32,
    desc: '蓝白老式瓷瓶拴着红绳，揭开油纸盖，凝酪清甜微酸。',
    bubble: '厚实绵密的奶香在舌尖化开，像小时候巷口的小卖部。',
    story: '在糖水铺挑了瓶红绳白瓷酸奶，坐看窗外竹影晃了一刻钟。'
  },
  {
    id: 'gorgon_soup',
    name: '桂花鸡头米甜汤',
    mins: 30,
    cash: -18,
    energy: 45,
    desc: '姑苏秋日珍味：颗颗圆润弹牙的鸡头米配清甜糖汤与金桂，元气拉满。',
    bubble: '鸡头米软糯弹牙，桂花糖水清而不腻，一口元气满满！',
    story: '点了一碗费工夫手剥的桂花鸡头米甜汤，细细吃完，精神又足了。'
  }
]

export const SHOPS = {
  panfried: {
    id: 'panfried',
    name: '苏式生煎包铺',
    shortName: '生煎包铺',
    role: '打工',
    badge: '打工',
    actorId: 'shop_E6',
    vid: 'E6_front',
    keeperName: '生煎师傅',
    doorHint: '听声起锅 · 灶台帮工',
    dailyLimit: 2,
    mins: 60,
    energy: -18,
    workTiers: {
      good: {
        cash: 18,
        title: '稳妥出锅',
        comment: '火候还稳得住，客人夸汤汁实在，工钱给你算足。',
        story: '在生煎包铺系上围裙照看了一小时大铁锅，稳稳出锅两轮，挣了 18 币。'
      },
      great: {
        cash: 26,
        title: '酥底刚好',
        comment: '听声收汁很准嘛！底壳金黄脆响，这一锅卖得快，多给你添点赏钱。',
        story: '在生煎包铺听声控火出一锅金黄脆底生煎，师傅夸动作麻利，结算 26 币。'
      },
      perfect: {
        cash: 34,
        title: '满堂焦香',
        comment: '芝麻葱花落锅那一下太漂亮了！连隔壁茶客都闻香排队，顶班工钱拿好！',
        story: '在生煎包铺完美掌勺满堂焦香出锅，芝麻葱花香气飘出半条街，挣了 34 币。'
      }
    }
  },
  sweetsoup: {
    id: 'sweetsoup',
    name: '苏式绿豆汤糖水铺',
    shortName: '绿豆汤铺',
    role: '消费',
    badge: '消费',
    actorId: 'shop_E2',
    vid: 'E2_shop',
    keeperName: '绿豆汤掌柜',
    doorHint: '姑苏甜汤 · 回血小憩',
    menu: SWEETS_MENU,
    menuById: Object.fromEntries(SWEETS_MENU.map(item => [item.id, item]))
  },
  suzhoufan: {
    id: 'suzhoufan',
    name: '苏扇非遗手作铺',
    shortName: '苏扇手作铺',
    role: '剧情',
    badge: '剧情',
    actorId: 'shop_W2a',
    vid: 'W2a',
    keeperName: '苏扇老掌柜',
    doorHint: '空白折扇 · 绘扇描金',
    dailyLimit: 1,
    mins: 45,
    energy: -12,
    fanTiers: {
      good: {
        cash: 8,
        title: '清雅小品',
        comment: '笔墨虽简，倒有几分少年气。先放上木架晾干，这把润笔费拿好。',
        story: '在苏扇手作铺替空白竹骨折扇描摹小桥花影，画艺长进，得润笔费 8 币。'
      },
      great: {
        cash: 14,
        title: '姑苏雅韵',
        comment: '桥身和粉墙檐角画得真秀气，桂花点染也透亮，放在架上准有人问价。',
        story: '在苏扇手作铺画成一柄姑苏雅韵折扇并落款盖印，陈列上木架，得润笔费 14 币。'
      },
      perfect: {
        cash: 20,
        title: '妙笔生花',
        comment: '好笔力！水墨收放得宜，金桂荷韵都活了，阿禾看到这把折扇定会替你高兴。',
        story: '在苏扇手作铺绘成一柄妙笔生花折扇，老掌柜请上正堂木架展示，得润笔费 20 币。'
      }
    }
  }
}

export const SHOP_LIST = [SHOPS.panfried, SHOPS.sweetsoup, SHOPS.suzhoufan]

export function countShopToday(state, shop, kind) {
  return state?.shopCountsToday?.[`${shop}:${kind}`] || 0
}

export function validateShopAction(action) {
  if (!action || typeof action !== 'object') return '未知店铺指令。'
  const { shop, kind, option } = action
  if (typeof shop !== 'string' || !Object.hasOwn(SHOPS, shop)) return '未知店铺。'
  if (shop === 'panfried') {
    if (kind !== 'work') return '生煎包铺仅支持灶台打工。'
    if (!Object.hasOwn(SHOPS.panfried.workTiers, option)) return '未知打工档位。'
    return ''
  }
  if (shop === 'sweetsoup') {
    if (kind !== 'buy') return '绿豆汤铺仅支持点单消费。'
    if (!Object.hasOwn(SHOPS.sweetsoup.menuById, option)) return '未知糖水款式。'
    return ''
  }
  if (shop === 'suzhoufan') {
    if (kind !== 'minigame') return '苏扇铺仅支持画扇体验。'
    if (!Object.hasOwn(SHOPS.suzhoufan.fanTiers, option)) return '未知画扇档位。'
    return ''
  }
  return '未知店铺指令。'
}

export function previewShopAction(state, action) {
  const err = validateShopAction(action)
  if (err) {
    return {
      ok: false,
      why: err,
      practice: false,
      shop: action?.shop ?? '',
      kind: action?.kind ?? '',
      option: action?.option ?? '',
      label: '',
      mins: 0,
      cash: 0,
      energy: 0,
      effectiveEnergy: 0,
      art: 0,
      friends: 0,
      keepsake: '',
      story: '',
      remainingToday: 0,
      fullEnergyNote: ''
    }
  }

  const { shop, kind, option } = action
  const used = countShopToday(state, shop, kind)
  const curEnergy = state?.energy ?? 0
  const curCash = state?.cash ?? 0
  const curAt = state?.at ?? 480
  const keepsakes = Array.isArray(state?.keepsakes) ? state.keepsakes : []

  let mins = 0
  let cash = 0
  let energy = 0
  let label = ''
  let story = ''
  let art = 0
  let friends = 0
  let keepsake = ''
  let remainingToday = Infinity
  let fullEnergyNote = ''

  if (shop === 'panfried') {
    const meta = SHOPS.panfried
    const tier = meta.workTiers[option]
    mins = meta.mins
    cash = tier.cash
    energy = meta.energy
    label = `${meta.shortName} · ${tier.title}`
    story = tier.story
    remainingToday = Math.max(0, meta.dailyLimit - used)
  } else if (shop === 'sweetsoup') {
    const item = SHOPS.sweetsoup.menuById[option]
    mins = item.mins
    cash = item.cash
    energy = item.energy
    label = item.name
    story = item.story
    if (curEnergy >= 100) {
      fullEnergyNote = '精力已满，仍可品尝解馋'
    }
  } else if (shop === 'suzhoufan') {
    const meta = SHOPS.suzhoufan
    const tier = meta.fanTiers[option]
    mins = meta.mins
    cash = tier.cash
    energy = meta.energy
    label = `${meta.shortName} · ${tier.title}`
    story = tier.story
    remainingToday = Math.max(0, meta.dailyLimit - used)
    art = used === 0 ? 1 : 0
    if (!keepsakes.includes('suzhou_fan')) {
      friends = 1
      keepsake = 'suzhou_fan'
    }
  }

  const effectiveEnergy = energy > 0 ? Math.min(energy, Math.max(0, 100 - curEnergy)) : energy

  let why = ''
  let practice = false

  if (state?.ending) {
    why = '这段三日回忆已封存，可在店内自由参观或练习。'
    practice = shop === 'suzhoufan'
  } else if (shop === 'panfried' && used >= SHOPS.panfried.dailyLimit) {
    why = '今天已经在生煎包铺打满两班工了，明早再来吧。'
  } else if (shop === 'suzhoufan' && used >= SHOPS.suzhoufan.dailyLimit) {
    why = '今日已正式绘过一柄苏扇，可免费自由练习画扇。'
    practice = true
  } else if (curAt + mins > 1320) {
    why = '快到十点收铺了，先回大苏州回家过夜吧。'
    practice = shop === 'suzhoufan'
  } else if (energy < 0 && curEnergy + energy < 0) {
    why = '精力不够了，去对面绿豆汤铺歇歇脚，或回家过夜。'
    practice = shop === 'suzhoufan'
  } else if (cash < 0 && curCash + cash < 0) {
    why = '手头的钱不够，去生煎包铺帮会儿工吧。'
  }

  const ok = !why
  return {
    ok,
    why,
    practice,
    shop,
    kind,
    option,
    label,
    mins,
    cash,
    energy,
    effectiveEnergy,
    art: ok ? art : 0,
    friends: ok ? friends : 0,
    keepsake: ok ? keepsake : '',
    story,
    remainingToday,
    fullEnergyNote
  }
}
