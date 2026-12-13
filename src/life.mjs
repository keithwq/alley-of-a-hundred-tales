import {city,route,hometown} from '../maps/suzhou/city.mjs'

export const saveKey='18city/suzhou/sample/1'
export function wake(birth='gusu'){
  hometown(birth)
  return {version:1,birth,city:city.id,rev:0,day:1,at:480,place:'home',cash:36,energy:90,art:0,
    friends:0,offer:false,done:[],log:[],ending:''}
}
export const time=minutes=>String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')
export const status=s=>s.ending?'三日手记':s.done.length>=3?'回家过夜，或再去一处':s.offer?s.done.includes('studio')?'去相门歇脚，或回家':'回平江路，告诉阿禾这个好消息':s.art?'带着画稿，去东方之门面试':'去园林写生，或到平江路找阿禾'
export function tasks(s){
  return {
    shop:{title:'帮厨半班',mins:210,cash:42,energy:-32,story:'端了半天焖肉面，老板娘把最后一块酥肉挑进了我的碗里。'},
    garden:{title:'画一扇窗',mins:100,cash:-8,energy:-18,art:1,story:'画下花窗外斜斜的柳枝。第一张作品有了。'},
    studio:{title:s.offer?'和阿禾画新地图':'帮阿禾印画',mins:130,cash:12,energy:-21,art:1,friends:1,
      story:s.offer?'阿禾把我的面试信压在砚台下，说周末一起把老街画完。':s.friends?'第二张双色套印终于对齐了。阿禾在落款处添上了我的名字。':'阿禾推来一块梨木版。“这次别又临阵逃了。” 桥印歪了，我们笑了半天。'},
    wall:{title:'在城墙边歇脚',mins:55,cash:0,energy:24,story:'桥下一条船慢慢过去。十八岁那年，我好像从来没在这里坐过。'},
    gate:{title:s.offer?'去工作室试岗':'带作品面试',mins:s.offer?220:90,cash:s.offer?68:-6,energy:s.offer?-40:-16,offer:true,
      need:!s.art?'先去园林写生，或到平江路印一张画。':'',
      story:s.offer?'第一份设计稿印上了湖西的店招。':'面试官喜欢我笔下的苏州，把试岗通知递给了我。那封没打开的信，这次我读完了。'},
    home:{title:s.day<3?'回家过夜':'收好这三天的信',mins:0,cash:s.day===3?-30:0,energy:0,
      story:s.day===3?'三天过去了。房租交了，信也寄出去了。':'把今天夹进手账，定好明早八点的闹钟。'}
  }
}
export function preview(s,id){
  if(!Object.hasOwn(city.sites,id))throw Error('未知地点')
  const task=tasks(s)[id],path=route(s.place,id,hometown(s.birth))
  const end=s.at+path.minutes+task.mins
  let why=task.need||''
  if(s.ending)why='这段回忆已封存。'
  else if(s.done.includes(id))why='今天已经来过了，明早再来。'
  else if(id==='gate'&&!s.offer&&s.at+path.minutes>990)why='面试只签到下午四点半，下一班要趁早。'
  else if(id!=='home'&&end>1320)why='赶不上今晚十点收工，先回家吧。'
  else if(s.energy+task.energy<0)why='精力不够，去相门歇脚或回家过夜。'
  else if(id!=='home'&&s.cash+task.cash<0)why='手头的钱不够，去观前街帮厨吧。'
  return {id,rev:s.rev,task,path,end,why,energy:Math.min(task.energy,100-s.energy)}
}

export function choose(s,{id,rev}){
  if(s.rev!==rev)return s
  const {task,end,why,energy}=preview(s,id)
  if(why)return s
  const next={...s,rev:s.rev+1,place:id,at:end,cash:s.cash+task.cash,energy:s.energy+energy,art:s.art+(task.art||0),
    friends:s.friends+(task.friends||0),offer:s.offer||!!task.offer,done:[...s.done,id],
    log:[...s.log,{day:s.day,id,at:end,story:task.story}]}
  if(id==='home'){
    if(s.day<3)Object.assign(next,{day:s.day+1,at:480,energy:100,done:[]})
    else{
      next.ending=s.offer&&s.friends?'沿河的两份约定':s.offer?'湖西的第一份录用信':s.friends?'阿禾留给我的椅子':s.art?'纸上的一扇窗':'街坊的烟火'
      if(next.cash<0)next.log.at(-1).story='房租还差 '+(-next.cash)+' 币，记在账上。信里画了楼下的桂花。'
    }
  }
  return next
}

// 保存动作序列，按当前版本完整重放校验，避免用半份存档覆盖历史。
export function encode(s){
  return JSON.stringify({version:1,birth:s.birth,city:city.id,choices:s.log.map(x=>x.id)})
}
export function restore(text){
  const raw=JSON.parse(text)
  if(raw?.version!==1||raw.city!==city.id||!Array.isArray(raw.choices)||raw.choices.length>18)throw Error('存档版本或格式不符')
  let s=wake(raw.birth===undefined?'gusu':raw.birth)
  for(const id of raw.choices){
    if(typeof id!=='string')throw Error('未知操作')
    const n=choose(s,{id,rev:s.rev})
    if(n===s)throw Error('无效选择')
    s=n
  }
  return s
}
