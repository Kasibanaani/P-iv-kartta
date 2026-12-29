import {Calendar} from './calendar.tsx'
import {hasLog,moveReason} from './move-log.ts'
import {ChevronLeft,ChevronDown,CalendarArrowDown,ArrowLeft,ChartSpline,Plus,Check,Info,ChevronRight,ClipboardList,Dumbbell,Pencil,CalendarDays,Tags as TagIcon,LayoutGrid} from 'lucide-react'
import {useEffect,useRef,useState,Fragment} from 'react'
import {type Area,type Day,dateLabel,offset,rest} from './model.ts'
import {Sheet} from './ui.tsx'
import {isBlank,type Data,type Tree,type Node,treeNode,children,markKey,lineage,active,buttonLike,evaluate,amountText,round} from './tree.ts'
import {HistoryView} from './history.tsx'
import {type ViewRow,canMark,viewList,tagsFor,resolve,viewsFor} from './views.ts'
import {ViewEditor,ViewIcon,ScheduleEdit} from './view-editor.tsx'
import {TimerControl,RecordControl,MarkControl,ContextStat,useClock} from './controls.tsx'
import {status,hhmm} from './entries.ts'
import {ringIds} from './rings.ts'
import {headline,makeReader,meterText} from './meters.ts'

export function Shortcuts({s,date,open}:{s:Data,date:string,open:(id:string)=>void}){
  const time=useClock(true,30000)
  const choices=viewsFor({store:s,date,time:hhmm(time)})
  if(!choices.length)return null
  return <div className="today-views">
    {choices.map(v=><button key={v.id} onClick={()=>open(v.id)}><ViewIcon name={v.icon}/>{v.label}<ChevronRight size={14}/></button>)}
  </div>
}
type Props={today:string,setDate:(v:string)=>void,transfer:(n:Node,to:string)=>void,date:string,store:Data,update:(d:Day)=>void,edit:(a:Area)=>void,
  pick:()=>void,close:()=>void,failed:boolean,initial:string,focus?:string,configure:(t:Tree)=>void}
