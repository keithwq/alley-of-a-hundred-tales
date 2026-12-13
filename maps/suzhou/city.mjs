// x 向东，z 向南。示意单位只服务于构图，绝非米或行程时间。
export const city = {
  id:'suzhou', name:'苏州', version:1,
  streets: {renmin:-26, lindun:-12, pingjiang:-1.6, donghuan:12, guanqian:0, ganjiang:10},
  water:{pingjiang:[-4,2.4], moat:[7,3.8], ganjiang:[12,1.6], lakeWest:25},
  lanes:[
    {name:'悬桥巷',bridge:'众安桥',z:-6},
    {name:'大儒巷',bridge:'积庆桥',z:0},
    {name:'钮家巷',bridge:'寿安桥',z:5.5}
  ],
  sites:{
    home:{name:'老街坊',kind:'家',x:-18,z:-7.8,description:'旧学前北边，晾衣绳上还挂着那件校服。'},
    shop:{name:'观前街',kind:'面馆',x:-19,z:0,description:'老板娘说，忙完这班请你吃碗面。'},
    garden:{name:'园林',kind:'写生',x:-8,z:-12,description:'风掠过花窗，把一整面墙吹成了流动的画。'},
    studio:{name:'平江路',kind:'画铺',x:-1.6,z:0,description:'阿禾正在装订手绘地图，桌边还留着你的那把椅子。'},
    wall:{name:'相门',kind:'城墙',x:3,z:7.7,description:'坐在城墙边，看护城河里缓慢移动的云。'},
    gate:{name:'东方之门',kind:'面试',x:20,z:6,description:'湖西的设计工作室收新人，带一张你画的苏州来就行。'}
  }
}

// 这些是原创住址。出生地、角色当前所在的行动点和导航地标有各自的坐标。
export const homes={
  gusu:city.sites.home,
  pingjiang:{name:'平江河畔',kind:'家',x:-1.6,z:-5.25,description:'推开窗，众安桥上第一辆自行车刚刚过去。'},
  huxi:{name:'湖西公寓',kind:'家',x:16,z:7.58,description:'小时候总趴在窗台，等对面写字楼最后一盏灯熄灭。'}
}
export const landmarks={
  shop:{name:'观前街',district:'姑苏商圈',x:-19,y:2,z:-2.25},
  garden:{name:'水榭',district:'园林',x:-8.46,y:1.18,z:-14.5},
  studio:{name:'积庆桥',district:'平江路',x:city.water.pingjiang[0],y:.42,z:city.lanes[1].z},
  wall:{name:'相门',district:'环城河',x:2.69,y:2.67,z:4.98},
  gate:{name:'东方之门',district:'金鸡湖西',x:20,y:5.31,z:1.65}
}
export function hometown(birth){
  if(!Object.hasOwn(homes,birth))throw Error('未知出生地')
  return {...city,birth,sites:{...city.sites,home:homes[birth]}}
}

// 步行在岸上，只有明确命名的桥可以跨水。省略支路及接驳中间站，权重为游戏分钟。
export function graph(c=city){
  const v={}, edges=[]
  const node=(id,x,z)=>{v[id]=[x,z]}
  const link=(a,b,minutes,name)=>edges.push({a,b,minutes,name})
  const {lindun,pingjiang,ganjiang,donghuan,renmin}=c.streets
  for(const [id,p] of Object.entries(c.sites))node(id,p.x,p.z)
  c.lanes.forEach(({z,name,bridge},i)=>{
    node('w'+i,lindun,z)
    node('bank'+i,c.water.pingjiang[0]-c.water.pingjiang[1]/2-.4,z)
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
