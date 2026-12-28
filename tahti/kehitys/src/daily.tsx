import {Calendar} from './calendar.tsx'
import {hasLog,moveReason} from './move-log.ts'
import {ChevronLeft,ChevronDown,CalendarArrowDown} from 'lucide-react'
import {makeReader,headline,meterText} from './meters.ts'
import {useState,useEffect,useRef} from 'react'
import {ArrowLeft,ChartSpline,Plus,Minus,X,Sunrise,CalendarDays,Check,ChevronRight,ClipboardList,Dumbbell,CircleDashed} from 'lucide-react'
import {type Area,type Day,offset,dateLabel,clamp,format,rest} from './model.ts'
import {type Metric,limits,readValue,setValue} from './insights.ts'
import {colors,Sheet} from './ui.tsx'
import {answer,type Data,type Node,type Place,treeNode,placed,children,buttonLike,mark,markKey,rootOf,path,active,amountText} from './tree.ts'
import {HistoryView,SymbolIcon} from './history.tsx'

function QuickSlider({m,day,update}:{m:Metric,day:Day,update:(d:Day)=>void}){
  const value=readValue(day,m)
  const [cap,step]=m.key==='min'?[240,5]:limits[m.key]??[m.max,m.step??1]
  const min=m.min??0,max=Math.max(cap,Math.ceil((value??0)/step)*step)
  const rangeValue=value==null?min:clamp(Math.round((value-min)/step)*step+min,min,max)
  const ratio=(rangeValue-min)*100/(max-min)
  const set=(v?:number)=>update(setValue(day,m,v))
  const nudge=(delta:number)=>set(+clamp((value??min)+delta,min,max).toFixed(3))
  const label=m.label
  const color=m.area?colors[m.area]:'var(--mint)'
  return <div className="quick-slider" style={{'--accent':color} as React.CSSProperties}>
    <div className="line"><label htmlFor={'s-'+m.key}>{label}</label>
      {value==null?<small>Ei kirjattu</small>:<button className="textbtn" aria-label={'Tyhjennä '+label} onClick={()=>set()}>{format(value,m)}<X size={14}/></button>}</div>
    <div className="adjust"><button aria-label={'Vähennä '+label} onClick={()=>nudge(-step)} disabled={value===min}><Minus size={16}/></button>
      <input id={'s-'+m.key} type="range" min={min} max={max} step={step} value={rangeValue}
        aria-valuetext={value==null?'Ei kirjattu':format(value,m)}
        style={{background:'linear-gradient(90deg, var(--accent) '+ratio+'%, var(--edge) 0%)',opacity:value==null?.55:1}}
        onChange={e=>set(e.currentTarget.valueAsNumber)} onClick={e=>{if(value==null)set(e.currentTarget.valueAsNumber)}}/>
      <button aria-label={'Lisää '+label} onClick={()=>nudge(step)} disabled={value===max}><Plus size={16}/></button>
    </div>
  </div>
}
type Props={today:string,setDate:(v:string)=>void,transfer:(n:Node,to:string)=>void,date:string,store:Data,update:(d:Day)=>void,edit:(a:Area)=>void,
  pick:()=>void,close:()=>void,failed:boolean,initial:Place,focus?:string}
