import {navKey} from './desktop.mjs'
import {Vector3} from 'three'
import {landmarks} from '../maps/suzhou/city.mjs'

const pictures=LANDMARK_SHOTS
const symbols={
  me:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  birth:'<path d="m2 11 10-8 10 8M5 10v10h5v-6h4v6h5V10"/>',
  wide:'<path d="m2 6 7-3 6 3 7-3v15l-7 3-6-3-7 3ZM9 3v15m6-12v15"/>'
}

function landmarkTitles(id,mark){
  return id==='studio'?{title:mark.district,caption:mark.name}:{title:mark.name,caption:mark.district}
}

export function menu(sites,place,active){
  const button=(id,title,caption)=>{
    const icon=symbols[id]?'<svg aria-hidden="true" viewBox="0 0 24 24">'+symbols[id]+'</svg>':
      '<img src="'+pictures[id]+'" alt="">'
    return '<button class="destination" data-target="'+id+'" '+(active===id?'aria-current="location"':'')+'>'+
      icon+'<span>'+title+'<small>'+caption+'</small></span><kbd>'+navKey(id)+'</kbd></button>'
  }
  return '<h2>一键导航</h2><p>只移动镜头，你还在'+sites[place].name+'。</p><div class="shortcuts">'+
    button('me','我的位置',sites[place].name)+button('birth','我的出生地',sites.home.name)+button('wide','全景','苏州')+
    '</div><h3>按地标查看街区</h3><div class="landmarks">'+
    Object.entries(landmarks).map(([id,p])=>{
      const {title,caption}=landmarkTitles(id,p)
      return button(id,title,caption)
    }).join('')+'</div>'
}

const offsets=[[0,-30],[0,30],[-52,0],[52,0],[0,-56],[0,56],[-52,-30],[52,-30],[-52,30],[52,30]]
function intersects({left,top,right,bottom},other){
  return left<other.right+6&&right>other.left-6&&top<other.bottom+6&&bottom>other.top-6
}

// 全景直接使用三维地标的投影。文字可以避开工具栏，连线始终落在模型锚点。
export function mapLabels(layer,navigate){
  const buttons=Object.entries(landmarks).map(([id,mark])=>{
    const el=document.createElement('button')
    el.className='map-label'
    el.dataset.landmark=id
    const name=document.createElement('span')
    const {title:label}=landmarkTitles(id,mark)
    name.textContent=label
    el.setAttribute('aria-label',id==='studio'?'查看'+mark.district+'（'+mark.name+'）周边':'查看'+mark.name+'周边')
    el.onclick=()=>navigate(id)
    const line=document.createElement('i')
    el.append(line,name)
    layer.append(el)
    return {el,line,mark,label}
  })
  const you=layer.querySelector('#you')
  return (camera,hero,avoid)=>{
    function project({x,y,z}){
      const p=new Vector3(x,y,z).project(camera)
      return [(p.x+1)*innerWidth/2,(1-p.y)*innerHeight/2]
    }
    const [mx,my]=project(hero)
    you.style.left=mx+'px';you.style.top=my+'px'
    const taken=[...avoid,you.getBoundingClientRect()].filter(r=>r.width)
    for(const {el,line,mark,label} of buttons){
      const [x,y]=project(mark)
      const w=label.length===4?82:68,h=34
      el.hidden=true
      if(x<0||y<0||x>innerWidth||y>innerHeight)continue
      for(const [dx,dy] of offsets){
        const cx=Math.max(w/2+8,Math.min(innerWidth-w/2-8,x+dx)),cy=y+dy
        const rect={left:cx-w/2,top:cy-h/2,right:cx+w/2,bottom:cy+h/2}
        if(rect.top<8||rect.bottom>innerHeight-8||taken.some(r=>intersects(rect,r)))continue
        taken.push(rect)
        el.hidden=false
        Object.assign(el.style,{left:cx+'px',top:cy+'px',width:w+'px'})
        line.style.width=Math.hypot(x-cx,y-cy)+'px'
        line.style.transform='rotate('+Math.atan2(y-cy,x-cx)+'rad)'
        break
      }
    }
  }
}
