import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newStore,extendSample} from '../src/demo.ts'
import {withTree,treeNode,evaluate,replace,append,preserveScores} from '../src/tree.ts'
import {makeReader,checkMeter} from '../src/meters.ts'
import {gridBase,pickOptions,calculated,modeOf,emptyMeter} from '../src/composition.ts'
import {instrument,splitTarget,supplement} from '../src/instruments.ts'
import {scoreScale,validScale,pointsAt} from '../src/scoring.ts'
import {fromNamed,toNamed,variables} from '../src/named-formula.ts'
import {setQuickRing} from '../src/goal-table.ts'
import {pack,unpack} from '../src/vault.ts'

const today='2026-03-30',yesterday='2026-03-29'
const sleep={id:'sleeping',kind:'slider',label:'Unimäärä',independent:true,field:{key:'hours',max:12,label:'Unimäärä',unit:'h'}}
const mood={...sleep,id:'mood',label:'Oma olo',field:{...sleep.field,key:'mood',label:'Oma olo',unit:'p'}}
const s={...withTree(newStore(today,false)),days:{[today]:{extra:{hours:7,mood:6}},[yesterday]:{extra:{hours:9}},'2026-03-15':{extra:{hours:5}}},tree:{nodes:[sleep,mood],am:[],day:[],home:[]}}
const seed={id:'calc',kind:'group',independent:true,label:'Lasku'},m=emptyMeter('Lasku'),opts=pickOptions(s),v=variables(opts)
const add=(calc,data=s)=>({...data,tree:append(data.tree,calculated(seed,calc))})
const read=calc=>makeReader(add(calc)).node(seed.id,today).value
test('A source can supply multiple independent time windows and a bare typed name',()=>{
  const text='=KESKIARVO.JAKSO([Unimäärä]; 7) - KESKIARVO.JAKSO([Unimäärä]; 30)'
  const meter=fromNamed(text,m,opts)
  assert.equal(modeOf(meter),'difference')
  assert.equal(read(meter),1)
  assert.equal(toNamed(meter,v),text)
  assert.equal(read(fromNamed('=KESKIARVO.JAKSO(Unimäärä; 1; 1)',m,opts)),9)
  assert.equal(read(fromNamed('=JOS(unimäärä >= 7; [Oma olo] * 0,5; 0)',m,opts)),3)
  assert.equal(read(fromNamed('=MAX([Unimäärä]; [Oma olo])',m,opts)),7)
  assert.equal(read(fromNamed('=MAX([Unimäärä], [Oma olo])',m,opts)),7)
  assert.equal(read(fromNamed('=MAX(0,5, KESKIARVO.JAKSO([Unimäärä], 7))',m,opts)),8)
  const custom=fromNamed('=SUMMA.JAKSO([Unimäärä]; 30) * 10',m,opts)
  assert.equal(modeOf(custom),'formula')
  assert.equal(read(custom),210)
  assert.deepEqual(fromNamed(toNamed(custom,v),custom,opts),custom)
})
test('Formula references survive renaming and cannot introduce loops or pick ambiguous titles',()=>{
  const meter=fromNamed('=SUURIN([Unimäärä]; [Oma olo])',m,opts)
  const next=add(meter)
  next.tree=replace(next.tree,{...sleep,label:'Unen pituus'})
  assert.equal(modeOf(meter),'MAX')
  const choices=pickOptions(next,seed.id)
  assert.equal(toNamed(meter,variables(choices)),'=MAX([Unen pituus]; [Oma olo])')
  assert.equal(makeReader(next).node(seed.id,today).value,7)
  assert.throws(()=>fromNamed('=[Lasku]',m,choices),/takaisin/)
  assert.throws(()=>fromNamed('=MAX([Unimäärä]; [Oma olo])',m,choices),/Tuntematon/)
  assert.throws(()=>fromNamed('=KESKIARVO.JAKSO([Unimäärä]; 366)',m,opts),/365/)
  assert.throws(()=>fromNamed('=[Unimäärä]+',m,opts))
  const duplicate=pickOptions({...s,tree:append(s.tree,{...sleep,id:'second'})})
  assert.throws(()=>fromNamed('=[Unimäärä]',m,duplicate),/Tuntematon/)
  assert.equal(fromNamed('=[Unimäärä · 2]',m,duplicate).inputs[0].source,'second')
})
test('Independent point scales preserve missing data, interpolation, plateaus, end caps and previous days',()=>{
  const scale=scoreScale('range',0,12)
  assert.deepEqual([undefined,0,3,7,9,10.5,14].map(x=>pointsAt(scale,x)),[undefined,0,50,100,100,50,0])
  assert.ok(!validScale({model:'custom',points:[{x:1,y:0},{x:1,y:55}]}))
  const a=instrument(s,sleep,seed),b=instrument(s,sleep,{...seed,id:'calc2'})
  const start={...s,tree:append(append(s.tree,calculated(a,{...a.calc,scale:scoreScale('linear',0,8)})),calculated(b,{...b.calc,scale}))}
  const out=unpack(pack(start))
  assert.equal(checkMeter(out,'user-draft','calc'),undefined)
  const reader=makeReader(out)
  assert.equal(reader.sample('score:calc',today),87.5)
  assert.equal(reader.sample('score:calc2',today),100)
  assert.equal(reader.sample('score:calc2','2026-03-28'),undefined)
  assert.equal(supplement(out.tree,{...sleep,secondary:'calc'},today,reader),'87,5 p')
  const after=preserveScores(out,{...out,tree:replace(out.tree,a)},today)
  assert.equal(makeReader(after).sample('value:calc',yesterday),100)
  assert.equal(makeReader(after).sample('score:calc',yesterday),100)
  assert.equal(makeReader(after).sample('score:calc',today),100*7/12)
  const broken=JSON.parse(pack(start))
  broken.data.tree.nodes[2].calc.scale.points[0].y=101
  assert.throws(()=>unpack(JSON.stringify(broken)))
})
test('Explicit separation preserves logs, rings, history and existing downstream formulas',()=>{
  const data=withTree(extendSample(newStore(today,true))),id='counter-gym0'
  const original=treeNode(data.tree,id)
  const tree=setQuickRing({...gridBase(data.tree),home:[id]},original,'score')
  const before={...data,tree}
  const after=preserveScores(before,{...before,tree:splitTarget(before,treeNode(tree,id),seed)},today)
  assert.deepEqual(after.days,before.days)
  assert.deepEqual(after.tree.home,['calc'])
  assert.equal(treeNode(after.tree,id).goal,undefined)
  assert.equal(treeNode(after.tree,'calc').goal,original.goal)
  assert.equal(after.tree.tracking.find(v=>v.id==='quick-calc').source,'score:calc')
  assert.ok(treeNode(after.tree,'gym').calc.inputs.some(o=>o.source==='score:calc'))
  for(const date of [today,yesterday]){
    assert.deepEqual(evaluate(after,treeNode(after.tree,'calc'),date),evaluate(before,treeNode(tree,id),date))
    assert.equal(makeReader(after).sample('score:gym',date),makeReader(before).sample('score:gym',date))
  }
})
test('Splitting a percentage based on yes/no days keeps its original units and score',()=>{
  const button={...sleep,kind:'button',field:undefined,goal:80,period:7,method:'mean'}
  const before={...s,tree:replace(s.tree,button),days:{[today]:{actions:{sleeping:'done'}},[yesterday]:{}}}
  const after={...before,tree:splitTarget(before,button,seed)}
  assert.equal(evaluate(after,treeNode(after.tree,'calc'),today).score,62.5)
})

