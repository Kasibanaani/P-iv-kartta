import {test} from 'node:test'
import assert from 'node:assert/strict'
import {scores,defaults,progress,weekProgress,offset,rest,sleepComparison,totalWeight} from '../src/model.ts'
import {newStore} from '../src/demo.ts'
const date='2026-03-30'
test('Local dates survive month and clock changes',()=>{
  assert.equal(offset(date,-1),'2026-03-29')
  assert.equal(offset('2024-03-01',-1),'2024-02-29')
  assert.equal(offset('2026-12-31',1),'2027-01-01')
})
test('Missing measures are not zeroes',()=>{
  const data=newStore(date)
  assert.deepEqual(data.days,{})
  assert.equal(scores({},defaults).load,undefined)
  assert.equal(scores({},defaults).recovery,undefined)
  assert.equal(progress({},defaults,'spent').met,false)
  assert.equal(progress({money:{values:{spent:0}}},defaults,'spent').met,true)
})
test('The load calculation respects rest and does not change morning recovery',()=>{
  const {days}=newStore(date,true), d=days[date]
  assert.equal(scores(d,defaults).load,42)
  assert.equal(scores(d,defaults).recovery,86)
  d.sport={type:rest,values:{}}
  assert.equal(scores(d,defaults).load,17)
  assert.equal(scores(d,defaults).recovery,86)
  assert.equal(progress(d,defaults,'min').met,true)
  assert.equal(weekProgress({days,start:date,prefs:defaults},date).mine,2)
})
test('Match exercise with the following night only',()=>{
  const days={
    '2026-03-28':{sport:{type:rest,values:{}}},
    '2026-03-29':{sport:{type:'Sali',values:{min:60,rpe:7}},sleep:{values:{sleep:400}}},
    '2026-03-30':{sleep:{values:{sleep:350}}}
  }
  assert.deepEqual(sleepComparison(days,date,3),{hard:[350],light:[400]})
  assert.equal(totalWeight([{kg:50,reps:10,sets:3}]),1500)
})
