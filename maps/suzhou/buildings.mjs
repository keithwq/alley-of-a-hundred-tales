import * as T from 'three'
import {recipe} from '../../clay/kit.mjs'
const p=recipe.suzhou.palette, {cream,gold,teal,red,ink}=recipe.source.clay
const half=Math.PI/2

export const GUSU_HEIGHT_LIMIT=7.8
export const PROTOTYPES={
  courtyard:{district:'gusu',label:'纵深多进苏式老宅',defaultSize:[2.6,3.6,2.4]},
  shophouse:{district:'gusu',label:'前店后宅沿街铺面',defaultSize:[2.5,3.2,2.7]},
  waterside:{district:'gusu',label:'枕水民居',defaultSize:[2.6,3.0,2.4]},
  walkup:{district:'gusu',label:'70-90年代老小区步梯楼',defaultSize:[4.6,2.6,5.6]},
  commercial:{district:'gusu',label:'观前现代商业体',defaultSize:[4.4,3.2,4.6]},
  complex:{district:'huxi',label:'湖西大型综合体',defaultSize:[6.8,5.4,11.5]},
  office:{district:'huxi',label:'湖西多样写字楼',defaultSize:[3.4,3.4,11.0]},
  highrise:{district:'huxi',label:'湖西现代高层住宅楼',defaultSize:[4.2,2.8,10.2]}
}

function centerGeo(geo){
  geo.computeBoundingBox()
  const c=geo.boundingBox.getCenter(new T.Vector3())
  geo.translate(-c.x,-c.y,-c.z)
  geo.computeVertexNormals()
  return geo
}

function chamferShape(cut=.1){
  const a=.5,b=a-cut,s=new T.Shape()
  s.moveTo(-b,-a);s.lineTo(b,-a);s.lineTo(a,-b);s.lineTo(a,b)
  s.lineTo(b,a);s.lineTo(-b,a);s.lineTo(-a,b);s.lineTo(-a,-b);s.closePath()
  return s
}

function roundedShape(r=.16){
  const a=.5,b=a-r,s=new T.Shape()
  s.moveTo(-b,-a);s.lineTo(b,-a);s.quadraticCurveTo(a,-a,a,-b)
  s.lineTo(a,b);s.quadraticCurveTo(a,a,b,a)
  s.lineTo(-b,a);s.quadraticCurveTo(-a,a,-a,b)
  s.lineTo(-a,-b);s.quadraticCurveTo(-a,-a,-b,-a);s.closePath()
  return s
}

