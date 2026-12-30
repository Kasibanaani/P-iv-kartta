import {useDeferredValue,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {Dumbbell,Apple,MoonStar,Wallet,UsersRound,BriefcaseBusiness,Brain,Footprints,Droplets,Leaf,ChevronLeft,X} from 'lucide-react'
import {type Area,type GoalKey} from './model.ts'

export const icons={sport:Dumbbell,food:Apple,sleep:MoonStar,money:Wallet,social:UsersRound,work:BriefcaseBusiness,mind:Brain}
export const colors={sport:'#ff9e71',food:'#b0dc8b',sleep:'#9bafff',money:'#67d6bd',social:'#f69cae',work:'#ffd07f',mind:'#be9ce7'}
// Long grids can contain hundreds of SVG charts. Mount the first screen immediately
// and append the remaining keyed cards at lower priority without rebuilding the first rows.
// Explicit destinations and the layout editor need all rows from the start.
export function PageCards<T>({items,columns,immediate=false,compact=0,children:render}:{
  items:T[],columns:number,immediate?:boolean,compact?:number,children:(item:T)=>React.ReactElement
}){
  // Allow one spare row and don't charge full card height for shortcut buttons.
  const limit=immediate?items.length:columns*(Math.ceil(window.innerHeight/125)+1)+compact
  const complete=useDeferredValue(true,items.length<=limit)
  const first=useMemo(()=>items.slice(0,limit).map(render),[items,limit,render])
  return complete&&items.length>limit?first.concat(items.slice(limit).map(render)):first
}
export function Badge({area,goal,size=20}:{area:Area,goal?:GoalKey,size?:number}){
  const Icon=goal==='steps'?Footprints:goal==='water'?Droplets:goal==='pause'?Leaf:icons[area]
  return <span className="badge" style={{color:colors[area]}}><Icon size={size}/></span>
}
export function useModal(fit:boolean){
  const ref=useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{
    const dialog=ref.current!
    const viewport=fit&&window.visualViewport
    function resize(){
      if(!viewport||viewport.scale!==1)return
      dialog.style.setProperty('--view-height',viewport.height+'px')
      dialog.style.setProperty('--view-top',viewport.offsetTop+'px')
      const el=document.activeElement
      if(el instanceof HTMLElement&&el.closest('dialog')===dialog&&el.matches('input,textarea,select')){
        el.scrollIntoView({block:'nearest'})
      }
    }
    if(viewport){
      resize()
      viewport.addEventListener('resize',resize)
      viewport.addEventListener('scroll',resize)
    }
    dialog.showModal()
    return ()=>{
      if(viewport){
        viewport.removeEventListener('resize',resize)
        viewport.removeEventListener('scroll',resize)
      }
      dialog.close()
    }
  },[fit])
  return ref
}
export function EditPanel({title,tools,children,footer,dirty,cancel,className}:{title:string,tools?:React.ReactNode,children:React.ReactNode,footer:React.ReactNode,dirty:boolean,cancel:()=>void,className:string}){
  const ref=useModal(true)
  const [confirm,ask]=useState(false)
  const dismiss=()=>dirty?ask(true):cancel()
  return <dialog ref={ref} className={'edit-panel inline-draft '+className} aria-label={title}
    onCancel={e=>{if(e.target===ref.current){e.preventDefault();dismiss()}}}
    onClick={e=>{if(e.target===ref.current)dismiss()}}>
    <header><h2 tabIndex={-1}>{title}</h2>{tools}</header>
    <div className="sheet-body">{children}</div>
    <footer className="builder-footer">{footer}</footer>
    {confirm&&<Sheet title="Hylätäänkö muutokset?" close={()=>ask(false)}>
      <div className="actions"><button className="secondary" onClick={()=>ask(false)}>Jatka muokkausta</button>
        <button className="danger" onClick={cancel}>Hylkää muutokset</button></div>
    </Sheet>}
  </dialog>
}
export function Sheet({title,back,close,children,className}:{title:string,back?:()=>void,close:()=>void,children:React.ReactNode,className?:string}){
  const ref=useModal(['card-picker','symbol-sheet','record-sheet','duration-sheet'].includes(className??''))
  return <dialog ref={ref} className={className} aria-label={title} onCancel={e=>{if(e.target===ref.current){e.preventDefault();(back??close)()}}}
    onClick={e=>{if(e.target===ref.current)close()}}>
    <div className="sheet">
      <header>{back&&<button className="plain" aria-label="Takaisin" onClick={back}><ChevronLeft/></button>}
      <h2>{title}</h2><button className="plain" onClick={close} aria-label="Sulje"><X/></button></header>
      <div className="sheet-body">{children}</div>
    </div>
  </dialog>
}
export function Gauge({value,size=52,color,children}:{value?:number,size?:number,color:string,children:React.ReactNode}){
  return <span className="gauge" style={{width:size,height:size,color}}>
    <svg viewBox="0 0 52 52" aria-hidden="true">
      <circle cx="26" cy="26" r="23" stroke="currentColor" opacity=".17" fill="none" strokeWidth="4"/>
      <circle cx="26" cy="26" r="23" stroke="currentColor" fill="none" strokeWidth="4" strokeLinecap="round"
        pathLength="100" strokeDasharray={value?value+' 100':'0 101'} transform="rotate(-90,26,26)"/>
    </svg>{children}
  </span>
}
