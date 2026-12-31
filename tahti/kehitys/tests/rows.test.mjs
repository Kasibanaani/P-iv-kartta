import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newStore} from '../src/demo.ts'
import {withTree,rawValue,append,replace} from '../src/tree.ts'
import {defaultRows,fieldInUse,writeLines,specIssue,atStep,fits} from '../src/rows.ts'
import {moveLog,moveReason} from '../src/move-log.ts'
import {pack,unpack,reconcile} from '../src/vault.ts'
import {linkedForms,unlinkForm,timerLinks} from '../src/duration.ts'
import {makeReader} from '../src/meters.ts'
import {calculated,pickOptions,emptyMeter,rowPicks} from '../src/composition.ts'
import {fromNamed,toNamed,variables} from '../src/named-formula.ts'
import {planRemoval} from '../src/remove-goals.ts'
import {resolve} from '../src/views.ts'
import {newForm,addForm} from '../src/guide.ts'

const date='2026-03-30',past='2026-03-24'
const n={id:'press',label:'Jalkaprässi',independent:true,kind:'amount',control:'rows',rowSpec:defaultRows('gym'),
  field:{key:'rows-press',label:'Jalkaprässi',unit:'sarjaa',max:10000}}
const [kg,reps]=n.rowSpec.fields
const row=(id,weight,count)=>({id,values:{...weight!=null?{[kg.id]:weight}:{},...count!=null?{[reps.id]:count}:{}}})
const lines=[row('a',80,12),row('b',90,10),row('c',100,8)]
const blank=withTree(newStore(date))
const s={...blank,tree:append(blank.tree,n),days:{[date]:writeLines({},n.id,lines),[past]:writeLines({},n.id,[row('d',50,5)])}}
const opts=pickOptions(s),seed={id:'metric',kind:'group',label:'Tulos',independent:true}
function add(text,data=s){
  const calc=fromNamed(text,emptyMeter(seed.label),pickOptions(data))
  return {...data,tree:append(data.tree,calculated(seed,calc))}
}
const read=(text,data=s)=>makeReader(add(text,data)).node(seed.id,date).value
const volume='=SUMMA(Jalkaprässi.Paino * Jalkaprässi.Toistot)'
test('Daily count, columns and reductions use the same lines as the form',()=>{
  assert.equal(rawValue(n,s.days[date]),3)
  assert.deepEqual(rowPicks(n,opts).map(v=>v.kind),['Sarjat','Paino','Toistot'])
  assert.equal(read('=Jalkaprässi.Sarjat'),3)
  assert.equal(read('=[Jalkaprässi.Paino]'),90)
  assert.equal(read('=[Jalkaprässi.Toistot]'),30)
  assert.equal(read(volume),2660)
  assert.equal(read('=KESKIARVO(Jalkaprässi.Toistot)'),10)
  assert.equal(read('=MAX(Jalkaprässi.Paino)'),100)
  assert.equal(read('=MIN(Jalkaprässi.Toistot)'),8)
  assert.equal(read('=SUMMA.JAKSO(Jalkaprässi.Sarjat; 7)'),4)
  assert.equal(read('=MÄÄRÄ.JAKSO([Jalkaprässi.Sarjat]; 7)'),4)
  assert.equal(read('=KESKIARVO.JAKSO(Jalkaprässi.Paino; 7)'),70)
  assert.equal(read('=MÄÄRÄ.JAKSO([Jalkaprässi.Paino]; 7)'),4)
  assert.equal(read('=SUMMA(Jalkaprässi.Paino * Jalkaprässi.Toistot) / Jalkaprässi.Sarjat'),2660/3)
  assert.equal(read('=SUMMA(Jalkaprässi.Paino - KESKIARVO(Jalkaprässi.Paino))'),0)
  const form={id:'f',hideDone:true,blocks:[{type:'set',ids:[n.id]}]}
  assert.equal(resolve(form,{store:s,date},[form])[0].n,n)
})
test('Partly filled rows do not shift correspondence, empty values are distinct from zero',()=>{
  const data=rows=>({...s,days:{[date]:writeLines({},n.id,rows)}})
  const missing=data([row('a',80),row('b',null,10),row('c',100,8)])
  assert.equal(read(volume,missing),800)
  assert.equal(read('=Jalkaprässi.Sarjat',missing),3)
  assert.equal(read('=Jalkaprässi.Paino',missing),90)
  assert.equal(read('=MÄÄRÄ.JAKSO([Jalkaprässi.Paino]; 7)',missing),2)
  assert.equal(read(volume,data([row('a',0,8)])),0)
  assert.equal(read(volume,data([row('a',100),row('b',null,9)])),undefined)
  assert.equal(read(volume,data([])),undefined)
  assert.deepEqual(writeLines(s.days[date],n.id,[]),{})
})
test('Stable field IDs survive a rename, reorder, sync and day move. A referenced source is protected',()=>{
  const calc=add(volume)
  const moved=moveLog(unpack(pack(calc)),n,date,'2026-03-29')
  assert.equal(makeReader(moved).node(seed.id,'2026-03-29').value,2660)
  assert.equal(moved.days[date],undefined)
  assert.ok(moveReason(s,n,date,past))
  const next={...n,label:'Prässi',rowSpec:{...n.rowSpec,fields:[reps,{...kg,label:'Kuorma'}]}}
  const saved=unpack(pack({...calc,tree:replace(calc.tree,next)}))
  assert.equal(makeReader(saved).node(seed.id,date).value,2660)
  assert.equal(toNamed(saved.tree.nodes.at(-1).calc,variables(pickOptions(saved))),'=SUMMA([Prässi.Kuorma] * [Prässi.Toistot])')
  assert.ok(fieldInUse({...saved,days:{}},n,kg))
  assert.throws(()=>planRemoval(saved,[n.id]),/lasku/)
  const a={...s,days:{...s.days,[date]:writeLines({},n.id,[row('a',75,11)])}}
  const b={...s,days:{...s.days,[date]:writeLines({},n.id,[row('a',50,20)])}}
  assert.deepEqual(reconcile(s,a,b).conflicts,[date])
  assert.deepEqual(reconcile(s,a,b,'remote').data.days,b.days)
  assert.throws(()=>unpack(JSON.stringify({...s,days:{[date]:writeLines({},n.id,[row('a','xyz')])}}),true))
})
test('Column setup checks duplicate names, step and input range',()=>{
  assert.equal(specIssue(n),undefined)
  assert.ok(specIssue({...n,rowSpec:{...n.rowSpec,fields:[kg,{...reps,label:'paino'}]}}))
  assert.ok(specIssue({...n,rowSpec:{...n.rowSpec,fields:[{...kg,step:0}]}}))
  assert.ok(fits(kg,atStep(kg,33)))
  assert.equal(fits(kg,81),false)
})
test('Linking another form preserves earlier links. Removing one keeps the rest, including legacy session links',()=>{
  const timer={kind:'button',label:'Sali',id:'sali',timer:true,independent:true}
  const tree={...s.tree,nodes:[timer,n],views:[{id:'one',label:'A',icon:'Lista',session:timer.id,blocks:[]}]}
  const draft=newForm('two')
  draft.links=[timer.id];draft.v.label='B';draft.v.blocks[0].ids=[n.id]
  const next=addForm(tree,draft)
  const saved=unpack(pack({...s,tree:next})).tree
  const item=saved.nodes[0]
  assert.deepEqual(linkedForms(saved,item),['one','two'])
  assert.deepEqual(linkedForms(saved,unlinkForm(saved,item,'one')),['two'])
  assert.deepEqual(linkedForms(saved,unlinkForm(saved,item,'two')),['one'])
  assert.deepEqual(linkedForms(saved,{...item,...timerLinks([])}),[])
})
test('A volume can feed another meter. Two exercises remain separate even with the same column IDs',()=>{
  const measured=add(volume)
  const copy={...n,id:'leg',label:'Yhden jalan kyykky',field:{...n.field,key:'rows-leg'}}
  const tree=append(measured.tree,copy)
  const combined={...measured,tree,days:{...s.days,[date]:writeLines(s.days[date],copy.id,[row('other',20,8)])}}
  function calculate(text){
    const m=fromNamed(text,emptyMeter('Yhteensä'),pickOptions(combined))
    const result=calculated({...seed,id:'other'},m)
    return makeReader({...combined,tree:append(tree,result)}).node('other',date)
  }
  assert.equal(calculate('=SUMMA.JAKSO([Tulos]; 7)').value,2910)
  assert.equal(calculate('=[Tulos]+SUMMA([Yhden jalan kyykky.Paino]*[Yhden jalan kyykky.Toistot])').value,2820)
  assert.match(calculate('=SUMMA([Jalkaprässi.Paino]*[Yhden jalan kyykky.Toistot])').error,/saman kortin/)
  const a={...s,tree,days:{...s.days,[date]:writeLines(s.days[date],n.id,[row('a',100,12)])}}
  const b={...s,tree,days:{...s.days,[date]:writeLines(s.days[date],copy.id,[row('b',20,10)])}}
  const {data,conflicts}=reconcile({...s,tree},a,b)
  assert.deepEqual(conflicts,[])
  assert.equal(data.days[date].rows.press[0].values[kg.id],100)
  assert.equal(data.days[date].rows.leg[0].values[kg.id],20)
})
