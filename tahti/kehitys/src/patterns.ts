import {avg,offset,range} from './model.ts'
import {type Data,type Node,active,evaluate,goalValue,periodDays} from './tree.ts'
import {makeReader,sources} from './meters.ts'
import {rolling} from './windows.ts'
import {treeNode} from './tree.ts'
import {correlate,type Comparison} from './insights.ts'

export function review(store:Data,n:Node,date:string){
  const span=n.method==='today'?7:periodDays(n)
  if(!n.goal||n.kind==='group'&&!n.calc||n.archived||n.changed&&n.changed>offset(date,-3*span))return
  // Compare three disjoint, complete windows, never seven copies of the same rolling result.
  const values:number[]=[]
  const read=n.calc?makeReader(store):undefined
  for(let week=0;week<3;week++){
    const end=offset(date,-1-week*span)
    const series=range(end,span).map(d=>read?read.sample('value:'+n.id,d):goalValue(n,store.days[d])).filter((v):v is number=>v!=null)
    if(series.length<(n.method==='sum'||!n.method?1:Math.ceil(span/2)))return
    const v=n.method==='blend'?evaluate(store,n,end).value!:n.method==='today'||n.method==='mean'?avg(series)!:series.reduce((s,v)=>s+v,0)
    if(n.upper?v<=n.goal:n.precise?v===n.goal:v>=n.goal&&v<=(n.ceiling??Infinity))return
    values.unshift(v)
  }
  return values
}
export function reviews(s:Data,date:string){
  return s.tree.nodes.flatMap(n=>{
    if(!active(s.tree,n)||s.snooze?.[n.id]&&s.snooze[n.id]>=date)return []
    const values=review(s,n,date)
    return values?[{n,values}]:[]
  })
}
export function compareReader(s:Data){
  const read=makeReader(s)
  const seen=new Set<string>()
  const options=sources(s).flatMap(o=>{
    if(o.group==='Arkisto'||s.tree.general&&o.group==='Valmiit laskut')return []
    const node=treeNode(s.tree,o.source)
    const key=o.source==='base:physical'?'exerciseLoad':node?.field?.key??o.source
    if(seen.has(key)||node?.id.startsWith('link-'))return []
    seen.add(key)
    const label=o.label.split(' › ').slice(-2).join(' · ')
    return [{key,label,unit:o.unit,max:o.high,source:o.source,section:o.group}]
  })
  for(const a of s.tree.tracking??[]){
    const o=sources(s).find(o=>o.source===a.source)
    if(!o)continue
    options.push({key:a.id,label:a.label||o.label,unit:o.group==='Tehty-merkinnät'?'%':o.unit,max:o.high,source:a.id,section:'Omat keskiarvot'})
  }
  return (date:string,c:Comparison)=>correlate(date,c,options,(d,m)=>{
    const card=s.tree.tracking?.find(a=>a.id===m.source)
    if(!card)return read.sample(m.source,d)
    return rolling(d,k=>{
      const v=read.sample(card.source,k)
      return v!=null&&m.unit==='%'?v*100:v
    },card).value
  })
}
export function signals(s:Data,date:string){
  const relationship=compareReader(s)
  const checks:Comparison[]=[
    {x:'stress',y:'sleep',lag:1,n:60},{x:'sleep',y:'mood',lag:0,n:60},
    {x:'exerciseLoad',y:'energy',lag:1,n:60},{x:'hours',y:'stress',lag:0,n:60},
    {x:'time',y:'mood',lag:0,n:60},{x:'pause',y:'energy',lag:1,n:60}
  ]
  if(s.comparison&&!checks.some(c=>c.x===s.comparison!.x&&c.y===s.comparison!.y&&c.lag===s.comparison!.lag))checks.unshift({...s.comparison,n:60})
  return checks.flatMap(c=>{
    const {x,y,r,pairs}=relationship(date,c)
    if(x.key!==c.x||y.key!==c.y||r==null||Math.abs(r)<.35||pairs.length<20)return []
    const half={...c,n:30}
    const early=relationship(offset(date,-30),half).r,late=relationship(date,half).r
    if(early==null||late==null||r*early<=0||r*late<=0)return []
    return [{x,y,c,r,count:pairs.length}]
  }).sort((a,b)=>Math.abs(b.r)-Math.abs(a.r))
}
