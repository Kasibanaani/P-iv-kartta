import {instrument,splitTarget} from './instruments.ts'
import type {FormulaHandle} from './formula-editor.tsx'
import {boardOf,onBoard,toggleCard} from './board.ts'
import {timed} from './duration.ts'
import {type Pick,allTags,orderedRows,gridBase,emptyMeter,pickOptions,rowPicks,archiveOne,toggleInput,meterAt,putMeter,calculated} from './composition.ts'
import {type PickControls,SourceTable,Tags,References,PickButton,dragType} from './source-table.tsx'
import {useDeferredValue,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {planRemoval} from './remove-goals.ts'
import {Ellipsis,LayoutGrid,Trash2,ArrowLeft,Tags as TagIcon,GripVertical,MousePointer2,ChartSpline,Check,CircleAlert,Copy,PanelRightClose,PanelRightOpen,Plus,Redo2,Search,SlidersHorizontal,Table2,Undo2,X,Archive,Timer,MousePointerClick,ListChecks,List,Hash,Calculator} from 'lucide-react'
import {reorder,isBlank,type Data,type Tree,type Node,treeNode,scoreEnabled,rootOf,evaluate,periodDays,round,place,amountText,goalValue} from './tree.ts'
import {type DataColumn,changePeriod,changeMethod,changeTarget,quickGoal,updateNode,putValue,rowIssue,duplicateRow,insertNode,pasteCells,setQuickRing} from './goal-table.ts'
import {type Meter,makeReader} from './meters.ts'
import {canMark} from './views.ts'
import {summaries} from './entries.ts'
import {MetricInputs,controls,controlOf,controlFields,fresh,sentence} from './metric-edit.tsx'
import {GoalCurve} from './goal-controls.tsx'
import {WindowCurve} from './window-curve.tsx'
import {windows} from './windows.ts'
import {ringIds} from './rings.ts'
import {SymbolIcon,MiniCurve} from './history.tsx'
import {SymbolPicker} from './symbols.tsx'
import {colors,Gauge,Sheet} from './ui.tsx'
import {dateLabel,areas,titles,timeText,timeUnitFor} from './model.ts'
import {TimeInput} from './time-unit.tsx'
import {FormMembership} from './form-membership.tsx'
import {Dock} from './dock.tsx'
import {TagEditor,tagMatch,type TagFilter} from './grid-tags.tsx'
import {lockTableAxis} from './table-pan.ts'
import {useGridSave,type Publish} from './grid-save.ts'

const ruleNames=['Vähintään','Enintään','Tasan','Välillä']
const marks=['≥','≤','=','↔']
const rule=(n:Node)=>n.ceiling!=null?3:n.precise?2:n.upper?1:0
const icons={rows:Table2,spread:ChartSpline,amount:Plus,slider:SlidersHorizontal,number:Hash,button:MousePointerClick,choice:List,multi:ListChecks,timer:Timer}
const names={...controls,spread:'Vaihteluväli',amount:'Määrä',slider:'Liuku',timer:'Ajanotto'}
const modes={score:'Pisteytys',input:'Kirjaus',visibility:'Näkyvyys'}
type Mode=keyof typeof modes
const columns={
  score:['target','count','method','curve','points'],
  input:['controls','repeat','intent','time'],
  visibility:['forms','pin','today','quick','mark']
}
const headers={score:['Tavoite','Jakso','Tapa','Käyrä','Pisteet'],input:['Kirjaustapa','Päivän arvo','Aion','Ajastin'],visibility:['Lomakkeet','Päivän tavoitteet','Tänään','Päivän mittari','Kuittaus']}
const aggregations=[['sum','Summa'],['mean','Keskiarvo'],['blend','Painotettu']] as const
const desc=(n:Node)=>n.calc?.scale?'Pisteytys':n.calc?({weighted:'Keskiarvo',raw:'Arvo',formula:'Kaava',default:'Oletus'})[n.calc.method]:names[controlOf(n)]
const unit=(n:Node)=>n.field?.unit??(n.method==='mean'||n.method==='blend'?'%':'pv')
const style=(t:Tree,n:Node)=>({'--accent':colors[rootOf(t,n)],'--branch':colors[rootOf(t,n)]} as React.CSSProperties)
const columnNames={label:'Nimi',goal:'Tavoite',period:'Päiviä'}
const str=(v?:number)=>v==null?'':String(v).replace('.',',')
const errorText=(e:unknown)=>e instanceof Error?e.message:'Tarkista arvo.'
type Edit=(value:Tree,group?:string)=>void
type Jump='sources'|'repeat'|'input'|'score'|'symbol'|'range'|'place'
type Props={store:Data,date:string,initial?:string,studio?:boolean,storageKey?:string,failed?:boolean,challenge?:()=>void,publish?:Publish,exit:(t?:Tree)=>void}
type Focus={id:string,col:DataColumn}
type PageInfo={t:Tree,selected:string}

export function TableButton({open}:{open?:()=>void}){
  return open?<button className="secondary open-grid" aria-label="Muokkaa taulukkona" title="Muokkaa taulukkona" onClick={open}><Table2 size={17}/><span>Muokkaa taulukkona</span></button>:null
}

function addInstrument(s:Data,n:Node,commit:Edit,show:(id:string,t:Tree)=>void,split=false){
  const seed=fresh(),t=s.tree
  const order=orderedRows(t).flatMap(v=>v.id===n.id?[v.id,seed.id]:[v.id])
  const next=split?splitTarget(s,n,seed):insertNode(t,instrument(s,n,seed),n.id)
  const tree={...next,board:boardOf(t),gridOrder:order}
  commit(tree);show(seed.id,tree)
}
function Side({s,n,old,date,commit,issue,show,more,controls:pick}:{more?:React.ReactNode,controls:PickControls,s:Data,n:Node,old?:Node,date:string,commit:Edit,issue?:string,show:(id:string,next:Tree)=>void}){
  const t=s.tree,scored=scoreEnabled(t,n)
  const [confirm,ask]=useState(false)
  const scroll=useRef<HTMLDivElement>(null)
  function jumpTo(panel:string){
    const area=scroll.current!
    const section=area.querySelector<HTMLElement>('[data-panel="'+panel+'"]')!
    area.scrollTop+=section.getBoundingClientRect().top-area.getBoundingClientRect().top
  }
  const patch=(fields:Partial<Node>)=>commit(updateNode(t,{...n,...fields}),'detail-'+n.id)
  const set=(node:Node)=>commit(updateNode(t,node),'goal-'+n.id)
  const reading=useMemo(()=>makeReader(s),[s])
  const result=issue?undefined:evaluate(s,n,date,reading.sample)
  const ringId='quick-'+n.id
  const shown=ringIds(t),position=shown.indexOf(ringId)
  const ring=position>=0?t.tracking?.find(c=>c.id===ringId)?.source.startsWith('score:')?'score':'value':'off'
  const input=<section data-panel="input">
    <MetricInputs desktop s={s} date={date} n={n} old={old} original={old??n} patch={patch} issue={issue}/>
  </section>
  const header=n.label||'Uusi rivi',u=timeUnitFor(n)
  return <div className="grid-details metric-form">
    <div className="detail-title">
      <Gauge value={result?.score} size={44} color={colors[rootOf(t,n)]}><SymbolIcon n={n} t={t} size={19}/></Gauge>
      <div className="detail-name"><small>{isBlank(n)?'Tyhjä kortti':n.calc?'Mittarikortti':'Havaintokortti'}</small>
        <input aria-label="Kortin nimi" maxLength={70} placeholder="Nimeä kortti" value={n.label} title={header} onFocus={e=>e.target.select()} onChange={e=>patch({label:e.target.value})} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}/></div>
      <div className="detail-shortcuts">
        {n.calc&&<button className="grid-icon" title="Laskenta" aria-label="Siirry laskentaan" onClick={()=>jumpTo('sources')}><Calculator size={16}/></button>}
        <button className="grid-icon" title="Näkyvyys ja tunnisteet" aria-label="Näkyvyys ja tunnisteet" onClick={()=>jumpTo('place')}><TagIcon size={16}/></button>
        <button className="grid-icon" title="Kuvake ja väri" aria-label="Kuvake ja väri" onClick={()=>jumpTo('symbol')}><SlidersHorizontal size={16}/></button>
        {more}
      </div>
      {result?.score!=null&&<b>{round(result.score)} <small>p</small></b>}
    </div>
    {issue&&<p className="grid-error" role="alert">{issue}</p>}
    <div className="detail-scroll" data-formula={pick.fx} ref={scroll} role="region" aria-label="Kortin asetukset" tabIndex={0} key={n.id}>
      {n.calc&&<SourceTable s={s} n={n} date={date} {...pick} issue={issue} commit={commit} show={show}
        update={(m,key)=>commit(updateNode(t,calculated(n,m)),key?'detail-'+n.id+'-'+key:undefined)}/>}
      {input}
      {!n.calc&&!isBlank(n)&&<section data-panel="measure">
        <button className="secondary" onClick={()=>addInstrument(s,n,commit,show)}><Plus size={16}/>Luo mittari tästä</button>
        {!!n.goal&&<><p>Voit siirtää tämän kortin vanhan tavoitteen ja pisteet omalle mittarille. Kirjaukset säilyvät tässä kortissa.</p>
          <button className="textbtn" onClick={()=>addInstrument(s,n,commit,show,true)}>Erota pisteytys</button></>}
      </section>}
      {!isBlank(n)&&!n.calc?.scale&&!!(n.calc||n.goal)&&<section data-panel="range">
        <div className="line"><h3>Tavoite</h3>
          <button className="textbtn" onClick={()=>set(n.goal?changeTarget(n):quickGoal(n))}>{n.goal?'Poista tavoite':'＋ Aseta tavoite'}</button>
        </div>
        {n.goal!=null?<><div className="chips bounds-chips">{ruleNames.map((label,i)=><button key={i} aria-pressed={i===rule(n)} onClick={()=>patch({upper:i===1,precise:i===2,ceiling:i===3?n.goal:undefined})}>{label}</button>)}</div>
          {n.ceiling!=null&&<label className="edit-line">Yläraja ({unit(n)}){u?<TimeInput field={u} value={n.ceiling} change={ceiling=>patch({ceiling})} aria-label="Yläraja"/>:<input type="number" step="any" value={n.ceiling} onChange={e=>patch({ceiling:+e.target.value})}/>}</label>}
          <label className="edit-line">Tavoite {u?<TimeInput field={u} value={n.goal} change={goal=>patch({goal})} aria-label="Tavoitteen määrä"/>:<input aria-label="Tavoitteen määrä" type="number" step="any" value={n.goal} onChange={e=>patch({goal:+e.target.value})}/>}</label>
          <div className="chips method-chips">{aggregations.map(([k,label])=><button key={k} aria-pressed={n.method===k||k==='sum'&&!n.method} onClick={()=>set(changeMethod(n,k))}>{label}</button>)}</div>
          <div className="chips duration-chips">{windows.map(d=><button key={d} aria-label={'Jakso '+d+' pv'} aria-pressed={n.method!=='blend'&&periodDays(n)===d} onClick={()=>set(changePeriod(n,d))}>{d} pv</button>)}</div>
          <p className="range-summary-text">{sentence(n)}</p>
          {n.method==='blend'&&<WindowCurve date={date} read={key=>n.calc?reading.sample('value:'+n.id,key):goalValue(n,s.days[key])}
            mix={n.mix} format={v=>amountText(n,v)} change={mix=>patch({mix})}/>}
        </>:<p>{scored?'Laskun tulos antaa suoraan 0–100 pistettä.':'Voit asettaa määrän suoraan taulukon Tavoite-sarakkeeseen.'}</p>}
      </section>}
      {scored&&!n.calc?.scale&&result&&<section data-panel="score">
        <h3>Pistekäyrä</h3>
        <GoalCurve store={s} n={n} result={result} change={set} chips/>
      </section>}

      <References s={s} n={n} show={show}/>
      <section data-panel="place">
        {!isBlank(n)&&<><h3>Näkyvyys</h3>
        <FormMembership t={t} ids={[n.id]} commit={commit}/>
        <label className="tile-check"><input type="checkbox" checked={t.home.includes(n.id)} onChange={()=>commit(place(t,'home',n.id))}/>Päivän tavoitteet</label>
        <label className="tile-check"><input type="checkbox" checked={onBoard(t,n.id)} onChange={()=>commit(toggleCard(t,n.id))}/>Näytä Tänään-sivulla</label>
        <h3>Päivän mittari etusivulla</h3>
        <div className="chips">{(['off','value','score'] as const).map((v,i)=><button key={v} disabled={v==='score'&&!scored} aria-pressed={ring===v} onClick={()=>commit(setQuickRing(t,n,v))}>{['Ei rengasta','Arvo','Pisteet'][i]}</button>)}</div>
        <small>Arvo näyttää päivän lukeman. Pisteet käyttävät tämän kortin tavoitejaksoa ja pistekäyrää.</small>
        {position>=0&&<div className="line"><small>Paikka {position+1} / {shown.length}</small><div className="chips">
          {[-1,1].map(d=><button key={d} disabled={position+d<0||position+d>=shown.length} onClick={()=>commit({...t,ringOrder:reorder(shown,position,d)})}>{d<0?'Aiemmaksi':'Myöhemmäksi'}</button>)}
        </div></div>}
        </>}
        <Tags tree={t} n={n} commit={commit} show={show}/>
      </section>
      <section data-panel="symbol">
        <h3>Kuvake ja väri</h3>
        <SymbolPicker value={n.icon} choose={icon=>patch({icon})} preview={<SymbolIcon n={n} t={t}/>}/>
        <div className="chips">{areas.map(a=><button key={a} aria-label={'Sävy · '+titles[a]} aria-pressed={rootOf(t,n)===a} onClick={()=>patch({tone:a})}><i style={{background:colors[a]}} className="color-dot"/></button>)}</div>
        <button className="textbtn archive-row" disabled={!!issue||orderedRows(t).length===1} onClick={()=>confirm?commit(archiveOne(t,n.id)):ask(true)}><Archive size={15}/>{confirm?'Vahvista arkistointi':'Arkistoi kortti'}</button>
      </section>
    </div>
  </div>
}

