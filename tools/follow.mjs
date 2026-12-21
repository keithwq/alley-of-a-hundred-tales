import {chromium} from 'playwright'
import {existsSync,mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {saveKey,preview,restore} from '../src/life.mjs'
import {depart} from '../src/travel.mjs'
import {city} from '../maps/suzhou/city.mjs'

const dir=process.argv[2]||'output/sdd/SZ-01/SZ-01-04/r01'
const file=pathToFileURL(process.argv[3]||dir+'/index.html').href
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:existsSync(chromium.executablePath())?undefined:'chrome',args:['--enable-unsafe-swiftshader']})
const report={errors:[],external:[],runs:{}}
const seed=JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:['shop']})
const shop=restore(seed)
const {trip}=depart(shop,preview(shop,'studio'))
try{
  for(const mode of ['mouse','keyboard','touch','landmark','locate']){
    const touch=['touch','locate'].includes(mode)
    const viewport=touch?{width:390,height:844}:{width:1536,height:1024}
    const p=await browser.newPage({viewport,hasTouch:touch,offline:true})
    p.on('pageerror',e=>report.errors.push(String(e)))
    p.on('request',r=>{if(!r.url().startsWith('file:'))report.external.push(r.url())})
    await p.addInitScript(([key,raw])=>{
      localStorage.setItem(key,raw)
      const queue=[]
      window.requestAnimationFrame=fn=>queue.push(fn)
      window.tick=ms=>queue.splice(0).forEach(fn=>fn(ms))
    },[saveKey,seed])
    await p.goto(file)
    const click=q=>p.evaluate(q=>document.querySelector(q).click(),q)
    for(const q of ['#places','[data-id=studio]','#act'])await click(q)
    const step=t=>p.evaluate(ms=>window.tick(ms),trip.duration*t)
    const run=report.runs[mode]={}
    const take=async(name,shot=false)=>{
      const s=run[name]=await p.evaluate(key=>{
        const main=document.querySelector('main'),data=document.querySelector('canvas').dataset
        return {size:[innerWidth,innerHeight],view:JSON.parse(data.view),projection:JSON.parse(data.projection),
          position:[+main.dataset.x,+main.dataset.z],following:main.hasAttribute('data-following'),
          moving:main.hasAttribute('data-traveling'),wide:!document.querySelector('#atlas-pins').hidden,
          label:document.querySelector('#viewpoint').textContent,save:localStorage.getItem(key)}
      },saveKey)
      if(shot)await p.screenshot({path:dir+'/'+mode+'-'+name+'.jpg',type:'jpeg',quality:92})
      assert.deepEqual(JSON.parse(s.save).choices,['shop','studio'])
      assert.equal(s.save,run.start.save)
      return s
    }
    const bridgeT=(city.water.pingjiang[0]-city.sites.shop.x)/(city.sites.studio.x-city.sites.shop.x)
    function tracked(s){
      assert(s.following&&s.moving&&!s.wide)
      assert(s.projection.every(x=>Math.abs(x)<.001))
      assert.deepEqual([s.view[0],s.view[2]],s.position)
      assert.notEqual(s.position[0],city.sites.studio.x)
    }
    await step(0)
    tracked(await take('start',mode==='locate'))
    await step(.22)
    const before=await take('before',mode==='touch')
    tracked(before)
    if(mode==='mouse'){
      await p.mouse.move(740,455)
      await p.mouse.down()
      await p.mouse.move(900,395)
      await p.mouse.up()
    }else if(mode==='keyboard')await p.keyboard.press('e')
    else if(mode==='touch'){
      const cdp=await p.context().newCDPSession(p)
      const pinch=(type,d)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{x:190-d,y:404,id:0},{x:190+d,y:404,id:1}]:[]})
      await pinch('touchStart',50);await pinch('touchMove',90);await pinch('touchEnd',0)
      await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-following'),null,{polling:50,timeout:4000})
    }else if(mode==='landmark'){
      await click('#nav')
      await click('[data-target=gate]')
    }else{
      await p.setViewportSize({width:844,height:390})
      await p.waitForFunction(()=>document.querySelector('canvas').width===844,null,{polling:50,timeout:4000})
      const rotated=await take('rotated',true)
      tracked(rotated)
      assert.deepEqual(before.position,rotated.position)
      await click('#nav');await click('[data-target=wide]')
    }
    const free=await take('free',touch)
    assert(!free.following&&free.moving)
    assert.notDeepEqual(free.view,before.view)
    if(mode==='landmark')assert.match(free.label,/东方之门/)
    if(mode==='locate')assert(free.wide)
    await step(.52)
    const later=await take('later')
    assert.deepEqual(later.view,free.view)
    assert.notDeepEqual(later.position,free.position)
    if(mode==='locate'){
      await click('#locate')
      const resumed=await take('resumed',true)
      tracked(resumed)
      assert.deepEqual(resumed.position,later.position)
      await step(bridgeT)
      tracked(await take('bridge',true))
    }
    await step(1)
    const end=await take('end')
    assert.deepEqual(end.position,[city.sites.studio.x,city.sites.studio.z])
    assert(!end.moving)
    if(mode==='locate')assert(end.projection.every(v=>Math.abs(v)<.001))
    else assert.deepEqual(end.view,free.view)
    console.log('OK',mode)
    await p.close()
  }
  assert.deepEqual(report.errors,[])
  assert.deepEqual(report.external,[])
  report.pass=true
}finally{
  writeFileSync(dir+'/follow.json',JSON.stringify(report,null,2)+'\n')
  await browser.close()
}
