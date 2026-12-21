import * as T from 'three'
import {clayKit,recipe,randomSource} from '../../clay/kit.mjs'
import {city,homes,anchors,extraLandmarks,riverX,riverZ} from './city.mjs'
import {clayCity,CLAY_COLORS,PINGJIANG_PAL} from './clay-city.mjs'

const {cream,gold,teal,red,ink,greens}=recipe.source.clay,p=recipe.suzhou.palette

// 大苏州方案 B（C11）：560×380（[-270,290]×[-185,195]）可步行核心大城 + 1220×980 无边连续江南大地（彻底告别“方形小岛”）。
// 采用“60 处精雕地标锚点 + 8 类轻量化胖润普通城市基底建筑”双层级，铺排上千栋成片民居、老新村、现代小区、沿街商铺、工厂与产业园。
export function model(c=city,plots){
  const kit=clayKit(),{stamp}=kit
  const clay=clayCity(kit)
  const dryClay=clayCity({stamp(){}})
  const rand=randomSource(20260304)
  const {water:W,streets:S,sites}=c
  const from=a=>a[Math.floor(rand()*a.length)]
  const unitBox=()=>new T.BoxGeometry(1,1,1)
  const unitBall=()=>new T.SphereGeometry(1,12,5)

  // 可步行路面、桥面与草坪共用 roll_pave 批次，保证 3D 鞋底精确贴地且只占 1 批次；外环远景大地用 e_box；驳岸与桥栏复用胖圆平滑 c_box。
  const pave=(col,x,y,z,w,h,d,ry=0)=>stamp('roll_pave',unitBox,col,x,y,z,w,h,d,0,ry,0)
  const ebox=(col,x,y,z,w,h,d,ry=0)=>stamp('e_box',unitBox,col,x,y,z,w,h,d,0,ry,0)
  const bank=(col,x,y,z,w,h,d,ry=0)=>clay.clayBlock(col,x,y,z,w,h,d,ry)
  const ripple=(x,z,y=-.26)=>stamp('e_rip',unitBall,'#a4e3cc',x,y,z,.2+rand()*.28,.026,.065)
  const lotus=(x,z)=>{
    stamp('e_rip',unitBall,teal,x,-.24,z,.32,.05,.25)
    stamp('e_rip',unitBall,'#ff9386',x,-.18,z,.095,.07,.095)
  }
  const slab=(col,x1,x2,z1,z2,y=0)=>{
    if(x2<=x1||z2<=z1)return
    pave(col,(x1+x2)*.5,y-.36,(z1+z2)*.5,x2-x1,.72,z2-z1)
  }
  const street=(x,z,w,d,col=p.road,h=.04)=>pave(col,x,h-.06,z,w,.12,d)
  const outerRoad=(x,z,w,d,col=p.road)=>ebox(col,x,-.01,z,w,.08,d)

  // ── 1. 无边连续江南大地（彻底移除包城蓝海，仅在内部河湖与运河延展处铺水）──
  const [jl1,jl2,jz1,jz2]=W.jinjiLake
  const [dl1,dl2,dz1,dz2]=W.dushuLake
  const [sl1,sl2,sz1,sz2]=W.shihuLake
  const pjX=z=>riverX('pingjiang',z,c),moatX=z=>riverX('moat',z,c)
  const wmX=z=>riverX('westMoat',z,c),wcX=z=>riverX('westCanal',z,c)
  const lwX=z=>riverX('lakeWest',z,c),leX=z=>riverX('lakeEast',z,c)
  const gjZ=x=>riverZ('ganjiang',x,c),nmZ=x=>riverZ('northMoat',x,c),smZ=x=>riverZ('southMoat',x,c)
  const pjH=W.pingjiang[1]/2,moatH=W.moat[1]/2,wmH=W.westMoat[1]/2,wcH=W.westCanal[1]/2
  const gjH=W.ganjiang[1]/2,nmH=W.northMoat[1]/2,smH=W.southMoat[1]/2

  // 内部河湖底层水体（严格限定在城内 [-272,292]×[-186,196] 之下，绝不溢成城外海洋）
  ebox(p.aqua,10,-.62,5,564,.64,382)
  // 大运河南北出城延展水带
  ebox(p.aqua,W.westCanal[0],-.62,-335,18,.64,305)
  ebox(p.aqua,W.westCanal[0],-.62,348,18,.64,310)
  // 金鸡湖、独墅湖、石湖深玉蓝湖面
  ebox(p.lake,(jl1+jl2)/2,-.54,(jz1+jz2)/2,jl2-jl1+18,.64,jz2-jz1+10)
  ebox(p.lake,(dl1+dl2)/2,-.54,(dz1+dz2)/2,dl2-dl1+10,.64,dz2-dz1+10)
  ebox(p.lake,(sl1+sl2)/2,-.54,(sz1+sz2)/2,sl2-sl1+10,.64,sz2-sz1+10)

  // 四向无缝江南平原外环大地（顶面与城内陆地精确齐平 y=0.000，彻底消除交界微影线与任何小岛感）
  const landColor='#a3c953'
  const outerSlab=(x1,x2,z1,z2,col=landColor)=>ebox(col,(x1+x2)/2,-.36,(z1+z2)/2,x2-x1,.72,z2-z1)
  outerSlab(-620,-271,-480,500) // 西向太湖/木渎平原
  outerSlab(291,640,-480,500)   // 东向昆山/阳澄平原
  const wcN=wcX(-185),wcS=wcX(195)
  outerSlab(-272,wcN-wcH,-480,-184.5) // 北向相城平原（运河西）
  outerSlab(wcN+wcH,292,-480,-184.5)  // 北向相城平原（运河东）
  outerSlab(-272,wcS-wcH,194.5,500)   // 南向吴江平原（运河西）
  outerSlab(wcS+wcH,292,194.5,500)    // 南向吴江平原（运河东）
  // 城外远景层次绿野色块
  for(const [ox,oz,ow,od,col] of [
    [-390,-120,180,220,'#9ac14b'],[-380,140,190,210,'#98bf49'],
    [410,-110,190,230,'#9cc24d'],[420,150,200,220,'#97be48'],
    [40,-290,320,160,'#9ec44e'],[-40,300,340,160,'#9bc24c']
  ])ebox(col,ox,-.015,oz,ow,.04,od)

  const cutIntervals=(intervals,a,b)=>{
    const out=[]
    for(const [l,r] of intervals){
      if(b<=l||a>=r){out.push([l,r]);continue}
      if(a>l)out.push([l,a])
      if(b<r)out.push([b,r])
    }
    return out
  }
  // 逐带雕刻 560×380 城内曲岸陆地（每 3u 一带，内陆用温润浅草/青石底色，避免 1200+ 块过细地砖）
  for(let z=-185;z<195;z+=3){
    const z1=z,z2=z+3.14,zm=(z1+z2)/2
    let segs=[[-272,292]]
    segs=cutIntervals(segs,wcX(zm)-wcH,wcX(zm)+wcH)
    if(zm>=W.shantang[1]&&zm<=W.shantang[3]){
      const t=(zm-W.shantang[1])/(W.shantang[3]-W.shantang[1])
      const sx=W.shantang[0]+(W.shantang[2]-W.shantang[0])*t
      segs=cutIntervals(segs,sx-W.shantang[4]/2,sx+W.shantang[4]/2)
    }
    const wmC=wmX(zm),mtC=moatX(zm)
    if(zm>=W.northMoat[0]-nmH&&zm<=W.northMoat[0]+nmH)segs=cutIntervals(segs,wmC-wmH,mtC+moatH)
    if(zm>=W.southMoat[0]-smH&&zm<=W.southMoat[0]+smH)segs=cutIntervals(segs,wmC-wmH,lwX(zm)+3)
    if(zm>W.northMoat[0]-nmH&&zm<W.southMoat[0]+smH){
      segs=cutIntervals(segs,wmC-wmH,wmC+wmH)
      segs=cutIntervals(segs,mtC-moatH,mtC+moatH)
    }
    if(zm>W.northMoat[0]+nmH&&zm<W.ganjiang[0]+gjH)segs=cutIntervals(segs,pjX(zm)-pjH,pjX(zm)+pjH)
    if(zm>=W.ganjiang[0]-gjH&&zm<=W.ganjiang[0]+gjH)segs=cutIntervals(segs,wmC+wmH,mtC-moatH)
    if(zm>=jz1&&zm<=jz2)segs=cutIntervals(segs,lwX(zm),leX(zm))
    if(zm>=dz1&&zm<=dz2)segs=cutIntervals(segs,dl1,dl2)
    if(zm>=sz1&&zm<=sz2)segs=cutIntervals(segs,sl1,sl2)
    if(zm>=142&&zm<=162)segs=cutIntervals(segs,20,56) // 宝带桥澹台湖水口
    for(const [l,r] of segs)slab(landColor,l,r,z1,z2)
  }

  // 湖心桃花岛（金鸡湖正中）与李公堤三座湖上观景矶石台
  pave(CLAY_COLORS.parkGrass,180,-.06,-10,17.5,.24,14.5)
  for(const lx of [158,182,206])pave(p.stone,lx,-.04,71.2,7.6,.2,5.8)

  // 精确水体检测（确保草坪/古石板/建筑/树木/道具零误落水）
  function isWater(x,z,pad=.8){
    if(Math.abs(x-wcX(z))<wcH+pad)return true
    if(z>=W.shantang[1]-pad&&z<=W.shantang[3]+pad){
      const t=Math.max(0,Math.min(1,(z-W.shantang[1])/(W.shantang[3]-W.shantang[1])))
      const sx=W.shantang[0]+(W.shantang[2]-W.shantang[0])*t
      if(Math.abs(x-sx)<W.shantang[4]/2+pad)return true
    }
    const wmC=wmX(z),mtC=moatX(z)
    if(z>W.northMoat[0]-nmH-pad&&z<W.southMoat[0]+smH+pad){
      if(Math.abs(x-wmC)<wmH+pad||Math.abs(x-mtC)<moatH+pad)return true
    }
    if(x>wmC-wmH-pad&&x<mtC+moatH+pad&&Math.abs(z-nmZ(x))<nmH+pad)return true
    if(x>wmC-wmH-pad&&x<lwX(z)+3+pad&&Math.abs(z-smZ(x))<smH+pad)return true
    if(z>W.northMoat[0]+nmH&&z<W.ganjiang[0]+gjH+pad&&Math.abs(x-pjX(z))<pjH+pad)return true
    if(x>wmC+wmH&&x<mtC-moatH&&Math.abs(z-gjZ(x))<gjH+pad)return true
    if(z>=jz1-pad&&z<=jz2+pad&&x>=lwX(z)-pad&&x<=leX(z)+pad){
      if(Math.abs(x-180)<7.2&&Math.abs(z+10)<5.8)return false
      return true
    }
    if(x>=dl1-pad&&x<=dl2+pad&&z>=dz1-pad&&z<=dz2+pad)return true
    if(x>=sl1-pad&&x<=sl2+pad&&z>=sz1-pad&&z<=sz2+pad)return true
    if(x>=20-pad&&x<=56+pad&&z>=142-pad&&z<=162+pad)return true
    if(W.garden&&Math.abs(x-W.garden[0])<W.garden[2]/2+pad&&Math.abs(z-W.garden[1])<W.garden[3]/2+pad)return true
    if(W.parkPond&&Math.abs(x-W.parkPond[0])<W.parkPond[2]/2+pad&&Math.abs(z-W.parkPond[1])<W.parkPond[3]/2+pad)return true
    return false
  }

  // 古城历史石板底盘与各功能片区地表色带（严格逐格避开水体，绝不覆盖平江河与护城河）
  const clippedSurface=(x1,x2,z1,z2,col,y=.006,step=6,wPad=.45)=>{
    for(let x=x1;x<x2;x+=step){
      const rx2=Math.min(x2,x+step),cx=(x+rx2)/2,pw=rx2-x
      for(let z=z1;z<z2;z+=step){
        const rz2=Math.min(z2,z+step),cz=(z+rz2)/2,pd=rz2-z
        if(isWater(cx,cz,wPad)||isWater(x+.4,z+.4,.1)||isWater(rx2-.4,rz2-.4,.1)||isWater(x+.4,rz2-.4,.1)||isWater(rx2-.4,z+.4,.1))continue
        pave(col,cx,y,cz,pw+.16,.04,pd+.16)
      }
    }
  }
  // 姑苏古城内部（暖青石老城底盘）+ 石路商圈暖石板 + 湖西/湖东/狮山/工业坊浅暖广场块
  clippedSurface(-84,48,-98,78,'#ebd3aa',.005,6,.55)
  clippedSurface(-144,-92,-70,6,'#ebd3aa',.005,6,.55)
  // 大公园、桂花公园、网师园、中央公园、白鹭园、石湖区用更鲜活的公园草绿突出层次
  for(const [x1,x2,z1,z2,col] of [
    [-34,-2,15,36,'#9ec44e'],[26,48,60,78,'#9ec44e'],[-84,-40,14,76,'#b1d167'],
    [-264,-158,-54,8,'#99c04b'],[-264,-110,118,190,'#97be49'],[150,238,94,112,'#9bc24c'],
    [78,108,-66,-4,'#9ac14c'],[-144,-122,42,74,'#9fc54f']
  ])clippedSurface(x1,x2,z1,z2,col,.007,8,.45)

  // ── 2. 胖圆顺岸驳岸石（沿河道切线旋转贴合曲岸，杜绝直角阶梯锯齿）、水波与圆润睡莲荷叶 ──
  const banks=['#cfa988','#ddbb97','#e0c29e']
  const pjBanks=[PINGJIANG_PAL.stoneDark,'#b2aba0',PINGJIANG_PAL.stone]
  const nsCurb=(fx,z,step,halfW,pal,w=.56,h=.48)=>{
    const x0=fx(z-step*.5),x1=fx(z+step*.5),xm=(x0+x1)*.5,dx=x1-x0
    const len=Math.hypot(dx,step),ang=Math.atan2(dx,step),nx=step/len,nz=-dx/len
    for(const s of [-1,1]){
      bank(from(pal),xm+s*(halfW+.05)*nx,-.14,z+s*(halfW+.05)*nz,w,h,len*1.15,ang)
    }
  }
  const ewCurb=(fz,x,step,halfW,pal,d=.56,h=.48)=>{
    const z0=fz(x-step*.5),z1=fz(x+step*.5),zm=(z0+z1)*.5,dz=z1-z0
    const len=Math.hypot(step,dz),ang=-Math.atan2(dz,step),nx=-dz/len,nz=step/len
    for(const s of [-1,1]){
      bank(from(pal),x+s*(halfW+.05)*nx,-.14,zm+s*(halfW+.05)*nz,len*1.15,h,d,ang)
    }
  }
  for(let i=0;i<=24;i++){
    const t=i/24,sx=W.shantang[0]+(W.shantang[2]-W.shantang[0])*t,sz=W.shantang[1]+(W.shantang[3]-W.shantang[1])*t
    if(Math.abs(sx-S.guangji)<3.0||Math.abs(sx-wmX(sz))<wmH+2.0)continue
    const ang=Math.atan2(W.shantang[2]-W.shantang[0],W.shantang[3]-W.shantang[1])
    for(const s of [-1,1])bank(from(banks),sx+s*1.98*Math.cos(ang),-.14,sz-s*1.98*Math.sin(ang),.52,.46,3.4,ang)
  }
  for(let z=-98;z<=W.ganjiang[0]-1;z+=3.2){
    const px=pjX(z)
    nsCurb(pjX,z,3.2,pjH,pjBanks,.56,.46)
    if(rand()>.48)lotus(px+(rand()-.5)*1.5,z)
    else ripple(px+(rand()-.5)*1.7,z)
  }
  for(let z=-98;z<=78;z+=4.8){
    nsCurb(moatX,z,4.8,moatH,banks,.56,.48)
    nsCurb(wmX,z,4.8,wmH,banks,.56,.48)
    if(rand()>.58)lotus(moatX(z)+(rand()-.5)*2.4,z)
    if(rand()>.62)ripple(wmX(z)+(rand()-.5)*2.4,z)
  }
  for(let z=-184;z<=194;z+=5.6){
    if(z>=sz1-2&&z<=sz2+2)continue // 大运河自然汇入石湖，湖内不放硬驳岸
    nsCurb(wcX,z,5.6,wcH,banks,.58,.48)
    if(rand()>.55)ripple(wcX(z)+(rand()-.5)*2.8,z)
  }
  // 城外南北大运河延展段直岸驳石，精确贴合外环运河缺口
  for(let z=-280;z<-185;z+=12)for(const s of [-1,1])bank(from(banks),wcN+s*wcH,-.14,z,.54,.46,12.6)
  for(let z=196;z<=290;z+=12)for(const s of [-1,1])bank(from(banks),wcS+s*wcH,-.14,z,.54,.46,12.6)
  for(let x=-84;x<=48;x+=4.8){
    ewCurb(nmZ,x,4.8,nmH,banks,.56,.48)
    ewCurb(gjZ,x,4.8,gjH,banks,.5,.44)
    if(rand()>.62)ripple(x,nmZ(x)+(rand()-.5)*2.0)
  }
  for(let x=-84;x<=134;x+=4.8){
    if(Math.abs(x-moatX(W.southMoat[0]))<moatH+1.0)continue
    ewCurb(smZ,x,4.8,smH,banks,.56,.48)
    if(rand()>.62)lotus(x,smZ(x)+(rand()-.5)*2.0)
  }
  for(let z=jz1;z<=jz2;z+=5.6){
    const x0l=lwX(z-2.8),x1l=lwX(z+2.8),dl=x1l-x0l,ll=Math.hypot(dl,5.6),al=Math.atan2(dl,5.6)
    bank(p.stone,(x0l+x1l)*.5,-.1,z,.64,.48,ll*1.14,al)
    const x0r=leX(z-2.8),x1r=leX(z+2.8),dr=x1r-x0r,lr=Math.hypot(dr,5.6),ar=Math.atan2(dr,5.6)
    bank(p.stone,(x0r+x1r)*.5,-.1,z,.64,.48,lr*1.14,ar)
  }
  for(let i=0;i<110;i++)ripple(jl1+8+rand()*(jl2-jl1-16),jz1+8+rand()*(jz2-jz1-16),-.24)

  // ── 3. 主干道路网 + 社区次干道 + 城外延展公路 + 跨河跨湖大桥 ──
  // 10 条南北主干道（人民路北止苏州站广场，星湖街北止园区站广场，星港街在东方之门广场南北分段）
  street(S.shishan,5,4.4,376)
  street(S.guangji,-28,4.2,304)     // z=-180..124（南止于石湖公园北岸，不突入湖心）
  street(S.renmin,34,4.6,320)       // z=-126..194（苏州站南广场至城南）
  street(S.lindun,10,3.8,350)
  street(S.pingjiang,-44,2.6,104,PINGJIANG_PAL.roadSlab,.045)
  street(S.cangjie,4,3.2,162,'#e4c19a',.045)
  street(S.donghuan,6,4.2,356)
  street(S.xinghai,6,3.8,240)
  street(S.xinggang,-56,3.8,84)     // 东方之门北段 z=-98..-14
  street(S.xinggang,48,3.8,88)      // 东方之门南段 z=4..92
  street(S.xinghu,38,4.4,316)       // z=-120..196（园区站南广场至独墅湖东）

  // 6 条东西主干道
  street(-16,S.dongbei,150,3.2,'#e1bc94',.045)
  street(162,S.xiandai,224,4.2,p.road,.06)      // 现代大道：娄门桥东 x=50 跨金鸡湖大桥至 x=274
  street(-18,S.guanqian,42,3.4,'#e6bc91',.055)
  street(-18,homes.gusu.z,42,2.4,'#deb994',.045) // 旧学前
  street(-66,S.ganjiang,406,4.4,p.road,.08)     // 干将西中东路（x=-269..137 止于金鸡湖西岸）
  street(258,S.ganjiang,62,4.4,p.road,.08)      // 干将湖东段（x=227..289）
  street(8,S.shizi,214,3.2,'#e0bc96',.048)
  street(10,S.shiquan,206,3.0,'#e2bd96',.048)
  street(-20,74,230,3.4,p.road,.05)             // 环城南路
  street(180,66,94,3.0,'#ead0a6',.065)          // 李公堤湖上长堤
  street(3,sites.garden.z,14,2.4,'#deb994',.045)// 园林支路
  street(S.xinggang,14,3.4,18,'#efbc8c',.055)   // 东方之门广场步道
  street(homes.huxi.x,22,2.6,34,'#e8c8a2',.05)  // 湖西公寓步道

  // 社区次干道（让每片大街区都有真实人居尺度与街巷格网）
  street(-62,-10,2.8,164,'#dfbe98',.042)        // 养育巷/学士街（姑苏西中）
  street(18,46,2.8,68,'#dfbe98',.042)           // 凤凰街（古城东南）
  street(-134,36,2.8,76,'#dfbe98',.042)         // 桐泾南路（彩香三元）
  street(-242,4,3.2,320,'#d8b895',.044)         // 长江路（高新狮山西）
  street(-214,-96,104,3.2,'#d8b895',.044)       // 狮山北工业大道
  street(-212,44,104,3.0,'#dfbe98',.044)        // 竹园路/淮海街南
  street(-212,86,104,3.0,'#dfbe98',.044)        // 狮山南大道
  street(168,-108,228,3.4,'#d8b895',.045)       // 苏虹大道（园区北工业坊东西主轴）
  street(168,-154,228,3.2,'#d8b895',.044)       // 娄江北路
  street(-36,-156,164,3.2,'#d8b895',.044)       // 城北北环快速辅道
  street(-30,114,200,3.4,'#d8b895',.045)        // 吴中北大道
  street(18,152,240,3.2,'#d8b895',.045)         // 宝带大道（跨宝带桥至独墅湖西）
  street(266,112,44,3.0,'#dfbe98',.044)         // 独墅湖高教横街
  street(192,94,160,3.0,'#dfbe98',.044)         // 独墅湖北大道（白鹭园—斜塘）

  // 城外无边延展公路（向四面八方自然延伸 160u，彻底打破城界小岛感）
  outerRoad(S.renmin,275,4.6,165)
  outerRoad(S.renmin,-260,4.2,155)
  outerRoad(S.shishan,-265,4.4,165)
  outerRoad(S.shishan,275,4.4,165)
  outerRoad(S.guangji,-255,4.0,150)
  outerRoad(S.donghuan,-255,4.0,150)
  outerRoad(S.donghuan,275,4.0,165)
  outerRoad(S.xinghu,-255,4.4,150)
  outerRoad(S.xinghu,275,4.4,165)
  outerRoad(-355,S.ganjiang,175,4.4)
  outerRoad(375,S.ganjiang,175,4.4)
  outerRoad(375,S.xiandai,175,4.2)
  outerRoad(-355,-96,175,3.2)
  outerRoad(375,-108,175,3.4)
  outerRoad(-355,114,175,3.4)
  outerRoad(375,152,175,3.2)

  // 观前街石板与干将路/人民路虚线
  for(let x=-33;x<=-3;x+=3.0)pave('#f4d2a2',x,.052,S.guanqian,2.4,.018,2.8)
  for(let x=-256;x<=282;x+=7){
    if([S.shishan,S.guangji,S.renmin,S.lindun,W.pingjiang[0],W.moat[0],S.donghuan,S.xinghai,S.xinggang,W.westMoat[0],W.westCanal[0],S.xinghu,-242,-62].some(a=>Math.abs(x-a)<4.8))continue
    if(x>jl1-3&&x<jl2+3)continue
    ebox('#fff0bb',x,.092,S.ganjiang,2.3,.016,.16)
  }
  for(let z=-118;z<=182;z+=7){
    if([W.northMoat[0],S.dongbei,S.guanqian,S.ganjiang,W.ganjiang[0],S.shizi,S.shiquan,W.southMoat[0],74,114,152].some(a=>Math.abs(z-a)<4.5))continue
    ebox(cream,S.renmin,.055,z,.14,.016,2.2)
  }

  function ewBridge(x,z,w,d,deckH=.125,modern=false,slate=false){
    pave(slate?PINGJIANG_PAL.roadSlab:p.stone,x,deckH-.15,z,w+1.4,.3,d)
    const posts=modern?5:4
    for(const s of [-1,1]){
      const zz=z+s*(d/2-.12)
      bank(slate?PINGJIANG_PAL.stoneDark:'#d4a87e',x,.34,zz,w+.9,.26,.18)
      bank(slate?PINGJIANG_PAL.stoneLight:cream,x,.52,zz,w+1.0,.14,.2)
      for(let i=0;i<=posts;i++){
        const ax=x+(i/posts-.5)*(w+.8)
        bank(slate?PINGJIANG_PAL.stone:'#e6be93',ax,.42,zz,.22,.5,.22)
        stamp('e_rip',unitBall,slate?PINGJIANG_PAL.stoneLight:cream,ax,.72,zz,.12,.12,.12)
      }
    }
  }
  function nsBridge(x,z,w,d,deckH=.135){
    pave(p.stone,x,deckH-.15,z,w,.3,d+1.4)
    for(const s of [-1,1]){
      const xx=x+s*(w/2-.12)
      bank('#d4a87e',xx,.34,z,.18,.26,d+.9)
      bank(cream,xx,.52,z,.2,.14,d+1.0)
    }
  }

  // 平江三巷三桥（悬桥/众安、大儒/积庆、钮家/寿安 · 青石板风貌统调）
  c.lanes.forEach(({z},i)=>{
    const bw=i===1?2.6:2.2
    street(11,z,22.5,2.2,PINGJIANG_PAL.stone,.048)
    for(let x=2;x<=19;x+=2.6)pave(PINGJIANG_PAL.stoneLight,x,.052,z,2.0,.018,1.6)
    ewBridge(W.pingjiang[0],z,W.pingjiang[1]+.5,bw,.125,false,true)
  })
  // 平江路青石板铺装节律（保持标高 <= 0.048 与主路一致，零影响脚底贴地）
  for(let z=-80;z<=2;z+=3.2)pave(z%6.4===0?PINGJIANG_PAL.stoneLight:PINGJIANG_PAL.stone,S.pingjiang,.047,z,1.8,.014,2.1)
  // 东护城河三桥、西护城河四桥、大运河三桥、北/干将/南护城河诸桥、广济跨山塘桥、金鸡湖大桥、石湖行春桥、宝带桥
  ewBridge(W.moat[0],S.ganjiang,W.moat[1]+.7,4.4,.145,true)
  ewBridge(W.moat[0],S.xiandai,W.moat[1]+.7,4.2,.145,true)
  ewBridge(W.moat[0],S.shiquan,W.moat[1]+.7,3.2,.135,false)
  ewBridge(W.westMoat[0],S.dongbei,W.westMoat[1]+.7,3.4,.135,false)
  ewBridge(W.westMoat[0],S.guanqian,W.westMoat[1]+.7,3.4,.135,false)
  ewBridge(W.westMoat[0],S.ganjiang,W.westMoat[1]+.7,4.4,.145,true)
  ewBridge(W.westMoat[0],S.shiquan,W.westMoat[1]+.7,3.2,.135,false)
  ewBridge(W.westCanal[0],-36,W.westCanal[1]+.7,3.2,.135,false)
  ewBridge(W.westCanal[0],S.ganjiang,W.westCanal[1]+.7,4.4,.145,true)
  ewBridge(W.westCanal[0],S.shiquan,W.westCanal[1]+.7,3.4,.135,false)
  nsBridge(S.renmin,W.northMoat[0],4.6,W.northMoat[1]+.7,.14)
  nsBridge(S.lindun,W.northMoat[0],3.8,W.northMoat[1]+.7,.14)
  nsBridge(S.renmin,W.ganjiang[0],4.4,W.ganjiang[1]+.7,.135)
  nsBridge(S.lindun,W.ganjiang[0],3.8,W.ganjiang[1]+.7,.135)
  nsBridge(S.cangjie,W.ganjiang[0],3.2,W.ganjiang[1]+.7,.135)
  nsBridge(S.renmin,W.southMoat[0],4.6,W.southMoat[1]+.7,.14)
  nsBridge(S.lindun,W.southMoat[0],3.8,W.southMoat[1]+.7,.14)
  nsBridge(S.donghuan,W.southMoat[0],4.2,W.southMoat[1]+.7,.14)
  nsBridge(S.guangji,-109.2,4.2,4.4,.135) // 广济北路跨山塘河桥
  ewBridge((jl1+jl2)/2,S.xiandai,jl2-jl1+6,4.4,.145,true)
  ewBridge(-158,148,96,3.0,.135,false)    // 石湖行春桥
  ewBridge(38,152,40,3.2,.135,false)      // 城南长孔宝带桥

  // ── 4. 真实 3D 空间碰撞与路水退让守卫（全城千栋零穿模、零占道、零落水）──
  const placed=[]
  const buckets=new Map()
  const CELL=16
  const bKey=(cx,cz)=>cx+','+cz
  const register=(entry,recordPlot=true)=>{
    placed.push(entry)
    if(recordPlot)plots?.push(entry)
    const c1=Math.floor(entry.x1/CELL),c2=Math.floor(entry.x2/CELL)
    const r1=Math.floor(entry.z1/CELL),r2=Math.floor(entry.z2/CELL)
    for(let cx=c1;cx<=c2;cx++)for(let cz=r1;cz<=r2;cz++){
      const k=bKey(cx,cz)
      let arr=buckets.get(k)
      if(!arr){arr=[];buckets.set(k,arr)}
      arr.push(entry)
    }
    return entry
  }
  const hitsPlaced=(x1,x2,z1,z2,pad=.5)=>{
    const c1=Math.floor((x1-pad)/CELL),c2=Math.floor((x2+pad)/CELL)
    const r1=Math.floor((z1-pad)/CELL),r2=Math.floor((z2+pad)/CELL)
    for(let cx=c1;cx<=c2;cx++)for(let cz=r1;cz<=r2;cz++){
      const arr=buckets.get(bKey(cx,cz))
      if(!arr)continue
      for(const b of arr){
        if(x1<b.x2+pad&&x2>b.x1-pad&&z1<b.z2+pad&&z2>b.z1-pad)return true
      }
    }
    return false
  }

  // 主干道与次干道净空带
  const ROAD_RECTS=[
    [S.shishan-2.8,S.shishan+2.8,-360,360],
    [S.guangji-2.7,S.guangji+2.7,-350,126],
    [S.renmin-2.9,S.renmin+2.9,-127,360],
    [S.renmin-2.9,S.renmin+2.9,-350,-138],
    [S.lindun-2.5,S.lindun+2.5,-166,188],
    [S.pingjiang-1.9,S.pingjiang+1.9,-97,10],
    [S.cangjie-2.2,S.cangjie+2.2,-78,86],
    [S.donghuan-2.7,S.donghuan+2.7,-350,360],
    [S.xinghai-2.5,S.xinghai+2.5,-116,128],
    [S.xinggang-2.5,S.xinggang+2.5,-100,-13],
    [S.xinggang-2.5,S.xinggang+2.5,3,94],
    [S.xinghu-2.8,S.xinghu+2.8,-120,360],
    [S.xinghu-2.8,S.xinghu+2.8,-350,-130],
    [-92,60,S.dongbei-2.2,S.dongbei+2.2],
    [48,460,S.xiandai-2.7,S.xiandai+2.7],
    [-40,4,S.guanqian-2.3,S.guanqian+2.3],
    [-40,4,homes.gusu.z-1.8,homes.gusu.z+1.8],
    [-450,138,S.ganjiang-2.8,S.ganjiang+2.8],
    [226,460,S.ganjiang-2.8,S.ganjiang+2.8],
    [-100,116,S.shizi-2.2,S.shizi+2.2],
    [-94,114,S.shiquan-2.1,S.shiquan+2.1],
    [-136,96,71.7,76.3],
    [132,228,63.7,68.3],
    [-5,11,sites.garden.z-1.8,sites.garden.z+1.8],
    [S.xinggang-2.4,S.xinggang+2.4,4,24],
    [homes.huxi.x-1.9,homes.huxi.x+1.9,4,40],
    ...c.lanes.map(l=>[-1,28,l.z-1.7,l.z+1.7]),
    // 次干道净空
    [-64,-60,-94,74],[16,20,10,82],[-136,-132,-4,76],
    [-244.2,-239.8,-160,166],[-450,-160,-98.2,-93.8],[-266,-158,41.8,46.2],[-266,-158,83.8,88.2],
    [52,460,-110.2,-105.8],[52,286,-156.2,-151.8],[-120,48,-158.2,-153.8],
    [-450,72,111.8,116.2],[-104,460,149.8,154.2],[242,290,109.8,114.2],[110,274,91.8,96.2],
    [-208,-108,145.6,150.4],
    [W.westMoat[0]-6,W.westMoat[0]+6,S.dongbei-2.3,S.dongbei+2.3],
    [W.westMoat[0]-6,W.westMoat[0]+6,S.guanqian-2.3,S.guanqian+2.3],
    [W.westCanal[0]-6,W.westCanal[0]+6,-38.3,-33.7]
  ]
  const SITE_CLEAR=[...Object.values(sites),...Object.values(homes)].map(s=>[s.x-2.6,s.x+2.6,s.z-2.6,s.z+2.6])
  const hitsRects=(rects,x1,x2,z1,z2,pad=0)=>{
    for(const [a1,a2,b1,b2] of rects){
      if(x1<a2+pad&&x2>a1-pad&&z1<b2+pad&&z2>b1-pad)return true
    }
    return false
  }
  const boxHitsWater=(b,pad=.75)=>{
    const sx=Math.max(2,Math.ceil((b.x2-b.x1)/1.8)),sz=Math.max(2,Math.ceil((b.z2-b.z1)/1.8))
    for(let i=0;i<=sx;i++)for(let j=0;j<=sz;j++){
      if(isWater(b.x1+(b.x2-b.x1)*i/sx,b.z1+(b.z2-b.z1)*j/sz,pad))return true
    }
    return false
  }

  // ── 5. 落位 60 处精雕全域锚点 + 11 处湖东/远景奇观 + 3 处出生点宅院 ──
  const placeAnchor=(a,group)=>{
    const rec=clay[a.kind](a.x,a.z,{dir:a.dir||0,...(a.opts||{})})
    return register({...rec,id:a.id,name:a.name,category:a.category||'extra',district:a.district||'suzhou',block:group})
  }
  for(const a of anchors)placeAnchor(a,'anchor60')
  for(const a of extraLandmarks)placeAnchor(a,'landmark_extra')
  register({...clay.suzhou_house(homes.gusu.x,-53.8,{dir:0,gable:'guanyin',paint:'#ffe4b8'}),id:'home_gusu',category:'living',district:'姑苏',block:'home'})
  register({...clay.teahouse(30.4,-34,{dir:270,style:'pingjiang'}),id:'home_pingjiang',category:'living',district:'平江',block:'home'})
  register({...clay.modern_home(83,38,{dir:90,floors:6}),id:'home_huxi',category:'living',district:'湖西',block:'home'})

  let seq=0
  function tryPlace(kind,x,z,opts={},meta={}){
    const pad=meta.pad??.55,waterPad=meta.waterPad??.8
    const inCore=meta.outer!==true
    const offsets=meta.exact?[[0,0]]:[[0,0],[1.2,0],[-1.2,0],[0,1.2],[0,-1.2]]
    for(const [dx,dz] of offsets){
      const tx=+(x+dx).toFixed(2),tz=+(z+dz).toFixed(2)
      const dry=dryClay[kind](tx,tz,opts)
      if(inCore&&(dry.x1<-268||dry.x2>288||dry.z1<-183||dry.z2>193))continue
      if(!inCore&&(dry.x1<-440||dry.x2>460||dry.z1<-330||dry.z2>350))continue
      if(!meta.allowWater&&boxHitsWater(dry,waterPad))continue
      if(!meta.allowRoad&&hitsRects(ROAD_RECTS,dry.x1,dry.x2,dry.z1,dry.z2,.2))continue
      if(inCore&&hitsRects(SITE_CLEAR,dry.x1,dry.x2,dry.z1,dry.z2,0))continue
      if(hitsPlaced(dry.x1,dry.x2,dry.z1,dry.z2,pad))continue
      const rec=clay[kind](tx,tz,opts)
      return register({...rec,id:`${meta.zone||'city'}_${kind}_${++seq}`,category:meta.category||'district',district:meta.district||meta.zone||'suzhou',block:meta.zone||'district'},inCore)
    }
    return null
  }
  const addList=(zone,district,items)=>{
    for(const [kind,x,z,dir=0,opts={},meta={}] of items){
      tryPlace(kind,x,z,{dir,...opts},{zone,district,...meta})
    }
  }

  // ── 6. 围绕锚点补充特色中号地标/市集/公交/口袋公园/桥（补齐全部 41 类建筑原型）──
  addList('specialty','特色配套',[
    // 观前/平江/十全/大公园特色商业与园林
    ['noodle_shop',-44,-32,90],['teahouse',-28,-60,0],['garden_pavilion',10,-90,0],
    ['dept_store',-45,-48,90,{color:'#f6cf9b',accent:CLAY_COLORS.coral}],
    ['cafe_bookstore',-8,-14,0,{mode:'cafe'}],['cafe_bookstore',-8,-30,0,{mode:'book'}],
    ['striped_shop',-26,-29,0,{accent:red}],['striped_shop',-10,-29,0,{accent:teal}],
    ['cafe_bookstore',30,-48,270,{mode:'cafe',style:'pingjiang'}],['teahouse',30,-10,270,{style:'pingjiang'}],
    ['cafe_bookstore',0,49,0,{mode:'book'}],['teahouse',-10,66,0],
    ['pocket_park',-18,-62,0],['pocket_park',-54,40,0],['pocket_park',28,68,0],
    ['library',30,26,0],['noodle_shop',2,22,0],['bus_stop',-44,18,90,{color:teal}],
    ['bus_stop',-28,58,0,{color:red}],['old_factory',-70,32,0],
    // 苏州站城北配套
    ['bus_stop',-48,-132,0,{color:teal}],['bus_stop',-24,-132,0,{color:gold}],
    ['dept_store',-54,-144,0,{color:'#f5cf9e',accent:CLAY_COLORS.coral}],
    ['neighborhood_center',18,-132,0],['pocket_park',34,-120,0],['noodle_shop',-72,-132,0],
    // 石路/彩香/虎丘特色配套
    ['dept_store',-106,-40,270,{color:'#f4d3a4',accent:'#4f9d8c'}],
    ['noodle_shop',-130,-22,90],['cafe_bookstore',-130,-12,90,{mode:'cafe'}],
    ['market_hall',-106,64,270],['neighborhood_center',-132,74,90],
    ['civic_post_fire',-132,86,90,{mode:'post'}],['bus_stop',-109,-2,0,{color:red}],
    ['shantang_arch',-126,-118,0],['garden_pavilion',-122,-66,0],
    ['bus_stop',-140,-148,0,{color:teal}],['pocket_park',-106,18,0],
    // 高新狮山特色配套
    ['park_gateway',-218,-106,0],['biobay_park',-246,-132,0],['biobay_park',-220,-132,0],
    ['clean_factory',-248,-156,0],['clean_factory',-182,-156,0],['logistics_bay',-216,-156,0],
    ['logistics_bay',-174,-106,270],['old_factory',-184,-64,0],
    ['huxi_clay_tower',-218,22,90,{floors:7,tint:CLAY_COLORS.mint}],
    ['huxi_clay_tower',-218,36,90,{floors:6,tint:CLAY_COLORS.sky}],
    ['huxi_clay_tower',-194,46,270,{floors:6,tint:CLAY_COLORS.aqua}],
    ['dept_store',-230,28,90,{color:'#f6cf9e',accent:CLAY_COLORS.coral}],
    ['neighborhood_center',-194,76,0],['pocket_park',-222,72,0],
    ['bus_stop',-216,-2,0,{color:teal}],['cafe_bookstore',-194,16,90,{mode:'cafe'}],
    // 金鸡湖西/湖东/园区北/李公堤/桃花岛
    ['huxi_clay_tower',110,-16,0,{floors:7,tint:CLAY_COLORS.mint}],
    ['huxi_clay_tower',110,-32,0,{floors:8,tint:CLAY_COLORS.aqua}],
    ['huxi_clay_tower',126,-26,270,{floors:7,tint:CLAY_COLORS.apricot}],
    ['huxi_clay_tower',110,32,0,{floors:6,tint:CLAY_COLORS.sky}],
    ['huxi_clay_tower',128,28,270,{floors:7,tint:'#92cfc2'}],
    ['dept_store',90,-52,90,{color:'#f5d6a8',accent:CLAY_COLORS.coral}],
    ['neighborhood_center',88,-102,0],['park_gateway',66,-116,0],
    ['bus_stop',84,12,0,{color:teal}],['bus_stop',64,12,0,{color:red}],
    ['garden_pavilion',180,-10,0,{},{pad:.2}],
    ['teahouse',158,71.2,0,{},{allowWater:true,exact:true,pad:.2}],
    ['cafe_bookstore',182,71.2,0,{mode:'cafe'},{allowWater:true,exact:true,pad:.2}],
    ['teahouse',206,71.2,0,{},{allowWater:true,exact:true,pad:.2}],
    ['huxi_clay_tower',272,-24,270,{floors:7,tint:CLAY_COLORS.aqua}],
    ['huxi_clay_tower',272,-6,270,{floors:8,tint:CLAY_COLORS.mint}],
    ['huxi_clay_tower',272,14,270,{floors:7,tint:CLAY_COLORS.apricot}],
    ['huxi_clay_tower',272,34,270,{floors:6,tint:CLAY_COLORS.sky}],
    ['dept_store',272,-48,270,{color:'#f5d2a4',accent:CLAY_COLORS.coral}],
    ['neighborhood_center',274,94,270],['park_gateway',244,-96,0],
    ['logistics_bay',268,-132,270],['logistics_bay',218,-132,90],
    ['clean_factory',268,-154,270],['clean_factory',218,-154,90],
    ['biobay_park',196,-126,0],['bus_stop',232,-124,0,{color:teal}],
    // 独墅湖 BioBAY 与 城南吴中石湖
    ['biobay_park',276,124,270],['biobay_park',276,154,270],['library',254,108,270],
    ['clean_factory',254,178,0],['logistics_bay',232,184,0],
    ['neighborhood_center',116,152,90],['park_gateway',94,142,0],
    ['dept_store',-24,126,90,{color:'#f4cfa0',accent:'#4f9d8c'}],
    ['neighborhood_center',12,126,0],['market_hall',-56,104,0],
    ['hospital',-74,146,0],['library',-10,164,0],['civic_post_fire',-56,126,0,{mode:'fire'}],
    ['old_factory',64,132,0],['clean_factory',64,168,0],['biobay_park',96,174,0],
    ['garden_pavilion',-164,116,0],['teahouse',-136,116,0],['pocket_park',-240,132,0],
    ['bus_stop',-44,126,90,{color:red}],['bus_stop',-44,168,90,{color:teal}]
  ])
  // 景观石拱桥与现代跨河桥（凑齐全部 41 种建筑原型）
  tryPlace('stone_bridge',-62,W.northMoat[0],{dir:90,w:5.4,d:2.4},{zone:'bridges',district:'北护城河',allowWater:true,exact:true,pad:.3})
  tryPlace('stone_bridge',wcX(-82),-82,{dir:0,w:6.4,d:2.4},{zone:'bridges',district:'大运河北',allowWater:true,exact:true,pad:.3})
  tryPlace('modern_bridge',wcX(104),104,{dir:0,w:6.6,d:3.2},{zone:'bridges',district:'大运河南',allowWater:true,exact:true,pad:.3})
  tryPlace('modern_bridge',wcX(-124),-124,{dir:0,w:6.6,d:3.2},{zone:'bridges',district:'大运河高新北',allowWater:true,exact:true,pad:.3})

  // ── 7. 核心铺排引擎：成街成片胖润普通城市基底建筑（~950–1,150 栋，按片区真实性格与肌理有机排布！）──
  function fillDistrict(zone,district,x1,x2,z1,z2,dx,dz,specFn,{outer=false,pad=.65,courtyardMod=0}={}){
    let row=0
    for(let z=z1;z<=z2;z+=dz,row++){
      const stagger=(row%2)*(dx*.22)
      let col=0
      for(let x=x1+stagger;x<=x2;x+=dx,col++){
        // 留出自然庭院树窝与口袋空地，避免机械棋盘排满
        if(courtyardMod&&((row*5+col*3)%courtyardMod===0))continue
        const jx=(rand()-.5)*.9,jz=(rand()-.5)*.7
        const spec=specFn(x+jx,z+jz,row,col)
        if(!spec)continue
        const [kind,dir=0,opts={}]=spec
        tryPlace(kind,x+jx,z+jz,{dir,...opts},{zone,district,outer,pad,waterPad:outer?1.2:.85})
      }
    }
  }

  // 沿街连续商业/民居排布辅助
  const houseSpec=(x,z,r,c)=>{
    const isShop=(r+c)%4===0
    if(isShop)return ['ord_shop',(r+c)%3===0?90:0,{w:3.4+rand()*.6,d:2.7+rand()*.4}]
    return ['ord_house',((r+c)%5===0?90:((r+c)%7===0?270:0)),{w:3.5+rand()*.7,d:2.8+rand()*.4,h:2.2+rand()*.5,gable:(r+c)%2?'guanyin':'matou'}]
  }
  const shopRowSpec=(dir)=> (x,z,r,c)=>['ord_shop',dir,{w:3.5+rand()*.5,d:2.8+rand()*.3}]
  const walkupSpec=(dir=0)=> (x,z,r,c)=>['ord_walkup',dir,{w:5.0+rand()*.7,d:3.2+rand()*.3,floors:3+((r+c)%3)}]
  const modernSpec=(dir=0)=> (x,z,r,c)=>['ord_modern',dir,{w:4.8+rand()*.6,d:3.3+rand()*.3,floors:5+((r+c)%4)}]
  const towerSpec=(dir=0)=> (x,z,r,c)=>['ord_tower',dir,{w:3.9+rand()*.6,d:3.5+rand()*.4,floors:5+((r+c)%5)}]
  const factoryMix=(x,z,r,c)=>{
    const m=(r+c)%5
    if(m===0)return ['ord_tech_office',0,{w:7.0,d:4.2}]
    if(m===4)return ['ord_old_factory',0,{w:6.4,d:4.2}]
    return ['ord_clean_factory',0,{w:7.2,d:4.5}]
  }

  // 7.1 姑苏古城内部成片粉墙黛瓦民居街巷与连续商街（观前/平江/仓街/桃花坞/十全/南门/道前）
  // 观前街、人民路、临顿路、平江路、十全街沿街商铺与老宅
  fillDistrict('gusu_core','姑苏观前平江',-31,-4,-95,-2,5.6,5.8,houseSpec,{pad:.48,courtyardMod:11})
  fillDistrict('gusu_core','姑苏平江三巷',4,47,-95,-2,5.4,5.6,(x,z,r,c)=>{
    const inPj=x>=14&&x<=34&&z>=-86&&z<=8
    const dir=x>26?270:inPj&&x<21?90:0
    const style=inPj?'pingjiang':undefined
    return (r+c)%3===0?['ord_shop',dir,{w:3.4,d:2.7,style}]:['ord_house',dir,{w:3.5,d:2.7,gable:(r+c)%2?'guanyin':'matou',style}]
  },{pad:.45,courtyardMod:13})
  fillDistrict('gusu_nw','姑苏桃花坞',-83,-41,-95,-1,5.8,6.0,houseSpec,{pad:.52,courtyardMod:9})
  fillDistrict('gusu_south','姑苏十全大公园',-82,47,16,76,6.4,6.8,(x,z,r,c)=>{
    if(x<-58&&z>24&&z<58&&(r+c)%3===0)return ['ord_old_factory',0]
    if((x<-42||x>28)&&(r+c)%4===0)return ['ord_walkup',0,{floors:4}]
    return houseSpec(x,z,r,c)
  },{pad:.55,courtyardMod:8})

  // 7.2 城北苏州站与平门/齐门大片居住小区（老新村 + 现代住宅 + 站前商街）
  fillDistrict('north_city','城北平门齐门',-140,66,-178,-108,9.2,8.4,(x,z,r,c)=>{
    if(z>-124&&(r+c)%3===0)return ['ord_shop',0]
    return (r+c)%2===0?walkupSpec(0)(x,z,r,c):modernSpec(0)(x,z,r,c)
  },{pad:.75,courtyardMod:6})

  // 7.3 石路商圈—万象天地—广济南路—彩香/三元成片老新村 + 山塘虎丘
  fillDistrict('shilu_caixiang','石路广济商圈',-143,-93,-64,2,7.2,6.8,(x,z,r,c)=>{
    if(Math.abs(x-S.guangji)<14)return ['ord_shop',x<S.guangji?90:270,{w:3.7,d:2.9}]
    return (r+c)%3===0?modernSpec(0)(x,z,r,c):houseSpec(x,z,r,c)
  },{pad:.58,courtyardMod:8})
  fillDistrict('shilu_caixiang','彩香三元老新村',-143,-93,12,112,8.8,8.0,(x,z,r,c)=>{
    return (r+c)%4===0?modernSpec(0)(x,z,r,c):walkupSpec(0)(x,z,r,c)
  },{pad:.68,courtyardMod:7})
  fillDistrict('tigerhill','虎丘七里山塘',-144,-92,-176,-72,7.6,7.6,(x,z,r,c)=>{
    return z<-124?walkupSpec(0)(x,z,r,c):houseSpec(x,z,r,c)
  },{pad:.65,courtyardMod:6})

  // 7.4 高新区狮山：狮山北成片软件园/制造厂区 + 狮山 CBD 胖圆商办 + 淮海街商铺 + 狮山南大社区
  fillDistrict('shishan_ind','高新软件园与工厂区',-264,-158,-178,-58,11.6,10.0,factoryMix,{pad:.85,courtyardMod:6})
  fillDistrict('shishan_cbd','高新狮山CBD与社区',-264,-158,-48,116,9.4,8.6,(x,z,r,c)=>{
    if(z<0)return (r+c)%2===0?houseSpec(x,z,r,c):['ord_tech_office',0]
    if(z<58&&Math.abs(x-S.shishan)<38)return (r+c)%3===0?['ord_shop',0]:towerSpec(0)(x,z,r,c)
    return (r+c)%3===0?walkupSpec(0)(x,z,r,c):modernSpec(0)(x,z,r,c)
  },{pad:.75,courtyardMod:6})

  // 7.5 东环成片老新村 + 金鸡湖西胖圆现代 CBD + 湖西大片住宅 + 娄葑北工业科创带
  fillDistrict('huxi_sip','东环老新村与金鸡湖西',58,132,-66,76,8.4,7.6,(x,z,r,c)=>{
    if(x<84)return (r+c)%4===0?['ord_shop',90]:walkupSpec(0)(x,z,r,c)
    if(z>-56&&z<42)return (r+c)%3===0?modernSpec(0)(x,z,r,c):towerSpec(0)(x,z,r,c)
    return modernSpec(0)(x,z,r,c)
  },{pad:.68,courtyardMod:7})
  fillDistrict('loufeng_north','娄葑北科技与社区',58,136,-178,-80,10.4,9.4,(x,z,r,c)=>{
    if(z<-124)return factoryMix(x,z,r,c)
    return (r+c)%3===0?walkupSpec(0)(x,z,r,c):modernSpec(0)(x,z,r,c)
  },{pad:.8,courtyardMod:5})

  // 7.6 园区北成片现代制造工业坊 + 园区站社区 + 金鸡湖东 CBD 与斜塘老街
  fillDistrict('sip_north_ind','园区北现代制造工业坊',142,286,-178,-78,11.6,10.0,(x,z,r,c)=>{
    if(x<204&&z>-132)return (r+c)%2===0?modernSpec(0)(x,z,r,c):['ord_tech_office',0]
    return factoryMix(x,z,r,c)
  },{pad:.88,courtyardMod:5})
  fillDistrict('hudong_cbd','金鸡湖东CBD与社区',232,286,-66,84,8.8,8.2,(x,z,r,c)=>{
    if(x<264&&z>-40&&z<62)return towerSpec(270)(x,z,r,c)
    return (r+c)%2===0?modernSpec(270)(x,z,r,c):towerSpec(270)(x,z,r,c)
  },{pad:.72,courtyardMod:7})
  fillDistrict('xietang','斜塘老街水乡',236,286,86,108,6.4,6.4,houseSpec,{pad:.52,courtyardMod:11})

  // 7.7 独墅湖高教区、成片 BioBAY 生物医药产业园与郭巷湖西居住工业区
  fillDistrict('dushu_biobay','独墅湖BioBAY产业园',244,286,114,188,10.4,9.2,(x,z,r,c)=>{
    if((r+c)%3===0)return ['ord_clean_factory',270]
    if((r+c)%3===1)return ['ord_tech_office',270]
    return modernSpec(270)(x,z,r,c)
  },{pad:.78,courtyardMod:7})
  fillDistrict('guoxiang','独墅湖西岸郭巷社区',78,144,90,188,9.6,8.8,(x,z,r,c)=>{
    if(z>156)return factoryMix(x,z,r,c)
    return (r+c)%3===0?walkupSpec(0)(x,z,r,c):modernSpec(0)(x,z,r,c)
  },{pad:.75,courtyardMod:6})

  // 7.8 城南吴中大片居住区、宝带桥水乡、城南工业带与石湖上方山
  fillDistrict('wuzhong_south','城南吴中大生活区',-106,72,90,188,9.4,8.6,(x,z,r,c)=>{
    if(x>12&&x<64&&z>128&&z<174)return houseSpec(x,z,r,c) // 宝带桥水乡老街
    if(x>46&&z>108)return factoryMix(x,z,r,c)
    if(Math.abs(x-S.renmin)<16&&(r+c)%3===0)return ['ord_shop',0]
    return (r+c)%3===0?walkupSpec(0)(x,z,r,c):modernSpec(0)(x,z,r,c)
  },{pad:.75,courtyardMod:6})
  fillDistrict('shihu_eco','石湖上方山村落',-264,-114,116,188,11.2,10.2,(x,z,r,c)=>{
    if(x<-204&&z>136)return null // 留给上方山自然林地
    return (r+c)%2===0?houseSpec(x,z,r,c):walkupSpec(0)(x,z,r,c)
  },{pad:.95,courtyardMod:5})

  // ── 8. 城外无边江南城郊环带（延展至 560×380 城界外 30–110u，消除任何“世界尽头”截断感）──
  const outerSpecs=[
    ['outer_w','西郊木渎',-360,-282,-180,190,24,22,(x,z,r,c)=>(r+c)%3===0?['ord_clean_factory',0]:((r+c)%2?['ord_modern',0]:['ord_house',0])],
    ['outer_e','东郊胜浦',304,386,-180,190,24,22,(x,z,r,c)=>(r+c)%2===0?['ord_clean_factory',0]:['ord_tech_office',0]],
    ['outer_n','北郊相城',-250,270,-276,-198,26,22,(x,z,r,c)=>(r+c)%3===0?['ord_walkup',0]:((r+c)%2?['ord_modern',0]:['ord_house',0])],
    ['outer_s','南郊吴江',-250,270,208,286,26,22,(x,z,r,c)=>(r+c)%3===0?['ord_clean_factory',0]:((r+c)%2?['ord_modern',0]:['ord_walkup',0])]
  ]
  for(const [zId,dName,x1,x2,z1,z2,dx,dz,fn] of outerSpecs){
    fillDistrict(zId,dName,x1,x2,z1,z2,dx,dz,fn,{outer:true,pad:1.6,courtyardMod:3})
  }

  // ── 9. 满城多球胖树、垂条大柳树、自然绿丘、五瓣花坛、长椅、暖灯与水上乌篷船 ──
  const canDecor=(x,z,r=1.1,waterPad=.7,outer=false)=>{
    if(!outer&&(x<-268||x>288||z<-183||z>193))return false
    if(isWater(x,z,waterPad))return false
    if(hitsRects(ROAD_RECTS,x-r,x+r,z-r,z+r,.15))return false
    if(!outer&&hitsRects(SITE_CLEAR,x-r,x+r,z-r,z+r,0))return false
    if(hitsPlaced(x-r,x+r,z-r,z+r,.35))return false
    return true
  }
  const treeCoords=[]
  const plantTree=(x,z,opts={},outer=false)=>{
    const r=(opts.scale||1)*1.05
    if(!canDecor(x,z,r,.6,outer))return false
    for(const [tx,tz] of treeCoords)if((tx-x)**2+(tz-z)**2<10)return false
    clay.clay_tree(x,z,opts)
    treeCoords.push([x,z])
    return true
  }

  // 9.1 沿河垂条大柳树（平江河西岸、东西南北护城河、大运河、金鸡湖、桃花岛、李公堤、独墅湖与石湖）
  for(const pz of [-92,-76,-60,-48,-32,-14,-10])plantTree(pjX(pz)-pjH-1.1,pz,{willow:true,scale:.95,seed:pz+2})
  for(let z=-94;z<=74;z+=12){
    if(Math.abs(z-S.ganjiang)>6&&Math.abs(z-S.xiandai)>6&&Math.abs(z-S.shiquan)>6){
      plantTree(moatX(z)+moatH+2.1,z,{willow:true,scale:1.1,seed:z+7})
      plantTree(wmX(z)-wmH-2.1,z,{willow:true,scale:1.05,seed:z+13})
    }
  }
  for(let x=-80;x<=44;x+=16){
    plantTree(x,nmZ(x)-nmH-2.0,{willow:true,scale:1.05,seed:x})
    plantTree(x,smZ(x)+smH+2.0,{willow:true,scale:1.05,seed:x+5})
  }
  for(let z=-170;z<=182;z+=18){
    if(z>=sz1-2&&z<=sz2+2)continue
    plantTree(wcX(z)-wcH-2.3,z,{willow:z%36===0,scale:1.12,seed:z+3})
    plantTree(wcX(z)+wcH+2.3,z,{willow:z%36!==0,scale:1.08,seed:z+9})
  }
  for(let z=-84;z<=76;z+=14){
    plantTree(lwX(z)-2.2,z,{willow:true,scale:1.12,seed:z+21})
    plantTree(leX(z)+2.2,z,{willow:true,scale:1.12,seed:z+29})
  }
  for(const [tx,tz] of [[174,-14],[186,-14],[174,-6],[186,-6],[146,70],[170,70],[194,70],[218,70]]){
    clay.clay_tree(tx,tz,{willow:true,scale:1.0,seed:tx+tz})
  }
  for(let x=154;x<=232;x+=16)plantTree(x,dz1-2.4,{willow:true,scale:1.08,seed:x})
  for(let x=-198;x<=-118;x+=16)plantTree(x,sz1-2.4,{willow:true,scale:1.08,seed:x+4})

  // 9.2 主干道行道树与城内/城外散落胖树林
  for(let z=-160;z<=176;z+=20){
    plantTree(S.renmin-3.9,z,{scale:1.05,seed:z})
    plantTree(S.donghuan+3.9,z,{scale:1.08,seed:z+7})
    plantTree(S.xinghu-3.9,z,{scale:1.08,seed:z+11})
    plantTree(S.shishan+3.9,z,{scale:1.08,seed:z+15})
  }
  for(let x=-252;x<=276;x+=22){
    plantTree(x,S.ganjiang-4.1,{scale:1.05,seed:x})
    plantTree(x,S.ganjiang+4.1,{scale:1.05,seed:x+4})
    plantTree(x,S.xiandai-4.1,{scale:1.08,seed:x+8})
  }
  // 城内庭院与山坡胖树 + 城外江南原野林带
  for(let x=-256;x<=276;x+=20)for(let z=-172;z<=182;z+=20){
    plantTree(x+(rand()-.5)*10,z+(rand()-.5)*10,{scale:1.05+rand()*.3,seed:x+z})
  }
  for(let i=0;i<90;i++){
    const ang=i*2.39996,rad=220+(i%5)*38
    const ox=10+Math.cos(ang)*rad*1.45,oz=5+Math.sin(ang)*rad*1.02
    if(ox>-270&&ox<290&&oz>-185&&oz<195)continue
    plantTree(ox,oz,{scale:1.25+(i%3)*.18,seed:i*5},true)
  }

  // 9.3 虎丘、狮子山、上方山、白鹭园与城外远山绿丘
  for(const [gx,gz,gw,gd,gh] of [
    [-160,-158,18,14,2.8],[-246,-48,22,16,3.8],[-248,-22,16,12,2.6],
    [-228,166,22,16,3.4],[-250,174,18,14,2.8],[178,108,14,10,1.3],
    [-330,-90,34,24,4.2],[-340,120,38,26,4.6],[355,-80,32,24,3.6],[360,110,34,24,3.8],
    [-90,-240,30,22,3.4],[110,-245,32,22,3.2],[-80,250,34,24,3.6],[120,255,32,24,3.4]
  ]){
    if(!hitsPlaced(gx-gw/2,gx+gw/2,gz-gd/2,gz+gd/2,.2))clay.green_mound(gx,gz,{w:gw,d:gd,h:gh})
  }

  // 9.4 五瓣花坛、街角木长椅与暖光街灯
  const flowerSpots=[
    [-24,-25,0],[-12,-25,0],[-24,-19,0],[-12,-19,0],[30,-26,90],[30,-12,90],
    [-18,16,0],[-18,33,0],[-112,-18,0],[-124,-34,0],[10,42,0],[10,54,0],
    [90,-18,0],[116,10,0],[128,16,90],[249,24,90],[249,44,90],[249,-14,90],
    [-200,20,90],[-200,36,90],[260,138,90],[260,158,90],[176,94,0],[-36,-122,0],
    [-28,62,0],[42,62,0],[-132,48,0],[86,42,0]
  ]
  for(let i=0;i<flowerSpots.length;i++){
    const [fx,fz,dir]=flowerSpots[i]
    if(canDecor(fx,fz,1.0,.5))clay.flowerBed(fx,fz,{dir,seed:i})
  }
  const benchSpots=[
    [-24,-18.5,180],[-12,-18.5,180],[28,-28,270],[28,-16,270],[28,-8,270],
    [-24,18,0],[-12,18,0],[42,62,180],[-124,50,0],[84,-24,0],[96,-24,0],
    [116,22,270],[128,22,270],[238,22,90],[238,42,90],[238,-14,90],
    [170,96,0],[182,96,0],[-200,12,0],[-178,12,0],[-44,66,0],
    [-26,64,0],[6,44,0],[16,44,0],[-112,-10,0],[-124,-10,0],
    [82,44,90],[82,56,90],[-30,-122,0],[-42,-122,0],[256,134,90],[256,154,90]
  ]
  for(const [bx,bz,dir] of benchSpots){
    if(canDecor(bx,bz,.7,.4))clay.streetBench(bx,bz,{dir})
  }
  for(let x=-244;x<=272;x+=30){
    if(canDecor(x,S.ganjiang-3.0,.45,.4))clay.streetLamp(x,S.ganjiang-3.0)
    if(canDecor(x,S.ganjiang+3.0,.45,.4))clay.streetLamp(x,S.ganjiang+3.0)
  }
  for(let z=-116;z<=172;z+=30){
    if(canDecor(S.renmin-3.2,z,.45,.4))clay.streetLamp(S.renmin-3.2,z)
    if(canDecor(S.xinghu-3.1,z,.45,.4))clay.streetLamp(S.xinghu-3.1,z)
  }

  // 9.5 平江北口跨街青石黛瓦牌坊（双柱落于街缘外侧不阻通行）+ 乌篷船点缀全城 7 组水系
  clay.shantang_arch(S.pingjiang,-78.5,{dir:0,style:'pingjiang',openBase:true})
  for(const [bx,bz] of [
    [pjX(-54),-54],[pjX(-32),-32],[pjX(-12),-12],
    [moatX(-52),-52],[moatX(-24),-24],[moatX(28),28],[moatX(62),62],
    [wmX(-52),-52],[wmX(24),24],[wcX(-104),-104],[wcX(-16),-16],[wcX(36),36],[wcX(116),116],
    [156,-42],[204,-44],[160,26],[202,32],[180,46],[192,144],[216,154],[-154,162],[-176,138],[38,152]
  ])clay.canal_life(bx,bz)

  return kit.finish('suzhou')
}

export function person(shirt=red,hair=ink){
  const {box,ball,rod,finish}=clayKit()
  for(const side of [-1,1]){
    rod(p.roof,side*.118,.31,0,.098,.43)
    ball(cream,side*.125,.097,.06,.136,.092,.18)
    ball(shirt,side*.234,.72,0,.095,.195,.103,.25*side)
    ball('#ffc78c',side*.292,.55,0,.087)
  }
  ball(shirt,0,.68,0,.245,.318,.191)
  box('#cd8135',0,.7,-.19,.35,.42,.17)
  ball('#ffce98',0,1.16,0,.32,.317,.312)
  ball(hair,0,1.33,-.064,.35,.239,.321)
  for(const i of [-1,1])ball(ink,i*.124,1.16,.29,.032,.049,.032)
  ball(hair,-.159,1.393,.165,.201,.101,.147,.47)
  ball('#ef966a',0,1.06,.294,.051,.022,.02)
  return finish('resident')
}
