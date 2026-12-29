import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newStore,extendSample} from '../src/demo.ts'
import {withTree} from '../src/tree.ts'
import {makeReader,headline,descriptor,wellnessRoles} from '../src/meters.ts'
import {ringIds,ringRows,originalRings,track} from '../src/rings.ts'
import {updateNode,setQuickRing} from '../src/goal-table.ts'
import {pack,unpack} from '../src/vault.ts'
import {rolling} from '../src/windows.ts'
import {snap,stepFrom} from '../src/slider.ts'

const date='2026-03-30'
const personal=()=>withTree(newStore(date))
const n={id:'a',kind:'slider',label:'Vire',independent:true,method:'today',goal:4,field:{key:'flow',label:'Vire',min:0,max:5,unit:''}}
const tree=()=>({...personal().tree,nodes:[n]})
test('Personal gauges start blank, demo gauges stay available, custom legacy selections survive',()=>{
  const s=personal()
  assert.deepEqual(ringIds(s.tree),[])
  assert.equal(wellnessRoles(s),false)
  assert.equal(headline(s,date)[0],'Oma päivä')
  assert.deepEqual(ringIds(withTree(extendSample(newStore(date,true))).tree),originalRings)
  const t=setQuickRing(tree(),n,'value')
  const inherited={...t,ringOrder:[...originalRings,'quick-a']}
  assert.deepEqual(ringIds(inherited),['quick-a'])
  const custom={...inherited,meters:{load:{...descriptor(s,'load'),label:'Uusi luku'}}}
  assert.deepEqual(ringIds(custom),['load','quick-a'])
  assert.deepEqual(ringIds({...custom,ringOrder:[]}),[])
})
test('Gauges display the raw reading or its score, retain settings on rename and round-trip in the vault',()=>{
  const s={...personal(),days:{[date]:{extra:{flow:3}}}}
  let t=setQuickRing(tree(),n,'value')
  assert.deepEqual(ringRows(t),[['quick-a']])
  t=track(t,{...t.tracking[0],max:12},true)
  t=updateNode(t,{...n,label:'Vire tänään',icon:'Uni'},date)
  assert.equal(t.tracking[0].label,'Vire tänään')
  assert.equal(t.tracking[0].icon,'Uni')
  assert.equal(t.tracking[0].max,12)
  assert.equal(makeReader({...s,tree:t}).sample(t.tracking[0].source,date),3)
  t=setQuickRing(t,t.nodes[0],'score')
  const loaded=unpack(pack(withTree(s,t)))
  assert.deepEqual(ringIds(loaded.tree),['quick-a'])
  assert.equal(loaded.tree.tracking.length,1)
  assert.equal(loaded.tree.tracking[0].max,undefined)
  assert.equal(makeReader(loaded).sample(loaded.tree.tracking[0].source,date),75)
  const disabled=updateNode(t,{...n,goal:undefined},date)
  assert.equal(disabled.tracking[0].source,'a')
  assert.deepEqual(ringIds(setQuickRing(disabled,n,'off')),[])
  assert.deepEqual(ringIds(updateNode(t,{...n,archived:true},date)),[])
})
test('An unconfigured card cannot be pinned, and unscored measurements cannot be pinned as points',()=>{
  const t=tree()
  assert.equal(setQuickRing(t,{id:'a',kind:'group',independent:true},'value'),t)
  assert.equal(setQuickRing(t,{...n,goal:undefined},'score'),t)
})
test('A calculated gauge reads the formula of its own card and follows changes to its sources',()=>{
  const m={id:'b',kind:'group',independent:true,label:'Tupla',calc:{label:'Tupla',unit:'',format:'number',min:0,max:10,
    method:'formula',formula:'A * 2',inputs:[{source:'a',name:'A',period:1,method:'mean',low:0,high:5,weight:100,lag:0}]}}
  const t=setQuickRing({...tree(),nodes:[n,m]},m,'value')
  const source=t.tracking[0].source
  assert.equal(source,'value:b')
  for(const flow of [undefined,0,1.5,4]){
    const read=makeReader({...personal(),tree:t,days:{[date]:{extra:{flow}}}})
    assert.equal(read.sample(source,date),flow==null?undefined:flow*2)
  }
})
test('One-day reads preserve a missing day, a real zero and observation counts',()=>{
  for(const method of ['sum','mean','max','min','median','last','count']){
    const settings={method,period:1}
    assert.deepEqual(rolling(date,()=>undefined,settings),{value:undefined,count:0})
    assert.deepEqual(rolling(date,()=>0,settings),{value:method==='count'?1:0,count:1})
  }
})
test('Slider snaps at the midpoint including a shortened final interval',()=>{
  assert.equal(snap(1.49,1,5,1),1)
  assert.equal(snap(1.5,1,5,1),2)
  assert.equal(snap(.15,0,1,.1),.2)
  assert.equal(snap(9.49,0,10,3),9)
  assert.equal(snap(9.5,0,10,3),10)
  assert.equal(snap(-8,-3,10,3),-3)
  assert.equal(snap(33,1,5,1),5)
})
test('Slider keyboard steps return from the maximum to the previous legal value',()=>{
  assert.equal(stepFrom(10,0,10,3,-1),9)
  assert.equal(stepFrom(9,0,10,3,1),10)
  assert.equal(stepFrom(.3,0,1,.1,-1),.2)
  assert.equal(stepFrom(.3,0,1,.1,1),.4)
  assert.equal(stepFrom(1,1,10,2,-1),1)
})
