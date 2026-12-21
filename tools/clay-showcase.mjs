// SZ-03-01 核心多要素胖润手捏黏土样片：生成离线可交互 showcase.html 并拍摄多角度原图供用户定调画风。
import {mkdirSync,writeFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {clayKit,recipe} from '../clay/kit.mjs'
import {clayCity,CLAY_COLORS} from '../maps/suzhou/clay-city.mjs'
import {person} from '../maps/suzhou/model.mjs'

const outDir=resolve(process.argv[2]||'output/sdd/SZ-03/SZ-03-01/r01')
const qaDir=resolve(process.argv[3]||'qa/sdd/SZ-03/SZ-03-01/r01')
mkdirSync(outDir,{recursive:true})
mkdirSync(qaDir,{recursive:true})

// 构建涵盖六大类 40+ 原型的多要素核心手捏黏土样片场景
function buildCleanShowcase(){
  const kit=clayKit(),{box,ball,rod}=kit
  const c=clayCity(kit),p=recipe.suzhou.palette
  const {cream,red,teal,gold,ink}=recipe.source.clay
  const placed=[]
  const add=(fn,...args)=>{const r=fn(...args);placed.push(r);return r}

  box(p.aqua,0,-.62,0,136,.66,98,.2)
  box(p.lake,48,-.58,0,48,.66,98,.2)
  box(p.path,-24,-.36,0,50,.72,80,.28)
  box(p.path,11,-.36,0,13,.72,80,.26)
  box(p.path,32.5,-.36,0,22,.72,80,.28)

  for(const [rx,hw] of [[2.8,2.1],[19.5,2.2]]){
    for(let z=-37;z<=37;z+=1.9){
      for(const s of [-1,1])box('#d9b690',rx+s*hw,-.16,z,.38,.48,1.75,.08)
      if(Math.abs(Math.round(z))%3===0){
        ball('#a4e3cc',rx+(z%2?.5:-.5),-.28,z,.24,.03,.08)
        ball(teal,rx+(z%2?-.6:.6),-.25,z+.6,.28,.05,.22)
        ball('#ff9386',rx+(z%2?-.6:.6),-.18,z+.6,.09,.08,.09)
      }
    }
  }
  for(let z=-37;z<=37;z+=1.9)box(p.stone,43.5,-.1,z,.52,.48,1.75,.08)

  box(p.road,-3,.01,0,96,.12,3.4,.08)
  box(p.road,-24,.01,0,3.4,.12,76,.08)
  box('#e6be92',-10.5,.01,-14,24,.12,2.6,.08)
  box('#e2bd91',6.6,.01,0,2.2,.12,72,.08)
  box(p.road,26.5,.01,0,3.2,.12,74,.08)
  for(let x=-44;x<=39;x+=3.2)if(Math.abs(x+24)>2.5&&Math.abs(x-2.8)>3&&Math.abs(x-19.5)>3)box('#fff0bb',x,.085,0,1.4,.02,.12,.02)
  for(const zx of [-27,-21,-1.2,15.5])for(let j=-2;j<=2;j++)box(cream,zx,.085,j*.55,.45,.03,.24,.02)

  add(c.stone_bridge,2.8,-14,{w:5.2,d:2.2})
  add(c.stone_bridge,2.8,0,{w:5.2,d:3.2})
  add(c.modern_bridge,19.5,0,{w:5.8,d:3.4})
  add(c.canal_life,2.8,-6.5);add(c.canal_life,2.8,11);add(c.canal_life,19.5,-11.5);add(c.canal_life,47.5,14)

  // 1. 乐桥枢纽 + 大公园 + 公共设施
  add(c.metro_hub,-29.2,-5.4,{dir:0})
  add(c.dept_store,-35,-16.5,{dir:0,color:CLAY_COLORS.apricot,accent:CLAY_COLORS.coral})
  add(c.suzhou_park,-14.5,10.8,{dir:0})
  add(c.library,-29.8,10.5,{dir:90})
  add(c.hospital,-41.5,9.5,{dir:0})
  add(c.campus_clock,-41,-5.2,{dir:0})
  add(c.civic_post_fire,-31,-26.8,{dir:0,mode:'post'})
  add(c.civic_post_fire,-41,-26.8,{dir:0,mode:'fire'})
  add(c.train_station,-14,-30.5,{dir:0})
  add(c.bus_stop,-15.5,3.1,{dir:0,color:teal})
  add(c.stadium,-42.5,-17.5,{dir:0})

  // 2. 观前商街 + 平江河畔 + 仁恒仓街 + 历史奇观
  add(c.noodle_shop,-14,-18.8,{dir:0})
  add(c.striped_shop,-19.3,-18.8,{dir:0,accent:teal})
  add(c.striped_shop,-8.7,-18.8,{dir:0,accent:gold})
  add(c.teahouse,-1.8,-18.8,{dir:90})
  add(c.cafe_bookstore,-1.8,-7.5,{dir:90,mode:'cafe'})
  add(c.cafe_bookstore,-1.8,6.5,{dir:90,mode:'book'})
  add(c.market_hall,-14.5,-6.4,{dir:0})
  add(c.cangjie_plaza,12.2,-10.5,{dir:270})
  add(c.city_gate,12.8,6.5,{dir:270})
  add(c.suzhou_museum,12.2,-26.2,{dir:270})
  add(c.pagoda,12.2,17.2,{dir:0,tiers:5,tilt:.18})
  add(c.garden_pavilion,-3.2,20.8,{dir:0})
  add(c.yellow_temple,-3.2,-30.5,{dir:0})
  add(c.shantang_arch,-24,-22,{dir:0})

  // 3. 民居 + 老新村 + 现代楼 + 红砖老厂 + 洁净工厂 + 物流 + BioBAY 产业园（全部正面或侧面向镜头，展示门窗、阳台、装卸货车与烟囱）
  add(c.suzhou_house,-13.5,24.8,{dir:0,gable:'guanyin'})
  add(c.suzhou_house,-18.8,24.8,{dir:0,gable:'matou'})
  add(c.old_walkup,-29.8,22.8,{dir:0,floors:4})
  add(c.modern_home,-41.2,22.8,{dir:0,floors:6})
  add(c.pocket_park,-29.8,31.5,{dir:0})
  add(c.old_factory,-41.2,33.2,{dir:0})
  add(c.clean_factory,-17.2,33.8,{dir:0})
  add(c.logistics_bay,-5.6,33.8,{dir:0})
  add(c.biobay_park,11.8,33.0,{dir:0})
  add(c.park_gateway,11.8,25.2,{dir:0})

  // 4. 胖圆金鸡湖现代区（东方之门正面面向观众展示完整弧拱剪影！）
  add(c.oriental_gate,35.2,7.4,{dir:0})
  add(c.huxi_clay_tower,32.2,-7.5,{dir:0,floors:6,tint:p.mint})
  add(c.huxi_clay_tower,38.6,-9.2,{dir:0,floors:7,tint:'#5fa8ae'})
  add(c.huxi_clay_tower,38.4,-1.5,{dir:0,floors:4,tint:'#89cbbd'})
  add(c.neighborhood_center,33.8,20.2,{dir:0})
  add(c.times_canopy,33.8,-20.8,{dir:0})
  add(c.eslite_steps,34.8,-31.2,{dir:0})
  add(c.theater_wheel,33.8,31.5,{dir:0,mode:'theater'})
  add(c.theater_wheel,41.8,24.2,{dir:270,mode:'wheel'})
  add(c.dushu_church,48.5,-20.5,{dir:0})

  // 街角暖绿草坪与花坛长椅，消除生硬空白地面
  for(const [gx,gz,gw,gd] of [[-14,-11.5,11,2.2],[-35,3.2,8,2.2],[12,-18.5,8,2.6],[32.5,14.2,9,2.2]]){
    box('#d8a974',gx,.1,gz,gw,.2,gd,.1);box('#9ec44e',gx,.2,gz,gw-.2,.14,gd-.2,.08)
  }

  // 满城多球胖树、垂条大柳树、绿丘、五瓣花坛与路灯
  for(const z of [-29,-21,-10,-5,5,13,22,29]){
    c.clay_tree(5.2,z,{willow:true,scale:.76,seed:z})
    c.clay_tree(22.4,z,{willow:true,scale:.86,seed:z+5})
  }
  for(const [tx,tz,s] of [
    [-21.2,-12,.84],[-21.2,5,.88],[-26.8,4,.84],[-8.2,3.4,.76],
    [-35,2.8,.86],[-47,-10,1.05],[-47,17,1.05],[24.5,-15,.86],[24.5,15,.9],
    [41.8,-15,.82],[41.8,15,.85],[16.2,14,.8],[16.2,-19,.8]
  ])c.clay_tree(tx,tz,{scale:s,seed:tx+tz})
  for(const [mx,mz] of [[-47,-35],[-47,38],[25,-36],[25,37]])c.green_mound(mx,mz,{w:6.4,d:5.2,h:1.25})
  for(const x of [-34,-18,-6,8.5,24.5,35]){
    rod(ink,x,.85,2.2,.06,1.65);ball('#ffdc83',x,1.72,2.2,.18)
  }

  const root=kit.finish('suzhou_clay_showcase')
  // 加入两个黏土主角与路人作直观人物尺度对照
  const hero=person(red,ink);hero.position.set(-14,.07,-14);root.add(hero)
  const pal=person('#f0a23b','#4b3629');pal.position.set(6.6,.07,-14);root.add(pal)
  return {scene:root,placed}
}

globalThis.FileReader=class{async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}}
const {scene,placed}=buildCleanShowcase()
let triangles=0,instances=0,batches=0
scene.traverse(o=>{
  if(o.isInstancedMesh){batches++;instances+=o.count;triangles+=o.count*o.geometry.index.count/3}
})
const glbBuf=Buffer.from(await new GLTFExporter().parseAsync(scene,{binary:true}))
const glbB64=glbBuf.toString('base64')
writeFileSync(outDir+'/showcase.glb',glbBuf)

