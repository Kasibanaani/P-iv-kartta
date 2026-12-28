import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newStore} from '../src/demo.ts'
import {offset} from '../src/model.ts'
import {areaPoints,groupPoints} from '../src/points.ts'
import {templates,stroke,reward} from '../src/curve.ts'

const key='2026-03-30'
const gym={id:'gym',label:'Sali',area:'sport',weight:3,questions:[
  {key:'chest',label:'Rinta',weight:20,goal:8},
  {key:'back',label:'Selkä',weight:80,goal:8}
]}
const walk={id:'walk',label:'Kävely',area:'sport',weight:1,links:[{key:'__done',goal:2}]}
const base=()=>({...newStore(key),form:{selected:[],custom:[],actions:[gym,walk]}})
test('Daily rolling window includes rest days, excludes plans and drops expired sessions',()=>{
  const store=base()
  store.days[key]={extra:{chest:6,back:12},actions:{walk:'plan'}}
  store.days[offset(key,-1)]={actions:{walk:'done'}}
  const {groups,value}=areaPoints(store,key,'sport')
  assert.equal(groups[0].rows[0].earned,15)
  assert.equal(groups[0].value,95)
  assert.equal(groups[0].weight,75)
  assert.equal(groups[1].value,50)
  assert.equal(value,83.75)
  assert.equal(areaPoints(store,offset(key,5),'sport').value,value)
  assert.equal(areaPoints(store,offset(key,6),'sport').value,71.25)
  assert.equal(areaPoints(store,offset(key,7),'sport').value,undefined)
  assert.equal(areaPoints(store,key,'sport').value,value)
})
test('Custom strokes are monotonic, fill gaps and enforce limits',()=>{
  let curve=stroke(templates[0].points,{x:5,y:12},{x:75,y:85})
  assert.equal(reward(curve,.75)*20,17)
  curve=stroke(curve,{x:55,y:11},{x:30,y:88})
  for(let i=1;i<=100;i++)assert.ok(curve[i]>=curve[i-1])
  assert.equal(curve[100],100)
  assert.equal(reward(curve,1.3),1)
  assert.equal(reward(curve,0),0)
  assert.equal(reward(templates[3].points,.999),0)
  assert.equal(reward(templates[3].points,1),1)
})
test('Rolling mean and explicit target shares can coexist',()=>{
  const store=base()
  store.days[key]={food:{values:{protein:96}},extra:{chest:6,back:8}}
  store.days[offset(key,-2)]={food:{values:{protein:104}}}
  const a={...gym,questions:[],links:[{key:'protein',goal:125,method:'mean'}]}
  assert.equal(groupPoints(store,key,a).value,80)
  const b={...gym,questions:gym.questions.map(q=>({...q,curve:templates[3].points}))}
  assert.equal(groupPoints(store,key,b).value,80)
})
