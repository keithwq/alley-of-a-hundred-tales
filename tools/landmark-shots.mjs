// 原场景直接渲染的菜单小图。更换模型或地标镜头后先构建一次，再运行并重建入口。
import {chromium} from 'playwright'
import {existsSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {landmarks} from '../maps/suzhou/city.mjs'

const dir=process.argv[2]||'output/landmarks'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:existsSync(chromium.executablePath())?undefined:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const p=await browser.newPage({viewport:{width:800,height:560},offline:true})
  p.setDefaultTimeout(8000)
  await p.goto(pathToFileURL('index.html').href)
  await p.evaluate(()=>localStorage.setItem('18city/suzhou/sample/1',JSON.stringify({city:'suzhou',version:1,birth:'huxi',choices:[]})))
  await p.reload()
  for(const id in landmarks){
    await p.locator('#nav').click()
    await p.locator('[data-target='+id+']').click()
    await p.locator('#clean').click()
    const width={studio:232,gate:424,garden:264,shop:304,wall:304}[id],height=width*.75
    await p.screenshot({path:dir+'/'+id+'.jpg',type:'jpeg',quality:89,clip:{x:400-width/2,y:280-height/2,width,height}})
    await p.locator('#clean').click()
  }
}finally{await browser.close()}
