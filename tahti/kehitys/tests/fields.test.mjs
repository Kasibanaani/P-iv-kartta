import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readMinutes,timeText,timeUnitFor,minuteFactor} from '../src/model.ts'
import {formNames,setMembership,saveView,viewList} from '../src/views.ts'
import {fieldInUse,fieldSource} from '../src/rows.ts'
import {newStore} from '../src/demo.ts'
import {withTree} from '../src/tree.ts'
import {pack,unpack} from '../src/vault.ts'

test('Time accepts Finnish clock, decimal hours and minute forms without partial parsing',()=>{
  for(const s of ['8 h 30 min','8h30','8h30min','8 H 30 MIN',' 8:30 ','8,5h','8.5 h','510','510 min','510Min']){
    assert.equal(readMinutes(s),510,s)
  }
  assert.equal(readMinutes('12h'),720)
  assert.equal(readMinutes('90min'),90)
  assert.equal(readMinutes('0 h'),0)
  assert.equal(readMinutes('−1 h 15 min'),-75)
  for(const s of ['','1h60','8:60','8:','8,5','8.5h30','6hh','1 2h','8h3m0','-.5h','12 h 00 min xyz','9007199254740992']){
    assert.ok(Number.isNaN(readMinutes(s)),s)
  }
})
test('Time units keep historical hour values, calculated times, counts and regular numbers separate',()=>{
  const n={field:{key:'old',time:true,unit:'h'}}
  const hours=timeUnitFor(n),minutes=timeUnitFor({calc:{format:'minutes'}})
  for(const f of [hours,minutes,timeUnitFor({calc:{format:'hours'}}),timeUnitFor({control:'timer'})]){
    const v=readMinutes('8h30')/minuteFactor(f)
    assert.equal(v,f.unit==='h'?8.5:510)
    assert.equal(timeText(v,f),'8 h 30 min')
    for(const mins of [-75,0,9,65,1234])assert.equal(readMinutes(timeText(mins/minuteFactor(f),f)),mins)
  }
  assert.equal(timeUnitFor({...n,repeat:'count'}),undefined)
  assert.equal(timeUnitFor({field:{unit:'h'}}),undefined)
  assert.equal(timeUnitFor({...n,calc:{format:'points'}}),undefined)
})
test('Membership writes old lists without snapshotting legacy defaults and uses renamed forms',()=>{
  const s=withTree(newStore('2026-03-30'))
  const t={...s.tree,am:[],day:[],views:undefined}
  const a=setMembership(t,['a','b','a'],'am',true)
  assert.deepEqual(t.am,[])
  assert.deepEqual(a.am,['a','b'])
  assert.equal(a.views,undefined)
  const renamed=saveView(a,{...viewList(a)[0],label:'Herätys'})
  assert.deepEqual(formNames(renamed,'a'),['Herätys'])
  assert.equal(setMembership(renamed,['a'],'am',true),renamed)
  const changed=setMembership(renamed,['b','a','c'],'am',true)
  assert.deepEqual(changed.am,['a','b','c'])
  const after=setMembership(changed,['a','c'],'am',false)
  assert.deepEqual(after.am,['b'])
  assert.deepEqual(after.views,renamed.views)
})
test('Batched form selection preserves conditions, block order, linked forms, plans and other memberships',()=>{
  const s=withTree(newStore('2026-03-30'))
  const first={type:'set',label:'Aluksi',ids:['a']}
  const other={type:'set',label:'Sitten',rules:[{kind:'week',days:[1]}],ids:['b']}
  const plans={type:'plans',states:['plan'],ids:['c']}
  const link={type:'view',link:'second'}
  const views=[{id:'one',icon:'Uni',label:'Ensimmäinen',blocks:[first,other,plans,link]},
    {id:'second',icon:'Uni',label:'Toinen',blocks:[plans]}]
  const t={...s.tree,views}
  const one=setMembership(t,['a','b','c'],'one',true,1)
  assert.deepEqual(one.views[0].blocks,[first,{...other,ids:['b','a','c']},plans,link])
  assert.deepEqual(setMembership(one,['a'],'one',false,1).views[0].blocks[0],first)
  const both=setMembership(one,['a'],'second',true)
  assert.deepEqual(both.views[1].blocks,[plans,{type:'set',ids:['a']}])
  assert.deepEqual(formNames(both,'a'),['Ensimmäinen','Toinen'])
  assert.deepEqual(formNames(setMembership(both,['a'],'one',false),'a'),['Toinen'])
  assert.equal(setMembership(t,['a'],'one',true,3),t)
  assert.equal(setMembership(t,['a'],'missing',true),t)
  assert.deepEqual(unpack(pack({...s,tree:both})).tree.views,both.views)
})
test('A field referenced exclusively by an intermediate result cannot be removed',()=>{
  const n={id:'row'},f={id:'minutes'}
  const calc={inputs:[],parts:[{calc:{inputs:[{source:fieldSource(n.id,f)}]}}]}
  const s={days:{},tree:{nodes:[n,{id:'calc',calc}]}}
  assert.ok(fieldInUse(s,n,f))
  assert.ok(!fieldInUse(s,n,{id:'other'}))
})
