import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clayKit} from '../clay/kit.mjs'
import {architecture,PROTOTYPES,GUSU_HEIGHT_LIMIT} from '../maps/suzhou/buildings.mjs'

function measure(build){
  const kit=clayKit()
  const result=build(architecture(kit))
  const group=kit.finish('measure')
  group.updateMatrixWorld(true)
  let triangles=0,instances=0
  const box=new T.Box3(),tmp=new T.Box3(),m=new T.Matrix4()
  for(const mesh of group.children){
    assert(mesh.isInstancedMesh&&mesh.geometry.index&&mesh.instanceColor,'缺少实例网格/索引/颜色')
    mesh.geometry.computeBoundingBox()
    triangles+=mesh.count*mesh.geometry.index.count/3
    instances+=mesh.count
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m)
      tmp.copy(mesh.geometry.boundingBox).applyMatrix4(m)
      box.union(tmp)
    }
  }
  return {group,batches:group.children.length,instances,triangles,box,result}
}

function checkBudget(stats,{maxSingleTris=700,maxBatches=90,maxTotalTris=850000}){
  if(stats.singleTris!==undefined&&stats.singleTris>maxSingleTris)throw Error(`单栋面数超限: ${stats.singleTris} > ${maxSingleTris}`)
  if(stats.batches>maxBatches)throw Error(`批次数超限: ${stats.batches} > ${maxBatches}`)
  if(stats.triangles>maxTotalTris)throw Error(`总面数超限: ${stats.triangles} > ${maxTotalTris}`)
}

test('SZ-02.C1 姑苏5类原型满足24m限高、四向朝向刚体旋转且不穿模',()=>{
  const gusuKinds=['courtyard','shophouse','waterside','walkup','commercial']
  for(const kind of gusuKinds){
    assert.equal(PROTOTYPES[kind].district,'gusu')
    const base=measure(a=>a[kind](0,0,{dir:0}))
    const bSize=base.box.getSize(new T.Vector3())
    assert(base.box.max.y<=GUSU_HEIGHT_LIMIT+1e-3,`${kind} 超过姑苏 24m 限高: ${base.box.max.y}`)
    for(const dir of [0,90,180,270]){
      const rot=measure(a=>a[kind](0,0,{dir}))
      const rSize=rot.box.getSize(new T.Vector3())
      assert.equal(rot.triangles,base.triangles,`${kind} ${dir}° 面数变化`)
      assert.equal(rot.instances,base.instances,`${kind} ${dir}° 零件数变化`)
      assert(Math.abs(rSize.y-bSize.y)<1e-4,`${kind} ${dir}° 高度失真`)
      const [expX,expZ]=dir===90||dir===270?[bSize.z,bSize.x]:[bSize.x,bSize.z]
      assert(Math.abs(rSize.x-expX)<1e-4&&Math.abs(rSize.z-expZ)<1e-4,`${kind} ${dir}° 旋转包围盒不符`)
      const {x1,x2,z1,z2,h}=rot.result
      assert(rot.box.min.x>=x1-.015&&rot.box.max.x<=x2+.015&&rot.box.min.z>=z1-.015&&rot.box.max.z<=z2+.015&&rot.box.max.y<=h+.015,`${kind} ${dir}° 真实3D包围盒超出非对称边界`)
    }
  }
  // 校验 6 层老小区平顶与坡顶均严守 7.8u (24m) 限高，以及枕水民居驳岸下探水面
  for(const roof of ['flat','pitch']){
    const w6=measure(a=>a.walkup(0,0,{floors:6,roof}))
    assert(w6.box.max.y<=GUSU_HEIGHT_LIMIT+1e-3,`6层步梯楼(${roof}) 超限高: ${w6.box.max.y}`)
    assert(w6.box.max.y>6.2,'6层步梯楼高度偏矮')
  }
  const water=measure(a=>a.waterside(0,0,{pier:true}))
  assert(water.box.min.y<=-.3,'枕水民居驳岸未下探水面')
  // 相门城墙不得被旧坐标截断，须完整向南北延伸并包含城垛与城楼
  const cw=measure(a=>a.cityWall(18.2,27.5))
  assert(cw.box.min.z<21&&cw.box.max.z>32&&cw.box.max.y>5.5,'相门城墙南北城垛截断')
  assert.throws(()=>measure(a=>a.courtyard(0,0,{dir:45})),RangeError)
})

