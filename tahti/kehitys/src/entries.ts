import type {LogLine} from './rows.ts'
import type {Spread} from './spread.ts'
import {type Day,localKey,minuteFactor} from './model.ts'
import {type Node,type Data,markKey} from './tree.ts'
import {setValue,readValue} from './insights.ts'

export const summaries={sum:'Summa',mean:'Keskiarvo',last:'Viimeisin',first:'Ensimmäinen',max:'Suurin',min:'Pienin',count:'Lukumäärä',change:'Muutos päivän aikana'}
export type Aggregate=keyof typeof summaries
export type Observation={spread?:Spread,at:number,value:number,picks?:string[],session?:number}
// One event can have several local-day segments. Only the first counts as a visit.
export type Span={start:number,end?:number,event?:string,part?:boolean,until?:number,manual?:boolean,savedAt?:number}
export type Records={
  rows?:Record<string,LogLine[]>,
  samples?:Record<string,Observation[]>,spans?:Record<string,Span[]>,intents?:Record<string,boolean>,
  timeMark?:Record<string,'none'|'plan'|'skip'>,skipped?:Record<string,boolean>,tags?:string[]
}
export const clock=(ts:number)=>new Date(ts).toLocaleTimeString('fi-FI',{hour:'2-digit',minute:'2-digit',hour12:false})
export const hhmm=(ts:number)=>[new Date(ts).getHours(),new Date(ts).getMinutes()].map(n=>String(n).padStart(2,'0')).join(':')
export const moment=(date:string,time?:string)=>time?new Date(date+'T'+time).getTime():localKey()===date?Date.now():new Date(date+'T12:00').getTime()
export function aggregate(items:Observation[],op:Aggregate){
  if(!items.length)return
  const v=items.map(e=>e.value)
  switch(op){
    case 'count':return items.length
    case 'first':return v[0]
    case 'last':return v.at(-1)!
    case 'max':return Math.max(...v)
    case 'min':return Math.min(...v)
    case 'change':return v.length>1?v.at(-1)!-v[0]:undefined
    default:return +(v.reduce((sum,n)=>sum+n,0)/(op==='mean'?v.length:1)).toFixed(5)
  }
}
function mapUpdate<T>(obj:Record<string,T>|undefined,key:string,value:T|undefined){
  const next={...obj}
  if(value===undefined)delete next[key]
  else next[key]=value
  return Object.keys(next).length?next:undefined
}
export function observations(day:Day,n:Node,date:string):Observation[]{
  if(!n.field)return []
  const list=day.samples?.[n.field.key]
  const old=readValue(day,n.field)
  return list??(old==null?[]:[{at:moment(date,'00:00'),value:old,picks:day.answers?.[n.id]}])
}
export function record(day:Day,n:Node,items:Observation[]){
  const field=n.field!,sorted=[...items].sort((a,b)=>a.at-b.at)
  const next=setValue(day,field,aggregate(sorted,n.repeat??'last'))
  next.samples=mapUpdate(day.samples,field.key,sorted.length?sorted:undefined)
  if(!next.samples)delete next.samples
  if(n.kind==='choice'){
    next.answers=mapUpdate(day.answers,n.id,sorted.at(-1)?.picks)
    if(!next.answers)delete next.answers
  }
  return next
}
export function status(day:Day,n:Node,state:'done'|'plan'|'skip'|undefined){
  const id=markKey(n),d={...day}
  d.actions=mapUpdate(day.actions,id,state==='skip'?undefined:state)
  d.intents=mapUpdate(day.intents,id,state&&(state==='plan'||day.intents?.[id]||day.actions?.[id]==='plan')?true:undefined)
  d.skipped=mapUpdate(day.skipped,id,state==='skip'?true:undefined)
  if(!d.actions)delete d.actions
  if(!d.intents)delete d.intents
  if(!d.skipped)delete d.skipped
  return d
}
// Intent and completion are separate. A completed plan stays in the day's list.
export function togglePlan(d:Day,n:Node){
  const id=markKey(n)
  if(d.actions?.[id]!=='done'&&!d.skipped?.[id])return status(d,n,d.actions?.[id]==='plan'?undefined:'plan')
  const next={...d,intents:mapUpdate(d.intents,id,d.intents?.[id]?undefined:true)}
  if(!next.intents)delete next.intents
  return next
}
export function elapsed(d:Day|undefined,id:string,now=Date.now()){
  const items=d?.spans?.[id]
  if(!items?.length)return
  return items.reduce((v,s)=>v+Math.max(0,(s.end??now)-s.start),0)
}
export const durationText=(ms:number)=>{
  const t=Math.floor(ms/1000)
  return [Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(n=>String(n).padStart(2,'0')).join(':')
}
export function setSpans(d:Day,n:Node,items:Span[]){
  let next={...d,spans:mapUpdate(d.spans,n.id,items.length?items:undefined)}
  if(!next.spans)delete next.spans
  if(n.control==='timer'&&n.field){
    const ended=items.filter(s=>s.end!=null)
    const minutes=+(ended.reduce((v,s)=>v+(s.end!-s.start),0)/60000).toFixed(2)
    return setValue(next,n.field,ended.length?minutes/minuteFactor(n.field):undefined)
  }
  return next
}
export function running(s:Data){
  return Object.entries(s.days).flatMap(([date,d])=>Object.entries(d.spans??{}).flatMap(([id,items])=>
    items.filter(item=>item.end==null).map(item=>({date,id,item}))))
}
export function withDay(store:Data,date:string,d:Day){
  const days={...store.days}
  if(Object.keys(d).length)days[date]=d
  else delete days[date]
  return {...store,days,start:date<store.start?date:store.start}
}