function ExtraCells({t,n,old,mode,commit,open}:{t:Tree,n:Node,old?:Node,mode:Mode,commit:Edit,open:(panel:Jump)=>void}){
  const label=n.label||'Uusi rivi'
  function toggle(title:string,value:boolean,action:()=>void,disabled=false){
    return <td><button className="grid-switch" aria-label={title+' · '+label} aria-pressed={value} title={title+' · '+label} disabled={disabled} onClick={action}>
      {value?<Check size={15}/>:<Plus size={14}/>}
    </button></td>
  }
  const patch=(changes:Partial<Node>)=>commit(updateNode(t,{...n,...changes}))
  if(mode==='visibility'){
    const id='quick-'+n.id
    const ring=ringIds(t).includes(id)?t.tracking?.find(c=>c.id===id)?.source.startsWith('score:')?'score':'value':'off'
    return <>
      <td><FormMembership t={t} ids={[n.id]} commit={commit} compact/></td>
      {toggle('Päivän tavoitteet',t.home.includes(n.id),()=>commit(place(t,'home',n.id)))}

      {toggle('Näytä Tänään-sivulla',onBoard(t,n.id),()=>commit(toggleCard(t,n.id)))}
      <td><div className="grid-toggle">{(['off','value','score'] as const).map((v,i)=><button key={v} disabled={v==='score'&&!scoreEnabled(t,n)} aria-label={['Ei rengasta','Arvorengas','Pisterengas'][i]+' · '+label} aria-pressed={ring===v} onClick={()=>commit(setQuickRing(t,n,v))}>{['Pois','Arvo','Pisteet'][i]}</button>)}</div></td>
      {toggle('Kuittaus',canMark(n),()=>patch({check:!canMark(n)}),n.kind==='button')}
    </>
  }
  const type=controlOf(n)
  const frozen=!!old?.field?.area&&!old.calc
  const amounts=['','sum','mean','more']
  return <>
    <td>{n.calc?<button className="grid-mini" onClick={()=>open('sources')}><Calculator size={15}/>{desc(n)} · Muokkaa lähteitä</button>:
      <div className="grid-toggle kind-strip">{(Object.keys(controls) as (keyof typeof controls)[]).map(k=>{
        const Icon=icons[k]
        const name=controls[k]
        return <button key={k} title={name} aria-label={name+' · '+label} disabled={n.source?k!=='button':frozen&&!['slider','number','amount','spread'].includes(k)}
          aria-pressed={type===k} onClick={()=>{if(k!==type)patch(controlFields(n,k,old));open('input')}}><Icon size={16}/></button>
      })}</div>}</td>
    <td>{n.calc||type==='button'||type==='timer'||type==='spread'||type==='rows'?<span className="dash">{n.calc?'Laskettu':type==='rows'&&!n.rowSpec?.single?'Rivejä':type==='spread'||type==='rows'?'Yksi':type==='timer'?'Kesto':'Kuittaus'}</span>:
      <div className="grid-toggle repeat-strip">{amounts.map((k,i)=>{
        const title=['Yksi','Summa','Keskiarvo','Muut'][i]
        const more=!!n.repeat&&!amounts.includes(n.repeat)
        return <button key={k} aria-label={title+' · '+label} aria-pressed={k==='more'?more:(n.repeat??'')===k}
          title={k==='more'&&more?summaries[n.repeat!]:title} onClick={()=>k==='more'?open('repeat'):patch({repeat:k as Node['repeat']||undefined})}>{['Yksi','Σ','KA',more?summaries[n.repeat!].slice(0,4)+'.':'···'][i]}</button>
      })}</div>}</td>
    {toggle('Aion',!!n.plan,()=>patch({plan:!n.plan}))}
    {toggle('Ajastin',timed(t,n),()=>patch({timer:!timed(t,n),durationRequired:false}),type==='timer')}
  </>
}

