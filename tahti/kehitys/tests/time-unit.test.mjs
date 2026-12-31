import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newStore} from '../src/demo.ts'
import {withTree,rawValue,amountText} from '../src/tree.ts'
import {minuteFactor,timeText,readMinutes} from '../src/model.ts'
import {newInput,makeReader,meterText} from '../src/meters.ts'
import {calculated,combined,emptyMeter,pickOptions} from '../src/composition.ts'
import {pack,unpack} from '../src/vault.ts'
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
