import {test} from 'node:test'
import assert from 'node:assert/strict'
import {handles,moveHandle,smoothCurve,reward,templates,curvePath,stroke} from '../src/curve.ts'
import {newStore} from '../src/demo.ts'
import {withTree,preserveScores,evaluate} from '../src/tree.ts'
import {pack,unpack} from '../src/vault.ts'

test('Three handles constrain both axes without pushing neighbours through each other',()=>{
  const base=handles(templates[0].points)
  assert.deepEqual(base,[{x:25,y:25},{x:50,y:50},{x:75,y:75}])
  const up=moveHandle(base,1,-1,125)
  assert.ok(up[1].x>25&&up[1].x<50)
  assert.equal(up[1].y,75)
  const down=moveHandle(up,1,123,-50)
  assert.ok(down[1].x<75&&down[1].x>50)
  assert.equal(down[1].y,25)
  assert.deepEqual(down[0],base[0])
  assert.deepEqual(down[2],base[2])
  assert.deepEqual(base[1],{x:50,y:50})
  for(const xs of [[],[1,2,3],[90,75,60],[10,20,99],[12.25,44,55],'abc',null]){
    assert.deepEqual(handles(templates[0].points,xs),base)
  }
})

test('Rounded curves pass through the handles, preserve plateaus and never decrease or overshoot',()=>{
  for(const xs of [[7,14,21],[14,71,78],[7,50,93],[44,63,81],[25,50,75]]){
    for(const ys of [[0,0,0],[0,2,99],[0,0,100],[100,100,100],[0,25,80],[40,40,87],[50,99,100]]){
      const knots=xs.map((x,i)=>({x,y:ys[i]}))
      const curve=smoothCurve(knots)
      assert.equal(curve.length,101)
      assert.equal(curve[0],0)
      assert.equal(curve[100],100)
      assert.deepEqual(handles(curve,xs),knots)
      for(let i=1;i<=100;i++)assert.ok(curve[i]>=curve[i-1])
      for(const {x,y} of knots)assert.ok(Math.abs(reward(curve,x/100)*100-y)<1e-8)
    }
  }
  assert.deepEqual(smoothCurve(handles(templates[0].points)),templates[0].points)
  const curve=smoothCurve([{x:44,y:0},{x:63,y:25},{x:81,y:80}])
  assert.equal(reward(curve,.4),0)
  assert.ok(curve[45]<.2&&curve[45]>0)
  assert.ok(reward(curve,.75)>.6&&reward(curve,.75)<.7)
})

test('Reading old custom curves and the full-only preset leaves existing scoring untouched',()=>{
  const previous=stroke(templates[0].points,{x:11,y:7},{x:63,y:91})
  const copy=previous.slice()
  handles(previous);curvePath(previous)
  assert.deepEqual(previous,copy)
  assert.equal(reward(previous,.63),.91)
  const full=templates[3].points
  assert.equal(curvePath(full),'M0 100 H100 V0')
  assert.equal(reward(full,.999),0)
  assert.equal(reward(full,1),1)
})

test('Handle positions survive export and import without rewriting past days',()=>{
  const today='2026-03-30',prev='2026-03-29'
  const s=withTree(newStore(prev))
  const n={id:'a',kind:'amount',label:'Lukeminen',independent:true,goal:8,method:'today',field:{label:'Lukeminen',key:'a',max:24,unit:'h'},curve:templates[0].points}
  s.tree.nodes=[n]
  s.days={[prev]:{extra:{a:4}},[today]:{extra:{a:4}}}
  const knots=moveHandle(handles(n.curve),0,20,0)
  const next=moveHandle(knots,1,50,22)
  const updated={...n,curve:smoothCurve(next),curveX:next.map(p=>p.x)}
  const data=unpack(pack(preserveScores(s,{...s,tree:{...s.tree,nodes:[updated]}},today)))
  const node=data.tree.nodes[0]
  assert.deepEqual(handles(node.curve,node.curveX),next)
  assert.equal(evaluate(data,node,prev).score,50)
  assert.equal(evaluate(data,node,today).score,22)
})