test('SZ-02.C2 湖西3类原型轮廓与材质清晰区分，写字楼覆盖折面/退台/弧角三变体',()=>{
  const cplx=measure(a=>a.complex(0,0,{towers:3}))
  const cham=measure(a=>a.office(0,0,{variant:'chamfer'}))
  const step=measure(a=>a.office(0,0,{variant:'stepped'}))
  const curv=measure(a=>a.office(0,0,{variant:'curved'}))
  const res=measure(a=>a.highrise(0,0,{floors:10}))
  for(const [label,m] of [['complex',cplx],['chamfer',cham],['stepped',step],['curved',curv],['highrise',res]]){
    const {x1,x2,z1,z2,h}=m.result
    assert(m.box.min.x>=x1-.015&&m.box.max.x<=x2+.015&&m.box.min.z>=z1-.015&&m.box.max.z<=z2+.015&&m.box.max.y<=h+.015,`${label} 真实3D包围盒超出非对称边界`)
  }
  assert(cplx.box.max.y>GUSU_HEIGHT_LIMIT&&res.box.max.y>GUSU_HEIGHT_LIMIT)
  assert(cplx.box.getSize(new T.Vector3()).x>cham.box.getSize(new T.Vector3()).x,'综合体裙房应宽于单栋写字楼')
  const names=m=>m.group.children.map(o=>o.name).sort().join(',')
  assert.notEqual(names(cham),names(curv),'折面与弧角写字楼几何未区分')
  assert.notEqual(names(step),names(cham),'退台与折面写字楼几何未区分')
  assert.notEqual(names(res),names(curv),'高层住宅与弧角写字楼几何未区分')
})

test('SZ-02.C3 单栋普通民居 ≤700 面且降 14 倍以上，1200 栋压测 ≤90 批次、≤85 万面，反例检出超限',async()=>{
  const legacy=measure(a=>a.house(0,0))
  for(const kind of ['courtyard','shophouse','waterside','walkup','commercial']){
    const s=measure(a=>a[kind](0,0))
    assert(s.triangles<=700,`${kind} 单栋面数 ${s.triangles} > 700`)
    assert(legacy.triangles/s.triangles>=14,`${kind} 降幅不足 14 倍: ${(legacy.triangles/s.triangles).toFixed(1)}x`)
  }
  const stress=measure(a=>{
    const dirs=[0,90,180,270]
    for(let i=0;i<1200;i++){
      const x=(i%40)*6.5,z=Math.floor(i/40)*6.5,dir=dirs[i%4],r=i%100
      if(r<30)a.courtyard(x,z,{dir,gable:i%2?'guanyin':'hard'})
      else if(r<48)a.shophouse(x,z,{dir})
      else if(r<60)a.waterside(x,z,{dir})
      else if(r<74)a.walkup(x,z,{dir,floors:3+i%4,roof:i%3?'flat':'pitch'})
      else if(r<82)a.commercial(x,z,{dir,floors:2+i%3})
      else if(r<85)a.complex(x,z,{dir,towers:2+i%2})
      else if(r<92)a.office(x,z,{dir,variant:['chamfer','stepped','curved'][i%3]})
      else a.highrise(x,z,{dir,floors:8+i%6})
    }
  })
  console.log('1200栋混合压测',{legacyHouseTris:legacy.triangles,batches:stress.batches,instances:stress.instances,triangles:stress.triangles})
  checkBudget(stress,{maxBatches:90,maxTotalTris:850000})

  // 校验所有原型组合可正常导出并重导入 GLB（无 NaN 或缺索引）
  globalThis.FileReader=class{async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}}
  const sample=measure(a=>{
    a.courtyard(-10,0,{dir:0});a.shophouse(-5,0,{dir:90});a.waterside(0,0,{dir:180})
    a.walkup(6,0,{dir:270,floors:6});a.commercial(12,0,{dir:0})
    a.complex(-8,10,{towers:3});a.office(0,10,{variant:'stepped'});a.highrise(8,10,{floors:10})
  })
  const glb=await new GLTFExporter().parseAsync(sample.group,{binary:true})
  const loaded=await new GLTFLoader().parseAsync(glb,'')
  let reloaded=0
  loaded.scene.traverse(o=>{if(o.isInstancedMesh)reloaded++})
  assert.equal(reloaded,sample.batches)

  // 反例：旧版未轻量化民居（单栋超 700 面）与批次数超 90 / 总面数超 85 万均须被检出拒绝。
  assert.throws(()=>checkBudget({singleTris:legacy.triangles,batches:legacy.batches,triangles:legacy.triangles},{}),/单栋面数超限/)
  assert.throws(()=>checkBudget({batches:91,triangles:500000},{}),/批次数超限/)
  assert.throws(()=>checkBudget({batches:20,triangles:860000},{}),/总面数超限/)
})
