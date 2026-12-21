import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { UI_TEXT, getLang, setLang, tx } from '../src/i18n.mjs'
import {
  createInitialWorldState,
  advanceWorldTime,
  applyDramaEffects,
  getStreetWhisperHint,
  encodeWorldState,
  restoreWorldState,
  mergeAlmanac,
  createEmptyAlmanac
} from '../src/world-state.mjs'
import {
  SPACES,
  WEST_SPACE_LIST,
  EAST_SPACE_LIST,
  isSpaceAccessible,
  buildSpatialDrama,
  commitSweetSoupOrder
} from '../src/drama-engine.mjs'
import { ALL_INTERIOR_IDS, buildShopInterior } from '../src/shop-interiors.mjs'
import { buildEastModernSlice } from '../src/east-slice.mjs'

function makeDummyTexBank() {
  const names = ['hero_18', 'hero_18_stepA', 'hero_18_stepB', 'shopkeeper', 'hanfu_girl', 'tea_tourist', 'suzhou_uncle', 'boatman']
  return Object.fromEntries(names.map(n => [n, new THREE.Texture()]))
}

test('REDLINE-1 七条否决红线检查：无重生18岁/无三天或十五天剧终上限/无22:00宵禁/无第二个古镇/无现实卖票货架', () => {
  const html = readFileSync('src/page.html', 'utf8')
  assert.doesNotMatch(html, /重生18岁|高考暑假|旧信/)
  assert.match(html, /Alley of a Hundred Tales · 水巷百事/)

  let s = createInitialWorldState()
  assert.equal(s.stage, 'pingjiang_street', '开局首帧必须直入平江路 1:1 实景')
  for (let d = 0; d < 30; d++) {
    s = advanceWorldTime(s, 1440)
  }
  assert.equal(s.day, 31)
  assert.equal(s.ending, undefined)

  const toLateNight = (23 * 60 + 15) - s.minutes + 1440
  s = advanceWorldTime(s, toLateNight)
  assert.equal(s.period, 'night')
  const nightAlleyDrama = buildSpatialDrama('back_alley', 'lantern_nook', s)
  assert.ok(nightAlleyDrama)
  assert.match(nightAlleyDrama.nodes.root.title.zh, /琥珀夜灯/)

  assert.equal(WEST_SPACE_LIST.length, 9)
  assert.equal(EAST_SPACE_LIST.length, 2)
  for (const sp of Object.values(SPACES)) {
    assert.doesNotMatch(sp.name.zh, /山塘|同里|周庄|电子票|实体商城/)
  }
})

test('DRAMA-1 跨空间戏剧拉扯与“用脚投票”：下午茶馆来电 → 赶地铁去东面会议室 vs 稳坐平江逾时奇遇', () => {
  const s0 = createInitialWorldState()
  const teaDrama = buildSpatialDrama('teahouse', 'window_tea', s0)
  const triggerChoice = teaDrama.nodes.root.choices.find(c => c.id === 'accept_spatial_dilemma')
  assert.ok(triggerChoice, '茶馆临水茶座应包含跨城来电分岔')

  const sCalling = applyDramaEffects(s0, triggerChoice.effects)
  assert.equal(sCalling.activeDilemma?.id, 'dilemma_boss_call')
  assert.equal(sCalling.activeDilemma?.status, 'active')

  const sCommuted = advanceWorldTime(sCalling, 20)
  assert.equal(sCommuted.activeDilemma.status, 'active')
  const eastBoardDrama = buildSpatialDrama('east_office', 'board_table', sCommuted)
  const pitchChoice = eastBoardDrama.nodes.root.choices.find(c => c.id === 'pitch_success')
  assert.ok(pitchChoice, '按时抵达东面写字楼会议室应激活主讲立项分支')
  const sEastPro = applyDramaEffects(sCommuted, pitchChoice.effects)
  assert.ok(sEastPro.identityTags.includes('east_commuter'))
  assert.equal(sEastPro.activeDilemma.status, 'arrived_east_office')

  const sStayed = advanceWorldTime(sCalling, 70)
  assert.equal(sStayed.activeDilemma.status, 'expired_stayed_west')
  assert.equal(sStayed.npcMemory.boss_call_choice, 'stayed_in_pingjiang')
  assert.ok(sStayed.rumors.includes('rumor_curio_seal'))
})

