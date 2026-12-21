import { UI_TEXT, tx } from './i18n.mjs'

export const WORLD_SAVE_KEY = 'alley_of_a_hundred_tales/world/v2'
export const ALMANAC_SAVE_KEY = 'alley_of_a_hundred_tales/almanac/v2'
export const FAN_ART_SAVE_KEY = 'alley_of_a_hundred_tales/fan_art/v2'

export const TIME_PERIODS = ['dawn', 'afternoon', 'dusk', 'night']

export function getPeriodForMinutes(minutes) {
  const m = ((minutes % 1440) + 1440) % 1440
  if (m >= 330 && m < 660) return 'dawn'       // 05:30 - 10:59 晨市烟火
  if (m >= 660 && m < 990) return 'afternoon'  // 11:00 - 16:29 午后暖阳
  if (m >= 990 && m < 1170) return 'dusk'      // 16:30 - 19:29 橘金黄昏
  return 'night'                               // 19:30 - 05:29 红灯笼夜巷
}

export function formatClock(minutes) {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440
  const hh = String(Math.floor(m / 60)).padStart(2, '0')
  const mm = String(m % 60).padStart(2, '0')
  return `${hh}:${mm}`
}

export function totalWorldMinutes(state) {
  return (state.day - 1) * 1440 + state.minutes
}

function pickWeatherForTurn(day, period) {
  const roll = (day * 7 + TIME_PERIODS.indexOf(period) * 3) % 5
  if (roll === 1) return 'mist'
  if (roll === 3) return 'osmanthus'
  return 'clear'
}

export function createInitialWorldState({ origin = 'wanderer', tier = 'full' } = {}) {
  const validOrigin = Object.hasOwn(UI_TEXT.origins, origin) ? origin : 'wanderer'
  const minutes = 495 // 08:15 晨市开场，直入平江路 1:1 实景桂花小院门庭
  return {
    version: 2,
    tier: tier === 'demo' ? 'demo' : 'full',
    rev: 1,
    origin: validOrigin,
    day: 1,
    minutes,
    period: getPeriodForMinutes(minutes),
    weather: 'clear',
    stage: 'pingjiang_street',
    locationId: 'pingjiang_street',
    cash: 180,
    energy: 92,
    identityTags: ['newcomer'],
    rumors: [],
    reputation: {
      streetWarmth: 12, // 街坊人情
      craftGrace: 0,    // 雅艺风评
      tradeWit: 0,      // 商贾眼力
      eastTrust: 0,     // 新城履约
      alleyGrit: 0      // 暗巷胆识
    },
    npcMemory: {},
    completedEvents: [],
    activeDilemma: null,
    worldMutations: {
      shopLease: {
        leased: false,
        presetId: null,
        titleZh: '吉铺招租',
        titleEn: 'FOR LEASE',
        subZh: '临河旺铺 · 寻有缘掌柜',
        subEn: 'Canal Storefront · Inquire Within'
      },
      waterBill: {
        listed: false,
        titleZh: '今日书目 · 玉蜻蜓',
        titleEn: 'Today: Jade Dragonfly',
        subZh: '临水评弹 · 午后开锣',
        subEn: 'Waterside Pingtan Stage'
      },
      fanDisplayed: false,
      shopDecor: {
        celadonPaperweight: false,
        clayPipa: false,
        lanternPair: false
      },
      curioScrollUnfurled: false,
      boatLotusLit: false,
      eastExhibitInstalled: false
    },
    visitedSpaces: ['pingjiang_street'],
    chronicle: [
      {
        day: 1,
        timeText: '08:15',
        period: 'dawn',
        locationId: 'pingjiang_street',
        title: {
          zh: '桂花小院的第一个清晨',
          en: 'First Morning by Osmanthus Courtyard'
        },
        text: {
          zh: '推开平江路桂花小院的木门，青石板还带着水巷晨雾。没有倒计时的催促，往南是热气腾腾的生煎铺与评弹茶馆，过相门乘几站地铁便是金鸡湖畔的青白瓷天际线。',
          en: 'You push open the timber gate onto Pingjiang Road while canal mist still clings to the flagstones. No countdown clocks—southward lie steaming bun skillets and Pingtan teahouses; a few metro stops east rises the celadon skyline of Jinji Lake.'
        }
      }
    ]
  }
}