// 打包离线单文件交互预览页 showcase.html（内嵌 Three.js + 黏土微粒着色 + 右键/左键转盘视角 + 分区一键跳看）
const entryJs=`
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {texture,light,recipe} from './clay/kit.mjs'

const views={
  all:{name:'全要素总览',x:0,z:0,span:96,yaw:12,elev:38},
  gusu:{name:'乐桥·大公园·观前·仓街',x:-6,z:-4,span:46,yaw:10,elev:35},
  civic:{name:'医院·校园·市图·苏博·古塔',x:-26,z:-12,span:46,yaw:14,elev:35},
  living:{name:'民居·老新村·工厂·BioBAY',x:-16,z:27,span:54,yaw:8,elev:34},
  huxi:{name:'胖圆湖西·东方之门·湖东',x:36,z:2,span:54,yaw:-18,elev:34}
}
let cur={...views.all}
const canvas=document.querySelector('canvas')
const renderer=new T.WebGLRenderer({canvas,antialias:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
renderer.outputColorSpace=T.SRGBColorSpace
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.08
const sc=new T.Scene()
sc.background=new T.Color(recipe.suzhou.background)
const sun=light(sc,renderer)
sun.shadow.camera.left=-72;sun.shadow.camera.right=72;sun.shadow.camera.top=72;sun.shadow.camera.bottom=-72
sun.shadow.camera.far=240;sun.shadow.camera.updateProjectionMatrix()
const cam=new T.OrthographicCamera(-40,40,30,-30,1,400)

function render(){
  const w=innerWidth,h=innerHeight,asp=w/h
  renderer.setSize(w,h,false)
  const sw=cur.span,sh=sw/asp,el=cur.elev*Math.PI/180,ya=cur.yaw*Math.PI/180
  const look=new T.Vector3(cur.x,.8,cur.z)
  cam.position.set(Math.cos(el)*Math.sin(ya),Math.sin(el),Math.cos(el)*Math.cos(ya)).multiplyScalar(140).add(look)
  cam.lookAt(look)
  Object.assign(cam,{left:-sw/2,right:sw/2,top:sh/2,bottom:-sh/2})
  cam.updateProjectionMatrix()
  renderer.render(sc,cam)
}

const bin=Uint8Array.from(atob(window.__GLB__),c=>c.charCodeAt(0)).buffer
const loaded=await new GLTFLoader().parseAsync(bin,'')
loaded.scene.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;texture(o.material)}})
sc.add(loaded.scene)
window.__setView=(k)=>{cur={...views[k]};render()}
window.__ready=true

let drag=null
canvas.addEventListener('contextmenu',e=>e.preventDefault())
canvas.addEventListener('pointerdown',e=>{drag={btn:e.button,shift:e.shiftKey,x:e.clientX,y:e.clientY,cur:{...cur}};canvas.setPointerCapture(e.pointerId)})
canvas.addEventListener('pointermove',e=>{
  if(!drag)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(drag.btn===2||drag.btn===1||drag.shift){
    cur.yaw=(drag.cur.yaw-dx*.3+360)%360
    cur.elev=Math.max(24,Math.min(70,drag.cur.elev+dy*.2))
  }else{
    const a=cur.yaw*Math.PI/180,s=cur.span/innerWidth
    cur.x=drag.cur.x-(dx*Math.cos(a)+dy*Math.sin(a))*s
    cur.z=drag.cur.z-(-dx*Math.sin(a)+dy*Math.cos(a))*s
  }
  render()
})
canvas.addEventListener('pointerup',()=>{drag=null})
canvas.addEventListener('wheel',e=>{e.preventDefault();cur.span=Math.max(18,Math.min(130,cur.span*(e.deltaY>0?1.12:.89)));render()},{passive:false})
addEventListener('resize',render)
const bar=document.getElementById('bar')
for(const [k,v] of Object.entries(views)){
  const b=document.createElement('button');b.textContent=v.name;b.dataset.v=k
  b.onclick=()=>{cur={...v};render()};bar.append(b)
}
render()
`
const bundled=await build({stdin:{contents:entryJs,resolveDir:process.cwd(),loader:'js'},bundle:true,format:'esm',minify:true,write:false})
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>SZ-03-01 胖润手捏黏土全要素定调样片</title>
<style>html,body,canvas{margin:0;width:100%;height:100%;overflow:hidden;display:block;font-family:system-ui,sans-serif}
#bar{position:fixed;top:14px;left:14px;display:flex;gap:8px;flex-wrap:wrap;z-index:2}
#bar button{border:0;border-radius:999px;padding:8px 14px;background:rgba(255,248,232,.92);color:#2d3d42;font-weight:600;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.14)}
#tip{position:fixed;bottom:14px;left:14px;padding:7px 14px;border-radius:999px;background:rgba(36,48,54,.78);color:#fff6e2;font-size:13px;z-index:2}
body.clean #bar,body.clean #tip{display:none}</style>
<div id="bar"></div><div id="tip">左键拖动平移 · 右键/Shift+左键转盘换视角 · 滚轮缩放</div><canvas></canvas>
<script>window.__GLB__="${glbB64}"</script><script type="module">${bundled.outputFiles[0].text}</script></html>`
writeFileSync(outDir+'/showcase.html',html)

// 拍摄 5 张高清晰多角度实拍原图
const browser=await chromium.launch({channel:existsSync(chromium.executablePath())?undefined:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const p=await browser.newPage({viewport:{width:1440,height:900},offline:true})
  await p.goto(pathToFileURL(outDir+'/showcase.html').href)
  await p.waitForFunction(()=>window.__ready)
  await p.evaluate(()=>document.body.classList.add('clean'))
  const shots=[
    ['all','01-overview.jpg'],
    ['gusu','02-gusu-street-park.jpg'],
    ['civic','03-civic-heritage.jpg'],
    ['living','04-living-factory-biobay.jpg'],
    ['huxi','05-huxi-lake-modern.jpg']
  ]
  for(const [k,file] of shots){
    await p.evaluate(v=>window.__setView(v),k)
    await p.waitForTimeout(200)
    await p.screenshot({path:qaDir+'/'+file,type:'jpeg',quality:90})
  }
}finally{await browser.close()}

const report={placed:placed.length,batches,instances,triangles:Math.round(triangles),htmlBytes:Buffer.byteLength(html),glbBytes:glbBuf.length}
writeFileSync(qaDir+'/stats.json',JSON.stringify(report,null,2)+'\n')
console.log('SZ-03-01 showcase:',report)
