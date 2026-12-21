import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {performance} from 'node:perf_hooks'
import * as T from 'three'
import {clayKit,light,followShadow} from '../../../../../clay/kit.mjs'
import {city,homes,hometown,riverX,riverZ,route} from '../../../../../maps/suzhou/city.mjs'
import {architecture,prototypeBounds,PROTOTYPES,GUSU_HEIGHT_LIMIT} from '../../../../../maps/suzhou/buildings.mjs'
import {model} from '../../../../../maps/suzhou/model.mjs'
import {orbitView} from '../../../../../src/camera.mjs'
import {pavement} from '../../../../../src/ground.mjs'
import {walkingMap,stroll,WALK_UNITS_PER_ENERGY} from '../../../../../src/walk.mjs'
import {walker} from '../../../../../src/walker.mjs'
import {placeWalker} from '../../../../../src/travel.mjs'
import {restore} from '../../../../../src/life.mjs'

const qaDir='qa/sdd/SZ-02/SZ-02-06/r02'
const outDir='output/sdd/SZ-02/SZ-02-06/r02'
mkdirSync(qaDir,{recursive:true})
mkdirSync(outDir,{recursive:true})

const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
const findings=[]
const record=(area,severity,msg,data)=>{
  findings.push({area,severity,msg,data})
  console.log(`[${severity}] ${area}: ${msg}`,data?JSON.stringify(data):'')
}

// =========================================================================
// 1. SHA-256 verification of ALL 27 files in SZ-02-05 r02 + clean build
// =========================================================================
const shaLines=readFileSync('qa/sdd/SZ-02/SZ-02-05/r02/sha256.txt','utf8').trim().split(/\r?\n/)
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
    html:bHtml,
    glb:bGlb,
    matchesRootHtml:bHtml===rootHtml,
    matchesDeliverableGlb:bGlb===rootGlb
  },
  entries:hashEntries
}
writeFileSync(`${qaDir}/hashes.json`,JSON.stringify(hashes,null,2)+'\n')
if(!hashes.pass)record('HASH','FAIL','SHA-256 mismatch or independent build mismatch',hashes.independentBuild)

// =========================================================================
// 2. Item A: Turntable orbitView math & event bindings
// =========================================================================
const origin={yaw:12,elevation:39,span:24,x:0,y:.8,z:0,key:'birth'}
const aChecks={
  rightDrag:orbitView(origin,120,0),
  leftDrag:orbitView(origin,-120,0),
  downDrag:orbitView(origin,0,100),
  upMid:orbitView(origin,0,-40),
  upClamp:orbitView(origin,0,-100),
  clampHigh:orbitView(origin,0,500),
  clampLow:orbitView(origin,0,-500),
  wrapZero:orbitView({yaw:5,elevation:40},100,0),
  wrap360:orbitView({yaw:355,elevation:40},-100,0)
}
const aMathOk=
  Math.abs(((origin.yaw-aChecks.rightDrag.yaw+360)%360)-36)<1e-6 &&
  Math.abs(((aChecks.leftDrag.yaw-origin.yaw+360)%360)-36)<1e-6 &&
  Math.abs(aChecks.downDrag.elevation-59)<1e-6 &&
  Math.abs(aChecks.upMid.elevation-31)<1e-6 &&
  aChecks.upClamp.elevation===27 &&
  aChecks.clampHigh.elevation===72 &&
  aChecks.clampLow.elevation===27 &&
  Math.abs(aChecks.wrapZero.yaw-335)<1e-6 &&
  Math.abs(aChecks.wrap360.yaw-25)<1e-6
if(!aMathOk)record('A','FAIL','orbitView math failed',aChecks)
const camSrc=readFileSync('src/camera.mjs','utf8')
const mainSrc=readFileSync('src/main.mjs','utf8')
const hasOrbitExport=camSrc.includes('export function orbitView')
const hasMiddleRightShift=mainSrc.includes('e.button===2||e.button===1||(e.button===0&&e.shiftKey)')
if(!hasOrbitExport||!hasMiddleRightShift)record('A','FAIL','Missing orbitView export or right/middle/shift+left binding',{hasOrbitExport,hasMiddleRightShift})

// =========================================================================
// 3. Build live city model
// =========================================================================
const plots=[]
const tModel0=performance.now()
const town=model(city,plots)
const modelMs=+(performance.now()-tModel0).toFixed(2)
town.updateMatrixWorld(true)

// =========================================================================
// 4. Item B: scale doc, spatial bucket pavement, A* walkingMap, followShadow
// =========================================================================
const scaleDoc=readFileSync('design/suzhou-scale.md','utf8')
const docKeywords=['200','140','15–25','50–75','55–85','110–180','24','7.8','60–120+','45–80','1,000–1,600','高新区','吴中区','followShadow','U_e']
const missingKeywords=docKeywords.filter(k=>!scaleDoc.includes(k))
if(missingKeywords.length)record('B','FAIL','design/suzhou-scale.md missing expected terms',missingKeywords)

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
  [-1,-23],[-1,0],[-1,23],[23,38],[-62,42],[-25,42],[-74,38],[-74,0],[-62,54],[36,54],
  [-43,-24],[-43,0],[-13,-36],[-20.1,-36],[2.5,0],[2.5,-16],[14,31],[82,18],[56,26],
  [52,24],[82,15],[-62,10],[-25,-12],[36,-15],[69,10],[-14,-23],[-14,0],[-14,23],[2.5,23]
]
let seed=1337
const nextRand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
for(let i=0;i<420;i++)samplePts.push([-90+nextRand()*200,-70+nextRand()*140])
let maxPaveDiff=0
const tFastQ0=performance.now()
const fastVals=samplePts.map(([x,z])=>fastGround(x,z))
const fastQueryMs=+(performance.now()-tFastQ0).toFixed(2)
const tBruteQ0=performance.now()
const bruteVals=samplePts.map(([x,z])=>brute.at(x,z))
const bruteQueryMs=+(performance.now()-tBruteQ0).toFixed(2)
for(let i=0;i<samplePts.length;i++)maxPaveDiff=Math.max(maxPaveDiff,Math.abs(fastVals[i]-bruteVals[i]))
const avgChecks=+(fastGround.stats.checks/fastGround.stats.queries).toFixed(2)
if(maxPaveDiff>1e-9)record('B','FAIL','pavement spatial bucket differs from brute-force linear scan',{maxPaveDiff})

