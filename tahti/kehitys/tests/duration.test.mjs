import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newStore} from '../src/demo.ts'
import {withTree} from '../src/tree.ts'
import {sources,makeReader} from '../src/meters.ts'
import {togglePlan,status,withDay,running,moment} from '../src/entries.ts'
import {moveReason,moveLog} from '../src/move-log.ts'
import {rankedForms,viewsFor,planned,resolve} from '../src/views.ts'
import {pack,unpack,reconcile} from '../src/vault.ts'
import {startTime,finishTime,removeTime,dayTime,saveTime,history,timed,linkedForm,timerWindow,timerTotals,selectPeriod,periodLabel} from '../src/duration.ts'

const date='2026-03-30',tomorrow='2026-03-31'
const n={id:'training',label:'Sali',kind:'button',plan:true,timer:true,independent:true,timerForm:'one'}
const slider={id:'mood',label:'Olo',plan:true,kind:'slider',independent:true,field:{key:'mood',label:'Olo',max:10}}
const blank=()=>{
  const s=withTree(newStore(date))
  return {...s,tree:{...s.tree,nodes:[n,slider],views:[{id:'one',label:'Voima',icon:'Lista',blocks:[{type:'set',ids:['mood']}]}]}}
}
const starting=moment(date,'15:00'),ending=moment(date,'16:30')
const exact={start:starting,end:ending}
const minutes=v=>({date,minutes:v})
const read=(s,id,day=date)=>makeReader(s).sample(id+':training',day)

