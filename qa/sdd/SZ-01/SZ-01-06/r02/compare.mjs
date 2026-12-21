// Run from the repository root. Compare the unmodified first-round probe against archived failures.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const path='qa/sdd/SZ-01/SZ-01-06/'
const read=round=>JSON.parse(readFileSync(path+round+'/ground.json','utf8'))
const before=read('r01'),after=read('r02')
const fresh=JSON.parse(execFileSync(process.execPath,[path+'r01/ground.mjs'],{encoding:'utf8'}))
assert.deepEqual(fresh,after)
assert.deepEqual(Object.keys(before.rows),Object.keys(after.rows))
assert.equal(before.failures.length,11)
assert.deepEqual(after.failures,[])
const rows=Object.entries(after.rows).map(([id,row])=>{
  const old=before.rows[id]
  for(const k of ['x','z','yaw','walking','forward'])assert.deepEqual(row[k],old[k])
  const previous=old.feet.map(f=>f.gap)
  const current=row.feet.map(f=>f.gap)
  const supportError=Math.min(...current.map(Math.abs))
  assert(supportError<1e-6&&Math.min(...current)>-1e-6,id)
  if(!row.walking)assert(current.every(n=>Math.abs(n)<1e-6),id)
  return {id,previous,current,supportError}
})
console.log(JSON.stringify({samples:rows.length,maxSupportError:Math.max(...rows.map(r=>r.supportError)),rows},null,2))
