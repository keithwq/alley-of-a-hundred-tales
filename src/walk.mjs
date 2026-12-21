import * as T from 'three'
import {city,riverX,riverZ} from '../maps/suzhou/city.mjs'
import {journey} from './journey.mjs'

export const WALK_UNITS_PER_ENERGY=6

// 屏幕坐标先投到玩家真正点中的表面，屋顶等不可站立的位置再找附近落脚点。
export function pickMap(canvas,camera,town,event){
  const rect=canvas.getBoundingClientRect()
  const ray=new T.Raycaster()
  ray.setFromCamera({x:2*(event.clientX-rect.left)/rect.width-1,y:1-2*(event.clientY-rect.top)/rect.height},camera)
  const p=ray.intersectObject(town,true)[0]?.point??
    ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3())
  return p&&[p.x,p.z]
}

function maskWater(open,mapCity,{left,top,scale,cols,rows}){
  if(!mapCity)return
  const W=mapCity.water,S=mapCity.streets
  const {pingjiang,moat,ganjiang,lakeWest,westCanal,southMoat,westMoat,northMoat,jinjiLake,dushuLake,shihuLake,shantang,garden,parkPond}=W
  const hasCurve=mapCity.version>=2||mapCity===city
  const v3=mapCity.version>=3||!!jinjiLake
  const clip=(lo,hi)=>{
    let a=Math.max(0,Math.floor((lo-left)*scale)),b=Math.min(cols-1,Math.ceil((hi-left)*scale))
    while(a<cols&&left+a/scale<lo)a++
    while(b>=0&&left+b/scale>hi)b--
    return [a,b]
  }
  const gjRoad=S.ganjiang
  const nmZ=northMoat?northMoat[0]:-Infinity,smZ=southMoat?southMoat[0]:Infinity
  const wmX=westMoat?westMoat[0]:-Infinity
  for(let r=0;r<rows;r++){
    const z=top+r/scale,base=r*cols
    const lw=hasCurve?riverX('lakeWest',z,mapCity):lakeWest
    if(jinjiLake){
      const [,eBase,jz1,jz2]=jinjiLake
      const ligongZ=v3&&mapCity.version>=4?66:42
      const islandX=v3&&mapCity.version>=4?180:116
      const islandZ=v3&&mapCity.version>=4?-10:-6
      if(z>=jz1-.25&&z<=jz2+.25){
        const le=riverX('lakeEast',z,mapCity)
        const onJinjiBridge=Math.abs(z-(S.xiandai??-46))<=2.1
        const onLigongdi=Math.abs(z-ligongZ)<=1.8
        if(!onJinjiBridge&&!onLigongdi){
          const [ja,jb]=clip(lw-.25,le+.25)
          if(ja<=jb)open.fill(0,base+ja,base+jb+1)
          // 湖心桃花岛保留为陆地
          if(Math.abs(z-islandZ)<=7.0){
            const [ia,ib]=clip(islandX-8,islandX+8)
            if(ia<=ib)open.fill(1,base+ia,base+ib+1)
          }
        }
      }
    }else{
      let lakeA=Math.max(0,Math.floor((lw-.42-left)*scale))
      while(lakeA<cols&&left+lakeA/scale<lw-.42)lakeA++
      if(lakeA<cols)open.fill(0,base+lakeA,base+cols)
    }
    if(dushuLake){
      const [dx1,dx2,dz1,dz2]=dushuLake
      if(z>=dz1-.25&&z<=dz2+.25){
        const [da,db]=clip(dx1-.25,dx2+.25)
        if(da<=db)open.fill(0,base+da,base+db+1)
      }
    }
    if(shihuLake){
      const [sx1,sx2,sz1,sz2]=shihuLake
      const xcZ=mapCity.version>=4?148:94
      if(z>=sz1-.25&&z<=sz2+.25&&Math.abs(z-xcZ)>1.8){
        const [sa,sb]=clip(sx1-.25,sx2+.25)
        if(sa<=sb)open.fill(0,base+sa,base+sb+1)
      }
    }
    if(shantang){
      const [x0,z0,x1,z1,sw]=shantang
      if(z>=Math.min(z0,z1)-1&&z<=Math.max(z0,z1)+1){
        const t=(z-z0)/(z1-z0)
        if(t>=0&&t<=1){
          const cx=x0+(x1-x0)*t
          if(!S.guangji||Math.abs(cx-S.guangji)>2.0){
            const [sa,sb]=clip(cx-sw/2-.2,cx+sw/2+.2)
            if(sa<=sb)open.fill(0,base+sa,base+sb+1)
          }
        }
      }
    }
    const pjC=hasCurve?riverX('pingjiang',z,mapCity):pingjiang[0]
    const [pjA,pjB]=clip(pjC-pingjiang[1]/2-.19,pjC+pingjiang[1]/2+.19)
    if(pjA<=pjB&&z<ganjiang[0]&&z>nmZ&&!mapCity.lanes.some(l=>Math.abs(z-l.z)<=.62))open.fill(0,base+pjA,base+pjB+1)
    const moatC=hasCurve?riverX('moat',z,mapCity):moat[0]
    const [moatA,moatB]=clip(moatC-moat[1]/2-.19,moatC+moat[1]/2+.19)
    const moatBridge=Math.abs(z-gjRoad)<=1.5||(v3&&(Math.abs(z-(S.xiandai??-46))<=1.5||Math.abs(z-(S.shiquan??36))<=1.5))
    if(moatA<=moatB&&(!v3||(z>nmZ&&z<smZ))&&!moatBridge)open.fill(0,base+moatA,base+moatB+1)
    if(westMoat&&z>nmZ&&z<smZ){
      const wmc=riverX('westMoat',z,mapCity)
      const [wa,wb]=clip(wmc-westMoat[1]/2-.19,wmc+westMoat[1]/2+.19)
      const wmBridge=Math.abs(z-gjRoad)<=1.8||Math.abs(z-S.guanqian)<=1.6||Math.abs(z-(S.dongbei??-50))<=1.6||Math.abs(z-(S.shiquan??36))<=1.6
      if(wa<=wb&&!wmBridge)open.fill(0,base+wa,base+wb+1)
    }
    if(westCanal){
      const wc=hasCurve?riverX('westCanal',z,mapCity):westCanal[0]
      const [wa,wb]=clip(wc-westCanal[1]/2-.19,wc+westCanal[1]/2+.19)
      const fengZ=mapCity.version>=4?-36:-24
      const wcBridge=Math.abs(z-gjRoad)<=1.8||Math.abs(z-S.guanqian)<=1.5||(v3&&(Math.abs(z-fengZ)<=1.6||Math.abs(z-(S.shiquan??36))<=1.6))
      if(wa<=wb&&!wcBridge)open.fill(0,base+wa,base+wb+1)
    }
    const gjHalf=ganjiang[1]/2+.19,smHalf=southMoat?southMoat[1]/2+.19:0
    if(Math.abs(z-ganjiang[0])<=gjHalf+.5){
      const startC=v3?Math.max(0,Math.floor((wmX-left)*scale)):0
      const endC=Math.min(cols-1,Math.ceil((moatC-left)*scale))
      for(let c=startC;c<=endC;c++){
        const x=left+c/scale
        if(Math.abs(x-S.renmin)<=1.45||Math.abs(x-S.lindun)<=1.35||(v3&&Math.abs(x-(S.cangjie??26))<=1.35))continue
        if(x<moatC&&x>wmX&&Math.abs(z-(hasCurve?riverZ('ganjiang',x,mapCity):ganjiang[0]))<=gjHalf)open[base+c]=0
      }
    }
    if(northMoat&&Math.abs(z-northMoat[0])<=northMoat[1]/2+.95){
      const [nA,nB]=clip(wmX-2,moatC+2)
      for(let c=nA;c<=nB;c++){
        const x=left+c/scale
        if(Math.abs(x-S.renmin)<=1.6||Math.abs(x-S.lindun)<=1.45)continue
        if(Math.abs(z-riverZ('northMoat',x,mapCity))<=northMoat[1]/2+.19)open[base+c]=0
      }
    }
    for(const pond of [garden,parkPond]){
      if(!pond)continue
      const [gx,gz,gw,gd]=pond
      if(Math.abs(z-gz)<=gd/2+.19){
        const [ga,gb]=clip(gx-gw/2-.19,gx+gw/2+.19)
        if(ga<=gb)open.fill(0,base+ga,base+gb+1)
      }
    }
    if(southMoat&&Math.abs(z-southMoat[0])<=smHalf+.95){
      const [sA,sB]=v3?clip(wmX-2,lw+2):[0,cols-1]
      for(let c=sA;c<=sB;c++){
        const x=left+c/scale
        if(Math.abs(x-S.renmin)<=1.55||Math.abs(x-S.donghuan)<=1.55||(v3&&Math.abs(x-S.lindun)<=1.45))continue
        if(Math.abs(z-(hasCurve?riverZ('southMoat',x,mapCity):southMoat[0]))<=smHalf)open[base+c]=0
      }
    }
  }
}

