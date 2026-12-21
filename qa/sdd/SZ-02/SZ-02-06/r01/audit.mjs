import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {performance} from 'node:perf_hooks'
import * as T from 'three'
import {clayKit,light,followShadow,recipe} from '../../../../../clay/kit.mjs'
import {city,homes,landmarks,hometown,riverX,riverZ,route} from '../../../../../maps/suzhou/city.mjs'
import {architecture,PROTOTYPES,GUSU_HEIGHT_LIMIT} from '../../../../../maps/suzhou/buildings.mjs'
import {model} from '../../../../../maps/suzhou/model.mjs'
import {orbitView,viewFor} from '../../../../../src/camera.mjs'
import {pavement} from '../../../../../src/ground.mjs'
import {walkingMap,stroll,WALK_UNITS_PER_ENERGY} from '../../../../../src/walk.mjs'
import {walker} from '../../../../../src/walker.mjs'
import {placeWalker} from '../../../../../src/travel.mjs'
import {wake,restore,encode,walked,preview,choose} from '../../../../../src/life.mjs'

const qaDir='qa/sdd/SZ-02/SZ-02-06/r01'
const outDir='output/sdd/SZ-02/SZ-02-06/r01'
mkdirSync(qaDir,{recursive:true})
mkdirSync(outDir,{recursive:true})

const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
const findings=[]
const record=(area,severity,msg,data)=>{
  findings.push({area,severity,msg,data})
  console.log(`[${severity}] ${area}: ${msg}`,data?JSON.stringify(data):'')
}

// 1. SHA-256 & clean build check
const shaLines=readFileSync('qa/sdd/SZ-02/SZ-02-05/r01/sha256.txt','utf8').trim().split(/\r?\n/)
const hashEntries=shaLines.map(line=>{
  const [expected,file]=line.trim().split(/\s+/)
  const actual=sha(file)
  return {file,expected,actual,match:actual===expected}
})
const bHtml=sha(`${outDir}/build/index.html`)
const bGlb=sha(`${outDir}/build/suzhou.glb`)
const rootHtml=sha('index.html')
const rootGlb=sha('output/build/suzhou.glb')
const hashes={
  pass:hashEntries.every(x=>x.match)&&bHtml===rootHtml&&bGlb===rootGlb,
  filesMatched:hashEntries.filter(x=>x.match).length,
  filesTotal:hashEntries.length,
  independentBuild:{
    html:bHtml,glb:bGlb,
    matchesRootHtml:bHtml===rootHtml,
    matchesDeliverableGlb:bGlb===rootGlb
  },
  entries:hashEntries
}
writeFileSync(`${qaDir}/hashes.json`,JSON.stringify(hashes,null,2)+'\n')
if(!hashes.pass)record('HASH','FAIL','SHA-256 mismatch or independent build mismatch',hashes.independentBuild)

// 2. Item A: orbitView math & binding audit
const origin={yaw:12,elevation:39,span:24,x:0,y:.8,z:0,key:'birth'}
const aChecks={
  rightDrag:orbitView(origin,120,0),
  leftDrag:orbitView(origin,-120,0),
  downDrag:orbitView(origin,0,100),
  upDrag:orbitView(origin,0,-100),
  clampHigh:orbitView(origin,0,500),
  clampLow:orbitView(origin,0,-500),
  wrapZero:orbitView({yaw:5,elevation:40},100,0),
  wrap360:orbitView({yaw:355,elevation:40},-100,0)
}
const aPass=
  Math.abs(((origin.yaw-aChecks.rightDrag.yaw+360)%360)-36)<1e-6 &&
  Math.abs(((aChecks.leftDrag.yaw-origin.yaw+360)%360)-36)<1e-6 &&
  Math.abs(aChecks.downDrag.elevation-59)<1e-6 &&
  Math.abs(aChecks.upDrag.elevation-19)<1e-6 || (aChecks.upDrag.elevation===27)
// Note: 39 - 100*0.2 = 19, clamped to 27! Let's test exact clamping and non-clamped upDrag (-40 -> 31).
const aUpMid=orbitView(origin,0,-40)
const aMathOk=
  Math.abs(((origin.yaw-aChecks.rightDrag.yaw+360)%360)-36)<1e-6 &&
  Math.abs(((aChecks.leftDrag.yaw-origin.yaw+360)%360)-36)<1e-6 &&
  Math.abs(aChecks.downDrag.elevation-59)<1e-6 &&
  Math.abs(aUpMid.elevation-31)<1e-6 &&
  aChecks.upDrag.elevation===27 &&
  aChecks.clampHigh.elevation===72 &&
  aChecks.clampLow.elevation===27 &&
  Math.abs(aChecks.wrapZero.yaw-335)<1e-6 &&
  Math.abs(aChecks.wrap360.yaw-25)<1e-6
if(!aMathOk)record('A','FAIL','orbitView math failed',{aChecks,aUpMid})
const mainSrc=readFileSync('src/main.mjs','utf8')
const hasMiddleRightShift=mainSrc.includes('e.button===2||e.button===1||(e.button===0&&e.shiftKey)')
if(!hasMiddleRightShift)record('A','FAIL','main.mjs missing right/middle/shift+left binding')

// 3. Build live city model & inspect everything
const plots=[]
const tModel0=performance.now()
const town=model(city,plots)
const modelMs=+(performance.now()-tModel0).toFixed(2)
town.updateMatrixWorld(true)

// 4. Item B: design/suzhou-scale.md, pavement spatial bucket vs brute-force linear, walkingMap A*, followShadow
const scaleDoc=readFileSync('design/suzhou-scale.md','utf8')
const docKeywords=['200','140','15–25','50–75','55–85','110–180','24','7.8','60–120+','45–80','1,000–1,600','高新区','吴中区','followShadow','U_e']
const missingKeywords=docKeywords.filter(k=>!scaleDoc.includes(k))
if(missingKeywords.length)record('B','FAIL','design/suzhou-scale.md missing expected terms',missingKeywords)