export function expireDilemmaIfNeeded(state) {
  const d = state.activeDilemma
  if (!d || d.status !== 'active') return state
  if (totalWorldMinutes(state) <= d.deadlineTotalMins) return state

  const nextTags = state.identityTags.includes('tea_regular')
    ? [...state.identityTags]
    : [...state.identityTags, 'tea_regular']
  const nextRumors = state.rumors.includes('rumor_curio_seal')
    ? [...state.rumors]
    : [...state.rumors, 'rumor_curio_seal']

  return {
    ...state,
    rev: state.rev + 1,
    identityTags: nextTags,
    rumors: nextRumors,
    reputation: {
      ...state.reputation,
      streetWarmth: state.reputation.streetWarmth + 10,
      craftGrace: state.reputation.craftGrace + 8,
      eastTrust: Math.max(-20, state.reputation.eastTrust - 8)
    },
    npcMemory: {
      ...state.npcMemory,
      boss_call_choice: 'stayed_in_pingjiang',
      teahouse_neighbor_unlocked: true
    },
    activeDilemma: {
      ...d,
      status: 'expired_stayed_west'
    },
    chronicle: [
      ...state.chronicle,
      {
        day: state.day,
        timeText: formatClock(state.minutes),
        period: state.period,
        locationId: state.locationId,
        title: {
          zh: '用脚投票 · 稳坐水巷听完一折书',
          en: 'Voted With Your Feet · Stayed for the Ballad'
        },
        text: {
          zh: '东面写字楼催开会的时限已过。你没有起身去赶相门地铁，而是任凭河风吹凉茶盏；邻桌一位摇折扇的旧书商冲你举杯一笑，递来一条旧书古玩铺的私下门路。',
          en: 'The lakeside boardroom deadline came and went. Instead of sprinting for Xiangmen Metro, you stayed by the canal window until the pipa faded—earning an approving nod and an off-market curio lead from the collector at the next table.'
        }
      }
    ]
  }
}

export function advanceWorldTime(state, deltaMinutes, { energyDelta = 0, cashDelta = 0 } = {}) {
  const step = Math.max(0, Math.round(deltaMinutes || 0))
  const rawTotal = state.minutes + step
  const dayGain = Math.floor(rawTotal / 1440)
  const nextDay = state.day + dayGain
  const nextMinutes = ((rawTotal % 1440) + 1440) % 1440
  const nextPeriod = getPeriodForMinutes(nextMinutes)
  const nextWeather = (nextPeriod !== state.period || dayGain > 0)
    ? pickWeatherForTurn(nextDay, nextPeriod)
    : state.weather

  const updated = {
    ...state,
    rev: state.rev + 1,
    day: nextDay,
    minutes: nextMinutes,
    period: nextPeriod,
    weather: nextWeather,
    cash: state.cash + cashDelta,
    energy: Math.max(0, Math.min(100, state.energy + energyDelta))
  }
  return expireDilemmaIfNeeded(updated)
}

export function applyWalkStep(state, distanceMeters) {
  if (!Number.isFinite(distanceMeters) || distanceMeters <= 0) return state
  const drain = Math.min(state.energy, distanceMeters * 0.04)
  return {
    ...state,
    energy: Math.max(8, Number((state.energy - drain).toFixed(2)))
  }
}

export function recordSpaceVisit(state, locationId, stage = state.stage) {
  const visited = state.visitedSpaces.includes(locationId)
    ? state.visitedSpaces
    : [...state.visitedSpaces, locationId]
  let next = {
    ...state,
    rev: state.rev + 1,
    stage,
    locationId,
    visitedSpaces: visited
  }
  next = expireDilemmaIfNeeded(next)
  return next
}

