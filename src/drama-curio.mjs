export function buildCurioChainDrama(state) {
  const mem = state.npcMemory || {}
  const chain = mem.chain_masquerade_stage || 0
  const appraised = state.completedEvents.includes('curio_seal_appraised')

  if (chain === 1) {
    return {
      startNodeId: 'root',
      nodes: {
        root: {
          speaker: { zh: '松影阁·许掌柜', en: 'Broker Xu' },
          title: { zh: '暗格启封 ·《姑苏古今双面图》锦轴展卷', en: 'Secret Drawer Opened · The Dual-Sided Silk Scroll' },
          subtitle: { zh: '跨城长线（2/4）· 触发长案 3D 双面绣锦轴陈设', en: 'Cross-City Saga (2/4) · Unfurls 3D Silk Scroll on Desk' },
          paragraphs: [
            {
              zh: '一见陆三哥的暗巷铜钱，许掌柜从博古架暗格捧出一卷紫锦画轴徐徐铺上鉴宝长案——正面绣着千年平江水巷烟火，翻过来竟是金丝勾勒的湖畔琼楼意象！',
              en: 'Recognizing Lu’s copper token, Broker Xu unlocks a hidden cabinet and unfurls a brocade scroll across the appraisal desk—misty Pingjiang canals on one face, shimmering lakeside pavilions on the reverse!'
            }
          ],
          choices: [
            {
              id: 'chain_curio_harmony',
              label: { zh: '正道合璧·题立源流证书托沈船娘走水路护送（+98 文 · 3D 锦轴展卷 & 进第 3 环）', en: 'Certify provenance & prepare canal boat escort (+¥98 · Unfurl 3D Scroll -> Stage 3)' },
              effects: {
                mins: 50, cash: 98, energy: -10,
                addTags: ['canal_merchant'],
                curioScrollUnfurled: true,
                rep: { tradeWit: 18, eastTrust: 14, streetWarmth: 8 },
                memory: { chain_masquerade_stage: 2, chain_masquerade_route: 'harmony', curio_stance: 'honest_broker' },
                completeEvent: 'curio_seal_appraised',
                chronicle: {
                  title: { zh: '松影展卷 · 双面绣真芯验明正身', en: 'Stage 2 · Imperial Double-Sided Scroll Authenticated' },
                  text: { zh: '长案上锦轴舒展、朱印落定，只待去东麒麟桥乘沈船娘的乌篷船暗渡相门。', en: 'With the 3D brocade scroll unfurled on the desk, Broker Xu wrapped the carrier for Auntie Shen’s boat.' }
                }
              },
              closeOnPick: true
            },
            {
              id: 'chain_curio_gambit',
              label: { zh: '江湖奇谋·备妥明仿暗真双锦匣走水路过湖（+135 文 · 3D 锦轴展卷 & 进第 3 环）', en: 'Pack twin decoy & true cases for the lakeside sting (+¥135 · Unfurl 3D Scroll -> Stage 3)' },
              effects: {
                mins: 50, cash: 135, energy: -12,
                addTags: ['canal_merchant', 'alley_fixer'],
                curioScrollUnfurled: true,
                rep: { tradeWit: 16, alleyGrit: 16 },
                memory: { chain_masquerade_stage: 2, chain_masquerade_route: 'gambit', curio_stance: 'rogue_flip' },
                completeEvent: 'curio_seal_appraised',
                chronicle: {
                  title: { zh: '双匣迷踪 · 松影阁灯下定奇计', en: 'Stage 2 · Twin Scroll Cases Prepared' },
                  text: { zh: '真假双卷并列长案，只待东麒麟桥登船穿桥，去东面金鸡湖演一出好戏。', en: 'True silk and decoy folio lie ready—next stop, Qilin Pier.' }
                }
              },
              closeOnPick: true
            }
          ]
        }
      }
    }
  }

  return {
    startNodeId: 'root',
    nodes: {
      root: {
        speaker: { zh: '松影阁·许掌柜', en: 'Broker Xu' },
        title: { zh: '旧籍线装书与青瓷博古架', en: 'Thread-Bound Gazetteers & Curio Shelves' },
        subtitle: { zh: '行商剧本线 · 眼力与信誉抉择', en: 'Merchant Storyline · Eye & Integrity' },
        paragraphs: !appraised
          ? [
              {
                zh: '许掌柜将清末《姑苏水巷图考》与一枚青田石闲章推到灯下：“印章是民国仿款，但夹页里这张桃花坞古版画与双面绣画谱却是实打实的孤本。”',
                en: 'Broker Xu slides a late-Qing gazetteer and stone seal beneath the lamp: “The seal is a replica—but the woodblock and embroidery draft tucked inside are genuine rarities.”'
              }
            ]
          : [
              {
                zh: '鉴宝长案上锦轴舒展、朱砂印盒生光。许掌柜拱手笑道：“如今你在平江和金鸡湖两头都算有眼力的行家了！”',
                en: 'A brocade scroll and vermilion seal box gleam on the appraisal desk. Broker Xu salutes warmly!'
              }
            ],
        choices: !appraised
          ? [
              {
                id: 'honest_merchant',
                label: { zh: '去伪存真·牵线湖滨展厅正道出手（+95 文 · 解锁「双城风物行商」& 3D 锦轴展卷）', en: 'Authenticate honestly for Lakeside Pavilion (+¥95 · Unlock Merchant & 3D Scroll)' },
                effects: {
                  mins: 55, cash: 95, energy: -12,
                  addTags: ['canal_merchant'],
                  curioScrollUnfurled: true,
                  rep: { tradeWit: 18, eastTrust: 12, streetWarmth: 6 },
                  memory: { curio_stance: 'honest_broker' },
                  completeEvent: 'curio_seal_appraised',
                  chronicle: {
                    title: { zh: '松影掌眼 · 一纸孤本通双城', en: 'Sharp Eye at Pine-Shadow · Cross-City Merchant Born' },
                    text: { zh: '你剔除仿印、单取孤本列明源流，长案从此铺开锦绣画卷。', en: 'Disclosing the replica while certifying the rare folio established your honorable merchant name.' }
                  }
                },
                closeOnPick: true
              },
              {
                id: 'grey_flip',
                label: { zh: '留着仿印·入夜去暗巷做局换快钱（+130 文 · 暗巷胆识暴涨 & 3D 锦轴展卷）', en: 'Slip the replica into the night market (+¥130 · Alley Grit +16 & 3D Scroll)' },
                effects: {
                  mins: 55, cash: 130, energy: -14,
                  addTags: ['canal_merchant', 'alley_fixer'],
                  curioScrollUnfurled: true,
                  rep: { tradeWit: 12, alleyGrit: 16, streetWarmth: -6 },
                  memory: { curio_stance: 'rogue_flip' },
                  completeEvent: 'curio_seal_appraised',
                  chronicle: {
                    title: { zh: '真假迷局 · 暗度陈仓赚快银', en: 'Sleight of Seal · Fast Silver in the Shadows' },
                    text: { zh: '一真一假两头落袋百三十文，虽发了笔横财，街坊看你的眼神多了几分忌惮。', en: 'You pocketed 130 coins playing both ends of the curio trade.' }
                  }
                },
                closeOnPick: true
              },
              { id: 'leave', label: { zh: '容我再掂量掂量', en: 'Let me think it over' }, secondary: true, closeOnPick: true }
            ]
          : [
              {
                id: 'broker_batch',
                label: { zh: '撮合一批碑帖拓片过湖（+68 文佣金）', en: 'Broker Stone Rubbings Across the Lake (+¥68)' },
                effects: { mins: 45, cash: 68, energy: -10, curioScrollUnfurled: true, rep: { tradeWit: 6, eastTrust: 4 } },
                closeOnPick: true
              },
              { id: 'leave', label: { zh: '闲翻旧书便走', en: 'Browse quietly and leave' }, secondary: true, closeOnPick: true }
            ]
      }
    }
  }
}
