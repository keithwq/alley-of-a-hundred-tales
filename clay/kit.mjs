import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import recipe from './recipe.json' with {type:'json'}
export {recipe}

export function randomSource(seed=recipe.suzhou.seed){
  let n=seed>>>0
  return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
}

// 同形零件共享网格。实例色保留在线性空间，导出 GLB 时一并写入。
export function clayKit(){
  const types=new Map()
  const material=new T.MeshStandardMaterial({roughness:recipe.source.web.roughness,metalness:0})
  const transform=new T.Object3D()
  function stamp(id,make,color,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0){
    if(!types.has(id)){
      const geo=make()
      geo.deleteAttribute('uv')
      const clean=mergeVertices(geo)
      types.set(id,{geo:clean,list:[]})
      geo.dispose()
    }
    transform.position.set(x,y,z)
    transform.scale.set(w,h,d)
    transform.rotation.set(rx,ry,rz,'YXZ')
    transform.updateMatrix()
    types.get(id).list.push([transform.matrix.clone(),new T.Color(color)])
  }
  function box(c,x,y,z,w,h,d,r=.08,rx=0,ry=0,rz=0){
    const ratio=Math.min(.47,r/Math.min(w,h,d))
    // 保持圆角在短边的真实比例。相似长宽比共用几何。
    const key=[w,h,d].map(a=>Math.round(Math.min(32,a/Math.max(.001,r*2)))).map(a=>Math.max(1,a))
    const radius=Math.round(ratio*Math.min(...key)*10)/10
    stamp('roll_'+key.join('_')+'_'+radius,()=>new RoundedBoxGeometry(...key,1,radius),c,x,y,z,w/key[0],h/key[1],d/key[2],rx,ry,rz)
  }
  function ball(c,x,y,z,a,b=a,d=a,rz=0){
    const small=Math.max(a,b,d)<.28
    stamp(small?'bead':'clump',()=>new T.SphereGeometry(1,small?8:14,small?5:10),c,x,y,z,a,b,d,0,0,rz)
  }
  function rod(c,x,y,z,r,h,rz=0,rx=0){
    stamp('rod',()=>new T.CylinderGeometry(1,1,1,12),c,x,y,z,r,h,r,rx,0,rz)
  }
  function hoop(c,x,y,z,r,t=.1,rx=0){
    const ratio=Math.round(t/r*100)/100
    stamp('ring_'+ratio,()=>new T.TorusGeometry(1,ratio,8,32),c,x,y,z,r,r,r,rx)
  }
  function cut(id,path,c,x,y,z,d,bevel=.07){
    stamp('cut_'+id,()=>new T.ExtrudeGeometry(path,{depth:1,steps:1,curveSegments:12,bevelThickness:.035,bevelSize:bevel,bevelSegments:3}),c,x,y,z-d/2,1,1,d)
  }
  function finish(name){
    const root=new T.Group()
    root.name=name
    for(const [key,{geo,list}] of types){
      const mesh=new T.InstancedMesh(geo,material,list.length)
      mesh.name=key.replaceAll('.','p')
      mesh.castShadow=mesh.receiveShadow=true
      list.forEach(([m,col],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,col)})
      root.add(mesh)
    }
    return root
  }
  return {stamp,box,ball,rod,hoop,cut,finish}
}

// 颗粒跟随物体空间。GLB 只保留基础材质，加载后重新接入这段着色。
export function texture(material,grain=recipe.suzhou.grain){
  material.onBeforeCompile=s=>{
    s.uniforms.clayStrength={value:grain}
    s.vertexShader='varying vec3 localClay; varying float clayY;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      localClay=position;
      clayY=position.y;
      #ifdef USE_INSTANCING
        clayY=(instanceMatrix*vec4(position,1.)).y;
        localClay=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      #endif`)
    s.fragmentShader='varying vec3 localClay; varying float clayY; uniform float clayStrength;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      float detail=1.-smoothstep(.015,.095,length(fwidth(localClay)));
      vec3 fleck=sin(localClay*89.+sin(localClay.yzx*43.))*cos(localClay.zxy*113.);
      vec3 thumb=sin(localClay.yxz*19.+sin(localClay.zxy*12.));
      normal=normalize(normal+clayStrength*(.55*thumb+detail*fleck));
      diffuseColor.rgb*=1.+.068*detail*fleck.x+.016*thumb.y;
      diffuseColor.rgb*=mix(vec3(.75,.66,.61),vec3(1.),smoothstep(0.,.85,clayY)+.83*max(0.,dot(normal,mat3(viewMatrix)*vec3(0.,1.,0.)))*(1.-smoothstep(0.,.85,clayY)));`)
  }
  material.needsUpdate=true
  return material
}

export function light(scene,renderer){
  const s=recipe.suzhou, origin=recipe.source.web
  const sun=new T.DirectionalLight(origin.sun,s.sunPower)
  sun.position.set(...s.sunPosition)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-41,right:41,top:38,bottom:-38,near:1,far:130})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(origin.shadow,origin.shadow)
  sun.shadow.normalBias=.028
  sun.shadow.bias=-.00045
  sun.shadow.radius=3
  sun.userData.offset=new T.Vector3(...s.sunPosition)
  sun.userData.shadow={x:0,z:0,half:41}
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
  scene.add(sun,sun.target,new T.HemisphereLight(origin.sky,origin.ground,s.fill))
  scene.background=new T.Color('#bdd875')
  return sun
}

// 平行光阴影视锥跟随镜头观察中心，按光源纹素网格对齐并留出移动死区，减少重绘与边缘闪烁。
export function followShadow(sun,center,view=42,renderer,force=false){
  const reach=typeof view==='number'?view*.72:
    Math.hypot((view?.width??42)*.5,(view?.height??(view?.width??42))*.5/Math.max(.35,Math.sin((view?.elevation??42)*Math.PI/180)))
  const half=Math.max(28,Math.min(135,Math.ceil(reach+10)))
  const prev=sun.userData.shadow
  const step=prev?Math.max(1.5,prev.half*.08):0
  if(!force&&prev&&Math.hypot(center.x-prev.x,center.z-prev.z)<step&&Math.abs(half-prev.half)<4)return false
  const offset=sun.userData.offset??new T.Vector3(...recipe.suzhou.sunPosition)
  const baseLen=offset.length()
  const dir=offset.clone().divideScalar(baseLen)
  const right=new T.Vector3(0,1,0).cross(dir).normalize()
  const up=new T.Vector3().crossVectors(dir,right).normalize()
  const texel=(half*2)/(sun.shadow.mapSize.x||recipe.source.web.shadow)
  const raw=new T.Vector3(center.x,0,center.z)
  const snapped=right.multiplyScalar(Math.round(raw.dot(right)/texel)*texel)
    .add(up.multiplyScalar(Math.round(raw.dot(up)/texel)*texel))
    .add(dir.clone().multiplyScalar(raw.dot(dir)))
  const dist=Math.max(baseLen,half*.8+30)
  sun.target.position.copy(snapped)
  sun.position.copy(snapped).addScaledVector(offset,dist/baseLen)
  sun.target.updateMatrixWorld()
  sun.updateMatrixWorld()
  Object.assign(sun.shadow.camera,{left:-half,right:half,top:half,bottom:-half,near:1,far:Math.max(130,dist*2+30)})
  sun.shadow.camera.updateProjectionMatrix()
  sun.userData.shadow={x:center.x,z:center.z,half}
  if(renderer)renderer.shadowMap.needsUpdate=true
  return true
}