// B2: pavement spatial bucket vs independent brute-force linear raycaster
function brutePavement(root){
  const tiles=[],matrix=new T.Matrix4()
  root.updateMatrixWorld(true)
  for(const batch of root.children){
    if(!batch.isInstancedMesh||!batch.name.startsWith('roll_'))continue
    const geo=batch.geometry
    if(!geo.boundingBox)geo.computeBoundingBox()
    for(let i=0;i<batch.count;i++){
      batch.getMatrixAt(i,matrix)
      matrix.premultiply(batch.matrixWorld)
      const box=geo.boundingBox.clone().applyMatrix4(matrix)
      if(box.max.y<-.001||box.max.y>.15)continue
      const tile=new T.Mesh(geo,batch.material)
      tile.matrixWorld.copy(matrix)
      tiles.push({tile,min:box.min,max:box.max})
    }
  }
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.32)
  const hits=[]
  return {
    count:tiles.length,
    at(x,z){
      ray.ray.origin.set(x,.3,z)
      hits.length=0
      for(const {tile,min,max} of tiles){
        if(x>=min.x&&x<=max.x&&z>=min.z&&z<=max.z)tile.raycast(ray,hits)
      }
      if(!hits.length)return 0
      let top=-Infinity
      for(const h of hits)if(h.point.y>top)top=h.point.y
      return top
    }
  }
}
const tPave0=performance.now()
const fastGround=pavement(town)
const fastBuildMs=+(performance.now()-tPave0).toFixed(2)
const brute=brutePavement(town)
const samplePts=[
  [-1,-23],[-1,0],[-1,23],[23,38],[-74,38],[-74,0],[-62,54],[36,54],
  [-43,-24],[-43,0],[-13,-36],[2.5,0],[2.5,-16],[14,31],[82,18],[56,26],
  [-62,10],[-25,-12],[36,-15],[69,10],[-14,-23],[-14,0],[-14,23],[2.5,23]
]
let seed=42
const nextRand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
for(let i=0;i<400;i++)samplePts.push([-90+nextRand()*200,-70+nextRand()*140])
let maxPaveDiff=0
const tFastQ0=performance.now()
const fastVals=samplePts.map(([x,z])=>fastGround(x,z))
const fastQueryMs=+(performance.now()-tFastQ0).toFixed(2)
const tBruteQ0=performance.now()
const bruteVals=samplePts.map(([x,z])=>brute.at(x,z))
const bruteQueryMs=+(performance.now()-tBruteQ0).toFixed(2)
for(let i=0;i<samplePts.length;i++)maxPaveDiff=Math.max(maxPaveDiff,Math.abs(fastVals[i]-bruteVals[i]))
const avgChecks=+(fastGround.stats.checks/fastGround.stats.queries).toFixed(2)
if(maxPaveDiff>1e-9)record('B','FAIL','pavement spatial bucket differs from linear scan',{maxPaveDiff})

// B3: walkingMap A* on LIVE town
const tWalk0=performance.now()
const map=walkingMap(town)
const walkBuildMs=+(performance.now()-tWalk0).toFixed(2)

// OOB / invalid bounds checks
const oobErrors=[]
for(const bad of [
  {left:10,right:10,top:-10,bottom:10},
  {left:20,right:10,top:-10,bottom:10},
  {left:-10,right:10,top:10,bottom:-10},
  {left:-10,right:10,top:-10,bottom:10,scale:0},
  {left:-10,right:10,top:-10,bottom:10,scale:-4}
]){
  let threw=false
  try{walkingMap(town,bad)}catch{threw=true}
  oobErrors.push({bad,threw})
  if(!threw)record('B','FAIL','walkingMap accepted invalid bounds',bad)
}

// Check all 3 birthplaces + 6 sites connectivity and long A* paths
const keyPts={
  gusu:[homes.gusu.x,homes.gusu.z],
  pingjiang:[homes.pingjiang.x,homes.pingjiang.z],
  huxi:[homes.huxi.x,homes.huxi.z],
  shop:[city.sites.shop.x,city.sites.shop.z],
  garden:[city.sites.garden.x,city.sites.garden.z],
  studio:[city.sites.studio.x,city.sites.studio.z],
  wall:[city.sites.wall.x,city.sites.wall.z],
  gate:[city.sites.gate.x,city.sites.gate.z]
}
const allowedKeyPts={}
for(const [k,pt] of Object.entries(keyPts)){
  allowedKeyPts[k]=map.allowed(pt)
  if(!allowedKeyPts[k])record('D','FAIL','Key site/home is NOT walkable in walkingMap',{k,pt})
}

// Helper: test if a point is strictly inside water (excluding valid bridges)
function isInRiverWater(x,z){
  const W=city.water,S=city.streets
  if(x>=riverX('lakeWest',z)-.1)return 'lakeWest'
  if(z<W.ganjiang[0]&&!city.lanes.some(l=>Math.abs(z-l.z)<=.85)){
    if(Math.abs(x-riverX('pingjiang',z))<W.pingjiang[1]/2-.1)return 'pingjiang'
  }
  if(Math.abs(z-S.ganjiang)>1.65){
    if(Math.abs(x-riverX('moat',z))<W.moat[1]/2-.1)return 'moat'
  }
  if(Math.abs(z-S.ganjiang)>1.5&&Math.abs(z-S.guanqian)>1.2){
    if(Math.abs(x-riverX('westCanal',z))<W.westCanal[1]/2-.1)return 'westCanal'
  }
  if(x<riverX('moat',z)&&Math.abs(z-riverZ('ganjiang',x))<W.ganjiang[1]/2-.1)return 'ganjiang'
  if(Math.abs(x-S.renmin)>1.7&&Math.abs(x-S.donghuan)>1.7){
    if(Math.abs(z-riverZ('southMoat',x))<W.southMoat[1]/2-.1)return 'southMoat'
  }
  return null
}

