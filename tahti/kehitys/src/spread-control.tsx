import {useId,useRef,useState,type PointerEvent,type KeyboardEvent} from 'react'
import {Check,X} from 'lucide-react'
import {type Node,amountText} from './tree.ts'
import {num,timeText} from './model.ts'
import {stepFrom} from './slider.ts'
import {useScrub} from './use-scrub.tsx'
import {type Scale,type Spread,adjust,initialSpread,meanOf} from './spread.ts'
import './spread.css'

type Props={n:Node,value?:number,current?:Spread,prior?:Spread,scale:Scale,save:(s?:Spread)=>void,extra?:React.ReactNode}
type Drag={id:number,i:number,x:number,y:number,base:Spread,box:DOMRect,handle:boolean,moved:boolean}
const names=['Alin','Välipiste','Ylin']
function Reading({scale,value,save,label,children,...props}:React.ButtonHTMLAttributes<HTMLButtonElement>&{
  label:(v:number)=>string,scale:Scale,value:number,save:(v:number)=>void
}){
  const {preview,grip}=useScrub({...scale,value,save})
  return <button type="button" {...props} {...grip}>{children} <b>{label(preview??value)}</b></button>
}
export function SpreadControl({n,value,current,prior,scale,save,extra}:Props){
  const [selected,select]=useState(1),[preview,draw]=useState<Spread>()
  const plot=useRef<HTMLDivElement>(null),drag=useRef<Drag|null>(null),id=useId()
  const min=Math.min(scale.min,current?.[0].x??scale.min),max=Math.max(scale.max,current?.[2].x??scale.max)
  const {step}=scale,span=max-min
  const base=current??initialSpread(scale,prior),points=preview??base
  const xs=points.map(p=>(p.x-min)*100/span),ys=points.map(p=>100-p.w)
  const label=(v:number)=>n.field?.time?timeText(v,n.field):num(v)
  const mean=amountText(n,meanOf(points))
  const legacy=value!=null&&!current
  const curve=[1,2].reduce((path,i)=>{
    const x=(xs[i-1]+xs[i])/2
    return path+' C '+x+' '+ys[i-1]+' '+x+' '+ys[i]+' '+xs[i]+' '+ys[i]
  },'M '+xs[0]+' '+ys[0])
  function start(e:PointerEvent,i?:number){
    if(drag.current||!e.isPrimary||e.button!==0)return
    if(i!=null)select(i)
    drag.current={id:e.pointerId,i:i??selected,x:e.clientX,y:e.clientY,base,box:plot.current!.getBoundingClientRect(),handle:i!=null,moved:false}
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function stop(){
    drag.current=null
    draw(undefined)
  }
  function move(e:PointerEvent,end=false){
    const g=drag.current
    if(!g||g.id!==e.pointerId)return
    const {box,i,handle}=g,p=g.base[i],dx=e.clientX-g.x,dy=e.clientY-g.y
    if(Math.hypot(dx,dy)>3)g.moved=true
    if(handle?g.moved:end&&!g.moved){
      const x=handle?p.x+dx*span/box.width:min+(e.clientX-box.left)*span/box.width
      const w=handle?p.w-dy*100/box.height:100*(box.bottom-e.clientY)/box.height
      const result=adjust(g.base,i,x,w,{min,max,step})
      if(!end)draw(result)
      else if(result[i].x!==p.x||result[i].w!==p.w)save(result)
    }
    if(end)stop()
  }
  function key(e:KeyboardEvent,i:number){
    const p=points[i],dir=e.key==='ArrowRight'||e.key==='ArrowUp'?1:-1
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)||drag.current)return
    e.preventDefault()
    select(i)
    const vertical=e.key==='ArrowUp'||e.key==='ArrowDown'
    const next=adjust(points,i,vertical?p.x:stepFrom(p.x,min,max,step,dir),vertical?p.w+dir*(e.shiftKey?5:1):p.w,{min,max,step})
    if(next[i].x!==p.x||next[i].w!==p.w)save(next)
  }
  const caption=(i:number)=>names[i]+' '+amountText(n,points[i].x)+', paino '+points[i].w+' % · '+n.label
  return <div className="spread" role="group" aria-label={'Painotettu vaihteluväli · '+n.label}
    onKeyDown={e=>{if(e.key==='Escape'&&drag.current){e.stopPropagation();stop()}}}>
    <div className="spread-head"><strong>{n.label}</strong>
      {current||preview||legacy?<b aria-live="polite">{legacy&&!preview?amountText(n,value):mean}</b>:
        <button type="button" className="spread-accept" onClick={()=>save(base)} aria-label={'Kirjaa '+mean+' · '+n.label}>
          <Check size={15}/>{prior?'Edellinen':'Kirjaa'} {mean}</button>}
      {value!=null&&<button type="button" aria-label={'Tyhjennä · '+n.label} onClick={()=>save()}><X size={15}/></button>}
      {extra}
    </div>
    {legacy&&<small>Aiempaan arvoon ei liity käyrää. Siirtämällä pistettä korvaat arvon.</small>}
    <div className="spread-plot" ref={plot}
      onPointerDown={e=>{if(e.currentTarget===e.target)start(e)}} onPointerMove={e=>move(e)}
      onPointerUp={e=>move(e,true)} onPointerCancel={e=>{if(e.pointerId===drag.current?.id)stop()}} onLostPointerCapture={e=>{if(e.pointerId===drag.current?.id)stop()}}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor="currentColor" stopOpacity=".48"/><stop offset="1" stopColor="currentColor" stopOpacity=".04"/></linearGradient></defs>
        <path d={curve+' V 100 H '+xs[0]+' Z'} fill={'url(#'+id+')'}/>
        {xs.map((x,i)=><path key={i} d={'M '+x+' '+ys[i]+' V 100'} stroke="currentColor" opacity=".5" strokeDasharray="3 3" vectorEffect="non-scaling-stroke"/>)}
        <path d={curve} stroke="currentColor" fill="none" strokeWidth="2.5" vectorEffect="non-scaling-stroke"/>
      </svg>
      {points.map((p,i)=><button type="button" key={i} className="spread-dot" aria-label={caption(i)} aria-describedby={id+'-hint'}
        aria-pressed={i===selected} style={{left:xs[i]+'%',bottom:p.w+'%'}} onPointerDown={e=>start(e,i)}
        onClick={()=>select(i)} onKeyDown={e=>key(e,i)}/>)}
    </div>
    <div className="spread-legend" data-time={!!n.field?.time}>{!n.field?.time&&<small>{num(min)}</small>}
      {points.map((p,i)=><Reading key={i} label={label} aria-label={'Valitse '+caption(i)} aria-pressed={selected===i}
        value={p.x} scale={{min:i===0?min:points[0].x,max:i===2?max:points[2].x,step}}
        save={v=>{select(i);save(adjust(points,i,v,p.w,{min,max,step}))}}
        onClick={()=>select(i)} onKeyDown={e=>key(e,i)}>{names[i]}</Reading>)}
      {!n.field?.time&&<small>{num(max)}</small>}
    </div>
    <span id={id+'-hint'} hidden>Siirrä pisteitä vetämällä tai valitse piste ja napauta käyrän aluetta. Sivunuolet säätävät arvoa, ylä- ja alanuoli painoa.</span>
  </div>
}
