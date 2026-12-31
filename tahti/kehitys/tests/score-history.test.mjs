import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newStore} from '../src/demo.ts'
import {withTree,append,replace,treeNode,preserveScores,dailyRules} from '../src/tree.ts'
import {makeReader} from '../src/meters.ts'
import {calculated,pickOptions,emptyMeter,addPart,dropPart} from '../src/composition.ts'
import {fromNamed} from '../src/named-formula.ts'
import {pack,unpack} from '../src/vault.ts'

const past='2026-03-29',today='2026-03-30',tomorrow='2026-03-31'
const base=withTree(newStore(past,false))
const metric={id:'points',kind:'group',label:'Pisteet',independent:true,goal:10,method:'today'}
const rows=summary=>({kind:'amount',id:'rows',independent:true,label:'Rivit',control:'rows',
  field:{label:'Rivit',key:'rows',unit:'kpl',max:100},rowSpec:{countLabel:'riviä',name:'Rivi',
    fields:[{id:'a',label:'Luku',unit:'',summary,min:0,max:100,step:1,method:'number'}]}})
const day=b=>({rows:{rows:[{id:'a',values:{a:2}},{id:'b',values:{a:b}}]}})
const save=(s,n,date=today)=>preserveScores(s,withTree(s,replace(s.tree,n)),date)
function fixture(){
  const s=withTree({...base,days:{[past]:day(4),[today]:day(4),[tomorrow]:day(4)}},append(base.tree,rows('sum')))
  const split=addPart(fromNamed('=[Rivit.Luku]',emptyMeter(metric.label),pickOptions(s)))
  const card=calculated(metric,dropPart(split,split.parts[1].id))
  return withTree(s,append(s.tree,card))
}

test('A source row summary protects historical scores through intermediate calculations and corrected logs',()=>{
  const original=fixture()
  const changed=save(original,rows('mean'))
  const again=save(changed,rows('max'),tomorrow)
  const saved=unpack(pack(again))
  assert.deepEqual(saved.days,original.days)
  assert.deepEqual(saved.scoreRules.map(v=>v.until),[today,tomorrow])
  const read=makeReader(saved)
  assert.deepEqual([past,today,tomorrow].map(d=>read.sample('score:points',d)),[60,30,40])
  const corrected=makeReader({...saved,days:{...saved.days,[past]:day(5)}})
  assert.equal(corrected.sample('score:points',past),70)
})
test('Switching repeat methods, units or field keys retains the earlier scored source definition once a day',()=>{
  const input={kind:'slider',id:'sleep',label:'Uni',independent:true,repeat:'mean',
    field:{key:'hours',unit:'h',time:true,label:'Uni',max:12}}
  const day={extra:{hours:7,other:4}}
  const s=withTree({...base,days:{[past]:day,[today]:day}},append(base.tree,input))
  const card=calculated(metric,fromNamed('=[Uni]',emptyMeter(metric.label),pickOptions(s)))
  const original=withTree(s,append(s.tree,card))
  for(const n of [{...input,repeat:'sum'},{...input,field:{...input.field,unit:'min'}}]){
    const first=save(original,n)
    const changed=save(first,{...n,field:{...n.field,key:'other'}})
    assert.equal(first.scoreRules.length,1)
    assert.equal(changed.scoreRules.length,1)
    assert.equal(treeNode(dailyRules(changed,card,past).tree,input.id),input)
    assert.deepEqual([past,today].map(d=>makeReader(changed).sample('score:points',d)),[70,40])
  }
})
test('Adding an unscored card, renaming or tagging does not copy the history',()=>{
  const s=fixture()
  for(const newCard of [{...rows('sum'),id:'extra'},{id:'blank',label:'Uusi',kind:'group',independent:true}]){
    const changed=preserveScores(s,withTree(s,append(s.tree,newCard)),today)
    assert.equal(changed.scoreRules,undefined)
  }
  assert.equal(save(s,{...rows('sum'),label:'Uusi nimi',tags:['Uni']}).scoreRules,undefined)
  const card=treeNode(s.tree,'points')
  assert.equal(save(s,{...card,label:'Uusi',calc:{...card.calc,label:'Uusi',icon:'Uni'}}).scoreRules,undefined)
})
