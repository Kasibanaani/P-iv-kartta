import {useEffect,useMemo,useRef,useState} from 'react'
import {Check,ChevronRight,Clock3,History,Pencil,Play,Plus,Square,Trash2} from 'lucide-react'
import {type Data,type Node,active,isBlank,treeNode,rootOf} from './tree.ts'
import {dateLabel,localKey,offset,range} from './model.ts'
import {type Span,clock,durationText,hhmm,moment,running} from './entries.ts'
import {dayTime,durationOf,finishTime,history,linkedForm,removeTime,saveTime,startTime,timed,timeIssue,timeLabel} from './duration.ts'
import {useClock} from './controls.tsx'
import {Sheet,colors} from './ui.tsx'
import {SymbolIcon} from './history.tsx'
import {viewList} from './views.ts'

export type Change=(s:Data)=>void
type Base={s:Data,n:Node,save:Change}
export type TimeEditor={n:Node,date:string,item?:Span,exact?:boolean}

export function HoldButton({hold,onClick,...props}:React.ButtonHTMLAttributes<HTMLButtonElement>&{hold?:()=>void}){
  const timer=useRef<number>(undefined),held=useRef(false),origin=useRef([0,0])
  const clear=()=>window.clearTimeout(timer.current)
  useEffect(()=>clear,[])
  return <button {...props} data-hold={hold?'true':undefined}
    onPointerDown={e=>{
      if(!hold||e.button!==0)return
      clear();held.current=false;origin.current=[e.clientX,e.clientY]
      timer.current=window.setTimeout(()=>{held.current=true;hold()},550)
    }}
    onPointerMove={e=>{if(Math.hypot(e.clientX-origin.current[0],e.clientY-origin.current[1])>10)clear()}}
    onPointerUp={clear} onPointerCancel={clear} onPointerLeave={clear}
    onContextMenu={e=>{if(hold){e.preventDefault();clear();if(!held.current){held.current=true;hold()}}}}
    onClick={e=>{if(!held.current||!e.detail)onClick?.(e);held.current=false}}/>
}

