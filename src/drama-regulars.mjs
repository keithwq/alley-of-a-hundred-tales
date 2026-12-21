export function buildLeaseRegularsDrama(state, lease, leasePresets) {
  const mem = state.npcMemory || {}
  const stages = [
    mem.arc_sulan_stage || 0,
    mem.arc_aning_stage || 0,
    mem.arc_folio_stage || 0
  ]
  const lastDays = [
    mem.arc_sulan_day || 0,
    mem.arc_aning_day || 0,
    mem.arc_folio_day || 0
  ]
  const cursor = mem.shop_guest_cursor || 0

  const rebrandNode = {
    speaker: { zh: '刻匾老木匠', en: 'Master Plaque Carver' },
    title: { zh: '更换 3D 木雕店招', en: 'Hang a New 3D Storefront Plaque' },
    paragraphs: [
      {
        zh: '选一块新字号，平江路街面与堂内的 3D 木雕匾额即刻同步换新：',
        en: 'Choose a new signboard—both the Pingjiang street facade and your interior 3D plaque update immediately:'
      }
    ],
    choices: Object.values(leasePresets).map(p => ({
      id: 'rebrand_' + p.id,
      label: { zh: `换挂「${p.titleZh}」`, en: `Hang "${p.titleEn}"` },
      effects: {
        mutateShopLease: {
          leased: true,
          presetId: p.id,
          titleZh: p.titleZh,
          titleEn: p.titleEn,
          subZh: p.subZh,
          subEn: p.subEn
        }
      },
      closeOnPick: true
    }))
  }

  let pickedArc = -1
  for (let offset = 0; offset < 3; offset++) {
    const idx = (cursor + offset) % 3
    if (stages[idx] < 3 && (stages[idx] === 0 || lastDays[idx] < state.day)) {
      pickedArc = idx
      break
    }
  }

  const allFinished = stages.every(s => s >= 3)

  if (allFinished) {
    return {
      startNodeId: 'root',
      nodes: {
        root: {
          speaker: { zh: '满堂老熟客 · 苏岚、阿宁与马修', en: 'Beloved Regulars · Su Lan, A-Ning & Matthew' },
          title: { zh: `${lease.titleZh} · 三教九流熟客雅集`, en: `${lease.titleEn} · Regulars' Waterside Salon` },
          subtitle: { zh: '门楣双彩灯高悬 · 柜台青瓷镇纸与素陶琵琶生辉', en: 'Twin Welcome Lanterns Lit · Counter Keepsakes Gleaming' },
          paragraphs: [
            {
              zh: '如今你的临河小铺已是平江路与金鸡湖两头传颂的风物据点：柜台上摆着苏岚送的青白瓷东方之门镇纸，博古架立着阿宁谢恩的素陶小琵琶，门楣外一对暖金彩灯映着碧水。熟客们隔三差五便聚在窗边喝茶聊新曲。',
              en: 'Your canal shopfront has become a living bridge between old Pingjiang and Jinji Lake: Su Lan’s celadon Gate paperweight gleams on the counter, A-Ning’s bisque-clay pipa graces the stand, and twin golden lanterns glow outside.'
            }
          ],
          choices: [
            {
              id: 'salon_gathering',
              label: { zh: '开席招待熟客夜话（+88 文口碑茶酒礼 · 双城人情满溢）', en: 'Host an Evening Regulars Salon (+¥88 · Dual-City Prestige)' },
              effects: {
                mins: 55,
                cash: 88,
                energy: -8,
                rep: { streetWarmth: 8, eastTrust: 8, craftGrace: 8 },
                chronicle: {
                  title: { zh: `灯影摇红 ·「${lease.titleZh}」高朋满座`, en: `Lanterns Aglow · Full House at "${lease.titleEn}"` },
                  text: { zh: '建筑师、评弹名角与汉学译者围坐一桌，窗外乌篷船载着莲花灯缓缓划过。', en: 'Architect, Pingtan star, and scholar shared tea by your window as lotus-lit boats drifted past.' }
                }
              },
              closeOnPick: true
            },
            { id: 'rename_plaque', label: { zh: '重新题刻门头 3D 木雕店招', en: 'Re-carve 3D Wooden Shop Plaque' }, next: 'rebrand' },
            { id: 'leave', label: { zh: '笑着擦净柜台', en: 'Step back from counter' }, secondary: true, closeOnPick: true }
          ]
        },
        rebrand: rebrandNode
      }
    }
  }

  // 今日在途熟客已接待完毕，提示过夜迎次日连续剧回访
  if (pickedArc === -1) {
    const toNextMorning = ((1440 - state.minutes) + 510) % 1440 || 720
    return {
      startNodeId: 'root',
      nodes: {
        root: {
          speaker: { zh: `${lease.titleZh} · 临河掌柜案`, en: `${lease.titleEn} · Shopkeeper's Ledger-Free Desk` },
          title: { zh: '今日熟客皆已尽兴而归 · 静待明日回响', en: 'Today’s Guests Have Departed · Awaiting Tomorrow’s Return' },
          subtitle: { zh: '多日连续剧推进中 · 隔日熟客将带着新因果重返', en: 'Multi-Day Serial Active · Regulars Return on Subsequent Days' },
          paragraphs: [
            {
              zh: '窗外河风渐柔，今天登门的老熟客已各自带着心事回去筹备后续。你可以先去平江夜巷或东面新城逛逛，也可以直接打烊歇到明早开门迎他们回访。',
              en: 'Today’s visitors have headed back across the bridges and metro lines to act on your advice. Stroll the night alley or lakeside—or rest till tomorrow morning to welcome their next chapter.'
            }
          ],
          choices: [
            {
              id: 'advance_next_day_guest',
              label: { zh: '收铺枕水歇至次日晨市（直达明日 08:30 迎熟客续篇）', en: 'Close Shop & Wake Tomorrow Morning (08:30 · Next Episode)' },
              effects: {
                mins: toNextMorning,
                energy: 65,
                chronicle: {
                  title: { zh: '卸板开门 · 又是一朝水巷晨光', en: 'Shutters Opened to a New Canal Morning' },
                  text: { zh: '隔夜醒来推开临河木窗，熟悉的脚步声又在青石板上响了起来。', en: 'A new day dawns over Pingjiang Road, bringing familiar footsteps back to your threshold.' }
                }
              },
              closeOnPick: true
            },
            { id: 'rename_plaque', label: { zh: '重新题刻门头 3D 木雕店招', en: 'Re-carve 3D Wooden Shop Plaque' }, next: 'rebrand' },
            { id: 'leave', label: { zh: '出门逛逛街巷', en: 'Step out for a stroll' }, secondary: true, closeOnPick: true }
          ]
        },
        rebrand: rebrandNode
      }
    }
  }

  // ── 熟客线 A：湖西青年建筑师苏岚（3 幕跨日连续剧） ──
  if (pickedArc === 0) {
    const act = stages[0]
    if (act === 0) {
      return {
        startNodeId: 'root',
        nodes: {
          root: {
            speaker: { zh: '进店客人 · 湖西青年建筑师苏岚（第一幕）', en: 'Guest · Su Lan, Jinji Lake Architect (Act I)' },
            title: { zh: `${lease.titleZh} · 寻一捧粗陶火气`, en: `${lease.titleEn} · Seeking Bisque-Clay Warmth` },
            subtitle: { zh: '熟客连续剧 · 苏岚篇（1/3）', en: 'Regular Serial · Su Lan (1/3)' },
            paragraphs: [
              {
                zh: '一位刚下 1 号线地铁的年轻建筑师推门进来，目光落在你的柜台上：“我在东面画了一整周超高层幕墙，总觉得少了点手掌的温度。掌柜的，给挑件带着粗陶火气的老器物镇镇书桌？”',
                en: 'A young architect fresh off Metro Line 1 steps inside, exhaling softly: “I’ve been drafting lakeside towers all week and needed something with human thumbprints on it. Got a piece with real bisque-clay warmth for my studio desk?”'
              }
            ],
            choices: [
              {
                id: 'serve_architect_warm',
                label: { zh: '取素烧粗陶小炉相赠配茶，按公道价结缘（+65 文 · 约好隔日带同事再访）', en: 'Pair a bisque-clay stove with canal tea at a fair price (+¥65 · She promises to return)' },
                effects: {
                  mins: 45,
                  cash: 65,
                  energy: -8,
                  rep: { streetWarmth: 6, eastTrust: 8 },
                  memory: { arc_sulan_stage: 1, arc_sulan_stance: 'warm', arc_sulan_day: state.day, shop_guest_cursor: 1 },
                  completeEvent: 'shop_guest_architect',
                  chronicle: {
                    title: { zh: '小铺初遇 · 为湖西建筑师留住一捧粗陶暖意', en: 'Act I · Clay Warmth for a Lakeside Architect' },
                    text: { zh: '苏岚捧着粗陶茶炉满心欢喜回园区，临走说明天要带外方主创建筑师再来讨教“双釉器”。', en: 'Su Lan carried your bisque-clay stove back to Jinji Lake, promising to return another day with her lead design partner.' }
                  }
                },
                closeOnPick: true
              },
              {
                id: 'serve_architect_sharp',
                label: { zh: '借“孤品老窑”名头翻倍开高价（+105 文 · 赚快钱但埋下疑云）', en: 'Pitch it as a "rare kiln relic" at double price (+¥105 · Fast profit, risky trust)' },
                effects: {
                  mins: 45,
                  cash: 105,
                  energy: -8,
                  rep: { tradeWit: 8, streetWarmth: -4, eastTrust: -4 },
                  memory: { arc_sulan_stage: 1, arc_sulan_stance: 'sharp', arc_sulan_day: state.day, shop_guest_cursor: 1 },
                  completeEvent: 'shop_guest_architect',
                  chronicle: {
                    title: { zh: '高价售炉 · 苏岚将信将疑携器归东城', en: 'Act I · High-Priced Kiln Claim' },
                    text: { zh: '苏岚付了百余文带走粗陶炉，只是出门前多看了两眼炉底的新泥胎印。', en: 'Su Lan paid the steep price, though her eyes lingered thoughtfully on the fresh clay base before leaving.' }
                  }
                },
                closeOnPick: true
              },
              { id: 'rename_plaque', label: { zh: '重新题刻门头 3D 木雕店招', en: 'Re-carve 3D Wooden Shop Plaque' }, next: 'rebrand' }
            ]
          },
          rebrand: rebrandNode
        }
      }
    }

    if (act === 1) {
      const wasWarm = mem.arc_sulan_stance !== 'sharp'
      return {
        startNodeId: 'root',
        nodes: {
          root: {
            speaker: { zh: '回访熟客 · 苏岚与法国合伙人陆克（第二幕）', en: 'Returning Regular · Su Lan & Partner Luc (Act II)' },
            title: { zh: '双釉打样 · 青白瓷镇纸落柜台', en: 'Dual-Glaze Prototype · Celadon Paperweight Gift' },
            subtitle: { zh: '熟客连续剧 · 苏岚篇（2/3 · 触发店内 3D 陈设变化）', en: 'Regular Serial · Su Lan (2/3 · Adds 3D Counter Prop)' },
            paragraphs: [
              wasWarm
                ? {
                    zh: '苏岚带着一位戴圆框眼镜的法国建筑师笑吟吟跨进门槛：“掌柜的，上次那只粗陶小炉摆在湖西模型室里太惊艳了！陆克特地用园区工作室的青白瓷釉烧了一尊微缩『东方之门』镇纸送你，想跟你联名订一批外青瓷、内素陶的伴手雅器！”',
                    en: 'Su Lan returns beaming beside a bespectacled French architect: “Your bisque stove stole the show at our Jinji Lake studio! Luc fired a miniature celadon Gate of the Orient paperweight for your counter—and wants to commission a dual-glaze collection with your shop!”'
                  }
                : {
                    zh: '苏岚带着事务所懂陶瓷的法国合伙人陆克推门而入，神色有些微妙：“掌柜的，陆克一眼看出上次那只茶炉是今年新烧的素胎……不过他说器型确实拙朴耐看。这单湖西联名订制，你是实诚补件样品挽回口碑，还是不接这茬？”',
                    en: 'Su Lan walks back in with her ceramics-savvy partner Luc, arching a brow: “Luc spotted right away that last week’s stove was newly fired… yet he still loves its honest silhouette. Care to make it right with a fair dual-glaze sample and win back our studio’s trust?”'
                  }
            ],
            choices: [
              {
                id: 'sulan_act2_collab',
                label: wasWarm
                  ? { zh: '欣然收下青白瓷镇纸并签下双釉定制（+85 文 · 3D 柜台新增东方之门青瓷镇纸）', en: 'Accept Celadon Paperweight & Sign Dual-Glaze Order (+¥85 · New 3D Counter Prop)' }
                  : { zh: '坦诚致歉并赠两件手捏茶盏补情分（+45 文 · 化解前嫌并获赠 3D 青瓷镇纸）', en: 'Apologize candidly & gift two tea cups (+¥45 · Redeem trust & earn 3D Celadon Prop)' },
                effects: {
                  mins: 50,
                  cash: wasWarm ? 85 : 45,
                  energy: -10,
                  rep: { eastTrust: 14, streetWarmth: 8, craftGrace: 8 },
                  mutateShopDecor: { celadonPaperweight: true },
                  memory: { arc_sulan_stage: 2, arc_sulan_stance: 'warm', arc_sulan_day: state.day, shop_guest_cursor: 1 },
                  completeEvent: 'shop_sulan_act2',
                  chronicle: {
                    title: { zh: '青瓷镇柜 · 东方之门微缩雅器立上掌柜案', en: 'Act II · Celadon Gate Paperweight Graces Your Counter' },
                    text: { zh: '一尊温润如玉的青白瓷微缩东方之门稳稳立在你的粗陶茶盘旁，古今双釉在同一张木柜台上相映成趣。', en: 'A lustrous miniature celadon Gate of the Orient now rests on your wooden counter—modern lakeside glaze beside ancient canal timber.' }
                  }
                },
                closeOnPick: true
              },
              { id: 'leave', label: { zh: '请他们先坐窗边喝杯茶', en: 'Offer window tea first' }, secondary: true, closeOnPick: true }
            ]
          }
        }
      }
    }

    return {
      startNodeId: 'root',
      nodes: {
        root: {
          speaker: { zh: '老熟客 · 建筑师苏岚（第三幕·收官）', en: 'Old Friend · Architect Su Lan (Act III · Finale)' },
          title: { zh: '双年展导览授牌 · 门楣高悬迎客双彩灯', en: 'Biennale Feature · Twin Golden Welcome Lanterns' },
          subtitle: { zh: '熟客连续剧 · 苏岚篇完结（触发平江街面与店内 3D 双彩灯）', en: 'Su Lan Finale · Unlocks Street & Interior 3D Welcome Lanterns' },
          paragraphs: [
            {
              zh: '苏岚捧着刚印好的中英双语《金鸡湖—平江路城市双面风物册》兴冲冲跑进店：“成了！你的铺子被选为双城建筑漫步首站！事务所特地请老街灯匠扎了一对暖金迎客彩灯挂在你门头，分红也一并结清！”',
              en: 'Su Lan bursts in holding crisp bilingual copies of the "Jinji Lake – Pingjiang Dual-City Guide": “We made the cover! Your storefront is now the flagship stop of the cross-city design walk—and we commissioned twin golden welcome lanterns for your doorway!”'
            }
          ],
          choices: [
            {
              id: 'sulan_act3_lanterns',
              label: { zh: '挂起门头迎客双彩灯，收下双城联名分红（+120 文 · 街面与店内 3D 彩灯点亮）', en: 'Hang Twin 3D Welcome Lanterns & Claim Biennale Dividend (+¥120)' },
              effects: {
                mins: 50,
                cash: 120,
                energy: -8,
                rep: { eastTrust: 18, streetWarmth: 12, tradeWit: 10 },
                mutateShopDecor: { celadonPaperweight: true, lanternPair: true },
                memory: { arc_sulan_stage: 3, arc_sulan_day: state.day, shop_guest_cursor: 1 },
                completeEvent: 'shop_sulan_act3',
                chronicle: {
                  title: { zh: '双灯映河 · 临河小铺荣列双城风物首站', en: 'Act III Finale · Twin Golden Lanterns Over the Canal' },
                  text: { zh: '走出店门仰头一望，平江路临河门楣已多了一对暖金迎客彩灯，连东面湖滨展厅的买手都慕名寻来。', en: 'Step outside and look up—twin warm-gold welcome lanterns now frame your Pingjiang doorway, drawing admirers from across the lake.' }
                }
              },
              closeOnPick: true
            }
          ]
        }
      }
    }
  }

  // ── 熟客线 B：怀抱琵琶的年轻学徒阿宁（3 幕跨日连续剧） ──
  if (pickedArc === 1) {
    const act = stages[1]
    if (act === 0) {
      return {
        startNodeId: 'root',
        nodes: {
          root: {
            speaker: { zh: '进店客人 · 琵琶学徒阿宁（第一幕）', en: 'Guest · Pipa Apprentice A-Ning (Act I)' },
            title: { zh: `${lease.titleZh} · 白玉拨片借行头`, en: `${lease.titleEn} · The Jade Plectrum Pledge` },
            subtitle: { zh: '熟客连续剧 · 阿宁篇（1/3）', en: 'Regular Serial · A-Ning (1/3)' },
            paragraphs: [
              {
                zh: '穿素色旗袍的姑娘抱着琵琶怯生生进门：“掌柜的，今晚我要替师父上书场开篇，想用这枚家传白玉拨片暂押三十文置办一身体面行头，三日后领了堂彩一定来赎……”',
                en: 'A young musician in a plain qipao steps up hesitantly: “Shopkeeper… I’m filling in on the Pingtan stage tonight and need 30 coins for proper stage attire. Could I pledge my family’s jade plectrum for a few days?”'
              }
            ],
            choices: [
              {
                id: 'help_apprentice',
                label: { zh: '不收玉拨片，白借她行头银钱并约好去捧场（+40 文回礼 · 街坊盛赞仁义）', en: 'Let her keep the jade pick & back her debut (+¥40 Gratitude · Warmth +12)' },
                effects: {
                  mins: 45,
                  cash: 40,
                  energy: -8,
                  rep: { streetWarmth: 12, craftGrace: 8 },
                  memory: { arc_aning_stage: 1, arc_aning_stance: 'generous', arc_aning_day: state.day, shop_guest_cursor: 2 },
                  completeEvent: 'shop_guest_pipa',
                  chronicle: {
                    title: { zh: '义助书场新秀 · 玉拨片原物奉还', en: 'Act I · Backed a Young Pingtan Musician' },
                    text: { zh: '阿宁眼眶微热抱琴行礼，当晚领了头彩便送来四十文谢礼，约好改日再来向你讨教曲意。', en: 'Moved by your trust, A-Ning triumphed that evening and promised to visit again whenever stage jitters strike.' }
                  }
                },
                closeOnPick: true
              },
              {
                id: 'pawn_strictly',
                label: { zh: '按老规矩写押契收下玉拨片，到期计息（+60 文赎金 · 稳妥生财）', en: 'Write a formal pawn slip with interest (+¥60 Redemption · Business is business)' },
                effects: {
                  mins: 45,
                  cash: 60,
                  energy: -6,
                  rep: { tradeWit: 8, streetWarmth: -2 },
                  memory: { arc_aning_stage: 1, arc_aning_stance: 'pawn', arc_aning_day: state.day, shop_guest_cursor: 2 },
                  completeEvent: 'shop_guest_pipa',
                  chronicle: {
                    title: { zh: '立契押玉 · 规矩分明结清赎银', en: 'Act I · A Strictly Written Pledge' },
                    text: { zh: '阿宁按契赎回了白玉拨片，虽少了几分热络，却也认你是个守契的明白掌柜。', en: 'A-Ning redeemed her jade pick on schedule—formal, yet respectful of your clear ledger.' }
                  }
                },
                closeOnPick: true
              },
              { id: 'rename_plaque', label: { zh: '重新题刻门头 3D 木雕店招', en: 'Re-carve 3D Wooden Shop Plaque' }, next: 'rebrand' }
            ]
          },
          rebrand: rebrandNode
        }
      }
    }

    if (act === 1) {
      const isArtistToo = state.identityTags.includes('pingtan_artist')
      return {
        startNodeId: 'root',
        nodes: {
          root: {
            speaker: { zh: '回访熟客 · 书场新秀阿宁（第二幕）', en: 'Returning Regular · A-Ning (Act II)' },
            title: { zh: '临窗听橹 · 解开新腔慢半拍心结', en: 'Listening to Canal Oars · Finding the Missing Half-Beat' },
            subtitle: { zh: '熟客连续剧 · 阿宁篇（2/3）', en: 'Regular Serial · A-Ning (2/3)' },
            paragraphs: [
              {
                zh: '散场后的阿宁抱着琵琶坐到你店里临河小桌旁，轻轻叹气：“顾先生说我指法一板一眼全对，可就是少了平江水巷的『呼吸气』。掌柜的天天守着这条河，你听这水声究竟慢在哪儿？”',
                en: 'After her set, A-Ning rests her pipa beside your canal window with a quiet sigh: “Master Gu says my fingering is textbook-perfect, yet lacks Pingjiang’s ‘breathing pulse.’ You watch this canal every day—what am I missing?”'
              }
            ],
            choices: [
              {
                id: 'aning_act2_water_tempo',
                label: isArtistToo
                  ? { zh: '【同行知音】推开木窗以摇橹回水节拍合奏半曲（+78 文堂彩分润 · 雅艺大涨）', en: '[Fellow Stage Artist] Duet to the rhythm of passing oars (+¥78 · Grace +16)' }
                  : { zh: '推开临河木窗，请她按船桨入水后的余波留白起调（+58 文谢茶礼 · 茅塞顿开）', en: 'Open the canal lattice & point out the pause between oar strokes (+¥58 · Epiphany)' },
                effects: {
                  mins: 50,
                  cash: isArtistToo ? 78 : 58,
                  energy: -8,
                  rep: { craftGrace: isArtistToo ? 16 : 12, streetWarmth: 8 },
                  memory: { arc_aning_stage: 2, arc_aning_day: state.day, shop_guest_cursor: 2 },
                  completeEvent: 'shop_aning_act2',
                  chronicle: {
                    title: { zh: '推窗借水声 · 一语点醒琵琶人', en: 'Act II · Borrowing Rhythm from the Canal Oars' },
                    text: { zh: '阿宁顺着窗外船橹划水的留白拨出三声轮指，眉眼骤然舒展：“原来留白不在谱子里，在河风里！”', en: 'Matching her tremolo to the hush after an oar stroke, A-Ning’s eyes lit up: “The pause isn’t on the page—it’s on the water!”' }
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
          speaker: { zh: '挂牌名角 · 阿宁（第三幕·收官）', en: 'Acclaimed Balladeer · A-Ning (Act III · Finale)' },
          title: { zh: '满堂彩谢恩 · 素陶小琵琶立上店堂', en: 'Ovation Gift · Bisque-Clay Mini Pipa on Your Stand' },
          subtitle: { zh: '熟客连续剧 · 阿宁篇完结（店内实时新增 3D 素陶琵琶摆件）', en: 'A-Ning Finale · Places 3D Bisque-Clay Pipa in Your Shop' },
          paragraphs: [
            {
              zh: '如今已是临水书场压轴名角的阿宁特地捧来一只锦盒，里头是一具手捏素烧小琵琶：“昨晚新腔满堂喝彩，茶客们全打听我常去哪家店偷师！这具素陶琵琶摆在你店堂里，往后书场散场的熟客都认准你这块招牌！”',
              en: 'Now headlining the waterside stage, A-Ning presents a hand-pinched bisque-clay miniature pipa: “Last night’s ballad brought the house down, and every listener asked where I found my rhythm! Keep this clay pipa on display—my audience is yours now!”'
            }
          ],
          choices: [
            {
              id: 'aning_act3_pipa_gift',
              label: { zh: '将 3D 素陶小琵琶安放店堂，收下书场联名茶礼（+108 文 · 3D 琵琶摆件落座）', en: 'Display 3D Clay Pipa in Shop & Accept Stage Gift (+¥108)' },
              effects: {
                mins: 45,
                cash: 108,
                energy: -6,
                rep: { craftGrace: 18, streetWarmth: 14 },
                mutateShopDecor: { clayPipa: true },
                memory: { arc_aning_stage: 3, arc_aning_day: state.day, shop_guest_cursor: 2 },
                completeEvent: 'shop_aning_act3',
                chronicle: {
                  title: { zh: '素陶琴影 · 书场压轴名角赠琴镇店', en: 'Act III Finale · A-Ning’s Clay Pipa Graces the Shop' },
                  text: { zh: '一具温润古朴的手捏素陶小琵琶稳稳立在店堂木座上，弦歌与茶香从此不分彼此。', en: 'A warm bisque-clay pipa ornament now stands proudly inside your storefront—a lasting emblem of canal artistry.' }
                }
              },
              closeOnPick: true
            }
          ]
        }
      }
    }
  }

  // ── 熟客线 C：水路旧货客老周 & 汉学译者马修 Matthew（3 幕跨日连续剧） ──
  const act = stages[2]
  if (act === 0) {
    return {
      startNodeId: 'root',
      nodes: {
        root: {
          speaker: { zh: '进店奇客 · 蓑衣旧货客老周（第一幕）', en: 'Guest · Canal Salvager Old Zhou (Act I)' },
          title: { zh: `${lease.titleZh} · 老宅夹墙里的半册《灯船谱》`, en: `${lease.titleEn} · Half a Lost Lantern-Boat Folio` },
          subtitle: { zh: '熟客连续剧 · 水巷残谱篇（1/3）', en: 'Regular Serial · Lost Canal Folio (1/3)' },
          paragraphs: [
            {
              zh: '刚从摇橹船上岸的旧货客老周抖落蓑衣水珠，神秘兮兮地从油布包里摸出半册虫蛀线装谱：“修悬桥老宅拆出来的半部《平江莲花灯船谱》，可惜缺了下半卷。掌柜的，留你店里压柜等有缘人，还是转手卖给收废纸的？”',
              en: 'Fresh off a sculling boat, salvager Old Zhou unwraps oilcloth to reveal half a thread-bound manual: “Pulled this half-volume of the ‘Pingjiang Lotus Lantern-Boat Craft’ from an old beam—missing its second half. Care to keep it on your counter for fate to match?”'
            }
          ],
          choices: [
            {
              id: 'folio_act1_keep',
              label: { zh: '付二十五文润手费郑重收在柜台显眼处（-25 文 · 静候识货知音）', en: 'Pay ¥25 fairly & display the half-folio by your window (-¥25 · Await its match)' },
              disabled: state.cash < 25,
              effects: {
                mins: 40,
                cash: -25,
                energy: -6,
                rep: { streetWarmth: 8, craftGrace: 8 },
                memory: { arc_folio_stage: 1, arc_folio_stance: 'commons', arc_folio_day: state.day, shop_guest_cursor: 0 },
                completeEvent: 'shop_folio_act1',
                chronicle: {
                  title: { zh: '半部残谱留临河 · 静候另一半归璧', en: 'Act I · Half a Lantern-Boat Folio Displayed' },
                  text: { zh: '泛黄的《灯船谱》上半卷摊在临河窗台下，路过的摇橹船娘和外国学者都忍不住多瞧两眼。', en: 'Placed beneath your canal window, the weathered lantern-boat pages soon catch curious glances from passing boats.' }
                }
              },
              closeOnPick: true
            },
            {
              id: 'folio_act1_consign',
              label: { zh: '分文不出代为寄卖抽成（+30 文定金 · 商贾算计）', en: 'Take it on zero-cost consignment for a broker cut (+¥30 Deposit)' },
              effects: {
                mins: 40,
                cash: 30,
                energy: -6,
                rep: { tradeWit: 8 },
                memory: { arc_folio_stage: 1, arc_folio_stance: 'auction', arc_folio_day: state.day, shop_guest_cursor: 0 },
                completeEvent: 'shop_folio_act1',
                chronicle: {
                  title: { zh: '代挂残卷 · 待价而沽候买主', en: 'Act I · Consigned the Half-Folio' },
                  text: { zh: '老周留下半册残谱与联络口信，约好有了买主再来分账。', en: 'Old Zhou left the half-manual on consignment, waiting to see who bites.' }
                }
              },
              closeOnPick: true
            },
            { id: 'rename_plaque', label: { zh: '重新题刻门头 3D 木雕店招', en: 'Re-carve 3D Wooden Shop Plaque' }, next: 'rebrand' }
          ]
        },
        rebrand: rebrandNode
      }
    }
  }

  if (act === 1) {
    return {
      startNodeId: 'root',
      nodes: {
        root: {
          speaker: { zh: '异国熟客 · 汉学译者马修 Matthew & 老周（第二幕）', en: 'Regulars · Translator Matthew & Old Zhou (Act II)' },
          title: { zh: '古今双语合璧 · 失传莲花河灯图重现', en: 'Two Halves Reunited · The Lost Lotus Boat-Lamp Diagram' },
          subtitle: { zh: '熟客连续剧 · 水巷残谱篇（2/3）', en: 'Regular Serial · Lost Canal Folio (2/3)' },
          paragraphs: [
            {
              zh: '旅居平江路五年的英国译者马修夹着皮包冲进店里，颤抖着掏出他从伦敦旧书肆淘回的下半卷残页——与你柜台上的上半卷断口严丝合缝！赶来的老周拍腿惊叹：“全了！这是失传六十年的乌篷船头双色莲花河灯扎法！”',
              en: 'British translator Matthew hurries inside and lays down a half-folio he found in an old London bookshop—the torn paper teeth lock seamlessly into Old Zhou’s half on your counter! Old Zhou gasps: “Complete at last—the lost sixty-year craft of twin lotus bow-lamps!”'
            }
          ],
          choices: [
            {
              id: 'folio_act2_bilingual',
              label: { zh: '促成中英双语影印刊行，将原图交沈船娘复原河灯（+92 文稿酬分润 · 中外传颂）', en: 'Publish a bilingual folio & gift plans to Boatwoman Shen (+¥92 · High Honor)' },
              effects: {
                mins: 55,
                cash: 92,
                energy: -10,
                rep: { craftGrace: 14, streetWarmth: 12, eastTrust: 10 },
                memory: { arc_folio_stage: 2, arc_folio_stance: 'commons', arc_folio_day: state.day, shop_guest_cursor: 0 },
                completeEvent: 'shop_folio_act2',
                chronicle: {
                  title: { zh: '异国半卷归姑苏 · 双语灯船谱定稿', en: 'Act II · Across Oceans, Two Halves Reunite' },
                  text: { zh: '你在扉页题上自家店号，马修连夜英译，沈船娘则拿着复原图纸去东麒麟桥扎制新河灯了。', en: 'With your shop’s seal on the bilingual colophon, Auntie Shen took the restored drawings to craft real lotus bow-lamps.' }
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
        speaker: { zh: '马修、老周与摇橹沈船娘（第三幕·收官）', en: 'Matthew, Old Zhou & Boatwoman Shen (Act III · Finale)' },
        title: { zh: '乌篷船头莲灯亮 · 水陆两旺谢掌柜', en: 'Lotus Lamps Aglow on the Sculling Boat Bow' },
        subtitle: { zh: '熟客连续剧 · 残谱篇完结（点亮摇橹船水路 3D 船头莲花河灯）', en: 'Folio Finale · Lights 3D Lotus Bow-Lamps on Canal Boats' },
        paragraphs: [
          {
            zh: '傍晚河面传来清亮吴歌，沈船娘把乌篷船一直摇到你后窗下——船头新挂的双色莲花河灯在碧波里熠熠生辉！马修举着刚印出的双语画册向你致意：“现在中外旅人坐摇橹船看见船头莲灯，都知道是在你铺子里合璧重生的！”',
            en: 'A Wu ballad drifts beneath your rear canal window—Auntie Shen’s canopy boat glides past with newly lit twin lotus lamps glowing at its bow! Matthew raises the fresh bilingual booklet: “Every passenger on the canal now hears how your shop reunited this craft!”'
          }
        ],
        choices: [
          {
            id: 'folio_act3_lotus_lit',
            label: { zh: '凭窗共饮桂花冬酿，见证水路 3D 莲花灯长明（+115 文版税与船礼）', en: 'Toast by the Window as 3D Boat Lotus Lamps Glow (+¥115 Royalties)' },
            effects: {
              mins: 45,
              cash: 115,
              energy: -6,
              boatLotusLit: true,
              rep: { streetWarmth: 14, craftGrace: 14, tradeWit: 10 },
              memory: { arc_folio_stage: 3, arc_folio_day: state.day, shop_guest_cursor: 0 },
              completeEvent: 'shop_folio_act3',
              chronicle: {
                title: { zh: '莲灯照平江 · 乌篷船头重现六十年前温润光影', en: 'Act III Finale · Restored Lotus Lamps Light the Canal' },
                text: { zh: '再去东麒麟桥登摇橹船入舱，便能看见船头那盏为你而亮的 3D 莲花河灯。', en: 'Board Auntie Shen’s sculling boat at Qilin Pier anytime to admire the glowing 3D lotus lamp on the bow.' }
              }
            },
            closeOnPick: true
          }
        ]
      }
    }
  }
}