function MassEdit({nodes,t,commit,clear,warn,mode}:{mode:Mode,nodes:Node[],t:Tree,commit:Edit,clear:()=>void,warn:(msg:string)=>void}){
  const [value,setValue]=useState(''),[period,setPeriod]=useState(''),[method,setMethod]=useState<'mean'|'sum'>()
  const [flag,setFlag]=useState<'home'|'today'|'plan'|'timer'>(mode==='input'?'plan':'home')
  const [on,setOn]=useState(true)
  const places={home:'Päivän tavoitteet',today:'Tänään',plan:'Aion',timer:'Ajastin'}
  function apply(){
    if(mode!=='score'){
      let next=t
      for(const row of nodes){
        if(flag==='today'){
          if(onBoard(next,row.id)!==on)next=toggleCard(next,row.id)
        }else if(flag==='plan'){
          if(!!row.plan!==on)next=updateNode(next,{...row,plan:on})
        }else if(flag==='timer'){
          if(controlOf(row)!=='timer'&&timed(next,row)!==on)next=updateNode(next,{...row,timer:on,durationRequired:false})
        }else if(next[flag].includes(row.id)!==on)next=place(next,flag,row.id)
      }
      commit(next);clear();return
    }
    try{
      let next=t
      for(const row of nodes){
        if(row.calc?.scale||!row.calc&&!row.goal)throw Error('Muokkaa jaksoa ja tavoitetta erillisessä mittarissa.')
        if(period)next=putValue(next,row.id,'period',period)
        if(method)next=updateNode(next,changeMethod(treeNode(next,row.id)!,method))
        if(value)next=putValue(next,row.id,'goal',value)
      }
      commit(next);clear()
    }catch(e){warn(errorText(e))}
  }
  return <div className="batch-tools" onKeyDown={e=>{if(e.key==='Enter'&&e.target instanceof HTMLInputElement)apply()}}>
    <button className="grid-icon" title="Poista valinnat" aria-label="Poista valinnat" onClick={clear}><X size={15}/></button>
    <strong>{nodes.length} valittu</strong>
    <TagEditor t={t} ids={nodes.map(n=>n.id)} commit={commit}/>
    {mode==='visibility'&&<FormMembership t={t} ids={nodes.map(n=>n.id)} commit={commit} compact/>}
    {nodes.some(isBlank)?<span>Valitse ensin kirjaustapa tai laskenta.</span>:<>{mode!=='score'?<>
      <div className="grid-toggle">{(mode==='input'?['plan','timer'] as const:['home','today'] as const).map(f=><button key={f} aria-pressed={flag===f} onClick={()=>setFlag(f)}>{places[f]}</button>)}</div>
      <div className="grid-toggle">{[true,false].map(v=><button key={String(v)} aria-pressed={v===on} onClick={()=>setOn(v)}>{v?'Päälle':'Pois'}</button>)}</div>
    </>:<>
    <label>Tavoite <input inputMode={nodes.every(n=>timeUnitFor(n))?'text':'decimal'} placeholder="–" value={value} onChange={e=>setValue(e.target.value)}/></label>
    <label>Jakso <input inputMode="numeric" placeholder="–" value={period} onChange={e=>setPeriod(e.target.value)}/> pv</label>
    <div className="grid-toggle">{(['sum','mean'] as const).map((k,i)=><button key={k} aria-pressed={method===k} onClick={()=>setMethod(method===k?undefined:k)}>{['Summa','Keskiarvo'][i]}</button>)}</div>
    </>}
    <button className="primary" disabled={mode==='score'&&!value&&!period&&!method} onClick={apply}>Käytä valituille</button></>}
  </div>
}