export function applyDramaEffects(state, effects = {}) {
  let next = { ...state, rev: state.rev + 1 }

  if (typeof effects.mins === 'number' && effects.mins > 0) {
    next = advanceWorldTime(next, effects.mins)
  }
  if (typeof effects.cash === 'number') {
    next.cash = next.cash + effects.cash
  }
  if (typeof effects.energy === 'number') {
    next.energy = Math.max(0, Math.min(100, next.energy + effects.energy))
  }
  if (typeof effects.origin === 'string' && Object.hasOwn(UI_TEXT.origins, effects.origin)) {
    next.origin = effects.origin
  }
  if (Array.isArray(effects.addTags)) {
    const set = new Set(next.identityTags)
    for (const t of effects.addTags) set.add(t)
    next.identityTags = [...set]
  }
  if (Array.isArray(effects.addRumors)) {
    const set = new Set(next.rumors)
    for (const r of effects.addRumors) set.add(r)
    next.rumors = [...set]
  }
  if (effects.rep && typeof effects.rep === 'object') {
    next.reputation = { ...next.reputation }
    for (const [k, v] of Object.entries(effects.rep)) {
      if (typeof v === 'number') {
        next.reputation[k] = (next.reputation[k] || 0) + v
      }
    }
  }
  if (effects.memory && typeof effects.memory === 'object') {
    next.npcMemory = { ...next.npcMemory, ...effects.memory }
  }
  if (typeof effects.completeEvent === 'string' && !next.completedEvents.includes(effects.completeEvent)) {
    next.completedEvents = [...next.completedEvents, effects.completeEvent]
  }
  if (effects.startDilemma) {
    const nowTotal = totalWorldMinutes(next)
    next.activeDilemma = {
      id: effects.startDilemma.id,
      targetLocationId: effects.startDilemma.targetLocationId,
      startedTotalMins: nowTotal,
      deadlineTotalMins: nowTotal + (effects.startDilemma.windowMins || 50),
      title: effects.startDilemma.title,
      desc: effects.startDilemma.desc,
      status: 'active'
    }
  }
  if (effects.resolveDilemma) {
    if (next.activeDilemma) {
      next.activeDilemma = {
        ...next.activeDilemma,
        status: effects.resolveDilemma
      }
    }
  }
  if (effects.clearDilemma) {
    next.activeDilemma = null
  }
  if (effects.mutateShopLease) {
    next.worldMutations = {
      ...next.worldMutations,
      shopLease: {
        ...next.worldMutations.shopLease,
        ...effects.mutateShopLease
      }
    }
  }
  if (effects.mutateWaterBill) {
    next.worldMutations = {
      ...next.worldMutations,
      waterBill: {
        ...next.worldMutations.waterBill,
        ...effects.mutateWaterBill
      }
    }
  }
  if (typeof effects.fanDisplayed === 'boolean') {
    next.worldMutations = {
      ...next.worldMutations,
      fanDisplayed: effects.fanDisplayed
    }
  }
  if (effects.mutateShopDecor) {
    next.worldMutations = {
      ...next.worldMutations,
      shopDecor: {
        ...next.worldMutations.shopDecor,
        ...effects.mutateShopDecor
      }
    }
  }
  if (typeof effects.curioScrollUnfurled === 'boolean') {
    next.worldMutations = { ...next.worldMutations, curioScrollUnfurled: effects.curioScrollUnfurled }
  }
  if (typeof effects.boatLotusLit === 'boolean') {
    next.worldMutations = { ...next.worldMutations, boatLotusLit: effects.boatLotusLit }
  }
  if (typeof effects.eastExhibitInstalled === 'boolean') {
    next.worldMutations = { ...next.worldMutations, eastExhibitInstalled: effects.eastExhibitInstalled }
  }
  if (effects.chronicle) {
    next.chronicle = [
      ...next.chronicle,
      {
        day: next.day,
        timeText: formatClock(next.minutes),
        period: next.period,
        locationId: next.locationId,
        title: effects.chronicle.title,
        text: effects.chronicle.text
      }
    ]
  }

  return expireDilemmaIfNeeded(next)
}

export function getStreetStandingSummary(state, lang = 'zh') {
  const r = state.reputation
  if (state.identityTags.includes('shopkeeper')) {
    return lang === 'en'
      ? `Canal Shopkeeper (${state.worldMutations.shopLease.titleEn})`
      : `临河坐堂掌柜（${state.worldMutations.shopLease.titleZh}）`
  }
  if (state.identityTags.includes('pingtan_artist')) {
    return lang === 'en' ? 'Listed Pingtan Stage Artist' : '临水书场挂牌艺人'
  }
  if (state.identityTags.includes('canal_merchant')) {
    return lang === 'en' ? 'Trusted Cross-City Curio Broker' : '双城古玩风物行商'
  }
  if (state.identityTags.includes('alley_fixer')) {
    return lang === 'en' ? 'Night-Alley Fixer of Pingjiang' : '夜巷识途江湖人'
  }
  if (state.identityTags.includes('east_commuter')) {
    return lang === 'en' ? 'Jinji Lake — Pingjiang Commuter' : '古今双城上班族'
  }
  if (r.streetWarmth >= 24) {
    return lang === 'en' ? 'Beloved Alley Regular' : '平江街坊热络熟客'
  }
  return tx(UI_TEXT.identities.newcomer.title, lang)
}

export function getNeighborDiscount(state) {
  if (state.reputation.streetWarmth >= 26) return 2
  if (state.reputation.streetWarmth >= 18) return 1
  return 0
}

export function encodeWorldState(state) {
  return JSON.stringify(state)
}