test('The score from an old combined card has a usable name and can be part of a formula',()=>{
  const combined={...sleep,goal:8,method:'today',curveX:[10,30,70]}
  const before={...s,tree:replace(s.tree,combined)}
  const after={...before,tree:splitTarget(before,combined,seed)}
  const choices=pickOptions(after)
  const meter=fromNamed('=[Unimäärä · pisteet] / 2',m,choices)
  assert.equal(meter.inputs[0].source,'score:calc')
  assert.deepEqual(treeNode(after.tree,'calc').curveX,combined.curveX)
  const next=append(after.tree,calculated({...seed,id:'half'},meter))
  assert.equal(makeReader({...s,tree:next}).node('half',today).value,43.75)
})
test('Formula and pick views agree on different windows, defaults, custom curves and mixtures of units',()=>{
  const averaged=fromNamed('=KESKIARVO([Unimäärä]; KESKIARVO.JAKSO([Unimäärä]; 7))',m,opts)
  assert.equal(modeOf(averaged),'KA')
  assert.equal(read(averaged),7.5)
  assert.equal(toNamed(averaged,v),'=KA([Unimäärä]; KESKIARVO.JAKSO([Unimäärä]; 7))')
  const mixed=fromNamed('=MAX([Unimäärä]; [Oma olo])',m,opts)
  assert.equal(mixed.unit,'')
  const score=fromNamed('=PISTEYTÄ(KESKIARVO.JAKSO([Unimäärä]; 7))',m,opts)
  assert.equal(modeOf(score),'score')
  const changed={...score,scale:scoreScale('range',0,12)}
  const copy=fromNamed(toNamed(changed,v),changed,opts)
  assert.equal(read(copy),100)
  assert.deepEqual(copy.scale,changed.scale)
  assert.equal(read(fromNamed('=JOSPUUTTUU(KESKIARVO.JAKSO([Unimäärä]; 1; 4); 2,5)',m,opts)),2.5)
})
