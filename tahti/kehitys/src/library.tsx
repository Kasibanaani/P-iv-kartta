import {TableButton} from './goal-workspace.tsx'
import {PickBar} from './card-picker.tsx'
import {MetricEdit,sentence,fresh} from './metric-edit.tsx'
import {useState,useEffect,useMemo} from 'react'
import {ChevronRight,ChevronUp,Pencil,Plus,Flag,Lightbulb} from 'lucide-react'
import {isBlank,type Data,type Tree,type Node,type Place,treeNode,rootOf,path,lineage,historyValues,amountText,periodDays,periodName,children,evaluate,round,scoreEnabled,share} from './tree.ts'
import {colors,Sheet} from './ui.tsx'
import {HistoryView,SymbolIcon} from './history.tsx'
import {Spark} from './chart.tsx'
import {reviews} from './patterns.ts'
import {avg,range} from './model.ts'
import {type Slot,meterKeys,makeReader,meterText,slotIcons,slotColor} from './meters.ts'
import {MeterEditor} from './meter-editor.tsx'
import {MeterReport} from './meter-report.tsx'
import {symbolByName} from './symbols.tsx'

export function Library({store:s,date,initial,log,challenge,snooze,save,studio=false,editingChanged,table}:{table?:(id?:string)=>void,editingChanged?:(v:boolean)=>void,studio?:boolean,save:(t:Tree)=>void,store:Data,date:string,initial?:string,log:(n?:Node,mode?:Place)=>void,challenge:()=>void,snooze:(n:Node)=>void}){
  const t=s.tree
  const legacy=meterKeys(s).filter(k=>s.sampleSections||t.meters?.[k])
  const trail=(id?:string)=>{
    const node=treeNode(t,id)
    return node?lineage(t,node).map(n=>n.id):[]
  }
  const [thought,setThought]=useState(false)
  const [expanded,setExpanded]=useState<string[]>(()=>trail(initial))
  const [editing,edit]=useState<Node>()
  const [pickFirst,setPickFirst]=useState(false)
  const [slot,openMeter]=useState<Slot>()
  const [customizing,customize]=useState(false)
  const read=useMemo(()=>makeReader(s),[s])
  useEffect(()=>{
    if(!editing&&!customizing)return
    editingChanged?.(true)
    const guard=(e:BeforeUnloadEvent)=>e.preventDefault()
    window.addEventListener('beforeunload',guard)
    return ()=>{editingChanged?.(false);window.removeEventListener('beforeunload',guard)}
  },[editing,customizing,editingChanged])
  const [query,search]=useState('')
  const newCard=editing&&!treeNode(t,editing.id)
  function start(n:Node,pick=false){
    if(editing||customizing)return
    setPickFirst(pick);edit(n);search('')
    setExpanded([...new Set([...expanded,...lineage(t,n).map(k=>k.id)])])
    scroll(n.id)
  }
  function finish(tree:Tree,n:Node){
    save(tree);edit(undefined)
    const chain=lineage(tree,n).map(k=>k.id)
    setExpanded(n.archived?chain.slice(0,-1):chain);scroll(n.archived?n.parent:n.id)
  }
  const editor=editing&&<MetricEdit key={editing.id} store={s} date={date} original={editing} pickFirst={pickFirst} cancel={()=>{edit(undefined);scroll(newCard?editing.parent:editing.id)}} save={finish}/>
  const [focus,scroll]=useState(initial)
  useEffect(()=>{
    if(!focus)return
    document.getElementById('goal-'+focus)?.scrollIntoView({block:'start'})
    scroll(undefined)
  },[focus])
  const suggestions=useMemo(()=>reviews(s,date),[s,date])
  function view(id:string){
    setThought(false);search('');setExpanded(trail(id));scroll(id)
  }
  function toggle(id:string){
    if(editing&&trail(editing.parent).includes(id)||editing?.id===id)return
    if(expanded.includes(id))setExpanded(expanded.filter(k=>k!==id))
    else{setExpanded([...expanded,id]);scroll(id)}
  }
  function cards(parent?:string):React.ReactNode{
    const list=query?t.nodes.filter(n=>!n.archived&&n.label.toLowerCase().includes(query.toLowerCase())&&!lineage(t,n).some(c=>c.archived)):children(t,parent)
    const adding=newCard&&editing.parent===parent
    if(!list.length&&!adding)return query?<p>Ei osumia</p>:null
    return <div className="node-grid read-only">
      {adding&&<section id={'goal-'+editing.id} className="library-open" style={{'--accent':'var(--mint)'} as React.CSSProperties}><div className="goal-surface">
        <div className="line"><strong>Uusi kortti</strong><button className="textbtn" onClick={()=>edit(undefined)}>Peruuta</button></div>{editor}
      </div></section>}
      {list.map(n=>{
        const color=colors[rootOf(t,n)]
        const track=scoreEnabled(t,n)
        const result=evaluate(s,n,date,read.sample)
        const vals=historyValues(s,n,date,7,read),valid=vals.filter((x):x is number=>x!=null)
        const label=isBlank(n)?'Tyhjä kortti':track?round(result.score)+' p':n.field?amountText(n,result.value):valid.filter(v=>v>0).length+' / 7 pv'
        const caption=isBlank(n)?'Valitse kirjaustapa tai laskenta kynästä':track?'7 pv ka. '+round(avg(valid))+' p':n.field?'7 pv ka. '+amountText(n,avg(valid)):'Tehty 7 päivän aikana'
        const style={'--accent':color} as React.CSSProperties
        const hasKids=children(t,n.id).length>0
        const pencil=<button className="plain goal-pencil" aria-label={'Muokkaa korttia · '+n.label} disabled={customizing||!!editing&&editing.id!==n.id} onClick={()=>editing?edit(undefined):start(n)}><Pencil size={16}/></button>
        return !query&&expanded.includes(n.id)?<section id={'goal-'+n.id} className="library-open" key={n.id} style={style}>
          <div className="goal-surface">
            <div className="branch-main">
              <span className="badge" style={{color}}><SymbolIcon n={n} t={t}/></span>
              <button className="branch-toggle" aria-expanded="true" aria-label={'Sulje '+n.label} onClick={()=>toggle(n.id)}>
                <span><strong>{n.label}</strong><small>{label} · {caption}</small></span><ChevronUp size={17}/></button>
              {pencil}
              {!studio&&!editing&&!isBlank(n)&&(!n.calc||n.timer||n.check||hasKids)&&<button className="textbtn" aria-label={'Kirjaa · '+n.label} onClick={()=>log(n)}><Plus size={16}/>Kirjaa</button>}
            </div>
            {editing?.id===n.id?editor:<>
                {!editing&&!customizing&&(n.calc||n.kind==='group'&&!n.independent&&track)&&
                  <PickBar count={n.calc?.inputs.length??children(t,n.id).filter(k=>scoreEnabled(t,k)).length} open={()=>start(n,true)}/>}
              {n.goal!=null&&<p className="explain-goal">{sentence(n)}</p>}
              {!isBlank(n)&&<HistoryView store={s} date={date} n={n} inline/>}
              {!editing&&<button className="textbtn add-child" aria-label={'Lisää alakortti · '+n.label} onClick={()=>start(fresh(n.id))}><Plus size={15}/> Lisää alakortti</button>}
            </>}
          </div>
          {(hasKids||editing?.parent===n.id)&&cards(n.id)}
        </section>:<div key={n.id} style={style} className="tile-wrap">{pencil}<button className="card goal-read" aria-expanded="false" aria-label={'Avaa '+n.label} onClick={()=>query?view(n.id):toggle(n.id)}>
          <span className="line"><span className="badge" style={{color}}><SymbolIcon n={n} t={t}/></span>{n.parent&&track&&share(t,n)>0&&<small>{round(share(t,n))} %</small>}<ChevronRight size={18}/></span>
          <strong>{n.label}</strong><b>{label}</b>
          <small>{n.goal?periodName(n)+' · '+amountText(n,n.goal):caption}</small>
          {valid.length>1?<Spark values={vals} color={color}/>:<span className="placeholder-line"/>}
        </button></div>
      })}
    </div>
  }
  return <>
    {!studio&&<div className="page-title"><h1>Tavoitteet</h1>{s.prefs.story&&<button className="secondary" onClick={challenge}><Flag size={16}/>Viikkohaaste</button>}</div>}
    {!customizing&&!editing&&<div className="line library-tools"><input type="search" aria-label="Hae korttia" placeholder="Hae korttia" value={query} onChange={e=>search(e.target.value)}/>
      <TableButton open={table?()=>table(expanded.at(-1)):undefined}/>
      <button className="secondary" onClick={()=>start(fresh())}><Plus size={17}/> Uusi kortti</button></div>}
    {!studio&&!editing&&!!suggestions.length&&<button className="thought" onClick={()=>setThought(true)}><Lightbulb size={20}/><span><b>Pohdittavaa</b><small>{suggestions[0].n.label} jäi alle tavoitteen kolmena jaksona.</small></span><ChevronRight size={17}/></button>}
    {!s.tree.nodes.some(n=>!n.archived)&&!editing&&<p className="card">Ei vielä tavoitteita. Lisää ensimmäinen kortti ja valitse, kirjaatko arvon itse vai lasketko sen muista korteista.</p>}
    {cards()}
    {!studio&&legacy.length>0&&<><h2 className="daily-heading">{s.sampleSections?'Päivän mittarit':'Aiemmat mittarit'}</h2><div className="node-grid read-only daily-meters">
      {legacy.map(k=>{
        const {meter:m,value}=read(k,date)
        if(query&&!m.label.toLowerCase().includes(query.toLowerCase()))return null
        const Icon=symbolByName(m.icon??slotIcons[k])??Flag
        const tone=slotColor[k]??'var(--mint)'
        const style={'--accent':tone} as React.CSSProperties
        const vals=range(date,7).map(d=>read(k,d).value)
        const mean=avg(vals.filter((x):x is number=>x!=null))
        const pencil=<button className="plain goal-pencil" disabled={!!editing||customizing&&slot!==k} aria-label={'Muokkaa mittaria · '+m.label} onClick={()=>{
          openMeter(k);scroll('meter-'+k);customize(!customizing)
        }}><Pencil size={16}/></button>
        return slot===k?<section key={k} className="library-open" id={'goal-meter-'+k} style={style}><div className="goal-surface">
          <div className="branch-main"><span className="badge" style={{color:tone}}><Icon size={20}/></span>
            <button className="branch-toggle" aria-label={'Sulje mittari · '+m.label} aria-expanded="true" onClick={()=>{openMeter(undefined);customize(false)}}><strong>{m.label}</strong><ChevronUp size={17}/></button>{pencil}
          </div>
          {customizing?<><MeterEditor initialSlot={k} date={date} store={s} save={t=>{save(t);customize(false);scroll('meter-'+k)}}/>
            <button className="textbtn" onClick={()=>customize(false)}>Peruuta</button></>:<MeterReport slot={k} date={date} store={s} graph/>}
        </div></section>:<div key={k} style={style} className="tile-wrap">{pencil}
          <button className="card goal-read" disabled={customizing} aria-expanded="false" aria-label={'Avaa mittari · '+m.label} onClick={()=>{openMeter(k);scroll('meter-'+k)}}>
            <span className="line"><span className="badge" style={{color:tone}}><Icon size={21}/></span></span>
            <strong>{m.label}</strong><b>{meterText(m,value)}</b><small>7 pv ka. {meterText(m,mean)}</small>
            <Spark values={vals} color={tone}/>
          </button></div>
      })}</div></>}
    {thought&&<Sheet title="Pohdittavaa" close={()=>setThought(false)}>
      <div className="prose">
        <p>Vertailussa on kolme edellistä täyttä jaksoa. Päivätavoitteita tarkastellaan viikoittain. Keskiarvo vaatii kirjauksia vähintään puolelta päivistä, summa vähintään yhden kirjauksen. Tarkista ensin, jäikö jokin kirjaus tekemättä.</p>
        {suggestions.map(({n,values})=><div key={n.id} className="review-note"><h3>{path(t,n)}</h3>
          <p>{n.method==='today'?7:periodDays(n)} pv jaksot vanhimmasta uusimpaan · {values.map(v=>amountText(n,v)).join(' → ')}. Tavoite {amountText(n,n.goal)}.</p>
          <p>Onko määrä sopiva tähän elämäntilanteeseen? Jos tavoite tuntuu oikealta, auttaisiko eri ajankohta tai pienempi ensimmäinen askel?</p>
          <div className="line"><button className="textbtn" onClick={()=>view(n.id)}>Katso kehitys</button>
          <button className="textbtn" onClick={()=>{snooze(n);setThought(false)}}>Palaa 2 viikon päästä</button></div>
        </div>)}
      </div>
    </Sheet>}
  </>
}
