import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {ArrowDown,ArrowLeft,ArrowUp,ChartSpline,Check,ChevronDown,ChevronRight,ChevronsDownUp,ChevronsUpDown,CircleAlert,Copy,CornerDownRight,LockKeyhole,LockKeyholeOpen,PanelRightClose,PanelRightOpen,Plus,Redo2,Search,SlidersHorizontal,Table2,Undo2,X,Archive,Timer,MousePointerClick,ListChecks,List,Hash,Calculator} from 'lucide-react'
import {type Data,type Tree,type Node,type Place,treeNode,moveNode,scoreEnabled,rootOf,path,lineage,children,evaluate,periodDays,round,place,amountText,goalValue} from './tree.ts'
import {type DataColumn,tableRows,weightRow,changeWeight,changePeriod,changeMethod,changeTarget,quickGoal,updateNode,putValue,rowIssue,duplicateRow,insertNode,pasteCells,setQuickRing,allowedParents,connectScore} from './goal-table.ts'
import {independent,makeReader} from './meters.ts'
import {canMark} from './views.ts'
import {summaries} from './entries.ts'
import {MetricInputs,controls,controlOf,controlFields,fresh,sentence} from './metric-edit.tsx'
import {GoalCurve} from './goal-controls.tsx'
import {templates} from './curve.ts'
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
const icons={amount:Plus,slider:SlidersHorizontal,number:Hash,button:MousePointerClick,choice:List,multi:ListChecks,timer:Timer}
const names={...controls,amount:'Määrä',slider:'Liuku',timer:'Ajanotto'}
const modes={score:'Pisteytys',input:'Kirjaus',visibility:'Näkyvyys'}
type Mode=keyof typeof modes
const columns={
  score:['target','count','method','share','type','curve','points'],
  input:['controls','repeat','intent','time'],
  visibility:['am','day','pin','quick','mark']
}
const headers={score:['Tavoite','Jakso','Laskutapa','Paino','Kirjaus','Käyrä','Pisteet'],input:['Kirjaustapa','Päivän arvo','Aion','Ajastin'],visibility:['Aamu','Päivä','Etusivun kortti','Etusivun rengas','Kuittaus']}
const aggregations=[['sum','Summa'],['mean','Keskiarvo'],['blend','Painotettu']] as const
const desc=(n:Node)=>n.calc?({weighted:'Painotus',raw:'Arvo',formula:'Kaava',default:'Oletus'})[n.calc.method]:names[controlOf(n)]
const unit=(n:Node)=>n.field?.unit??(n.method==='mean'||n.method==='blend'?'%':'pv')
const style=(t:Tree,n:Node)=>({'--accent':colors[rootOf(t,n)],'--branch':colors[rootOf(t,n)]} as React.CSSProperties)
const columnNames={label:'Nimi',goal:'Tavoite',period:'Päiviä',weight:'Paino'}
const str=(v?:number)=>v==null?'':String(v).replace('.',',')
const errorText=(e:unknown)=>e instanceof Error?e.message:'Tarkista arvo.'
type Edit=(value:Tree,group?:string)=>void
type Jump='repeat'|'input'|'score'|'symbol'|'range'|'place'
type Props={store:Data,date:string,initial?:string,studio?:boolean,exit:(t?:Tree)=>void}
type Focus={id:string,col:DataColumn}
type PageInfo={t:Tree,selected:string}

export function TableButton({open}:{open?:()=>void}){
  return open?<button className="secondary open-grid" onClick={open}><Table2 size={17}/>Muokkaa taulukkona</button>:null
}

