import {useLayoutEffect,useRef,useState,type PointerEvent as ReactPointer} from 'react'
import {canShrink,fit,moveTile,resizeTile,widths,spans,spanNames,levels,type Tile} from './board.ts'

type Rects=Map<string,DOMRect>
const elements=(root:HTMLElement)=>[...root.querySelectorAll<HTMLElement>('[data-tile]')]
const rects=(root:HTMLElement):Rects=>new Map(elements(root).map(el=>[el.dataset.tile!,el.getBoundingClientRect()]))
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
function travel(el:HTMLElement,from:DOMRect,to:DOMRect){
  if(reduced()||!to.width||!to.height)return
  const dx=from.x-to.x,dy=from.y-to.y
  if(Math.abs(dx)+Math.abs(dy)+Math.abs(from.width-to.width)+Math.abs(from.height-to.height)<1)return
  el.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+from.width/to.width+','+from.height/to.height+')'},
    {transform:'none'}],{duration:210,easing:'cubic-bezier(.2,.76,.26,1)'})
}
function nearest(values:number[],value:number,prev:number,margin:number){
  const best=values.reduce((a,b)=>Math.abs(a-value)<=Math.abs(b-value)?a:b)
  return values.includes(prev)&&Math.abs(prev-value)-Math.abs(best-value)<margin?prev:best
}
type Target={box:DOMRect,id:string,frame?:string,group:boolean}
function destination(targets:Target[],item:Tile,x:number,y:number){
  const distance=(b:DOMRect)=>Math.hypot(Math.max(b.left-x,x-b.right,0),Math.max(b.top-y,y-b.bottom,0))
  const frame=item.kind!=='frame'&&item.kind!=='hero'?targets.find(t=>t.group&&x>t.box.left+7&&x<t.box.right-7&&y>t.box.top+22&&y<t.box.bottom-7)?.id:undefined
  const group=targets.filter(t=>t.frame===frame)
  if(!group.length||y>group.at(-1)!.box.bottom+6)return {frame}
  const picked=group.reduce((a,b)=>distance(a.box)<=distance(b.box)?a:b)
  const b=picked.box
  if(picked.id===item.id)return
  const sameRow=group.some(t=>t!==picked&&Math.abs(t.box.top-b.top)<2)
  const after=y>b.bottom||y>=b.top&&(sameRow?x>b.left+b.width*.5:y>b.top+b.height*.5)
  return {frame,before:group[group.indexOf(picked)+(after?1:0)]?.id}
}

