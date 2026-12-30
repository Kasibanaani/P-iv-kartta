import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newStore} from '../src/demo.ts'
import {withTree,week} from '../src/tree.ts'
import {viewList} from '../src/views.ts'
import {pack,unpack,reconcile} from '../src/vault.ts'
import {boardOf,arrange,commitBoard,onBoard,toggleCard,setShortcut,moveTile,resizeTile,removeTile,fit,formTile,validBoard} from '../src/board.ts'

const date='2026-03-30'
const tree={nodes:[{id:'one',label:'Luin',kind:'button',independent:true},
  {id:'two',label:'Kävelin',parent:'one',kind:'button',independent:true}],
  day:['two'],am:['one'],home:['one']}
const frame={kind:'frame',id:'frame1',title:'Aamuni',h:1,w:30}
const store=withTree({...newStore(date),days:{[date]:{actions:{one:'done'}}}},tree)
const layout=[...boardOf(tree).items,frame,{...formTile('am'),frame:frame.id}]
test('Vanha etusivu aukeaa ja tavoitelista säilyy korttien näkyvyyttä muutettaessa',()=>{
  assert.equal(onBoard(tree,'one'),true)
  assert.equal(onBoard(tree,'two'),false)
  assert.ok(!boardOf(tree).items.some(x=>x.kind==='form'))
  const t=toggleCard(toggleCard(tree,'one'),'two')
  assert.equal(onBoard(t,'one'),false)
  assert.equal(onBoard(t,'two'),true)
  assert.deepEqual(t.home,tree.home)
  assert.deepEqual(t.nodes,tree.nodes)
  assert.deepEqual(week({...store,tree:t},date),week(store,date))
})
test('Eri näyttöjen mitat ja järjestys säilyvät. Kehyksen purku irrottaa sisällön.',()=>{
  const base={items:layout}
  const moved=moveTile(layout,'c:one',frame.id,'f:am')
  assert.deepEqual(moveTile(layout,frame.id,frame.id),layout)
  const resized=resizeTile(moved,'f:am',30,1,345)
  const b=commitBoard(base,resized,true)
  assert.equal(validBoard(b),true)
  assert.deepEqual(b.items,layout.map(x=>({...x,frame:x.frame,line:x.line})))
  const mobile=arrange(b,true)
  assert.equal(mobile.find(x=>x.id==='c:one').frame,frame.id)
  assert.equal(mobile.find(x=>x.id==='f:am').h,1)
  assert.deepEqual(mobile.filter(x=>x.frame).map(x=>x.id),['c:one','f:am'])
  const cleared=commitBoard(b,removeTile(layout,frame.id),false)
  for(const small of [true,false]){
    assert.ok(arrange(cleared,small).every(x=>!x.frame))
    assert.ok(arrange(cleared,small).some(x=>x.id==='f:am'))
  }
})
test('Rinnakkaiset kehykset tasaavat toistensa leveyttä. Neljä mahtuu isolle ruudulle.',()=>{
  const items=resizeTile([frame,{...frame,id:'b'}],frame.id,40,2,1300)
  assert.deepEqual(items.map(x=>fit(x,1300)),[40,20])
  assert.deepEqual(items.map(x=>fit(x,345)),[60,60])
  assert.equal(fit({...frame,w:15},1250),15)
  assert.equal(fit({...frame,w:10},1500),15)
})
test('Lomakkeen linkki muistaa kehyksen ja koon. Vain yksi linkki samaan lomakkeeseen.',()=>{
  const v=viewList(tree)[0]
  const opts={...tree,board:{items:layout}}
  const moved=setShortcut(opts,v,true,false)
  assert.deepEqual(moved.board.items.filter(x=>x.kind==='form'),[{...formTile('am'),frame:frame.id,conditional:false}])
  assert.ok(!setShortcut(moved,v,false).board.items.some(x=>x.kind==='form'))
})
test('Holvi ja varmuuskopio säilyttävät asettelun ja toisen laitteen kirjaukset',()=>{
  const b=commitBoard({items:layout},moveTile(layout,'c:one',frame.id),true)
  const local={...store,tree:{...tree,board:b}}
  const restored=unpack(pack(local))
  assert.deepEqual(restored.tree.board,JSON.parse(JSON.stringify(b)))
  const remote={...store,days:{...store.days,'2026-03-29':{actions:{two:'done'}}}}
  const merged=reconcile(store,restored,remote)
  assert.equal(merged.data.days['2026-03-29'].actions.two,'done')
  assert.deepEqual(merged.data.tree.board,restored.tree.board)
  assert.throws(()=>pack({...store,tree:{...tree,board:{items:[frame,{...frame}]}}}))
  assert.equal(validBoard({items:[{...frame,frame:frame.id}]}),false)
  assert.equal(validBoard({items:[{...frame,h:350}]}),false)
})
