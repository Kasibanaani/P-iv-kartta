import {Component,createRef,memo,useEffect,useMemo,useRef,useState} from 'react'
import {Check,ChevronRight,ClipboardList,Clock3,History,Pencil,Play,Plus,Square,Trash2} from 'lucide-react'
import {type Data,type Node,active,treeNode,rootOf} from './tree.ts'
import {dateLabel,localKey,offset,range} from './model.ts'
import {type Span,clock,durationText,hhmm,moment} from './entries.ts'
import {type TimePeriod,type TimeSelection,timePeriods,timerWindow,timerTotals,periodLabel,dayTime,durationOf,finishTime,history,linkedForms,removeTime,saveTime,startTime,timed,timeIssue,timeLabel} from './duration.ts'
import {useClock} from './controls.tsx'
import {useScrub} from './use-scrub.tsx'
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

export function Wheel({label,value,max,onChange,valueAt}:{label:string,value:number,max:number,onChange:(v:number)=>void,valueAt?:(i:number)=>number}){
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
  // The selected number accepts a relative drag. The other rows retain native wheel scrolling.
  const {preview,grip}=useScrub({min:0,max,step:1,value,save:choose,handle:el=>el.dataset.on==='true'})
  return <div className="time-wheel" ref={ref} role="spinbutton" tabIndex={0} aria-label={label} {...grip}
    aria-valuemin={valueAt?.(0)??0} aria-valuemax={valueAt?.(max)??max} aria-valuenow={valueAt?.(value)??value}
    onKeyDown={e=>{
      const v=({ArrowUp:value+1,ArrowDown:value-1,PageUp:value+5,PageDown:value-5,Home:0,End:max} as Record<string,number>)[e.key]
      if(v!=null){e.preventDefault();choose(v)}
    }}
    onScroll={e=>{
      const i=Math.round(e.currentTarget.scrollTop/44)
      if(i!==selected.current&&i>=0&&i<=max){selected.current=i;onChange(i)}
    }}>
    {Array.from({length:max+1},(_,i)=>{
      const shown=i+(preview??value)-value
      return <span key={i} aria-hidden="true" data-on={i===value} data-scrub={i===value?'':undefined} onClick={()=>choose(i)}>
        {shown<0||shown>max?'':valueAt?String(valueAt(shown)).replace('.',','):String(shown).padStart(2,'0')}
      </span>
    })}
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
    }}>{ask?'Peru?':<><span className="undo-prefix">Valmis · </span>Peru</>}</button>}
    <HoldButton className="now-toggle" data-live={!!live} aria-label={(live?'Pysäytä ':'Käynnistä ')+n.label}
      hold={edit} onClick={()=>save(live?finishTime(s,n,live):startTime(s,n))}>
      {live?<><Square size={14} fill="currentColor"/>{durationText(Math.max(0,now-live.start))}</>:<><Play size={16} fill="currentColor"/>{!undo&&'Aloita'}</>}
    </HoldButton>
  </div>
}

export function NowPeriod({selection:{days,average},change}:{selection:TimeSelection,change:(v:TimePeriod)=>void}){
  const mode=average?'Päiväkeskiarvo':'Summa'
  return <div className="now-period" role="group" aria-label="Ajankäytön jakso">
    {timePeriods.map(v=>{
      const active=days===v
      const tip=active&&v!==1?mode+'. Vaihda '+(average?'summaan':'päiväkeskiarvoon')+' napauttamalla uudelleen.':undefined
      return <button key={v} aria-pressed={active} title={tip} aria-description={tip} onClick={()=>change(v)}>
        {v===1?'Tänään':v+' päivää'}
        {active&&v!==1&&<span aria-hidden="true">· {average?'ka.':'Σ'}</span>}
      </button>
    })}
    <span className="period-status" role="status">{days===1?'Tänään':days+' päivää. '+mode}. Suurin aika ensin.</span>
  </div>
}

function TimerDetails({s,n,today,edit,close}:{s:Data,n:Node,today:string,edit:(v:TimeEditor)=>void,close:()=>void}){
  const [more,limit]=useState(12)
  const rows=useMemo(()=>history(s,n),[s,n])
  return <Sheet title={n.label} className="timer-details" close={close}>
    <button className="secondary full" onClick={()=>edit({n,date:today,exact:true})}><Plus size={17}/> Lisää aika</button>
    {!!rows.length&&<section className="now-history"><h2><History size={19}/> Aiemmat suoritukset</h2>
      {rows.slice(0,more).map(({item,date},i)=><button key={item.event??i} onClick={()=>edit({n,date,item})}>
        <div><strong>{dateLabel(date,{day:'numeric',month:'numeric',year:'numeric'})}</strong>
          {!item.manual&&<small>{clock(item.start)}–{item.until?dateLabel(localKey(new Date(item.until)))+' ':''}{clock(item.until??item.end!)}</small>}
        </div>
        <b>{timeLabel(durationOf(item))}</b><Pencil size={15}/>
      </button>)}
      {more<rows.length&&<button className="textbtn" onClick={()=>limit(more+24)}>Näytä lisää</button>}
    </section>}
  </Sheet>
}

