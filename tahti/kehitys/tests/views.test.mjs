import {defaults} from '../src/model.ts'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newStore,extendSample} from '../src/demo.ts'
import {withTree,replace,append,treeNode,evaluate,rawValue,scoreEnabled,preserveScores,historyValues} from '../src/tree.ts'
import {makeReader,independent,checkMeter} from '../src/meters.ts'
import {record,observations,status,setSpans,running,aggregate,withDay,moment} from '../src/entries.ts'
import {moveLog,moveReason} from '../src/move-log.ts'
import {viewList,viewsFor,saveView,tagsFor,resolve,matches,recursiveView} from '../src/views.ts'
import {pack,unpack,reconcile,copy} from '../src/vault.ts'
const date='2026-03-30'
const demo=()=>withTree(extendSample(newStore(date,true)))
const blank=()=>withTree({days:{},start:date,prefs:defaults})
const other='2026-03-31'
const item=(value,time)=>({at:moment(date,time),value})
const input=(name,source,weight=1)=>({name,source,period:1,method:'mean',lag:0,weight,low:0,high:100,invert:false})
const calc=(id,inputs,formula='A')=>({id,label:id,kind:'group',independent:true,field:{key:'virtual-'+id,unit:'p',label:id,max:100},calc:{label:id,method:'formula',formula,inputs,unit:'',min:0,max:100,format:'points'}})
test('Moving a measured card to another root preserves the former parent scores, weights and charts',()=>{
  const s=demo(),t=independent(s.tree)
  const moved=replace(t,{...treeNode(t,'counter-gym0'),parent:'field-mood'})
  const result=withTree(s,moved)
  for(const n of s.tree.nodes.filter(n=>scoreEnabled(s.tree,n))){
    const old=historyValues(s,n,date,12),after=historyValues(result,treeNode(moved,n.id),date,12)
    assert.deepEqual(old.map(x=>x?.toFixed(7)),after.map(x=>x?.toFixed(7)))
  }
  assert.throws(()=>replace(moved,{...treeNode(moved,'field-mood'),parent:'counter-gym0'}))
  assert.equal(unpack(JSON.stringify(result),true,true).tree.nodes.find(n=>n.id==='counter-gym0').parent,'field-mood')
})
test('Formula cards can use readings, scores, other formulas and a custom curve for an exact range',()=>{
  const s=blank()
  const a=calc('a',[input('A','field-energy')],'A * 10')
  const b={...calc('b',[input('A','value:a'),input('B','score:a')],'KA(A;B)'),goal:20,ceiling:30}
  const tree=append(append(independent(s.tree),a),b)
  const data={...s,tree,days:{[date]:{sleep:{values:{energy:4}}}}}
  const read=makeReader(data)
  assert.equal(read.sample('value:b',date),40)
  assert.equal(read.sample('score:b',date),75)
  const alt={...data,tree:replace(tree,calc('a',[input('A','score:b')]))}
  assert.match(checkMeter(alt,'user-draft','b'),/Kehä/)
  assert.equal(makeReader(alt).sample('value:b',date),undefined)
  assert.throws(()=>pack(alt))
  const saved=preserveScores(data,{...data,tree:replace(tree,{...a,calc:{...a.calc,formula:'A * 5'}})},other)
  assert.equal(makeReader(saved).sample('score:b',date),75)
  assert.equal(makeReader(unpack(pack(saved))).sample('score:b',date),75)
})
test('Formulas using a weighted date blend ignore truly missing observations',()=>{
  const s=blank()
  const a=calc('a',[{...input('A','field-mood'),method:'blend',mix:[50,50,0,0,0,0,0]}])
  const data={...s,tree:append(s.tree,a),days:{[date]:{mind:{values:{mood:2}}},[other]:{mind:{values:{mood:4}}}}}
  assert.equal(makeReader(data).sample('value:a',other),3.5)
  assert.equal(makeReader(data).sample('value:a',date),2)
})
test('Intent suggests a session without silently logging it, and can be acknowledged or skipped',()=>{
  const s=blank(),gym=treeNode(s.tree,'gym'),day=status({},gym,'plan')
  const ctx={store:withDay(s,date,day),date,time:'20:00'}
  const night=viewList(s.tree).find(v=>v.id==='night')
  assert.equal(rawValue(gym,day),undefined)
  assert.ok(viewsFor(ctx).some(v=>v.id==='gym'))
  assert.ok(resolve(night,ctx).some(r=>r.n===gym))
  for(const state of ['skip','done']){
    const d=status(day,gym,state),next={...ctx,store:withDay(s,date,d)}
    assert.ok(!viewsFor(next).some(v=>v.id==='gym'))
    assert.equal(rawValue(gym,d),state==='skip'?0:1)
    assert.ok(resolve(night,next).some(r=>r.n===gym))
    assert.equal(makeReader(next.store).sample('intent:gym',date),1)
    assert.deepEqual(status(d,gym),{})
  }
})
test('Time windows wrap midnight, day overrides beat repeating schedules, and rules combine',()=>{
  const s=blank()
  s.tree.schedule={work:[1,2],family:date,tags:['Oma']}
  assert.deepEqual(tagsFor(s.tree,date),['Työpäivä','Lapsiviikko'])
  assert.deepEqual(tagsFor(s.tree,'2026-04-06'),['Työpäivä'])
  assert.deepEqual(tagsFor(s.tree,'2026-04-13'),['Työpäivä','Lapsiviikko'])
  const rules=[{kind:'time',from:'21:00',to:'03:00'},{kind:'tag',tag:'Työpäivä'},{kind:'cycle',start:date,every:3,span:1}]
  assert.ok(matches({rules},{store:s,date,time:'01:00'}))
  const ctx={store:withDay(s,date,{tags:['Loma']}),date,time:'21:30'}
  assert.equal(matches({rules},ctx),false)
  assert.equal(matches({rules,any:true},ctx),true)
})
test('Named views share the same metrics, deduplicate combined sections and reject recursive views',()=>{
  const s=blank(),m=treeNode(s.tree,'field-mood')
  const v={id:'mine',label:'Testi',icon:'Uni',manual:true,blocks:[{type:'set',ids:[m.id]},{type:'view',link:'night'}]}
  const store={...s,tree:saveView(s.tree,v)}
  assert.equal(resolve(v,{store,date}).filter(r=>r.n===m).length,1)
  assert.ok(!viewsFor({store,date}).some(o=>o.id===v.id))
  const loop={...v,blocks:[{type:'view',link:'mine'}]}
  assert.equal(recursiveView([loop],loop),true)
  assert.throws(()=>pack({...store,tree:saveView(store.tree,loop)}))
  assert.equal(unpack(pack(store)).tree.views.at(-1).id,'mine')
})
test('Intra-day readings are ordered, corrected and moved together with their aggregate and time',()=>{
  const s=blank(),n={...treeNode(s.tree,'field-mood'),repeat:'mean',timer:true}
  const rows=[item(4,'18:00'),item(2,'07:00')]
  let d=record(status({},n,'plan'),n,rows)
  assert.equal(rawValue(n,d),3)
  const ordered=observations(d,n,date)
  assert.deepEqual(['mean','first','last','sum','change','max','min','count'].map(k=>aggregate(ordered,k)),[3,2,4,6,2,4,2,2])
  d=record(d,n,[ordered[0],item(3,'19:00')])
  const start=moment(date,'13:00')
  const store=withDay({...s,tree:replace(s.tree,n)},date,setSpans(d,n,[{start}]))
  assert.ok(moveReason(store,n,date,other))
  assert.equal(running(unpack(pack(store))).length,1)
  const ended=withDay(store,date,setSpans(d,n,[{start,end:start+45*60000}]))
  const moved=moveLog(ended,n,date,other)
  assert.equal(moved.days[date],undefined)
  assert.equal(moved.days[other].intents[n.id],true)
  assert.equal(rawValue(n,moved.days[other]),2.5)
  assert.equal(observations(moved.days[other],n,other)[0].at,moment(other,'07:00'))
  assert.equal(makeReader(moved).sample('time:'+n.id,other),45)
  assert.equal(makeReader(moved).sample('visits:'+n.id,other),2)
})
test('A timer used as the value counts completed minutes only, and sync keeps independent observations',()=>{
  const s=blank(),n={...treeNode(s.tree,'field-focus'),control:'timer'}
  const start=moment(date,'10:00')
  const a=setSpans({},n,[{start,end:start+60000},{start:start+120000}])
  assert.equal(rawValue(n,a),1)
  const mood={...treeNode(s.tree,'field-mood'),repeat:'last'}
  const b=record({},mood,[item(3,'08:00')])
  const merged=reconcile(copy(s),withDay(s,date,a),withDay(s,date,b))
  assert.deepEqual(merged.conflicts,[])
  assert.equal(merged.data.days[date].samples.mood.length,1)
  assert.equal(running(merged.data).length,1)
})
