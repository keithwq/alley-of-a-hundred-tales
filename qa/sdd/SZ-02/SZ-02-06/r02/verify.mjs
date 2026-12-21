import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {city,riverX} from '../../../../../maps/suzhou/city.mjs'
import {saveKey,restore} from '../../../../../src/life.mjs'
import {WALK_UNITS_PER_ENERGY} from '../../../../../src/walk.mjs'

const qaDir='qa/sdd/SZ-02/SZ-02-06/r02'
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
  defects:[],
  shots:[]
}
const fileUrl=pathToFileURL(entry).href

async function makePage(width,height,touch=false){
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,offline:true,deviceScaleFactor:1})
  p.setDefaultTimeout(15000)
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
async function snapShot(p,name){
  await settle(p)
  const path=`${qaDir}/${name}`
  await p.screenshot({path,type:'jpeg',quality:90})
  report.shots.push(name)
  return path
}

async function seedAndReload(p,saveObj){
  await p.evaluate(([k,v])=>localStorage.setItem(k,v),[saveKey,JSON.stringify(saveObj)])
  await p.reload()
  await settle(p)
}

try{
  // =========================================================================
  // Scenario 1: Desktop 1536x1024 - 4-way Orbit (Right/Middle/Shift+Left),
  //             Panorama & Nav Thumbnails, Garden Doorway & Pond Refusal,
  //             Renmin Ganjiang Bridge Crossing, and Visual Inspection Shots
  // =========================================================================
  {
    const p=await makePage(1536,1024,false)
    await p.goto(fileUrl)
    await seedAndReload(p,{version:1,city:'suzhou',birth:'gusu',choices:[]})
    const sc=report.scenarios.desktop1536={}
    const init=await readState(p)
    sc.initial=init.pos

    // 1a. All 3 turntable orbit bindings x 4 directions
    const cx=768,cy=512
    const orbitChecks=[]
    for(const [name,button,shift,dx,dy] of [
      ['right_right','right',false,120,0],
      ['right_left','right',false,-120,0],
      ['right_down','right',false,0,80],
      ['right_up','right',false,0,-60],
      ['middle_right','middle',false,120,0],
      ['middle_left','middle',false,-120,0],
      ['middle_down','middle',false,0,80],
      ['middle_up','middle',false,0,-60],
      ['shift_left_right','left',true,120,0],
      ['shift_left_left','left',true,-120,0],
      ['shift_left_down','left',true,0,80],
      ['shift_left_up','left',true,0,-60]
    ]){
      await p.locator('#locate').click()
      await settle(p)
      const before=await readState(p)
      if(shift)await p.keyboard.down('Shift')
      await p.mouse.move(cx-100,cy)
      await p.mouse.down({button})
      await p.mouse.move(cx-100+dx,cy+dy,{steps:3})
      await p.mouse.up({button})
      if(shift)await p.keyboard.up('Shift')
      await settle(p)
      const after=await readState(p)
      const dYaw=((after.view[4]-before.view[4]+540)%360)-180
      const dElev=after.view[5]-before.view[5]
      let pass=false
      if(dx>0)pass=Math.abs(dYaw+36)<1.5&&Math.abs(dElev)<.5
      else if(dx<0)pass=Math.abs(dYaw-36)<1.5&&Math.abs(dElev)<.5
      else if(dy>0)pass=dElev>14&&Math.abs(dYaw)<.5
      else if(dy<0)pass=dElev<-10&&Math.abs(dYaw)<.5
      const ok=pass&&!after.walking&&after.raw===init.raw
      orbitChecks.push({name,dYaw:+dYaw.toFixed(2),dElev:+dElev.toFixed(2),ok})
      assert(ok,'Orbit check failed: '+JSON.stringify({name,dYaw,dElev,walking:after.walking}))
    }
    sc.orbitChecks=orbitChecks

    // 1b. Nav menu thumbnail check + Wide panorama shot
    await p.locator('#nav').click()
    await settle(p)
    const navImgs=await p.evaluate(()=>[...document.querySelectorAll('#paper img')].map(img=>({alt:img.alt,complete:img.complete,w:img.naturalWidth,h:img.naturalHeight})))
    sc.navThumbnails=navImgs
    assert(navImgs.length===5&&navImgs.every(i=>i.complete&&i.w>100&&i.h>80),'Landmark thumbnails missing or broken in nav menu')
    await snapShot(p,'desktop-nav-menu.jpg')
    await p.locator('[data-target=wide]').click()
    await snapShot(p,'wide-panorama.jpg')

    // 1c. Dense Gusu street walk (tilt view to ~62° via right-drag to look directly into dense old alley) + roof/river counterexamples
    await p.locator('#locate').click()
    await settle(p)
    await p.mouse.move(768,460)
    await p.mouse.down({button:'right'})
    await p.mouse.move(768,530,{steps:3})
    await p.mouse.up({button:'right'})
    await settle(p)
    await clickWorld(p,-35,-24,false)
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:10000})
    const walkedGusu=await readState(p)
    sc.gusuWalk={pos:walkedGusu.pos,stats:walkedGusu.stats}
    assert(Math.hypot(walkedGusu.pos[0]-(-35),walkedGusu.pos[1]-(-24))<0.5,'Gusu alley walk missed target: '+JSON.stringify(walkedGusu.pos))
    await snapShot(p,'desktop-gusu-walk.jpg')

    await p.locator('#nav').click()
    await p.locator('[data-target=shop]').click()
    await settle(p)
    await clickWorld(p,-43,-3.8,false,2.5)
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:15000})
    const roofRes=await readState(p)
    sc.roofClick={pos:roofRes.pos,note:roofRes.note}
    assert(roofRes.note.includes('附近'),'Roof click did not warn nearby open ground')

    await p.locator('#nav').click()
    await p.locator('[data-target=studio]').click()
    await settle(p)
    await clickWorld(p,riverX('pingjiang',5),5,false,-0.25)
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:15000})
    const riverRes=await readState(p)
    sc.riverClick={pos:riverRes.pos,note:riverRes.note}
    assert(riverRes.note.includes('附近'),'River click did not warn nearby open ground')

    // 1d. r01 Defect #3 & #1 LIVE TEST: Walk through Garden west doorway (-24,-36)->(-13,-36),
    //     then click Garden Pond (-16.5,-39.8) -> MUST refuse pond and stop on bank!
    await seedAndReload(p,{version:1,city:'suzhou',birth:'gusu',choices:[],walks:[{x:-24,z:-36,spent:1}]})
    await p.locator('#minus').click()
    await settle(p)
    await clickWorld(p,-13,-36,false,0.05)
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:12000})
    const insideGarden=await readState(p)
    const doorwayPassed=Math.hypot(insideGarden.pos[0]-(-13),insideGarden.pos[1]-(-36))<0.6
    assert(doorwayPassed,'Failed to walk through Garden west doorway to (-13,-36): '+JSON.stringify(insideGarden.pos))

    await clickWorld(p,-16.5,-39.8,false,0.04)
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:12000})
    const afterPond=await readState(p)
    const [pgx,pgz,pgw,pgd]=city.water.garden
    const stoodInPond=Math.abs(afterPond.pos[0]-pgx)<pgw/2 && Math.abs(afterPond.pos[1]-pgz)<pgd/2
    sc.gardenTest={doorwayEnd:insideGarden.pos,doorwayPassed,pondClickEnd:afterPond.pos,pondNote:afterPond.note,stoodInPond}
    await snapShot(p,'garden-doorway-pond.jpg')
    if(stoodInPond){
      report.defects.push({area:'D/E',msg:'REGRESSION: Hero walked into Garden Pond!',pos:afterPond.pos})
    }
    assert(!stoodInPond,'Hero stood inside Garden Pond!')
    assert(afterPond.note.includes('附近'),'Garden Pond click did not warn nearby open ground')

    // 1e. r01 Defect #5 LIVE TEST: Walk south on Renmin Rd across Ganjiang River stone bridge (-62,36)->(-62,48)
    await seedAndReload(p,{version:1,city:'suzhou',birth:'gusu',choices:[],walks:[{x:-62,z:36,spent:1}]})
    await p.locator('#minus').click()
    await settle(p)
    await clickWorld(p,-62,48,false,0.05)
    await p.waitForTimeout(900)
    await snapShot(p,'ganjiang-renmin-bridge.jpg')
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:12000})
    const afterGanjiang=await readState(p)
    sc.renminGanjiangCross={pos:afterGanjiang.pos,stats:afterGanjiang.stats}
    assert(afterGanjiang.pos[1]>46.5&&Math.abs(afterGanjiang.pos[0]-(-62))<1.5,'Failed to cross Renmin Ganjiang bridge: '+JSON.stringify(afterGanjiang.pos))

    // 1f. Visual verification shots for ALL r01 defects, warts, and audit warnings
    // Shot: Xiangmen city wall + East Moat waterside houses
    await seedAndReload(p,{version:1,city:'suzhou',birth:'gusu',choices:[],walks:[{x:14,z:27.5,spent:1}]})
    await p.locator('#minus').click()
    await snapShot(p,'xiangmen-wall-waterside.jpg')

    // Shot: Pingjiang Road willows cleanly on river bank
    await seedAndReload(p,{version:1,city:'suzhou',birth:'pingjiang',choices:[]})
    await snapShot(p,'pingjiang-willows.jpg')

    // Shot: Oriental Gate front AND back/right trim (rotate ~195 deg via right-drag)
    await p.locator('#nav').click()
    await p.locator('[data-target=gate]').click()
    await snapShot(p,'gate-front.jpg')
    // Right-drag twice to rotate ~180 degrees to inspect back and right side of Oriental Gate
    for(let k=0;k<2;k++){
      await p.mouse.move(900,512)
      await p.mouse.down({button:'right'})
      await p.mouse.move(600,512,{steps:6})
      await p.mouse.up({button:'right'})
      await settle(p)
    }
    await snapShot(p,'gate-back-right.jpg')

    // Shot: Ganjiang bridges (Renmin & Lindun) + South Moat continuity across Huxi to Jinji Lake
    await seedAndReload(p,{version:1,city:'suzhou',birth:'huxi',choices:[],walks:[{x:36,z:48,spent:1}]})
    await p.locator('#minus').click()
    await p.locator('#minus').click()
    await p.locator('#minus').click()
    await snapShot(p,'south-bridges-moat.jpg')

    // Shot: Close-up of the audit WARN spots (Donghuan east trees x=38.7 & Renmin/Ganjiang tree (-64.4,43))
    await seedAndReload(p,{version:1,city:'suzhou',birth:'huxi',choices:[],walks:[{x:36,z:-12,spent:1}]})
    await snapShot(p,'audit-warn-donghuan-trees.jpg')

    await p.close()
  }

  // =========================================================================
  // Scenario 2: Simulated Touch Portrait 390x844 (pingjiang)
  // =========================================================================
  {
    const p=await makePage(390,844,true)
    await p.goto(fileUrl)
    await seedAndReload(p,{version:1,city:'suzhou',birth:'pingjiang',choices:[]})
    const sc=report.scenarios.touchPortrait390={}
    await clickWorld(p,2.5,-23,true)
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:10000})
    await p.locator('#locate').tap()
    await p.locator('#minus').tap()
    await settle(p)
    await clickWorld(p,-5.5,-23.4,true)
    await p.waitForTimeout(750)
    await snapShot(p,'portrait-zhongan-bridge.jpg')
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:10000})
    const westSide=await readState(p)
    sc.crossedZhongan={pos:westSide.pos,stats:westSide.stats}
    assert(westSide.pos[0]<-4.5,'Failed to cross Zhong\'an Bridge: '+JSON.stringify(westSide.pos))
    await p.close()
  }

  // =========================================================================
  // Scenario 3: Simulated Touch Landscape 844x390 (huxi)
  // =========================================================================
  {
    const p=await makePage(844,390,true)
    await p.goto(fileUrl)
    await seedAndReload(p,{version:1,city:'suzhou',birth:'huxi',choices:['studio','gate']})
    const sc=report.scenarios.touchLandscape844={}
    await p.locator('#minus').tap()
    await p.locator('#minus').tap()
    await settle(p)
    const lakeX=riverX('lakeWest',18)+5
    await clickWorld(p,lakeX,18,true,-0.25)
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:12000})
    const lakeRes=await readState(p)
    sc.lakeTest={pos:lakeRes.pos,note:lakeRes.note,shoreX:+riverX('lakeWest',lakeRes.pos[1]).toFixed(2)}
    assert(lakeRes.pos[0]<riverX('lakeWest',lakeRes.pos[1]),'Walked into Jinji Lake!')
    assert(lakeRes.note.includes('附近'),'Lake click did not warn nearby')

    // Cross Xiangmen Bridge from east bank (29,38) to west bank (17,38)
    await seedAndReload(p,{version:1,city:'suzhou',birth:'huxi',choices:[],walks:[{x:29,z:38,spent:2}]})
    await p.locator('#minus').tap()
    await settle(p)
    await clickWorld(p,17,38,true)
    await p.waitForTimeout(900)
    await snapShot(p,'landscape-huxi-bridge.jpg')
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:12000})
    const xmRes=await readState(p)
    sc.xiangmenCross={pos:xmRes.pos,stats:xmRes.stats}
    assert(xmRes.pos[0]<18.5,'Failed to cross Xiangmen Bridge')
    await p.close()
  }

  // =========================================================================
  // Scenario 4: Normal Clock Desktop 1280x800 - Double Reload mid-walk,
  //             Energy Exhaustion & Recovery (Xiangmen rest + Home overnight)
  // =========================================================================
  {
    const p=await makePage(1280,800,false)
    await p.goto(fileUrl)
    await seedAndReload(p,{version:1,city:'suzhou',birth:'gusu',choices:['shop']})
    const sc=report.scenarios.realtime1280={}
    await clickWorld(p,-31,0,false)
    await p.waitForTimeout(700)
    const mid1=await readState(p)
    assert(mid1.walking,'Should still be walking mid-trip')
    await p.reload()
    await settle(p)
    const rel1=await readState(p)
    await p.reload()
    await settle(p)
    const rel2=await readState(p)
    assert.deepEqual(rel1.pos,rel2.pos,'Double reload shifted position!')
    assert.equal(rel1.raw,rel2.raw,'Double reload mutated save!')
    const spent1=JSON.parse(rel1.raw).walks[1].spent
    const nextX=rel2.pos[0]+4
    await clickWorld(p,nextX,0,false)
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:8000})
    const cont=await readState(p)
    const spent2=JSON.parse(cont.raw).walks[1].spent
    const actualDist=Math.hypot(cont.pos[0]-rel2.pos[0],cont.pos[1]-rel2.pos[1])
    const expectedDelta=actualDist/WALK_UNITS_PER_ENERGY
    sc.doubleReload={rel1Pos:rel1.pos,rel2Pos:rel2.pos,spent1:+spent1.toFixed(4),spent2:+spent2.toFixed(4),actualDist:+actualDist.toFixed(3),expectedDelta:+expectedDelta.toFixed(4),actualDelta:+(spent2-spent1).toFixed(4)}
    assert(Math.abs((spent2-spent1)-expectedDelta)<0.02,'Continued walk energy delta mismatch')

    // Energy exhaustion (0.8 remaining -> max 4.8u)
    const shopState=restore(JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:['shop']}))
    await seedAndReload(p,{version:1,city:'suzhou',birth:'gusu',choices:['shop'],walks:[null,{x:-43,z:0,spent:shopState.energy-0.8}]})
    await clickWorld(p,-31,0,false)
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:8000})
    const tired=await readState(p)
    await snapShot(p,'desktop-1280-tired.jpg')
    const walkedDist=Math.hypot(tired.pos[0]-(-43),tired.pos[1]-0)
    assert(Math.abs(walkedDist-0.8*WALK_UNITS_PER_ENERGY)<0.2,'Tired stop distance mismatch: '+walkedDist)
    assert.match(tired.stats,/精力 0\s/)
    assert.match(tired.note,/走累了/)
    await clickWorld(p,-35,0,false)
    await p.waitForTimeout(300)
    const stillTired=await readState(p)
    assert.deepEqual(stillTired.pos,tired.pos,'Moved with 0 energy!')

    // Recovery A: Xiangmen rest (+24)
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

    // Recovery B: Home overnight (Day 2 08:00 energy 100)
    await seedAndReload(p,{version:1,city:'suzhou',birth:'gusu',choices:['shop'],walks:[null,{x:-43,z:0,spent:shopState.energy}]})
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
  // Scenario 5: Old saves, Legacy River/Building Visual Snap (non-mutating!),
  //             Bad Save Read-Only Locked, and Storage Unavailable Notice
  // =========================================================================
  {
    const p=await makePage(1280,800,false)
    const sc=report.scenarios.savesCompat={}
    await p.goto(fileUrl)

    // 5a: Old save without walks
    await seedAndReload(p,{version:1,city:'suzhou',birth:'pingjiang',choices:['shop']})
    const sOld=await readState(p)
    assert(sOld.errorHidden,'Old save without walks showed error')
    assert.deepEqual(sOld.pos,[city.sites.shop.x,city.sites.shop.z])
    assert.match(sOld.stats,/78 币/)
    sc.oldNoWalks={ok:true,pos:sOld.pos,stats:sOld.stats}

    // 5b: Legacy 55x40 river save (-1, 5) -> MUST snap visually to dry ground WITHOUT mutating localStorage!
    const legRiverObj={version:1,city:'suzhou',birth:'pingjiang',choices:['shop'],walks:[null,{x:-1,z:5,spent:3.5}]}
    const legRiverRaw=JSON.stringify(legRiverObj)
    await seedAndReload(p,legRiverObj)
    const sLeg=await readState(p)
    await snapShot(p,'legacy-river-snap.jpg')
    assert(sLeg.errorHidden,'Legacy river save showed error')
    // Must be snapped out of Pingjiang River water (river center at z=5 is ~-0.59, width 3.2 => [-2.19, +1.01])
    const snappedOutOfRiver=Math.abs(sLeg.pos[0]-riverX('pingjiang',5))>1.6
    const saveUntouched=sLeg.raw===legRiverRaw
    assert(snappedOutOfRiver,'Legacy river save was NOT snapped onto dry ground: '+JSON.stringify(sLeg.pos))
    assert(saveUntouched,'Legacy river snap mutated original localStorage save!')
    // Now click Pingjiang Road east bank (2.5, 5) and walk out cleanly
    await clickWorld(p,2.5,5,false)
    await p.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:8000})
    const sLegOut=await readState(p)
    sc.legacyRiverSnap={rawCoord:[-1,5],snappedPos:sLeg.pos,saveUntouchedBeforeClick:saveUntouched,walkedOutPos:sLegOut.pos}
    assert(Math.hypot(sLegOut.pos[0]-2.5,sLegOut.pos[1]-5)<0.5,'Legacy river save failed to walk out')

    // 5c: Legacy in-building save (5.6, -16) -> visual dry-ground snap without mutating save
    const legBldObj={version:1,city:'suzhou',birth:'pingjiang',choices:['shop'],walks:[null,{x:5.6,z:-16,spent:2.5}]}
    const legBldRaw=JSON.stringify(legBldObj)
    await seedAndReload(p,legBldObj)
    const sBld=await readState(p)
    assert(sBld.errorHidden,'Legacy building save showed error')
    assert(sBld.raw===legBldRaw,'Legacy building snap mutated localStorage!')
    assert(Math.hypot(sBld.pos[0]-5.6,sBld.pos[1]-(-16))>0.5,'Legacy building save was not snapped out of building')
    sc.legacyBuildingSnap={rawCoord:[5.6,-16],snappedPos:sBld.pos,saveUntouched:sBld.raw===legBldRaw}

    // 5d: Bad save (OOB) -> read-only locked & preserves localStorage
    const badRaw=JSON.stringify({version:1,city:'suzhou',birth:'gusu',choices:[],walks:[{x:-150,z:0,spent:1}]})
    await p.evaluate(([k,v])=>localStorage.setItem(k,v),[saveKey,badRaw])
    await p.reload()
    await settle(p)
    const sBad=await readState(p)
    await snapShot(p,'bad-save-locked.jpg')
    assert(!sBad.errorHidden&&sBad.errorText.includes('旧存档无法读取'),'Bad save did not show locked warning')
    await clickWorld(p,sBad.pos[0]+3,sBad.pos[1],false)
    await p.waitForTimeout(600)
    const afterBadWalk=await readState(p)
    assert.equal(afterBadWalk.raw,badRaw,'Bad save overwritten in localStorage!')
    sc.badSave={warning:sBad.errorText,preservedOriginal:afterBadWalk.raw===badRaw}

    // 5e: Storage unavailable -> visible notice & walking works
    await p.close()
    const p2=await makePage(1280,800,false)
    await p2.addInitScript(()=>{Storage.prototype.setItem=function(){throw new Error('denied')}})
    await p2.goto(fileUrl)
    await settle(p2)
    const sDeny0=await readState(p2)
    await clickWorld(p2,sDeny0.pos[0]+3,sDeny0.pos[1],false)
    await p2.waitForFunction(()=>!document.querySelector('main').hasAttribute('data-walking'),null,{timeout:8000})
    const sDeny1=await readState(p2)
    await snapShot(p2,'storage-denied.jpg')
    assert(!sDeny1.errorHidden&&sDeny1.errorText.includes('未保存'),'Storage denied did not warn')
    assert(Math.hypot(sDeny1.pos[0]-sDeny0.pos[0],sDeny1.pos[1]-sDeny0.pos[1])>1.5,'Could not walk when storage disabled')
    sc.storageDenied={warning:sDeny1.errorText,moved:true}
    await p2.close()
  }

  assert.deepEqual(report.errors,[])
  assert.deepEqual(report.external,[])
  report.scriptPass=report.defects.length===0
  console.log('verify.mjs PASSED! Shots:',report.shots.length,'Defects:',report.defects.length)
}finally{
  writeFileSync(`${qaDir}/verify.json`,JSON.stringify(report,null,2)+'\n')
  await browser.close()
}