function maskTown(open,town,{left,top,scale,cols,rows}){
  // 模型低处的实体轮廓，包括墙、树干、栏杆、花坛和车辆。忽略地砖和高处屋檐。
  const col=x=>Math.round((x-left)*scale),row=z=>Math.round((z-top)*scale)
  const matrix=new T.Matrix4(),box=new T.Box3()
  town.updateMatrixWorld(true)
  for(const batch of town.children){
    if(!batch.isInstancedMesh)continue
    const geo=batch.geometry
    if(!geo.boundingBox)geo.computeBoundingBox()
    for(let j=0;j<batch.count;j++){
      batch.getMatrixAt(j,matrix)
      box.copy(geo.boundingBox).applyMatrix4(matrix.premultiply(batch.matrixWorld))
      const {min,max}=box
      if(max.y<.16||min.y>.32)continue
      if(batch.name==='clump'&&min.y<-.015&&max.y<.26)continue
      const margin=.21
      const a=Math.max(0,col(min.x-margin)),b=Math.min(cols-1,col(max.x+margin))
      if(a>b)continue
      const r0=Math.max(0,row(min.z-margin)),r1=Math.min(rows-1,row(max.z+margin))
      for(let v=r0;v<=r1;v++)open.fill(0,v*cols+a,v*cols+b+1)
    }
  }
}

