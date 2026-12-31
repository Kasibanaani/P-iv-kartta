import {type Node,type Tree,type Data,active,isBlank} from './tree.ts'
import {localKey,offset,type Day} from './model.ts'
import {setSpans,status,withDay,type Span} from './entries.ts'

export const timed=(t:Tree,n:Node)=>n.control==='timer'||(n.timer??(t.views?t.views.some(v=>v.session===n.id):n.id==='gym'))
export const required=(n:Node)=>n.control==='timer'||!!(n.timer&&n.durationRequired)
// Keep the first link readable by older versions. An explicit empty value disables the legacy session.
export function linkedForms(t:Tree,n:Node):string[]{
  if(n.timerForm==null)return t.views?t.views.filter(v=>v.session===n.id).map(v=>v.id):n.id==='gym'?['gym']:[]
  return [...new Set([n.timerForm,...n.moreTimerForms??[]].filter(Boolean))]
}
export const linkedForm=(t:Tree,n:Node)=>linkedForms(t,n)[0]
export function timerLinks(ids:string[]){
  const [timerForm='',...more]=new Set(ids.filter(Boolean))
  return {timerForm,moreTimerForms:more.length?more:undefined}
}
export function unlinkForm(t:Tree,n:Node,id:string){
  const ids=linkedForms(t,n)
  return ids.includes(id)?{...n,...timerLinks(ids.filter(k=>k!==id))}:n
}
export const timeLabel=(ms:number)=>{
  if(ms>0&&ms<60000)return Math.max(1,Math.round(ms/1000))+' s'
  const min=Math.round(ms/60000)
  return [min>=60?Math.floor(min/60)+' h':'',min%60||!min?min%60+' min':''].filter(Boolean).join(' ')
}
export const ended=(d:Day|undefined,id:string)=>(d?.spans?.[id]??[]).filter(v=>v.end!=null)
export const durationOf=(item:Span)=>(item.until??item.end??item.start)-item.start
export function dayTime(d:Day|undefined,n:Node){
  const spans=ended(d,n.id),starts=spans.filter(v=>!v.part)
  const total=spans.length?spans.reduce((sum,v)=>sum+v.end!-v.start,0):undefined
  const average=starts.length?starts.reduce((sum,v)=>sum+durationOf(v),0)/starts.length:undefined
  const count=starts.length||(d?.actions?.[n.source??n.id]==='done'?1:0)
  return {total,average,count,measured:starts.length}
}
export const timePeriods=[1,7,30] as const
export type TimePeriod=typeof timePeriods[number]
export type TimeSelection={days:TimePeriod,average:boolean}
export function selectPeriod(current:TimeSelection,days:TimePeriod):TimeSelection{
  return {days,average:days!==1&&(current.days===days?!current.average:current.average)}
}
export function periodLabel(total:number,{days,average}:TimeSelection){
  return average&&days>1?timeLabel(total/days)+'/pv':timeLabel(total)
}

const overlap=(start:number,end:number,from:number,until:number)=>Math.max(0,Math.min(until,end)-Math.max(from,start))
// Collect totals, active timers and the undo target once, independent of the ticking clock.
export function timerWindow(s:Data,today:string,days:TimePeriod){
  const first=offset(today,1-days)
  const from=new Date(first+'T00:00').getTime()
  const until=new Date(offset(today,1)+'T00:00').getTime()
  const rows=s.tree.nodes.map(n=>({n,finished:0,live:undefined as Span|undefined,recent:undefined as Span|undefined}))
  const byId=new Map(rows.map(row=>[row.n.id,row]))
  for(const [date,day] of Object.entries(s.days)){
    if(!day.spans)continue
    for(const [id,spans] of Object.entries(day.spans)){
      const row=byId.get(id)
      if(!row)continue
      for(const item of spans){
        if(item.end==null){row.live=item;continue}
        // A duration entered without clock times belongs to its chosen day, even on a 23-hour day.
        if(item.manual){
          if(date>=first&&date<=today)row.finished+=item.end-item.start
        }else row.finished+=overlap(item.start,item.end,from,until)
        if(!item.part&&(item.savedAt??0)>(row.recent?.savedAt??0))row.recent=item
      }
    }
  }
  const visible=rows.filter(({n,live})=>live||!n.source&&!isBlank(n)&&active(s.tree,n)&&timed(s.tree,n))
  const undoUntil=visible.reduce((end,row)=>Math.max(end,row.recent?.savedAt??0),0)+60000
  return {from,until,visible,undoUntil}
}
export function timerTotals({from,until,visible}:ReturnType<typeof timerWindow>,now:number){
  return visible.map(({n,live,recent,finished})=>{
    const current=live?overlap(live.start,now,from,until):0
    return {n,live,recent,total:finished+current}
  }).sort((a,b)=>b.total-a.total)
}

