import {clamp} from './model.ts'

export type Curve=number[]
export function shape(fn:(x:number)=>number):Curve{
  return Array.from({length:101},(_,i)=>Math.round(100*fn(i/100)))
}
export const templates=[
  {name:'Suora',points:shape(x=>x)},
  {name:'Alku painaa',points:shape(x=>Math.sqrt(x))},
  {name:'Loppukiri',points:shape(x=>x*x)},
  {name:'Vasta täysi',points:shape(x=>x===1?1:0)}
]
export function reward(curve:Curve|undefined,ratio:number) {
  const values=curve??templates[0].points
  const p=clamp(ratio)*100,idx=Math.floor(p)
  if(p===100)return 1
  if(p===0)return 0
  if(idx===99&&values[idx]===0)return 0
  return (values[idx]+(p-idx)*(values[idx+1]-values[idx]))/100
}
export type PenPoint={x:number,y:number}
// Fill in samples between touch events, also when the pen travels backwards.
// A larger achievement must never reduce the reward.
export function stroke(base:Curve,a:PenPoint,b:PenPoint):Curve{
  const result=base.slice()
  const x0=clamp(Math.round(a.x),0,100),x1=clamp(Math.round(b.x),0,100)
  const lo=Math.min(x0,x1),hi=Math.max(x0,x1)
  for(let i=lo;i<=hi;i++){
    const t=x0===x1?1:(i-x0)/(x1-x0)
    result[i]=Math.round(clamp(a.y+(b.y-a.y)*t,0,100))
  }
  result[0]=0;result[100]=100
  for(let i=x1-1;i>0;i--)result[i]=Math.min(result[i],result[i+1])
  for(let i=x1+1;i<100;i++)result[i]=Math.max(result[i],result[i-1])
  return result
}
