import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {existsSync,writeFileSync} from 'node:fs'
import {pathToFileURL,fileURLToPath} from 'node:url'
const dir=fileURLToPath(new URL('.',import.meta.url))
const browser=await chromium.launch({channel:existsSync(chromium.executablePath())?undefined:'chrome',args:['--enable-unsafe-swiftshader']})
const report={errors:[],external:[]}
try{
  const p=await browser.newPage({viewport:{width:960,height:640},offline:true})
  p.on('pageerror',e=>report.errors.push(String(e)))
  p.on('request',r=>{if(!r.url().startsWith('file:'))report.external.push(r.url())})
  await p.goto(pathToFileURL('index.html').href)
  const key='18city/suzhou/sample/1'
  await p.evaluate(k=>localStorage.setItem(k,JSON.stringify({city:'suzhou',version:1,birth:'gusu',choices:['shop']})),key)
  await p.reload()
  await p.locator('#nav').click()
  await p.locator('[data-target=studio]').click()
  await p.evaluate(()=>{
    window.positions=[]
    const main=document.querySelector('main')
    new MutationObserver(()=>window.positions.push([+main.dataset.x,+main.dataset.z,document.querySelector('#stats').innerText])).observe(main,{attributes:true,attributeFilter:['data-x']})
  })
  const point=await p.evaluate(()=>{
    const [cx,cy,cz,span,yaw,elevation]=JSON.parse(document.querySelector('canvas').dataset.view)
    const a=yaw*Math.PI/180,e=elevation*Math.PI/180
    const x=-1.7-cx,z=0-cz
    return [innerWidth/2+(x*Math.cos(a)-z*Math.sin(a))*innerWidth/span,innerHeight/2+((x*Math.sin(a)+z*Math.cos(a))*Math.sin(e)-(0.077-cy)*Math.cos(e))*innerWidth/span]
  })
  await p.mouse.click(...point)
  await p.waitForFunction(()=>window.positions.length>=2,null,{polling:50,timeout:15000})
  report.positions=await p.evaluate(()=>window.positions)
  assert(report.positions.at(-1)[0]>-19&&report.positions.at(-1)[0]<-1.69)
  await p.reload()
  const read=()=>p.evaluate(k=>({x:+document.querySelector('main').dataset.x,z:+document.querySelector('main').dataset.z,stats:document.querySelector('#stats').innerText,save:JSON.parse(localStorage.getItem(k)),moving:document.querySelector('main').hasAttribute('data-walking')}),key)
  report.after=await read()
  assert(!report.after.moving)
  assert.deepEqual(report.after.save.choices,['shop'])
  const {x,z,spent}=report.after.save.walks.at(-1)
  assert(Math.abs(Math.hypot(x+19,z)/2-spent)<.00001)
  assert(x>-19&&x< -1.69)
  await p.reload()
  report.again=await read()
  assert.deepEqual(report.again,report.after)
  assert.deepEqual(report.errors,[])
  assert.deepEqual(report.external,[])
  report.pass=true
  console.log('normal clock reload x',x,'cost',spent,'reload identical')
}finally{
  writeFileSync(dir+'realtime.json',JSON.stringify(report,null,2)+'\n')
  await browser.close()
}
