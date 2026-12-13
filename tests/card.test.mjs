import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseQueue, current, context} from '../tools/card.mjs'

const table = '## SX-09 · 测试包\n| 卡号 | 结果 | 前置 | 状态 | 人员 | 回执 | 交接 |\n|---|---|---|---|---|---|---|\n'
function row(n,state='DRAFT',dep='-',note='-') {
  const id = 'SX-09-0'+n
  return '| ['+id+'](SX-09/cards/'+id+'.md) | 测试'+n+' | '+dep+' | '+state+' | 测试者 r01 | - | '+note+' |\n'
}

test('SDD 当前队列中每张卡都可单独组装且不超预算',()=>{
  const cards = parseQueue(readFileSync('docs/sdd/tasks.md','utf8').replaceAll('\r\n','\n'))
  for(const c of cards) assert(context(c).total<=12000)
})

test('SDD 草案不会续跑，允许续接原卡，拒绝越过前置或并发写入',()=>{
  assert.equal(current(parseQueue('# 18city 唯一任务队列\n\n已归档')),undefined)
  assert.equal(current(parseQueue(table+row(1))),undefined)
  assert.equal(current(parseQueue(table+row(1,'PENDING')+row(2,'RUNNING'))).id,'SX-09-02')
  assert.equal(current(parseQueue(table+row(1,'BLOCKED')+row(2,'PENDING'))).state,'BLOCKED')
  assert.throws(()=>parseQueue(table+row(1)+row(2,'RUNNING','SX-09-01')),/前置未通过/)
  assert.throws(()=>parseQueue(table+row(1,'RUNNING')+row(2,'RUNNING')),/只能有一张/)
  assert.throws(()=>parseQueue(table+row(1,'PASS')),/回执/)
  assert.throws(()=>parseQueue(table+row(1)+row(1)),/重复/)
  assert.throws(()=>parseQueue(table+row(1,'DRAFT','SX-09-02')),/前置不存在/)
  assert.throws(()=>parseQueue(table+row(1,'PENDING','-','长'.repeat(241))),/交接超过/)
})

const plan = table+row(1,'PENDING','-','旧记录')+row(2,'PENDING','SX-09-01','上游接口')+row(3,'PENDING','SX-09-02','中断点')
const target = parseQueue(plan)[2]
const slice = 'package.json | start | end'
const fixture = '# SX-09-03 · 测试\n目标 一\n可写 二\n不做 三\n```context\n'+slice+'\n```\n1. a\n2. b\n3. c\n验证与证据 x\n交接 y'
function assemble(body=fixture,source='忽略\n  start\n需要\nend\n略过',spec='包') {
  return context(target,file=>{
    if(file.endsWith('/cards/SX-09-03.md'))return body
    assert(!file.includes('/cards/'),'误读了其他卡')
    if(file==='package.json')return source
    if(file.endsWith('/spec.md'))return spec
    return '公共规则'
  })
}

test('SDD 续接只带本行、直接前置、指定的源码片段',()=>{
  const {text,brief}=assemble()
  assert(!brief.includes('公共规则') && text.includes('公共规则'))
  assert(brief.includes('中断点') && brief.includes('需要'))
  assert.match(text,/上游接口/)
  assert.match(text,/中断点/)
  assert.match(text,/需要/)
  assert.doesNotMatch(text,/旧记录|忽略|略过/)
})

test('SDD 拒绝卡片、片段和总量超限以及失效锚点',()=>{
  assert.throws(()=>assemble(fixture+'超'.repeat(1000)),/正文超过/)
  assert.throws(()=>assemble(fixture.replace(slice,Array(5).fill(slice).join('\n'))),/超过 4/)
  assert.throws(()=>assemble(fixture,undefined,'超'.repeat(12000)),/启动文本/)
  assert.throws(()=>assemble(fixture,'start\nstart\nend'),/不唯一/)
  assert.throws(()=>assemble(fixture,'start'),/边界缺失/)
  assert.throws(()=>assemble(fixture,'end\nstart'),/顺序错误/)
  assert.throws(()=>assemble(fixture.replace('package.json','../package.json')),/路径/)
  assert.throws(()=>assemble(fixture.replace('2. b','')),/连续编号/)
})
