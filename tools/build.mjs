import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {model} from '../maps/suzhou/model.mjs'
import {verify} from '../maps/suzhou/verify.mjs'
import {city,landmarks} from '../maps/suzhou/city.mjs'
const dir=process.argv[2]||'output/build'
mkdirSync(dir,{recursive:true})
verify(city)
const hash=b=>createHash('sha256').update(b).digest('hex')
globalThis.FileReader=class{
  async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}
}
const source=model()
const glb=await new GLTFExporter().parseAsync(source,{binary:true})
const loaded=await new GLTFLoader().parseAsync(glb,'')
function inspect(root){
  const groups=[]
  root.traverse(o=>{
    if(!o.isMesh)return
    if(!o.isInstancedMesh||!o.instanceColor||!o.geometry.index)throw Error('缺少实例色或索引')
    const digest=createHash('sha256')
    for(const a of [o.geometry.attributes.position,o.geometry.attributes.normal,o.geometry.index,o.instanceColor]){
      if(!a.array.every(Number.isFinite))throw Error('非数值几何')
      digest.update(a.array)
    }
    groups.push({name:o.name,count:o.count,triangles:o.count*o.geometry.index.count/3,hash:digest.digest('hex'),matrix:o.instanceMatrix.array})
  })
  return groups
}
const a=inspect(source),b=inspect(loaded.scene)
if(!a.length||a.length!==b.length)throw Error('网格数变化')
let max=0
a.forEach((v,i)=>{
  const w=b[i]
  if(v.name!==w.name||v.count!==w.count||v.hash!==w.hash)throw Error('重导入不一致 '+v.name)
  v.matrix.forEach((n,k)=>{max=Math.max(max,Math.abs(n-w.matrix[k]))})
})
if(!(max<.0001))throw Error('实例位姿误差 '+max)
const thumbnails=Object.fromEntries(Object.keys(landmarks).map(id=>[
  id,'data:image/jpeg;base64,'+read('src/landmarks/'+id+'.jpg').toString('base64')
]))
const {outputFiles}=await build({define:{LANDMARK_SHOTS:JSON.stringify(thumbnails)},entryPoints:['src/main.mjs'],bundle:true,write:false,minify:true,format:'iife',legalComments:'inline',target:'es2022'})
const html=read('src/page.html','utf8').replace('/*style*/',()=>read('src/style.css','utf8'))
  .replace('/*app*/',()=>outputFiles[0].text.replaceAll('</script','<\\/script'))
  .replace('<!--license-->',()=>'<!--'+read('node_modules/three/LICENSE','utf8')+'-->')
write(join(dir,'suzhou.glb'),Buffer.from(glb))
write(join(dir,'index.html'),html)
if(!process.argv[2])write('index.html',html)
const report={city:city.id,instances:a.reduce((n,m)=>n+m.count,0),groups:a.length,triangles:a.reduce((n,m)=>n+m.triangles,0),max,glb:hash(Buffer.from(glb)),html:hash(html),bytes:{glb:glb.byteLength,html:Buffer.byteLength(html)}}
write(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n')
console.log(report)
