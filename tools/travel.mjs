import {chromium} from 'playwright'
import {mkdirSync,writeFileSync,existsSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {saveKey,preview,restore,time} from '../src/life.mjs'
import {depart} from '../src/travel.mjs'
import {city} from '../maps/suzhou/city.mjs'

const dir=process.argv[2]||'output/sdd/SZ-01/SZ-01-03/r01'
const file=pathToFileURL(process.argv[3]||dir+'/index.html').href
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:existsSync(chromium.executablePath())?undefined:'chrome',args:['--enable-unsafe-swiftshader']})
const report={errors:[],requests:[]}
try{
  const p=await browser.newPage({viewport:{width:1120,height:660},offline:true})
  p.on('pageerror',e=>report.errors.push(String(e)))
  p.on('request',r=>{if(!r.url().startsWith('file:'))report.requests.push(r.url())})
  // 只控制页面帧时钟，不修改应用状态或渲染器。截图来自同一个本地入口。
  await p.addInitScript(key=>{
    const queue=[]
    window.requestAnimationFrame=fn=>queue.push(fn)
    window.tick=ms=>queue.splice(0).forEach(fn=>fn(ms))
    window.read=()=>({
      choices:JSON.parse(localStorage.getItem(key)).choices,
      clock:document.querySelector('#clock').innerText,stats:document.querySelector('#stats').innerText,
      moving:document.querySelector('main').hasAttribute('data-traveling'),
      coords:['x','z'].map(a=>Number(document.querySelector('main').dataset[a])),
      disabled:document.querySelector('#places').disabled,
      queued:queue.length
    })
  },saveKey)
  const click=q=>p.evaluate(q=>document.querySelector(q).click(),q)
  const inspect=async id=>{await click('#places');await click('[data-id='+id+']')}
  const read=()=>p.evaluate(()=>window.read())
  const shot=name=>p.screenshot({path:dir+'/'+name+'.jpg',type:'jpeg',quality:94})
  const seed=async choices=>{
    const text=JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices})
    await p.evaluate(([key,value])=>localStorage.setItem(key,value),[saveKey,text])
    await p.reload()
    return restore(text)
  }
  await p.goto(file)
  const shop=await seed(['shop']),proposal=preview(shop,'studio')
  const {trip,next}=depart(shop,proposal)
  const step=t=>p.evaluate(ms=>window.tick(ms),t*trip.duration)
  const before=report.before=await read()
  await inspect('gate')
  assert(await p.locator('#act').isDisabled())
  await click('#act');await click('#back')
  assert.deepEqual(await read(),before)
  await inspect('studio')
  report.preview=await p.locator('#detail').innerText()
  assert(report.preview.includes(time(proposal.end))&&report.preview.includes('+12 币')&&report.preview.includes('精力 -21'))
  await p.evaluate(()=>{window.old=document.querySelector('#act')})
  await click('#back')
  assert.deepEqual(await read(),before)
  await inspect('studio')
  await p.evaluate(()=>window.old.click())
  assert.deepEqual(await read(),before)
  report.rejected='gate disabled, cancel and old confirm unchanged'
  await p.evaluate(()=>{
    const act=document.querySelector('#act')
    act.click();act.click()
    document.querySelector('#places').click()
    document.querySelector('#pin-home').click()
  })
  assert(await p.locator('#detail').isHidden())
  const bridgeT=(city.water.pingjiang[0]-city.sites.shop.x)/(city.sites.studio.x-city.sites.shop.x)
  await step(0)
  const start=report.start=await read()
  assert(start.moving&&start.disabled&&start.queued===1)
  assert.deepEqual(start.coords,[city.sites.shop.x,city.sites.shop.z])
  assert.deepEqual(start.choices,['shop','studio'])
  assert(start.clock.includes(time(next.at)))
  assert.match(start.stats,/90 币\s*精力 37\s*画艺 1/)
  await shot('start')
  await step(bridgeT)
  const bridge=report.bridge=await read()
  assert(bridge.moving&&Math.abs(bridge.coords[0]-city.water.pingjiang[0])<1e-6&&bridge.coords[1]===city.sites.shop.z)
  await shot('bridge')
  await step(1)
  const end=report.end=await read()
  assert(!end.moving&&!end.disabled&&!end.queued)
  assert.deepEqual(end.coords,[city.sites.studio.x,city.sites.studio.z])
  assert.deepEqual(end.choices,start.choices)
  await shot('end')
  await seed(['shop'])
  await inspect('studio');await click('#act')
  await step(0);await step(bridgeT)
  report.beforeReload=await read()
  assert.deepEqual(report.beforeReload,bridge)
  await p.reload()
  report.afterReload=await read()
  assert.deepEqual(report.afterReload,end)
  await seed([])
  await inspect('home');await click('#act')
  report.home=await read()
  assert(!report.home.moving&&!report.home.queued)
  assert.deepEqual(report.home.choices,['home'])
  await seed(['shop'])
  await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('storage disabled')}})
  await inspect('studio');await click('#act')
  await step(0);await step(1)
  report.denied=await read()
  assert.deepEqual(report.denied,{...end,choices:['shop']})
  report.warning=await p.locator('#error').innerText()
  assert.match(report.warning,/未保存/)
  assert(await p.locator('#error').isVisible())
  await shot('denied')
  assert.deepEqual(report.errors,[])
  assert.deepEqual(report.requests,[])
  report.pass=true
  console.log('OK offline travel',start.coords,bridge.coords,end.coords,end.choices,report.warning)
}finally{
  writeFileSync(dir+'/travel.json',JSON.stringify(report,null,2)+'\n')
  await browser.close()
}
