import {DraftContext,draftStore} from './entry-drafts.ts'
import {Guide,type Action} from './guide-hub.tsx'
import {GoalTable} from './goal-workspace.tsx'
import {ThemePicker} from './theme.tsx'
import {QuickMenu} from './daily.tsx'
import {running,withDay} from './entries.ts'
import {Now,NowPeriod,TimeStats} from './duration-ui.tsx'
import {type TimeSelection,selectPeriod,dayTime,timeLabel} from './duration.ts'
import {DayTimeline} from './controls.tsx'
import {useVault,SyncButton,VaultPanel,Transfer} from './vault-ui.tsx'
import {SymbolIcon} from './history.tsx'
import {colors} from './ui.tsx'
import {treeNode,children,active,rootOf,lineage,answerNames,buttonLike,markKey,amountText,rawValue} from './tree.ts'
import {Calendar} from './calendar.tsx'
import {moveLog} from './move-log.ts'
import {makeReader,type Slot} from './meters.ts'
import {Trackers} from './tracking.tsx'
import {Studio} from './studio.tsx'
import {Library} from './library.tsx'
import {AreaScores} from './creator.tsx'
import {type Node,type Data,type Place,withTree,preserveScores} from './tree.ts'
import {memo,useDeferredValue,useEffect,useMemo,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Sparkles,X,Pencil,Timer,BookOpen,CalendarDays,ChartSpline,Check,ChevronDown,ChevronLeft,ChevronRight,Download,RefreshCw,FileJson,Flag,House,Info,Plus,Settings,SlidersHorizontal,Target} from 'lucide-react'
import {type Area,type Entry,areas,dateLabel,localKey,offset,titles} from './model.ts'
import {currentMode,read,type Mode} from './storage.ts'
import {Sheet} from './ui.tsx'
import {Logo,Challenge} from './home.tsx'
import {Categories,Trends,EntryRow,AreaDetail,ScoreDetails,Strength,SleepStudy} from './analysis.tsx'
import {EntryForm,PickArea} from './forms.tsx'
import {Daily} from './daily.tsx'
import {Breakdown} from './subsections.tsx'
import {Correlations,Observations} from './compare.tsx'
import './app.css'
import './daily.css'
import './points.css'
import './tree.css'
import './branches.css'
import './next.css'
import './goal-grid.css'
import './composition.css'
import './editor.css'
import './logging.css'
import './theme.css'
import './guide.css'
import './finish.css'
import './board.css'
import './instruments.css'
import './rows.css'
import './desktop-dock.css'
import './workspace.css'
import './entry-editor.css'
import {Today,BoardEditor} from './today.tsx'
import type {TodayProps} from './board-content.tsx'
import {Dock} from './dock.tsx'

