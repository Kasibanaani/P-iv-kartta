import {instrument,supplement} from './instruments.ts'
import {Dock} from './dock.tsx'
import {TableButton} from './goal-workspace.tsx'
import {MetricEdit,sentence,fresh} from './metric-edit.tsx'
import {useState,useEffect,useMemo,useLayoutEffect,useRef} from 'react'
import {ChevronRight,ChevronUp,Pencil,Plus,Flag,Lightbulb} from 'lucide-react'
import {isBlank,type Data,type Tree,type Node,type Place,treeNode,rootOf,path,lineage,historyValues,amountText,periodDays,periodName,children,evaluate,round,scoreEnabled,share} from './tree.ts'
import {colors,PageCards,Sheet} from './ui.tsx'
import {HistoryView,SymbolIcon} from './history.tsx'
import {Spark} from './chart.tsx'
import {reviews} from './patterns.ts'
import {avg,range} from './model.ts'
import {type Reader,type Slot,meterKeys,makeReader,meterText,slotIcons,slotColor} from './meters.ts'
import {MeterEditor} from './meter-editor.tsx'
import {MeterReport} from './meter-report.tsx'
import {symbolByName} from './symbols.tsx'

export function Library({store:s,date,reader,initial,log,challenge,snooze,save,studio=false,editingChanged,table}:{reader?:Reader,table?:(id?:string)=>void,editingChanged?:(v:boolean)=>void,studio?:boolean,save:(t:Tree)=>void,store:Data,date:string,initial?:string,log:(n?:Node,mode?:Place)=>void,challenge:()=>void,snooze:(n:Node)=>void}){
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
  const [customizing,customize]=useState<Slot>()
  const read=useMemo(()=>reader??makeReader(s),[reader,s])
  useEffect(()=>{
    if(!editing&&!customizing)return
    editingChanged?.(true)
    const guard=(e:BeforeUnloadEvent)=>e.preventDefault()
    window.addEventListener('beforeunload',guard)
    return ()=>{editingChanged?.(false);window.removeEventListener('beforeunload',guard)}
  },[editing,customizing,editingChanged])
  const [query,search]=useState('')
  const [results,show]=useState<string[]>([])
  const visible=query?results:expanded
  const matches=(label:string)=>label.toLocaleLowerCase('fi').includes(query.toLocaleLowerCase('fi'))
  const meters=studio?[]:legacy.filter(k=>!query||matches(read(k,date).meter.label))
  const newCard=editing&&!treeNode(t,editing.id)
  function start(n:Node,pick=false){
    if(editing||customizing)return
    setPickFirst(pick);edit(n)
  }
  function finish(tree:Tree,n:Node){
    save(tree);edit(undefined)
    if(!n.archived&&(newCard||editing?.parent!==n.parent)){
      search('');setExpanded(lineage(tree,n).map(k=>k.id));scroll(n.id)
    }
  }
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
  // A full-width report can move to another grid row. Keep its top edge in place.
  const anchor=useRef<{id:string,top:number}|undefined>(undefined)
  function hold(id:string){
    const el=document.getElementById('goal-'+id)
    if(el)anchor.current={id,top:el.getBoundingClientRect().top}
  }
  useLayoutEffect(()=>{
    const a=anchor.current
    if(!a)return
    anchor.current=undefined
    const el=document.getElementById('goal-'+a.id)
    if(!el)return
    // WebKit rounds fractional scroll positions down in both directions.
    window.scrollBy(0,Math.round(el.getBoundingClientRect().top-Math.max(0,a.top)))
    el.querySelector<HTMLElement>('button[aria-expanded]')?.focus({preventScroll:true})
  },[expanded,results,slot])
  function toggle(id:string){
    hold(id)
    const next=visible.includes(id)?visible.filter(k=>k!==id):[...visible,id]
    if(query)show(next)
    else setExpanded(next)
  }
  function toggleMeter(k:Slot){
    hold('meter-'+k)
    openMeter(slot===k?undefined:k)
  }
  function cards(parent?:string):React.ReactNode{
    const list=query&&!parent?t.nodes.filter(n=>{
      if(!matches(n.label))return false
      const chain=lineage(t,n)
      if(chain.some(c=>c.archived))return false
      // A matching descendant is shown either in its open branch or as a search hit.
      for(let i=chain.length-2;i>=0&&results.includes(chain[i].id);i--)if(matches(chain[i].label))return false
      return true
    }):children(t,parent)
    if(!list.length)return query&&!parent&&!meters.length?<p>Ei osumia</p>:null
    return <div className="node-grid read-only">
      <PageCards items={list} columns={window.innerWidth<=830?2:4} immediate={!!(initial||parent||query||focus||studio)}>{n=>{
        const color=colors[rootOf(t,n)]
        const track=scoreEnabled(t,n)
        const result=evaluate(s,n,date,read.sample)
        const vals=historyValues(s,n,date,7,read),valid=vals.filter((x):x is number=>x!=null)
        const label=isBlank(n)?'Tyhjä kortti':track?round(result.score)+' p':n.field?amountText(n,result.value):valid.filter(v=>v>0).length+' / 7 pv'
        const extra=supplement(t,n,date,read)
        const caption=extra|| (isBlank(n)?'Valitse kirjaustapa tai laskenta kynästä':track?'7 pv ka. '+round(avg(valid))+' p':n.field?'7 pv ka. '+amountText(n,avg(valid)):'Tehty 7 päivän aikana')
        const style={'--accent':color} as React.CSSProperties
        const hasKids=children(t,n.id).length>0
        const pencil=<button className="plain goal-pencil" aria-label={'Muokkaa korttia · '+n.label} aria-haspopup="dialog" onClick={()=>start(n)}><Pencil size={16}/></button>
        const open=visible.includes(n.id)
        const picker=(n.calc||n.kind==='group'&&!n.independent&&track)&&<button className="tile-pick" aria-label={'Poimi · '+n.label} aria-haspopup="dialog" onClick={()=>start(n,true)}>Poimi</button>
        return open?<section id={'goal-'+n.id} className="library-open" key={n.id} style={style}>
          <div className="goal-surface">
            <div className="branch-main">
              <span className="badge" style={{color}}><SymbolIcon n={n} t={t}/></span>
              <button className="branch-toggle" aria-expanded="true" aria-label={'Sulje '+n.label} onClick={()=>toggle(n.id)}>
                <span><strong>{n.label}</strong><small>{label} · {caption}</small></span><ChevronUp size={17}/></button>
              {picker}{pencil}
              {!studio&&!isBlank(n)&&(!n.calc||n.timer||n.check||hasKids)&&<button className="textbtn" aria-label={'Kirjaa · '+n.label} onClick={()=>log(n)}><Plus size={16}/>Kirjaa</button>}
            </div>
            {n.goal!=null&&<p className="explain-goal">{sentence(n)}</p>}
            {!isBlank(n)&&<HistoryView store={s} date={date} n={n} inline/>}
            {!isBlank(n)&&<button className="textbtn add-child" onClick={()=>start(instrument(s,n,fresh()))}><Plus size={15}/> Luo mittari tästä</button>}
            <button className="textbtn add-child" aria-label={'Lisää alakortti · '+n.label} onClick={()=>start(fresh(n.id))}><Plus size={15}/> Lisää alakortti</button>
          </div>
          {hasKids&&cards(n.id)}
        </section>:<div key={n.id} id={'goal-'+n.id} style={style} className="tile-wrap">{picker}{pencil}<button className="card goal-read" aria-expanded="false" aria-label={'Avaa '+n.label} onClick={()=>toggle(n.id)}>
          <span className="line"><span className="badge" style={{color}}><SymbolIcon n={n} t={t}/></span></span>
          <strong>{n.label}</strong><b>{label}{n.parent&&track&&share(t,n)>0&&<small> · {round(share(t,n))} %</small>}</b>
          <small>{n.goal?periodName(n)+' · '+amountText(n,n.goal):caption}</small>
          {valid.length>1?<Spark values={vals} color={color}/>:<span className="placeholder-line"/>}
        </button></div>
      }}</PageCards>
    </div>
  }
  const tools=<div className="line library-tools"><input type="search" aria-label="Hae korttia" placeholder="Hae korttia" value={query} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}} onChange={e=>{search(e.target.value);show([])}}/>
      <div className="dock-end">{!studio&&s.prefs.story&&<button className="page-link" aria-label="Viikkohaaste" title="Viikkohaaste" onClick={challenge}><Flag size={16}/><span>Viikkohaaste</span></button>}
      <TableButton open={table?()=>table(visible.at(-1)):undefined}/>
      <button className="secondary" aria-label="Uusi kortti" onClick={()=>start(fresh())}><Plus size={17}/><span>Uusi kortti</span></button></div></div>
  return <>
    {studio?tools:<><div className="page-title"><h1>Tavoitteet</h1></div><Dock>{tools}</Dock></>}
    {!studio&&!query&&!!suggestions.length&&<button className="thought" onClick={()=>setThought(true)}><Lightbulb size={20}/><span><b>Pohdittavaa</b><small>{suggestions[0].n.label} jäi alle tavoitteen kolmena jaksona.</small></span><ChevronRight size={17}/></button>}
    {!s.tree.nodes.some(n=>!n.archived)&&<p className="card">Ei vielä tavoitteita. Lisää ensimmäinen kortti ja valitse, kirjaatko arvon itse vai lasketko sen muista korteista.</p>}
    {cards()}
    {!studio&&meters.length>0&&<><h2 className="daily-heading">{s.sampleSections?'Päivän mittarit':'Aiemmat mittarit'}</h2><div className="node-grid read-only daily-meters">
      {meters.map(k=>{
        const {meter:m,value}=read(k,date)
        const Icon=symbolByName(m.icon??slotIcons[k])??Flag
        const tone=slotColor[k]??'var(--mint)'
        const style={'--accent':tone} as React.CSSProperties
        const vals=range(date,7).map(d=>read(k,d).value)
        const mean=avg(vals.filter((x):x is number=>x!=null))
        const pencil=<button className="plain goal-pencil" aria-haspopup="dialog" aria-label={'Muokkaa mittaria · '+m.label} onClick={()=>customize(k)}><Pencil size={16}/></button>
        return slot===k?<section key={k} className="library-open" id={'goal-meter-'+k} style={style}><div className="goal-surface">
          <div className="branch-main"><span className="badge" style={{color:tone}}><Icon size={20}/></span>
            <button className="branch-toggle" aria-label={'Sulje mittari · '+m.label} aria-expanded="true" onClick={()=>toggleMeter(k)}><strong>{m.label}</strong><ChevronUp size={17}/></button>{pencil}
          </div>
          <MeterReport slot={k} date={date} store={s} graph/>
        </div></section>:<div key={k} id={'goal-meter-'+k} style={style} className="tile-wrap">{pencil}
          <button className="card goal-read" aria-expanded="false" aria-label={'Avaa mittari · '+m.label} onClick={()=>toggleMeter(k)}>
            <span className="line"><span className="badge" style={{color:tone}}><Icon size={21}/></span></span>
            <strong>{m.label}</strong><b>{meterText(m,value)}</b><small>7 pv ka. {meterText(m,mean)}</small>
            <Spark values={vals} color={tone}/>
          </button></div>
      })}</div></>}
    {editing&&<MetricEdit key={editing.id} store={s} date={date} original={editing} derive={n=>{setPickFirst(false);edit(n)}} pickFirst={pickFirst} cancel={()=>edit(undefined)} save={finish}/>}
    {customizing&&<MeterEditor initialSlot={customizing} date={date} store={s} cancel={()=>customize(undefined)} save={t=>{save(t);customize(undefined)}}/>}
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
