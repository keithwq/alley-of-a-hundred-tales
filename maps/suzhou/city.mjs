// x 向东，z 向南。按 C11 方案 B 扩建 560×380 无岛大苏州全域锚点与水路骨架（version 4）。
export const city = {
  id:'suzhou', name:'苏州', version:4,
  bounds:{left:-270,right:290,top:-185,bottom:195},
  streets:{
    shishan:-206, guangji:-118, renmin:-36, lindun:0, pingjiang:26, cangjie:36,
    donghuan:72, xinghai:102, xinggang:122, xinghu:244,
    dongbei:-82, xiandai:-72, guanqian:-22, ganjiang:6, shizi:38, shiquan:58
  },
  water:{
    westCanal:[-150,5.6], westMoat:[-88,4.8], pingjiang:[22,3.8], moat:[52,5.2],
    northMoat:[-102,4.8], ganjiang:[11,2.6], southMoat:[82,4.8],
    lakeWest:136, jinjiLake:[136,224,-90,82], dushuLake:[150,236,114,178], shihuLake:[-204,-112,126,180],
    shantang:[-144,-138,-88,-76,3.6], garden:[8,-74,5.4,3.8], parkPond:[-18.6,24.4,6.2,4.6]
  },
  lanes:[
    {name:'悬桥巷',bridge:'众安桥',z:-40},
    {name:'大儒巷',bridge:'积庆桥',z:-22},
    {name:'钮家巷',bridge:'寿安桥',z:-4}
  ],
  sites:{
    home:{name:'老街坊',kind:'家',x:-20,z:-50,description:'桃花坞与旧学前之间，晾衣绳上还挂着那件校服。'},
    shop:{name:'观前街',kind:'面馆',x:-18,z:-22,description:'大面碗招牌下热气腾腾，老板娘说忙完这班请你吃碗面。'},
    garden:{name:'园林',kind:'写生',x:6,z:-64,description:'风掠过拙政园与苏博间的花窗，把一整面粉墙吹成了流动的画。'},
    studio:{name:'平江路',kind:'画铺',x:26,z:-22,description:'阿禾正在垂柳河边装订手绘地图，桌边还留着你的那把椅子。'},
    wall:{name:'相门',kind:'城墙',x:45,z:0,description:'西边是仁恒仓街，东边是相门城墙与护城河里缓慢移动的云。'},
    gate:{name:'东方之门',kind:'面试',x:122,z:18,description:'金鸡湖西的苏州中心工作室收新人，带一张你画的大苏州来就行。'}
  }
}

export const homes={
  gusu:city.sites.home,
  pingjiang:{name:'平江河畔',kind:'家',x:26,z:-34,description:'推开窗，众安桥上第一辆自行车刚刚穿过垂柳。'},
  huxi:{name:'湖西公寓',kind:'家',x:90,z:38,description:'楼下就是园区邻里中心与大草坪，抬头能望见金鸡湖。'}
}
export const landmarks={
  shop:{name:'观前街',district:'姑苏商圈',x:-18,y:2.4,z:-29},
  garden:{name:'水榭',district:'拙政园',x:8,y:1.6,z:-74},
  studio:{name:'积庆桥',district:'平江路',x:city.water.pingjiang[0],y:.45,z:city.lanes[1].z},
  wall:{name:'相门',district:'环城河',x:46,y:2.8,z:-6.5},
  gate:{name:'东方之门',district:'金鸡湖西',x:122,y:8.2,z:-5}
}
export function hometown(birth){
  if(!Object.hasOwn(homes,birth))throw Error('未知出生地')
  return {...city,birth,sites:{...city.sites,home:homes[birth]}}
}

