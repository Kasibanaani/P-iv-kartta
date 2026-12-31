import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newStore} from '../src/demo.ts'
import {withTree,treeNode,append,replace,preserveScores} from '../src/tree.ts'
import {makeReader,checkMeter,allInputs} from '../src/meters.ts'
import {calculated,pickOptions,emptyMeter,meterAt,putMeter,addPart,dropPart,promotePart,
  combined,editableInputs,setWeight,equalize,toggleInput,addInput,references} from '../src/composition.ts'
import {fromNamed,toNamed,variables} from '../src/named-formula.ts'
import {scoreScale} from '../src/scoring.ts'
import {duplicateRow,putValue} from '../src/goal-table.ts'
import {splitTarget,linkedMeters} from '../src/instruments.ts'
import {planRemoval} from '../src/remove-goals.ts'
import {draftCard} from '../src/guide.ts'
import {pack,unpack} from '../src/vault.ts'

const today='2026-03-30',yesterday='2026-03-29'
const sleep={id:'sleep',kind:'slider',label:'Uni',independent:true,field:{key:'hours',max:12,label:'Uni',unit:'h',time:true}}
const quality={...sleep,id:'quality',label:'Laatu',field:{key:'quality',max:10,label:'Laatu',unit:''}}
const count={...sleep,id:'count',label:'Kerrat',field:{key:'count',max:20,label:'Kerrat',unit:''}}
const base={...withTree(newStore(today,false)),days:{[today]:{extra:{hours:7,quality:8,count:2}},[yesterday]:{extra:{hours:8,quality:10}}},
  tree:{nodes:[sleep,quality,count],am:[],day:[],home:[],gridOrder:['sleep','quality','count','result']}}
const owner={id:'result',kind:'group',label:'Unipisteet',independent:true}
const option=pickOptions(base)
const empty=emptyMeter(owner.label)
const add=calc=>({...base,tree:append(base.tree,calculated(owner,calc))})
const opts=(m,id)=>pickOptions(add(m),owner.id,id)
const result=m=>makeReader(add(m)).node(owner.id,today).value
const issue=m=>checkMeter(add(m),'user-draft',owner.id)
const step=(m,id,calc)=>putMeter(m,id,{...meterAt(m,id),...calc})
function stages(){
  const m=addPart(fromNamed('=KA([Uni]; KESKIARVO.JAKSO([Uni]; 1; 1))',empty,option))
  const [a,b]=m.parts.map(p=>p.id)
  const first=step(m,a,{label:'Määrä',max:8})
  const second=step(first,b,{...fromNamed('=[Laatu]',meterAt(first,b),opts(first,b)),label:'Tuntuma'})
  const final=fromNamed('=KA([Määrä · pisteet]; [Tuntuma · pisteet])',second,opts(second))
  return {a,b,m:combined(final,setWeight(editableInputs(final),0,60),opts(final))}
}

