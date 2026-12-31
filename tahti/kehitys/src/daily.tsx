import {Calendar} from './calendar.tsx'
import {hasLog,moveReason} from './move-log.ts'
import {ChevronLeft,Flag,Timer,CalendarArrowDown,ArrowLeft,ChartSpline,Plus,Check,Info,ChevronRight,ClipboardList,Dumbbell,Pencil,CalendarDays,Tags as TagIcon,LayoutGrid} from 'lucide-react'
import {useLayoutEffect,useRef,useState,Fragment} from 'react'
import {type Area,type Day,dateLabel,offset,rest} from './model.ts'
import {Sheet,colors} from './ui.tsx'
import {type Data,type Tree,type Node,treeNode,children,markKey,lineage,active,buttonLike,evaluate,amountText,round,rootOf} from './tree.ts'
import {HistoryView} from './history.tsx'
import {type ViewRow,rankedForms,recordable,planned,canMark,viewList,tagsFor,resolve} from './views.ts'
import {ViewEditor,ViewIcon,ScheduleEdit} from './view-editor.tsx'
import {ContextStat,useClock} from './controls.tsx'
import {LogRow} from './log-row.tsx'
import {NowButton,TimeSheet,type TimeEditor,type Change} from './duration-ui.tsx'
import {timed,required,linkedForms,history} from './duration.ts'
import {status,hhmm,running} from './entries.ts'
import {ringIds} from './rings.ts'
import {headline,makeReader,meterText} from './meters.ts'

export function QuickMenu({store,open}:{store:Data,open:(tab:string,id?:string,timer?:string)=>void}){
  const t=store.tree
  return <div className="quick-menu">
    {running(store).map(({id})=>{
      const n=treeNode(t,id)
      if(!n)return null
      const ids=linkedForms(t,n),links=viewList(t).filter(v=>ids.includes(v.id))
      const form=links[0]
      return <button key={id} onClick={()=>open(links.length>1?'forms':form?.id??'all',form?undefined:n.id,n.id)}><Timer size={19}/>Nyt: {n.label}<ChevronRight size={16}/></button>
    })}
    <button onClick={()=>open('all')}><LayoutGrid size={18}/>Kaikki kirjattavat<ChevronRight size={16}/></button>
    <button onClick={()=>open('plans')}><Flag size={18}/>Suunnitellut tänään<ChevronRight size={16}/></button>
    <button onClick={()=>open('forms')}><ClipboardList size={18}/>Lomakkeet<ChevronRight size={16}/></button>
  </div>
}

export function SessionLine({s,n,save,edit,heading}:{heading?:React.ReactNode,s:Data,n:Node,save:Change,edit:()=>void}){
  const live=running(s).find(item=>item.id===n.id)?.item
  const recent=history(s,n).filter(row=>row.item.savedAt&&Date.now()-row.item.savedAt<60000).sort((a,b)=>b.item.savedAt!-a.item.savedAt!)[0]?.item
  const now=useClock(!!live,1000,(recent?.savedAt??0)+60000)
  return <div className="session-line line">{heading??<strong>{live?'Käynnissä':'Ajanotto'} · {n.label}</strong>}<NowButton {...{s,n,save,edit,live,now,recent}}/></div>
}
type Props={activity?:string,save:Change,today:string,setDate:(v:string)=>void,transfer:(n:Node,to:string)=>void,date:string,store:Data,update:(d:Day)=>void,edit:(a:Area)=>void,
  pick:()=>void,close:()=>void,failed:boolean,initial:string,focus?:string,configure:(t:Tree)=>void}