function Wheel({label,value,max,onChange}:{label:string,value:number,max:number,onChange:(v:number)=>void}){
  const ref=useRef<HTMLDivElement>(null)
  const selected=useRef(-1)
  // The dialog is visible only after its parent layout effect has run.
  useEffect(()=>{
    if(selected.current!==value){
      selected.current=value
      ref.current!.scrollTop=value*44
    }
  },[value])
  const choose=(i:number)=>onChange(Math.max(0,Math.min(max,i)))
  return <div className="time-wheel" ref={ref} role="spinbutton" tabIndex={0} aria-label={label}
    aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}
    onKeyDown={e=>{
      const v=({ArrowUp:value+1,ArrowDown:value-1,PageUp:value+5,PageDown:value-5,Home:0,End:max} as Record<string,number>)[e.key]
      if(v!=null){e.preventDefault();choose(v)}
    }}
    onScroll={e=>{
      const i=Math.round(e.currentTarget.scrollTop/44)
      if(i!==selected.current&&i>=0&&i<=max){selected.current=i;onChange(i)}
    }}>
    {Array.from({length:max+1},(_,i)=><span key={i} aria-hidden="true" data-on={i===value} onClick={()=>choose(i)}>{String(i).padStart(2,'0')}</span>)}
  </div>
}
export function TimeSheet({s,n,date,item,exact=false,fixedDate,save,close}:Base&TimeEditor&{fixedDate?:boolean,close:()=>void}){
  const [byClock,mode]=useState(exact||!!item&&!item.manual)
  const today=localKey()
  const [fromDay,fromDate]=useState(!fixedDate&&!item&&new Date().getHours()===0?offset(date,-1):date)
  const [manualDate,pickManual]=useState(date)
  const finish=item?.until??item?.end??Date.now()
  const [toDay,toDate]=useState(item&&!item.manual?localKey(new Date(finish)):date)
  const [from,start]=useState(item&&!item.manual?hhmm(item.start):hhmm(finish-3600000))
  const [to,end]=useState(hhmm(finish))
  const [del,ask]=useState(false)
  const entries=useMemo(()=>history(s,n),[s,n])
  const durations=entries.slice(0,12).map(v=>Math.max(1,Math.round(durationOf(v.item)/60000)))
  const typical=durations.slice().sort((a,b)=>a-b)[Math.floor(durations.length/2)]??30
  const [minutes,set]=useState(Math.max(1,Math.min(1440,item?Math.round(durationOf(item)/60000):typical)))
  const h=Math.floor(minutes/60),m=minutes%60
  const [another,add]=useState(false)
  const keepClock=!!item&&!item.manual&&!another
  const a=keepClock&&fromDay===date&&hhmm(item.start)===from?item.start:moment(fromDay,from)
  const b=keepClock&&toDay===localKey(new Date(finish))&&hhmm(finish)===to?finish:moment(toDay,to)
  const error=byClock?(!fromDay||!toDay||!from||!to?'Valitse päivät ja kellonajat.':timeIssue(s,n,a,b,another?undefined:item)):
    minutes<1||minutes>1440?'Valitse kesto 1 minuutista 24 tuntiin.':undefined
  const other=entries.filter(row=>row.date===(byClock?fromDay:manualDate)&&row.item!==item)
  function apply(){
    if(error)return
    const next=saveTime(s,n,byClock?{start:a,end:b}:{date:manualDate,minutes},another?undefined:item)
    if(next!==s){save(next);close()}
  }
  return <Sheet title={n.label} className="duration-sheet" close={close}>
    <div className="time-mode line"><strong>{dateLabel(byClock&&fromDay?fromDay:manualDate,{day:'numeric',month:'numeric',year:'numeric'})}</strong>
      <div className="chips"><button aria-pressed={!byClock} onClick={()=>mode(false)}>Kesto</button>
        <button aria-pressed={byClock} onClick={()=>mode(true)}>Kellonajat</button></div>
    </div>
    {byClock?<div className="clock-edit">
      <label className="edit-line">Alkoi<input aria-label="Alkamispäivä" disabled={fixedDate} type="date" max={today} value={fromDay} onChange={e=>{
        if(fromDay===toDay)toDate(e.target.value)
        fromDate(e.target.value)
        if(e.target.value&&e.target.value<=today)pickManual(e.target.value)
      }}/></label>
      <label className="edit-line">Klo<input type="time" aria-label="Alkoi" value={from} onChange={e=>start(e.target.value)}/></label>
      <label className="edit-line">Päättyi<input aria-label="Päättymispäivä" type="date" min={fromDay} max={today} value={toDay} onChange={e=>toDate(e.target.value)}/></label>
      <label className="edit-line">Klo<input type="time" aria-label="Päättyi" value={to} onChange={e=>end(e.target.value)}/></label>
    </div>:<>
      <div className="wheels">
        <Wheel value={h} max={24} label="Tuntia" onChange={v=>set(v*60+(v===24?0:m))}/><b>h</b>
        <Wheel value={m} max={h===24?0:59} label="Minuuttia" onChange={v=>set(h*60+v)}/><b>min</b>
      </div>
      <div className="chips presets">{[15,30,60,90].map(v=><button key={v} onClick={()=>set(v)} aria-pressed={minutes===v}>{timeLabel(v*60000)}</button>)}</div>
    </>}
    {error?<p role="alert">{error}</p>:byClock&&<p className="time-preview">{timeLabel(b-a)}</p>}
    {item&&!another&&<div className="line edit-session">
      <button className="textbtn" onClick={()=>{add(true);ask(false);mode(false);set(Math.min(1440,typical))}}><Plus size={16}/> Lisää kerta</button>
      <button className="remove-time" onClick={()=>del?(save(removeTime(s,n,item)),close()):ask(true)}>
        <Trash2 size={16}/> {del?'Vahvista poisto':'Poista kerta'}</button>
    </div>}
    {another&&<small>Uusi kerta · edellinen säilyy</small>}
    {!!other.length&&<small>Samana päivänä myös {other.map(o=>timeLabel(durationOf(o.item))).join(', ')}</small>}
    <div className="line time-confirm"><button className="textbtn" onClick={close}>Peruuta</button>
      <button className="primary" disabled={!!error} onClick={apply}><Check size={17}/> {another?'Lisää':'OK'}</button></div>
  </Sheet>
}

