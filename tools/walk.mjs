import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {saveKey,restore} from '../src/life.mjs'
import {WALK_UNITS_PER_ENERGY,stroll} from '../src/walk.mjs'
import {city} from '../maps/suzhou/city.mjs'

const dir=process.argv[2]||'output/sdd/SZ-01/SZ-01-08/r02'
const entry=process.argv[3]||dir+'/index.html'
mkdirSync(dir,{recursive:true})
const result={entry,hash:createHash('sha256').update(readFileSync(entry)).digest('hex'),runs:[],errors:[],external:[]}
const browser=await chromium.launch({channel:existsSync(chromium.executablePath())?undefined:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  for(const [width,height,touch] of [[1280,800,false],[390,844,true],[844,390,true]]){
    const p=await browser.newPage({viewport:{width,height},hasTouch:touch,offline:true})
    const run={width,height,touch,steps:[]}
    result.runs.push(run)
    p.on('pageerror',e=>result.errors.push(String(e)))
    p.on('console',m=>{if(m.type()==='error')result.errors.push(m.text())})
    p.on('request',r=>{if(!r.url().startsWith('file:'))result.external.push(r.url())})
    // 推进页面动画时钟以截取中途的原图。地图操作使用鼠标及模拟触屏事件。
    await p.addInitScript(()=>{
      let queue=[]
      window.requestAnimationFrame=fn=>queue.push(fn)
      let now=0
      window.advance=ms=>{
        now+=ms
        const callbacks=queue
        queue=[]
        for(const f of callbacks)f(now)
      }
    })
    await p.goto(pathToFileURL(entry).href)
    const seed=async raw=>{
      await p.evaluate(([k,r])=>localStorage.setItem(k,JSON.stringify(r)),[saveKey,raw])
      await p.reload()
    }
    const original={city:'suzhou',version:1,birth:'gusu',choices:['shop']}
    await seed(original)
    const step=ms=>p.evaluate(ms=>window.advance(ms),ms)
    const state=async(name,picture=false)=>{
      const a=await p.evaluate(key=>{
        const m=document.querySelector('main'),canvas=document.querySelector('canvas')
        return {pos:[+m.dataset.x,+m.dataset.z],moving:m.hasAttribute('data-walking'),trip:m.hasAttribute('data-traveling'),
          view:JSON.parse(canvas.dataset.view),projection:JSON.parse(canvas.dataset.projection),
          stats:document.querySelector('#stats').innerText,clock:document.querySelector('#clock').innerText,
          note:document.querySelector('#note').innerText,save:JSON.parse(localStorage.getItem(key))}
      },saveKey)
      run.steps.push({name,...a})
      if(picture)await p.screenshot({path:dir+'/'+width+'-'+name+'.jpg',type:'jpeg',quality:92})
      return a
    }
    const button=q=>p.evaluate(q=>document.querySelector(q).click(),q)
    const locate=()=>button('#locate')
    const click=async(x,z,y=.06)=>{
      const [px,py]=await p.evaluate(([x,z,y])=>{
        const [cx,cy,cz,span,yaw,elev]=JSON.parse(document.querySelector('canvas').dataset.view)
        const a=yaw*Math.PI/180,b=elev*Math.PI/180
        const u=innerWidth/2+((x-cx)*Math.cos(a)-(z-cz)*Math.sin(a))*innerWidth/span
        const v=innerHeight/2+(((x-cx)*Math.sin(a)+(z-cz)*Math.cos(a))*Math.sin(b)-(y-cy)*Math.cos(b))*innerWidth/span
        return [u,v]
      },[x,z,y])
      const el=await p.evaluate(([u,v])=>document.elementFromPoint(u,v)?.tagName,[px,py])
      assert.equal(el,'CANVAS','落点不在画布 '+[px,py,el])
      run.steps.push({click:[px,py],goal:[x,z]})
      if(touch)await p.touchscreen.tap(px,py)
      else await p.mouse.click(px,py)
    }
    const first=await state('open')
    if(touch){
      const cdp=await p.context().newCDPSession(p)
      const gesture=(type,d)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{x:width/2-d,y:height/2,id:1},{x:width/2+d,y:height/2,id:2}]:[]})
      await gesture('touchStart',40);await gesture('touchMove',70);await gesture('touchEnd',0)
    }else{
      for(const button of ['left','right']){
        await p.mouse.move(500,390);await p.mouse.down({button})
        await p.mouse.move(650,450,{steps:2});await p.mouse.up({button})
      }
    }
    await step(0);await step(5000)
    const camera=await state('camera')
    assert.deepEqual(camera.save,first.save)
    assert.notDeepEqual(camera.view,first.view)
    assert(!camera.moving)
    const shopX=city.sites.shop.x,studioX=city.sites.studio.x,bridgeX=city.water.pingjiang[0]
    await locate()
    await click(shopX+3.5,0)
    await step(0);await step(350)
    const middle=await state('walk',true)
    assert(middle.moving&&middle.pos[0]>shopX&&middle.pos[0]<shopX+3.5)
    assert.deepEqual(middle.save.choices,['shop'])
    await click(shopX-1.8,0)
    await step(0)
    const turned=await state('turn')
    assert.deepEqual(turned.pos,middle.pos)
    await step(6000);await step(6000)
    const stop=await state('stop',true)
    assert(!stop.moving&&Math.abs(stop.pos[0]-(shopX-1.8))<.14)
    const cost=(Math.hypot(middle.pos[0]-shopX,middle.pos[1])+Math.hypot(stop.pos[0]-middle.pos[0],stop.pos[1]-middle.pos[1]))/WALK_UNITS_PER_ENERGY
    assert(Math.abs(stop.save.walks[1].spent-cost)<.001)
    assert.equal(stop.clock,first.clock)
    assert.equal(restore(JSON.stringify(stop.save)).cash,78)
    await p.reload()
    const reload=await state('reloaded')
    assert.deepEqual(reload.pos,stop.pos)
    assert.equal(reload.stats,stop.stats)
    await button('#nav');await button('[data-target=studio]')
    await click(studioX,0,.045)
    const leg=stroll([stop.pos,[studioX,0]],90)
    const toBridge=(bridgeX-stop.pos[0])/(studioX-stop.pos[0])*leg.duration
    await step(0);await step(toBridge)
    const bridge=await state('bridge',true)
    assert(bridge.moving&&Math.abs(bridge.pos[0]-bridgeX)<.2&&Math.abs(bridge.pos[1])<.15)
    await locate()
    const centered=await state('locate')
    assert(centered.projection.every(n=>Math.abs(n)<.001))
    await step(12000)
    const east=await state('arrive',true)
    assert(Math.abs(east.pos[0]-studioX)<.15&&!east.moving)
    assert(east.projection.every(n=>Math.abs(n)<.001))
    await button('#places');await button('[data-id=wall]');await button('#back')
    assert.deepEqual((await state('cancel')).save,east.save)
    await button('#places');await button('[data-id=wall]');await button('#act')
    const start=await state('activity')
    assert.deepEqual(start.pos,east.pos)
    assert(start.trip)
    await step(0);await step(10000)
    const wall=await state('wall')
    assert.deepEqual(wall.save.choices,['shop','wall'])
    assert.deepEqual(wall.pos,[city.sites.wall.x,city.sites.wall.z])
    await p.reload()
    assert.equal((await state('afterActionReload')).stats,wall.stats)
    if(!touch){
      const initial=restore(JSON.stringify(original))
      await seed({...original,walks:[null,{x:shopX,z:0,spent:initial.energy-.5}]})
      assert.match((await state('lowEnergy')).stats,/精力 0\.5\s/)
      await click(shopX+4.5,0)
      await step(0);await step(5000)
      const tired=await state('tired',true)
      assert.match(tired.stats,/精力 0\s/)
      assert(Math.abs(tired.pos[0]-(shopX+.5*WALK_UNITS_PER_ENERGY))<.02)
      await click(shopX+1,0)
      assert(!(await state('blocked')).moving)
      await button('#places');await button('[data-id=home]');await button('#act')
      await step(0);await step(10000)
      assert.match((await state('rest')).stats,/精力 100/)
    }
    console.log(width,'OK',stop.pos,stop.stats,east.stats)
    await p.close()
  }
  assert.deepEqual(result.errors,[])
  assert.deepEqual(result.external,[])
  result.pass=true
}finally{
  writeFileSync(dir+'/walk.json',JSON.stringify(result,null,2)+'\n')
  await browser.close()
}
