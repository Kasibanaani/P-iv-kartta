import {supplement} from './instruments.ts'
import {memo,useState} from 'react'
import {ArrowUpRight,ChevronRight} from 'lucide-react'
import {type Data,type Tree,type Node,type Place,active,treeNode,rootOf,amountText,historyValues,scoreEnabled,round,isBlank,markKey,children} from './tree.ts'
import {areas,titles,type Area,rest,format,fields} from './model.ts'
import {colors} from './ui.tsx'
import {Hero,Goals} from './home.tsx'
import {Trends} from './analysis.tsx'
import {Trackers} from './tracking.tsx'
import {SymbolIcon} from './history.tsx'
import {Spark} from './chart.tsx'
import {viewList,resolve,filled,recordable,type View} from './views.ts'
import {running} from './entries.ts'
import {dayTime,timeLabel,timed,linkedForms} from './duration.ts'
import {SessionLine} from './daily.tsx'
import {TimeSheet,type Change} from './duration-ui.tsx'
import {ViewIcon} from './view-editor.tsx'
import {LogRow} from './log-row.tsx'
import type {Reader,Slot} from './meters.ts'
import type {Tile} from './board.ts'

export type TodayProps={
  store:Data,date:string,today:string,reader:Reader,save:Change,
  open:(a:Area)=>void,guide:()=>void,challenge:()=>void,explain:(slot?:Slot)=>void,
  log:(n?:Node,mode?:Place)=>void,form:(id:string)=>void,browse:(id?:string)=>void
}
export function tileLabel(t:Tree,x:Tile){
  if(x.kind==='card')return treeNode(t,x.ref)?.label??'Kortti'
  if(x.kind==='form')return viewList(t).find(v=>v.id===x.ref)?.label??'Lomake'
  return x.title||({frame:'Nimetön kehys',hero:'Päivän tilanne',trends:'Päivän mittarit',goals:'Päivän tavoitteet',tracking:'Omat mittarit'})[x.kind]
}
function Clock({p,n,heading}:{p:TodayProps,n:Node,heading?:React.ReactNode}){
  const [dialog,edit]=useState(false)
  const {store:s,date,save}=p
  return <>
    <SessionLine s={s} n={n} heading={heading} save={save} edit={()=>edit(true)}/>
    {dialog&&<TimeSheet s={s} n={n} date={date} exact save={save} close={()=>edit(false)}/>}
  </>
}
function InlineRow({p,n,session,onlyCheck}:{p:TodayProps,n:Node,session?:number,onlyCheck?:boolean}){
  const {store:s,date,save}=p
  if(n.field?.area==='sport'&&s.days[date]?.sport?.type===rest&&['min','rpe'].includes(n.field.key))
    return <button className="listrow" onClick={()=>p.open('sport')}>{n.label} · Lepopäivä<ChevronRight size={17}/></button>
  if(!recordable(n)&&!onlyCheck)return <button className="listrow" onClick={()=>p.browse(n.id)}>{n.label}
    <b className="push">{amountText(n,historyValues(s,n,date,1,p.reader)[0])}</b></button>
  return <LogRow {...{s,date,n,save,session,onlyCheck}}/>
}
function FormTile({p,v,x}:{p:TodayProps,v:View,x:Tile}){
  const {store:s,date,today}=p
  const tap=()=>p.form(v.id)
  const icon=<ViewIcon name={v.icon}/>
  if(!x.h)return <div className="today-views"><button className="board-link" onClick={tap}>{icon}<span>{v.label}</span><ChevronRight size={15}/></button></div>
  const all=resolve({...v,hideDone:false},{store:s,date})
  const rows=v.hideDone?resolve(v,{store:s,date}):all
  const nodes=all.flatMap(row=>row.n?[row.n]:[])
  const done=nodes.filter(n=>filled(s.days[date]??{},n)).length
  const timers=date===today?s.tree.nodes.filter(n=>active(s.tree,n)&&timed(s.tree,n)&&linkedForms(s.tree,n).includes(v.id)):[]
  const session=running(s).find(o=>timers.some(n=>n.id===o.id))?.item.start
  return <section className="card board-form">
    <button className="board-title" onClick={tap}>{icon}<strong>{v.label}</strong><ChevronRight size={17}/></button>
    <div className="board-count"><span>{nodes.length?done+' / '+nodes.length+' kirjattu':'Ei kysymyksiä tälle päivälle'}</span>
      {!!nodes.length&&<span className="bar"><span style={{width:100*done/nodes.length+'%',background:'var(--mint)'}}/></span>}</div>
    {x.h>1&&<>
      {timers.map(n=><Clock key={n.id} p={p} n={n}/>)}
      {(x.h===2?rows.filter(r=>r.n).slice(0,2):rows).map(({n,title,onlyCheck},i)=>n?
        <InlineRow key={n.id} {...{n,p,onlyCheck,session}}/>:<h4 key={i}>{title}</h4>)}
      {x.h===2&&rows.filter(r=>r.n).length>2&&<button className="textbtn" onClick={tap}>Avaa koko lomake <ArrowUpRight size={15}/></button>}
    </>}
  </section>
}

