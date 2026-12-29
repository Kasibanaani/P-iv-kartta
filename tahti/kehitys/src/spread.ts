import {clamp,type Day} from './model.ts'
import {snap} from './slider.ts'

export type Dot={x:number,w:number}
export type Spread=[Dot,Dot,Dot]
export type Scale={min:number,max:number,step:number}
export const spreadNames={
  rangeLow:'Alin arvo',rangeMid:'Välipisteen arvo',rangeHigh:'Ylin arvo',rangeWidth:'Vaihteluvälin leveys',
  weightLow:'Alimman paino',weightMid:'Välipisteen paino',weightHigh:'Ylimmän paino'
}
export function validSpread(s:unknown):s is Spread{
  return Array.isArray(s)&&s.length===3&&s.every((p,i)=>p&&Number.isFinite(p.x)&&Number.isInteger(p.w)&&p.w>=0&&p.w<=100&&(!i||s[i-1].x<=p.x))
    &&s[0].w+s[1].w+s[2].w===100
}
export const meanOf=(s:Spread)=>+(s.reduce((sum,p)=>sum+p.x*p.w,0)/100).toFixed(6)
export function spreadItem(day:Day|undefined,key:string){
  const list=day?.samples?.[key]
  return list?.length===1?list[0].spread:undefined
}
export function previousSpread(days:Record<string,Day>,date:string,key:string){
  let last=''
  for(const k in days)if(k<date&&k>last&&spreadItem(days[k],key))last=k
  return last?spreadItem(days[last],key):undefined
}
export function part(s:Spread,id:string){
  const [a,b,c]=s
  switch(id){
    case 'rangeLow':return a.x
    case 'rangeMid':return b.x
    case 'rangeHigh':return c.x
    case 'rangeWidth':return +(c.x-a.x).toFixed(6)
    case 'weightLow':return a.w
    case 'weightMid':return b.w
    case 'weightHigh':return c.w
  }
}
export function initialSpread({min,max,step}:Scale,prior?:Spread):Spread{
  const x=(r:number)=>snap(min+r*(max-min),min,max,step)
  return prior?prior.map(p=>({...p,x:snap(p.x,min,max,step)})) as Spread:
    [{x:x(.2),w:20},{x:x(.5),w:60},{x:x(.8),w:20}]
}
// Rebalance from the start of the gesture, not the last rounded frame.
export function adjust(s:Spread,i:number,value:number,weight:number,{min,max,step}:Scale):Spread{
  const out=s.map(p=>({...p})) as Spread
  const x=snap(value,min,max,step)
  out[i].x=clamp(x,i===0?min:s[0].x,i===2?max:s[2].x)
  out[1].x=clamp(out[1].x,out[0].x,out[2].x)
  const w=clamp(Math.round(weight),0,100),left=100-w
  const j=(i+1)%3,k=(i+2)%3,total=s[j].w+s[k].w
  out[i].w=w
  out[j].w=Math.round(total?left*s[j].w/total:left/2)
  out[k].w=left-out[j].w
  return out
}
