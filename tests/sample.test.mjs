import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import {city,homes,hometown,landmarks,route} from '../maps/suzhou/city.mjs'
import {model} from '../maps/suzhou/model.mjs'
import {verify} from '../maps/suzhou/verify.mjs'
import {wake,preview,choose,encode,restore} from '../src/life.mjs'
import {walkingMap} from '../src/walk.mjs'
import {viewFor} from '../src/camera.mjs'

test('SZ-00.1 原图指纹',()=>{
  const {refs}=JSON.parse(read('clay/recipe.json'))
  assert.equal(Object.keys(refs).length,2)
  for(const [f,hash] of Object.entries(refs))assert.equal(createHash('sha256').update(read('clay/refs/'+f)).digest('hex'),hash)
})
test('SZ-00.2 各出生地往返、巷桥与跨区路径',()=>{
  for(const birth in homes){
    const c=hometown(birth)
    verify(c)
    for(const a in c.sites)for(const b in c.sites){
      const trip=route(a,b,c)
      assert.equal(trip.minutes,route(b,a,c).minutes)
      if(a!==b)assert(trip.minutes>0)
    }
  }
  verify(city)
  assert(city.sites.home.z<city.streets.guanqian)
  assert.deepEqual(route('shop','studio').via,['观前街','大儒巷','积庆桥'])
  assert.deepEqual(route('studio','gate').via,['平江路','干将东路','相门桥','园区接驳','湖西步道'])
  assert.deepEqual(route('home','studio').via,['旧学前','临顿路','悬桥巷','众安桥','平江路'])
  assert.deepEqual(route('w2','e2').via,['钮家巷','寿安桥'])
})
test('SZ-00.2 反例须拒绝删桥、换桥、路河颠倒和节点落水',()=>{
  for(const mutate of [c=>c.lanes.pop(),c=>c.lanes[0].bridge='积庆桥',c=>c.streets.lindun=city.water.pingjiang[0]+4,c=>c.water.moat=[city.water.moat[0],20]]){
    const c=structuredClone(city);mutate(c);assert.throws(()=>verify(c))
  }
})
test('SZ-00.3 出生 / 人物 / 地标 / 全景相互独立',()=>{
  const anchors=Object.fromEntries(Object.entries(homes).map(([k,h])=>[k,[h.x,h.z]]))
  const aim=v=>[v.x,v.z]
  for(const ratio of [390/844,844/390,1536/1024])for(const [birth,expected] of Object.entries(anchors)){
    let s=wake(birth)
    assert.deepEqual(aim(viewFor('me',s,ratio)),expected)
    s=choose(s,preview(s,'shop'))
    const before=encode(s)
    assert.deepEqual(aim(viewFor('birth',s,ratio)),expected)
    assert.deepEqual(aim(viewFor('me',s,ratio)),[city.sites.shop.x,city.sites.shop.z])
    assert(viewFor('birth',s,ratio).span<viewFor('wide',s,ratio).span*.5)
    assert.deepEqual(aim(viewFor('gate',s,ratio)),[landmarks.gate.x,landmarks.gate.z])
    assert.deepEqual(aim(viewFor('studio',s,ratio)),[landmarks.studio.x,landmarks.studio.z])
    assert.deepEqual(aim(viewFor('wall',s,ratio)),[landmarks.wall.x,landmarks.wall.z])
    for(const key of Object.keys(landmarks))viewFor(key,s,ratio)
    assert.equal(encode(s),before)
    assert.deepEqual(restore(before),s)
  }
})
test('SZ-00.4 预览不扣费，画铺解锁面试，旧确认不重复执行',()=>{
  const s=wake('gusu'),p=preview(s,'studio')
  assert.match(preview(s,'gate').why,/写生/)
  assert.deepEqual(s,wake('gusu'))
  assert.deepEqual([p.end,p.task.cash,p.energy],[628,12,-21])
  const a=choose(s,p)
  assert.deepEqual([a.place,a.cash,a.at,a.energy,a.art,a.friends],['studio',48,628,69,1,1])
  assert.equal(choose(a,p),a)
  assert.equal(choose(a,preview(a,'studio')),a)
  const b=choose(a,preview(a,'gate'))
  assert.deepEqual([b.place,b.at,b.offer,b.cash,b.energy],['gate',761,true,42,53])
  assert.deepEqual(restore(encode(b)),b)
})
test('SZ-00.4 过晚、缺精力、缺钱均可回家，面试有截止时间',()=>{
  for(const [patch,id,rx] of [[{at:1260},'shop',/十点/],[{energy:6},'shop',/精力/],[{cash:2},'garden',/钱/],[{at:940,art:1},'gate',/四点半/]]){
    const s={...wake(),...patch}
    assert.match(preview(s,id).why,rx);assert.equal(choose(s,preview(s,id)),s)
    const after=choose(s,preview(s,'home'));assert.deepEqual([after.at,after.day,after.energy],[480,2,100])
  }
})
test('SZ-00.4 结局分化、三日房租一次、存档重载和旧档',()=>{
  const play=(seq)=>seq.reduce((s,id)=>choose(s,preview(s,id)),wake())
  const a=play(['home','home','home'])
  assert.deepEqual([a.cash,a.ending],[6,'街坊的烟火'])
  assert.equal(choose(a,preview(a,'home')),a)
  const b=play(['studio','gate','home','home','home'])
  assert.deepEqual([b.cash,b.ending],[12,'沿河的两份约定'])
  assert.deepEqual(restore(encode(b)),b)
  assert.deepEqual(restore('{"city":"suzhou","version":1,"choices":[]}'),wake())
  for(const bad of ['{}','broken','{"version":1,"city":"suzhou","choices":["gate"]}','{"version":1,"city":"suzhou","birth":"x","choices":[]}'])assert.throws(()=>restore(bad))
})

