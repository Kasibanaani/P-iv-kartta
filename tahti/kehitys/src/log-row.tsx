import {RowCard} from './row-card.tsx'
import {previousSpread} from './spread.ts'
import {useState} from 'react'
import {Check,ChevronDown,Clock3,Flag,Minus} from 'lucide-react'
import {type Data,type Node,markKey,rawValue,rootOf} from './tree.ts'
import {type Day,localKey} from './model.ts'
import {setValue} from './insights.ts'
import {status,togglePlan,withDay,type Span} from './entries.ts'
import {dayTime,ended,history,required,timed,timeLabel} from './duration.ts'
import {planned,canMark} from './views.ts'
import {HoldButton,TimeSheet,type Change} from './duration-ui.tsx'
import {RecordControl} from './controls.tsx'
import {colors} from './ui.tsx'
import {SymbolIcon} from './history.tsx'

type Props={period?:number,s:Data,date:string,n:Node,save:Change,onlyCheck?:boolean,session?:number,extra?:React.ReactNode,focus?:()=>void,preview?:boolean}
export function LogRow({s,date,n,save,period=1,onlyCheck,session,extra,focus,preview}:Props){
  const t=s.tree,d=s.days[date]??{},id=markKey(n)
  const plan=planned(d,id),done=d.actions?.[id]==='done',skip=!!d.skipped?.[id]
  const future=date>localKey()
  const hasTime=timed(t,n),must=required(n),{total,measured}=dayTime(d,n)
  const completed=measured>0
  const canEditTime=hasTime&&!future
  const hasValue=!n.calc&&n.control!=='timer'&&!!n.field&&!onlyCheck&&!future
  const canCheck=!future&&(canMark(n)||!!onlyCheck||!hasValue&&(hasTime||n.plan))
  const [dialog,open]=useState<{item?:Span,pending?:Day,date?:string,saved?:()=>void}>()
  const [details,expand]=useState(false)
  const [reset,key]=useState(0)
  const update=(day:Day)=>save(withDay(s,date,day))
  function duration(){
    const items=ended(d,n.id)
    const item=items.filter(v=>!v.part).at(-1)
    if(!item&&items.length){
      const start=history(s,n).find(v=>v.item.event===items.at(-1)?.event)
      if(start)return open(start)
    }
    open({item})
  }
  const isLogged=rawValue(n,d)!=null&&!!n.field&&!n.calc
  function mark(){
    if(done&&completed)return duration()
    if(!done&&must&&!completed)return open({})
    update(status(d,n,done?(plan?'plan':undefined):'done'))
  }
  function record(value:Day,saved?:()=>void){
    if(rawValue(n,value)!=null||!!value.samples?.[n.field!.key]?.length){
      if(must&&!completed){open({pending:value,saved});return}
      if(n.plan||plan||hasTime||n.check)value=status(value,n,'done')
    }else if((done||skip)&&!completed)value=status(value,n,plan?'plan':undefined)
    update(value)
    saved?.()
  }
  const skipValue=n.field&&n.kind==='amount'&&(n.plan||hasTime||n.check)&&!completed?
    ()=>update(status(setValue(d,n.field!,0),n,'skip')):undefined
  const tone=colors[rootOf(t,n)]
  const caption=done?'Tehty':skip?'Väliin':plan?'Aion':''
  const durationButton=canEditTime&&<button className="duration-btn" aria-label={'Kesto · '+n.label} onClick={duration}>
    <Clock3 size={16}/>{total!=null?timeLabel(total):'Kesto'}</button>
  const timedOnly=canEditTime&&must&&!hasValue
  const series=hasValue&&(!!n.repeat||n.control==='rows'&&!!n.rowSpec)
  const controls=<>
    {(n.plan||plan)&&<button className="intent-btn" aria-label={'Aion · '+n.label} aria-pressed={plan}
      onClick={()=>update(togglePlan(d,n))}><Flag size={14} fill={plan?'currentColor':'none'}/>Aion</button>}
    {!timedOnly&&durationButton}
    {canCheck&&!done&&<button className="skip-btn" aria-label={(plan?'Jäi väliin · ':'Ei · ')+n.label} aria-pressed={skip}
        onClick={()=>update(status(d,n,skip?(plan?'plan':undefined):'skip'))}>{plan?'Väliin':'Ei'}</button>}
    {extra}
  </>
  const inline=hasValue&&!canCheck&&!hasTime&&!n.repeat&&(n.control??n.kind)==='slider'&&(n.plan||plan)
  if(future&&!n.plan&&!plan)return null
  return <section className="record-row" style={{'--tone':tone} as React.CSSProperties} data-state={done?'done':plan&&!skip?'plan':skip?'skip':''}>
    {timedOnly&&<>
      <div className="record-line time-only">
        <button type="button" className="time-name" aria-expanded={details} aria-label={'Lisävalinnat · '+n.label}
          onClick={()=>expand(!details)}>
          <SymbolIcon t={t} n={n} size={19}/><strong>{n.label}</strong><ChevronDown size={16}/>
        </button>
        {durationButton}
      </div>
      {details&&<div className="record-line time-actions">{controls}</div>}
    </>}
    {series&&<RowCard key={date+reset} {...{s,n,date,focus,period,session,preview}} update={record}
      extra={canCheck?<><button className="textbtn" aria-label={'Tehty · '+n.label} aria-pressed={done} onClick={mark}>{done?'Tehty':'Kuittaa'}</button>{controls}</>:controls}/>}
    {hasValue&&!series&&<RecordControl key={date+reset} {...{t,n,d,date,session,focus}} update={record} skip={skipValue}
      prior={n.control==='spread'&&n.field&&!isLogged?previousSpread(s.days,date,n.field.key):undefined}
      extra={inline?<span className="inline-plan">{done&&<Check size={16} aria-label="Tehty"/>}{controls}</span>:!canCheck&&!hasTime&&!n.plan&&!plan?extra:undefined}/>}
    {!series&&!timedOnly&&!inline&&(!hasValue||canCheck||hasTime||n.plan||plan)&&<div className="record-line">
      {canCheck?<HoldButton className="punch" aria-pressed={done} aria-label={'Tehty · '+n.label}
        hold={canEditTime?duration:undefined} onClick={mark}>
        {!hasValue&&<><SymbolIcon n={n} t={t} size={19}/><strong>{n.label}</strong></>}
        <small>{done?<Check size={16}/>:skip?<Minus size={16}/>:<span className="check-box"/>}{done?'Tehty':skip?'Ei':must?'Kuittaa':'Tehty'}</small>
      </HoldButton>:!hasValue?<strong>{n.label}</strong>:<small>{caption||(isLogged?'Kirjattu':'')}</small>}
      {controls}
    </div>}
    {dialog&&<TimeSheet s={dialog.pending?withDay(s,date,dialog.pending):s} n={n} date={dialog.date??date} item={dialog.item} fixedDate={!!dialog.pending}
      save={next=>{save(next);dialog.saved?.()}} close={()=>{if(dialog.pending&&!series)key(reset+1);open(undefined)}}/>}
  </section>
}