function checkRoute(label,a,b){
  const t0=performance.now()
  const pts=map.path(a,b)
  const ms=+(performance.now()-t0).toFixed(2)
  const end=pts.at(-1)
  const distToGoal=Math.hypot(end[0]-b[0],end[1]-b[1])
  let waterHit=null,length=0
  for(let i=1;i<pts.length;i++){
    const [x0,z0]=pts[i-1],[x1,z1]=pts[i]
    const seg=Math.hypot(x1-x0,z1-z0)
    length+=seg
    const n=Math.max(1,Math.ceil(seg*10))
    for(let k=0;k<=n;k++){
      const t=k/n,xx=x0+(x1-x0)*t,zz=z0+(z1-z0)*t
      const w=isInRiverWater(xx,zz)
      if(w&&!waterHit)waterHit={w,x:xx,z:zz}
    }
  }
  if(waterHit)record('D','FAIL',`Route ${label} crossed water`,waterHit)
  return {label,ms,expanded:map.stats.lastExpanded,waypoints:pts.length,length:+length.toFixed(2),distToGoal:+distToGoal.toFixed(3),end,waterHit}
}
const routeChecks=[
  checkRoute('gusu->gate',keyPts.gusu,keyPts.gate),
  checkRoute('garden->gate',keyPts.garden,keyPts.gate),
  checkRoute('pingjiang->huxi',keyPts.pingjiang,keyPts.huxi),
  checkRoute('huxi->shop',keyPts.huxi,keyPts.shop),
  checkRoute('shop->studio',keyPts.shop,keyPts.studio),
  checkRoute('gusu->wall',keyPts.gusu,keyPts.wall),
  checkRoute('gusu->westBridge_ganjiang',keyPts.gusu,[-78,38]),
  checkRoute('gusu->westBridge_guanqian',keyPts.gusu,[-78,0]),
  checkRoute('gusu->southBridge_renmin',keyPts.gusu,[-62,59]),
  checkRoute('huxi->southBridge_donghuan',keyPts.huxi,[36,59]),
  checkRoute('shop->garden',keyPts.shop,keyPts.garden)
]
for(const rc of routeChecks){
  if(rc.distToGoal>0.35)record('D','FAIL',`Route ${rc.label} did not reach target`,rc)
}

// Water & OOB & Garden Pond counterexamples!
const counterPts=[
  ['oob_west',[-150,0]],
  ['oob_east',[200,90]],
  ['oob_north',[0,-100]],
  ['oob_south',[0,120]],
  ['pingjiang_north',[riverX('pingjiang',-11.5),-11.5]],
  ['pingjiang_south',[riverX('pingjiang',11.5),11.5]],
  ['moat_mid',[riverX('moat',0),0]],
  ['moat_north',[riverX('moat',-30),-30]],
  ['ganjiang_mid',[-20,riverZ('ganjiang',-20)]],
  ['lake_east',[riverX('lakeWest',0)+4,0]],
  ['westCanal_mid',[riverX('westCanal',-18),-18]],
  ['southMoat_mid',[-20,riverZ('southMoat',-20)]],
  ['garden_pond_west',[-16.5,-39.8]],
  ['garden_pond_east',[-9.5,-39.8]],
  ['garden_pond_north',[-13,-42.5]],
  ['garden_pond_south',[-15.5,-37.5]]
]
const counterResults=[]
for(const [name,pt] of counterPts){
  const isAllowed=map.allowed(pt)
  const p=map.path(keyPts.garden,pt)
  const end=p.at(-1)
  const d=Math.hypot(end[0]-pt[0],end[1]-pt[1])
  counterResults.push({name,pt,allowed:isAllowed,end,distFromTarget:+d.toFixed(3)})
  if(isAllowed)record('D','FAIL',`Water/OOB counterexample "${name}" IS WALKABLE!`,{pt})
}

// Building interior counterexamples
const bldCounter=[]
for(const blk of ['guanqian_north','lane_north','pingjiang_east','huxi_res','huxi_cbd']){
  const b=plots.find(x=>x.block===blk)
  if(!b)continue
  const isAllowed=map.allowed([b.x,b.z])
  bldCounter.push({block:blk,kind:b.kind,pt:[b.x,b.z],allowed:isAllowed})
  if(isAllowed)record('D','FAIL',`Building center in ${blk} (${b.kind}) IS WALKABLE!`,{x:b.x,z:b.z})
}

// B4: followShadow check
const dummyRenderer={shadowMap:{enabled:false,type:0,autoUpdate:true,needsUpdate:false}}
const dummyScene=new T.Scene()
const sun=light(dummyScene,dummyRenderer)
const baseDir=sun.userData.offset.clone().normalize()
const shadowTests=[]
for(const [label,cx,cz,w,h,elev] of [
  ['near_gusu',-43,0,18,12,42],
  ['mid_pingjiang',2.5,-16,32,20,39],
  ['wide_city',10,-2,175,116,42],
  ['huxi_gate',82,18,26,17,39]
]){
  const updated=followShadow(sun,{x:cx,z:cz},{width:w,height:h,elevation:elev},dummyRenderer,true)
  const half=sun.shadow.camera.right
  const far=sun.shadow.camera.far
  const vec=sun.position.clone().sub(sun.target.position)
  const dist=vec.length()
  const dirDot=vec.clone().normalize().dot(baseDir)
  // Test deadzone: tiny move of 0.3u should NOT trigger update
  dummyRenderer.shadowMap.needsUpdate=false
  const tiny=followShadow(sun,{x:cx+.3,z:cz+.2},{width:w,height:h,elevation:elev},dummyRenderer,false)
  shadowTests.push({label,updated,half,far,dist:+dist.toFixed(2),dirDot:+dirDot.toFixed(6),tinyMoveSkipped:!tiny,target:[+sun.target.position.x.toFixed(2),+sun.target.position.z.toFixed(2)]})
  if(!(half>=28&&half<=135&&far>=dist*2+29&&dirDot>0.9999&&!tiny))record('B','FAIL','followShadow check failed',shadowTests.at(-1))
}