test('DRAMA-2 蝴蝶效应与 3D 空间外观联动：盘店换木雕店招、登台挂书场水牌、小游戏可跳过剧情直通', () => {
  let s = createInitialWorldState({ tier: 'full' })

  const pf = buildSpatialDrama('panfried', 'work', s)
  const pfSkip = pf.nodes.root.choices.find(c => c.id === 'skip_minigame_story')
  assert.ok(pfSkip)
  s = applyDramaEffects(s, pfSkip.effects)
  assert.ok(s.cash > 180)

  const fan = buildSpatialDrama('suzhoufan', 'craft', s)
  const fanSkip = fan.nodes.root.choices.find(c => c.id === 'story_fan_skip')
  assert.ok(fanSkip)
  s = applyDramaEffects(s, fanSkip.effects)
  assert.equal(s.worldMutations.fanDisplayed, true)

  const leaseTree = buildSpatialDrama('lease_shop', 'counter', s)
  const openTeaShop = leaseTree.nodes.root.choices.find(c => c.id === 'lease_tea_vessel')
  assert.ok(openTeaShop && !openTeaShop.disabled)
  s = applyDramaEffects(s, openTeaShop.effects)
  assert.ok(s.identityTags.includes('shopkeeper'))
  assert.equal(s.worldMutations.shopLease.leased, true)
  assert.equal(s.worldMutations.shopLease.titleZh, '听雨茶器肆')

  const hostedTree = buildSpatialDrama('lease_shop', 'counter', s)
  assert.match(hostedTree.nodes.root.speaker.zh, /进店客人/)

  const billTree = buildSpatialDrama('teahouse', 'water_bill', s)
  const debut = billTree.nodes.root.choices.find(c => c.id === 'audition_jade')
  s = applyDramaEffects(s, debut.effects)
  assert.ok(s.identityTags.includes('pingtan_artist'))
  assert.equal(s.worldMutations.waterBill.listed, true)
  assert.match(s.worldMutations.waterBill.titleZh, /平江夜雨/)

  const sweetRes = commitSweetSoupOrder(s, 'gorgon_soup')
  assert.equal(sweetRes.ok, true)
  const encoded = encodeWorldState(sweetRes.state)
  const restored = restoreWorldState(encoded)
  assert.deepEqual(restored.identityTags, sweetRes.state.identityTags)
  const alm = mergeAlmanac(createEmptyAlmanac(), restored)
  assert.ok(alm.unlockedIdentities.includes('shopkeeper'))
  assert.ok(alm.unlockedIdentities.includes('pingtan_artist'))
})

test('I18N & TIER 原生中英双语切换与 itch.io Demo / Full 门禁分级', () => {
  setLang('en')
  assert.equal(getLang(), 'en')
  assert.equal(tx(UI_TEXT.gameTitle), 'Alley of a Hundred Tales')
  setLang('zh')
  assert.equal(tx(UI_TEXT.gameTitle), '水巷百事')

  const demoState = createInitialWorldState({ tier: 'demo' })
  const fullState = createInitialWorldState({ tier: 'full' })
  assert.equal(isSpaceAccessible('teahouse', demoState), true)
  assert.equal(isSpaceAccessible('east_office', demoState), true)
  assert.equal(isSpaceAccessible('curio', demoState), false)
  assert.equal(isSpaceAccessible('lease_shop', demoState), false)
  assert.equal(isSpaceAccessible('back_alley', demoState), false)
  assert.equal(isSpaceAccessible('east_gallery', demoState), false)
  for (const id of ALL_INTERIOR_IDS) {
    assert.equal(isSpaceAccessible(id, fullState), true)
  }
})

test('DUAL-GLAZE-3D 全部 11 间双釉室内空间与东面青白瓷新城切片几何及寻路全部合法', () => {
  const texBank = makeDummyTexBank()
  assert.equal(ALL_INTERIOR_IDS.length, 11)
  for (const id of ALL_INTERIOR_IDS) {
    const room = buildShopInterior(id, { texBank })
    assert.equal(room.id, id)
    const st = room.stats()
    assert.ok(st.triangles > 800 && st.triangles < 40000, `${id} 面数异常: ${st.triangles}`)
    assert.equal(room.isWalkable(room.spawn.x, room.spawn.z), true, `${id} 出生点不可走`)
    for (const hs of room.hotspots) {
      const p = room.findPath(room.spawn.x, room.spawn.z, hs.x, hs.z)
      assert.ok(p && p.length > 0, `${id} 无法寻路至热点 ${hs.id}`)
    }
    room.setPlaqueText('听雨茶器肆', '枕河慢焙')
    room.setWaterBillText('平江夜雨', '')
    room.setTimePeriod('night')
    room.update(0.016, 1.0, 0.1, 0.4)
  }

  const east = buildEastModernSlice({ texBank })
  assert.equal(east.isWalkable(east.spawn.x, east.spawn.z), true)
  assert.equal(east.portals.length, 4)
  assert.ok(east.scene.getObjectByName('east_promenade_exhibit_stele'))
  east.setTimePeriod('night')
  east.update(1.2, 0.1, 0.38)
})

