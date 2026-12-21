import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clayKit} from '../clay/kit.mjs'
import {CLAY_CATALOG,BUILDING_KINDS,clayCity} from '../maps/suzhou/clay-city.mjs'

function measure(build){
  const kit=clayKit()
  const result=build(clayCity(kit))
  const group=kit.finish('clay-measure')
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

function checkBudget(stats,{maxBatches=95,maxTriangles=950000}={}){
  if(stats.batches>maxBatches)throw Error(`批次超限: ${stats.batches} > ${maxBatches}`)
  if(stats.triangles>maxTriangles)throw Error(`面数超限: ${stats.triangles} > ${maxTriangles}`)
}

test('SZ-03.A1 六大类 44 种胖润手捏黏土原型全部完整覆盖',()=>{
  const keys=Object.keys(CLAY_CATALOG)
  assert(keys.length>=44,`原型总数不足 44: ${keys.length}`)
  const byFamily={}
  for(const k of keys){
    const fam=CLAY_CATALOG[k].family
    byFamily[fam]=(byFamily[fam]||0)+1
  }
  for(const [fam,min] of [['transit',8],['park',7],['heritage',8],['street',7],['modern',6],['living',8]]){
    assert((byFamily[fam]||0)>=min,`${fam} 大类原型不足 ${min}: ${byFamily[fam]}`)
  }
  // 验证每类带变体的原型（如消防站/书店/摩天轮/微斜塔/垂柳）均可正常构形
  const variants=[
    c=>c.civic_post_fire(0,0,{mode:'post'}),
    c=>c.civic_post_fire(0,0,{mode:'fire'}),
    c=>c.cafe_bookstore(0,0,{mode:'cafe'}),
    c=>c.cafe_bookstore(0,0,{mode:'book'}),
    c=>c.theater_wheel(0,0,{mode:'theater'}),
    c=>c.theater_wheel(0,0,{mode:'wheel'}),
    c=>c.pagoda(0,0,{tiers:5,tilt:.22}),
    c=>c.clay_tree(0,0,{willow:true}),
    c=>c.green_mound(0,0),
    c=>c.canal_life(0,0)
  ]
  for(const fn of variants){
    const m=measure(fn)
    assert(m.triangles>100&&m.batches<=14)
  }
})

test('SZ-03.A2 全部 41 类建筑与地标支持四向刚体旋转且真实 3D Box3 误差 ≤0.03u',()=>{
  for(const kind of BUILDING_KINDS){
    const base=measure(c=>c[kind](12,-18,{dir:0}))
    const bSz=base.box.getSize(new T.Vector3())
    for(const dir of [0,90,180,270]){
      const rot=measure(c=>c[kind](12,-18,{dir}))
      const rSz=rot.box.getSize(new T.Vector3())
      assert.equal(rot.triangles,base.triangles,`${kind} ${dir}° 面数不一致`)
      assert.equal(rot.instances,base.instances,`${kind} ${dir}° 零件数不一致`)
      assert(Math.abs(rSz.y-bSz.y)<1e-3,`${kind} ${dir}° 高度漂移`)
      const [expX,expZ]=dir===90||dir===270?[bSz.z,bSz.x]:[bSz.x,bSz.z]
      assert(Math.abs(rSz.x-expX)<1e-3&&Math.abs(rSz.z-expZ)<1e-3,`${kind} ${dir}° 旋转宽高不符`)
      const {x1,x2,z1,z2,h}=rot.result
      assert(Math.abs(rot.box.min.x-x1)<=.03&&Math.abs(rot.box.max.x-x2)<=.03,`${kind} ${dir}° X 包围盒漂移`)
      assert(Math.abs(rot.box.min.z-z1)<=.03&&Math.abs(rot.box.max.z-z2)<=.03,`${kind} ${dir}° Z 包围盒漂移`)
      assert(Math.abs(rot.box.max.y-h)<=.03,`${kind} ${dir}° H 包围盒漂移`)
    }
  }
  assert.throws(()=>measure(c=>c.suzhou_house(0,0,{dir:45})),RangeError)
  assert.throws(()=>measure(c=>c.metro_hub(0,0,{dir:135})),RangeError)
})

test('SZ-03.A3 340 栋全六类混合满城压测 ≤95 批次、≤95 万面且 GLB 导出重读一致',async()=>{
  const allKinds=BUILDING_KINDS
  const stress=measure(c=>{
    const dirs=[0,90,180,270]
    for(let i=0;i<340;i++){
      const x=(i%20)*14-130,z=Math.floor(i/20)*12-96,dir=dirs[i%4]
      const kind=allKinds[i%allKinds.length]
      const opts={dir}
      if(kind==='civic_post_fire')opts.mode=i%2?'fire':'post'
      if(kind==='cafe_bookstore')opts.mode=i%2?'book':'cafe'
      if(kind==='theater_wheel')opts.mode=i%2?'wheel':'theater'
      c[kind](x,z,opts)
    }
    // 叠加满城多球胖树、垂条大柳树与绿坡生态点缀
    for(let i=0;i<140;i++)c.clay_tree((i%14)*20-130,Math.floor(i/14)*18-85,{willow:i%3===0,scale:.9,seed:i})
  })
  console.log('SZ-03 340栋+140胖树压测',{kinds:allKinds.length,batches:stress.batches,instances:stress.instances,triangles:Math.round(stress.triangles)})
  checkBudget(stress,{maxBatches:95,maxTriangles:950000})

  // 验证 GLB 二进制导出与重读一致
  globalThis.FileReader=class{async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}}
  const sample=measure(c=>{
    c.metro_hub(-10,0);c.suzhou_park(0,0);c.noodle_shop(12,0);c.cangjie_plaza(24,0)
    c.old_walkup(-10,12);c.old_factory(0,12);c.clean_factory(12,12);c.biobay_park(24,12)
    c.oriental_gate(36,0);c.huxi_clay_tower(36,12)
  })
  const glb=await new GLTFExporter().parseAsync(sample.group,{binary:true})
  const loaded=await new GLTFLoader().parseAsync(glb,'')
  let count=0
  loaded.scene.traverse(o=>{if(o.isInstancedMesh)count++})
  assert.equal(count,sample.batches)

  // 反例：超批次或超面数均须被拒绝
  assert.throws(()=>checkBudget({batches:96,triangles:500000}),/批次超限/)
  assert.throws(()=>checkBudget({batches:15,triangles:960000}),/面数超限/)
})
