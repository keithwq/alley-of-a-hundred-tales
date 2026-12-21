import test from 'node:test'
import assert from 'node:assert/strict'
import {route,hometown,city} from '../maps/suzhou/city.mjs'
import {journey} from '../src/journey.mjs'

const near=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} ≠ ${b}`)
function checkPath(track,points){
  let walked=0
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i]
    const size=Math.abs(u-x)+Math.abs(v-z)
    for(let j=0;j<20;j++){
      const t=j/20,p=track.sample((walked+t*size)/track.length)
      near(p.x,x*(1-t)+u*t)
      near(p.z,z*(1-t)+v*t)
      if(j){
        near(Math.sin(p.yaw),(u-x)/size)
        near(Math.cos(p.yaw),(v-z)/size)
      }
    }
    walked+=size
  }
  near(track.length,walked)
  for(const t of [0,1]){
    const {x,z}=track.sample(t)
    assert.deepEqual([x,z],t?points.at(-1):points[0])
  }
}
function crossings(track){
  const found=new Set()
  for(let i=0;i<=1000;i++){
    const {x,z}=track.sample(i/1000)
    for(const [cx,width] of [city.water.pingjiang,city.water.moat]){
      if(Math.abs(x-cx)>width/2)continue
      const bridge=cx===city.water.moat[0]?(z===city.streets.ganjiang?'相门桥':null):city.lanes.find(l=>l.z===z)?.bridge
      assert(bridge,`偏离桥面 (${x},${z})`)
      found.add(bridge)
    }
  }
  return [...found]
}
test('A1 观前街经大儒巷、积庆桥往返，返程反向',()=>{
  const forward=route('shop','studio'),back=route('studio','shop')
  assert.deepEqual(forward.via,['观前街','大儒巷','积庆桥'])
  for(const trip of [forward,back]){
    const path=journey(trip.points)
    checkPath(path,trip.points)
    assert.deepEqual(crossings(path),['积庆桥'])
    const p=path.sample(15/17.4)
    console.log(trip.via,p)
  }
  near(journey(forward.points).sample(.5).yaw-journey(back.points).sample(.5).yaw,Math.PI)
})
test('A2 三处出生地到画铺逐段取点，检查整段水面',()=>{
  for(const [birth,bridges] of [['gusu',['众安桥']],['pingjiang',[]],['huxi',['相门桥']]]){
    const trip=route('home','studio',hometown(birth)),path=journey(trip.points)
    checkPath(path,trip.points)
    assert.deepEqual(crossings(path),bridges)
    console.log(birth,trip.points,bridges)
  }
})
test('A3 端点、重复点、转向、原地和越界',()=>{
  const p=journey([[1,2],[1,2],[4,2],[4,2],[4,3],[4,3]])
  assert.deepEqual(p.sample(-1),{x:1,z:2,yaw:Math.PI/2,distance:0})
  assert.deepEqual(p.sample(.75),{x:4,z:2,yaw:0,distance:3})
  assert.deepEqual(p.sample(3),{x:4,z:3,yaw:0,distance:4})
  for(const points of [[[1,2]],[[1,2],[1,2]]]){
    for(const t of [0,.5,1,Infinity,NaN])assert.deepEqual(journey(points).sample(t),{x:1,z:2,yaw:0,distance:0})
  }
})
test('A4 老街坊直连画铺，端点相同也必须拒绝落水',()=>{
  const points=route('home','studio').points
  const shortcut=journey([points[0],points.at(-1)])
  console.log('反例',shortcut.sample(14/16.4))
  assert.throws(()=>crossings(shortcut),/偏离桥面/)
})