test('SZ04-REGULARS & CROSSCITY 三位熟客9幕跨日连续剧、跨城四环双路线与新增3D蝴蝶效应实体', () => {
  let s = { ...createInitialWorldState({ tier: 'full' }), cash: 320 }
  s = applyDramaEffects(s, buildSpatialDrama('lease_shop', 'counter', s).nodes.root.choices.find(c => c.id === 'lease_tea_vessel').effects)
  for (const id of ['serve_architect_warm', 'help_apprentice', 'folio_act1_keep']) {
    s = applyDramaEffects(s, buildSpatialDrama('lease_shop', 'counter', s).nodes.root.choices.find(c => c.id === id).effects)
  }
  s = applyDramaEffects(s, buildSpatialDrama('lease_shop', 'counter', s).nodes.root.choices.find(c => c.id === 'advance_next_day_guest').effects)
  for (const id of ['sulan_act2_collab', 'aning_act2_water_tempo', 'folio_act2_bilingual']) {
    s = applyDramaEffects(s, buildSpatialDrama('lease_shop', 'counter', s).nodes.root.choices.find(c => c.id === id).effects)
  }
  s = applyDramaEffects(s, buildSpatialDrama('lease_shop', 'counter', s).nodes.root.choices.find(c => c.id === 'advance_next_day_guest').effects)
  for (const id of ['sulan_act3_lanterns', 'aning_act3_pipa_gift', 'folio_act3_lotus_lit']) {
    s = applyDramaEffects(s, buildSpatialDrama('lease_shop', 'counter', s).nodes.root.choices.find(c => c.id === id).effects)
  }
  assert.deepEqual(s.worldMutations.shopDecor, { celadonPaperweight: true, clayPipa: true, lanternPair: true })
  assert.equal(s.worldMutations.boatLotusLit, true)
  assert.ok(buildSpatialDrama('lease_shop', 'counter', s).nodes.root.choices.find(c => c.id === 'salon_gathering'))

  for (const route of ['harmony', 'gambit']) {
    let c = createInitialWorldState({ tier: 'full' })
    c = advanceWorldTime(c, 1215 - c.minutes)
    c = applyDramaEffects(c, buildSpatialDrama('back_alley', 'lantern_nook', c).nodes.root.choices.find(x => x.id === (route === 'harmony' ? 'alley_fair_truce' : 'alley_hustle_cut')).effects)
    assert.doesNotMatch(getStreetWhisperHint(c, 'zh'), /!|！/)
    c = applyDramaEffects(c, buildSpatialDrama('curio', 'counter', c).nodes.root.choices.find(x => x.id === (route === 'harmony' ? 'chain_curio_harmony' : 'chain_curio_gambit')).effects)
    assert.equal(c.worldMutations.curioScrollUnfurled, true)
    c = applyDramaEffects(c, buildSpatialDrama('waterway', 'oar_stern', c).nodes.root.choices.find(x => x.id === 'chain_waterway_escort').effects)
    assert.equal(c.worldMutations.boatLotusLit, true)
    c = applyDramaEffects(c, buildSpatialDrama('east_gallery', 'curator_podium', c).nodes.root.choices.find(x => x.id === 'chain_east_grand_unveil').effects)
    assert.equal(c.worldMutations.eastExhibitInstalled, true)
  }

  const texBank = makeDummyTexBank()
  for (const [rid, oname] of [['lease_shop','lease_celadon_paperweight'],['lease_shop','lease_clay_pipa'],['lease_shop','lease_interior_lanterns'],['curio','curio_double_scroll_group'],['waterway','waterway_lotus_bow_group'],['east_gallery','east_gallery_silk_screen_group']]) {
    const rm = buildShopInterior(rid, { texBank })
    assert.ok(rm.scene.getObjectByName(oname), `${rid} missing ${oname}`)
  }
})
