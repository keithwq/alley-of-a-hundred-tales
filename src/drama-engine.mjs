import { applyDramaEffects, getNeighborDiscount, totalWorldMinutes } from './world-state.mjs'
import { buildLeaseRegularsDrama } from './drama-regulars.mjs'
import { buildBackAlleyChainDrama } from './drama-alley.mjs'
import { buildCurioChainDrama } from './drama-curio.mjs'
import { buildWaterwayChainDrama } from './drama-waterway.mjs'
import { buildEastGalleryChainDrama } from './drama-pavilion.mjs'

export const SPACES = {
  loft: {
    id: 'loft',
    zone: 'west',
    anchorType: 'landmark',
    anchorId: 'e5_court',
    demoUnlocked: true,
    glaze: 'bisque',
    badge: { zh: '住处', en: 'Home' },
    shortName: { zh: '桂花阁楼', en: 'Loft' },
    name: { zh: '桂花小院 · 住处木阁楼', en: 'Osmanthus Courtyard · Timber Loft' },
    doorHint: { zh: '推窗见瓦 · 歇脚与翻阅姑苏履历', en: 'Tile-View Window · Rest & Life Almanac' }
  },
  panfried: {
    id: 'panfried',
    zone: 'west',
    anchorType: 'actor',
    anchorId: 'shop_E6',
    demoUnlocked: true,
    glaze: 'bisque',
    badge: { zh: '早茶', en: 'Buns' },
    shortName: { zh: '生煎早茶', en: 'Pan-Fried Buns' },
    name: { zh: '沈记苏式生煎早茶铺', en: "Master Shen's Pan-Fried Bun Shop" },
    doorHint: { zh: '听声起锅 · 邻桌早茶市井风声', en: 'Sizzling Skillet · Morning Alley Gossip' }
  },
  sweetsoup: {
    id: 'sweetsoup',
    zone: 'west',
    anchorType: 'actor',
    anchorId: 'shop_E2',
    demoUnlocked: true,
    glaze: 'bisque',
    badge: { zh: '糖水', en: 'Sweets' },
    shortName: { zh: '绿豆糖水', en: 'Sweet Soup' },
    name: { zh: '周阿婆绿豆汤糖水铺', en: "Auntie Zhou's Sweet Soup Shop" },
    doorHint: { zh: '薄荷鸡头米 · 临窗歇脚听街坊闲话', en: 'Mint Mung-Bean & Gorgon Soup by the Canal' }
  },
  teahouse: {
    id: 'teahouse',
    zone: 'west',
    anchorType: 'landmark',
    anchorId: 'w5_tea',
    demoUnlocked: true,
    glaze: 'bisque',
    badge: { zh: '书场', en: 'Pingtan' },
    shortName: { zh: '评弹茶馆', en: 'Teahouse' },
    name: { zh: '临水茶馆 · 评弹书场', en: 'Waterside Teahouse & Pingtan Stage' },
    doorHint: { zh: '琵琶三弦 · 书场水牌与跨城来电分岔', en: 'Ballad Stage · Wooden Bill & Cross-City Call' }
  },
  suzhoufan: {
    id: 'suzhoufan',
    zone: 'west',
    anchorType: 'actor',
    anchorId: 'shop_W2a',
    demoUnlocked: true,
    glaze: 'bisque',
    badge: { zh: '苏工', en: 'Craft' },
    shortName: { zh: '扇庄木刻', en: 'Fan Studio' },
    name: { zh: '清风扇庄 · 苏绣木刻坊', en: 'Breeze Folding-Fan & Woodblock Studio' },
    doorHint: { zh: '雅扇题跋 · 苏工订制与可选绘扇彩蛋', en: 'Artisan Commissions & Optional Fan Painting' }
  },
  curio: {
    id: 'curio',
    zone: 'west',
    anchorType: 'actor',
    anchorId: 'shop_W3',
    demoUnlocked: false,
    glaze: 'bisque',
    badge: { zh: '古玩', en: 'Curios' },
    shortName: { zh: '旧书古玩', en: 'Curio Shop' },
    name: { zh: '松影旧书古玩杂货铺', en: 'Pine-Shadow Old Books & Curios' },
    doorHint: { zh: '古籍印谱 · 真伪掌眼与双城行商门路', en: 'Rare Folios · Appraisal & Cross-City Brokerage' },
    demoTeaser: {
      zh: '门缝里透出旧宣纸与檀木香。在 $4.99 完整版中，推门可与许掌柜鉴识真伪印谱，打通「平江淘货 → 东面湖滨展厅溢价出手」的行商线，或卷入背街暗巷的掉包迷局。',
      en: 'Sandalwood and aged paper drift through the shutters. In the $4.99 Complete Edition, appraise disputed Ming-style seals with Broker Xu to launch your Cross-City Merchant career—or slip into back-alley intrigue.'
    }
  },
  lease_shop: {
    id: 'lease_shop',
    zone: 'west',
    anchorType: 'actor',
    anchorId: 'shop_W1',
    demoUnlocked: false,
    glaze: 'bisque',
    badge: { zh: '旺铺', en: 'Shopfront' },
    shortName: { zh: '临河铺位', en: 'Canal Lease' },
    name: { zh: '枕河临街铺位（可盘租自营）', en: 'Waterside Storefront (Leasable)' },
    doorHint: { zh: '盘店换匾 · 自定木雕店招迎送百态客', en: 'Carve Your Own Plaque & Host Story Guests' },
    demoTeaser: {
      zh: '木门挂着「吉铺招租」老木牌。在 $4.99 完整版中，可盘下这间临河铺面，亲手定制 3D 木雕店招（茶器肆 / 夜酒馆 / 风物书室），无需做枯燥进销存表格，每位进店顾客都是一段市井奇遇。',
      en: 'A weathered "For Lease" board swings over the canal. Unlock the $4.99 Complete Edition to claim this shopfront, hang your own 3D carved wooden plaque, and host colorful guests carrying bespoke Suzhou dramas—zero spreadsheet grind.'
    }
  },
  waterway: {
    id: 'waterway',
    zone: 'west',
    anchorType: 'landmark',
    anchorId: 'qilin',
    demoUnlocked: false,
    glaze: 'bisque',
    badge: { zh: '水路', en: 'Boat' },
    shortName: { zh: '摇橹船舱', en: 'Canal Boat' },
    name: { zh: '平江摇橹船 · 乌篷水路舱', en: 'Pingjiang Sculling Boat Cabin' },
    doorHint: { zh: '穿桥听橹 · 船娘私语与南北水路摆渡', en: 'Glide Under Stone Bridges · Boatwoman Lore' },
    demoTeaser: {
      zh: '乌篷船系在东麒麟桥石埠旁轻轻摇晃。在 $4.99 完整版中，可登船入舱听沈船娘唱吴歌、打听水路私货风声，并乘船穿行整条平江夜河。',
      en: 'A canopy boat rocks gently against Qilin Bridge pier. In the $4.99 Complete Edition, step aboard Auntie Shen’s cabin for Wu river ballads, midnight canal secrets, and effortless waterway passage.'
    }
  },
  back_alley: {
    id: 'back_alley',
    zone: 'west',
    anchorType: 'actor',
    anchorId: 'shop_QL',
    demoUnlocked: false,
    glaze: 'bisque',
    badge: { zh: '暗巷', en: 'Alley' },
    shortName: { zh: '背街暗巷', en: 'Back Alley' },
    name: { zh: '悬桥背街暗巷 · 琥珀夜灯处', en: 'Mossy Back-Alley · Amber Lantern Nook' },
    doorHint: { zh: '入夜亮灯 · 摆平市井旧账与江湖门路', en: 'Lit After Dusk · Street Fixers & Off-Book Deals' },
    demoTeaser: {
      zh: '深巷青苔墙角悬着一盏未点的琥珀小灯。在 $4.99 完整版中，红灯笼夜巷亮起后步入此巷，可结识陆三哥，开启替街坊说和旧账、智破古玩局的「市井江湖线」。',
      en: 'An unlit amber lantern hangs deep in the mossy lane. In the $4.99 Complete Edition, return after dusk when the lantern glows to broker street truces and outwit grey-market hustlers.'
    }
  },
  east_office: {
    id: 'east_office',
    zone: 'east',
    anchorType: 'east_door',
    anchorId: 'door_office',
    demoUnlocked: true,
    glaze: 'celadon',
    badge: { zh: '新城', en: 'Office' },
    shortName: { zh: '湖西会议室', en: 'Skyline Office' },
    name: { zh: '金鸡湖西 · 青白瓷写字楼会议室', en: 'Jinji Lake West · Celadon Skyline Boardroom' },
    doorHint: { zh: '落地湖景 · 跨城提案与双城上班族日常', en: 'Panoramic Lake View · Cross-City Project Hub' }
  },
  east_gallery: {
    id: 'east_gallery',
    zone: 'east',
    anchorType: 'east_door',
    anchorId: 'door_gallery',
    demoUnlocked: false,
    glaze: 'celadon',
    badge: { zh: '展厅', en: 'Pavilion' },
    shortName: { zh: '湖滨展厅', en: 'Art Pavilion' },
    name: { zh: '湖滨现代商业与风物艺术展厅', en: 'Lakeside Contemporary Art & Commerce Pavilion' },
    doorHint: { zh: '青白流线 · 古今苏工策展与国际买手对接', en: 'Celadon Curves · Heritage Curation & Collectors' },
    demoTeaser: {
      zh: '温润青白瓷弧墙内正布展《双面绣姑苏》。在 $4.99 完整版中，可将你在平江路淘到的古籍、亲题的苏扇或茶器铺联名款带进湖滨展厅，成为横跨古今的双城策展合伙人。',
      en: 'Inside the celadon-glazed pavilion, curators prepare "Double-Silk Suzhou." Unlock the $4.99 Complete Edition to bring Pingjiang curios, fans, and shop collaborations onto the global lakeside stage.'
    }
  }
}

