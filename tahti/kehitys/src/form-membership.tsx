import {useState} from 'react'
import {ClipboardList} from 'lucide-react'
import type {Tree} from './tree.ts'
import {formNames,formSections,setMembership} from './views.ts'
import {Sheet} from './ui.tsx'
import './field-controls.css'

type Props={t:Tree,ids:string[],commit:(next:Tree)=>void,compact?:boolean}
export function FormMembership({t,ids,commit,compact}:Props){
  const [open,toggle]=useState(false)
  const forms=formSections(t)
  if(!forms.length)return <small>Ei lomakkeita. Luo lomake plusvalikosta.</small>
  const choices=()=> <div className="chips form-membership" role="group" aria-label="Lomakkeet">
    {forms.map(({id,view,index,label,ids:members})=>{
      const selected=new Set(members)
      const some=ids.some(id=>selected.has(id)),all=ids.length>0&&ids.every(id=>selected.has(id))
      return <button type="button" key={id} disabled={!ids.length} aria-pressed={all?true:some?'mixed':false}
        onClick={()=>commit(setMembership(t,ids,view.id,!all,index))}>
        {label}{some&&!all&&<small> · osa</small>}
      </button>
    })}
  </div>
  if(!compact)return choices()
  const one=ids.length===1?t.nodes.find(n=>n.id===ids[0]):undefined
  const names=one?formNames(t,one.id,forms):[]
  const title='Lomakkeet'+(one?' · '+one.label:'')
  return <>
    <button type="button" className="forms-trigger" aria-label={title} title={names.join(', ')||title} disabled={!ids.length} aria-haspopup="dialog" onClick={()=>toggle(true)}>
      <ClipboardList size={15}/><span>Lomakkeet</span>{one&&names.length}
    </button>
    {open&&<Sheet title={title} close={()=>toggle(false)}>
      {ids.length>1&&<p className="sub">Valittuna {ids.length} korttia. Jos vain osa kuuluu lomakkeeseen, painallus lisää loput.</p>}
      {choices()}
    </Sheet>}
  </>
}