export function history(s:Data,n:Node){
  return Object.entries(s.days).flatMap(([date,d])=>ended(d,n.id).filter(v=>!v.part).map(item=>({date,item})))
    .sort((a,b)=>b.date.localeCompare(a.date)||b.item.start-a.item.start)
}
export function startTime(s:Data,n:Node,now=Date.now()){
  if(Object.values(s.days).some(d=>d.spans?.[n.id]?.some(v=>v.end==null)))return s
  const date=localKey(new Date(now)),d=s.days[date]??{}
  return withDay(s,date,setSpans(d,n,[...d.spans?.[n.id]??[],{start:now}]))
}
function sameSpan(a:Span,b:Span){
  return a.event?a.event===b.event:a===b
}
// Removing a timed completion restores the prior plan, never the entire day's old values.
export function removeTime(s:Data,n:Node,item:Span){
  let next=s
  for(const [date,d] of Object.entries(s.days)){
    const list=d.spans?.[n.id]
    if(!list?.some(v=>sameSpan(v,item)))continue
    const keep=list.filter(v=>!sameSpan(v,item))
    let out=setSpans(d,n,keep)
    const previous=d.timeMark?.[n.id]
    if((previous||required(n)&&!item.part)&&!keep.some(v=>v.end!=null&&!v.part)){
      if(out.actions?.[n.id]==='done'){
        const state=previous==='skip'?'skip':out.intents?.[n.id]?'plan':undefined
        out=status(out,n,state)
      }
      out.timeMark={...out.timeMark}
      delete out.timeMark[n.id]
      if(!Object.keys(out.timeMark).length)delete out.timeMark
    }
    next=withDay(next,date,out)
  }
  return next
}
export function timeIssue(s:Data,n:Node,start:number,end:number,editing?:Span,now=Date.now()){
  if(!Number.isFinite(start+end)||start>=end||end>now)return 'Tarkista ajat. Päättymisen pitää olla alun jälkeen ja viimeistään nyt.'
  if(Object.values(s.days).some(d=>d.spans?.[n.id]?.some(v=>!v.manual&&(!editing||!sameSpan(v,editing))&&start<(v.end??Infinity)&&end>v.start)))
    return 'Tälle ajalle on jo kirjaus.'
}
type Interval={start:number,end:number}|{date:string,minutes:number}
export function saveTime(s:Data,n:Node,input:Interval,editing?:Span,now=Date.now()){
  const manual='minutes' in input
  const start=manual?new Date(input.date+'T00:00').getTime():input.start
  const end=manual?start+input.minutes*60000:input.end
  if(manual?(!Number.isFinite(start+end)||input.date>localKey(new Date(now))||input.minutes<=0||input.minutes>1440):timeIssue(s,n,start,end,editing,now))return s
  if(editing&&!Object.values(s.days).some(d=>d.spans?.[n.id]?.some(v=>sameSpan(v,editing))))return s
  let next=editing?removeTime(s,n,editing):s
  const event=editing?.event??now.toString(36)+'-'+Math.random().toString(36).slice(2,9)
  for(let at=start;at<end;){
    const date=localKey(new Date(at)),d=next.days[date]??{}
    const mid=manual?end:new Date(offset(date,1)+'T00:00').getTime()
    const to=Math.min(end,mid)
    if(!(to>at))return s
    const item:Span={start:at,end:to,event,manual:manual||undefined,part:at>start||undefined,
      until:at===start&&to<end?end:undefined,savedAt:editing?.end!=null?editing.savedAt:now}
    let out=setSpans(d,n,[...d.spans?.[n.id]??[],item].sort((a,b)=>a.start-b.start))
    if(at===start&&d.actions?.[n.id]!=='done'){
      out=status(out,n,'done')
      out.timeMark={...d.timeMark,[n.id]:d.skipped?.[n.id]?'skip':d.actions?.[n.id]==='plan'?'plan':'none'}
    }
    next=withDay(next,date,out)
    at=to
  }
  return next
}
export function finishTime(s:Data,n:Node,item:Span,now=Date.now()){
  if(item.end!=null)return s
  return saveTime(s,n,{start:item.start,end:Math.max(now,item.start+1)},item,Math.max(now,item.start+1))
}
