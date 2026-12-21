import test from 'node:test'
import assert from 'node:assert/strict'
import {walkingMap,stroll,WALK_UNITS_PER_ENERGY} from '../src/walk.mjs'
import {clayKit} from '../clay/kit.mjs'
import {model} from '../maps/suzhou/model.mjs'
import {city,homes,riverX,riverZ} from '../maps/suzhou/city.mjs'
import {journey} from '../src/journey.mjs'
import {play,depart} from '../src/travel.mjs'
import {choose,preview,encode,restore,wake,walked} from '../src/life.mjs'

const map=walkingMap(model())
const near=(v,w)=>assert(Math.abs(v-w)<1e-7,`${v} ≠ ${w}`)
function verify(points){
  for(let i=1;i<points.length;i++)assert(map.clear(points[i-1],points[i]),'路径经过障碍 '+JSON.stringify(points))
}
test('G1 街上自由点地，不把目的地吸到预设地点，改道不回弹',()=>{
  const zq=city.streets.guanqian,from=[city.sites.shop.x,zq],to=[city.sites.shop.x+2.17,zq+.25]
  assert.deepEqual(map.path(from,to),[from,to])
  const queue=[],positions=[]
  const trip=stroll([from,to],90)
  const stop=play(trip,p=>positions.push(p),()=>assert.fail('旧路线抵达'),f=>queue.push(f))
  queue.shift()(0);queue.shift()(trip.duration/2);stop();queue.shift()(trip.duration)
  assert.equal(positions.length,2)
  const pivot=positions.at(-1)
  const path=map.path([pivot.x,pivot.z],[city.sites.shop.x-2,zq])
  near(journey(path).sample(0).x,pivot.x)
  assert.deepEqual(path.at(-1),[city.sites.shop.x-2,zq])
})
test('G2 建筑与河水不能直穿，过河必须走桥，三处住址到行动点及跨城枢纽可达',()=>{
  const S=city.streets,W=city.water,start=[city.sites.shop.x,S.guanqian]
  for(const p of [
    [city.sites.shop.x,-29],[riverX('pingjiang',-12),-12],[riverX('moat',-30),-30],
    [180,26],[192,144],[-154,162],[-18.6,24.4],[8,-74],[-18,riverZ('ganjiang',-18)]
  ]){
    assert(!map.allowed(p),`点应不可站立: ${p}`)
    const points=map.path(start,p)
    verify(points)
    assert.notDeepEqual(points.at(-1),p)
  }
  assert.throws(()=>verify([start,[city.sites.studio.x,-30]]),/路径经过障碍/)
  assert.throws(()=>verify([start,[city.sites.shop.x,-32]]),/路径经过障碍/)
  // 跨城主桥连通：乐桥至苏州站、狮山、湖东诚品、城南均畅通
  assert(map.allowed([S.renmin,W.ganjiang[0]])&&map.allowed([S.lindun,W.ganjiang[0]]),'干将河桥面不可走')
  for(const [a,b] of [[[S.renmin,S.ganjiang],[S.renmin,-118]],[[S.renmin,S.ganjiang],[S.shishan,S.ganjiang]],[[S.renmin,S.ganjiang],[S.xinghu,54]],[[S.renmin,S.ganjiang],[S.renmin,104]]]){
    const p=map.path(a,b)
    verify(p)
    assert.deepEqual(p.at(-1),b)
  }
  const snapped=map.snap([riverX('pingjiang',-12),-12])
  assert(map.allowed(snapped),'snap 未将落水点纠正回可行地面')
  assert.deepEqual(map.snap(start),start)
  for(const home of Object.values(homes))for(const site of Object.values(city.sites)){
    const path=map.path([home.x,home.z],[site.x,site.z])
    verify(path)
    assert.deepEqual(path.at(-1),[site.x,site.z])
  }
  const crossing=map.path(start,[city.sites.gate.x,city.sites.gate.z])
  console.log('观前到湖西',crossing)
  const route=journey(crossing)
  for(let i=0;i<=3000;i++){
    const {x,z}=route.sample(i/3000)
    if(Math.abs(x-riverX('pingjiang',z))<1.4&&z<W.ganjiang[0]&&z>W.northMoat[0])assert(city.lanes.some(l=>Math.abs(z-l.z)<.95))
    if(Math.abs(x-riverX('moat',z))<1.9&&z>W.northMoat[0]&&z<W.southMoat[0])assert(Math.abs(z-S.ganjiang)<1.6||Math.abs(z-S.xiandai)<1.6||Math.abs(z-S.shiquan)<1.6)
  }
})
test('G3 散步后生活行动从脚下出发，取消不动账，兼容旧档和过夜',()=>{
  const old=encode(wake())
  assert.equal('walks' in JSON.parse(old),false)
  const s=walked(restore(old),{x:city.sites.shop.x+2,z:city.streets.guanqian,distance:18})
  const before=encode(s),proposal=preview(s,'studio')
  assert.equal(before,encode(s))
  const {trip,next}=depart(s,proposal,null,map.path([s.walk.x,s.walk.z],[city.sites.studio.x,city.sites.studio.z]))
  assert.equal(trip.sample(0).x,city.sites.shop.x+2)
  assert.equal(next.energy,90-18/WALK_UNITS_PER_ENERGY-21)
  assert.equal(next.walk,undefined)
  assert.deepEqual(restore(encode(next)),next)
  const home=choose(next,preview(next,'home'))
  assert.equal(restore(encode(home)).energy,100)
  assert.throws(()=>restore(JSON.stringify({...JSON.parse(before),walks:[{x:5,z:0,spent:-5}]})))
})
test('G4 按新尺度路程扣精力，改道刷新不多扣，精力用完就停',()=>{
  const s=wake()
  const trip=stroll([[0,0],[12,0],[12,24]],s.energy)
  const halfway=walked(s,trip.sample(.5))
  assert.equal(halfway.energy,87)
  const next=walked(halfway,{x:12,z:15,distance:9})
  assert.deepEqual(restore(encode(next)),next)
  assert.equal(next.energy,85.5)
  assert.equal(next.at,s.at)
  assert.equal(next.cash,s.cash)
  assert.deepEqual(next.log,[])
  const limited=stroll([[0,0],[12,0],[12,24]],2.5)
  assert.deepEqual(limited.points.at(-1),[12,3])
  const tired=walked({...s,energy:2.5},limited.sample(1))
  assert.equal(tired.energy,0)
  assert.equal(walked(tired,trip.sample(1)),tired)
  assert.equal(preview(tired,'home').why,'')
  assert.equal(preview(tired,'wall').why,'')
})