test('Localized intermediate values, point ranges, dates and weighted output survive renames and backup',()=>{
  const {m,a,b}=stages()
  assert.equal(issue(m),undefined)
  assert.equal(opts(m,a).some(o=>o.part),false)
  assert.deepEqual(opts(m,b).filter(o=>o.part).map(o=>o.source),['local:'+a,'localp:'+a])
  assert.equal(pickOptions(add(m),'other').some(o=>o.part),false)
  const data=unpack(pack(add(m)))
  const read=makeReader(data)
  assert.deepEqual(data.days,base.days)
  const before=treeNode(data.tree,'result')
  assert.equal(draftCard(data,{kind:'calc',n:before,before,step:2},today).issue,undefined)
  assert.equal(read.part('result',a,today).value,7.5)
  assert.equal(read.partValue('result',a,today,true),93.75)
  assert.equal(read.partValue('result',b,today,true),80)
  assert.equal(read.component(m.inputs[0],today,[],'result').value,93.75)
  assert.equal(read.sample('localp:'+a,today,'result'),93.75)
  assert.equal(read.sample('localp:'+a,today),undefined)
  assert.equal(read.node('result',today).value,88.25)
  assert.equal(read.node('result',yesterday).value,undefined)
  const renamed=step(m,a,{label:'Tunnit'})
  assert.equal(result(renamed),88.25)
  assert.equal(toNamed(renamed,variables(opts(renamed))),'=([Tunnit · pisteet] * 60 + [Tuntuma · pisteet] * 40) / 100')
  const formula=fromNamed('=([Tunnit] / 8 + [Tuntuma] / 10) * 50',renamed,opts(renamed))
  assert.equal(result(formula),86.875)
  assert.deepEqual(formula.parts,renamed.parts)
  assert.equal(result(fromNamed('=KESKIARVO.JAKSO([Tuntuma]; 3)',formula,opts(formula))),9)
})
test('Legacy arithmetic and normalized means retain their exact calculation and stored data until edited',()=>{
  const calc=fromNamed('=KA([Uni]; [Laatu])',empty,option)
  const inputs=calc.inputs.map((i,j)=>({...i,weight:j?90:10}))
  const legacy={...calc,inputs}
  const before=JSON.stringify(legacy)
  assert.equal(result(legacy),7.5)
  assert.deepEqual(editableInputs(legacy).map(i=>i.weight),[50,50])
  assert.equal(JSON.stringify(legacy),before)
  const normalized=combined(legacy,inputs,option,'weighted')
  assert.ok(Math.abs(result(normalized)-(7/12*10+8/10*90))<1e-8)
  const adjusted=combined(normalized,inputs,option,'KA')
  assert.equal(result(adjusted),7.9)
  assert.equal(result(combined(adjusted,equalize(inputs),option)),7.5)
  assert.equal(result(fromNamed('=KA([Uni]; [Laatu])',adjusted,option)),7.5)
  const three=toggleInput(legacy,option.find(o=>o.source==='count'),option)
  assert.equal(result(three),17/3)
  assert.deepEqual(three.inputs.map(i=>i.weight),[33.4,33.3,33.3])
  assert.deepEqual(unpack(pack(add(legacy))).tree.nodes.at(-1).calc,JSON.parse(before))
})
test('A scored part exposes its underlying raw observation and its own score without rewriting prior scores',()=>{
  const scored={...fromNamed('=PISTEYTÄ([Uni])',empty,option),scale:scoreScale('linear',0,8)}
  const added=addPart(scored),[a,b]=added.parts.map(p=>p.id)
  const m=dropPart(added,b)
  assert.equal(result(m),87.5)
  const read=makeReader(add(m))
  assert.equal(read.partValue('result',a,today),7)
  assert.equal(read.partValue('result',a,today,true),87.5)
  const changed=step(m,a,{scale:scoreScale('linear',0,10)})
  const retained=unpack(pack(preserveScores(add(scored),add(changed),today)))
  assert.equal(makeReader(retained).sample('score:result',yesterday),100)
  assert.equal(makeReader(retained).sample('value:result',yesterday),100)
  assert.equal(makeReader(retained).sample('score:result',today),70)
})
test('Part references are card scoped, cycle-safe and guarded on deletion or promotion',()=>{
  const {m,a,b}=stages()
  const chained=step(m,b,fromNamed('=[Määrä] * 2',meterAt(m,b),opts(m,b)))
  assert.equal(issue(chained),undefined)
  assert.throws(()=>dropPart(chained,a),/viittaava/)
  assert.match(issue(step(m,b,{label:'määrä'})),/nimi/)
  const invalid=step(chained,a,{inputs:[{...m.inputs[1],name:'A'}],method:'raw'})
  assert.match(issue(invalid),/edeltäviä/)
  assert.throws(()=>unpack(pack(add(invalid))))
  const data=add(chained),node=treeNode(data.tree,'result')
  const tree=promotePart(data.tree,node,b,{...owner,id:'standalone'})
  assert.equal(tree.nodes.at(-1).calc.parts.length,1)
  assert.equal(makeReader({...base,tree}).node('standalone',today).value,15)
  const copy=duplicateRow(node,'duplicate')
  const adjusted=step(copy.calc,a,{...fromNamed('=[Laatu]',meterAt(copy.calc,a),option),label:'Määrä'})
  const both={...base,tree:append(tree,calculated(copy,adjusted))}
  const reader=makeReader(both)
  assert.equal(reader.partValue('result',a,today),7.5)
  assert.equal(reader.partValue('duplicate',a,today),8)
  assert.equal(reader.partValue('standalone',a,today),7.5)
  assert.ok(linkedMeters(tree,sleep).some(n=>n.id===node.id))
  assert.ok(references(data,sleep).list.some(n=>n.id===node.id))
  assert.throws(()=>planRemoval(data,[sleep.id]),/Unipisteet/)
  const external=calculated({...owner,id:'external',label:'Tunnit'},fromNamed('=[Uni]',empty,option))
  const extra={...data,tree:append(data.tree,external)}
  const via=step(chained,a,fromNamed('=[Tunnit]',meterAt(chained,a),pickOptions(extra,owner.id,a)))
  const indirect={...extra,tree:replace(extra.tree,calculated(owner,via))}
  assert.ok(pickOptions(indirect,'external').find(o=>o.source==='value:result').blocked)
  const cyclic=calculated(external,fromNamed('=[Unipisteet]',empty,pickOptions(indirect)))
  assert.match(checkMeter({...base,tree:replace(indirect.tree,cyclic)},'user-draft','result'),/Kehä/)
})
test('Splitting a target remaps stage dependencies but retains the original journal',()=>{
  const data={...base,tree:replace(base.tree,{...sleep,goal:8,method:'today'})}
  const [old]=pickOptions(data).filter(o=>o.source==='score:sleep')
  const m=addPart(combined(empty,addInput([],old),[old],'raw'))
  const calc=dropPart(m,m.parts[1].id)
  const s={...data,tree:append(data.tree,calculated(owner,calc))}
  const tree=splitTarget(s,treeNode(s.tree,'sleep'),{...owner,id:'sleep-score'})
  assert.ok(allInputs(treeNode(tree,'result').calc).some(i=>i.source==='score:sleep-score'))
  assert.equal(makeReader({...s,tree}).node('result',today).value,makeReader(s).node('result',today).value)
  assert.deepEqual(s.days,base.days)
})
test('Source chips preserve locked weights, methods and windows and refuse ambiguous removal',()=>{
  const [a,b,c]=['sleep','quality','count'].map(k=>option.find(o=>o.source===k))
  const calc=toggleInput(toggleInput(empty,a,option),b,option)
  const m={...calc,inputs:calc.inputs.map((i,j)=>({...i,locked:!j,period:7,lag:2,method:'max'}))}
  const next=toggleInput(m,c,option)
  assert.deepEqual(next.inputs[0],m.inputs[0])
  assert.deepEqual(next.inputs.map(i=>i.weight),[50,16.7,33.3])
  assert.deepEqual(toggleInput(next,c,option).inputs,m.inputs)
  assert.throws(()=>toggleInput(m,a,option),/lukitus/)
  assert.throws(()=>toggleInput({...m,inputs:addInput(m.inputs,b)},b,option),/useita/)
  assert.equal(toggleInput(m,{...c,blocked:true},option),m)
})
test('Time goal paste accepts hours, minutes and spacing without changing historical units',()=>{
  for(const text of ['8 h 30 min','8h30min','8:30','510']){
    assert.equal(treeNode(putValue(base.tree,'sleep','goal',text),'sleep').goal,8.5)
  }
  assert.throws(()=>putValue(base.tree,'sleep','goal','8h75min'),/kesto/)
  assert.equal(treeNode(putValue(base.tree,'count','goal','8,5'),'count').goal,8.5)
  assert.equal(base.days[today].extra.hours,7)
})
