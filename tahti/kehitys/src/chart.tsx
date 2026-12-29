import {useId,useState,useMemo} from 'react'
import {asDate,clamp,dateLabel,num} from './model.ts'

export const mint='#63dcc0', peach='#ff986a', sky='#9abfff'
type Values=(number|undefined)[]
type Line={key?:string,label:string,color:string,values:Values,format?:(v:number,i:number)=>string}
const exists=(x:number|undefined):x is number=>x!=null
export const periods=[2,3,7,30,90,365]
export function Period({n,change}:{n:number,change:(n:number)=>void}){
  return <div className="period period-picker">
    <select value={n} aria-label="Tarkastelujakso" onChange={e=>change(Number(e.target.value))}>
      {periods.map(v=><option key={v} value={v}>{v} pv</option>)}
    </select>
    <svg width="12" height="9" viewBox="0 0 12 9" aria-hidden="true"><path d="M2 2L6 6L10 2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
  </div>
}

// Hermite interpolation with bounded slopes. Missing days split a line into separate runs.
function curves(values:Values,top:number,w:number,h:number,bottom=0) {
  const x=(i:number)=>i*w/Math.max(values.length-1,1)
  const y=(v:number)=>h-h*(v-bottom)/(top-bottom)
  const runs:{x:number,y:number,i:number}[][]=[]
  values.forEach((v,i)=>{
    if(!exists(v))return
    if(!exists(values[i-1]))runs.push([])
    runs.at(-1)!.push({x:x(i),y:y(v),i})
  })
  return runs.map(points=>{
    const start=points[0]
    const slopes=points.map(({y},i)=>{
      if(i===0)return (points[1]?.y??y)-y
      if(i===points.length-1)return y-points[i-1].y
      const a=y-points[i-1].y,b=points[i+1].y-y
      return a*b<=0?0:2*a*b/(a+b)
    })
    let line='M'+start.x+' '+start.y
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],d=(b.x-a.x)/3
      line+=' C '+[a.x+d,a.y+slopes[i-1]/3,b.x-d,b.y-slopes[i]/3,b.x,b.y].join(' ')
    }
    return {points,line,fill:line+' V '+h+' H '+start.x+' Z'}
  })
}
export function Spark({values,color}:{values:Values,color:string}) {
  const ns=values.filter(exists),id=useId()
  if(ns.length<2)return null
  const min=Math.min(...ns),max=Math.max(...ns),margin=(max-min)*.15||1
  const shapes=curves(values,max+margin,140,32,min<0?min-margin:Math.max(0,min-margin))
  return <svg viewBox="0 0 140 32" className="spark" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor={color} stopOpacity=".23"/><stop offset="1" stopColor={color} stopOpacity="0"/></linearGradient></defs>
    {shapes.map(({line,fill},i)=><g key={i}><path d={fill} fill={'url(#'+id+')'}/><path d={line} fill="none" stroke={color} strokeWidth="1.8" vectorEffect="non-scaling-stroke"/></g>)}
  </svg>
}
type Average={label:string,key:string,color:string,value:string,count:number,delta:string,past:number}
export function Chart({dates,lines,limit,averages,bars=false,unit='',labelY}:{dates:string[],lines:Line[],averages?:Average[],bars?:boolean,limit?:number,unit?:string,labelY?:(v:number)=>string}){
  const [hover,setHover]=useState<number>()
  const [disabled,setDisabled]=useState<string>()
  const id=useId()
  const shown=useMemo(()=>lines.filter(line=>(line.key??line.label)!==disabled),[lines,disabled])
  const ns=shown.flatMap(l=>l.values.filter(exists)),max=Math.max(...ns,1)
  const scale=10**Math.floor(Math.log10(max/4))
  const top=limit??(bars?Math.ceil(max/4)*4:Math.ceil(max/(scale*4))*scale*4)
  const bottom=bars||limit!=null?0:Math.min(0,...ns)
  const n=dates.length
  const rows=useMemo(()=>shown.map(l=>({...l,paths:curves(l.values,top,660,180,bottom)})),[shown,top,bottom])
  const spot=hover==null||hover>=n?undefined:hover
  const percent=(i:number)=>(bars?(i+.5)*100/n:i*100/(n-1))+'%'
  const label=(index:number)=>n===7?asDate(dates[index]).toLocaleDateString('fi-FI',{weekday:'short'}):dateLabel(dates[index])
  const marks=n===7?7:Math.min(n,5)
  const ticks=Array.from({length:marks},(_,i)=>Math.round(i*(n-1)/(marks-1)))
  const read=(l:Line,i:number)=>{const v=l.values[i];return exists(v)?(l.format?l.format(v,i):num(v)+unit):'–'}
  return <div className="chart">
    {averages&&<div className="mean-wrap">
      <div className="means" style={{gridTemplateColumns:`repeat(${averages.length},minmax(0,1fr))`}}>{averages.map(({key,label,value,delta,color,count},i)=>{
        const inner=<><span><i className="dot" style={{background:color}}/>{label}</span>
          <strong>{value}</strong>{delta&&<em>{delta}</em>}{count<n&&<small>{count}/{n} pv</small>}</>
        const token=lines[i]?.key??label
        return i<lines.length&&lines.length>1?<button type="button" key={key} aria-label={label} aria-pressed={disabled!==token}
          onClick={()=>setDisabled(disabled===token?undefined:token)}>{inner}</button>:<div key={key}>{inner}</div>
      })}</div>
      <small>{averages.some(a=>a.delta)?'Muutos edelliseen '+n+' päivän jaksoon':'Valitun jakson kirjatut päivät'}</small>
    </div>}
    {!averages&&lines.length>1&&<div className="legend">{lines.map(line=><button type="button" key={line.key??line.label}
      aria-pressed={disabled!==(line.key??line.label)} onClick={()=>setDisabled(disabled===(line.key??line.label)?undefined:line.key??line.label)}>
      <span className="dot" style={{background:line.color}}/>{line.label}</button>)}</div>}
    {ns.length===0?<div className="empty-chart">Ei kirjauksia tällä jaksolla</div>:
    <div className="plot" role="slider" aria-label="Päivän lukemat" aria-valuemin={1} aria-valuemax={n} aria-valuenow={(spot??n-1)+1} aria-valuetext={dateLabel(dates[spot??n-1])+' '+shown.map(l=>l.label+' '+read(l,spot??n-1)).join(', ')}
      tabIndex={0} onKeyDown={e=>{
        if(e.key==='Escape')setHover(undefined)
        if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();setHover(clamp((spot??n-1)+(e.key==='ArrowRight'?1:-1),0,n-1))}
      }}
      onFocus={e=>{if(e.target.matches(':focus-visible'))setHover(n-1)}} onBlur={()=>setHover(undefined)}
      onPointerLeave={e=>{if(e.pointerType==='mouse')setHover(undefined)}}
      onPointerDown={pick} onPointerMove={pick}>
      {[0,1,2,3,4].map(t=><div key={t} className="gridline" style={{top:t*25+'%'}}><span>{(labelY??num)(bottom+(top-bottom)*(4-t)/4)}</span></div>)}
      {ticks.map(i=><span className={'tick'+(i===n-1?' today':'')} key={i} style={{left:percent(i)}}>{label(i)}</span>)}
      {bars?shown[0].values.map((v,i)=>v==null?null:
        <span key={i} className="plot-bar" style={{left:percent(i),width:54/n+'%',height:v/top*100+'%',opacity:i===(spot??n-1)?1:.78}}/>):
      <svg viewBox="0 0 660 180" preserveAspectRatio="none" className="curve" aria-hidden="true">
        {rows.map(({color,key,label,paths},j)=><g key={key??label}>
          <defs><linearGradient id={id+j} x2="0" y2="1"><stop stopColor={color} stopOpacity=".23"/><stop offset="1" stopColor={color} stopOpacity=".008"/></linearGradient></defs>
          {paths.map(({line,fill},i)=><g key={i}><path d={fill} fill={'url(#'+id+j+')'}/><path d={line} fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" vectorEffect="non-scaling-stroke"/></g>)}
        </g>)}
      </svg>}
      {spot!=null&&<div className="cursor" style={{left:percent(spot)}}/>}
      {!bars&&rows.map(({paths,color,key,label})=>paths.map(({points})=>points.map(({i,y})=>(n<=7||i===spot||points.length===1||i===n-1)&&
       <i key={(key??label)+'-'+i} className={'point'+(i===(spot??n-1)?' big':'')} style={{color,left:percent(i),top:y*100/180+'%'}}/>)))}
      {spot!=null&&<div className={'tip '+(spot>(n-1)/2?'flip':'')} style={{left:percent(spot)}}><strong>{dateLabel(dates[spot],{weekday:'short',day:'numeric',month:'short'})}</strong>
        {shown.map(l=><div key={l.key??l.label}><span style={{color:l.color}}>{l.label}</span><b>{read(l,spot)}</b></div>)}</div>}
    </div>}
  </div>
  function pick(e:React.PointerEvent<HTMLDivElement>){
    const box=e.currentTarget.getBoundingClientRect()
    const t=clamp((e.clientX-box.left)/box.width)
    setHover(bars?Math.min(n-1,Math.floor(t*n)):Math.round(t*(n-1)))
  }
}
