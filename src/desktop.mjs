import {landmarks} from '../maps/suzhou/city.mjs'

const markers=Object.keys(landmarks)
const targets={f:'me',h:'birth',0:'wide',...Object.fromEntries(markers.map((id,i)=>[i+1,id]))}
const keys={r:'raise',t:'lower',m:'nav',j:'diary',g:'places',v:'clean','?':'controls','/':'controls',q:'left',e:'spin','+':'plus','=':'plus','-':'minus',escape:'back'}
const steps={arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0]}
const directions={w:'arrowup',s:'arrowdown',a:'arrowleft',d:'arrowright'}
export const navKey=id=>Object.keys(targets).find(k=>targets[k]===id)?.toUpperCase()

export function binding(e){
  if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.keyCode===229)return
  const k=e.code==='Slash'&&e.shiftKey?'?':e.key.toLowerCase()
  if(e.shiftKey&&k!=='?'&&k!=='+')return
  if(Object.hasOwn(targets,k))return {target:targets[k]}
  if(Object.hasOwn(keys,k))return {action:keys[k]}
  const move=Object.hasOwn(directions,k)?directions[k]:k
  if(Object.hasOwn(steps,move))return {move}
}

export function movement(held,distance){
  let x=0,y=0
  for(const dir of new Set(held)){
    const [dx,dy]=steps[dir]
    x+=dx;y+=dy
  }
  const factor=distance/(Math.hypot(x,y)||1)
  return [x*factor,y*factor]
}

export function guide(){
  const line=(label,text)=>'<div><dt>'+label+'</dt><dd>'+text+'</dd></div>'
  const caps=text=>text.split(' ').map(k=>'<kbd>'+k+'</kbd>').join(' ')
  return '<h2>地图操作</h2><p>点地面走路，再点别处可改道。散步消耗精力，拖动看城不消耗。</p>'+
    '<div class="touch-guide"><strong>触屏手势</strong><p>单指拖动平移，双指张合缩放。</p><p>双指扭转改变方向，同时上下滑动调整俯角。</p></div>'+
    '<dl class="bindings">'+
    line('平移地图','左键拖动　'+caps('W A S D')+' 或方向键')+
    line('缩放','滚轮跟随鼠标　'+caps('+ −')+' 围绕中心')+
    line('转动镜头','按住右键或中键，横拖转向，上下拖调俯角。也可按住 Shift 拖动左键。')+
    line('键盘视角',caps('Q E')+' 左右转　'+caps('R T')+' 调俯角')+
    line('切换视角',caps('F')+' 我　'+caps('H')+' 出生地　'+caps('0')+' 全景')+
    line('一键导航',caps('M')+' 打开　'+caps('1')+' 至 '+caps('5')+' 直达地标')+
    line('日常',caps('G')+' 去哪儿　'+caps('J')+' 手记　'+caps('V')+' 纯景')+
    line('选择与确认',caps('Tab')+' 切换　'+caps('Enter')+' 或空格确认')+
    line('返回',caps('Esc')+' 关闭当前面板或回到人物身边')+
    '</dl>'
}

function stepInMenu(dialog,dir){
  const items=[...dialog.querySelectorAll('[data-target],[data-id]')]
  if(!items.length)return false
  const i=items.indexOf(document.activeElement)
  const [dx,dy]=steps[dir]
  let next=i+dx+dy
  if(dialog.classList.contains('atlas')){
    if(i>=0&&i<3&&dy>0)next=3
    if(i===3&&dy<0)next=0
  }
  items[(next+items.length)%items.length].focus()
  return true
}

export function installKeys({dialog,preview,quiet,pan,command}){
  const held=new Map()
  let raf=0,last=0
  function stop(){
    held.clear()
    cancelAnimationFrame(raf)
    raf=0
  }
  function tick(now){
    if(!held.size||document.hidden||dialog.open||preview()){stop();return}
    if(now>last){
      const dt=Math.min(70,now-last)
      last=now
      const [dx,dy]=movement(held.values(),dt*.54)
      if(dx||dy)pan(dx,dy)
    }
    raf=requestAnimationFrame(tick)
  }
  function down(e){
    if(e.target.isContentEditable||e.target.closest?.('input,textarea,select'))return
    if(e.repeat&&['Enter',' ','Escape'].includes(e.key)&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.isComposing){
      e.preventDefault()
      return
    }
    const b=binding(e)
    if(!b)return
    if(dialog.open){
      if(b.move&&stepInMenu(dialog,b.move))e.preventDefault()
      if(b.target&&dialog.classList.contains('atlas')&&!e.repeat){
        e.preventDefault()
        dialog.querySelector('[data-target="'+b.target+'"]').click()
      }
      return
    }
    if(preview()&&!['back','raise','lower','left','spin','plus','minus','clean','controls'].includes(b.action))return
    if(quiet()&&!b.move&&!['back','raise','lower','left','spin','plus','minus','clean','controls'].includes(b.action))return
    e.preventDefault()
    if(e.repeat)return
    if(b.move){
      held.set(e.code||e.key,b.move)
      const [x,y]=movement(held.values(),32)
      pan(x,y)
      if(!raf){
        last=performance.now()+100
        raf=requestAnimationFrame(tick)
      }
      return
    }
    stop()
    command(b)
  }
  window.addEventListener('keydown',down)
  window.addEventListener('keyup',e=>{
    if(held.delete(e.code||e.key)&&!held.size)stop()
  })
  window.addEventListener('blur',stop)
  document.addEventListener('visibilitychange',stop)
  document.addEventListener('pointerdown',stop,true)
  return stop
}
