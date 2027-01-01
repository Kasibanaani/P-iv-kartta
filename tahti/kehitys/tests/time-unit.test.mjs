import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newStore} from '../src/demo.ts'
import {withTree,rawValue,amountText} from '../src/tree.ts'
import {minuteFactor,timeText,readMinutes} from '../src/model.ts'
import {newInput,makeReader,meterText} from '../src/meters.ts'
import {calculated,combined,emptyMeter,pickOptions} from '../src/composition.ts'
import {savedTimeScale} from '../src/instruments.ts'
import {setSpans} from '../src/entries.ts'
import {pack,unpack,reconcile,SyncError} from '../src/vault.ts'
import {timed} from '../src/duration.ts'
import {stepFrom} from '../src/slider.ts'

const date='2026-03-30'
const hours={key:'flow',label:'Uni',max:12,unit:'h',time:true}
const minutes={...hours,max:720,unit:'min'}
const node={id:'sleeping',kind:'slider',label:'Uni',control:'number',stepSize:.25,field:hours,independent:true}
test('Minute steps and input use whole minutes even for an hour-based reading',()=>{
  assert.equal(minuteFactor(hours),60)
  assert.equal(minuteFactor(minutes),1)
  assert.equal(timeText(6.5,hours),'6 h 30 min')
  assert.equal(timeText(390,minutes),'6 h 30 min')
  assert.equal(timeText(59.9,minutes),'1 h')
  assert.equal(timeText(0,minutes),'0 min')
  for(const text of ['6:30','390','6 h 30 min'])assert.equal(readMinutes(text),390)
  for(const text of ['','1:60','6.5','-1:00'])assert.ok(Number.isNaN(readMinutes(text)))
  let v=6
  for(let i=0;i<30;i++)v=stepFrom(v,0,12,1/60,1)
  assert.equal(timeText(v,hours),'6 h 30 min')
  assert.equal(amountText({...node,repeat:'count'},2),'2 kpl')
})
for(const [field,value,format] of [[hours,6.5,'hours'],[minutes,390,'minutes']]){
  test('Time display preserves '+format+' in the journal and formula, independently of timers',()=>{
    const s=withTree(newStore(date)),n={...node,field}
    s.tree.nodes=[n]
    s.days={[date]:{extra:{flow:value}}}
    const opts=pickOptions(s,'calc'),opt=opts.find(o=>o.source===n.id)
    assert.equal(opt.time,true)
    const meter=combined(emptyMeter('Lasku'),[newInput('A',opt)],opts,'raw')
    assert.equal(meter.format,format)
    s.tree.nodes.push(calculated({id:'calc',label:'Lasku',independent:true},meter))
    const restored=unpack(pack(s)),original=restored.tree.nodes[0]
    assert.equal(rawValue(original,restored.days[date]),value)
    assert.equal(amountText(original,value),'6 h 30 min')
    assert.ok(!timed(restored.tree,original))
    const read=makeReader(restored)
    assert.equal(read.sample('value:calc',date),value)
    assert.equal(meterText(meter,read.sample('value:calc',date)),'6 h 30 min')
  })
}