type Page='now'|'tree'|'home'|'stats'|'journal'|'challenge'
type Modal='quick'|'vault'|'transfer'|'daily'|'pick'|'entry'|'detail'|'score'|'settings'|'calendar'|'data'
const labels:Record<Modal,string>={quick:'Uusi kirjaus',vault:'Holvi ja avain',transfer:'Varmuuskopiot',daily:'Kirjaa',pick:'Mitä haluat kirjata?',entry:'',detail:'',score:'Näin pisteet lasketaan',settings:'Asetukset',data:'Seurantatila',calendar:'Valitse päivä'}
function Journal({date,store,edit,quick}:{quick:(key:string,n?:Node)=>void,date:string,store:Data,edit:(a:Area,d?:string)=>void}){
  const [filter,setFilter]=useState<string>()
  const [more,setMore]=useState(7)
  const t=store.tree
  const roots=children(t)
  // Older area journal entries can still be opened after their tracking card is removed.
  for(const id of areas)if(!t.general&&!roots.some(n=>n.id===id)&&Object.values(store.days).some(d=>d[id])){
    roots.push({id,label:titles[id],kind:'group',independent:true,check:false})
  }
  const folders=roots.filter(n=>!filter||n.id===filter).map(root=>{
    const area=root.id as Area
    const classic=!t.general&&areas.includes(area)&&root.label===titles[area]
    const nodes=t.nodes.filter(n=>!n.source&&active(t,n)&&!n.id.startsWith('link-')&&lineage(t,n)[0].id===root.id)
    return {root,area,classic,nodes}
  })
  // Only format the visible days and one more match for the pagination button.
  const days=[]
  for(const key of Object.keys(store.days).filter(d=>d<=date).sort().reverse()){
    const day=store.days[key]
    const entries=folders.flatMap(({root,area,classic,nodes})=>{
      const legacy=classic&&day[area]
      const points=nodes.flatMap(n=>{
        const ms=dayTime(day,n).total
        if(ms!=null)return [n.label+' · '+timeLabel(ms)+(n.field&&n.control!=='timer'&&rawValue(n,day)!=null?' · '+amountText(n,rawValue(n,day)):'')]
        if(buttonLike(n)){
          if(day.skipped?.[markKey(n)])return [n.label+' · Jäi väliin']
          const v=day.actions?.[markKey(n)]
          return v?[n.label+' · '+(v==='plan'?'Aion':'Tehty')]:[]
        }
        if(legacy&&n.field?.area===area)return []
        const value=rawValue(n,day)
        return value==null?[]:[n.label+' '+(answerNames(n,day)||amountText(n,value))]
      })
      return points.length||legacy?[{points,root,area,legacy}]:[]
    })
    if(entries.length)days.push({key,entries})
    if(days.length>more)break
  }
  return <>
    <div className="page-title"><h1>Päiväkirja</h1></div>
    <Dock><div className="dock-end"><select aria-label="Päiväkirjan kortit" value={filter??''} onChange={e=>setFilter(e.target.value||undefined)}>
      <option value="">Kaikki</option>{roots.map(n=><option key={n.id} value={n.id}>{n.label}</option>)}
    </select></div></Dock>
    <DayTimeline s={store} date={date} open={n=>quick(date,n)}/>
    {days.slice(0,more).map(({key,entries})=><section className="card journal" key={key}>
      <h2 className="capital">{dateLabel(key,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</h2>
      {entries.map(({points,root,legacy,area})=><div key={root.id}>
        {!!points.length&&<button className="listrow entry" onClick={()=>quick(key,root)}>
          <span className="badge" style={{color:colors[rootOf(t,root)]}}><SymbolIcon t={t} n={root} size={19}/></span>
          <div><h4>{root.label}</h4><small>{points.join('  ·  ')}</small></div><ChevronRight size={17} className="push"/></button>}
        {legacy&&<EntryRow date={key} days={store.days} area={area} edit={edit} tree={t}/>}
      </div>)}</section>)}
    {!days.length&&<p className="card">Ei merkintöjä valittuun päivään mennessä.</p>}
    {days.length>more&&<button className="secondary full" onClick={()=>setMore(more+7)}>Näytä aiempia kirjauksia</button>}
  </>
}
// A modal owns the interaction. Keep the underlying page still until it is visible again.
type PageProps={page:Page,nowPeriod:TimeSelection,visit:number,store:Data,date:string,today:string,mode:Mode,covered:boolean,children:React.ReactNode}
const PageBody=memo(({page,children}:PageProps)=><main key={page}>{children}</main>,(prev,next)=>
  prev.page===next.page&&prev.nowPeriod===next.nowPeriod&&prev.visit===next.visit&&prev.mode===next.mode&&prev.date===next.date&&prev.today===next.today&&
  (next.covered||prev.store===next.store))

// Render the top of the statistics page and its navigation before the longer reports.
// Only the initial mount is deferred. Subsequent edits always use the current data.
function MoreStats({children}:{children:React.ReactNode}){
  return useDeferredValue(true,false)?children:null
}

function App(){
  const [today,setToday]=useState(()=>localKey())
  const [date,setDate]=useState(today)
  const [mode,setMode]=useState<Mode>(currentMode)
  const drafts=useMemo(()=>draftStore(),[mode])
  const [store,setStore]=useState<Data>(()=>withTree(read(mode,today)))
  const [page,setPage]=useState<Page>(()=>new URLSearchParams(location.search).get('nakyma')==='taulukko'?'tree':'home')
  const [nowPeriod,setNowPeriod]=useState<TimeSelection>({days:1,average:false})
  const [guide,setGuide]=useState<'open'|'back'>()
  const [stack,setStack]=useState<Modal[]>([])
  const [area,setArea]=useState<Area>('sport')
  const [entryDate,setEntryDate]=useState(today)
  const [start,setStart]=useState<string>()
  const [quickTab,setQuickTab]=useState<string>('day')
  const [activity,setActivity]=useState<string>()
  const [focused,focus]=useState<string>()
  const [toast,setToast]=useState('')
  const modal=stack.at(-1),sample=mode==='sample'
  useEffect(()=>{if(toast){const id=setTimeout(()=>setToast(''),2300);return ()=>clearTimeout(id)}},[toast])
  function refreshDay(){
    const current=localKey()
    if(current===today)return
    if(date===today&&!modal)setDate(current)
    setToday(current)
  }
  useEffect(()=>{
    // A home-screen app may sleep through midnight and resume without a focus event.
    refreshDay()
    const midnight=new Date().setHours(24,0,0,0)
    const rollover=setTimeout(refreshDay,midnight-Date.now())
    const timer=setInterval(refreshDay,30000)
    window.addEventListener('focus',refreshDay)
    window.addEventListener('pageshow',refreshDay)
    document.addEventListener('visibilitychange',refreshDay)
    return ()=>{
      clearTimeout(rollover);clearInterval(timer)
      window.removeEventListener('focus',refreshDay)
      window.removeEventListener('pageshow',refreshDay)
      document.removeEventListener('visibilitychange',refreshDay)
    }
  },[today,date,modal])
  function show(m:Modal){setStack(old=>[...old,m])}
  function close(){setStack([])}
  function go(p:Page){
    if(table){
      showTable(undefined)
      const url=new URL(location.href)
      if(url.searchParams.get('nakyma')==='taulukko'){url.searchParams.delete('nakyma');window.history.replaceState(null,'',url)}
    }
    setPage(p);close();window.scrollTo(0,0)}
  function select(key:string){setDate(key);close()}
  function edit(a:Area,key=modal==='daily'?entryDate:date){setArea(a);setEntryDate(key);show('entry')}
  function open(a:Area){setArea(a);show('detail')}
  function daily(key=date,n?:Node,mode:string='day',timerId?:string){setActivity(timerId);setEntryDate(key);focus(n?.id);setQuickTab(mode);show('daily')}
  const log=(n?:Node,mode:Place='day')=>daily(date,n,mode)
  const [visit,setVisit]=useState(0)
  const [ring,selectRing]=useState<Slot>()
  const [table,showTable]=useState<{id?:string}|undefined>(()=>new URLSearchParams(location.search).get('nakyma')==='taulukko'?{}:undefined)
  function editTable(id?:string){if(guide==='open')setGuide('back');close();setPage('tree');showTable({id});window.scrollTo(0,0)}
  const [layout,design]=useState(false)
  const [editing,setEditing]=useState(false)
  const [writing,write]=useState(false)
  function library(id?:string){setVisit(v=>v+1);setStart(id);go('tree')}
  function openGuide(){
    if(page!=='home'){go('home');setDate(today)}else close()
    setGuide('open')
  }
  function launch(action:Action,id?:string){
    if(action==='board'){setGuide('back');close();design(true);window.scrollTo(0,0);return}
    if(action==='table')return editTable(id)
    if(action==='studio'){setEditing(true);window.scrollTo(0,0);return}
    if(action==='daily')return daily(today,undefined,id??'all')
    if(action==='logCard')return daily(today,treeNode(store.tree,id),'all')
    if(action==='score'){selectRing(undefined);show('score');return}
    // Sync checks must be free to run after the vault sheet closes.
    setGuide('back')
    if(action==='transfer'||action==='vault'||action==='data')return show(action)
    if(action==='tree')return library(id)
    go(action)
  }
  const vault=useVault({store,mode,blocked:layout||guide==='open'||editing||writing||!!modal,replace:setStore,notify:setToast,open:()=>show('vault'),close})
  const failed=vault.failed||vault.stale
  // One bounded set of readings for the same data and date across tab changes.
  const reader=useMemo(()=>makeReader(store),[store,date])
  const live=useMemo(()=>running(store).length,[store.days])
  if(editing)return <Studio store={store} date={today} exit={data=>{
    if(data){setStore(data);setToast('Muutokset tallennettu')}
    setEditing(false);go('home')
  }}/>
  function saveEntry(entry?:Entry){
    const days={...store.days},d={...days[entryDate]}
    if(entry)d[area]=entry
    else delete d[area]
    if(Object.keys(d).length)days[entryDate]=d
    else delete days[entryDate]
    setStore({...store,days,start:entryDate<store.start?entryDate:store.start})
    close();setToast(entry?'Kirjaus tallennettu':'Kirjaus poistettu')
  }
  function toggle(connect=false){
    const next=sample?'personal':'sample'
    // A different tab can save to the inactive mode. Only unsaved data needs an in-memory fallback.
    setStore(vault.unsaved(next)??withTree(read(next,today)))
    setGuide(undefined);setMode(next);setDate(today);go('home')
    if(connect)show('vault')
    setToast(next==='personal'?'Oma seuranta käytössä':'Esimerkkitila käytössä')
  }
  function backup(){
    const url=URL.createObjectURL(new Blob([JSON.stringify(store,null,2)],{type:'application/json'}))
    const link=document.createElement('a');link.download='tahti-'+mode+'-'+today+'.json';link.href=url;link.click()
    setTimeout(()=>URL.revokeObjectURL(url),2000)
  }
  const props={date,store,reader},explain=()=>{selectRing(undefined);show('score')}
  const board:TodayProps={...props,today,open,guide:openGuide,save:setStore,challenge:()=>go('challenge'),
    explain:k=>{selectRing(k);show('score')},log,form:id=>daily(date,undefined,id),browse:library}
  if(layout)return <BoardEditor p={board} exit={tree=>{
    if(tree){setStore(old=>({...old,tree}));setToast('Näkymä tallennettu')}
    design(false)
  }}/>
  const tabs=[{key:'now',name:'Nyt',Icon:Timer},{key:'home',name:'Tänään',Icon:House},
    {key:'stats',name:'Tilastot',Icon:ChartSpline},{key:'tree',name:'Seurattavat',Icon:Target}] as const
  const tab=({key,name,Icon}:typeof tabs[number])=>
    <button key={key} aria-current={page===key?'page':undefined} onClick={()=>{
      if(key==='tree')return editTable()
      if(key==='home')setDate(today)
      go(key)
    }}><Icon size={21}/>{name}{key==='now'&&live>0&&<b className="live-count" aria-hidden="true">{live}</b>}</button>
  return <DraftContext.Provider value={drafts}><div className={'shell docked '+page+'-page'+(table?' table-page':'')} onClickCapture={e=>{
    if(writing&&e.target instanceof Element&&e.target.closest('nav:not(.record-bar) button,header.top button,.guide-return button')){
      e.stopPropagation()
      setToast('Tallenna tai peruuta kortin muokkaus ensin.')
    }
  }}>
    <header className="top">
      <button className="brand" aria-label="Tahti, etusivu" onClick={()=>{setDate(today);go('home')}}><Logo/>Tahti</button>
      <div className="utilities">
        <button className="mode" onClick={()=>show('data')}><i/>{sample?<><span className="long">Esimerkkidata</span><span className="short">Demo</span></>:'Oma'}<ChevronDown size={14}/></button>
        {page==='home'&&<button className="round board-pencil" aria-label="Muokkaa Tänään-näkymää" title="Muokkaa Tänään-näkymää" onClick={()=>design(true)}><Pencil size={18}/></button>}
        <SyncButton vault={vault}/>
        <button aria-label="Asetukset" className="round" onClick={()=>show('settings')}><Settings size={20}/></button>
      </div>
    </header>
    {guide==='back'&&<div className="guide-return">
      <button className="textbtn" onClick={openGuide}><Sparkles size={16}/>Palaa oppaaseen</button>
      <button className="plain" aria-label="Piilota paluu oppaaseen" onClick={()=>setGuide(undefined)}><X size={16}/></button>
    </div>}
    {failed&&<p role="alert">{vault.stale?'Toinen välilehti muuttui. Lataa tiedot talteen ja avaa Tahti uudelleen.':'Selain ei salli tallennusta. Kirjaukset säilyvät vain tässä näkymässä.'} <button className="textbtn" onClick={backup}>Lataa tiedot</button></p>}
    {table?<main><GoalTable key={mode+(table.id??'')} store={store} date={date} initial={table.id} storageKey={mode} failed={failed} challenge={()=>go('challenge')}
      publish={(t,origin,restore)=>setStore(old=>{
        if(old.tree!==origin)return old
        const next=withTree(old,t)
        if(restore){
          next.prefs={...next.prefs,active:restore.active}
          next.comparison=restore.comparison
          next.snooze=restore.snooze
        }
        return preserveScores(old,next,today)
      })}
      exit={()=>library()}/></main>:<PageBody page={page} nowPeriod={nowPeriod} visit={visit} store={store} date={date} today={today} mode={mode} covered={!!modal||guide==='open'}>
      {page==='now'&&<Now s={store} today={today} selection={nowPeriod} save={setStore} writing={write} open={(id,n)=>daily(today,undefined,id,n.id)}/>}
      {page==='home'&&<Today p={board}/>}
      {page==='stats'&&<>
        <div className="page-title"><h1>Tilastot</h1></div>
        <TimeStats s={store} date={date}/>
        <div className={store.tree.general?'general-stats':'columns stats'}><Trends {...props} explain={explain}/>{!store.tree.general&&<SleepStudy days={store.days} date={date}/>}</div>
        {!!store.tree.tracking?.length&&<Trackers {...props} all/>}
        <AreaScores {...props} open={library}/>
        <MoreStats>
          <Breakdown {...props}/>
          {!store.tree.general&&<Observations {...props} change={comparison=>setStore({...store,comparison})}/>}
          <Correlations {...props} change={comparison=>setStore({...store,comparison})}/>
          {!!children(store.tree).length&&<section className="categories"><Categories {...props} open={open} browse={library}/></section>}
          {!store.tree.general&&<Strength {...props} edit={edit}/>}
        </MoreStats>
      </>}
      {page==='tree'&&<Library key={visit+mode} {...props} initial={start} log={log} table={editTable} editingChanged={write} save={t=>{setStore(old=>preserveScores(old,withTree(old,t),today));setToast('Kortti tallennettu')}}
        challenge={()=>go('challenge')} snooze={n=>setStore({...store,snooze:{...store.snooze,[n.id]:offset(date,14)}})}/>}
      {page==='journal'&&<Journal {...props} quick={daily} edit={edit}/>}
      {page==='challenge'&&<Challenge {...props} log={log} browse={library} select={select}/>}
    </PageBody>}
    <nav aria-label="Päävalikko">
      {page==='now'?<NowPeriod selection={nowPeriod} change={days=>{
        refreshDay()
        setNowPeriod(previous=>selectPeriod(previous,days))
      }}/>:<div className="dock-tools">
        {page==='tree'||page==='journal'?<button className="compact-date" aria-label={'Valitse päivä · '+dateLabel(date)} onClick={()=>show('calendar')}>
          <CalendarDays size={18}/><span>{dateLabel(date)}</span></button>:<>
      <div className="date-nav">
        <button className="plain" aria-label="Edellinen päivä" onClick={()=>select(offset(date,-1))}><ChevronLeft size={18}/></button>
        <button className="date" aria-label={"Valitse päivä · "+dateLabel(date)} onClick={()=>show('calendar')}><CalendarDays size={17}/>
          <span className="long">{dateLabel(date,{weekday:'long',day:'numeric',month:'long'})}</span>
          {(page==='home'||page==='challenge')&&<span className="relative-date">{date===today?'Tänään':date===offset(today,-1)?'Eilen':dateLabel(date)}</span>}
          <span className="short">{date===today?'Tänään':dateLabel(date,{weekday:'short'})} {dateLabel(date)}</span>
        </button>
        <button className="plain" aria-label="Seuraava päivä" disabled={date>=today} onClick={()=>select(offset(date,1))}><ChevronRight size={18}/></button>
      </div>
        </>}
        {(page==='home'||page==='challenge')&&<div className="dock-end dock-day capital">{dateLabel(date,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</div>}
        {page==='stats'&&<div className="dock-end">
          <button className="page-link" title="Pisteytys" aria-label="Pisteytys" onClick={explain}><Info size={18}/><span>Pisteytys</span></button>
          <button className="page-link" aria-label="Päiväkirja" title="Päiväkirja" onClick={()=>go('journal')}><BookOpen size={18}/><span>Päiväkirja</span></button></div>}
        {(page==='tree'||page==='journal')&&<div id="page-actions"/>}
      </div>}
      {tabs.slice(0,2).map(tab)}<button className="add" onClick={()=>show('quick')} aria-label="Uusi kirjaus"><Plus size={26} strokeWidth={2.2}/></button>{tabs.slice(2).map(tab)}
    </nav>
    {guide==='open'&&!modal&&<Guide s={store} date={today} mode={mode} failed={failed} launch={launch} close={()=>setGuide(undefined)}
      onTree={tree=>setStore(old=>preserveScores(old,withTree(old,tree),today))}
      onDay={d=>setStore(old=>withDay(old,today,d))}
      onPrefs={prefs=>setStore(old=>({...old,prefs}))}/>}
    {modal&&<Sheet key={modal} className={modal==='quick'?'add-menu':modal==='daily'?'record-sheet':undefined} title={modal==='daily'?dateLabel(entryDate,{weekday:'long',day:'numeric',month:'numeric',year:'numeric'}):modal==='score'&&ring&&store.tree.meters?.[ring]?.method&&store.tree.meters[ring]?.method!=='default'?store.tree.meters[ring]?.label??labels.score:labels[modal]||titles[area]} close={close} back={stack.length>1?()=>setStack(stack.slice(0,-1)):undefined}>
      {modal==='calendar'&&<Calendar {...props} today={today} pick={select}/>}
      {modal==='quick'&&<QuickMenu store={store} open={(tab,id,timer)=>{setActivity(timer);setQuickTab(tab);focus(id);setEntryDate(page==='now'||timer?today:date);setStack(['daily'])}}/>}
      {modal==='daily'&&<Daily activity={activity} save={setStore} configure={tree=>setStore(old=>withTree(old,tree))} today={today} setDate={setEntryDate} transfer={(n,to)=>{
        setStore(old=>moveLog(old,n,entryDate,to));setEntryDate(to)
      }} initial={quickTab} focus={focused} date={entryDate} store={store} edit={a=>edit(a,entryDate)} pick={()=>show('pick')} failed={failed} close={close}
        update={d=>setStore(old=>withDay(old,entryDate,d))}/>}
      {modal==='pick'&&<PickArea day={store.days[entryDate]??{}} choose={a=>edit(a,entryDate)}/>}
      {modal==='detail'&&<AreaDetail {...props} area={area} edit={edit}/>}
      {modal==='entry'&&<EntryForm date={entryDate} area={area} days={store.days} save={saveEntry}/>}
      {modal==='score'&&<ScoreDetails {...props} slot={ring} edit={edit}/>}
      {modal==='vault'&&<VaultPanel vault={vault} sample={sample} personal={()=>toggle(true)} backup={backup}/>}
      {modal==='transfer'&&<Transfer store={store} sample={sample} backup={backup} apply={data=>{setStore(data);go('home');setToast('Tiedot tuotu')}}/>}
      {modal==='settings'&&<div className="list">
        <button className="listrow" onClick={openGuide}><Sparkles size={19}/> Opas <ChevronRight className="push" size={18}/></button>
        <ThemePicker/>
        <button className="listrow open-grid" onClick={()=>editTable()}><SlidersHorizontal size={19}/> Seurattavat <ChevronRight className="push" size={18}/></button>
        <button className="listrow" onClick={()=>{close();setEditing(true);window.scrollTo(0,0)}}><SlidersHorizontal size={19}/> Muokkaustila <ChevronRight className="push" size={18}/></button>
        {store.prefs.story&&<button className="listrow" onClick={()=>go('challenge')}><Flag size={19}/> Viikkohaaste <ChevronRight className="push" size={18}/></button>}
        <button className="listrow" onClick={explain}><Info size={19}/> Näin pisteet lasketaan <ChevronRight className="push" size={18}/></button>
        <button className="listrow" onClick={()=>show('data')}><ChartSpline size={19}/> Seurantatila <span className="push">{sample?'Esimerkkidata':'Oma seuranta'}</span><ChevronRight size={18}/></button>
        <button className="listrow" onClick={()=>show('vault')}><RefreshCw size={18}/> Holvi ja avain <ChevronRight className="push" size={18}/></button>
        <button className="listrow" onClick={()=>show('transfer')}><FileJson size={18}/> Varmuuskopiot ja tuonti <ChevronRight className="push" size={18}/></button>
        <button className="listrow" onClick={backup}><Download size={19}/> Lataa tiedot (JSON)</button>
        <p className="sub">Tiedot tallentuvat tähän selaimeen. Oman seurannan voi synkronoida Holviin. Ladattu tiedosto sisältää kaikki valitun tilan kirjaukset selväkielisinä.</p>
      </div>}
      {modal==='data'&&<div className="prose"><h3>{sample?'Kokeilet esimerkkidataa':'Oma seuranta on käytössä'}</h3>
        <p>Esimerkkitilassa on 90 päivää kuvitteellisia kirjauksia. Voit muokata niitä vapaasti. Oma seuranta alkaa tyhjästä, ja voit säätää tavoitteet itsellesi sopiviksi.</p>
        <p>Tilojen tiedot säilyvät erillään tässä selaimessa. Tilan vaihtaminen ei poista kirjauksia. Nuolikehästä voit yhdistää oman seurannan Holviin.</p>
        <button className="primary full" onClick={()=>toggle()}>{sample?'Siirry omaan seurantaan':'Kokeile esimerkkidataa'}</button>
      </div>}
    </Sheet>}
    {toast&&<div role="status" className="toast"><Check size={17}/>{toast}</div>}
  </div></DraftContext.Provider>
}
createRoot(document.getElementById('root')!).render(<App/>)