export function NowButton({s,n,save,edit,now,live,recent}:Base&{edit:()=>void,now:number,live?:Span,recent?:Span}){
  const [ask,confirm]=useState(false)
  const button=useRef<HTMLButtonElement>(null)
  const undo=recent?.savedAt!=null&&now-recent.savedAt<60000&&!live
  useEffect(()=>{
    if(!ask||!undo){confirm(false);return}
    const cancel=(e:Event)=>{if(!button.current?.contains(e.target as Element))confirm(false)}
    const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')confirm(false)}
    document.addEventListener('pointerdown',cancel,true);document.addEventListener('focusin',cancel);document.addEventListener('keydown',esc)
    return ()=>{document.removeEventListener('pointerdown',cancel,true);document.removeEventListener('focusin',cancel);document.removeEventListener('keydown',esc)}
  },[ask,undo])
  return <div className="now-buttons">
    {undo&&<button ref={button} className="undo-time" data-confirm={ask} aria-label={(ask?'Vahvista peruminen · ':'Peru suoritus · ')+n.label} onClick={()=>{
      if(Date.now()-recent.savedAt!>=60000)return
      if(ask)save(removeTime(s,n,recent))
      confirm(!ask)
    }}>{ask?'Peru?':'Valmis · Peru'}</button>}
    <HoldButton className="now-toggle" data-live={!!live} aria-label={(live?'Pysäytä ':'Käynnistä ')+n.label}
      hold={edit} onClick={()=>save(live?finishTime(s,n,live):startTime(s,n))}>
      {live?<><Square size={14} fill="currentColor"/>{durationText(Math.max(0,now-live.start))}</>:<><Play size={16} fill="currentColor"/>{!undo&&'Aloita'}</>}
    </HoldButton>
  </div>
}

