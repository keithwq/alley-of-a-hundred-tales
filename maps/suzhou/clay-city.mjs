import * as T from 'three'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {recipe} from '../../clay/kit.mjs'

const {cream,gold,teal,red,ink,greens}=recipe.source.clay
const p=recipe.suzhou.palette
const pi=Math.PI,half=pi/2

// 胖润手捏黏土色板：以暖奶油、粉墙、黛瓦、温润砖红、湖绿与阳光草绿为主，杜绝冷灰硬边写实感。
export const CLAY_COLORS={
  wall:['#fff2d6','#f9edd2','#ffebc8','#f5e6cc'],
  roof:['#3e4d5a','#495c68','#354653','#4e616e'],
  walkup:['#f4d5b3','#f8e2c4','#ecc5a8','#e5d9c6'],
  modern:['#92cfc2','#68b2b6','#a7d7c5','#7ec0c1','#f6dfb8'],
  factory:['#f3eadb','#e8dfd0','#dce9e6'],
  brick:'#cf7456',
  terracotta:'#c8644a',
  apricot:'#f6c78e',
  mint:'#8fd1bd',
  aqua:'#5ab3b0',
  coral:'#f07b6c',
  sky:'#7ebce0',
  sunYellow:'#ffd369',
  glow:'#ffd486',
  wood:'#985c37',
  stone:'#dfbe99',
  ridge:'#2e3a46',
  templeYellow:'#f2c55c',
  parkGrass:'#9ec44e',
  hillGrass:'#a9cc58',
  flower:['#ff7b72','#ffb84d','#ff95a3','#fff3d1']
}

// shopfront-v7 纯正苏州平江路调色板：粉墙黛瓦 · 青石板 · 深栗壳木构（严禁红橙瓦/鲜绿瓦/条纹棚）
export const PINGJIANG_PAL={
  wall:['#faf8f2','#f5f2ea','#f0ece3','#ebe6dc'],
  roof:['#2c343d','#242b33','#38434e','#313d44'],
  ridge:'#1e242b',
  woodDark:'#472c20',
  wood:'#643f2d',
  woodLight:'#8e6347',
  stoneLight:'#dfd9cf',
  stone:'#cbc5ba',
  stoneDark:'#9b958b',
  roadSlab:'#d7d2c8',
  plaqueInk:'#21272e',
  gold:'#e8b956',
  red:'#c84632',
  glow:'#ffda8c'
}

function roundedRect(r=.16,w=1,h=1){
  const s=new T.Shape(),x=w/2,y=h/2,c=Math.min(r,x*.48,y*.48)
  s.moveTo(-x+c,-y);s.lineTo(x-c,-y);s.quadraticCurveTo(x,-y,x,-y+c)
  s.lineTo(x,y-c);s.quadraticCurveTo(x,y,x-c,y)
  s.lineTo(-x+c,y);s.quadraticCurveTo(-x,y,-x,y-c)
  s.lineTo(-x,-y+c);s.quadraticCurveTo(-x,-y,-x+c,-y)
  return s
}

// 给多边形凸外角做圆润黏土倒圆，消除马头墙/山墙生硬直角（convexOnly 时仅圆润凸角兼顾面数）
function roundedPoly(pts,r=.055,onlyTop=false,convexOnly=false){
  const s=new T.Shape(),n=pts.length
  let area=0
  for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];area+=a[0]*b[1]-b[0]*a[1]}
  const sign=area>=0?1:-1
  for(let i=0;i<n;i++){
    const p0=pts[(i-1+n)%n],p1=pts[i],p2=pts[(i+1)%n]
    const cross=(p1[0]-p0[0])*(p2[1]-p1[1])-(p1[1]-p0[1])*(p2[0]-p1[0])
    const skip=(onlyTop&&p1[1]<=.01)||(convexOnly&&cross*sign<=0)
    if(skip){
      if(i===0)s.moveTo(p1[0],p1[1]);else s.lineTo(p1[0],p1[1])
      continue
    }
    const v1x=p0[0]-p1[0],v1y=p0[1]-p1[1],l1=Math.hypot(v1x,v1y)||1
    const v2x=p2[0]-p1[0],v2y=p2[1]-p1[1],l2=Math.hypot(v2x,v2y)||1
    const rr=Math.min(r,l1*.4,l2*.4)
    const ax=p1[0]+v1x/l1*rr,ay=p1[1]+v1y/l1*rr
    const bx=p1[0]+v2x/l2*rr,by=p1[1]+v2y/l2*rr
    if(i===0)s.moveTo(ax,ay);else s.lineTo(ax,ay)
    s.quadraticCurveTo(p1[0],p1[1],bx,by)
  }
  s.closePath()
  return s
}

// 焊接重合顶点后再计算平滑法线，让每一条倒角都呈现手捏黏土柔光过渡，而非硬折面
function normalizeGeo(raw,baseY=false){
  raw.deleteAttribute('uv')
  raw.deleteAttribute('normal')
  const g=mergeVertices(raw,1e-4)
  if(g!==raw)raw.dispose()
  g.computeBoundingBox()
  const c=g.boundingBox.getCenter(new T.Vector3())
  g.translate(-c.x,baseY?-g.boundingBox.min.y:-c.y,-c.z)
  g.computeBoundingBox()
  const sz=g.boundingBox.getSize(new T.Vector3())
  g.scale(1/(sz.x||1),1/(sz.y||1),1/(sz.z||1))
  g.computeBoundingBox()
  const c2=g.boundingBox.getCenter(new T.Vector3())
  g.translate(-c2.x,baseY?-g.boundingBox.min.y:-c2.y,-c2.z)
  g.computeBoundingBox()
  g.computeVertexNormals()
  return g
}

// 14 个共享手捏黏土基础单元几何：全员焊接平滑法线 + 胖润圆角倒角，消除锐利折角与纸片边。
const UNITS={
  // 常规手捏黏土块（胖润厚倒角 + 平滑焊接法线）
  c_box:()=>{
    const g=new T.ExtrudeGeometry(roundedRect(.22),{depth:.72,steps:1,curveSegments:1,bevelEnabled:true,bevelThickness:.14,bevelSize:.11,bevelSegments:1})
    return normalizeGeo(g)
  },
  // 更胖圆的现代楼/百货/产业园黏土枕块
  c_pill:()=>{
    const g=new T.ExtrudeGeometry(roundedRect(.30),{depth:.68,steps:1,curveSegments:2,bevelEnabled:true,bevelThickness:.16,bevelSize:.12,bevelSegments:1})
    g.rotateX(-half)
    return normalizeGeo(g)
  },
  // 胖圆黏土球（树冠团、花瓣、灯笼、草丘、荷叶）
  c_ball:()=>new T.SphereGeometry(1,7,5),
  // 粗圆黏土柱（树干、灯杆、门柱、车轮、烟囱）
  c_rod:()=>new T.CylinderGeometry(1,1,1,8),
  // 压弯苏式粗瓦垄单坡半瓦（沿 +z 垂落、肥厚圆润紧密衔接零缝隙）
  c_rib:()=>{
    const pts=[]
    for(let i=0;i<=4;i++){
      const t=i/4
      pts.push(new T.Vector3(0,(1-t)**1.75,t))
    }
    const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),4,.19,5,false)
    return normalizeGeo(g,true)
  },
  // 两端轻翘且圆润封口的胖圆苏式屋脊（6 段径向封口防空心尖刺）
  c_ridge:()=>{
    const segU=4,segR=6,rad=.13
    const pos=[],idx=[]
    const ring=(t,r)=>{
      const u=t*2-1,x=u*.5,y=.26*u**4
      for(let j=0;j<segR;j++){
        const a=j*pi*2/segR
        pos.push(x,y+Math.cos(a)*r,Math.sin(a)*r)
      }
    }
    // 左端圆帽顶点
    pos.push(-.5-rad*.8,.26,0)
    ring(0,rad*.62)
    for(let i=0;i<=segU;i++)ring(i/segU,rad)
    ring(1,rad*.62)
    // 右端圆帽顶点
    const endTip=(segU+3)*segR+1
    pos.push(.5+rad*.8,.26,0)
    const ringStart=rIdx=>1+rIdx*segR
    for(let j=0;j<segR;j++){
      const jn=(j+1)%segR
      idx.push(0,ringStart(0)+jn,ringStart(0)+j)
    }
    for(let rIdx=0;rIdx<segU+2;rIdx++){
      const a=ringStart(rIdx),b=ringStart(rIdx+1)
      for(let j=0;j<segR;j++){
        const jn=(j+1)%segR
        idx.push(a+j,a+jn,b+jn,a+j,b+jn,b+j)
      }
    }
    const lastR=ringStart(segU+2)
    for(let j=0;j<segR;j++){
      const jn=(j+1)%segR
      idx.push(endTip,lastR+j,lastR+jn)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setIndex(idx)
    return normalizeGeo(g,true)
  },
  // 胖润厚檐双坡黏土屋顶体（厚檐圆脊 + 柔和倒角 + 平滑法线，告别纸片锐角）
  c_gable:()=>{
    const s=new T.Shape()
    s.moveTo(-.48,0)
    s.lineTo(-.5,.14)
    s.quadraticCurveTo(-.26,.48,-.08,.94)
    s.quadraticCurveTo(0,1.0,.08,.94)
    s.quadraticCurveTo(.26,.48,.5,.14)
    s.lineTo(.48,0)
    s.closePath()
    const g=new T.ExtrudeGeometry(s,{depth:.76,steps:1,curveSegments:2,bevelEnabled:true,bevelThickness:.12,bevelSize:.045,bevelSegments:1})
    g.rotateY(half)
    return normalizeGeo(g,true)
  },
  // 胖润圆边观音兜拱形山墙
  c_guanyin:()=>{
    const s=new T.Shape()
    s.moveTo(-.5,0);s.lineTo(-.5,.34);s.quadraticCurveTo(-.34,.84,0,1);s.quadraticCurveTo(.34,.84,.5,.34);s.lineTo(.5,0);s.closePath()
    const g=new T.ExtrudeGeometry(s,{depth:.68,steps:1,curveSegments:3,bevelEnabled:true,bevelThickness:.15,bevelSize:.045,bevelSegments:1})
    g.rotateY(half)
    return normalizeGeo(g,true)
  },
  // 胖润圆角阶梯马头墙（外檐凸角柔圆倒角 + 厚润黏土质感，告别生硬 90° 方阶）
  c_matou:()=>{
    const pts=[[-.5,0],[-.5,.46],[-.28,.46],[-.28,.76],[-.13,.76],[-.13,1],[.13,1],[.13,.76],[.28,.76],[.28,.46],[.5,.46],[.5,0]]
    const g=new T.ExtrudeGeometry(roundedPoly(pts,.055,true,true),{depth:.68,steps:1,curveSegments:1,bevelEnabled:true,bevelThickness:.16,bevelSize:.048,bevelSegments:1})
    g.rotateY(half)
    return normalizeGeo(g,true)
  },
  // 胖圆拱门块（城门/消防车库/地铁口/石拱桥洞/老厂窗洞）
  c_arch:()=>{
    const s=new T.Shape()
    s.moveTo(-.5,0);s.lineTo(-.5,1);s.lineTo(.5,1);s.lineTo(.5,0)
    s.lineTo(.25,0);s.lineTo(.25,.42);s.absarc(0,.42,.25,0,pi,false);s.lineTo(-.25,0);s.closePath()
    const g=new T.ExtrudeGeometry(s,{depth:.8,steps:1,curveSegments:5,bevelEnabled:true,bevelThickness:.08,bevelSize:.05,bevelSegments:1})
    return normalizeGeo(g,true)
  },
  // 东方之门标志性胖圆弧拱剪影（高胖圆拱门洞+圆滑肩部）
  c_gate:()=>{
    const s=new T.Shape()
    s.moveTo(-.5,0);s.lineTo(-.485,.77);s.quadraticCurveTo(-.48,1,-.22,1)
    s.lineTo(.22,1);s.quadraticCurveTo(.48,1,.485,.77)
    s.lineTo(.5,0);s.lineTo(.245,0);s.bezierCurveTo(.245,.48,.13,.77,0,.77)
    s.bezierCurveTo(-.13,.77,-.245,.48,-.245,0);s.closePath()
    const g=new T.ExtrudeGeometry(s,{depth:.76,steps:1,curveSegments:8,bevelEnabled:true,bevelThickness:.12,bevelSize:.05,bevelSegments:1})
    return normalizeGeo(g,true)
  },
  // 柔软半球穹顶（体育馆/大剧院/佛塔刹顶/公园亭顶）
  c_dome:()=>{
    const g=new T.SphereGeometry(.5,9,5,0,pi*2,0,half)
    return normalizeGeo(g,true)
  },
  // 圆润锯齿天窗屋顶（老厂文创/洁净工厂）
  c_saw:()=>{
    const s=new T.Shape()
    s.moveTo(-.5,0);s.lineTo(-.35,1);s.quadraticCurveTo(-.28,1.02,-.2,1);s.lineTo(.5,0);s.closePath()
    const g=new T.ExtrudeGeometry(s,{depth:.84,steps:1,curveSegments:2,bevelEnabled:true,bevelThickness:.07,bevelSize:.05,bevelSegments:1})
    return normalizeGeo(g,true)
  },
  // 胖圆环（摩天轮/大面碗沿/时钟边框/水景喷泉）
  c_ring:()=>new T.TorusGeometry(1,.14,6,16)
}