export function restoreWorldState(rawText, fallbackOpts = {}) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return createInitialWorldState(fallbackOpts)
  }
  const parsed = JSON.parse(rawText)
  if (!parsed || parsed.version !== 2 || typeof parsed.day !== 'number' || typeof parsed.minutes !== 'number') {
    throw new Error('Incompatible world save version')
  }
  const base = createInitialWorldState({
    origin: parsed.origin,
    tier: fallbackOpts.tier ?? parsed.tier
  })
  return {
    ...base,
    ...parsed,
    tier: fallbackOpts.tier ?? parsed.tier ?? 'full',
    period: getPeriodForMinutes(parsed.minutes),
    reputation: { ...base.reputation, ...(parsed.reputation || {}) },
    worldMutations: {
      shopLease: { ...base.worldMutations.shopLease, ...(parsed.worldMutations?.shopLease || {}) },
      waterBill: { ...base.worldMutations.waterBill, ...(parsed.worldMutations?.waterBill || {}) },
      fanDisplayed: Boolean(parsed.worldMutations?.fanDisplayed),
      shopDecor: { ...base.worldMutations.shopDecor, ...(parsed.worldMutations?.shopDecor || {}) },
      curioScrollUnfurled: Boolean(parsed.worldMutations?.curioScrollUnfurled),
      boatLotusLit: Boolean(parsed.worldMutations?.boatLotusLit),
      eastExhibitInstalled: Boolean(parsed.worldMutations?.eastExhibitInstalled)
    }
  }
}

export function getStreetWhisperHint(state, lang = 'zh') {
  const m = state.npcMemory || {}
  const chain = m.chain_masquerade_stage || 0
  if (chain === 1) {
    return lang === 'en'
      ? 'Alley wind: Third Brother Lu mentioned a split Imperial fan scroll—Broker Xu at Pine-Shadow Curios knows the other half.'
      : '街巷风声：陆三哥提起散落两处的《双面绣贡扇》真芯，松影古玩铺的许掌柜或许知晓下落'
  }
  if (chain === 2) {
    return lang === 'en'
      ? 'Alley wind: The verified scroll is ready—Auntie Shen’s sculling boat at Qilin Pier can slip it toward Xiangmen.'
      : '街巷风声：双面绣画芯已验明，东麒麟桥埠的沈船娘正候着护送水路过桥'
  }
  if (chain === 3) {
    return lang === 'en'
      ? 'Alley wind: Across Jinji Lake, Curator Clara awaits the Dual-Glaze Night unveiling at the Celadon Pavilion.'
      : '街巷风声：画匣已出相门，东面金鸡湖滨青白瓷展厅正静候《古今双面夜》揭幕'
  }
  if (state.worldMutations?.shopLease?.leased) {
    const s1 = m.arc_sulan_stage || 0, s2 = m.arc_aning_stage || 0, s3 = m.arc_folio_stage || 0
    if (s1 < 3 || s2 < 3 || s3 < 3) {
      return lang === 'en'
        ? `Alley wind: Familiar regulars still drop by ${state.worldMutations.shopLease.titleEn} as the days turn.`
        : `街巷风声：「${state.worldMutations.shopLease.titleZh}」木匾已挂稳，老熟客们隔三差五还会登门续话`
    }
  }
  if ((state.period === 'night' || state.period === 'dusk') && !chain) {
    return lang === 'en'
      ? 'Alley wind: Red lanterns ripple on the canal—deep in the mossy back alley, the amber lamp is glowing.'
      : '街巷风声：河面红灯笼亮了，悬桥背街暗巷那盏琥珀小灯似乎有人影对坐'
  }
  if (!state.completedEvents?.includes('panfried_gossip_heard')) {
    return lang === 'en'
      ? 'Alley wind: Morning-tea neighbors at Shen’s Bun Shop are chatting over ginger vinegar.'
      : '街巷风声：沈记生煎铺的早茶拼桌旁，老街坊们正就着香醋闲聊街面新鲜事'
  }
  return lang === 'en'
    ? 'Alley wind: Oars creak along Pingjiang while Metro Line 1 hums four stops east to Jinji Lake.'
    : '街巷风声：西面平江橹声慢，东面相门乘地铁四站即达金鸡湖青白瓷长廊'
}

export function createEmptyAlmanac() {
  return {
    version: 2,
    unlockedIdentities: ['newcomer'],
    visitedSpaces: ['pingjiang_street'],
    completedEvents: []
  }
}

export function mergeAlmanac(almanac, state) {
  const base = almanac && almanac.version === 2 ? almanac : createEmptyAlmanac()
  return {
    version: 2,
    unlockedIdentities: [...new Set([...base.unlockedIdentities, ...(state.identityTags || [])])],
    visitedSpaces: [...new Set([...base.visitedSpaces, ...(state.visitedSpaces || [])])],
    completedEvents: [...new Set([...base.completedEvents, ...(state.completedEvents || [])])]
  }
}
