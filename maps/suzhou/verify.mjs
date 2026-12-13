import {graph,route} from './city.mjs'
export function verify(c){
  const s=c.streets,w=c.water
  const expected=[['悬桥巷','众安桥'],['大儒巷','积庆桥'],['钮家巷','寿安桥']]
  if(c.lanes.length!==3||expected.some(([a,b],i)=>c.lanes[i]?.name!==a||c.lanes[i].bridge!==b||(i>0&&c.lanes[i-1].z>=c.lanes[i].z)))throw Error('平江三组巷桥不符')
  const sites=c.sites
  const xs=[s.renmin,sites.shop.x,s.lindun,w.pingjiang[0],s.pingjiang,sites.wall.x,w.moat[0],s.donghuan,sites.gate.x,w.lakeWest]
  if(xs.some((n,i)=>!Number.isFinite(n)||i>0&&xs[i-1]>=n))throw Error('东西方位有误')
  if(((!c.birth||c.birth==='gusu')&&!(sites.home.z<s.guanqian))||!(sites.shop.z===s.guanqian&&sites.studio.x===s.pingjiang&&sites.studio.z===c.lanes[1].z&&s.guanqian<s.ganjiang&&s.ganjiang<w.ganjiang[0]))throw Error('路口错位')
  const {v,edges}=graph(c)
  for(const {a,b,name} of edges){
    const [x,z]=v[a],[u,t]=v[b]
    for(const [cx,width] of [w.pingjiang,w.moat]){
      if(Math.abs(x-cx)<=width/2||Math.abs(u-cx)<=width/2)throw Error('节点落水')
      if((x-cx)*(u-cx)>=0)continue
      const ok=cx===w.pingjiang[0]?c.lanes.some(l=>l.bridge===name&&l.z===z):name==='相门桥'&&z===s.ganjiang
      if(!ok||z!==t)throw Error('无桥过河')
    }
  }
  for(const a in sites)for(const b in sites)route(a,b,c)
}