const tWalk0=performance.now()
const map=walkingMap(town)
const walkBuildMs=+(performance.now()-tWalk0).toFixed(2)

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
  dummyRenderer.shadowMap.needsUpdate=false
  const tiny=followShadow(sun,{x:cx+.3,z:cz+.2},{width:w,height:h,elevation:elev},dummyRenderer,false)
  shadowTests.push({label,updated,half,far,dist:+dist.toFixed(2),dirDot:+dirDot.toFixed(6),tinyMoveSkipped:!tiny,target:[+sun.target.position.x.toFixed(2),+sun.target.position.z.toFixed(2)]})
  if(!(half>=28&&half<=135&&far>=dist*2+29&&dirDot>0.9999&&!tiny))record('B','FAIL','followShadow check failed',shadowTests.at(-1))
}

// =========================================================================
// 5. Item C: True 3D Box3 of ALL 8 Prototypes x 4 Rotations x Option Variants
// =========================================================================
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
      minX:+bb.min.x.toFixed(4),maxX:+bb.max.x.toFixed(4),
      minY:+bb.min.y.toFixed(4),maxY:+bb.max.y.toFixed(4),
      minZ:+bb.min.z.toFixed(4),maxZ:+bb.max.z.toFixed(4),
      w:+size.x.toFixed(4),h:+size.y.toFixed(4),d:+size.z.toFixed(4)
    }
  }
}
const legacyHouse=inspectProto(a=>a.house(0,0))
const protoReport={}
const protoCases=[
  ['courtyard_guanyin_def','courtyard',{gable:'guanyin'},'gusu',true],
  ['courtyard_hard_small','courtyard',{w:1.68,d:1.95,h:2.55,gable:'hard'},'gusu',true],
  ['shophouse_def','shophouse',{},'gusu',true],
  ['shophouse_small','shophouse',{w:1.8,d:2.0,h:2.9},'gusu',true],
  ['waterside_pier','waterside',{pier:true},'gusu',true],
  ['waterside_nopier','waterside',{w:1.9,d:2.05,h:2.65,pier:false},'gusu',true],
  ['walkup_6f_flat','walkup',{floors:6,roof:'flat'},'gusu',false],
  ['walkup_6f_pitch','walkup',{w:3.7,d:2.05,floors:6,roof:'pitch'},'gusu',false],
  ['commercial_4f','commercial',{floors:4},'gusu',false],
  ['commercial_small','commercial',{w:3.1,d:2.35,floors:4},'gusu',false],
  ['complex_3t','complex',{towers:3},'huxi',false],
  ['complex_model','complex',{w:5.6,d:4.4,h:14.8,towers:3},'huxi',false],
  ['office_chamfer','office',{variant:'chamfer'},'huxi',false],
  ['office_stepped','office',{variant:'stepped',w:3.1,d:3.0,h:16.8},'huxi',false],
  ['office_curved','office',{variant:'curved',w:3.2,d:2.4,h:13.8},'huxi',false],
  ['highrise_14f','highrise',{floors:14},'huxi',false]
]
let maxBoundsExceed=0
for(const [name,kind,baseOpts,dist,isOrdRes] of protoCases){
  const byDir={}
  let worstExceed=0
  for(const deg of [0,90,180,270]){
    const opts={...baseOpts,dir:deg}
    const r=inspectProto(a=>a[kind](0,0,opts))
    const pb=prototypeBounds(kind,0,0,opts)
    // Check true 3D Box3 strictly inside prototypeBounds {x1,x2,z1,z2} and height info.h
    const exX1=pb.x1-r.actualBox.minX
    const exX2=r.actualBox.maxX-pb.x2
    const exZ1=pb.z1-r.actualBox.minZ
    const exZ2=r.actualBox.maxZ-pb.z2
    const ex=Math.max(0,exX1,exX2,exZ1,exZ2)
    worstExceed=Math.max(worstExceed,ex)
    maxBoundsExceed=Math.max(maxBoundsExceed,ex)
    if(ex>0.005){
      record('C','FAIL',`Prototype ${name} dir=${deg} real 3D Box3 exceeds prototypeBounds!`,{ex:+ex.toFixed(4),actual:r.actualBox,pb})
    }
    if(dist==='gusu'&&r.actualBox.maxY>GUSU_HEIGHT_LIMIT+1e-6){
      record('C','FAIL',`Gusu prototype ${name} dir=${deg} exceeds 7.8u cap`,{maxY:r.actualBox.maxY})
    }
    if(r.actualBox.maxY>r.info.h+0.02){
      record('C','WARN',`Prototype ${name} dir=${deg} actual maxY slightly > reported h`,{maxY:r.actualBox.maxY,h:r.info.h})
    }
    byDir[deg]=r
  }
  const r0=byDir[0],r90=byDir[90],r180=byDir[180],r270=byDir[270]
  const trisSame=[r0,r90,r180,r270].every(r=>r.triangles===r0.triangles)
  const rotSwapOk=
    Math.abs(r90.actualBox.w-r0.actualBox.d)<.01 &&
    Math.abs(r90.actualBox.d-r0.actualBox.w)<.01 &&
    Math.abs(r180.actualBox.w-r0.actualBox.w)<.01 &&
    Math.abs(r270.actualBox.w-r0.actualBox.d)<.01
  if(!trisSame||!rotSwapOk)record('C','FAIL',`Prototype ${name} 4-direction rotation mismatch`,{trisSame,rotSwapOk})
  if(isOrdRes&&r0.triangles>700)record('C','FAIL',`Residential prototype ${name} > 700 tris`,{tris:r0.triangles})
  if(isOrdRes&&legacyHouse.triangles/r0.triangles<14)record('C','FAIL',`Residential prototype ${name} reduction < 14x`,{ratio:+(legacyHouse.triangles/r0.triangles).toFixed(2)})
  protoReport[name]={
    triangles:r0.triangles,
    reductionVsLegacy:+(legacyHouse.triangles/r0.triangles).toFixed(2),
    batches:r0.batches,
    actualMaxY:r0.actualBox.maxY,
    reportedH:+r0.info.h.toFixed(3),
    worstBoundsExceed:+worstExceed.toFixed(5),
    trisSameAll4Dirs:trisSame,
    rotSwapOk
  }
}
let badDirsRejected=true
for(const badDir of [45,-30,12,181]){
  let threw=false
  try{inspectProto(a=>a.courtyard(0,0,{dir:badDir}))}catch{threw=true}
  if(!threw){badDirsRejected=false;record('C','FAIL',`Invalid dir=${badDir} was not rejected`)}
}

