import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newStore} from '../src/demo.ts'
import {withTree,rawValue} from '../src/tree.ts'
import {makeReader} from '../src/meters.ts'
import {applyPicks,calculated,emptyMeter,pickOptions,rowPicks} from '../src/composition.ts'
import {record,moment} from '../src/entries.ts'
import {setValue} from '../src/insights.ts'
import {moveLog} from '../src/move-log.ts'
import {planRemoval} from '../src/remove-goals.ts'
import {pack,unpack,reconcile} from '../src/vault.ts'
import {adjust,initialSpread,meanOf,validSpread,part,previousSpread,spreadItem} from '../src/spread.ts'

const date='2026-03-30',next='2026-03-31'
const n={id:'mood',label:'Olo',kind:'slider',control:'spread',independent:true,field:{key:'flow',label:'Olo',max:10,unit:''}}
const s=withTree(newStore(date))
const scale={min:0,max:10,step:1}
const curve=[{x:3,w:10},{x:7,w:80},{x:9,w:10}]
const day=spread=>record({},n,[{at:moment(date),value:meanOf(spread),spread}])
const store=(spread=curve)=>({...s,tree:{...s.tree,nodes:[n]},days:{[date]:day(spread)}})

test('Each drag apportions the entire remaining weight and clamps the middle point to the range',()=>{
  let pts=initialSpread(scale)
  for(const [i,x,w] of [[0,3,20],[2,9,20],[1,7,80]])pts=adjust(pts,i,x,w,scale)
  assert.deepEqual(pts,curve)
  assert.equal(meanOf(pts),6.8)
  for(const i of [0,1,2])for(const w of [-5,0,24,33,66,100,150]){
    const a=adjust(pts,i,17,w,scale)
    assert.ok(validSpread(a))
    assert.ok(validSpread(adjust(a,i,-1,50,scale)))
  }
  assert.deepEqual(adjust(adjust(pts,1,7,100,scale),1,7,80,scale),curve)
  assert.deepEqual(adjust(pts,0,10,40,scale).map(p=>p.x),[9,9,9])
  assert.deepEqual(adjust(pts,0,3,55,scale).map(p=>p.w),[55,40,5])
  assert.equal(part(adjust(pts,0,2.1,10,{...scale,step:.1}),'rangeWidth'),6.9)
})
test('All eight sources survive a real meter, duplicates are skipped and missing days stay empty',()=>{
  const data=store(),opts=rowPicks(n,pickOptions(data,'calc'))
  assert.deepEqual(opts.map(o=>o.unit),['','','','','','%','%','%'])
  const ids=opts.map(o=>o.source)
  const meter=applyPicks(emptyMeter('Lasku'),[...ids,...ids],opts)
  const calc=calculated({id:'calc',label:'Lasku',independent:true},meter)
  data.tree.nodes.push(calc)
  const read=makeReader(unpack(pack(data)))
  assert.deepEqual(read.node('calc',date).components.map(c=>c.value),[6.8,3,7,9,6,10,80,10])
  assert.ok(ids.every(id=>read.sample(id,next)===undefined))
  calc.calc.inputs=calc.calc.inputs.slice(-1)
  assert.throws(()=>planRemoval(data,['mood']),/Lasku/)
})
test('A previous day is a suggestion only, moving or clearing a record keeps the mean and points together',()=>{
  const data=store()
  assert.equal(previousSpread(data.days,date,'flow'),undefined)
  assert.deepEqual(previousSpread(data.days,next,'flow'),curve)
  const moved=moveLog(data,n,date,next)
  const read=makeReader(moved)
  assert.equal(read.sample('rangeLow:mood',date),undefined)
  assert.equal(read.sample('mood',next),6.8)
  assert.equal(read.sample('weightMid:mood',next),80)
  assert.deepEqual(record(moved.days[next],n,[]),{})
  const legacy=setValue(data.days[date],n.field,7)
  assert.equal(rawValue(n,legacy),7)
  assert.equal(spreadItem(legacy,'flow'),undefined)
})
test('Sync resolves a shape-only edit versus a changed mean without mixing devices',()=>{
  const base=store(),local=store([{x:2,w:10},{x:7,w:80},{x:10,w:10}]),remote=store(adjust(curve,1,6,80,scale))
  remote.days[date].extra.other=4
  for(const prefer of ['local','remote']){
    const {data,conflicts}=reconcile(base,local,remote,prefer)
    assert.deepEqual(conflicts,[date])
    const d=data.days[date]
    assert.equal(rawValue(n,d),prefer==='local'?6.8:6)
    assert.equal(meanOf(spreadItem(d,'flow')),rawValue(n,d))
    assert.equal(d.extra.other,4)
  }
})
test('Invalid point order, weights or a mismatched mean cannot enter a backup',()=>{
  for(const patch of [{x:11},{w:50},{x:5}]){
    const data=store(structuredClone(curve))
    Object.assign(data.days[date].samples.flow[0].spread[1],patch)
    assert.throws(()=>pack(data))
  }
})