const UNIT_BOXES={}
function unitBox(id){
  if(!UNIT_BOXES[id]){
    const g=UNITS[id]()
    g.computeBoundingBox()
    UNIT_BOXES[id]=g.boundingBox.clone()
  }
  return UNIT_BOXES[id]
}

export function normClayDir(dir=0){
  const deg=((Math.round(dir)%360)+360)%360
  if(deg===0||deg===90||deg===180||deg===270)return deg
  if(dir===0||dir===1||dir===2||dir===3)return dir*90
  throw new RangeError('朝向仅支持 0/90/180/270 度')
}

// 44 种手捏黏土原型注册表（六大类全覆盖，对照 design/suzhou-blueprint.md）
export const CLAY_CATALOG={
  // 一、交通与市政（8）
  metro_hub:{family:'transit',label:'地铁换乘大口'},
  train_station:{family:'transit',label:'新中式火车站'},
  bus_stop:{family:'transit',label:'公交候车亭与巴士'},
  hospital:{family:'transit',label:'圆角医院主楼'},
  campus_clock:{family:'transit',label:'校园红砖钟楼与操场'},
  library:{family:'transit',label:'书卷图书馆'},
  stadium:{family:'transit',label:'椭圆体育场馆'},
  civic_post_fire:{family:'transit',label:'老邮局与消防站'},
  // 二、市民公园与生态绿地（7）
  suzhou_park:{family:'park',label:'市民大公园（池塘假山茶室）'},
  pocket_park:{family:'park',label:'口袋公园与滑梯'},
  green_mound:{family:'park',label:'连续生态绿坡湿地'},
  clay_tree:{family:'park',label:'多球胖树与垂条大柳树'},
  canal_life:{family:'park',label:'荷塘睡莲与乌篷船'},
  stone_bridge:{family:'park',label:'古石拱桥'},
  modern_bridge:{family:'park',label:'现代跨湖大桥'},
  // 三、历史古建与奇观（8）
  pagoda:{family:'heritage',label:'多层古佛塔（含微斜虎丘塔）'},
  city_gate:{family:'heritage',label:'古城门与女墙城楼'},
  suzhou_museum:{family:'heritage',label:'几何粉墙黛瓦博物馆'},
  garden_pavilion:{family:'heritage',label:'古典园林水榭花墙'},
  dao_temple:{family:'heritage',label:'玄妙观与古戏台'},
  yellow_temple:{family:'heritage',label:'黄墙古寺与钟楼'},
  shantang_arch:{family:'heritage',label:'山塘牌坊与廊棚'},
  dushu_church:{family:'heritage',label:'独墅湖水上尖顶教堂'},
  // 四、姑苏商街与烟火（7）
  noodle_shop:{family:'street',label:'大面碗老面馆'},
  striped_shop:{family:'street',label:'条纹雨篷老铺与糕点店'},
  teahouse:{family:'street',label:'评弹茶馆与临水茶楼'},
  market_hall:{family:'street',label:'双塔/横街早市市集棚'},
  cafe_bookstore:{family:'street',label:'十全街咖啡与独立书店'},
  dept_store:{family:'street',label:'胖圆老牌百货大楼'},
  cangjie_plaza:{family:'street',label:'仁恒仓街/万象天地新苏式街区'},
  // 五、现代湖滨与商圈（6）
  oriental_gate:{family:'modern',label:'东方之门与苏州中心裙房'},
  huxi_clay_tower:{family:'modern',label:'胖圆湖西黏土商办楼'},
  times_canopy:{family:'modern',label:'圆融天幕商业街'},
  eslite_steps:{family:'modern',label:'诚品大步梯书店'},
  neighborhood_center:{family:'modern',label:'园区邻里中心'},
  theater_wheel:{family:'modern',label:'贝壳大剧院与湖畔摩天轮'},
  // 六、民居、楼房、工厂与产业园（8）
  suzhou_house:{family:'living',label:'胖圆粗瓦垄苏式民居院落'},
  old_walkup:{family:'living',label:'老新村暖色阳台步梯楼'},
  modern_home:{family:'living',label:'现代圆角社区楼房'},
  old_factory:{family:'living',label:'红砖锯齿老厂文创园'},
  clean_factory:{family:'living',label:'现代拱顶洁净工厂厂房'},
  logistics_bay:{family:'living',label:'物流装卸口与园区货车'},
  biobay_park:{family:'living',label:'科创产业园弧面连廊楼'},
  park_gateway:{family:'living',label:'产业园门楼与共享草坪'}
}

export const BUILDING_KINDS=Object.keys(CLAY_CATALOG).filter(k=>!['green_mound','clay_tree','canal_life'].includes(k))
export const ORDINARY_KINDS=['ord_house','ord_shop','ord_walkup','ord_modern','ord_tower','ord_old_factory','ord_clean_factory','ord_tech_office']