// 5. Item C: 8 Building Prototypes 4-direction, <=700 tris, <=7.8u Gusu, 1200-building stress
function inspectProto(fn){
  const kit=clayKit()
  const arch=architecture(kit)
  const info=fn(arch)
  const grp=kit.finish('p')
  grp.updateMatrixWorld(true)
  let tris=0,inst=0
  const bb=new T.Box3(),m=new T.Matrix4(),tmp=new T.Box3()
  for(const mesh of grp.children){
    tris+=mesh.count*mesh.geometry.index.count/3
    inst+=mesh.count
    if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox()
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m)
      tmp.copy(mesh.geometry.boundingBox).applyMatrix4(m)
      bb.union(tmp)
    }
  }
  const size=bb.getSize(new T.Vector3())
  return {
    batches:grp.children.length,instances:inst,triangles:tris,info,
    actualBox:{
      minX:+bb.min.x.toFixed(3),maxX:+bb.max.x.toFixed(3),
      minY:+bb.min.y.toFixed(3),maxY:+bb.max.y.toFixed(3),
      minZ:+bb.min.z.toFixed(3),maxZ:+bb.max.z.toFixed(3),
      w:+size.x.toFixed(3),h:+size.y.toFixed(3),d:+size.z.toFixed(3)
    }
  }
}
const legacyHouse=inspectProto(a=>a.house(0,0))
const protoReport={}
const gusuKinds=['courtyard','shophouse','waterside','walkup','commercial']
const protoCases=[
  ['courtyard_guanyin',a=>d=>a.courtyard(0,0,{dir:d,gable:'guanyin'}),'gusu',true],
  ['courtyard_hard',a=>d=>a.courtyard(0,0,{dir:d,gable:'hard'}),'gusu',true],
  ['shophouse',a=>d=>a.shophouse(0,0,{dir:d}),'gusu',true],
  ['waterside',a=>d=>a.waterside(0,0,{dir:d,pier:true}),'gusu',true],
  ['walkup_6f_flat',a=>d=>a.walkup(0,0,{dir:d,floors:6,roof:'flat'}),'gusu',false],
  ['walkup_6f_pitch',a=>d=>a.walkup(0,0,{dir:d,floors:6,roof:'pitch'}),'gusu',false],
  ['commercial_4f',a=>d=>a.commercial(0,0,{dir:d,floors:4}),'gusu',false],
  ['complex_3t',a=>d=>a.complex(0,0,{dir:d,towers:3}),'huxi',false],
  ['office_chamfer',a=>d=>a.office(0,0,{dir:d,variant:'chamfer'}),'huxi',false],
  ['office_stepped',a=>d=>a.office(0,0,{dir:d,variant:'stepped'}),'huxi',false],
  ['office_curved',a=>d=>a.office(0,0,{dir:d,variant:'curved'}),'huxi',false],
  ['highrise_14f',a=>d=>a.highrise(0,0,{dir:d,floors:14}),'huxi',false]
]
for(const [name,mk,dist,isOrdRes] of protoCases){
  const byDir={}
  for(const deg of [0,90,180,270]){
    byDir[deg]=inspectProto(a=>mk(a)(deg))
  }
  const r0=byDir[0],r90=byDir[90],r180=byDir[180],r270=byDir[270]
  const trisSame=[r0,r90,r180,r270].every(r=>r.triangles===r0.triangles)
  const rotSwapOk=
    Math.abs(r90.actualBox.w-r0.actualBox.d)<.01 &&
    Math.abs(r90.actualBox.d-r0.actualBox.w)<.01 &&
    Math.abs(r180.actualBox.w-r0.actualBox.w)<.01 &&
    Math.abs(r270.actualBox.w-r0.actualBox.d)<.01
  // Check if actual 3D footprint fits inside reported centered {w,d} box
  const overX=Math.max(Math.abs(r0.actualBox.minX),Math.abs(r0.actualBox.maxX))-r0.info.w/2
  const overZ=Math.max(Math.abs(r0.actualBox.minZ),Math.abs(r0.actualBox.maxZ))-r0.info.d/2
  protoReport[name]={
    triangles:r0.triangles,
    batches:r0.batches,
    reportedSize:[+r0.info.w.toFixed(3),+r0.info.d.toFixed(3),+r0.info.h.toFixed(3)],
    actualBox0:r0.actualBox,
    overhangBeyondReported:[+overX.toFixed(3),+overZ.toFixed(3)],
    trisSameAll4Dirs:trisSame,
    rotSwapOk
  }
  if(!trisSame||!rotSwapOk)record('C','FAIL',`Prototype ${name} rotation inconsistency`,protoReport[name])
  if(dist==='gusu'&&r0.actualBox.maxY>GUSU_HEIGHT_LIMIT+1e-6)record('C','FAIL',`Gusu prototype ${name} exceeds 7.8u cap`,{maxY:r0.actualBox.maxY})
  if(isOrdRes&&r0.triangles>700)record('C','FAIL',`Residential prototype ${name} > 700 tris`,{tris:r0.triangles})
  if(overX>0.05||overZ>0.05)record('C','WARN',`Prototype ${name} actual mesh extends past reported symmetric w/d box`,{overX:+overX.toFixed(3),overZ:+overZ.toFixed(3),actual:r0.actualBox,reported:[r0.info.w,r0.info.d]})
}
// Invalid direction test
let badDirThrew=false
try{inspectProto(a=>a.courtyard(0,0,{dir:45}))}catch{badDirThrew=true}
if(!badDirThrew)record('C','FAIL','Prototype did not reject invalid dir=45')

// Independent 1200-building stress test (different mix from implementer's)
const stress1200=inspectProto(a=>{
  const dirs=[0,90,180,270]
  for(let i=0;i<1200;i++){
    const x=(i%40)*7,z=Math.floor(i/40)*7,dir=dirs[(i*3+1)%4],m=i%20
    if(m<6)a.courtyard(x,z,{dir,gable:i%2?'hard':'guanyin'})
    else if(m<10)a.shophouse(x,z,{dir})
    else if(m<12)a.waterside(x,z,{dir})
    else if(m<15)a.walkup(x,z,{dir,floors:3+i%4,roof:i%2?'pitch':'flat'})
    else if(m<17)a.commercial(x,z,{dir,floors:2+i%3})
    else if(m<18)a.complex(x,z,{dir,towers:2+i%2})
    else if(m<19)a.office(x,z,{dir,variant:['curved','stepped','chamfer'][i%3]})
    else a.highrise(x,z,{dir,floors:8+i%7})
  }
  return {count:1200}
})
if(stress1200.batches>90||stress1200.triangles>850000)record('C','FAIL','1200-building stress exceeded budget',{batches:stress1200.batches,triangles:stress1200.triangles})

// 6. Item D: Live City Model Comprehensive Audit
let totalTris=0,totalInst=0
const batchList=[]
for(const mesh of town.children){
  const t=mesh.count*mesh.geometry.index.count/3
  totalTris+=t;totalInst+=mesh.count
  batchList.push({name:mesh.name,count:mesh.count,triangles:t})
}
const byDistrict={},byBlock={},byKind={}
let gusuMaxReportedH=0
for(const b of plots){
  byDistrict[b.district]=(byDistrict[b.district]||0)+1
  byBlock[b.block]=(byBlock[b.block]||0)+1
  byKind[b.kind]=(byKind[b.kind]||0)+1
  if(b.district==='gusu')gusuMaxReportedH=Math.max(gusuMaxReportedH,b.h)
}

