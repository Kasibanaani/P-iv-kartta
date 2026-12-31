import {useRef,useState} from 'react'
import {gridBase} from './composition.ts'
import type {Data,Tree} from './tree.ts'
import {same} from './vault.ts'

export type Restore={active:Data['prefs']['active'],snooze:Data['snooze'],comparison:Data['comparison']}
export type Publish=(t:Tree,origin:Tree,restore?:Restore)=>void

type Pending={origin:Tree,t:Tree,selected:string}
// Incomplete edits are local to the tab. Never put a broken meter in the live tree,
// the backup or the vault. Only reopen a draft against the version it started from.
function restore(key:string,origin:Tree){
  if(!key)return
  try{
    const draft:Pending=JSON.parse(sessionStorage.getItem(key)??'null')
    if(Array.isArray(draft?.t?.nodes)&&same(draft.origin,origin))return draft
  }catch{/* Private browsing may disable storage. */}
}

export function useGridSave(store:Data,mode?:string,publish?:Publish,failed?:boolean){
  const origin=store.tree
  const metadata=useRef(new WeakMap<Tree,Restore>())
  const key=mode?'tahti-grid-draft-'+mode:''
  const [draft]=useState(()=>restore(key,origin))
  const [base,setBase]=useState(()=>gridBase(origin))
  const [t,setTree]=useState(draft?.t??base)
  const [error,warn]=useState('')
  const [saved,mark]=useState(false)
  const state=useRef({origin,accepted:base,pending:!!draft})
  function sync(bad:string|undefined,reset:()=>void){
    if(!publish)return
    const prev=state.current
    if(origin!==prev.origin&&same(origin,prev.origin))prev.origin=origin
    if(origin!==prev.origin){
      // A replacement from the vault or a different editor invalidates local undo.
      if(prev.pending){
        warn('Tiedot muuttuivat muualla. Luonnosta ei yhdistetty.')
        return
      }
      const fresh=gridBase(origin)
      state.current={origin,accepted:fresh,pending:false}
      reset();setBase(fresh);setTree(fresh);mark(false)
      return
    }
    if(bad){
      prev.pending=true
      try{
        sessionStorage.setItem(key,JSON.stringify({origin,t,selected:bad}))
        warn('')
      }catch{warn('Luonnos vain tässä näkymässä')}
      return
    }
    if(prev.pending){
      try{sessionStorage.removeItem(key)}catch{/* No stored draft. */}
      warn('');prev.pending=false
    }
    if(t===prev.accepted)return
    const nodes=t.nodes.map(n=>{
      const label=n.label.trim()
      return label===n.label?n:{...n,label,field:n.field&&{...n.field,label},calc:n.calc&&{...n.calc,label}}
    })
    const next={...t,nodes}
    state.current={origin:next,accepted:t,pending:false}
    // withTree prunes these when removing a card. Remember them only on
    // the undo entry that actually removed it, without rolling back diary edits.
    if(t.nodes.length<prev.accepted.nodes.length){
      metadata.current.set(prev.accepted,{active:store.prefs.active,snooze:store.snooze,comparison:store.comparison})
    }
    publish(next,origin,t.nodes.length>prev.accepted.nodes.length?metadata.current.get(t):undefined)
    mark(true)
  }
  return {base,t,setTree,sync,saved,error:failed?'Tallennus estyi':error,initial:draft?.selected}
}