type ListProps={rows:ReturnType<typeof timerTotals>,label:string,children:React.ReactNode}
type Positions=Map<Element,DOMRect>
// Measure before React moves the keyed rows, including any movement still in progress.
class TimerList extends Component<ListProps>{
  private list=createRef<HTMLElement>()
  private moves:Animation[]=[]
  getSnapshotBeforeUpdate(previous:ListProps){
    const {rows}=this.props
    if(rows.length===previous.rows.length&&rows.every(({n},i)=>previous.rows[i].n.id===n.id))return null
    if(!Element.prototype.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return null
    return new Map(Array.from(this.list.current!.children,el=>[el,el.getBoundingClientRect()] as const))
  }
  componentDidUpdate(_previous:ListProps,_state:unknown,before:Positions|null){
    if(!before)return
    this.moves.forEach(move=>move.cancel())
    const height=window.innerHeight
    // Read all destinations together before starting animations. Desktop grids move on both axes.
    const next=Array.from(this.list.current!.children,el=>({el,rect:el.getBoundingClientRect()}))
    this.moves=[]
    for(const {el,rect} of next){
      const old=before.get(el)
      if(!old||(old.bottom<0||old.top>height)&&(rect.bottom<0||rect.top>height))continue
      // Rows entering from far down the list start at the edge of the viewport.
      const x=old.left-rect.left,y=Math.max(-old.height,Math.min(height,old.top))-rect.top
      if(Math.abs(x)+Math.abs(y)<1)continue
      this.moves.push(el.animate([
        {transform:'translate('+x+'px,'+y+'px)'},
        {transform:'translate(0,0)'}
      ],{duration:260,easing:'cubic-bezier(.22,.72,.26,1)'}))
    }
  }
  render(){
    return <section ref={this.list} className="now-list" aria-label={this.props.label}>{this.props.children}</section>
  }
}

const TimerIcon=memo(SymbolIcon)
const TimerActions=memo(function TimerActions({today,edit,...props}:Base&{
  today:string,edit:(v:TimeEditor)=>void,now:number,live?:Span,recent?:Span
}){
  return <NowButton {...props} edit={()=>edit({n:props.n,date:today,exact:true})}/>
})

export function Now({s,today,selection,save,open,writing}:{writing:(v:boolean)=>void,s:Data,today:string,selection:TimeSelection,save:Change,open:(id:string,n:Node)=>void}){
  const {days,average}=selection
  const [editing,edit]=useState<TimeEditor>()
  const [selected,select]=useState<string>()
  const current=treeNode(s.tree,selected)
  const busy=!!editing||!!current
  useEffect(()=>{writing(busy);return ()=>writing(false)},[busy,writing])
  const date=localKey()
  const period=useMemo(()=>timerWindow(s,date,days),[s,date,days])
  const now=useClock(period.visible.some(row=>!!row.live),1000,period.undoUntil)
  const rows=timerTotals(period,now)
  const linksByTimer=useMemo(()=>{
    const forms=viewList(s.tree)
    const result=new Map<string,typeof forms>()
    for(const {n} of period.visible){
      const ids=linkedForms(s.tree,n)
      const links=ids.length?forms.filter(v=>ids.includes(v.id)):[]
      if(links.length)result.set(n.id,links)
    }
    return result
  },[s.tree,period])
  return <>
    <div className="page-title"><h1>Nyt</h1></div>
    {!rows.length?<section className="card"><h2>Lisää ajanotto</h2><p className="sub">Avaa tavoitteen kynä ja valitse Keston seuranta → Valinnainen tai Pakollinen. Voit liittää mukaan oman lomakkeen.</p></section>:<>
      <p className="now-hint">{days===1?(linksByTimer.size?'Kuvakkeesta avaat lomakkeen, nimestä kirjaukset. Paina ajastinta pitkään lisätäksesi aiemman ajan.':'Nimestä näet kirjaukset. Pitkä painallus ajastimeen lisää aiemman ajan.'):
        average?'Keskiarvo sisältää myös nollapäivät. Näet summan napauttamalla samaa jaksoa.':
        'Näet päiväkeskiarvon napauttamalla valittua jaksoa uudelleen.'}</p>
      <TimerList rows={rows} label={days===1?'Ajankäyttö tänään':'Viimeiset '+days+' päivää, '+(average?'päiväkeskiarvo':'summa')}>
        {rows.map(({n,live,recent,total})=>{
          const links=linksByTimer.get(n.id)??[]
          const form=links[0],many=links.length>1
          const tone=colors[rootOf(s.tree,n)]
          const label=periodLabel(total,selection)
          return <div key={n.id} className="card now-item" data-active={!!live}>
            {form&&<button className="now-form" aria-label={many?'Avaa lomakkeet · '+n.label:'Avaa lomake · '+form.label} title={links.map(v=>v.label).join(', ')} onClick={()=>open(many?'forms':form.id,n)}><ClipboardList size={19}/>{many&&<small>{links.length}</small>}</button>}
            <button className="now-details" aria-haspopup="dialog" aria-label={'Kirjaukset · '+n.label+' · '+label} title={n.label} onClick={()=>select(n.id)}>
              {!form&&<span className="badge" style={{color:tone}}><TimerIcon t={s.tree} n={n} size={18}/></span>}
              <strong>{n.label}</strong>
              <span className="now-total" data-empty={!total}>{label}</span>
            </button>
            <TimerActions s={s} n={n} now={live||recent?now:0} save={save} live={live} recent={recent} today={today} edit={edit}/>
          </div>
        })}
      </TimerList>
    </>}
    {current&&<TimerDetails s={s} n={current} today={today} edit={edit} close={()=>select(undefined)}/>}
    {editing&&<TimeSheet key={editing.item?.start} s={s} {...editing} save={save} close={()=>edit(undefined)}/>}
  </>
}

export function TimeStats({s,date}:{s:Data,date:string}){
  const [days,period]=useState(7)
  const dates=range(date,days)
  const nodes=s.tree.nodes.filter(n=>!n.source&&active(s.tree,n)&&timed(s.tree,n))
  if(!nodes.length)return null
  return <section className="card timing-stats"><div className="line"><h2><Clock3 size={18}/> Ajankäyttö</h2>
    <div className="chips">{timePeriods.map(v=><button key={v} onClick={()=>period(v)} aria-pressed={v===days}>{v} pv</button>)}</div></div>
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