export const WEST_SPACE_LIST = Object.values(SPACES).filter(s => s.zone === 'west')
export const EAST_SPACE_LIST = Object.values(SPACES).filter(s => s.zone === 'east')

export function isSpaceAccessible(spaceId, state) {
  const sp = SPACES[spaceId]
  if (!sp) return false
  if (state.tier !== 'demo') return true
  return Boolean(sp.demoUnlocked)
}

export const LEASE_PRESETS = {
  tea_vessel: {
    id: 'tea_vessel',
    cost: 120,
    titleZh: '听雨茶器肆',
    titleEn: 'RAIN-TEA VESSELS',
    subZh: '枕河慢焙 · 紫砂青瓷',
    subEn: 'Canal Tea & Celadon Ware'
  },
  night_bistro: {
    id: 'night_bistro',
    cost: 120,
    titleZh: '桂影小酒馆',
    titleEn: 'OSMANTHUS BISTRO',
    subZh: '桂花冬酿 · 夜巷微醺',
    subEn: 'Osmanthus Brew & Night Tales'
  },
  print_book: {
    id: 'print_book',
    cost: 120,
    titleZh: '平江风物书室',
    titleEn: 'CANAL PRINT & BOOKS',
    subZh: '梨木版画 · 旧籍新刊',
    subEn: 'Woodblocks & Local Folios'
  }
}

export const SWEETS_MENU = [
  {
    id: 'mung_bean',
    basePrice: 8,
    mins: 20,
    energy: 24,
    name: { zh: '薄荷冰绿豆汤', en: 'Peppermint Iced Mung-Bean Soup' },
    desc: { zh: '软糯绿豆配清凉薄荷露、冬瓜糖与红绿丝，一口消尽暑乏。', en: 'Chilled mung beans steeped in crisp peppermint water with candied冬瓜 strips.' },
    bubble: { zh: '冰凉薄荷香漫开来，窗外摇橹声都慢了半拍。', en: 'Cool peppermint lingers on the tongue as canal oars drift past the lattice.' }
  },
  {
    id: 'osmanthus_porridge',
    basePrice: 10,
    mins: 25,
    energy: 30,
    name: { zh: '红糖桂花糖粥', en: 'Osmanthus Brown-Sugar Porridge' },
    desc: { zh: '红铜锅慢熬赤豆白粥，浇一勺金桂糖浆，温润熨帖。', en: 'Slow-simmered red-bean rice porridge crowned with fragrant golden osmanthus syrup.' },
    bubble: { zh: '桂花蜜香裹着糯米热气，浑身都舒坦了。', en: 'Warm glutinous porridge and osmanthus honey melt away every bit of fatigue.' }
  },
  {
    id: 'ceramic_yogurt',
    basePrice: 12,
    mins: 20,
    energy: 34,
    name: { zh: '红绳白瓷酸奶', en: 'Porcelain-Jar Sweet Yogurt' },
    desc: { zh: '蓝白老瓷瓶拴着红绳，凝酪厚实微酸，回味清甜。', en: 'Thick, tangy house-cultured yogurt served in a nostalgic red-cord porcelain jar.' },
    bubble: { zh: '绵密奶香在舌尖化开，像老巷口夏夜的凉风。', en: 'Velvety and bright—like an evening breeze down a whitewashed lane.' }
  },
  {
    id: 'gorgon_soup',
    basePrice: 18,
    mins: 30,
    energy: 48,
    name: { zh: '桂花鸡头米甜汤', en: 'Osmanthus Gorgon-Fruit Sweet Soup' },
    desc: { zh: '姑苏水八仙头牌：手剥鸡头米圆润弹牙，清甜桂花汤底元气拉满。', en: 'Suzhou’s prized hand-peeled water-lily seeds, tender-chewy in clear osmanthus broth.' },
    bubble: { zh: '鸡头米软糯弹牙，清甜不腻，精气神一下子回来了！', en: 'Chewy, delicate gorgon pearls in floral broth—your stamina feels brand new!' }
  }
]

/**
 * 根据 (spaceId, hotspotId, worldState) 生成数据驱动的多轮空间情境剧节点树
 * 返回 { startNodeId, nodes: { [id]: { speaker, title, subtitle, paragraphs, chips, choices } } }
 */