export function useBoardDrag(items:Tile[],commit:(tiles:Tile[])=>void){
  const root=useRef<HTMLDivElement>(null)
  const [preview,show]=useState<{tiles:Tile[],id:string}>()
  const cancel=useRef<()=>void>(undefined)
  const previous=useRef<Rects>(undefined)
  const skip=useRef<string>(undefined)
  const active=useRef<string>(undefined)
  useLayoutEffect(()=>()=>{cancel.current?.()},[])
  useLayoutEffect(()=>{
    const board=root.current,before=previous.current
    if(!board||!before)return
    previous.current=undefined
    const list=elements(board)
    for(const node of list)node.getAnimations().forEach(a=>a.cancel())
    const after=rects(board)
    for(const node of list){
      const id=node.dataset.tile!,old=before.get(id),next=after.get(id)!
      if(!old||skip.current===id)continue
      const frame=node.closest<HTMLElement>('[data-frame]')?.dataset.frame
      if(frame&&before.has(frame)&&after.has(frame)&&before.get(frame)!.y!==after.get(frame)!.y)continue
      travel(node,old,next)
    }
    skip.current=undefined
    if(active.current){
      const dst=list.find(el=>el.dataset.tile===active.current)
      dst?.querySelector<HTMLElement>('.move-tile')?.focus({preventScroll:true})
      dst?.scrollIntoView({block:'nearest',behavior:'instant'})
      active.current=undefined
    }
  },[items,preview])
  function apply(next:Tile[],focus?:string){
    if(root.current)previous.current=rects(root.current)
    active.current=focus
    commit(next)
  }
  function begin(e:ReactPointer<HTMLButtonElement>,item:Tile,resize=false){
    if(e.button!==0||!e.isPrimary||cancel.current)return
    const board=root.current!,el=e.currentTarget.closest<HTMLElement>('[data-tile]')!
    const origin=el.getBoundingClientRect(),width=el.parentElement!.getBoundingClientRect().width
    const startX=e.clientX,startY=e.clientY,startScroll=window.scrollY,pointer=e.pointerId
    const targets=elements(board).map(node=>({box:node.getBoundingClientRect(),id:node.dataset.tile!,
      frame:node.closest<HTMLElement>('[data-frame]')?.dataset.frame,group:node.dataset.kind==='frame'}))
    const initial=fit(item,width)
    let w=initial,h=item.h,tag='',raf=0,ghost:HTMLElement|undefined,proposal=items
    let x=startX,y=startY,dx=0,dy=0
    // Capture on the stable root so crossing a frame cannot end the gesture.
    board.setPointerCapture(pointer)
    function paint(){
      raf=0
      dx=x-startX;dy=y-startY+window.scrollY-startScroll
      if(!ghost){
        if(Math.hypot(dx,dy)<6)return
        ghost=el.cloneNode(true) as HTMLElement
        ghost.inert=true
        ghost.removeAttribute('data-tile')
        ghost.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'))
        ghost.classList.add('tile-ghost')
        Object.assign(ghost.style,{width:origin.width+'px',height:origin.height+'px',left:origin.x+'px',top:origin.y+'px'})
        document.body.appendChild(ghost)
        document.body.classList.add('board-busy')
      }
      let next:Tile[]|undefined
      if(resize){
        const delta=width*initial/60+dx
        const base=canShrink(item)?[48,136,225,360]:[0,142,255,410]
        const oldH=h
        const level=base.indexOf(nearest(base,base[item.h]+dy,base[h],14))
        h=canShrink(item)?level:Math.max(1,level)
        // Pieneksi vetäminen tiivistää myös sisällön. Pelkkä vaakaveto
        // antaa valita kapean kortin ilman, että painike pitenee.
        if(canShrink(item)&&dx< -35){
          if(delta<112)h=0
          else if(delta<185&&h>1)h=1
        }
        const choices=widths({...item,h},width)
        w=nearest(choices,delta/width*60,w,Math.min(1,14/width*60))
        if(oldH!==h||tag!==w+'-'+h){
          tag=w+'-'+h
          next=resizeTile(items,item.id,w,h,width)
          ghost.dataset.hint=(canShrink(item)?levels[h]+' · ':'')+spanNames[spans.indexOf(w)]
        }
        // Only a fine outline follows the corner. The actual content previews
        // the snapped size underneath it, without scaling text on each move.
        ghost.classList.add('stretch-ghost')
        ghost.style.transform='translateY('+(startScroll-window.scrollY)+'px)'
        ghost.style.width=Math.max(80,Math.min(width,origin.width+dx))+'px'
        ghost.style.height=Math.max(42,origin.height+dy)+'px'
      }else{
        ghost.style.transform='translate3d('+dx+'px,'+(y-startY)+'px,0)'
        const dest=destination(targets,item,x,y+window.scrollY-startScroll)
        const key=JSON.stringify(dest??null)
        if(tag!==key){
          tag=key
          next=dest?moveTile(items,item.id,dest.frame,dest.before):items
        }
      }
      if(next){
        proposal=next
        previous.current=rects(board)
        skip.current=item.id
        show({tiles:next,id:item.id})
      }
      const scroll=y>innerHeight-62?Math.min(17,(y-innerHeight+62)*.42):y<62?-Math.min(17,(62-y)*.42):0
      if(scroll&&((scroll>0&&scrollY+innerHeight<document.documentElement.scrollHeight-1)||(scroll<0&&scrollY>0))){
        window.scrollBy({top:scroll,behavior:'instant'});raf=requestAnimationFrame(paint)
      }
    }
    function move(ev:PointerEvent){
      if(ev.pointerId!==pointer)return
      x=ev.clientX;y=ev.clientY
      if(!raf)raf=requestAnimationFrame(paint)
    }
    function end(ok:boolean){
      if(!cancel.current)return
      cancel.current=undefined
      window.removeEventListener('pointermove',move)
      window.removeEventListener('pointerup',up)
      window.removeEventListener('pointercancel',stop)
      window.removeEventListener('blur',abort)
      board.removeEventListener('lostpointercapture',stop)
      window.removeEventListener('keydown',key)
      if(board.hasPointerCapture(pointer))board.releasePointerCapture(pointer)
      cancelAnimationFrame(raf)
      if(!ghost)return
      previous.current=rects(board)
      previous.current.set(item.id,ghost.getBoundingClientRect())
      skip.current=undefined
      ghost.remove()
      document.body.classList.remove('board-busy')
      show(undefined)
      if(ok&&JSON.stringify(proposal)!==JSON.stringify(items))commit(proposal)
    }
    function up(ev:PointerEvent){
      if(ev.pointerId!==pointer)return
      cancelAnimationFrame(raf);x=ev.clientX;y=ev.clientY;paint()
      end(true)
    }
    function stop(ev:PointerEvent){if(ev.pointerId===pointer)end(false)}
    function abort(){end(false)}
    function key(ev:KeyboardEvent){if(ev.key==='Escape'){ev.preventDefault();abort()}}
    cancel.current=abort
    window.addEventListener('pointermove',move)
    window.addEventListener('pointerup',up)
    window.addEventListener('pointercancel',stop)
    window.addEventListener('blur',abort)
    board.addEventListener('lostpointercapture',stop)
    window.addEventListener('keydown',key)
  }
  return {root,preview,begin,apply}
}