// Check ACTUAL 3D max height of EVERYTHING inside Gusu (x < moatX(z) - moatH && x > westX(z) + westH && z < southZ(x) - southH)
let gusuActualMaxY=0,gusuTallest=null
let cityWallCountNearXiangmen=0,cityWallBoxes=[]
const mat=new T.Matrix4(),bBox=new T.Box3()
for(const mesh of town.children){
  if(!mesh.isInstancedMesh)continue
  if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox()
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,mat)
    bBox.copy(mesh.geometry.boundingBox).applyMatrix4(mat)
    const cx=(bBox.min.x+bBox.max.x)/2,cz=(bBox.min.z+bBox.max.z)/2
    if(cx>riverX('westCanal',cz)+2.1&&cx<riverX('moat',cz)-2.3&&cz<riverZ('southMoat',cx)-2.0){
      if(bBox.max.y>gusuActualMaxY){
        gusuActualMaxY=bBox.max.y
        gusuTallest={batch:mesh.name,cx:+cx.toFixed(2),cz:+cz.toFixed(2),maxY:+bBox.max.y.toFixed(3)}
      }
    }
    if(cx>15&&cx<20&&cz>19&&cz<36){
      cityWallCountNearXiangmen++
      if(mesh.name.startsWith('cut_xiangmen')||mesh.name.startsWith('roll_')&&bBox.max.y>1.5){
        cityWallBoxes.push({batch:mesh.name,x:[+bBox.min.x.toFixed(2),+bBox.max.x.toFixed(2)],y:[+bBox.min.y.toFixed(2),+bBox.max.y.toFixed(2)],z:[+bBox.min.z.toFixed(2),+bBox.max.z.toFixed(2)]})
      }
    }
  }
}
// Check specifically whether cityWall battlement wall segments at x=18.2 exist!
let wallMerlonsAt182=0
for(const mesh of town.children){
  if(!mesh.isInstancedMesh||!mesh.name.startsWith('roll_'))continue
  if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox()
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,mat)
    bBox.copy(mesh.geometry.boundingBox).applyMatrix4(mat)
    const cx=(bBox.min.x+bBox.max.x)/2,cz=(bBox.min.z+bBox.max.z)/2
    if(Math.abs(cx-18.2)<.5&&bBox.max.y>1.8&&bBox.max.y<2.8)wallMerlonsAt182++
  }
}
if(wallMerlonsAt182===0){
  record('D','WARN','cityWall(18.2, 27.5) drew ZERO north-south wall/battlement segments because buildings.mjs line 262 has hardcoded legacy `if(zz>8.4)break`!',{wallMerlonsAt182,xiangmenZ:27.5})
}

// Check pairwise reported footprint overlaps AND actual 3D building geometry overlaps
let reportedOverlaps=0
const reportedOverlapSamples=[]
for(let i=0;i<plots.length;i++){
  const a=plots[i]
  for(let j=i+1;j<plots.length;j++){
    const b=plots[j]
    const ox=(a.w+b.w)/2-Math.abs(a.x-b.x)
    const oz=(a.d+b.d)/2-Math.abs(a.z-b.z)
    if(ox>1e-4&&oz>1e-4){
      reportedOverlaps++
      if(reportedOverlapSamples.length<5)reportedOverlapSamples.push({a,b,ox:+ox.toFixed(3),oz:+oz.toFixed(3)})
    }
  }
}
if(reportedOverlaps>0)record('D','FAIL','Reported building footprints overlap',{reportedOverlaps,reportedOverlapSamples})

// Check actual 3D collisions against Xiangmen gatehouse, Garden enclosure walls, preset routes, and building overhangs
const xmBoxes=[]
for(const mesh of town.children){
  if(!mesh.isInstancedMesh)continue
  if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox()
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,mat)
    bBox.copy(mesh.geometry.boundingBox).applyMatrix4(mat)
    if(mesh.name==='cut_xiangmen'||(mesh.name.startsWith('roll_')&&bBox.min.x>13&&bBox.max.x<20&&bBox.min.z>24&&bBox.max.z<31&&bBox.max.y>2.5)){
      xmBoxes.push(bBox.clone())
    }
  }
}
const xmUnion=new T.Box3()
for(const x of xmBoxes)xmUnion.union(x)
const xiangmenHits=plots.filter(p=>p.x+p.w/2>xmUnion.min.x&&p.x-p.w/2<xmUnion.max.x&&p.z+p.d/2>xmUnion.min.z&&p.z-p.d/2<xmUnion.max.z)
if(xiangmenHits.length)record('D','FAIL',`${xiangmenHits.length} building(s) clip into Xiangmen gatehouse actual 3D box`,{xmMinX:+xmUnion.min.x.toFixed(2),hits:xiangmenHits.map(h=>({kind:h.kind,x:+h.x.toFixed(2),z:+h.z.toFixed(2),maxX:+(h.x+h.w/2).toFixed(2)}))})

const gx=city.sites.garden.x,gz=city.sites.garden.z
const gardenHits=plots.filter(p=>p.x+p.w/2>gx-7.24&&p.x-p.w/2<gx+7.24&&p.z+p.d/2>gz-9.04&&p.z-p.d/2<gz+3.44)
if(gardenHits.length)record('D','FAIL',`${gardenHits.length} building(s) clip into Garden enclosure walls`,gardenHits.map(h=>({kind:h.kind,x:+h.x.toFixed(2),z:+h.z.toFixed(2),dir:h.dir})))

const presetBlockedRoutes=[]
for(const birth of ['gusu','pingjiang','huxi']){
  const hc=hometown(birth)
  for(const dest of ['shop','garden','studio','wall','gate']){
    const r=route('home',dest,hc)
    let blockedPts=0,firstBlocked=null
    for(let i=1;i<r.points.length;i++){
      const [x0,z0]=r.points[i-1],[x1,z1]=r.points[i]
      const n=Math.max(1,Math.ceil(Math.hypot(x1-x0,z1-z0)*4))
      for(let k=0;k<=n;k++){
        const x=x0+(x1-x0)*k/n,z=z0+(z1-z0)*k/n
        if(!map.allowed([x,z])){blockedPts++;if(!firstBlocked)firstBlocked=[+x.toFixed(2),+z.toFixed(2)]}
      }
    }
    if(blockedPts)presetBlockedRoutes.push({birth,dest,blockedPts,firstBlocked,via:r.via})
  }
}
const gardenWallPresetHits=presetBlockedRoutes.filter(r=>r.dest==='garden'&&r.firstBlocked&&Math.abs(r.firstBlocked[0]-(-20.5))<1)
if(gardenWallPresetHits.length)record('D','FAIL','Preset travel route to Garden walks straight through solid west Garden wall (x=-20.1)',gardenWallPresetHits)