const stress1200=inspectProto(a=>{
  const dirs=[0,90,180,270]
  for(let i=0;i<1200;i++){
    const x=(i%40)*7.5,z=Math.floor(i/40)*7.5,dir=dirs[(i*5+3)%4],m=i%20
    if(m<6)a.courtyard(x,z,{dir,gable:i%2?'hard':'guanyin'})
    else if(m<10)a.shophouse(x,z,{dir})
    else if(m<12)a.waterside(x,z,{dir,pier:i%3!==0})
    else if(m<15)a.walkup(x,z,{dir,floors:3+i%4,roof:i%2?'pitch':'flat'})
    else if(m<17)a.commercial(x,z,{dir,floors:2+i%3})
    else if(m<18)a.complex(x,z,{dir,towers:2+i%2})
    else if(m<19)a.office(x,z,{dir,variant:['curved','stepped','chamfer'][i%3]})
    else a.highrise(x,z,{dir,floors:8+i%7})
  }
  return {count:1200}
})
if(stress1200.batches>90||stress1200.triangles>850000)record('C','FAIL','1200-building stress exceeded budget',{batches:stress1200.batches,triangles:stress1200.triangles})

// =========================================================================
// 6. Item D: Live City Quotas, 3D Geometry Collisions, r01 Defects 1-5 & Warts
// =========================================================================
let totalTris=0,totalInst=0
for(const mesh of town.children){
  totalTris+=mesh.count*mesh.geometry.index.count/3
  totalInst+=mesh.count
}
const byDistrict={},byBlock={},byKind={}
let gusuMaxReportedH=0
for(const b of plots){
  byDistrict[b.district]=(byDistrict[b.district]||0)+1
  byBlock[b.block]=(byBlock[b.block]||0)+1
  byKind[b.kind]=(byKind[b.kind]||0)+1
  if(b.district==='gusu')gusuMaxReportedH=Math.max(gusuMaxReportedH,b.h)
}

// Quotas & Budget
if(!(plots.length>=1000&&plots.length<=1600))record('D','FAIL','Total building count outside 1000-1600',{total:plots.length})
for(const mb of ['guanqian_north','guanqian_south','old_north']){
  if(!((byBlock[mb]||0)>=60))record('D','FAIL',`Main block ${mb} < 60`,{count:byBlock[mb]})
}
for(const lb of ['lane_north','lane_south']){
  if(!((byBlock[lb]||0)>=45&&(byBlock[lb]||0)<=80))record('D','FAIL',`Inter-lane block ${lb} outside 45-80`,{count:byBlock[lb]})
}
if(!((byDistrict.huxi||0)>=80&&(byDistrict.huxi||0)<=150))record('D','FAIL','Huxi building count outside 80-150',{huxi:byDistrict.huxi})
if(!byDistrict.snd||!byDistrict.wuzhong)record('D','FAIL','Missing SND or Wuzhong fringe buildings',{snd:byDistrict.snd,wuzhong:byDistrict.wuzhong})
if(totalTris>1000000||town.children.length>100)record('D','FAIL','Live city exceeds triangle/batch budget',{totalTris,batches:town.children.length})

// True 3D Gusu max height + Xiangmen cityWall + Oriental Gate + Garden walls + Trees
const mat=new T.Matrix4(),bBox=new T.Box3()
let gusuActualMaxY=0,gusuTallest=null
let wallMerlonsAt182=0,wallZMin=Infinity,wallZMax=-Infinity
const xmBoxes=[],gardenWallBoxes=[],gateBoxes=[],orientTrimTownBoxes=[],orientBodyTownBoxes=[]
const trunkList=[]

for(const mesh of town.children){
  if(!mesh.isInstancedMesh)continue
  if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox()
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,mat)
    bBox.copy(mesh.geometry.boundingBox).applyMatrix4(mat)
    const cx=(bBox.min.x+bBox.max.x)/2,cz=(bBox.min.z+bBox.max.z)/2
    // Gusu strict 3D height check
    if(cx>riverX('westCanal',cz)+2.1&&cx<riverX('moat',cz)-2.3&&cz<riverZ('southMoat',cx)-2.0){
      if(bBox.max.y>gusuActualMaxY){
        gusuActualMaxY=bBox.max.y
        gusuTallest={batch:mesh.name,cx:+cx.toFixed(2),cz:+cz.toFixed(2),maxY:+bBox.max.y.toFixed(3)}
      }
    }
    // Xiangmen cityWall segments at x=18.2
    if(mesh.name.startsWith('roll_')&&Math.abs(cx-18.2)<.5&&bBox.max.y>1.8&&bBox.max.y<2.8){
      wallMerlonsAt182++
      wallZMin=Math.min(wallZMin,bBox.min.z)
      wallZMax=Math.max(wallZMax,bBox.max.z)
    }
    // Xiangmen gatehouse + wall + roof real 3D boxes
    if(mesh.name==='cut_xiangmen'||(cx>13.4&&cx<19.2&&cz>19.7&&cz<33.5&&bBox.max.y>0.5&&(mesh.name.startsWith('roll_')||mesh.name.startsWith('tile_')||mesh.name.startsWith('ridge_')))){
      xmBoxes.push(bBox.clone())
    }
    // Garden enclosure walls (e_box around gx=-13, gz=-36, height ~2.2)
    if(mesh.name==='e_box'&&cx>-20.5&&cx<-5.5&&cz>-45.2&&cz<-32.5&&bBox.max.y>1.8){
      gardenWallBoxes.push(bBox.clone())
    }
    // Oriental Gate real 3D boxes
    if(mesh.name==='cut_orient')orientBodyTownBoxes.push(bBox.clone())
    if(mesh.name==='orient_trim')orientTrimTownBoxes.push(bBox.clone())
    if(cx>76&&cx<88&&cz>6&&cz<14&&bBox.max.y>0.2){
      gateBoxes.push(bBox.clone())
    }
    // All tree trunks (e_trunk) excluding Jinji Lake embankment posts & Garden pavilion pillars
    if(mesh.name==='e_trunk'){
      trunkList.push({cx,cz,minY:bBox.min.y,maxY:bBox.max.y,box:bBox.clone()})
    }
  }
}
if(gusuActualMaxY>GUSU_HEIGHT_LIMIT+1e-6)record('D','FAIL','Actual 3D Gusu geometry exceeds 7.8u cap',{gusuActualMaxY,gusuTallest})

