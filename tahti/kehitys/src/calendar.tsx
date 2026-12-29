import {useState} from 'react'
import {ChevronLeft,ChevronRight} from 'lucide-react'
import {type Store,asDate,localKey,offset,range,dateLabel} from './model.ts'
export function Calendar({date,today,pick,store,future=false}:{future?:boolean,date:string,today:string,pick:(d:string)=>void,store:Store}){
  const [month,setMonth]=useState(date.slice(0,7)+'-01')
  const d=asDate(month)
  const next=localKey(new Date(d.getFullYear(),d.getMonth()+1,1))
  const count=asDate(offset(next,-1)).getDate()
  return <div className="calendar-view">
    <div className="line"><button className="plain" aria-label="Edellinen kuukausi" onClick={()=>setMonth(offset(month,-1).slice(0,7)+'-01')}><ChevronLeft/></button>
      <h3 className="capital">{dateLabel(month,{month:'long',year:'numeric'})}</h3>
      <button className="plain" disabled={!future&&next>today} aria-label="Seuraava kuukausi" onClick={()=>setMonth(next)}><ChevronRight/></button></div>
    <div className="calendar">{['Ma','Ti','Ke','To','Pe','La','Su'].map(w=><span key={w}>{w}</span>)}
      {range(offset(next,-1),count).map((k,i)=><button key={k} aria-label={dateLabel(k,{day:'numeric',month:'long',year:'numeric'})} className={store.days[k]?'recorded':''} disabled={!future&&k>today} aria-pressed={k===date}
        style={{gridColumn:i===0?(d.getDay()+6)%7+1:undefined}} onClick={()=>pick(k)}>{i+1}</button>)}</div>
    <button className="primary full" onClick={()=>pick(today)}>Tänään</button>
  </div>
}
