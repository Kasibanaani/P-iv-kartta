import {useEffect,useRef,useState} from 'react'
import {Check,Play,Square,Timer,Minus,Plus,ChevronDown,Trash2,Pencil,X,ExternalLink} from 'lucide-react'
import {type Data,type Node,type Tree,markKey,rawValue,rootOf,amountText,answer,treeNode,round} from './tree.ts'
import {type Day,clamp,localKey,num,range,avg,format,dateLabel} from './model.ts'
import {limits,setValue} from './insights.ts'
import {type Span,summaries,elapsed,clock,hhmm,durationText,moment,setSpans,status,record,observations,running} from './entries.ts'
import {SymbolIcon} from './history.tsx'
import {colors} from './ui.tsx'
import {Spark} from './chart.tsx'

export function useClock(on=true,delay=1000){
  const [stamp,set]=useState(Date.now)
  useEffect(()=>{
    if(!on)return
    const refresh=()=>set(Date.now())
    refresh()
    const timer=setInterval(refresh,delay)
    window.addEventListener('focus',refresh)
    return ()=>{clearInterval(timer);window.removeEventListener('focus',refresh)}
  },[on,delay])
  return stamp
}
type Props={t:Tree,n:Node,d:Day,date:string,update:(d:Day)=>void,session?:number,preview?:boolean}
export function TimerControl({d,n,date,update,preview}:Props){
  const spans=d.spans?.[n.id]??[],on=spans.some(v=>!v.end),now=useClock(on)
  const [show,list]=useState(false),[editing,edit]=useState<number>()
  const [from,start]=useState(''),[to,end]=useState(''),[error,warn]=useState('')
  const commit=(items:Span[])=>{update(setSpans(d,n,items));edit(undefined);warn('')}
  const begin=(i:number)=>{
    const item=spans[i]
    start(item?hhmm(item.start):'10:00');end(item?.end?hhmm(item.end):'11:00')
    edit(i);list(true);warn('')
  }
  function apply(){
    const a=moment(date,from),b=moment(date,to)
    const span={start:a,end:b}
    if(!from||!to||a>=b||!Number.isFinite(a+b))return warn('Tarkista aloitus ja lopetus saman päivän sisällä.')
    if(spans.some((s,i)=>i!==editing&&a<(s.end??Infinity)&&b>s.start))return warn('Ajanjaksot menevät päällekkäin.')
    commit([...spans.filter((_,i)=>editing!==i),span].sort((a,b)=>a.start-b.start))
  }
  function toggle(){
    const stamp=Date.now()
    if(on)commit(spans.map(s=>s.end?s:{...s,end:Math.max(s.start,stamp)}))
    else if(date===localKey()||preview)commit([...spans,{start:stamp}])
    else begin(-1)
  }
  return <section className={'time-control'+(on?' ticking':'')}>
    <div className="line"><button className="time-main" onClick={()=>list(!show)} aria-expanded={show}><Timer size={19}/>
      <span>{n.label}<small>{on?'Käynnissä · '+clock(spans.find(v=>!v.end)!.start):spans.length?'Kertoja '+spans.length:'Ajanotto'}</small></span><ChevronDown size={15}/></button>
      <button className="clock-btn" aria-label={(on?'Pysäytä ':date===localKey()?'Käynnistä ':'Lisää aika · ')+n.label} onClick={toggle}>
        {durationText(elapsed(d,n.id,now)??0)}{on?<Square size={15} fill="currentColor"/>:<Play size={15} fill="currentColor"/>}</button></div>
    {show&&<div className="span-list">
      {spans.map((s,i)=><div className="line" key={i}><span>{clock(s.start)} – {s.end?clock(s.end):'käynnissä'}</span>
        <button className="plain" aria-label="Korjaa aika" onClick={()=>begin(i)}><Pencil size={15}/></button>
        <button className="plain" aria-label="Poista ajanjakso" onClick={()=>commit(spans.filter((_,j)=>i!==j))}><Trash2 size={15}/></button></div>)}
      {editing!=null?<><div className="line">
        <label className="edit-line">Alkoi<input type="time" value={from} onChange={e=>start(e.target.value)}/></label>
        <label className="edit-line">Päättyi<input type="time" value={to} onChange={e=>end(e.target.value)}/></label></div>
        {error&&<p role="alert">{error}</p>}
        <div className="line"><button className="textbtn" onClick={()=>edit(undefined)}>Peruuta</button><button className="secondary" onClick={apply}>Tallenna aika</button></div></>:
        <button className="textbtn" onClick={()=>begin(-1)}><Plus size={16}/> Lisää ajanjakso</button>}
    </div>}
  </section>
}
export function ActiveTimers({s,open,stop}:{s:Data,open:(date:string,n:Node)=>void,stop:(date:string,d:Day)=>void}){
  const list=running(s),time=useClock(!!list.length)
  return <>{list.map(({id,date,item})=>{
    const d=s.days[date],n=treeNode(s.tree,id)
    if(!n)return null
    return <div key={id+date} className="line live-timer">
      <button onClick={()=>open(date,n)}><Timer size={18}/>{n.label} <ExternalLink size={14}/></button>
      <button onClick={()=>stop(date,setSpans(d,n,d.spans![id].map(span=>span===item?{...span,end:Date.now()}:span)))}>
        {durationText(time-item.start)}<Square size={13} fill="currentColor"/> Pysäytä</button>
    </div>
  })}</>
}
export function sliderBounds(n:Node,value?:number){
  const field=n.field!,min=field.min??0
  const [cap,increment]=field.key==='min'?[240,5]:limits[field.key]??[field.max,field.step??1]
  const step=Math.min(n.stepSize||increment,Math.max(.0001,field.max-min))
  const max=Math.max(min+step,Math.min(field.max,n.sliderMax||cap),value??min)
  return {min,max,step}
}
export function Glow({t,n,value,save,focus}:{t:Tree,n:Node,value?:number,save:(v:number)=>void,focus:()=>void}){
  const [draft,set]=useState<number>()
  const point=useRef<{x:number,y:number,id:number,drag:boolean}|undefined>(undefined)
  const {min,max,step}=sliderBounds(n,value)
  const visible=draft??value
  const val=(x:number,el:HTMLElement)=>{
    const bounds=el.getBoundingClientRect()
    const fraction=clamp((x-bounds.x-9)/Math.max(1,bounds.width-18))
    return +clamp(min+Math.round(fraction*(max-min)/step)*step,min,max).toFixed(4)
  }
  const cancel=()=>{set(undefined);point.current=undefined}
  const text=visible==null?'Ei kirjattu':amountText(n,visible)
  return <div className={'glow'+(visible==null?' blank':'')+(draft!=null?' sliding':'')} tabIndex={0} role="slider" aria-label={n.label}
    aria-valuemin={min} aria-valuemax={max} aria-valuenow={visible??min} aria-valuetext={text}
    style={{'--filled':100*((visible??min)-min)/(max-min)+'%','--tone':colors[rootOf(t,n)]} as React.CSSProperties}
    onKeyDown={e=>{
      const dir=['ArrowLeft','ArrowDown'].includes(e.key)?-1:['ArrowRight','ArrowUp'].includes(e.key)?1:0
      if(dir||['Home','End'].includes(e.key)){
        e.preventDefault();focus()
        save(e.key==='Home'?min:e.key==='End'?max:+clamp((visible??min)+step*dir,min,max).toFixed(4))
      }
    }}
    onPointerDown={e=>{
      if(e.button!==0||point.current)return
      e.currentTarget.setPointerCapture(e.pointerId)
      point.current={x:e.clientX,y:e.clientY,id:e.pointerId,drag:false}
      if(e.pointerType==='mouse'){set(val(e.clientX,e.currentTarget));focus()}
    }}
    onPointerMove={e=>{
      const p=point.current
      if(p?.id!==e.pointerId)return
      if(!p.drag){
        const dx=Math.abs(e.clientX-p.x),dy=Math.abs(e.clientY-p.y)
        if(Math.max(dx,dy)<5)return
        if(dy>dx){cancel();return}
        p.drag=true;focus()
      }
      set(val(e.clientX,e.currentTarget))
    }}
    onPointerUp={e=>{
      if(point.current?.id!==e.pointerId)return
      focus();save(val(e.clientX,e.currentTarget));cancel()
    }}
    onPointerCancel={cancel} onLostPointerCapture={cancel}>
    <i/><SymbolIcon t={t} n={n} size={21}/><strong>{n.label}</strong><b>{text}</b>
  </div>
}
export function ContextStat({s,n,date}:{s:Data,n:Node,date:string}){
  const series=range(date,7).map(k=>rawValue(n,s.days[k])),mean=avg(series.filter((v):v is number=>v!=null))
  return <div className="context-stat"><span><small>{n.label} · 7 pv keskiarvo</small><b>{amountText(n,mean)}</b></span>
    <Spark values={series} color={colors[rootOf(s.tree,n)]}/></div>
}
export function MarkControl({n,d,update,t,extra}:{n:Node,d:Day,t:Tree,update:(d:Day)=>void,extra?:React.ReactNode}){
  const id=markKey(n),state=d.skipped?.[id]?'skip':d.actions?.[id]
  const color=colors[rootOf(t,n)]
  function cycle(){
    update(status(d,n,state==='plan'?'done':state?undefined:n.plan?'plan':'done'))
  }
  return <div className="tap-item" data-state={state} style={{'--tone':color} as React.CSSProperties}>
    <button className="punch" onClick={cycle} aria-pressed={state==='done'?true:state==='plan'?'mixed':false}>
      <span className="tap-icon"><SymbolIcon t={t} n={n} size={21}/></span>
      <strong>{n.label}</strong>
      <small>{state==='done'?<><Check size={14}/>Tehty</>:state==='plan'?'Aion':state==='skip'?n.plan?'Jäi väliin':'Ei':n.plan?'Suunnittele':'Kuittaa'}</small>
    </button>
    <div className="tap-side">{extra}
      {!n.plan&&!state&&<button className="skip-plan" aria-label={'Ei · '+n.label} onClick={()=>update(status(d,n,'skip'))}>Ei</button>}
      {state==='plan'&&<button className="skip-plan" aria-label={'Jäi väliin · '+n.label} onClick={()=>update(status(d,n,'skip'))}>Väliin</button>}
    </div>
  </div>
}
type InputProps=Props&{focus?:()=>void,extra?:React.ReactNode}
export function RecordControl(p:InputProps){
  const {n,d,t,date,session,update,extra,focus=()=>{}}=p
  const [editing,edit]=useState<number|null>(null),[show,list]=useState(false),[temp,stage]=useState<number>(),[selected,pick]=useState<string[]>()
  const [stamp,time]=useState(''),[fix,precise]=useState(false)
  const f=n.field
  if(n.control==='timer')return <TimerControl {...p}/>
  if(!f)return null
  const multi=!!n.repeat,items=multi?observations(d,n,date):[]
  const item=editing==null?undefined:items[editing]
  const value=rawValue(n,d)
  const mode=n.kind==='choice'?'choice':n.control??n.kind
  const tally=mode==='amount'&&n.repeat==='sum'
  const adding=editing===-1
  const display=multi?(editing==null?(tally?value:items.at(-1)?.value):temp):value
  const {min,max,step}=sliderBounds(n,display)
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
  const nudge=(delta:number)=>{
    if(tally&&editing==null){
      if(delta>0)write(n.amount||1)
      else update(record(d,n,items.slice(0,-1)))
    }else write(+clamp((display??min)+delta,min,mode==='slider'?max:f.max).toFixed(4))
  }
  return <section className="value-input" style={{'--tone':color} as React.CSSProperties} onFocus={focus}>
    {multi&&<div className="line multiple-head">
      <button onClick={()=>list(!show)} aria-expanded={show}><strong>{n.label}</strong><ChevronDown size={15}/><small>{items.length} havaintoa · {summaries[n.repeat!]} {value==null?'–':n.repeat==='count'?num(value):amountText(n,value)}</small></button>{extra}
    </div>}
    {multi&&!tally&&editing==null&&<div className="line observation">
      <button className="textbtn" disabled={!items.length} onClick={()=>begin(items.length-1)}>{items.length?<>{amountText(n,items.at(-1)?.value)} · {clock(items.at(-1)!.at)} <Pencil size={14}/></>:'Ei havaintoja'}</button>
      <button className="secondary" onClick={()=>begin(-1)}><Plus size={15}/> Uusi arvio</button>
    </div>}
    {present&&mode==='slider'&&<>
      <Glow n={n} t={t} value={display} focus={focus} save={write}/>
      <div className="fine">
        <button aria-label={'Vähennä '+n.label} disabled={display===min} onClick={()=>nudge(-step)}><Minus size={15}/></button>
        <button onClick={()=>precise(!fix)}>{fix?'Sulje':n.field?.key==='sleep'?'Tarkka aika':'Tarkka arvo'}</button>
        <button aria-label={'Lisää '+n.label} disabled={display===max} onClick={()=>nudge(step)}><Plus size={15}/></button>
        {!multi&&display!=null&&<button aria-label={'Tyhjennä '+n.label} onClick={()=>write()}><X size={15}/></button>}
        {!multi&&extra}
      </div>
    </>}
    {present&&mode==='amount'&&<div className="log-amount" data-on={display!=null}>
      <button className="amount-face" onClick={()=>tally&&editing==null?nudge(1):write(display==null?n.amount??1:undefined)}>
        <strong><SymbolIcon t={t} n={n} size={17}/>{n.label}</strong>
        <small>{display==null?'Vakio · '+amountText(n,n.amount):amountText(n,display)}</small></button>
      <div className="steps"><button disabled={display==null||display<=min} aria-label={'Vähennä '+n.label} onClick={()=>nudge(-1)}><Minus size={16}/></button>
        <b>{display==null?'–':round(display)}</b><button aria-label={'Lisää '+n.label} disabled={display===f.max&&!tally} onClick={()=>nudge(1)}><Plus size={16}/></button></div>
      {!multi&&<><button className="skip" onClick={()=>write(display==null?0:undefined)}>{display==null?'Väliin':'Tyhjennä'}</button>{extra}</>}
    </div>}
    {present&&(mode==='number'||mode==='slider'&&fix)&&<div className="line numeric">
      <label>{n.label} <small>{f.unit}</small>
        <input key={display??'empty'} aria-label={'Lukema · '+n.label} type="number" step="any" min={min} max={f.max} inputMode="decimal" defaultValue={display??''}
          onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}} onBlur={e=>{
            const v=e.currentTarget.valueAsNumber
            if(!e.target.value)write()
            else if(Number.isFinite(v)&&v>=min&&v<=f.max)write(v)
            else e.currentTarget.value=String(display??'')
          }}/></label>{!multi&&mode==='number'&&extra}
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
        <button onClick={()=>begin(i)}><span>{clock(o.at)}</span> {format(o.value,f)} <Pencil size={14}/></button>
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
    return n?rows.map(r=>({n,at:r.at,text:amountText(n,r.value)})):[]
  })
  for(const [id,spans] of Object.entries(d.spans??{})){
    const n=treeNode(s.tree,id)
    if(n)for(const span of spans)items.push({n,at:span.start,text:span.end?durationText(span.end-span.start):'Käynnissä'})
  }
  if(!items.length)return null
  return <section className="card timeline"><h3>{dateLabel(date)} · Aikajana</h3>
    {items.sort((a,b)=>a.at-b.at).map(({n,at,text},i)=><button key={i} className="line" onClick={()=>open(n)}>
      <small>{clock(at)}</small><SymbolIcon n={n} t={s.tree} size={17}/><span>{n.label}</span><b>{text}</b></button>)}</section>
}
