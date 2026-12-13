import {homes,landmarks,hometown} from '../maps/suzhou/city.mjs'
import {recipe} from '../clay/kit.mjs'

// 不读取地图包围盒来决定人物镜头。仅主动全景按城市片区调整。
export function viewFor(key,state,aspect){
  const portrait=aspect<.86,angle=recipe.suzhou.camera.yaw
  const street=Math.max(11.4,Math.min(26,aspect*14.2))
  const normal={yaw:angle,elevation:39,y:.8,span:street}
  if(key==='wide')return {x:0,z:0,y:1,yaw:portrait?82:aspect>2?6:angle,elevation:portrait?55:42,
    span:portrait?Math.max(35,aspect*66):Math.max(59,aspect*29),label:'苏州 · 全景'}
  if(key==='birth'||key==='me'){
    const site=key==='birth'?homes[state.birth]:hometown(state.birth).sites[state.place]
    const oldHouse=site===homes.gusu
    return {...normal,elevation:oldHouse?48:normal.elevation,yaw:site===homes.pingjiang?4:oldHouse?8:angle,x:site.x,z:site.z,label:(key==='birth'?'出生地':'我的位置')+' · '+site.name}
  }
  if(!Object.hasOwn(landmarks,key))throw Error('未知地标')
  const mark=landmarks[key]
  return {...normal,x:mark.x,y:mark.y,z:mark.z,span:key==='gate'?Math.max(12,aspect*18):street,
    label:mark.district+' · '+mark.name}
}