// Defect #4a: Xiangmen cityWall check
if(wallMerlonsAt182<18||wallZMin>20.5||wallZMax<32.5){
  record('D','FAIL','Defect #4: cityWall(18.2, 27.5) incomplete!',{wallMerlonsAt182,wallZMin:+wallZMin.toFixed(2),wallZMax:+wallZMax.toFixed(2)})
}

// Defect #4b: Standalone Oriental Gate trim vs body exact 3D Box3 alignment check (front/back/left/right)
const gateStandalone=(()=>{
  const kit=clayKit()
  architecture(kit).gate(0,0)
  const grp=kit.finish('g')
  const body=new T.Box3(),trims=[]
  for(const m of grp.children){
    m.geometry.computeBoundingBox()
    for(let i=0;i<m.count;i++){
      m.getMatrixAt(i,mat)
      bBox.copy(m.geometry.boundingBox).applyMatrix4(mat)
      if(m.name==='cut_orient')body.union(bBox)
      if(m.name==='orient_trim')trims.push(bBox.clone())
    }
  }
  const trimUnion=new T.Box3()
  for(const t of trims)trimUnion.union(t)
  // Check front/back trim overlap with body Z extent
  // cut_orient extrudes depth=2.75 with bevelSize=0.13 -> body Z spans ~[-1.505, +1.505]
  // trims are at z = ±1.41 with tube radius 0.089 -> each trim spans ±[1.321, 1.499] -> flush!
  const trimFitsX=trimUnion.min.x>=body.min.x-0.01&&trimUnion.max.x<=body.max.x+0.01
  const trimFlushZ=trims.length===2&&trims.every(t=>t.min.z<=body.max.z+0.02&&t.max.z>=body.min.z-0.02&&(Math.abs(t.max.z-body.max.z)<0.05||Math.abs(t.min.z-body.min.z)<0.05))
  return {
    body:{minX:+body.min.x.toFixed(4),maxX:+body.max.x.toFixed(4),minY:+body.min.y.toFixed(4),maxY:+body.max.y.toFixed(4),minZ:+body.min.z.toFixed(4),maxZ:+body.max.z.toFixed(4)},
    trim:{minX:+trimUnion.min.x.toFixed(4),maxX:+trimUnion.max.x.toFixed(4),minY:+trimUnion.min.y.toFixed(4),maxY:+trimUnion.max.y.toFixed(4),minZ:+trimUnion.min.z.toFixed(4),maxZ:+trimUnion.max.z.toFixed(4)},
    trimsCount:trims.length,
    trimMaxXUnder3131:trimUnion.max.x<=3.131,
    trimFitsX,
    trimFlushZ
  }
})()
if(!gateStandalone.trimMaxXUnder3131||!gateStandalone.trimFitsX||!gateStandalone.trimFlushZ){
  record('D','FAIL','Defect #4: Oriental Gate orient_trim misaligned with cut_orient!',gateStandalone)
}

// Defect #2: Pairwise exact asymmetric building overlaps + Landmark 3D collisions + Road/Lane intrusions
let pairOverlaps=0
const pairOverlapSamples=[]
for(let i=0;i<plots.length;i++){
  const a=plots[i]
  for(let j=i+1;j<plots.length;j++){
    const b=plots[j]
    const ox=Math.min(a.x2,b.x2)-Math.max(a.x1,b.x1)
    const oz=Math.min(a.z2,b.z2)-Math.max(a.z1,b.z1)
    if(ox>0.001&&oz>0.001){
      pairOverlaps++
      if(pairOverlapSamples.length<8)pairOverlapSamples.push({a:`${a.kind}@${a.block}(${a.dir})`,b:`${b.kind}@${b.block}(${b.dir})`,ox:+ox.toFixed(3),oz:+oz.toFixed(3)})
    }
  }
}
if(pairOverlaps>0)record('D','FAIL',`Defect #2: ${pairOverlaps} asymmetric building-vs-building overlaps`,pairOverlapSamples)

// Actual 3D landmark unions
const unionOf=arr=>{const u=new T.Box3();for(const x of arr)u.union(x);return u}
const xmUnion=unionOf(xmBoxes)
const gardenWallUnion=unionOf(gardenWallBoxes)
const gateUnion=unionOf(gateBoxes)
const hitsBox=(p,u)=>p.x2>u.min.x+0.005&&p.x1<u.max.x-0.005&&p.z2>u.min.z+0.005&&p.z1<u.max.z-0.005

const xiangmenHits=plots.filter(p=>hitsBox(p,xmUnion))
const gardenHits=plots.filter(p=>hitsBox(p,gardenWallUnion))
const gateHits=plots.filter(p=>hitsBox(p,gateUnion))
if(xiangmenHits.length)record('D','FAIL',`Defect #2: ${xiangmenHits.length} buildings hit Xiangmen actual 3D Box3`,xiangmenHits)
if(gardenHits.length)record('D','FAIL',`Defect #2: ${gardenHits.length} buildings hit Garden actual 3D enclosure`,gardenHits)
if(gateHits.length)record('D','FAIL',`Defect #2: ${gateHits.length} buildings hit Oriental Gate actual 3D Box3`,gateHits)

