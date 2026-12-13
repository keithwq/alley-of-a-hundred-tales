import {clayKit,recipe,randomSource} from '../../clay/kit.mjs'
import {city} from './city.mjs'
import {architecture} from './buildings.mjs'
const {cream,gold,teal,red,ink,greens}=recipe.source.clay,p=recipe.suzhou.palette
const pi=Math.PI

export function model(c=city,plots){
  const kit=clayKit(),{box,ball,rod,hoop}=kit
  const {house:drawHouse,tower:drawTower,gate,cityWall,roof}=architecture(kit)
  // 以瓦垄管径与屋檐外缘测量楼间净距，普通高楼按最宽的基座测量。
  function house(x,z,w,d,...rest){
    plots?.push({kind:'house',x,z,w:w+.45+.362,d:d+.62+.362})
    drawHouse(x,z,w,d,...rest)
  }
  function tower(x,z,w,d,...rest){
    plots?.push({kind:'tower',x,z,w:w+.22,d:d+.25})
    drawTower(x,z,w,d,...rest)
  }
  const rand=randomSource()
  const {water:W,streets:S,sites}=c
  const from=(a)=>a[Math.floor(rand()*a.length)]
  const between=(a,b)=>(b+a)*.5
  const hwy=S.ganjiang
  function slab(col,x1,x2,z1,z2,y=0){
    box(col,between(x1,x2),y-.36,between(z1,z2),x2-x1,.72,z2-z1,.12)
  }
  const left=([x,w])=>x-w/2,right=([x,w])=>x+w/2
  slab(p.aqua,-75,75,-60,60,-.32)
  slab(p.lake,W.lakeWest-.08,85,-60,60,-.29)
  slab(p.path,-75,left(W.pingjiang),-60,left(W.ganjiang))
  slab(p.path,right(W.pingjiang),left(W.moat),-60,left(W.ganjiang))
  slab(p.path,-75,left(W.moat),right(W.ganjiang),60)
  slab(p.path,right(W.moat),W.lakeWest,-60,60)
  // 两岸驳石、波纹及睡莲
  function ripple(x,z,y=-.287){
    ball('#a4e3cc',x,y,z,.09+rand()*.26,.026,.049)
  }
  for(const [x,w] of [W.pingjiang,W.moat]){
    for(let i=-34;i<=32;i++){
      if(x===W.pingjiang[0]&&i>=11)break
      for(const sign of [-1,1]){
        if(x===W.moat[0]&&sign===-1&&i===12)continue
        box(from(['#cca989','#ddbb97','#dfc09c']),x+sign*w/2,-.17,i,.31,.46,.98)
      }
      for(let j=0;j<3;j++)ripple(x+(rand()-.5)*(w-.76),i+rand()-.5)
      if(rand()>.58){
        const a=x-w*.3
        ball(teal,a,-.26,i,.27,.053,.18)
        ball('#ff9386',a,-.18,i,.094)
      }
    }
  }
  for(let i=0;i<320;i++)ripple(25+rand()*25,rand()*60-30,-.25)
  for(let i=-36;i<36;i++){
    box(p.stone,W.lakeWest,-.09,i,.46,.47,.99)
    if(i%2===0)rod(cream,W.lakeWest,.37,i,.12,.7)
    box('#f5d9aa',W.lakeWest,.52,i,.1,.12,1.02)
  }
  for(let i=-42;i<5;i++)ripple(i,12+(rand()-.5))
  function street(x,z,w,d,col=p.road,h=.04){
    box(col,x,h-.057,z,w,.114,d,.05)
  }
  for(const [x,w] of [[S.renmin,3.3],[S.lindun,2.5],[S.donghuan,3.5]]){
    street(x,-14,w,50)
    street(x,28,w,29)
    for(let z=-29;z<=28;z+=2){
      if(Math.abs(z-hwy)<4)continue
      box(cream,x,.061,z,.086,.014,.92)
    }
  }
  street(-19,S.guanqian,11.9,2.71,'#e4b690')
  for(let i=0;i<12;i++)box('#f6d4a2',-24.5+i,.049,0,.96,.023,2.36)
  street(-21,hwy,88,2.57,p.road,.08)
  street(-20,14,50,2.25,p.road,.07)
  for(let x=-42;x<23;x+=2)box('#fff0bb',x,.1,hwy,.9,.02,.1)
  for(const x of [-26,-12,12])for(let j=-2;j<=2;j++)box(cream,x+j*.43,.105,hwy-1,.27,.035,.45)
  function bridge(x,z,w,d,modern=false){
    box(p.stone,x,-.03,z,w+.55,.31,d,.12)
    const n=modern?6:4
    for(const sign of [-1,1]){
      const zz=z+sign*(d/2-.076)
      for(let i=0;i<=n;i++){
        const a=x+(i/n-.5)*(w+.32)
        box('#e6be93',a,.36,zz,.18,.55,.18)
        ball(cream,a,.67,zz,.116)
      }
      box(cream,x,.48,zz,w+.38,.12,.146)
      box('#ce9c76',x,.23,zz,w+.38,.22,.13)
    }
  }
  c.lanes.forEach(({z},i)=>{
    street(-8.5,z,5.75,1.35,'#ddb894')
    for(let j=0;j<7;j++)box('#f1d7b2',-10.58+j*.77,.05,z,.74,.03,1.12)
    bridge(W.pingjiang[0],z,W.pingjiang[1],i===1?1.66:1.36)
  })
  bridge(W.moat[0],hwy,W.moat[1],2.87,true)
  street(W.moat[0],hwy,W.moat[1]+.45,2.41,p.road,.145)
  street(S.pingjiang,-10,1.56,39,'#e2bd91')
  street(20,7.56,1.92,4.4,'#efbc8c')
  // 姑苏住宅、商业街与河岸画铺，入口朝向相连的步道
  house(sites.home.x,-10.22,3.86,3.15,2.51,null,'#ffe1b2')
  house(-23,-10.37,2.64,2.47,2.17)
  house(-22.37,6.1,2.93,2.18,2.14,null,'#ffdfbc')
  house(-15.64,6.21,2.79,2.21,2.18)
  house(sites.shop.x,-2.25,3,2.22,2.79,red,'#ffd888')
  house(-23.29,-2.25,2.39,1.99,2.37,teal)
  house(-14.71,-2.25,2.39,1.99,2.44,gold,'#ffce98')
  house(-8.47,-3.22,3.15,2.16,2.07)
  house(-8.23,7.47,2.95,1.84,2)
  house(-8.74,-8.83,2.71,2.01,2.11)
  house(2.31,-14.61,2.94,2.32,2.17)
  house(1.24,-7.84,2.81,2.31,2.42)
  house(2.12,-2.13,2.82,1.98,2.35,teal)
  cityWall(4.45,4.98)
  gate(sites.gate.x,1.65)
  for(const [x,z,w,d,n,tint] of [
    [15.84,-4.88,2.77,2.94,7,p.mint],[20.91,-4.95,3.46,3.24,8,'#549da8'],
    [17.01,-10.44,3.43,3.47,10,'#91cebf'],[22.05,-12.06,3.04,2.88,6,'#54a5a1'],
    [15.5,4.95,2.84,3.24,3,'#85caba'],[22.94,6.87,2.1,2.73,2,'#66adaa']
  ])tower(x,z,w,d,n,tint)
  // 画面向外延展，不把街廓堆在悬空底座上。
  for(let row=-4;row<=4;row++)for(let col=-4;col<=5;col++){
    const x=col*5-9,z=row*5.3+.84
    if(z>13&&z<16)continue
    if(x>-26&&z<15&&z>-18)continue
    if((x<-27&&row%3===0)||(z>16&&col%3===0)||(x===1&&z<0))continue
    if(x>5&&x<14||x>-6&&x<-2&&z<12)continue
    if((row*2+col)%4===0)continue
    if(x<7)house(x,z,2.92,2.41,2.08+rand()*.45)
    else tower(x,z,3.07,2.96,3+Math.floor(rand()*4),from([p.mint,'#6da2ad']))
  }
  // 园林有水、石和廊亭
  slab('#adca54',-10.8,-5.26,-18,-11.95,.06)
  ball(p.aqua,-8.14,.086,-14.01,2.52,.096,1.76)
  for(const dx of [-.68,.68])for(const dz of [-.57,.57])rod(red,-8.46+dx,1.14,-14.5+dz,.1,1.89)
  box(p.stone,-8.46,.22,-14.5,2,.34,1.81)
  roof(-8.46,2.01,-14.5,2.66,2.48,.96,p.jade,.38)
  ball(gold,-8.46,3.17,-14.5,.17)
  for(let i=0;i<9;i++)ball('#a89a86',-6.38+rand()*.56,.34,-14.6+rand()*2.15,.36,.35+rand()*.87,.35)
  function shrub(x,z,s){
    const h=from(greens)
    for(let i=0;i<3;i++)ball(h,x+s*(i-1)*.42,s*.28,z,s*.46,s*(i===1?.53:.36),s*.48)
    const color=from(['#ff7367','#ffb543','#ff909a',cream])
    for(let i=0;i<4;i++){
      const a=x+s*(rand()-.5),b=z+s*(.1+rand()*.28)
      const h=s*(.61+rand()*.19)
      for(let k=0;k<5;k++){
        const u=k*pi*.4
        ball(color,a+Math.sin(u)*.096*s,h+Math.cos(u)*.082*s,b,.081*s)
      }
      ball(gold,a,h,b+.07*s,.07*s)
    }
  }
  function tree(x,z,s=1,willow=false){
    ball('#a1bc4e',x,.071,z,.95*s,.15,.82*s)
    rod('#8d532c',x,.89*s,z,.144*s,1.74*s)
    const hue=from(greens)
    for(let i=0;i<6;i++){
      const a=i*1.257
      const xx=x+s*(i===5?0:.58*Math.cos(a)),zz=z+s*(i===5?0:.52*Math.sin(a))
      ball(i===5?'#aec441':hue,xx,s*(i===5?2.38:1.91+rand()*.16),zz,s*(.6+rand()*.16),s*.73,s*.65)
      if(willow)for(let j=0;j<3;j++){
        const t=a+j*.33
        ball(from(greens),x+Math.cos(t)*s*.89,1.62*s,z+Math.sin(t)*s*.89,.13*s,(.71+rand()*.45)*s,.136*s,.083*Math.cos(t))
      }
    }
  }
  for(const z of [-17,-10.64,-7.14,-3.32,3.19,7.25,15.1,20]){
    tree(9.65,z,1.09);tree(24.25,z,.96)
    if(z<11){tree(-2.46,z,z===-3.32?.69:.81,true);if(z!==-7.14)tree(-5.55,z+.55,.64)}
    if(z>1||z<-11)tree(-24.74,z,.81)
  }
  for(const x of [-24,-21,-15,-11,-7,-2,1,4,11,17,23]){
    tree(x,15.47,1.08);if(x<-11||x>3&&x<6)tree(x,-13.6,1.06)
  }
  for(let i=0;i<36;i++){
    const x=from([-24.55,-13.6,-10.57,9.62,23.91])
    const z=rand()*23-14
    if(c.lanes.every(l=>Math.abs(z-l.z)>1))shrub(x,z,.71)
  }
  // 街心有花池、长凳和树阴，留出店门到路口的视线
  function bed(x,z,w,d){
    box('#d8a974',x,.108,z,w,.23,d,.108)
    box('#95b840',x,.222,z,w-.18,.15,d-.16,.07)
    for(let i=0;i<w-1;i++)shrub(x-w/2+i+.72,z+d*.28,.89)
  }
  bed(-19.08,3.49,9.61,1.85)
  for(const x of [-22.74,-16.19,-18.53])tree(x,3.32,.82)
  for(const x of [-21.04,-17.2]){
    box('#a66332',x,.25,1.92,1.6,.17,.5)
    box('#c48743',x,.54,2.11,1.56,.54,.12)
    for(const j of [-1,1])box(ink,x+j*.58,.18,1.92,.121,.29,.34)
  }
  for(const x of [-23.68,-20.94,-17.05,-13.9])shrub(x,.98,.87)
  // 住宅退让后的小院与沿河坐凳。低矮绿地保留门口到街巷的视线。
  function yard(x,z,w,d){
    box('#b5c961',x,.035,z,w,.14,d,.12)
    for(const side of [-1,1])box(p.stone,x,.12,z+side*(d/2-.07),w,.19,.15,.07)
    box('#a16744',x,.39,z,1.45,.17,.49)
    for(const side of [-1,1])box(p.cedar,x+side*.52,.22,z,.16,.28,.37)
    shrub(x-w*.33,z+.08,.63)
  }
  yard(-21.39,-5.94,4.69,1.98)
  yard(-15.51,-5.81,3.15,1.78)
  yard(-8.42,2.97,3.64,2.34)
  yard(2.36,-10.91,3.94,2.21)
  yard(15.2,.26,2.87,2.04)
  for(const [x,z,s] of [[-14.79,-10.46,.89],[-23.22,-6.13,.74],[-7.13,2.43,.69],[3.88,-11.63,.81],[14.53,-.2,.64]])tree(x,z,s)
  for(const [x,z,n] of [[-18,-8.22,6],[-22.93,-8.5,2],[1.29,-6.33,4],[16,6.85,2]]){
    for(let i=0;i<n;i++)box('#eed0a9',x,.05,z+i*.66,1.08,.11,.58,.083)
  }
  bed(1.05,2.24,3.44,2.03);tree(1.64,2.09,.84)
  for(const x of [-10,-7,-3,0,3,6,10,13,16,19,22,25]){
    if(x===6||x===25||x===-3)continue
    tree(x,21.1,.86+rand()*.47)
  }
  // 给离开街区视野的远景加上坡地和树丛，不作为可达地点
  for(const sign of [-1,1]){
    for(let i=0;i<52;i++){
      const x=-46+rand()*69,z=sign*(23+rand()*9)
      if(x>4&&x<9||sign<0&&x>-6&&x<-2)continue
      ball(from(greens),x,.04,z,2.48,rand()*1.19+.6,2.58)
      if(i%2)tree(x,z,1.24)
    }
    for(let i=0;i<24;i++){
      const x=-38+rand()*7,z=sign*rand()*24
      ball('#9dc24e',x,.08,z,1.42,.46,1.36);tree(x,z,1.12)
    }
  }
  for(const x of [-29,-9,21]){
    for(const z of [-16.05,17.16]){
      if(x===-9&&z<0)continue
      tree(x,z,.78)
    }
  }
  // 沿河石板与花团，院落里留有可识别的生活物件
  for(let i=-16;i<=8;i++){
    box(i%2?'#f8d4ab':'#edc291',-1.53,.048,i,1.54,.058,.956)
    if(Math.abs(i)%3===1&&i!==1&&i!==-1)shrub(-.53,i,.67)
  }
  for(const x of [14.39,17.69,21.85,23.21])shrub(x,7.95,.92)
  box(p.jade,16,1.03,6.83,1.13,1.82,.15)
  box(cream,16,1.87,7.04,1.74,.19,.65,.08,.12)
  box(p.window,16,1.23,6.94,.91,.94,.08)
  box(gold,16,.99,7,.065,1.67,.074)
  for(const x of [14.66,17.44])box('#cea379',x,.19,7.36,1.06,.29,.64)
  tree(14.3,7.76,.71)
  for(let i=0;i<9;i++)box('#a48a75',4.42,1.94,4.49-i*.81,.92,.27,.78)
  for(const z of [-14,-8.8,-4,1.56,5.52]){
    shrub(9.67,z+.53,.89);shrub(23.91,z+1.41,.78)
  }
  for(const z of [-5.97,-.01,5.49]){
    for(const sign of [-1,1]){
      shrub(-5.64,z+sign*.93,.68)
    }
  }
  for(const x of [-22.8,-15.08])shrub(x,7.71,.8)
  // 远景湿地延伸到取景区之外
  for(let i=-56;i<=56;i+=4.4){
    for(const x of [-26,-18,-10,0,12,20]){
      if(Math.abs(i)<26)continue
      ball('#9eba50',x,.04,i,4.91,1.06,4.25)
    }
  }
  // 游船和通勤巴士
  function boat(x,z){
    ball('#854431',x,-.17,z,.49,.29,1.57)
    box('#b56e40',x,.035,z,.82,.19,2.24)
    box(ink,x,.34,z,.71,.62,1.54)
    for(let j=-2;j<=2;j++)box('#d99341',x,.73,z+j*.33,.94,.26,.34,.125)
    for(const i of [-1,1])box(gold,x+i*.34,.43,z,.063,.38,1.51)
  }
  boat(-4,2.32);boat(7,-4.5);boat(28,4)
  function bus(x,z,col){
    box(col,x,.53,z,2.47,.83,1.07,.2)
    box(p.window,x,.78,z,2.46,.53,1.11,.17)
    box(cream,x,1.1,z,2.44,.21,1.11)
    for(let i=-1;i<=1;i++)box(cream,x+.54*i,.8,z,.059,.55,1.13)
    for(const s of [-1,1]){
      rod(ink,x+.76*s,.3,z,.23,1.15,0,pi/2)
      rod(cream,x+.76*s,.3,z,.12,1.18,0,pi/2)
    }
  }
  bus(7,10.36,teal);bus(-17,9.76,red);bus(-2,14,gold)
  for(let x=-21;x<23;x+=5.25){
    rod(ink,x,.78,8.43,.055,1.53)
    ball('#ffdc83',x,1.58,8.43,.173)
  }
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
