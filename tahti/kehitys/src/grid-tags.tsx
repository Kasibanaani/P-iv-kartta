import {useState} from 'react'
import {Check,Hash,Plus} from 'lucide-react'
import {Sheet} from './ui.tsx'
import {allTags} from './composition.ts'
import type {Node,Tree} from './tree.ts'

export type TagFilter={list:string[],none?:boolean,every?:boolean}
export function tagMatch(n:Node|undefined,f:TagFilter){
  if(!n)return false
  if(f.none)return !n.tags?.length
  const has=(label:string)=>!!n.tags?.includes(label)
  return !f.list.length||(f.every?f.list.every(has):f.list.some(has))
}

export function TagEditor({t,ids,commit,close}:{t:Tree,ids:string[],commit:(t:Tree)=>void,close?:()=>void}){
  const [open,setOpen]=useState(false),[name,type]=useState('')
  const nodes=t.nodes.filter(n=>ids.includes(n.id))
  const tags=allTags(t)
  const clean=name.trim().replace(/^#+/,'').trim()
  function apply(label:string,on:boolean){
    if(!label)return
    commit({...t,tagNames:[...new Set([...tags,label])],nodes:t.nodes.map(n=>{
      if(!ids.includes(n.id)||!!n.tags?.includes(label)===on)return n
      const old=n.tags??[]
      return {...n,tags:on?[...old,label]:old.filter(k=>k!==label)}
    })})
    type('')
  }
  function finish(){setOpen(false);close?.()}
  return <>
    {!close&&<button className="bar-add" onClick={()=>setOpen(true)}><Hash size={16}/>Tunnisteet</button>}
    {(open||close)&&<Sheet title={'Tunnisteet · '+(nodes.length===1?nodes[0].label||'Uusi kortti':nodes.length+' korttia')} close={finish}>
      <div className="tag-picker" onKeyDown={e=>e.stopPropagation()}>
        <form className="line" onSubmit={e=>{e.preventDefault();apply(tags.find(l=>l.toLocaleLowerCase('fi')===clean.toLocaleLowerCase('fi'))??clean,true)}}>
          <input aria-label="Luo tunniste" placeholder="Uusi tunniste" value={name} onChange={e=>type(e.target.value)} maxLength={40}/>
          <button className="secondary" disabled={!clean}><Plus size={16}/>Lisää</button>
        </form>
        <div className="chips">{tags.map(tag=>{
          const count=nodes.filter(n=>n.tags?.includes(tag)).length,all=count===nodes.length
          return <button key={tag} aria-pressed={all?true:count?'mixed':false} onClick={()=>apply(tag,!all)}>
            {all?<Check size={15}/>:<Hash size={14}/>}{tag}{!!count&&!all&&' '+count+'/'+nodes.length}
          </button>
        })}</div>
        <button className="primary" onClick={finish}>Valmis</button>
      </div>
    </Sheet>}
  </>
}
