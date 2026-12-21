import {chromium} from 'playwright'
import {mkdirSync,writeFileSync,existsSync,readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const dir=process.argv[2]||'output/playwright'
mkdirSync(dir,{recursive:true})
const entry=process.argv[3]||'index.html'
const file=pathToFileURL(entry).href
const homes={gusu:'老街坊',pingjiang:'平江河畔',huxi:'湖西公寓'}
const landmarks={shop:'观前街',garden:'水榭',studio:'积庆桥',wall:'相门',gate:'东方之门'}
const browser=await chromium.launch({channel:existsSync(chromium.executablePath())?undefined:'chrome',args:['--enable-unsafe-swiftshader']})
const result={browser:browser.version(),file:entry,html:createHash('sha256').update(readFileSync(entry)).digest('hex'),screens:[],errors:[],requests:[]}
const archive=()=>writeFileSync(dir+'/browser.json',JSON.stringify(result,null,2)+'\n')
try{
  for(const [width,height,birth,name] of [[390,844,'pingjiang','平江河畔'],[844,390,'huxi','湖西公寓'],[1536,1024,'gusu','老街坊']]){
    const touch=width<1000
    const p=await browser.newPage({viewport:{width,height},hasTouch:touch,offline:true,deviceScaleFactor:1})
    p.setDefaultTimeout(10000)
    p.on('pageerror',e=>result.errors.push(String(e)))
    p.on('console',e=>{if(e.type()==='error')result.errors.push(e.text())})
    p.on('request',r=>{if(!r.url().startsWith('file:'))result.requests.push(r.url())})
    const report={width,height,birth,touch,pictures:[]}
    result.screens.push(report)
    const shot=async id=>{
      const path=width+'-'+id+'.jpg'
      const bytes=await p.screenshot({path:dir+'/'+path,type:'jpeg',quality:92})
      report.pictures.push(path)
      return createHash('sha256').update(bytes).digest('hex')
    }
    const tap=async q=>touch?p.locator(q).tap():p.locator(q).click()
    const arrived=()=>p.locator('main:not([data-traveling])').waitFor({timeout:15000})
    const text=q=>p.locator(q).innerText()
    const raw=()=>p.evaluate(()=>localStorage.getItem('18city/suzhou/sample/1'))
    const look=async id=>{await tap('#nav');await tap('[data-target="'+id+'"]')}
    const go=async id=>{await tap('#places');await tap('[data-id="'+id+'"]')}
    const fullMap=async()=>{
      const items=await p.locator('[data-landmark]').evaluateAll(els=>els.map(el=>{
        const {x,y,width,height}=el.getBoundingClientRect()
        const clickable=el.contains(document.elementFromPoint(x+width/2,y+height/2))
        return {id:el.dataset.landmark,x,y,width,height,clickable}
      }))
      assert.deepEqual(items.map(el=>el.id).sort(),Object.keys(landmarks).sort())
      for(const a of items){
        assert(a.clickable&&a.width>0&&a.height>0&&a.x>=0&&a.y>=0&&a.x+a.width<=width&&a.y+a.height<=height,JSON.stringify(a))
        for(const b of items)if(a!==b)assert(a.x>=b.x+b.width||b.x>=a.x+a.width||a.y>=b.y+b.height||b.y>=a.y+a.height,JSON.stringify([a,b]))
      }
      return items.map(el=>el.id)
    }
    const centered=async id=>{
      const box=await p.locator('#pin-'+id).boundingBox()
      assert(box&&Math.abs(box.x+box.width/2-width/2)<2,'人物没有居中 '+id)
      assert(box.y>0&&box.y<height*.52)
    }
    await p.goto(file)
    const fresh=await raw()
    assert(['gusu','pingjiang','huxi'].includes(JSON.parse(fresh).birth))
    await p.reload()
    assert.equal(await raw(),fresh)
    report.starts=[]
    for(const id of [...Object.keys(homes).filter(k=>k!==birth),birth]){
      await p.evaluate(birth=>localStorage.setItem('18city/suzhou/sample/1',JSON.stringify({version:1,city:'suzhou',birth,choices:[]})),id)
      await p.reload()
      const initial=await raw()
      assert.equal(await text('#viewpoint'),'出生地 · '+homes[id])
      await centered('home')
      assert(await p.locator('#atlas-pins').isHidden())
      const image=id===birth?'birth':'birth-'+id
      if(id!==birth)await shot(image)
      if(width===390){
        const amber=()=>p.locator('canvas').evaluate(canvas=>{
          const gl=canvas.getContext('webgl2'),pixels=new Uint8Array(40*60*4)
          gl.readPixels(canvas.width/2-20,canvas.height/2-30,40,60,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
          let count=0
          for(let i=0;i<pixels.length;i+=4)if(pixels[i]>251&&Math.abs(pixels[i+1]-196)<3&&Math.abs(pixels[i+2]-79)<3)count++
          return count
        })
        let visible=0
        for(let round=0;round<2&&visible<=100;round++){
          if(round)for(let k=0;k<2;k++)await p.keyboard.press('t')
          for(let s=0;s<6&&visible<=100;s++){
            await tap('#spin')
            visible=await amber()
          }
        }
        await shot('occlusion-'+id)
        await tap('#clean')
        const quiet=await amber()
        assert(visible-quiet>100,'遮挡提示未显示 '+id+' '+visible+' '+quiet)
        ;(report.occlusion??={})[id]={visible,quiet}
        await tap('#clean')
      }
      await look('wide')
      const targets=await fullMap()
      await look('birth')
      await centered('home')
      assert.equal(await raw(),initial)
      report.starts.push({birth:id,image:width+'-'+image+'.jpg',targets})
    }
    const before=await raw()
    assert.equal(await text('#viewpoint'),'出生地 · '+name)
    await centered('home')
    const first=await shot('birth')
    await tap('#nav')
    assert.equal(await p.locator('[data-target]').count(),8)
    assert.equal(await p.locator('[data-target][aria-current]').getAttribute('data-target'),'birth')
    assert.equal(await p.locator('.landmarks img').evaluateAll(images=>images.filter(img=>img.complete&&img.naturalWidth>0).length),5)
    assert(await p.locator('#paper').evaluate(el=>el.scrollHeight<=el.clientHeight+1),'一键导航溢出')
    await shot('nav')
    await tap('[data-target=wide]')
    assert.equal(await text('#viewpoint'),'苏州 · 全景')
    const overview=await shot('wide')
    assert.notEqual(first,overview)
    report.landmarkTaps=[]
    for(const [id,label] of Object.entries(landmarks)){
      await tap('[data-landmark='+id+']')
      assert((await text('#viewpoint')).includes(label))
      assert(await p.locator('#detail').isHidden())
      assert.equal(await raw(),before)
      await tap('#nav')
      assert.equal(await p.locator('[data-target][aria-current]').getAttribute('data-target'),id)
      await tap('[data-target=wide]')
      report.landmarkTaps.push(label)
    }
    await look('birth')
    for(let i=0;i<8&&await p.locator('#viewpoint').innerText()!=='苏州 · 全景';i++)await tap('#minus')
    assert.equal(await text('#viewpoint'),'苏州 · 全景')
    await fullMap()
    for(const [id,label] of [['shop','观前街'],['garden','水榭'],['wall','相门'],['gate','东方之门'],['studio','积庆桥']]){
      await look(id)
      assert((await text('#viewpoint')).includes(label))
      if(['gate','studio'].includes(id)||width===390)await shot(id)
    }
    await tap('#spin')
    const rotated=await shot('turn')
    await tap('#plus')
    assert.notEqual(rotated,await shot('zoom'))
    await tap('#minus')
    await look('birth');await centered('home')
    if(width===390){
      const initialPin=await p.locator('#pin-home').boundingBox()
      const cdp=await p.context().newCDPSession(p)
      const pinch=(type,d)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{x:170-d,y:486,id:0},{x:170+d,y:486,id:1}]:[]})
      await pinch('touchStart',81);await pinch('touchMove',62);await pinch('touchMove',45);await pinch('touchEnd',0)
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
      assert.notEqual(first,await shot('pinch'))
      const box=await p.locator('#pin-home').boundingBox()
      assert(box&&box.y>initialPin.y+5,'捏合后人物应变小')
      report.pinch=true
    }else if(!touch){
      await p.mouse.move(760,720);await p.mouse.wheel(0,180)
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
      assert.notEqual(first,await shot('wheel'))
      report.wheel=true
    }
    await tap('#locate');await centered('home')
    assert.equal(await raw(),before)
    await go('gate')
    assert(await p.locator('#act').isDisabled())
    await tap('#back')
    await look('studio')
    await tap('#pin-studio')
    const preview=await text('#detail')
    assert(preview.includes('+12 币')&&preview.includes('精力 -21'))
    await shot('preview')
    await tap('#back')
    assert.equal(await raw(),before)
    await tap('#pin-studio')
    await tap('#act')
    assert.deepEqual(JSON.parse(await raw()).choices,['studio'])
    assert.match(await text('#stats'),/48 币\s*精力 69\s*画艺 1/)
    await shot('walking')
    await arrived()
    assert.equal(await text('#viewpoint'),'我的位置 · 平江路')
    await centered('studio')
    await shot('after')
    report.settlement=await text('#clock')+' '+await text('#stats')
    await p.reload()
    await centered('studio')
    assert.equal(await text('#viewpoint'),'我的位置 · 平江路')
    const saved=await raw()
    await look('birth')
    assert.equal(await text('#viewpoint'),'出生地 · '+name)
    await shot('return-birth')
    await look('me');await centered('studio')
    assert.equal(saved,await raw())
    await go('gate')
    assert(await p.locator('#act').isEnabled())
    await tap('#act')
    await arrived()
    await centered('gate')
    for(let i=0;i<3;i++){await go('home');await tap('#act');await arrived()}
    assert.match(await text('#inside'),/沿河的两份约定/)
    assert.deepEqual(JSON.parse(await raw()).choices,['studio','gate','home','home','home'])
    assert.match(await text('#stats'),/12 币/)
    report.ending=await text('#inside h2')
    await shot('ending')
    await tap('#again');assert.equal(JSON.parse(await raw()).choices.length,0)
    await p.close();archive()
    console.log('OK',width,report.settlement,report.ending)
  }
  const p=await browser.newPage({viewport:{width:390,height:844},offline:true})
  await p.addInitScript(()=>{Storage.prototype.setItem=function(){throw new Error('storage disabled')}})
  await p.goto(file)
  await p.locator('#places').click();await p.locator('[data-id="studio"]').click();await p.locator('#act').click()
  assert.match(await p.locator('#error').innerText(),/未保存/)
  assert.match(await p.locator('#stats').innerText(),/48 币/)
  await p.locator('main:not([data-traveling])').waitFor({timeout:15000})
  await p.screenshot({path:dir+'/storage.jpg'})
  result.storage='write refused, warning visible, session playable'
  assert.deepEqual(result.errors,[])
  assert.deepEqual(result.requests,[])
  result.pass=true
  console.log('OK offline, no page errors, storage failure visible')
}finally{archive();await browser.close()}
