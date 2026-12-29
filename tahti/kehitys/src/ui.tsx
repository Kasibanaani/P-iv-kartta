import {useLayoutEffect,useRef} from 'react'
import {Dumbbell,Apple,MoonStar,Wallet,UsersRound,BriefcaseBusiness,Brain,Footprints,Droplets,Leaf,ChevronLeft,X} from 'lucide-react'
import {type Area,type GoalKey} from './model.ts'

export const icons={sport:Dumbbell,food:Apple,sleep:MoonStar,money:Wallet,social:UsersRound,work:BriefcaseBusiness,mind:Brain}
export const colors={sport:'#ff9e71',food:'#b0dc8b',sleep:'#9bafff',money:'#67d6bd',social:'#f69cae',work:'#ffd07f',mind:'#be9ce7'}
export function Badge({area,goal,size=20}:{area:Area,goal?:GoalKey,size?:number}){
  const Icon=goal==='steps'?Footprints:goal==='water'?Droplets:goal==='pause'?Leaf:icons[area]
  return <span className="badge" style={{color:colors[area]}}><Icon size={size}/></span>
}
export function Sheet({title,back,close,children,className}:{title:string,back?:()=>void,close:()=>void,children:React.ReactNode,className?:string}){
  const ref=useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{
    const dialog=ref.current!
    dialog.showModal()
    return ()=>{dialog.close()}
  },[])
  return <dialog ref={ref} className={className} aria-label={title} onCancel={e=>{e.preventDefault();(back??close)()}}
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