// Road / Lane intrusion checks (strict pavement half-widths)
const roadIntrusions=[]
const S=city.streets
for(const p of plots){
  // Renmin (-62, width 3.4 -> ±1.7), Lindun (-25, width 2.8 -> ±1.4), Pingjiang (2.5, width 2.0 -> ±1.0), Donghuan (36, width 3.8 -> ±1.9)
  if(p.x2>S.renmin-1.7&&p.x1<S.renmin+1.7)roadIntrusions.push({road:'renmin',p})
  if(p.x2>S.lindun-1.4&&p.x1<S.lindun+1.4)roadIntrusions.push({road:'lindun',p})
  if(p.z2>-53&&p.z1<39&&p.x2>S.pingjiang-1.0&&p.x1<S.pingjiang+1.0)roadIntrusions.push({road:'pingjiang',p})
  if(p.x2>S.donghuan-1.9&&p.x1<S.donghuan+1.9)roadIntrusions.push({road:'donghuan',p})
  // Ganjiang East Rd (z=38, width 3.2 -> ±1.6)
  if(p.z2>S.ganjiang-1.6&&p.z1<S.ganjiang+1.6)roadIntrusions.push({road:'ganjiang',p})
  // Guanqian St (z=0, x in [-62,-25], width 3.0 -> ±1.5)
  if(p.x2>-62&&p.x1<-25&&p.z2>S.guanqian-1.5&&p.z1<S.guanqian+1.5)roadIntrusions.push({road:'guanqian',p})
  // Pingjiang 3 lanes (x in [-25, 2.5], width 1.7 -> ±0.85)
  for(const l of city.lanes){
    if(p.x2>-25&&p.x1<2.5&&p.z2>l.z-0.85&&p.z1<l.z+0.85)roadIntrusions.push({road:l.name,p})
  }
  // Garden branch road (z=-36, x in [-25,-12.5], width 1.9 -> ±0.95)
  if(p.x2>-25&&p.x1<-12.5&&p.z2>-36-0.95&&p.z1<-36+0.95)roadIntrusions.push({road:'garden_branch',p})
}
if(roadIntrusions.length)record('D','FAIL',`${roadIntrusions.length} building(s) intrude into road/lane pavement`,roadIntrusions.slice(0,5).map(r=>({road:r.road,kind:r.p.kind,block:r.p.block,x:+r.p.x.toFixed(2),z:+r.p.z.toFixed(2)})))

// Defect #3: Garden west doorway check & all 15 preset routes
const gardenDoorwayAllowed=map.allowed([-20.1,-36])
const gardenBranchClear=map.clear([-25,-36],[-13,-36])
const westWallBlockingDoor=gardenWallBoxes.filter(b=>Math.abs((b.min.x+b.max.x)/2-(-20.1))<0.4&&b.min.y<2.0&&b.max.z>-37.5&&b.min.z<-34.5)
if(!gardenDoorwayAllowed||!gardenBranchClear||westWallBlockingDoor.length){
  record('D','FAIL','Defect #3: Garden west doorway blocked or impassable',{gardenDoorwayAllowed,gardenBranchClear,westWallBlockingDoor:westWallBlockingDoor.length})
}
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
if(presetBlockedRoutes.length)record('D','FAIL','Defect #3: Preset travel routes have blocked points',presetBlockedRoutes)

// Independent water detector (includes Garden Pond and allows Ganjiang bridges at Renmin/Lindun)
function isInWater(x,z){
  const W=city.water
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
  if(x<riverX('moat',z)&&Math.abs(x-S.renmin)>1.6&&Math.abs(x-S.lindun)>1.35){
    if(Math.abs(z-riverZ('ganjiang',x))<W.ganjiang[1]/2-.1)return 'ganjiang'
  }
  if(Math.abs(x-S.renmin)>1.7&&Math.abs(x-S.donghuan)>1.7){
    if(Math.abs(z-riverZ('southMoat',x))<W.southMoat[1]/2-.1)return 'southMoat'
  }
  if(W.garden){
    const [gx,gz,gw,gd]=W.garden
    if(Math.abs(x-gx)<gw/2-.05&&Math.abs(z-gz)<gd/2-.05)return 'gardenPond'
  }
  return null
}

// Defect #1: Garden Pond & Water/OOB Counterexamples
const counterPts=[
  ['oob_west',[-150,0]],['oob_east',[200,90]],['oob_north',[0,-100]],['oob_south',[0,120]],
  ['pingjiang_north',[riverX('pingjiang',-11.5),-11.5]],
  ['pingjiang_south',[riverX('pingjiang',11.5),11.5]],
  ['moat_mid',[riverX('moat',0),0]],['moat_north',[riverX('moat',-30),-30]],
  ['ganjiang_mid',[-43,riverZ('ganjiang',-43)]],['ganjiang_east',[-10,riverZ('ganjiang',-10)]],
  ['lake_east',[riverX('lakeWest',0)+4,0]],
  ['westCanal_mid',[riverX('westCanal',-18),-18]],
  ['southMoat_gusu',[-20,riverZ('southMoat',-20)]],
  ['southMoat_huxi',[62,riverZ('southMoat',62)]],
  ['garden_pond_center',[-13,-40.4]],
  ['garden_pond_west',[-16.5,-39.8]],
  ['garden_pond_east',[-9.5,-39.8]],
  ['garden_pond_north',[-13,-42.5]],
  ['garden_pond_south',[-15.5,-38.2]],
  ['garden_pond_pavilion_edge',[-11.2,-40.4]]
]
const counterResults=[]
for(const [name,pt] of counterPts){
  const isAllowed=map.allowed(pt)
  const p=map.path([city.sites.garden.x,city.sites.garden.z],pt)
  const end=p.at(-1)
  const endWater=isInWater(end[0],end[1])
  counterResults.push({name,pt,allowed:isAllowed,end:[+end[0].toFixed(2),+end[1].toFixed(2)],endWater})
  if(isAllowed)record('D','FAIL',`Water/OOB counterexample "${name}" IS WALKABLE!`,{pt})
  if(endWater)record('D','FAIL',`Path to counterexample "${name}" ended IN WATER (${endWater})!`,{end})
}

// Building interior counterexamples
const bldCounter=[]
for(const blk of ['guanqian_north','lane_north','pingjiang_east','huxi_res','huxi_cbd','gusu_south']){
  const b=plots.find(x=>x.block===blk)
  if(!b)continue
  const isAllowed=map.allowed([b.x,b.z])
  bldCounter.push({block:blk,kind:b.kind,pt:[+b.x.toFixed(2),+b.z.toFixed(2)],allowed:isAllowed})
  if(isAllowed)record('D','FAIL',`Building center in ${blk} (${b.kind}) IS WALKABLE!`,{x:b.x,z:b.z})
}

