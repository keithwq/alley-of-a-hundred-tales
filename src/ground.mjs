import * as T from 'three'

// 从原场景的地块、路砖和桥板提取路面，按二维网格空间桶索引，
// 每次查脚底高度只检测所在格与大块底板，避免随建筑与铺装增多而线性全扫。
export function pavement(town,cell=4){
  if(!(cell>0))throw new RangeError('空间桶尺寸须大于 0')
  const buckets=new Map(),wide=[],matrix=new T.Matrix4()
  const key=(cx,cz)=>(cx+32768)*65536+(cz+32768)
  let tiles=0
  town.updateMatrixWorld(true)
  for(const batch of town.children){
    if(!batch.isInstancedMesh||!batch.name.startsWith('roll_'))continue
    const geometry=batch.geometry
    if(!geometry.boundingBox)geometry.computeBoundingBox()
    for(let i=0;i<batch.count;i++){
      batch.getMatrixAt(i,matrix)
      matrix.premultiply(batch.matrixWorld)
      const box=geometry.boundingBox.clone().applyMatrix4(matrix)
      // 城市基面 0，相门桥车道 0.145 为最高铺装。
      if(box.max.y<-.001||box.max.y>.15)continue
      const tile=new T.Mesh(geometry,batch.material)
      tile.matrixWorld.copy(matrix)
      const entry={tile,min:box.min,max:box.max}
      tiles++
      const x0=Math.floor(box.min.x/cell),x1=Math.floor(box.max.x/cell)
      const z0=Math.floor(box.min.z/cell),z1=Math.floor(box.max.z/cell)
      if((x1-x0+1)*(z1-z0+1)>64){wide.push(entry);continue}
      for(let cx=x0;cx<=x1;cx++)for(let cz=z0;cz<=z1;cz++){
        const k=key(cx,cz)
        let list=buckets.get(k)
        if(!list){list=[];buckets.set(k,list)}
        list.push(entry)
      }
    }
  }
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0),0,.32)
  const hits=[]
  const stats={tiles,buckets:buckets.size,wide:wide.length,cell,queries:0,checks:0}
  const scan=(pool,x,z)=>{
    stats.checks+=pool.length
    for(const {tile,min,max} of pool){
      if(x>=min.x&&x<=max.x&&z>=min.z&&z<=max.z)tile.raycast(ray,hits)
    }
  }
  const ground=(x,z)=>{
    ray.ray.origin.set(x,.3,z)
    hits.length=0
    stats.queries++
    scan(wide,x,z)
    const list=buckets.get(key(Math.floor(x/cell),Math.floor(z/cell)))
    if(list)scan(list,x,z)
    if(!hits.length)return 0
    let top=-Infinity
    for(const hit of hits)if(hit.point.y>top)top=hit.point.y
    return top
  }
  ground.stats=stats
  return ground
}
