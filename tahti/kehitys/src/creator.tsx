import {Library} from './library.tsx'
import {useState,useRef} from 'react'
import {ArrowUpDown,ArrowUp,ArrowDown,X,Archive,ChartSpline,ChevronDown,ChevronUp,ClipboardList,Plus,Flag,Settings2,ArrowUpRight,House,Gauge,CircleGauge,ChartNoAxesCombined,FunctionSquare,Target,ChartLine,Check} from 'lucide-react'
import {type Data,type Tree,type Node,treeNode,children,share,rootOf,path,lineage,active,evaluate,historyValues,amountText,scoreEnabled,place,moveNode,replace,round,kinds} from './tree.ts'
import {avg} from './model.ts'
import {OrderEditor,TreeEditor,Selections} from './tree-editor.tsx'
import {FormMembership} from './form-membership.tsx'
import {viewList} from './views.ts'
import {SymbolIcon,HistoryView} from './history.tsx'
import {colors,PageCards,Sheet} from './ui.tsx'
import {Spark} from './chart.tsx'
import {MeterEditor} from './meter-editor.tsx'
import {TrackingEditor} from './tracking.tsx'
import {SymbolPicker} from './symbols.tsx'
import {WeightRows,GoalFields,GoalCurve,quickGoal} from './goal-controls.tsx'
import {RingsEditor,QuickTracker} from './ring-ui.tsx'
import {fromGoal,track,ringIds,isDaily,toggleRing} from './rings.ts'
import {allInputs,meterKeys,descriptor,type Reader} from './meters.ts'

type Props={store:Data,date:string,save:(t:Tree)=>void}
type Focus={id?:string,mode?:'edit'|'history'|'new'|'place'|'tracking'|'meters'|'formula'|'archive'|'order',tab?:'forms'|'home'}
type BranchProps=Props&{n:Node,added:(t:Tree,n:Node)=>void,opened:Set<string>,toggle:(id:string)=>void,searchTerm:string}