// Defect #5: Ganjiang River Bridges + Cross-district Routes + Huxi South Moat continuity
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
  if(!allowedKeyPts[k])record('D','FAIL','Key site/home NOT walkable',{k,pt})
}
const ganjiangBridgeCheck={
  renminAllowed:map.allowed([-62,42]),
  lindunAllowed:map.allowed([-25,42]),
  renminDeckY:+fastGround(-62,42).toFixed(4),
  lindunDeckY:+fastGround(-25,42).toFixed(4)
}
if(!ganjiangBridgeCheck.renminAllowed||!ganjiangBridgeCheck.lindunAllowed||Math.abs(ganjiangBridgeCheck.renminDeckY-0.135)>0.005||Math.abs(ganjiangBridgeCheck.lindunDeckY-0.135)>0.005){
  record('D','FAIL','Defect #5: Ganjiang River bridge missing or unwalkable',ganjiangBridgeCheck)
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
      const w=isInWater(xx,zz)
      if(w&&!waterHit)waterHit={w,x:+xx.toFixed(2),z:+zz.toFixed(2)}
    }
  }
  if(waterHit)record('D','FAIL',`Route ${label} crossed water`,waterHit)
  return {label,ms,expanded:map.stats.lastExpanded,waypoints:pts.length,length:+length.toFixed(2),distToGoal:+distToGoal.toFixed(3),end:[+end[0].toFixed(2),+end[1].toFixed(2)],waterHit}
}
const routeChecks=[
  checkRoute('gusu->gate',keyPts.gusu,keyPts.gate),
  checkRoute('garden->gate',keyPts.garden,keyPts.gate),
  checkRoute('pingjiang->huxi',keyPts.pingjiang,keyPts.huxi),
  checkRoute('huxi->shop',keyPts.huxi,keyPts.shop),
  checkRoute('shop->studio',keyPts.shop,keyPts.studio),
  checkRoute('gusu->wall',keyPts.gusu,keyPts.wall),
  checkRoute('shop->garden',keyPts.shop,keyPts.garden),
  checkRoute('gusu->gusu_south_renmin',keyPts.gusu,[-62,48]),
  checkRoute('gusu->gusu_south_lindun',keyPts.gusu,[-25,48]),
  checkRoute('gusu->southBridge_renmin',keyPts.gusu,[-62,59]),
  checkRoute('huxi->southBridge_donghuan',keyPts.huxi,[36,59]),
  checkRoute('gusu->westBridge_ganjiang',keyPts.gusu,[-78,38]),
  checkRoute('gusu->westBridge_guanqian',keyPts.gusu,[-78,0])
]
for(const rc of routeChecks){
  if(rc.distToGoal>0.35){
    const sev=rc.label==='gusu->westBridge_guanqian'&&rc.distToGoal<=1.1?'WARN':'FAIL'
    record('D',sev,`Route ${rc.label} stopped short of target (dist=${rc.distToGoal})`,rc)
  }
}

// Huxi South Moat continuity check (x from 27 to lakeX(54)-2)
const southMoatHuxiSamples=[]
let southMoatBankStonesHuxi=0
for(const mesh of town.children){
  if(mesh.name!=='e_box')continue
  mesh.geometry.computeBoundingBox()
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,mat)
    bBox.copy(mesh.geometry.boundingBox).applyMatrix4(mat)
    const cx=(bBox.min.x+bBox.max.x)/2,cz=(bBox.min.z+bBox.max.z)/2
    if(cx>26&&cx<96&&Math.abs(cz-riverZ('southMoat',cx))<3.0&&bBox.max.y<0.2&&bBox.min.y<-0.2)southMoatBankStonesHuxi++
  }
}
for(let x=28;x<=94;x+=6){
  const sz=riverZ('southMoat',x)
  const inWaterBlocked=!map.allowed([x,sz])
  const northLandY=+fastGround(x,sz-2.6).toFixed(3)
  const southLandY=+fastGround(x,sz+2.6).toFixed(3)
  southMoatHuxiSamples.push({x,sz:+sz.toFixed(2),inWaterBlocked,northLandY,southLandY})
  if(!inWaterBlocked)record('D','FAIL',`Huxi South Moat water walkable at x=${x}`,{x,sz})
}
if(southMoatBankStonesHuxi<40)record('D','FAIL','Huxi South Moat missing embankment stones',{southMoatBankStonesHuxi})

// Visual warts + Adversarial Tree/Water/Road/Building audit!
const roadTreeIntrusions=[],waterTreeIntrusions=[],buildingTreeIntrusions=[]
for(const tr of trunkList){
  const {cx,cz,maxY}=tr
  // Skip Jinji Lake balustrade posts (cx ≈ lakeX(cz), maxY ≈ 0.60) and Garden pavilion columns (inside W.garden)
  const isLakePost=Math.abs(cx-riverX('lakeWest',cz))<0.25&&maxY<0.75
  const isPavilionPillar=Math.abs(cx-(-13))<2.0&&Math.abs(cz-(-40.4))<1.5
  if(isLakePost||isPavilionPillar)continue
  // Check road surfaces
  if(cz>-53&&cz<39&&cx>1.5&&cx<3.5)roadTreeIntrusions.push({road:'pingjiang',x:+cx.toFixed(2),z:+cz.toFixed(2)})
  if(Math.abs(cx-S.renmin)<1.7)roadTreeIntrusions.push({road:'renmin',x:+cx.toFixed(2),z:+cz.toFixed(2)})
  if(Math.abs(cx-S.lindun)<1.4)roadTreeIntrusions.push({road:'lindun',x:+cx.toFixed(2),z:+cz.toFixed(2)})
  if(Math.abs(cx-S.donghuan)<1.9)roadTreeIntrusions.push({road:'donghuan',x:+cx.toFixed(2),z:+cz.toFixed(2)})
  if(Math.abs(cz-S.ganjiang)<1.6)roadTreeIntrusions.push({road:'ganjiang',x:+cx.toFixed(2),z:+cz.toFixed(2)})
  // Check water bodies!
  const w=isInWater(cx,cz)
  if(w)waterTreeIntrusions.push({water:w,x:+cx.toFixed(2),z:+cz.toFixed(2)})
  // Check building footprints
  for(const p of plots){
    if(cx>p.x1&&cx<p.x2&&cz>p.z1&&cz<p.z2){
      buildingTreeIntrusions.push({kind:p.kind,block:p.block,x:+cx.toFixed(2),z:+cz.toFixed(2)})
      break
    }
  }
}
if(roadTreeIntrusions.length)record('D','FAIL',`${roadTreeIntrusions.length} tree trunk(s) intrude onto road surfaces`,roadTreeIntrusions)
if(waterTreeIntrusions.length)record('D','WARN',`${waterTreeIntrusions.length} tree trunk(s) stand inside river/water`,waterTreeIntrusions)
if(buildingTreeIntrusions.length)record('D','WARN',`${buildingTreeIntrusions.length} tree trunk(s) clip inside building footprint`,buildingTreeIntrusions.slice(0,8))