export function GoalTable({store,date,initial,studio,exit,storageKey,failed,publish,challenge}:Props){
  const [mode,view]=useState<Mode>('score')
  const save=useGridSave(store,storageKey,publish,failed)
  const {base,t,setTree}=save

  const s:Data=useMemo(()=>({...store,tree:t,scoreRules:undefined}),[store,t])
  const [tags,setTags]=useState<TagFilter>({list:[]}),[query,search]=useState('')
  const root=tags.list.length===1?tags.list[0]:''
  const [tagIds,editTags]=useState<string[]>()
  function filter(){setTags({list:[]})}
  const [part,activate]=useState<string>()
  const [phone,mobile]=useState(()=>matchMedia('(max-width:959px)').matches)
  const compact=phone&&!studio
  const [showTools,tools]=useState(false)
  const [detail,showDetail]=useState(!!initial||!!save.initial)
  useEffect(()=>{
    const size=matchMedia('(max-width:959px)')
    const update=()=>{mobile(size.matches);if(size.matches)inspect(true);else tools(false)}
    size.addEventListener('change',update)
    return ()=>size.removeEventListener('change',update)
  },[])
  const [searchBase,setSearchBase]=useState(base)
  const [removal,review]=useState<ReturnType<typeof planRemoval>|string>()
  const dialog=useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{if(removal)dialog.current?.showModal()},[removal])
  const [checked,check]=useState<string[]>([])
  const [fx,formula]=useState(false),fxRef=useRef<FormulaHandle>(null)
  const [pin,pinTo]=useState<string>()
  const [dragging,drag]=useState(false)
  const [lastPick,flash]=useState('')
  const [split,resize]=useState(()=>{
    try{return Math.min(64,Math.max(34,Number(localStorage.getItem('tahti-list-width'))||51))}catch{return 51}
  })
  const beforePick=useRef({tags,query,top:0,left:0})
  const pickScroll=useRef({id:'',top:0,left:0,query:'',tags:{list:[]} as TagFilter})
  const holder=useRef<HTMLDivElement>(null)
  const splitRef=useRef<HTMLDivElement>(null)
  const [side,inspect]=useState(true),[cancel,ask]=useState(false)
  const [notice,warn]=useState('')
  const [selected,select]=useState(()=>initial??save.initial??orderedRows(base)[0]?.id??'')
  const history=useRef<{past:PageInfo[],future:PageInfo[],key?:string}>({past:[],future:[]})
  const grid=useRef<HTMLDivElement>(null),pane=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    if(compact&&grid.current)return lockTableAxis(grid.current)
  },[compact,pin,detail,mode])
  const restoreScroll=useRef<{left:number,top:number}|null>(null)
  useLayoutEffect(()=>{
    const saved=restoreScroll.current
    if(!saved||!grid.current)return
    grid.current.scrollTo(saved.left,saved.top)
    restoreScroll.current=null
  },[pin,detail])
  const searchBox=useRef<HTMLInputElement>(null)
  const [cell,edit]=useState<(Focus&{value:string})>()
  const [jump,go]=useState<{panel:Jump,id?:string}>()
  const changed=t!==base
  const all=useMemo(()=>orderedRows(t),[t])
  const pinned=pin&&all.find(n=>n.id===pin&&n.calc)
  const picking=!!pinned
  const rows=useMemo(()=>{
    const word=query.trim().toLocaleLowerCase('fi')
    return all.filter(n=>tagMatch(n,tags)&&(!word||(treeNode(searchBase,n.id)??n).label.toLocaleLowerCase('fi').includes(word)))
  },[all,tags,query,searchBase])
  // Paint enough rows to cover the first viewport during tab changes.
  // Never page a filtered list or the list used for picking.
  const limit=Math.ceil(window.innerHeight/44)+2
  const ready=useDeferredValue(true,!!initial||rows.length<=limit)
  const visibleRows=ready||picking||query||tags.list.length?rows:rows.slice(0,limit)
  const blankList=rows.length>0&&rows.every(isBlank)
  const active=pinned||rows.find(n=>n.id===selected)||rows[0]
  const stage=active?.calc?.parts?.find(p=>p.id===part)
  const calc=active?.calc&&meterAt(active.calc,stage?.id)
  const opts=useMemo(()=>active?.calc?pickOptions(s,active.id,stage?.id):[],[t,active?.id,stage?.id])
  const other=opts.filter(v=>!v.owner&&(v.part||!tags.none&&!tags.list.length)&&v.title.toLocaleLowerCase('fi').includes(query.toLocaleLowerCase('fi')))
  const targetTitle=(active?.label||'Uusi lasku')+(stage?' › '+stage.label:active?.calc?.parts?.length?' › Lopputulos':'')

  const picked=rows.filter(n=>checked.includes(n.id))
  const {errors,dirty,reader}=useMemo(()=>{
    const original=new Map(base.nodes.map(n=>[n.id,n]))
    const dirty=new Set(t.nodes.filter(n=>original.get(n.id)!==n))
    const errors=new Map<string,string>()
    for(const n of dirty)if(!n.archived||n.calc&&!original.get(n.id)?.archived){
      const issue=rowIssue(s,n)
      if(issue)errors.set(n.id,issue)
    }
    return {errors,dirty,reader:makeReader(s)}
  },[s,t,base])
  const bad=[...errors.keys()][0]
  const session=history.current
  useLayoutEffect(()=>save.sync(bad,()=>{
    session.past=[];session.future=[];session.key=undefined
    dialog.current?.close();review(undefined);editTags(undefined);check([]);edit(undefined)
    pinTo(undefined);formula(false);setSearchBase(gridBase(store.tree))}),[t,bad,store.tree])
  useEffect(()=>{
    try{localStorage.setItem('tahti-list-width',String(split))}catch{/* transient layout */}
  },[split])
  useEffect(()=>{if(pin&&!pinned){formula(false);pinTo(undefined)}},[pin,pinned])
  useEffect(()=>{
    // Shortcuts work immediately after loading and after a click outside form controls.
    function handle(e:KeyboardEvent){
      if(e.target!==document.body||e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
      if(['p','f'].includes(e.key.toLowerCase())){e.preventDefault();toggle(e.key.toLowerCase()==='f')}
      if(e.key==='Escape'&&picking)leavePick()
    }
    document.addEventListener('keydown',handle)
    return ()=>document.removeEventListener('keydown',handle)
  })
  function adjust(v:number){resize(Math.min(64,Math.max(34,Math.round(v))))}
  function locate(o:Pick){
    search('');filter();showDetail(false)
    requestAnimationFrame(()=>{
      const chip=Array.from(grid.current?.querySelectorAll<HTMLButtonElement>('.pick-chip')??[]).find(el=>el.dataset.source===o.source)
      chip?.focus({preventScroll:true});chip?.scrollIntoView({block:'center'})
    })
  }
  function leavePick(){
    if(fx&&fxRef.current)fxRef.current.keep()
    else stopPick()
  }
  function stopPick(){
    if(!picking)return
    lastChange.current=null
    if(grid.current)pickScroll.current={id:pin!,top:grid.current.scrollTop,left:grid.current.scrollLeft,query,tags}
    formula(false);pinTo(undefined);drag(false);flash('');warn('')
    const saved=beforePick.current
    setTags(saved.tags);search(saved.query)
    select(pin!);showDetail(true)
    restoreScroll.current=saved
  }
  function toggle(asFormula=false,id:string|undefined=part,forceOpen=false){
    if(!active?.calc){warn('Valitse laskettu mittari tai luo uusi lasku.');return}
    id=id||undefined
    if(picking&&id===stage?.id&&!forceOpen){
      if(asFormula&&fx){fxRef.current?.submit();return}
      if(!asFormula){stopPick();return}
    }
    activate(id);formula(asFormula);inspect(true);warn('');flash('')
    showDetail(asFormula)
    if(!picking){
      beforePick.current={tags,query,top:grid.current?.scrollTop??0,left:grid.current?.scrollLeft??0}
      pinTo(active.id);select(active.id);check([]);setSearchBase(t)
      const saved=pickScroll.current,same=saved.id===active.id
      search(same?saved.query:'');setTags(same?saved.tags:{list:[]})
      restoreScroll.current=same?saved:{left:0,top:0}
    }
    if(!asFormula)requestAnimationFrame(()=>holder.current?.focus({preventScroll:true}))
  }
  // A second tap must restore custom periods and even unrounded shares exactly.
  const lastChange=useRef<{id:string,part?:string,source:string,before:Meter,after:Tree}|null>(null)
  function take(opt:Pick){
    if(!pinned||!pinned.calc||opt.blocked||!calc)return
    if(fx){fxRef.current?.insert(opt);if(phone)showDetail(true);return}
    try{
      const last=lastChange.current
      const restore=last&&last.id===pinned.id&&last.part===stage?.id&&last.source===opt.source&&
        last.after===t
      const changed=restore?last.before:toggleInput(calc,opt,opts)
      const value=putMeter(pinned.calc,stage?.id,changed)
      const next=updateNode(t,calculated(pinned,value))
      lastChange.current=restore?null:{id:pinned.id,part:stage?.id,source:opt.source,before:calc,after:next}
      commit(next)
      flash((calc.inputs.length>changed.inputs.length?'Poistettu':'Valittu')+' · '+opt.title+' · '+opt.kind)
    }catch(e){warn(errorText(e))}

  }
  function tokens(options:Pick[]){
    return options.map(opt=><PickButton key={opt.source} item={opt} onPick={take}
      amount={calc?.inputs.filter(v=>v.source===opt.source).length??0}/>)
  }
  function extraPick(o:Pick){return <tr key={o.source} data-local={!!o.part}><td><div className="pick-title"><Calculator size={15}/><span>{o.title}</span></div></td><td><div className="pick-items">{tokens([o])}</div></td></tr>}
  function pickRow(n:Node){
    const options=rowPicks(n,opts)
    const target=n.id===active.id
    return <tr key={n.id} data-id={n.id} data-active={target} style={style(t,n)}>
      <td><div className="pick-title"><SymbolIcon t={t} n={n} size={16}/><span>{n.label}</span></div></td>
      <td><div className="pick-items">{target?<span>Muokattava mittari</span>:tokens(options)}</div></td>
    </tr>
  }
  useEffect(()=>{
    if(!studio&&!save.error||!changed)return
    const warnExit=(e:BeforeUnloadEvent)=>e.preventDefault()
    window.addEventListener('beforeunload',warnExit)
    return ()=>window.removeEventListener('beforeunload',warnExit)
  },[studio,save.error,changed])

  useLayoutEffect(()=>{
    const area=pane.current?.querySelector<HTMLElement>('.detail-scroll')
    if(!area)return
    const panel=jump?.id===active?.id?jump?.panel:mode==='input'?'input':mode==='visibility'?'place':undefined
    const block=panel&&area.querySelector<HTMLElement>('[data-panel="'+panel+'"]')
    if(panel==='repeat'&&block?.matches('button.edit-entry'))block.click()
    else if(block)area.scrollTop+=block.getBoundingClientRect().top-area.getBoundingClientRect().top
    else area.scrollTop=0
  },[active?.id,jump,side,mode])
  function commit(value:Tree,key?:string){
    if(value===t)return
    if(!picking&&(active&&tagMatch(active,tags)&&!tagMatch(treeNode(value,active.id),tags)||
      picked.some(n=>!tagMatch(treeNode(value,n.id),tags))))filter()
    if(!key||session.key!==key){
      session.past=[...session.past.slice(-79),{t,selected:active?.id??''}]
    }
    session.future=[];session.key=key
    setTree(value);warn('');flash('');ask(false)
  }
  function changeSelection(id:string,panel?:Jump){
    if(id!==selected){select(id);activate(undefined);go(undefined)}
    if(panel){inspect(true);showDetail(true);go({panel,id})}
  }
  function reveal(id:string,col?:DataColumn,next=t){
    const target=treeNode(next,id)
    if(picking){formula(false);pinTo(undefined);drag(false);flash('')}
    if(!tagMatch(target,tags))filter()
    if(query&&!rows.some(n=>n.id===id))search('')
    check([]);changeSelection(id)
    requestAnimationFrame(()=>{
      const tr=Array.from(grid.current?.querySelectorAll('tr')??[]).find(el=>el.dataset.id===id)
      if(phone&&col==='label'){
        showDetail(true)
        requestAnimationFrame(()=>{const name=pane.current?.querySelector<HTMLInputElement>('.detail-name input');name?.focus({preventScroll:true});name?.select()})
        return
      }
      const area=grid.current
      if(tr&&area){
        const {top,bottom}=tr.getBoundingClientRect(),box=area.getBoundingClientRect()
        area.scrollTop+=Math.min(0,top-box.top-36)||Math.max(0,bottom-box.bottom)
      }
      const input=col&&tr?.querySelector<HTMLInputElement>('[data-col='+col+']')
      if(input){input.focus();input.select()}
    })
  }
  function undo(redo=false){
    const item=(redo?session.future:session.past).pop()
    if(!item)return
    ;(redo?session.past:session.future).push({t,selected})
    session.key=undefined
    edit(undefined);ask(false);warn('');setTree(item.t);select(item.selected);flash('')
  }
  function remove(){
    const targets=picked.length?picked:active?[active]:[]
    if(!targets.length)return
    try{review(planRemoval(s,targets.map(n=>n.id)))}catch(e){review(errorText(e))}
  }
  function saveStudio(){
    if(fx){warn('Vahvista kaava tai jätä se ensin luonnokseksi.');return}
    if(!changed||cell&&notice)return
    if(bad){reveal(bad);inspect(true);warn(errors.get(bad)!);return}
    const nodes=t.nodes.map(n=>{
      const label=n.label.trim()
      return label===n.label?n:{...n,label,field:n.field&&{...n.field,label},calc:n.calc&&{...n.calc,label}}
    })
    exit({...t,nodes})
  }
  function visitDraft(){
    if(!bad)return
    if(picking)stopPick()
    search('');filter();check([]);activate(undefined)
    changeSelection(bad,treeNode(t,bad)?.calc?'sources':'input')
  }
  function add(kind:'sibling'|'copy'|'calc'){
    if(picking)return
    const item=fresh()
    const original=kind==='copy'&&active?duplicateRow(active,item.id):{...item,tags:tags.list,tone:active?rootOf(t,active):undefined}
    const n=kind==='calc'?calculated(original,emptyMeter('')):original
    const order=all.map(v=>v.id)
    order.splice(active?order.indexOf(active.id)+1:order.length,0,n.id)
    const next={...insertNode(t,n,active?.id),gridOrder:order}
    commit(next)
    reveal(n.id,'label',next)
    go({id:n.id,panel:n.calc?'sources':'input'})
  }
  function keyboard(e:React.KeyboardEvent){
    const ctrl=e.ctrlKey||e.metaKey,k=e.key.toLowerCase(),el=e.target as HTMLInputElement
    if(showTools||e.nativeEvent.isComposing)return
    if(fx&&ctrl&&['z','y'].includes(k))return
    if(k==='escape'&&picking){e.preventDefault();leavePick();return}
    if(!ctrl&&!e.altKey&&['p','f'].includes(k)&&!e.repeat&&!el.matches('input:not([inputmode=decimal]),textarea,select,[contenteditable=true]')){
      e.preventDefault();toggle(k==='f');return
    }
    if(ctrl&&['z','y','s'].includes(k)&&!(k!=='s'&&(el===searchBox.current||el.closest('.batch-tools')))){
      e.preventDefault()
      if(k==='s'){if(studio)saveStudio();else el.blur()}
      else undo(k==='y'||e.shiftKey)
      return
    }
    if(ctrl&&k==='enter'){e.preventDefault();add('sibling');return}
    if(!ctrl&&k==='/'&&!el.matches('input,textarea,select')){e.preventDefault();searchBox.current?.focus();return}
    if(!el.dataset.col||mode!=='score'&&k==='tab')return
    if(k==='escape'){e.preventDefault();el.blur();return}
    if(!['enter','tab','arrowup','arrowdown'].includes(k))return
    const all=Array.from(grid.current!.querySelectorAll<HTMLInputElement>('input[data-col]:not([disabled])')).filter(x=>k==='tab'||x.dataset.col===el.dataset.col)
    const next=all[all.indexOf(el)+(e.shiftKey||k==='arrowup'?-1:1)]
    if(!next)return
    e.preventDefault();next.focus();next.select()
  }
  function field(n:Node,col:DataColumn,v:string,disabled=false){
    const editing=cell?.id===n.id&&cell.col===col
    const u=col==='goal'?timeUnitFor(n):undefined
    return <input data-col={col} title={col==='label'?n.calc?n.label+' · Muokkaa nimeä kaksoisnapsauttamalla':n.label:undefined}
      onMouseDown={e=>{
        if(col==='label'&&n.calc&&e.detail===1&&document.activeElement!==e.currentTarget){
          e.preventDefault();changeSelection(n.id,'sources');holder.current?.focus({preventScroll:true})
        }
      }} aria-label={columnNames[col]+' · '+(n.label||'Uusi rivi')} autoComplete="off" disabled={disabled}
      inputMode={col==='label'||u?'text':'decimal'} value={editing?cell.value:u&&n.goal!=null?timeText(n.goal,u):v} spellCheck={false} placeholder={col==='label'?'Nimeä rivi':'–'}
      onFocus={e=>{changeSelection(n.id);e.currentTarget.select()}}
      onBlur={()=>{edit(undefined);session.key=undefined}}
      onChange={e=>{
        const text=e.currentTarget.value
        edit({id:n.id,col,value:text})
        const key=n.id+col
        const start=session.key===key?session.past.at(-1)?.t:t
        try{
          commit(putValue(start??t,n.id,col,text),key)
        }catch(err){
          // Never save a partially typed number (e.g. 36 from an invalid 366).
          if(start&&start!==t){session.past.pop();session.key=undefined;setTree(start)}
          warn(errorText(err)+' Alkuperäinen arvo säilyy.')
        }
      }}
      onPaste={e=>{
        const content=e.clipboardData.getData('text/plain')
        if(!/[\n\t]/.test(content))return
        e.preventDefault()
        try{
          if(mode!=='score'&&content.includes('\t'))throw Error('Siirry Pisteytys-näkymään, kun liität useita sarakkeita.')
          const next=pasteCells(t,rows.slice(rows.indexOf(n)).map(r=>r.id),col,content)
          if(next.nodes.some(o=>(o.calc?.scale||!o.calc&&!treeNode(t,o.id)?.goal)&&!!o.goal))throw Error('Aseta tavoite erilliselle mittarille.')
          commit(next);edit(undefined)
        }catch(err){warn(errorText(err))}
      }}/>
  }

  function row(n:Node){
    const error=errors.get(n.id)
    const val=error||!scoreEnabled(t,n)?undefined:reader.sample('score:'+n.id,date)
    const method=n.method??'sum',isBlend=method==='blend'
    const label=n.label||'Uusi rivi',u=timeUnitFor(n)
    return <tr key={n.id} data-id={n.id} data-calculated={!!n.calc} data-active={active===n} data-edited={dirty.has(n)} data-issue={!!error}
      style={style(t,n)} onClick={()=>{if(active!==n)select(n.id)}}>
      <td><input type="checkbox" aria-label={'Valitse · '+label} checked={checked.includes(n.id)} onChange={()=>check(checked.includes(n.id)?checked.filter(k=>k!==n.id):[...checked,n.id])}/></td>
      <td><div className="row-name">
        <button className="row-symbol" title={n.calc?'Avaa laskenta':'Avaa kirjaustapa'} aria-label={'Avaa kortti · '+label} onClick={()=>changeSelection(n.id,n.calc?'sources':'input')}><SymbolIcon n={n} t={t} size={16}/></button>
        {phone?<button className="mobile-name" title={label} onClick={()=>changeSelection(n.id,n.calc?'sources':'input')}>{label}</button>:field(n,'label',n.label)}
        {n.calc&&!phone&&<button className="fx" onClick={()=>changeSelection(n.id,'sources')} title={desc(n)} aria-label={'Lasku · '+label}><Calculator size={13}/></button>}
        {error&&<span title={error}><CircleAlert size={14}/></span>}
      </div></td>
      <td><button className="tag-button" aria-label={'Tunnisteet · '+label} title={n.tags?.join(', ')||'Lisää tunniste'} onClick={()=>editTags([n.id])}><Hash size={14}/>{n.tags?.length||''}</button></td>
      {isBlank(n)?<td colSpan={blankList?1:columns[mode].length}><div className="empty-choices">
        <button onClick={()=>{commit(updateNode(t,{...n,...controlFields(n,'slider')}));changeSelection(n.id,'input')}}><SlidersHorizontal size={14}/>Kirjaan itse</button>
        <button onClick={()=>{commit(updateNode(t,calculated(n,emptyMeter(n.label))));changeSelection(n.id,'sources')}}><Calculator size={14}/>Lasketaan</button>
      </div></td>:mode!=='score'?<ExtraCells n={n} t={t} mode={mode} commit={commit} old={treeNode(base,n.id)} open={panel=>changeSelection(n.id,panel)}/>:!n.calc&&!n.goal?
        <td colSpan={5}><div className="empty-choices"><button onClick={e=>{
          e.stopPropagation();addInstrument(s,n,commit,(id,next)=>{reveal(id,undefined,next);changeSelection(id,'sources')})
        }}><Plus size={14}/>Luo mittari tästä</button></div></td>:n.calc?.scale?<><td colSpan={4}><div className="empty-choices">
          <button onClick={()=>changeSelection(n.id,'sources')}><ChartSpline size={15}/> Pistekäyrä · {n.calc.inputs[0]?.period??1} pv</button></div></td>
          <td><b className="row-score">{round(val)}</b></td></>:<>
      <td><div className="row-target" data-time={!!u} data-long={str(n.goal).length>3}>
        <button className="compare" aria-label={'Tavoiteraja · '+label} title={ruleNames[rule(n)]} onClick={()=>changeSelection(n.id,'range')}>{n.goal?marks[rule(n)]:'+'}</button>
        {field(n,'goal',str(n.goal))}
        {!u&&<span title={unit(n)}>{unit(n)}</span>}
      </div></td>
      <td>{isBlend?<button className="grid-mini" onClick={()=>changeSelection(n.id,'range')}><ChartSpline size={17}/> Jaksot</button>:
        <div className="row-target days">{field(n,'period',n.goal||n.period!=null?str(periodDays(n)):'')}<span>pv</span></div>}</td>
      <td><div className="agg">{aggregations.map(([key,title],i)=><button key={key} aria-label={title+' · '+label} title={title}
        aria-pressed={!!(n.goal||n.period!=null||method==='blend')&&(key===method||method==='today'&&key==='sum')} onClick={()=>{
          if(method!==key||!n.method)commit(updateNode(t,changeMethod(!n.goal&&key==='blend'?quickGoal(n):n,key)))
          changeSelection(n.id,key==='blend'?'range':undefined)
        }}>{i===2?<ChartSpline size={14}/>:i===0?'Σ':'KA'}</button>)}</div></td>
      <td><button className="grid-curve" aria-label={'Pistekäyrä · '+label} onClick={()=>changeSelection(n.id,scoreEnabled(t,n)?'score':'range')}>
        {scoreEnabled(t,n)?<MiniCurve n={n}/>:<span className="dash">–</span>}</button></td>
      <td><b className="row-score">{round(val)}</b></td></>}
    </tr>
  }

  const filters=<div className="grid-filter">
      <button aria-pressed={!tags.list.length&&!tags.none} onClick={()=>{filter();check([])}}>Kaikki <b>{all.length}</b></button>
      {tags.list.length>1&&<button className="tag-logic" aria-label="Vaadi kaikki tunnisteet" aria-pressed={!!tags.every} onClick={()=>setTags({...tags,every:!tags.every})}>{tags.every?'Kaikki valitut':'Jokin valituista'}</button>}
      {allTags(t).map(tag=>{
        const item=all.find(n=>n.label===tag&&n.tags?.includes(tag))
        const sample=item??all.find(n=>n.tags?.includes(tag))
        return <button key={tag} style={sample?style(t,sample):undefined} aria-pressed={tags.list.includes(tag)} onClick={()=>{
          setTags({list:tags.list.includes(tag)?tags.list.filter(k=>k!==tag):[...tags.list,tag],every:tags.every});check([])
        }}>
          {item?<SymbolIcon t={t} n={item} size={16}/>:<TagIcon size={15}/>}<span>{tag}</span></button>
      })}
      <button aria-pressed={!!tags.none} onClick={()=>{setTags({list:[],none:!tags.none});check([])}}>Ei tunnisteita</button>
    </div>
  const moreButton=compact?<button className="grid-icon workspace-more" aria-label="Seurattavien lisätoiminnot"
    aria-haspopup="dialog" data-issue={!!(bad||save.error)} onClick={()=>tools(true)}><Ellipsis size={20}/></button>:null
  return <div className="goal-workspace" data-formula={fx} data-side={detail&&active?'detail':'list'} data-picking={picking} tabIndex={-1} ref={holder} onKeyDown={keyboard} onDragEnd={()=>drag(false)} onBlurCapture={()=>session.key=undefined}
    onPointerUp={()=>{if(session.key?.startsWith('detail-')||session.key?.startsWith('goal-'))session.key=undefined}}>
    <dialog ref={dialog} className="remove-goals" aria-labelledby="remove-title" onClose={()=>review(undefined)} onKeyDown={e=>e.stopPropagation()}>
      {typeof removal==='string'?<>
        <h2 id="remove-title">Kortti on käytössä</h2><p>{removal}</p>
        <button className="secondary" onClick={()=>dialog.current?.close()}>Sulje</button>
      </>:removal&&<>
        <h2 id="remove-title">{removal.removed.length===1?'Poistetaanko kortti?':'Poistetaanko '+removal.removed.length+' korttia?'}</h2>
        <p className="remove-names">{removal.removed.map(n=>n.label||'Uusi rivi').join(' · ')}</p>
        {!!removal.trackCount&&<p>Myös niihin liittyvät seurantakortit poistuvat ({removal.trackCount} kpl).</p>}
        <p>Kirjaukset säilyvät tallessa. Poistetun kortin tilastot eivät enää näy. Voit kumota poiston tässä näkymässä.</p>
        <div className="line"><button className="secondary" onClick={()=>dialog.current?.close()}>Peruuta</button>
          <button className="primary" onClick={()=>{
            try{
              commit(planRemoval(s,removal.removed.map(n=>n.id)).tree)
              check([]);edit(undefined);dialog.current?.close()
            }catch(error){review(errorText(error))}
          }}><Trash2 size={16}/>Vahvista poisto</button></div>
      </>}
    </dialog>
    {compact&&showTools&&<Sheet title="Seurattavat" close={()=>tools(false)}>
      <div className="workspace-menu">
        {save.error?<p role="alert">{save.error}</p>:bad?
          <button className="textbtn" onClick={()=>{tools(false);visitDraft()}}><CircleAlert size={16}/>Jatka luonnosta</button>:
          <p className="sub">{save.saved?'Muutokset tallennettu':'Muutokset tallentuvat automaattisesti.'}</p>}
        <button className="listrow" disabled={fx||!session.past.length} onClick={()=>{undo();tools(false)}}><Undo2 size={18}/>Kumoa</button>
        <button className="listrow" disabled={fx||!session.future.length} onClick={()=>{undo(true);tools(false)}}><Redo2 size={18}/>Tee uudelleen</button>
        {detail&&<button className="listrow" onClick={()=>exit()}><LayoutGrid size={18}/>Kortit</button>}
      </div>
    </Sheet>}
    {!compact&&<div className="grid-top">
      <button className="grid-back" onClick={()=>studio&&changed?ask(!cancel):exit()}><ArrowLeft size={17}/>{studio?'Asetukset':'Kortit'}</button>
      <h1>Seurattavat</h1>
      {!studio&&(bad&&!save.error?<button className="save-state" data-issue="true" onClick={visitDraft} title="Keskeneräiset muutokset säilyvät tässä välilehdessä">Luonnos</button>:
        <span className="save-state" data-issue={!!save.error} role="status">{save.error||(save.saved?'Tallennettu':'Automaattinen tallennus')}</span>)}

      <div className="grid-spacer"/>
      {!cancel&&<div className="grid-toggle mode-switch">{(Object.keys(modes) as Mode[]).map(v=><button key={v} aria-pressed={mode===v} onClick={()=>{
        leavePick();view(v);check([]);go({id:active?.id,panel:v==='visibility'?'place':v==='input'?'input':active?.calc?'sources':'range'})
        if(grid.current)grid.current.scrollLeft=0
      }}>{modes[v]}</button>)}</div>}
      <div className="grid-spacer"/>
      {cancel?<><strong>Hylätäänkö muutokset?</strong><button className="textbtn" onClick={()=>ask(false)}>Jatka</button><button className="secondary" onClick={()=>exit()}>Hylkää muutokset</button></>:<>
        <button className="grid-icon" title="Kumoa (Ctrl + Z)" aria-label="Kumoa" disabled={fx||!session.past.length} onClick={()=>undo()}><Undo2 size={18}/></button>
        <button className="grid-icon" title="Tee uudelleen (Ctrl + Y)" aria-label="Tee uudelleen" disabled={fx||!session.future.length} onClick={()=>undo(true)}><Redo2 size={18}/></button>
        <button className="secondary" disabled={picking} onClick={()=>add('calc')}><Calculator size={16}/> Uusi lasku</button>
        {studio&&<button className="primary" disabled={!changed||fx} onClick={saveStudio}><Check size={17}/>Siirrä asetuksiin</button>}
      </>}
    </div>}
    {compact&&save.error&&!failed&&<div className="mobile-notice" role="alert"><CircleAlert size={16}/>{save.error}</div>}
    {!studio&&bad&&bad!==active?.id&&!picking&&<button className="pending-row" onClick={visitDraft}><CircleAlert size={15}/>Muutokset odottavat tämän kortin viimeistelyä · {treeNode(t,bad)?.label||'Uusi rivi'}</button>}
    {phone&&detail&&notice&&<button className="mobile-notice" onClick={()=>warn('')}><span role="alert">{notice}</span><X size={15}/></button>}
    {compact?<div className="mobile-filters">
      <button className="grid-icon" aria-label="Kortit" title="Kortit" onClick={()=>exit()}><LayoutGrid size={18}/></button>
      {filters}
      {moreButton}
    </div>:filters}
    {tagIds&&<TagEditor t={t} ids={tagIds} close={()=>editTags(undefined)} commit={commit}/>}
    {!studio&&<Dock><div className="workspace-tools">
      {store.prefs.story&&<button className="desktop-challenge" onClick={challenge}>Viikkohaaste</button>}
      {picking?<><span className="pick-path" title={targetTitle}>{targetTitle}</span><b>{calc?.inputs.length??0}</b></>:<>
        <button className="mobile-list" aria-pressed={!detail} onClick={()=>showDetail(false)}><ArrowLeft size={16}/>Lista</button>
        <button className="mobile-list" aria-label="Uusi kortti" onClick={()=>add('sibling')}><Plus size={16}/>Kortti</button>
        <button className="mobile-list" aria-label="Uusi lasku" onClick={()=>add('calc')}><Calculator size={16}/>Lasku</button>
      </>}
      <button className="mobile-list" disabled={!active} aria-pressed={detail} onClick={()=>{if(!fx)stopPick();showDetail(true)}}>Korttiin →</button>
      <div className="dock-end"><button className="secondary" disabled={picking} onClick={()=>add('sibling')}><Plus size={16}/>Uusi kortti</button></div>
    </div></Dock>}
    <div ref={splitRef} className={'grid-split'+(side?'':' no-detail')} style={{'--split':split+'%'} as React.CSSProperties}>
      <div className="grid-table" data-mode={picking?'pick':mode}>
        {picking&&<div className="pick-context"><MousePointer2 size={15}/><span>{targetTitle}</span><b>{calc?.inputs.length??0} valittu</b></div>}
        <div className="grid-toolbar">
          {phone&&!picking&&!picked.length&&<select className="mobile-mode" aria-label="Taulukon sarakkeet" value={mode} onChange={e=>{
            view(e.target.value as Mode);go(undefined);if(grid.current)grid.current.scrollLeft=0
          }}>{(Object.keys(modes) as Mode[]).map(k=><option key={k} value={k}>{modes[k]}</option>)}</select>}
          {!picking&&(picked.length>0||active)&&<button className="bar-add remove-goal" title={picked.length?'Poista valitut kortit':'Poista valittu kortti'} onClick={remove}><Trash2 size={15}/>Poista</button>}
          {picked.length?<MassEdit key={mode} mode={mode} nodes={picked} t={t} commit={commit} clear={()=>check([])} warn={warn}/>:<>
            <label className="grid-search"><Search size={16}/><input ref={searchBox} placeholder="Hae rivejä" aria-label="Hae rivejä" value={query} onChange={e=>{setSearchBase(t);search(e.target.value)}}/>
             {query?<button aria-label="Tyhjennä haku" onClick={()=>search('')}><X size={15}/></button>:<kbd>/</kbd>}</label>
            <span className="row-count">{rows.length} riviä</span>
            <div className="grid-spacer"/>
            {picking?<button className="bar-add new" onClick={leavePick}><MousePointer2 size={15}/>{fx?'Kaavatila':'Poiminta'} <kbd>Esc</kbd></button>:<>
              <button className="bar-add" title="Kopioi rivi" disabled={!active} onClick={()=>add('copy')}><Copy size={15}/>Kopioi rivi</button>
              <button className="bar-add new" onClick={()=>add('sibling')}><Plus size={16}/>Lisää rivi</button>
            </>}
          </>}
          {!picking&&<button className="grid-icon pane-button" aria-label={side?'Piilota tiedot':'Näytä tiedot'} title={side?'Piilota tiedot':'Näytä tiedot'} onClick={()=>inspect(!side)}>{side?<PanelRightClose size={18}/>:<PanelRightOpen size={18}/>}</button>}
        </div>
        <div className="table-window" ref={grid} tabIndex={0} role="region" aria-label={picking?'Lähteiden valinta':'Seurattavien taulukko'}>
          {picking?<table className="pick-table" aria-label="Poimittavat tiedot">
            <colgroup><col style={{width:'31%'}}/><col/></colgroup>
            <thead><tr><th>Kortti</th><th>Poimittavat tiedot</th></tr></thead>
            <tbody>{other.filter(o=>o.part).map(extraPick)}{rows.map(pickRow)}{other.filter(o=>!o.part).map(extraPick)}</tbody>
          </table>:<table aria-label="Muokattavat kortit">
            <colgroup>{['tick','title','hash',...(blankList?['empty']:columns[mode])].map(k=><col key={k} className={'col-'+k}/>)}</colgroup>

            <thead><tr><th><input type="checkbox" aria-label="Valitse näkyvät rivit" disabled={!rows.length} checked={!!rows.length&&picked.length===rows.length} onChange={()=>check(picked.length===rows.length?[]:rows.map(n=>n.id))}/></th>
              <th>Kortti</th><th title="Tunnisteet">#</th>{blankList?<th className="empty-heading">Mistä arvo saadaan?</th>:headers[mode].map(h=><th key={h} title={h==='Tapa'?'Summa, keskiarvo tai painotetut jaksot':h}>{h}</th>)}</tr></thead>
            <tbody>{visibleRows.map(row)}</tbody>
          </table>}
          {!all.length?<p className="grid-empty">Ei vielä kortteja. <button className="textbtn" onClick={()=>add('sibling')}>Lisää ensimmäinen rivi</button></p>:!rows.length&&(!picking||!other.length)&&<p className="grid-empty">Ei osumia. <button className="textbtn" onClick={()=>{search('');filter()}}>Näytä kaikki</button></p>}
        </div>
        <div className="grid-foot" role="status">
          {notice?<button onClick={()=>warn('')}>{notice}<X size={14}/></button>:picking?<span>{lastPick||'Valitse tieto tai vedä se oikealle.'}</span>:bad?
            <button className="grid-error" onClick={visitDraft}><CircleAlert size={15}/>{treeNode(t,bad)?.label||'Uusi rivi'} · {errors.get(bad)}</button>:
            mode==='input'?<span>Liuku · vaihteluväli · numero · määrä · kyllä/ei · valinta · monivalinta · ajanotto</span>:mode==='visibility'?<span>Tänään näyttää oman kortin. Päivän tavoitteet kerryttävät viikkohaasteen pisteitä.</span>:
            <><span><kbd>Tab</kbd> eteen</span><span><kbd>Enter</kbd> alas</span><span>Σ summa · KA keskiarvo</span><span className="paste-tip"><kbd>Ctrl V</kbd> nimi · tavoite · pv</span></>}
          <div className="grid-spacer"/><strong>{studio&&changed?'Tallentamattomia muutoksia':dateLabel(date)}</strong>
        </div>
      </div>
      {side&&<>
        <div role="separator" aria-label="Palstojen leveys" aria-orientation="vertical" aria-valuenow={split} aria-valuemax={64} aria-valuemin={34} tabIndex={0} className="resize-grip"
          onDoubleClick={()=>adjust(51)}
          onPointerDown={e=>e.currentTarget.setPointerCapture(e.pointerId)}
          onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId)){
            const r=splitRef.current!.getBoundingClientRect();adjust(100*(e.clientX-r.left)/r.width)
          }}}
          onKeyDown={e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();adjust(split+(e.key==='ArrowRight'?2:-2))}}}>
          <GripVertical size={17}/></div>
        <aside ref={pane} className="grid-aside" data-dragging={dragging} style={active?style(t,active):undefined}
          onDragOver={e=>{if(picking&&e.dataTransfer.types.includes(dragType)){e.preventDefault();e.dataTransfer.dropEffect='copy';drag(true)}}}
          onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Element))drag(false)}}
          onDrop={e=>{
            e.preventDefault();drag(false)
            const src=e.dataTransfer.getData(dragType)
            const opt=opts.find(v=>v.source===src)
            if(opt)take(opt)
          }}>
          {active?<Side key={active.id} more={moreButton} s={s} n={active} date={date} old={treeNode(base,active.id)} issue={errors.get(active.id)} controls={{locate,picking,toggle:id=>toggle(false,id??''),part:stage?.id,activate,showList:phone?()=>showDetail(false):undefined,opts,warn,fx:picking&&fx,fxRef,openFx:id=>toggle(true,id??'',true)}} commit={commit} show={(id,next)=>{reveal(id,undefined,next);showDetail(true)}}/>:<p className="grid-empty">{all.length?'Valitse rivi taulukosta.':'Lisää rivi omaa kirjausta varten tai luo lasku muista arvoista.'}</p>}
        </aside>
      </>}
    </div>
  </div>
}