export function Daily({date,today,setDate,transfer,store,update,edit,pick,close,failed,initial,focus,configure}:Props){
  const day=store.days[date]??{},t=store.tree
  const [tab,setTab]=useState(initial)
  const [trail,move]=useState<string[]>(focus?[focus]:[])
  const [calendar,pickDate]=useState(false)
  const [destination,setDestination]=useState<string>()
  const [detail,details]=useState<Node>()
  const [editing,build]=useState<'new'|'edit'|'calendar'>()
  const [current,focusOn]=useState<string>()
  const [help,hint]=useState(false)
  const [reveal,show]=useState(false)
  const time=useClock(true,30000)
  const here=treeNode(t,trail.at(-1)),views=viewList(t)
  const v=views.find(view=>view.id===tab)
  const top=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    top.current?.closest('.sheet-body')?.scrollTo(0,0)
    top.current?.querySelector('.view-tabs [aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})
    focusOn(undefined);show(false)
  },[tab,here?.id,editing,date])
  const go=(n:Node)=>{details(undefined);move([...trail,n.id])}
  const switchTab=(id:string)=>{move([]);setTab(id);build(undefined)}
  const chart=(n:Node)=><button className="inspect" aria-label={'Kehitys · '+n.label} onClick={()=>details(n)}><ChartSpline size={17}/></button>
  const ctx={store,date,time:hhmm(time)}
  const rows:ViewRow[]=here?[here,...children(t,here.id)].map(n=>({n})):v?resolve(reveal?{...v,hideDone:false}:v,ctx,views):
    t.nodes.filter(n=>active(t,n)&&!n.source&&!isBlank(n)).sort((a,b)=>lineage(t,a).map(n=>n.label).join('/').localeCompare(lineage(t,b).map(n=>n.label).join('/'),'fi')).map(n=>({n}))
  const pending=rows.flatMap(row=>row.n&&day.actions?.[markKey(row.n)]==='plan'?[row.n]:[])
  const sessionNode=here?(here.timer||views.some(o=>o.session===here.id)?here:undefined):treeNode(t,v?.session)
  const session=sessionNode&&day.spans?.[sessionNode.id]?.find(s=>!s.end)?.start
  const selected=treeNode(t,current)??rows.find(row=>!!row.n?.field&&!row.n.calc)?.n
  const props={date,t,d:day,update,session}
  if(editing)return <div ref={top}>
    {editing==='calendar'?<ScheduleEdit date={date} t={t} d={day} change={configure} update={update} close={()=>build(undefined)}/>:
      <ViewEditor s={store} date={date} original={editing==='edit'?v:undefined} close={()=>build(undefined)} save={(tree,id)=>{configure(tree);switchTab(id)}}/>}
  </div>
  const read=makeReader(store)
  const power=tab==='am'&&!here&&ringIds(store.tree).includes('power')?read('power',date):undefined
  return <div ref={top} className="daily log">
    <div className="log-date">
      <button className="plain" aria-label="Edellinen kirjauspäivä" onClick={()=>setDate(offset(date,-1))}><ChevronLeft size={18}/></button>
      <button className="log-date-main" aria-label="Vaihda kirjauspäivää" onClick={()=>pickDate(true)}>
        <CalendarDays size={18}/><span>{date===today?'Tänään':date===offset(today,-1)?'Eilen':dateLabel(date,{weekday:'long'})}</span>
        <span>{dateLabel(date,{day:'numeric',month:'numeric',year:'numeric'})}</span><ChevronDown size={15}/>
      </button>
      <button className="plain" aria-label="Seuraava kirjauspäivä" disabled={date>=today} onClick={()=>setDate(offset(date,1))}><ChevronRight size={18}/></button>
    </div>
    {calendar&&<Sheet title="Kirjauspäivä" close={()=>pickDate(false)}><Calendar date={date} store={store} today={today} pick={d=>{setDate(d);pickDate(false)}}/></Sheet>}
    <div className="view-tabs">
      {views.map(o=><button key={o.id} aria-pressed={!here&&v===o} onClick={()=>switchTab(o.id)}><ViewIcon name={o.icon}/>{o.label}</button>)}
      <button aria-pressed={!here&&!v} onClick={()=>switchTab('all')}><LayoutGrid size={16}/>Kaikki</button>
    </div>
    <div className="line daily-tools">
      <button className="textbtn" aria-label="Päivän ominaisuudet" onClick={()=>build('calendar')}><TagIcon size={15}/>{tagsFor(t,date,day).join(' · ')||'Päivän ominaisuudet'}</button>
      <button className="plain" aria-label="Ohje kirjaamiseen" aria-expanded={help} onClick={()=>hint(!help)}><Info size={17}/></button>
      {v&&!here&&<button className="plain" aria-label={'Muokkaa näkymää · '+v.label} onClick={()=>build('edit')}><Pencil size={17}/></button>}
      <button className="secondary new-view" aria-label="Uusi kirjausnäkymä" onClick={()=>build('new')}><Plus size={15}/>Näkymä</button>
    </div>
    {help&&<div className="quick-guide">
      <strong>Kirjaa tähän päivään tai vaihda päivää ylhäältä.</strong>
      <p>Napauta suunnitelmaa kerran aamulla ja uudelleen, kun se toteutuu. Kolmas napautus tyhjentää valinnan. Ilta kokoaa päivän aikomukset.</p>
      <p>Vedä sormea väripalkin päällä. Tarkan lukeman voi myös kirjoittaa. Sama arvo näkyy kaikissa näkymissä.</p>
      <p>Kynä muokkaa tämän näkymän sisältöä ja ehdotuksia. Lisää oma näkymä vieressä olevasta plussasta. Säädä yksittäistä mittaria Tavoitteet-välilehdellä.</p>
      <button className="textbtn" onClick={()=>hint(false)}>Selvä</button>
    </div>}
    {here&&<button className="log-path" onClick={()=>move(trail.slice(0,-1))}><ArrowLeft size={18}/>{lineage(t,here).map(n=>n.label).join(' › ')}</button>}
    {v?.hideDone&&!here&&<button className="textbtn" onClick={()=>show(!reveal)}>{reveal?'Piilota täytetyt':'Näytä myös täytetyt'}</button>}
    {sessionNode&&<TimerControl {...props} n={sessionNode}/>}
    {v?.stats&&!here&&selected&&<ContextStat s={store} n={selected} date={date}/>}
    <div key={date+tab+here?.id} className="log-buttons">
      {rows.map(({title,n,onlyCheck},i)=>{
        if(!n)return <h4 key={i}>{title}</h4>
        const kids=children(t,n.id)
        const extra=<>{chart(n)}{kids.length>0&&here?.id!==n.id&&<button className="inside" onClick={()=>go(n)} aria-label={'Avaa '+n.label}><ChevronRight size={18}/></button>}</>
        const mark=canMark(n)
        const measure=n.calc||!mark&&buttonLike(n)
        const result=measure?evaluate(store,n,date):undefined
        const hasTimer=n.timer||n.control==='timer'
        return <Fragment key={n.id}>
          {mark&&<MarkControl {...props} n={n} extra={extra}/>}
          {!onlyCheck&&<>
            {hasTimer&&sessionNode?.id!==n.id&&<TimerControl n={n} {...props}/>}
            {measure&&(!mark||here)&&<div className="line output-row"><strong>{n.label}</strong><b>{n.calc?amountText(n,read.sample('value:'+n.id,date)):round(result?.score)+' p'}</b>{extra}</div>}
            {n.field&&!n.calc&&n.control!=='timer'&&(n.field.area==='sport'&&day.sport?.type===rest&&['min','rpe'].includes(n.field.key)?<button className="listrow" onClick={()=>edit('sport')}>{n.label} · Lepopäivä<ChevronRight size={17}/></button>:
              <RecordControl {...props} n={n} focus={()=>focusOn(n.id)} extra={mark?null:extra}/>)}
          </>}
        </Fragment>
      })}
    </div>
    {!rows.some(r=>r.n)&&<p className="empty-log">Ei kysymyksiä juuri nyt. Voit avata toisen näkymän tai valita kaikki mittarit.</p>}
    {!!pending.length&&!here&&<button className="secondary full" onClick={()=>{
      update(pending.reduce((value,n)=>status(value,n,'done'),day))
    }}><Check size={17}/>Toteutui suunnitellusti · {pending.length}</button>}
    {(here?.id==='gym'||!here&&v?.session==='gym')&&!t.general&&<button className="listrow training-link" onClick={()=>edit('sport')}><Dumbbell size={18}/>Treenin kesto, teho ja liikkeet <ChevronRight className="push" size={18}/></button>}
    {power&&<div className="power"><div className="line"><b>{power.meter.label}</b><strong>{meterText(power.meter,power.value)}</strong></div><p>{headline(store,date,read)[1]}</p></div>}
    {tab!=='am'&&!t.general&&<button className="listrow" onClick={pick}><ClipboardList size={18}/>Tarkat kirjaukset<ChevronRight className="push" size={18}/></button>}
    <div className="quick-bottom line">
      {failed?<span role="alert">Tallennus ei onnistunut</span>:<small><Check size={15}/>Automaattitallennus</small>}
      <button className="primary" onClick={close}>Valmis</button>
    </div>
    {detail&&<Sheet title={detail.label} close={()=>{details(undefined);setDestination(undefined)}} back={destination?()=>setDestination(undefined):undefined}>
      {destination?<div className="move-entry">
        <p className="sub">Siirrä tämän mittarin kirjaus päivältä {dateLabel(date)}. Päivän muut kirjaukset säilyvät ennallaan.</p>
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