const eastMoatWaterside=plots.filter(b=>b.block==='pingjiang_east'&&b.kind==='waterside').length
if(eastMoatWaterside<10)record('D','FAIL','East Moat west-bank waterside count < 10',{eastMoatWaterside})

// Organic curvature & zero bridge offsets
const spanOf=arr=>+(Math.max(...arr)-Math.min(...arr)).toFixed(3)
const curveSpans={
  pingjiang:spanOf([...Array(47)].map((_,i)=>riverX('pingjiang',i*2-46))),
  moat:spanOf([...Array(47)].map((_,i)=>riverX('moat',i*2-46))),
  lakeWest:spanOf([...Array(47)].map((_,i)=>riverX('lakeWest',i*2-46))),
  ganjiang:spanOf([...Array(30)].map((_,i)=>riverZ('ganjiang',-70+i*3))),
  southMoat:spanOf([...Array(40)].map((_,i)=>riverZ('southMoat',-70+i*4)))
}
const bridgeOffsets={
  zhongan:+(riverX('pingjiang',-23)-city.water.pingjiang[0]).toFixed(6),
  jiqing:+(riverX('pingjiang',0)-city.water.pingjiang[0]).toFixed(6),
  shouan:+(riverX('pingjiang',23)-city.water.pingjiang[0]).toFixed(6),
  xiangmen:+(riverX('moat',38)-city.water.moat[0]).toFixed(6),
  ganjiangRenmin:+(riverZ('ganjiang',-62)-city.water.ganjiang[0]).toFixed(6),
  ganjiangLindun:+(riverZ('ganjiang',-25)-city.water.ganjiang[0]).toFixed(6),
  westGanjiang:+(riverX('westCanal',38)-city.water.westCanal[0]).toFixed(6),
  westGuanqian:+(riverX('westCanal',0)-city.water.westCanal[0]).toFixed(6),
  southRenmin:+(riverZ('southMoat',-62)-city.water.southMoat[0]).toFixed(6),
  southDonghuan:+(riverZ('southMoat',36)-city.water.southMoat[0]).toFixed(6)
}
const eastOrder=[city.water.westCanal[0],S.renmin,S.lindun,city.water.pingjiang[0],S.pingjiang,city.sites.wall.x,city.water.moat[0],S.donghuan,city.sites.gate.x,city.water.lakeWest]
const southOrder=[city.lanes[0].z,city.lanes[1].z,city.lanes[2].z,S.ganjiang,city.water.ganjiang[0],city.water.southMoat[0]]
const mono=arr=>arr.every((v,i)=>!i||v>arr[i-1])
if(!mono(eastOrder)||!mono(southOrder))record('D','FAIL','Geographic monotonicity violated',{eastOrder,southOrder})
if(!(curveSpans.pingjiang>1&&curveSpans.moat>1.5&&curveSpans.lakeWest>4))record('D','FAIL','Water curvature insufficient',curveSpans)
for(const [k,v] of Object.entries(bridgeOffsets)){
  if(Math.abs(v)>0.25)record('D','WARN',`Bridge ${k} has river offset ${v}`,{k,v})
}

// =========================================================================
// 7. Item E: 3D Shoe Grounding vs ALL Scene Meshes + snap() + Save Compat
// =========================================================================
const act=walker(town)
act.ring=new T.Object3D()
const beads=act.hero.getObjectByName('bead')
beads.geometry.computeBoundingBox()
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
  ['人民路干将桥中',-62,42],['人民路干将桥北',-62,40.4],['人民路干将桥南',-62,43.6],
  ['临顿路干将桥中',-25,42],['临顿路干将桥北',-25,40.4],['临顿路干将桥南',-25,43.6],
  ['平江路北',2.5,-20],['平江路中',2.5,0],['平江路南',2.5,20],
  ['观前街西',-52,0],['观前街中',-43,0],['观前街东',-30,0],
  ['老街坊支巷',-43,-24],['人民路中',-62,10],['临顿路中',-25,-10],
  ['悬桥巷',-14,-23],['大儒巷',-14,0],['钮家巷',-14,23],
  ['园林西门洞',-20.1,-36],['园林入口',-13,-36],['相门城墙下',14,31],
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
  const maxTrueGap=Math.max(...feet.map(f=>Math.abs(f.gapTrue)))
  shoeAudit.push({name,x,z,maxPaveGap,maxTrueGap,feet})
  if(maxPaveGap>0.002)record('E','FAIL',`3D shoe gap vs pavement at ${name}`,{maxPaveGap,feet})
  if(maxTrueGap>0.005)record('E','FAIL',`3D shoe gap vs true ALL-mesh surface at ${name}`,{maxTrueGap,feet})
}

// snap() & Save Compat
const legBuilding=plots.find(b=>b.x>-25&&b.x<20&&b.z>-18&&b.z<18)
const snapTests=[]
for(const [label,pt] of [
  ['legacy_pingjiang_river',[-1,5]],
  ['legacy_moat',[riverX('moat',0),0]],
  ['legacy_garden_pond',[-13,-40.4]],
  ['legacy_in_building',[legBuilding.x,legBuilding.z]]
]){
  const snapped=map.snap(pt)
  const ok=map.allowed(snapped)&&!isInWater(snapped[0],snapped[1])
  snapTests.push({label,from:[+pt[0].toFixed(2),+pt[1].toFixed(2)],snapped:[+snapped[0].toFixed(2),+snapped[1].toFixed(2)],allowedAfter:map.allowed(snapped),waterAfter:isInWater(snapped[0],snapped[1]),ok})
  if(!ok)record('E','FAIL',`streets.snap() failed to recover ${label} to dry walkable ground`,snapTests.at(-1))
}

