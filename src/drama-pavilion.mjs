export function buildEastGalleryChainDrama(state) {
  const mem = state.npcMemory || {}
  const chain = mem.chain_masquerade_stage || 0
  const route = mem.chain_masquerade_route || 'harmony'
  const hasCraftOrTrade = state.identityTags.some(t => ['canal_merchant', 'pingtan_artist', 'shopkeeper'].includes(t))
    || state.worldMutations.fanDisplayed

  if (chain === 3) {
    const isGambit = route === 'gambit'
    return {
      startNodeId: 'root',
      nodes: {
        root: {
          speaker: { zh: '主策展人 Clara & 林总监', en: 'Chief Curator Clara Shen & Director Lin' },
          title: { zh: '跨城终章 ·《古今双面夜》合璧揭幕大戏', en: 'Cross-City Finale · "Dual-Glaze Night" Grand Unveiling' },
          subtitle: { zh: '跨城长线收官（4/4）· 升起展厅 3D 金丝苏绣屏风与湖滨户外特展立牌', en: 'Saga Finale (4/4) · Installs 3D Silk Screen & Promenade Stele' },
          paragraphs: [
            isGambit
              ? {
                  zh: '私拍会上的投机客正拿空紫檀匣吹嘘，你从容亮出经陆三哥、许掌柜与沈船娘接力护送过湖的真丝画芯——伪造客当场灰溜溜退场，真迹顺势入驻青白瓷展厅中央！Clara 激动鼓掌：“既煞了歪风，又保住姑苏国宝！”',
                  en: 'Just as speculators boasted over the empty rosewood box, you unveiled the authentic silk core ferried across Pingjiang’s bridges—exposing the bluff and enshrining the masterpiece in the Celadon Pavilion!'
                }
              : {
                  zh: '在青白瓷流线穹顶与金鸡湖暮色映照下，你亲手打开经暗巷、古玩铺与乌篷船接力护送的《古今双面绣》——紫檀匣与真丝画芯当众合璧！一面千年平江烟火，一面现代湖畔长风，满堂中外嘉宾屏息凝神。',
                  en: 'Beneath rounded celadon arches overlooking Jinji Lake, you reunite the rosewood case and genuine double-sided silk core—ancient Pingjiang mist on one face, modern horizons on the other!'
                }
          ],
          choices: [
            {
              id: 'chain_east_grand_unveil',
              label: { zh: '点亮中央 3D 金丝双面绣大屏风与湖滨特展水牌（+180 文策展重赏 · 双城声望登顶）', en: 'Unveil 3D Gold-Silk Screen & Outdoor Promenade Stele (+¥180 · Legendary Standing)' },
              effects: {
                mins: 75, cash: 180, energy: -14,
                eastExhibitInstalled: true,
                addTags: ['canal_merchant'],
                rep: { eastTrust: 24, craftGrace: 22, tradeWit: 18, streetWarmth: 12 },
                memory: { chain_masquerade_stage: 4 },
                completeEvent: 'chain_masquerade_completed',
                chronicle: {
                  title: { zh: '双面合璧耀姑苏 · 一城两千年浑然同辉', en: 'Grand Finale · Two Millennia Shimmer on One Silk Screen' },
                  text: { zh: '湖滨展厅中央升起金丝双面绣屏风，门外金鸡湖长廊同步立起青白瓷特展铭牌——从平江暗巷到现代湖畔，你走通了整座苏州的灵魂。', en: 'A radiant 3D double-sided silk screen now crowns the pavilion plinth while a celadon exhibition stele stands beside Jinji Lake.' }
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
        speaker: { zh: '湖滨主策展人·沈清 Clara', en: 'Chief Curator Clara Shen' },
        title: { zh: '青白瓷流线展厅 ·《双面绣姑苏》特展', en: 'Celadon Lakeside Pavilion · "Double-Silk Suzhou" Exhibition' },
        subtitle: state.worldMutations.eastExhibitInstalled
          ? { zh: '中央 3D 金丝双面绣屏风与户外青瓷铭牌已落成', en: '3D Gold-Silk Screen & Outdoor Stele Installed' }
          : { zh: '古今交融高光舞台 · 连接平江烟火与世界目光', en: 'Where Pingjiang Craft Meets Global Collectors' },
        paragraphs: [
          state.worldMutations.eastExhibitInstalled
            ? {
                zh: '展台中央新落成的 3D 金丝双面绣屏风在天光下流光溢彩，门外亲水长廊的特展铭牌上也刻着你的名字。Clara 笑着举杯：“随时欢迎带平江路的新故事来办下一季夜展！”',
                en: 'Your 3D gold-thread double-sided embroidery screen shimmers at center stage while the outdoor lakeside stele bears your credit.'
              }
            : {
                zh: '柔和天光顺着圆润的青白瓷穹顶流淌下来，展台中央以微缩光影并置着千年平江河道与东方之门。策展人 Clara 微笑迎上前：“我们不要博物馆里冷冰冰的标本，我们要的是正在平江路活色生香发生着的故事。”',
                en: 'Daylight cascades down rounded celadon-glazed arches onto a centerpiece juxtaposing Pingjiang’s ancient canal with Gate of the Orient.'
              }
        ],
        choices: [
          ...(hasCraftOrTrade
            ? [{
                id: 'curate_joint_show',
                label: { zh: '以平江掌柜/艺人/行商身份联办《古今双面夜》（+140 文策展分红 · 升起 3D 苏绣屏风）', en: 'Co-host "Dual-Glaze Night" (+¥140 · Install 3D Silk Screen & Stele)' },
                effects: {
                  mins: 70, cash: 140, energy: -16,
                  eastExhibitInstalled: true,
                  rep: { eastTrust: 18, craftGrace: 15, tradeWit: 12, streetWarmth: 8 },
                  completeEvent: 'east_gallery_showcased',
                  chronicle: {
                    title: { zh: '一城双面 · 湖滨展厅与千年水巷同频生辉', en: 'Two Sides of One Porcelain · Lakeside & Water-Alley Unite' },
                    text: { zh: '平江路的评弹弦音、木雕店招与双面苏绣正式立上金鸡湖青白瓷展台。', en: 'Pingjiang’s pipa strings, carved plaques, and double-sided silk now shine in the celadon pavilion.' }
                  }
                },
                closeOnPick: true
              }]
            : [{
                id: 'preview_exhibit',
                label: { zh: '观摩双釉建筑展并预约参展席位（获跨城策展邀约）', en: 'Tour the Dual-Glaze Exhibit & Reserve a Creator Slot' },
                effects: {
                  mins: 35, energy: 8,
                  addRumors: ['rumor_vacant_shop', 'rumor_curio_seal'],
                  rep: { craftGrace: 5, eastTrust: 5 }
                },
                closeOnPick: true
              }]),
          { id: 'leave', label: { zh: '步出展厅看金鸡湖落日', en: 'Step out toward Jinji Lake' }, secondary: true, closeOnPick: true }
        ]
      }
    }
  }
}
