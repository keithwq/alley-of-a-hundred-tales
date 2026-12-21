// Run from the repository root. The default destination is a new temporary directory.
import assert from 'node:assert/strict'
import { mkdirSync,readFileSync,writeFileSync,existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve,join } from 'node:path'
import {createHash} from 'node:crypto'
import {chromium} from 'playwright'
const root=resolve('output/sdd/SZ-01/SZ-01-06/r02')
const dest=join(root,'run-'+Date.now())
mkdirSync(dest,{recursive:true})
console.log(dest)
const store=(name,data)=>writeFileSync(join(dest,name+'.json'),JSON.stringify(data,null,2)+'\n')
const entry=join(root,'build/index.html')
const hash=file=>createHash('sha256').update(readFileSync(file)).digest('hex')
const baseline=Object.fromEntries(readFileSync('qa/sdd/SZ-01/SZ-01-05/r02/sha256.txt','utf8').trim().split(/\r?\n/).map(line=>line.split('  ').reverse()))
const checks=Object.entries({...baseline,[entry]:baseline['index.html'],[join(root,'build/suzhou.glb')]:baseline['output/build/suzhou.glb']}).map(([file,expected])=>({file,expected,actual:existsSync(file)?hash(file):null}))
store('hashes',checks)
assert(checks.every(x=>x.expected===x.actual))
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
const outcome={chromium:browser.version(),node:process.version,offline:true,runs:{}}
const equal=assert.deepEqual
const key='18city/suzhou/sample/1'
const nearly=(a,b)=>assert(Math.abs(a-b)<1e-5,a+' vs '+b)
const pos=(s,x,z)=>{nearly(s.x,x);nearly(s.z,z)}
const tracked=s=>{assert(s.travel&&s.follow);nearly(s.x,s.view[0]);nearly(s.z,s.view[2])}
async function scenario(label,width,height,birth,choices,run,{real=false,denied=false}={}){
  if(process.argv.length>2&&!process.argv.slice(2).includes(label))return
  const touch=width<1000,viewport={width,height}
  const ctx=await browser.newContext({offline:true,hasTouch:touch,isMobile:touch,viewport,deviceScaleFactor:1})
  const p=await ctx.newPage()
  p.setDefaultTimeout(10000)
  const fixture={version:1,birth,city:'suzhou',choices}
  const data={label,viewport,touch,fixture,clock:real?'wall':'Playwright fastForward',denied,operations:[],snapshots:[],events:[],errors:[],network:[]}
  const record=(...args)=>data.operations.push(args)
  p.on('pageerror',e=>data.errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')data.errors.push(m.text());else data.events.push([m.type(),m.text()])})
  p.on('request',r=>{if(!/^(data|blob|file):/.test(r.url()))data.network.push(r.url())})
  const click=async selector=>{record(touch?'tap':'click',selector);await p.locator(selector)[touch?'tap':'click']()}
  const keypress=async k=>{record('key',k);await p.keyboard.press(k)}
  const tick=async ms=>{record('fastForward',ms);await p.clock.fastForward(ms)}
  const state=async()=>p.evaluate(k=>{
    const q=s=>document.querySelector(s)
    const main=q('main').dataset
    const txt=s=>q(s).innerText.replace(/\s+/g,' ').trim()
    return {x:+main.x,z:+main.z,travel:'traveling' in main,follow:'following' in main,
      view:JSON.parse(q('canvas').dataset.view),location:txt('#viewpoint'),note:txt('#note'),clock:txt('#clock'),stats:txt('#stats'),
      save:JSON.parse(localStorage.getItem(k)),detail:q('#detail').hidden?null:txt('#detail'),
      paper:q('#paper').open?txt('#inside'):null,error:q('#error').hidden?null:txt('#error')}
  },key)
  const snap=async(name,photo=true)=>{
    const s=await state()
    const prev=data.snapshots.at(-1)?.save||fixture
    data.snapshots.push({name,...s,saveDelta:JSON.stringify(prev)===JSON.stringify(s.save)?null:{before:prev,after:s.save}})
    if(photo)await p.screenshot({path:join(dest,label+'-'+name+'.jpg'),quality:92,type:'jpeg'})
    console.log(label,name,s.x,s.z,s.clock,s.stats)
    if(!denied)equal(s.error,null)
    return s
  }
  const open=async id=>{await click('#places');await click('[data-id="'+id+'"]')}
  const navigate=async id=>{await click('#nav');await click('[data-target="'+id+'"]')}
  const go=async()=>{await click('#act');if(!real)await tick(32)}
  const reload=async()=>{record('reload');await p.reload()}
  const within=async(ms)=>{await tick(ms);const s=await state();tracked(s);return s}
  try{
    if(!real){
      await p.clock.install({time:new Date('2026-12-13T00:00:00Z')})
      await p.clock.pauseAt(new Date('2026-12-13T00:01:00Z'))
    }
    await p.addInitScript(({fixture,key,denied})=>{
      if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(fixture))
      if(denied)Storage.prototype.setItem=()=>{throw new DOMException('Test quota','QuotaExceededError')}
    },{fixture,key,denied})
    await p.goto(pathToFileURL(entry).href)
    const first=await snap('open')
    equal(first.save,fixture)
    assert(!first.travel)
    await run({p,ctx,record,click,keypress,tick,state,snap,open,navigate,go,reload,within,first})
    equal(data.errors,[]);equal(data.network,[])
    outcome.runs[label]='PASS'
  }catch(e){
    data.failure=e.stack
    await p.screenshot({path:join(dest,label+'-failure.jpg')}).catch(()=>{})
    outcome.runs[label]=e.message
    console.error(label,e.stack)
    process.exitCode=1
  }finally{
    store(label,data)
    store('summary',outcome)
    await ctx.close()
  }
}
function ledger(s,list,clock,stats){
  equal(s.save.choices,list)
  equal(s.clock,clock)
  equal(s.stats,stats)
}
await scenario('desktop',1536,1024,'gusu',[],async({p,record,click,keypress,tick,state,snap,open,navigate,go,reload,within,first})=>{
  pos(first,-18,-7.8)
  ledger(first,[],'第 1 天 08:00','36 币 精力 90 画艺 0')
  for(const id of ['wide','studio','birth','me']){
    await navigate(id)
    const s=await snap('nav-'+id)
    pos(s,-18,-7.8)
    equal(s.save,first.save);equal(s.clock,first.clock);equal(s.stats,first.stats)
    if(id==='wide')assert(s.view[3]>first.view[3])
    if(id==='studio'){nearly(s.view[0],-4);nearly(s.view[2],0)}
  }
  await open('shop')
  const shop=await snap('shop-preview')
  assert(shop.detail.includes('16 分钟')&&shop.detail.includes('11:46')&&shop.detail.includes('+42'))
  await go()
  const start=await snap('home-exit',false)
  tracked(start);pos(start,-18,-7.8)
  await within(1200)
  const street=await snap('west')
  assert(street.x<-18);nearly(street.z,-7.8)
  await within(1400)
  const corner=await snap('turn')
  nearly(corner.x,-26);assert(corner.z>-7.8&&corner.z<0)
  await tick(4000)
  const ready=await snap('shop')
  pos(ready,-19,0)
  ledger(ready,['shop'],'第 1 天 11:46','78 币 精力 58 画艺 0')
  await open('studio')
  const preview=await snap('print-preview')
  assert(preview.detail.includes('12 分钟')&&preview.detail.includes('11:58')&&preview.detail.includes('14:08')&&preview.detail.includes('+12'))
  await click('#back')
  const cancel=await snap('cancel')
  for(const k of ['x','z','save','stats','clock','view'])equal(cancel[k],ready[k])
  await open('studio')
  record('double click on confirm','two mouse presses at same screen position')
  await p.locator('#act').dblclick()
  await tick(32)
  const depart=await snap('depart')
  tracked(depart);pos(depart,-19,0)
  ledger(depart,['shop','studio'],'第 1 天 14:08','90 币 精力 37 画艺 1')
  assert(depart.note.includes('观前街 → 大儒巷 → 积庆桥'))
  await within(800)
  const before=await snap('before-orbit')
  record('mouse right-drag',[730,410],[840,460])
  await p.mouse.move(730,410);await p.mouse.down({button:'right'});await p.mouse.move(840,460);await p.mouse.up({button:'right'})
  const free=await snap('orbit')
  assert(free.travel&&!free.follow&&free.view[4]!==before.view[4])
  await keypress('q')
  const keys=await snap('keyboard',false)
  assert(!keys.follow&&keys.view[4]!==free.view[4])
  await tick(600)
  const held=await snap('free')
  equal(held.view,keys.view);assert(held.x>keys.x)
  await keypress('f')
  tracked(await snap('locate'))
  await within(1000)
  const lane=await snap('lane')
  assert(lane.x>-12&&lane.x<-5.2)
  await within(1440)
  const bridge=await snap('bridge')
  assert(bridge.x>-5.2&&bridge.x<-2.8)
  for (const s of [before,free,keys,held,lane,bridge]){
    nearly(s.z,0);equal(s.save,depart.save);equal(s.stats,depart.stats);equal(s.clock,depart.clock)
  }
  await tick(1000)
  const done=await snap('studio')
  pos(done,-1.6,0);assert(!done.travel);equal(done.save,depart.save)
  await tick(2000)
  const rest=await snap('rest',false);equal(rest,done)
  await click('#diary')
  const log=await snap('journal')
  assert(log.paper.includes('阿禾好感 1')&&log.paper.includes('画艺 1'))
  await click('#dismiss')
  const commands=[
    ['home','回家过夜','第 2 天 08:00','90 币 精力 100 画艺 1'],
    ['gate','带作品面试','第 2 天 10:31','84 币 精力 84 画艺 1'],
    ['home','回家过夜','第 3 天 08:00','84 币 精力 100 画艺 1'],
    ['gate','去工作室试岗','第 3 天 12:41','152 币 精力 60 画艺 1'],
    ['home','收好这三天的信','第 3 天 13:42','122 币 精力 60 画艺 1']
  ]
  const list=['shop','studio']
  for(const [id,title,clock,stats] of commands){
    await open(id)
    const proposal=await snap('preview-'+list.length,false)
    assert(proposal.detail.includes(title))
    await go();list.push(id)
    ledger(await state(),list,clock,stats)
    await tick(7500)
    const arrived=await snap('step-'+list.length)
    ledger(arrived,list,clock,stats)
    assert(!arrived.travel)
  }
  const end=await state()
  assert(end.paper.includes('房租已结算'))
  await reload()
  const back=await snap('ending-reload')
  ledger(back,list,end.clock,end.stats);assert(!back.travel)
})
await scenario('portrait',390,844,'pingjiang',[],async({p,ctx,record,click,tick,snap,open,go,within,first})=>{
  pos(first,-1.6,-5.25)
  await open('garden')
  const preview=await snap('garden-preview')
  assert(preview.detail.includes('18 分钟')&&preview.detail.includes('09:58'))
  await go()
  const start=await snap('start');tracked(start);pos(start,-1.6,-5.25)
  ledger(start,['garden'],'第 1 天 09:58','28 币 精力 72 画艺 1')
  await within(780)
  const bridge=await snap('bridge')
  assert(bridge.x>-5.2&&bridge.x<-2.8);nearly(bridge.z,-6)
  const cdp=await ctx.newCDPSession(p)
  for(const [type,points] of [['touchStart',[[147,370],[243,370]]],['touchMove',[[109,354],[281,386]]],['touchEnd',[]]]){
    record(type,points)
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],i)=>({x,y,id:i+1}))})
  }
  const free=await snap('pinch')
  assert(!free.follow&&free.travel&&free.view[3]<bridge.view[3]&&free.view[4]!==bridge.view[4])
  await tick(1150)
  const moving=await snap('free')
  equal(moving.view,free.view);assert(moving.x<free.x)
  await click('#locate')
  const following=await snap('locate');tracked(following)
  await within(1450)
  const turn=await snap('turn');nearly(turn.x,-12);assert(turn.z<-6)
  await tick(6400)
  const arrived=await snap('garden')
  assert(!arrived.travel);pos(arrived,-8,-12)
  for(const s of [bridge,free,moving,following,turn,arrived]){
    equal(s.clock,start.clock);equal(s.save,start.save);equal(s.stats,start.stats)
  }
})
await scenario('landscape',844,390,'huxi',[],async({p,ctx,record,click,tick,snap,open,go,within,reload,first})=>{
  pos(first,16,7.58)
  await open('garden')
  assert((await snap('preview')).detail.includes('54 分钟'))
  await go()
  const depart=await snap('start')
  pos(depart,16,7.58);tracked(depart)
  ledger(depart,['garden'],'第 1 天 10:34','28 币 精力 72 画艺 1')
  await within(1600)
  const mid=await snap('mid')
  assert(mid.x<16);nearly(mid.z,10)
  await click('#spin')
  const orbit=await snap('orbit')
  assert(orbit.travel&&!orbit.follow&&orbit.view[4]!==mid.view[4])
  await tick(320)
  const before=await snap('before-reload')
  assert(before.travel&&before.x<mid.x);equal(before.view,orbit.view)
  for(let i=1;i<=2;i++){
    await reload()
    const s=await snap('reload-'+i)
    assert(!s.travel);pos(s,-8,-12);nearly(s.view[0],-8);nearly(s.view[2],-12)
    equal(s.save,depart.save);equal(s.stats,depart.stats);equal(s.clock,depart.clock)
    await tick(7000)
    equal(await snap('wait-'+i,false),s)
  }
})
await scenario('real',1280,800,'gusu',['shop'],async({p,open,go,snap,first,record})=>{
  pos(first,-19,0);await open('studio')
  await go()
  record('wait on unchanged browser animation clock','x > -19, x < -1.6')
  await p.waitForFunction(()=>{const el=document.querySelector('main');return el.hasAttribute('data-traveling')&& +el.dataset.x>-19})
  const mid=await snap('walking')
  tracked(mid);assert(mid.x>-19&&mid.x<-1.6)
  await p.locator('main:not([data-traveling])').waitFor({timeout:20000})
  const done=await snap('arrived')
  pos(done,-1.6,0)
  ledger(done,['shop','studio'],'第 1 天 14:08','90 币 精力 37 画艺 1')
},{real:true})
await scenario('denied',390,844,'gusu',['shop'],async({open,go,snap,tick,reload,first})=>{
  await open('studio');await go()
  const s=await snap('save-error')
  assert(s.travel&&s.error.includes('未保存'));equal(s.save,first.save)
  await tick(5500)
  const done=await snap('arrived')
  pos(done,-1.6,0);equal(done.save,first.save);equal(done.error,s.error)
  await reload()
  const back=await snap('reload')
  equal(back.save,first.save);pos(back,-19,0);equal(back.clock,first.clock);equal(back.stats,first.stats)
},{denied:true})
await browser.close()
