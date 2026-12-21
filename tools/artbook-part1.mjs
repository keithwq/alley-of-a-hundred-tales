export function renderCoverAndPart1({ imgUri, pageNums = {} }) {
  const p = (k, fb) => pageNums[k] ?? fb
  return `
  <header class="cover-toc">
    <div class="cover-top">
      <div class="seal-row">
        <svg width="54" height="54" viewBox="0 0 64 64" aria-label="Dual-Glaze Suzhou Crest">
          <rect x="3" y="3" width="58" height="58" rx="8" fill="#a82d21" stroke="#d8a23b" stroke-width="2.5"/>
          <rect x="9" y="9" width="46" height="46" rx="4" fill="none" stroke="#fff4dc" stroke-width="1.4"/>
          <path d="M16 40 Q24 30 32 40 T48 40" fill="none" stroke="#cbe8e4" stroke-width="2.4"/>
          <path d="M22 36 L25 20 Q32 14 39 20 L42 36" fill="none" stroke="#ffe59e" stroke-width="2.6" stroke-linecap="round"/>
        </svg>
        <div class="edition-kicker">
          <div class="kicker-zh">《双面苏州》数字典藏版设定集 · 素烧粗陶 × 温润青白瓷</div>
          <div class="kicker-en">TWO-SIDED SUZHOU · DIGITAL COLLECTOR EDITION ARTBOOK &amp; FOLKWAYS COMPENDIUM</div>
        </div>
      </div>
      <h1>双面苏州：古建与风物电子图册<span class="h1-en">Two-Sided Suzhou: Architecture &amp; Folkways Digital Artbook</span></h1>
      <p class="lead-bi">
        一面是千年平江路枕河水巷的粉墙黛瓦与评弹烟火，几站地铁向东便是金鸡湖畔温润如玉的青白瓷天际线。两面不撕裂、不焦虑对立，在同一块手捏黏土上织就古今交融的姑苏日常。<br>
        <span class="en-inline">On one side lies the thousand-year Pingjiang water-alley of whitewashed gables and Pingtan ballads; four metro stops east rises the warm celadon horizon of Jinji Lake—woven together on a single slab of hand-pinched clay.</span>
      </p>
    </div>

    <figure class="hero-plate">
      <img src="${imgUri('06-east-promenade-celadon-exhibit-stele.jpg')}" alt="Jinji Lake Dual-Millennia Dusk Panorama">
      <figcaption>图谱卷首 · 金鸡湖西黄昏一镜同框：前景青白瓷「古今双面夜」铭文碑、西岸五层古塔城垣与东侧圆润东方之门遥相呼应 / Plate 00 · Two Millennia in One Frame at Jinji Lake West Promenade</figcaption>
    </figure>

    <nav class="toc-block" aria-label="Contents">
      <div class="toc-heading">目录 · Contents</div>
      <div class="toc-row"><a href="#sec-1">一、同一块黏土上的双釉美学 · Dual-Glaze Aesthetics on One Clay</a><span class="dots"></span><span class="pg">${p('sec-1', 2)}</span></div>
      <div class="toc-row"><a href="#sec-2">二、千年平江水巷与门庭烟火 · Millennial Pingjiang Water-Alley</a><span class="dots"></span><span class="pg">${p('sec-2', 2)}</span></div>
      <div class="toc-row"><a href="#sec-3">三、枕河九境与市井风物考 · Nine Waterside Spaces &amp; Folkways</a><span class="dots"></span><span class="pg">${p('sec-3', 4)}</span></div>
      <div class="toc-row"><a href="#sec-4">四、湖西青白瓷新城与古今同框 · Celadon Jinji Lake &amp; Dual Skyline</a><span class="dots"></span><span class="pg">${p('sec-4', 6)}</span></div>
      <div class="toc-row"><a href="#sec-5">五、三教九流熟客与空间蝴蝶效应 · Regulars &amp; 3D Spatial Mutations</a><span class="dots"></span><span class="pg">${p('sec-5', 7)}</span></div>
      <div class="toc-row"><a href="#sec-6">六、江南水巷评弹与青白瓷原声曲目 · Original Soundtrack Liner Notes</a><span class="dots"></span><span class="pg">${p('sec-6', 8)}</span></div>
    </nav>
  </header>

  <section id="sec-1">
    <h2>一、同一块黏土上的双釉美学 · Dual-Glaze Aesthetics on One Clay</h2>
    <p>《双面苏州》摒弃冰冷锐利的写实玻璃幕墙与苦情生存套路，以<strong>双面苏绣（Double-Sided Su Embroidery）</strong>为空间母题：全城建筑与器物均由圆角焊接手捏黏土几何（<code>smoothClayGeo</code>）与多视角 HD-2D 纸片人共同构成，通过材质釉面与色温反差区分古今两核。</p>
    <p class="en-p">Rejecting cold photorealistic glass and grim survival tropes, Two-Sided Suzhou models every gable, bridge, monument, and vessel from rounded hand-pinched clay geometry paired with multi-angle HD-2D paper sprites—uniting ancient and contemporary Suzhou through two distinct ceramic glazes.</p>

    <table>
      <thead>
        <tr>
          <th style="width:20%">美学维度 · Dimension</th>
          <th style="width:36%">西核 · 千年平江水巷 (85% 权重)</th>
          <th style="width:34%">东核 · 金鸡湖现代切片 (15% 权重)</th>
          <th class="num" style="width:10%">粗糙度</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>坯体与釉色</strong><br>Clay &amp; Glaze</td>
          <td>哑光素烧粗陶：石灰粉墙、黛青小瓦、深褐老木与青石板街面。<br><span class="en-cell">Matte bisque terracotta, lime walls, charcoal tiles &amp; timber.</span></td>
          <td>温润青白瓷釉：圆润拱门、影青天光反射与暖白瓷砖亲水步道。<br><span class="en-cell">Warm celadon porcelain glaze, rounded arches &amp; jade reflections.</span></td>
          <td class="num">0.84 / 0.28</td>
        </tr>
        <tr>
          <td><strong>四时昼夜天光</strong><br>Diurnal Moods</td>
          <td>无 22:00 宵禁：完整流转晨市薄雾、午后茶烟、橘金黄昏与红灯笼清朗夜巷。<br><span class="en-cell">Endless 4-period cycle from dawn mist to red-lantern night.</span></td>
          <td>湖面七带霞光波影、珠光步道球灯与相门西望古塔暮色同框。<br><span class="en-cell">Seven-band sunset lake shimmer &amp; pearl promenade orbs.</span></td>
          <td class="num">4 时段</td>
        </tr>
        <tr>
          <td><strong>声景调式</strong><br>Acoustic Glaze</td>
          <td>G 宫 / C 宫传统五声：丝弦琵琶轮指、三弦对答、竹笛与枕河摇橹水声。<br><span class="en-cell">Silk-string pipa tremolo, sanxian, bamboo dizi &amp; sculling oar.</span></td>
          <td>F 宫高叠开阔五声：非谐波青白瓷钟磬泛音与开阔湖滨空间混响。<br><span class="en-cell">Open pentatonic celadon bell partials &amp; lakeside reverb.</span></td>
          <td class="num">44.1 kHz</td>
        </tr>
      </tbody>
    </table>
  </section>

  <section id="sec-2">
    <h2>二、千年平江水巷与门庭烟火 · Millennial Pingjiang Water-Alley</h2>
    <p>西核主舞台严格锚定<strong>平江路水陆并行、河街相邻</strong>的双棋盘格局：宽约 4.3 米的青石主街紧贴水巷，阶梯式马头墙（封火墙）在清朗银蓝月色下勾勒出起伏天际线；北段临河旺铺盘下后，悬挑木雕新匾与一对暖金迎客彩灯向北口来客微倾迎迓，与南向百米红灯笼水波走廊交相辉映。</p>
    <p class="en-p">Anchored to Pingjiang Road's dual river-and-lane grid, stepped horse-head fire gables trace a crisp moonlit skyline beside the 4.3-meter flagstone street. Once leased, the cantilevered carved signboard and twin amber welcome lanterns angle gently toward north-gate strollers, echoing eleven crimson lanterns receding down the hundred-meter canal corridor.</p>

    <figure>
      <img src="${imgUri('02-pingjiang-street-welcome-lanterns-night.jpg')}" alt="Pingjiang Road Hundred-Meter Night Corridor">
      <figcaption>实拍图谱 01 · 平江夜巷百米长街纵深：柔和面光提亮「听雨茶器肆」迎客木匾双灯，与南向红灯水波飞檐走廊同框 / Plate 01 · Hundred-Meter Moonlit Pingjiang Corridor &amp; Cantilevered Welcome Lanterns</figcaption>
    </figure>

    <figure>
      <img src="${imgUri('01-lease-shop-pipa-paperweight-lanterns.jpg')}" alt="Rain-Tea Vessels Interior">
      <figcaption>实拍图谱 02 · 听雨茶器肆堂内：临河冰裂纹花窗外映出黛瓦与双层金波，柜台陈列青白瓷东方之门镇纸与手捏四弦素陶琵琶 / Plate 02 · Rain-Tea Vessels Interior with Lattice Canal Window, Celadon Paperweight &amp; Bisque-Clay Pipa</figcaption>
    </figure>
  </section>
  `
}