const saveTests={oldNoWalks:[],legacyWalks:[],badSaves:[]}
for(const birth of ['gusu','pingjiang','huxi']){
  const raw=JSON.stringify({version:1,city:'suzhou',birth,choices:['shop','studio']})
  const st=restore(raw)
  const ok=st.birth===birth&&st.place==='studio'&&st.art===1&&st.cash===90&&!st.walk
  saveTests.oldNoWalks.push({birth,ok})
  if(!ok)record('E','FAIL',`Old no-walks save restore failed for ${birth}`)
}
for(const [label,lx,lz] of [
  ['legacy_old_shop',-19,0],
  ['legacy_old_gate',20,6],
  ['legacy_in_river',-1,5],
  ['legacy_in_building',legBuilding.x,legBuilding.z]
]){
  const raw=JSON.stringify({version:1,city:'suzhou',birth:'pingjiang',choices:['shop'],walks:[null,{x:lx,z:lz,spent:4.5}]})
  const st=restore(raw)
  const snapped=map.snap([lx,lz])
  const p=map.path(snapped,[city.sites.studio.x,city.sites.studio.z])
  const walkoutOk=p.length>=2&&Math.hypot(p.at(-1)[0]-city.sites.studio.x,p.at(-1)[1]-city.sites.studio.z)<0.2
  saveTests.legacyWalks.push({label,lx:+lx.toFixed(2),lz:+lz.toFixed(2),snapped:[+snapped[0].toFixed(2),+snapped[1].toFixed(2)],energy:+st.energy.toFixed(2),walkoutOk})
  if(!walkoutOk)record('E','FAIL',`Legacy walk coord ${label} failed to walk out`,{lx,lz,snapped})
}
const badPayloads=[
  ['invalid_json','{not json'],
  ['wrong_version',JSON.stringify({version:2,city:'suzhou',birth:'gusu',choices:[]})],
  ['wrong_city',JSON.stringify({version:1,city:'nanjing',birth:'gusu',choices:[]})],
  ['unknown_birth',JSON.stringify({version:1,city:'suzhou',birth:'mars',choices:[]})],
  ['walks_len_mismatch',JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:['shop'],walks:[null]})],
  ['oob_x_low',JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:[],walks:[{x:-95,z:0,spent:1}]})],
  ['oob_x_high',JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:[],walks:[{x:115,z:0,spent:1}]})],
  ['oob_z_low',JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:[],walks:[{x:0,z:-75,spent:1}]})],
  ['oob_z_high',JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:[],walks:[{x:0,z:75,spent:1}]})],
  ['spent_zero',JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:[],walks:[{x:0,z:0,spent:0}]})],
  ['spent_negative',JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:[],walks:[{x:0,z:0,spent:-2}]})],
  ['spent_over_energy',JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:[],walks:[{x:0,z:0,spent:95}]})],
  ['non_finite_coord',JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:[],walks:[{x:null,z:0,spent:1}]})],
  ['walk_after_ending',JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:['home','home','home'],walks:[null,null,null,{x:-43,z:-24,spent:1}]})]
]
for(const [label,payload] of badPayloads){
  let threw=false
  try{restore(payload)}catch{threw=true}
  saveTests.badSaves.push({label,rejected:threw})
  if(!threw)record('E','FAIL',`Bad save "${label}" was NOT rejected!`)
}

const failCount=findings.filter(f=>f.severity==='FAIL').length
const warnCount=findings.filter(f=>f.severity==='WARN').length
const report={
  summary:{failCount,warnCount,pass:failCount===0},
  hashes:{pass:hashes.pass,filesMatched:hashes.filesMatched,filesTotal:hashes.filesTotal,independentBuild:hashes.independentBuild},
  A:{mathOk:aMathOk,hasOrbitExport,hasMiddleRightShift},
  B:{
    docMissingKeywords:missingKeywords,
    pavement:{tiles:fastGround.stats.tiles,bruteTiles:brute.count,buckets:fastGround.stats.buckets,wide:fastGround.stats.wide,avgChecks,maxPaveDiff,fastBuildMs,fastQueryMs,bruteQueryMs},
    walkingMap:{bounds:map.bounds,cells:map.stats.cells,buildMs:walkBuildMs,oobErrors,routeChecks},
    followShadow:shadowTests
  },
  C:{
    legacyHouseTris:legacyHouse.triangles,
    maxBoundsExceed:+maxBoundsExceed.toFixed(5),
    badDirsRejected,
    prototypes:protoReport,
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
    pairOverlaps,
    xiangmenHitsCount:xiangmenHits.length,
    gardenHitsCount:gardenHits.length,
    gateHitsCount:gateHits.length,
    roadIntrusionCount:roadIntrusions.length,
    gardenDoorway:{gardenDoorwayAllowed,gardenBranchClear,westWallBlockingDoor:westWallBlockingDoor.length},
    presetBlockedRoutesCount:presetBlockedRoutes.length,
    wallMerlonsAt182,
    wallZRange:[+wallZMin.toFixed(2),+wallZMax.toFixed(2)],
    gateStandalone,
    ganjiangBridgeCheck,
    southMoatBankStonesHuxi,
    southMoatHuxiSamples,
    eastMoatWaterside,
    roadTreeIntrusionCount:roadTreeIntrusions.length,
    waterTreeIntrusionCount:waterTreeIntrusions.length,
    waterTreeIntrusions,
    buildingTreeIntrusionCount:buildingTreeIntrusions.length,
    buildingTreeIntrusions:buildingTreeIntrusions.slice(0,10),
    curveSpans,
    bridgeOffsets,
    allowedKeyPts,
    counterResults,
    bldCounter
  },
  E:{
    shoeAuditSummary:{
      totalSamples:shoeAudit.length,
      worstPaveGap:+Math.max(...shoeAudit.map(s=>s.maxPaveGap)).toFixed(6),
      worstTrueGap:+Math.max(...shoeAudit.map(s=>s.maxTrueGap)).toFixed(6),
      huxiLawn1:shoeAudit.find(s=>s.name==='湖西绿地草坪'),
      huxiLawn2:shoeAudit.find(s=>s.name==='东方之门广场草坪'),
      gardenDoor:shoeAudit.find(s=>s.name==='园林西门洞'),
      ganjiangRenmin:shoeAudit.find(s=>s.name==='人民路干将桥中'),
      ganjiangLindun:shoeAudit.find(s=>s.name==='临顿路干将桥中')
    },
    snapTests,
    saveTests
  },
  findings
}
writeFileSync(`${qaDir}/audit.json`,JSON.stringify(report,null,2)+'\n')
console.log(`\nAUDIT COMPLETE: fail=${failCount}, warn=${warnCount}, totalBuildings=${plots.length}, batches=${town.children.length}, tris=${totalTris}, gusuMaxY=${gusuActualMaxY.toFixed(3)}`)
if(failCount>0)process.exitCode=1
