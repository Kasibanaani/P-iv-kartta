import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newStore,extendSample} from '../src/demo.ts'
import {withTree,treeNode,preserveScores,dailyRules} from '../src/tree.ts'
import {independent} from '../src/meters.ts'
import {ringIds} from '../src/rings.ts'
import {tableRows,weightRow,changeWeight,changePeriod,changeMethod,changeTarget,updateNode,putValue,rowIssue,duplicateRow,insertNode,pasteCells,setQuickRing,allowedParents,connectScore} from '../src/goal-table.ts'

const today='2026-03-30'
const store=withTree(extendSample(newStore(today,true)))
const base=independent(store.tree)
const first='counter-gym0',second='counter-gym1'
const find=(id,t=base)=>treeNode(t,id)
const weights=t=>find('gym',t).calc.inputs.map(i=>Math.round(i.weight*10))
test('Taulukon haku, tasot ja rajaus säilyttävät järjestyksen',()=>{
  const sport=tableRows(base,'sport')
  assert.deepEqual(sport.slice(0,4).map(n=>n.id),['sport','gym',first,second])
  assert.deepEqual(tableRows(base,'sport','', ['gym']).slice(0,3).map(n=>n.id),['sport','gym','walk'])
  assert.deepEqual(tableRows(base,'sport','seLKÄ',['gym']).map(n=>n.id),[second])
  assert.equal(tableRows(base,'sport','salitreeNi').length,7)
  assert.ok(!allowedParents(base,find('gym')).some(n=>n.id===first))
})
test('Liitä kokonainen alue pilkkudesimaalein tai jätä kaikki rivit ennalleen',()=>{
  const ids=[first,second]
  const next=pasteCells(base,ids,'label','Penkki\t10\t9\r\nSoutu\t6,5\t14\r\n')
  assert.equal(find(first,next).field.label,'Penkki')
  assert.equal(find(first,next).period,9)
  assert.equal(find(second,next).goal,6.5)
  assert.equal(find(second,next).period,14)
  assert.throws(()=>pasteCells(base,ids,'goal','12\t7\n19\t366'),/365/)
  assert.throws(()=>pasteCells(base,ids,'label','a\nb\nc'),/tarpeeksi/)
  assert.throws(()=>pasteCells(base,ids,'goal','8\t7\t50'),/enintään/)
  assert.throws(()=>putValue(base,first,'goal','4x'),/numero/)
  assert.equal(find(first).label,'Rinta')
  assert.equal(find(first).goal,8)
})
test('Painot pysyvät sadassa prosentissa lukkojen kanssa',()=>{
  assert.equal(weightRow(base,find(first)).value,20)
  const locked=changeWeight(base,find(first),'lock')
  assert.throws(()=>putValue(locked,first,'weight','30'),/ei voi/)
  assert.throws(()=>putValue(locked,second,'weight','81'),/80/)
  const next=putValue(locked,second,'weight','32,7')
  assert.deepEqual(weights(next).slice(0,2),[200,327])
  assert.equal(weights(next).reduce((a,b)=>a+b),1000)
  assert.equal(weightRow(base,find(first)).locked,false)
})
test('Kopio saa uudet kirjausavaimet. Vain erillinen liittäminen muuttaa laskun lähteitä',()=>{
  const copy=duplicateRow(find(first),'new-row')
  assert.notEqual(copy.field.key,find(first).field.key)
  const t=insertNode(base,copy,first)
  assert.equal(tableRows(t,'sport')[3].id,copy.id)
  assert.equal(weightRow(t,copy),undefined)
  const linked=connectScore(t,copy)
  assert.ok(weightRow(linked,copy).value>0)
  assert.equal(weights(linked).reduce((a,b)=>a+b),1000)
  const moved=updateNode(linked,{...copy,parent:'money'})
  assert.deepEqual(find('gym',linked).calc,find('gym',moved).calc)
  assert.equal(weightRow(moved,find(copy.id,moved)),undefined)
  assert.equal(duplicateRow(find('gym'),'gym-copy').field.key,'virtual-gym-copy')
})
test('Väärä tavoite estää tallentamisen ja uuden tavoitteen asetus säilyttää aiemmat pisteet',()=>{
  const btn=changePeriod(changeTarget(find('cycle'),4),3)
  assert.match(rowIssue(store,btn),/Enimmäis/)
  const pct=changeMethod(btn,'mean')
  assert.equal(pct.goal,80)
  assert.equal(rowIssue(store,pct),undefined)
  assert.match(rowIssue(store,{...pct,label:'   '}),/nimi/)
  const t=putValue(base,first,'goal','12')
  const saved=preserveScores(store,withTree(store,t),today)
  assert.equal(dailyRules(saved,find(first,t),'2026-03-29').n.goal,8)
  assert.equal(dailyRules(saved,find(first,t),today).n.goal,12)
})
test('Taulukon etusivurengas vaihtaa lähdettä, nimeä ja näkyvyyttä ilman kaksoiskappaleita',()=>{
  const shown=setQuickRing(base,find(first),'score')
  const t=putValue(shown,first,'label','Uusi nimi')
  const ring='quick-'+first
  assert.ok(ringIds(t).includes(ring))
  assert.equal(t.tracking.find(v=>v.id===ring).label,'Uusi nimi')
  const amount=setQuickRing(t,find(first,t),'value')
  assert.deepEqual(amount.tracking.filter(v=>v.id===ring).map(v=>v.source),[first])
  assert.ok(!ringIds(setQuickRing(amount,find(first,amount),'off')).includes(ring))
})
