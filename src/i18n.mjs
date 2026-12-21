export const LANG_KEY = 'alley_of_a_hundred_tales/lang'

const SUPPORTED = new Set(['zh', 'en'])

function detectInitialLang() {
  if (typeof window !== 'undefined') {
    try {
      const urlLang = new URLSearchParams(window.location.search).get('lang')
      if (urlLang && SUPPORTED.has(urlLang.toLowerCase())) return urlLang.toLowerCase()
    } catch {}
    try {
      const saved = window.localStorage?.getItem(LANG_KEY)
      if (saved && SUPPORTED.has(saved)) return saved
    } catch {}
  }
  return 'zh'
}

let currentLang = detectInitialLang()
const listeners = new Set()

export function getLang() {
  return currentLang
}

export function setLang(next) {
  const clean = SUPPORTED.has(next) ? next : 'zh'
  if (clean === currentLang) return currentLang
  currentLang = clean
  if (typeof window !== 'undefined') {
    try { window.localStorage?.setItem(LANG_KEY, currentLang) } catch {}
    if (typeof document !== 'undefined') {
      document.documentElement.lang = currentLang === 'en' ? 'en' : 'zh-CN'
    }
  }
  for (const fn of listeners) fn(currentLang)
  return currentLang
}

export function toggleLang() {
  return setLang(currentLang === 'zh' ? 'en' : 'zh')
}

export function onLangChange(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function tx(value, lang = currentLang) {
  if (value == null) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'function') return value(lang)
  if (typeof value === 'object') return value[lang] ?? value.zh ?? value.en ?? ''
  return String(value)
}

