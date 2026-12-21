export function buildBackAlleyChainDrama(state) {
  const isNightish = state.period === 'night' || state.period === 'dusk'
  const mem = state.npcMemory || {}
  const chain = mem.chain_masquerade_stage || 0
  const alreadyAppraised = state.completedEvents.includes('curio_seal_appraised')

  if (!isNightish) {
    return {
      startNodeId: 'root',
      nodes: {
        root: {
          speaker: { zh: '寂静青苔深巷', en: 'Quiet Moss-Lined Alley' },
          title: { zh: '白日深巷 · 未点亮的琥珀风灯', en: 'Daylight Alley · Unlit Amber Lantern' },
          subtitle: { zh: '场景细节暗示：入夜（19:30 后）再来瞧瞧', en: 'Environmental Clue: Return After Dusk' },
          paragraphs: [
            {
              zh: '窄巷两侧是斑驳高耸的粉墙，墙根叠着空酒坛，头顶悬着一盏擦得锃亮却未点亮的琥珀玻璃灯，砖缝压着半根火柴。看来这儿的正主只在黄昏入夜后才露面。',
              en: 'High mottled walls flank empty wine jars, and a polished amber lantern hangs unlit above fresh matchsticks wedged in the stone. Whoever holds court here only appears once dusk falls.'
            }
          ],
          choices: [
            {
              id: 'wait_dusk_here',
              label: { zh: '在巷口石阶歇到夜色亮灯（调至 20:00 直接会会正主）', en: 'Wait by the steps until nightfall (Advance to 20:00)' },
              effects: {
                mins: state.minutes < 1200 ? (1200 - state.minutes) : (1440 - state.minutes + 1200),
                energy: 10
              },
              closeOnPick: true
            },
            { id: 'leave', label: { zh: '记下这盏灯，入夜再来', en: 'Remember the lantern for tonight' }, secondary: true, closeOnPick: true }
          ]
        }
      }
    }
  }

  if (chain === 0) {
    const nextChainStage = alreadyAppraised ? 2 : 1
    return {
      startNodeId: 'root',
      nodes: {
        root: {
          speaker: { zh: '暗巷说和人·陆三哥', en: 'Night-Alley Fixer "Third Brother Lu"' },
          title: { zh: '琥珀夜灯下 · 双面绣残匣与跨城暗涌', en: 'Beneath the Amber Lantern · The Split Embroidery Scroll' },
          subtitle: { zh: '跨城长线起点（1/4）· 暗巷—古玩—水路—湖滨展厅', en: 'Cross-City Saga (1/4) · Alley to Lakeside Pavilion' },
          paragraphs: [
            {
              zh: '巷尾琥珀小灯散着幽暖光晕，几坛花雕旁坐着穿立领暗纹衫的陆三哥：“平江路看着温软，真碰上古玩掉包、铺面旧账，还得靠巷子里的规矩摆平。今晚刚截住一桩跨城猫腻——有人把清末流出的《古今双面绣》贡扇拆了：空紫檀匣送去东面金鸡湖夜拍唬洋买手，真丝画芯却落在松影古玩铺。”',
              en: 'The corner amber lantern pools warm light over Shaoxing wine jars. Third Brother Lu pours two clay cups: “Tonight we caught wind of a cross-city scheme—someone split a late-Qing Double-Sided Embroidery scroll: the empty rosewood case is headed to a Jinji Lake auction, while the true silk core sits in Pine-Shadow Curios.”'
            }
          ],
          choices: [
            {
              id: 'alley_fair_truce',
              label: { zh: '居中说和保住体面，持三哥铜钱信物去合验真芯（+80 文 · 开启正道合璧长线）', en: 'Broker an honorable truce & take Lu’s token to verify the scroll (+¥80 · Righteous Chain)' },
              effects: {
                mins: 50, cash: 80, energy: -14,
                addTags: ['alley_fixer'],
                rep: { alleyGrit: 18, streetWarmth: 6, tradeWit: 8 },
                ...(alreadyAppraised ? { curioScrollUnfurled: true } : {}),
                memory: { chain_masquerade_stage: nextChainStage, chain_masquerade_route: 'harmony' },
                completeEvent: 'alley_truce_settled',
                chronicle: {
                  title: { zh: '琥珀灯下 · 接下双面绣跨城信物', en: 'Amber Lantern Pact · Cross-City Token Accepted' },
                  text: { zh: '三杯花雕定下公道，陆三哥递来老铜钱信物，托你联合松影古玩铺与沈船娘护送真品过湖。', en: 'Third Brother Lu entrusted you with his copper token to reunite the split embroidery across the city.' }
                }
              },
              closeOnPick: true
            },
            {
              id: 'alley_hustle_cut',
              label: { zh: '抽三成规矩钱，与三哥合谋“明仿暗真”反制投机客（+125 文 · 开启江湖奇谋长线）', en: 'Pocket a 30% cut & plot a double-box sting across the lake (+¥125 · Gambit Chain)' },
              effects: {
                mins: 50, cash: 125, energy: -14,
                addTags: ['alley_fixer'],
                rep: { alleyGrit: 24, streetWarmth: -4 },
                ...(alreadyAppraised ? { curioScrollUnfurled: true } : {}),
                memory: { chain_masquerade_stage: nextChainStage, chain_masquerade_route: 'gambit' },
                completeEvent: 'alley_truce_settled',
                chronicle: {
                  title: { zh: '夜巷定计 · 设局反制过江投机客', en: 'Midnight Gambit · Plotting a Cross-City Sting' },
                  text: { zh: '琥珀灯影一晃，你与陆三哥定下引蛇出洞之计：先去古玩铺起出真画芯，再走水路暗渡金鸡湖。', en: 'Beneath the amber glow, you and Lu hatched a daring cross-city sting.' }
                }
              },
              closeOnPick: true
            },
            { id: 'leave', label: { zh: '饮尽杯中酒，转身出巷', en: 'Finish the cup and slip out' }, secondary: true, closeOnPick: true }
          ]
        }
      }
    }
  }

  return {
    startNodeId: 'root',
    nodes: {
      root: {
        speaker: { zh: '暗巷说和人·陆三哥', en: 'Third Brother Lu' },
        title: { zh: '琥珀夜灯下 · 江湖回响', en: 'Beneath the Amber Lantern · Street Echoes' },
        subtitle: chain >= 4
          ? { zh: '跨城四环大戏已圆满收官', en: 'Cross-City Saga Completed' }
          : { zh: `跨城长线进行中（第 ${chain}/4 环）`, en: `Cross-City Saga Active (Stage ${chain}/4)` },
        paragraphs: [
          chain === 1
            ? { zh: '陆三哥指了指青瓷酒盏：“拿我的铜钱去松影古玩铺找许掌柜，他暗格里那幅《双面绣》画芯一亮出来，真假立判。”', en: 'Lu taps his cup: “Show my copper token to Broker Xu at Pine-Shadow Curios to unfurl the hidden silk scroll.”' }
            : chain === 2
              ? { zh: '陆三哥低声一笑：“画芯既已封妥，直接去东麒麟桥找沈船娘走水路出相门最稳当。”', en: 'Lu grins: “Take the sealed scroll to Auntie Shen’s boat at Qilin Pier and slip toward Xiangmen by water.”' }
              : chain === 3
                ? { zh: '陆三哥举盏遥指东面：“东西已经过湖了，去金鸡湖滨那座青白瓷展厅瞧瞧大戏收场吧！”', en: 'Lu raises his cup eastward: “Head to the Celadon Lakeside Pavilion for the grand reveal!”' }
                : { zh: '陆三哥爽朗拍桌，满上一碗十年陈花雕：“漂亮！平江路的里子、金鸡湖的面子全让你一人兜圆了！”', en: 'Lu pours ten-year Shaoxing wine: “Brilliant! You honored Pingjiang’s code and dazzled Jinji Lake!”' }
        ],
        choices: [
          ...(chain >= 4
            ? [{
                id: 'alley_victory_toast',
                label: { zh: '与三哥共饮庆功花雕（+60 文江湖分红 · 气力 +18）', en: 'Share Victory Shaoxing Wine (+¥60 · Stamina +18)' },
                effects: { mins: 35, cash: 60, energy: 18, rep: { alleyGrit: 6, streetWarmth: 4 } },
                closeOnPick: true
              }]
            : []),
          { id: 'leave', label: { zh: '拱手辞别出巷', en: 'Nod and step out' }, closeOnPick: true }
        ]
      }
    }
  }
}
