import {readFileSync as read,writeFileSync as write,mkdirSync,readdirSync,statSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {zipSync,unzipSync,strToU8,strFromU8} from 'fflate'
import assert from 'node:assert/strict'

const sha=b=>createHash('sha256').update(b).digest('hex')
const collect=(root)=>readdirSync(root).sort().flatMap(name=>{
  const f=root+'/'+name
  return statSync(f).isDirectory()?collect(f):[f]
})
const kit=['clay/README.md','clay/blender_clay.py','clay/kit.mjs','clay/pigments.blend','clay/recipe.json',
  'clay/refs/town-2.5d-v1.png','clay/refs/post-reference.png','clay/prompts/suzhou-01.txt']
const app=['README.md','review.html','index.html','package.json','package-lock.json','.gitignore','.gitattributes',
  ...kit,...['design','docs','maps','src','tests','tools','qa'].flatMap(collect)]
const report=JSON.parse(read('output/build/report.json'))
assert.equal(sha(read('index.html')),report.html,'请先重建网页')
assert.equal(sha(read('output/build/suzhou.glb')),report.glb,'请先重建模型')
assert(read('clay/prompts/suzhou-01.txt').equals(read('design/prompts/suzhou-01.txt')))
for(const [name,hash] of Object.entries(JSON.parse(read('clay/recipe.json')).refs)){
  assert.equal(sha(read('clay/refs/'+name)),hash)
}
for(const f of app.filter(f=>/\.(md|html)$/.test(f)&&f!=='index.html')){
  const links=read(f,'utf8').matchAll(/\]\(([^)]+)\)|(?:src|href)="([^"]+)"/g)
  for(const m of links){
    const destination=m[1]||m[2]
    if(/^(https?:|#)/.test(destination))continue
    const path=new URL(destination,new URL(f,'file:///')).pathname.slice(1)
    assert(app.includes(path)&&existsSync(path),f+' 缺少文件 '+path)
    if(kit.includes(f))assert(kit.includes(path),'单独制作包缺少文件 '+path)
  }
}
function pack(basename,files){
  const entries={},hashes={}
  for(const f of files)entries[f]=read(f)
  if(basename.endsWith('suzhou')){
    entries['output/build/suzhou.glb']=read('output/build/suzhou.glb')
    entries['output/build/report.json']=read('output/build/report.json')
  }
  for(const [path,bytes] of Object.entries(entries))hashes[path]=sha(bytes)
  entries['SHA256.json']=strToU8(JSON.stringify(hashes,null,2))
  const path='output/'+basename+'.zip'
  write(path,zipSync(entries,{level:6,mtime:new Date(2026,11,13,0,0,0)}))
  const bytes=read(path),unpacked=unzipSync(bytes)
  assert.deepEqual(Object.keys(unpacked).sort(),Object.keys(entries).sort())
  assert.deepEqual(JSON.parse(strFromU8(unpacked['SHA256.json'])),hashes)
  for(const [f,hash] of Object.entries(hashes))assert.equal(sha(unpacked[f]),hash,f)
  return {path,verifiedFiles:Object.keys(hashes).length,size:bytes.length,sha256:sha(bytes)}
}
mkdirSync('output',{recursive:true})
const packages=[pack('18city-clay',kit),pack('18city-suzhou',app)]
write('output/packages.json',JSON.stringify(packages,null,2)+'\n')
console.log(packages)
