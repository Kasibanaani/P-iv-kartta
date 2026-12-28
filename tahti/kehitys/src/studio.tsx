import {useEffect,useState} from 'react'
import {Check,SlidersHorizontal} from 'lucide-react'
import {GoalTable} from './goal-workspace.tsx'
import {Creator} from './creator.tsx'
import {type Data,placed,withTree,preserveScores} from './tree.ts'
import {Sheet} from './ui.tsx'
import {PreferencesForm} from './forms.tsx'

export function Studio({store,date,exit}:{store:Data,date:string,exit:(d?:Data)=>void}){
  const [draft,set]=useState(store)
  const [table,grid]=useState<{id?:string}>()
  const [modal,open]=useState<'confirm'|'challenge'>()
  const [incomplete,hint]=useState(false)
  const changed=store!==draft
  useEffect(()=>{
    function leave(e:BeforeUnloadEvent){if(changed)e.preventDefault()}
    window.addEventListener('beforeunload',leave)
    return ()=>window.removeEventListener('beforeunload',leave)
  },[changed])
  function apply(){
    const draftBox=document.querySelector<HTMLElement>('.inline-draft')
    if(draftBox){hint(true);draftBox.scrollIntoView({block:'start'});return}
    const total=placed(draft.tree,'home').length
    exit({...draft,prefs:{...draft.prefs,pace:Math.min(draft.prefs.pace,Math.max(total,1))}})
  }
  if(table)return <GoalTable studio store={draft} date={date} initial={table.id} exit={t=>{
    if(t)set(preserveScores(store,withTree({...draft,scoreRules:store.scoreRules},t),date))
    grid(undefined)
  }}/>
  return <div className="shell studio">
    <div className="studio-bar"><span><SlidersHorizontal size={17}/>Muokkaustila</span>
      <button onClick={()=>changed?open('confirm'):exit()}>Peruuta</button>
      <button className="primary" onClick={apply}><Check size={17}/>Valmis</button>
    </div>
    {incomplete&&<p className="draft-hint" role="alert">Tallenna tai sulje keskeneräinen kortti ennen viimeistelyä.</p>}
    <Creator table={id=>{grid({id});window.scrollTo(0,0)}} initial={{}} date={date} store={draft} save={t=>set(preserveScores(store,withTree({...draft,scoreRules:store.scoreRules},t),date))} challenge={()=>open('challenge')}/>
    {modal==='challenge'&&<Sheet title="Viikkohaaste" close={()=>open(undefined)}>
      <PreferencesForm total={placed(draft.tree,'home').length} initial={draft.prefs} save={prefs=>{set({...draft,prefs});open(undefined)}}/>
    </Sheet>}
    {modal==='confirm'&&<Sheet title="Perutaanko muutokset?" close={()=>open(undefined)}>
      <p>Muokkaustilan aikana tehdyt muutokset jäävät tallentamatta.</p>
      <div className="actions"><button className="secondary" onClick={()=>open(undefined)}>Jatka muokkausta</button><button className="danger" onClick={()=>exit()}>Hylkää muutokset</button></div>
    </Sheet>}
  </div>
}
