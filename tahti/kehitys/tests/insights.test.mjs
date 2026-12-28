import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newStore} from '../src/demo.ts'
import {offset,scores} from '../src/model.ts'
import {advice,morning,initialForm,markAction,setValue,questionStats,summary,relationship} from '../src/insights.ts'

const key='2026-03-30'
test('Morning uses only older loads and available components',()=>{
  const s=newStore(key)
  assert.equal(morning(s,key).value,undefined)
  s.days[key]={sleep:{values:{sleep:480,energy:5,quality:5}}}
  assert.equal(morning(s,key).value,100)
  const day={sport:{values:{min:60,rpe:10}},work:{values:{strain:10}},mind:{values:{stress:10}}}
  Object.assign(s.days[key],day)
  assert.equal(morning(s,key).value,100)
  assert.equal(advice(s,key)[0],'Aika hengähtää')
  s.days[offset(key,-1)]={...day,sleep:{values:{sleep:0,energy:1,quality:1}}}
  assert.equal(morning(s,key).value,60)
  s.days[offset(key,-4)]=s.days[key]
  assert.equal(morning(s,key).value,60)
})
test('Button cycle is reversible and plans alone never increase physical load',()=>{
  const s=newStore(key)
  const gym=initialForm.actions[0]
  let d=markAction({},gym)
  assert.equal(d.actions.gym,'plan')
  assert.equal(scores(d,s.prefs).physical,undefined)
  d=markAction(d,gym)
  assert.equal(d.actions.gym,'done')
  assert.deepEqual(markAction(d,gym),{})
  assert.equal(markAction({},initialForm.actions[2]).actions.meal,'done')
})
test('Average excludes missing days and includes explicit skipped sets',()=>{
  const s=newStore(key),q=initialForm.actions[0].questions[0]
  s.days[key]=setValue({},q,4)
  s.days[offset(key,-1)]=setValue({},q,0)
  s.days[offset(key,-7)]=setValue({},q,12)
  const stat=questionStats(s,key,q,7)
  assert.equal(stat.total,4)
  assert.equal(stat.mean,2)
  assert.equal(stat.count,2)
  assert.deepEqual(setValue(s.days[key],q),{})
  assert.equal(summary([440,420,undefined],[460,458,undefined],true).delta,'−29 min')
  assert.equal(summary([4,undefined,undefined],[9,9,9]).delta,'')
})
test('Pairs are time-aligned and incomplete or constant series do not get estimates',()=>{
  const s=newStore(key)
  for(let i=0;i<10;i++){
    s.days[offset(key,-i)]={sleep:{values:{sleep:300+5*i}}}
  }
  for(let i=0;i<10;i++){
    const day=offset(key,-i-1)
    s.days[day]={...s.days[day],mind:{values:{stress:10-i}}}
  }
  const opts={x:'stress',y:'sleep',lag:1,n:30}
  assert.equal(relationship(s,key,opts).r,-1)
  assert.equal(relationship(s,key,{...opts,lag:0}).r,undefined)
  for(const entry of Object.values(s.days))if(entry.mind)entry.mind.values.stress=2
  assert.equal(relationship(s,key,opts).r,undefined)
})
