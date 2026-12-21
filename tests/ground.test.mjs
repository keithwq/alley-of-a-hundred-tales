import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {model} from '../maps/suzhou/model.mjs'
import {city} from '../maps/suzhou/city.mjs'
import {clayKit,light,followShadow,recipe} from '../clay/kit.mjs'
import {pavement} from '../src/ground.mjs'
import {walker,stride} from '../src/walker.mjs'
import {placeWalker} from '../src/travel.mjs'

const town=model(),actor={...walker(town),ring:new T.Object3D()}
town.updateMatrixWorld(true)
const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
function measure(p,moving=true,rig=actor){
  placeWalker(rig,p,moving)
  const {hero,ring,silhouette}=rig
  hero.updateMatrixWorld(true)
  silhouette.updateMatrixWorld(true)
  assert.deepEqual(hero.matrixWorld,silhouette.matrixWorld)
  assert.deepEqual([ring.position.x,ring.position.z],[p.x,p.z])
  const beads=hero.getObjectByName('bead')
  const feet=[0,3].map(id=>{
    const matrix=new T.Matrix4()
    beads.getMatrixAt(id,matrix)
    matrix.premultiply(beads.matrixWorld)
    const sole=new T.Vector3(0,-1,0).applyMatrix4(matrix)
    // 直接与整座城市相交，独立于运行时的路面筛选。
    ray.ray.origin.set(sole.x,.3,sole.z)
    const ground=ray.intersectObject(town,true)[0].point.y
    return {ground,gap:sole.y-ground}
  })
  const gaps=feet.map(f=>f.gap)
  assert(Math.abs(Math.min(...gaps))<1e-5,'支撑脚悬空或下陷 '+JSON.stringify({p,feet}))
  if(!moving)assert(Math.max(...gaps)<1e-5)
  return feet
}
test('B2 世界坐标落脚贴合观前街、大儒巷和积庆桥，抵达后双脚贴地',()=>{
  const x0=city.sites.shop.x,z0=city.streets.guanqian,end=city.sites.studio.x-x0,bridgeAt=city.water.pingjiang[0]-x0
  for(const distance of [0,stride/4,3*stride/4,4,14,bridgeAt,end]){
    const p={x:x0+distance,z:z0,yaw:Math.PI/2,distance}
    const feet=measure(p,distance<end)
    console.log('过桥路线',distance,feet)
    if(distance===stride/4)assert(feet[1].gap>.13)
    if(distance===3*stride/4)assert(feet[0].gap>.13)
  }
})
test('B2 转弯、相门桥和桥头高差按两脚分别计算',()=>{
  const gj=city.streets.ganjiang,mx=city.water.moat[0],edge=mx-city.water.moat[1]/2-.9
  for(const [x,z,yaw,distance] of [[city.streets.renmin,-10,-Math.PI/2,4.56],[city.streets.lindun,-8,0,11.4],
    [mx,gj,-Math.PI/2,2],[mx,gj,Math.PI/2,3],[edge,gj,Math.PI/2,0]]){
    const feet=measure({x,z,yaw,distance})
    console.log('转向与相门桥',x,z,feet)
    if(x===edge){
      assert(Math.abs(feet[0].ground-feet[1].ground)>.02)
      assert(feet.every(f=>Math.abs(f.gap)<1e-5))
    }
  }
})
test('B2 旧的固定高度即使局部姿态正确也应被拒绝',()=>{
  const p={x:city.sites.shop.x,z:city.streets.guanqian,yaw:Math.PI/2,distance:0}
  assert.throws(()=>measure(p,true,{...actor,ground:()=>.13}),/支撑脚悬空/)
})

