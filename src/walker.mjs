import * as T from 'three'
import {model,person} from '../maps/suzhou/model.mjs'
import {pavement} from './ground.mjs'

// 一个完整周期迈两步。以原模型各实例的静止矩阵为基准，不累乘上一帧。
export const stride=1.28
export function walker(town){
  // 实际页面复用已有城市。独立摆姿态时不加载城市，单独模拟出行才按需创建。
  let surface
  const ground=(x,z)=>(surface??=pavement(town??model()))(x,z)
  const hero=person('#ec3c23'),silhouette=hero.clone()
  const amber=new T.MeshBasicMaterial({color:0xffc44f,depthFunc:T.GreaterDepth,depthWrite:false})
  silhouette.renderOrder=1
  hero.renderOrder=2
  for(const part of silhouette.children){
    part.material=amber
    part.instanceColor=null
    part.instanceMatrix=hero.getObjectByName(part.name).instanceMatrix
    part.castShadow=part.receiveShadow=false
  }
  const legs=hero.getObjectByName('rod'),beads=hero.getObjectByName('bead')
  // person 按左右顺序生成腿和小球（鞋、袖、手），上身保持原形。
  const rest=Array.from({length:6},(_,i)=>{
    const m=new T.Matrix4()
    beads.getMatrixAt(i,m)
    return m
  })
  const m=new T.Matrix4(),pivot=new T.Matrix4().makeTranslation(0,-.86,0)
  const sole=new T.Vector3()
  function pose(yaw,cycle=null,floor=null){
    hero.rotation.y=yaw
    silhouette.rotation.copy(hero.rotation)
    silhouette.position.copy(hero.position)
    silhouette.scale.copy(hero.scale)
    for(let side=0;side<2;side++){
      const i=side*3,t=(cycle+side*.5)%1
      // 支撑脚匀速后移抵消身体前进，摆动脚抬起并在落脚前减速。
      const swing=cycle!==null&&t>.5
      const arc=swing?Math.sin((t-.5)*Math.PI*2):0
      const dz=cycle===null?0:stride*(swing?-.25*Math.cos((t-.5)*Math.PI*2):.25-t)
      const lift=.14*arc
      m.copy(rest[i])
      m.elements[14]+=dz
      // 双脚可能分处桥面与岸边，以每只鞋底的世界坐标分别求高度。
      sole.set(m.elements[12],0,m.elements[14]).applyQuaternion(hero.quaternion).add(hero.position)
      const offset=floor?floor(sole.x,sole.z)-hero.position.y:0
      m.elements[13]=.092+offset+lift
      beads.setMatrixAt(i,m)
      const height=.525-m.elements[13]
      m.makeRotationX(-Math.atan2(dz,height))
      m.scale(new T.Vector3(.098,Math.hypot(height,dz),.098))
      m.setPosition(side?.118:-.118,.525-height/2,dz/2)
      legs.setMatrixAt(side,m)
      for(const j of [i+1,i+2]){
        m.makeRotationX(dz*2).multiply(pivot).multiply(rest[j])
        m.elements[13]+=.86
        beads.setMatrixAt(j,m)
      }
    }
    legs.instanceMatrix.needsUpdate=beads.instanceMatrix.needsUpdate=true
  }
  pose(.4)
  return {hero,silhouette,pose,ground}
}