export const UI_TEXT = {
  gameTitle: { zh: '水巷百事', en: 'Alley of a Hundred Tales' },
  sealMain: { zh: '水巷', en: 'ALLEY' },
  sealSub: { zh: '百事', en: 'TALES' },
  demoBadge: { zh: '网页试玩版 Demo', en: 'Browser Demo' },
  fullBadge: { zh: '完整典藏架构', en: 'Complete Edition' },
  dayFmt: {
    zh: d => `第 ${d} 日`,
    en: d => `Day ${d}`
  },
  cashFmt: {
    zh: n => `${n} 文银钱`,
    en: n => `¥${n}`
  },
  energyFmt: {
    zh: n => `气力 ${Math.round(n)}`,
    en: n => `Stamina ${Math.round(n)}`
  },
  periods: {
    dawn: { zh: '晨市烟火', en: 'Morning Mist' },
    afternoon: { zh: '午后暖阳', en: 'Afternoon Sun' },
    dusk: { zh: '橘金黄昏', en: 'Golden Dusk' },
    night: { zh: '红灯笼夜巷', en: 'Red-Lantern Night' }
  },
  weather: {
    clear: { zh: '晴光', en: 'Crisp Sky' },
    mist: { zh: '水巷微雾', en: 'Canal Mist' },
    osmanthus: { zh: '桂香晚风', en: 'Osmanthus Breeze' }
  },
  stages: {
    pingjiang_street: { zh: '平江路 · 千年水巷', en: 'Pingjiang Rd · Historic Water-Alley' },
    east_promenade: { zh: '金鸡湖西 · 青白瓷新城', en: 'Jinji Lake West · Celadon New City' },
    macro_transit: { zh: '轨交一号线 · 跨城天际线', en: 'Metro Line 1 · Cross-City Skyline' }
  },
  hud: {
    almanac: { zh: '姑苏履历', en: 'Life Almanac' },
    transitToEast: { zh: '乘地铁去东面新城', en: 'Metro to East New City' },
    transitToWest: { zh: '乘地铁回平江水巷', en: 'Metro to Pingjiang Alley' },
    skylinePeek: { zh: '相门东望·古今同框', en: 'Xiangmen Dual Skyline' },
    followCam: { zh: '跟随主角', en: 'Follow' },
    timeAdvance: { zh: '闲步小憩 (+2h)', en: 'Stroll & Linger (+2h)' },
    soundOn: { zh: '声景 开', en: 'Audio On' },
    soundOff: { zh: '声景 静', en: 'Muted' },
    langBtn: { zh: 'EN', en: '中文' },
    exitRoom: { zh: '← 推门出屋', en: '← Step Outside' },
    enterDoor: { zh: '推门入内', en: 'Step Inside' },
    lockedDoor: { zh: '查看门禁详情', en: 'Inspect Locked Door' },
    talkInteract: { zh: '搭话 / 察看', en: 'Approach' },
    controlsStreet: {
      zh: '点击地面或掌柜寻路 · Shift 快走 · 右键/Q/R 转视角 · 滚轮缩放 · E 推门/搭话',
      en: 'Click ground/NPC to walk · Shift sprint · Right-drag or Q/R orbit · Scroll zoom · E interact'
    },
    controlsRoom: {
      zh: '点击地板或人物搭话 · 数字键 1-4 快捷选对话 · 右键/Q/R 转视角 · Esc 推门出屋',
      en: 'Click floor or NPC to talk · Keys 1-4 quick choice · Right-drag or Q/R orbit · Esc step out'
    }
  },
  origins: {
    wanderer: {
      name: { zh: '远道旅居人', en: 'Distant Sojourner' },
      desc: {
        zh: '带着一只旧皮箱在平江路桂花小院租下阁楼，不赶归期，看水巷与新城如何把日子酿出滋味。',
        en: 'Arrived with one suitcase and rented a loft in Osmanthus Courtyard—no return ticket, ready to see who you become between canal and skyline.'
      }
    },
    expat: {
      name: { zh: '异国驻留客', en: 'Global Resident' },
      desc: {
        zh: '跨洋来到苏州定居，白天与金鸡湖写字楼打交道，傍晚却总爱钻进平江路的茶馆与旧书铺。',
        en: 'Crossed oceans to settle in Suzhou—bridging lakeside boardrooms by day and candlelit Pingjiang teahouses by night.'
      }
    },
    returnee: {
      name: { zh: '江南倦游归客', en: 'Jiangnan Returnee' },
      desc: {
        zh: '在外漂泊多年后搬回姑苏老城，既认得水牌上的老评弹调门，也熟稔东面新城的商业脉搏。',
        en: 'Back in Gusu after years away, fluent in both traditional Pingtan stage bills and the pulse of the eastern business district.'
      }
    }
  },
  identities: {
    newcomer: {
      title: { zh: '平江新邻', en: 'Alley Newcomer' },
      desc: { zh: '刚住进桂花小院阁楼，街坊们正打量这位新邻居的脾性。', en: 'Freshly settled in Osmanthus Courtyard; the alley is still learning your stride.' }
    },
    tea_regular: {
      title: { zh: '早茶熟面孔', en: 'Morning-Tea Regular' },
      desc: { zh: '常在生煎铺与糖水铺搭桌听闲话，市井风声总能比旁人早听半拍。', en: 'A familiar face over steaming buns—street rumors reach your ears first.' }
    },
    east_commuter: {
      title: { zh: '双城上班族', en: 'Dual-City Professional' },
      desc: { zh: '在金鸡湖青白瓷写字楼接下项目，几站地铁往返于现代方案与古城烟火之间。', en: 'Balancing sleek Jinji Lake pitches with unhurried evenings back along the canal.' }
    },
    pingtan_artist: {
      title: { zh: '书场挂牌艺人', en: 'Listed Pingtan Artist' },
      desc: { zh: '临水茶馆的木制水牌正式挂上了你的曲目，琵琶三弦一响便有熟客捧场。', en: 'Your stage piece hangs proudly on the Waterside Teahouse wooden bill.' }
    },
    shopkeeper: {
      title: { zh: '平江坐堂掌柜', en: 'Pingjiang Shopkeeper' },
      desc: { zh: '盘下了平江路临河铺面并挂起自定木雕店招，迎送三教九流各有故事的客人。', en: 'Leased a canal-side storefront under your own carved wooden plaque, hosting colorful regulars.' }
    },
    canal_merchant: {
      title: { zh: '双城风物行商', en: 'Cross-City Curio Merchant' },
      desc: { zh: '眼力毒辣，把平江旧书古玩与苏工雅器牵线到东面湖滨展厅，赚得体面差价。', en: 'Sharp-eyed broker connecting hidden Pingjiang curios with modern lakeside collectors.' }
    },
    alley_fixer: {
      title: { zh: '夜巷江湖客', en: 'Night-Alley Fixer' },
      desc: { zh: '认得悬桥暗巷深夜才亮起的琥珀灯号，替街坊摆平台面下难言的旧账与门路。', en: 'Trusted past midnight where the amber alley lantern glows, settling off-the-books Tangled debts.' }
    }
  }
}