const previous='2026-03-29'
function project(unit='h',time=false){
  const s=withTree(newStore(date))
  const label='Projekti',factor=unit==='h'?1:60
  const n={...node,id:'project',label,goal:3*factor,method:'mean',period:2,stepSize:.25*factor,
    field:{key:'work',label,unit,time,max:10*factor}}
  const formula={...emptyMeter('Työmäärä'),format:'number',method:'formula',formula:'A * 2',
    inputs:[{name:'A',source:n.id,period:2,method:'mean',weight:100,low:0,high:10*factor,lag:0,invert:false}]}
  s.tree.nodes=[n,calculated({id:'calc',label:formula.label,independent:true},formula)]
  s.days={[previous]:{extra:{work:2*factor}}}
  return withTree(s)
}
test('A time display keeps a linked numeric scale even before the first reading and after export',()=>{
  for(const unit of ['h','min']){
    const s=project(unit),n=s.tree.nodes[0],formula=structuredClone(s.tree.nodes[1].calc)
    const raw=structuredClone(s.days)
    assert.equal(savedTimeScale(s,n),unit)
    assert.equal(savedTimeScale({...s,days:{}},{...n,goal:undefined}),unit)
    assert.equal(savedTimeScale(s,{...n,field:{...n.field,unit:'kg'}}),undefined)
    n.field.time=true
    const factor=minuteFactor(n.field)
    s.days[date]={extra:{work:readMinutes('1:30')/factor}}
    const after=unpack(pack(withTree(s))),read=makeReader(after)
    assert.deepEqual(after.days[previous],raw[previous])
    assert.deepEqual(after.tree.nodes[1].calc,formula)
    assert.equal(read.sample('value:calc',date)*factor,210)
    assert.equal(read.sample('total:project',date)*factor,105)
    assert.equal(read.sample('target:project',date)*factor,180)
    assert.equal(after.tree.nodes[0].stepSize*factor,15)
    assert.equal(after.tree.nodes[0].field.max*factor,600)
  }
})
test('Small values in a minute field remain minutes across load and sync',()=>{
  const s=project('min',true)
  s.days[previous].extra.work=2
  const remote=unpack(pack(s))
  remote.days[date]={extra:{work:90}}
  const merged=reconcile(s,structuredClone(s),remote)
  assert.deepEqual(merged.conflicts,[])
  assert.equal(amountText(merged.data.tree.nodes[0],merged.data.days[previous].extra.work),'2 min')
  assert.equal(makeReader(merged.data).sample('total:project',date),46)
})
test('An offline time column in a row is identified by its stable field id',()=>{
  const base=project()
  const n=base.tree.nodes[0]
  const column={id:'c',label:'Kesto',unit:'h',method:'number',summary:'sum',min:0,max:10,step:.5}
  const row={...n,kind:'amount',control:'rows',field:{key:'rows-project',label:'Rivit',unit:'riviä',max:10000},
    rowSpec:{name:'Rivi',countLabel:'Rivit',fields:[column]}}
  base.tree.nodes=[row]
  base.days={}
  const local=structuredClone(base),remote=structuredClone(base)
  local.days[date]={rows:{project:[{id:'r1',values:{c:1.5}}]}}
  Object.assign(remote.tree.nodes[0].rowSpec.fields[0],{unit:'min',time:true,max:600,step:30})
  assert.throws(()=>reconcile(base,local,remote),SyncError)
  remote.tree.nodes[0].rowSpec.fields[0]={...column,time:true}
  assert.deepEqual(reconcile(base,local,remote).data.days,local.days)
})
test('Finishing a timer on a converted hour field keeps the original unit, spans remain in milliseconds',()=>{
  const span={start:0,end:5400000}
  for(const unit of ['h','min']){
    const n={...project(unit,true).tree.nodes[0],control:'timer'}
    const d=setSpans({},n,[span])
    assert.equal(d.extra.work,unit==='h'?1.5:90)
    assert.deepEqual(d.spans.project,[span])
  }
})
test('A verified correction syncs one reading, preserves independent work and flags edits and deletions',()=>{
  const base=project('min',true)
  base.days[previous].extra.work=2
  base.days[date]={extra:{work:90}}
  const remote=structuredClone(base),local=structuredClone(base)
  remote.days[previous].extra.work=120
  local.days[previous].extra.other=11
  const next=reconcile(base,local,remote)
  assert.deepEqual(next.conflicts,[])
  assert.deepEqual(next.data.days[previous].extra,{work:120,other:11})
  assert.equal(next.data.days[date].extra.work,90)
  const restored=unpack(pack(next.data)),reader=makeReader(restored)
  assert.equal(timeText(reader.sample('total:project',date),minutes),'1 h 45 min')
  assert.equal(reader.sample('value:calc',date),210)
  assert.equal(reconcile(undefined,local,remote).conflicts.length,1)
  local.days[previous].extra.work=135
  assert.deepEqual(reconcile(base,local,remote).conflicts,[previous])
  assert.equal(reconcile(base,local,remote).data.days[previous].extra.work,135)
  assert.deepEqual(reconcile(base,local,remote,'remote').data.days[previous].extra,{work:120,other:11})
  delete local.days[previous].extra.work
  assert.deepEqual(reconcile(base,local,remote).conflicts,[previous])
  assert.deepEqual(base.days[previous].extra,{work:2})
})
test('A device with unsynced hours cannot silently merge them into a minute card or vice versa',()=>{
  for(const unit of ['min','h']){
    const base=project(unit),local=structuredClone(base),remote=project(unit==='min'?'h':'min',true)
    local.days[date]={extra:{other:1}}
    assert.deepEqual(reconcile(base,local,remote).conflicts,[])
    local.days[date].extra.work=0
    assert.throws(()=>reconcile(base,local,remote),SyncError)
    assert.throws(()=>reconcile(base,remote,local),SyncError)
    delete local.days[date].extra.work
    local.days[date].samples={work:[{value:2,at:1}]}
    assert.throws(()=>reconcile(base,remote,local),SyncError)
  }
})
