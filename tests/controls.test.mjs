import assert from 'node:assert/strict'
import test from 'node:test'
import {binding,movement} from '../src/desktop.mjs'
import {gesture,orient,orbitView,twoFingerView,viewFor} from '../src/camera.mjs'
import {model} from '../maps/suzhou/model.mjs'
import {city,anchors,riverX,riverZ} from '../maps/suzhou/city.mjs'
import {wake} from '../src/life.mjs'

test('SZ-00.3 键盘同向不叠速，反向抵消，浏览器组合键与输入法保留',()=>{
  assert.deepEqual(movement(['arrowright','arrowright'],32),[32,0])
  assert.deepEqual(movement(['arrowright','arrowleft'],32),[0,0])
  assert(Math.abs(Math.hypot(...movement(['arrowup','arrowright'],32))-32)<1e-6)
  for(const key of ['W','h','0','+','q','m'])for(const modifier of ['ctrlKey','altKey','metaKey','isComposing','defaultPrevented']){
    assert.equal(binding({key,[modifier]:true}),undefined)
  }
  assert.equal(binding({key:'w',keyCode:229}),undefined)
  assert.deepEqual(binding({key:'+',shiftKey:true}),{action:'plus'})
  assert.deepEqual(binding({key:'3'}),{target:'studio'})
})
test('SZ-00.3 双指跨角度零点、轻微抖动和并行滑动有独立结果',()=>{
  const state=wake('pingjiang'),origin=viewFor('birth',state,390/844)
  const wide=viewFor('wide',state,390/844)
  const pair=(angle,y=422)=>{
    const x=75*Math.cos(angle*Math.PI/180),z=75*Math.sin(angle*Math.PI/180)
    return gesture({x:195-x,y:y-z},{x:195+x,y:y+z})
  }
  const drag={...pair(178),origin}
  const next=g=>twoFingerView(drag,g,390,844,wide)
  assert.equal(next(pair(179)).yaw,origin.yaw)
  assert(Math.abs(next(pair(-173)).yaw-origin.yaw-9)<1e-8)
  const start={...pair(0),origin}
  const up=twoFingerView(start,pair(1,342),390,844,wide)
  assert(up.elevation>origin.elevation)
  assert.equal(up.span,origin.span)
  assert.equal(up.yaw,origin.yaw)
  assert.equal(up.x,origin.x);assert.equal(up.z,origin.z)
  const wideTurn=twoFingerView({...pair(0),origin:wide},gesture({x:139,y:380},{x:251,y:464}),390,844,wide)
  assert(Math.abs(wideTurn.yaw-wide.yaw)>35)
  assert.equal(orient(origin,-12,200).yaw,348)
  assert.equal(orient(origin,724,200).elevation,72)
  assert.equal(orient(origin,724,-300).elevation,27)
})
test('SZ-02.A 桌面右键与 Shift+左键按 3D 转盘方向旋转与俯仰，拒绝旧反向',()=>{
  const origin=viewFor('birth',wake('pingjiang'),1280/800)
  const right=orbitView(origin,120,0),left=orbitView(origin,-120,0)
  const down=orbitView(origin,0,100),up=orbitView(origin,0,-100)
  assert.equal(right.yaw,(origin.yaw-36+360)%360)
  assert.equal(right.elevation,origin.elevation)
  assert.equal(left.yaw,(origin.yaw+36)%360)
  // 前景点 dz=+5 的水平屏幕投影随 yaw 减小而右移（与光标同向）。
  const screenX=yaw=>-5*Math.sin(yaw*Math.PI/180)
  assert(screenX(right.yaw)>screenX(origin.yaw)+2)
  assert(screenX(left.yaw)<screenX(origin.yaw)-2)
  assert.equal(down.elevation,origin.elevation+20)
  assert.equal(up.elevation,27)
  assert.equal(orbitView(origin,0,400).elevation,72)
  // 反例：旧反向公式在水平与垂直轴上均与转盘习惯相反。
  const legacy=orient(origin,origin.yaw+120*.3,origin.elevation-100*.2)
  assert.notEqual(legacy.yaw,right.yaw)
  assert.notEqual(legacy.elevation,down.elevation)
})
test('SZ-03.B/C 560×380 无岛大苏州全域锚点、千栋胖润普通街区、零穿模与预算校验',()=>{
  assert.deepEqual(city.bounds,{left:-270,right:290,top:-185,bottom:195})
  assert.equal(anchors.length,60,`全域核心锚点应为 60 处，实得 ${anchors.length}`)
  const byCat={}
  for(const a of anchors)byCat[a.category]=(byCat[a.category]||0)+1
  assert.deepEqual(byCat,{transit:10,park:7,commerce:12,civic:11,heritage:12,living:8})

  // 真实相对方位单调校验（东西与南北全城主轴）
  const byId=Object.fromEntries(anchors.map(a=>[a.id,a]))
  const eastSeq=[
    byId.her_shishan_mus.x,city.water.westCanal[0],city.streets.guangji,city.water.westMoat[0],
    city.streets.renmin,city.sites.shop.x,city.streets.lindun,city.water.pingjiang[0],city.streets.pingjiang,
    byId.com_cangjie.x,byId.her_xiangmen_wall.x,city.water.moat[0],city.streets.donghuan,
    byId.her_oriental_gate.x,city.water.jinjiLake[0],city.water.jinjiLake[1],byId.com_eslite.x
  ]
  const southSeq=[
    byId.hub_suzhou_sta.z,city.water.northMoat[0],byId.her_beisita.z,city.streets.guanqian,
    city.streets.ganjiang,byId.park_suzhou.z,byId.com_shiquan.z,city.water.southMoat[0],byId.liv_dushu_church.z
  ]
  const mono=arr=>arr.every((v,i)=>!i||v>arr[i-1])
  assert(mono(eastSeq),'东西主轴方位错位: '+JSON.stringify(eastSeq))
  assert(mono(southSeq),'南北主轴方位错位: '+JSON.stringify(southSeq))

  // 所有主要桥位水岸零偏移
  for(const l of city.lanes)assert(Math.abs(riverX('pingjiang',l.z)-city.water.pingjiang[0])<1e-6)
  assert(Math.abs(riverX('moat',city.streets.ganjiang)-city.water.moat[0])<1e-6)
  assert(Math.abs(riverZ('northMoat',city.streets.renmin)-city.water.northMoat[0])<1e-6)
  assert(Math.abs(riverZ('southMoat',city.streets.renmin)-city.water.southMoat[0])<1e-6)
  assert(Math.abs(riverZ('ganjiang',city.streets.renmin)-city.water.ganjiang[0])<1e-6)

  const plots=[]
  const town=model(city,plots)
  let triangles=0
  for(const m of town.children)triangles+=m.count*m.geometry.index.count/3
  assert(town.children.length<=100,`实例批次超限: ${town.children.length}`)
  assert(triangles<=1600000,`总三角面超限: ${triangles}`)
  assert(plots.length>=950,`560×380 方案 B 全城胖润黏土建筑量应 >=950 栋，实得 ${plots.length}`)

  // SZ-03.C 原型丰富度与普通城市基底建筑占比校验（>=40 种，普通建筑 >=800 栋）
  const kinds=new Set(plots.map(p=>p.kind))
  assert(kinds.size>=40,`落位原型种类不足 40: ${kinds.size}`)
  const ordKinds=new Set(['ord_house','ord_shop','ord_walkup','ord_modern','ord_tower','ord_old_factory','ord_clean_factory','ord_tech_office',
    'suzhou_house','old_walkup','modern_home','striped_shop','teahouse','cafe_bookstore','huxi_clay_tower','old_factory','clean_factory','logistics_bay'])
  const ordinaryCount=plots.filter(p=>p.block!=='anchor60'&&p.block!=='landmark_extra'&&ordKinds.has(p.kind)).length
  assert(ordinaryCount>=800,`普通类型城市建筑不足 800 栋: ${ordinaryCount}`)
  for(const req of ['metro_hub','train_station','bus_stop','hospital','campus_clock','library','stadium','civic_post_fire',
    'suzhou_park','pocket_park','pagoda','city_gate','suzhou_museum','garden_pavilion','yellow_temple','dushu_church',
    'noodle_shop','striped_shop','teahouse','market_hall','cafe_bookstore','dept_store','cangjie_plaza',
    'oriental_gate','huxi_clay_tower','times_canopy','eslite_steps','neighborhood_center','theater_wheel',
    'suzhou_house','old_walkup','modern_home','old_factory','clean_factory','logistics_bay','biobay_park','park_gateway',
    'ord_house','ord_shop','ord_walkup','ord_modern','ord_tower','ord_old_factory','ord_clean_factory','ord_tech_office']){
    assert(kinds.has(req),`全城缺少核心原型: ${req}`)
  }

  // 非对称真实 3D Box3 零穿模与主路零占道检查（含反例）
  const noOverlap=(a,b)=>a.x2<=b.x1+.01||b.x2<=a.x1+.01||a.z2<=b.z1+.01||b.z2<=a.z1+.01
  assert(!noOverlap(plots[0],{...plots[0],x1:plots[0].x1+plots[0].w*.5,x2:plots[0].x2+plots[0].w*.5}))
  for(let i=0;i<plots.length;i++)for(let j=i+1;j<plots.length;j++){
    assert(noOverlap(plots[i],plots[j]),'全城3D穿模 '+JSON.stringify([plots[i].id,plots[j].id]))
  }
  const S=city.streets
  const roadChecks=[
    ['人民路',p=>p.x1<S.renmin+1.2&&p.x2>S.renmin-1.2&&p.z1<185&&p.z2>-124],
    ['干将西路',p=>p.z1<S.ganjiang+1.2&&p.z2>S.ganjiang-1.2&&p.x1<134&&p.x2>-262],
    ['现代大道',p=>p.z1<S.xiandai+1.2&&p.z2>S.xiandai-1.2&&p.x1<270&&p.x2>52],
    ['观前街',p=>p.z1<S.guanqian+1.0&&p.z2>S.guanqian-1.0&&p.x1<0&&p.x2>-36],
    ['平江路',p=>p.x1<S.pingjiang+.8&&p.x2>S.pingjiang-.8&&p.z1<4&&p.z2>-92],
    ['星湖街',p=>p.x1<S.xinghu+1.2&&p.x2>S.xinghu-1.2&&p.z1<185&&p.z2>-116],
    ['狮山路',p=>p.x1<S.shishan+1.2&&p.x2>S.shishan-1.2&&p.z1<180&&p.z2>-175],
    ['广济南路',p=>p.x1<S.guangji+1.2&&p.x2>S.guangji-1.2&&p.z1<124&&p.z2>-165]
  ]
  for(const [rname,hit] of roadChecks){
    for(const pl of plots){
      if(pl.kind==='stone_bridge'||pl.kind==='modern_bridge')continue
      assert(!hit(pl),`建筑占压主干道 ${rname}: ${pl.id}`)
    }
  }
  console.log('SZ-03.B/C 方案B无岛大城审计',{anchors:anchors.length,placed:plots.length,ordinary:ordinaryCount,distinctKinds:kinds.size,batches:town.children.length,triangles:Math.round(triangles),byCat})
})