// 60 处大苏州全域核心锚点（10 枢纽、7 公园、12 商圈市集、11 公共设施、12 历史奇观、8 社区/工厂/产业园/生态绿地）
export const anchors=[
  // 一、重要交通枢纽（10）
  {id:'hub_leqiao',name:'乐桥站',category:'transit',district:'姑苏中心',x:-44,z:-2,kind:'metro_hub',dir:0,opts:{accent:'#3888b8',accent2:'#d65546'}},
  {id:'hub_guangji',name:'广济南路站',category:'transit',district:'石路西门户',x:-126,z:-2,kind:'metro_hub',dir:0,opts:{accent:'#3b9b7e',accent2:'#3888b8'}},
  {id:'hub_suzhou_sta',name:'苏州站',category:'transit',district:'城北枢纽',x:-36,z:-132,kind:'train_station',dir:0},
  {id:'hub_lindun',name:'临顿路站',category:'transit',district:'观前东',x:-7,z:-2,kind:'metro_hub',dir:0,opts:{accent:'#4f8eb8',accent2:'#e89843'}},
  {id:'hub_xiangmen',name:'相门站',category:'transit',district:'东护城河',x:30,z:0,kind:'metro_hub',dir:0,opts:{accent:'#46886f',accent2:'#d65546'}},
  {id:'hub_nanmen',name:'南门站',category:'transit',district:'城南枢纽',x:-45,z:72,kind:'metro_hub',dir:0,opts:{accent:'#3888b8',accent2:'#d88a3c'}},
  {id:'hub_xinghai',name:'星海广场站',category:'transit',district:'金鸡湖西',x:94,z:-2,kind:'metro_hub',dir:0,opts:{accent:'#4ea6a1',accent2:'#f07b6c'}},
  {id:'hub_dfzm',name:'东方之门站',category:'transit',district:'金鸡湖西',x:112,z:16,kind:'metro_hub',dir:0,opts:{accent:'#46a8aa',accent2:'#ffd369'}},
  {id:'hub_times',name:'时代广场站',category:'transit',district:'金鸡湖东',x:254,z:16,kind:'metro_hub',dir:270,opts:{accent:'#e87b5e',accent2:'#4ea6a1'}},
  {id:'hub_shishan',name:'狮子山站',category:'transit',district:'高新狮山',x:-196,z:-2,kind:'metro_hub',dir:0,opts:{accent:'#558bb8',accent2:'#7bb661'}},

  // 二、市民大公园与生态绿地（7）
  {id:'park_suzhou',name:'大公园（苏州公园）',category:'park',district:'姑苏中心',x:-18,z:25,kind:'suzhou_park',dir:0},
  {id:'park_guihua',name:'桂花公园',category:'park',district:'东南护城河',x:42,z:70,kind:'suzhou_park',dir:180},
  {id:'park_tongjing',name:'桐泾公园',category:'park',district:'城西生活区',x:-132,z:56,kind:'suzhou_park',dir:0},
  {id:'park_central',name:'中央公园',category:'park',district:'金鸡湖西',x:90,z:-30,kind:'suzhou_park',dir:0},
  {id:'park_canal',name:'运河体育公园',category:'park',district:'京杭大运河',x:-164,z:-10,kind:'pocket_park',dir:90},
  {id:'park_egret',name:'白鹭园',category:'park',district:'独墅湖畔',x:176,z:102,kind:'suzhou_park',dir:0},
  {id:'park_shihu',name:'石湖公园与上方山',category:'park',district:'西南山水',x:-218,z:154,kind:'green_mound',dir:0,opts:{w:16,d:12,h:3.8}},

  // 三、本地新老核心商圈与烟火市集（12）
  {id:'com_cangjie',name:'仁恒仓街',category:'commerce',district:'平江相门',x:42,z:-18,kind:'cangjie_plaza',dir:270},
  {id:'com_rainbow',name:'石路天虹',category:'commerce',district:'石路商圈',x:-106,z:-24,kind:'dept_store',dir:270,opts:{color:'#f6c78e',accent:'#f07b6c'}},
  {id:'com_mixc',name:'万象天地（华贸中心）',category:'commerce',district:'石路商圈',x:-132,z:-44,kind:'cangjie_plaza',dir:90},
  {id:'com_guanqian',name:'观前街与大面碗老字号',category:'commerce',district:'观前商圈',x:-18,z:-29,kind:'noodle_shop',dir:0},
  {id:'com_renmin_mall',name:'人民商场',category:'commerce',district:'观前西',x:-27,z:-14,kind:'dept_store',dir:0,opts:{color:'#f4d3a4',accent:'#d65546'}},
  {id:'com_taihua',name:'南门泰华商城',category:'commerce',district:'南门商圈',x:-24,z:68,kind:'dept_store',dir:0,opts:{color:'#efd6b4',accent:'#4f9d8c'}},
  {id:'com_shuangta',name:'双塔市集',category:'commerce',district:'定慧寺巷',x:11,z:29,kind:'market_hall',dir:0},
  {id:'com_fengmen',name:'葑门横街早市',category:'commerce',district:'东南城门外',x:63,z:56,kind:'market_hall',dir:270},
  {id:'com_shiquan',name:'十全街咖啡书店街',category:'commerce',district:'十全街',x:10,z:49,kind:'cafe_bookstore',dir:0,opts:{mode:'cafe'}},
  {id:'com_times',name:'圆融时代广场（天幕）',category:'commerce',district:'金鸡湖东',x:256,z:32,kind:'times_canopy',dir:270},
  {id:'com_eslite',name:'诚品生活苏州',category:'commerce',district:'金鸡湖东',x:256,z:54,kind:'eslite_steps',dir:270},
  {id:'com_shishan_mall',name:'狮山天街与淮海街',category:'commerce',district:'高新狮山',x:-194,z:28,kind:'times_canopy',dir:90},

  // 四、城市公共设施（11）
  {id:'civ_fuyi',name:'苏大附一院（十梓街）',category:'civic',district:'古城东南',x:22,z:46,kind:'hospital',dir:0},
  {id:'civ_shili',name:'苏州市立医院（道前街）',category:'civic',district:'古城西中',x:-64,z:28,kind:'hospital',dir:0},
  {id:'civ_library',name:'苏州图书馆（人民路老馆）',category:'civic',district:'大公园南',x:-27,z:47,kind:'library',dir:270},
  {id:'civ_art_museum',name:'苏州美术馆与文化馆',category:'civic',district:'人民北路',x:-24,z:-74,kind:'library',dir:0},
  {id:'civ_suda',name:'苏州大学天赐庄校区',category:'civic',district:'东吴老校园',x:43,z:44,kind:'campus_clock',dir:270},
  {id:'civ_suzhong',name:'苏州中学与苏州一中',category:'civic',district:'人民南路',x:-50,z:56,kind:'campus_clock',dir:90},
  {id:'civ_sports',name:'苏州市体育中心',category:'civic',district:'运河西岸',x:-172,z:26,kind:'stadium',dir:0},
  {id:'civ_olympic',name:'苏州奥体中心',category:'civic',district:'园区东部',x:276,z:76,kind:'stadium',dir:270},
  {id:'civ_theater',name:'苏州文化艺术中心（大剧院）',category:'civic',district:'金鸡湖东',x:256,z:-24,kind:'theater_wheel',dir:270,opts:{mode:'theater'}},
  {id:'civ_expo',name:'苏州国际博览中心',category:'civic',district:'金鸡湖东',x:256,z:-54,kind:'train_station',dir:270},
  {id:'civ_post_fire',name:'老邮局与消防站',category:'civic',district:'古城西',x:-52,z:-10,kind:'civic_post_fire',dir:0,opts:{mode:'post'}},

  // 五、历史园林与城市奇观（12）
  {id:'her_subo',name:'苏州博物馆与拙政园',category:'heritage',district:'东北街',x:-10,z:-90,kind:'suzhou_museum',dir:0},
  {id:'her_garden',name:'拙政园水榭',category:'heritage',district:'东北街',x:8,z:-74,kind:'garden_pavilion',dir:0},
  {id:'her_beisita',name:'北寺塔',category:'heritage',district:'人民北路',x:-48,z:-88,kind:'pagoda',dir:0,opts:{tiers:6,tilt:0}},
  {id:'her_xiangmen_wall',name:'相门城墙与城楼',category:'heritage',district:'东护城河',x:46,z:-6.5,kind:'city_gate',dir:270},
  {id:'her_panmen',name:'盘门三景（瑞光塔与水陆城门）',category:'heritage',district:'西南护城河',x:-74,z:70,kind:'pagoda',dir:0,opts:{tiers:5,tilt:0}},
  {id:'her_wangshi',name:'网师园与沧浪亭',category:'heritage',district:'古城南',x:18,z:69,kind:'garden_pavilion',dir:0},
  {id:'her_shantang',name:'阊门与七里山塘',category:'heritage',district:'山塘河畔',x:-104,z:-98,kind:'shantang_arch',dir:0},
  {id:'her_tigerhill',name:'虎丘塔（微斜云岩寺塔）',category:'heritage',district:'城西北名胜',x:-154,z:-144,kind:'pagoda',dir:0,opts:{tiers:5,tilt:.22}},
  {id:'her_xiyuan',name:'留园与西园寺',category:'heritage',district:'阊门外',x:-134,z:-76,kind:'yellow_temple',dir:0},
  {id:'her_hanshan',name:'寒山寺与枫桥',category:'heritage',district:'京杭大运河',x:-170,z:-40,kind:'yellow_temple',dir:90},
  {id:'her_shishan_mus',name:'狮子山与苏博西馆',category:'heritage',district:'高新狮山',x:-236,z:-38,kind:'suzhou_museum',dir:90},
  {id:'her_oriental_gate',name:'东方之门与苏州中心',category:'heritage',district:'金鸡湖西',x:122,z:-5,kind:'oriental_gate',dir:0},

  // 六、民居、楼房、工厂、产业园与生态绿地核心（8）
  {id:'liv_taohuawu',name:'桃花坞与姑苏传统民居组团',category:'living',district:'古城西北',x:-66,z:-66,kind:'suzhou_house',dir:0,opts:{gable:'guanyin'}},
  {id:'liv_caixiang',name:'彩香与三元老新村社区',category:'living',district:'城西老新村',x:-132,z:32,kind:'old_walkup',dir:90,opts:{floors:4}},
  {id:'liv_huxi_home',name:'湖西现代社区与邻里中心',category:'living',district:'金鸡湖西',x:86,z:50,kind:'neighborhood_center',dir:0},
  {id:'liv_old_factory',name:'姑苏老丝绸厂文创园',category:'living',district:'古城西南',x:-70,z:46,kind:'old_factory',dir:0},
  {id:'liv_sip_factory',name:'园区北现代制造工厂区',category:'living',district:'园区北工业坊',x:268,z:-86,kind:'clean_factory',dir:270},
  {id:'liv_snd_tech',name:'高新区软件园与制造厂区',category:'living',district:'高新狮山北',x:-236,z:-104,kind:'biobay_park',dir:0},
  {id:'liv_biobay',name:'独墅湖创意产业园与 BioBAY',category:'living',district:'独墅湖东',x:266,z:148,kind:'biobay_park',dir:270},
  {id:'liv_dushu_church',name:'独墅湖水上教堂与高教区',category:'living',district:'独墅湖畔',x:166,z:134,kind:'dushu_church',dir:0}
]