function CardTile({p,n,x}:{p:TodayProps,n:Node,x:Tile}){
  const {store:s,date,today}=p,t=s.tree,d=s.days[date]
  const color=colors[rootOf(t,n)],a=n.id as Area
  const classic=areas.includes(a)&&n.label===titles[a]&&!t.general&&(!n.independent||children(t,n.id).some(c=>c.field?.area===a))
  const tap=()=>isBlank(n)||n.calc&&!recordable(n)?p.browse(n.id):p.log(n)
  const icon=<SymbolIcon n={n} t={t} size={19}/>
  if(!x.h)return <div className="today-views"><button className="board-link" onClick={tap}>
    <span style={{color}}>{icon}</span><span>{n.label}</span><ChevronRight size={15}/></button></div>
  const timer=timed(t,n),canTime=timer&&date===today&&!n.source
  const graph=x.h!==2||x.readOnly
  const series=historyValues(s,n,date,graph?14:1,p.reader),value=series.at(-1)
  const field=classic?fields[a][0]:undefined
  const extra=supplement(t,n,date,p.reader)
  const text=isBlank(n)?'Tyhjä kortti':field?(a==='sport'&&d?.sport?.type===rest?rest:format(d?.[a]?.values[field.key],field)):
    timer&&(!n.field||n.control==='timer')?timeLabel(dayTime(d,n).total??0):scoreEnabled(t,n)?round(value)+' p':
    n.calc||n.field?amountText(n,value):value?'Tehty':d?.actions?.[markKey(n)]==='plan'?'Aion':'–'
  const controls=x.h>1&&!x.readOnly&&!isBlank(n)
  const clock=controls&&canTime
  const input=controls&&recordable(n)&&(!clock||x.h===3||!!n.field&&n.control!=='timer')
  const style={'--accent':color} as React.CSSProperties
  if(x.h===1)return <button className="area card" style={style} onClick={()=>classic?p.open(a):p.browse(n.id)}>
    <span className="line"><span className="badge" style={{color}}>{icon}</span><ChevronRight size={16}/></span>
    <span>{n.label}</span><strong>{text}{extra&&<small> · {extra}</small>}</strong><Spark values={series} color={color}/>
  </button>
  return <section className="card board-form" style={style}>
    {!clock&&(!input||x.h===3||n.calc)&&<button className="board-title" onClick={tap}>
      {icon}<strong>{n.label}</strong><b>{text}{extra&&<small> · {extra}</small>}</b><ChevronRight size={15}/></button>}
    {clock&&<Clock p={p} n={n} heading={<button className="board-clock" onClick={tap}>
      {icon}<span><strong>{n.label}</strong><small>{timeLabel(dayTime(d,n).total??0)}{extra&&' · '+extra}</small></span></button>}/>}
    {input&&<InlineRow p={p} n={n}/>}
    {extra&&input&&x.h===2&&!clock&&!n.calc&&<small>{extra}</small>}
    {(x.h===3||x.readOnly)&&<button className="board-history" onClick={()=>p.browse(n.id)}>
      <span>14 päivän kehitys <ArrowUpRight size={15}/></span><Spark values={series} color={color}/></button>}
  </section>
}

export const TileContent=memo(function TileContent({p,x}:{p:TodayProps,x:Tile}){
  const t=p.store.tree
  switch(x.kind){
    case 'hero':return <Hero {...p}/>
    case 'trends':return <Trends {...p} title={x.title}/>
    case 'goals':return <Goals {...p} title={x.title}/>
    case 'tracking':return <Trackers {...p}/>
    case 'form':return <FormTile p={p} v={viewList(t).find(v=>v.id===x.ref)!} x={x}/>
    case 'card':return <CardTile p={p} n={treeNode(t,x.ref)!} x={x}/>
    default:return null
  }
})
