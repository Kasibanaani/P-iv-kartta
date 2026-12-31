import {SpreadControl} from './spread-control.tsx'
import {type Spread,meanOf,spreadItem} from './spread.ts'
import {useEffect,useState} from 'react'
import {useSlide} from './use-slide.ts'
import {ScrubInput,useScrub} from './use-scrub.tsx'
import type {Bounds} from './scrub.ts'
import {stepFrom} from './slider.ts'
import {Minus,Plus,ChevronDown,Trash2,Pencil,X} from 'lucide-react'
import {type Data,type Node,type Tree,rawValue,rootOf,amountText,answer,treeNode} from './tree.ts'
import {type Day,clamp,num,range,avg,dateLabel} from './model.ts'
import {limits,setValue} from './insights.ts'
import {summaries,clock,hhmm,durationText,moment,record,observations} from './entries.ts'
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
export function Glow({t,n,value,save,focus,exact}:{t:Tree,n:Node,value?:number,save:(v:number)=>void,focus:()=>void,exact:()=>void}){
  const {min,max,step}=sliderBounds(n,value)
  const {visible,ratio,sliding,handlers}=useSlide({min,max,step,value,save,focus})
  const {preview,grip}=useScrub({min,max,step,value,save})
  const reading=preview??visible
  const text=reading==null?'Ei kirjattu':amountText(n,reading)
  return <div className={'glow'+(visible==null?' blank':'')+(sliding?' sliding':'')} tabIndex={0} role="slider" aria-label={n.label}
    aria-valuemin={min} aria-valuemax={max} aria-valuenow={reading??min} aria-valuetext={text}
    style={{'--filled':100*ratio+'%','--tone':colors[rootOf(t,n)]} as React.CSSProperties} {...handlers}>
    <i/><SymbolIcon t={t} n={n} size={21}/><strong>{n.label}</strong><b {...grip} onClick={exact}>{text}</b>
  </div>
}
function ReadingInput({n,value,bounds,save}:{n:Node,value?:number,bounds:Bounds,save:(value?:number)=>void}){
  const [text,set]=useState(String(value??''))
  return <ScrubInput aria-label={'Lukema · '+n.label} type="number" step="any" min={bounds.min} max={bounds.max}
    inputMode="decimal" bounds={bounds} value={text} onChange={e=>set(e.target.value)}
    apply={v=>{set(String(v));save(v)}}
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
  return <div className="log-amount" data-on={value!=null}>
    <button className="amount-face" onClick={toggle}>
      <strong><SymbolIcon t={t} n={n} size={17}/>{n.label}</strong>
      <small {...grip}>{shown==null?'Vakio · '+amountText(n,n.amount):amountText(n,shown)}</small></button>
    <div className="steps"><button disabled={value==null||value<=(n.field!.min??0)} aria-label={'Vähennä '+n.label} onClick={()=>nudge(-1)}><Minus size={16}/></button>
      <b {...grip}>{shown==null?'–':num(shown)}</b><button aria-label={'Lisää '+n.label} disabled={value===n.field!.max&&n.repeat!=='sum'} onClick={()=>nudge(1)}><Plus size={16}/></button></div>
    {children}
  </div>
}
function SampleButton({value,n,bounds,open,save,stamp,latest}:{value:number,n:Node,bounds:Bounds,open:()=>void,
  save:(v:number)=>void,stamp:string,latest?:boolean}){
  const {preview,grip}=useScrub({...bounds,value,save})
  const text=amountText(n,preview??value)
  return <button className={latest?'textbtn':undefined} onClick={open} {...(n.kind==='choice'?{}:grip)}>
    {!latest&&<span>{stamp} </span>}{text}{latest&&' · '+stamp} <Pencil size={14}/></button>
}
export function ContextStat({s,n,date}:{s:Data,n:Node,date:string}){
  const series=range(date,7).map(k=>rawValue(n,s.days[k])),mean=avg(series.filter((v):v is number=>v!=null))
  return <div className="context-stat"><span><small>{n.label} · 7 pv keskiarvo</small><b>{amountText(n,mean)}</b></span>
    <Spark values={series} color={colors[rootOf(s.tree,n)]}/></div>
}
type InputProps=Props&{prior?:Spread,skip?:()=>void,focus?:()=>void,extra?:React.ReactNode}
export function RecordControl(p:InputProps){
  const {n,d,t,date,session,update,extra,focus=()=>{}}=p
  const [editing,edit]=useState<number|null>(null),[show,list]=useState(false),[temp,stage]=useState<number>(),[selected,pick]=useState<string[]>()
  const [stamp,time]=useState(''),[fix,precise]=useState(false)
  const f=n.field
  if(n.control==='timer')return null
  if(!f)return null
  const multi=!!n.repeat,items=multi?observations(d,n,date):[]
  const item=editing==null?undefined:items[editing]
  const value=rawValue(n,d)
  const mode=n.kind==='choice'?'choice':n.control??n.kind
  const tally=mode==='amount'&&n.repeat==='sum'
  const adding=editing===-1
  const display=multi?(editing==null?(tally?value:items.at(-1)?.value):temp):value
  const {min,max,step}=sliderBounds(n,display)
  if(mode==='spread')return <SpreadControl key={n.id+date} n={n} value={value} scale={{min,max,step}} current={spreadItem(d,f.key)}
    prior={p.prior} extra={extra} save={spread=>{
      focus()
      update(record(d,n,spread?[{at:moment(date),value:meanOf(spread),spread,session}]:[]))
    }}/>
  const color=colors[rootOf(t,n)]
  const cancel=()=>{edit(null);stage(undefined);pick(undefined);time('')}
  const begin=(i:number)=>{
    const row=items[i]
    edit(i);stage(row?.value);pick(row?.picks??[]);time(hhmm(row?.at??moment(date)));focus()
  }
  function write(v?:number,picks?:string[]){
    focus()
    if(!multi){update(setValue(d,f!,v));return}
    if(editing!=null){stage(v);pick(picks);return}
    if(v!=null)update(record(d,n,[...items,{at:moment(date),value:v,picks,session}]))
  }
  function finish(){
    if(temp==null||!stamp)return
    const at=item&&hhmm(item.at)===stamp?item.at:moment(date,stamp)
    update(record(d,n,[...items.filter((_,i)=>i!==editing),{at,value:temp,picks:selected,session:item?.session??session}]))
    cancel()
  }
  function choice(id:string){
    if(!multi){update(answer(d,n,id));return}
    const was=selected??[]
    const next=was.includes(id)?was.filter(k=>k!==id):n.multi?[...was,id]:[id]
    write(next.length?n.options!.filter(o=>next.includes(o.id)).reduce((v,o)=>v+o.value,0):undefined,next)
  }
  const selectedIds=multi?(editing==null?items.at(-1)?.picks:selected):d.answers?.[n.id]
  const present=!multi||editing!=null||tally
  const bounds={min,max:f.max,step:mode==='amount'?n.amount||1:step}
  function correct(i:number,v:number){
    focus()
    update(record(d,n,items.map((o,j)=>j===i?{...o,value:v}:o)))
  }
  // A running total is not an observation. Only its last contribution may be adjusted.
  const subtotal=tally&&editing==null&&items.length?+((display??0)-items.at(-1)!.value).toFixed(8):0
  const nudge=(delta:number)=>{
    if(tally&&editing==null){
      if(delta>0)write(n.amount||1)
      else update(record(d,n,items.slice(0,-1)))
    }else if(mode==='slider')write(stepFrom(display??min,min,max,step,delta))
    else write(+clamp((display??min)+delta,min,f.max).toFixed(4))
  }
  return <section className="value-input" style={{'--tone':color} as React.CSSProperties} onFocus={focus}>
    {multi&&<div className="line multiple-head">
      <button onClick={()=>list(!show)} aria-expanded={show}><strong>{n.label}</strong><ChevronDown size={15}/><small>{items.length} havaintoa · {summaries[n.repeat!]} {value==null?'–':n.repeat==='count'?num(value):amountText(n,value)}</small></button>{extra}
    </div>}
    {multi&&!tally&&editing==null&&<div className="line observation">
      {items.length?<SampleButton latest n={n} value={items.at(-1)!.value} bounds={bounds} stamp={clock(items.at(-1)!.at)}
        open={()=>begin(items.length-1)} save={v=>correct(items.length-1,v)}/>:<button className="textbtn" disabled>Ei havaintoja</button>}
      <button className="secondary" onClick={()=>begin(-1)}><Plus size={15}/> Uusi arvio</button>
    </div>}
    {present&&mode==='slider'&&<>
      <Glow n={n} t={t} value={display} focus={focus} save={write} exact={()=>precise(!fix)}/>
      <div className="fine">
        <button aria-label={'Vähennä '+n.label} disabled={display===min} onClick={()=>nudge(-step)}><Minus size={15}/></button>
        <button onClick={()=>precise(!fix)}>{fix?'Sulje':n.field?.key==='sleep'?'Tarkka aika':'Tarkka arvo'}</button>
        <button aria-label={'Lisää '+n.label} disabled={display===max} onClick={()=>nudge(step)}><Plus size={15}/></button>
        {!multi&&display!=null&&<button aria-label={'Tyhjennä '+n.label} onClick={()=>write()}><X size={15}/></button>}
        {!multi&&extra}
      </div>
    </>}
    {present&&mode==='amount'&&<Amount n={n} t={t} value={display} nudge={nudge}
      bounds={{...bounds,min:min+subtotal,max:f.max+subtotal}}
      toggle={()=>tally&&editing==null?nudge(1):write(display==null?n.amount??1:undefined)}
      save={v=>tally&&editing==null&&items.length?correct(items.length-1,+(v-subtotal).toFixed(8)):write(v)}>
      {!multi&&<><button className="skip" onClick={()=>display==null&&p.skip?p.skip():write(display==null?0:undefined)}>{display==null?'Väliin':'Tyhjennä'}</button>{extra}</>}
    </Amount>}
    {present&&(mode==='number'||mode==='slider'&&fix)&&<div className="line numeric">
      <label>{n.label} <small>{f.unit}</small>
        <ReadingInput key={display??'empty'} n={n} value={display} bounds={bounds} save={write}/></label>{!multi&&mode==='number'&&extra}
    </div>}
    {present&&mode==='choice'&&<div className="pick-answer">
      <div className="line"><SymbolIcon t={t} n={n} size={18}/><strong>{n.label}</strong><small>{n.multi?'Valitse useita':'Valitse yksi'}</small>{!multi&&extra}</div>
      <div className="chips">{n.options?.map(o=><button key={o.id} aria-pressed={!!selectedIds?.includes(o.id)} onClick={()=>choice(o.id)}>{o.label}</button>)}</div>
    </div>}
    {multi&&editing!=null&&<div className="line sample-save"><input aria-label="Havainnon aika" type="time" value={stamp} onChange={e=>time(e.target.value)}/>
      <button className="textbtn" onClick={cancel}>Peruuta</button><button className="primary" disabled={temp==null||!stamp} onClick={finish}>{adding?'Tallenna':'Päivitä'}</button></div>}
    {show&&multi&&<div className="sample-list">
      {items.length>1&&<Spark values={items.map(x=>x.value)} color={color}/>}
      {items.map((o,i)=><div className="line" key={i}>
        <SampleButton n={n} value={o.value} bounds={bounds} stamp={clock(o.at)}
          open={()=>begin(i)} save={v=>correct(i,v)}/>
        <button className="plain" onClick={()=>{update(record(d,n,items.filter((_,j)=>j!==i)));cancel()}} aria-label="Poista havainto"><Trash2 size={15}/></button></div>)}
      <button className="textbtn" onClick={()=>begin(-1)}><Plus size={15}/> Lisää havainto</button>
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