// 额外湖东奇观与远景锚点（摩天轮、园区站、斜塘老街、宝带桥、上方山塔）
export const extraLandmarks=[
  {id:'ex_wheel',name:'金鸡湖摩天轮',x:234,z:-4,kind:'theater_wheel',dir:0,opts:{mode:'wheel'}},
  {id:'ex_sip_station',name:'苏州园区站',x:244,z:-124,kind:'train_station',dir:0},
  {id:'ex_xietang',name:'斜塘老街',x:256,z:92,kind:'teahouse',dir:270},
  {id:'ex_dushu_uni',name:'独墅湖高教区',x:264,z:124,kind:'campus_clock',dir:270},
  {id:'ex_wuzhong_home',name:'吴中现代社区',x:-50,z:132,kind:'modern_home',dir:90,opts:{floors:6}},
  {id:'ex_fire',name:'古城消防站',x:-74,z:18,kind:'civic_post_fire',dir:90,opts:{mode:'fire'}},
  {id:'ex_xuanmiao',name:'玄妙观',x:-18,z:-38,kind:'dao_temple',dir:0},
  {id:'ex_ouyuan',name:'耦园',x:43,z:-54,kind:'garden_pavilion',dir:270},
  {id:'ex_logistics',name:'园区物流装卸台',x:268,z:-66,kind:'logistics_bay',dir:270},
  {id:'ex_biobay_gate',name:'BioBAY 门楼',x:266,z:168,kind:'park_gateway',dir:0},
  {id:'ex_shihu_pagoda',name:'上方山楞伽塔',x:-218,z:172,kind:'pagoda',dir:0,opts:{tiers:4,tilt:0}}
]

