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

// Preserve the 101 scoring samples. Only the three horizontal positions are
// additional editor state. The height of each handle is its exact sample.
const defaults=[25,50,75]
const gap=7
export function handles(points:Curve,xs?:number[]):PenPoint[]{
  const positions=Array.isArray(xs)&&xs.length===3&&xs.every((x,i)=>
    Number.isInteger(x)&&x>=(xs[i-1]??0)+gap&&x<=100-gap)?xs:defaults
  return positions.map(x=>({x,y:points[x]}))
}
export function moveHandle(base:PenPoint[],index:number,x:number,y:number){
  const before=base[index-1]??{x:0,y:0},after=base[index+1]??{x:100,y:100}
  const point={x:clamp(Math.round(x),before.x+gap,after.x-gap),y:clamp(Math.round(y),before.y,after.y)}
  return base.map((p,i)=>i===index?point:p)
}

// Shape-preserving cubic Hermite interpolation (PCHIP). Flat segments keep
// zero slope at both ends, so smoothing cannot add dips or overshoot a target.
export function smoothCurve(knots:PenPoint[]):Curve{
  const p=[{x:0,y:0},...knots,{x:100,y:100}]
  const h=p.slice(1).map((pt,i)=>pt.x-p[i].x)
  const d=h.map((width,i)=>(p[i+1].y-p[i].y)/width)
  function edge(i:number,j:number){
    return clamp(((2*h[i]+h[j])*d[i]-h[i]*d[j])/(h[i]+h[j]),0,3*d[i])
  }
  const last=d.length-1
  const slopes=p.map((_,i)=>{
    if(!i)return edge(0,1)
    if(i>last)return edge(last,last-1)
    if(!d[i-1]||!d[i])return 0
    const a=2*h[i]+h[i-1],b=h[i]+2*h[i-1]
    return (a+b)/(a/d[i-1]+b/d[i])
  })
  const values:Curve=[0]
  for(let i=0;i<h.length;i++){
    const left=p[i].y,right=p[i+1].y
    for(let k=1;k<h[i];k++){
      const t=k/h[i],u=1-t
      const value=left+(right-left)*t*t*(1+2*u)+t*u*h[i]*(u*slopes[i]-t*slopes[i+1])
      values.push(clamp(Math.round(value*1000)/1000,left,right))
    }
    values.push(right)
  }
  return values
}

export function curvePath(points:Curve){
  if(points[99]===0&&points.slice(0,99).every(v=>v===0))return 'M0 100 H100 V0'
  return points.map((p,i)=>(i?'L':'M')+i+' '+(100-p)).join(' ')
}
