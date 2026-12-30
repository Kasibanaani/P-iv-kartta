import {clamp} from './model.ts'

export type Bounds={min:number,max:number,step:number}
type Position={clientX:number,clientY:number,timeStamp:number}
const threshold=8,pixels=16
// Work in step indices so reversing at a limit never requires retracing the overshoot.
export function beginScrub({min,max,step}:Bounds,value:number|undefined,e:Position){
  if(![min,max,step].every(Number.isFinite)||step<=0||max<min)return
  const last=Math.ceil((max-min)/step-1e-8)
  const base=clamp(value!=null&&Number.isFinite(value)?value:0,min,max)
  return {min,max,step,last,index:base===max?last:(base-min)/step,
    x:e.clientX,y:e.clientY,time:e.timeStamp,axis:'' as ''|'x'|'y',distance:0}
}
export type Scrub=NonNullable<ReturnType<typeof beginScrub>>
export function scrubValue(p:Scrub){
  const k=Math.round(p.index)
  if(k===p.last)return p.max
  return +clamp(p.min+k*p.step,p.min,p.max).toFixed(8)
}
export function moveScrub(p:Scrub,e:Position){
  const dx=e.clientX-p.x,dy=p.y-e.clientY
  if(!p.axis){
    if(Math.max(Math.abs(dx),Math.abs(dy))<threshold)return
    p.axis=Math.abs(dx)>Math.abs(dy)?'x':'y'
  }
  const delta=p.axis==='x'?dx:dy
  if(delta===0)return scrubValue(p)
  const length=Math.abs(delta)
  // The first step is always fine. Extra speed helps cross large scales in fewer strokes.
  const fine=clamp(24-p.distance,0,length)
  const speed=length/Math.max(8,e.timeStamp-p.time)
  const boost=clamp((speed-.45)/1.5)*clamp(p.last/50,1,8)
  const motion=(length+(length-fine)*boost)/pixels
  p.index=clamp(p.index+Math.sign(delta)*motion,0,p.last)
  p.distance+=length
  p.x=e.clientX;p.y=e.clientY;p.time=e.timeStamp
  return scrubValue(p)
}