function EditorBranch({n,store:s,date,save,added,opened,toggle,searchTerm}:BranchProps){
  const t=s.tree,folder=n.kind==='group',kids=children(t,n.id)
  const open=opened.has(n.id),display=folder?open:!open
  const result=evaluate(s,n,date),color=colors[rootOf(t,n)],scored=scoreEnabled(t,n)
  const [detail,panel]=useState<'icon'|'average'|'curve'|'arrange'|'history'|'formula'|'edit'|'new'>()
  const head=useRef<HTMLElement>(null)
  const series=historyValues(s,n,date,14)
  const title=folder?kids.length+' '+(kids.length===1?'kortti':'korttia'):kinds[n.kind]
  const score=scored?round(result.score)+' p':n.field?amountText(n,result.value):''
  const change=(node:Node)=>save(replace(t,node))
  const edit=()=>action('edit')
  const activeSource=scored?'score:'+n.id:n.source??n.id
  const dailies=t.tracking?.filter(c=>isDaily(c)&&c.source===activeSource)??[]
  const linked=dailies.find(c=>ringIds(t).includes(c.id))??dailies[0]
  const inRing=!!linked&&ringIds(t).includes(linked.id)
  function pin(){
    if(!linked){
      const c=fromGoal(n,scored)
      save(track(t,{...c,id:'direct-'+activeSource,label:''},true))
    }else if(inRing&&linked.id==='direct-'+activeSource&&!meterKeys(s).some(k=>allInputs(descriptor(s,k)).some(i=>i.source==='card:'+linked.id))&&
      !t.nodes.some(node=>node.calc&&allInputs(node.calc).some(i=>i.source==='card:'+linked.id))){
      save({...toggleRing(t,linked.id,false),tracking:t.tracking?.filter(c=>c.id!==linked.id)})
    }else save(toggleRing(t,linked.id,!inRing))
  }
  function action(key:typeof detail){
    panel(detail===key?undefined:key)
    if(key!==detail&&['edit','new','formula','average','arrange'].includes(key??''))requestAnimationFrame(()=>{
      head.current?.querySelector(':scope > .goal-surface > .inline-section')?.scrollIntoView({block:'nearest'})
    })
  }
  const done=(value:Tree,node:Node)=>{panel(undefined);added(value,node)}
  const matches=(x:Node)=>!searchTerm||path(t,x).toLocaleLowerCase('fi').includes(searchTerm)||
    t.nodes.some(y=>active(t,y)&&y.label.toLocaleLowerCase('fi').includes(searchTerm)&&lineage(t,y).includes(x))
  const levels=lineage(t,n)
  const id='branch-'+n.id
  return <article ref={head} data-id={n.id} data-depth={Math.min(3,levels.length)} className={'edit-branch '+(folder?'is-group':'is-leaf')+(display?' is-open':'')} style={{'--branch':color} as React.CSSProperties}>
    <div className="goal-surface">
      <div className="branch-main">
        <button className="badge" aria-label={'Symboli · '+n.label} aria-expanded={detail==='icon'} onClick={()=>action('icon')}><SymbolIcon t={t} n={n} size={20}/></button>
        <button className="branch-toggle" aria-label={(display?'Sulje ':'Avaa ')+n.label} aria-expanded={display} aria-controls={id} onClick={()=>toggle(n.id)}>
          <span><strong>{n.label}</strong><small>{title}{n.parent&&scored?' · '+round(share(t,n))+' %':''}</small></span>
          <ChevronDown size={18}/></button>
        <button className="branch-history" aria-label={'Kehitys · '+n.label} title="Kehitys" aria-expanded={detail==='history'} onClick={()=>action('history')}>
          {series.filter(v=>v!=null).length>1?<Spark color={color} values={series}/>:<ChartSpline size={17}/>}
          <span>{score||'Kehitys'}</span>
        </button>
        <button className="plain" aria-label={'Asetukset · '+n.label} onClick={edit}><Settings2 size={18}/></button>
      </div>
      {detail==='icon'&&<SymbolPicker initialOpen value={n.icon} choose={icon=>{change({...n,icon});panel(undefined)}} preview={<SymbolIcon t={t} n={n}/>}/>}
      {detail==='history'&&<HistoryView store={s} date={date} n={n} inline/>}
      {detail==='edit'&&<section className="inline-section inline-draft">
        <div className="line"><h3>Kortin tiedot</h3><button className="plain" aria-label="Peruuta kortin muokkaus" onClick={()=>panel(undefined)}><X size={18}/></button></div>
        <TreeEditor t={t} store={s} date={date} n={n} save={done}/>
      </section>}
      {display&&detail!=='edit'&&<>
        {folder?<WeightRows t={t} n={n} save={save}/>:scored?<>
          <GoalFields n={n} store={s} date={date} change={change}/>
          <GoalCurve n={n} store={s} result={result} change={change}/>
        </>:<button className="set-target" onClick={()=>{
          const next=quickGoal(n)
          if(next.goal)change(next)
          else edit()
        }}><Target size={15}/>Aseta tavoite</button>}
        <div className="branch-actions">
          <FormMembership t={t} ids={[n.id]} commit={save} compact/>
          <button aria-label={'Päivän tavoitteet · '+n.label} aria-pressed={t.home.includes(n.id)} onClick={()=>save(place(t,'home',n.id))}><House size={15}/>Päivän tavoitteet</button>
          <button className="ring-shortcut" aria-label={'Rengas · '+n.label} aria-pressed={inRing} onClick={pin}><CircleGauge size={15}/>Rengas</button>
        </div>
        <div className="branch-links">
          {folder&&<button className="add-child" aria-label={'Lisää kortti · '+n.label} aria-expanded={detail==='new'} onClick={()=>action('new')}><Plus size={16}/>Lisää kortti</button>}
          <button aria-expanded={detail==='average'} aria-label={'Keskiarvo · '+n.label} onClick={()=>action('average')}><ChartLine size={15}/>Keskiarvo</button>
          <button aria-label={'Kaava · '+n.label} aria-expanded={detail==='formula'} onClick={()=>action('formula')}><FunctionSquare size={15}/>Kaava</button>
          {folder&&scored&&<button aria-expanded={detail==='curve'} onClick={()=>action('curve')}><ChartSpline size={15}/>Pistekäyrä</button>}
          {folder&&kids.length>1&&<button aria-expanded={detail==='arrange'} onClick={()=>action('arrange')}><ArrowUpDown size={14}/>Järjestä</button>}
        </div>
        {detail==='curve'&&folder&&scored&&<GoalCurve n={n} store={s} result={result} change={change}/>}
        {detail==='average'&&<section className="inline-section"><QuickTracker store={s} n={n} date={date} save={save} close={()=>panel(undefined)}/></section>}
        {detail==='arrange'&&<section className="inline-section order-list">
          {kids.map((child,i)=><div key={child.id} className="line order"><strong>{child.label}</strong><span>
            <button className="plain" aria-label={'Ylös '+child.label} disabled={!i} onClick={()=>save(moveNode(t,child,-1))}><ArrowUp size={17}/></button>
            <button className="plain" aria-label={'Alas '+child.label} disabled={i===kids.length-1} onClick={()=>save(moveNode(t,child,1))}><ArrowDown size={17}/></button>
          </span></div>)}
        </section>}
        {(detail==='new'||detail==='formula')&&<section className="inline-section inline-draft">
          <div className="line"><h3>{detail==='new'?'Uusi kortti':'Oma kaavakortti'}</h3>
            <button className="plain" aria-label="Peruuta lisäys" onClick={()=>panel(undefined)}><X size={18}/></button></div>
          {detail==='new'?<TreeEditor store={s} date={date} t={t} parent={n.id} save={done}/>:
            <MeterEditor store={s} date={date} formula source={activeSource} save={tree=>{save(tree);panel(undefined)}}/>}
        </section>}
      </>}
    </div>
    <div id={id} hidden={!display} className="branch-children">
      {display&&folder&&kids.filter(matches).map(child=>
        <EditorBranch key={child.id} n={child} store={s} date={date} save={save} added={added} opened={opened} toggle={toggle} searchTerm={searchTerm}/>)}
      {display&&folder&&kids.length>0&&<div className="end-branch">
        <button onClick={()=>{toggle(n.id);head.current?.scrollIntoView({block:'start'})}}><ChevronUp size={15}/>Sulje {n.label}</button>
        <button aria-expanded={detail==='new'} onClick={()=>action('new')}><Plus size={16}/>Lisää kortti</button>
      </div>}
    </div>
  </article>
}