export function Now({s,today,save,open,goals,writing}:{writing:(v:boolean)=>void,s:Data,today:string,save:Change,open:(id:string,n:Node)=>void,goals:()=>void}){
  const [editing,edit]=useState<TimeEditor>()
  useEffect(()=>{writing(!!editing);return ()=>writing(false)},[editing,writing])
  const [more,limit]=useState(12)
  const {activeItems,nodes,rows,latest}=useMemo(()=>{
    const activeItems=running(s)
    const nodes=s.tree.nodes.filter(n=>!n.source&&!isBlank(n)&&active(s.tree,n)&&timed(s.tree,n)||activeItems.some(v=>v.id===n.id))
    const rows=nodes.flatMap(n=>history(s,n).map(row=>({...row,n}))).sort((a,b)=>b.date.localeCompare(a.date)||b.item.start-a.item.start)
    const latest=new Map<string,Span>()
    for(const {n,item} of rows)if((item.savedAt??0)>(latest.get(n.id)?.savedAt??0))latest.set(n.id,item)
    return {activeItems,nodes,rows,latest}
  },[s])
  const lastSave=Math.max(0,...Array.from(latest.values(),item=>item.savedAt??0))
  const now=useClock(activeItems.length>0,1000,lastSave+60000)
  const forms=viewList(s.tree)
  return <>
    <div className="page-title"><h1>Nyt</h1><button className="secondary" onClick={goals}>Tavoitteet<ChevronRight size={16}/></button></div>
    {!nodes.length?<section className="card"><h2>Lisää ajanotto</h2><p className="sub">Avaa tavoitteen kynä ja valitse Keston seuranta → Valinnainen tai Pakollinen. Voit liittää mukaan oman lomakkeen.</p></section>:<>
      <p className="now-hint">Aloita ja lopeta napauttamalla. Pitkä painallus lisää aiemman kerran.</p>
      <section className="now-list">
        {nodes.map(n=>{
          const live=activeItems.find(v=>v.id===n.id)?.item
          const recent=latest.get(n.id)
          const form=forms.find(f=>f.id===linkedForm(s.tree,n))
          const total=dayTime(s.days[today],n).total
          const manual=()=>edit({n,date:today,exact:true})
          return <div key={n.id} className="card now-item" data-active={!!live}>
            <div className="now-head"><span className="badge" style={{color:colors[rootOf(s.tree,n)]}}><SymbolIcon t={s.tree} n={n}/></span>
              <strong>{n.label}</strong><NowButton s={s} n={n} now={now} save={save} live={live} recent={recent} edit={manual}/></div>
            <div className="now-sub">
              {live&&form?<button className="textbtn" onClick={()=>open(form.id,n)}>{form.label}<ChevronRight size={15}/></button>:
                <small>{live?'Alkoi '+clock(live.start):total!=null?'Tänään '+timeLabel(total):form?.label||'Ei aikaa tänään'}</small>}
              <button className="textbtn" aria-label={'Lisää aika · '+n.label} onClick={manual}><Plus size={15}/> Lisää aika</button>
            </div>
          </div>
        })}
      </section>
      {!!rows.length&&<section className="card now-history"><h2><History size={19}/> Aiemmat suoritukset</h2>
        {rows.slice(0,more).map(({n,item,date},i)=><button key={item.event??i} onClick={()=>edit({n,date,item})}>
          <div><strong>{n.label}</strong><small>{dateLabel(date)}{!item.manual&&' · '+clock(item.start)+'–'+(item.until?dateLabel(localKey(new Date(item.until)))+' ':'')+clock(item.until??item.end!)}</small></div>
          <b>{timeLabel(durationOf(item))}</b><Pencil size={15}/>
        </button>)}
        {more<rows.length&&<button className="textbtn" onClick={()=>limit(more+24)}>Näytä lisää</button>}
      </section>}
    </>}
    {editing&&<TimeSheet key={editing.item?.start} s={s} {...editing} save={save} close={()=>edit(undefined)}/>}
  </>
}

export function TimeStats({s,date}:{s:Data,date:string}){
  const [days,period]=useState(7)
  const dates=range(date,days)
  const nodes=s.tree.nodes.filter(n=>!n.source&&active(s.tree,n)&&timed(s.tree,n))
  if(!nodes.length)return null
  return <section className="card timing-stats"><div className="line"><h2><Clock3 size={18}/> Ajankäyttö</h2>
    <div className="chips">{[1,7,30].map(v=><button key={v} onClick={()=>period(v)} aria-pressed={v===days}>{v} pv</button>)}</div></div>
    {nodes.map(n=>{
      const parts=dates.map(k=>dayTime(s.days[k],n))
      const total=parts.reduce((sum,o)=>sum+(o.total??0),0),count=parts.reduce((sum,o)=>sum+o.count,0)
      const measured=parts.reduce((sum,o)=>sum+o.measured,0)
      const avg=parts.reduce((sum,o)=>sum+(o.average??0)*o.measured,0)/measured
      return <div className="time-stat" key={n.id}><div className="line"><strong>{n.label}</strong><b>{total?timeLabel(total):'–'}</b></div>
        <small>{count} {count===1?'suoritus':'suoritusta'} · kesto {measured}/{count}{measured>0?' · ka. '+timeLabel(avg):''}</small></div>
    })}
    <small>Keskiarvoon lasketaan vain tiedossa olevat kestot. Yön yli jatkuva kerta kuuluu aloituspäivälle, minuutit kullekin päivälle.</small>
  </section>
}
