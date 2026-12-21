export function renderPart2({ imgUri, ostManifest }) {
  const ostRows = ostManifest.map(m => `
        <tr>
          <td class="num">${m.id}</td>
          <td><strong>${m.titleZh}</strong><br><span class="en-cell">${m.titleEn}</span></td>
          <td>${m.modeZh}<br><span class="en-cell">${m.modeEn}</span></td>
          <td class="num">0:${String(m.durationSec).padStart(2, '0')}</td>
        </tr>`).join('')

  return `
  <section id="sec-3">
    <h2>三、枕河九境与市井风物考 · Nine Waterside Spaces &amp; Folkways</h2>
    <p>我们拒绝横向铺开第二个雷同古镇，将全部研发密度倾注于平江路一条街的九处可推门进入空间：<strong>桂花小院阁楼</strong>（枕水木榻与四季起居）、<strong>苏式生煎早茶铺</strong>、<strong>绿豆汤糖水铺</strong>、<strong>清音临水评弹书场</strong>、<strong>苏扇木刻画铺</strong>、<strong>松影古玩铺</strong>、<strong>临河可盘租旺铺</strong>、<strong>东麒麟桥摇橹船水路</strong>与<strong>背街琥珀灯暗巷</strong>。</p>
    <p class="en-p">Rather than cloning a second ancient town, all spatial craft concentrates into nine enterable Pingjiang spaces: Osmanthus Courtyard Loft, Pan-Fried Bun Eatery, Mung-Bean Sweet Soup Shop, Qingyin Waterside Pingtan Teahouse, Suzhou Folding-Fan Atelier, Pine-Shadow Curio Shop, Leasable Canal Storefront, Qilin Bridge Sculling Boat, and Amber-Lantern Back Alley.</p>

    <figure>
      <img src="${imgUri('03-curio-unfurled-double-sided-scroll.jpg')}" alt="Pine-Shadow Curio Shop Unfurled Scroll">
      <figcaption>实拍图谱 03 · 松影古玩铺通透鉴宝：1536px 宣丝织纹《姑苏古今双面图》锦轴、黄铜镇尺、开启式朱砂印盒与后景青瓷博古架 / Plate 03 · Pine-Shadow Curio Appraisal Desk with Unfurled Double-Sided Silk Scroll &amp; Cinnabar Seal Paste</figcaption>
    </figure>

    <figure>
      <img src="${imgUri('04-waterway-sculling-boat-lotus-lamps.jpg')}" alt="Qilin Bridge Night Sculling Boat">
      <figcaption>实拍图谱 04 · 东麒麟桥清朗夜航：乌篷船头手捏双层莲花河灯、多层粉金河波倒影、远景石拱桥红灯与暖光四层古塔马头墙 / Plate 04 · Night Sculling Boat Lotus Bow-Lamps, Shimmering Canal Ripples &amp; Moonlit Pagoda Skyline</figcaption>
    </figure>
  </section>

  <section id="sec-4">
    <h2>四、湖西青白瓷新城与古今同框 · Celadon Jinji Lake &amp; Dual Skyline</h2>
    <p>从平江路南口相门乘轨交 1 号线向东四站（跨过 <code>560&times;380</code> 千栋黏土宏观城景过渡底盘），视野豁然开朗为<strong>金鸡湖西亲水长廊</strong>。圆润青白瓷质感的东方之门、双城企划写字楼会议室与湖滨艺术馆临湖而立；特展揭幕后，艺术馆中央竖起紫檀描金双面苏绣大圆屏，长廊步道旁同步落成描金青白瓷特展铭文碑。</p>
    <p class="en-p">Four Metro Line 1 stops east across the 560&times;380 macro clay skyline chassis, the alley opens onto Jinji Lake West Promenade. Rounded celadon Gate of the Orient, the Dual-City Boardroom, and the Lakeside Art Pavilion frame the water—crowned by a circular rosewood-and-gold double-sided Su-embroidery screen and an inlaid celadon exhibition stele.</p>

    <figure>
      <img src="${imgUri('05-east-gallery-gold-silk-screen.jpg')}" alt="Lakeside Celadon Art Pavilion Circular Silk Screen">
      <figcaption>实拍图谱 05 · 湖滨青白瓷艺术馆：中轴紫檀金丝双面绣大圆屏、微缩石桥与东方之门双釉沙盘、两侧苏扇展台及暮湖金波全景窗 / Plate 05 · Lakeside Celadon Pavilion Featuring the Circular Gold-Thread Double-Sided Silk Screen</figcaption>
    </figure>
  </section>

  <section id="sec-5">
    <h2>五、三教九流熟客与空间蝴蝶效应 · Regulars &amp; 3D Spatial Mutations</h2>
    <p>城中无任何页游式头顶感叹号，亦无进销存或职场 KPI 表格。午后在清音茶座听评弹时接到东面写字楼急电，是<strong>起身赶地铁赴会</strong>还是<strong>稳坐水巷听完书目</strong>，全凭脚下移动决定；盘下旺铺后，金鸡湖建筑师<strong>苏岚</strong>、评弹琵琶学徒<strong>阿宁</strong>、河道打捞老匠<strong>老周</strong>与英国译者<strong>马修</strong>跨日登门，连同横跨四空间的《古今双面夜》正奇双线，将抉择永久镌刻进 3D 城景。</p>
    <p class="en-p">With zero floating exclamation marks or KPI spreadsheets, life unfolds through spatial choices—riding the metro on an urgent call or staying for Pingtan tea, hosting cross-day regulars Su Lan, A-Ning, Old Zhou, and Matthew, and resolving the four-space Dual-Glaze Night saga to leave lasting 3D keepsakes across both districts.</p>

    <table>
      <thead>
        <tr>
          <th style="width:24%">3D 空间蝴蝶效应 · Mutation</th>
          <th style="width:22%">所在场景 · Space</th>
          <th style="width:54%">触发剧情与双釉器物细节 · Story Trigger &amp; Craft</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>木雕新匾与迎客双灯</strong></td>
          <td>平江主街 / 临河旺铺</td>
          <td>盘下铺位并收留老周与马修古桥残卷后，街面与堂内同步点亮暖金迎客双彩灯。<br><span class="en-cell">Leasing shop &amp; hosting Old Zhou &amp; Matthew lights street &amp; interior amber lanterns.</span></td>
        </tr>
        <tr>
          <td><strong>青白瓷镇纸与素陶琵琶</strong></td>
          <td>听雨茶器肆堂内</td>
          <td>建筑师苏岚赠微缩青白瓷东方之门镇纸；阿宁试弹成曲后留赠雕花四弦素陶琵琶。<br><span class="en-cell">Architect Su Lan gifts a celadon Gate paperweight; A-Ning leaves a bisque-clay pipa.</span></td>
        </tr>
        <tr>
          <td><strong>宣丝双面锦轴与莲花河灯</strong></td>
          <td>松影古玩铺 / 摇橹船</td>
          <td>暗巷夜谈后于古玩长案展平《姑苏古今双面图》锦轴，夜航船头点亮双层莲花河灯。<br><span class="en-cell">Unfurls the 1536px Dual-Sided Suzhou scroll and lights twin bow lotus lamps.</span></td>
        </tr>
        <tr>
          <td><strong>紫檀双面绣圆屏与青瓷碑</strong></td>
          <td>湖滨艺术馆 / 亲水长廊</td>
          <td>跨城护渡抵达金鸡湖揭幕《古今双面夜》，室内立起大圆屏、湖畔竖起描金青白瓷碑。<br><span class="en-cell">Unveils the circular gold-silk screen indoors and inlaid celadon stele lakeside.</span></td>
        </tr>
      </tbody>
    </table>
  </section>

  <section id="sec-6">
    <h2>六、江南水巷评弹与青白瓷原声曲目 · Original Soundtrack Liner Notes</h2>
    <p>随典藏档附赠的五首无损原声（<code>44.1 kHz / 16-bit Stereo WAV</code>）与游戏内实时声景同源：西岸以丝弦琵琶、三弦、竹笛与枕河摇橹构建烟火肌理；东岸以非谐波青白瓷钟磬泛音铺陈暮湖开阔感，并于终曲合奏交融。</p>
    <p class="en-p">Mastered in 44.1 kHz / 16-bit stereo WAV from the game's Dual-Glaze acoustic engine, five tracks pair Pingjiang silk-string pipa, sanxian, bamboo dizi, and sculling oars with Jinji Lake celadon bell overtones.</p>

    <table>
      <thead>
        <tr>
          <th class="num" style="width:8%">#</th>
          <th style="width:36%">曲目名称 · Track Title</th>
          <th style="width:44%">调式与配器 · Pentatonic Mode &amp; Instrumentation</th>
          <th class="num" style="width:12%">时长</th>
        </tr>
      </thead>
      <tbody>${ostRows}
      </tbody>
    </table>
  </section>
  `
}
