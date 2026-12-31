import type {SourceOption} from './meters.ts'

export const scoreModels={
  linear:'Suora',minimum:'Vähintään',maximum:'Enintään',range:'Ihanteellinen väli',custom:'Oma käyrä'
}
export type ScoreModel=keyof typeof scoreModels
export type Point={x:number,y:number}
export type Scale={model:ScoreModel,points:Point[]}
export const clean=(x:number)=>Math.round(x*1e6)/1e6
export const validScale=(s:Scale)=>s&&Object.hasOwn(scoreModels,s.model)&&Array.isArray(s.points)&&
  s.points.length>=2&&s.points.length<=32&&s.points.every((p,i)=>p&&Number.isFinite(p.x)&&Math.abs(p.x)<=1e12&&
    Number.isFinite(p.y)&&p.y>=0&&p.y<=100&&(!i||p.x>s.points[i-1].x))

export function scoreScale(model:ScoreModel,low:number,high:number):Scale{
  const x=(share:number)=>clean(low+(high-low)*share)
  const points=model==='range'?[{x:low,y:0},{x:x(.5),y:100},{x:x(.75),y:100},{x:high,y:0}]:
    model==='minimum'?[{x:low,y:0},{x:x(.8),y:100},{x:high,y:100}]:
    model==='maximum'?[{x:low,y:100},{x:x(.2),y:100},{x:high,y:0}]:
    [{x:low,y:0},{x:high,y:100}]
  return {model,points}
}
export function defaultScale(source?:SourceOption){
  const lo=source?.low??0,hi=source?.high??10
  return scoreScale('linear',lo,hi>lo?hi:lo+1)
}
// The input is in the source unit. Outside the defined interval the nearest end applies.
export function pointsAt(scale:Scale,value?:number){
  if(value==null)return
  const p=scale.points
  if(value<=p[0].x)return p[0].y
  const j=p.findIndex(v=>v.x>=value)
  if(j<0)return p[p.length-1].y
  const a=p[j-1],b=p[j]
  return a.y+(value-a.x)/(b.x-a.x)*(b.y-a.y)
}
