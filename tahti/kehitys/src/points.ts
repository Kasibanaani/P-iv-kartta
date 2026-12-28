import {type Store,type Area,avg,clamp,range} from './model.ts'
import {type Action,type FormSettings,type Rule,type Metric,metrics,formFor,readValue} from './insights.ts'
import {reward} from './curve.ts'

export type Item=Metric&Rule&{source:'button'|'field'|'question'}
export const doneKey='__done'
export const pct=(raw:number,all:number)=>all>0?100*raw/all:0
export const raw=(r:{weight?:number})=>r.weight??10
export function itemsOf(form:FormSettings,a:Action):Item[]{
  const links=a.links??[]
  const done=links.find(l=>l.key===doneKey)
  const fields:Item[]=metrics(form).map(m=>({...m,...links.find(l=>l.key===m.key),source:'field'}))
  return [
    ...(a.questions??[]).filter(q=>!q.hidden).map(q=>({...q,source:'question' as const})),
    {key:doneKey,label:'Tehty-merkinnät',unit:'pv',source:'button',max:7,...done},
    ...fields
  ]
}
export function configureItem(a:Action,item:Item,rule:Rule):Action{
  if(item.source==='question')return {...a,questions:a.questions?.map(q=>q.key===item.key?{...q,...rule}:q)}
  const links=(a.links??[]).filter(link=>link.key!==item.key)
  if(rule.goal)links.push({key:item.key,...rule})
  return {...a,links}
}
export const activeItems=(form:FormSettings,a:Action)=>itemsOf(form,a).filter(m=>!!m.goal&&raw(m)>0)
const known=(v:number|undefined):v is number=>v!=null
export function groupPoints(store:Store,date:string,a:Action){
  const form=formFor(store)
  const list=activeItems(form,a)
  const total=list.reduce((sum,m)=>sum+raw(m),0)
  const dates=range(date,7)
  const rows=list.map(m=>{
    const weight=pct(raw(m),total)
    const series=(m.method==='today'?dates.slice(-1):dates).map(d=>m.source==='button'?
      (store.days[d]?.actions?.[a.id]==='done'?1:undefined):readValue(store.days[d],m))
    const valid=series.filter(known)
    const value=!valid.length?undefined:m.method==='mean'?avg(valid):valid.reduce((sum,n)=>sum+n,0)
    const fraction=reward(m.curve,(value??0)/m.goal!)
    return {m,weight,value,count:valid.length,fraction,earned:fraction*weight}
  })
  const value=rows.some(r=>r.count)?clamp(rows.reduce((acc,r)=>acc+r.earned,0),0,100):undefined
  return {a,rows,value}
}
export function areaPoints(store:Store,date:string,area:Area){
  const acts=formFor(store).actions.filter(a=>a.area===area)
  const results=acts.map(a=>groupPoints(store,date,a))
  const total=results.reduce((sum,g)=>sum+(g.rows.length?raw(g.a):0),0)
  const groups=results.map(g=>{
    const weight=g.rows.length?pct(raw(g.a),total):0
    return {...g,weight,earned:weight*(g.value??0)/100}
  })
  const value=groups.some(g=>g.value!=null&&g.weight>0)?clamp(groups.reduce((sum,g)=>sum+g.earned,0),0,100):undefined
  return {groups,value}
}
