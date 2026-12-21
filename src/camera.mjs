import {homes,landmarks,hometown} from '../maps/suzhou/city.mjs'
import {recipe} from '../clay/kit.mjs'

// 不读取地图包围盒来决定人物镜头。仅主动全景按城市片区调整。
export function viewFor(key,state,aspect){
  const portrait=aspect<.86,angle=recipe.suzhou.camera.yaw
  const street=Math.max(15,Math.min(34,aspect*18.5))
  const normal={key,yaw:angle,elevation:39,y:.8,span:street}
  if(key==='wide')return {key,x:52,z:-34,y:1,yaw:portrait?82:aspect>2?6:angle,elevation:portrait?55:42,
    span:portrait?Math.max(122,aspect*210):Math.max(205,aspect*118),label:'苏州 · 全景'}
  if(key==='birth'||key==='me'){
    const site=key==='birth'?homes[state.birth]:hometown(state.birth).sites[state.place]
    const oldHouse=site===homes.gusu
    const local=oldHouse?{elevation:48,yaw:8}:site===homes.huxi?{elevation:45,yaw:9}:site===homes.pingjiang?{yaw:4}:{}
    return {...normal,...local,x:site.x,z:site.z,label:(key==='birth'?'出生地':'我的位置')+' · '+site.name}
  }
  if(!Object.hasOwn(landmarks,key))throw Error('未知地标')
  const mark=landmarks[key]
  return {...normal,x:mark.x,y:mark.y,z:mark.z,span:key==='gate'?Math.max(20,aspect*26):street,
    label:mark.district+' · '+mark.name}
}

const limit=(v,min,max)=>Math.max(min,Math.min(v,max))
const rad=Math.PI/180

// 账本已在终点。只有跟随镜头读取行走中的坐标，手动看城后不再覆盖玩家取景。
export function followView(view,position){
  return view.following?{...view,x:position.x,z:position.z}:view
}
export function freeView(view){
  return view.following?{...view,following:false,label:''}:view
}
export function followWalkView(view){
  return {...view,key:'me',y:.8,label:'跟随中 · 散步',following:true}
}
export function zoomFollowView(view,ratio,wide){
  const next={...view,span:limit(view.span*ratio,7.2,wide.span)}
  delete next.scale
  return next
}

// 视线瞄准高度固定。反投影时同一高度的常量会在两个手势位置间抵消。
export function moveView(start,from,to,ratio,width,height,wide){
  const span=limit(start.span*ratio,7.2,wide.span)
  if(ratio>1&&span===wide.span)return wide
  const dx=((from.x-width/2)*start.span-(to.x-width/2)*span)/width
  const dz=((from.y-height/2)*start.span-(to.y-height/2)*span)/(width*Math.sin(start.elevation*rad))
  const a=start.yaw*rad
  const x=limit(start.x+dx*Math.cos(a)+dz*Math.sin(a),-76,98)
  const z=limit(start.z-dx*Math.sin(a)+dz*Math.cos(a),-56,52)
  const shifted=Math.abs(x-start.x)+Math.abs(z-start.z)>1e-6
  const changed=shifted||span!==start.span
  const label=shifted||(start.key==='wide'&&changed)?'':start.label
  const view={...start,x,z,span,label}
  if(span!==start.span)delete view.scale
  return view
}

// 当浏览器地址栏伸缩、屏幕旋转时，保留玩家实际看着的街角。
export function resizeView(view,state,aspect,nextAspect){
  const preset=viewFor(view.key,state,aspect)
  const next=viewFor(view.key,state,nextAspect)
  if(view.key==='wide'&&view.label&&view.yaw===preset.yaw&&view.elevation===preset.elevation)return next
  const max=viewFor('wide',state,nextAspect).span
  const scale=view.scale??view.span/preset.span
  return {...view,scale,span:limit(next.span*scale,7.2,max)}
}

export function northAngle(view){
  const a=view.yaw*rad
  return Math.atan2(Math.sin(a),Math.cos(a)*Math.sin(view.elevation*rad))/rad
}

export function orient(view,yaw,elevation){
  return {...view,yaw:(yaw%360+360)%360,elevation:limit(elevation,27,72)}
}

// 桌面右键/中键/Shift+左键按通行 3D 转盘方向：右拖场景右转（yaw 减小），下拖变俯视（elevation 增大）。
export function orbitView(view,dx,dy){
  return orient(view,view.yaw-dx*.3,view.elevation+dy*.2)
}

export function gesture(a,b){
  if(!b)return {...a,distance:0}
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),
    angle:Math.atan2(b.y-a.y,b.x-a.x)/rad,first:a.y,second:b.y}
}

// 两个指针的 move 可能分开发送。两个触点同向移过阈值才锁定俯仰，直到抬指。
export function twoFingerView(drag,g,width,height,wide){
  const start=drag.origin
  const delta=g.angle-(drag.lastAngle??drag.angle)
  drag.twist=(drag.twist||0)+(delta+540)%360-180
  drag.lastAngle=g.angle
  const dy=g.y-drag.y,dx=g.x-drag.x
  const parallel=(g.first-drag.first)*Math.sign(dy)>6&&(g.second-drag.second)*Math.sign(dy)>6
  if(!drag.tilting&&parallel&&Math.abs(dy)>Math.max(10,Math.abs(dx)*1.5)&&
    Math.abs(g.distance-drag.distance)<Math.max(9,drag.distance*.12)&&Math.abs(drag.twist)<9)drag.tilting=true
  if(drag.tilting)return orient(start,start.yaw,start.elevation-dy*.23)
  const ratio=Math.abs(g.distance-drag.distance)<2?1:drag.distance/g.distance
  const next=moveView(start,drag,g,ratio,width,height,wide)
  if(Math.abs(drag.twist)<3)return next
  // 在最大视野里扭转时，两指间距略有缩短也要能转动。
  if(next===wide&&start.span!==wide.span)return next
  return orient(next===wide?start:next,start.yaw+drag.twist,start.elevation)
}
