import {defaults} from '../src/model.ts'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newStore,extendSample} from '../src/demo.ts'
import {range} from '../src/model.ts'
import {withTree,treeNode,evaluate,replace} from '../src/tree.ts'
import {makeReader,checkMeter,newInput} from '../src/meters.ts'
import {rolling} from '../src/windows.ts'
import {pack,unpack} from '../src/vault.ts'
import {gridBase,allTags,orderedRows,pickOptions,archiveOne,addInput,combined,references,calculated,setWeight,equalize,removeInput,emptyMeter} from '../src/composition.ts'

const today='2026-03-30'
const store=withTree(extendSample(newStore(today,true)))
const data={...store,tree:gridBase(store.tree)}
const id='counter-gym3'
const find=(id,t=data.tree)=>treeNode(t,id)
const opts=pickOptions(data,'sport')
const source=key=>opts.find(i=>i.source===key)
const total=list=>list.reduce((v,i)=>v+Math.round(i.weight*10),0)

test('Flat editor keeps the legacy archive, calculations and journal intact',()=>{
  const t=data.tree
  assert.ok(allTags(t).includes('Liikunta'))
  assert.ok(find(id).tags.includes('Liikunta'))
  assert.equal(orderedRows(t).length,t.nodes.length)
  const score=s=>evaluate(s,treeNode(s.tree,'sport'),today).score
  assert.equal(score(store),score(data))
  const next=replace(t,{...find(id),tags:['Uni','Voima']})
  assert.equal(score({...data,tree:next}),score(data))
  assert.ok(allTags(next).includes('Voima'))
  const archived=archiveOne(next,'gym')
  assert.ok(orderedRows(archived).some(v=>v.id===id))
  assert.equal(find(id,archived).parent,'sport')
  assert.equal(find(id,store.tree).parent,'gym')
})
test('Picks keep raw observations, rolling total, target, rate and rewards separate',()=>{
  const dates=range(today,7)
  const days=Object.fromEntries(dates.map((d,i)=>[d,{extra:{gym3:[3,0,0,2,0,1,0][i]}}]))
  const curve=Array.from({length:101},(_,i)=>(i/100)**2*100)
  const tree=replace(data.tree,{...find(id),period:7,goal:8,curve})
  const read=makeReader({...data,tree,days})
  const value=key=>read.sample(key,today)
  assert.equal(value(id),0)
  assert.equal(value('total:'+id),6)
  assert.equal(value('rate:'+id),75)
  assert.equal(value('target:'+id),8)
  const score=value('score:'+id)
  assert.ok(score>0&&score<75)
  const input={...newInput('A',source('score:'+id)),period:7}
  assert.equal(read.component(input,today).value,dates.reduce((s,d)=>s+read.sample('score:'+id,d),0)/7)
  assert.equal(read.component({...input,method:'max'},today).value,score)
  assert.equal(read.component({...input,source:id,method:'sum'},today).value,6)
})
test('Interval processing covers gaps, median, extremes, count, last, sum and weighted periods',()=>{
  const dates=range(today,7)
  const read=d=>[1,8,undefined,7,0,undefined,undefined][dates.indexOf(d)]
  for(const [method,expected] of Object.entries({min:0,max:8,last:0,mean:4,count:4,median:4,sum:16,blend:4})){
    assert.equal(rolling(today,read,{method,period:7,mix:[0,0,0,100,0,0,0]}).value,expected)
  }
  const input={...newInput('A',source(id)),method:'count',period:7}
  const reader=makeReader({...data,days:{[today]:{extra:{gym3:5},samples:{gym3:[{value:3,at:1},{value:2,at:2}]}}}})
  assert.equal(reader.component(input,today).value,2)
})
test('Direct and transitive cycles through another calculated score or total are blocked',()=>{
  const blocked=pickOptions(data,id)
  assert.equal(blocked.find(o=>o.source==='score:sport').blocked,true)
  assert.equal(blocked.find(o=>o.source==='score:gym').blocked,true)
  assert.equal(blocked.find(o=>o.source==='score:walk').blocked,false)
  assert.equal(pickOptions(data,'gym').find(o=>o.source==='value:sport').blocked,true)
  const m=emptyMeter('Kehä')
  const n=calculated(find(id),{...m,inputs:addInput([],source('score:gym'))})
  assert.match(checkMeter({...data,tree:replace(data.tree,n)},'user-draft',id),/Kehä/)
  assert.ok(references(data,find(id)).list.some(r=>r.id==='gym'))
})
test('Weights apply to one meter only. Adding, removing and equalizing keep locked shares',()=>{
  const list=find('gym').calc.inputs
  const locked=list.map((v,i)=>({...v,locked:i===0}))
  const changed=addInput(locked,source(id))
  assert.equal(total(changed),1000)
  assert.equal(changed[0].weight,20)
  const moved=setWeight(changed,2,60)
  assert.equal(total(moved),1000)
  assert.equal(moved[2].weight,60)
  assert.equal(moved[0].weight,20)
  const rest=equalize(removeInput(moved,4))
  assert.equal(total(rest),1000)
  assert.equal(rest[0].weight,20)
  assert.equal(list[2].weight,25)
  assert.equal(moved[6].name,'G')
  assert.equal(addInput(rest,source(id)).at(-1).name,'E')
})
test('Two aggregation stages and named inputs survive the vault round-trip',()=>{
  const p=withTree({days:{},start:today,prefs:defaults})
  const t=gridBase(p.tree)
  const rows=addInput(addInput([],source(id)),source('score:'+id))
  const inputs=[{...rows[0],period:7,method:'sum',high:8},{...rows[1],period:30,method:'max'}]
  const meter=combined(emptyMeter('Voima'),inputs,opts)
  const n=calculated(find('gym',t),meter)
  const saved=unpack(pack(withTree(p,replace(t,n))))
  assert.deepEqual(find('gym',saved.tree).calc,meter)
  assert.deepEqual(saved.tree.gridOrder,t.gridOrder)
  const read=makeReader({...data,tree:replace(data.tree,n)})
  const result=read.node('gym',today)
  assert.equal(result.value,result.components.reduce((a,v)=>a+v.scaled*.5,0))
  const formula=combined(meter,inputs,opts,'MAX')
  assert.equal(formula.formula,'MAX(A; B)')
})