function linearPavement(root){
  const tiles=[],matrix=new T.Matrix4()
  root.updateMatrixWorld(true)
  for(const batch of root.children){
    if(!batch.isInstancedMesh||!batch.name.startsWith('roll_'))continue
    const geometry=batch.geometry
    if(!geometry.boundingBox)geometry.computeBoundingBox()
    for(let i=0;i<batch.count;i++){
      batch.getMatrixAt(i,matrix)
      matrix.premultiply(batch.matrixWorld)
      const box=geometry.boundingBox.clone().applyMatrix4(matrix)
      if(box.max.y<-.001||box.max.y>.15)continue
      const tile=new T.Mesh(geometry,batch.material)
      tile.matrixWorld.copy(matrix)
      tiles.push({tile,min:box.min,max:box.max})
    }
  }
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.32),hits=[]
  return (x,z)=>{
    ray.ray.origin.set(x,.3,z)
    hits.length=0
    for(const {tile,min,max} of tiles)if(x>=min.x&&x<=max.x&&z>=min.z&&z<=max.z)tile.raycast(ray,hits)
    return hits.length?Math.max(...hits.map(hit=>hit.point.y)):0
  }
}

test('SZ-02.B2 空间桶贴地与线性扫描逐点一致，千块铺装下避免线性全扫',()=>{
  const indexed=pavement(town),baseline=linearPavement(town)
  const samples=[]
  for(let x=-28;x<=24;x+=4)for(let z=-16;z<=14;z+=5)samples.push([x,z])
  samples.push([-19,0],[-12,0],[-8.5,-6],[-4,-6],[-4,0],[-4,5.5],[5,10],[7,10],[12,10],[20,6],[-22.56,-7.8])
  for(const [x,z] of samples)assert.equal(indexed(x,z),baseline(x,z),`点 (${x},${z}) 高度不一致`)
  const townAvg=indexed.stats.checks/indexed.stats.queries
  assert(townAvg<indexed.stats.tiles*.35,`现地图仍接近全扫: ${townAvg}/${indexed.stats.tiles}`)

  const kit=clayKit()
  kit.box('#efd5ad',-40,-.36,0,100,.72,140,.12)
  kit.box('#efd5ad',60,-.36,0,100,.72,140,.12)
  for(let gx=-88;gx<108;gx+=4.8)for(let gz=-66;gz<66;gz+=3.3){
    const h=.04+((Math.abs(gx*7+gz*13)%5)*.02)
    kit.box('#bf9d86',gx,h-.057,gz,2.2,.114,2.1,.05)
  }
  const bigTown=kit.finish('big-ground')
  const tBuild=performance.now()
  const bigGround=pavement(bigTown)
  const buildMs=performance.now()-tBuild
  const bigBaseline=linearPavement(bigTown)
  assert(bigGround.stats.tiles>=1600,`铺装数量不足: ${bigGround.stats.tiles}`)
  for(let i=0;i<60;i++){
    const x=-88+(i*3.17)%192,z=-66+(i*7.31)%130
    assert.equal(bigGround(x,z),bigBaseline(x,z),`大图点 (${x},${z}) 高度不一致`)
  }
  const tQuery=performance.now()
  for(let i=0;i<500;i++)bigGround(-88+(i*13.7)%194,-66+(i*9.1)%130)
  const queryMs=performance.now()-tQuery
  const avgChecks=bigGround.stats.checks/bigGround.stats.queries
  console.log('空间桶贴地统计',{tiles:bigGround.stats.tiles,buckets:bigGround.stats.buckets,wide:bigGround.stats.wide,avgChecks:+avgChecks.toFixed(2),buildMs:+buildMs.toFixed(2),query500Ms:+queryMs.toFixed(2)})
  assert(avgChecks<20,`空间桶平均检测过多: ${avgChecks}`)
  assert(queryMs<250,`500 次贴地查询过慢: ${queryMs}ms`)
  assert.throws(()=>pavement(town,0),RangeError)
})

