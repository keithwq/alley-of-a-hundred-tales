export function buildWaterwayChainDrama(state) {
  const mem = state.npcMemory || {}
  const chain = mem.chain_masquerade_stage || 0

  return {
    startNodeId: 'root',
    nodes: {
      root: {
        speaker: { zh: '摇橹沈船娘', en: 'Boatwoman Auntie Shen' },
        title: chain === 2
          ? { zh: '乌篷暗渡 · 船头莲灯护送双面绣出相门', en: 'Canopy Boat Escort · Lotus Lamp Signal Through Three Bridges' }
          : { zh: '乌篷船舱 · 橹声欸乃过石桥', en: 'Canopy Boat Cabin · Gliding Beneath Stone Arches' },
        subtitle: chain === 2
          ? { zh: '跨城长线（3/4）· 点亮船头 3D 莲花河灯直通相门地铁口', en: 'Cross-City Saga (3/4) · Lights 3D Lotus Bow-Lamp' }
          : state.worldMutations.boatLotusLit
            ? { zh: '船头 3D 双色莲花河灯已点亮', en: '3D Twin Lotus Bow-Lamp Glowing' }
            : { zh: '水路慢行 · 河面视角看尽平江百态', en: 'Waterway Perspective & Boatmen Secrets' },
        paragraphs: [
          chain === 2
            ? {
                zh: '沈船娘掀开舱底干爽暗板藏妥《双面绣》锦匣，又伸手点亮乌篷船头的双色莲花河灯：“水路船家见莲灯便知是老街护送的雅物，绝不拦船。坐稳喽，穿三座石桥送你到相门转 1 号线去金鸡湖！”',
                en: 'Auntie Shen tucks the sealed embroidery case beneath a dry deck plank and lights a twin lotus lamp on the bow: “Every boatman on Pingjiang respects the lotus signal—three stone bridges south and you’re at Xiangmen Metro!”'
              }
            : {
                zh: '船桨划破碧绿河水，青石拱桥倒影从头顶缓缓掠过。沈船娘用软糯吴语轻哼水歌：“岸上人看店，船上人看心。夜里哪家后窗递包裹、早晨哪家茶客有心事，水面上瞧得最清。”',
                en: 'The wooden oar parts emerald water as mossy bridge arches drift overhead. Auntie Shen hums a soft Wu river tune: “Folks on the flagstones see shopfronts; from the water, I see every midnight secret.”'
              }
        ],
        choices: [
          ...(chain === 2
            ? [{
                id: 'chain_waterway_escort',
                label: { zh: '点亮 3D 船头莲花灯护匣南下（+45 文护航回礼 · 气力 +24 · 进第 4 环湖滨揭幕）', en: 'Light 3D Lotus Bow-Lamp & Escort Scroll Toward Xiangmen (+¥45 · -> Finale)' },
                effects: {
                  mins: 30, cash: 45, energy: 24,
                  boatLotusLit: true,
                  rep: { streetWarmth: 8, alleyGrit: 8, craftGrace: 6 },
                  memory: { chain_masquerade_stage: 3 },
                  completeEvent: 'chain_waterway_escorted',
                  chronicle: {
                    title: { zh: '莲灯穿桥 · 一叶乌篷护宝出古城', en: 'Stage 3 · Lotus-Lit Passage Toward Xiangmen' },
                    text: { zh: '船头莲花灯映红桥洞水波，画匣安然护抵相门埠头，只待乘地铁赴东面金鸡湖滨展厅揭幕。', en: 'Guided by the glowing 3D lotus lamp on the bow, the scroll slipped safely south to Xiangmen.' }
                  }
                },
                closeOnPick: true
              }]
            : []),
          {
            id: 'listen_boat_song',
            label: { zh: '包船慢摇一程听吴歌与水路秘闻（-12 文 · 气力 +32 · 获夜巷线索）', en: 'Charter a slow canal glide & hear river lore (-¥12 · Stamina +32)' },
            disabled: state.cash < 12,
            effects: {
              mins: 35, cash: -12, energy: 32,
              addRumors: ['rumor_night_lantern', 'rumor_curio_seal'],
              rep: { streetWarmth: 5, craftGrace: 5 },
              chronicle: {
                title: { zh: '一船烟雨过平江', en: 'Drifting Beneath Pingjiang Bridges' },
                text: { zh: '卧听橹声穿行三座古桥，沈船娘指点你看清了悬桥暗巷入夜亮灯的门道。', en: 'Rocked by gentle oar strokes, Auntie Shen pointed out the hidden back-alley lantern signal.' }
              }
            },
            closeOnPick: true
          },
          {
            id: 'ferry_north',
            label: { zh: '乘船直达北口牌坊水埠（省脚力瞬移北段）', en: 'Ferry directly to North Archway Pier' },
            effects: { mins: 15, cash: -6, energy: 10 },
            specialAction: 'ferry_to_north'
          },
          { id: 'leave', label: { zh: '踏上石埠回街面', en: 'Step back onto the stone pier' }, secondary: true, closeOnPick: true }
        ]
      }
    }
  }
}