function Side({s,n,old,date,commit,issue,show}:{s:Data,n:Node,old?:Node,date:string,commit:Edit,issue?:string,show:(id:string,next:Tree)=>void}){
  const t=s.tree,scored=scoreEnabled(t,n)
  const [confirm,ask]=useState(false)
  const patch=(fields:Partial<Node>)=>commit(updateNode(t,{...n,...fields}),'detail-'+n.id)
  const set=(node:Node)=>commit(updateNode(t,node),'goal-'+n.id)
  const result=issue?undefined:evaluate(s,n,date)
  const previous=treeNode(t,n.parent)
  const siblings=children(t,n.parent)
  const idx=siblings.indexOf(n)
  const ringId='quick-'+n.id
  const ring=ringIds(t).includes(ringId)?t.tracking?.find(c=>c.id===ringId)?.source.startsWith('score:')?'score':'value':'off'
  const reading=makeReader(s)
  const input=<section data-panel="input">
    <MetricInputs desktop s={s} date={date} n={n} old={old} original={old??n} patch={patch} issue={issue}/>
  </section>
  const header=n.label||'Uusi rivi'
  return <div className="grid-details metric-form">
    <div className="detail-title">
      <Gauge value={result?.score} size={44} color={colors[rootOf(t,n)]}><SymbolIcon n={n} t={t} size={19}/></Gauge>
      <div><small>{previous?path(t,previous):'Ylin taso'}</small><h2>{header}</h2></div>
      {result?.score!=null&&<b>{round(result.score)} <small>p</small></b>}
    </div>
    {issue&&<p className="grid-error" role="alert">{issue}</p>}
    <div className="detail-scroll" key={n.id}>
      {n.calc&&input}
      <section data-panel="range">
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
      </section>
      {scored&&result&&<section data-panel="score">
        <div className="line"><h3>Pistekäyrä</h3><span className="pen-hint">Piirrä hiirellä</span></div>
        <GoalCurve store={s} n={n} result={result} change={set}/>
        <div className="chips curve-chips">{templates.map(q=><button key={q.name} aria-pressed={q.points.every((v,i)=>v===(n.curve??templates[0].points)[i])} onClick={()=>patch({curve:q.points})}>{q.name}</button>)}</div>
      </section>}
      {!n.calc&&input}
      <section data-panel="place">
        <h3>Näkyvyys</h3>
        <div className="chips">{(['am','day','home'] as Place[]).map((p,i)=><button key={p} aria-pressed={t[p].includes(n.id)} onClick={()=>commit(place(t,p,n.id))}>{['Aamu','Päivä','Etusivu'][i]}</button>)}</div>
        <small>Etusivun rengas</small>
        <div className="chips">{(['off','value','score'] as const).map((v,i)=><button key={v} disabled={v==='score'&&!scored} aria-pressed={ring===v} onClick={()=>commit(setQuickRing(t,n,v))}>{['Ei rengasta','Arvo','Pisteet'][i]}</button>)}</div>
        <h3>Järjestys</h3>
        <div className="line">
          <select aria-label="Ylempi kortti" value={n.parent??''} onChange={e=>{const next=updateNode(t,{...n,parent:e.target.value||undefined});commit(next);show(n.id,next)}}>
            <option value="">Ylin taso</option>
            {allowedParents(t,n).map(item=><option key={item.id} value={item.id}>{path(t,item)}</option>)}
          </select>
          <button className="plain" aria-label="Rivi ylemmäs" disabled={idx===0} onClick={()=>{const next=moveNode(t,n,-1);commit(next);show(n.id,next)}}><ArrowUp size={16}/></button>
          <button className="plain" aria-label="Rivi alemmas" disabled={idx===siblings.length-1} onClick={()=>{const next=moveNode(t,n,1);commit(next);show(n.id,next)}}><ArrowDown size={16}/></button>
        </div>
        <small>Siirtäminen säilyttää laskennan lähteet.</small>
      </section>
      <section data-panel="symbol">
        <h3>Kuvake ja väri</h3>
        <SymbolPicker value={n.icon} choose={icon=>patch({icon})} preview={<SymbolIcon n={n} t={t}/>}/>
        {!n.parent&&<div className="chips">{areas.map(a=><button key={a} aria-label={'Sävy · '+titles[a]} aria-pressed={rootOf(t,n)===a} onClick={()=>patch({tone:a})}><i style={{background:colors[a]}} className="color-dot"/></button>)}</div>}
        <button className="textbtn archive-row" disabled={children(t).length===1&&!n.parent} onClick={()=>confirm?patch({archived:true}):ask(true)}><Archive size={15}/>{confirm?'Vahvista arkistointi alakortteineen':'Arkistoi kortti'}</button>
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
      <td><div className="grid-toggle">{(['off','value','score'] as const).map((v,i)=><button key={v} disabled={v==='score'&&!scoreEnabled(t,n)} aria-label={['Ei rengasta','Arvorengas','Pisterengas'][i]+' · '+label} aria-pressed={ring===v} onClick={()=>commit(setQuickRing(t,n,v))}>{['Pois','Arvo','Pisteet'][i]}</button>)}</div></td>
      {toggle('Kuittaus',canMark(n),()=>patch({check:!canMark(n),plan:false}),n.kind==='button')}
    </>
  }
  const type=controlOf(n)
  const frozen=!!old?.field?.area&&!old.calc
  const amounts=['','sum','mean','more']
  return <>
    <td>{n.calc?<button className="grid-mini" onClick={()=>open('input')}><Calculator size={15}/>{desc(n)} · Muokkaa lähteitä</button>:
      <div className="grid-toggle kind-strip">{(Object.keys(controls) as (keyof typeof controls)[]).map(k=>{
        const Icon=icons[k]
        const name=controls[k]
        return <button key={k} title={name} aria-label={name+' · '+label} disabled={n.source?k!=='button':frozen&&!['slider','number','amount'].includes(k)}
          aria-pressed={type===k} onClick={()=>{if(k!==type)patch(controlFields(n,k,old));open('input')}}><Icon size={16}/></button>
      })}</div>}</td>
    <td>{n.calc||type==='button'||type==='timer'?<span className="dash">{n.calc?'Laskettu':type==='timer'?'Kesto':'Kuittaus'}</span>:
      <div className="grid-toggle repeat-strip">{amounts.map((k,i)=>{
        const title=['Yksi','Summa','Keskiarvo','Muut'][i]
        const more=!!n.repeat&&!amounts.includes(n.repeat)
        return <button key={k} aria-label={title+' · '+label} aria-pressed={k==='more'?more:(n.repeat??'')===k}
          title={k==='more'&&more?summaries[n.repeat!]:title} onClick={()=>k==='more'?open('repeat'):patch({repeat:k as Node['repeat']||undefined})}>{['Yksi','Σ','KA',more?summaries[n.repeat!].slice(0,4)+'.':'···'][i]}</button>
      })}</div>}</td>
    {toggle('Aion',!!n.plan,()=>patch({plan:!n.plan,check:true}))}
    {toggle('Ajastin',!!n.timer||type==='timer',()=>patch({timer:!n.timer}),type==='timer')}
  </>
}

