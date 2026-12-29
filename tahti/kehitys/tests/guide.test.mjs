import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newStore} from '../src/demo.ts'
import {withTree,preserveScores,treeNode,replace} from '../src/tree.ts'
import {pack,unpack,reconcile} from '../src/vault.ts'
import {saveTime} from '../src/duration.ts'
import {rankedForms,resolve} from '../src/views.ts'
import {makeReader} from '../src/meters.ts'
import {applyPicks,calculated,combined,emptyMeter,pickOptions} from '../src/composition.ts'
import {initialGuide,readGuide,keepDraft,finishDraft,guideKey,cardSteps,nextTopic,draftCard,initialSplit,
  newForm,addForm,formIssue,arrangeHome,ringOf,setTimer} from '../src/guide.ts'

const date='2026-03-30'
const empty=()=>withTree(newStore(date))
const gym={id:'own-gym',kind:'button',label:'Salitreeni',plan:true,timer:true,goal:3,period:7,method:'sum',independent:true}
const walk={...gym,id:'own-walk',label:'Kävely'}
const draft=n=>({kind:n.calc?'calc':'goal',step:0,n})
function add(s,n){
  const result=draftCard(s,draft(n),date)
  assert.equal(result.issue,undefined)
  return preserveScores(s,withTree(s,result.tree),date)
}
test('Guide can resume separate goal, form and display drafts without saving any of them to the diary',()=>{
  let p=keepDraft(initialGuide(),{...draft(gym),step:3})
  p=keepDraft(p,newForm('view-1'))
  p=keepDraft(p,{kind:'display',step:1,home:{},rings:{}})
  assert.deepEqual(readGuide(JSON.stringify(p)),p)
  assert.equal(p.drafts.goal.n.label,'Salitreeni')
  assert.notEqual(guideKey('personal'),guideKey('sample'))
  const next=finishDraft(p,'goal',gym.id)
  assert.deepEqual(next.recent,[gym.id])
  assert.equal(next.working,undefined)
  assert.deepEqual(Object.keys(next.drafts),['form','display'])
  assert.deepEqual(readGuide('{bad'),initialGuide())
  assert.deepEqual(readGuide(JSON.stringify({...p,drafts:{goal:{kind:'goal',step:2,n:{}}}})),initialGuide())
  assert.equal(cardSteps(gym).includes('values'),false)
  assert.ok(cardSteps(gym).includes('amount'))
  assert.ok(!cardSteps({...gym,goal:undefined}).includes('amount'))
})
test('Guide suggests a next task based on real data and saves only the current card',()=>{
  const base=empty(),one=add(base,gym),two=add(one,walk)
  assert.deepEqual(base.tree.nodes,[])
  assert.deepEqual(one.tree.nodes.map(n=>n.label),['Salitreeni'])
  assert.equal(nextTopic(base),'goal')
  assert.equal(nextTopic(one),'display')
  assert.equal(nextTopic(two),'calc')
  assert.deepEqual(unpack(pack(two)).tree.nodes.map(n=>n.label),['Salitreeni','Kävely'])
})
test('Resuming an edit preserves newer unrelated entries and refuses changes to the card itself',()=>{
  const old=add(empty(),gym)
  const before=treeNode(old.tree,gym.id)
  const editing=JSON.parse(JSON.stringify({...draft({...before,goal:4}),before}))
  const changed=add(saveTime(old,gym,{minutes:45,date:'2026-03-29'},undefined,new Date(date+'T12:00').getTime()),walk)
  const result=draftCard(changed,editing,date)
  assert.equal(result.issue,undefined)
  const saved=preserveScores(changed,withTree(changed,result.tree),date)
  assert.deepEqual(saved.days,changed.days)
  assert.equal(saved.tree.nodes.length,2)
  assert.equal(saved.tree.nodes[0].goal,4)
  assert.equal(saved.scoreRules[0].nodes[0].goal,3)
  assert.ok(draftCard(saved,editing,date).stale)
  assert.ok(draftCard(empty(),editing,date).stale)
  assert.ok(draftCard(old,draft(gym),date).stale)
})
test('Guided time sources, multiple picks and manual weights use the shared calculation engine',()=>{
  const s=add(add(empty(),gym),walk)
  const opts=pickOptions(s,'combined')
  const sources=['time:'+gym.id,'time:'+walk.id]
  const one=applyPicks(emptyMeter('Liikunta'),sources.slice(0,1),opts)
  const two=applyPicks(one,sources,opts)
  assert.equal(two.inputs.length,2)
  assert.deepEqual(initialSplit(one,two,false).inputs.map(i=>i.weight),[50,50])
  assert.deepEqual(initialSplit(one,two,true).inputs.map(i=>i.weight),[100,0])
  const m={...two,inputs:two.inputs.map((i,k)=>({...i,weight:k?30:70}))}
  assert.deepEqual(initialSplit(m,applyPicks(m,['score:'+gym.id],opts),false).inputs.map(i=>i.weight),[70,30,0])
  const total=combined(emptyMeter('Liikunta'),two.inputs,opts,'SUMMA')
  const n=calculated({id:'combined',independent:true,label:total.label},total)
  const withBoth=[gym,walk].reduce((d,card)=>saveTime(d,card,{date,minutes:card===gym?60:25},undefined,new Date(date+'T23:00').getTime()),add(s,n))
  const restored=unpack(pack(withBoth))
  assert.equal(makeReader(restored).node(n.id,date).value,85)
  assert.ok(draftCard(s,draft({...n,calc:{...total,inputs:total.inputs.map(i=>({...i,source:'value:combined'}))}}),date).issue)
  assert.ok(draftCard(add(empty(),gym),draft(n),date).issue)
})
test('Homepage selections keep other rings, the old order and the latest diary intact',()=>{
  const s=add(add(empty(),gym),walk)
  const base=arrangeHome(s.tree,{home:{[gym.id]:true},rings:{[gym.id]:'score'}})
  const edited=arrangeHome(base,{home:{[walk.id]:true},rings:{[walk.id]:'value'}})
  assert.deepEqual(edited.home,[gym.id,walk.id])
  assert.equal(ringOf(edited,gym.id),'score')
  assert.equal(ringOf(edited,walk.id),'value')
  assert.deepEqual(edited.ringOrder,['quick-'+gym.id,'quick-'+walk.id])
  assert.deepEqual(s.tree.home,[])
  assert.equal(arrangeHome(edited,{home:{[gym.id]:true},rings:{[walk.id]:'value'}}),edited)
  assert.deepEqual(unpack(pack(withTree(s,edited))).tree.home,edited.home)
})
test('Saved guide forms keep their order and use the same timed activity, ranking, records and sync format',()=>{
  const base=add(add(empty(),gym),walk)
  const f=newForm('view-1')
  f.v.label='Salipäivä'
  f.v.blocks[0].ids=[walk.id,gym.id]
  f.links=[gym.id]
  f.v.rules=[{kind:'time',from:'18:00',to:'22:00'},{kind:'week',days:[1]}]
  const t=addForm(base.tree,f)
  const local=withTree(base,t)
  const remote=saveTime(base,gym,{date,minutes:60},undefined,new Date(date+'T23:00').getTime())
  const merged=reconcile(base,unpack(pack(local)),remote)
  assert.deepEqual(merged.conflicts,[])
  const ctx={store:merged.data,date,time:'20:00'}
  const first=rankedForms(ctx)[0]
  assert.equal(first.view.id,f.v.id)
  assert.equal(first.score,2)
  assert.deepEqual(resolve(first.view,ctx).map(r=>r.n.id),[walk.id,gym.id])
  assert.equal(makeReader(merged.data).sample('time:'+gym.id,date),60)
  assert.equal(t.nodes[0].timerForm,f.v.id)
  assert.ok(formIssue(t,f))
  assert.ok(formIssue(replace(base.tree,{...gym,archived:true}),f))
  assert.ok(formIssue(setTimer(base.tree,gym,'none'),f))
  assert.equal(setTimer(t,t.nodes[0],'required','').nodes[0].timerForm,'')
  assert.equal(formIssue(base.tree,{...f,links:['other']}),'Valitse ajanotto uudelleen.')
})
