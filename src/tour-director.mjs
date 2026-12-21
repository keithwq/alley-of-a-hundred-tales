export function mountTourDirector(api) {
  if (typeof window === 'undefined' || !new URLSearchParams(window.location.search).has('tour')) return null

  const clickCid = cid => {
    const b = document.querySelector(`.tssz-choice[data-cid="${cid}"]`)
    if (b && !b.disabled) { b.click(); return true }
    return false
  }
  const runChoice = (spaceId, hsId, cid) => {
    api.enterSpace(spaceId)
    api.openDrama(spaceId, hsId)
    const ok = clickCid(cid)
    api.closeModal()
    return ok
  }
  const unlockAllRegulars = () => {
    api.resetFresh(420)
    runChoice('lease_shop', 'counter', 'lease_tea_vessel')
    for (const id of ['serve_architect_warm', 'help_apprentice', 'folio_act1_keep']) runChoice('lease_shop', 'counter', id)
    runChoice('lease_shop', 'counter', 'advance_next_day_guest')
    for (const id of ['sulan_act2_collab', 'aning_act2_water_tempo', 'folio_act2_bilingual']) runChoice('lease_shop', 'counter', id)
    runChoice('lease_shop', 'counter', 'advance_next_day_guest')
    for (const id of ['sulan_act3_lanterns', 'aning_act3_pipa_gift', 'folio_act3_lotus_lit']) runChoice('lease_shop', 'counter', id)
  }
  const unlockCrossCityChain = () => {
    const s = api.getState()
    const toNight = ((20 * 60 + 20) - s.minutes + 1440) % 1440
    if (toNight > 0) api.advanceMinutes(toNight)
    runChoice('back_alley', 'lantern_nook', 'alley_fair_truce')
    runChoice('curio', 'counter', 'chain_curio_harmony')
    runChoice('waterway', 'oar_stern', 'chain_waterway_escort')
    runChoice('east_gallery', 'curator_podium', 'chain_east_grand_unveil')
  }

  const STOPS = [
    { tag: '用脚投票 · 起', title: '① 下午茶馆来电（55 分钟空间倒计时）', note: '临水茶座接听东城急电：无感叹号任务标，顶栏开启 55 分钟自由脚步窗口', run: () => { api.resetFresh(360); api.advanceMinutes(360); runChoice('teahouse', 'window_tea', 'accept_spatial_dilemma'); api.setCamera({ yaw: 0.12, elev: 0.24, dist: 5.8 }) } },
    { tag: '用脚投票 · 东赴', title: '② 分支 A：55 分钟内乘轨交抵金鸡湖立项', note: '20 分钟跨城抵东核写字楼自动唤醒会议室，主讲立项解锁「跨城新锐」', run: () => { api.resetFresh(360); api.advanceMinutes(360); runChoice('teahouse', 'window_tea', 'accept_spatial_dilemma'); api.exitSpace(); api.rideMetro(true); api.finishMetroNow(); runChoice('east_office', 'board_table', 'pitch_success'); api.setCamera({ yaw: -0.18, elev: 0.26, dist: 5.9 }) } },
    { tag: '用脚投票 · 留西', title: '③ 分支 B：稳坐平江水巷逾时奇遇', note: '不赶地铁继续听曲逾 55 分钟，无惩罚流转为留守水巷，意外收获古玩印谱风声', run: () => { api.resetFresh(360); api.advanceMinutes(360); runChoice('teahouse', 'window_tea', 'accept_spatial_dilemma'); api.advanceMinutes(70); api.setCamera({ yaw: -0.22, elev: 0.22, dist: 5.4 }) } },
    { tag: '蝴蝶效应 1/7', title: '④ 清风扇庄：苏扇画芯实时登架展陈', note: '完成制扇剧情后，右侧 3D 木雕扇架实时换上题印苏扇画芯', run: () => { api.resetFresh(360); runChoice('suzhoufan', 'craft', 'story_fan_skip'); api.focusNamed3D('display_fan_leaf', { yaw: -0.28, elev: 0.20, dist: 3.4 }) } },
    { tag: '蝴蝶效应 2/7', title: '⑤ 临河吉铺盘店：外街木匾易名「听雨茶器肆」', note: '盘下旺铺后，平江路河街立体木雕店招与铺内堂匾同步换为黑底描金新匾', run: () => { api.resetFresh(360); runChoice('lease_shop', 'counter', 'lease_tea_vessel'); api.exitSpace(); api.aimStreetPlaqueClear() } },
    { tag: '蝴蝶效应 3/7', title: '⑥ 清音书场登台：朱红水牌换挂「平江夜雨」', note: '试唱登台后，书场台前与外街门首朱红竖匾水牌同步换挂专属曲目', run: () => { runChoice('teahouse', 'water_bill', 'audition_jade'); api.setCamera({ yaw: 0.24, elev: 0.20, dist: 4.9 }) } },
    { tag: '蝴蝶效应 4/7', title: '⑦ 茶器肆熟客回礼：青白瓷镇纸 & 聚光泥塑琵琶', note: '三位熟客 9 幕连续剧结缘，铺内案头点亮青白瓷镇纸与暖光泥塑琵琶', run: () => { unlockAllRegulars(); api.enterSpace('lease_shop'); api.focusNamed3D('lease_clay_pipa', { yaw: -0.22, elev: 0.22, dist: 3.9 }) } },
    { tag: '蝴蝶效应 5/7', title: '⑧ 临河茶器肆夜明：外街与铺内双琥珀灯笼亮起', note: '入夜后平江路茶器肆门头挂起成对暖黄灯笼与门匾补光灯，映亮河面', run: () => { unlockAllRegulars(); const s = api.getState(); api.advanceMinutes(((20 * 60 + 25) - s.minutes + 1440) % 1440); api.exitSpace(); api.aimStreetPlaqueClear() } },
    { tag: '蝴蝶效应 6/7', title: '⑨ 松影古玩展卷：长案铺开双面古画长卷', note: '跨城四环第 2 环达成，古玩铺画案上正式展开双面古画长卷 3D 实体', run: () => { unlockAllRegulars(); unlockCrossCityChain(); api.enterSpace('curio'); api.focusNamed3D('curio_double_scroll_group', { yaw: 0.16, elev: 0.28, dist: 3.5 }) } },
    { tag: '蝴蝶效应 7a/7', title: '⑩ 平江船埠夜航：摇橹船首点亮呼吸荷花灯', note: '跨城四环第 3 环护送达成，乌篷摇橹船船头燃起暖金脉动荷花灯组', run: () => { unlockAllRegulars(); unlockCrossCityChain(); api.enterSpace('waterway'); api.focusNamed3D('waterway_lotus_bow_group', { yaw: -0.24, elev: 0.24, dist: 4.1 }) } },
    { tag: '蝴蝶效应 7b/7', title: '⑪ 金鸡湖艺术馆：双面绣通透屏风 & 湖畔特展碑', note: '跨城四环终章揭幕：东核展厅升起丝光双面绣大屏风，金鸡湖岸同步立起青白瓷特展碑', run: () => { unlockAllRegulars(); unlockCrossCityChain(); api.enterSpace('east_gallery'); api.focusNamed3D('east_gallery_silk_screen_group', { yaw: 0.18, elev: 0.20, dist: 4.4 }) } }
  ]
  let cur = 0
  const host = document.createElement('aside')
  host.id = 'tour-dock'
  host.style.cssText = 'position:absolute;left:16px;bottom:18px;z-index:28;width:min(440px,calc(100vw - 32px));background:rgba(250,246,236,0.96);border:1.5px solid #d7be92;border-radius:14px;padding:11px 14px;box-shadow:0 12px 32px rgba(18,22,26,0.26);backdrop-filter:blur(8px);font-size:13px;color:#283036;'
  document.getElementById('app-shell')?.appendChild(host)

  function render() {
    const st = STOPS[cur]
    const dots = STOPS.map((_, i) => `<button type="button" data-ti="${i}" style="border:1px solid ${i === cur ? '#b9402e' : '#d8c7a8'};background:${i === cur ? '#b9402e' : '#fffdf8'};color:${i === cur ? '#fff' : '#4a3b2c'};border-radius:7px;padding:2px 7px;font-size:11.5px;font-weight:700;">${i + 1}</button>`).join('')
    host.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
        <span style="background:#f2e2c6;color:#9e3121;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;">实机巡览 ${cur + 1}/${STOPS.length} · ${st.tag}</span>
        <button type="button" id="tour-exit" style="border:none;background:#ece2cf;border-radius:999px;padding:2px 9px;font-size:11.5px;font-weight:700;">自由漫游 ×</button>
      </div>
      <strong style="display:block;font-size:14.5px;margin-bottom:3px;">${st.title}</strong>
      <div style="font-size:12px;color:#596268;line-height:1.45;margin-bottom:8px;">${st.note}</div>
      <div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px;">${dots}</div>
      <div style="display:flex;justify-content:space-between;gap:8px;">
        <button type="button" id="tour-prev" style="flex:1;border:1.5px solid #d5c19b;background:#fffdf8;border-radius:9px;padding:6px 10px;font-weight:600;">◀ 上一幕</button>
        <button type="button" id="tour-next" style="flex:1.25;border:1.5px solid #2b5962;background:#2b5962;color:#fff;border-radius:9px;padding:6px 10px;font-weight:700;">下一幕 ▶</button>
      </div>`
    host.querySelector('#tour-prev').onclick = () => go((cur - 1 + STOPS.length) % STOPS.length)
    host.querySelector('#tour-next').onclick = () => go((cur + 1) % STOPS.length)
    host.querySelector('#tour-exit').onclick = () => { host.remove() }
    host.querySelectorAll('[data-ti]').forEach(b => { b.onclick = () => go(Number(b.dataset.ti)) })
  }

  function go(idx) {
    cur = Math.max(0, Math.min(STOPS.length - 1, idx))
    STOPS[cur].run()
    render()
    return { index: cur, tag: STOPS[cur].tag, title: STOPS[cur].title, state: api.getState(), diag3D: api.inspect3D() }
  }

  const ctrl = { count: STOPS.length, go, stops: STOPS.map((s, i) => ({ index: i, tag: s.tag, title: s.title, note: s.note })) }
  api.tour = ctrl
  setTimeout(() => go(0), 120)
  return ctrl
}