// 有机水岸曲线：模型渲染与寻路网格共用同一函数。所有跨河桥位处精确零偏移，保证桥面无缝衔接。
export function riverX(name,z,c=city){
  if(name==='pingjiang'){
    const mid=c.lanes?.[1]?.z??-22
    const halfSpan=Math.max(12,Math.abs((c.lanes?.[2]?.z??-4)-mid))
    return c.water.pingjiang[0]+.85*Math.sin((z-mid)*Math.PI/halfSpan)
  }
  if(name==='moat')return c.water.moat[0]+1.25*Math.sin((z-c.streets.ganjiang)*Math.PI/26)
  if(name==='westMoat')return (c.water.westMoat?.[0]??-88)+1.05*Math.sin((z-c.streets.ganjiang)*Math.PI/28)
  if(name==='westCanal')return (c.water.westCanal?.[0]??-150)+1.55*Math.sin((z-c.streets.ganjiang)*Math.PI/42)
  if(name==='lakeWest')return c.water.lakeWest-2.8*Math.sin((z-c.streets.ganjiang)*.04)
  if(name==='lakeEast')return (c.water.jinjiLake?.[1]??224)+2.8*Math.sin((z-c.streets.ganjiang)*.04)
  return 0
}
export function riverZ(name,x,c=city){
  const span=Math.max(20,Math.abs(c.streets.lindun-c.streets.renmin))
  if(name==='ganjiang')return c.water.ganjiang[0]+.42*Math.sin((x-c.streets.renmin)*Math.PI/span)
  if(name==='northMoat')return (c.water.northMoat?.[0]??-102)+.95*Math.sin((x-c.streets.renmin)*Math.PI/span)
  if(name==='southMoat')return (c.water.southMoat?.[0]??82)+.95*Math.sin((x-c.streets.renmin)*Math.PI/span)
  return 0
}

