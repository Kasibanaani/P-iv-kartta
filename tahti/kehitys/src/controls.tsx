import {minuteFactor,timeText,readMinutes} from './model.ts'
import {SpreadControl} from './spread-control.tsx'
import {type Spread,meanOf,spreadItem} from './spread.ts'
import {useEffect,useState} from 'react'
import {useSlide} from './use-slide.ts'
import {fillStyle,ScrubInput,useScrub} from './use-scrub.tsx'
import type {Bounds} from './scrub.ts'
import {FieldPicker} from './field-picker.tsx'
import {Minus,Plus} from 'lucide-react'
import {type Data,type Node,type Tree,rawValue,rootOf,amountText,answer,treeNode} from './tree.ts'
import {type Day,clamp,num,range,avg,dateLabel} from './model.ts'
import {limits,setValue} from './insights.ts'
import {clock,durationText,moment,record} from './entries.ts'
import {SymbolIcon} from './history.tsx'
import {colors} from './ui.tsx'
import {Spark} from './chart.tsx'

export function useClock(live=true,delay=1000,until=0){
  const [stamp,set]=useState(Date.now)
  // Stop ticking only once the rendered clock has actually passed the deadline.
  const on=live||stamp<until
  useEffect(()=>{
    if(!on)return
    const refresh=()=>set(Date.now())
    refresh()
    const timer=setInterval(refresh,delay)
    window.addEventListener('focus',refresh)
    window.addEventListener('pageshow',refresh)
    document.addEventListener('visibilitychange',refresh)
    return ()=>{
      clearInterval(timer)
      window.removeEventListener('focus',refresh)
      window.removeEventListener('pageshow',refresh)
      document.removeEventListener('visibilitychange',refresh)
    }
  },[on,delay])
  return stamp
}
type Props={t:Tree,n:Node,d:Day,date:string,update:(d:Day)=>void,session?:number}
export function sliderBounds(n:Node,value?:number){
  const field=n.field!,min=field.min??0
  const [cap,increment]=field.key==='min'?[240,5]:limits[field.key]??[field.max,field.step??1]
  const step=Math.min(n.stepSize||(n.control==='number'&&field.step)||increment,Math.max(.0001,field.max-min))
  const max=Math.max(min+step,Math.min(field.max,n.sliderMax||cap),value??min)
  return {min,max,step}
}
export function Glow({t,n,value,save,focus,exact,compact=false}:{compact?:boolean,t:Tree,n:Node,value?:number,save:(v:number)=>void,focus:()=>void,exact:()=>void}){
  const {min,max,step}=sliderBounds(n,value)
  const {visible,ratio,sliding,handlers}=useSlide({min,max,step,value,save,focus})
  const {preview,grip}=useScrub({min,max,step,value,save,tap:exact})
  const reading=preview??visible
  const text=reading==null?(compact?'–':'Ei kirjattu'):n.field?.time?timeText(reading,n.field):amountText(n,reading)
  return <div className={'glow'+(compact?' compact-glow':'')+(visible==null?' blank':'')+(sliding?' sliding':'')} tabIndex={0} role="slider" aria-label={n.label}
    aria-valuemin={min} aria-valuemax={max} aria-valuenow={reading??min} aria-valuetext={text}
    style={{'--filled':100*(preview==null?ratio:clamp((preview-min)/(max-min||1)))+'%','--tone':colors[rootOf(t,n)]} as React.CSSProperties} {...handlers}
    aria-keyshortcuts="Enter" onKeyDown={e=>{
      if(e.key==='Enter'){e.preventDefault();exact()}
      else handlers.onKeyDown?.(e)
    }}>
    <i/>{visible!=null&&<span data-marker="" aria-hidden="true"/>}
    {!compact&&<><SymbolIcon t={t} n={n} size={21}/><strong>{n.label}</strong></>}
    <b {...grip} onClick={exact}>{text}</b>
  </div>
}
function ReadingInput({n,value,bounds,save}:{n:Node,value?:number,bounds:Bounds,save:(value?:number)=>void}){
  if(n.field?.time)return <TimeReading {...{n,value,bounds,save}}/>
  return <NumberReading {...{n,value,bounds,save}}/>
}
type ReadingProps={n:Node,value?:number,bounds:Bounds,save:(value?:number)=>void}
function TimeReading({n,value,bounds,save}:ReadingProps){
  const f=n.field!,factor=minuteFactor(f)
  const [draft,set]=useState<string>()
  const [error,warn]=useState(false)
  const {preview,grip}=useScrub({...bounds,value,save})
  const shown=preview??value,editing=draft!=null&&preview==null
  const digits=value==null?'':timeText(value,f)
  return <span className="time-reading">
    <input {...grip} aria-label={'Lukema · '+n.label} aria-invalid={error} type="text" inputMode="text" spellCheck={false} enterKeyHint="done"
      autoComplete="off" placeholder="–" title="Vedä lukemaa tai kirjoita aika, esim. 8 h 30 min tai 510"
      data-level={!!n.fill&&shown!=null} style={fillStyle(n.fill,shown,bounds)}
      value={editing?draft:shown==null?'':timeText(shown,f)}
      onFocus={e=>{
        warn(false);set(digits)
        const el=e.currentTarget
        requestAnimationFrame(()=>{if(document.activeElement===el)el.select()})
      }}
      onChange={e=>set(e.target.value)}
      onKeyDown={e=>{
        if(e.key==='Escape'){e.preventDefault();e.stopPropagation();e.currentTarget.value=digits;e.currentTarget.blur()}
        if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur()}
      }}
      onBlur={e=>{
        const text=e.currentTarget.value.trim()
        set(undefined)
        if(text===digits||draft==null)return
        if(!text)return save()
        const v=readMinutes(text)/factor
        if(!Number.isFinite(v)||v<bounds.min||v>bounds.max)warn(true)
        else save(v)
      }}/>
    {error&&<em role="alert">Anna {timeText(bounds.min,f)} – {timeText(bounds.max,f)}</em>}
  </span>
}
function NumberReading({n,value,bounds,save}:ReadingProps){
  const [text,set]=useState(String(value??''))
  return <ScrubInput aria-label={'Lukema · '+n.label} type="number" step="any" min={bounds.min} max={bounds.max}
    inputMode="decimal" bounds={bounds} value={text} onChange={e=>set(e.target.value)}
    fillLevel={n.fill} apply={v=>{set(String(v));save(v)}}
    onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}} onBlur={e=>{
      const v=e.currentTarget.valueAsNumber
      if(e.target.value===String(value??''))return
      if(!e.target.value)save()
      else if(Number.isFinite(v)&&v>=bounds.min&&v<=bounds.max)save(v)
      else set(String(value??''))
    }}/>
}
function Amount({n,t,value,bounds,save,toggle,nudge,children}:{
  n:Node,t:Tree,value?:number,bounds:Bounds,save:(v:number)=>void,toggle:()=>void,nudge:(dir:number)=>void,children:React.ReactNode
}){
  const {preview,grip}=useScrub({...bounds,value,save})
  const shown=preview??value
  return <div className="log-amount" data-time={!!n.field?.time} data-on={value!=null}>
    <button className="amount-face" onClick={toggle}>
      <strong><SymbolIcon t={t} n={n} size={17}/>{n.label}</strong>
      <small {...grip}>{shown==null?'Vakio · '+amountText(n,n.amount):amountText(n,shown)}</small></button>
    <div className="steps"><button disabled={value==null||value<=(n.field!.min??0)} aria-label={'Vähennä '+n.label} onClick={()=>nudge(-1)}><Minus size={16}/></button>
      <b {...grip} data-level={!!n.fill&&shown!=null} style={fillStyle(n.fill,shown,bounds)}>{shown==null?'–':n.field?.time?timeText(shown,n.field):num(shown)}</b><button aria-label={'Lisää '+n.label} disabled={value===n.field!.max} onClick={()=>nudge(1)}><Plus size={16}/></button></div>
    {children}
  </div>
}
export function ContextStat({s,n,date}:{s:Data,n:Node,date:string}){
  const series=range(date,7).map(k=>rawValue(n,s.days[k])),mean=avg(series.filter((v):v is number=>v!=null))
  return <div className="context-stat"><span><small>{n.label} · 7 pv keskiarvo</small><b>{amountText(n,mean)}</b></span>
    <Spark values={series} color={colors[rootOf(s.tree,n)]}/></div>
}
type InputProps=Props&{prior?:Spread,skip?:()=>void,focus?:()=>void,extra?:React.ReactNode}
// One reading per day. Repeated observations use the same entry bar as multi-field rows.
export function RecordControl(p:InputProps){
  const {n,d,t,date,session,update,extra,focus=()=>{}}=p
  const [exact,open]=useState(false)
  const f=n.field
  if(n.control==='timer'||!f)return null
  const value=rawValue(n,d)
  const mode=n.kind==='choice'?'choice':n.control??n.kind
  const {min,step,max}=sliderBounds(n,value)
  const bounds={min,max:f.max,step:mode==='amount'?n.amount||1:step}
  function write(v?:number){
    focus()
    update(setValue(d,f!,v))
  }
  if(mode==='spread')return <SpreadControl key={n.id+date} n={n} value={value} scale={{min,max,step}} current={spreadItem(d,f.key)}
    prior={p.prior} extra={extra} save={spread=>{
      focus()
      update(record(d,n,spread?[{at:moment(date),value:meanOf(spread),spread,session}]:[]))
    }}/>
  return <section className="value-input" style={{'--tone':colors[rootOf(t,n)]} as React.CSSProperties} onFocus={focus}>
    {mode==='slider'&&<div className="single-slider">
      <Glow n={n} t={t} value={value} focus={focus} save={write} exact={()=>open(true)}/>
      {extra}
      {exact&&<FieldPicker free f={{...bounds,id:f.key,label:n.label,unit:f.unit,time:f.time,method:'number',summary:'last'}}
        name={n.label} current={value} close={()=>open(false)} save={v=>{open(false);write(v)}}/>}
    </div>}
    {mode==='amount'&&<Amount n={n} t={t} value={value} bounds={bounds} save={write}
      nudge={delta=>write(+clamp((value??min)+delta*(f.time?bounds.step:1),min,f.max).toFixed(f.time?10:4))}
      toggle={()=>write(value==null?n.amount??1:undefined)}>
      <button className="skip" onClick={()=>value==null&&p.skip?p.skip():write(value==null?0:undefined)}>{value==null?'Väliin':'Tyhjennä'}</button>{extra}
    </Amount>}
    {mode==='number'&&<div className="line numeric">
      <label>{n.label} {!f.time&&<small>{f.unit}</small>}
        <ReadingInput key={value??'empty'} n={n} value={value} bounds={bounds} save={write}/></label>{extra}
    </div>}
    {mode==='choice'&&<div className="pick-answer">
      <div className="line"><SymbolIcon t={t} n={n} size={18}/><strong>{n.label}</strong><small>{n.multi?'Valitse useita':'Valitse yksi'}</small>{extra}</div>
      <div className="chips">{n.options?.map(o=><button key={o.id} aria-pressed={!!d.answers?.[n.id]?.includes(o.id)} onClick={()=>{focus();update(answer(d,n,o.id))}}>{o.label}</button>)}</div>
    </div>}
  </section>
}
export function DayTimeline({s,date,open}:{s:Data,date:string,open:(n:Node)=>void}){
  const d=s.days[date]
  if(!d)return null
  const items=Object.entries(d.samples??{}).flatMap(([key,rows])=>{
    const n=s.tree.nodes.find(o=>o.field?.key===key)
    return n?rows.map(r=>({n,at:r.at,manual:false,text:amountText(n,r.value)})):[]
  })
  for(const [id,spans] of Object.entries(d.spans??{})){
    const n=treeNode(s.tree,id)
    if(n)for(const span of spans)items.push({n,at:span.start,manual:!!span.manual,text:span.end?durationText(span.end-span.start):'Käynnissä'})
  }
  if(!items.length)return null
  return <section className="card timeline"><h3>{dateLabel(date)} · Aikajana</h3>
    {items.sort((a,b)=>a.at-b.at).map(({n,at,text},i)=><button key={i} className="line" onClick={()=>open(n)}>
      <small>{items[i].manual?'Kesto':clock(at)}</small><SymbolIcon n={n} t={s.tree} size={17}/><span>{n.label}</span><b>{text}</b></button>)}</section>
}
