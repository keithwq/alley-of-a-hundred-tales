// Read-only SDD helper. Run from the repository root. No model or network access.
import {existsSync, readFileSync, realpathSync} from 'node:fs'
import {isAbsolute, relative} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const base = 'docs/sdd/'
const queue = base+'tasks.md'
const limit = 12000
const size = text => [...text].length
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n').trimEnd()

export function parseQueue(text) {
  const cards = new Map()
  let header, group, heading, running
  for (const line of text.split('\n')) {
    if (line.startsWith('## ')) {
      group = line.split(' ')[1]
      assert(/^[A-Z]+-\d{2}$/.test(group),'包号格式错误')
      heading = [line]
      header = null
    } else if (line.startsWith('| 卡号')) {
      header = [...heading,line]
    } else if (line.startsWith('|---')) {
      assert(header,'缺少队列表头')
      header.push(line)
    } else if (line.startsWith('|')) {
      const fields = line.slice(1,-1).split('|').map(s=>s.trim())
      const [link,title,depends,state,owner,receipt,note] = fields
      const id = link.match(/^\[([A-Z]+-\d{2}-\d{2})\]/)?.[1]
      assert(header && line.endsWith('|') && fields.length===7 && fields.every(Boolean),'队列列数或表头错误')
      const path = group+'/cards/'+id+'.md'
      assert(id?.startsWith(group+'-') && link==='['+id+']('+path+')' && !cards.has(id),'卡号重复或链接错误 '+link)
      const deps = depends==='-' ? [] : depends.split(',').map(key=>cards.get(key.trim()))
      assert(deps.every(Boolean),id+' 前置不存在或顺序错误')
      assert(['DRAFT','PENDING','RUNNING','BLOCKED','PASS','STALE'].includes(state),id+' 状态错误')
      assert(size(note)<=240,id+' 交接超过 240 字符')
      if (state==='RUNNING') {
        assert(!running,'只能有一张 RUNNING 卡')
        running = id
      }
      if (state==='RUNNING' || state==='PASS') {
        assert(owner!=='-' && deps.every(d=>d.state==='PASS'),id+' 未登记执行者或前置未通过')
      }
      if (state==='PASS') {
        const file = receipt.match(/^\[[^\]]+\]\(\.\.\/\.\.\/([^)]+)\)$/)?.[1]
        assert(file?.startsWith('qa/sdd/'+group+'/'+id+'/') && /\/r\d{2,}\/receipt\.md$/.test(file)
          && !file.includes('..') && existsSync(file) && read(file) && note!=='-',id+' 缺少回执或短交接')
      }
      cards.set(id,{group,id,title,state,path,line,header,deps})
    } else if (heading && !header && line) heading.push(line)
  }
  assert(cards.size || (!group && /^# (?:18city|双面苏州|水巷百事) 唯一任务队列/.test(text)),'未找到任务卡')
  return [...cards.values()]
}

export function current(cards) {
  return cards.find(c=>c.state==='RUNNING') ?? cards.find(c=>!['DRAFT','PASS'].includes(c.state))
}

function excerpt(spec, load) {
  const [file,from,to,...rest] = spec.split(' | ')
  assert(from && to && !rest.length && /^(src|maps|clay|docs|tools|tests|design)\/[\w./-]+\.(mjs|md|css|html|json)$|^package\.json$/.test(file)
    && !file.includes('..') && !file.startsWith(base),'片段路径或范围错误 '+spec)
  const real = relative(realpathSync('.'),realpathSync(file))
  assert(!isAbsolute(real) && !real.startsWith('..'),'片段越出仓库')
  const lines = load(file).split('\n')
  function index(prefix) {
    const hits = lines.flatMap((s,i)=>s.trimStart().startsWith(prefix)?[i]:[])
    assert(hits.length===1,'片段边界缺失或不唯一 '+file+' '+prefix)
    return hits[0]
  }
  const a = from==='^'?0:index(from), b = to==='$'?lines.length:index(to)
  assert(a<b,'片段为空或顺序错误 '+spec)
  return file+' L'+(a+1)+'–'+b+'\n'+lines.slice(a,b).join('\n')
}

export function context(card,load=read) {
  const path = base+card.path
  const body = load(path)
  assert(size(body)<=1000,'卡正文超过 1000 字符')
  for (const key of ['# '+card.id+' · ','目标','可写','不做','验证与证据','交接']) {
    assert(body.split('\n').some(line=>line.startsWith(key) && line.slice(key.length).trim()),'缺少 '+key)
  }
  const criteria = [...body.matchAll(/^(\d+)\. \S/gm)]
  assert(criteria.length>=3 && criteria.length<=5 && criteria.every(([_,n],i)=>+n===i+1),'需要 3 至 5 条连续编号验收')
  const blocks = [...body.matchAll(/^```context\n([\s\S]*?)^```$/gm)]
  assert.equal(blocks.length,1,'需要一个 context 块')
  const specs = blocks[0][1].split('\n').map(s=>s.trim()).filter(Boolean)
  assert(specs.length<=4,'超过 4 个片段')
  const rules = ['AGENTS.md','agent.md'].filter(existsSync).concat('docs/SPEC.md')
  const preRead = rules.reduce((sum,path)=>sum+size(load(path)),0)
  const rows = [...card.header,...card.deps.map(d=>d.line),card.line].join('\n')
  const spec = base+card.group+'/spec.md'
  const block = (source,content) => '── '+source+' ──\n'+content
  const brief = [block(queue,rows),block(path,body),...specs.map(s=>excerpt(s,load))].join('\n\n')
  const text = [block(base+'RUN.md',load(base+'RUN.md')),block(spec,load(spec)),brief].join('\n\n')
  const total = preRead+size(text)
  assert(total<=limit,'启动文本 '+total+' 超过 '+limit+'，请拆卡或缩小片段')
  return {text,brief,total,summary:card.id+' '+card.state+' · '+total+'/'+limit+' 字符（含已读规则 '+preRead+'） · '+specs.length+' 段'}
}

function main(arg,mode) {
  const compact = mode==='--brief'
  assert(process.argv.length<=4 && (!mode || (arg!=='--check' && compact)),'用法 node tools/card.mjs [--check 或 卡号 [--brief]]')
  const cards = parseQueue(read(queue))
  const next = current(cards)
  if (!arg) {
    if (!next) return console.log('暂无执行卡。草案 '+cards.filter(c=>c.state==='DRAFT').length+' 张。')
    const ready = next.deps.every(d=>d.state==='PASS') && ['PENDING','RUNNING'].includes(next.state)
    return console.log(next.id,next.title,next.state,ready?'核对授权与前置证据后接续':'先处理阻塞、失效或未通过的前置')
  }
  const check = arg==='--check'
  const targets = check ? cards : cards.filter(c=>c.id===arg)
  assert(targets.length,'未知卡号 '+arg)
  for (const c of targets) {
    try {
      const {summary,text,brief} = context(c)
      console.log(summary)
      if (!check) console.log('只读材料。执行范围以用户授权和队列为准。\n\n'+(compact?brief:text))
    } catch(e) {
      console.error(c.id,e.message)
      process.exitCode=1
    }
  }
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try { main(process.argv[2],process.argv[3]) }
  catch(e) { console.error(e.message); process.exitCode=1 }
}
