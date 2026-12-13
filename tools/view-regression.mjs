import {chromium} from 'playwright'
import {existsSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const file=process.argv[2]||'index.html',dir=process.argv[3]||'output/view-regression'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:existsSync(chromium.executablePath())?undefined:'chrome',args:['--enable-unsafe-swiftshader']})
const result={html:createHash('sha256').update(readFileSync(file)).digest('hex'),errors:[],measurements:[]}
const {measurements}=result
function check(test,actual,expected){
  const error=Math.abs(actual-expected)
  measurements.push({test,actual,expected,error,pass:error<2})
}
try{
  const p=await browser.newPage({viewport:{width:1536,height:1024},hasTouch:true,offline:true})
  p.on('pageerror',e=>result.errors.push(String(e)))
  p.setDefaultTimeout(8000)
  await p.goto(pathToFileURL(file).href)
  await p.evaluate(()=>localStorage.setItem('18city/suzhou/sample/1',JSON.stringify({version:1,city:'suzhou',birth:'pingjiang',choices:[]})))
  await p.reload()
  const tick=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  const pin=()=>p.locator('#pin-home').evaluate(el=>parseFloat(el.style.left))
  const click=id=>p.locator(id).click()
  const raw=()=>p.evaluate(()=>localStorage.getItem('18city/suzhou/sample/1'))
  const before=await raw()
  const resize=async (width,height)=>{await p.setViewportSize({width,height});await tick()}
  const drag=async (x,y,to)=>{await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(to,y);await p.mouse.up();await tick()}
  // 正交镜头中同一根竖线的投影横坐标相同，可直接用住处标牌测量指针锚定。
  await p.mouse.move(1068,570);await p.mouse.wheel(0,-150);await tick()
  check('off-centre wheel',await pin(),1068-300*Math.exp(.27))
  await click('#locate')
  await drag(720,600,816)
  check('pan',await pin(),864)
  await resize(1536,1000);await resize(1536,1024)
  check('pan after resize',await pin(),864)
  await click('#locate')
  await drag(720,600,816)
  await click('#places');await click('[data-id=studio]')
  await resize(390,844);await resize(1536,1024)
  await click('#back')
  check('cancel after rotation',await pin(),864)
  await resize(390,844);await click('#locate')
  const cdp=await p.context().newCDPSession(p)
  const touch=(type,x,d)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{x:x-d,y:465,id:0},{x:x+d,y:465,id:1}]:[]})
  await touch('touchStart',255,60);await touch('touchMove',240,90);await touch('touchEnd');await tick()
  check('off-centre pinch with pan',await pin(),150)
  await click('#locate')
  const home=await p.locator('#pin-home').boundingBox()
  await drag(195,home.y+home.height/2,245)
  check('drag from label',await pin(),245)
  assert(await p.locator('#detail').isHidden(),'拖动不能误触地点')
  await click('#locate')
  const points=(type,d)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{x:245-d,y:home.y+15,id:0},{x:245+d,y:home.y+15,id:1}]:[]})
  await points('touchStart',50);await points('touchMove',65);await points('touchEnd');await tick()
  check('pinch from label',await pin(),180)
  assert(await p.locator('#detail').isHidden(),'双指不能误触地点')
  assert.equal(await raw(),before)
  result.saveUnchanged=true
  assert.deepEqual(result.errors,[])
  assert(measurements.every(m=>m.pass),'camera anchor moved')
  result.pass=true
}finally{
  writeFileSync(dir+'/anchors.json',JSON.stringify(result,null,2)+'\n')
  console.log(result)
  await browser.close()
}
