import {clamp} from './model.ts'

// A tenth of a percent is the edit unit. Largest remainders keep the sum exact.
export function distribute(values:number[],ticks=1000):number[]{
  if(!values.length)return []
  const total=values.reduce((sum,w)=>sum+w,0)
  const exact=values.map(weight=>total?ticks*weight/total:ticks/values.length)
  const result=exact.map(Math.floor)
  const missing=ticks-result.reduce((sum,w)=>sum+w,0)
  const priority=values.map((_,i)=>i).sort((a,b)=>(exact[b]-result[b])-(exact[a]-result[a])||a-b)
  for(const i of priority.slice(0,missing))result[i]++
  return result
}
export function redistribute(current:number[],locked:boolean[],index:number,value:number){
  const pool=current.map((_,i)=>i).filter(i=>!locked[i]&&i!==index)
  if(locked[index]||!pool.length||!Number.isFinite(value))return current
  const room=current.reduce((sum,w,i)=>locked[i]?sum:sum+w,0)
  const requested=clamp(Math.round(value*10),0,room)
  const rest=distribute(pool.map(i=>current[i]),room-requested)
  const next=current.slice()
  next[index]=requested
  for(const [j,i] of pool.entries())next[i]=rest[j]
  return next
}
export function level(current:number[],locked:boolean[]){
  const free=current.map((_,i)=>i).filter(i=>!locked[i])
  const ticks=distribute(free.map(()=>1),free.reduce((s,i)=>s+current[i],0))
  const next=current.slice()
  free.forEach((i,j)=>{next[i]=ticks[j]})
  return next
}
