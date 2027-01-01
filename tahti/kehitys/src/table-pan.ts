// Constrain the unused axis once per single-finger gesture. Keep native panning,
// touch targets, zoom and momentum; never cancel touchmove or simulate a fling.
export function lockTableAxis(grid:HTMLElement){
  let start:{x:number,y:number,left:number,top:number}|undefined
  let idle:number|undefined
  function release(){
    window.clearTimeout(idle)
    grid.removeEventListener('scroll',settle)
    grid.removeEventListener('scrollend',release)
    delete grid.dataset.pan
    start=undefined
  }
  function begin(e:TouchEvent){
    release()
    if(e.touches.length!==1||(window.visualViewport?.scale??1)>1)return
    const t=e.touches[0]
    start={x:t.clientX,y:t.clientY,left:grid.scrollLeft,top:grid.scrollTop}
  }
  function move(e:TouchEvent){
    if(e.touches.length!==1){release();return}
    if(!start||grid.dataset.pan)return
    const t=e.touches[0]
    const dx=Math.abs(t.clientX-start.x),dy=Math.abs(t.clientY-start.y)
    if(Math.max(dx,dy)<6)return
    // Prefer reading down the list when the first move is nearly diagonal.
    const horizontal=dx>dy*1.15
    if(horizontal?grid.scrollWidth<=grid.clientWidth:grid.scrollHeight<=grid.clientHeight)return
    // The compositor may have moved before this first passive callback.
    if(horizontal){
      if(grid.scrollTop!==start.top)grid.scrollTop=start.top
      grid.dataset.pan='x'
    }else{
      if(grid.scrollLeft!==start.left)grid.scrollLeft=start.left
      grid.dataset.pan='y'
    }
  }
  function settle(){
    // Also covers older WebKit and gestures that stop at an edge.
    window.clearTimeout(idle)
    idle=window.setTimeout(release,180)
  }
  function end(){
    start=undefined
    if(!grid.dataset.pan)return
    grid.addEventListener('scroll',settle,{passive:true})
    grid.addEventListener('scrollend',release)
    settle()
  }
  grid.addEventListener('touchstart',begin,{passive:true})
  grid.addEventListener('touchmove',move,{passive:true})
  grid.addEventListener('touchend',end,{passive:true})
  grid.addEventListener('touchcancel',release,{passive:true})
  grid.addEventListener('wheel',release,{passive:true})
  grid.addEventListener('keydown',release)
  return ()=>{
    release()
    grid.removeEventListener('touchstart',begin)
    grid.removeEventListener('touchmove',move)
    grid.removeEventListener('touchend',end)
    grid.removeEventListener('touchcancel',release)
    grid.removeEventListener('wheel',release)
    grid.removeEventListener('keydown',release)
  }
}