test('Intent, value and time are independently usable and a second start cannot duplicate a timer',()=>{
  const s=blank()
  assert.ok(timed(s.tree,n))
  assert.equal(linkedForm(s.tree,n),'one')
  const plan=withDay(s,date,togglePlan({},n))
  const started=startTime(plan,n,starting)
  assert.equal(startTime(started,n,starting+100),started)
  assert.equal(read(started,'time'),undefined)
  const opened=unpack(pack(started))
  const completed=finishTime(opened,n,running(opened)[0].item,ending)
  assert.deepEqual(running(completed),[])
  assert.equal(read(completed,'time'),90)
  assert.equal(read(completed,'intent'),1)
  assert.equal(makeReader(completed).sample('training',date),1)
  assert.equal(read(completed,'runs'),1)
  assert.equal(read(completed,'avgtime'),90)
  assert.equal(completed.days[date].actions.training,'done')
  for(const id of ['time','avgtime','runs','intent'])assert.ok(sources(completed).some(o=>o.source===id+':training'))
  const withOther=withDay(completed,date,{...completed.days[date],extra:{mood:3}})
  const undo=removeTime(withOther,n,history(withOther,n)[0].item)
  assert.deepEqual(undo.days[date],{...plan.days[date],extra:{mood:3}})
})
test('Completion without a time is not a zero-minute sample and adding its time does not double count',()=>{
  const s=withDay(blank(),date,status({},n,'done'))
  assert.equal(read(s,'runs'),1)
  assert.equal(read(s,'time'),undefined)
  assert.equal(read(s,'avgtime'),undefined)
  const first=saveTime(s,n,minutes(60))
  assert.equal(read(first,'runs'),1)
  const second=saveTime(first,n,minutes(30))
  assert.deepEqual(dayTime(second.days[date],n),{count:2,measured:2,total:5400000,average:2700000})
  assert.equal(read(second,'avgtime'),45)
  const edited=saveTime(second,n,minutes(90),history(second,n)[1].item)
  assert.equal(read(edited,'time'),150)
  assert.deepEqual(removeTime(first,n,history(first,n)[0].item).days,s.days)
  const moved=moveLog(first,n,date,tomorrow)
  assert.equal(read(moved,'time',tomorrow),60)
  assert.equal(read(moved,'time'),undefined)
})
test('Overnight times are split on local midnight and count as a single completed visit',()=>{
  const s=blank()
  const next=saveTime(s,n,{start:moment(date,'23:30'),end:moment(tomorrow,'01:00')})
  const restored=unpack(pack(next))
  assert.equal(history(restored,n).length,1)
  assert.equal(read(restored,'time'),30)
  assert.equal(read(restored,'time',tomorrow),60)
  assert.equal(read(restored,'avgtime'),90)
  assert.equal(read(restored,'runs',tomorrow),0)
  assert.equal(read(restored,'runs'),1)
  assert.ok(moveReason(restored,n,date,'2026-03-28'))
  assert.deepEqual(removeTime(restored,n,history(restored,n)[0].item).days,{})
})
test('Only exact overlapping intervals conflict. Corrections can replace their own time',()=>{
  const s=blank(),first=saveTime(s,n,exact)
  for(const input of [minutes(0),minutes(-1),minutes(1441),exact,{...exact,end:starting},{...exact,start:starting-500}])
    assert.equal(saveTime(first,n,input),first)
  assert.equal(saveTime(s,n,exact,undefined,ending-1),s)
  const edited=saveTime(first,n,{...exact,end:ending-600000},history(first,n)[0].item)
  assert.equal(read(edited,'time'),80)
  assert.equal(read(saveTime(edited,n,minutes(10)),'time'),90)
})
test('Forms rank by number of matching rules, include manual and unmatched forms and respect ties',()=>{
  const s=blank(),one=s.tree.views[0]
  const time={kind:'time',from:'18:00',to:'03:00'},week={kind:'week',days:[1]},parity={kind:'parity',value:0}
  s.tree.views=[one,{...one,id:'two',rules:[week]},{...one,id:'three',manual:true,rules:[time,week,parity]},
    {...one,id:'four',rules:[time]},{...one,id:'five',rules:[{...parity,value:1}]}]
  const ctx={date,store:s,time:'21:00'}
  assert.deepEqual(rankedForms(ctx).map(({view,score})=>[view.id,score]),[['three',3],['two',1],['four',1],['one',0],['five',0]])
  assert.deepEqual(viewsFor(ctx).map(v=>v.id),['two','four','one'])
  assert.deepEqual(rankedForms({...ctx,date:'2026-04-06',time:'12:00'}).map(o=>o.view.id),['two','three','five','one','four'])
  assert.equal(resolve(one,ctx)[0].n,slider)
  assert.equal(resolve(s.tree.views[2],ctx)[0].n,slider)
  assert.deepEqual(unpack(pack(s)).tree.views,s.tree.views)
})
test('Reconciliation preserves another card and a complete timer, and asks about conflicting times',()=>{
  const base=blank(),local=saveTime(base,n,minutes(25)),remote=withDay(base,date,togglePlan({},slider))
  const merged=reconcile(base,local,remote)
  assert.deepEqual(merged.conflicts,[])
  assert.equal(read(merged.data,'time'),25)
  assert.ok(planned(merged.data.days[date],'mood'))
  const conflict=reconcile(base,local,saveTime(base,n,minutes(45)))
  assert.ok(conflict.conflicts.length)
})

test('An explicit no is independent of planning and undo restores its actual state',()=>{
  const skipped=status({},n,'skip')
  assert.equal(planned(skipped,n.id),false)
  const intended=togglePlan(skipped,n)
  assert.ok(planned(intended,n.id))
  assert.ok(intended.skipped.training)
  assert.deepEqual(togglePlan(intended,n),skipped)
  for(const d of [skipped,intended]){
    const s=withDay(blank(),date,d),after=saveTime(s,n,minutes(10))
    assert.deepEqual(removeTime(after,n,history(after,n)[0].item).days,s.days)
  }
})
test('Concurrent activities can attach the same form without sharing a clock',()=>{
  const alt={...n,id:'walking'}
  const a=startTime(blank(),n,starting)
  const both=startTime(a,alt,starting+60000)
  const stopped=finishTime(both,n,running(both).find(v=>v.id===n.id).item,ending)
  assert.deepEqual(running(stopped).map(v=>v.id),[alt.id])
  assert.equal(read(stopped,'time'),90)
})

