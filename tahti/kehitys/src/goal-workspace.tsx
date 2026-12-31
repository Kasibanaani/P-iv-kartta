import {instrument,splitTarget} from './instruments.ts'
import type {FormulaHandle} from './formula-editor.tsx'
import {boardOf,onBoard,toggleCard} from './board.ts'
import {timed} from './duration.ts'
import {type Pick,allTags,orderedRows,gridBase,emptyMeter,pickOptions,rowPicks,archiveOne,addInput,combined,calculated} from './composition.ts'
import {type PickControls,SourceTable,Tags,References,PickButton,dragType} from './source-table.tsx'
import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {planRemoval} from './remove-goals.ts'
import {Trash2,ArrowLeft,Tags as TagIcon,GripVertical,MousePointer2,ChartSpline,Check,CircleAlert,Copy,PanelRightClose,PanelRightOpen,Plus,Redo2,Search,SlidersHorizontal,Table2,Undo2,X,Archive,Timer,MousePointerClick,ListChecks,List,Hash,Calculator} from 'lucide-react'
import {reorder,isBlank,type Data,type Tree,type Node,type Place,treeNode,scoreEnabled,rootOf,evaluate,periodDays,round,place,amountText,goalValue} from './tree.ts'
import {type DataColumn,changePeriod,changeMethod,changeTarget,quickGoal,updateNode,putValue,rowIssue,duplicateRow,insertNode,pasteCells,setQuickRing} from './goal-table.ts'
import {makeReader} from './meters.ts'
import {canMark} from './views.ts'
import {summaries} from './entries.ts'
import {MetricInputs,controls,controlOf,controlFields,fresh,sentence} from './metric-edit.tsx'
import {GoalCurve} from './goal-controls.tsx'
import {WindowCurve} from './window-curve.tsx'
import {windows} from './windows.ts'
import {ringIds} from './rings.ts'
import {SymbolIcon,MiniCurve} from './history.tsx'
import {SymbolPicker} from './symbols.tsx'
import {colors,Gauge} from './ui.tsx'
import {dateLabel,areas,titles} from './model.ts'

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
  visibility:['am','day','pin','today','quick','mark']
}
const headers={score:['Tavoite','Jakso','Tapa','Käyrä','Pisteet'],input:['Kirjaustapa','Päivän arvo','Aion','Ajastin'],visibility:['Aamu','Päivä','Tavoitelista','Tänään','Päivän mittari','Kuittaus']}
const aggregations=[['sum','Summa'],['mean','Keskiarvo'],['blend','Painotettu']] as const
const desc=(n:Node)=>n.calc?.scale?'Pisteytys':n.calc?({weighted:'Painotus',raw:'Arvo',formula:'Kaava',default:'Oletus'})[n.calc.method]:names[controlOf(n)]
const unit=(n:Node)=>n.field?.unit??(n.method==='mean'||n.method==='blend'?'%':'pv')
const style=(t:Tree,n:Node)=>({'--accent':colors[rootOf(t,n)],'--branch':colors[rootOf(t,n)]} as React.CSSProperties)
const columnNames={label:'Nimi',goal:'Tavoite',period:'Päiviä'}
const str=(v?:number)=>v==null?'':String(v).replace('.',',')
const errorText=(e:unknown)=>e instanceof Error?e.message:'Tarkista arvo.'
type Edit=(value:Tree,group?:string)=>void
type Jump='sources'|'repeat'|'input'|'score'|'symbol'|'range'|'place'
type Props={store:Data,date:string,initial?:string,studio?:boolean,exit:(t?:Tree)=>void}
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
function Side({s,n,old,date,commit,issue,show,controls:pick}:{controls:PickControls,s:Data,n:Node,old?:Node,date:string,commit:Edit,issue?:string,show:(id:string,next:Tree)=>void}){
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
  const header=n.label||'Uusi rivi'
  return <div className="grid-details metric-form">
    <div className="detail-title">
      <Gauge value={result?.score} size={44} color={colors[rootOf(t,n)]}><SymbolIcon n={n} t={t} size={19}/></Gauge>
      <div><small>{isBlank(n)?'Tyhjä kortti':n.calc?'Mittarikortti':'Havaintokortti'}</small><h2 title={header}>{header}</h2></div>
      <div className="detail-shortcuts" hidden={pick.fx}>
        {n.calc&&<button className="grid-icon" title="Laskenta" aria-label="Siirry laskentaan" onClick={()=>jumpTo('sources')}><Calculator size={16}/></button>}
        <button className="grid-icon" title="Näkyvyys ja tunnisteet" aria-label="Näkyvyys ja tunnisteet" onClick={()=>jumpTo('place')}><TagIcon size={16}/></button>
        <button className="grid-icon" title="Kuvake ja väri" aria-label="Kuvake ja väri" onClick={()=>jumpTo('symbol')}><SlidersHorizontal size={16}/></button>
      </div>
      {result?.score!=null&&<b>{round(result.score)} <small>p</small></b>}
    </div>
    {!pick.fx&&issue&&<p className="grid-error" role="alert">{issue}</p>}
    <div className="detail-scroll" data-formula={pick.fx} ref={scroll} key={n.id}>
      {n.calc&&<SourceTable s={s} n={n} date={date} {...pick} issue={issue}
        update={(m,key)=>commit(updateNode(t,calculated(n,m)),key?'detail-'+n.id+'-'+key:undefined)}/>}
      {n.calc&&input}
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
          {n.ceiling!=null&&<label className="edit-line">Yläraja ({unit(n)})<input type="number" step="any" value={n.ceiling} onChange={e=>patch({ceiling:+e.target.value})}/></label>}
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
      {!n.calc&&input}
      <References s={s} n={n} show={show}/>
      <section data-panel="place">
        {!isBlank(n)&&<><h3>Näkyvyys</h3>
        <div className="chips">{(['am','day','home'] as Place[]).map((p,i)=><button key={p} aria-pressed={t[p].includes(n.id)} onClick={()=>commit(place(t,p,n.id))}>{['Aamu','Päivä','Tavoitelista'][i]}</button>)}</div>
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
        <button className="textbtn archive-row" disabled={orderedRows(t).length===1} onClick={()=>confirm?commit(archiveOne(t,n.id)):ask(true)}><Archive size={15}/>{confirm?'Vahvista arkistointi':'Arkistoi kortti'}</button>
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
      {(['am','day','home'] as const).map((p,i)=><td key={p}>
        <button className="grid-switch" aria-label={headers.visibility[i]+' · '+label} aria-pressed={t[p].includes(n.id)} onClick={()=>commit(place(t,p,n.id))}>{t[p].includes(n.id)?<Check size={15}/>:<Plus size={14}/>}</button>
      </td>)}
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
  const [flag,setFlag]=useState<Place|'today'|'plan'|'timer'>(mode==='input'?'plan':'am')
  const [on,setOn]=useState(true)
  const places={am:'Aamu',day:'Päivä',home:'Tavoitelista',today:'Tänään',plan:'Aion',timer:'Ajastin'}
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
    {nodes.some(isBlank)?<span>Valitse ensin kirjaustapa tai laskenta.</span>:<>{mode!=='score'?<>
      <div className="grid-toggle">{(mode==='input'?['plan','timer'] as const:['am','day','home','today'] as const).map(f=><button key={f} aria-pressed={flag===f} onClick={()=>setFlag(f)}>{places[f]}</button>)}</div>
      <div className="grid-toggle">{[true,false].map(v=><button key={String(v)} aria-pressed={v===on} onClick={()=>setOn(v)}>{v?'Päälle':'Pois'}</button>)}</div>
    </>:<>
    <label>Tavoite <input inputMode="decimal" placeholder="–" value={value} onChange={e=>setValue(e.target.value)}/></label>
    <label>Jakso <input inputMode="numeric" placeholder="–" value={period} onChange={e=>setPeriod(e.target.value)}/> pv</label>
    <div className="grid-toggle">{(['sum','mean'] as const).map((k,i)=><button key={k} aria-pressed={method===k} onClick={()=>setMethod(method===k?undefined:k)}>{['Summa','Keskiarvo'][i]}</button>)}</div>
    </>}
    <button className="primary" disabled={mode==='score'&&!value&&!period&&!method} onClick={apply}>Käytä valituille</button></>}
  </div>
}

export function GoalTable({store,date,initial,studio,exit}:Props){
  const [mode,view]=useState<Mode>('score')
  const [base]=useState(()=>gridBase(store.tree))
  const [t,setTree]=useState(base)
  const s:Data=useMemo(()=>({...store,tree:t,scoreRules:undefined}),[store,t])
  const [root,filter]=useState(''),[query,search]=useState('')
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
    try{return Math.min(64,Math.max(34,Number(localStorage.getItem('tahti-list-width'))||46))}catch{return 46}
  })
  const beforePick=useRef({root:'',query:'',top:0})
  const holder=useRef<HTMLDivElement>(null)
  const splitRef=useRef<HTMLDivElement>(null)
  const [side,inspect]=useState(true),[cancel,ask]=useState(false)
  const [notice,warn]=useState('')
  const [selected,select]=useState(()=>initial??orderedRows(base)[0]?.id??'')
  const history=useRef<{past:PageInfo[],future:PageInfo[],key?:string}>({past:[],future:[]})
  const grid=useRef<HTMLDivElement>(null),pane=useRef<HTMLDivElement>(null)
  const searchBox=useRef<HTMLInputElement>(null)
  const [cell,edit]=useState<(Focus&{value:string})>()
  const [jump,go]=useState<{panel:Jump,id?:string}>()
  const changed=t!==base
  const all=useMemo(()=>orderedRows(t),[t])
  const pinned=pin&&all.find(n=>n.id===pin&&n.calc)
  const picking=!!pinned
  const rows=useMemo(()=>{
    const word=query.trim().toLocaleLowerCase('fi')
    return all.filter(n=>(!root||n.tags?.includes(root))&&(!word||(treeNode(searchBase,n.id)??n).label.toLocaleLowerCase('fi').includes(word)))
  },[all,root,query,searchBase])
  const blankList=rows.length>0&&rows.every(isBlank)
  const active=pinned||rows.find(n=>n.id===selected)||rows[0]
  const opts=useMemo(()=>active?.calc?pickOptions(s,active.id):[],[t,active?.id])
  const other=opts.filter(v=>!v.owner&&!root&&v.title.toLocaleLowerCase('fi').includes(query.toLocaleLowerCase('fi')))
  const picked=rows.filter(n=>checked.includes(n.id))
  const {errors,dirty,reader}=useMemo(()=>{
    const original=new Map(base.nodes.map(n=>[n.id,n]))
    const dirty=new Set(t.nodes.filter(n=>original.get(n.id)!==n))
    const errors=new Map<string,string>()
    for(const n of dirty)if(!n.archived){
      const issue=rowIssue(s,n)
      if(issue)errors.set(n.id,issue)
    }
    return {errors,dirty,reader:makeReader(s)}
  },[s,t,base])
  const bad=[...errors.keys()][0]
  const session=history.current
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
    search('');filter('')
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
    formula(false);pinTo(undefined);drag(false);flash('');warn('')
    const saved=beforePick.current
    filter(saved.root);search(saved.query)
    select(pin!)
    requestAnimationFrame(()=>{if(grid.current)grid.current.scrollTop=saved.top})
  }
  function toggle(asFormula=false){
    if(picking){
      if(asFormula&&!fx){formula(true);go({id:active.id,panel:'sources'});return}
      if(asFormula&&fx)fxRef.current?.submit()
      if(!fx)stopPick()
      return
    }
    if(!active?.calc){warn('Valitse laskettu mittari tai luo uusi lasku.');return}
    formula(asFormula)
    beforePick.current={root,query,top:grid.current?.scrollTop??0}
    inspect(true);pinTo(active.id);select(active.id);check([]);warn('');flash('');go({id:active.id,panel:'sources'})
    search('');setSearchBase(t)
    if(!asFormula)requestAnimationFrame(()=>holder.current?.focus({preventScroll:true}))
  }
  function take(opt:Pick){
    if(!pinned||!pinned.calc||opt.blocked)return
    if(fx){fxRef.current?.insert(opt);return}
    const m=pinned.calc
    if(m.method==='weighted'&&m.inputs.length&&m.inputs.every(i=>i.locked)){
      warn('Vapauta paino ennen uuden lähteen lisäämistä.');return
    }
    const items=addInput(m.method==='raw'?[]:m.inputs,opt)
    const value=combined(m,items,opts)
    commit(updateNode(t,calculated(pinned,value)))
    requestAnimationFrame(()=>{
      const area=pane.current?.querySelector<HTMLElement>('.detail-scroll')
      const row=area?.querySelector<HTMLElement>('.drop-source')
      if(area&&row&&row.getBoundingClientRect().bottom>area.getBoundingClientRect().bottom)
        area.scrollTop+=row.getBoundingClientRect().bottom-area.getBoundingClientRect().bottom+10
    })
    flash((m.method==='raw'?'Valittu':'Lisätty')+' · '+opt.title+' · '+opt.kind)
  }
  function tokens(options:Pick[]){
    return options.map(opt=><PickButton key={opt.source} item={opt} onPick={take}
      amount={active?.calc?.inputs.filter(v=>v.source===opt.source).length??0}/>)
  }
  function pickRow(n:Node){
    const options=rowPicks(n,opts)
    const target=n.id===active.id
    return <tr key={n.id} data-id={n.id} data-active={target} style={style(t,n)}>
      <td><div className="pick-title"><SymbolIcon t={t} n={n} size={16}/><span>{n.label}</span></div></td>
      <td><div className="pick-items">{target?<span>Muokattava mittari</span>:tokens(options)}</div></td>
    </tr>
  }
  useEffect(()=>{
    if(!changed)return
    const warnExit=(e:BeforeUnloadEvent)=>e.preventDefault()
    window.addEventListener('beforeunload',warnExit)
    return ()=>window.removeEventListener('beforeunload',warnExit)
  },[changed])
  useLayoutEffect(()=>{
    const area=pane.current?.querySelector<HTMLElement>('.detail-scroll')
    if(!area)return
    const panel=jump?.id===active?.id?jump?.panel:mode==='input'?'input':mode==='visibility'?'place':undefined
    const block=panel&&area.querySelector<HTMLElement>('[data-panel="'+panel+'"]')
    if(block)area.scrollTop+=block.getBoundingClientRect().top-area.getBoundingClientRect().top
    else area.scrollTop=0
  },[active?.id,jump,side,mode])
  function commit(value:Tree,key?:string){
    if(value===t)return
    if(!picking&&root&&active?.tags?.includes(root)&&!treeNode(value,active.id)?.tags?.includes(root))filter('')
    if(!key||session.key!==key){
      session.past=[...session.past.slice(-79),{t,selected:active?.id??''}]
    }
    session.future=[];session.key=key
    setTree(value);warn('');flash('');ask(false)
  }
  function changeSelection(id:string,panel?:Jump){
    if(id!==selected){select(id);go(undefined)}
    if(panel){inspect(true);go({panel,id})}
  }
  function reveal(id:string,col?:DataColumn,next=t){
    const target=treeNode(next,id)
    if(picking){formula(false);pinTo(undefined);drag(false);flash('')}
    if(!target||root&&!target.tags?.includes(root))filter('')
    if(query&&!rows.some(n=>n.id===id))search('')
    check([]);changeSelection(id)
    requestAnimationFrame(()=>{
      const tr=Array.from(grid.current?.querySelectorAll('tr')??[]).find(el=>el.dataset.id===id)
      tr?.scrollIntoView({block:'nearest',inline:'nearest'})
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
  function save(){
    if(fx){warn('Vahvista kaava tai jätä se ensin luonnokseksi.');return}
    if(!changed||cell&&notice)return
    if(bad){reveal(bad);inspect(true);warn(errors.get(bad)!);return}
    const nodes=t.nodes.map(n=>{
      const label=n.label.trim()
      return label===n.label?n:{...n,label,field:n.field&&{...n.field,label},calc:n.calc&&{...n.calc,label}}
    })
    exit({...t,nodes})
  }
  function add(kind:'sibling'|'copy'|'calc'){
    if(picking)return
    const item=fresh()
    const original=kind==='copy'&&active?duplicateRow(active,item.id):{...item,tags:root?[root]:[],tone:active?rootOf(t,active):undefined}
    const n=kind==='calc'?calculated(original,emptyMeter('')):original
    const order=all.map(v=>v.id)
    order.splice(active?order.indexOf(active.id)+1:order.length,0,n.id)
    const next={...insertNode(t,n,active?.id),gridOrder:order}
    commit(next)
    reveal(n.id,'label',next)
  }
  function keyboard(e:React.KeyboardEvent){
    const ctrl=e.ctrlKey||e.metaKey,k=e.key.toLowerCase(),el=e.target as HTMLInputElement
    if(e.nativeEvent.isComposing)return
    if(fx&&ctrl&&['z','y'].includes(k))return
    if(k==='escape'&&picking){e.preventDefault();leavePick();return}
    if(!ctrl&&!e.altKey&&['p','f'].includes(k)&&!e.repeat&&!el.matches('input:not([inputmode=decimal]),textarea,select,[contenteditable=true]')){
      e.preventDefault();toggle(k==='f');return
    }
    if(ctrl&&['z','y','s'].includes(k)&&!(k!=='s'&&(el===searchBox.current||el.closest('.batch-tools')))){
      e.preventDefault()
      if(k==='s')save()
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
    return <input data-col={col} title={col==='label'?n.calc?n.label+' · Muokkaa nimeä kaksoisnapsauttamalla':n.label:undefined}
      onMouseDown={e=>{
        if(col==='label'&&n.calc&&e.detail===1&&document.activeElement!==e.currentTarget){
          e.preventDefault();changeSelection(n.id,'sources');holder.current?.focus({preventScroll:true})
        }
      }} aria-label={columnNames[col]+' · '+(n.label||'Uusi rivi')} autoComplete="off" disabled={disabled}
      inputMode={col==='label'?'text':'decimal'} value={editing?cell.value:v} spellCheck={false} placeholder={col==='label'?'Nimeä rivi':'–'}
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
    const label=n.label||'Uusi rivi'
    return <tr key={n.id} data-id={n.id} data-calculated={!!n.calc} data-active={active===n} data-edited={dirty.has(n)} data-issue={!!error}
      style={style(t,n)} onClick={()=>{if(active!==n)select(n.id)}}>
      <td><input type="checkbox" aria-label={'Valitse · '+label} checked={checked.includes(n.id)} onChange={()=>check(checked.includes(n.id)?checked.filter(k=>k!==n.id):[...checked,n.id])}/></td>
      <td><div className="row-name">
        <button className="row-symbol" title={n.calc?'Avaa laskenta':'Avaa kirjaustapa'} aria-label={'Avaa kortti · '+label} onClick={()=>changeSelection(n.id,n.calc?'sources':'input')}><SymbolIcon n={n} t={t} size={16}/></button>
        {field(n,'label',n.label)}
        {n.calc&&<button className="fx" onClick={()=>changeSelection(n.id,'sources')} title={desc(n)} aria-label={'Lasku · '+label}><Calculator size={13}/></button>}
        {error&&<span title={error}><CircleAlert size={14}/></span>}
      </div></td>
      {isBlank(n)?<td colSpan={blankList?1:columns[mode].length}><div className="empty-choices">
        <button onClick={()=>{commit(updateNode(t,{...n,...controlFields(n,'slider')}));changeSelection(n.id,'input')}}><SlidersHorizontal size={14}/>Kirjaan itse</button>
        <button onClick={()=>{commit(updateNode(t,calculated(n,emptyMeter(n.label))));changeSelection(n.id,'sources')}}><Calculator size={14}/>Lasketaan</button>
      </div></td>:mode!=='score'?<ExtraCells n={n} t={t} mode={mode} commit={commit} old={treeNode(base,n.id)} open={panel=>changeSelection(n.id,panel)}/>:!n.calc&&!n.goal?
        <td colSpan={5}><div className="empty-choices"><button onClick={e=>{
          e.stopPropagation();addInstrument(s,n,commit,(id,next)=>{reveal(id,undefined,next);changeSelection(id,'sources')})
        }}><Plus size={14}/>Luo mittari tästä</button></div></td>:n.calc?.scale?<><td colSpan={4}><div className="empty-choices">
          <button onClick={()=>changeSelection(n.id,'sources')}><ChartSpline size={15}/> Pistekäyrä · {n.calc.inputs[0]?.period??1} pv</button></div></td>
          <td><b className="row-score">{round(val)}</b></td></>:<>
      <td><div className="row-target" data-long={str(n.goal).length>3}>
        <button className="compare" aria-label={'Tavoiteraja · '+label} title={ruleNames[rule(n)]} onClick={()=>changeSelection(n.id,'range')}>{n.goal?marks[rule(n)]:'+'}</button>
        {field(n,'goal',str(n.goal))}
        <span title={unit(n)}>{unit(n)}</span>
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

  return <div className="goal-workspace" data-formula={fx} tabIndex={-1} ref={holder} onKeyDown={keyboard} onDragEnd={()=>drag(false)} onBlurCapture={()=>session.key=undefined}
    onPointerUp={()=>{if(session.key?.startsWith('detail-')||session.key?.startsWith('goal-'))session.key=undefined}}>
    <dialog ref={dialog} className="remove-goals" aria-labelledby="remove-title" onClose={()=>review(undefined)} onKeyDown={e=>e.stopPropagation()}>
      {typeof removal==='string'?<>
        <h2 id="remove-title">Kortti on käytössä</h2><p>{removal}</p>
        <button className="secondary" onClick={()=>dialog.current?.close()}>Sulje</button>
      </>:removal&&<>
        <h2 id="remove-title">{removal.removed.length===1?'Poistetaanko kortti?':'Poistetaanko '+removal.removed.length+' korttia?'}</h2>
        <p className="remove-names">{removal.removed.map(n=>n.label||'Uusi rivi').join(' · ')}</p>
        {!!removal.trackCount&&<p>Myös niihin liittyvät seurantakortit poistuvat ({removal.trackCount} kpl).</p>}
        <p>Kirjaukset säilyvät tallessa. Poistetun kortin tilastot eivät enää näy. Voit kumota poiston ennen tallennusta.</p>
        <div className="line"><button className="secondary" onClick={()=>dialog.current?.close()}>Peruuta</button>
          <button className="primary" onClick={()=>{commit(removal.tree);check([]);edit(undefined);dialog.current?.close()}}><Trash2 size={16}/>Vahvista poisto</button></div>
      </>}
    </dialog>
    <div className="grid-top">
      <button className="grid-back" onClick={()=>changed?ask(!cancel):exit()}><ArrowLeft size={17}/>{studio?'Asetukset':'Kortit'}</button>
      <h1>Tavoitteet</h1>
      <span className="grid-badge"><Table2 size={14}/> Taulukko</span>
      <small className="data-kind">{store.sampleSections?'Esimerkkidata':'Oma seuranta'}</small>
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
        <button className="primary" disabled={!changed||fx} onClick={save}><Check size={17}/>{studio?'Siirrä asetuksiin':'Tallenna muutokset'}</button>
      </>}
    </div>
    <div className="grid-filter">
      <button aria-pressed={!root} onClick={()=>{filter('');check([])}}>Kaikki <b>{all.length}</b></button>
      {allTags(t).map(tag=>{
        const item=all.find(n=>n.label===tag&&n.tags?.includes(tag))
        const sample=item??all.find(n=>n.tags?.includes(tag))
        return <button key={tag} style={sample?style(t,sample):undefined} aria-pressed={root===tag} onClick={()=>{filter(root===tag?'':tag);check([]);if(!picking&&sample)select(sample.id)}}>
          {item?<SymbolIcon t={t} n={item} size={16}/>:<TagIcon size={15}/>}<span>{tag}</span></button>
      })}
    </div>
    <div ref={splitRef} className={'grid-split'+(side?'':' no-detail')} style={{'--split':split+'%'} as React.CSSProperties}>
      <div className="grid-table" data-mode={picking?'pick':mode}>
        <div className="grid-toolbar">
          {!picking&&(picked.length>0||active)&&<button className="bar-add remove-goal" title={picked.length?'Poista valitut kortit':'Poista valittu kortti'} onClick={remove}><Trash2 size={15}/>Poista</button>}
          {picked.length?<MassEdit key={mode} mode={mode} nodes={picked} t={t} commit={commit} clear={()=>check([])} warn={warn}/>:<>
            <label className="grid-search"><Search size={16}/><input ref={searchBox} placeholder="Hae rivejä" aria-label="Hae rivejä" value={query} onChange={e=>{setSearchBase(t);search(e.target.value)}}/>
             {query?<button aria-label="Tyhjennä haku" onClick={()=>search('')}><X size={15}/></button>:<kbd>/</kbd>}</label>
            <span className="row-count">{rows.length} riviä</span>
            <div className="grid-spacer"/>
            {picking?<button className="bar-add new" onClick={leavePick}><MousePointer2 size={15}/>{fx?'Kaavatila':'Poiminta'} <kbd>Esc</kbd></button>:<>
              <button className="bar-add" disabled={!active} onClick={()=>add('copy')}><Copy size={15}/>Kopioi rivi</button>
              <button className="bar-add new" onClick={()=>add('sibling')}><Plus size={16}/>Lisää rivi</button>
            </>}
          </>}
          {!picking&&<button className="grid-icon pane-button" aria-label={side?'Piilota tiedot':'Näytä tiedot'} title={side?'Piilota tiedot':'Näytä tiedot'} onClick={()=>inspect(!side)}>{side?<PanelRightClose size={18}/>:<PanelRightOpen size={18}/>}</button>}
        </div>
        <div className="table-window" ref={grid}>
          {picking?<table className="pick-table" aria-label="Poimittavat tiedot">
            <colgroup><col style={{width:'31%'}}/><col/></colgroup>
            <thead><tr><th>Kortti</th><th>Poimittavat tiedot</th></tr></thead>
            <tbody>{rows.map(pickRow)}
              {other.map(o=><tr key={o.source}><td><div className="pick-title"><Calculator size={15}/><span>{o.title}</span></div></td><td><div className="pick-items">{tokens([o])}</div></td></tr>)}
            </tbody></table>:<table aria-label="Muokattavat tavoitteet">
            <colgroup>{['tick','title',...(blankList?['empty']:columns[mode])].map(k=><col key={k} className={'col-'+k}/>)}</colgroup>
            <thead><tr><th><input type="checkbox" aria-label="Valitse näkyvät rivit" disabled={!rows.length} checked={!!rows.length&&picked.length===rows.length} onChange={()=>check(picked.length===rows.length?[]:rows.map(n=>n.id))}/></th>
              <th>Kortti</th>{blankList?<th className="empty-heading">Mistä arvo saadaan?</th>:headers[mode].map(h=><th key={h} title={h==='Tapa'?'Summa, keskiarvo tai painotetut jaksot':h}>{h}</th>)}</tr></thead>
            <tbody>{rows.map(row)}</tbody>
          </table>}
          {!all.length?<p className="grid-empty">Ei vielä kortteja. <button className="textbtn" onClick={()=>add('sibling')}>Lisää ensimmäinen rivi</button></p>:!rows.length&&(!picking||!other.length)&&<p className="grid-empty">Ei osumia. <button className="textbtn" onClick={()=>{search('');filter('')}}>Näytä kaikki</button></p>}
        </div>
        <div className="grid-foot" role="status">
          {notice?<button onClick={()=>warn('')}>{notice}<X size={14}/></button>:picking?<span>{lastPick||'Valitse tieto tai vedä se oikealle.'}</span>:bad?
            <button className="grid-error" onClick={()=>reveal(bad)}><CircleAlert size={15}/>{treeNode(t,bad)?.label||'Uusi rivi'} · {errors.get(bad)}</button>:
            mode==='input'?<span>Liuku · vaihteluväli · numero · määrä · kyllä/ei · valinta · monivalinta · ajanotto</span>:mode==='visibility'?<span>Tänään näyttää oman kortin. Tavoitelista kerryttää viikkohaasteen pisteitä.</span>:
            <><span><kbd>Tab</kbd> eteen</span><span><kbd>Enter</kbd> alas</span><span>Σ summa · KA keskiarvo</span><span className="paste-tip"><kbd>Ctrl V</kbd> nimi · tavoite · pv</span></>}
          <div className="grid-spacer"/><strong>{changed?'Tallentamattomia muutoksia':dateLabel(date)}</strong>
        </div>
      </div>
      {side&&<>
        <div role="separator" aria-label="Palstojen leveys" aria-orientation="vertical" aria-valuenow={split} aria-valuemax={64} aria-valuemin={34} tabIndex={0} className="resize-grip"
          onDoubleClick={()=>adjust(46)}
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
          {active?<Side key={active.id} s={s} n={active} date={date} old={treeNode(base,active.id)} issue={errors.get(active.id)} controls={{locate,picking,toggle:()=>picking?stopPick():toggle(),opts,warn,fx:picking&&fx,fxRef,openFx:()=>toggle(true)}} commit={commit} show={(id,next)=>reveal(id,undefined,next)}/>:<p className="grid-empty">{all.length?'Valitse rivi taulukosta.':'Lisää rivi omaa kirjausta varten tai luo lasku muista arvoista.'}</p>}
        </aside>
      </>}
    </div>
  </div>
}
