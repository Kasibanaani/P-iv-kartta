import {useEffect,useRef,useState} from 'react'
import {clamp} from './model.ts'
import {slideFraction,snap,stepFrom} from './slider.ts'

type Drag={id:number,x:number,y:number,ratio:number,width:number,dragging:boolean,marker:boolean}
type Props={value?:number,min:number,max:number,step:number,save:(v:number)=>void,focus?:()=>void}
export function useSlide({value,min,max,step,save,focus}:Props){
  const [fraction,preview]=useState<number>()
  const pointer=useRef<Drag>(undefined)
  const frame=useRef<number>(undefined)
  function stopFrame(){
    if(frame.current!=null)cancelAnimationFrame(frame.current)
    frame.current=undefined
  }
  useEffect(()=>()=>{stopFrame();pointer.current=undefined},[])
  function cancel(){
    stopFrame()
    pointer.current=undefined
    preview(undefined)
  }
  function move(p:Drag,x:number,y:number){
    p.ratio=slideFraction(p.ratio,x-p.x,p.width,y-p.y)
    p.x=x
    return p.ratio
  }
  const at=(ratio:number)=>snap(min+ratio*(max-min),min,max,step)
  const visible=fraction==null?value:at(fraction)
  const ratio=fraction??clamp(((value??min)-min)/(max-min||1))
  const handlers:React.HTMLAttributes<HTMLDivElement>={
    onKeyDown(e){
      if(e.key==='Escape'&&pointer.current){e.preventDefault();e.stopPropagation();cancel();return}
      const dir=['ArrowLeft','ArrowDown'].includes(e.key)?-1:['ArrowRight','ArrowUp'].includes(e.key)?1:0
      if(!dir&&!['Home','End'].includes(e.key))return
      e.preventDefault();cancel();focus?.()
      save(e.key==='Home'?min:e.key==='End'?max:stepFrom(value??min,min,max,step,dir))
    },
    onPointerDown(e){
      if(e.button!==0||pointer.current||!e.isPrimary)return
      const box=e.currentTarget.getBoundingClientRect()
      const marker=(e.target as HTMLElement).hasAttribute('data-marker')
      const p={id:e.pointerId,x:e.clientX,y:e.clientY,width:box.width,marker,
        ratio:marker?ratio:clamp((e.clientX-box.left)/Math.max(1,box.width)),dragging:e.pointerType==='mouse'}
      e.currentTarget.setPointerCapture(p.id)
      pointer.current=p
      if(p.dragging){preview(p.ratio);focus?.()}
    },
    onPointerMove(e){
      const p=pointer.current
      if(!p||e.pointerId!==p.id)return
      if(!p.dragging){
        const dx=Math.abs(e.clientX-p.x),dy=Math.abs(e.clientY-p.y)
        if(Math.max(dx,dy)<5)return
        if(dy>dx&&!p.marker){cancel();return}
        p.dragging=true;focus?.()
      }
      move(p,e.clientX,e.clientY)
      if(frame.current==null)frame.current=requestAnimationFrame(()=>{
        frame.current=undefined
        if(pointer.current===p)preview(p.ratio)
      })
    },
    onPointerUp(e){
      const p=pointer.current
      if(!p||e.pointerId!==p.id)return
      cancel()
      focus?.()
      save(at(move(p,e.clientX,e.clientY)))
    },
    onPointerCancel(e){if(pointer.current?.id===e.pointerId)cancel()},
    onLostPointerCapture(e){if(pointer.current?.id===e.pointerId)cancel()},
    onBlur:cancel
  }
  return {visible,ratio,sliding:fraction!=null,handlers}
}
