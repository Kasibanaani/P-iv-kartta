import {useRef,useState} from 'react'
import {Plus,Trash2,Undo2} from 'lucide-react'
import {TimeInput} from './time-unit.tsx'
import {clamp,num,timeText,type TimeUnit} from './model.ts'
import {clean,pointsAt,scoreModels,scoreScale,validScale,type Scale,type Point,type ScoreModel} from './scoring.ts'

const fmt=(x:number)=>num(clean(x))
const arrows:Record<string,[number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}
function Coordinate({title,value,put}:{title:string,value:number,put:(v:number)=>boolean}){
  const [text,set]=useState<string>()
  const v=Number(text?.replace(',','.'))
  return <label>{title}<input type="text" inputMode="decimal" value={text??String(value).replace('.',',')}
    onFocus={e=>e.target.select()} onChange={e=>set(e.target.value)}
    onKeyDown={e=>{if(e.key==='Enter'){e.stopPropagation();e.currentTarget.blur()}}}
    onBlur={()=>{if(text?.trim()&&v!==value)put(v);set(undefined)}}/></label>
}

export function ScaleEditor({scale,unit,field,measured,change}:{scale:Scale,unit:string,field?:TimeUnit,measured?:number,change:(s:Scale)=>void}){
  const [undo,setUndo]=useState<Scale[]>([]),[index,select]=useState(0),[message,warn]=useState('')
  const [preview,show]=useState<Point[]>()
  const plot=useRef<HTMLDivElement>(null)
  const drag=useRef<{id:number,i:number,x:number,y:number,area:DOMRect}|undefined>(undefined)
  const base=scale.points,points=preview??base,i=Math.min(index,points.length-1)
  const lo=base[0].x,hi=base.at(-1)!.x,span=hi-lo
  const xPct=(x:number)=>(x-lo)/span*100
  const step=Math.pow(10,Math.floor(Math.log10(span/40)))
  const time=unit!=='kpl'&&field?.time?field:undefined
  const label=(x:number)=>time?timeText(x,time):fmt(x)+(unit?' '+unit:'')
  const line=points.map(p=>xPct(p.x)+','+(100-p.y)).join(' ')
  function apply(next:Scale,at=i){
    if(!validScale(next)){warn('Arvojen pitää kasvaa vasemmalta oikealle. Pisteitä voi antaa 0–100.');return false}
    warn('');select(Math.min(at,next.points.length-1))
    setUndo(history=>[...history.slice(-15),scale]);change(next)
    return true
  }
  function put(p:Point){return apply({model:'custom',points:base.map((v,j)=>i===j?p:v)})}
  function add(x?:number,y?:number){
    if(base.length>=32)return
    if(x==null){
      let j=0
      for(let k=1;k<base.length-1;k++)if(base[k+1].x-base[k].x>base[j+1].x-base[j].x)j=k
      x=clean((base[j].x+base[j+1].x)/2)
    }
    const p={x,y:y??clean(pointsAt(scale,x)!)}
    const list=[...base,p].sort((a,b)=>a.x-b.x)
    apply({model:'custom',points:list},list.indexOf(p))
  }
  function move(e:React.PointerEvent,release=false){
    const d=drag.current
    if(!d||e.pointerId!==d.id)return
    const old=base[d.i],dx=e.clientX-d.x,dy=d.y-e.clientY
    if(release){drag.current=undefined;show(undefined)}
    if(Math.hypot(dx,dy)<2){show(undefined);return}
    const left=base[d.i-1],right=base[d.i+1]
    const x=clean(clamp(Math.round((old.x+dx/d.area.width*span)/step)*step,left?left.x+.000001:lo,right?right.x-.000001:hi))
    const y=clamp(Math.round(old.y+dy/d.area.height*100),0,100)
    const list=base.map((p,j)=>j===d.i?{x,y}:p)
    if(release)apply({model:'custom',points:list},d.i)
    else show(list)
  }
  function cancel(){drag.current=undefined;show(undefined)}
  const selected=points[i],example=pointsAt({...scale,points},measured)
  return <section className="scorer" aria-label="Pisteytys lähteen yksiköissä">
    <div className="line"><h3>Pistekäyrä</h3>
      <button className="textbtn" disabled={!undo.length} onClick={()=>{
        change(undo.at(-1)!);setUndo(undo.slice(0,-1));select(0);warn('')
      }}><Undo2 size={15}/> Kumoa</button></div>
    <div className="chips">{(Object.keys(scoreModels) as ScoreModel[]).map(k=>
      <button key={k} aria-pressed={scale.model===k} onClick={()=>apply(k==='custom'?{...scale,model:k}:scoreScale(k,lo,hi),0)}>{scoreModels[k]}</button>)}</div>
    <div className="scale-axes"><span>100 p</span><span>{example==null?'Ei havaintoa':label(measured!)+' → '+fmt(example)+' p'}</span></div>
    <div className="scale-plot" ref={plot} onClick={e=>{
      if(e.target!==e.currentTarget)return
      const r=e.currentTarget.getBoundingClientRect()
      add(clean(Math.round((lo+(e.clientX-r.left)*span/r.width)/step)*step),clamp(Math.round((r.bottom-e.clientY)/r.height*100),0,100))
    }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <polygon points={'0,100 '+line+' 100,100'} fill="currentColor" opacity=".1"/>
        <polyline points={line} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
      </svg>
      {example!=null&&<i className="scale-now" style={{left:clamp(xPct(measured!),0,100)+'%',bottom:example+'%'}}/>}
      {points.map((p,j)=><button type="button" className="scale-point" key={j} aria-label={'Piste '+(j+1)+' · '+label(p.x)+' → '+fmt(p.y)+' p'}
        aria-pressed={i===j} style={{left:xPct(p.x)+'%',bottom:p.y+'%'}}
        onPointerDown={e=>{
          if(!e.isPrimary||e.button!==0||drag.current)return
          const area=plot.current!.getBoundingClientRect()
          const dist=(q:Point)=>Math.hypot(area.left+xPct(q.x)*area.width/100-e.clientX,area.bottom-q.y*area.height/100-e.clientY)
          let k=j
          for(let a=0;a<base.length;a++)if(dist(base[a])<dist(base[k]))k=a
          select(k);warn('')
          drag.current={id:e.pointerId,i:k,x:e.clientX,y:e.clientY,area}
          e.currentTarget.setPointerCapture(e.pointerId)
        }} onPointerMove={e=>move(e)} onPointerUp={e=>move(e,true)} onPointerCancel={cancel} onLostPointerCapture={cancel}
        onClick={e=>{if(!e.detail)select(j)}}
        onKeyDown={e=>{
          const delta=arrows[e.key];if(!delta)return
          e.stopPropagation();e.preventDefault()
          const factor=e.shiftKey?10:1
          const next={x:clean(p.x+step*delta[0]*factor),y:clamp(p.y+delta[1]*factor,0,100)}
          apply({model:'custom',points:base.map((q,k)=>k===j?next:q)},j)
        }}/>)}
    </div>
    <div className="scale-axes"><span>0 p · {label(lo)}</span><span>{label(hi)}</span></div>
    <div className="scale-fields">
      <label>Piste<select aria-label="Muokattava piste" value={i} onChange={e=>select(+e.target.value)}>
        {base.map((p,j)=><option value={j} key={j}>{j+1} · {label(p.x)}</option>)}</select></label>
      {time?<label>Arvo ({unit})<TimeInput field={time} value={selected.x} change={x=>put({...selected,x})}/></label>:
        <Coordinate title={'Arvo'+(unit?' ('+unit+')':'')} value={selected.x} put={x=>put({...selected,x})}/>}
      <Coordinate title="Pisteet" value={selected.y} put={y=>put({...selected,y})}/>
    </div>
    <div className="line"><button className="textbtn" disabled={base.length>=32} onClick={()=>add()}><Plus size={16}/> Lisää piste</button>
    <button className="textbtn" disabled={base.length<=2} onClick={()=>apply({model:'custom',points:base.filter((_,k)=>k!==i)})}><Trash2 size={15}/> Poista piste</button></div>
    {message&&<small role="alert">{message}</small>}
    <small>Vedä pistettä tai syötä tarkat arvot. Lisää piste napauttamalla kuvaajaa. Päätepisteet määräävät asteikon rajat. Niiden ulkopuolella pisteet pysyvät samoina.</small>
  </section>
}
