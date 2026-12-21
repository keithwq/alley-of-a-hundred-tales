import test from 'node:test'
import assert from 'node:assert/strict'
import {Object3D} from 'three'
import {wake,encode,restore,choose,preview} from '../src/life.mjs'
import {city} from '../maps/suzhou/city.mjs'
import {depart,placeWalker,play} from '../src/travel.mjs'
import {walker} from '../src/walker.mjs'

const shop=choose(wake(),{id:'shop',rev:0})
const proposal=preview(shop,'studio')
test('C1 拒绝、旧确认和途中新提案均不能再结算',()=>{
  assert.equal(depart(shop,preview(shop,'gate')),undefined)
  const {next,trip}=depart(shop,proposal)
  assert.equal(depart(next,proposal),undefined)
  assert.equal(depart(next,preview(next,'wall'),trip),undefined)
  assert.deepEqual([next.at,next.rev,next.cash,next.energy],[proposal.end,2,90,37])
})
test('C2 播放只读，角色、轮廓及脚圈沿途一致，原地不播放',()=>{
  const {next,trip}=depart(shop,proposal),before=encode(next)
  const actor={...walker(),ring:new Object3D()}
  const frames=[],queue=[]
  let count=0
  play(trip,(p,walking)=>{
    placeWalker(actor,p,walking)
    const {hero,silhouette,ring}=actor
    assert.deepEqual(hero.position,silhouette.position)
    assert.deepEqual([ring.position.x,ring.position.z],[hero.position.x,hero.position.z])
    assert.equal(hero.rotation.y,silhouette.rotation.y)
    frames.push([p.x,p.z,walking])
  },()=>count++,cb=>queue.push(cb))
  const bridgeT=(city.water.pingjiang[0]-city.sites.shop.x)/(city.sites.studio.x-city.sites.shop.x)
  for(const t of [0,bridgeT,1.1])queue.shift()(t*trip.duration)
  const zq=city.streets.guanqian
  assert.deepEqual(frames.map(([x,z,b])=>[Math.round(x*10)/10,z,b]),[[city.sites.shop.x,zq,true],[city.water.pingjiang[0],zq,true],[city.sites.studio.x,zq,false]])
  assert.equal(count,1)
  assert.equal(queue.length,0)
  assert.equal(before,encode(next))
  const home=depart(wake(),preview(wake(),'home'))
  assert.equal(home.trip,null)
  assert.equal(home.next.day,2)
})
test('C3 确认时保存的行动序列直接恢复终点',()=>{
  const {next}=depart(shop,proposal)
  assert.deepEqual(restore(encode(next)),next)
})