export function Daily({date,today,setDate,transfer,store,update,edit,pick,close,failed,initial,focus}:Props){
  const day=store.days[date]??{},t=store.tree
  const [tab,setTab]=useState<Place|'all'>(initial)
  const [trail,move]=useState<string[]>(focus?[focus]:[])
  const [calendar,pickDate]=useState(false)
  const [destination,setDestination]=useState<string>()
  const [detail,details]=useState<Node>()
  const here=treeNode(t,trail.at(-1))
  const top=useRef<HTMLDivElement>(null)
  useEffect(()=>{top.current?.closest('.sheet-body')?.scrollTo(0,0)},[tab,here])
  const isAm=tab==='am'
  const read=makeReader(store)
  const power=read('power',date)
  const [,tip]=headline(store,date,read)
  const pending=t.nodes.filter(n=>buttonLike(n)&&!n.source&&active(t,n)&&day.actions?.[n.id]&&
    (day.actions[n.id]==='plan'||t.am.includes(n.id))&&!t.day.includes(n.id))
  const options=here?[here,...children(t,here.id)]:tab==='all'?children(t):[...placed(t,tab),...tab==='day'?pending:[]]

  const go=(n:Node)=>{details(undefined);move([...trail,n.id])}
  const chart=(n:Node)=><button className="inspect" aria-label={'Kehitys · '+n.label} onClick={()=>details(n)}><ChartSpline size={17}/></button>
  return <div ref={top} className="daily log">
    <div className="log-date">
      <button className="plain" aria-label="Edellinen kirjauspäivä" onClick={()=>setDate(offset(date,-1))}><ChevronLeft size={18}/></button>
      <button className="log-date-main" aria-label="Vaihda kirjauspäivää" onClick={()=>pickDate(true)}>
        <CalendarDays size={18}/><span>{date===today?'Tänään':date===offset(today,-1)?'Eilen':dateLabel(date,{weekday:'long'})}</span>
        <span>{dateLabel(date,{day:'numeric',month:'numeric',year:'numeric'})}</span><ChevronDown size={15}/>
      </button>
      <button className="plain" disabled={date>=today} aria-label="Seuraava kirjauspäivä" onClick={()=>setDate(offset(date,1))}><ChevronRight size={18}/></button>
    </div>
    {calendar&&<Sheet title="Kirjauspäivä" close={()=>pickDate(false)}><Calendar date={date} store={store} today={today} pick={d=>{setDate(d);pickDate(false)}}/></Sheet>}
    <div className="log-tabs">
      {(['am','day','all'] as const).map((k,i)=><button key={k} aria-pressed={tab===k} onClick={()=>{move([]);setTab(k)}}>
        {i===0?<Sunrise size={17}/>:i===1?<CalendarDays size={16}/>:null}{['Aamu','Päivä','Kaikki'][i]}</button>)}
    </div>
    {here&&<button className="log-path" onClick={()=>move(trail.slice(0,-1))}><ArrowLeft size={17}/>{path(t,here)}</button>}
    {options.length>0&&<div className="log-buttons">{options.map(n=>{
      if(buttonLike(n)){
      const state=day.actions?.[markKey(n)]
      const color=colors[rootOf(t,n)]
      const group=n.kind==='group'&&children(t,n.id).length>0
      const browsing=tab==='all'&&!here
      return <div className="tap-item" key={n.id} data-state={state} style={{'--tone':color} as React.CSSProperties}>
        <button className="punch" onClick={()=>browsing?go(n):update(mark(day,n))} aria-pressed={browsing?undefined:state==='done'?true:state==='plan'?'mixed':false}>
          <span className="tap-icon"><SymbolIcon t={t} n={n} size={22}/></span>
          <strong>{n.label}</strong>
          <small>{browsing?'Avaa':state==='done'?<><Check size={14}/>Tehty</>:state==='plan'?<><CircleDashed size={13}/>Aion</>:n.plan?'Suunnittele':'Kuittaa'}</small>
        </button>
        <div className="tap-side">{chart(n)}
          {group&&here?.id!==n.id&&<button className="inside" onClick={()=>go(n)} aria-label={'Avaa '+n.label}><ChevronRight size={18}/></button>}</div>
      </div>
      }
      const f={...n.field!,label:n.label},v=readValue(day,f)
      const set=(val?:number)=>update(setValue(day,f,val))
      if(n.kind==='choice')return <div className="pick-answer" key={n.id}>
        <div className="line">{n.icon&&<SymbolIcon t={t} n={n} size={18}/>}<strong>{n.label}</strong><small>{n.multi?'Valitse useita':'Valitse yksi'}</small>{chart(n)}</div>
        <div className="chips">{n.options?.map(o=><button key={o.id} aria-pressed={!!day.answers?.[n.id]?.includes(o.id)} onClick={()=>update(answer(day,n,o.id))}>{o.label}</button>)}</div>
      </div>
      if(f.area==='sport'&&day.sport?.type===rest&&['min','rpe'].includes(f.key))return <button key={n.id} className="listrow" onClick={()=>edit('sport')}>{n.label} · Lepopäivä<ChevronRight size={17}/></button>
      return n.kind==='slider'?<div className="metric-row" key={n.id}>{chart(n)}{n.icon&&<span className="metric-icon"><SymbolIcon t={t} n={n} size={17}/></span>}<QuickSlider m={f} day={day} update={update}/></div>:
        <div className="log-amount" key={n.id} data-on={v!=null&&v>0}>
          <button className="amount-face" onClick={()=>set(v!=null&&v>0?undefined:n.amount??1)} aria-pressed={v!=null&&v>0}>
            <strong>{n.icon&&<SymbolIcon t={t} n={n} size={17}/>}{n.label}</strong><small>{v===0?'Jäi väliin':v!=null?amountText(n,v):'Vakio · '+amountText(n,n.amount)}</small>
          </button>
          <div className="steps"><button disabled={v==null||v===0} aria-label={'Vähennä '+n.label} onClick={()=>set((v??1)-1)}><Minus size={15}/></button>
            <b>{v??'–'}</b><button aria-label={'Lisää '+n.label} onClick={()=>set((v??0)+1)} disabled={v===f.max}><Plus size={15}/></button></div>
          <button className="skip" onClick={()=>set(v==null?0:undefined)}>{v==null?'Väliin':'Tyhjennä'}</button>
          {chart(n)}
        </div>
    })}</div>}
    {!options.length&&<button className="secondary full" onClick={()=>setTab('all')}>Kaikki osa-alueet</button>}
    {here?.id==='gym'&&!t.general&&<button className="listrow training-link" onClick={()=>edit('sport')}><Dumbbell size={18}/>Treenin kesto, teho ja liikkeet <ChevronRight className="push" size={18}/></button>}
    {isAm&&!here&&<div className="power"><div className="line"><b>{power.meter.label}</b><strong>{meterText(power.meter,power.value)}</strong></div><p>{tip}</p></div>}
    {!isAm&&!t.general&&<button className="listrow" onClick={pick}><ClipboardList size={18}/>Tarkat kirjaukset<ChevronRight className="push" size={18}/></button>}
    <div className="quick-bottom line">
      {failed?<span role="alert">Tallennus ei onnistunut</span>:<small><Check size={15}/>Automaattitallennus</small>}
      <button className="primary" onClick={close}>Valmis</button>
    </div>
    {detail&&<Sheet title={detail.label} close={()=>{details(undefined);setDestination(undefined)}} back={destination?()=>setDestination(undefined):undefined}>
      {destination?<div className="move-entry">
        <p className="sub">Siirrä vain tämä merkintä päivältä {dateLabel(date)}. Päivän muut kirjaukset ja alakohtien tiedot säilyvät ennallaan.</p>
        <Calendar date={destination} today={today} store={store} pick={setDestination}/>
        {destination!==date&&moveReason(store,detail,date,destination)&&<p role="alert">{moveReason(store,detail,date,destination)}</p>}
        <button className="primary full" disabled={!!moveReason(store,detail,date,destination)} onClick={()=>{
          transfer(detail,destination);details(undefined);setDestination(undefined)
        }}>Siirrä päivälle {dateLabel(destination)}</button>
      </div>:<>
        <HistoryView n={detail} store={store} date={date} log={()=>go(detail)}/>
        {hasLog(day,detail)&&<button className="listrow move-date-action" onClick={()=>setDestination(date)}>
          <CalendarArrowDown size={18}/>Siirrä kirjaus toiselle päivälle <ChevronRight className="push" size={17}/></button>}
      </>}
    </Sheet>}
  </div>
}
