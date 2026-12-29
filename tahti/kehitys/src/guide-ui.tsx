import {useId,useLayoutEffect,useRef,useState,type ReactNode} from 'react'
import {ArrowLeft,ArrowRight,Check,ChevronRight,Search,Square} from 'lucide-react'
import {active,isBlank,path,type Tree,type Node,type Data} from './tree.ts'
import {type Draft} from './guide.ts'
import {SymbolIcon} from './history.tsx'

export type Base={s:Data,date:string,save:(t:Tree,id?:string)=>void,edit:(draft:Draft)=>void,leave:()=>void,failed:boolean}
export function Frame({title,intro,children,back,next,label='Jatka',issue,step,total,kicker,done=false}:{
  title:string,intro?:ReactNode,children:ReactNode,back?:()=>void,next?:()=>void,label?:string,issue?:string,
  step?:number,total?:number,kicker?:string,done?:boolean}){
  const heading=useRef<HTMLHeadingElement>(null)
  useLayoutEffect(()=>{
    const el=heading.current
    el?.closest('.guide-body')?.scrollTo(0,0)
    el?.focus({preventScroll:true})
  },[step,title])
  return <>
    <div className="sheet-body guide-body">
      {step!=null&&total&&<div className="guide-progress">
        <small>Vaihe {step+1} / {total}</small><progress value={step+1} max={total} aria-label="Edistyminen"/>
      </div>}
      {kicker&&<div className="guide-kicker">{kicker}</div>}
      <h2 tabIndex={-1} ref={heading}>{title}</h2>
      {intro&&<p className="guide-intro">{intro}</p>}
      {children}
    </div>
    {(next||back)&&<footer className="guide-footer">
      {issue&&<small role="status">{issue}</small>}
      <div className="guide-bar">
        {back&&<button className="guide-back" onClick={back}><ArrowLeft size={17}/>Takaisin</button>}
        {next&&<button className="primary" disabled={!!issue} onClick={next}>{label}{done?<Check size={18}/>:<ArrowRight size={17}/>}</button>}
      </div>
    </footer>}
  </>
}
export function LinkRow({icon,label,note,click,selected,disabled,aria,accent}:{icon?:ReactNode,label:string,note?:string,
  click:()=>void,selected?:boolean,disabled?:boolean,aria?:string,accent?:boolean}){
  const id=useId()
  return <button className="guide-link" aria-describedby={note?id:undefined} data-accent={accent} aria-label={aria??label} onClick={click} disabled={disabled} aria-pressed={selected}>
    {icon&&<span className="guide-icon">{icon}</span>}
    <span><strong>{label}</strong>{note&&<small id={id}>{note}</small>}</span>
    {selected==null?<ChevronRight size={17}/>:selected?<Check size={18}/>:<Square size={16}/>}
  </button>
}
export function Cards({t,nodes,render}:{t:Tree,nodes:Node[],render:(n:Node)=>ReactNode}){
  const [query,filter]=useState('')
  const visible=nodes.filter(n=>path(t,n).toLocaleLowerCase('fi').includes(query.toLocaleLowerCase('fi').trim()))
  return <>
    {nodes.length>6&&<search className="guide-search"><Search size={16}/>
      <input type="search" aria-label="Hae korttia" placeholder="Hae korttia" value={query} onChange={e=>filter(e.target.value)}/></search>}
    <div className="guide-list">{visible.map(n=><div key={n.id}>{render(n)}</div>)}</div>
    {query&&!visible.length&&<p>Ei osumia. Kokeile lyhyempää hakua.</p>}
  </>
}
export function CardChoices({t,nodes,selected,toggle}:{t:Tree,nodes?:Node[],selected:string[],toggle:(n:Node)=>void}){
  const cards=nodes??t.nodes.filter(n=>!isBlank(n)&&!n.source&&active(t,n))
  return <Cards t={t} nodes={cards} render={n=><LinkRow icon={<SymbolIcon t={t} n={n} size={19}/>} label={n.label}
    note={n.parent?path(t,n):undefined} selected={selected.includes(n.id)} click={()=>toggle(n)}/>}/>
}
export function Name({label,value,placeholder,change,submit,children,max=70}:{label:string,value:string,placeholder:string,
  change:(v:string)=>void,submit:()=>void,children:ReactNode,max?:number}){
  return <div className="edit-name"><form aria-label={label} onSubmit={e=>{e.preventDefault();submit()}}>
    <label className="edit-line">{label}<input name="name" type="text" autoComplete="off" maxLength={max} value={value}
      placeholder={placeholder} enterKeyHint="next" onChange={e=>change(e.target.value)}/></label>
  </form>{children}</div>
}
export function Suggestions({items,choose}:{items:string[],choose:(v:string)=>void}){
  return <div className="chips guide-examples">{items.map(label=><button key={label} onClick={()=>choose(label)}>{label}</button>)}</div>
}
