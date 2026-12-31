import {createContext,useContext,useState,useSyncExternalStore} from 'react'

export type Draft={values:Record<string,number>,picks?:string[]}
const empty:Draft={values:{}}
// One pending entry per day and card in this app session. Editors use a private copy.
export function draftStore(){
  const drafts=new Map<string,Draft>(),listeners=new Set<()=>void>()
  return {
    read:(key:string)=>drafts.get(key)??empty,
    write(key:string,draft?:Draft){
      if(draft&&Object.keys(draft.values).length)drafts.set(key,draft)
      else drafts.delete(key)
      listeners.forEach(fn=>fn())
    },
    subscribe(fn:()=>void){listeners.add(fn);return ()=>{listeners.delete(fn)}}
  }
}
export const DraftContext=createContext<ReturnType<typeof draftStore>|null>(null)
export function useDraft(key:string,preview?:boolean){
  const shared=useContext(DraftContext)
  const [local]=useState(draftStore)
  const store=!preview&&shared||local
  const draft=useSyncExternalStore(store.subscribe,()=>store.read(key))
  return [draft,(d?:Draft)=>store.write(key,d)] as const
}