// 步行在岸上，只有明确命名的桥可以跨水。保留三日玩法的全部路网拓扑与耗时。
export function graph(c=city){
  const v={}, edges=[]
  const node=(id,x,z)=>{v[id]=[x,z]}
  const link=(a,b,minutes,name)=>edges.push({a,b,minutes,name})
  const {lindun,pingjiang,ganjiang,donghuan,renmin}=c.streets
  for(const [id,p] of Object.entries(c.sites))node(id,p.x,p.z)
  c.lanes.forEach(({z,name,bridge},i)=>{
    node('w'+i,lindun,z)
    node('bank'+i,c.water.pingjiang[0]-c.water.pingjiang[1]/2-.8,z)
    node('e'+i,pingjiang,z)
    link('w'+i,'bank'+i,6,name)
    link('bank'+i,'e'+i,1,bridge)
    if(i){
      link('w'+(i-1),'w'+i,5,'临顿路')
      link('e'+(i-1),'e'+i,4,'平江路')
    }
  })
  const oldZ=homes.gusu.z
  node('rn',renmin,oldZ);node('rs',renmin,c.streets.guanqian)
  node('old',lindun,oldZ);node('park',lindun,c.sites.garden.z)
  node('south',pingjiang,ganjiang);node('west',c.sites.wall.x,ganjiang)
  node('east',donghuan,ganjiang);node('sip',c.sites.gate.x,ganjiang)
  if(c.birth==='pingjiang'){
    link('home','e0',1,'平江路');link('home','e1',3,'平江路')
  }else if(c.birth==='huxi'){
    node('yard',c.sites.home.x,ganjiang);link('home','yard',3,'公寓步道')
    link('east','yard',9,'园区接驳');link('yard','sip',9,'园区接驳')
  }else{
    link('home','rn',5,'老街坊');link('home','old',5,'旧学前')
  }
  link('rn','rs',6,'人民路')
  link('rs','shop',5,'观前街');link('shop','w1',5,'观前街')
  link('old','w0',2,'临顿路')
  link('old','park',4,'临顿路');link('park','garden',4,'园林支路')
  link('studio','e1',0,'');link('e2','south',4,'平江路')
  link('south','west',5,'干将东路');link('west','wall',2,'相门城墙')
  link('west','east',8,'相门桥');link('east','sip',18,'园区接驳')
  link('sip','gate',4,'湖西步道')
  return {v,edges}
}

export function route(from,to,c=city){
  const {v,edges}=graph(c)
  if(!Object.hasOwn(v,from)||!Object.hasOwn(v,to))throw Error('未知地点')
  const pending=new Set(Object.keys(v)),cost={[from]:0},prev={}
  while(pending.size){
    const a=[...pending].sort((x,y)=>(cost[x]??Infinity)-(cost[y]??Infinity))[0]
    pending.delete(a)
    if(a===to)break
    for(const e of edges){
      const b=e.a===a?e.b:e.b===a?e.a:null
      if(!b||!pending.has(b))continue
      const sum=cost[a]+e.minutes
      if(sum<(cost[b]??Infinity)){cost[b]=sum;prev[b]=[a,e.name]}
    }
  }
  if(!Number.isFinite(cost[to]))throw Error('没有通路')
  let cursor=to
  const via=[],points=[v[to]]
  while(cursor!==from){
    const [before,label]=prev[cursor]
    if(label&&via[0]!==label)via.unshift(label)
    if(v[before].some((x,i)=>points[0][i]!==x))points.unshift(v[before])
    cursor=before
  }
  return {minutes:cost[to],via,points}
}