// 提取地面铺装道路（排除绿地与过低地形），标记路网与道路内芯，并重开窄桥中心通行带（避开两侧护栏）。
function extractRoads(open,road,town,{left,top,scale,cols,rows},point){
  if(!town)return false
  town.updateMatrixWorld?.(true)
  const mat=new T.Matrix4()
  const worldMat=new T.Matrix4()
  const box=new T.Box3()
  const color=new T.Color()
  const bridges=[]
  let found=false
  town.traverse?.(obj=>{
    if(!obj.isInstancedMesh||obj.name!=='roll_pave'||!obj.geometry)return
    if(!obj.geometry.boundingBox)obj.geometry.computeBoundingBox()
    const baseBox=obj.geometry.boundingBox
    if(!baseBox)return
    for(let i=0;i<obj.count;i++){
      obj.getMatrixAt(i,mat)
      worldMat.multiplyMatrices(obj.matrixWorld,mat)
      box.copy(baseBox).applyMatrix4(worldMat)
      if(box.max.y<0.038||box.max.y>0.22)continue
      if(obj.instanceColor){
        obj.getColorAt(i,color)
        if(color.g>color.r*1.12&&color.g>color.b*1.2)continue
      }
      found=true
      const c0=Math.max(0,Math.floor((box.min.x-left)*scale)-1)
      const c1=Math.min(cols-1,Math.ceil((box.max.x-left)*scale)+1)
      const r0=Math.max(0,Math.floor((box.min.z-top)*scale)-1)
      const r1=Math.min(rows-1,Math.ceil((box.max.z-top)*scale)+1)
      for(let r=r0;r<=r1;r++){
        const base=r*cols
        for(let c=c0;c<=c1;c++){
          const idx=base+c
          const [px,pz]=point(idx)
          if(px>=box.min.x-0.1&&px<=box.max.x+0.1&&pz>=box.min.z-0.1&&pz<=box.max.z+0.1)road[idx]=1
        }
      }
      if(box.max.y>=0.11){
        bridges.push({minX:box.min.x,maxX:box.max.x,minZ:box.min.z,maxZ:box.max.z})
      }
    }
  })
  for(const b of bridges){
    const xSpan=b.maxX-b.minX,zSpan=b.maxZ-b.minZ,inset=0.55
    const minX=xSpan<=zSpan?b.minX+inset:b.minX
    const maxX=xSpan<=zSpan?b.maxX-inset:b.maxX
    const minZ=zSpan<xSpan?b.minZ+inset:b.minZ
    const maxZ=zSpan<xSpan?b.maxZ-inset:b.maxZ
    if(minX>maxX||minZ>maxZ)continue
    const c0=Math.max(0,Math.floor((minX-left)*scale)-1)
    const c1=Math.min(cols-1,Math.ceil((maxX-left)*scale)+1)
    const r0=Math.max(0,Math.floor((minZ-top)*scale)-1)
    const r1=Math.min(rows-1,Math.ceil((maxZ-top)*scale)+1)
    for(let r=r0;r<=r1;r++){
      const base=r*cols
      for(let c=c0;c<=c1;c++){
        const idx=base+c
        const [px,pz]=point(idx)
        if(px>=minX&&px<=maxX&&pz>=minZ&&pz<=maxZ){open[idx]=1;road[idx]=1}
      }
    }
  }
  if(!found)return false
  for(let r=1;r<rows-1;r++){
    const base=r*cols
    for(let c=1;c<cols-1;c++){
      const i=base+c
      if(!road[i]||!open[i])continue
      if(
        road[i-1]&&open[i-1]&&
        road[i+1]&&open[i+1]&&
        road[i-cols]&&open[i-cols]&&
        road[i+cols]&&open[i+cols]
      )road[i]=2
    }
  }
  return true
}