export function clayCity(kit){
  const {stamp}=kit
  const matTmp=new T.Matrix4(),qTmp=new T.Quaternion(),eTmp=new T.Euler(),vPos=new T.Vector3(),vScl=new T.Vector3(),bTmp=new T.Box3()
  const pick=(arr,x,z,s=0)=>arr[Math.abs(Math.floor(x*3+z*5+s))%arr.length]

  // 局部刚体坐标系：同步追踪每栋建筑真实世界 3D Box3，确保返回 {x1,x2,z1,z2,w,d,h,dir} 与 Three.js 网格零漂移。
  function makePlot(x,z,dir=0){
    const deg=normClayDir(dir),rad=deg*pi/180,cs=Math.cos(rad),sn=Math.sin(rad)
    const box=new T.Box3()
    function put(id,col,lx,ly,lz,sx,sy,sz,rx=0,ry=0,rz=0){
      const wx=x+lx*cs+lz*sn,wz=z-lx*sn+lz*cs,wry=ry+rad
      stamp(id,UNITS[id],col,wx,ly,wz,sx,sy,sz,rx,wry,rz)
      vPos.set(wx,ly,wz);eTmp.set(rx,wry,rz,'YXZ');qTmp.setFromEuler(eTmp);vScl.set(sx,sy,sz)
      matTmp.compose(vPos,qTmp,vScl)
      bTmp.copy(unitBox(id)).applyMatrix4(matTmp)
      box.union(bTmp)
    }
    const finish=(kind)=>({
      kind,x,z,dir:deg,
      x1:box.min.x,x2:box.max.x,z1:box.min.z,z2:box.max.z,
      w:box.max.x-box.min.x,d:box.max.z-box.min.z,h:box.max.y
    })
    return {put,deg,finish}
  }

  // —— 共用手捏黏土细节组件 ——

  // 压弯苏式粗瓦垄双坡顶：内置密实屋面底壳 + 紧密叠压胖圆粗瓦垄（同色系微深浅，零漏缝、绝不露空）。
  function clayRoof(put,lx,ly,lz,w,d,h,col=p.roof,flare=.28,gableCol=null,gableType='c_gable'){
    const alt=new T.Color(col).offsetHSL(0,-.02,.055).getStyle()
    const under=new T.Color(col).offsetHSL(0,0,-.06).getStyle()
    const ribs=Math.max(5,Math.round(w/.58)),step=w/ribs,ribW=step*1.18
    const lift=u=>flare*u**4
    // 内衬曲面瓦壳彻底封底，任何俯仰角都不露空洞
    put('c_gable',under,lx,ly-.02,lz,w-.16,h*.92,d-.18)
    for(let i=0;i<=ribs;i++){
      const u=i*2/ribs-1,xx=lx+u*(w-step*.2)/2,c=i%3===0?alt:col
      for(const s of [-1,1]){
        put('c_rib',c,xx,ly+lift(u),lz+s*(d*.25),ribW,h,d/2+.08,0,s>0?0:pi,0)
      }
    }
    put('c_ridge',CLAY_COLORS.ridge,lx,ly+h-.04,lz,w+.16,.24+flare*.55,.24)
    for(const s of [-1,1])put('c_ball',CLAY_COLORS.ridge,lx+s*(w/2+.06),ly+h+flare*.62,lz,.13,.13,.13)
    if(gableCol){
      for(const s of [-1,1])put(gableType,gableCol,lx+s*(w/2-.18),ly-.04,lz,.18,h+(gableType==='c_gable'?0:.22),d-.22)
    }
  }

  // 暖光木格窗 + 窗下花箱（回归 SZ-00/suzhou-01 的温暖手捏感；平江段支持深栗壳木构）
  function warmWindow(put,lx,ly,lz,w=.72,h=.82,flower=false,ry=0,simple=false,woodCol=CLAY_COLORS.wood,glowCol=CLAY_COLORS.glow){
    const cs=Math.cos(ry),sn=Math.sin(ry)
    const off=(dx,dz)=>[lx+dx*cs+dz*sn,lz-dx*sn+dz*cs]
    put('c_box',woodCol,lx,ly,lz,w+.16,h+.16,.14,0,ry,0)
    const [gx,gz]=off(0,.05)
    put('c_box',glowCol,gx,ly,gz,w,h,.08,0,ry,0)
    if(!simple){
      const [mx,mz]=off(0,.085)
      put('c_box',woodCol,mx,ly+.04,mz,w,.05,.04,0,ry,0)
      put('c_box',woodCol,mx,ly,mz,.05,h,.045,0,ry,0)
    }
    if(flower){
      const [fx,fz]=off(0,.14)
      put('c_box','#c57846',fx,ly-h*.56,fz,w+.22,.22,.24,0,ry,0)
      for(const i of [-1,1]){
        const [bx,bz]=off(i*w*.24,.16)
        put('c_ball',i>0?'#6f9737':'#89a838',bx,ly-h*.41,bz,.15,.13,.15)
        put('c_ball',i>0?'#ff9086':'#ffd95e',bx,ly-h*.31,bz,.075,.075,.075)
      }
    }
  }

  function clayLantern(put,lx,ly,lz,s=1){
    put('c_rod',gold,lx,ly+.2*s,lz,.03*s,.26*s,.03*s)
    put('c_ball',red,lx,ly,lz,.18*s,.22*s,.18*s)
    for(const sg of [-1,1])put('c_rod',gold,lx,ly+sg*.2*s,lz,.09*s,.06*s,.09*s)
  }

  function awning(put,lx,ly,lz,w,d=.82,accent=red,stripes=7){
    for(let i=0;i<stripes;i++){
      const c=i%2?cream:accent,xx=lx+(i-(stripes-1)/2)*(w/stripes)
      put('c_box',c,xx,ly,lz,w/stripes+.02,.15,d,.28,0,0)
      put('c_box',c,xx,ly-.16,lz+d*.44,w/stripes+.01,.2,.12)
    }
  }

  function puffyTree(put,lx,ly,lz,s=1,willow=false,seed=0){
    put('c_ball','#a1bc4e',lx,ly+.06,lz,.9*s,.14*s,.8*s)
    put('c_rod','#8d532c',lx,ly+.82*s,lz,.15*s,1.58*s,.15*s)
    const hue=greens[Math.abs(Math.floor(lx*3+lz*5+seed))%greens.length]
    for(let i=0;i<5;i++){
      const a=i*1.571+seed*.35
      const xx=lx+s*(i===4?0:.52*Math.cos(a)),zz=lz+s*(i===4?0:.48*Math.sin(a))
      put('c_ball',i===4?'#aec441':hue,xx,ly+s*(i===4?2.22:1.78+(i%2)*.14),zz,s*(.62+(i%2)*.06),s*.7,s*.64)
      if(willow&&i<4){
        for(let j=0;j<2;j++){
          const t=a+j*.72
          put('c_ball',greens[(i+j)%greens.length],lx+Math.cos(t)*s*.84,ly+1.42*s,lz+Math.sin(t)*s*.84,.13*s,(.68+j*.18)*s,.13*s,0,0,.08*Math.cos(t))
        }
      }
    }
  }

  function flowerShrub(put,lx,ly,lz,s=1,seed=0){
    const h=greens[Math.abs(Math.floor(lx+lz*3+seed))%greens.length]
    for(let i=0;i<3;i++)put('c_ball',h,lx+s*(i-1)*.38,ly+s*.25,lz,s*.42,s*(i===1?.48:.34),s*.44)
    const fc=CLAY_COLORS.flower[Math.abs(Math.floor(lx*5+lz*7+seed))%CLAY_COLORS.flower.length]
    for(let i=0;i<2;i++){
      const fx=lx+s*(i?.3:-.3),fz=lz+s*(.16+i*.1),fy=ly+s*(.58+i*.06)
      put('c_ball',fc,fx,fy,fz,.11*s,.1*s,.11*s)
      put('c_ball',gold,fx,fy+.04*s,fz+.04*s,.05*s,.05*s,.05*s)
    }
  }

  // 街角五瓣花坛、木长椅与暖光街灯（全部复用现有圆润黏土批次，零新增批次）
  function flowerBed(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    const w=opts.w||2.4,d=opts.d||1.0,seed=opts.seed||0
    put('c_box','#d79668',0,.16,0,w,.3,d)
    for(let i=-1;i<=1;i++){
      put('c_ball',greens[Math.abs(i+seed)%greens.length],i*w*.28,.36,0,.42,.26,.4)
    }
    const fc=CLAY_COLORS.flower[Math.abs(Math.floor(x*3+z*5+seed))%CLAY_COLORS.flower.length]
    // 五瓣手捏小花（5 枚花瓣 + 金色花蕊）
    for(const cx of [-w*.24,w*.24]){
      put('c_ball',gold,cx,.58,0,.09,.07,.09)
      for(let k=0;k<5;k++){
        const a=k*pi*2/5
        put('c_ball',fc,cx+Math.cos(a)*.14,.55,Math.sin(a)*.14,.085,.07,.085)
      }
    }
    return finish('flower_bed')
  }

  function streetBench(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    put('c_box',CLAY_COLORS.wood,0,.36,0,1.4,.12,.44)
    put('c_box','#b97a45',0,.58,-.18,1.36,.32,.1)
    for(const s of [-1,1])put('c_box','#5f4b3c',s*.52,.18,0,.12,.34,.36)
    return finish('street_bench')
  }

  function streetLamp(x,z){
    const {put,finish}=makePlot(x,z,0)
    put('c_rod','#3c4954',0,1.25,0,.07,2.5,.07)
    put('c_ball',CLAY_COLORS.glow,0,2.56,0,.22,.22,.22)
    return finish('street_lamp')
  }

  // —— 一、交通与市政（8 种）——

  function metro_hub(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    const accent=opts.accent||'#3888b8',accent2=opts.accent2||red
    put('c_box',p.stone,0,.12,0,4.8,.24,3.8)
    put('c_box','#ead2af',0,.26,.4,3.4,.12,2.4)
    // 胖圆双色地铁出入口顶棚与玻璃门洞
    put('c_arch',accent,0,.24,-.3,3.8,2.15,2.4)
    put('c_pill',cream,0,2.38,-.2,4.3,.42,3.1)
    put('c_pill',accent2,0,2.62,-.2,3.5,.24,2.4)
    put('c_box',CLAY_COLORS.glow,0,1.05,-.3,1.8,1.2,1.8)
    // 下沉扶梯台阶与站名立牌
    for(let i=0;i<3;i++)put('c_box','#b8aa98',0,.32+i*.12,.85-i*.35,1.5,.12,.36)
    put('c_rod',ink,2.05,1.45,1.25,.08,2.4,.08)
    put('c_ball',accent2,2.05,2.72,1.25,.34,.34,.18)
    put('c_ball',cream,2.05,2.72,1.32,.18,.18,.12)
    flowerShrub(put,-1.95,.22,1.25,.7,1)
    return finish('metro_hub')
  }

  function train_station(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 新中式胖圆火车站（苏州站/园区站）
    put('c_box',p.stone,0,.18,0,11.8,.36,6.0)
    put('c_box',cream,0,1.65,-.4,10.6,2.8,4.2)
    put('c_arch','#587684',0,.34,1.2,5.6,2.7,1.4)
    put('c_box',CLAY_COLORS.glow,0,1.65,1.65,4.2,1.7,.18)
    for(const s of [-1,1]){
      put('c_pill','#d8e4df',s*3.75,1.75,.1,2.8,2.4,3.6)
      for(const k of [-.65,.65])warmWindow(put,s*3.75+k,1.65,1.88,.62,1.05,false)
    }
    clayRoof(put,0,3.05,-.2,11.4,5.4,1.45,'#3f5463',.44,cream,'c_gable')
    // 站顶钟楼圆盘与广场绿植
    put('c_pill',cream,0,4.55,.8,2.1,1.15,.9)
    put('c_ring',gold,0,4.6,1.28,.42,.42,.2)
    put('c_ball','#fff8e4',0,4.6,1.22,.38,.38,.12)
    for(const s of [-1,1])flowerShrub(put,s*4.8,.32,2.45,.85,s)
    return finish('train_station')
  }

  function bus_stop(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    const busCol=opts.color||teal
    put('c_box',p.stone,0,.08,0,4.4,.16,2.6)
    // 候车亭
    for(const s of [-1,1])put('c_rod','#546874',s*1.25,.85,-.75,.07,1.5,.07)
    put('c_pill',cream,0,1.68,-.6,3.2,.24,1.1)
    put('c_box',CLAY_COLORS.wood,0,.42,-.78,1.9,.18,.42)
    // 胖圆黏土公交巴士（带车轮）
    put('c_box',busCol,0,.64,.52,2.7,.88,1.12)
    put('c_box','#d7f0eb',0,.86,.52,2.64,.48,1.15)
    put('c_pill',cream,0,1.14,.52,2.56,.2,1.06)
    for(const s of [-1,1]){
      put('c_rod',ink,s*.82,.26,.52,.22,1.18,.22,half,0,0)
      put('c_rod',cream,s*.82,.26,.52,.11,1.21,.11,half,0,0)
    }
    return finish('bus_stop')
  }

  function hospital(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    put('c_box',p.stone,0,.16,0,7.2,.32,5.0)
    put('c_pill','#fbf6ec',0,2.2,-.3,6.4,3.8,3.6)
    put('c_pill',CLAY_COLORS.mint,0,4.18,-.3,6.6,.34,3.8)
    // 门诊入口雨篷 + 醒目胖圆红十字徽标
    put('c_pill','#92cfc2',0,1.45,1.72,2.8,.28,1.35)
    put('c_box',CLAY_COLORS.glow,0,.86,1.45,1.6,1.18,.2)
    put('c_pill',cream,0,4.78,1.05,1.65,1.15,.55)
    put('c_box',red,0,4.78,1.34,.72,.22,.14)
    put('c_box',red,0,4.78,1.34,.22,.72,.14)
    for(const fy of [1.25,2.45,3.45])for(const sx of [-2.2,-1.1,1.1,2.2]){
      if(fy<1.5&&Math.abs(sx)<1.3)continue
      put('c_box','#89c9c4',sx,fy,1.52,.66,.58,.1)
    }
    for(const s of [-1,1])flowerShrub(put,s*2.8,.28,1.95,.75,s)
    return finish('hospital')
  }

  function campus_clock(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 苏州大学红砖钟楼 + 教学侧翼 + 绿草坪
    put('c_box',p.stone,0,.16,0,8.2,.32,5.2)
    put('c_box',CLAY_COLORS.brick,0,1.75,-.5,7.4,2.9,3.2)
    put('c_box',cream,0,.82,-.5,7.55,.22,3.3)
    put('c_box',cream,0,3.15,-.5,7.55,.24,3.35)
    clayRoof(put,0,3.24,-.5,7.8,3.9,.92,'#3f4b57',.25,CLAY_COLORS.brick,'c_gable')
    // 中央红砖钟楼
    put('c_box',CLAY_COLORS.terracotta,0,3.4,.1,2.3,4.2,2.3)
    put('c_arch',cream,0,.32,1.1,1.8,1.8,.6)
    put('c_box',CLAY_COLORS.glow,0,1.05,1.15,.95,1.15,.2)
    put('c_dome','#3a4a57',0,5.48,.1,2.5,1.65,2.5)
    put('c_rod',gold,0,7.25,.1,.07,.8,.07)
    put('c_ball',gold,0,7.68,.1,.14,.14,.14)
    put('c_ring',cream,0,4.55,1.26,.44,.44,.16)
    put('c_ball','#fff8e4',0,4.55,1.22,.4,.4,.1)
    for(const sx of [-2.7,-1.7,1.7,2.7])for(const fy of [1.45,2.45])warmWindow(put,sx,fy,1.12,.56,.62,false)
    for(const s of [-1,1])puffyTree(put,s*3.4,.24,1.95,.68,false,s+2)
    return finish('campus_clock')
  }

  function library(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    put('c_box',p.stone,0,.16,0,6.6,.32,4.6)
    put('c_pill','#f9efd8',0,1.85,-.2,5.8,3.1,3.4)
    // 书卷形屋檐与暖光大阅览窗
    for(const s of [-1,1])put('c_pill','#6ba8a9',s*1.45,3.52,-.2,3.15,.46,3.85,0,0,s*.1)
    put('c_box',CLAY_COLORS.glow,0,1.72,1.52,4.2,1.85,.14)
    for(const sx of [-1.4,0,1.4])put('c_box',CLAY_COLORS.wood,sx,1.72,1.58,.12,1.92,.1)
    // 入口打开的书本造型顶棚
    for(const s of [-1,1])put('c_box',cream,s*.68,3.88,1.55,1.25,.18,.95,0,0,-s*.24)
    flowerShrub(put,-2.5,.28,1.7,.72,3);flowerShrub(put,2.5,.28,1.7,.72,4)
    return finish('library')
  }

  function stadium(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 胖圆椭圆体育场（碗体+白色马鞍顶+内绿草）
    put('c_pill',p.stone,0,.18,0,9.4,.36,7.0)
    put('c_pill','#eef5f0',0,1.45,0,8.6,2.35,6.2)
    put('c_pill',CLAY_COLORS.aqua,0,2.58,0,8.9,.42,6.5)
    put('c_pill',CLAY_COLORS.parkGrass,0,2.62,0,5.2,.32,3.4)
    for(const s of [-1,1])put('c_dome',cream,s*2.15,2.65,0,4.6,1.15,5.9)
    for(let i=-3;i<=3;i++)put('c_box','#629ca5',i*1.05,1.38,3.12,.52,1.1,.14)
    return finish('stadium')
  }

  function civic_post_fire(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    const isFire=opts.mode==='fire'
    put('c_box',p.stone,0,.15,0,4.8,.3,3.8)
    put('c_pill',isFire?'#e06253':'#f5c56c',0,1.42,-.1,4.2,2.3,3.0)
    put('c_pill',isFire?'#3d5a78':'#4f9d8c',0,2.66,-.1,4.55,.46,3.35)
    if(isFire){
      put('c_arch',cream,0,.28,1.25,2.2,1.65,.6)
      put('c_box',red,0,.74,1.58,1.18,.78,.95)
      put('c_box',cream,0,1.02,1.58,1.12,.22,.98)
      put('c_ball',gold,0,3.18,.8,.28,.28,.28)
    }else{
      put('c_box','#4d8578',0,.95,1.42,1.05,1.45,.16)
      put('c_box',cream,0,2.08,1.46,1.18,.74,.14)
      put('c_box',CLAY_COLORS.coral,0,2.08,1.52,.82,.08,.06,0,0,.35)
      put('c_box',CLAY_COLORS.coral,0,2.08,1.52,.82,.08,.06,0,0,-.35)
      // 胖圆红色邮筒
      put('c_rod',red,1.72,.68,1.35,.26,.92,.26)
      put('c_dome',red,1.72,1.14,1.35,.56,.34,.56)
    }
    flowerShrub(put,-1.7,.25,1.45,.65,5)
    return finish('civic_post_fire')
  }

  // —— 二、市民大公园与生态绿地（7 种）——

  function suzhou_park(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 大公园（苏州公园）：绿草底盘 + 池塘游船 + 太湖石假山 + 敞轩茶室 + 多球胖树花坛
    put('c_pill',CLAY_COLORS.parkGrass,0,.1,0,11.6,.2,9.2)
    put('c_pill',p.stone,0,.14,3.4,10.6,.12,1.6)
    put('c_pill',p.aqua,-.6,.18,-.6,5.8,.12,4.4)
    // 池中荷叶睡莲 + 游船
    for(const [lx,lz] of [[-2.1,-1.5],[-1.1,.4],[.8,-1.8]]){
      put('c_ball',teal,lx,.25,lz,.34,.06,.28)
      put('c_ball','#ff9386',lx,.31,lz,.1,.08,.1)
    }
    put('c_box','#b87240',-1.4,.28,-.6,.7,.2,1.35)
    // 公园茶室凉亭
    put('c_box',p.stone,3.1,.3,-1.2,2.7,.34,2.3)
    for(const sx of [-1,1])for(const sz of [-.8,1])put('c_rod',red,3.1+sx,1.25,-1.2+sz,.1,1.65,.1)
    clayRoof(put,3.1,2.08,-1.2,3.2,2.7,.88,p.jade,.36)
    put('c_ball',gold,3.1,3.12,-1.2,.16,.16,.16)
    // 太湖石假山 + 多球胖树 + 长椅花坛
    for(const [rx,rz,rs] of [[-3.6,-2.6,1.1],[-4.1,-1.6,.85],[-3.1,-1.9,.75]])put('c_ball','#afa292',rx,.55*rs,rz,.58*rs,.75*rs,.52*rs)
    for(const [tx,tz,ts,w] of [[-4.5,2.1,.88,false],[4.6,2.0,.9,false],[-4.2,-3.2,.95,true],[4.4,-3.1,.85,true]])puffyTree(put,tx,.16,tz,ts,w,tx+tz)
    for(const bx of [-1.4,1.6]){
      put('c_box',CLAY_COLORS.wood,bx,.44,3.2,1.3,.14,.42)
      put('c_box','#c48743',bx,.66,3.05,1.26,.34,.1)
    }
    flowerShrub(put,0,.18,3.4,.8,7)
    return finish('suzhou_park')
  }

  function pocket_park(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    put('c_pill',CLAY_COLORS.parkGrass,0,.1,0,4.6,.2,3.4)
    puffyTree(put,-1.35,.16,-.6,.78,false,1)
    // 彩色小滑梯 + 长椅 + 五瓣花丛
    put('c_box',CLAY_COLORS.sunYellow,1.0,.62,-.5,.65,.92,.65)
    put('c_box',CLAY_COLORS.coral,1.42,.48,.15,.46,.14,1.25,.58,0,0)
    put('c_box',CLAY_COLORS.wood,-.2,.38,.95,1.35,.14,.4)
    flowerShrub(put,-1.5,.18,1.0,.7,2);flowerShrub(put,1.6,.18,1.0,.65,3)
    return finish('pocket_park')
  }

  function green_mound(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    const w=opts.w||5.5,d=opts.d||4.6,h=opts.h||1.2
    put('c_ball',CLAY_COLORS.hillGrass,0,.1,0,w/2,h,d/2)
    puffyTree(put,-w*.18,h*.52,-d*.1,.9,false,1)
    puffyTree(put,w*.2,h*.42,d*.12,.76,false,2)
    flowerShrub(put,0,h*.6,d*.22,.7,3)
    return finish('green_mound')
  }

  function clay_tree(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    puffyTree(put,0,0,0,opts.scale||1,!!opts.willow,opts.seed||0)
    return finish('clay_tree')
  }

  function canal_life(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 胖圆纯正乌篷船（深栗壳木船身 + 墨黛弧形竹篷）+ 睡莲荷叶
    put('c_ball',PINGJIANG_PAL.woodDark,0,.04,0,.48,.26,1.45)
    put('c_box',PINGJIANG_PAL.wood,0,.2,0,.8,.18,2.1)
    put('c_box',PINGJIANG_PAL.woodLight,0,.31,0,.64,.1,1.88)
    put('c_box',PINGJIANG_PAL.roof[1],0,.48,0,.68,.48,1.42)
    for(let j=-2;j<=2;j++)put('c_pill',j%2?PINGJIANG_PAL.roof[0]:PINGJIANG_PAL.roof[1],0,.8,j*.3,.86,.24,.32)
    for(const [lx,lz] of [[-1.1,-.7],[1.15,.6]]){
      put('c_ball',teal,lx,.08,lz,.3,.05,.24)
      put('c_ball','#ff9386',lx,.14,lz,.09,.07,.09)
    }
    return finish('canal_life')
  }

  function stone_bridge(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    const w=opts.w||4.6,d=opts.d||2.3
    put('c_box',p.stone,0,.14,0,w,.34,d)
    for(const s of [-1,1]){
      const zz=s*(d/2-.12)
      put('c_box','#ce9c76',0,.4,zz,w-.2,.24,.14)
      put('c_box',cream,0,.58,zz,w-.1,.12,.16)
      for(let i=0;i<=4;i++){
        const ax=(i/4-.5)*(w-.3)
        put('c_box','#e6be93',ax,.44,zz,.18,.48,.18)
        put('c_ball',cream,ax,.74,zz,.11,.11,.11)
      }
    }
    return finish('stone_bridge')
  }

  function modern_bridge(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    const w=opts.w||6.6,d=opts.d||3.4
    put('c_box',p.road,0,.16,0,w,.32,d)
    for(const s of [-1,1]){
      put('c_box',cream,0,.48,s*(d/2-.14),w-.1,.32,.18)
      put('c_arch',cream,0,.32,s*(d/2-.14),w*.72,1.65,.22)
    }
    return finish('modern_bridge')
  }

  // —— 三、历史古建与奇观（8 种）——

  function pagoda(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    const tiers=Math.max(3,Math.min(6,opts.tiers||5)),tilt=opts.tilt||0
    put('c_pill',p.stone,0,.22,0,4.2,.44,4.2)
    let y=.44
    for(let i=0;i<tiers;i++){
      const s=1-i*.11,dx=tilt*i*.18,bw=2.7*s,bh=1.18
      put('c_pill',i%2?'#f8e6c8':CLAY_COLORS.terracotta,dx,y+bh/2,0,bw,bh,bw)
      put('c_box',CLAY_COLORS.glow,dx,y+bh*.5,bw/2+.02,.46,.58,.1)
      clayRoof(put,dx,y+bh-.04,0,bw+1.05,bw+1.05,.52,'#3c4b59',.32)
      y+=bh+.42
    }
    put('c_rod',gold,tilt*tiers*.18,y+.55,0,.09,1.2,.09)
    put('c_ball',gold,tilt*tiers*.18,y+1.18,0,.2,.2,.2)
    return finish('pagoda')
  }

  function city_gate(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 古城门楼（相门/盘门/阊门）+ 两侧女墙城垛
    put('c_arch','#ae9581',0,0,0,5.2,3.2,3.0)
    put('c_box','#dac4a3',0,3.28,0,5.4,.3,3.2)
    put('c_box',CLAY_COLORS.wood,0,4.02,0,4.0,1.25,2.0)
    for(const sx of [-1.1,0,1.1])warmWindow(put,sx,4.02,1.04,.64,.58,false)
    clayRoof(put,0,4.66,0,5.0,3.0,.82,p.roof,.42)
    put('c_box',CLAY_COLORS.brick,0,5.38,0,3.0,.76,1.65)
    clayRoof(put,0,5.78,0,3.9,2.4,.68,p.roof,.38)
    for(const s of [-1,1]){
      put('c_box','#a08973',s*3.85,1.2,0,2.5,2.4,1.1)
      for(let k=0;k<3;k++)put('c_box','#c7b299',s*(2.9+k*.85),2.6,0,.52,.44,.95)
    }
    return finish('city_gate')
  }

  function suzhou_museum(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 贝聿铭苏州博物馆：净白几何厚粉墙 + 深黛黑边三角形屋顶 + 院内镜水片石
    put('c_box','#e6decb',0,.14,0,8.2,.28,5.8)
    put('c_box',p.aqua,0,.24,1.6,4.8,.12,1.7)
    put('c_box','#fffdf6',0,1.45,-.8,6.8,2.4,2.8)
    for(const s of [-1,1])put('c_box','#fffdf6',s*2.8,1.25,1.0,1.9,2.0,2.6)
    // 标志性黑色几何坡顶与菱形老虎窗
    for(const sx of [-2.0,0,2.0]){
      put('c_gable','#2d3640',sx,2.65,-.8,2.15,1.15,2.95,0,half,0)
      put('c_gable','#fffdf6',sx,2.65,.62,1.55,.82,.16,0,half,0)
    }
    put('c_box',CLAY_COLORS.glow,0,1.3,.62,1.6,1.2,.1)
    put('c_box','#2d3640',0,2.66,-.8,7.0,.14,3.0)
    for(const rx of [-1.2,0,1.1])put('c_box','#8d8478',rx,.62,1.4,.55,.82,.32)
    return finish('suzhou_museum')
  }

  function garden_pavilion(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    put('c_pill',CLAY_COLORS.parkGrass,0,.1,0,6.2,.2,5.0)
    put('c_pill',p.aqua,0,.18,0,4.4,.12,3.2)
    put('c_box',p.stone,0,.28,0,2.4,.28,2.0)
    for(const sx of [-.85,.85])for(const sz of [-.65,.65])put('c_rod',red,sx,1.22,sz,.1,1.68,.1)
    clayRoof(put,0,2.06,0,3.1,2.65,.92,p.jade,.42)
    put('c_ball',gold,0,3.18,0,.16,.16,.16)
    // 围墙 + 漏窗
    put('c_box',p.wall,0,1.05,-2.35,6.0,1.9,.26)
    put('c_box',CLAY_COLORS.ridge,0,2.04,-2.35,6.15,.18,.38)
    for(const sx of [-1.8,1.8])put('c_ring','#8a7b6b',sx,1.12,-2.22,.34,.34,.12)
    puffyTree(put,-2.35,.18,1.65,.72,true,1)
    return finish('garden_pavilion')
  }

  function dao_temple(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 玄妙观三清殿/古戏台
    put('c_box',p.stone,0,.24,0,6.6,.48,5.0)
    put('c_box',CLAY_COLORS.terracotta,0,1.65,0,5.4,2.4,3.8)
    for(const sx of [-2.1,-.7,.7,2.1])put('c_rod',red,sx,1.65,1.95,.14,2.35,.14)
    put('c_box',gold,0,2.45,2.0,1.6,.56,.14)
    clayRoof(put,0,2.86,0,6.4,4.7,.96,'#3c4957',.44,CLAY_COLORS.terracotta,'c_gable')
    clayRoof(put,0,3.72,0,4.6,3.3,.78,'#34404d',.38)
    return finish('dao_temple')
  }

  function yellow_temple(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 寒山寺/西园寺：明黄寺墙 + 大雄宝殿 + 小钟亭
    put('c_box',p.stone,0,.16,0,6.8,.32,5.2)
    put('c_box',CLAY_COLORS.templeYellow,0,1.45,-.5,5.0,2.3,3.2)
    put('c_arch',red,0,.32,1.9,2.4,1.85,.7)
    for(const s of [-1,1])put('c_box',CLAY_COLORS.templeYellow,s*2.2,1.0,1.9,2.1,1.7,.34)
    clayRoof(put,0,2.62,-.5,5.8,3.9,.95,'#3d4854',.42,CLAY_COLORS.templeYellow,'c_gable')
    // 钟亭 + 祈福树
    put('c_rod',red,2.55,1.15,.9,.1,1.7,.1)
    put('c_ball',gold,2.55,1.45,.9,.32,.4,.32)
    puffyTree(put,-2.55,.22,1.1,.75,false,8)
    return finish('yellow_temple')
  }

  function shantang_arch(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    const pj=opts.style==='pingjiang'
    if(pj){
      // 平江路北口青石黛瓦牌坊：青石四柱（支持跨街留空不阻通行）+ 墨底金字匾额 + 墨黛飞檐 + 朱红灯笼
      const pillars=opts.openBase?[-1.85,-1.52,1.52,1.85]:[-1.7,-.7,.7,1.7]
      if(!opts.openBase)put('c_box',PINGJIANG_PAL.stone,0,.12,0,4.6,.24,2.2)
      for(const sx of pillars){
        put('c_box',PINGJIANG_PAL.stoneDark,sx,.26,0,.34,.52,.38)
        put('c_rod',PINGJIANG_PAL.stoneLight,sx,1.68,0,.16,2.95,.16)
      }
      put('c_box',PINGJIANG_PAL.stone,0,2.78,0,4.2,.5,.42)
      put('c_box',PINGJIANG_PAL.plaqueInk,0,2.78,.23,1.45,.4,.08)
      put('c_box',PINGJIANG_PAL.gold,0,2.78,.27,1.15,.16,.05)
      clayRoof(put,0,3.04,0,4.7,1.35,.58,PINGJIANG_PAL.roof[0],.36)
      for(const sx of [-1.45,1.45])clayLantern(put,sx,2.15,.34,.9)
      return finish('shantang_arch')
    }
    // 七里山塘古石牌坊 + 红灯笼水阁
    put('c_box',p.stone,0,.12,0,4.6,.24,2.2)
    for(const sx of [-1.7,-.7,.7,1.7])put('c_rod','#e2cda8',sx,1.62,0,.18,3.0,.18)
    put('c_box','#ebd6b4',0,2.78,0,3.9,.54,.44)
    put('c_box',gold,0,2.78,.24,1.2,.36,.1)
    clayRoof(put,0,3.05,0,4.5,1.35,.58,p.roof,.36)
    for(const sx of [-1.5,1.5])clayLantern(put,sx,2.15,.36,.95)
    return finish('shantang_arch')
  }

  function dushu_church(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 独墅湖水上教堂：胖圆奶油哥特尖顶 + 水面高十字架
    put('c_box',p.stone,0,.2,0,5.2,.4,6.4)
    put('c_box','#fff6e2',0,1.95,-.5,4.2,3.1,4.6)
    put('c_gable','#a84d42',0,3.5,-.5,4.6,1.65,4.8,0,half,0)
    // 尖塔钟楼
    put('c_box','#fff6e2',0,4.2,1.3,1.8,4.6,1.8)
    put('c_dome','#a84d42',0,6.5,1.3,2.0,2.4,2.0)
    put('c_arch',CLAY_COLORS.glow,0,.4,2.1,1.6,2.1,.45)
    // 水上标志大十字架
    put('c_box',cream,2.1,2.2,2.4,.22,3.6,.22)
    put('c_box',cream,2.1,3.15,2.4,1.4,.22,.22)
    return finish('dushu_church')
  }

  // —— 四、姑苏商街与烟火（7 种）——

  function noodle_shop(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    const w=4.0,d=3.1,h=2.75
    put('c_box',p.stone,0,.18,0,w+.24,.36,d+.2)
    put('c_box','#ffdf9a',0,h/2+.16,0,w,h,d)
    put('c_box',cream,0,h+.08,0,w+.22,.22,d+.24)
    put('c_box',CLAY_COLORS.wood,0,1.02,d/2+.02,1.15,1.68,.16)
    put('c_box',CLAY_COLORS.glow,0,1.3,d/2+.08,.85,.82,.1)
    for(const s of [-1,1])warmWindow(put,s*1.32,1.26,d/2+.02,.8,.88,true)
    awning(put,0,2.18,d/2+.42,w-.2,.84,red,9)
    clayRoof(put,0,h+.2,0,w+.42,d+.56,.88,'#35535c',.34,'#ffdf9a','c_gable')
    // 屋顶招牌：热气腾腾的巨型红面碗 + 筷子 + 奶油热气球！
    put('c_ball',red,0,h+.62,d/2+.18,.78,.48,.58)
    put('c_ring',cream,0,h+.86,d/2+.18,.64,.64,.42,half,0,0)
    put('c_ball',gold,0,h+.88,d/2+.18,.58,.14,.46)
    for(const a of [-.18,.18])put('c_rod',CLAY_COLORS.wood,.4+a*.5,h+1.26,d/2+.22,.055,1.15,.055,-.5+a,0,0)
    put('c_ball',cream,-.18,h+1.44,d/2+.18,.16,.16,.16)
    put('c_ball',cream,.05,h+1.66,d/2+.18,.2,.2,.2)
    return finish('noodle_shop')
  }

  function striped_shop(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    const accent=opts.accent||pick([teal,gold,red,CLAY_COLORS.coral],x,z,2)
    const w=opts.w||3.6,d=opts.d||2.9,h=opts.h||2.6
    const paint=opts.paint||pick(CLAY_COLORS.wall,x,z,1)
    put('c_box',p.stone,0,.18,0,w+.2,.36,d+.2)
    put('c_box',paint,0,h/2+.16,0,w,h,d)
    put('c_box',CLAY_COLORS.wood,0,.98,d/2+.02,1.02,1.62,.16)
    put('c_box',CLAY_COLORS.glow,0,1.25,d/2+.08,.76,.74,.1)
    for(const s of [-1,1]){
      warmWindow(put,s*w*.33,1.24,d/2+.02,.68,.84,true)
      warmWindow(put,s*w*.28,1.26,-d/2-.02,.6,.7,false,pi,true)
    }
    awning(put,0,2.08,d/2+.4,w-.16,.8,accent,7)
    // 竖招与暖灯笼
    put('c_box',accent,w*.45,2.45,d/2+.3,.28,.95,.14)
    put('c_box',cream,w*.45,2.45,d/2+.35,.14,.72,.08)
    clayRoof(put,0,h+.18,0,w+.4,d+.54,.84,pick(CLAY_COLORS.roof,x,z,3),.32,paint,'c_matou')
    return finish('striped_shop')
  }

  function teahouse(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    const pj=opts.style==='pingjiang'
    const w=4.0,d=3.3,h=3.15
    const wallCol=pj?PINGJIANG_PAL.wall[0]:'#fff0d2'
    const woodCol=pj?PINGJIANG_PAL.wood:CLAY_COLORS.wood
    const railCol=pj?PINGJIANG_PAL.woodDark:'#7a432b'
    const roofCol=pj?PINGJIANG_PAL.roof[0]:'#364856'
    const stepCol=pj?PINGJIANG_PAL.stone:p.stone
    put('c_box',pj?PINGJIANG_PAL.stoneDark:'#b09f8d',0,.06,0,w+.28,.64,d+.24)
    put('c_box',wallCol,0,h/2+.22,0,w,h,d)
    // 二层探水木廊 + 双层暖窗 + 双红灯笼
    put('c_box',woodCol,0,1.68,d/2+.32,w*.88,.14,.68)
    put('c_box',railCol,0,1.98,d/2+.62,w*.88,.44,.1)
    for(const s of [-1,1]){
      warmWindow(put,s*1.15,1.05,d/2+.02,.76,.82,false,0,false,railCol,pj?PINGJIANG_PAL.glow:CLAY_COLORS.glow)
      warmWindow(put,s*1.15,2.38,d/2+.02,.76,.72,false,0,false,railCol,pj?PINGJIANG_PAL.glow:CLAY_COLORS.glow)
      clayLantern(put,s*1.52,2.55,d/2+.55,1.0)
    }
    // 河埠头三级石阶
    for(let i=0;i<3;i++)put('c_box',stepCol,1.1,-.14+i*.12,d/2+.55-i*.18,1.3,.16,.34)
    clayRoof(put,0,h+.24,0,w+.48,d+.62,.92,roofCol,.38,wallCol,'c_guanyin')
    return finish('teahouse')
  }

  function market_hall(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 双塔市集/葑门横街早市：暖橘大坡顶集市厅 + 彩色伞摊位
    put('c_box',p.stone,0,.16,0,7.2,.32,5.0)
    put('c_box','#fff0d4',0,1.55,-.4,6.2,2.5,3.4)
    clayRoof(put,0,2.82,-.4,6.8,4.1,1.05,CLAY_COLORS.terracotta,.3,'#fff0d4','c_gable')
    put('c_arch',CLAY_COLORS.coral,0,.32,1.25,2.8,1.9,.5)
    put('c_box',CLAY_COLORS.glow,0,1.15,1.32,2.0,1.3,.15)
    // 门前 3 座热闹彩色菜摊/小吃摊
    for(const [sx,col] of [[-2.3,CLAY_COLORS.coral],[0,CLAY_COLORS.sunYellow],[2.3,teal]]){
      put('c_box','#c7834c',sx,.52,2.05,1.4,.52,.82)
      put('c_pill',col,sx,1.46,2.05,1.65,.28,1.1)
      put('c_ball',CLAY_COLORS.parkGrass,sx-.3,.84,2.05,.2,.16,.2)
      put('c_ball',CLAY_COLORS.coral,sx+.26,.84,2.05,.18,.16,.18)
    }
    return finish('market_hall')
  }

  function cafe_bookstore(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    const isBook=opts.mode==='book'
    if(opts.style==='pingjiang'){
      // 平江风貌手作/书茶铺：纯粉墙黛瓦 + 深栗壳木格明档 + 墨黛木檐 + 墨底金字竖招（零条纹棚、零彩色伞）
      put('c_box',PINGJIANG_PAL.stone,0,.15,0,4.2,.3,3.6)
      put('c_box',PINGJIANG_PAL.wall[isBook?2:1],0,1.45,-.2,3.7,2.4,2.8)
      clayRoof(put,0,2.68,-.2,4.1,3.3,.78,PINGJIANG_PAL.roof[isBook?2:0],.3,PINGJIANG_PAL.wall[isBook?2:1],'c_matou')
      put('c_box',PINGJIANG_PAL.woodDark,0,1.18,1.2,2.75,1.46,.16)
      put('c_box',PINGJIANG_PAL.glow,0,1.18,1.25,2.45,1.22,.1)
      for(const sx of [-.65,.65])put('c_box',PINGJIANG_PAL.wood,sx,1.18,1.31,.09,1.34,.06)
      // 深黛瓦出挑雨檐 + 深栗壳檐梁（替代条纹棚）
      put('c_box',PINGJIANG_PAL.roof[1],0,2.04,1.52,3.6,.15,.76,.26,0,0)
      put('c_box',PINGJIANG_PAL.woodDark,0,1.9,1.84,3.56,.12,.12)
      // 墨底金字竖匾 + 朱红灯笼
      put('c_box',PINGJIANG_PAL.plaqueInk,1.62,2.38,1.46,.26,.92,.12)
      put('c_box',PINGJIANG_PAL.gold,1.62,2.38,1.52,.12,.68,.06)
      clayLantern(put,-1.35,1.82,1.72,.82)
      flowerShrub(put,1.35,.22,1.65,.6,6)
      return finish('cafe_bookstore')
    }
    put('c_box',p.stone,0,.15,0,4.2,.3,3.6)
    put('c_box',isBook?'#f5e4c8':'#ffeed7',0,1.45,-.2,3.7,2.4,2.8)
    clayRoof(put,0,2.68,-.2,4.1,3.3,.78,isBook?'#425b63':'#4d5c68',.28,'#ffeed7','c_gable')
    put('c_box',CLAY_COLORS.glow,0,1.18,1.22,2.5,1.32,.14)
    awning(put,0,2.02,1.55,3.5,.76,isBook?teal:CLAY_COLORS.coral,7)
    // 门前遮阳伞与咖啡桌 或 屋顶小书本招牌
    if(!isBook){
      put('c_rod',CLAY_COLORS.wood,-1.2,.68,1.88,.06,1.15,.06)
      put('c_dome',CLAY_COLORS.sunYellow,-1.2,1.22,1.88,1.2,.44,1.2)
      put('c_box',cream,-1.2,.48,1.88,.56,.12,.56)
    }else{
      for(const s of [-1,1])put('c_box',cream,s*.46,3.45,.8,.85,.14,.62,0,0,-s*.26)
    }
    flowerShrub(put,1.4,.22,1.65,.62,6)
    return finish('cafe_bookstore')
  }

  function dept_store(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 石路天虹 / 人民商场 / 泰华胖圆百货大楼
    const col=opts.color||CLAY_COLORS.apricot,accent=opts.accent||CLAY_COLORS.coral
    put('c_box',p.stone,0,.18,0,6.6,.36,5.2)
    put('c_pill',col,0,2.55,0,5.8,4.4,4.2)
    for(const fy of [1.5,2.7,3.9])put('c_pill',cream,0,fy,0,6.05,.22,4.45)
    for(const sx of [-1.8,-.6,.6,1.8])for(const fy of [2.1,3.3])put('c_box',CLAY_COLORS.glow,sx,fy,2.14,.78,.68,.12)
    put('c_arch',accent,0,.36,1.95,2.6,1.8,.65)
    put('c_box',CLAY_COLORS.glow,0,1.02,2.15,1.8,1.15,.15)
    put('c_pill',accent,0,5.08,.9,3.2,.72,.68)
    for(const sx of [-1.8,0,1.8])put('c_ball','#8ba344',sx,4.95,-.9,.52,.36,.52)
    return finish('dept_store')
  }

  function cangjie_plaza(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 仁恒仓街 / 万象天地：新苏式青砖坡顶开放街区 + 标志性下沉绿色草坪广场
    put('c_box',p.stone,0,.14,0,8.6,.28,6.2)
    put('c_pill',CLAY_COLORS.parkGrass,0,.22,1.15,4.2,.14,2.8)
    for(const s of [-1,1]){
      put('c_box','#f6ebd6',s*2.95,1.45,-.8,2.5,2.4,3.8)
      put('c_box','#d7f0eb',s*2.95,1.25,1.14,1.8,1.4,.12)
      clayRoof(put,s*2.95,2.66,-.8,2.95,4.2,.78,'#42515f',.3,'#f6ebd6','c_gable')
    }
    // 北侧新苏式玻璃盒旗舰店 + 户外咖啡伞
    put('c_pill','#d9f0ea',0,1.25,-1.7,3.4,1.9,2.1)
    put('c_pill','#3d4c59',0,2.32,-1.7,3.8,.28,2.5)
    for(const sx of [-.9,.9]){
      put('c_rod',CLAY_COLORS.wood,sx,.7,1.2,.05,1.05,.05)
      put('c_dome',cream,sx,1.22,1.2,1.0,.36,1.0)
    }
    puffyTree(put,-3.5,.2,2.1,.72,false,3);puffyTree(put,3.5,.2,2.1,.72,false,4)
    return finish('cangjie_plaza')
  }

  // —— 五、现代湖滨与园区商圈（6 种，全面回归 suzhou-01 右侧胖圆暖亮风！）——

  function oriental_gate(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 标志性弧拱胖圆东方之门（高胖圆拱门洞+暖白窗带）+ 苏州中心双侧流线裙房与屋顶绿植
    put('c_pill','#f8deac',0,.26,0,11.6,.52,5.6)
    put('c_gate','#46a8aa',0,.48,0,6.8,11.8,3.2)
    for(const s of [-1,1]){
      put('c_pill',cream,s*2.42,.78,0,2.25,.56,3.42)
      for(let f=1;f<=7;f++)put('c_box','#a2e0d4',s*2.4,1.1+f*1.12,1.62,1.35,.12,.08)
      for(let f=1;f<=7;f++)put('c_box','#a2e0d4',s*2.4,1.1+f*1.12,-1.62,1.35,.12,.08)
      // 苏州中心两侧胖圆商业裙房 + 屋顶草坪
      put('c_pill','#eef5ec',s*4.8,1.35,.2,2.6,2.1,3.9)
      put('c_pill',CLAY_COLORS.mint,s*4.8,2.48,.2,2.45,.24,3.7)
      put('c_ball','#8ba344',s*4.8,2.78,.2,.55,.32,.55)
    }
    put('c_box','#a2e0d4',0,10.2,1.62,4.4,.14,.08)
    put('c_box','#a2e0d4',0,11.1,1.62,4.0,.14,.08)
    put('c_pill',cream,0,12.22,0,4.6,.34,3.15)
    return finish('oriental_gate')
  }

  function huxi_clay_tower(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 致敬 suzhou-01 右侧与原 tower()：胖润圆角分层黏土楼 + 奶油腰线 + 屋顶绿植，拒绝冷灰瘦长方盒
    const w=opts.w||3.8,d=opts.d||3.4,n=Math.max(3,Math.min(8,opts.floors||5))
    const tint=opts.tint||pick(CLAY_COLORS.modern,x,z,4)
    put('c_pill',cream,0,.44,0,w+.32,.78,d+.32)
    for(let i=0;i<n;i++){
      const y=.78+i*.82
      put('c_pill',tint,0,y+.34,0,w,.72,d)
      put('c_pill','#fff1cc',0,y+.74,0,w+.12,.16,d+.12)
    }
    const topY=.86+n*.82
    put('c_pill',cream,0,topY,0,w+.06,.24,d+.06)
    put('c_pill','#9ab79e',0,topY+.16,0,w-.6,.16,d-.6)
    for(const sx of [-w*.24,0,w*.24])put('c_ball','#8ba344',sx,topY+.34,0,.42,.28,.42)
    return finish('huxi_clay_tower')
  }

  function times_canopy(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 圆融时代广场：两排胖圆商业楼 + 中央彩色弧形发光天幕！
    put('c_box',p.stone,0,.14,0,8.2,.28,5.4)
    for(const s of [-1,1]){
      put('c_pill','#f7ebd2',0,1.45,s*1.85,7.4,2.35,1.5)
      put('c_pill',CLAY_COLORS.mint,0,2.7,s*1.85,7.6,.26,1.65)
      for(let i=-2;i<=2;i++)put('c_box',CLAY_COLORS.glow,i*1.35,1.25,s*1.08,.85,1.05,.12)
    }
    const rainbow=[CLAY_COLORS.coral,CLAY_COLORS.sunYellow,CLAY_COLORS.mint,CLAY_COLORS.sky]
    for(let i=0;i<4;i++)put('c_pill',rainbow[i],(i-1.5)*1.75,3.25,0,1.72,.26,2.85)
    return finish('times_canopy')
  }

  function eslite_steps(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 诚品生活苏州：层叠退台大阶梯书店
    put('c_box',p.stone,0,.16,0,6.6,.32,5.8)
    for(let i=0;i<4;i++){
      const w=6.0-i*.55,d=4.6-i*.72,y=.8+i*.95
      put('c_pill',i%2?'#f7edd6':'#ebe0c9',0,y,-.4-i*.34,w,.96,d)
      put('c_box',CLAY_COLORS.glow,0,y+.05,-.4-i*.34+d/2+.04,w*.72,.52,.1)
    }
    // 标志性宽大迎客步梯
    for(let i=0;i<5;i++)put('c_box','#e6c59c',0,.28+i*.22,2.25-i*.38,2.8,.22,.44)
    put('c_ball','#8ba344',-2.2,4.55,-1.4,.48,.34,.48)
    put('c_ball','#8ba344',2.2,4.55,-1.4,.48,.34,.48)
    return finish('eslite_steps')
  }

  function neighborhood_center(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 苏州园区邻里中心：U 形暖色胖圆社区综合楼 + 中庭小广场
    put('c_box',p.stone,0,.15,0,6.4,.3,4.8)
    put('c_pill','#f8e2be',0,1.5,-1.1,5.6,2.4,2.1)
    for(const s of [-1,1])put('c_pill','#f8e2be',s*2.05,1.2,.8,1.5,1.9,2.2)
    put('c_pill',CLAY_COLORS.coral,0,2.8,-1.1,5.8,.32,2.3)
    awning(put,0,1.72,.28,3.6,.72,teal,7)
    put('c_pill',CLAY_COLORS.parkGrass,0,.22,1.15,2.4,.14,1.6)
    flowerShrub(put,0,.32,1.15,.72,2)
    return finish('neighborhood_center')
  }

  function theater_wheel(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    const isWheel=opts.mode==='wheel'
    if(isWheel){
      // 胖圆粉彩金鸡湖摩天轮！
      put('c_pill',p.stone,0,.22,0,4.8,.44,3.4)
      for(const s of [-1,1])put('c_rod',cream,s*.95,2.7,0,.2,5.2,.2,0,0,s*.24)
      put('c_ring','#fff4dc',0,4.85,0,2.75,2.75,1.15)
      put('c_ring',CLAY_COLORS.aqua,0,4.85,0,1.75,1.75,.8)
      const cols=[CLAY_COLORS.coral,CLAY_COLORS.sunYellow,CLAY_COLORS.mint,CLAY_COLORS.sky]
      for(let i=0;i<8;i++){
        const a=i*pi/4
        put('c_ball',cols[i%4],Math.cos(a)*2.75,4.85+Math.sin(a)*2.75,0,.36,.42,.36)
      }
      return finish('theater_wheel')
    }
    // 苏州文化艺术中心（珍珠白胖圆大剧院）
    put('c_pill',p.stone,0,.18,0,8.2,.36,5.8)
    put('c_dome','#f9f2e4',0,.34,0,7.4,3.4,5.0)
    for(const s of [-1,1])put('c_dome',CLAY_COLORS.mint,s*2.1,.34,.4,3.8,2.2,3.6)
    put('c_box',CLAY_COLORS.glow,0,1.1,2.3,3.2,1.1,.25)
    return finish('theater_wheel')
  }

  // —— 六、民居、楼房、工厂与产业园（8 种）——

  function suzhou_house(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 胖圆粗瓦垄苏式民居院落（保留 SZ-00/suzhou-01 最受欢迎的胖圆亲切比例）
    const w=opts.w||3.9,d=opts.d||3.0,h=opts.h||2.45
    const paint=opts.paint||pick(CLAY_COLORS.wall,x,z,0)
    const gType=opts.gable==='matou'?'c_matou':'c_guanyin'
    put('c_box',p.stone,0,.18,0,w+.22,.36,d+.2)
    put('c_box',paint,0,h/2+.16,0,w,h,d)
    put('c_box',cream,0,h+.08,0,w+.24,.22,d+.26)
    put('c_box',ink,0,1.0,d/2+.02,.96,1.65,.14)
    put('c_box',CLAY_COLORS.wood,0,.98,d/2+.07,.78,1.5,.12)
    put('c_ball',gold,.22,.96,d/2+.15,.065,.065,.065)
    put('c_box','#dcae7f',0,.14,d/2+.22,1.3,.22,.44)
    for(const s of [-1,1]){
      warmWindow(put,s*w*.33,1.22,d/2+.02,.68,.84,true)
      warmWindow(put,s*w*.28,1.3,-d/2-.02,.62,.72,false,pi,true)
      clayLantern(put,s*.72,1.88,d/2+.22,.95)
    }
    clayRoof(put,0,h+.2,0,w+.44,d+.58,.86,pick(CLAY_COLORS.roof,x,z,2),.34,paint,gType)
    return finish('suzhou_house')
  }

  function old_walkup(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 彩香/三元/东环老新村步梯楼：暖杏/米黄胖圆 4 层手捏楼 + 阳台彩色遮阳篷 + 屋顶太阳能
    const w=opts.w||5.4,d=opts.d||3.2,floors=Math.max(3,Math.min(5,opts.floors||4))
    const col=opts.paint||pick(CLAY_COLORS.walkup,x,z,5),h=floors*1.12
    put('c_box','#c7b8a4',0,.18,0,w+.2,.36,d+.2)
    put('c_pill',col,0,.32+h/2,0,w,h,d)
    // 中间楼梯间竖窗 + 胖圆雨篷
    put('c_box','#6f8b92',0,.45+h/2,d/2+.02,.76,h-.32,.12)
    put('c_pill',cream,0,1.32,d/2+.36,1.4,.18,.68)
    for(let f=0;f<floors;f++){
      const fy=.78+f*1.12
      for(const s of [-1,1]){
        // 外挑暖色小阳台与花盆
        put('c_box','#f6ead6',s*w*.3,fy-.18,d/2+.26,1.45,.52,.48)
        put('c_box',CLAY_COLORS.glow,s*w*.3,fy+.16,d/2+.04,1.05,.52,.08)
        if(f===floors-1)awning(put,s*w*.3,fy+.5,d/2+.4,1.4,.52,s>0?teal:CLAY_COLORS.coral,3)
      }
    }
    clayRoof(put,0,.32+h,0,w+.36,d+.48,.74,'#b8634a',.22,col,'c_gable')
    // 屋顶可爱迷你太阳能热水器
    put('c_rod',cream,-1.2,.96+h,.1,.16,.85,.16,0,0,half)
    return finish('old_walkup')
  }

  function modern_home(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 现代圆角社区楼房（奶油米白+柔和浅蓝/绿阳台+屋顶花坛）
    const w=opts.w||4.8,d=opts.d||3.2,floors=Math.max(5,Math.min(8,opts.floors||6))
    const h=floors*.96
    put('c_pill',cream,0,.22,0,w+.3,.44,d+.3)
    put('c_pill','#f8ecd4',0,.4+h/2,0,w,h,d)
    for(let f=0;f<floors;f++){
      const fy=.82+f*.96
      put('c_pill','#e6d5ba',0,fy-.32,0,w+.12,.14,d+.12)
      for(const sx of [-1.45,0,1.45])put('c_box',sx===0?CLAY_COLORS.glow:'#8bc8c2',sx,fy,d/2+.06,.92,.54,.14)
    }
    put('c_pill','#92cfc2',0,.44+h,0,w+.14,.28,d+.14)
    for(const sx of [-1.2,1.2])put('c_ball','#8ba344',sx,.74+h,0,.48,.32,.48)
    return finish('modern_home')
  }

  function old_factory(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 姑苏老厂改造文创园：温暖红砖圆角墙 + 3 连锯齿天窗屋顶 + 胖圆小烟囱！
    put('c_box',p.stone,0,.16,0,7.2,.32,4.8)
    put('c_box',CLAY_COLORS.brick,0,1.45,-.2,6.4,2.3,3.6)
    for(let i=-1;i<=1;i++){
      put('c_saw','#596c79',i*2.05,2.58,-.2,2.08,1.12,3.75)
      put('c_arch',CLAY_COLORS.glow,i*2.0,.42,1.62,1.25,1.55,.16)
      put('c_arch',CLAY_COLORS.glow,i*2.0,.42,-2.02,1.15,1.35,.14)
    }
    // 可爱红砖小烟囱带白环
    put('c_rod',CLAY_COLORS.terracotta,2.65,3.2,-1.3,.36,4.2,.36)
    put('c_rod',cream,2.65,4.6,-1.3,.4,.36,.4)
    // 门前文创露天咖啡伞
    put('c_rod',CLAY_COLORS.wood,-1.8,.68,2.0,.06,1.05,.06)
    put('c_dome',CLAY_COLORS.sunYellow,-1.8,1.2,2.0,1.15,.4,1.15)
    flowerShrub(put,1.9,.22,2.0,.72,4)
    return finish('old_factory')
  }

  function clean_factory(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 园区/高新现代洁净厂房：暖白+湖蓝圆角拱顶/锯齿车间 + 太阳能板 + 清晰色带
    put('c_box',p.stone,0,.16,0,7.8,.32,5.0)
    put('c_pill','#f5f1e6',0,1.55,-.2,7.0,2.55,3.9)
    put('c_pill',CLAY_COLORS.sky,0,2.25,-.2,7.14,.42,4.02)
    for(let i=-1;i<=1;i++){
      put('c_dome','#e4efe9',i*2.15,2.78,-.2,2.25,.85,3.7)
      put('c_box','#5486a8',i*2.15,3.25,-.2,1.1,.12,1.8,.2,0,0)
    }
    for(const sx of [-2.2,0,2.2])put('c_box','#8bc8c2',sx,1.42,1.8,.95,.82,.12)
    // 胖圆厂区环保水塔
    put('c_rod','#c8d6d2',-3.0,1.35,1.6,.22,1.6,.22)
    put('c_ball',CLAY_COLORS.mint,-3.0,2.35,1.6,.58,.44,.58)
    return finish('clean_factory')
  }

  function logistics_bay(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 现代物流装卸台 + 胖圆黏土小货车
    put('c_box',p.stone,0,.16,0,6.0,.32,4.6)
    put('c_pill','#eef3ef',0,1.45,-.6,5.2,2.3,2.8)
    put('c_pill',CLAY_COLORS.sunYellow,0,2.64,-.6,5.4,.28,3.0)
    for(const sx of [-1.4,0,1.4])put('c_box','#6f8f9e',sx,1.02,.82,1.05,1.45,.14)
    // 胖圆小货车
    put('c_box',cream,-1.1,.78,1.55,1.6,.92,.98)
    put('c_box',CLAY_COLORS.sky,.05,.66,1.55,.78,.72,.94)
    for(const wx of [-1.5,-.4,.15])put('c_rod',ink,wx,.24,1.55,.2,1.02,.2,half,0,0)
    return finish('logistics_bay')
  }

  function biobay_park(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 独墅湖 BioBAY / 高新软件园：双栋胖圆弧面研发楼 + 空中圆润连廊 + 共享屋顶绿地
    put('c_box',p.stone,0,.15,0,8.4,.3,5.0)
    for(const s of [-1,1]){
      put('c_pill','#fbf7ed',s*2.45,2.05,-.2,3.1,3.6,3.4)
      put('c_pill',s>0?CLAY_COLORS.mint:CLAY_COLORS.aqua,s*2.45,3.92,-.2,3.2,.3,3.5)
      for(const fy of [1.2,2.2,3.15])put('c_box','#8ed2ca',s*2.45,fy,1.54,2.1,.52,.12)
      put('c_ball','#8ba344',s*2.45,4.28,-.2,.56,.34,.56)
    }
    // 标志性空中玻璃连廊
    put('c_pill','#c8ece6',0,2.55,-.2,2.4,.95,1.45)
    put('c_pill',cream,0,3.08,-.2,2.5,.2,1.55)
    put('c_pill',CLAY_COLORS.parkGrass,0,.24,1.65,3.4,.14,1.4)
    flowerShrub(put,0,.34,1.65,.7,9)
    return finish('biobay_park')
  }

  function park_gateway(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    // 科创产业园彩色门楼 + 共享绿草广场
    put('c_pill',CLAY_COLORS.parkGrass,0,.12,0,6.2,.24,3.8)
    put('c_arch',CLAY_COLORS.aqua,0,.22,-.3,4.6,2.85,.95)
    put('c_pill',CLAY_COLORS.sunYellow,0,3.12,-.3,5.0,.38,1.15)
    put('c_ball',CLAY_COLORS.coral,-2.15,3.42,-.3,.34,.34,.34)
    puffyTree(put,-2.25,.18,1.0,.68,false,4);puffyTree(put,2.25,.18,1.0,.68,false,5)
    return finish('park_gateway')
  }

  // —— 七、轻量化胖润普通城市基底建筑（8 类，与 44 精雕地标共用同一圆润手捏黏土几何库，专用于成片街区/小区/厂区/商办）——

  function ord_house(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    const pj=opts.style==='pingjiang'
    const w=opts.w||3.8,d=opts.d||3.0,h=opts.h||2.4
    const paint=opts.paint||pick(pj?PINGJIANG_PAL.wall:CLAY_COLORS.wall,x,z,0)
    const roof=opts.roof||pick(pj?PINGJIANG_PAL.roof:CLAY_COLORS.roof,x,z,2)
    const woodCol=pj?PINGJIANG_PAL.woodDark:CLAY_COLORS.wood
    const glowCol=pj?PINGJIANG_PAL.glow:CLAY_COLORS.glow
    const gType=opts.gable==='matou'?'c_matou':'c_guanyin'
    put('c_box',pj?PINGJIANG_PAL.stone:p.stone,0,.16,0,w+.2,.32,d+.2)
    put('c_box',paint,0,h/2+.16,0,w,h,d)
    put('c_box',pj?PINGJIANG_PAL.wall[0]:cream,0,h+.08,0,w+.2,.18,d+.22)
    put('c_box',woodCol,0,.95,d/2+.04,.82,1.5,.14)
    for(const s of [-1,1]){
      put('c_box',woodCol,s*w*.32,1.2,d/2+.03,.76,.86,.1)
      put('c_box',glowCol,s*w*.32,1.2,d/2+.08,.6,.7,.08)
    }
    put('c_ball',pj?PINGJIANG_PAL.red:red,w*.18,1.82,d/2+.22,.16,.2,.16)
    // 屋顶内收于左右山墙内侧，胖圆屋脊稳坐顶缘，彻底杜绝黑三角穿出白马头墙/顶脊
    put('c_gable',roof,0,h+.16,0,w+.02,.86,d+.54)
    put('c_ridge',pj?PINGJIANG_PAL.ridge:CLAY_COLORS.ridge,0,h+.95,0,w+.32,.30,.28)
    for(const s of [-1,1])put(gType,paint,s*(w/2+.04),h+.14,0,.28,1.08,d+.22)
    return finish('ord_house')
  }

  function ord_shop(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    const pj=opts.style==='pingjiang'
    const w=opts.w||3.7,d=opts.d||2.9,h=opts.h||2.55
    const paint=opts.paint||pick(pj?PINGJIANG_PAL.wall:CLAY_COLORS.wall,x,z,1)
    if(pj){
      // 平江明档铺面：纯粉墙黛瓦 + 深栗壳木格门面 + 连续墨黛雨檐 + 墨底金字竖匾 + 朱红灯笼（零条纹棚）
      const roof=opts.roof||pick(PINGJIANG_PAL.roof,x,z,4)
      put('c_box',PINGJIANG_PAL.stone,0,.16,0,w+.2,.32,d+.2)
      put('c_box',paint,0,h/2+.16,0,w,h,d)
      put('c_box',PINGJIANG_PAL.woodDark,0,1.02,d/2+.03,w*.76,1.38,.12)
      put('c_box',PINGJIANG_PAL.glow,0,1.08,d/2+.08,w*.64,1.12,.08)
      put('c_box',PINGJIANG_PAL.roof[1],0,1.98,d/2+.36,w*.92,.16,.74,.26,0,0)
      put('c_box',PINGJIANG_PAL.wood,0,1.85,d/2+.68,w*.9,.11,.1)
      put('c_box',PINGJIANG_PAL.plaqueInk,w*.44,2.35,d/2+.26,.26,.88,.12)
      put('c_box',PINGJIANG_PAL.gold,w*.44,2.35,d/2+.31,.12,.64,.06)
      put('c_ball',PINGJIANG_PAL.red,-w*.36,1.72,d/2+.52,.15,.19,.15)
      put('c_gable',roof,0,h+.16,0,w+.02,.82,d+.5)
      put('c_ridge',PINGJIANG_PAL.ridge,0,h+.91,0,w+.3,.28,.26)
      for(const s of [-1,1])put('c_matou',paint,s*(w/2+.04),h+.14,0,.26,1.04,d+.18)
      return finish('ord_shop')
    }
    const accent=opts.accent||pick([teal,gold,red,CLAY_COLORS.coral,CLAY_COLORS.sky],x,z,3)
    put('c_box',p.stone,0,.16,0,w+.2,.32,d+.2)
    put('c_box',paint,0,h/2+.16,0,w,h,d)
    put('c_box',CLAY_COLORS.wood,0,1.02,d/2+.03,w*.72,1.35,.12)
    put('c_box',CLAY_COLORS.glow,0,1.08,d/2+.08,w*.62,1.12,.08)
    for(let i=-1;i<=1;i++){
      put('c_box',i===0?cream:accent,i*w*.28,1.98,d/2+.36,w*.3,.18,.78,.28,0,0)
    }
    put('c_box',accent,w*.45,2.35,d/2+.26,.28,.88,.14)
    put('c_gable',pick(CLAY_COLORS.roof,x,z,4),0,h+.16,0,w+.02,.82,d+.5)
    put('c_ridge',CLAY_COLORS.ridge,0,h+.91,0,w+.3,.28,.26)
    for(const s of [-1,1])put('c_matou',paint,s*(w/2+.04),h+.14,0,.26,1.04,d+.18)
    return finish('ord_shop')
  }

  function ord_walkup(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    const w=opts.w||5.4,d=opts.d||3.3,floors=Math.max(3,Math.min(5,opts.floors||4)),h=floors*1.1
    const col=opts.paint||pick(CLAY_COLORS.walkup,x,z,5)
    const roofCol=opts.roof||pick(['#b8634a','#c77155','#a85b46'],x,z,2)
    put('c_box','#c7b8a4',0,.16,0,w+.2,.32,d+.2)
    put('c_pill',col,0,.3+h/2,0,w,h,d)
    put('c_box','#6f8b92',0,.45+h/2,d/2+.02,.76,h-.3,.12)
    for(const fy of [1.2,2.45,3.7].filter(y=>y<h)){
      for(const s of [-1,1])put('c_box','#f8ecd8',s*w*.3,fy,d/2+.22,1.45,.48,.42)
    }
    for(const s of [-1,1])put('c_box',s>0?teal:CLAY_COLORS.coral,s*w*.3,h-.05,d/2+.32,1.5,.18,.52,.22,0,0)
    put('c_gable',roofCol,0,.3+h,0,w+.1,.76,d+.44)
    put('c_ridge','#7e4031',0,.99+h,0,w+.3,.26,.24)
    for(const s of [-1,1])put('c_gable',col,s*(w/2+.02),.28+h,0,.22,.78,d+.16)
    put('c_rod',cream,-1.1,.98+h,.1,.16,.85,.16,0,0,half)
    return finish('ord_walkup')
  }

  function ord_modern(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    const w=opts.w||5.0,d=opts.d||3.4,floors=Math.max(5,Math.min(8,opts.floors||6)),h=floors*.94
    const wall=opts.paint||pick(['#f8ecd4','#f5e6cc','#faefd9','#eef5ee'],x,z,3)
    const trim=opts.trim||pick([CLAY_COLORS.mint,CLAY_COLORS.sky,CLAY_COLORS.apricot,'#88c7bf'],x,z,7)
    put('c_pill',cream,0,.22,0,w+.3,.44,d+.3)
    put('c_pill',wall,0,.4+h/2,0,w,h,d)
    for(const frac of [.34,.66])put('c_box','#e5d4b9',0,.4+h*frac,0,w+.14,.16,d+.14)
    for(const sx of [-1.4,0,1.4])put('c_box',sx===0?CLAY_COLORS.glow:'#8bc8c2',sx,.55+h*.5,d/2+.04,.9,h*.72,.1)
    put('c_pill',trim,0,.46+h,0,w+.16,.28,d+.16)
    for(const sx of [-1.2,1.2])put('c_ball','#8ba344',sx,.74+h,0,.46,.32,.46)
    return finish('ord_modern')
  }

  function ord_tower(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    const w=opts.w||4.0,d=opts.d||3.6,floors=Math.max(4,Math.min(9,opts.floors||6)),h=floors*.84
    const tint=opts.tint||pick(CLAY_COLORS.modern,x,z,4)
    put('c_pill',cream,0,.42,0,w+.32,.8,d+.32)
    put('c_pill',tint,0,.8+h*.28,0,w,h*.5,d)
    put('c_pill','#fff1cc',0,.8+h*.55,0,w+.14,.22,d+.14)
    put('c_pill',tint,0,.8+h*.78,0,w*.94,h*.44,d*.94)
    put('c_box',CLAY_COLORS.glow,0,.8+h*.52,d/2+.03,w*.68,h*.74,.08)
    put('c_pill',cream,0,.88+h,0,w+.04,.24,d+.04)
    for(const sx of [-w*.24,w*.24])put('c_ball','#8ba344',sx,1.14+h,0,.44,.3,.44)
    return finish('ord_tower')
  }

  function ord_old_factory(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    const w=opts.w||6.6,d=opts.d||4.2
    put('c_box',p.stone,0,.15,0,w+.4,.3,d+.4)
    put('c_box',opts.paint||CLAY_COLORS.brick,0,1.4,0,w,2.25,d)
    for(let i=-1;i<=1;i++){
      put('c_saw','#596c79',i*w*.32,2.52,0,w*.33,1.08,d+.16)
      put('c_box',CLAY_COLORS.glow,i*w*.3,1.25,d/2+.04,1.15,1.25,.12)
    }
    put('c_rod',CLAY_COLORS.terracotta,w*.38,3.1,-d*.3,.32,3.9,.32)
    put('c_rod',cream,w*.38,4.3,-d*.3,.36,.32,.36)
    return finish('ord_old_factory')
  }

  function ord_clean_factory(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    const w=opts.w||7.4,d=opts.d||4.6
    const band=opts.band||pick([CLAY_COLORS.sky,CLAY_COLORS.mint,CLAY_COLORS.aqua],x,z,2)
    put('c_box',p.stone,0,.15,0,w+.4,.3,d+.4)
    put('c_pill','#f5f1e6',0,1.5,0,w,2.45,d)
    put('c_pill',band,0,2.22,0,w+.14,.4,d+.14)
    for(const s of [-1,1]){
      put('c_dome','#e4efe9',s*w*.24,2.72,0,w*.48,.85,d*.88)
      put('c_box','#5486a8',s*w*.24,3.18,0,1.2,.12,1.8,.2,0,0)
    }
    put('c_box','#8bc8c2',0,1.35,d/2+.04,w*.62,.82,.1)
    return finish('ord_clean_factory')
  }

  function ord_tech_office(x,z,opts={}){
    const {put,finish}=makePlot(x,z,opts.dir)
    const w=opts.w||7.2,d=opts.d||4.2
    const accent=opts.accent||pick([CLAY_COLORS.mint,CLAY_COLORS.aqua,CLAY_COLORS.sky],x,z,6)
    put('c_box',p.stone,0,.15,0,w+.4,.3,d+.4)
    for(const s of [-1,1]){
      put('c_pill','#fbf7ed',s*w*.28,1.95,0,w*.38,3.3,d*.84)
      put('c_box','#8ed2ca',s*w*.28,1.95,d*.42+.04,w*.26,2.1,.1)
    }
    put('c_pill','#c8ece6',0,2.35,0,w*.3,1.0,d*.42)
    put('c_pill',accent,0,3.68,0,w+.1,.28,d*.88)
    put('c_ball','#8ba344',0,3.96,0,.5,.32,.5)
    return finish('ord_tech_office')
  }

  const builders={
    metro_hub,train_station,bus_stop,hospital,campus_clock,library,stadium,civic_post_fire,
    suzhou_park,pocket_park,green_mound,clay_tree,canal_life,stone_bridge,modern_bridge,
    pagoda,city_gate,suzhou_museum,garden_pavilion,dao_temple,yellow_temple,shantang_arch,dushu_church,
    noodle_shop,striped_shop,teahouse,market_hall,cafe_bookstore,dept_store,cangjie_plaza,
    oriental_gate,huxi_clay_tower,times_canopy,eslite_steps,neighborhood_center,theater_wheel,
    suzhou_house,old_walkup,modern_home,old_factory,clean_factory,logistics_bay,biobay_park,park_gateway,
    ord_house,ord_shop,ord_walkup,ord_modern,ord_tower,ord_old_factory,ord_clean_factory,ord_tech_office
  }

  const clayBlock=(col,x,y,z,w,h,d,ry=0,rx=0,rz=0)=>stamp('c_box',UNITS.c_box,col,x,y,z,w,h,d,rx,ry,rz)
  return {...builders,clayRoof,warmWindow,clayLantern,awning,puffyTree,flowerShrub,flowerBed,streetBench,streetLamp,clayBlock}
}