export function buildSpatialDrama(spaceId, hotspotId, state) {
  const discount = getNeighborDiscount(state)
  if (spaceId === 'curio') return buildCurioChainDrama(state)
  if (spaceId === 'lease_shop' && state.worldMutations.shopLease.leased) {
    return buildLeaseRegularsDrama(state, state.worldMutations.shopLease, LEASE_PRESETS)
  }
  if (spaceId === 'waterway') return buildWaterwayChainDrama(state)
  if (spaceId === 'back_alley') return buildBackAlleyChainDrama(state)
  if (spaceId === 'east_gallery') return buildEastGalleryChainDrama(state)

  // 1. 桂花小院阁楼
  if (spaceId === 'loft') {
    if (hotspotId === 'bed_rest') {
      return {
        startNodeId: 'root',
        nodes: {
          root: {
            speaker: { zh: '阁楼木榻', en: 'Timber Loft Daybed' },
            title: { zh: '桂花小院 · 枕水小憩', en: 'Osmanthus Loft · Unhurried Rest' },
            subtitle: { zh: '无宵禁 · 任意切换你偏爱的姑苏时辰', en: 'No Curfew · Wake to Any Hour of Suzhou' },
            paragraphs: [
              {
                zh: '木窗外能望见平江路的黛瓦脊线，院中桂花枝影落在素陶地板上。你想小睡到哪个时辰再出门逛街？',
                en: 'Grey tile ridges ripple outside your lattice window while osmanthus shadows dapple the clay floor. When would you like to wake and step back out?'
              }
            ],
            choices: [
              {
                id: 'sleep_dawn',
                label: { zh: '睡到次日晨市（07:45 · 早茶生煎刚出锅）', en: 'Sleep till Morning Mist (07:45 · Fresh Buns)' },
                effects: {
                  mins: ((1440 - state.minutes) + 465) % 1440 || 720,
                  energy: 100,
                  chronicle: {
                    title: { zh: '枕水一觉到晨市', en: 'Woke to Canal Morning Mist' },
                    text: { zh: '伴着早班摇橹声醒来，推窗便是带着桂花水汽的平江清晨。', en: 'Woke to the rhythmic creak of morning oars and crisp mist drifting over the courtyard.' }
                  }
                },
                closeOnPick: true
              },
              {
                id: 'rest_afternoon',
                label: { zh: '小憩两小时（养足气力继续溜达）', en: 'Nap for 2 Hours (Restore Stamina)' },
                effects: { mins: 120, energy: 45 },
                closeOnPick: true
              },
              {
                id: 'wait_night',
                label: { zh: '静候红灯笼夜巷（调至 20:15 夜色亮灯）', en: 'Linger till Red-Lantern Night (20:15)' },
                effects: {
                  mins: state.minutes < 1215 ? (1215 - state.minutes) : (1440 - state.minutes + 1215),
                  energy: 35,
                  chronicle: {
                    title: { zh: '入夜推窗见红灯', en: 'Red Lanterns Along the Night Canal' },
                    text: { zh: '暮色收尽，整条平江路的水面映出串串暖红灯笼，背街暗巷的琥珀灯也亮了起来。', en: 'Dusk settles and strings of warm red lanterns shimmer across the canal—while deeper alleys light their amber signals.' }
                  }
                },
                closeOnPick: true
              },
              {
                id: 'leave',
                label: { zh: '还不困，继续走走', en: 'Not tired yet' },
                secondary: true,
                closeOnPick: true
              }
            ]
          }
        }
      }
    }

    // window_desk: 来历设定与平江日常感怀
    return {
      startNodeId: 'root',
      nodes: {
        root: {
          speaker: { zh: '临窗书案', en: 'Window Writing Desk' },
          title: { zh: '推窗见平江 · 来历与心境', en: 'Window Over Pingjiang · Your Origin' },
          subtitle: { zh: '开放主角：不限年龄与国籍，随时重塑你的来历底色', en: 'Open Protagonist: Any Origin, No Countdown' },
          paragraphs: [
            {
              zh: '案头摊着一本素面手记，窗下偶有乌篷船摇过石桥。在这座西面千年水巷、东面青白瓷新城的城市里，你以怎样的来历开启眼下的日子？',
              en: 'An open notebook rests beside the wooden lattice as a canopy boat glides below. Between the thousand-year water-alley and the celadon modern lakeside, how do you frame your arrival in Suzhou?'
            }
          ],
          choices: [
            {
              id: 'orig_wanderer',
              label: { zh: '【远道旅居人】只带一只旧皮箱，随遇而安过日子', en: '[Distant Sojourner] One suitcase, open to every alley turn' },
              effects: { origin: 'wanderer' },
              next: 'confirmed'
            },
            {
              id: 'orig_expat',
              label: { zh: '【异国驻留客】跨洋定居姑苏，往返写字楼与老茶馆', en: '[Global Resident] Bridging lakeside boardrooms & canal teahouses' },
              effects: { origin: 'expat' },
              next: 'confirmed'
            },
            {
              id: 'orig_returnee',
              label: { zh: '【江南倦游归客】漂泊多年归乡，熟稔老调门与新脉搏', en: '[Jiangnan Returnee] Home again, fluent in old tunes & new skylines' },
              effects: { origin: 'returnee' },
              next: 'confirmed'
            },
            {
              id: 'open_almanac',
              label: { zh: '翻阅《水巷百事·百态履历图鉴》', en: 'Open Alley of a Hundred Tales Almanac' },
              specialAction: 'open_almanac'
            }
          ]
        },
        confirmed: {
          speaker: { zh: '临窗书案', en: 'Window Writing Desk' },
          title: { zh: '心境已落笔', en: 'Origin Noted' },
          paragraphs: [
            {
              zh: '手记翻开新页。出门往南走几步就是早茶生煎铺与评弹茶馆；若想看东面现代新城的开阔湖景，由南端相门乘一号线几站即达。',
              en: 'A fresh page awaits. Step outside and head south for steaming pan-fried buns and Pingtan ballads—or catch Metro Line 1 at Xiangmen to reach the modern celadon lakeside in minutes.'
            }
          ],
          choices: [
            { id: 'done', label: { zh: '合上手记', en: 'Step Away' }, closeOnPick: true }
          ]
        }
      }
    }
  }

  // 2. 生煎早茶铺（含邻桌偷听风声 + 可跳过风物小游戏）
  if (spaceId === 'panfried') {
    if (hotspotId === 'gossip_table') {
      return {
        startNodeId: 'root',
        nodes: {
          root: {
            speaker: { zh: '早茶拼桌街坊', en: 'Morning-Tea Regulars' },
            title: { zh: '粗陶醋碟旁的市井风声', en: 'Overheard at the Morning-Tea Table' },
            subtitle: { zh: '无感叹号任务 · 自然街巷线索', en: 'Organic Street Clues · Zero Quest Markers' },
            paragraphs: [
              {
                zh: '靠墙方桌上摆着姜丝香醋，两位老街坊正夹着刚出锅的脆底生煎压低嗓门闲聊：',
                en: 'Over ginger-vinegar saucers and crackling buns, two neighborhood regulars trade the morning’s quiet news:'
              },
              {
                zh: '“听讲伐？北口竹筒铺的钱伯准备回东山养老，那间临河旺铺正寻靠谱人盘下来；另外松影古玩铺昨儿收进一册套色版画，里头夹着枚来路微妙的印章，夜里悬桥暗巷亮琥珀灯时还有人专门打听呢！”',
                en: '“Heard the latest? Old Qian by the north archway is retiring—his waterside storefront is up for lease to someone trustworthy. And Pine-Shadow Curios just took in a woodblock folio hiding a questionable seal… folks even whisper about it when the amber lantern lights up in the back alley after dark!”'
              }
            ],
            choices: [
              {
                id: 'listen_carefully',
                label: { zh: '添半壶茶慢慢听（记下旺铺、古玩与夜巷三条风声）', en: 'Pour tea & listen closely (Note storefront, curio & night-alley leads)' },
                effects: {
                  mins: 25,
                  cash: -4,
                  energy: 8,
                  addTags: ['tea_regular'],
                  addRumors: ['rumor_vacant_shop', 'rumor_curio_seal', 'rumor_night_lantern'],
                  rep: { streetWarmth: 5 },
                  completeEvent: 'panfried_gossip_heard',
                  chronicle: {
                    title: { zh: '早茶桌边听得三条风声', en: 'Three Whispers Over Morning Buns' },
                    text: { zh: '半壶粗茶下肚，平江路的门道渐渐清晰：北侧临河吉铺招租、古玩铺印谱真伪待辨，而悬桥背街暗巷要等入夜亮灯才见真章。', en: 'Half a pot of tea later, the alley opens its seams: a canal storefront for lease, a disputed seal at Pine-Shadow Curios, and an amber lantern that only wakes after nightfall.' }
                  }
                },
                next: 'after_gossip'
              },
              {
                id: 'leave',
                label: { zh: '微笑点头，先去灶台看看', en: 'Nod politely and move on' },
                secondary: true,
                closeOnPick: true
              }
            ]
          },
          after_gossip: {
            speaker: { zh: '早茶老伯', en: 'Uncle Shen (Regular)' },
            title: { zh: '街坊眼熟了三分', en: 'A Familiar Nod' },
            paragraphs: [
              {
                zh: '老伯冲你摆摆手：“住在桂花小院是吧？在平江路混，急不得。白天去茶馆听听书、认认水牌，夜里红灯笼亮了再往暗巷瞧，到处都是活法。”',
                en: 'The elder chuckles warmly: “Living at Osmanthus Courtyard, eh? Never rush Pingjiang Road. Read the wooden bill at the teahouse by day, watch where the lanterns glow at night—there are a hundred ways to live well here.”'
              }
            ],
            choices: [
              { id: 'ok', label: { zh: '记在心里', en: 'Keep that in mind' }, closeOnPick: true }
            ]
          }
        }
      }
    }

    // 灶台师傅：吃生煎 / 搭把手（支持手操彩蛋 或 一键剧情跳过结算！）
    const bunPrice = Math.max(4, 6 - discount)
    return {
      startNodeId: 'root',
      nodes: {
        root: {
          speaker: { zh: '生煎沈师傅', en: 'Master Shen' },
          title: { zh: '大铁锅滋滋作响的生煎灶', en: 'The Sizzling Cast-Iron Skillet' },
          subtitle: discount > 0
            ? { zh: `街坊熟客价：已减免 ${discount} 文`, en: `Neighbor Discount: -¥${discount}` }
            : { zh: '皮薄底脆 · 汤汁滚烫', en: 'Crispy Bottom · Rich Broth Inside' },
          paragraphs: [
            {
              zh: '黑色铸铁大锅腾起白雾，芝麻与香葱味直往鼻尖钻。沈师傅擦了把汗笑道：“来客官，是坐下吃两客刚出锅的生煎，还是系上围裙替我盯一锅早市？”',
              en: 'White steam billows off the wide iron skillet, thick with toasted sesame and scallion aroma. Master Shen grins: “Grabbing a piping-hot plate of buns, neighbor, or tying on an apron to help me watch the morning batch?”'
            }
          ],
          choices: [
            {
              id: 'eat_buns',
              label: { zh: `吃一客脆底生煎（-${bunPrice} 文 · 气力 +26）`, en: `Order Crispy Pan-Fried Buns (-¥${bunPrice} · Stamina +26)` },
              disabled: state.cash < bunPrice,
              effects: {
                mins: 20,
                cash: -bunPrice,
                energy: 26,
                rep: { streetWarmth: 3 }
              },
              next: 'ate_buns'
            },
            {
              id: 'skip_minigame_story',
              label: { zh: '【剧情直通·跳过手操】边聊街坊趣事边帮盯一锅（+28 文 · 气力 -14）', en: '[Story Mode · Skip Minigame] Chat & tend the skillet (+¥28 · Stamina -14)' },
              effects: {
                mins: 50,
                cash: 28,
                energy: -14,
                rep: { streetWarmth: 6 },
                completeEvent: 'panfried_shift_story',
                chronicle: {
                  title: { zh: '灶台边听声起锅的烟火晨光', en: 'Morning Shift by the Bun Skillet' },
                  text: { zh: '替沈师傅盯完一锅生煎，油水声由闷转脆时撒把翠葱黑芝麻，街坊排队买走半锅，掌心也落了实打实的铜钱与人情。', en: 'You watched the skillet until the broth crackled into a golden crust, scattering scallions and black sesame for a line of smiling neighbors.' }
                }
              },
              next: 'story_worked'
            },
            {
              id: 'play_minigame',
              label: { zh: '【可选风物彩蛋】亲手体验“听声控火”小游戏', en: '[Optional Flavor Minigame] Try Hands-On Skillet Rhythm' },
              specialAction: 'open_panfried_minigame'
            },
            {
              id: 'leave',
              label: { zh: '先逛逛别处', en: 'Just browsing' },
              secondary: true,
              closeOnPick: true
            }
          ]
        },
        ate_buns: {
          speaker: { zh: '生煎沈师傅', en: 'Master Shen' },
          title: { zh: '先开窗、后喝汤', en: 'Nibble First, Sip the Broth' },
          paragraphs: [
            {
              zh: '轻轻咬开薄皮吸一口鲜甜肉汤，再嚼金黄酥脆的锅底，整条街的晨寒都散尽了。',
              en: 'A careful bite releases savory piping broth before the golden crust crunches—pure Suzhou morning bliss.'
            }
          ],
          choices: [{ id: 'done', label: { zh: '舒坦起身', en: 'Back to the shop' }, closeOnPick: true }]
        },
        story_worked: {
          speaker: { zh: '生煎沈师傅', en: 'Master Shen' },
          title: { zh: '满堂焦香 · 现结工钱', en: 'Golden Batch · Paid in Cash' },
          paragraphs: [
            {
              zh: '沈师傅把温热的银钱拍进你手里：“底壳焦脆不破皮，是个沉得住气的！以后路过随时来喝碗免费骨头汤。”',
              en: 'Master Shen counts crisp notes into your palm: “Not a single torn wrapper and a textbook golden crust. My bone broth is on the house whenever you pass by!”'
            }
          ],
          choices: [{ id: 'done', label: { zh: '收好银钱（+28 文）', en: 'Pocket Pay (+¥28)' }, closeOnPick: true }]
        }
      }
    }
  }

  // 3. 临水评弹茶馆（跨城“用脚投票”核心大戏 + 书场水牌艺人线）
  if (spaceId === 'teahouse') {
    if (hotspotId === 'water_bill') {
      const alreadyArtist = state.identityTags.includes('pingtan_artist')
      return {
        startNodeId: 'root',
        nodes: {
          root: {
            speaker: { zh: '书场老掌事·顾先生', en: 'Stage Master Gu' },
            title: { zh: '朱漆木制书场水牌', en: 'Carved Wooden Pingtan Stage Bill' },
            subtitle: alreadyArtist
              ? { zh: `当前挂牌：${state.worldMutations.waterBill.titleZh}`, en: `Now Listed: ${state.worldMutations.waterBill.titleEn}` }
              : { zh: '自然场景线索 · 临水书场曲目牌', en: 'Stage Schedule & Audition Opening' },
            paragraphs: alreadyArtist
              ? [
                  {
                    zh: `茶馆门首与台前的水牌上正挂着你的名号「${state.worldMutations.waterBill.titleZh}」。顾先生笑着递来热毛巾：“熟客们专门点你这折曲子，今晚登台开唱还是换块新牌名？”`,
                    en: `Your wooden bill "${state.worldMutations.waterBill.titleEn}" hangs prominently beside the stage. Master Gu beams: “Regulars came specifically for your set—ready to perform a session or refresh your stage bill?”`
                  }
                ]
              : [
                  {
                    zh: '你驻足细看茶馆立柱上的木制水牌，发现压轴档贴了张红纸条：「驻场琵琶偶染风寒，诚寻懂江南韵律之知音救场试演」。',
                    en: 'Inspecting the vertical wooden stage board, you spot a fresh slip of vermilion paper: " Evening Pipa Player Resting Voice — Seeking a Musical Soul for Guest Accompaniment."'
                  },
                  {
                    zh: '顾先生端着紫砂壶走近打量你：“不考死板谱子，讲究的是水巷呼吸与三分松弛。敢上台试拨半折，若压得住堂口，书场水牌明儿就挂你的曲目！”',
                    en: 'Master Gu steps over with a Yixing teapot: “We don’t test rigid sheet music—Pingtan lives on canal rhythm and unhurried grace. Step up and hold the room for half a ballad, and tomorrow your own wooden bill hangs on our pillar.”'
                  }
                ],
            choices: alreadyArtist
              ? [
                  {
                    id: 'perform_set',
                    label: { zh: '登台唱演一折（+55 文堂彩 · 雅艺风评提升）', en: 'Perform a Full Ballad Set (+¥55 Tips · Grace +8)' },
                    effects: {
                      mins: 65,
                      cash: 55,
                      energy: -16,
                      rep: { craftGrace: 8, streetWarmth: 5 },
                      chronicle: {
                        title: { zh: '临水书场弦索叮咚', en: 'Strings Over the Canal Stage' },
                        text: { zh: '三弦起处满堂静听，窗外摇橹船也停在桥洞下偷听半折，茶客们纷纷往赏碟里添彩。', en: 'As your strings rang out, even passing canal boats paused beneath the stone arch to listen, filling the lacquer tip tray.' }
                      }
                    },
                    closeOnPick: true
                  },
                  {
                    id: 'change_bill_moon',
                    label: { zh: '换挂水牌：《枫桥夜泊·新调》（3D 水牌实时更新）', en: 'Update 3D Stage Bill: "Mooring by Maple Bridge"' },
                    effects: {
                      mutateWaterBill: {
                        listed: true,
                        titleZh: '特邀挂牌 · 枫桥新调',
                        titleEn: 'Featured: Maple Bridge Ballad',
                        subZh: '客座新秀 · 临水驻唱',
                        subEn: 'Guest Artist · Waterside Set'
                      }
                    },
                    closeOnPick: true
                  },
                  { id: 'leave', label: { zh: '先下台歇息', en: 'Step back' }, secondary: true, closeOnPick: true }
                ]
              : [
                  {
                    id: 'audition_jade',
                    label: { zh: '登台试演清曲《平江夜雨》（解锁艺人身份 · 改写 3D 书场水牌）', en: 'Audition "Night Rain on Pingjiang" (Become Artist & Update 3D Bill)' },
                    effects: {
                      mins: 50,
                      cash: 38,
                      energy: -12,
                      addTags: ['pingtan_artist'],
                      rep: { craftGrace: 15, streetWarmth: 6 },
                      completeEvent: 'teahouse_artist_debut',
                      mutateWaterBill: {
                        listed: true,
                        titleZh: '挂牌新曲 · 平江夜雨',
                        titleEn: 'Listed: Pingjiang Night Rain',
                        subZh: '客座艺人 · 满堂彩',
                        subEn: 'Featured Artist · Acclaimed Debut'
                      },
                      chronicle: {
                        title: { zh: '书场挂牌 · 一曲定音成艺人', en: 'Name Carved onto the Teahouse Stage Bill' },
                        text: { zh: '指尖拨响琵琶轮指，雨声与河声仿佛一齐涌进茶楼。顾先生当场取下旧木牌，换上写着《平江夜雨》的新水牌。', en: 'Your rolling pipa notes blended seamlessly with the canal breeze. Master Gu lifted the old wooden slat on the spot and hung your debut bill: "Pingjiang Night Rain."' }
                      }
                    },
                    next: 'debut_success'
                  },
                  { id: 'leave', label: { zh: '再熏陶几场再说', en: 'Listen a bit longer first' }, secondary: true, closeOnPick: true }
                ]
          },
          debut_success: {
            speaker: { zh: '书场老掌事·顾先生', en: 'Stage Master Gu' },
            title: { zh: '3D 书场水牌已挂出！', en: '3D Wooden Stage Bill Updated!' },
            paragraphs: [
              {
                zh: '满堂茶客击节叫好！现在回头看书场台侧的 3D 木牌，已经正式换上了你的曲目《平江夜雨》，东面湖滨展厅的策展人也开始打听你的名字。',
                en: 'Warm applause fills the timber hall! Look beside the stage—the 3D wooden stage board now displays "Pingjiang Night Rain," and word is already drifting toward lakeside curators.'
              }
            ],
            choices: [{ id: 'ok', label: { zh: '揖礼谢座（+38 文赏彩）', en: 'Bow to the hall (+¥38)' }, closeOnPick: true }]
          }
        }
      }
    }

    // 临窗茶座：核心跨空间拉扯“下午摸鱼听曲 vs 东面新城急电催开会 — 用脚投票”
    const callAlreadyTriggered = state.completedEvents.includes('boss_call_triggered')
    const stayedWest = state.npcMemory.boss_call_choice === 'stayed_in_pingjiang'
    return {
      startNodeId: 'root',
      nodes: {
        root: {
          speaker: { zh: '临水花窗茶座', en: 'Waterside Lattice Tea Table' },
          title: { zh: '碧螺春热气与河面橹声', en: 'Biluochun Tea by the Open Canal Window' },
          subtitle: !callAlreadyTriggered
            ? { zh: '双城戏剧冲突 · 真实空间“用脚投票”', en: 'Cross-City Tension · Vote With Your Feet' }
            : { zh: '推窗即平江河 · 一壶春茶解百虑', en: 'Canal Breeze & Pingtan Chords' },
          paragraphs: !callAlreadyTriggered
            ? [
                {
                  zh: '你点了一盅明前碧螺春（-10 文），靠在雕花木窗边听台上吴侬软语弹唱。忽然，桌上的手机剧烈震动起来——来电显示是几站地铁外「金鸡湖西·青白瓷写字楼」的林总监！',
                  en: 'You cradle a porcelain cup of Biluochun green tea (-¥10) as gentle Wu ballads drift from the stage. Suddenly your phone buzzes hard against the elm table—it’s Director Lin calling from the Celadon Skyline Office by Jinji Lake!'
                },
                {
                  zh: '电话那头语速飞快却客气：“海外双城文化基金的合伙人提前到湖西会议室了！你现在从平江路南口相门坐 1 号线过来刚好赶得上——55 分钟内能推开会议室门吗？”',
                  en: 'Lin’s voice is brisk: “Our international cultural-fund partners arrived early at the Jinji Lake boardroom! If you catch Metro Line 1 at Xiangmen right now, you’ll make the pitch—can you walk through our boardroom door within 55 minutes?”'
                }
              ]
            : stayedWest
              ? [
                  {
                    zh: '邻桌那位摇折扇的旧书收藏家冲你举杯：“上次你硬是没去赶湖西的急会，陪我听完了整折评弹，是个真性情！松影古玩铺和湖滨展厅那边，我给你留了句话。”',
                    en: 'The fan-waving collector at the next table raises his teacup: “Last time you let that Jinji Lake call ring out just to finish the ballad—rare poise! I put in a good word for you at Pine-Shadow Curios and the Lakeside Pavilion.”'
                  }
                ]
              : [
                  {
                    zh: '春茶清香扑鼻，河面乌篷船载着阳光晃过桥洞。无论在东面新城谈成多少大单，随时溜回平江路喝口热茶，日子才算踏实。',
                    en: 'Green tea steam curls into the afternoon light as boats glide beneath the stone bridge. No matter how sleek the eastern skyline grows, this quiet window seat is always waiting.'
                  }
                ],
          choices: !callAlreadyTriggered
            ? [
                {
                  id: 'accept_spatial_dilemma',
                  label: { zh: '挂断电话·用脚投票！（起身赶地铁去东面会议室，或稳坐听书任时限流逝）', en: 'Hang up & Vote With Your Feet! (Rush to East Metro, or stay & linger)' },
                  effects: {
                    mins: 10,
                    cash: -10,
                    energy: 14,
                    completeEvent: 'boss_call_triggered',
                    startDilemma: {
                      id: 'dilemma_boss_call',
                      targetLocationId: 'east_office',
                      windowMins: 55,
                      title: { zh: '跨城抉择：赶往金鸡湖会议室，还是留在平江路？', en: 'Cross-City Call: Catch Metro to East Office, or Stay in Pingjiang?' },
                      desc: {
                        zh: '55 分钟内：出门乘地铁抵达「湖西青白瓷写字楼会议室」即踏入双城主理人线；若继续在平江路喝茶闲逛逾时，即用脚投票开启水巷奇遇线。',
                        en: 'Within 55 min: Take Metro to Jinji Lake Boardroom for the Dual-City Executive path—or simply keep strolling/sipping tea in Pingjiang to let the clock expire into alley serendipity.'
                      }
                    }
                  },
                  closeOnPick: true
                }
              ]
            : [
                {
                  id: 'linger_tea',
                  label: { zh: '慢品一盅碧螺春，静听整折评弹（+35 分钟 · 气力 +24）', en: 'Savor Biluochun & finish the ballad (+35 min · Stamina +24)' },
                  effects: { mins: 35, cash: -8, energy: 24, rep: { streetWarmth: 3, craftGrace: 3 } },
                  closeOnPick: true
                },
                { id: 'leave', label: { zh: '起身离座', en: 'Stand up' }, secondary: true, closeOnPick: true }
              ]
        }
      }
    }
  }

  // 4. 东面现代新城 · 青白瓷写字楼会议室（接收跨城用脚投票分岔！）
  if (spaceId === 'east_office') {
    const inActiveCall = state.activeDilemma?.id === 'dilemma_boss_call' && state.activeDilemma?.status === 'active'
      && totalWorldMinutes(state) <= state.activeDilemma.deadlineTotalMins
    const ghostedBefore = state.npcMemory.boss_call_choice === 'stayed_in_pingjiang'

    return {
      startNodeId: 'root',
      nodes: {
        root: {
          speaker: { zh: '湖西项目主理·林总监', en: 'Director Lin (Jinji Lake Hub)' },
          title: { zh: '青白瓷弧窗外的东方之门天际线', en: 'Celadon Boardroom Overlooking Gate of the Orient' },
          subtitle: inActiveCall
            ? { zh: '跨城守约达成 · 你用脚步选择了双城职场线！', en: 'Arrived on Time · Dual-City Professional Path!' }
            : { zh: '无苦情内卷 · 开阔现代与古城底蕴双向滋养', en: 'Modern Clarity Meets Historic Soul' },
          paragraphs: inActiveCall
            ? [
                {
                  zh: '你推开温润如青白瓷的弧形会议室大门，身上还带着平江路碧螺春的茶香！落地窗外是开阔的金鸡湖面与圆润挺拔的东方之门，远望西面还能隐约看见相门古城的轮廓。',
                  en: 'You step into the luminous celadon-glazed boardroom still carrying the scent of Pingjiang green tea! Beyond the curved windows gleams Jinji Lake and the Gate of the Orient, with old Xiangmen visible on the western horizon.'
                },
                {
                  zh: '林总监眼睛一亮：“几站地铁，从千年水巷准点切进现代提案席——这正是海外嘉宾想看的真实苏州！由你担任双城文化顾问，今天立项定金现结！”',
                  en: 'Director Lin beams: “From a thousand-year canal teahouse to our lakeside table in four metro stops—that effortless duality is the exact Suzhou story our partners came for. Lead this account with us!”'
                }
              ]
            : ghostedBefore
              ? [
                  {
                    zh: '林总监端着青瓷手冲咖啡，哭笑不得地看着你：“上次急会你在平江路听评弹没过来，结果外方合伙人散会后自己溜去平江路，反倒被那儿的慢底气迷住了！要不要用自由顾问身份，按你自己的节奏接单？”',
                    en: 'Director Lin laughs over a celadon pour-over cup: “When you skipped our urgent meeting to finish a Pingtan ballad, our foreign partners wandered over to Pingjiang afterward—and fell in love with that exact unhurried spirit! Care to collaborate on your own terms?”'
                  }
                ]
              : [
                  {
                    zh: '圆润柔和的青白瓷桌面映着金鸡湖天光，这里没有冰冷压抑的格子间。林总监正在筹划连接平江手作掌柜与国际买手的《双面姑苏》季度企划。',
                    en: 'Soft lake daylight glides across the rounded celadon conference table—no cold cubicles or rat-race gloom here. Director Lin is mapping out the seasonal "Dual-Glaze Suzhou" cultural showcase.'
                  }
                ],
          choices: inActiveCall
            ? [
                {
                  id: 'pitch_success',
                  label: { zh: '主讲《古今双面绣》企划（+110 文定金 · 解锁「双城上班族」身份）', en: 'Lead the Dual-Suzhou Pitch (+¥110 Retainer · Unlock Dual-City Pro)' },
                  effects: {
                    mins: 60,
                    cash: 110,
                    energy: -18,
                    addTags: ['east_commuter'],
                    rep: { eastTrust: 20, tradeWit: 8 },
                    memory: { boss_call_choice: 'rushed_to_east' },
                    resolveDilemma: 'arrived_east_office',
                    completeEvent: 'east_office_pitch_won',
                    chronicle: {
                      title: { zh: '用脚投票 · 四站地铁跨古今定下大单', en: 'Voted With Your Feet · Four Metro Stops Across Two Millennia' },
                      text: { zh: '半小时前还在平江路听琵琶，转眼已在金鸡湖畔青白瓷会议室敲定跨城企划。古今交融不是撕裂，而是触手可及的日常福气。', en: 'Half an hour after sipping tea to pipa strings, you sealed a lakeside cultural partnership overlooking Gate of the Orient—two eras breathing as one city.' }
                    }
                  },
                  closeOnPick: true
                }
              ]
            : [
                {
                  id: 'consult_session',
                  label: { zh: '参与双城商业品牌顾问会（+75 文顾问费 · 耗时 75 分）', en: 'Run a Cross-City Brand Session (+¥75 Stipend · 75 min)' },
                  effects: {
                    mins: 75,
                    cash: 75,
                    energy: -16,
                    addTags: ['east_commuter'],
                    rep: { eastTrust: 10, tradeWit: 5 },
                    chronicle: {
                      title: { zh: '金鸡湖畔的从容提案', en: 'Lakeside Strategy Session' },
                      text: { zh: '把平江街巷的真实烟火气写进东面新城的现代企划案，散会后还能赶回水巷吃碗热糖粥。', en: 'Brought authentic Pingjiang warmth into a modern lakeside brief—and wrapped up early enough for hot sweet porridge back by the canal.' }
                    }
                  },
                  closeOnPick: true
                },
                { id: 'leave', label: { zh: '去湖滨亲水长廊吹吹风', en: 'Stroll out to the lakeside promenade' }, secondary: true, closeOnPick: true }
              ]
        }
      }
    }
  }

  // 5. 苏扇·苏绣木刻坊（可选绘扇彩蛋 + 一键剧情跳过）
  if (spaceId === 'suzhoufan') {
    if (hotspotId === 'gallery') {
      return {
        startNodeId: 'root',
        nodes: {
          root: {
            speaker: { zh: '紫檀木雕扇座', en: 'Carved Elm Fan Pedestal' },
            title: { zh: '3D 折扇陈列台', en: '3D Folding-Fan Display Stand' },
            paragraphs: [
              state.worldMutations.fanDisplayed
                ? { zh: '木座上正陈列着你亲手落印的折扇，柔光映着宣纸折痕，来往客人常驻足细看。', en: 'Your custom-stamped Suzhou folding fan rests proudly under warm spotlighting on the carved wooden stand.' }
                : { zh: '木座上暂置一柄素白宣纸折扇。与画案前的陆掌柜聊聊，即可题跋成扇陈列于此。', en: 'A blank Xuan-paper fan awaits on the stand. Chat with Master Lu at the painting desk to complete and display a piece.' }
            ],
            choices: [
              ...(state.worldMutations.fanDisplayed
                ? [{ id: 'inspect', label: { zh: '细赏扇面墨迹', en: 'Inspect Fan Artwork' }, specialAction: 'inspect_fan_art' }]
                : []),
              { id: 'close', label: { zh: '转身继续看店', en: 'Step back' }, closeOnPick: true }
            ]
          }
        }
      }
    }

    return {
      startNodeId: 'root',
      nodes: {
        root: {
          speaker: { zh: '清风扇庄·陆掌柜', en: 'Master Lu' },
          title: { zh: '梨木版画与水磨骨苏扇案', en: 'Pear-Wood Blocks &玉-Polished Folding Fans' },
          subtitle: { zh: '手艺剧情与可选绘扇彩蛋解绑', en: 'Story Commission or Optional Painting Minigame' },
          paragraphs: [
            {
              zh: '原木大案上铺着洒金宣纸扇面与双色套印木版。陆掌柜放下刻刀笑道：“东面湖滨展厅最近常来寻有江南筋骨的雅扇。你想与我口述构思合制一柄，还是亲自提笔玩一把绘扇？”',
              en: 'Gold-flecked fan leaves and pear-wood printing blocks line the elm desk. Master Lu sets down his chisel: “Lakeside collectors have been asking for fans with real alley soul. Shall we co-compose an inscription through conversation, or would you enjoy painting the fan leaf yourself?”'
            }
          ],
          choices: [
            {
              id: 'story_fan_skip',
              label: { zh: '【剧情直通·跳过手操】口述平江桥影与陆掌柜合制成扇（+36 文 · 3D 展架落座）', en: '[Story Mode · Skip Minigame] Co-design a Bridge-Mist Fan (+¥36 · Update 3D Stand)' },
              effects: {
                mins: 45,
                cash: 36,
                energy: -10,
                fanDisplayed: true,
                rep: { craftGrace: 10, streetWarmth: 4 },
                completeEvent: 'fan_crafted_story',
                chronicle: {
                  title: { zh: '清风入怀 · 合制水磨骨折扇落架', en: 'Bridge-Mist Folding Fan Placed on Display' },
                  text: { zh: '无需繁琐手操，你以水巷晨雾为意、陆掌柜运刀落印，一柄《平江桥影》折扇稳稳立上东侧木雕展座。', en: 'Blending your canal impressions with Master Lu’s crisp seal work, a finished folding fan now graces the eastern display pedestal.' }
                }
              },
              specialAction: 'auto_display_story_fan'
            },
            {
              id: 'play_fan_minigame',
              label: { zh: '【可选风物彩蛋】亲自提笔体验绘扇小游戏', en: '[Optional Flavor Minigame] Paint & Stamp Fan by Hand' },
              specialAction: 'open_fan_minigame'
            },
            { id: 'leave', label: { zh: '先看会儿扇墙', en: 'Admire the fan wall' }, secondary: true, closeOnPick: true }
          ]
        }
      }
    }
  }

  // 6. 旧书古玩杂货铺（完整版行商线 & 真伪鉴印）
  if (spaceId === 'curio') {
    const appraised = state.completedEvents.includes('curio_seal_appraised')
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
                  zh: '博古架间浮动着陈年墨香。许掌柜将一册清末《姑苏水巷图考》与一枚青田石闲章推到灯下：“早茶铺的风声你也听见了？印章是民国仿款，但夹页里这张桃花坞古版画却是实打实的孤本。”',
                  en: 'Old ink fragrance hangs between tall shelves. Broker Xu slides a late-Qing canal gazetteer and a carved stone seal beneath the lamp: “So you heard the morning-tea rumor? The seal is a Republic-era imitation—but the Taohuawu woodblock tucked inside the binding is a genuine rarity.”'
                },
                {
                  zh: '“两条路：要么实话实说拆开孤本送去东面湖滨展厅做体面行商；要么夜里拿这枚仿印去背街暗巷唬一唬外行赚笔快钱——你选哪门生意经？”',
                  en: '“Two ways to play this: authenticate the woodblock honestly for the East Lakeside Pavilion and build a Cross-City Merchant name, or take the imitation seal into the night alley for a risky fast hustle. Your call.”'
                }
              ]
            : [
                {
                  zh: '许掌柜拱手笑道：“如今你在平江和金鸡湖两头都算有眼力的行家了。这批刚收上来的老苏扇骨与碑帖拓片，要不要再走一趟双城雅集？”',
                  en: 'Broker Xu salutes warmly: “Your eye is respected on both sides of the moat now. Ready to broker a fresh lot of antique fan ribs and stone rubbings across the lake?”'
                }
              ],
          choices: !appraised
            ? [
                {
                  id: 'honest_merchant',
                  label: { zh: '去伪存真·牵线湖滨展厅正道出手（+95 文 · 解锁「双城风物行商」）', en: 'Authenticate honestly for Lakeside Pavilion (+¥95 · Unlock Curio Merchant)' },
                  effects: {
                    mins: 55,
                    cash: 95,
                    energy: -12,
                    addTags: ['canal_merchant'],
                    rep: { tradeWit: 18, eastTrust: 12, streetWarmth: 6 },
                    memory: { curio_stance: 'honest_broker' },
                    completeEvent: 'curio_seal_appraised',
                    chronicle: {
                      title: { zh: '松影掌眼 · 一纸孤本通双城', en: 'Sharp Eye at Pine-Shadow · Cross-City Merchant Born' },
                      text: { zh: '你剔除仿印、单取桃花坞孤本列明源流，东面湖滨藏家爽快打款，平江古玩行从此认下你这块体面招牌。', en: 'Disclosing the replica seal while certifying the rare woodblock won instant trust from lakeside collectors—establishing your name as an honorable merchant.' }
                    }
                  },
                  closeOnPick: true
                },
                {
                  id: 'grey_flip',
                  label: { zh: '留着仿印·入夜去暗巷做局换快钱（+130 文 · 暗巷胆识暴涨，街坊微词）', en: 'Slip the replica into the night market (+¥130 · Alley Grit +16, Warmth -6)' },
                  effects: {
                    mins: 55,
                    cash: 130,
                    energy: -14,
                    addTags: ['canal_merchant', 'alley_fixer'],
                    rep: { tradeWit: 12, alleyGrit: 16, streetWarmth: -6 },
                    memory: { curio_stance: 'rogue_flip' },
                    completeEvent: 'curio_seal_appraised',
                    chronicle: {
                      title: { zh: '真假迷局 · 暗度陈仓赚快银', en: 'Sleight of Seal · Fast Silver in the Shadows' },
                      text: { zh: '一真一假两头落袋百三十文，虽发了笔横财，早茶桌边的老街坊看你的眼神却多了几分忌惮。', en: 'You pocketed 130 coins playing both ends of the curio trade—profitable, though old alley neighbors eye your cleverness with new caution.' }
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
                  effects: { mins: 45, cash: 68, energy: -10, rep: { tradeWit: 6, eastTrust: 4 } },
                  closeOnPick: true
                },
                { id: 'leave', label: { zh: '闲翻旧书便走', en: 'Browse quietly and leave' }, secondary: true, closeOnPick: true }
              ]
        }
      }
    }
  }

  // 7. 可盘租街面铺位（3D 换店招 + 纯剧情坐堂迎百态顾客，零进销存表格！）
  if (spaceId === 'lease_shop') {
    const lease = state.worldMutations.shopLease
    const leaseCost = Math.max(85, 120 - discount * 10)

    if (!lease.leased) {
      return {
        startNodeId: 'root',
        nodes: {
          root: {
            speaker: { zh: '老房东·钱伯', en: 'Landlord Uncle Qian' },
            title: { zh: '临河吉铺盘租契约 · 自定 3D 木雕店招', en: 'Canal Storefront Lease · Custom 3D Carved Plaque' },
            subtitle: { zh: `盘店押金 ${leaseCost} 文（街坊熟络可减免） · 零表格纯市井剧本`, en: `Lease Deposit ¥${leaseCost} · Story Guests, Zero Spreadsheets` },
            paragraphs: [
              {
                zh: '推开半掩的楠木排门，后窗正对着平江河游船。钱伯捧着保温杯眯眼笑：“我不租给搞连锁吆喝的，就想找个懂平江脾气的掌柜。盘下来后，门头和堂内的 3D 木雕匾额直接按你的意思重新刻！”',
                en: 'Beyond the half-shuttered timber doors, a back window frames gliding canal boats. Uncle Qian smiles: “I won’t rent to noisy tourist chains—I want a shopkeeper who respects the alley. Claim the keys, and we’ll carve and hang your new 3D wooden plaque outside and inside today!”'
              }
            ],
            choices: [
              ...Object.values(LEASE_PRESETS).map(p => ({
                id: 'lease_' + p.id,
                disabled: state.cash < leaseCost,
                label: {
                  zh: `盘下开办「${p.titleZh}」（-${leaseCost} 文 · 实时更换街面与店内 3D 店招）`,
                  en: `Open "${p.titleEn}" (-¥${leaseCost} · Hang New 3D Shop Plaque)`
                },
                effects: {
                  mins: 60,
                  cash: -leaseCost,
                  energy: -12,
                  addTags: ['shopkeeper'],
                  rep: { streetWarmth: 12, tradeWit: 10 },
                  completeEvent: 'shop_leased',
                  mutateShopLease: {
                    leased: true,
                    presetId: p.id,
                    titleZh: p.titleZh,
                    titleEn: p.titleEn,
                    subZh: p.subZh,
                    subEn: p.subEn
                  },
                  chronicle: {
                    title: { zh: `挂匾开张 · 平江路多了间「${p.titleZh}」`, en: `Grand Opening · "${p.titleEn}" Hangs on Pingjiang Road` },
                    text: { zh: `红绸揭开，新刻的木雕店招「${p.titleZh}」正式悬上门楣，左邻右舍纷纷端来桂花糕贺喜。`, en: `With red silk lifted, your freshly carved 3D wooden plaque "${p.titleEn}" hangs above the flagstones as neighbors stop by with osmanthus cakes.` }
                  }
                },
                closeOnPick: true
              })),
              { id: 'leave', label: { zh: '攒够银钱或想好店名再来', en: 'Come back when ready' }, secondary: true, closeOnPick: true }
            ]
          }
        }
      }
    }

    // 已盘下店铺：迎送携带独立市井剧本的百态顾客
    const guestTurn = (state.completedEvents.filter(e => e.startsWith('shop_guest_')).length) % 2
    return {
      startNodeId: 'root',
      nodes: {
        root: {
          speaker: guestTurn === 0
            ? { zh: '进店客人 · 湖西青年建筑师苏岚', en: 'Guest · Su Lan (Jinji Lake Architect)' }
            : { zh: '进店客人 · 怀抱琵琶的年轻学徒阿宁', en: 'Guest · A-Ning (Young Pipa Apprentice)' },
          title: { zh: `${lease.titleZh} · 坐堂迎客`, en: `${lease.titleEn} · Hosting Today's Guest` },
          subtitle: { zh: '每位顾客皆是一段双城人生切片', en: 'Every Customer Carries a Suzhou Story' },
          paragraphs: guestTurn === 0
            ? [
                {
                  zh: '一位刚下地铁的年轻建筑师推门进来，目光落在你的柜台上：“我在东面画了一整周超高层幕墙，总觉得少了点手掌的温度。掌柜的，给挑件带着粗陶火气的老器物镇镇书桌？”',
                  en: 'A young architect fresh off the metro steps inside, exhaling softly: “I’ve been drafting glass curtain walls by Jinji Lake all week and needed something with human thumbprints on it. Got a piece with real bisque-clay warmth for my studio desk?”'
                }
              ]
            : [
                {
                  zh: '穿素色旗袍的姑娘抱着琵琶怯生生进门：“掌柜的，今晚我要替师父上书场开篇，想用这枚家传白玉拨片暂押三十文置办一身体面行头，三日后领了堂彩一定来赎……”',
                  en: 'A young musician in a plain qipao steps up hesitantly: “Shopkeeper… I’m filling in on the Pingtan stage tonight and need 30 coins for proper stage attire. Could I pledge my family’s jade plectrum for three days?”'
                }
              ],
          choices: guestTurn === 0
            ? [
                {
                  id: 'serve_architect_warm',
                  label: { zh: '取素烧粗陶小炉相赠配茶，按公道价结缘（+65 文 · 双城口碑俱佳）', en: 'Pair a bisque-clay stove with canal tea at a fair price (+¥65 · Reputation +8)' },
                  effects: {
                    mins: 45,
                    cash: 65,
                    energy: -8,
                    rep: { streetWarmth: 6, eastTrust: 8 },
                    completeEvent: 'shop_guest_architect',
                    chronicle: {
                      title: { zh: '小铺迎客 · 为湖西建筑师留住一捧粗陶暖意', en: 'Shopkeeper’s Grace · Clay Warmth for a Lakeside Architect' },
                      text: { zh: '苏岚捧着粗陶茶炉满心欢喜回园区，没过两天便带了三位写字楼同事成了你店里的常客。', en: 'Su Lan carried your bisque-clay tea warmer back to Jinji Lake—and returned days later with three studio colleagues.' }
                    }
                  },
                  closeOnPick: true
                },
                {
                  id: 'rename_plaque',
                  label: { zh: '重新题刻门头 3D 木雕店招（换一种经营风貌）', en: 'Re-carve 3D Wooden Shop Plaque' },
                  next: 'rebrand'
                }
              ]
            : [
                {
                  id: 'help_apprentice',
                  label: { zh: '不收玉拨片，白借她行头银钱并去书场捧场（+40 文回礼 · 街坊盛赞）', en: 'Let her keep the jade pick & back her debut (+¥40 Gratitude Gift · Warmth +12)' },
                  effects: {
                    mins: 45,
                    cash: 40,
                    energy: -8,
                    rep: { streetWarmth: 12, craftGrace: 8 },
                    completeEvent: 'shop_guest_pipa',
                    chronicle: {
                      title: { zh: '义助书场新秀 · 满街称道仁义掌柜', en: 'Backed a Young Artist · Praised Along the Canal' },
                      text: { zh: '阿宁当晚一曲成名，次日不仅奉还银钱，还在茶馆开篇前特地提了你铺子的字号。', en: 'A-Ning triumphed on stage that evening and thanked your shop by name before a packed teahouse.' }
                    }
                  },
                  closeOnPick: true
                },
                {
                  id: 'rename_plaque',
                  label: { zh: '重新题刻门头 3D 木雕店招', en: 'Re-carve 3D Wooden Shop Plaque' },
                  next: 'rebrand'
                }
              ]
        },
        rebrand: {
          speaker: { zh: '刻匾木匠', en: 'Master Plaque Carver' },
          title: { zh: '更换 3D 木雕店招', en: 'Hang a New 3D Storefront Plaque' },
          paragraphs: [
            { zh: '选一块新字号，街面与堂内的木雕匾额即刻换新：', en: 'Choose a new signboard identity—both street and interior 3D plaques update immediately:' }
          ],
          choices: Object.values(LEASE_PRESETS).map(p => ({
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
      }
    }
  }

  // 8. 摇橹船水路舱景
  if (spaceId === 'waterway') {
    return {
      startNodeId: 'root',
      nodes: {
        root: {
          speaker: { zh: '摇橹沈船娘', en: 'Boatwoman Auntie Shen' },
          title: { zh: '乌篷船舱 · 橹声欸乃过石桥', en: 'Canopy Boat Cabin · Gliding Beneath Stone Arches' },
          subtitle: { zh: '水路慢行 · 河面视角看尽平江百态', en: 'Waterway Perspective & Boatmen Secrets' },
          paragraphs: [
            {
              zh: '船桨划破碧绿河水，青石拱桥的倒影从头顶缓缓掠过。沈船娘一边稳稳推橹，一边用软糯吴语轻哼水歌：“岸上人看店，船上人看心。夜里哪家后窗递包裹、早晨哪家茶客有心事，水面上瞧得最清。”',
              en: 'The wooden oar parts emerald water as mossy bridge arches drift overhead. Auntie Shen hums a soft Wu river tune: “Folks on the flagstones see shopfronts; from the water, I see which back windows pass midnight parcels and who’s nursing a secret.”'
            }
          ],
          choices: [
            {
              id: 'listen_boat_song',
              label: { zh: '包船慢摇一程听吴歌与水路秘闻（-12 文 · 气力 +32 · 获夜巷线索）', en: 'Charter a slow canal glide & hear river lore (-¥12 · Stamina +32)' },
              disabled: state.cash < 12,
              effects: {
                mins: 35,
                cash: -12,
                energy: 32,
                addRumors: ['rumor_night_lantern', 'rumor_curio_seal'],
                rep: { streetWarmth: 5, craftGrace: 5 },
                chronicle: {
                  title: { zh: '一船烟雨过平江', en: 'Drifting Beneath Pingjiang Bridges' },
                  text: { zh: '卧听橹声穿行三座古桥，沈船娘指点你看清了悬桥暗巷入夜亮灯的门道。', en: 'Rocked by gentle oar strokes beneath three stone bridges, Auntie Shen pointed out the hidden back-alley lantern signal.' }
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

  // 9. 背街暗巷（时段联动：入夜琥珀灯亮起，市井江湖线）
  if (spaceId === 'back_alley') {
    const isNightish = state.period === 'night' || state.period === 'dusk'
    return {
      startNodeId: 'root',
      nodes: {
        root: {
          speaker: isNightish
            ? { zh: '暗巷说和人·陆三哥', en: 'Night-Alley Fixer "Third Brother Lu"' }
            : { zh: '寂静青苔深巷', en: 'Quiet Moss-Lined Alley' },
          title: isNightish
            ? { zh: '琥珀夜灯下 · 市井江湖茶酒局', en: 'Beneath the Amber Lantern · Street Arbitration' }
            : { zh: '白日深巷 · 未点亮的琥珀风灯', en: 'Daylight Alley · Unlit Amber Lantern' },
          subtitle: isNightish
            ? { zh: '红灯笼夜巷专属剧情已激活', en: 'Night-Only Underbelly Story Active' }
            : { zh: '场景细节暗示：入夜（19:30 后）再来瞧瞧', en: 'Environmental Clue: Return After Dusk' },
          paragraphs: isNightish
            ? [
                {
                  zh: '巷尾墙角的琥珀小灯散着幽暖光晕，几坛绍兴花雕旁坐着穿立领暗纹衫的陆三哥：“平江路看着温软，真碰上古玩掉包、铺面旧账，还得靠巷子里的规矩摆平。刚好有桩外地行商被讹的烂账，你出面说句公道话，还是替我顺水推舟收下封口费？”',
                  en: 'The corner amber lantern casts a warm pool over stacked Shaoxing wine jars. Third Brother Lu pours two clay cups: “Pingjiang looks gentle, yet someone still has to untangle switched curios and old shop debts off the books. A traveling dealer got cornered tonight—step in to broker a clean truce, or split the hush silver with me?”'
                }
              ]
            : [
                {
                  zh: '窄巷两侧是斑驳高耸的粉墙，墙根叠着空酒坛，头顶悬着一盏擦得锃亮却未点亮的琥珀玻璃灯，砖缝压着半根火柴。看来这儿的正主只在黄昏入夜后才露面。',
                  en: 'High mottled walls flank empty wine jars, and a polished amber lantern hangs unlit above fresh matchsticks wedged in the stone. Whoever holds court here only appears once dusk falls.'
                }
              ],
          choices: isNightish
            ? [
                {
                  id: 'alley_fair_truce',
                  label: { zh: '按老街规矩居中说和，两边皆留体面（+80 文谢礼 · 解锁「夜巷江湖客」且不伤街坊情）', en: 'Broker an honorable street truce (+¥80 · Unlock Night-Alley Fixer & Keep Respect)' },
                  effects: {
                    mins: 50,
                    cash: 80,
                    energy: -14,
                    addTags: ['alley_fixer'],
                    rep: { alleyGrit: 18, streetWarmth: 6, tradeWit: 8 },
                    completeEvent: 'alley_truce_settled',
                    chronicle: {
                      title: { zh: '琥珀灯下 · 三杯花雕解开暗巷死结', en: 'Three Cups of Shaoxing · Settled Under the Amber Lantern' },
                      text: { zh: '不亮拳脚只讲利害，三言两语替外地客保住本钱，陆三哥拍桌认下你这位有胆有识的夜巷朋友。', en: 'With calm wit over warm rice wine, you untangled the dispute without bruising pride—earning Third Brother Lu’s lasting respect.' }
                    }
                  },
                  closeOnPick: true
                },
                {
                  id: 'alley_hustle_cut',
                  label: { zh: '顺水推舟抽三成江湖规矩钱（+125 文 · 江湖胆识拉满）', en: 'Pocket a sharp 30% fixer’s cut (+¥125 · Max Alley Grit)' },
                  effects: {
                    mins: 50,
                    cash: 125,
                    energy: -14,
                    addTags: ['alley_fixer'],
                    rep: { alleyGrit: 24, streetWarmth: -4 },
                    completeEvent: 'alley_truce_settled',
                    chronicle: {
                      title: { zh: '夜巷分银 · 踩进姑苏地下江湖局', en: 'Midnight Cut in the Back Alley' },
                      text: { zh: '琥珀灯影一晃，百二十五文落入袖中。从此平江路台面下的风吹草动，没有瞒得过你的。', en: 'Silver changed hands beneath the amber glow—nothing moving through Pingjiang’s shadows escapes your notice now.' }
                    }
                  },
                  closeOnPick: true
                },
                { id: 'leave', label: { zh: '饮尽杯中酒，转身出巷', en: 'Finish the cup and slip out' }, secondary: true, closeOnPick: true }
              ]
            : [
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

  // 10. 东面现代新城 · 湖滨青白瓷现代艺术展厅（汇拢各条平江人生线的高光舞台）
  if (spaceId === 'east_gallery') {
    const hasCraftOrTrade = state.identityTags.some(t => ['canal_merchant', 'pingtan_artist', 'shopkeeper'].includes(t))
      || state.worldMutations.fanDisplayed
    return {
      startNodeId: 'root',
      nodes: {
        root: {
          speaker: { zh: '湖滨主策展人·沈清 Clara', en: 'Chief Curator Clara Shen' },
          title: { zh: '青白瓷流线展厅 ·《双面绣姑苏》特展', en: 'Celadon Lakeside Pavilion · "Double-Silk Suzhou" Exhibition' },
          subtitle: { zh: '古今交融高光舞台 · 连接平江烟火与世界目光', en: 'Where Pingjiang Craft Meets Global Collectors' },
          paragraphs: [
            {
              zh: '柔和天光顺着圆润的青白瓷穹顶流淌下来，展台中央以微缩光影并置着千年平江河道与东方之门。策展人 Clara 微笑迎上前：“我们不要博物馆里冷冰冰的标本，我们要的是正在平江路活色生香发生着的故事。”',
              en: 'Daylight cascades down rounded celadon-glazed arches onto a centerpiece juxtaposing Pingjiang’s ancient canal with Gate of the Orient. Curator Clara greets you warmly: “We aren’t exhibiting frozen museum relics—we showcase living stories happening on Pingjiang Road right now.”'
            }
          ],
          choices: [
            ...(hasCraftOrTrade
              ? [{
                  id: 'curate_joint_show',
                  label: { zh: '以平江掌柜/艺人/行商身份联办《古今双面夜》（+140 文策展分红 · 双城声望登顶）', en: 'Co-host "Dual-Glaze Night" using your Pingjiang credentials (+¥140 · Peak Prestige)' },
                  effects: {
                    mins: 70,
                    cash: 140,
                    energy: -16,
                    rep: { eastTrust: 18, craftGrace: 15, tradeWit: 12, streetWarmth: 8 },
                    completeEvent: 'east_gallery_showcased',
                    chronicle: {
                      title: { zh: '一城双面 · 湖滨展厅与千年水巷同频生辉', en: 'Two Sides of One Porcelain · Lakeside & Water-Alley Unite' },
                      text: { zh: '平江路的评弹弦音、木雕店招与粗陶器物走进了金鸡湖畔的青白瓷展厅。两千年古城与现代新城在此刻浑然一体。', en: 'Pingjiang’s pipa strings, carved shop plaques, and bisque-clay warmth filled the celadon lakeside pavilion—two thousand years of Suzhou shining as one.' }
                    }
                  },
                  closeOnPick: true
                }]
              : [{
                  id: 'preview_exhibit',
                  label: { zh: '观摩双釉建筑展并预约参展席位（获跨城策展邀约）', en: 'Tour the Dual-Glaze Exhibit & Reserve a Creator Slot' },
                  effects: {
                    mins: 35,
                    energy: 8,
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

  return null
}

export function commitSweetSoupOrder(state, itemId) {
  const item = SWEETS_MENU.find(m => m.id === itemId)
  if (!item) return { ok: false, state }
  const discount = getNeighborDiscount(state)
  const price = Math.max(4, item.basePrice - discount)
  if (state.cash < price) return { ok: false, why: { zh: '手头银钱暂不够点这碗甜汤', en: 'Not enough coins for this sweet soup' }, state }

  const next = applyDramaEffects(state, {
    mins: item.mins,
    cash: -price,
    energy: item.energy,
    rep: { streetWarmth: 2 },
    chronicle: {
      title: item.name,
      text: item.bubble
    }
  })
  return { ok: true, item, price, state: next }
}