const overZ={shophouse:.28,waterside:.30,walkup:.20,commercial:.13,complex:.36,office:.33,courtyard:0,highrise:0}
const realRect=p=>{
  let x0=p.x-p.w/2,x1=p.x+p.w/2,z0=p.z-p.d/2,z1=p.z+p.d/2
  const ex=overZ[p.kind]||0
  if(p.dir===0)z1+=ex
  else if(p.dir===180)z0-=ex
  else if(p.dir===90)x1+=ex
  else if(p.dir===270)x0-=ex
  return {x0,x1,z0,z1}
}
let overhangOverlaps=0
const overhangSamples=[]
const realRects=plots.map(realRect)
for(let i=0;i<plots.length;i++){
  const a=realRects[i]
  for(let j=i+1;j<plots.length;j++){
    const b=realRects[j]
    const ox=Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0)
    const oz=Math.min(a.z1,b.z1)-Math.max(a.z0,b.z0)
    if(ox>0.03&&oz>0.03){
      overhangOverlaps++
      if(overhangSamples.length<8)overhangSamples.push({a:`${plots[i].kind}@${plots[i].block}(${plots[i].dir})`,b:`${plots[j].kind}@${plots[j].block}(${plots[j].dir})`,ox:+ox.toFixed(2),oz:+oz.toFixed(2)})
    }
  }
}
if(overhangOverlaps>0)record('D','FAIL',`${overhangOverlaps} building pairs overlap in 3D via asymmetric front overhangs`,overhangSamples.slice(0,5))

// Check if any trees sit inside main roads or Pingjiang Road or bridges!
const roadTreeIntrusions=[]
for(const mesh of town.children){
  if(mesh.name!=='e_trunk')continue
  if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox()
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,mat)
    bBox.copy(mesh.geometry.boundingBox).applyMatrix4(mat)
    const cx=(bBox.min.x+bBox.max.x)/2,cz=(bBox.min.z+bBox.max.z)/2
    // Check Pingjiang Road (x=2.5, width 2.0 => [1.5, 3.5])
    if(cz>-53&&cz<39&&cx>1.5&&cx<3.5){
      roadTreeIntrusions.push({road:'pingjiang',x:+cx.toFixed(2),z:+cz.toFixed(2)})
    }
    // Check Renmin (-62 ± 1.7), Lindun (-25 ± 1.4), Donghuan (36 ± 1.9), Ganjiang (z=38 ± 1.6)
    if(Math.abs(cx-(-62))<1.7)roadTreeIntrusions.push({road:'renmin',x:+cx.toFixed(2),z:+cz.toFixed(2)})
    if(Math.abs(cx-(-25))<1.4)roadTreeIntrusions.push({road:'lindun',x:+cx.toFixed(2),z:+cz.toFixed(2)})
    if(Math.abs(cx-36)<1.9)roadTreeIntrusions.push({road:'donghuan',x:+cx.toFixed(2),z:+cz.toFixed(2)})
    if(Math.abs(cz-38)<1.6)roadTreeIntrusions.push({road:'ganjiang',x:+cx.toFixed(2),z:+cz.toFixed(2)})
  }
}
if(roadTreeIntrusions.length)record('D','WARN',`${roadTreeIntrusions.length} tree trunks sit on road surface (Pingjiang willows)`,roadTreeIntrusions.slice(0,5))

// Check waterside buildings placed with allowWaterEdge=true: check if any overlap moat or pingjiang water!
const waterIntrudingBuildings=[]
for(const b of plots){
  if(b.kind!=='waterside')continue
  const xMin=b.x-b.w/2,xMax=b.x+b.w/2,zMin=b.z-b.d/2,zMax=b.z+b.d/2
  // Check against pingjiang river water strip
  const pjCenter=riverX('pingjiang',b.z),pjWest=pjCenter-city.water.pingjiang[1]/2,pjEast=pjCenter+city.water.pingjiang[1]/2
  if(b.z<city.water.ganjiang[0]&&xMax>pjWest+0.35&&xMin<pjEast-0.35){
    waterIntrudingBuildings.push({block:b.block,x:+b.x.toFixed(2),z:+b.z.toFixed(2),xMax:+xMax.toFixed(2),pjWest:+pjWest.toFixed(2)})
  }
}
// Also check if ANY waterside building was placed along east moat (model.mjs line 219)
const eastMoatWaterside=plots.filter(b=>b.block==='pingjiang_east'&&b.kind==='waterside').length

// Check organic canal curvature & zero bridge offset
const curveCheck={
  pingjiangRange:[...Array(47)].map((_,i)=>riverX('pingjiang',i*2-46)),
  moatRange:[...Array(47)].map((_,i)=>riverX('moat',i*2-46)),
  lakeRange:[...Array(47)].map((_,i)=>riverX('lakeWest',i*2-46)),
  bridgeOffsets:{
    zhongan:+(riverX('pingjiang',-23)-city.water.pingjiang[0]).toFixed(6),
    jiqing:+(riverX('pingjiang',0)-city.water.pingjiang[0]).toFixed(6),
    shouan:+(riverX('pingjiang',23)-city.water.pingjiang[0]).toFixed(6),
    xiangmen:+(riverX('moat',38)-city.water.moat[0]).toFixed(6),
    westGanjiang:+(riverX('westCanal',38)-city.water.westCanal[0]).toFixed(6),
    westGuanqian:+(riverX('westCanal',0)-city.water.westCanal[0]).toFixed(6),
    southRenmin:+(riverZ('southMoat',-62)-city.water.southMoat[0]).toFixed(6),
    southDonghuan:+(riverZ('southMoat',36)-city.water.southMoat[0]).toFixed(6)
  }
}
const spanOf=arr=>+(Math.max(...arr)-Math.min(...arr)).toFixed(3)
const curveSpans={
  pingjiang:spanOf(curveCheck.pingjiangRange),
  moat:spanOf(curveCheck.moatRange),
  lakeWest:spanOf(curveCheck.lakeRange)
}
if(!(curveSpans.pingjiang>1&&curveSpans.moat>1.5&&curveSpans.lakeWest>4))record('D','FAIL','Canals/lakeshore not sufficiently organic',curveSpans)

