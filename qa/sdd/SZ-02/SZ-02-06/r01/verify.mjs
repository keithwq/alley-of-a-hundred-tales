import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {city,homes,riverX} from '../../../../../maps/suzhou/city.mjs'
import {saveKey,restore} from '../../../../../src/life.mjs'
import {WALK_UNITS_PER_ENERGY} from '../../../../../src/walk.mjs'

const qaDir='qa/sdd/SZ-02/SZ-02-06/r01'
const entry='index.html'
mkdirSync(qaDir,{recursive:true})

const browser=await chromium.launch({
  channel:existsSync(chromium.executablePath())?undefined:'chrome',
  args:['--enable-unsafe-swiftshader']
})
const report={
  entry,
  html:createHash('sha256').update(readFileSync(entry)).digest('hex'),
  browser:browser.version(),
  errors:[],
  external:[],
  scenarios:{},
  defects:[]
}
const fileUrl=pathToFileURL(entry).href

async function makePage(width,height,touch=false){
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,offline:true,deviceScaleFactor:1})
  p.setDefaultTimeout(12000)
  p.on('pageerror',e=>report.errors.push(String(e)))
  p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text())})
  p.on('request',r=>{if(!r.url().startsWith('file:'))report.external.push(r.url())})
  return p
}

async function readState(p){
  return p.evaluate(key=>{
    const m=document.querySelector('main'),c=document.querySelector('canvas')
    return {
      pos:[+m.dataset.x,+m.dataset.z],
      walking:m.hasAttribute('data-walking'),
      traveling:m.hasAttribute('data-traveling'),
      following:m.hasAttribute('data-following'),
      view:JSON.parse(c.dataset.view),
      projection:JSON.parse(c.dataset.projection),
      stats:document.querySelector('#stats').innerText,
      clock:document.querySelector('#clock').innerText,
      viewpoint:document.querySelector('#viewpoint').innerText,
      note:document.querySelector('#note').innerText,
      errorHidden:document.querySelector('#error').hidden,
      errorText:document.querySelector('#error').innerText,
      raw:localStorage.getItem(key)
    }
  },saveKey)
}

async function projectToScreen(p,x,z,y=0.06){
  return p.evaluate(([x,z,y])=>{
    const [cx,cy,cz,span,yaw,elev]=JSON.parse(document.querySelector('canvas').dataset.view)
    const a=yaw*Math.PI/180,b=elev*Math.PI/180
    const u=innerWidth/2+((x-cx)*Math.cos(a)-(z-cz)*Math.sin(a))*innerWidth/span
    const v=innerHeight/2+(((x-cx)*Math.sin(a)+(z-cz)*Math.cos(a))*Math.sin(b)-(y-cy)*Math.cos(b))*innerWidth/span
    return [u,v]
  },[x,z,y])
}

async function clickWorld(p,x,z,touch=false,y=0.06){
  const [u,v]=await projectToScreen(p,x,z,y)
  if(touch)await p.touchscreen.tap(u,v)
  else await p.mouse.click(u,v)
  return [u,v]
}

const settle=p=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))

