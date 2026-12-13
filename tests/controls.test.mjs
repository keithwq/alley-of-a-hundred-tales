import assert from 'node:assert/strict'
import test from 'node:test'
import {binding,movement} from '../src/desktop.mjs'
import {gesture,orient,twoFingerView,viewFor} from '../src/camera.mjs'
import {model} from '../maps/suzhou/model.mjs'
import {wake} from '../src/life.mjs'

test('SZ-00.3 键盘同向不叠速，反向抵消，浏览器组合键与输入法保留',()=>{
  assert.deepEqual(movement(['arrowright','arrowright'],32),[32,0])
  assert.deepEqual(movement(['arrowright','arrowleft'],32),[0,0])
  assert(Math.abs(Math.hypot(...movement(['arrowup','arrowright'],32))-32)<1e-6)
  for(const key of ['W','h','0','+','q','m'])for(const modifier of ['ctrlKey','altKey','metaKey','isComposing','defaultPrevented']){
    assert.equal(binding({key,[modifier]:true}),undefined)
  }
  assert.equal(binding({key:'w',keyCode:229}),undefined)
  assert.deepEqual(binding({key:'+',shiftKey:true}),{action:'plus'})
  assert.deepEqual(binding({key:'3'}),{target:'studio'})
})
test('SZ-00.3 双指跨角度零点、轻微抖动和并行滑动有独立结果',()=>{
  const state=wake('pingjiang'),origin=viewFor('birth',state,390/844)
  const wide=viewFor('wide',state,390/844)
  const pair=(angle,y=422)=>{
    const x=75*Math.cos(angle*Math.PI/180),z=75*Math.sin(angle*Math.PI/180)
    return gesture({x:195-x,y:y-z},{x:195+x,y:y+z})
  }
  const drag={...pair(178),origin}
  const next=g=>twoFingerView(drag,g,390,844,wide)
  assert.equal(next(pair(179)).yaw,origin.yaw)
  assert(Math.abs(next(pair(-173)).yaw-origin.yaw-9)<1e-8)
  const start={...pair(0),origin}
  const up=twoFingerView(start,pair(1,342),390,844,wide)
  assert(up.elevation>origin.elevation)
  assert.equal(up.span,origin.span)
  assert.equal(up.yaw,origin.yaw)
  assert.equal(up.x,origin.x);assert.equal(up.z,origin.z)
  const wideTurn=twoFingerView({...pair(0),origin:wide},gesture({x:139,y:380},{x:251,y:464}),390,844,wide)
  assert(Math.abs(wideTurn.yaw-wide.yaw)>35)
  assert.equal(orient(origin,-12,200).yaw,348)
  assert.equal(orient(origin,724,200).elevation,72)
  assert.equal(orient(origin,724,-300).elevation,27)
})
test('SZ-00.2 普通房屋按含瓦垄外缘的屋檐或楼座检查，避免挤排',()=>{
  const plots=[]
  model(undefined,plots)
  assert(plots.some(p=>p.kind==='house')&&plots.some(p=>p.kind==='tower'))
  const separated=(a,b)=>Math.max(Math.abs(a.x-b.x)-(a.w+b.w)/2,Math.abs(a.z-b.z)-(a.d+b.d)/2)>=.75
  assert(!separated(plots[0],{...plots[0],x:plots[0].x+plots[0].w+.4}))
  for(const [i,a] of plots.entries())for(const b of plots.slice(i+1)){
    assert(separated(a,b),'检查间距 '+JSON.stringify([a,b]))
  }
})