export function Creator({store:s,date,initial,save,challenge,table}:Props&{table?:(id?:string)=>void,initial:Focus,challenge:()=>void}){
  const [legacy,old]=useState(false)
  const t=s.tree
  const [expanded,setExpanded]=useState<Set<string>>(()=>new Set(initial.id?[initial.id]:[]))
  const [dialog,show]=useState<Focus>(initial.mode?initial:{})
  const [find,search]=useState('')
  const [rings,arrange]=useState(false)
  const selected=treeNode(t,dialog.id)
  const close=()=>show({})
  const arch=t.nodes.filter(n=>n.archived&&!lineage(t,n).slice(0,-1).some(x=>x.archived))
  const term=find.trim().toLocaleLowerCase('fi')
  const results=term?t.nodes.filter(n=>active(t,n)&&n.label.toLocaleLowerCase('fi').includes(term)):[]
  const ancestors=new Set(results.flatMap(n=>lineage(t,n).map(m=>m.id)))
  const visible=children(t).filter(n=>!term||ancestors.has(n.id))
  function toggle(id:string){
    const changed=new Set(expanded)
    if(changed.has(id))changed.delete(id)
    else changed.add(id)
    setExpanded(changed)
  }
  function searchTree(value:string){
    search(value)
    const word=value.trim().toLocaleLowerCase('fi')
    if(!word)return
    const hits=t.nodes.filter(n=>active(t,n)&&n.label.toLocaleLowerCase('fi').includes(word))
    setExpanded(new Set(hits.flatMap(n=>lineage(t,n).filter(m=>m.kind==='group').map(m=>m.id))))
  }
  const saveClose=(tree:Tree)=>{save(tree);close()}
  function saveNode(tree:Tree,n:Node){
    save(tree);close();search('')
    if(n.archived)return
    const open=new Set(expanded)
    for(const parent of lineage(tree,n))if(parent.kind==='group')open.add(parent.id)
    if(n.kind!=='group')open.delete(n.id)
    setExpanded(open)
    if(dialog.mode==='new'||treeNode(t,n.id)?.parent!==n.parent)requestAnimationFrame(()=>{
      document.getElementById('branch-'+n.id)?.closest('article')?.scrollIntoView({block:'center'})
    })
  }
  const labels={tracking:'Etusivun kortit',meters:'Päivän mittarit',formula:'Oma kaavakortti',edit:selected?.label??'Muokkaa',history:selected?.label??'Kehitys',new:'Lisää kortti',place:'Näkyvät kortit',archive:'Arkisto',order:'Järjestys'}
  return <>
    <div className="page-title"><h1>Seurattavat</h1><button className="secondary" onClick={()=>arrange(!rings)} aria-expanded={rings}><CircleGauge size={18}/>Renkaat</button></div>
    {rings&&<section className="editor-rings card"><RingsEditor store={s} date={date} save={save}/><button className="textbtn" onClick={()=>arrange(false)}><Check size={16}/>Sulje renkaat</button></section>}
    <div className="creator-actions">
      {!!viewList(t).length&&<button aria-label="Lomakkeet" onClick={()=>show({mode:'place',tab:'forms'})}><ClipboardList size={18} color="var(--mint)"/>Lomakkeet <small>{viewList(t).length}</small></button>}
      <button onClick={()=>show({mode:'place',tab:'home'})}><House size={17}/>Päivän tavoitteet</button>
      <button onClick={()=>show({mode:'order'})}><ArrowUpDown size={16}/>Järjestys</button>
      {(s.sampleSections||t.meters)&&<button onClick={()=>show({mode:'meters'})}><Gauge size={17} color="var(--mint)"/>{s.sampleSections?'Mittarit':'Aiemmat mittarit'}</button>}
      <button onClick={()=>show({mode:'tracking'})}><ChartNoAxesCombined size={17}/>Keskiarvokortit</button>
      {s.sampleSections&&<button onClick={()=>show({mode:'formula'})}><FunctionSquare size={17}/>Kaavakortti</button>}
      <button onClick={challenge}><Flag size={16}/>Haaste</button>
      {!!arch.length&&<button onClick={()=>show({mode:'archive'})}><Archive size={16}/>Arkisto</button>}
    </div>
    {!!s.tree.nodes.length&&!s.tree.nodes.some(n=>n.independent)&&<button className="textbtn" onClick={()=>old(!legacy)}>{legacy?'Takaisin kortteihin':'Aiempi ryhmämuokkain'}</button>}
    {!legacy||s.tree.nodes.some(n=>n.independent)?<Library studio table={table} save={save} store={s} date={date} challenge={challenge} log={()=>{}} snooze={()=>{}}/>:<><div className="line root-heading"><h2>Kortit</h2><input type="search" aria-label="Etsi kortteja" placeholder="Etsi kortteja" value={find} onChange={e=>searchTree(e.target.value)}/></div>
    <div className="goal-tree">
      {visible.map(n=><EditorBranch key={n.id} n={n} store={s} date={date} save={save} added={saveNode} opened={expanded} toggle={toggle} searchTerm={term}/>)}
      {!term&&<button className="add-root" onClick={()=>show({mode:'new'})}><Plus size={21}/>Lisää kortti</button>}
      {!visible.length&&<p>Ei osumia.</p>}
    </div></>}
    {dialog.mode&&<Sheet title={labels[dialog.mode]} key={dialog.mode+dialog.id} close={close}>
      {(dialog.mode==='edit'||dialog.mode==='new')&&<TreeEditor store={s} date={date} n={dialog.mode==='edit'?selected:undefined} t={t} save={saveNode} parent={dialog.mode==='new'?dialog.id:undefined}/>}
      {dialog.mode==='history'&&selected&&<HistoryView store={s} date={date} n={selected} setup={()=>show({mode:'edit',id:selected.id})}/>}
      {dialog.mode==='tracking'&&<TrackingEditor store={s} date={date} save={saveClose}/>}
      {(dialog.mode==='meters'||dialog.mode==='formula')&&<MeterEditor store={s} date={date} save={saveClose} formula={dialog.mode==='formula'} source={selected?(scoreEnabled(t,selected)?'score:'+selected.id:selected.id):undefined}/>}
      {dialog.mode==='place'&&<Selections t={t} save={saveClose} initial={dialog.tab??'forms'}/>}
      {dialog.mode==='archive'&&arch.map(n=><div className="line option" key={n.id}><span>{path(t,n)}</span><button className="secondary" onClick={()=>saveClose(replace(t,{...n,archived:false}))}>Palauta</button></div>)}
      {dialog.mode==='order'&&<OrderEditor t={t} save={saveClose}/>}
    </Sheet>}
  </>
}
export function AreaScores({store:s,date,reader,open}:{reader:Reader,store:Data,date:string,open:(id?:string)=>void}){
  return <section className="card score-summary"><div className="line"><h2>Tavoitepisteet</h2><button className="textbtn" onClick={()=>open()}>Seurattavat <ArrowUpRight size={15}/></button></div>
    <div className="range-summary"><PageCards items={children(s.tree)} columns={window.innerWidth<=680?2:7}>{n=>{
      const v=historyValues(s,n,date,7,reader)
      const valid=v.filter((x):x is number=>x!=null)
      const color=colors[rootOf(s.tree,n)]
      const scored=scoreEnabled(s.tree,n)
      return <button key={n.id} onClick={()=>open(n.id)}><span><SymbolIcon t={s.tree} n={n} size={16}/>{n.label}</span>
        <b style={{color}}>{scored?round(v.at(-1)):amountText(n,v.at(-1))} {scored&&<small>/ 100</small>}</b><small>7 pv ka. {scored?round(avg(valid)):amountText(n,avg(valid))}</small><Spark color={color} values={v}/></button>
    }}</PageCards></div>
    <small>Tavoitteesta voi saada 100 pistettä. Päiväpisteet lasketaan päivän omilla tavoitteilla. Kirjaus jälkikäteen päivittää myös pisteet.</small>
  </section>
}
export type {Focus}