export function Daily({activity,save,date,today,setDate,transfer,store,update,edit,pick,close,failed,initial,focus,configure}:Props){
  const day=store.days[date]??{},t=store.tree
  const [tab,setTab]=useState(initial)
  const [filtered,filterForms]=useState(!!activity)
  const sourceTimer=filtered?treeNode(t,activity):undefined
  const filterIds=sourceTimer&&linkedForms(t,sourceTimer)
  const timer=filterIds?.length?sourceTimer:undefined
  const [trail,move]=useState<string[]>(focus?[focus]:[])
  const [period,choosePeriod]=useState(1)
  const [calendar,pickDate]=useState(false)
  const [destination,setDestination]=useState<string>()
  const [detail,details]=useState<Node>()
  const [editing,build]=useState<'new'|'edit'|'calendar'>()
  const [current,focusOn]=useState<string>()
  const [query,filter]=useState('')
  const [timing,editTime]=useState<TimeEditor>()
  const [reveal,show]=useState(false)
  const time=useClock(true,30000)
  const here=treeNode(t,trail.at(-1)),views=viewList(t)
  const v=views.find(view=>view.id===tab)
  const top=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    top.current?.scrollTo(0,0)
    focusOn(undefined);show(false)
  },[tab,here?.id,editing])
  const go=(n:Node)=>{details(undefined);move([...trail,n.id])}
  const switchTab=(id:string)=>{choosePeriod(1);filter('');move([]);setTab(id);build(undefined)}
  const chart=(n:Node)=><button className="inspect" aria-label={'Kehitys · '+n.label} onClick={()=>details(n)}><ChartSpline size={17}/></button>
  const ctx={store,date,time:hhmm(time)}
  const forms=!here&&tab==='forms'
  const all=!here&&!v&&tab!=='plans'&&!forms
  const future=date>today
  const list=()=>t.nodes.filter(n=>active(t,n)&&recordable(n))
  const rows:ViewRow[]=here?[here,...children(t,here.id)].map(n=>({n})):v?resolve(reveal?{...v,hideDone:false}:v,ctx,views):forms?[]:
    list().filter(n=>(!future||n.plan||planned(day,markKey(n)))&&(tab==='plans'?planned(day,markKey(n)):n.label.toLocaleLowerCase('fi').includes(query.trim().toLocaleLowerCase('fi')))).map(n=>({n}))
  const showPeriod=!future&&rows.some(r=>(r.n?.control==='rows'||r.n?.repeat)&&!r.onlyCheck)
  const pending=rows.flatMap(({n})=>n&&canMark(n)&&!n.field&&!required(n)&&day.actions?.[markKey(n)]==='plan'?[n]:[])
  const linked=date===today?(here?timed(t,here)?[here]:[]:v?t.nodes.filter(n=>active(t,n)&&timed(t,n)&&linkedForms(t,n).includes(v.id)):[]):[]
  const sessions=timer&&v&&!here&&filterIds?.includes(v.id)?linked.filter(n=>n.id===timer.id):linked
  const session=sessions.length?running(store).find(o=>sessions.some(n=>n.id===o.id))?.item.start:undefined
  const selected=treeNode(t,current)??rows.find(row=>!!row.n?.field&&!row.n.calc)?.n
  if(editing)return <div className="log-scroll" ref={top}>
    {editing==='calendar'?<ScheduleEdit date={date} t={t} d={day} change={configure} update={update} close={()=>build(undefined)}/>:
      <ViewEditor s={store} date={date} original={editing==='edit'?v:undefined} close={()=>build(undefined)} save={(tree,id)=>{configure(tree);switchTab(id)}}/>}
  </div>
  const read=makeReader(store)
  const power=tab==='am'&&!here&&ringIds(store.tree).includes('power')?read('power',date):undefined
  const title=here?.label??v?.label??(forms?'Lomakkeet':all?'Kaikki kirjattavat':'Suunnitellut')
  const back=here&&(trail.length>1||!focus)?()=>move(trail.slice(0,-1)):v&&initial==='forms'?()=>switchTab('forms'):close
  return <div className="daily log">
    <div className="log-scroll" ref={top}>
    <div className="line log-heading">
      <h3>{title}</h3>
      {!here&&v&&<><button className="plain" aria-label={'Muokkaa lomaketta · '+v.label} onClick={()=>build('edit')}><Pencil size={17}/></button>
        {initial!=='forms'&&<button className="textbtn" onClick={()=>switchTab('forms')}><ClipboardList size={15}/>Lomakkeet</button>}</>}
      {forms&&!timer&&<button className="secondary" onClick={()=>build('new')}><Plus size={16}/> Uusi lomake</button>}
      {!here&&<button className="plain" aria-label="Päivän ominaisuudet" title={tagsFor(t,date,day).join(' · ')} onClick={()=>build('calendar')}><TagIcon size={17}/></button>}
    </div>
    {all&&<input className="log-search" type="search" aria-label="Hae kirjattavaa" placeholder="Hae kirjattavaa" value={query} onChange={e=>filter(e.target.value)}/>}
    {future&&<p className="sub">Tulevalle päivälle voit merkitä aikomuksia.</p>}
    {forms?<div className="form-list">
      {timer&&<div className="line filter-forms"><Timer size={16}/><strong>{timer.label}</strong><button className="textbtn" onClick={()=>filterForms(false)}>Kaikki lomakkeet</button></div>}
      {rankedForms(ctx).filter(({view})=>!timer||filterIds?.includes(view.id)).map(({view,score})=><button key={view.id} aria-label={view.label} onClick={()=>switchTab(view.id)}>
        <ViewIcon name={view.icon}/><strong>{view.label}</strong>{score>0&&<small>{score}/{view.rules?.length} {view.rules?.length===1?'ehto':'ehtoa'}</small>}<ChevronRight size={17}/>
      </button>)}
      {!timer&&<p className="sub">Eniten ehtoja täyttävät lomakkeet ovat ensin. Tasatilanteessa oma järjestyksesi ratkaisee.</p>}
    </div>:<>
    {here&&trail.length>1&&<button className="log-path" onClick={()=>move(trail.slice(0,-1))}><ArrowLeft size={18}/>{lineage(t,here).map(n=>n.label).join(' › ')}</button>}
    {v?.hideDone&&!here&&<button className="textbtn" onClick={()=>show(!reveal)}>{reveal?'Piilota täytetyt':'Näytä myös täytetyt'}</button>}
    {sessions.map(n=><SessionLine key={n.id} s={store} n={n} save={save} edit={()=>editTime({n,date,exact:true})}/>)}
    {v?.stats&&!here&&selected&&!future&&<ContextStat s={store} n={selected} date={date}/>}
    <div key={date+tab+here?.id} className="log-buttons">
      {rows.map(({title,n,onlyCheck},i)=>{
        if(!n)return future?null:<h4 key={i}>{title}</h4>
        const kids=children(t,n.id)
        const extra=!future&&<>{chart(n)}{kids.length>0&&here?.id!==n.id&&<button className="inside" onClick={()=>go(n)} aria-label={'Avaa '+n.label}><ChevronRight size={18}/></button>}</>
        const output=n.calc||!canMark(n)&&buttonLike(n)&&!timed(t,n)
        const input=canMark(n)||n.field&&!n.calc||n.plan||timed(t,n)||onlyCheck
        return <Fragment key={n.id}>
          {output&&!future&&(!input||here)&&<div className="line output-row" style={{'--tone':colors[rootOf(t,n)]} as React.CSSProperties}><strong>{n.label}</strong><b>{n.calc?amountText(n,read.sample('value:'+n.id,date)):round(evaluate(store,n,date,read.sample).score)+' p'}</b>{!input&&extra}</div>}
          {input&&(!future&&n.field?.area==='sport'&&day.sport?.type===rest&&['min','rpe'].includes(n.field.key)?<button className="listrow" onClick={()=>edit('sport')}>{n.label} · Lepopäivä<ChevronRight size={17}/></button>:
            <LogRow period={showPeriod?period:1} {...{n,date,session,save,onlyCheck,extra}} s={store} focus={()=>focusOn(n.id)}/>)}
        </Fragment>
      })}
    </div>
    {!rows.some(r=>r.n&&(!future||r.n.plan||planned(day,markKey(r.n))))&&<p className="empty-log">{tab==='plans'?'Ei aikomuksia tälle päivälle. Merkitse Aion kirjattavan asian kohdalla.':query?'Ei hakutuloksia.':all&&!t.nodes.length?'Luo ensin kirjattava kortti Seurattavat-välilehdellä.':'Ei kirjattavaa tälle päivälle.'}</p>}
    {tab==='plans'&&!here&&<button className="textbtn" onClick={()=>switchTab('all')}>Kaikki kirjattavat <ChevronRight size={16}/></button>}
    {!future&&pending.length>1&&!here&&<button className="secondary full" onClick={()=>{
      update(pending.reduce((value,n)=>status(value,n,'done'),day))
    }}><Check size={17}/>Kuittaa {pending.length} suunnitelmaa tehdyiksi</button>}
    {!future&&(here?.id==='gym'||!here&&v?.session==='gym')&&!t.general&&<button className="listrow training-link" onClick={()=>edit('sport')}><Dumbbell size={18}/>Treenin kesto, teho ja liikkeet <ChevronRight className="push" size={18}/></button>}
    {power&&!future&&<div className="power"><div className="line"><b>{power.meter.label}</b><strong>{meterText(power.meter,power.value)}</strong></div><p>{headline(store,date,read)[1]}</p></div>}
    {!future&&tab!=='am'&&!t.general&&<button className="listrow detailed-log-link" onClick={pick}><ClipboardList size={18}/>Tarkat kirjaukset<ChevronRight className="push" size={18}/></button>}
    </>}
    </div>
    {failed&&<span role="alert">Tallennus ei onnistunut</span>}
    <nav className="record-bar" aria-label="Kirjauspäivä" data-periods={showPeriod}>
      {showPeriod&&<div className="row-periods" role="group" aria-label="Rivikirjausten aikaväli">
        {[1,7,30].map(days=><button key={days} aria-pressed={period===days} onClick={()=>choosePeriod(days)}>{days===1?date===today?'Tänään':'1 päivä':days+' päivää'}</button>)}
      </div>}
      <button onClick={back}><ArrowLeft size={17}/>Takaisin</button>
      <button aria-label="Edellinen kirjauspäivä" onClick={()=>setDate(offset(date,-1))}><ChevronLeft size={21}/></button>
      <button className="bar-date" aria-label="Vaihda kirjauspäivää" onClick={()=>pickDate(true)}>
        <CalendarDays size={16}/>{date===today?'Tänään '+dateLabel(date):date===offset(today,-1)?'Eilen '+dateLabel(date):dateLabel(date,{day:'numeric',month:'numeric',year:'numeric'})}
      </button>
      <button aria-label="Seuraava kirjauspäivä" onClick={()=>setDate(offset(date,1))}><ChevronRight size={21}/></button>
    </nav>
    {calendar&&<Sheet title="Kirjauspäivä" close={()=>pickDate(false)}><Calendar future date={date} store={store} today={today} pick={d=>{setDate(d);pickDate(false)}}/></Sheet>}
    {timing&&<TimeSheet {...timing} s={store} save={save} close={()=>editTime(undefined)}/>}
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
