import type {Tree,Node} from './tree.ts'
import type {TrackingCard} from './windows.ts'
export const originalRings=['power','load','third'] as const
export const isOriginal=(id:string):id is typeof originalRings[number]=>originalRings.some(k=>k===id)
export function ringIds(t:Tree){
  const hidden=new Set(t.nodes.filter(n=>n.archived).map(n=>'quick-'+n.id))
  const available=new Set<string>((t.tracking??[]).filter(c=>!hidden.has(c.id)).map(c=>c.id))
  const configured=originalRings.filter(k=>!!t.meters?.[k])
  // Previous versions prefixed every first selection with three wellness slots.
  const inherited=originalRings.every((k,i)=>t.ringOrder?.[i]===k)&&!t.nodes.some(n=>n.id==='field-sleep')
  for(const id of inherited?configured:originalRings)available.add(id)
  return [...new Set<string>(t.ringOrder??configured)].filter(k=>available.has(k))
}
export function ringRows(t:Tree){
  const result:string[][]=[]
  for(const id of ringIds(t)){
    const row=result.at(-1)
    if(!row||row.length>=Math.min(3,Math.max(1,t.ringColumns??3))||t.ringBreaks?.includes(id))result.push([id])
    else row.push(id)
  }
  return result
}
export function toggleRing(t:Tree,id:string,show:boolean):Tree{
  const ids=ringIds(t)
  if(ids.includes(id)===show&&(!t.ringOrder||t.ringOrder.includes(id)===show))return t
  return {...t,ringOrder:show?[...ids,id]:ids.filter(k=>k!==id),ringBreaks:t.ringBreaks?.filter(k=>k!==id)}
}
export function track(t:Tree,card:TrackingCard,ring:boolean):Tree{
  const current=t.tracking??[]
  const tracking=current.some(c=>c.id===card.id)?current.map(c=>c.id===card.id?card:c):[...current,card]
  return toggleRing({...t,tracking},card.id,ring)
}
export function fromGoal(n:Node,score:boolean,blend=false):TrackingCard{
  return {id:'avg-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),source:score?'score:'+n.id:n.calc?'value:'+n.id:n.source??n.id,
    label:blend?n.label+' · suunta':n.label,method:blend?'blend':'mean',period:blend?7:1}
}
export const isDaily=(c:TrackingCard)=>c.method==='mean'&&c.period===1
