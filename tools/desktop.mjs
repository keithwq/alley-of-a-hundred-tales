import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'

const file=process.argv[2]||'index.html',dir=process.argv[3]||'output/desktop'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:existsSync(chromium.executablePath())?undefined:'chrome',args:['--enable-unsafe-swiftshader']})
const report={html:createHash('sha256').update(readFileSync(file)).digest('hex'),browser:browser.version(),errors:[],external:[],screens:[]}
const save=()=>writeFileSync(dir+'/desktop.json',JSON.stringify(report,null,2)+'\n')
const key='18city/suzhou/sample/1'
async function open(width,height){
  const p=await browser.newPage({viewport:{width,height},offline:true,hasTouch:false})
  p.setDefaultTimeout(9000)
  p.on('pageerror',e=>report.errors.push(String(e)))
  p.on('console',e=>{if(e.type()==='error')report.errors.push(e.text())})
  p.on('request',r=>{if(!r.url().startsWith('file:'))report.external.push(r.url())})
  await p.goto(pathToFileURL(file).href)
  await p.evaluate(key=>localStorage.setItem(key,JSON.stringify({version:1,city:'suzhou',birth:'pingjiang',choices:[]})),key)
  await p.reload()
  return p
}
async function test(width,height){
  const p=await open(width,height),mouse=p.mouse,kb=p.keyboard,press=k=>kb.press(k)
  const row={width,height,birth:'pingjiang',checks:{},pictures:[]}
  report.screens.push(row)
  const shot=async name=>{
    const f=width+'-'+name+'.jpg'
    await p.screenshot({path:dir+'/'+f,type:'jpeg',quality:92})
    row.pictures.push(f)
  }
  const raw=()=>p.evaluate(key=>localStorage.getItem(key),key)
  const arrived=()=>p.locator('main:not([data-traveling])').waitFor({timeout:15000})
  const before=await raw()
  const pin=()=>p.locator('#pin-home').evaluate(el=>[parseFloat(el.style.left),parseFloat(el.style.top)])
  const direction=()=>p.locator('#compass').evaluate(el=>el.style.getPropertyValue('--direction'))
  const drag=async(button,x,y,dx)=>{
    await mouse.move(x,y);await mouse.down({button});await mouse.move(x+dx,y);await mouse.up({button})
  }
  const start=await pin(),angle=await direction(),cx=width/2,cy=height/2
  await drag('right',cx-180,cy+40,120)
  row.checks.rightDrag=(await direction())!==angle
  await p.reload()
  await press('ArrowRight')
  row.checks.arrow=(await pin())[0]<start[0]-5
  await press('f')
  row.checks.follow=(await p.locator('#viewpoint').textContent()).includes('我的位置')
  await press('Equal')
  row.checks.zoom=(await pin())[1]<start[1]-4
  await press('q')
  row.checks.turn=(await direction())!==angle
  await press('0')
  row.checks.wide=await p.locator('#atlas-pins').isVisible()
  await press('m')
  row.checks.menu=await p.locator('#paper').isVisible()
  await press('Escape')
  row.checks.guide=await p.locator('#controls').isVisible()
  assert.equal(await raw(),before)
  save()
  console.log(width,row.checks)
  assert(Object.values(row.checks).every(Boolean),'桌面操作缺失')
  const focus=()=>p.evaluate(()=>document.activeElement.id||document.activeElement.dataset.target||document.activeElement.dataset.id)
  const text=sel=>p.locator(sel).innerText()
  const click=sel=>p.locator(sel).click()
  const stable=async()=>{const last=await pin();await p.waitForTimeout(175);assert.deepEqual(await pin(),last)}
  await press('h')
  await shot('home')
  await press('Shift+/')
  assert.match(await text('#inside'),/俯角/)
  await shot('guide')
  await press('Escape')
  await press('r')
  assert((await pin())[1]>start[1]+3)
  await press('t')
  assert.deepEqual(await pin(),start)
  await press('v');assert(await p.locator('#nav').isHidden())
  await press('Escape');assert(await p.locator('#nav').isVisible())
  await kb.down('d')
  await p.waitForFunction(x=>parseFloat(document.querySelector('#pin-home').style.left)<x-45,start[0])
  await kb.up('d')
  await stable()
  await kb.down('a');await press('m')
  await stable()
  await kb.up('a')
  assert.equal(await focus(),'me')
  await press('ArrowDown');assert.equal(await focus(),'shop')
  await press('ArrowDown');await press('ArrowDown')
  assert.equal(await focus(),'studio')
  await shot('menu')
  await press('Enter')
  assert.match(await text('#viewpoint'),/积庆桥/)
  assert.equal(await focus(),'nav')
  for(const [i,name] of ['观前街','水榭','积庆桥','相门','东方之门'].entries()){
    await press(String(i+1))
    assert((await text('#viewpoint')).includes(name))
  }
  await press('m');await press('h')
  assert.equal(await text('#viewpoint'),'出生地 · 平江河畔')
  await press('j');assert.match(await text('#inside'),/十八岁的手记/)
  await press('Escape')
  await kb.down('w')
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await stable()
  await kb.up('w')
  await press('g');await press('ArrowDown');await press('Space')
  assert.equal(await focus(),'back')
  await press('0')
  assert(await p.locator('#detail').isVisible())
  await press('Escape')
  assert.equal(await focus(),'places')
  assert.equal(await raw(),before)
  row.keyboardBrowse=true
  // 全程只用键盘从行动列表选画铺、面试和回家，直至读完结局。
  for(const [i,id] of ['studio','gate','home','home','home'].entries()){
    await press('g')
    for(let n=0;n<6&&await focus()!==id;n++)await press('ArrowDown')
    assert.equal(await focus(),id)
    await press('Enter')
    assert.equal(await focus(),'back')
    await press('Tab')
    assert.equal(await focus(),'act')
    if(!i)await shot('confirm')
    await kb.down('Enter');await kb.down('Enter');await kb.up('Enter')
    assert.equal(JSON.parse(await raw()).choices.length,i+1)
    if(!i)await shot('walking')
    await arrived()
  }
  assert.match(await text('#inside'),/沿河的两份约定/)
  assert.equal(await focus(),'dismiss')
  row.keyboardEnding=JSON.parse(await raw()).choices
  await shot('ending')
  await press('Shift+Tab')
  assert.equal(await focus(),'again')
  await press('Space')
  assert.deepEqual(JSON.parse(await raw()).choices,[])
  row.retry=true
  // 用同一存档起点单独走鼠标路径，禁止用快捷键代替操作。
  await p.evaluate(([key,initial])=>localStorage.setItem(key,initial),[key,before]);await p.reload()
  await click('#controls');await click('#dismiss')
  await drag('left',cx-155,cy,90)
  assert(Math.abs((await pin())[0]-cx-90)<1)
  await click('#locate')
  await mouse.move(cx+160,cy+70)
  await mouse.wheel(0,-150)
  await p.waitForFunction(x=>parseFloat(document.querySelector('#pin-home').style.left)<x-10,cx)
  await click('#nav');await click('[data-target=wide]')
  await click('[data-landmark=studio]')
  const target=await p.locator('#pin-studio').boundingBox()
  const initialAngle=await direction()
  await drag('right',target.x+10,target.y+10,100)
  assert.notEqual(await direction(),initialAngle)
  assert(await p.locator('#detail').isHidden())
  await click('#nav');await click('[data-target=studio]')
  await click('#pin-studio');await click('#back')
  assert.equal(await raw(),before)
  await click('#pin-studio');await click('#act')
  assert.deepEqual(JSON.parse(await raw()).choices,['studio'])
  assert.match(await text('#stats'),/48 币/)
  await arrived()
  row.mouseBrowseAndCommit=true
  console.log(width,'keyboard ending, retry, mouse input OK')
  await p.close()
}
try{
  await test(1280,800)
  await test(1536,1024)
  assert.deepEqual(report.errors,[])
  assert.deepEqual(report.external,[])
  report.pass=true
}finally{save();await browser.close()}
