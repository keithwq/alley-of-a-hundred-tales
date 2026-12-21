// 按街道折线的累计长度取点。yaw = 0 朝 +z，正转朝 +x。游戏分钟由 route 单独计算。
export function journey(points){
  const segments=[]
  let length=0
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i]
    const size=Math.hypot(u-x,v-z)
    if(!size)continue
    segments.push({x,z,u,v,size,start:length,yaw:Math.atan2(u-x,v-z)})
    length+=size
  }
  function sample(progress){
    const distance=length*(Number.isNaN(progress)?0:Math.min(1,Math.max(0,progress)))
    if(!length){
      const [x,z]=points[0]
      return {x,z,yaw:0,distance}
    }
    const {x,z,u,v,size,start,yaw}=segments.find(s=>distance<s.start+s.size)??segments.at(-1)
    if(distance===length)return {x:u,z:v,yaw,distance}
    const t=(distance-start)/size
    return {x:x+(u-x)*t,z:z+(v-z)*t,yaw,distance}
  }
  return {length,sample}
}
