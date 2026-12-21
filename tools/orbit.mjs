import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'

const file=process.argv[2]||'index.html',dir=process.argv[3]||'output/orbit'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:existsSync(chromium.executablePath())?undefined:'chrome',args:['--enable-unsafe-swiftshader']})
const report={html:createHash('sha256').update(readFileSync(file)).digest('hex'),errors:[],samples:[]}
const key='18city/suzhou/sample/1'
try{
  for(const [width,height,touch] of [[390,844,true],[844,390,true],[1280,800,false]]){
    const p=await browser.newPage({viewport:{width,height},offline:true,hasTouch:touch})
    p.on('pageerror',e=>report.errors.push(String(e)))
    p.setDefaultTimeout(8000)
    await p.goto(pathToFileURL(file).href)
    await p.evaluate(key=>localStorage.setItem(key,JSON.stringify({version:1,city:'suzhou',birth:'pingjiang',choices:[]})),key)
    await p.reload()
    const raw=()=>p.evaluate(key=>localStorage.getItem(key),key)
    const initial=await raw()
    const cdp=await p.context().newCDPSession(p)
    const x=width/2,y=height/2
    const pair=(type,dx,dy,slide=0)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:dx===undefined?[]:
      [{x:x-dx,y:y-dy+slide,id:0},{x:x+dx,y:y+dy+slide,id:1}]})
    const settle=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    const position=()=>p.evaluate(()=>{
      const home=document.getElementById('pin-home').style,studio=document.getElementById('pin-studio').style
      const [,,, ,yaw,elevation]=JSON.parse(document.querySelector('canvas').dataset.view)
      return {x:parseFloat(home.left),y:parseFloat(home.top),streetX:parseFloat(studio.left),north:parseFloat(document.getElementById('compass').style.getPropertyValue('--direction')),yaw,elevation}
    })
    const start=await position()
    for(const action of (touch?['twist','tilt']:['right','pitchDown','pitchUp','shift'])){
      await p.locator('#locate').click()
      if(touch){
        await pair('touchStart',70,0)
        if(action==='twist'){
          await pair('touchMove',66,24)
          await pair('touchMove',56,42)
        }else{
          await pair('touchMove',70,0,-28)
          await pair('touchMove',70,0,-83)
        }
        await pair('touchEnd')
      }else{
        const button=action==='shift'?'left':'right'
        if(action==='shift')await p.keyboard.down('Shift')
        await p.mouse.move(x-140,y)
        await p.mouse.down({button})
        const tx=action==='pitchDown'||action==='pitchUp'?x-140:x-20
        const ty=action==='pitchDown'?y+100:action==='pitchUp'?y-100:y
        await p.mouse.move(tx,ty,{steps:2})
        await p.mouse.up({button})
        if(action==='shift')await p.keyboard.up('Shift')
      }
      await settle()
      const end=await position()
      const centered=Math.abs(end.x-x)<1
      let pass=false
      if(action==='tilt')pass=centered&&end.y>start.y+3&&Math.abs(end.streetX-start.streetX)<1
      else if(action==='twist')pass=centered&&Math.abs(end.north-start.north)>20&&Math.abs(end.streetX-start.streetX)>35&&Math.abs(end.y-start.y)<1
      else if(action==='pitchDown')pass=centered&&end.elevation>start.elevation+15&&end.y>start.y+3&&Math.abs(end.streetX-start.streetX)<1
      else if(action==='pitchUp')pass=centered&&end.elevation<start.elevation-10&&end.y<start.y-3&&Math.abs(end.streetX-start.streetX)<1
      else pass=centered&&end.streetX>start.streetX+35&&Math.abs(end.y-start.y)<1&&Math.abs(((start.yaw-end.yaw+360)%360)-36)<1
      report.samples.push({width,height,action,start,end,pass})
      await p.screenshot({path:dir+'/'+width+'-'+action+'.jpg',type:'jpeg',quality:92})
      assert(await p.locator('#detail').isHidden())
      assert.equal(await raw(),initial)
      console.log(width,action,end,pass)
    }
    await p.close()
  }
  assert.deepEqual(report.errors,[])
  assert(report.samples.every(t=>t.pass),'镜头角度或场景投影不符')
  report.pass=true
}finally{
  writeFileSync(dir+'/orbit.json',JSON.stringify(report,null,2)+'\n')
  await browser.close()
}