// 禁止斜穿墙角时，8 邻域连通块与 4 邻域完全等价。预先标号可避免 A* 搜向孤立死角。
function labelRegions(open,cols,rows){
  const count=cols*rows,region=new Int32Array(count),queue=new Int32Array(count)
  let id=0
  for(let i=0;i<count;i++){
    if(!open[i]||region[i])continue
    region[i]=++id
    queue[0]=i
    for(let h=0,t=1;h<t;h++){
      const p=queue[h],c=p%cols
      if(c>0&&open[p-1]&&!region[p-1]){region[p-1]=id;queue[t++]=p-1}
      if(c+1<cols&&open[p+1]&&!region[p+1]){region[p+1]=id;queue[t++]=p+1}
      if(p>=cols&&open[p-cols]&&!region[p-cols]){region[p-cols]=id;queue[t++]=p-cols}
      if(p+cols<count&&open[p+cols]&&!region[p+cols]){region[p+cols]=id;queue[t++]=p+cols}
    }
  }
  return region
}

// 只在首个落点时建立街景通行网格。支持可配大边界，用 A* 绕障，起终点保留精确坐标。
export function walkingMap(town,bounds){
  const def=city.bounds??{left:-30,right:25,top:-20,bottom:20}
  const left=bounds?.left??def.left,right=bounds?.right??def.right,top=bounds?.top??def.top,bottom=bounds?.bottom??def.bottom
  if(!(right>left&&bottom>top))throw new RangeError('寻路边界无效')
  const area=(right-left)*(bottom-top)
  const scale=bounds?.scale??(area>150000?1.5:area>40000?2:area>4000?4:8)
  if(!(scale>0))throw new RangeError('寻路分辨率须大于 0')
  const cols=Math.round((right-left)*scale)+1,rows=Math.round((bottom-top)*scale)+1,count=cols*rows
  const grid={left,right,top,bottom,scale,cols,rows}
  const col=x=>Math.round((x-left)*scale),row=z=>Math.round((z-top)*scale)
  const point=i=>[left+(i%cols)/scale,top+Math.floor(i/cols)/scale]
  const index=([x,z])=>{
    const a=col(x),b=row(z)
    return a>=0&&a<cols&&b>=0&&b<rows?a+b*cols:-1
  }
  const open=new Uint8Array(count).fill(1)
  const road=new Uint8Array(count)
  maskWater(open,bounds?.city===undefined?city:bounds.city,grid)
  maskTown(open,town,grid)
  const hasRoads=extractRoads(open,road,town,grid,point)
  const region=labelRegions(open,cols,rows)
  const allowed=p=>{const i=index(p);return i>=0&&open[i]===1}
  const onRoad=p=>{const i=index(p);return i>=0&&open[i]===1&&road[i]>0}
  function clearWith(a,b,pred){
    const [x,z]=a,[u,v]=b
    const n=Math.ceil(Math.hypot(u-x,v-z)*scale*3)
    for(let i=0;i<=n;i++){
      const pt=i===0?a:i===n?b:[x+(u-x)*(i/n),z+(v-z)*(i/n)]
      if(!pred(pt))return false
    }
    return true
  }
  const clear=(a,b)=>clearWith(a,b,allowed)
  const clearRoad=(a,b)=>clearWith(a,b,onRoad)
  function nearestOpen([x,z],rid=0){
    const cx=Math.max(0,Math.min(cols-1,col(x))),cz=Math.max(0,Math.min(rows-1,row(z)))
    const maxR=Math.max(cx,cols-1-cx,cz,rows-1-cz)
    const ox=Math.max(0,left-x,x-right),oz=Math.max(0,top-z,z-bottom),outSq=ox*ox+oz*oz
    let best=-1,min=Infinity,limit=maxR
    const test=(a,b)=>{
      const i=a+b*cols
      if(rid?region[i]!==rid:!open[i])return
      const dx=left+a/scale-x,dz=top+b/scale-z,d=dx*dx+dz*dz
      if(d<min){best=i;min=d;limit=Math.min(maxR,Math.ceil(Math.sqrt(Math.max(0,d-outSq))*scale)+1)}
    }
    test(cx,cz)
    for(let r=1;r<=limit;r++){
      const x0=Math.max(0,cx-r),x1=Math.min(cols-1,cx+r)
      const z0=Math.max(0,cz-r),z1=Math.min(rows-1,cz+r)
      if(cz-r>=0)for(let a=x0;a<=x1;a++)test(a,cz-r)
      if(cz+r<rows)for(let a=x0;a<=x1;a++)test(a,cz+r)
      if(cx-r>=0)for(let b=z0+1;b<z1;b++)test(cx-r,b)
      if(cx+r<cols)for(let b=z0+1;b<z1;b++)test(cx+r,b)
    }
    return best
  }
  const parents=new Int32Array(count),seen=new Uint32Array(count),closed=new Uint32Array(count),gScore=new Float32Array(count)
  let run=0,heapCap=Math.min(Math.max(256,count),16384),heapNode=new Int32Array(heapCap),heapF=new Float32Array(heapCap),heapSize=0
  function push(node,f){
    if(heapSize===heapCap){
      heapCap*=2
      const n=new Int32Array(heapCap),v=new Float32Array(heapCap)
      n.set(heapNode);v.set(heapF);heapNode=n;heapF=v
    }
    let i=heapSize++
    while(i>0){
      const p=(i-1)>>1
      if(heapF[p]<=f)break
      heapNode[i]=heapNode[p];heapF[i]=heapF[p];i=p
    }
    heapNode[i]=node;heapF[i]=f
  }
  function pop(){
    const top=heapNode[0],n=--heapSize
    if(n>0){
      const node=heapNode[n],f=heapF[n]
      let i=0
      while(true){
        const l=(i<<1)+1,r=l+1
        let s=i
        if(l<n&&heapF[l]<f)s=l
        if(r<n&&heapF[r]<(s===i?f:heapF[s]))s=r
        if(s===i)break
        heapNode[i]=heapNode[s];heapF[i]=heapF[s];i=s
      }
      heapNode[i]=node;heapF[i]=f
    }
    return top
  }
  const SQRT2=Math.SQRT2,D2=SQRT2-1
  const DX=new Int8Array([1,-1,0,0,1,-1,1,-1]),DZ=new Int8Array([0,0,1,-1,1,1,-1,-1])
  const DC=new Float32Array([1,1,1,1,SQRT2,SQRT2,SQRT2,SQRT2])
  const DO=new Int32Array([1,-1,cols,-cols,cols+1,cols-1,1-cols,-1-cols])
  const stats={queries:0,lastExpanded:0,cells:count}
  function path(from,to){
    if(hasRoads?clearRoad(from,to):clear(from,to))return [from,to]
    const start=allowed(from)?index(from):nearestOpen(from)
    if(start<0)return [from]
    const rid=region[start]
    const target=index(to)
    // 点到水、建筑、越界或孤立远景时，只在同一连通块内取离点击点最近的可达格。
    const exact=target>=0&&region[target]===rid
    const goal=exact?target:nearestOpen(to,rid)
    if(goal<0)return [from]
    if(++run===0){seen.fill(0);closed.fill(0);run=1}
    const tc=goal%cols,tr=(goal-tc)/cols
    const sc=start%cols,sr=(start-sc)/cols
    const adx0=Math.abs(sc-tc),adz0=Math.abs(sr-tr)
    heapSize=0
    seen[start]=run
    gScore[start]=0
    parents[start]=start
    push(start,(adx0>adz0?adx0+D2*adz0:adz0+D2*adx0)*1.001)
    let expanded=0
    while(heapSize>0){
      const p=pop()
      if(closed[p]===run)continue
      closed[p]=run
      expanded++
      if(p===goal)break
      const pc=p%cols,pr=(p-pc)/cols,gp=gScore[p]
      for(let k=0;k<8;k++){
        const dx=DX[k],dz=DZ[k],nc=pc+dx,nr=pr+dz
        if(nc<0||nc>=cols||nr<0||nr>=rows)continue
        const j=p+DO[k]
        if(!open[j]||closed[j]===run)continue
        if(k>=4&&(!open[p+dx]||!open[j-dx]))continue
        const w=!hasRoads?1:road[j]===2?1:road[j]===1?1.15:6
        const ng=gp+DC[k]*w
        if(seen[j]!==run||ng<gScore[j]){
          seen[j]=run;gScore[j]=ng;parents[j]=p
          const adx=nc>tc?nc-tc:tc-nc,adz=nr>tr?nr-tr:tr-nr
          push(j,ng+(adx>adz?adx+D2*adz:adz+D2*adx)*1.001)
        }
      }
    }
    stats.queries++;stats.lastExpanded=expanded
    const reverse=[exact?to:point(goal)]
    if(goal!==start){
      for(let j=parents[goal];j!==start;j=parents[j])reverse.push(point(j))
    }
    const points=[from]
    for(let i=reverse.length-1;i>=0;){
      const anchor=points.at(-1)
      let floor=0
      let canLine=clear
      if(hasRoads){
        if(onRoad(anchor)){
          canLine=clearRoad
        }else{
          for(let k=i;k>=0;k--){
            if(onRoad(reverse[k])){floor=k;break}
          }
        }
      }
      let best=i
      if(canLine(anchor,reverse[floor]))best=floor
      else{
        let step=1
        while(best-step>=floor&&canLine(anchor,reverse[best-step])){best-=step;step<<=1}
        let lo=Math.max(floor,best-step),hi=best
        while(lo+1<hi){
          const mid=(lo+hi)>>1
          if(canLine(anchor,reverse[mid]))hi=mid
          else lo=mid
        }
        best=hi
      }
      points.push(reverse[best])
      i=best-1
    }
    return points
  }
  const snap=p=>{
    if(allowed(p))return p
    const i=nearestOpen(p)
    return i>=0?point(i):p
  }
  return {path,allowed,onRoad,clear,snap,bounds:grid,stats}
}

export function stroll(points,energy){
  const route=journey(points)
  const distance=Math.min(route.length,energy*WALK_UNITS_PER_ENERGY)
  const end=route.sample(distance/route.length)
  const steps=[points[0]]
  let remaining=distance
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i]
    remaining-=Math.hypot(u-x,v-z)
    if(remaining<=0)break
    steps.push(points[i])
  }
  steps.push([end.x,end.z])
  // 按 design/suzhou-scale.md 分段平滑步速：巷内 4.6 u/s，长途升至 7.5 u/s。
  const speed=4.6+2.9*Math.min(1,Math.max(0,distance-18)/42)
  return {...journey(steps),points:steps,tired:distance<route.length,duration:Math.max(220,distance/speed*1000)}
}
