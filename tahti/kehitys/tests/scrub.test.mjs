import {test} from 'node:test'
import assert from 'node:assert/strict'
import {beginScrub,moveScrub} from '../src/scrub.ts'
import {defaultRows,specIssue,writeLines} from '../src/rows.ts'
import {withTree,append} from '../src/tree.ts'
import {newStore} from '../src/demo.ts'
import {makeReader} from '../src/meters.ts'
import {calculated,pickOptions,emptyMeter} from '../src/composition.ts'
import {fromNamed} from '../src/named-formula.ts'

const point=(x,y,timeStamp=100)=>({clientX:x,clientY:y,timeStamp})
const range={min:0,max:300,step:2.5}
const start=(v=130,bounds=range)=>beginScrub(bounds,v,point(0,0,0))

test('Tap jitter is ignored, the larger initial axis wins and stays locked',()=>{
  const drag=start()
  assert.equal(moveScrub(drag,point(5,-6)),undefined)
  assert.equal(moveScrub(drag,point(11,-16)),132.5)
  assert.equal(moveScrub(drag,point(-300,-16)),132.5)
  assert.equal(moveScrub(drag,point(-300,16,450)),127.5)
  const next=start(127.5)
  assert.equal(moveScrub(next,point(16,-2)),130)
  assert.equal(moveScrub(next,point(-16,-130,400)),125)
})
test('Short swipes are precise, fast long swipes cover more steps, bounds release immediately',()=>{
  assert.equal(moveScrub(start(),point(16,0,8)),132.5)
  assert.equal(moveScrub(start(),point(16,0,600)),132.5)
  assert.ok(moveScrub(start(),point(120,0,45))>moveScrub(start(),point(120,0,600)))
  const drag=start()
  assert.equal(moveScrub(drag,point(900,0)),300)
  assert.equal(moveScrub(drag,point(884,0,180)),297.5)
  assert.equal(moveScrub(drag,point(-900,0,300)),0)
  assert.equal(moveScrub(drag,point(-884,0,420)),2.5)
})
test('Negative, decimal, fine steps and a shortened last interval stay on the grid',()=>{
  const drag=start(-.25,{min:-1.25,max:1,step:.5})
  assert.equal(moveScrub(drag,point(-16,0)),-.75)
  assert.equal(moveScrub(drag,point(160,0,600)),1)
  assert.equal(moveScrub(drag,point(144,0,700)),.75)
  assert.equal(moveScrub(start(.00000002,{min:0,max:1,step:1e-8}),point(16,0)),.00000003)
  assert.equal(beginScrub({...range,step:0},1,point(0,0)),undefined)
})
test('Default rows have one unitless value, independent IDs and distinct count and value formulas',()=>{
  const spec=defaultRows(),f=spec.fields[0],date='2026-03-30'
  assert.equal(spec.name,'Kirjaus')
  assert.equal(spec.countLabel,'Kirjaukset')
  assert.deepEqual(spec.fields.map(x=>[x.label,x.unit,x.method]),[['Arvo','','number']])
  assert.notEqual(f.id,defaultRows().fields[0].id)
  const n={id:'shop',label:'Ostot',independent:true,kind:'amount',control:'rows',rowSpec:spec,
    field:{key:'rows-shop',label:'Ostot',unit:'kirjausta',max:10000}}
  assert.equal(specIssue(n),undefined)
  const s=withTree(newStore(date))
  s.tree=append(s.tree,n)
  s.days={[date]:writeLines({},n.id,[4,7].map((v,i)=>({id:String(i),values:{[f.id]:v}})))}
  const seed={id:'total',kind:'group',label:'Tulos',independent:true}
  const read=text=>{
    const calc=fromNamed(text,emptyMeter(seed.label),pickOptions(s))
    return makeReader({...s,tree:append(s.tree,calculated(seed,calc))}).node(seed.id,date).value
  }
  assert.equal(read('=Ostot.Kirjaukset'),2)
  assert.equal(read('=Ostot.Arvo'),11)
})
