import {choose,preview} from './life.mjs'
import {journey} from './journey.mjs'
import {stride} from './walker.mjs'

// 唯一写账入口。播放持有一条路线，不持有修改人生状态的回调。
export function depart(state,proposal,active,fromStreet){
  if(active)return
  const next=choose(state,proposal)
  if(next===state)return
  const {path}=preview(state,proposal.id)
  const route=journey(fromStreet??path.points)
  const via=fromStreet?['从当前位置出发']:path.via
  return {next,trip:route.length?{...route,via,duration:Math.min(6500,1500+route.length*170)}:null}
}

export function placeWalker({hero,ring,pose,ground},{x,z,yaw,distance},walking){
  const y=ground(x,z)
  hero.position.set(x,y,z)
  ring.position.set(x,y+.04,z)
  pose(yaw,walking?distance/stride:null,ground)
}

export function play(trip,draw,arrive,request=requestAnimationFrame){
  let start,stopped=false
  function tick(now){
    if(stopped)return
    start??=now
    const t=Math.min(1,(now-start)/trip.duration)
    draw(trip.sample(t),t<1)
    if(t<1)request(tick)
    else arrive()
  }
  request(tick)
  return ()=>{stopped=true}
}
