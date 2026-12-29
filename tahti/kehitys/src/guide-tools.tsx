import {useState} from 'react'
import {type Data,type Tree,type Node,placed,treeNode,path,replace} from './tree.ts'
import {type Day} from './model.ts'
import {timed,required} from './duration.ts'
import {TimeChoice} from './guide-card.tsx'
import {visibleCards,setTimer} from './guide.ts'
import {CardChoices,Cards,LinkRow} from './guide-ui.tsx'
import {Sheet,EditPanel} from './ui.tsx'
import {SymbolIcon,HistoryView} from './history.tsx'
import {MetricEdit} from './metric-edit.tsx'
import {RingsEditor} from './ring-ui.tsx'
import {TrackingEditor} from './tracking.tsx'
import {OrderEditor,Selections} from './tree-editor.tsx'
import {ScheduleEdit,ViewEditor} from './view-editor.tsx'
import {viewList} from './views.ts'
import {PreferencesForm} from './forms.tsx'

const titles={
  plans:'Aion-painikkeet',timer:'Ajanotto ja lomake',history:'Kortin historia',schedule:'Päivä ja viikkorytmi',view:'Lomakkeen osiot ja ehdot',
  prefs:'Viikkohaaste',rings:'Renkaiden asettelu',tracking:'Seurantakortit',order:'Etusivun järjestys',
  place:'Pikalistat',card:'Kortin kaikki asetukset'
}
export type Tool={type:keyof typeof titles,id?:string}
export type Changes={onDay:(d:Day)=>void,onTree:(t:Tree)=>void,onPrefs:(p:Data['prefs'])=>void}
export function Tools({s,date,tool,close,onDay,onTree,onPrefs,open,failed}:Changes&{
  s:Data,date:string,tool:Tool,close:(note?:string)=>void,open:(tool:Tool)=>void,failed:boolean}){
  const [draft,set]=useState(s.tree)
  const {type,id}=tool
  const t=s.tree,n=treeNode(t,id),title=titles[type]
  const cancel=()=>close()
  function apply(tree:Tree){
    if(failed)return
    onTree(tree)
    close('Muutokset tallennettu')
  }
  if(failed&&type!=='history')return <Sheet title={title} close={cancel}><p role="alert">Tarkista tallennustila ennen muokkausta.</p></Sheet>
  if(type==='card'&&n)return <MetricEdit store={s} date={date} original={n} pickFirst={false} save={apply} cancel={cancel}/>
  if(type==='plans'||type==='rings'||type==='timer'&&n){
    const current=treeNode(draft,id)
    return <EditPanel title={n?.label??title} className="guide-tool" dirty={draft!==t} cancel={cancel}
      footer={<div className="line"><button className="textbtn" onClick={cancel}>Peruuta</button>
        <button className="primary" onClick={()=>apply(draft)}>Tallenna</button></div>}>
      {type==='plans'?<>
        <p>Mitkä asiat haluat voida suunnitella etukäteen? Valitse kortit, joilla näkyy Aion-painike. Aiemmat aikomukset säilyvät.</p>
        <CardChoices t={draft} selected={draft.nodes.filter(k=>k.plan).map(k=>k.id)}
          toggle={k=>set(replace(draft,{...k,plan:!k.plan}))}/>
      </>:type==='rings'?<div className="editor-rings"><RingsEditor store={{...s,tree:draft}} date={date} save={set}/></div>:
        current&&<><p>Valitse, voiko asian kirjata ilman kestoa. Löydät ajastettavat asiat alapalkin Nyt-osiosta.</p>
          <TimeChoice t={draft} n={current} patch={p=>{
            const next={...current,...p}
            set(setTimer(draft,current,!timed(draft,next)?'none':required(next)?'required':'optional',next.timerForm))
          }}/></>}
    </EditPanel>
  }
  const pick=type==='timer'||type==='history'||type==='card'
  const list=pick?visibleCards(t):[]
  const choose=(k:Node)=>open({type,id:k.id})
  return <Sheet title={n?.label??title} close={cancel}>
    {type==='history'&&n?<HistoryView store={s} n={n} date={date} setup={()=>open({type:'card',id})}/>:
      pick&&<>
        <p>{type==='timer'?'Mille kortille haluaisit ajanoton? Voit myös vaihtaa siihen liitetyn lomakkeen.':
          type==='history'?'Valitse kortti. Voit vaihdella jaksoa ja verrata omia kirjauksia tavoitepisteisiin.':'Valitse kortti, jota haluat muuttaa.'}</p>
        <Cards t={t} nodes={list} render={k=><LinkRow icon={<SymbolIcon t={t} n={k}/>} label={k.label}
          note={type==='timer'&&timed(t,k)?'Ajanotto käytössä':k.parent?path(t,k):undefined} click={()=>choose(k)}/>}/>
      </>}
    {type==='view'&&<ViewEditor s={s} date={date} original={viewList(t).find(v=>v.id===id)} save={apply} close={cancel}/>}
    {type==='schedule'&&<ScheduleEdit t={t} date={date} d={s.days[date]??{}} update={onDay} change={onTree} close={cancel}/>}
    {type==='prefs'&&<PreferencesForm initial={s.prefs} total={placed(t,'home').length} save={prefs=>{onPrefs(prefs);close('Viikkohaaste tallennettu')}}/>}
    {type==='tracking'&&<TrackingEditor store={s} date={date} save={apply}/>}
    {type==='order'&&<OrderEditor t={t} save={apply}/>}
    {type==='place'&&<Selections t={t} save={apply} initial="home"/>}
  </Sheet>
}
