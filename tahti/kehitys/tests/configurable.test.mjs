import {defaults} from '../src/model.ts'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {offset,range} from '../src/model.ts'
import {newStore,extendSample} from '../src/demo.ts'
import {treeNode,withTree,append,replace,moveNode,children,share,evaluate,mark,placed,answer,answerNames,history,periodDays} from '../src/tree.ts'
import {review} from '../src/patterns.ts'
import {parseFormula} from '../src/formula.ts'
import {windows,blend,rolling,validMix} from '../src/windows.ts'
import {descriptor,prepare,checkMeter,makeReader} from '../src/meters.ts'
const date='2026-03-30'
const store=()=>withTree({days:{},start:date,prefs:defaults})
const demo=()=>withTree(extendSample(newStore(date,true)))
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' ≠ '+y)
test('Tree keeps custom roots and orders, rejects cycles and preserves labels on reload',()=>{
  let s=store()
  const items=[
    {id:'root',kind:'group',label:'Oma',icon:'Kello',tone:'work'},
    {id:'a',kind:'group',label:'Oma ryhmä',parent:'root',plan:true,weight:75},
    {id:'b',kind:'group',label:'Toinen',parent:'a',weight:20},
    {id:'quick',kind:'button',parent:'root',label:'Kirjoita',goal:1,method:'today',weight:25},
    {id:'pages',kind:'slider',parent:'b',label:'Sivut',goal:8,weight:1,field:{key:'pages',label:'Sivut',max:100,unit:'sivua'},method:'today'}
  ]
  for(const node of items)s=withTree(s,append(s.tree,node))
  assert.throws(()=>replace(s.tree,{...items[1],parent:'b'}))
  assert.equal(share(s.tree,items[1]),75)
  const day=mark({extra:{pages:4}},items[3])
  s.days[date]=mark(day,items[1])
  assert.equal(s.days[date].actions.a,'plan')
  assert.equal(s.days[date].actions.b,undefined)
  assert.equal(evaluate(s,items[0],date).score,62.5)
  assert.equal(evaluate(s,items[0],date).score,evaluate({...s,days:{[date]:mark(s.days[date],items[1])}},items[0],date).score)
  s=withTree(s,{...moveNode(s.tree,items[3],-1),am:['pages','a'],day:['a','pages'],home:['root']})
  const restored=withTree(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(children(restored.tree,'root').map(x=>x.id),['quick','a'])
  assert.deepEqual(placed(restored.tree,'am').map(x=>x.id),['pages','a'])
  assert.equal(placed(restored.tree,'home')[0].icon,'Kello')
  const hidden=replace(restored.tree,{...items[1],archived:true})
  assert.deepEqual(placed(hidden,'am'),[])
  assert.equal(evaluate(withTree(s,hidden),items[0],date).score,100)
})
test('Choice inputs use stable answers and clear when deselected',()=>{
  const question={id:'a',kind:'choice',field:{key:'a'},multi:true,options:[{label:'Yksi',id:'1',value:1},{label:'Kaksi',id:'2',value:3}]}
  const a=answer({},question,'1')
  const b=answer(a,question,'2')
  assert.equal(b.extra.a,4)
  assert.equal(answerNames(question,b),'Yksi, Kaksi')
  assert.deepEqual(answer(answer(b,question,'2'),question,'1'),{})
  assert.equal(answer(a,{...question,multi:false},'2').extra.a,3)
})
test('Custom-length rolling targets use calendar days, skip missing values, keep zero, and advance each day',()=>{
  const s=store()
  const stats=[12,10,undefined,0,4]
  for(const [i,d] of range(date,5).entries())if(stats[i]!=null)s.days[d]={extra:{gym0:stats[i]}}
  const n={...treeNode(s.tree,'counter-gym0'),goal:8,method:'mean',period:3}
  assert.equal(evaluate(s,n,date).value,2)
  assert.equal(evaluate(s,n,date).score,25)
  assert.equal(history(s,n,date,3)[0].value,11)
  assert.equal(evaluate(s,{...n,method:'sum'},date).value,4)
  assert.equal(evaluate(s,{...n,method:'sum',period:4},date).value,14)
  assert.equal(evaluate(s,{...n,method:'sum',period:2},offset(date,2)).value,undefined)
  assert.equal(periodDays({...n,period:365}),365)
  const todo={id:'new',kind:'button',method:'mean',goal:50,period:3}
  s.days[date].actions={new:'done'}
  assert.equal(evaluate(s,todo,date).value,50)
})
test('Weighted curve averages nested windows, renormalizing only observed periods',()=>{
  const values={[date]:10,[offset(date,-1)]:0,[offset(date,-2)]:20,[offset(date,-3)]:50}
  const read=k=>values[k]
  const weights=[0,25,0,75,0,0,0]
  assert.deepEqual(windows,[1,2,3,7,30,90,365])
  const result=blend(date,read,weights)
  assert.equal(result.rows[1].value,5)
  assert.equal(result.rows[3].value,20)
  near(result.value,16.25)
  assert.equal(blend(offset(date,2),read,weights).value,20)
  assert.equal(blend(offset(date,10),read,weights).value,undefined)
  assert.ok(!validMix(windows.map(()=>0)))
  const s=store()
  for(const [k,v] of Object.entries(values))s.days[k]={extra:{gym0:v}}
  near(evaluate(s,{...treeNode(s.tree,'counter-gym0'),goal:25,method:'blend',mix:weights},date).score,65)
  assert.equal(rolling(date,read,{method:'mean',period:365}).value,20)
})
test('Reflection uses three disjoint goal periods and respects sparse and changed goals',()=>{
  const s=store(),n={...treeNode(s.tree,'counter-gym0'),method:'mean',period:3,goal:5}
  for(const k of range(offset(date,-1),9))s.days[k]={extra:{gym0:4}}
  assert.deepEqual(review(s,n,date),[4,4,4])
  assert.equal(review(s,{...n,changed:offset(date,-8)},date),undefined)
  delete s.days[offset(date,-1)]
  delete s.days[offset(date,-2)]
  assert.equal(review(s,n,date),undefined)
})
test('Finnish arithmetic, precedence, bounded syntax, no code, blanks and lazy conditions',()=>{
  const calc=(f,refs={A:3,B:4})=>parseFormula(f,['A','B']).evaluate(refs)
  assert.equal(calc('=2 + A * (B + 1) - 0,5'),16.5)
  assert.equal(calc('KA(A;B) + MAX(A;4) - 1'),6.5)
  assert.equal(calc('JOS(B=0; 9; A/B)',{A:7,B:0}),9)
  assert.equal(calc('JOSPUUTTUU(A; 0)+1',{}),1)
  assert.equal(calc('MIN(100; A / 480 * 100) * 0,6 + (B - 1) * 10',{A:480,B:5}),100)
  assert.equal(calc('RAJAA(2^3^2;0;100)'),100)
  assert.equal(calc('A + B',{A:1}),undefined)
  assert.throws(()=>calc('1/0'))
  for(const expression of ['window.location','fetch(1)','constructor','[A]', 'A.B','A + D','(A+B','1 2','2'.repeat(501)])assert.throws(()=>calc(expression),expression)
})
test('Ring values come from direct readings, with variable windows, weights, inversion, and safe references',()=>{
  const s=demo()
  const power=prepare(s,'power','formula',descriptor(s,'power'))
  const load=prepare(s,'load','weighted',descriptor(s,'load'))
  const third=prepare(s,'third','raw',descriptor(s,'third'))
  s.tree.meters={power,load,third}
  power.formula='MIN(100; A / 480 * 100) * 0,6 + (B - 1) * 10'
  third.inputs[0].source='meter:power'
  assert.equal(checkMeter(s,'third'),undefined)
  const expected=(493+382+465)/3/8+30
  near(makeReader(s)('power',date).value,expected)
  near(makeReader(s)('third',date).value,expected)
  const before=treeNode(s.tree,'field-sleep')
  const updated=withTree(s,replace(s.tree,{...before,label:'Tauko',goal:100,period:365,method:'mean'}))
  near(makeReader(updated)('power',date).value,expected)
  power.inputs[0].source='meter:third'
  assert.match(checkMeter(s,'power'),/Kehä/)
  power.inputs[0].source='field-sleep'
  load.inputs=[{...load.inputs[2],invert:true,period:2,lag:1}]
  near(makeReader(s)('load',date).value,65)
  load.inputs[0].method='blend'
  load.inputs[0].mix=[50,50,0,0,0,0,0]
  near(makeReader(s)('load',date).value,62.5)
  power.inputs[0].source='score:sport'
  power.inputs[0].period=1
  power.formula='A'
  near(makeReader(s)('power',date).value,evaluate(s,treeNode(s.tree,'sport'),date).score)
  power.formula='A/0'
  assert.equal(makeReader(s)('power',date).value,undefined)
})
import {createMeter,meterKeys} from '../src/meters.ts'
import {moveLog,moveReason} from '../src/move-log.ts'
import {compareReader} from '../src/patterns.ts'
test('Named metrics and tracking cards can be formula sources without circular dependencies',()=>{
  const s=demo()
  const mix={...createMeter(s),label:'Yhdistelmä'}
  s.tree.meters={'user-one':mix}
  s.tree.tracking=[{id:'xx',source:'meter:user-one',period:3,label:'Suunta',method:'mean'}]
  const formula={...createMeter(s),method:'formula',label:'Valmius',formula:'A * 0,7 + B * 0,3'}
  formula.inputs[0].source='card:xx'
  s.tree.meters['user-two']=formula
  assert.equal(checkMeter(s,'user-two'),undefined)
  const read=makeReader(s)
  assert.equal(read('user-one',date).value,85)
  near(read('user-two',date).value,range(date,3).reduce((a,d)=>a+read('user-one',d).value,0)/3*.7+30)
  const r=compareReader(s)(date,{x:'meter:user-one',y:'score:gym',n:30,lag:0})
  assert.equal(r.pairs.length,30)
  assert.ok(r.r!=null)
  assert.equal(meterKeys(s).length,5)
  mix.inputs[0].source='meter:user-two'
  assert.match(checkMeter(s,'user-two'),/Kehä/)
})
test('Moving one value preserves its siblings, does not overwrite and moves selections with their totals',()=>{
  const s=store(),yesterday=offset(date,-1)
  const question={id:'a',kind:'choice',field:{key:'a'},multi:true,options:[{label:'Yksi',id:'1',value:1},{label:'Kaksi',id:'2',value:3}]}
  s.days[date]=answer({sleep:{values:{sleep:0,energy:3}},actions:{gym:'plan'}},question,'2')
  const origin=structuredClone(s.days[date])
  const sleep=treeNode(s.tree,'field-sleep')
  const a=moveLog(s,sleep,date,yesterday)
  assert.equal(a.days[yesterday].sleep.values.sleep,0)
  assert.deepEqual(a.days[date].sleep.values,{energy:3})
  assert.equal(a.start,yesterday)
  const b=moveLog(a,question,date,yesterday)
  const c=moveLog(b,treeNode(s.tree,'gym'),date,yesterday)
  assert.equal(c.days[yesterday].extra.a,3)
  assert.deepEqual(c.days[yesterday].answers.a,['2'])
  assert.deepEqual(c.days[date],{sleep:{values:{energy:3}}})
  assert.equal(c.days[yesterday].actions.gym,'plan')
  assert.deepEqual(s.days[date],origin)
  s.days[yesterday]={sleep:{values:{sleep:333}}}
  assert.match(moveReason(s,sleep,date,yesterday),/jo kirjaus/)
  assert.equal(moveLog(s,sleep,date,yesterday),s)
})
