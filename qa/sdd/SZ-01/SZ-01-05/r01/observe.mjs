import {chromium} from 'playwright'
import {writeFileSync,existsSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const here=fileURLToPath(new URL('.',import.meta.url)),file=new URL('unpacked/index.html',import.meta.url)
const out={html:createHash('sha256').update(readFileSync(file)).digest('hex'),runs:[],external:[],errors:[]}
const b=await chromium.launch({channel:existsSync(chromium.executablePath())?undefined:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  for(const [width,height] of [[390,844],[844,390],[1280,800],[1536,1024]]){
    const touch=width<1000
    const p=await b.newPage({viewport:{width,height},offline:true,hasTouch:touch})
    p.on('pageerror',e=>out.errors.push(String(e)))
    p.on('request',r=>{if(!r.url().startsWith('file:'))out.external.push(r.url())})
    const key='18city/suzhou/sample/1'
    await p.goto(file.href)
    await p.evaluate(k=>localStorage.setItem(k,JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:['shop']})),key)
    await p.reload()
    const tap=q=>touch?p.locator(q).tap():p.locator(q).click()
    await tap('#places');await tap('[data-id=studio]')
    await p.evaluate(()=>{
      const main=document.querySelector('main'),canvas=document.querySelector('canvas')
      window.samples=[]
      const observer=new MutationObserver(()=>{
        const x=+main.dataset.x,z=+main.dataset.z
        const moving=main.hasAttribute('data-traveling')
        const sample={x,z,moving,following:main.hasAttribute('data-following'),projection:JSON.parse(canvas.dataset.projection),ms:Math.round(performance.now())}
        if(moving&&x>-17&&x<-1.61&&!window.photo){
          sample.captured=true
          window.photo=canvas.toDataURL('image/jpeg',.94)
        }
        window.samples.push(sample)
      })
      observer.observe(main,{attributes:true,attributeFilter:['data-x','data-traveling']})
    })
    await tap('#act')
    await p.locator('main:not([data-traveling])').waitFor({timeout:20000})
    const {samples,photo,save}=await p.evaluate(k=>({samples:window.samples,photo:window.photo,save:localStorage.getItem(k)}),key)
    out.runs.push({width,height,touch,samples,save})
    assert.equal(samples[0].x,-19)
    assert.equal(samples.at(-1).x,-1.6)
    assert(samples.every(a=>a.z===0&&a.projection.every(v=>Math.abs(v)<.001)&&(!a.moving||a.following)))
    assert(samples.some(a=>a.captured))
    writeFileSync(here+width+'-transit.jpg',Buffer.from(photo.split(',')[1],'base64'))
    assert.deepEqual(JSON.parse(save).choices,['shop','studio'])
    await p.reload()
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),save)
    assert.equal(await p.locator('main').getAttribute('data-x'),'-1.6')
    console.log(width,samples.length,'positions, captured at',samples.find(a=>a.captured).x,'reloaded OK')
    await p.close()
  }
  assert.deepEqual(out.external,[])
  assert.deepEqual(out.errors,[])
  out.pass=true
}finally{
  writeFileSync(here+'observe.json',JSON.stringify(out,null,2)+'\n')
  await b.close()
}