try{
  // =========================================================================
  // Scenario 1: Desktop 1536x1024 (gusu) - Middle/Right 4-way orbit, dense alley walk,
  //             water/roof/garden-pond counterexamples!
  // =========================================================================
  {
    const p=await makePage(1536,1024,false)
    await p.goto(fileUrl)
    await p.evaluate(([k,v])=>localStorage.setItem(k,v),[saveKey,JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:[]})])
    await p.reload()
    const sc=report.scenarios.desktop1536={}
    const init=await readState(p)
    sc.initial=init.pos

    // Test Middle-click 4 directions + Right-click left drag
    const cx=768,cy=512
    const orbitChecks=[]
    for(const [name,button,dx,dy] of [
      ['middle_right','middle',120,0],
      ['middle_left','middle',-120,0],
      ['middle_down','middle',0,80],
      ['middle_up','middle',0,-60],
      ['right_left','right',-120,0]
    ]){
      await p.locator('#locate').click()
      await settle(p)
      const before=await readState(p)
      await p.mouse.move(cx-100,cy)
      await p.mouse.down({button})
      await p.mouse.move(cx-100+dx,cy+dy,{steps:3})
      await p.mouse.up({button})
      await settle(p)
      const after=await readState(p)
      const dYaw=((after.view[4]-before.view[4]+540)%360)-180
      const dElev=after.view[5]-before.view[5]
      let pass=false
      if(dx>0)pass=Math.abs(dYaw+36)<1.5 && Math.abs(dElev)<.5
      else if(dx<0)pass=Math.abs(dYaw-36)<1.5 && Math.abs(dElev)<.5
      else if(dy>0)pass=dElev>14 && Math.abs(dYaw)<.5
      else if(dy<0)pass=dElev<-10 && Math.abs(dYaw)<.5
      const ok=pass && !after.walking && after.raw===init.raw
      orbitChecks.push({name,dYaw:+dYaw.toFixed(2),dElev:+dElev.toFixed(2),ok})
      assert(ok,'Orbit check failed: '+JSON.stringify({name,dYaw,dElev,walking:after.walking}))
    }
    sc.orbitChecks=orbitChecks

    // Walk inside dense Gusu street from birthplace (-43,-24) -> east along street (-35,-24)
    await p.locator('#locate').click()
    await clickWorld(p,-35,-24,false)
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:10000})
    const walkedGusu=await readState(p)
    sc.gusuWalk={pos:walkedGusu.pos,stats:walkedGusu.stats}
    await p.screenshot({path:`${qaDir}/desktop-gusu-walk.jpg`,type:'jpeg',quality:90})
    assert(Math.hypot(walkedGusu.pos[0]-(-35),walkedGusu.pos[1]-(-24))<0.5,'Gusu alley walk missed target')

    // Roof click counterexample (click on a building north of Guanqian street)
    await p.locator('#nav').click()
    await p.locator('[data-target=shop]').click()
    await settle(p)
    await clickWorld(p,-43,-3.8,false,2.5)
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:15000})
    const roofRes=await readState(p)
    sc.roofClick={pos:roofRes.pos,note:roofRes.note}
    assert(roofRes.note.includes('附近'),'Roof click did not warn nearby open ground')

    // Pingjiang River water click counterexample
    await p.locator('#nav').click()
    await p.locator('[data-target=studio]').click()
    await settle(p)
    await clickWorld(p,riverX('pingjiang',5),5,false,-0.25)
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:15000})
    const riverRes=await readState(p)
    sc.riverClick={pos:riverRes.pos,note:riverRes.note}
    await p.screenshot({path:`${qaDir}/desktop-river-edge.jpg`,type:'jpeg',quality:90})
    assert(riverRes.note.includes('附近'),'River click did not warn nearby open ground')

    // CRITICAL TEST: Garden Pond click in live browser!
    // Seed at garden site (-13, -36) and click directly inside the bright blue pond (-16.5, -39.8)
    await p.evaluate(([k,v])=>localStorage.setItem(k,v),[saveKey,JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:['garden']})])
    await p.reload()
    await settle(p)
    const beforePond=await readState(p)
    await clickWorld(p,-16.5,-39.8,false,0.04)
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:10000})
    const afterPond=await readState(p)
    await p.screenshot({path:`${qaDir}/desktop-garden-pond-walk.jpg`,type:'jpeg',quality:90})
    const stoodInPond=afterPond.pos[0]<-15.0 && afterPond.pos[0]>-18.25 && afterPond.pos[1]<-36.5 && afterPond.pos[1]>-43.0
    sc.gardenPondTest={before:beforePond.pos,after:afterPond.pos,note:afterPond.note,stoodInPond}
    if(stoodInPond){
      report.defects.push({area:'D/E',msg:'LIVE BROWSER CONFIRMED: Player walked directly into the Garden Pond water at (-16.5, -39.8)!',pos:afterPond.pos,shot:'desktop-garden-pond-walk.jpg'})
    }
    await p.close()
  }

  // =========================================================================
  // Scenario 2: Touch Portrait 390x844 (pingjiang) - Zhong'an Bridge crossing & reroute
  // =========================================================================
  {
    const p=await makePage(390,844,true)
    await p.goto(fileUrl)
    await p.evaluate(([k,v])=>localStorage.setItem(k,v),[saveKey,JSON.stringify({version:1,city:'suzhou',birth:'pingjiang',choices:[]})])
    await p.reload()
    const sc=report.scenarios.touchPortrait390={}
    await settle(p)
    // Pan slightly north to see Zhong'an Bridge (-1, -23) from pingjiang home (2.5, -16)
    await clickWorld(p,2.5,-23,true)
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:10000})
    await p.locator('#locate').tap()
    await p.locator('#minus').tap()
    await settle(p)
    // Cross Zhong'an Bridge west to (-5.5, -23.4) (north edge of Xuanqiao Lane clear of south roof)
    await clickWorld(p,-5.5,-23.4,true)
    await p.waitForTimeout(750)
    await p.screenshot({path:`${qaDir}/portrait-zhongan-mid.jpg`,type:'jpeg',quality:90})
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:10000})
    const westSide=await readState(p)
    sc.crossedZhongan={pos:westSide.pos,stats:westSide.stats}
    assert(westSide.pos[0]<-4.5,'Failed to cross Zhong\'an Bridge: '+JSON.stringify(westSide.pos))
    await p.close()
  }

  // =========================================================================
  // Scenario 3: Touch Landscape 844x390 (huxi) - Jinji Lake counterexample & Xiangmen Bridge
  // =========================================================================
  {
    const p=await makePage(844,390,true)
    await p.goto(fileUrl)
    await p.evaluate(([k,v])=>localStorage.setItem(k,v),[saveKey,JSON.stringify({version:1,city:'suzhou',birth:'huxi',choices:['studio','gate']})])
    await p.reload()
    const sc=report.scenarios.touchLandscape844={}
    await settle(p)
    // Tap Jinji Lake water east of Oriental Gate (x = lakeWest(18) + 4)
    await p.locator('#minus').tap()
    await p.locator('#minus').tap()
    await settle(p)
    const lakeX=riverX('lakeWest',18)+5
    await clickWorld(p,lakeX,18,true,-0.25)
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:12000})
    const lakeRes=await readState(p)
    await p.screenshot({path:`${qaDir}/landscape-huxi-lake.jpg`,type:'jpeg',quality:90})
    sc.lakeTest={pos:lakeRes.pos,note:lakeRes.note,shoreX:+riverX('lakeWest',lakeRes.pos[1]).toFixed(2)}
    assert(lakeRes.pos[0]<riverX('lakeWest',lakeRes.pos[1]),'Walked into Jinji Lake!')
    assert(lakeRes.note.includes('附近'),'Lake click did not warn nearby')

    // Now test crossing Xiangmen Bridge from east bank (30, 38) to west bank (16, 38) avoiding bus
    await p.evaluate(([k,v])=>localStorage.setItem(k,v),[saveKey,JSON.stringify({version:1,city:'suzhou',birth:'huxi',choices:[],walks:[{x:29,z:38,spent:2}]})])
    await p.reload()
    await settle(p)
    await p.locator('#minus').tap()
    await settle(p)
    await clickWorld(p,17,38,true)
    await p.waitForTimeout(900)
    await p.screenshot({path:`${qaDir}/landscape-xiangmen-bridge.jpg`,type:'jpeg',quality:90})
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:12000})
    const xmRes=await readState(p)
    sc.xiangmenCross={pos:xmRes.pos,stats:xmRes.stats}
    assert(xmRes.pos[0]<18.5,'Failed to cross Xiangmen Bridge')
    await p.close()
  }

  // =========================================================================
  // Scenario 4: Normal Clock 1280x800 - Real-time walk, mid-walk DOUBLE RELOAD,
  //             continue walking, energy exhaustion, recovery via Xiangmen rest & Home overnight
  // =========================================================================
  {
    const p=await makePage(1280,800,false)
    await p.goto(fileUrl)
    await p.evaluate(([k,v])=>localStorage.setItem(k,v),[saveKey,JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:['shop']})])
    await p.reload()
    const sc=report.scenarios.realtime1280={}
    await settle(p)
    // Start real-time walk along Guanqian street from (-43, 0) to (-31, 0) (12u -> ~2.6s)
    await clickWorld(p,-31,0,false)
    await p.waitForTimeout(700)
    const mid1=await readState(p)
    assert(mid1.walking,'Should still be walking mid-trip')
    // Wait for at least one throttled save (>=300ms) then double reload!
    await p.reload()
    await settle(p)
    const rel1=await readState(p)
    await p.reload()
    await settle(p)
    const rel2=await readState(p)
    assert.deepEqual(rel1.pos,rel2.pos,'Double reload shifted position!')
    assert.equal(rel1.raw,rel2.raw,'Double reload mutated save!')
    const spent1=JSON.parse(rel1.raw).walks[1].spent
    // Continue walking east by ~4 units
    const nextX=rel2.pos[0]+4
    await clickWorld(p,nextX,0,false)
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:8000})
    const cont=await readState(p)
    const spent2=JSON.parse(cont.raw).walks[1].spent
    const actualDist=Math.hypot(cont.pos[0]-rel2.pos[0],cont.pos[1]-rel2.pos[1])
    const expectedDelta=actualDist/WALK_UNITS_PER_ENERGY
    sc.doubleReload={rel1Pos:rel1.pos,rel2Pos:rel2.pos,spent1:+spent1.toFixed(4),spent2:+spent2.toFixed(4),actualDist:+actualDist.toFixed(3),expectedDelta:+expectedDelta.toFixed(4),actualDelta:+(spent2-spent1).toFixed(4)}
    assert(Math.abs((spent2-spent1)-expectedDelta)<0.02,'Continued walk energy delta mismatch')

    // Energy exhaustion (seed remaining energy = 0.8 -> max walk = 4.8u)
    const shopState=restore(JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:['shop']}))
    await p.evaluate(([k,v])=>localStorage.setItem(k,v),[saveKey,JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:['shop'],walks:[null,{x:-43,z:0,spent:shopState.energy-0.8}]})])
    await p.reload()
    await settle(p)
    await clickWorld(p,-31,0,false)
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:8000})
    const tired=await readState(p)
    await p.screenshot({path:`${qaDir}/realtime-tired.jpg`,type:'jpeg',quality:90})
    const walkedDist=Math.hypot(tired.pos[0]-(-43),tired.pos[1]-0)
    assert(Math.abs(walkedDist-0.8*WALK_UNITS_PER_ENERGY)<0.2,'Tired stop distance mismatch: '+walkedDist)
    assert.match(tired.stats,/精力 0\s/)
    assert.match(tired.note,/走累了/)
    // Click again while at 0 energy -> must NOT move
    await clickWorld(p,-35,0,false)
    await p.waitForTimeout(300)
    const stillTired=await readState(p)
    assert.deepEqual(stillTired.pos,tired.pos,'Moved with 0 energy!')

    // Recovery A: Xiangmen rest (+24 energy) -> can walk again!
    await p.locator('#places').click()
    await p.locator('[data-id=wall]').click()
    await p.locator('#act').click()
    await p.locator('main:not([data-traveling])').waitFor({timeout:15000})
    const rested=await readState(p)
    assert.match(rested.stats,/精力 24\s/)
    await clickWorld(p,14,34,false)
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:8000})
    const walkedAfterRest=await readState(p)
    assert(Math.hypot(walkedAfterRest.pos[0]-rested.pos[0],walkedAfterRest.pos[1]-rested.pos[1])>1.5,'Could not walk after Xiangmen rest')

    // Recovery B: Return home overnight (re-seed 0 energy, then go home -> Day 2 08:00 energy 100 -> walk again!)
    await p.evaluate(([k,v])=>localStorage.setItem(k,v),[saveKey,JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:['shop'],walks:[null,{x:-43,z:0,spent:shopState.energy}]})])
    await p.reload()
    await settle(p)
    await p.locator('#places').click()
    await p.locator('[data-id=home]').click()
    await p.locator('#act').click()
    await p.locator('main:not([data-traveling])').waitFor({timeout:15000})
    const morning=await readState(p)
    assert.match(morning.clock,/第 2 天\s+08:00/)
    assert.match(morning.stats,/精力 100\s/)
    await clickWorld(p,-38,-24,false)
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:8000})
    const walkedMorning=await readState(p)
    assert(Math.hypot(walkedMorning.pos[0]-morning.pos[0],walkedMorning.pos[1]-morning.pos[1])>2,'Could not walk after overnight sleep')
    sc.exhaustAndRecover={tiredPos:tired.pos,walkedDist:+walkedDist.toFixed(3),restedStats:rested.stats,morningClock:morning.clock,morningStats:morning.stats}
    await p.close()
  }

  // =========================================================================
  // Scenario 5: Old saves (no walks + legacy 55x40 coord in building/river),
  //             read-only storage, and corrupt/OOB bad saves
  // =========================================================================
  {
    const p=await makePage(1280,800,false)
    const sc=report.scenarios.savesCompat={}
    await p.goto(fileUrl)

    // 5a: Old save without walks
    const oldSave=JSON.stringify({version:1,city:'suzhou',birth:'pingjiang',choices:['shop']})
    await p.evaluate(([k,v])=>localStorage.setItem(k,v),[saveKey,oldSave])
    await p.reload()
    await settle(p)
    const sOld=await readState(p)
    assert(sOld.errorHidden,'Old save without walks showed error')
    assert.deepEqual(sOld.pos,[city.sites.shop.x,city.sites.shop.z])
    assert.match(sOld.stats,/78 币/)
    sc.oldNoWalks={ok:true,pos:sOld.pos,stats:sOld.stats}

    // 5b: Legacy 55x40 coord walk save that lands INSIDE Pingjiang River (-1, 5)
    const legRiver=JSON.stringify({version:1,city:'suzhou',birth:'pingjiang',choices:['shop'],walks:[null,{x:-1,z:5,spent:3.5}]})
    await p.evaluate(([k,v])=>localStorage.setItem(k,v),[saveKey,legRiver])
    await p.reload()
    await settle(p)
    const sLeg=await readState(p)
    await p.screenshot({path:`${qaDir}/legacy-coord-in-river.jpg`,type:'jpeg',quality:90})
    assert(sLeg.errorHidden,'Legacy coord walk save showed error')
    // Click on Pingjiang Road east bank (2.5, 5) to walk out
    await clickWorld(p,2.5,5,false)
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:8000})
    const sLegOut=await readState(p)
    sc.legacyWalkCoord={loadedPos:sLeg.pos,walkedOutPos:sLegOut.pos,stats:sLegOut.stats}
    assert(Math.hypot(sLegOut.pos[0]-2.5,sLegOut.pos[1]-5)<0.5,'Legacy coord failed to walk out')

    // 5c: Bad save (OOB / negative spent) -> locked warning & original localStorage untouched!
    const badRaw=JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:[],walks:[{x:-150,z:0,spent:1}]})
    await p.evaluate(([k,v])=>localStorage.setItem(k,v),[saveKey,badRaw])
    await p.reload()
    await settle(p)
    const sBad=await readState(p)
    await p.screenshot({path:`${qaDir}/bad-save-locked.jpg`,type:'jpeg',quality:90})
    assert(!sBad.errorHidden && sBad.errorText.includes('旧存档无法读取'),'Bad save did not show locked warning')
    // Walk a bit and confirm original badRaw is STILL preserved in localStorage!
    await clickWorld(p,sBad.pos[0]+3,sBad.pos[1],false)
    await p.waitForTimeout(600)
    const afterBadWalk=await readState(p)
    assert.equal(afterBadWalk.raw,badRaw,'Bad save was overwritten in localStorage!')
    sc.badSave={warning:sBad.errorText,preservedOriginal:afterBadWalk.raw===badRaw}

    // 5d: Storage write disabled -> warning visible & walking works
    await p.close()
    const p2=await makePage(1280,800,false)
    await p2.addInitScript(()=>{Storage.prototype.setItem=function(){throw new Error('denied')}})
    await p2.goto(fileUrl)
    await settle(p2)
    const sDeny0=await readState(p2)
    await clickWorld(p2,sDeny0.pos[0]+3,sDeny0.pos[1],false)
    await p2.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:8000})
    const sDeny1=await readState(p2)
    await p2.screenshot({path:`${qaDir}/storage-denied-walk.jpg`,type:'jpeg',quality:90})
    assert(!sDeny1.errorHidden && sDeny1.errorText.includes('未保存'),'Storage denied did not warn')
    assert(Math.hypot(sDeny1.pos[0]-sDeny0.pos[0],sDeny1.pos[1]-sDeny0.pos[1])>1.5,'Could not walk when storage disabled')
    sc.storageDenied={warning:sDeny1.errorText,moved:true}
    await p2.close()
  }

  assert.deepEqual(report.errors,[])
  assert.deepEqual(report.external,[])
  report.scriptPass=true
  console.log('verify.mjs completed! Defects detected:',report.defects.length)
  for(const d of report.defects)console.log('DEFECT:',d)
}finally{
  writeFileSync(`${qaDir}/verify.json`,JSON.stringify(report,null,2)+'\n')
  await browser.close()
}