const MODULES={
  m_box:()=>new T.BoxGeometry(1,1,1),
  // 垂直微倒角建筑主体（28 面，顶底平直，拉高至 14 层也不产生斜肩畸变）。
  m_wall:()=>{
    const g=new T.ExtrudeGeometry(chamferShape(.035),{depth:1,steps:1,curveSegments:1,bevelEnabled:false})
    g.rotateX(-half)
    return centerGeo(g)
  },
  // 凹曲线苏式黛瓦双坡屋顶，沿 x 为屋脊、z 为前后坡、y∈[0,1]。
  m_roof:()=>{
    const s=new T.Shape()
    s.moveTo(-.5,0);s.lineTo(-.34,.18);s.lineTo(-.16,.52);s.lineTo(0,1)
    s.lineTo(.16,.52);s.lineTo(.34,.18);s.lineTo(.5,0)
    s.lineTo(.46,-.06);s.lineTo(.16,.34);s.lineTo(0,.78);s.lineTo(-.16,.34);s.lineTo(-.46,-.06);s.closePath()
    const g=new T.ExtrudeGeometry(s,{depth:.96,steps:1,curveSegments:1,bevelEnabled:true,bevelThickness:.02,bevelSize:.018,bevelSegments:1})
    g.rotateY(half)
    g.computeBoundingBox()
    const c=g.boundingBox.getCenter(new T.Vector3())
    g.translate(-c.x,-g.boundingBox.min.y,-c.z)
    const size=g.boundingBox.getSize(new T.Vector3())
    g.scale(1/size.x,1/size.y,1/size.z)
    g.computeVertexNormals()
    return g
  },
  // 封堵双坡屋顶侧面的三角山墙（16 面），杜绝任何视角露空。
  m_gable:()=>{
    const s=new T.Shape()
    s.moveTo(-.5,0);s.lineTo(-.24,.36);s.lineTo(0,1);s.lineTo(.24,.36);s.lineTo(.5,0);s.closePath()
    const g=new T.ExtrudeGeometry(s,{depth:1,steps:1,curveSegments:1,bevelEnabled:false})
    g.rotateY(half)
    g.computeBoundingBox()
    const c=g.boundingBox.getCenter(new T.Vector3())
    g.translate(-c.x,-g.boundingBox.min.y,-c.z)
    g.computeVertexNormals()
    return g
  },
  // 苏州观音兜曲线山墙（拱形帽顶）。
  m_guanyin:()=>{
    const s=new T.Shape()
    s.moveTo(-.5,0);s.lineTo(-.5,.34);s.lineTo(-.36,.55);s.lineTo(-.18,.88)
    s.lineTo(0,1);s.lineTo(.18,.88);s.lineTo(.36,.55);s.lineTo(.5,.34);s.lineTo(.5,0);s.closePath()
    const g=new T.ExtrudeGeometry(s,{depth:1,steps:1,curveSegments:1,bevelEnabled:false})
    g.rotateY(half)
    g.computeBoundingBox()
    const c=g.boundingBox.getCenter(new T.Vector3())
    g.translate(-c.x,-g.boundingBox.min.y,-c.z)
    g.computeVertexNormals()
    return g
  },
  // 硬山阶梯马头墙山墙。
  m_matou:()=>{
    const s=new T.Shape()
    s.moveTo(-.5,0);s.lineTo(-.5,.45);s.lineTo(-.28,.45);s.lineTo(-.28,.76);s.lineTo(-.12,.76)
    s.lineTo(-.12,1);s.lineTo(.12,1);s.lineTo(.12,.76);s.lineTo(.28,.76);s.lineTo(.28,.45)
    s.lineTo(.5,.45);s.lineTo(.5,0);s.closePath()
    const g=new T.ExtrudeGeometry(s,{depth:1,steps:1,curveSegments:1,bevelEnabled:false})
    g.rotateY(half)
    g.computeBoundingBox()
    const c=g.boundingBox.getCenter(new T.Vector3())
    g.translate(-c.x,-g.boundingBox.min.y,-c.z)
    g.computeVertexNormals()
    return g
  },
  // 两端轻翘的苏式黛瓦屋脊。
  m_ridge:()=>{
    const s=new T.Shape()
    s.moveTo(-.5,.42);s.lineTo(-.34,.14);s.lineTo(0,.08);s.lineTo(.34,.14);s.lineTo(.5,.42)
    s.lineTo(.5,.82);s.lineTo(.32,.46);s.lineTo(0,.38);s.lineTo(-.32,.46);s.lineTo(-.5,.82);s.closePath()
    const g=new T.ExtrudeGeometry(s,{depth:1,steps:1,curveSegments:1,bevelEnabled:false})
    g.computeBoundingBox()
    const c=g.boundingBox.getCenter(new T.Vector3())
    g.translate(-c.x,-g.boundingBox.min.y,-c.z)
    g.computeVertexNormals()
    return g
  },
  // 临街斜坡雨篷，靠墙高(-z)、朝街低(+z)。
  m_awning:()=>{
    const s=new T.Shape()
    s.moveTo(-.5,1);s.lineTo(.5,.28);s.lineTo(.5,0);s.lineTo(.36,0);s.lineTo(.36,.18);s.lineTo(-.5,.74);s.closePath()
    const g=new T.ExtrudeGeometry(s,{depth:1,steps:1,curveSegments:1,bevelEnabled:false})
    g.rotateY(-half)
    return centerGeo(g)
  },
  // 湖西折面/八角写字楼柱体。
  m_chamfer:()=>{
    const g=new T.ExtrudeGeometry(chamferShape(.16),{depth:1,steps:1,curveSegments:1,bevelEnabled:false})
    g.rotateX(-half)
    return centerGeo(g)
  },
  // 湖西弧角写字楼与综合体裙房柱体。
  m_curved:()=>{
    const g=new T.ExtrudeGeometry(roundedShape(.2),{depth:1,steps:1,curveSegments:3,bevelEnabled:false})
    g.rotateX(-half)
    return centerGeo(g)
  },
  m_lantern:()=>new T.SphereGeometry(1,6,4),
  m_rod:()=>new T.CylinderGeometry(1,1,1,6)
}

function normDir(dir=0){
  const deg=((Math.round(dir)%360)+360)%360
  if(deg===0||deg===90||deg===180||deg===270)return deg
  if(dir===0||dir===1||dir===2||dir===3)return dir*90
  throw new RangeError('建筑朝向仅支持 0/90/180/270 度')
}

// 计算 8 类原型含挑檐/雨篷/河埠头/入口雨罩在内的精确非对称世界 2D 外包框，杜绝真实 3D 穿模。
export function prototypeBounds(kind,x,z,opts={}){
  const deg=normDir(opts.dir)
  const w=opts.w??PROTOTYPES[kind].defaultSize[0],d=opts.d??PROTOTYPES[kind].defaultSize[1]
  let lx1,lx2,lz1,lz2
  if(kind==='courtyard'){lx1=-w/2-.15;lx2=w/2+.15;lz1=-d/2-.21;lz2=d/2+.20}
  else if(kind==='shophouse'){lx1=-w/2-.15;lx2=w/2+.15;lz1=-d/2-.17;lz2=d/2+.60}
  else if(kind==='waterside'){lx1=-w/2-.15;lx2=w/2+.15;lz1=-d/2-.17-d*.04;lz2=d/2+(opts.pier===false?.33:.59)}
  else if(kind==='walkup'){lx1=-w/2-.15;lx2=w/2+.15;lz1=-d/2-.18;lz2=d/2+.45}
  else if(kind==='commercial'){lx1=-w/2-.18;lx2=w/2+.18;lz1=-d/2-.20;lz2=d/2+.34}
  else if(kind==='complex'){lx1=-w/2-.06;lx2=w/2+.06;lz1=-d/2-.06;lz2=d/2+.73}
  else if(kind==='office'){lx1=-w/2-.14;lx2=w/2+.14;lz1=-d/2-.14;lz2=d/2+.65}
  else if(kind==='highrise'){lx1=-w/2-.10;lx2=w/2+.10;lz1=-d/2-.10;lz2=d/2+.21}
  else throw new RangeError('未知建筑原型: '+kind)
  let x1,x2,z1,z2
  if(deg===0){x1=x+lx1;x2=x+lx2;z1=z+lz1;z2=z+lz2}
  else if(deg===90){x1=x+lz1;x2=x+lz2;z1=z-lx2;z2=z-lx1}
  else if(deg===180){x1=x-lx2;x2=x-lx1;z1=z-lz2;z2=z-lz1}
  else{x1=x-lz2;x2=x-lz1;z1=z+lx1;z2=z+lx2}
  return {x1,x2,z1,z2,w:x2-x1,d:z2-z1,dir:deg}
}