test('SZ-02.B3 千栋级 200x140 大边界 A* 寻路耗时可控、绕障与过桥准确并拒绝越界',()=>{
  const bigCity={
    streets:{renmin:-58,lindun:-24,pingjiang:1.5,donghuan:34,guanqian:0,ganjiang:32},
    water:{pingjiang:[-2,3.2],moat:[20,4.6],ganjiang:[36,2.4],lakeWest:94},
    lanes:[{name:'悬桥巷',bridge:'众安桥',z:-20},{name:'大儒巷',bridge:'积庆桥',z:0},{name:'钮家巷',bridge:'寿安桥',z:20}]
  }
  const kit=clayKit()
  let buildings=0
  const streetX=[-58,-24,-2,1.5,20,34],streetZ=[-20,0,20,32,36]
  const clearAxis=(v,list,pad)=>list.every(a=>Math.abs(v-a)>pad)
  // 在 200x140 规划范围内布置 1,300+ 栋实体建筑体量，留出主干道、三巷与备弄。
  for(let x=-84;x<=88;x+=3.2){
    if(!clearAxis(x,streetX,3.6))continue
    for(let z=-56;z<=52;z+=3.2){
      if(!clearAxis(z,streetZ,2.6))continue
      kit.box('#fff1d3',x,1.2,z,2.1,2.4,2.0,.1)
      buildings++
    }
  }
  // 封闭天井反例：四面围墙包围空心院落，验证点击孤立天井时迅速停在街侧而不全图空搜。
  for(const [cx,cz,w,d] of [[-41,-9.6,5.2,.6],[-41,-4.4,5.2,.6],[-43.3,-7,.6,5.2],[-38.7,-7,.6,5.2]]){
    kit.box('#a08973',cx,1,cz,w,2,d,.08)
  }
  const bigTown=kit.finish('suzhou-200x140')
  const bounds={left:-90,right:110,top:-70,bottom:70,city:bigCity}
  const tInit=performance.now()
  const big=walkingMap(bigTown,bounds)
  const initMs=performance.now()-tInit
  assert(buildings>=1000,`建筑量不足千栋: ${buildings}`)
  assert.deepEqual(big.bounds,{left:-90,right:110,top:-70,bottom:70,scale:4,cols:801,rows:561})

  const checkClear=pts=>{
    for(let i=1;i<pts.length;i++)assert(big.clear(pts[i-1],pts[i]),'大地图路径经过障碍 '+JSON.stringify(pts))
  }
  const tCross=performance.now()
  const cross=big.path([-58,0],[82,32])
  const crossMs=performance.now()-tCross
  const crossExp=big.stats.lastExpanded
  checkClear(cross)
  assert.deepEqual(cross.at(-1),[82,32])
  const crossRoute=journey(cross)
  for(let i=0;i<=2500;i++){
    const {x,z}=crossRoute.sample(i/2500)
    if(Math.abs(x+2)<1.4&&z<36)assert(bigCity.lanes.some(l=>Math.abs(z-l.z)<.75),'未走平江三桥过河')
    if(Math.abs(x-20)<2.1)assert(Math.abs(z-32)<1.5,'未走相门桥过护城河')
  }
  assert(crossExp<big.stats.cells*.15,`A* 扩展节点过多: ${crossExp}/${big.stats.cells}`)
  assert(crossMs<180,`千栋大地图跨城寻路过慢: ${crossMs}ms`)

  const tAlley=performance.now()
  const alley=big.path([-58,-20],[-24,20])
  const alleyMs=performance.now()-tAlley
  assert(!big.clear([-58,-20],[-24,20]),'跨街坊不应直穿建筑')
  checkClear(alley)
  assert.deepEqual(alley.at(-1),[-24,20])
  assert(alleyMs<120,`街坊绕障寻路过慢: ${alleyMs}ms`)

  const tYard=performance.now()
  const yard=big.path([-58,0],[-41,-7])
  const yardMs=performance.now()-tYard
  checkClear(yard)
  assert.notDeepEqual(yard.at(-1),[-41,-7],'不应穿墙进入封闭天井')
  assert(yardMs<120,`孤立天井落点寻路过慢: ${yardMs}ms`)

  // 越界反例：四向越界点均不可站立、不可直连，寻路必须落回边界内最近可达空地。
  for(const oob of [[-110,0],[125,10],[0,-85],[0,85]]){
    assert.equal(big.allowed(oob),false)
    assert.equal(big.clear([-58,0],oob),false)
    const pts=big.path([-58,0],oob)
    checkClear(pts)
    const [ex,ez]=pts.at(-1)
    assert.notDeepEqual([ex,ez],oob)
    assert(ex>=bounds.left&&ex<=bounds.right&&ez>=bounds.top&&ez<=bounds.bottom,'终点越出边界')
  }
  assert.throws(()=>walkingMap(bigTown,{left:10,right:10,top:-10,bottom:10}),RangeError)
  assert.throws(()=>walkingMap(bigTown,{left:-10,right:10,top:10,bottom:-10}),RangeError)
  assert.throws(()=>walkingMap(bigTown,{left:-10,right:10,top:-10,bottom:10,scale:0}),RangeError)
  console.log('千栋级大边界 A* 统计',{buildings,cells:big.stats.cells,initMs:+initMs.toFixed(2),crossMs:+crossMs.toFixed(2),crossExp,alleyMs:+alleyMs.toFixed(2),yardMs:+yardMs.toFixed(2)})
})
