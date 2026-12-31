import {clamp} from './model.ts'

// Only horizontal movement changes the reading. Vary gain continuously, down to 1/10.
export function slideFraction(from:number,dx:number,width:number,dy:number){
  const distance=Math.max(0,Math.abs(dy)-12)
  return clamp(from+dx/Math.max(1,width)*Math.max(.1,1/(1+(distance/48)**2)))
}

// The upper end is always reachable, including a final interval shorter than step.
export function snap(value:number,min:number,max:number,step:number){
  const v=clamp(value,min,max)
  const lower=min+Math.floor((v-min)/step)*step
  const upper=Math.min(max,lower+step)
  return +clamp(v+1e-10<(lower+upper)/2?lower:upper,min,max).toFixed(10)
}
export function stepFrom(value:number,min:number,max:number,step:number,direction:number){
  const i=(value-min)/step
  const next=direction>0?Math.floor(i+1e-8)+1:Math.ceil(i-1e-8)-1
  return +clamp(min+next*step,min,max).toFixed(10)
}