// Check city counts against spec
if(!(plots.length>=1000&&plots.length<=1600))record('D','FAIL','Total building count outside 1000-1600',{total:plots.length})
for(const mb of ['guanqian_north','guanqian_south','old_north']){
  if(!((byBlock[mb]||0)>=60))record('D','FAIL',`Main block ${mb} below 60 buildings`,{count:byBlock[mb]})
}
for(const lb of ['lane_north','lane_south']){
  if(!((byBlock[lb]||0)>=45&&(byBlock[lb]||0)<=80))record('D','FAIL',`Inter-lane block ${lb} outside 45-80`,{count:byBlock[lb]})
}
if(!((byDistrict.huxi||0)>=80&&(byDistrict.huxi||0)<=150))record('D','FAIL','Huxi building count outside 80-150',{huxi:byDistrict.huxi})
if(gusuActualMaxY>GUSU_HEIGHT_LIMIT+1e-6)record('D','FAIL','Actual 3D Gusu geometry exceeds 7.8u cap',{gusuActualMaxY,gusuTallest})
if(totalTris>1000000||town.children.length>100)record('D','FAIL','Live city exceeds triangle/batch budget',{totalTris,batches:town.children.length})

// Check monotonic geography
const eastOrder=[city.water.westCanal[0],city.streets.renmin,city.streets.lindun,city.water.pingjiang[0],city.streets.pingjiang,city.sites.wall.x,city.water.moat[0],city.streets.donghuan,city.sites.gate.x,city.water.lakeWest]
const southOrder=[city.lanes[0].z,city.lanes[1].z,city.lanes[2].z,city.streets.ganjiang,city.water.ganjiang[0],city.water.southMoat[0]]
const mono=arr=>arr.every((v,i)=>!i||v>arr[i-1])
if(!mono(eastOrder)||!mono(southOrder))record('D','FAIL','Geographic order violated',{eastOrder,southOrder})

// 7. Item E: 3D Shoe Grounding across ALL meshes (not only roll_!) + Save Compat
const act=walker(town)
act.ring=new T.Object3D()
const beads=act.hero.getObjectByName('bead')
beads.geometry.computeBoundingBox()
// Build a FULL scene top-surface raycaster (all meshes under y=0.3) to verify no non-roll_ mesh clips shoes!
const lowMeshes=[]
for(const batch of town.children){
  if(!batch.isInstancedMesh)continue
  if(!batch.geometry.boundingBox)batch.geometry.computeBoundingBox()
  for(let i=0;i<batch.count;i++){
    batch.getMatrixAt(i,mat)
    bBox.copy(batch.geometry.boundingBox).applyMatrix4(mat)
    if(bBox.max.y<0||bBox.min.y>0.25||bBox.max.y>0.3)continue
    const m=new T.Mesh(batch.geometry,batch.material)
    m.matrixWorld.copy(mat)
    lowMeshes.push({name:batch.name,m,min:bBox.min.clone(),max:bBox.max.clone()})
  }
}
const allRay=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.35)
function trueSurfaceAt(x,z){
  allRay.ray.origin.set(x,.32,z)
  const hits=[]
  for(const item of lowMeshes){
    if(x>=item.min.x&&x<=item.max.x&&z>=item.min.z&&z<=item.max.z){
      const before=hits.length
      item.m.raycast(allRay,hits)
      for(let k=before;k<hits.length;k++)hits[k].batchName=item.name
    }
  }
  if(!hits.length)return {y:0,batchName:'base'}
  hits.sort((a,b)=>b.point.y-a.point.y)
  return {y:hits[0].point.y,batchName:hits[0].batchName}
}

const groundSamples=[
  ['众安桥中',-1,-23],['众安桥西坡',-3.1,-23],['众安桥东坡',1.1,-23],
  ['积庆桥中',-1,0],['积庆桥西坡',-3.1,0],['积庆桥东坡',1.1,0],
  ['寿安桥中',-1,23],['寿安桥西坡',-3.1,23],['寿安桥东坡',1.1,23],
  ['相门桥中',23,38],['相门桥西坡',20.0,38],['相门桥东坡',26.0,38],
  ['平江路北',2.5,-20],['平江路中',2.5,0],['平江路南',2.5,20],
  ['观前街西',-52,0],['观前街中',-43,0],['观前街东',-30,0],
  ['老街坊支巷',-43,-24],['人民路中',-62,10],['临顿路中',-25,-10],
  ['悬桥巷',-14,-23],['大儒巷',-14,0],['钮家巷',-14,23],
  ['园林入口',-13,-36],['相门城墙下',14,31],
  ['干将东路中',-10,38],['东环路',36,0],
  ['湖西公寓步道',56,26],['湖西绿地草坪',52,24],['东方之门步道',82,18],['东方之门广场草坪',82,15],
  ['西运河干将桥',-74,38],['西运河景德桥',-74,0],['南护城河人民桥',-62,54],['南护城河东环桥',36,54]
]
const shoeAudit=[]
for(const [name,x,z] of groundSamples){
  placeWalker(act,{x,z,yaw:0,distance:0},false)
  act.hero.updateMatrixWorld(true)
  const feet=[0,3].map(idx=>{
    const lm=new T.Matrix4()
    beads.getMatrixAt(idx,lm)
    lm.premultiply(beads.matrixWorld)
    const box=beads.geometry.boundingBox.clone().applyMatrix4(lm)
    const c=box.getCenter(new T.Vector3())
    const g=act.ground(c.x,c.z)
    const ts=trueSurfaceAt(c.x,c.z)
    return {shoeMinY:+box.min.y.toFixed(4),paveY:+g.toFixed(4),trueY:+ts.y.toFixed(4),trueBatch:ts.batchName,gapPave:+(box.min.y-g).toFixed(6),gapTrue:+(box.min.y-ts.y).toFixed(6)}
  })
  const maxPaveGap=Math.max(...feet.map(f=>Math.abs(f.gapPave)))
  const minTrueGap=Math.min(...feet.map(f=>f.gapTrue))
  shoeAudit.push({name,x,z,maxPaveGap,minTrueGap,feet})
  if(maxPaveGap>0.002)record('E','FAIL',`3D shoe does not touch pavement at ${name}`,{maxPaveGap,feet})
  if(minTrueGap<-0.02)record('E','WARN',`3D shoe sinks into non-roll_ surface at ${name}`,{minTrueGap,feet})
}