test('Nyt includes today and six or 29 earlier dates, sorted by measured time without hiding unused timers',()=>{
  let s=blank()
  const walk={...n,id:'walk'},yoga={...n,id:'yoga'},unused={...n,id:'unused'}
  s.tree.nodes.push(walk,yoga,unused,{...n,id:'old',archived:true},{...n,id:'copy',source:n.id})
  const at=moment(tomorrow,'19:00')
  for(const [node,day,v] of [[n,date,90],[walk,date,15],[walk,'2026-03-24',100],[yoga,'2026-03-23',140],
      [yoga,'2026-03-01',60],[n,'2026-02-28',500],[n,tomorrow,600]]){
    s=saveTime(s,node,{date:day,minutes:v},undefined,at)
  }
  const before=structuredClone(s)
  const totals=days=>timerTotals(timerWindow(s,date,days),ending).map(row=>[row.n.id,row.total/60000])
  assert.deepEqual(totals(1),[['training',90],['walk',15],['yoga',0],['unused',0]])
  assert.deepEqual(totals(7),[['walk',115],['training',90],['yoga',0],['unused',0]])
  assert.deepEqual(totals(30),[['yoga',200],['walk',115],['training',90],['unused',0]])
  assert.deepEqual(s,before)
})

test('Nyt shows yesterday only on longer periods, and averages all days even without entries',()=>{
  const s=saveTime(blank(),n,minutes(90),undefined,ending)
  let selected={days:1,average:false}
  const tap=days=>{
    selected=selectPeriod(selected,days)
    const [row]=timerTotals(timerWindow(s,tomorrow,selected.days),moment(tomorrow,'00:00'))
    return periodLabel(row.total,selected)
  }
  assert.equal(tap(1),'0 min')
  assert.equal(tap(7),'1 h 30 min')
  assert.equal(tap(7),'13 min/pv')
  assert.equal(tap(30),'3 min/pv')
  assert.equal(tap(30),'1 h 30 min')
  assert.equal(tap(30),'3 min/pv')
  assert.equal(tap(1),'0 min')
  assert.equal(tap(1),'0 min')
  assert.equal(tap(30),'1 h 30 min')
})

test('Nyt clips unsplit clock intervals but keeps manually entered durations on their chosen day',()=>{
  const s=blank()
  const start=moment(date,'23:30'),end=moment(tomorrow,'00:15')
  s.days={[date]:{spans:{training:[{start,end},{start,end,manual:true}]}}}
  const total=(key,days)=>timerTotals(timerWindow(s,key,days),end)[0].total/60000
  assert.equal(total(date,1),30+45)
  assert.equal(total(tomorrow,1),15)
  assert.equal(total(tomorrow,7),90)
})

test('Nyt clips live time to local midnight and agrees with finished spans across the clock change',()=>{
  const start=moment('2026-03-23','22:55'),end=moment(date,'00:25')
  const s=startTime(blank(),n,start)
  const done=finishTime(s,n,running(s)[0].item,end)
  for(const [days,first] of [[1,date],[7,'2026-03-24'],[30,'2026-03-01']]){
    const expected=end-Math.max(start,moment(first,'00:00'))
    for(const state of [s,done]){
      const [row]=timerTotals(timerWindow(state,date,days),end)
      assert.equal(row.total,expected)
      assert.equal(!!row.live,state===s)
    }
  }
})

test('A timer can be stopped after disabling it, and undo is available even for a past entry outside the period',()=>{
  let s=startTime(blank(),n,starting)
  const disabled={...s,tree:{...s.tree,nodes:[{...n,timer:false}]}}
  const [row]=timerTotals(timerWindow(disabled,date,1),ending)
  assert.equal(row.live.start,starting)
  assert.equal(row.total,90*60000)
  s=finishTime(s,n,row.live,ending)
  s=saveTime(s,n,{date:'2026-01-03',minutes:15},undefined,ending+3000)
  const win=timerWindow(s,date,1)
  assert.equal(win.undoUntil,ending+63000)
  assert.equal(win.visible[0].recent.savedAt,ending+3000)
  assert.equal(timerTotals(win,ending+4000)[0].total,90*60000)
})