test('SZ-02.B4 平行光阴影视锥跟随镜头中心，保持方向、近景清晰与大地图覆盖',()=>{
  const scene=new T.Scene(),renderer={shadowMap:{}}
  const sun=light(scene,renderer)
  assert(scene.children.includes(sun.target),'sun.target 未加入场景')
  const unitDir=new T.Vector3(...recipe.suzhou.sunPosition).normalize()
  const dirError=()=>sun.position.clone().sub(sun.target.position).normalize().distanceTo(unitDir)

  // 反例：旧版固定在原点的 ±41 视锥无法覆盖大地图东侧 82 处的东方之门。
  assert(Math.abs(82-sun.target.position.x)>sun.shadow.camera.right)

  renderer.shadowMap.needsUpdate=false
  const moved=followShadow(sun,{x:-18,z:-7.8},{width:21,height:14,elevation:39},renderer)
  assert.equal(moved,true)
  assert.equal(renderer.shadowMap.needsUpdate,true)
  assert(Math.hypot(sun.target.position.x+18,sun.target.position.z+7.8)<.1)
  assert(sun.shadow.camera.right<=36,'近景视锥未收紧保持阴影清晰')
  assert(dirError()<1e-6,'光照方向发生偏移')

  renderer.shadowMap.needsUpdate=false
  const skipped=followShadow(sun,{x:-17.6,z:-7.5},{width:21,height:14,elevation:39},renderer)
  assert.equal(skipped,false)
  assert.equal(renderer.shadowMap.needsUpdate,false)

  followShadow(sun,{x:82,z:16},{width:24,height:16,elevation:40},renderer)
  assert(Math.hypot(sun.target.position.x-82,sun.target.position.z-16)<.1)
  assert(Math.abs(82-sun.target.position.x)<sun.shadow.camera.right)
  assert(dirError()<1e-6)

  followShadow(sun,{x:10,z:0},{width:180,height:120,elevation:42},renderer)
  assert(sun.shadow.camera.right>=120&&sun.shadow.camera.far>=250)
  assert(dirError()<1e-6)
  console.log('阴影视锥跟随校验',{target:sun.target.position.toArray().map(n=>+n.toFixed(2)),half:sun.shadow.camera.right,far:+sun.shadow.camera.far.toFixed(1)})
})

test('SZ-02.E3 四座主桥、平江老街、观前商街、背街支巷与全城主桥 3D 鞋底全采样贴地',()=>{
  const S=city.streets,W=city.water
  const samples=[
    ['众安桥',W.pingjiang[0],city.lanes[0].z,Math.PI/2,.125],
    ['积庆桥',W.pingjiang[0],city.lanes[1].z,Math.PI/2,.125],
    ['寿安桥',W.pingjiang[0],city.lanes[2].z,Math.PI/2,.125],
    ['相门桥',W.moat[0],S.ganjiang,Math.PI/2,.145],
    ['金鸡湖大桥',180,S.xiandai,Math.PI/2,.145],
    ['人民北桥',S.renmin,W.northMoat[0],0,.14],
    ['南门桥',S.renmin,W.southMoat[0],0,.14],
    ['人民路干将桥',S.renmin,W.ganjiang[0],0,.135],
    ['临顿路干将桥',S.lindun,W.ganjiang[0],0,.135],
    ['平江老街北',S.pingjiang,-34,0,.045],
    ['平江老街中',S.pingjiang,city.lanes[1].z,0,.045],
    ['观前商街中',city.sites.shop.x,S.guanqian,Math.PI/2,.055],
    ['悬桥巷',11,city.lanes[0].z,Math.PI/2,.048],
    ['大儒巷',11,city.lanes[1].z,Math.PI/2,.048],
    ['钮家巷',11,city.lanes[2].z,Math.PI/2,.048],
    ['乐桥十字',S.renmin,S.ganjiang,0,.08],
    ['广济南路',S.guangji,S.ganjiang,0,.08],
    ['湖西东方之门步道',city.sites.gate.x,city.sites.gate.z,0,.055],
    ['湖西公寓步道',90,38,0,.05],
    ['湖东诚品步道',S.xinghu,54,0,.04]
  ]
  const report=[]
  for(const [name,x,z,yaw,minGround] of samples){
    const feet=measure({x,z,yaw,distance:0},false)
    assert(feet.every(f=>f.ground>=minGround-1e-3),`${name} 地面高度偏低: ${JSON.stringify(feet)}`)
    report.push({name,x,z,ground:+feet[0].ground.toFixed(3),maxGap:+Math.max(...feet.map(f=>Math.abs(f.gap))).toExponential(1)})
  }
  console.log('SZ-02.E3 四桥与街巷贴地采样',report)
})
