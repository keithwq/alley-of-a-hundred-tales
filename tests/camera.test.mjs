import test from 'node:test'
import assert from 'node:assert/strict'
import {OrthographicCamera,Vector3,Raycaster} from 'three'
import {wake} from '../src/life.mjs'
import {viewFor,moveView,resizeView,northAngle} from '../src/camera.mjs'

const s=wake('pingjiang'),screens=[[390,844],[844,390],[1536,1024]]
function projectCamera(view,w,h){
  const half=view.span/2
  const camera=new OrthographicCamera(-half,half,half*h/w,-half*h/w,.1,260)
  const pivot=new Vector3(view.x,view.y,view.z)
  camera.position.setFromSphericalCoords(100,(90-view.elevation)*Math.PI/180,view.yaw*Math.PI/180).add(pivot)
  camera.lookAt(pivot)
  camera.updateMatrixWorld()
  return camera
}
function ground(view,w,h,point){
  const ray=new Raycaster()
  ray.setFromCamera({x:2*point.x/w-1,y:1-2*point.y/h},projectCamera(view,w,h))
  return ray.ray.at(-ray.ray.origin.y/ray.ray.direction.y,new Vector3())
}
test('SZ-00.3 旋转后滚轮或两指同时拖动缩放，地面锚点保持在指下',()=>{
  for(const [w,h] of screens){
    const view=viewFor('studio',s,w/h),wide=viewFor('wide',s,w/h)
    const a={x:w*.63,y:h*.45},b={x:w*.55,y:h*.54}
    for(const yaw of [0,14,74,134,194,254,314]){
      const origin={...view,yaw}
      const point=ground(origin,w,h,a)
      for(const [to,ratio] of [[b,.79],[a,1.17],[b,1]]){
        const moved=moveView(origin,a,to,ratio,w,h,wide)
        assert(ground(moved,w,h,to).distanceTo(point)<1e-8)
        assert.equal(moved.label,'')
      }
      const camera=projectCamera(origin,w,h)
      const north=new Vector3(view.x,view.y,view.z-1).project(camera)
      const angle=northAngle(origin)*Math.PI/180
      assert(Math.abs(Math.sin(angle-Math.atan2(north.x*w,north.y*h)))<1e-9)
      assert(Math.cos(angle-Math.atan2(north.x*w,north.y*h))>0)
    }
  }
})
test('SZ-00.3 旋转、平移和倍率跨屏并回到原屏，全景单独适配',()=>{
  const desktop=1.5,phone=390/844
  const wide=viewFor('wide',s,desktop)
  const custom={...viewFor('birth',s,desktop),yaw:124,x:-2,z:3,label:'',span:8}
  const portrait=resizeView(custom,s,desktop,phone)
  assert.equal(portrait.span,7.2)
  const back=resizeView(portrait,s,phone,desktop)
  for(const k of ['yaw','x','z','span','label'])assert.equal(back[k],custom[k])
  assert.deepEqual(resizeView(wide,s,desktop,phone),viewFor('wide',s,phone))
  const center={x:195,y:422}
  const target=moveView(portrait,center,center,2,390,844,viewFor('wide',s,phone))
  const ratioSpan=viewFor('birth',s,desktop).span/viewFor('birth',s,phone).span
  assert(Math.abs(resizeView(target,s,phone,desktop).span-14.4*ratioSpan)<1e-8)
})
test('SZ-00.3 主动缩至全景，手动移动限制在片区内，普通加减不改变中心',()=>{
  const w=390,h=844,wide=viewFor('wide',s,w/h),birth=viewFor('birth',s,w/h)
  const center={x:w/2,y:h/2}
  const move=(point,ratio)=>moveView(birth,center,point,ratio,w,h,wide)
  for(const ratio of [.1,.77,1.3]){
    const v=move(center,ratio)
    assert.equal(v.x,birth.x);assert.equal(v.z,birth.z)
    assert.equal(v.label,birth.label)
    assert(v.span>=7.2)
  }
  assert.deepEqual(move(center,10),wide)
  for(const n of [-1e5,1e5]){
    const v=move({x:n,y:n},1)
    assert(v.x>=-76&&v.x<=98&&v.z>=-56&&v.z<=52)
    assert.equal(v.label,'')
  }
})
