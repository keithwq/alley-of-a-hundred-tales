import test from 'node:test'
import assert from 'node:assert/strict'
import {viewFor,followView,freeView,resizeView,moveView,orient,followWalkView,zoomFollowView} from '../src/camera.mjs'
import {journey} from '../src/journey.mjs'
import {route,city} from '../maps/suzhou/city.mjs'

const state={birth:'gusu',place:'studio'}
const path=journey(route('shop','studio').points)
const lock=()=>({...viewFor('me',state,.46),following:true})
test('D1 三种屏幕跟随途中坐标，转屏仍是局部视野',()=>{
  let view=lock(),aspect=.46
  for(const next of [390/844,844/390,1536/1024]){
    view=resizeView(view,state,aspect,next)
    for(let i=0;i<=100;i++){
      const p=path.sample(i/100)
      view=followView(view,p)
      assert.deepEqual([view.x,view.z],[p.x,p.z])
      assert(view.span<viewFor('wide',state,next).span*.8)
    }
    aspect=next
  }
})
test('D2 自由镜头下一帧和抵达都不应被抢回，反例强制跟随',()=>{
  const start=freeView(followView(lock(),path.sample(.2)))
  const wide=viewFor('wide',state,.46)
  function verify(view,step){
    for(const t of [.3,1])assert.deepEqual(step(view,path.sample(t)),view)
  }
  for(const view of [wide,viewFor('gate',state,.46),orient(start,76,30),
    moveView(start,{x:180,y:400},{x:50,y:340},.8,390,844,wide)])verify(view,followView)
  assert.throws(()=>verify(start,(v,p)=>followView({...v,following:true},p)),assert.AssertionError)
})
test('D3 重新定位追随当前点，不能提前抵达',()=>{
  const bridgeT=(city.water.pingjiang[0]-city.sites.shop.x)/(city.sites.studio.x-city.sites.shop.x)
  const bridge=followView(lock(),path.sample(bridgeT))
  assert(Math.abs(bridge.x-city.water.pingjiang[0])<1e-6)
  assert.notEqual(bridge.x,viewFor('me',state,.46).x)
  assert.equal(followView(bridge,path.sample(1)).x,city.sites.studio.x)
})
test('D4 散步自动切回人物居中跟随，缩放保持居中跟随',()=>{
  const wide=viewFor('wide',state,1.5)
  const panned=moveView(freeView(lock()),{x:600,y:400},{x:420,y:320},.9,1280,720,wide)
  const gate=viewFor('gate',state,1.5)
  const heroPos=path.sample(.45)
  for(const origin of [panned,gate,wide]){
    const walkCam=followWalkView(origin)
    assert.equal(walkCam.following,true)
    assert.equal(walkCam.key,'me')
    assert.equal(walkCam.y,.8)
    assert.equal(walkCam.label,'跟随中 · 散步')
    const tracked=followView(walkCam,heroPos)
    assert.deepEqual([tracked.x,tracked.z],[heroPos.x,heroPos.z])
  }
  const locked=followView({...followWalkView(panned),scale:1.2},heroPos)
  const zoomedIn=zoomFollowView(locked,.77,wide)
  assert.equal(zoomedIn.following,true)
  assert.deepEqual([zoomedIn.x,zoomedIn.z],[heroPos.x,heroPos.z])
  assert.equal('scale' in zoomedIn,false)
  assert.ok(zoomedIn.span>=7.2&&zoomedIn.span<locked.span)
  const zoomedMax=zoomFollowView(locked,50,wide)
  assert.equal(zoomedMax.span,wide.span)
  assert.equal(zoomedMax.following,true)
})