// E1: Old save & legacy coordinate save & bad save checks
const saveTests={oldNoWalks:[],legacyWalks:[],badSaves:[]}
for(const birth of ['gusu','pingjiang','huxi']){
  const raw=JSON.stringify({version:1,city:'suzhou',birth,choices:['shop','studio']})
  const st=restore(raw)
  saveTests.oldNoWalks.push({birth,ok:st.birth===birth&&st.place==='studio'&&st.art===1&&st.cash===90&&!st.walk})
}
// Legacy 55x40 coords including inside building / river
const legBuilding=plots.find(b=>b.x>-25&&b.x<20&&b.z>-18&&b.z<18)
const legacyCoords=[
  ['legacy_old_shop',-19,0],
  ['legacy_old_gate',20,6],
  ['legacy_in_river',riverX('pingjiang',5),5],
  ['legacy_in_building',legBuilding.x,legBuilding.z]
]
for(const [label,lx,lz] of legacyCoords){
  const raw=JSON.stringify({version:1,city:'suzhou',birth:'pingjiang',choices:['shop'],walks:[null,{x:lx,z:lz,spent:4.5}]})
  const st=restore(raw)
  const p=map.path([lx,lz],[city.sites.studio.x,city.sites.studio.z])
  const walkoutOk=p.length>=2&&Math.hypot(p.at(-1)[0]-city.sites.studio.x,p.at(-1)[1]-city.sites.studio.z)<0.2
  saveTests.legacyWalks.push({label,lx:+lx.toFixed(2),lz:+lz.toFixed(2),allowedAtStart:map.allowed([lx,lz]),energy:+st.energy.toFixed(2),walkoutWaypoints:p.length,walkoutOk})
  if(!walkoutOk)record('E','FAIL',`Legacy walk coord ${label} cannot walk out cleanly`,{lx,lz,p})
}
const badPayloads=[
  ['invalid_json','{not json'],
  ['wrong_version',JSON.stringify({version:2,city:'suzhou',birth:'gusu',choices:[]})],
  ['wrong_city',JSON.stringify({version:1,city:'nanjing',birth:'gusu',choices:[]})],
  ['unknown_birth',JSON.stringify({version:1,city:'suzhou',birth:'mars',choices:[]})],
  ['walks_len_mismatch',JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:['shop'],walks:[null]})],
  ['oob_x_low',JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:[],walks:[{x:-95,z:0,spent:1}]})],
  ['oob_x_high',JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:[],walks:[{x:115,z:0,spent:1}]})],
  ['oob_z_high',JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:[],walks:[{x:0,z:75,spent:1}]})],
  ['spent_zero',JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:[],walks:[{x:0,z:0,spent:0}]})],
  ['spent_negative',JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:[],walks:[{x:0,z:0,spent:-2}]})],
  ['spent_over_energy',JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:[],walks:[{x:0,z:0,spent:95}]})],
  ['walk_after_ending',JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:['home','home','home'],walks:[null,null,null,{x:-43,z:-24,spent:1}]})]
]
for(const [label,payload] of badPayloads){
  let threw=false
  try{restore(payload)}catch{threw=true}
  saveTests.badSaves.push({label,rejected:threw})
  if(!threw)record('E','FAIL',`Bad save "${label}" was NOT rejected!`)
}

const report={
  hashes:{pass:hashes.pass,filesMatched:hashes.filesMatched,filesTotal:hashes.filesTotal,independentBuild:hashes.independentBuild},
  A:{mathOk:aMathOk,hasMiddleRightShift},
  B:{
    docMissingKeywords:missingKeywords,
    pavement:{tiles:fastGround.stats.tiles,bruteTiles:brute.count,buckets:fastGround.stats.buckets,wide:fastGround.stats.wide,avgChecks,maxPaveDiff,fastBuildMs,fastQueryMs,bruteQueryMs},
    walkingMap:{bounds:map.bounds,cells:map.stats.cells,buildMs:walkBuildMs,oobErrors,routeChecks},
    followShadow:shadowTests
  },
  C:{
    legacyHouseTris:legacyHouse.triangles,
    prototypes:protoReport,
    badDirRejected:badDirThrew,
    stress1200:{batches:stress1200.batches,instances:stress1200.instances,triangles:stress1200.triangles}
  },
  D:{
    modelBuildMs:modelMs,
    totalBuildings:plots.length,
    byDistrict,byBlock,byKind,
    batches:town.children.length,
    instances:totalInst,
    triangles:totalTris,
    gusuMaxReportedH:+gusuMaxReportedH.toFixed(3),
    gusuActualMaxY:+gusuActualMaxY.toFixed(3),
    gusuTallest,
    reportedOverlaps,
    reportedOverlapSamples,
    xiangmenHits,
    gardenHitsCount:gardenHits.length,
    gardenHits,
    presetBlockedRoutes,
    overhangOverlaps,
    overhangSamples,
    wallMerlonsAt182,
    eastMoatWaterside,
    roadTreeIntrusionCount:roadTreeIntrusions.length,
    roadTreeIntrusions:roadTreeIntrusions.slice(0,8),
    waterIntrudingBuildingsCount:waterIntrudingBuildings.length,
    waterIntrudingBuildings:waterIntrudingBuildings.slice(0,5),
    curveSpans,
    bridgeOffsets:curveCheck.bridgeOffsets,
    allowedKeyPts,
    counterResults,
    bldCounter
  },
  E:{
    shoeAuditSummary:{
      totalSamples:shoeAudit.length,
      maxPaveGap:Math.max(...shoeAudit.map(s=>s.maxPaveGap)),
      minTrueGap:Math.min(...shoeAudit.map(s=>s.minTrueGap)),
      nonRollSinks:shoeAudit.filter(s=>s.minTrueGap<-0.015).map(s=>({name:s.name,minTrueGap:s.minTrueGap,batch:s.feet[0].trueBatch}))
    },
    shoeAudit,
    saveTests
  },
  findings
}
writeFileSync(`${qaDir}/audit.json`,JSON.stringify(report,null,2)+'\n')
console.log('\n=== SUMMARY ===')
console.log('Total buildings:',plots.length,'By district:',byDistrict,'By block:',byBlock)
console.log('Batches:',town.children.length,'Triangles:',totalTris,'Gusu actual maxY:',gusuActualMaxY.toFixed(3))
console.log('FAIL findings:',findings.filter(f=>f.severity==='FAIL').length,'WARN findings:',findings.filter(f=>f.severity==='WARN').length)
for(const f of findings)console.log(` - [${f.severity}] ${f.area}: ${f.msg}`)