test('SZ-02.E1 旧版无 walks 与旧坐标系 walks 存档安全兼容且严格校验越界',()=>{
  // 1. 旧版无 walks 存档安全恢复，直接落位到新版行动点坐标且收支/精力/画艺不变
  const noWalk=restore('{"version":1,"birth":"pingjiang","city":"suzhou","choices":["shop","studio"]}')
  assert.equal(noWalk.place,'studio')
  assert.equal(noWalk.cash,90)
  assert.equal(noWalk.art,1)
  assert.equal(noWalk.walk,undefined)

  // 2. 旧版 55×40 坐标系含 walks 存档（即便旧坐标位于新建筑或河道内）不崩溃、保留精力账目并可从附近空地安全走回街区
  const nav=walkingMap(model())
  for(const [birth,oldPos] of [['gusu',[-17,0]],['gusu',[-19,-7.8]],['pingjiang',[-1.6,-5.25]],['huxi',[16,7.58]]]){
    const raw=JSON.stringify({version:1,birth,city:'suzhou',choices:['shop'],walks:[null,{x:oldPos[0],z:oldPos[1],spent:4.5}]})
    const state=restore(raw)
    assert.deepEqual(state.walk,{x:oldPos[0],z:oldPos[1],spent:4.5})
    assert.equal(state.energy,90-32-4.5)
    assert.equal(encode(state),raw)
    const escape=nav.path([state.walk.x,state.walk.z],[city.sites.shop.x,city.sites.shop.z])
    assert.deepEqual(escape.at(-1),[city.sites.shop.x,city.sites.shop.z])
  }

  // 3. 越界、负消耗、超精力或损坏 walks 必须拒绝（由页面保持 locked 只读保护原存档）
  for(const badWalk of [
    {x:-300,z:0,spent:1},{x:320,z:0,spent:1},{x:0,z:-210,spent:1},{x:0,z:220,spent:1},
    {x:0,z:0,spent:0},{x:0,z:0,spent:-2},{x:0,z:0,spent:999},{x:NaN,z:0,spent:1}
  ]){
    assert.throws(()=>restore(JSON.stringify({version:1,city:'suzhou',choices:[],walks:[badWalk]})))
  }
})
