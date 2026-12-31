import {useEffect,useRef,useState,type ComponentProps,type PointerEvent} from 'react'
import {beginScrub,moveScrub,type Bounds,type Scrub} from './scrub.ts'
import './scrub.css'

type Options=Bounds&{value?:number,initial?:()=>number|undefined,save:(v:number)=>void,
  tap?:()=>void,handle?:(target:HTMLElement)=>boolean}
type Held={id:number,drag:Scrub,original?:number,cleanup:()=>void}

// WebKit can aim the synthetic click at the sheet that pointerup just opened.
// Ignore that click only, never the next separate tap or keyboard activation.
function ignoreTapClick(x:number,y:number){
  const timer=window.setTimeout(stop,500)
  function stop(){
    window.clearTimeout(timer)
    window.removeEventListener('pointerdown',stop,true)
    window.removeEventListener('click',click,true)
  }
  function click(e:MouseEvent){
    stop()
    if(e.detail&&Math.hypot(e.clientX-x,e.clientY-y)<12){e.preventDefault();e.stopPropagation()}
  }
  window.addEventListener('pointerdown',stop,true)
  window.addEventListener('click',click,true)
}

// Preview locally. No diary writes, recalculation, focus or opening the picker during the gesture.
export function useScrub({value,initial,save,min,max,step,tap,handle}:Options){
  const [preview,show]=useState<number>()
  const held=useRef<Held>(undefined),blockClick=useRef(false)
  function stop(){
    held.current?.cleanup()
    held.current=undefined
    show(undefined)
  }
  useEffect(()=>()=>{held.current?.cleanup();held.current=undefined},[])
  function cancel(){
    if(!held.current)return
    blockClick.current=true
    stop()
  }
  function down(e:PointerEvent<HTMLElement>){
    if(!e.isPrimary||e.button!==0||held.current)return
    blockClick.current=false
    if(handle&&!handle(e.target as HTMLElement))return
    const drag=beginScrub({min,max,step},value??initial?.(),e)
    if(!drag)return
    e.stopPropagation()
    // Focus a text input on click instead. A drag must not raise the phone keyboard.
    if(e.currentTarget instanceof HTMLInputElement)e.preventDefault()
    const id=e.pointerId
    e.currentTarget.setPointerCapture(id)
    const escape=(event:KeyboardEvent)=>{
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();cancel()}
    }
    const another=(event:globalThis.PointerEvent)=>{if(event.pointerId!==id)cancel()}
    window.addEventListener('keydown',escape,true)
    window.addEventListener('pointerdown',another,true)
    window.addEventListener('blur',cancel)
    document.addEventListener('visibilitychange',cancel)
    held.current={id,drag,original:value,cleanup:()=>{
      window.removeEventListener('keydown',escape,true)
      window.removeEventListener('pointerdown',another,true)
      window.removeEventListener('blur',cancel)
      document.removeEventListener('visibilitychange',cancel)
    }}
  }
  function move(e:PointerEvent<HTMLElement>,end=false){
    const p=held.current
    if(!p||p.id!==e.pointerId)return
    e.stopPropagation()
    const v=moveScrub(p.drag,e)
    if(v!=null)blockClick.current=true
    if(!end){if(v!=null)show(v);return}
    stop()
    // WebKit can suppress the follow-up click when pointerdown prevented native focus.
    if(v==null&&e.currentTarget instanceof HTMLInputElement)e.currentTarget.focus()
    // A rapid touch after a swipe can omit click. Open once, even if click follows.
    if(v==null&&tap&&e.pointerType==='touch'){ignoreTapClick(e.clientX,e.clientY);tap()}
    if(v!=null&&v!==value&&p.original===value)save(v)
  }
  const lost=(e:PointerEvent<HTMLElement>)=>{if(held.current?.id===e.pointerId)cancel()}
  const grip={
    'data-scrub':handle?undefined:'',
    onPointerDown:down,
    onPointerMove:(e:PointerEvent<HTMLElement>)=>move(e),
    onPointerUp:(e:PointerEvent<HTMLElement>)=>move(e,true),
    onPointerCancel:lost,onLostPointerCapture:lost,
    onClickCapture(e:React.MouseEvent<HTMLElement>){
      if(blockClick.current&&e.detail!==0){e.stopPropagation();e.preventDefault()}
      else if(e.currentTarget instanceof HTMLInputElement)e.currentTarget.focus()
      blockClick.current=false
    }
  }
  return {preview,grip}
}

export function fillStyle(enabled:boolean|undefined,value:number|undefined,{min,max}:Bounds){
  if(!enabled||value==null||max<=min)return
  return {'--level':Math.max(0,Math.min(1,(value-min)/(max-min)))*100+'%'} as React.CSSProperties
}

type InputProps=Omit<ComponentProps<'input'>,'value'|'defaultValue'>&{
  value:number|string,bounds:Bounds,apply:(v:number)=>void,parse?:(text:string)=>number,comma?:boolean,fillLevel?:boolean
}
export function ScrubInput({value,bounds,apply,parse,comma,fillLevel,...props}:InputProps){
  const n=parse?parse(String(value)):Number(String(value).replace(',','.'))
  const {preview,grip}=useScrub({...bounds,value:value!==''&&Number.isFinite(n)?n:undefined,save:apply})
  const fill=fillStyle(fillLevel,preview??(value!==''&&Number.isFinite(n)?n:undefined),bounds)
  return <input {...props} {...grip} style={fill??props.style} data-level={!!fill} value={preview==null?value:comma?String(preview).replace('.',','):preview}/>
}
