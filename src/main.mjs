import * as T from 'three'
import {light,texture,recipe} from '../clay/kit.mjs'
import {viewFor} from './camera.mjs'
import {homes,landmarks,hometown} from '../maps/suzhou/city.mjs'
import {model,person} from '../maps/suzhou/model.mjs'
import {wake,preview,choose,restore,encode,status,time,saveKey} from './life.mjs'

const $=id=>document.getElementById(id), canvas=document.querySelector('canvas')
const main=document.querySelector('main')
const message=text=>{$('error').hidden=false;$('error').textContent=text}
function newLife(){
  const ids=Object.keys(homes)
  return wake(ids[Math.floor(Math.random()*ids.length)])
}
let s=newLife(),locked=false
function save(){
  if(locked)return
  try{localStorage.setItem(saveKey,encode(s))}
  catch{message('本次进度未保存。请保持页面打开。')}
}
try{
  const text=localStorage.getItem(saveKey)
  if(text!==null)s=restore(text)
  else save()
}catch{
  locked=true
  message('旧存档无法读取。暂用新进度体验，保留原记录，本次不保存。')
}

function boot(){
  let sites=hometown(s.birth).sites
  const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-30,30,20,-20,.1,260)
  const town=model()
  texture(town.children[0].material)
  scene.add(town)
  light(scene,renderer)
  for(const [x,z,c,r] of [[-22,.36,'#498877',.7],[-15,-.43,'#eb8853',-1.1],[-8,.2,'#219990',-1.2],[-1.5,3,'#fab63c',-.3],[21,5,'#5b949c',.5],[-8,-12.9,'#bd6e7d',.5],[3.88,7.57,'#e89e33',-.44],[-4,-6,'#fcad55',1.2],[-18.95,-7.43,'#337584',.7]]){
    const npc=person(c)
    npc.scale.setScalar(.76);npc.position.set(x,.115,z);npc.rotation.y=r
    scene.add(npc)
  }
  const hero=person('#ec3c23')
  hero.rotation.y=.4
  scene.add(hero)
  const ring=new T.Mesh(new T.TorusGeometry(.54,.062,8,32),new T.MeshBasicMaterial({color:0xffdf69}))
  ring.rotation.x=Math.PI/2;scene.add(ring)
  const trail=new T.InstancedMesh(new T.SphereGeometry(.088,7,5),new T.MeshBasicMaterial({color:0xfff5c2}),300)
  trail.frustumCulled=false;trail.count=0;scene.add(trail)

  let selected='',key=s.rev?'me':'birth',view=viewFor(key,s,innerWidth/innerHeight),previous=null
  const fingers=new Map()
  let drag=null
  const pins={}
  for(const [id,site] of Object.entries(sites)){
    const b=document.createElement('button')
    b.className='pin';b.id='pin-'+id;b.textContent=site.name;b.title=site.kind
    b.onclick=()=>inspect(id)
    $('pins').append(b);pins[id]=b
  }
  function frame(){
    const aspect=innerWidth/innerHeight,tall=aspect<.86
    let {x,z,y,span,yaw,elevation}=view,oy=0
    if(selected){
      const site=sites[selected]
      x=site.x;z=site.z-(selected==='gate'?6.3:2)
      if(tall)oy=-.045
    }
    const width=span,h=width/aspect
    const elev=(selected?(selected==='gate'?33:38):elevation)*Math.PI/180,a=yaw*Math.PI/180
    const shift=selected&&!tall?-.135*width:0
    const look=new T.Vector3(x,selected?1.25:y,z)
    look.add(new T.Vector3(Math.cos(a),0,-Math.sin(a)).multiplyScalar(shift))
    camera.position.set(Math.cos(elev)*Math.sin(a),Math.sin(elev),Math.cos(elev)*Math.cos(a)).multiplyScalar(100).add(look)
    camera.lookAt(look)
    Object.assign(camera,{left:-width/2,right:width/2,top:h*(.5+oy),bottom:h*(-.5+oy)})
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
    $('viewpoint').hidden=!view.label
    $('viewpoint').textContent=view.label||''
    const used=[]
    const toolbar=document.querySelector('nav')
    if(!selected&&tall&&!main.classList.contains('quiet'))toolbar.style.bottom=innerHeight-$('note').getBoundingClientRect().top+12+'px'
    else toolbar.style.bottom=''
    const avoid=[toolbar,$('note'),$('places'),$('viewpoint')].map(el=>el.getBoundingClientRect())
    for(const id of new Set([s.place,'studio','shop','gate','home','garden','wall'])){
      const {x,z}=sites[id], b=pins[id]
      const v=new T.Vector3(x,id===s.place?2.38:1.29,z).project(camera)
      const u=(v.x+1)*innerWidth/2,t=(1-v.y)*innerHeight/2
      b.style.left=u+'px';b.style.top=t+'px'
      const margin=id==='gate'?48:38
      b.hidden=u<margin||u>innerWidth-margin||t<(tall?132:innerHeight<540?85:98)||t>innerHeight-16||
        avoid.some(r=>r.width&&u+margin>r.left&&u-margin<r.right&&t+12>r.top&&t-43<r.bottom)||
        used.some(([px,py])=>Math.abs(px-u)<(tall?70:91)&&Math.abs(py-t)<46)
      if(!b.hidden)used.push([u,t])
    }
  }
  function navigate(target){
    key=target;selected='';previous=null
    main.classList.remove('focus');$('detail').hidden=true;trail.count=0
    view=viewFor(key,s,innerWidth/innerHeight)
    frame()
  }
  function cancel(){
    if(!previous)return
    selected='';view=previous;previous=null
    main.classList.remove('focus');$('detail').hidden=true;trail.count=0
    frame()
  }
  function showState(){
    sites=hometown(s.birth).sites
    pins.home.textContent=sites.home.name
    const site=sites[s.place]
    hero.position.set(site.x,.13,site.z)
    ring.position.set(site.x,.17,site.z)
    renderer.shadowMap.needsUpdate=true
    $('clock').innerHTML='第 '+s.day+' 天 <span>'+time(s.at)+'</span>'
    $('stats').innerHTML='<span>'+s.cash+' 币</span>精力 '+s.energy+'　画艺 '+s.art
    for(const [id,b] of Object.entries(pins)){
      b.className='pin'+(s.place===id?' here':s.done.includes(id)?' done':'')
    }
    const last=s.log.at(-1)
    const title=s.ending||(last?site.name+' · '+site.kind:'重生18岁之我在苏州')
    const body=last?.story||'那年我没去面试，也没回阿禾的信。重来一次，三天后要交 30 币房租。'
    $('note').innerHTML='<strong>'+title+'</strong><p>'+body+'</p><small>'+status(s)+'</small>'
    $('places').textContent=s.ending?'再来一次':'去哪儿'
  }
  function drawPath(points){
    let n=0
    for(let j=1;j<points.length;j++){
      const [a,b]=points[j-1],[x,z]=points[j],steps=Math.ceil(Math.hypot(x-a,z-b)/.43)
      for(let i=0;i<steps;i++)trail.setMatrixAt(n++,new T.Matrix4().makeTranslation(a+(x-a)*i/steps,.23,b+(z-b)*i/steps))
    }
    trail.count=n;trail.instanceMatrix.needsUpdate=true
  }
  function inspect(id){
    if(s.ending){journal();return}
    const proposal=preview(s,id),{task,path,why,end,energy}=proposal,site=sites[id]
    previous={...view}
    selected=id;main.classList.add('focus')
    view={...view,span:innerWidth<680?13:23,yaw:recipe.suzhou.camera.yaw}
    $('detail').hidden=false
    const chips=['到达 '+time(s.at+path.minutes),id==='home'?(s.day===3?'结算房租':'次日 08:00'):'结束 '+time(end)]
    if(task.cash)chips.push((task.cash>0?'+':'')+task.cash+' 币')
    if(energy&&id!=='home')chips.push('精力 '+(energy>0?'+':'')+energy)
    if(task.art)chips.push('画艺 +1')
    const travel=path.minutes?path.minutes+' 分钟 · '+path.via.join(' → '):'你就在这里'
    $('detail').innerHTML='<button id="back" aria-label="取消">×</button><h2>'+site.name+' · '+site.kind+'</h2><p>'+site.description+'</p><small>'+travel+'</small><p class="cost">'+chips.map(chip=>'<span>'+chip+'</span>').join('')+'</p>'+(why?'<p class="why">'+why+'</p>':'')+'<button class="primary" id="act">'+task.title+'</button>'
    $('back').onclick=cancel
    $('act').disabled=!!why
    $('act').onclick=()=>{
      if(selected!==id||why)return
      const next=choose(s,proposal)
      if(next===s)return
      s=next
      save();showState();navigate('me')
      if(s.ending)journal()
    }
    drawPath(path.points)
    frame()
    $('back').focus({preventScroll:true})
  }
  function sheet(html){
    $('paper').classList.toggle('atlas',html.includes('data-target'))
    $('inside').innerHTML=html;$('paper').showModal();$('paper').scrollTop=0
  }
  function journal(){
    const logs=s.log.map(({day,id,at,story})=>'<div class="log"><small>第 '+day+' 天　'+time(at)+'　'+sites[id].name+'</small><p>'+story+'</p></div>')
    sheet('<h2>'+(s.ending||'十八岁的手记')+'</h2><p>阿禾好感 '+s.friends+'　画艺 '+s.art+'　'+(s.ending?'房租已结算':'第 3 天收租 30 币')+'</p>'+(s.ending?'<button id="again">再回到十八岁</button>':'')+(logs.reverse().join('')||'<p>“以前总以为还有很多明天。”</p><p>先挑一处想去的地方。看地图、读手记都不耗时间，每晚回家过夜。三天后，看看这一次做了哪些不同的选择。</p>'))
    if(s.ending)$('again').onclick=()=>{
      s=newLife();save();$('paper').close();showState();navigate('birth')
    }
  }
  $('diary').onclick=journal
  $('places').onclick=()=>{
    if(s.ending){journal();return}
    sheet('<h2>今天去哪儿</h2><p>'+status(s)+'</p>'+Object.entries(sites).map(([id,p])=>'<button data-id="'+id+'">'+p.name+' · '+p.kind+'<small>'+preview(s,id).task.title+' ›</small></button>').join(''))
    for(const btn of $('inside').querySelectorAll('button'))btn.onclick=()=>{$('paper').close();inspect(btn.dataset.id)}
  }
  $('nav').onclick=()=>{
    const item=(id,name,caption,cls='')=>'<button class="destination '+cls+'" data-target="'+id+'">'+name+'<small>'+caption+' ›</small></button>'
    sheet('<h2>一键导航</h2><p>切换视角，人物留在原地。</p>'+
      item('me','我的位置',sites[s.place].name,'shortcut')+item('birth','我的出生地',sites.home.name,'shortcut')+
      item('wide','全景','苏州','shortcut')+'<h3>按地标查看街区</h3>'+
      Object.entries(landmarks).map(([id,p])=>item(id,p.name,p.district)).join(''))
    for(const el of $('inside').querySelectorAll('[data-target]'))el.onclick=()=>{
      $('paper').close();navigate(el.dataset.target)
    }
  }
  function bounded(width){
    return T.MathUtils.clamp(width,7.2,viewFor('wide',s,innerWidth/innerHeight).span)
  }
  function zoom(ratio){
    view.span=bounded(view.span*ratio)
    if(!selected&&view.span===viewFor('wide',s,innerWidth/innerHeight).span){navigate('wide');return}
    if(key==='wide')view.label=''
    frame()
  }
  $('plus').onclick=()=>zoom(.77);$('minus').onclick=()=>zoom(1.3)
  $('locate').onclick=()=>navigate('me')
  $('spin').onclick=()=>{view.yaw=(view.yaw+60)%360;frame()}
  $('clean').onclick=()=>{$('clean').textContent=main.classList.toggle('quiet')?'返回':'纯景';frame()}
  canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(T.MathUtils.clamp(e.deltaY*.0018,-.5,.5)))}
  function gesture(){
    const [a,b]=fingers.values()
    if(!a)return null
    if(!b)return {x:a.x,z:a.y,distance:0}
    return {x:(a.x+b.x)/2,z:(a.y+b.y)/2,distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
  }
  function begin(){drag={...gesture(),origin:{...view}}}
  canvas.onpointerdown=e=>{
    if(selected||fingers.size>=2)return
    canvas.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});begin()
  }
  canvas.onpointermove=e=>{
    if(!fingers.has(e.pointerId))return
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    const g=gesture(),o=drag.origin
    view.span=bounded(g.distance?o.span*drag.distance/g.distance:o.span)
    const a=o.yaw*Math.PI/180,dx=(g.x-drag.x)*view.span/innerWidth,dz=(g.z-drag.z)*view.span/innerWidth/Math.sin(o.elevation*Math.PI/180)
    view.x=T.MathUtils.clamp(o.x-dx*Math.cos(a)-dz*Math.sin(a),-26,24)
    view.z=T.MathUtils.clamp(o.z+dx*Math.sin(a)-dz*Math.cos(a),-15,13)
    view.label=''
    frame()
  }
  function end(e){
    if(!fingers.delete(e.pointerId))return
    if(drag.distance&&view.span>=viewFor('wide',s,innerWidth/innerHeight).span)navigate('wide')
    begin()
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=end
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!$('paper').open){
      if(main.classList.contains('quiet'))$('clean').click()
      else if(selected)cancel()
      else navigate('me')
    }
  })
  function resize(){
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.65))
    renderer.setSize(innerWidth,innerHeight,false)
    if(selected){previous=viewFor(key,s,innerWidth/innerHeight);view.span=innerWidth<680?13:23;frame()}
    else navigate(key)
  }
  window.addEventListener('resize',resize)
  showState();resize()
}
try{boot()}catch(error){message('场景未能加载，请用支持 WebGL 2 的浏览器打开。');console.error(error)}
