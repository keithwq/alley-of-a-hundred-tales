import {build} from 'esbuild'
import {chromium} from 'playwright'
import {existsSync,mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const dir=process.argv[2]||'output/sdd/SZ-01/SZ-01-02/r01'
mkdirSync(dir,{recursive:true})
await build({bundle:true,outfile:dir+'/walker.js',stdin:{resolveDir:process.cwd(),contents:`
  import * as T from 'three'
  import {walker} from './src/walker.mjs'
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,50)
  const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
  renderer.setSize(512,512)
  renderer.shadowMap.enabled=true
  document.body.appendChild(renderer.domElement)
  camera.position.set(4,2,5)
  camera.lookAt(0,.79,0)
  const light=new T.DirectionalLight(0xffefd7,2.3)
  light.position.set(3,6,3)
  light.castShadow=true
  const ground=new T.Mesh(new T.PlaneGeometry(40,40),new T.MeshStandardMaterial({color:0xf5e9ce}))
  ground.rotation.x=-Math.PI/2
  ground.receiveShadow=true
  const {hero,pose}=walker()
  scene.add(hero,ground,light,new T.HemisphereLight(0xfff9ef,0xc5afbc,1.8))
  window.frame=([yaw,t])=>{
    pose(yaw,t)
    renderer.render(scene,camera)
    const beads=hero.getObjectByName('bead')
    return [0,3].map(i=>{
      const m=new T.Matrix4()
      beads.getMatrixAt(i,m)
      return {z:m.elements[14],bottom:beads.geometry.boundingBox.clone().applyMatrix4(m).min.y}
    })
  }
  hero.getObjectByName('bead').geometry.computeBoundingBox()
`}})
writeFileSync(dir+'/walker.html','<!doctype html><body style="margin:0"><script src="walker.js"></script>')
const browser=await chromium.launch({channel:existsSync(chromium.executablePath())?undefined:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:512,height:512},offline:true})
  await page.goto(pathToFileURL(dir+'/walker.html').href)
  const result={}
  for(const [name,args] of [['still',[0,null]],['step',[0,.12]],['turn',[Math.PI/2,.62]]]){
    result[name]=await page.evaluate(a=>window.frame(a),args)
    await page.screenshot({path:dir+'/'+name+'.png'})
  }
  writeFileSync(dir+'/feet.json',JSON.stringify(result,null,2)+'\n')
  console.log(result)
}finally{await browser.close()}
