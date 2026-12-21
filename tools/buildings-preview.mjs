import {build} from 'esbuild'
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync,existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {clayKit} from '../clay/kit.mjs'
import {architecture,PROTOTYPES} from '../maps/suzhou/buildings.mjs'

const outDir=process.argv[2]||'qa/sdd/SZ-02/SZ-02-03/r01'
const tmpDir='output/sdd/SZ-02/SZ-02-03/r01/preview'
mkdirSync(outDir,{recursive:true})
mkdirSync(tmpDir,{recursive:true})

// 先采集 8 类单栋统计与 1,200 栋混合压测结果并写入 JSON 证据。
function measure(fn){
  const kit=clayKit()
  const info=fn(architecture(kit))
  const g=kit.finish('m')
  let tris=0,inst=0
  for(const m of g.children){tris+=m.count*m.geometry.index.count/3;inst+=m.count}
  return {batches:g.children.length,instances:inst,triangles:tris,info}
}
const legacy=measure(a=>a.house(0,0))
const perType={}
for(const k of Object.keys(PROTOTYPES))perType[k]=measure(a=>a[k](0,0))
perType.office_stepped=measure(a=>a.office(0,0,{variant:'stepped'}))
perType.office_curved=measure(a=>a.office(0,0,{variant:'curved'}))
perType.walkup_6f_pitch=measure(a=>a.walkup(0,0,{floors:6,roof:'pitch'}))
const stress=measure(a=>{
  const dirs=[0,90,180,270]
  for(let i=0;i<1200;i++){
    const x=(i%40)*6.5,z=Math.floor(i/40)*6.5,dir=dirs[i%4],r=i%100
    if(r<30)a.courtyard(x,z,{dir,gable:i%2?'guanyin':'hard'})
    else if(r<48)a.shophouse(x,z,{dir})
    else if(r<60)a.waterside(x,z,{dir})
    else if(r<74)a.walkup(x,z,{dir,floors:3+i%4,roof:i%3?'flat':'pitch'})
    else if(r<82)a.commercial(x,z,{dir,floors:2+i%3})
    else if(r<85)a.complex(x,z,{dir,towers:2+i%2})
    else if(r<92)a.office(x,z,{dir,variant:['chamfer','stepped','curved'][i%3]})
    else a.highrise(x,z,{dir,floors:8+i%6})
  }
})
const summary={legacyHouse:legacy,perType,stress1200:{batches:stress.batches,instances:stress.instances,triangles:stress.triangles}}
writeFileSync(join(outDir,'stats.json'),JSON.stringify(summary,null,2)+'\n')

// 组装离线 WebGL 预览页，用同一套 clay/kit 材质与光照拍摄多角度对比图。
const entrySource=`
import * as T from 'three'
import {clayKit,light,followShadow,texture,recipe} from './clay/kit.mjs'
import {architecture} from './maps/suzhou/buildings.mjs'

const canvas=document.querySelector('canvas')
const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
renderer.setPixelRatio(1)
renderer.setSize(1536,1024,false)
const scene=new T.Scene()
const camera=new T.OrthographicCamera(-20,20,13.33,-13.33,.1,260)
const sun=light(scene,renderer)

const kit=clayKit(),a=architecture(kit),p=recipe.suzhou.palette
// 分区展示台：左侧姑苏 5 类（真实留空水渠展现枕水驳岸与河埠头），北侧四向验证，东侧湖西 3 类互不遮挡
kit.box(p.aqua,0,-.66,0,150,.72,110,.08)
kit.box(p.path,-24,-.36,-8,68,.72,30,.08)
kit.box(p.path,-24,-.36,12.5,68,.72,6,.08)
kit.box(p.path,16,-.36,0,56,.72,56,.08)
kit.box('#bf9d86',-22,.02,2.8,44,.06,2.1,.04)

// 姑苏 5 类排布（正面朝南 +z，枕水民居临水渠边）
a.courtyard(-36,0,{dir:0,gable:'guanyin'})
a.courtyard(-31.5,0,{dir:0,gable:'hard',paint:'#f4e2c2'})
a.shophouse(-27,0,{dir:0,accent:'#dc5736'})
a.waterside(-22.2,5.6,{dir:0,pier:true})
a.walkup(-16.2,0,{dir:0,floors:4,roof:'flat'})
a.walkup(-10.4,0,{dir:0,floors:6,roof:'pitch',paint:'#dfc7b3'})
a.commercial(-4.4,0,{dir:0,floors:3})

// 四向朝向（0/90/180/270°）展示（z = -14）
a.courtyard(-30,-14,{dir:0}); a.shophouse(-24,-14,{dir:90})
a.waterside(-18,-14,{dir:180}); a.walkup(-12,-14,{dir:270,floors:4})

// 湖西 3 类展示区（东侧 x = 14..46，与姑苏完全分镜）
a.complex(16,0,{dir:0,towers:3})
a.office(26,0,{dir:0,variant:'chamfer'})
a.office(32,0,{dir:0,variant:'stepped'})
a.office(38,0,{dir:0,variant:'curved'})
a.highrise(44.5,0,{dir:0,floors:10})

const root=kit.finish('preview')
for(const m of root.children)texture(m.material)
scene.add(root)

window.shoot=(x,y,z,span,yaw,elev)=>{
  const e=elev*Math.PI/180,ay=yaw*Math.PI/180,h=span/(1536/1024)
  const look=new T.Vector3(x,y,z)
  camera.position.set(Math.cos(e)*Math.sin(ay),Math.sin(e),Math.cos(e)*Math.cos(ay)).multiplyScalar(100).add(look)
  camera.lookAt(look)
  Object.assign(camera,{left:-span/2,right:span/2,top:h/2,bottom:-h/2})
  camera.updateProjectionMatrix()
  followShadow(sun,look,{width:span,height:h,elevation:elev},renderer,true)
  renderer.render(scene,camera)
}
window.shoot(-20,1.8,1.5,42,14,34)
`
const {outputFiles}=await build({stdin:{contents:entrySource,resolveDir:process.cwd(),loader:'js'},bundle:true,write:false,format:'iife',target:'es2022'})
const html=`<!doctype html><meta charset="utf-8"><style>html,body,canvas{margin:0;width:100%;height:100%;display:block;overflow:hidden}</style><canvas></canvas><script>${outputFiles[0].text.replaceAll('</script','<\\/script')}</script>`
const entryPath=join(tmpDir,'preview.html')
writeFileSync(entryPath,html)

const browser=await chromium.launch({channel:existsSync(chromium.executablePath())?undefined:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1536,height:1024},offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(pathToFileURL(entryPath).href)
  await page.waitForFunction(()=>typeof window.shoot==='function')
  const shots=[
    ['gusu-front.jpg',[-20.5,1.8,1.8,41,14,34]],
    ['gusu-back-rotations.jpg',[-21,1.6,-14,30,210,36]],
    ['huxi-towers.jpg',[30,4.5,0,41,18,30]]
  ]
  for(const [name,args] of shots){
    await page.evaluate(a=>window.shoot(...a),args)
    await page.screenshot({path:join(outDir,name),type:'jpeg',quality:90})
  }
  if(errors.length)throw Error('预览页错误: '+errors.join('; '))
  console.log('preview OK',shots.map(s=>s[0]),summary.stress1200)
}finally{
  await browser.close()
}
