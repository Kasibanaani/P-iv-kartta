import {useState,useEffect} from 'react'
import {ChevronRight,ChevronUp,ChartSpline,Plus,Flag,Lightbulb} from 'lucide-react'
import {type Data,type Node,type Place,treeNode,rootOf,path,lineage,historyValues,amountText,periodDays,periodName,children,evaluate,round,scoreEnabled,share} from './tree.ts'
import {colors,Sheet} from './ui.tsx'
import {HistoryView,SymbolIcon} from './history.tsx'
import {Spark} from './chart.tsx'
import {reviews} from './patterns.ts'
import {avg} from './model.ts'

export function Library({store:s,date,initial,log,challenge,snooze}:{store:Data,date:string,initial?:string,log:(n?:Node,mode?:Place)=>void,challenge:()=>void,snooze:(n:Node)=>void}){
  const t=s.tree
  const trail=(id?:string)=>{
    const node=treeNode(t,id)
    return node?lineage(t,node).map(n=>n.id):[]
  }
  const [thought,setThought]=useState(false)
  const [expanded,setExpanded]=useState<string[]>(()=>trail(initial))
  const [graphs,showGraph]=useState<string[]>(()=>initial?[initial]:[])
  const [focus,scroll]=useState(initial)
  useEffect(()=>{
    if(!focus)return
    document.getElementById('goal-'+focus)?.scrollIntoView({block:'start'})
    scroll(undefined)
  },[focus])
  const suggestions=reviews(s,date)
  function view(id:string){
    setThought(false);setExpanded(trail(id));showGraph([id]);scroll(id)
  }
  function toggle(id:string){
    if(expanded.includes(id))setExpanded(expanded.filter(k=>k!==id))
    else{setExpanded([...expanded,id]);scroll(id)}
  }
  function cards(parent?:string):React.ReactNode{
    const list=children(t,parent)
    if(!list.length)return null
    return <div className="node-grid read-only">
      {list.map(n=>{
        const color=colors[rootOf(t,n)]
        const track=scoreEnabled(t,n)
        const result=evaluate(s,n,date)
        const vals=historyValues(s,n,date,7),valid=vals.filter((x):x is number=>x!=null)
        const label=track?round(result.score)+' p':n.field?amountText(n,result.value):valid.length+' / 7 pv'
        const caption=track?'7 pv ka. '+round(avg(valid))+' p':n.field?'7 pv ka. '+amountText(n,avg(valid)):'Tehty 7 päivän aikana'
        const style={'--accent':color} as React.CSSProperties
        const hasKids=children(t,n.id).length>0
        const graph=!hasKids||graphs.includes(n.id)
        return expanded.includes(n.id)?<section id={'goal-'+n.id} className="library-open" key={n.id} style={style}>
          <div className="goal-surface">
            <div className="branch-main">
              <span className="badge" style={{color}}><SymbolIcon n={n} t={t}/></span>
              <button className="branch-toggle" aria-expanded="true" aria-label={'Sulje '+n.label} onClick={()=>toggle(n.id)}>
                <span><strong>{n.label}</strong><small>{label} · {caption}</small></span><ChevronUp size={17}/></button>
              {hasKids&&<button className="plain" aria-label={'Kehitys · '+n.label} aria-expanded={graph} onClick={()=>
                showGraph(graph?graphs.filter(k=>k!==n.id):[...graphs,n.id])}><ChartSpline size={19}/></button>}
              <button className="textbtn" aria-label={'Kirjaa · '+n.label} onClick={()=>log(n)}><Plus size={16}/>Kirjaa</button>
            </div>
            {graph&&<HistoryView store={s} date={date} n={n} inline/>}
          </div>
          {hasKids&&cards(n.id)}
        </section>:<button key={n.id} style={style} className="card goal-read" aria-expanded="false" aria-label={'Avaa '+n.label} onClick={()=>toggle(n.id)}>
          <span className="line"><span className="badge" style={{color}}><SymbolIcon n={n} t={t}/></span>{n.parent&&track&&<small>{round(share(t,n))} %</small>}<ChevronRight size={18}/></span>
          <strong>{n.label}</strong><b>{label}</b>
          <small>{n.goal?periodName(n)+' · '+amountText(n,n.goal):caption}</small>
          {valid.length>1?<Spark values={vals} color={color}/>:<span className="placeholder-line"/>}
        </button>
      })}
    </div>
  }
  return <>
    <div className="page-title"><h1>Tavoitteet</h1>{s.prefs.story&&<button className="secondary" onClick={challenge}><Flag size={16}/>Viikkohaaste</button>}</div>
    {!!suggestions.length&&<button className="thought" onClick={()=>setThought(true)}><Lightbulb size={20}/><span><b>Pohdittavaa</b><small>{suggestions[0].n.label} jäi alle tavoitteen kolmena jaksona.</small></span><ChevronRight size={17}/></button>}
    {cards()}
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
