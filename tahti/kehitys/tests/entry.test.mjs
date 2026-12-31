import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readLines,makeLine,saveLines} from '../src/series.ts'
import {lineIssue,defaultRows,readyToAdd,specIssue} from '../src/rows.ts'
import {slideFraction} from '../src/slider.ts'
import {dayTime,saveTime,removeTime} from '../src/duration.ts'
import {hhmm,moment} from '../src/entries.ts'
import {pack,unpack} from '../src/vault.ts'
import {withTree,append} from '../src/tree.ts'
import {newStore} from '../src/demo.ts'

const date='2026-03-16',now=moment(date,'13:48')
const rowSpec=defaultRows('gym')
const rows={id:'log',rowSpec,control:'rows',showTime:true}
const series={id:'test',field:{key:'moodValue',max:100},repeat:'mean'}
test('A draft needs a real value, accepts zero and respects required fields and steps',()=>{
  const [a,b]=rowSpec.fields,fields=[{...a,required:true},b]
  assert.equal(readyToAdd(fields,{}),false)
  assert.equal(readyToAdd(fields,{[b.id]:2}),false)
  assert.equal(readyToAdd(fields,{[a.id]:0}),true)
  assert.equal(readyToAdd(fields,{[a.id]:6,[b.id]:1}),false)
  assert.equal(readyToAdd(fields,{[a.id]:2.5,[b.id]:1}),true)
  assert.ok(specIssue({...rows,rowSpec:{...rowSpec,fields:[{...a,fill:1}]}}))
})
test('Row timestamps are optional and old rows stay intact during an edit',()=>{
  const old={id:'old',values:{}},draft={values:{[rowSpec.fields[0].id]:0}}
  const added=makeLine(rows,date,draft)
  assert.match(added.time,/^\d\d:\d\d$/)
  assert.equal(makeLine({...rows,showTime:false},date,draft).time,undefined)
  assert.equal(makeLine({...rows,rowSpec:{...rowSpec,single:true}},date,draft).time,undefined)
  assert.equal(lineIssue([old,added]),false)
  assert.equal(lineIssue([{...added,time:'24:60'}]),true)
  const day=saveLines(rows,{},date,[old,added])
  assert.deepEqual(readLines(rows,day,date),[old,added])
  assert.deepEqual(saveLines(rows,day,date,[]),{})
})
test('Backups preserve entry options and clock labels alongside older rows',()=>{
  const s=withTree(newStore(date))
  const card={...rows,kind:'amount',label:'Soutu',field:{key:'rows-log',max:1000,label:'Soutu',unit:'sarjaa'},
    independent:true,rowSpec:{...rowSpec,single:false,fields:rowSpec.fields.map(f=>({...f,required:true,fill:true}))}}
  const list=[{id:'one',values:{}},{id:'two',time:'09:54',values:{[rowSpec.fields[0].id]:30,[rowSpec.fields[1].id]:6}}]
  const data={...s,tree:append(s.tree,card),days:{[date]:saveLines(card,{},date,list)}}
  const restored=unpack(pack(data))
  assert.deepEqual(restored.tree.nodes.find(n=>n.id===card.id).rowSpec,card.rowSpec)
  assert.deepEqual(readLines(card,restored.days[date],date),list)
  assert.throws(()=>unpack(pack({...data,days:{[date]:saveLines(card,{},date,[{...list[1],time:'bad'}])}})))
})
test('Repeated entries preserve sessions, precise timestamps and other observations',()=>{
  const at=now+45236,first={at,value:6,session:11}
  const day={samples:{moodValue:[first]},extra:{moodValue:6}}
  const list=readLines(series,day,date)
  const second=makeLine(series,date,{values:{value:8}},12)
  const after=saveLines(series,day,date,[...list,second])
  assert.equal(after.extra.moodValue,7)
  const result=readLines(series,after,date)
  assert.deepEqual(result.find(l=>l.sample.session===11).sample,first)
  const edited=saveLines(series,after,date,result.map(l=>l.sample.session===12?{...l,time:'14:30',values:{value:10}}:l))
  assert.equal(edited.extra.moodValue,8)
  const last=edited.samples.moodValue.at(-1)
  assert.equal(hhmm(last.at),'14:30')
  assert.equal(last.session,12)
  assert.equal(saveLines(series,edited,date,[]).samples,undefined)
  assert.equal(readLines(series,{extra:{moodValue:0}},date)[0].values.value,0)
})
test('Precision changes speed symmetrically without shifting the current value',()=>{
  assert.equal(slideFraction(.25,50,100,0),.75)
  assert.equal(slideFraction(.25,0,100,160),.25)
  assert.equal(slideFraction(.25,50,100,-160),.3)
  assert.equal(slideFraction(.25,50,100,160),.3)
  assert.equal(slideFraction(.25,-60,100,0),0)
  assert.equal(slideFraction(.25,120,100,0),1)
})
test('A mandatory duration restores intent when the last timed entry is removed',()=>{
  const n={id:'gym',kind:'button',timer:true,durationRequired:true}
  const before={days:{[date]:{actions:{gym:'plan'}}}}
  assert.equal(saveTime(before,n,{date,minutes:0},undefined,now),before)
  const withOne=saveTime(before,n,{date,minutes:30},undefined,now)
  const both=saveTime(withOne,n,{date,minutes:15},undefined,now)
  const day=both.days[date]
  assert.equal(dayTime(day,n).total,45*60000)
  const one=removeTime(both,n,day.spans.gym[0])
  assert.equal(one.days[date].actions.gym,'done')
  assert.equal(removeTime(one,n,day.spans.gym[1]).days[date].actions.gym,'plan')
  const legacy={days:{[date]:{actions:{gym:'done'},spans:withOne.days[date].spans}}}
  assert.equal(removeTime(legacy,n,legacy.days[date].spans.gym[0]).days[date]?.actions,undefined)
})