export function architecture(kit){
  const {box,ball,hoop,rod,cut,stamp}=kit
  // 起翘的瓦垄沿坡弯下，屋脊的两端上挑。所有屋面都是有厚度的几何。
  function roof(x,y,z,w,d,h,color=p.roof,flare=.22){
    const ribs=Math.ceil(w/.30)
    const lift=u=>flare*u**6
    const profile=t=>h*(1-t)**1.8
    for(let i=0;i<=ribs;i++){
      const u=i*2/ribs-1,xx=x+u*w/2
      for(const side of [-1,1]){
        const points=Array.from({length:6},(_,j)=>new T.Vector3(0,profile(j/5),side*j*d/10))
        stamp('tile_'+[h,d,side].join('_'),()=>new T.TubeGeometry(new T.CatmullRomCurve3(points),6,.181,8,false),i%4===0?'#505969':color,xx,y+lift(u),z)
        ball(color,xx,y+lift(u),z+side*d/2,.18,.18,.15)
      }
    }
    const path=Array.from({length:17},(_,j)=>new T.Vector3(w*(j/16-.5),lift(j/8-1),0))
    stamp('ridge_'+w+'_'+flare,()=>new T.TubeGeometry(new T.CatmullRomCurve3(path),18,.14,10,false),p.ridge,x,y+h+.12,z)
    for(const side of [-1,1])ball(p.ridge,x+side*w/2,y+h+flare+.12,z,.155)
  }
  function window(x,y,z,w=.74,h=1){
    box(p.cedar,x,y,z,w+.16,h+.16,.13)
    box('#ffce82',x,y,z+.065,w,h,.08)
    box(ink,x,y+.09,z+.11,w,.054,.04)
    for(const a of [-.22,.22])box(p.cedar,x+a*w,y,z+.12,.046,h,.052)
    box('#b56e44',x,y-h*.53,z+.1,w+.23,.12,.2)
  }
  function lantern(x,y,z){
    rod(gold,x,y-.24,z,.037,.54)
    ball(red,x,y,z,.204,.245,.204)
    for(const sign of [-1,1])rod(gold,x,y+sign*.23,z,.11,.08)
  }
  function house(x,z,w=3.9,d=3,h=2.4,accent=null,paint=p.wall){
    const front=z+d/2
    box(p.stone,x,.23,z,w+.2,.4,d+.17)
    box(paint,x,h/2+.15,z,w,h,d,.135)
    box(cream,x,h+.015,z,w+.25,.24,d+.29)
    for(const sign of [-1,1]){
      // 山墙封住侧面的三角空隙
      const g=new T.Shape()
      g.moveTo(-d/2,0);g.quadraticCurveTo(0,.65,0,.9);g.quadraticCurveTo(0,.65,d/2,0);g.closePath()
      stamp('gable_'+d,()=>new T.ExtrudeGeometry(g,{depth:.12,bevelEnabled:false}),paint,x+sign*(w/2-.09),h+.04,z,1,1,1,0,sign*half)
      box(p.window,x+sign*w/2,1.32,z,.09,.85,d*.54)
      for(let j=-1;j<2;j++)box(p.cedar,x+sign*(w/2+.05),1.32,z+j*.46,.1,1,.06)
      window(x+sign*w*.34,1.23,front,Math.min(.67,w*.192),.91)
    }
    box(ink,x,1,front,.98,1.85,.16,.09)
    box(accent||p.cedar,x,.99,front+.08,.78,1.68,.13)
    box(p.window,x,1.37,front+.14,.58,.65,.06)
    ball(gold,x+.26,.94,front+.19,.067)
    box('#dcae7f',x,.14,front+.17,1.33,.24,.48)
    if(h>3.1)for(let i=-1;i<=1;i++)window(x+i*w*.32,h-.67,front,.66,.62)
    const tint=accent?'#304f57':['#4b5964','#526672','#394754','#45545c'][Math.abs(Math.floor(x+z*3))%4]
    roof(x,h+.20,z,w+.45,d+.62,.82,tint,.34)
    for(const sign of [-1,1]){
      const xf=x+sign*w*.34
      box('#c57846',xf,.66,front+.16,.85,.25,.23)
      for(let j=0;j<4;j++){
        const a=xf-.32+j*.21
        ball(j%2?'#668b33':'#849a32',a,.81,front+.19,.14,.13,.15)
        ball(j%2?'#ffa58d':'#ffda5c',a,.918,front+.23,.072)
      }
    }
    if(accent){
      for(let j=0;j<10;j++){
        const col=j%2?cream:accent, xx=x+(j-4.5)*w/10
        box(col,xx,2.03,front+.45,w/10+.01,.15,1,.064,.31)
        box(col,xx,1.84,front+.89,w/10,.26,.12,.053)
      }
      if(accent===red){
        ball(red,x,h+.21,front+.18,.69,.45,.48)
        hoop(cream,x,h+.44,front+.18,.59,.075,half)
        ball(gold,x,h+.46,front+.18,.55,.12,.43)
        for(const a of [-.18,.18])rod(p.cedar,x+.35+a/2,h+.82,front+.25,.045,1.17,-.53+a)
      }
    }else{
      for(const sign of [-1,1])lantern(x+sign*.72,1.92,front+.22)
    }
  }
  function tower(x,z,w,d,n,tint){
    box(cream,x,.42,z,w+.22,.71,d+.25,.22)
    for(let i=0;i<n;i++){
      const y=.7+i*.72
      box(tint,x,y+.28,z,w,.65,d,.24)
      box('#fff0ca',x,y+.68,z,w+.08,.14,d+.08,.07)
    }
    for(const s of [-1,1])for(let i=-1;i<=1;i++){
      box('#dfefda',x+i*w*.31,.68+n*.36,z+s*d/2,.07,n*.72,.08)
    }
    box(cream,x,.82+n*.72,z,w,.22,d,.11)
    box('#9ab79e',x,.96+n*.72,z,w-.55,.14,d-.53)
    for(let i=-1;i<=1;i++)ball('#8ba344',x+i*.54,1.05+n*.72,z,.42,.26,.42)
  }
  function gate(x,z){
    const s=new T.Shape()
    s.moveTo(-3,0);s.lineTo(-2.91,8.2);s.quadraticCurveTo(-2.9,10.6,-1.38,10.6)
    s.lineTo(1.38,10.6);s.quadraticCurveTo(2.9,10.6,2.91,8.2)
    s.lineTo(3,0);s.lineTo(1.49,0);s.bezierCurveTo(1.5,5.1,.78,8.2,0,8.2)
    s.bezierCurveTo(-.78,8.2,-1.5,5.1,-1.49,0);s.closePath()
    cut('orient',s,'#46a8aa',x,.33,z,2.75,.13)
    for(const side of [-1,1]){
      const path=s.getSpacedPoints(120).slice(0,-1).map(q=>new T.Vector3(q.x,q.y,0))
      stamp('orient_trim',()=>new T.TubeGeometry(new T.CatmullRomCurve3(path,true),110,.089,8,true),cream,x,.33,z+side*1.41)
      for(let i=1;i<=19;i++){
        const y=i*.54,outer=y<8?2.93:2.92-.11*(y-8)**2
        const gap=y<8.2?1.53*Math.sqrt(1-(y/8.2)**2):0
        for(const sign of [-1,1])box('#94d9cb',x+sign*(outer+gap)*.5,y+.33,z+side*1.425,outer-gap,.056,.06)
      }
    }
    for(const i of [-1,1])box(cream,x+2.26*i,.45,z,1.84,.62,3.15,.19)
    box('#f8deac',x,.2,z,7,.32,4,.15)
  }
  function cityWall(x,z){
    for(let i=-6;i<6;i++){
      const zz=z+i*1.15
      if(zz>z+4.8)break
      box('#a08973',x,1.12,zz,.8,2.2,1.16)
      box('#c7b299',x,2.36,zz,.78,.44,.62)
      for(let j=0;j<3;j++)box('#b5a28b',x+.39,.48+.52*j,zz+.09*(j%2),.07,.43,1.04)
    }
    const s=new T.Shape()
    s.moveTo(-2.3,0);s.lineTo(-2.3,3.1);s.lineTo(2.3,3.1);s.lineTo(2.3,0)
    s.lineTo(.84,0);s.lineTo(.84,1.19);s.absarc(0,1.19,.84,0,Math.PI,false);s.lineTo(-.84,0);s.closePath()
    cut('xiangmen',s,'#ae9581',x-1.76,.05,z,2.54)
    box('#dac4a3',x-1.76,3.2,z,4.98,.28,2.92)
    for(let i=-1;i<=1;i++){
      box('#a23e2c',x-1.76+i*1.37,3.88,z,.22,1.28,2.1)
    }
    box(p.cedar,x-1.76,3.9,z,3.88,1.19,1.83)
    for(const i of [-1,0,1])window(x-1.76+i*1.1,3.89,z+.94,.73,.56)
    roof(x-1.76,4.51,z,4.83,2.87,.72,p.roof,.51)
    box(p.brick,x-1.76,5.19,z,3.16,.86,1.77)
    roof(x-1.76,5.7,z,3.91,2.38,.64,p.roof,.5)
  }

  // 局部刚体坐标系：支持 0/90/180/270° 四向朝向不穿模，所有部件复用 11 个共享黏土模块几何。
  function plot(x,z,dir=0){
    const deg=normDir(dir),rad=deg*Math.PI/180,cs=Math.cos(rad),sn=Math.sin(rad)
    const put=(id,col,lx,ly,lz,w,h,d,rx=0,ry=0,rz=0)=>{
      stamp(id,MODULES[id],col,x+lx*cs+lz*sn,ly,z-lx*sn+lz*cs,w,h,d,rx,ry+rad,rz)
    }
    const span=(w,d)=>deg===90||deg===270?[d,w]:[w,d]
    return {put,deg,span}
  }
  const walls=['#fff1d3','#f7ebd2','#efe4cd','#f4e2c2']
  const roofs=['#3d4754','#485463','#353f4b','#505d6b']
  const pick=(arr,x,z,seed=0)=>arr[Math.abs(Math.floor(x*3+z*5+seed))%arr.length]

  // 1. 姑苏·纵深多进苏式老宅（小天井、观音兜或硬山马头墙、备弄院墙）
  function courtyard(x,z,opts={}){
    const w=opts.w??2.6,d=opts.d??3.6,h=Math.min(opts.h??2.4,GUSU_HEIGHT_LIMIT-1.4)
    const paint=opts.paint??pick(walls,x,z,1),rCol=opts.roofColor??pick(roofs,x,z,2),ridgeCol='#2f3844'
    const gableId=opts.gable==='hard'?'m_matou':'m_guanyin'
    const {put,deg,span}=plot(x,z,opts.dir)
    const frontD=d*.28,rearD=d*.38,yardD=d-frontD-rearD
    const fz=d/2-frontD/2,rz=-d/2+rearD/2,yz=(fz-frontD/2+rz+rearD/2)/2
    const fh=Math.max(1.55,h*.74),rh=Math.min(h,GUSU_HEIGHT_LIMIT-1.15),rfH=.62,rrH=.76
    put('m_box','#b9ab97',0,.11,0,w+.08,.22,d+.08)
    put('m_box','#dfd2bc',0,.14,yz,w-.22,.08,yardD+.08)
    for(const s of [-1,1])put('m_box',paint,s*(w/2-.09),.92,yz,.18,1.5,yardD+.1)
    put('m_lantern','#699636',-w*.2,.62,yz,.24,.28,.24)
    put('m_wall',paint,0,.2+fh/2,fz,w,fh,frontD)
    put('m_roof',rCol,0,.14+fh,fz,w+.22,rfH,frontD+.38)
    put('m_ridge',ridgeCol,0,.14+fh+rfH-.06,fz,w+.24,.15,.12)
    for(const s of [-1,1])put('m_gable',paint,s*(w/2-.05),.16+fh,fz,.1,rfH*.88,frontD-.04)
    put('m_box',p.cedar,0,.78,d/2+.02,.68,1.18,.08)
    put('m_box','#ffd48a',0,.95,d/2+.05,.44,.42,.05)
    for(const s of [-1,1])put('m_box','#465f6b',s*w*.3,fh*.56,d/2+.02,.42,.48,.06)
    put('m_wall',paint,0,.2+rh/2,rz,w,rh,rearD)
    put('m_roof',rCol,0,.14+rh,rz,w+.24,rrH,rearD+.4)
    put('m_ridge',ridgeCol,0,.14+rh+rrH-.06,rz,w+.26,.16,.13)
    for(const s of [-1,1])put(gableId,paint,s*(w/2-.04),.16+rh,rz,.16,rrH+.22,rearD+.12)
    for(const s of [-1,1])put('m_box','#ffd48a',s*w*.26,rh*.65,rz+rearD/2+.02,.44,.46,.05)
    const box=prototypeBounds('courtyard',x,z,{...opts,w,d})
    return {kind:'courtyard',x,z,...box,h:Math.min(GUSU_HEIGHT_LIMIT,.16+rh+rrH+.22)}
  }

  // 2. 姑苏·前店后宅沿街铺面（底层店面+条纹雨篷+竖匾+后进居室）
  function shophouse(x,z,opts={}){
    const w=opts.w??2.5,d=opts.d??3.2,h=Math.min(opts.h??2.7,GUSU_HEIGHT_LIMIT-1.2)
    const paint=opts.paint??pick(walls,x,z,3),rCol=opts.roofColor??pick(roofs,x,z,4),ridgeCol='#2f3844'
    const accent=opts.accent??pick([red,teal,gold,'#3a5a78'],x,z,5)
    const {put,deg,span}=plot(x,z,opts.dir)
    const shopD=d*.56,rearD=d-shopD,sz=d/2-shopD/2,rz=-d/2+rearD/2
    const rh=Math.max(1.75,h*.74),rfH=.74,rrH=.58
    put('m_box','#b9ab97',0,.11,0,w+.08,.22,d+.08)
    put('m_wall',paint,0,.2+h/2,sz,w,h,shopD)
    put('m_wall',paint,0,.2+rh/2,rz,w*.94,rh,rearD)
    put('m_box','#4d3428',0,.76,d/2+.01,w*.78,1.16,.08)
    put('m_box','#ffd48a',0,.78,d/2+.04,w*.68,.98,.05)
    for(const s of [-1,1])put('m_box',p.cedar,s*w*.34,.76,d/2+.06,.12,1.18,.08)
    for(let i=0;i<3;i++)put('m_awning',i%2?cream:accent,(i-1)*w*.31,1.42,d/2+.3,w*.31,.34,.58)
    if(opts.sign!==false){
      put('m_box',accent,w*.42,1.98,d/2+.22,.22,.82,.08)
      put('m_box',cream,w*.42,1.98,d/2+.25,.12,.62,.04)
    }
    for(const s of [-1,1])put('m_box',p.window,s*w*.26,h-.46,d/2+.02,.46,.52,.06)
    put('m_roof',rCol,0,.14+h,sz,w+.24,rfH,shopD+.38)
    put('m_ridge',ridgeCol,0,.14+h+rfH-.06,sz,w+.26,.15,.12)
    for(const s of [-1,1])put('m_matou',paint,s*(w/2-.04),.16+h,sz,.15,rfH+.2,shopD+.12)
    put('m_roof',rCol,0,.14+rh,rz,w+.16,rrH,rearD+.32)
    for(const s of [-1,1])put('m_gable',paint,s*(w*.47-.05),.16+rh,rz,.1,rrH*.88,rearD-.04)
    const box=prototypeBounds('shophouse',x,z,{...opts,w,d})
    return {kind:'shophouse',x,z,...box,h:Math.min(GUSU_HEIGHT_LIMIT,.16+h+rfH+.2)}
  }

  // 3. 姑苏·枕水民居（深驳岸基座、河埠头石阶、错落双坡、探水木栏与灯笼）
  function waterside(x,z,opts={}){
    const w=opts.w??2.6,d=opts.d??3.0,h=Math.min(opts.h??2.4,GUSU_HEIGHT_LIMIT-1.2)
    const paint=opts.paint??pick(walls,x,z,6),rCol=opts.roofColor??pick(roofs,x,z,7),ridgeCol='#2f3844'
    const {put,deg,span}=plot(x,z,opts.dir)
    const mainW=w*.62,sideW=w-mainW,mx=-w/2+mainW/2,sx=w/2-sideW/2
    const sh=Math.max(1.6,h*.75),rfH=.72,sfH=.54
    // 驳岸石基下探至 -0.34，稳落水面以下
    put('m_box','#a79b8b',0,-.07,0,w+.14,.54,d+.12)
    if(opts.pier!==false){
      for(let i=0;i<3;i++)put('m_box','#c9bcab',sx,-.22+i*.12,d/2+.16+(.28-i*.11),sideW*.78,.14,.28)
    }
    put('m_wall',paint,mx,.2+h/2,-d*.04,mainW,h,d*.92)
    put('m_wall',paint,sx,.2+sh/2,-d*.1,sideW,sh,d*.78)
    // 探水木廊挑出
    put('m_box',p.cedar,mx,1.22,d/2+.14,mainW*.86,.1,.34)
    put('m_box','#6b3c28',mx,1.46,d/2+.28,mainW*.86,.36,.07)
    put('m_box','#ffd48a',mx,1.62,d/2-.08,mainW*.58,.52,.06)
    put('m_box',p.window,sx,1.08,d*.29+.02,sideW*.56,.54,.06)
    put('m_lantern',red,mx+mainW*.28,1.76,d/2+.22,.13,.16,.13)
    put('m_roof',rCol,mx,.14+h,-d*.04,mainW+.24,rfH,d+.32)
    put('m_ridge',ridgeCol,mx,.14+h+rfH-.06,-d*.04,mainW+.26,.15,.12)
    put('m_guanyin',paint,mx-mainW/2+.04,.16+h,-d*.04,.15,rfH+.22,d*.96)
    put('m_gable',paint,mx+mainW/2-.05,.16+h,-d*.04,.1,rfH*.88,d*.88)
    put('m_roof',rCol,sx,.14+sh,-d*.1,sideW+.22,sfH,d*.84+.3)
    put('m_ridge',ridgeCol,sx,.14+sh+sfH-.05,-d*.1,sideW+.24,.13,.1)
    put('m_gable',paint,sx+sideW/2-.05,.16+sh,-d*.1,.1,sfH*.88,d*.74)
    const box=prototypeBounds('waterside',x,z,{...opts,w,d})
    return {kind:'waterside',x,z,...box,h:Math.min(GUSU_HEIGHT_LIMIT,.16+h+rfH+.22)}
  }

  // 4. 姑苏·70–90年代 3–6 层老小区步梯楼（水刷石/米黄立面、外凸阳台、楼梯间突顶，严守 ≤24m 即 7.8u）
  function walkup(x,z,opts={}){
    const w=opts.w??4.6,d=opts.d??2.6
    const floors=Math.max(3,Math.min(6,Math.round(opts.floors??5)))
    const floorH=1.02,bodyH=floors*floorH
    const paint=opts.paint??pick(['#dfd7c5','#e6dcc6','#d3d8d6','#dfc7b3'],x,z,8)
    const pitched=opts.roof==='pitch'
    const {put,deg,span}=plot(x,z,opts.dir)
    put('m_box','#a9a296',0,.14,0,w+.12,.28,d+.1)
    put('m_wall',paint,0,.26+bodyH/2,0,w,bodyH,d)
    // 中央楼梯间竖向窗带与入口雨篷
    put('m_box','#546873',0,.34+bodyH/2,d/2+.02,.62,bodyH-.24,.06)
    put('m_box','#b8b0a3',0,1.08,d/2+.22,1.04,.1,.44)
    for(let f=0;f<floors;f++){
      const fy=.26+f*floorH+.52
      for(const s of [-1,1]){
        const bx=s*w*.28
        put('m_box','#cfc7b8',bx,fy-.36,d/2+.16,w*.32,.1,.32)
        put('m_box','#5a6b73',bx,fy-.1,d/2+.3,w*.32,.36,.06)
        put('m_box','#3e545f',bx,fy+.06,-d/2-.02,w*.28,.44,.05)
      }
    }
    const roofBase=.26+bodyH
    let topH=roofBase+.72
    if(pitched){
      const rh=Math.min(.88,GUSU_HEIGHT_LIMIT-roofBase-.12)
      put('m_roof','#485360',0,roofBase-.04,0,w+.24,rh,d+.34)
      put('m_ridge','#2f3844',0,roofBase+rh-.09,0,w+.26,.14,.12)
      for(const s of [-1,1])put('m_gable',paint,s*(w/2-.05),roofBase-.02,0,.1,rh*.88,d-.04)
      topH=roofBase+rh+.08
    }else{
      put('m_box','#c2bab0',0,roofBase+.1,0,w+.06,.2,d+.06)
      const capH=Math.min(.78,GUSU_HEIGHT_LIMIT-roofBase-.12)
      put('m_box',paint,0,roofBase+capH/2,.08,1.08,capH,1.18)
      for(const s of [-1,1])put('m_rod','#e9e4d9',s*w*.28,roofBase+.32,-.18,.12,.68,.12,0,0,half)
      topH=roofBase+capH
    }
    const box=prototypeBounds('walkup',x,z,{...opts,w,d})
    return {kind:'walkup',x,z,...box,h:Math.min(GUSU_HEIGHT_LIMIT,topH)}
  }

  // 5. 姑苏·观前现代商业体（2–4层连片商楼、大面积橱窗、挑檐店招，严守 ≤7.8u）
  function commercial(x,z,opts={}){
    const w=opts.w??4.4,d=opts.d??3.2
    const floors=Math.max(2,Math.min(4,Math.round(opts.floors??3)))
    const gH=1.55,uH=Math.min((floors-1)*1.22,GUSU_HEIGHT_LIMIT-gH-1.25),totalBody=gH+uH
    const paint=opts.paint??pick(['#e8d5b7','#eadbc4','#dfd0ba'],x,z,9)
    const accent=opts.accent??pick([red,gold,teal,'#c46238'],x,z,10)
    const {put,deg,span}=plot(x,z,opts.dir)
    put('m_box','#b6a690',0,.1,0,w+.1,.2,d+.1)
    put('m_wall',paint,0,.2+totalBody/2,0,w,totalBody,d)
    // 底层开敞大橱窗与石柱廊
    put('m_box','#395c68',0,.2+gH*.48,d/2+.02,w*.88,gH*.82,.07)
    put('m_box','#ffd996',0,.2+gH*.46,d/2+.04,w*.76,gH*.66,.04)
    for(const sx of [-.42,0,.42])put('m_box',paint,sx*w,.2+gH*.5,d/2+.06,.24,gH,.14)
    put('m_box','#4d3b32',0,.2+gH+.04,d/2+.16,w+.12,.16,.34)
    put('m_box',accent,0,.2+gH+.26,d/2+.12,w*.56,.32,.1)
    for(let f=1;f<floors;f++){
      const fy=.2+gH+(f-.5)*(uH/(floors-1))
      put('m_box','#406370',0,fy,d/2+.02,w*.86,.62,.06)
      put('m_box','#594338',0,fy-.4,d/2+.05,w+.04,.1,.1)
    }
    const roofY=.2+totalBody,rh=.72
    put('m_roof','#3d4a57',0,roofY-.04,0,w+.32,rh,d+.38)
    put('m_ridge','#2f3844',0,roofY+rh-.1,0,w+.34,.15,.12)
    for(const s of [-1,1])put('m_gable',paint,s*(w/2-.05),roofY-.02,0,.1,rh*.88,d-.04)
    const box=prototypeBounds('commercial',x,z,{...opts,w,d})
    return {kind:'commercial',x,z,...box,h:Math.min(GUSU_HEIGHT_LIMIT,roofY+rh+.08)}
  }

  // 6. 湖西·大型综合体（弧角商业裙房 + 2–3 座错落塔楼 + 屋顶露台绿化）
  function complex(x,z,opts={}){
    const w=opts.w??6.8,d=opts.d??5.4,h=opts.h??11.5
    const towers=Math.max(2,Math.min(3,Math.round(opts.towers??2)))
    const tint=opts.tint??pick(['#4d8e99','#5ba5ab','#4c8096','#68aea8'],x,z,11)
    const {put,deg,span}=plot(x,z,opts.dir)
    const podH=2.2
    put('m_curved','#f2e7d2',0,podH/2,0,w,podH,d)
    put('m_curved','#3e6d7a',0,podH*.46,0,w+.08,podH*.52,d+.08)
    put('m_box','#ffd993',0,.95,d/2+.08,w*.48,1.18,.12)
    put('m_box','#d7e5e2',0,1.72,d/2+.36,w*.56,.14,.72)
    put('m_curved','#dfeadb',0,podH+.08,0,w*.94,.16,d*.94)
    for(const tx of [-.34,0,.34])put('m_lantern','#749c3a',tx*w,podH+.34,d*.32,.36,.24,.36)
    const specs=towers===3
      ?[[-w*.28,-d*.1,w*.34,d*.46,h],[w*.02,d*.08,w*.3,d*.42,h*.78],[w*.3,-d*.12,w*.28,d*.42,h*.62]]
      :[[-w*.22,-d*.08,w*.4,d*.52,h],[w*.24,d*.06,w*.34,d*.48,h*.74]]
    for(let idx=0;idx<specs.length;idx++){
      const [tx,tz,tw,td,th]=specs[idx],bodyH=th-podH,id=idx%2?'m_chamfer':'m_curved'
      put(id,idx%2?'#5b9ca3':tint,tx,podH+bodyH/2,tz,tw,bodyH,td)
      const bands=Math.max(3,Math.min(5,Math.round(bodyH/2.2)))
      for(let b=1;b<=bands;b++)put(id,'#eff2e6',tx,podH+b*(bodyH/(bands+1)),tz,tw+.07,.13,td+.07)
      put(id,'#e4eee6',tx,th+.16,tz,tw*.88,.32,td*.88)
    }
    const box=prototypeBounds('complex',x,z,{...opts,w,d})
    return {kind:'complex',x,z,...box,h:h+.32}
  }

  // 7. 湖西·多样写字楼（折面 chamfer / 退台 stepped / 弧角 curved 三种轮廓变体）
  function office(x,z,opts={}){
    const w=opts.w??3.4,d=opts.d??3.4,h=opts.h??11.0
    const variant=opts.variant??['chamfer','stepped','curved'][Math.abs(Math.floor(x+z*2))%3]
    const tint=opts.tint??pick(['#4a8b99','#5aa4a8','#44778c','#6eb4ad','#5d89a1'],x,z,12)
    const {put,deg,span}=plot(x,z,opts.dir)
    const baseH=1.45
    put('m_wall','#efe6d3',0,baseH/2,0,w+.24,baseH,d+.24)
    put('m_box','#395f6e',0,.72,d/2+.14,w*.68,1.1,.08)
    put('m_box','#dce8e6',0,1.38,d/2+.38,w*.74,.12,.52)
    if(variant==='stepped'){
      const tiers=[
        [0,baseH,h*.42,w,d],
        [-w*.08,baseH+h*.42,h*.3,w*.78,d*.82],
        [-w*.14,baseH+h*.72,h*.28-baseH*.2,w*.56,d*.62]
      ]
      let topY=baseH
      for(const [tx,y0,th,tw,td] of tiers){
        put('m_wall',tint,tx,y0+th/2,0,tw,th,td)
        put('m_box','#f1ecd9',tx,y0+th*.48,0,tw+.06,.14,td+.06)
        put('m_box','#e6efe9',tx,y0+th+.06,0,tw+.08,.12,td+.08)
        topY=y0+th+.12
      }
      put('m_lantern','#749c3a',w*.28,baseH+h*.42+.24,0,.28,.2,.42)
      put('m_box','#dce8e5',-w*.14,topY+.22,0,w*.38,.42,d*.38)
      const box=prototypeBounds('office',x,z,{...opts,w,d})
      return {kind:'office',variant,x,z,...box,h:topY+.44}
    }
    const shape=variant==='curved'?'m_curved':'m_chamfer'
    const shaftH=h-baseH
    put(shape,tint,0,baseH+shaftH/2,0,w,shaftH,d)
    const bands=Math.max(4,Math.min(6,Math.round(shaftH/1.9)))
    for(let b=1;b<=bands;b++)put(shape,'#eef2e4',0,baseH+b*(shaftH/(bands+1)),0,w+.07,.13,d+.07)
    if(variant==='chamfer'){
      for(const s of [-1,1])for(const t of [-1,1])put('m_box','#d7e7e4',s*w*.34,baseH+shaftH/2,t*d*.34,.1,shaftH,.1)
    }else{
      for(const s of [-1,1])put('m_box','#e6efe8',s*w*.48,baseH+shaftH/2,0,.1,shaftH*.92,.22)
    }
    put(shape,'#e8f0ea',0,h+.24,0,w*.84,.48,d*.84)
    const box=prototypeBounds('office',x,z,{...opts,w,d})
    return {kind:'office',variant,x,z,...box,h:h+.48}
  }

  // 8. 湖西·现代高层住宅楼（暖米白/石材立面、成列凹阳台、架空首层与电梯机房）
  function highrise(x,z,opts={}){
    const w=opts.w??4.2,d=opts.d??2.8
    const floors=Math.max(7,Math.min(14,Math.round(opts.floors??10)))
    const floorH=.92,baseH=1.05,bodyH=floors*floorH,totalH=baseH+bodyH
    const paint=opts.paint??pick(['#f4ead8','#ebe3d5','#e8dfd0'],x,z,13)
    const accent=opts.accent??pick(['#b78e70','#8e9ba0','#a98c74'],x,z,14)
    const {put,deg,span}=plot(x,z,opts.dir)
    put('m_wall','#cbbca6',0,baseH/2,0,w+.16,baseH,d+.16)
    put('m_box','#465e68',0,.52,d/2+.09,w*.42,.82,.06)
    put('m_wall',paint,0,baseH+bodyH/2,0,w,bodyH,d)
    // 竖向成列窗带与外挑阳台横板
    for(const bx of [-.32,0,.32]){
      put('m_box','#445f6b',bx*w,baseH+bodyH/2,d/2+.02,w*.21,bodyH-.5,.06)
      put('m_box','#48626e',bx*w,baseH+bodyH/2,-d/2-.02,w*.19,bodyH-.5,.05)
    }
    const ledges=Math.min(6,Math.ceil(floors/2))
    for(let i=1;i<=ledges;i++){
      const ly=baseH+i*(bodyH/(ledges+1))
      put('m_box',accent,0,ly,d/2+.09,w*.92,.14,.22)
    }
    put('m_box',accent,0,totalH+.08,0,w+.12,.18,d+.12)
    put('m_box',paint,0,totalH+.46,-.06,w*.42,.62,d*.52)
    const box=prototypeBounds('highrise',x,z,{...opts,w,d})
    return {kind:'highrise',x,z,...box,h:totalH+.78}
  }

  return {house,gate,tower,cityWall,roof,lantern,courtyard,shophouse,waterside,walkup,commercial,complex,office,highrise}
}