function MassEdit({nodes,t,commit,clear,warn,mode}:{mode:Mode,nodes:Node[],t:Tree,commit:Edit,clear:()=>void,warn:(msg:string)=>void}){
  const [value,setValue]=useState(''),[period,setPeriod]=useState(''),[method,setMethod]=useState<'mean'|'sum'>()
  const [flag,setFlag]=useState<Place|'plan'|'timer'>(mode==='input'?'plan':'am')
  const [on,setOn]=useState(true)
  const places={am:'Aamu',day:'Päivä',home:'Etusivu',plan:'Aion',timer:'Ajastin'}
  function apply(){
    if(mode!=='score'){
      let next=t
      for(const row of nodes){
        if(flag==='plan'){
          if(!!row.plan!==on)next=updateNode(next,{...row,plan:on,check:on||row.check})
        }else if(flag==='timer'){
          if(controlOf(row)!=='timer'&&!!row.timer!==on)next=updateNode(next,{...row,timer:on})
        }else if(next[flag].includes(row.id)!==on)next=place(next,flag,row.id)
      }
      commit(next);clear();return
    }
    try{
      let next=t
      for(const row of nodes){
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
    {mode!=='score'?<>
      <div className="grid-toggle">{(mode==='input'?['plan','timer'] as const:['am','day','home'] as const).map(f=><button key={f} aria-pressed={flag===f} onClick={()=>setFlag(f)}>{places[f]}</button>)}</div>
      <div className="grid-toggle">{[true,false].map(v=><button key={String(v)} aria-pressed={v===on} onClick={()=>setOn(v)}>{v?'Päälle':'Pois'}</button>)}</div>
    </>:<>
    <label>Tavoite <input inputMode="decimal" placeholder="–" value={value} onChange={e=>setValue(e.target.value)}/></label>
    <label>Jakso <input inputMode="numeric" placeholder="–" value={period} onChange={e=>setPeriod(e.target.value)}/> pv</label>
    <div className="grid-toggle">{(['sum','mean'] as const).map((k,i)=><button key={k} aria-pressed={method===k} onClick={()=>setMethod(method===k?undefined:k)}>{['Summa','Keskiarvo'][i]}</button>)}</div>
    </>}
    <button className="primary" disabled={mode==='score'&&!value&&!period&&!method} onClick={apply}>Käytä valituille</button>
  </div>
}

export function GoalTable({store,date,initial,studio,exit}:Props){
  const [mode,view]=useState<Mode>('score')
  const [base]=useState(()=>independent(store.tree))
  const [t,setTree]=useState(base)
  const s:Data={...store,tree:t,scoreRules:undefined}
  const [root,filter]=useState(''),[query,search]=useState('')
  const [searchBase,setSearchBase]=useState(base)
  const [folded,fold]=useState<string[]>([]),[checked,check]=useState<string[]>([])
  const [side,inspect]=useState(true),[cancel,ask]=useState(false)
  const [notice,warn]=useState('')
  const [selected,select]=useState(()=>initial??tableRows(base).find(n=>n.goal&&!n.calc)?.id??children(base)[0]?.id??'')
  const history=useRef<{past:PageInfo[],future:PageInfo[],key?:string}>({past:[],future:[]})
  const grid=useRef<HTMLDivElement>(null),pane=useRef<HTMLDivElement>(null)
  const searchBox=useRef<HTMLInputElement>(null)
  const [cell,edit]=useState<(Focus&{value:string})>()
  const [jump,go]=useState<{panel:Jump,id?:string}>()
  const changed=t!==base
  const rows=useMemo(()=>{
    if(!query)return tableRows(t,root,'',folded)
    // Keep an edited row in place even if its new name no longer matches the original query.
    const ids=new Set(tableRows(searchBase,root,query).map(n=>n.id))
    return tableRows(t,root).filter(n=>ids.has(n.id))
  },[t,root,query,folded,searchBase])
  const active=rows.find(n=>n.id===selected)??rows[0]
  const picked=rows.filter(n=>checked.includes(n.id))
  const errors=new Map<string,string>()
  for(const n of t.nodes)if(!n.archived&&treeNode(base,n.id)!==n){
    const issue=rowIssue(s,n)
    if(issue)errors.set(n.id,issue)
  }
  const dirty=t.nodes.filter(n=>treeNode(base,n.id)!==n)
  const bad=[...errors.keys()][0]
  const session=history.current
  const reader=makeReader(s)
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
    if(!key||session.key!==key){
      session.past=[...session.past.slice(-79),{t,selected:active?.id??''}]
    }
    session.future=[];session.key=key
    setTree(value);warn('');ask(false)
  }
  function changeSelection(id:string,panel?:Jump){
    if(id!==selected){select(id);go(undefined)}
    if(panel){inspect(true);go({panel,id})}
  }
  function reveal(id:string,col?:DataColumn,next=t){
    const target=treeNode(next,id)
    if(!target||root&&lineage(next,target)[0].id!==root)filter('')
    if(target)fold(folded.filter(key=>!lineage(next,target).some(n=>n.id===key)))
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
    edit(undefined);ask(false);warn('');setTree(item.t);select(item.selected)
  }
  function save(){
    if(!changed||cell&&notice)return
    if(bad){reveal(bad);inspect(true);warn(errors.get(bad)!);return}
    const nodes=t.nodes.map(n=>{
      const label=n.label.trim()
      return label===n.label?n:{...n,label,field:n.field&&{...n.field,label},calc:n.calc&&{...n.calc,label}}
    })
    exit({...t,nodes})
  }
  function add(mode:'sibling'|'child'|'copy'|'root'){
    const parent=mode==='root'?undefined:mode==='child'?active?.id:active?.parent
    const item=fresh(parent)
    const n=mode==='copy'&&active?duplicateRow(active,item.id):item
    const next=insertNode(t,n,mode==='sibling'||mode==='copy'?active?.id:undefined)
    commit(next)
    reveal(n.id,'label',next)
  }
  function keyboard(e:React.KeyboardEvent){
    const ctrl=e.ctrlKey||e.metaKey,k=e.key.toLowerCase(),el=e.target as HTMLInputElement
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
    return <input data-col={col} title={col==='label'?path(t,n):undefined} aria-label={columnNames[col]+' · '+(n.label||'Uusi rivi')} autoComplete="off" disabled={disabled}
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
          commit(next);edit(undefined)
        }catch(err){warn(errorText(err))}
      }}/>
  }

  function row(n:Node){
    const kids=children(t,n.id),parent=treeNode(t,n.parent)
    const w=weightRow(t,n),error=errors.get(n.id)
    const collapsed=folded.includes(n.id)&&!query
    const val=error?undefined:evaluate(s,n,date,reader.sample).score
    const method=n.method??'sum',isBlend=method==='blend'
    const Icon=n.calc?Calculator:icons[controlOf(n)]
    const depth=lineage(t,n).length-1
    const label=n.label||'Uusi rivi'
    const direct=scoreEnabled(t,n)&&parent?.calc?.method==='weighted'&&!parent.calc.inputs.some(i=>i.source==='score:'+n.id)
    return <tr key={n.id} data-id={n.id} data-root={!n.parent} data-active={active===n} data-edited={dirty.includes(n)} data-issue={!!error}
      style={style(t,n)} onClick={()=>{if(active!==n)select(n.id)}}>
      <td><input type="checkbox" aria-label={'Valitse · '+label} checked={checked.includes(n.id)} onChange={()=>check(checked.includes(n.id)?checked.filter(k=>k!==n.id):[...checked,n.id])}/></td>
      <td><div className="row-name" style={{'--indent':Math.min(4,depth)*13+'px',paddingLeft:'var(--indent)'} as React.CSSProperties}>
        {kids.length?<button className="grid-icon" aria-label={(collapsed?'Avaa ':'Sulje ')+label} aria-expanded={!collapsed} disabled={!!query} onClick={()=>fold(collapsed?folded.filter(id=>id!==n.id):[...folded,n.id])}>{collapsed?<ChevronRight size={14}/>:<ChevronDown size={14}/>}</button>:<span className="row-indent"/>}
        <button className="row-symbol" title={path(t,n)} aria-label={'Kuvake · '+label} onClick={()=>changeSelection(n.id,'symbol')}><SymbolIcon n={n} t={t} size={16}/></button>
        {field(n,'label',n.label)}
        {error&&<span title={error}><CircleAlert size={14}/></span>}
      </div></td>
      {mode!=='score'?<ExtraCells n={n} t={t} mode={mode} commit={commit} old={treeNode(base,n.id)} open={panel=>changeSelection(n.id,panel)}/>:<>
      <td><div className="row-target">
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
      <td>{w?<div className="row-weight" title={'Osuus laskussa '+w.parent.label}>
        <div style={{'--weight':w.value+'%'} as React.CSSProperties}>{field(n,'weight',str(w.value),w.locked||w.free<2)}<span>%</span></div>
        <button className="grid-icon lock" aria-label={(w.locked?'Vapauta paino · ':'Lukitse paino · ')+label} aria-pressed={w.locked} disabled={!w.locked&&w.free<2} onClick={()=>commit(changeWeight(t,n,'lock'))}>
          {w.locked?<LockKeyhole size={13}/>:<LockKeyholeOpen size={13}/>}</button></div>:direct?
        <button className="grid-mini" title={'Liitä pisteet laskuun '+parent!.label} onClick={()=>commit(connectScore(t,n))}><Plus size={13}/> Liitä</button>:<span className="dash">–</span>}</td>
      <td><button className="input-type" onClick={()=>changeSelection(n.id,'input')} aria-label={'Kirjaustapa · '+label}><Icon size={14}/>{desc(n)}</button></td>
      <td><button className="grid-curve" aria-label={'Pistekäyrä · '+label} onClick={()=>changeSelection(n.id,scoreEnabled(t,n)?'score':'range')}>
        {scoreEnabled(t,n)?<MiniCurve n={n}/>:<span className="dash">–</span>}</button></td>
      <td><b className="row-score">{round(val)}</b></td></>}
    </tr>
  }

  return <div className="goal-workspace" onKeyDown={keyboard} onBlurCapture={()=>session.key=undefined}
    onPointerUp={()=>{if(session.key?.startsWith('detail-')||session.key?.startsWith('goal-'))session.key=undefined}}>
    <div className="grid-top">
      <button className="grid-back" onClick={()=>changed?ask(!cancel):exit()}><ArrowLeft size={17}/>{studio?'Asetukset':'Kortit'}</button>
      <h1>Tavoitteet</h1>
      <span className="grid-badge"><Table2 size={14}/> Taulukko</span>
      <small className="data-kind">{store.sampleSections?'Esimerkkidata':'Oma seuranta'}</small>
      <div className="grid-spacer"/>
      {!cancel&&<div className="grid-toggle mode-switch">{(Object.keys(modes) as Mode[]).map(v=><button key={v} aria-pressed={mode===v} onClick={()=>{
        view(v);check([]);go({id:active?.id,panel:v==='visibility'?'place':v==='input'?'input':active?.calc?'input':'range'})
        if(grid.current)grid.current.scrollLeft=0
      }}>{modes[v]}</button>)}</div>}
      <div className="grid-spacer"/>
      {cancel?<><strong>Hylätäänkö muutokset?</strong><button className="textbtn" onClick={()=>ask(false)}>Jatka</button><button className="secondary" onClick={()=>exit()}>Hylkää muutokset</button></>:<>
        <button className="grid-icon" title="Kumoa (Ctrl + Z)" aria-label="Kumoa" disabled={!session.past.length} onClick={()=>undo()}><Undo2 size={18}/></button>
        <button className="grid-icon" title="Tee uudelleen (Ctrl + Y)" aria-label="Tee uudelleen" disabled={!session.future.length} onClick={()=>undo(true)}><Redo2 size={18}/></button>
        <button className="secondary" onClick={()=>add('root')}><Plus size={16}/> Uusi päätaso</button>
        <button className="primary" disabled={!changed} onClick={save}><Check size={17}/>{studio?'Siirrä asetuksiin':'Tallenna muutokset'}</button>
      </>}
    </div>
    <div className="grid-filter">
      <button aria-pressed={!root} onClick={()=>{filter('');check([])}}>Kaikki <b>{tableRows(t).length}</b></button>
      {children(t).map(n=><button key={n.id} style={style(t,n)} aria-pressed={root===n.id} onClick={()=>{filter(root===n.id?'':n.id);fold([]);check([]);select(n.id)}}>
        <SymbolIcon t={t} n={n} size={16}/><span>{n.label||'Uusi rivi'}</span></button>)}
    </div>
    <div className={'grid-split'+(side?'':' no-detail')}>
      <div className="grid-table" data-mode={mode}>
        <div className="grid-toolbar">
          {picked.length?<MassEdit key={mode} mode={mode} nodes={picked} t={t} commit={commit} clear={()=>check([])} warn={warn}/>:<>
            <label className="grid-search"><Search size={16}/><input ref={searchBox} placeholder="Hae rivejä" aria-label="Hae rivejä" value={query} onChange={e=>{setSearchBase(t);search(e.target.value)}}/>
             {query?<button aria-label="Tyhjennä haku" onClick={()=>search('')}><X size={15}/></button>:<kbd>/</kbd>}</label>
            <button className="grid-icon" aria-label={folded.length?'Avaa kaikki':'Sulje kaikki'} title={folded.length?'Avaa kaikki':'Sulje kaikki'} disabled={!!query} onClick={()=>fold(folded.length?[]:t.nodes.filter(n=>children(t,n.id).length).map(n=>n.id))}>
              {folded.length?<ChevronsUpDown size={17}/>:<ChevronsDownUp size={17}/>}</button>
            <span className="row-count">{rows.length} riviä</span>
            <div className="grid-spacer"/>
            <button className="bar-add" disabled={!active} onClick={()=>add('copy')}><Copy size={15}/>Kopioi rivi</button>
            <button className="bar-add" disabled={!active} onClick={()=>add('child')}><CornerDownRight size={15}/>Lisää alarivi</button>
            <button className="bar-add new" onClick={()=>add('sibling')}><Plus size={16}/>Lisää rivi</button>
          </>}
          <button className="grid-icon pane-button" aria-label={side?'Piilota tiedot':'Näytä tiedot'} title={side?'Piilota tiedot':'Näytä tiedot'} onClick={()=>inspect(!side)}>{side?<PanelRightClose size={18}/>:<PanelRightOpen size={18}/>}</button>
        </div>
        <div className="table-window" ref={grid}>
          <table aria-label="Muokattavat tavoitteet">
            <colgroup>{['tick','title',...columns[mode]].map(k=><col key={k} className={'col-'+k}/>)}</colgroup>
            <thead><tr><th><input type="checkbox" aria-label="Valitse näkyvät rivit" disabled={!rows.length} checked={!!rows.length&&picked.length===rows.length} onChange={()=>check(picked.length===rows.length?[]:rows.map(n=>n.id))}/></th>
              <th>Kortti</th>{headers[mode].map(h=><th key={h} title={h==='Paino'?'Paino ylemmän kortin laskussa':h}>{h}</th>)}</tr></thead>
            <tbody>{rows.map(row)}</tbody>
          </table>
          {!rows.length&&<p className="grid-empty">Ei osumia. <button className="textbtn" onClick={()=>{search('');filter('')}}>Näytä kaikki</button></p>}
        </div>
        <div className="grid-foot" role="status">
          {notice?<button onClick={()=>warn('')}>{notice}<X size={14}/></button>:bad?
            <button className="grid-error" onClick={()=>reveal(bad)}><CircleAlert size={15}/>{treeNode(t,bad)?.label||'Uusi rivi'} · {errors.get(bad)}</button>:
            mode==='input'?<span>Liuku · numero · määrä · kyllä/ei · valinta · monivalinta · ajanotto</span>:mode==='visibility'?<span>Valitse kortin paikat. Kuittaus lisää painikkeen kirjaukseen.</span>:
            <><span><kbd>Tab</kbd> seuraava solu</span><span><kbd>Enter</kbd> alas</span><span>Σ summa · KA keskiarvo</span><span className="paste-tip"><kbd>Ctrl V</kbd> nimi · tavoite · pv</span></>}
          <div className="grid-spacer"/><strong>{changed?'Tallentamattomia muutoksia':dateLabel(date)}</strong>
        </div>
      </div>
      {side&&<aside ref={pane} className="grid-aside" style={active?style(t,active):undefined}>
        {active?<Side key={active.id} s={s} n={active} date={date} old={treeNode(base,active.id)} issue={errors.get(active.id)} commit={commit} show={(id,next)=>reveal(id,undefined,next)}/>:<p className="grid-empty">Valitse rivi taulukosta.</p>}
      </aside>}
    </div>
  </div>
}
