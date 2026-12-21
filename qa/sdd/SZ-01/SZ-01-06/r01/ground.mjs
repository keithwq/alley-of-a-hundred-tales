// Run in the repository root. Check scene geometry separately from the actor's local origin.
import * as T from 'three'
import assert from 'node:assert/strict'
import {model} from '../../../../../maps/suzhou/model.mjs'
import {walker,stride} from '../../../../../src/walker.mjs'
import {journey} from '../../../../../src/journey.mjs'
import {placeWalker} from '../../../../../src/travel.mjs'
const town=model(),actor=walker()
actor.ring=new T.Object3D()
town.updateMatrixWorld(true)
const solids=[]
town.traverse(obj=>{
  if(!obj.isInstancedMesh)return
  obj.geometry.computeBoundingBox()
  for(let i=0;i<obj.count;i++){
    const m=new T.Matrix4()
    obj.getMatrixAt(i,m);m.premultiply(obj.matrixWorld)
    solids.push({name:obj.name,id:i,box:obj.geometry.boundingBox.clone().applyMatrix4(m)})
  }
})
const bead=actor.hero.getObjectByName('bead')
const point=(p,walking=true)=>{
  placeWalker(actor,p,walking)
  actor.hero.updateMatrixWorld(true)
  const forward=actor.hero.getWorldDirection(new T.Vector3())
  const feet=[0,3].map(id=>{
    const m=new T.Matrix4()
    bead.getMatrixAt(id,m);m.premultiply(bead.matrixWorld)
    const shoe=new T.Box3()
    const pos=bead.geometry.attributes.position
    let bottom
    for(let i=0;i<pos.count;i++){
      const v=new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(m)
      if(!bottom||v.y<bottom.y)bottom=v
      shoe.expandByPoint(v)
    }
    // Independent cross-check. No contact is possible if the shoe bounds
    // are disjoint from every city instance, including the pavement.
    const overlaps=solids.filter(({box})=>shoe.intersectsBox(box)).map(({name,id})=>[name,id])
    const hit=new T.Raycaster(new T.Vector3(bottom.x,.30,bottom.z),new T.Vector3(0,-1,0)).intersectObject(town,true)[0]
    assert(hit)
    return {id,bottom:bottom.toArray(),surface:hit.point.y,gap:bottom.y-hit.point.y,mesh:hit.object.name,instance:hit.instanceId,overlaps}
  })
  const forwardZ=id=>{const m=new T.Matrix4();bead.getMatrixAt(id,m);return m.elements[14]}
  return {...p,walking,forward:forward.toArray(),feet,shoes:[forwardZ(0),forwardZ(3)],hands:[forwardZ(2),forwardZ(5)],
    bothClear:feet.every(f=>!f.overlaps.length&&f.gap>1e-6)}
}
const route=journey([[-19,0],[-12,0],[-5.6,0],[-1.6,0]])
const sample=(d,walking=true)=>point(route.sample(d/route.length),walking)
const turn=journey([[-18,-7.8],[-26,-7.8],[-26,0],[-19,0]])
const rows={
  first:sample(0),quarter:sample(stride/4),threeQuarter:sample(stride*.75),
  guanqian:sample(2),daru:sample(10),jiqing:sample(15),arrive:sample(route.length,false),
  west:point(turn.sample(.2)),south:point(turn.sample(.5)),east:point(turn.sample(.9)),rest:sample(route.length,false)
}
assert(rows.west.forward[0]<-.999&&rows.south.forward[2]>.999&&rows.east.forward[0]>.999)
assert(rows.quarter.feet[0].bottom[1]<rows.quarter.feet[1].bottom[1])
assert(rows.threeQuarter.feet[0].bottom[1]>rows.threeQuarter.feet[1].bottom[1])
assert.deepEqual(rows.arrive,rows.rest)
assert(Math.abs(rows.rest.feet[0].bottom[1]-rows.rest.feet[1].bottom[1])<1e-6)
const failures=Object.keys(rows).filter(id=>rows[id].bothClear)
console.log(JSON.stringify({cityInstances:solids.length,stride,turnAndRest:'PASS',failures,rows},null,2))
if(failures.length)process.exitCode=1
