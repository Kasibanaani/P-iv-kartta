import type {Node} from './tree.ts'
import type {Day} from './model.ts'
import {type Observation,hhmm,moment,observations,record} from './entries.ts'
import {type LogLine,lineKey,writeLines} from './rows.ts'
import type {Draft} from './entry-drafts.ts'

// The editor is common, but existing cards keep their original storage and formula sources.
export type EntryLine=LogLine&{sample?:Observation,picks?:string[]}
export function readLines(n:Node,d:Day,date:string):EntryLine[]{
  if(n.control==='rows')return d.rows?.[n.id]??[]
  return observations(d,n,date).map((sample,i)=>({
    id:sample.at+'-'+i,values:{value:sample.value},sample,picks:sample.picks,time:hhmm(sample.at)
  }))
}
export function saveLines(n:Node,d:Day,date:string,lines:EntryLine[]){
  if(n.control==='rows')return writeLines(d,n.id,lines)
  return record(d,n,lines.map(({values,sample,time,picks})=>{
    const at=time&&(!sample||hhmm(sample.at)!==time)?moment(date,time):sample?.at??moment(date)
    return {...sample,at,value:values.value,...(picks?{picks}:{})}
  }))
}
export function makeLine(n:Node,date:string,draft:Draft,session?:number):EntryLine{
  if(n.control==='rows')return {id:lineKey(),values:draft.values,...(n.showTime&&!n.rowSpec?.single?{time:hhmm(moment(date))}:{})}
  const sample={at:moment(date),value:draft.values.value,...(session!=null?{session}:{})}
  return {...draft,id:lineKey(),sample}
}
