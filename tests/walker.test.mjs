import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {walker} from '../src/walker.mjs'

function part(root,i,name='bead'){
  const m=new T.Matrix4()
  root.getObjectByName(name).getMatrixAt(i,m)
  return m
}
const center=(hero,i)=>new T.Vector3().setFromMatrixPosition(part(hero,i))
function checkStep({hero,pose}){
  const at=t=>{
    pose(0,t)
    return [0,3].map(i=>[center(hero,i).z,center(hero,i+2).z,center(hero,i+1).z])
  }
  const a=at(.1),b=at(.6)
  for(const i of [0,1]){
    const dir=i?1:-1
    assert((b[i][0]-a[i][0])*dir>0,'脚未交替')
    for(const j of [1,2])assert((b[1-i][j]-a[1-i][j])*dir>0,'对侧手臂摆向不符')
  }
}
test('B1 半周期换脚，手臂随对侧脚',()=>checkStep(walker()))
test('B2 转身、触地、重复停步不漂移',()=>{
  const {hero,pose}=walker()
  const rest=hero.children.map(o=>o.instanceMatrix.array.slice())
  for(let k=0;k<80;k++){
    pose(Math.PI/2,k/80)
    assert(hero.getWorldDirection(new T.Vector3()).x>.999)
    const feet=[0,3].map(i=>center(hero,i).y-part(hero,i).elements[5])
    assert(Math.abs(Math.min(...feet))<1e-6)
    if(k===20)assert(Math.max(...feet)>.13)
  }
  for(let i=0;i<100;i++)pose(0)
  assert.deepEqual(hero.children.map(o=>o.instanceMatrix.array),rest)
})
test('B3 遮挡轮廓同姿，冻结单侧腿会被识别',()=>{
  const {hero,silhouette,pose}=walker()
  hero.position.set(1,2,3)
  for(const t of [null,0,.28,.75,null]){
    pose(-1,t)
    hero.updateMatrixWorld()
    silhouette.updateMatrixWorld()
    for(const child of hero.children){
      const other=silhouette.getObjectByName(child.name)
      assert.deepEqual(child.matrixWorld,other.matrixWorld)
      assert.deepEqual(child.instanceMatrix.array,other.instanceMatrix.array)
    }
  }
  const foot=part(hero,0),leg=part(hero,0,'rod')
  assert.throws(()=>checkStep({hero,pose(yaw,t){
    pose(yaw,t)
    hero.getObjectByName('bead').setMatrixAt(0,foot)
    hero.getObjectByName('rod').setMatrixAt(0,leg)
  }}),/脚未交替/)
})
