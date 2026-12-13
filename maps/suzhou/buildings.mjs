import * as T from 'three'
import {recipe} from '../../clay/kit.mjs'
const p=recipe.suzhou.palette, {cream,gold,teal,red,ink}=recipe.source.clay
const half=Math.PI/2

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
      const path=s.getPoints(20).map(q=>new T.Vector3(q.x,q.y,0))
      stamp('orient_trim',()=>new T.TubeGeometry(new T.CatmullRomCurve3(path,true),110,.089,8,true),cream,x,.33,z+side*1.49)
      for(let i=1;i<=19;i++){
        const y=i*.54,outer=y<8?2.93:2.92-.11*(y-8)**2
        const gap=y<8.2?1.53*Math.sqrt(1-(y/8.2)**2):0
        for(const sign of [-1,1])box('#94d9cb',x+sign*(outer+gap)*.5,y+.33,z+side*1.495,outer-gap,.056,.06)
      }
    }
    for(const i of [-1,1])box(cream,x+2.26*i,.45,z,1.84,.62,3.15,.19)
    box('#f8deac',x,.2,z,7,.32,4,.15)
  }
  function cityWall(x,z){
    for(let i=-6;i<6;i++){
      const zz=z+i*1.15
      if(zz>8.4)break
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
  return {house,gate,tower,cityWall,roof,lantern}
}
