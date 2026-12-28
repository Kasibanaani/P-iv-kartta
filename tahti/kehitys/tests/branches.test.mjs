import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newStore,extendSample} from '../src/demo.ts'
import {withTree,replace,treeNode,evaluate,allocation,assignWeights,toggleLock,append,preserveScores,historyValues} from '../src/tree.ts'
import {makeReader} from '../src/meters.ts'
import {distribute,redistribute,level} from '../src/distribution.ts'
import {ringRows,ringIds,track,fromGoal,toggleRing} from '../src/rings.ts'
import {copy,isEmpty,pack,unpack,reconcile} from '../src/vault.ts'
const date='2026-03-30'
const demo=()=>withTree(extendSample(newStore(date,true)))
const personal=()=>copy(withTree(newStore(date)))
test('A group distributes exactly 100.0 percent, respecting locks and empty pools',()=>{
  assert.deepEqual(distribute([1,1,1]),[334,333,333])
  assert.deepEqual(distribute([0,0]),[500,500])
  const ticks=[200,250,300,250],locks=[true,false,false,false]
  assert.deepEqual(redistribute(ticks,locks,0,50),ticks)
  assert.deepEqual(redistribute(ticks,locks,3,95),[200,0,0,800])
  assert.deepEqual(redistribute([200,0,0,800],locks,3,50),[200,150,150,500])
  assert.deepEqual(level(ticks,locks),[200,267,267,266])
  for(let n=1;n<80;n++){
    const start=distribute(Array.from({length:n},(_,i)=>(i+1)**2))
    const result=redistribute(start,start.map((_,i)=>i%5===1),0,n)
    assert.equal(result.reduce((a,b)=>a+b),1000)
    assert.ok(result.every(v=>Number.isInteger(v)&&v>=0))
  }
})
test('Replaying a weekly score uses the original rules but includes corrected past records',()=>{
  const yesterday='2026-03-29'
  const s={...demo(),days:{[yesterday]:{extra:{gym0:6}}}}
  const gym=treeNode(s.tree,'gym'),chest=treeNode(s.tree,'counter-gym0')
  assert.equal(evaluate(s,gym,yesterday).score,15)
  const tree=assignWeights(replace(s.tree,{...chest,goal:12}),'gym',[500,100,100,100,100,100])
  const live=preserveScores(s,withTree(s,tree),date)
  assert.deepEqual(allocation(tree,'gym').map(x=>x.ticks),[500,100,100,100,100,100])
  assert.equal(live.scoreRules.length,1)
  assert.deepEqual(historyValues(live,gym,date,2),[15,25])
  assert.equal(makeReader(live).sample('score:gym',yesterday),15)
  const edit={...live,days:{[yesterday]:{extra:{gym0:4}}}}
  assert.equal(evaluate(edit,gym,yesterday).score,10)
  assert.equal(preserveScores(live,edit,date).scoreRules.length,1)
})
test('More than three gauges, row breaks, limits and a second independent score card',()=>{
  const s=demo(),gym=treeNode(s.tree,'gym')
  let t=s.tree
  assert.deepEqual(ringRows(t),[['power','load','third']])
  for(let i=0;i<10;i++)t=track(t,{...fromGoal(gym,true,i!==0),id:'g'+i},true)
  assert.deepEqual(ringRows(t).map(r=>r.length),[3,3,3,3,1])
  assert.deepEqual(ringRows({...t,ringBreaks:['load','g2'],ringColumns:2}).map(r=>r.length),[1,2,2,2,2,2,2])
  assert.equal(ringRows({...t,ringColumns:1}).length,13)
  assert.equal(ringIds(toggleRing(t,'power',false)).length,12)
  assert.equal(t.tracking[1].source,'score:gym')
  assert.equal(t.tracking[1].method,'blend')
  assert.equal(t.tracking[0].method,'mean')
  assert.equal(t.nodes,s.tree.nodes)
})
test('The vault accepts personal backups, optional notes, Finnish text and zeroes, never demo data',()=>{
  const s=personal()
  assert.ok(isEmpty(s))
  s.days[date]={sleep:{values:{sleep:0}},work:{values:{},note:'Ääkköset 😄'}}
  assert.deepEqual(unpack(pack(s)),s)
  assert.deepEqual(unpack(JSON.stringify(s),true),s)
  assert.throws(()=>pack(demo()))
  assert.throws(()=>unpack('{"app":"other"}'))
  const broken=copy(s)
  broken.tree.nodes.push({id:'loop',label:'X',kind:'button',parent:'loop'})
  assert.throws(()=>unpack(JSON.stringify(broken),true))
})
test('Independent device edits merge, conflicting writes and missing common ancestors need review',()=>{
  const base=personal(),left=copy(base),right=copy(base)
  left.days[date]={extra:{gym0:2},sleep:{values:{energy:0}}}
  right.days[date]={extra:{gym1:3},sleep:{values:{sleep:480}}}
  const a=reconcile(base,left,right)
  assert.equal(a.conflicts.length,0)
  assert.deepEqual(a.data.days[date],{extra:{gym0:2,gym1:3},sleep:{values:{energy:0,sleep:480}}})
  assert.equal(reconcile(undefined,left,right).conflicts.length,1)
  assert.deepEqual(reconcile(undefined,base,right).data,right)
  right.days[date].extra.gym0=4
  assert.deepEqual(reconcile(base,left,right).conflicts,[date])
  assert.equal(reconcile(base,left,right,'remote').data.days[date].extra.gym0,4)
  assert.equal(reconcile(left,base,right).conflicts.length,1)
  left.tree.ringColumns=1
  right.tree.ringColumns=2
  assert.ok(reconcile(base,left,right).conflicts.includes('Tavoitteet ja asetukset'))
})

test('Locked shares survive adding siblings and storing the group',()=>{
  const s=demo()
  const t=toggleLock(s.tree,'gym',treeNode(s.tree,'counter-gym0'))
  const next=append(t,{id:'core',kind:'button',parent:'gym',goal:1,label:'Vatsat',weight:30})
  const shares=allocation(JSON.parse(JSON.stringify(next)),'gym')
  assert.equal(shares[0].ticks,200)
  assert.equal(shares.reduce((sum,r)=>sum+r.ticks,0),1000)
})
