import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newStore} from '../src/demo.ts'
import {withTree,buildTree,isBlank,rawValue,scoreEnabled,preserveScores} from '../src/tree.ts'
import {defaults} from '../src/model.ts'
import {copy,pack,unpack,isEmpty,reconcile} from '../src/vault.ts'
import {sources,descriptor,prepare,checkMeter} from '../src/meters.ts'
import {resolve,viewList,canMark} from '../src/views.ts'
import {allTags,gridBase,emptyMeter,calculated,addInput} from '../src/composition.ts'
import {planRemoval} from '../src/remove-goals.ts'
const date='2026-03-20'
const blank=()=>withTree(newStore(date))
const old=()=>withTree({days:{},start:date,prefs:defaults})
const button=id=>({id,label:id,kind:'button',independent:true,plan:true})
const named=()=>withTree(blank(),{...blank().tree,nodes:['sport','food','sleep','money','social','work','mind'].map(id=>({
  id,label:id,kind:'group',independent:true,check:false
}))})
test('Personal startup and an explicitly empty vault stay empty, even after reloading',()=>{
  const s=blank()
  assert.deepEqual(buildTree(s).nodes,[])
  assert.deepEqual(s.prefs.active,[])
  assert.ok(isEmpty(s)&&isEmpty(old()))
  assert.deepEqual(withTree(unpack(pack(s))).tree.nodes,[])
  assert.throws(()=>unpack(JSON.stringify({...s,tree:{...s.tree,nodes:null}}),true))
  for(const key of ['power','load','third']){
    const m=prepare(s,key,'weighted',descriptor(s,key))
    assert.equal(checkMeter({...s,tree:{...s.tree,meters:{[key]:m}}},key),undefined)
  }
})
test('Named placeholders have no default links, tags, entries, points, timers or hidden questions',()=>{
  const s=named()
  s.days[date]={actions:{sport:'done'}}
  const t=gridBase(s.tree)
  assert.deepEqual(allTags(t),[])
  assert.deepEqual(t.nodes,s.tree.nodes)
  for(const node of t.nodes){
    assert.ok(isBlank(node)&&!canMark(node)&&!scoreEnabled(t,node))
    assert.equal(rawValue(node,s.days[date]),undefined)
    assert.ok(!sources(s).some(o=>o.source===node.id))
  }
  assert.ok(viewList(t).every(v=>!resolve(v,{store:s,date}).length))
  assert.deepEqual(withTree(unpack(pack(s))).form,{actions:[],selected:[],custom:[]})
})
test('A remote cleanup wins over untouched settings without replacing local journal additions',()=>{
  const base=old(),remote=named(),local=copy(base)
  base.days[date]=local.days[date]=remote.days[date]={extra:{x:1}}
  local.days['2026-03-21']={extra:{y:2}}
  const change=reconcile(base,local,remote)
  assert.deepEqual(change.conflicts,[])
  assert.deepEqual(change.data.days,local.days)
  assert.deepEqual(change.data.tree,remote.tree)
  const emptied=withTree(change.data,planRemoval(change.data,change.data.tree.nodes.map(n=>n.id)).tree)
  const merged=reconcile(change.data,change.data,unpack(pack(emptied)))
  assert.deepEqual(merged.data.tree.nodes,[])
  assert.deepEqual(merged.data.days,local.days)
})
test('Deleting cards cleans lists, tracking, aliases, view filters and keeps children and raw logs',()=>{
  const s=blank(),t=s.tree
  t.nodes=[button('a'),{...button('b'),parent:'a'},{...button('alias'),source:'a'}]
  t.am=t.day=t.home=t.gridOrder=['a','b','alias']
  t.tracking=[{id:'p',source:'score:a',period:1,method:'mean',label:'X'}]
  t.ringOrder=['power','p']
  t.ringBreaks=['p']
  t.views=[{id:'my',icon:'',label:'Test',session:'a',blocks:[{type:'plans',ids:['a']},{type:'set',ids:['a','b']}]}]
  s.days[date]={actions:{a:'done',b:'plan'}}
  s.snooze={a:date}
  s.comparison={x:'p',y:'b',lag:1,n:7}
  const before=copy(s)
  const plan=planRemoval(s,['a'])
  const after=unpack(pack(preserveScores(s,withTree(s,plan.tree),'2026-03-21')))
  assert.deepEqual(copy(s),before)
  assert.deepEqual(after.days,before.days)
  assert.deepEqual(after.tree.nodes.map(n=>n.id),['b'])
  assert.equal(after.tree.nodes[0].parent,undefined)
  for(const field of ['am','day','home','gridOrder'])assert.deepEqual(after.tree[field],['b'])
  assert.deepEqual(after.tree.tracking,[])
  assert.deepEqual(after.tree.ringOrder,['power'])
  assert.deepEqual(after.tree.ringBreaks,[])
  assert.deepEqual(after.tree.views[0].blocks,[{type:'set',ids:['b']}])
  assert.equal(after.tree.views[0].session,undefined)
  assert.equal(after.comparison,undefined)
  assert.equal(after.snooze.a,undefined)
})
test('A running timer or a remaining formula or view rule cannot lose its source on deletion',()=>{
  const s=blank(),t=s.tree
  const m={...emptyMeter('Tulos'),inputs:addInput([],{source:'a',low:0,high:1})}
  t.nodes=[button('a'),calculated({...button('b'),label:'Tulos'},m)]
  assert.throws(()=>planRemoval(s,['a']),/Tulos/)
  assert.equal(planRemoval(s,['a','b']).tree.nodes.length,0)
  t.nodes.pop()
  t.meters={load:m}
  assert.throws(()=>planRemoval(s,['a']),/mittarissa/)
  t.meters=undefined
  t.views=[{id:'v',label:'Testi',rules:[{kind:'done',id:'a'}],blocks:[]}]
  assert.throws(()=>planRemoval(s,['a']),/Testi/)
  t.views=[]
  s.days[date]={spans:{a:[{start:1}]}}
  assert.throws(()=>planRemoval(s,['a']),/ajanotto/)
})
