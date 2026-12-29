import {useId,useRef,useState} from 'react'
import {Undo2} from 'lucide-react'
import {clamp,num} from './model.ts'
import {type Curve,type PenPoint,reward,templates,handles,moveHandle,smoothCurve,curvePath} from './curve.ts'

type Shape={curve?:Curve,curveX?:number[]}
type Drag={id:number,index:number,from:PenPoint[],startX:number,startY:number,width:number,height:number,moved:boolean}
type Props=Shape&{
  name:string,weight:number,ratio?:number,chips?:boolean,tryOut?:boolean,
  text:(fraction:number)=>string,axis:(fraction:number)=>string,change:(shape:Shape)=>void
}
const fixed=(n:number)=>num(Math.round(n*10)/10)
const deltas:Record<string,[number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}
function equal(a:PenPoint,b:PenPoint){return a.x===b.x&&a.y===b.y}

export function ScoreCurve({curve,curveX,name,weight,ratio=.75,chips,tryOut,text,axis,change}:Props){
  const id=useId()
  const [undo,setUndo]=useState<Shape[]>([])
  const [seen,focus]=useState<number>()
  const [selected,select]=useState<number>()
  const [preview,show]=useState<PenPoint[]>()
  const drag=useRef<Drag|null>(null)
  const plot=useRef<HTMLDivElement>(null)
  const original=curve??templates[0].points
  const base=handles(original,curveX)
  const knots=preview??base
  const points=preview?smoothCurve(preview):original
  const path=curvePath(points)
  const template=templates.find(t=>t.points.every((v,i)=>v===points[i]))
  const x=selected!=null?knots[selected].x:seen??clamp(ratio)*100
  const y=reward(points,x/100)*100
  const readout=(v:number)=>fixed(v*weight/100)+' / '+fixed(weight)+' p'
  function commit(value:Shape){
    setUndo(history=>[...history.slice(-9),{curve,curveX}])
    change(value)
  }
  function preset(values:Curve){
    if(values!==original||curveX)commit({curve:values,curveX:undefined})
    select(undefined)
  }
  function move(next:PenPoint[],i:number){
    focus(next[i].x)
    if(!equal(base[i],next[i]))commit({curve:smoothCurve(next),curveX:next.map(p=>p.x)})
  }
  function grab(e:React.PointerEvent<HTMLButtonElement>,i:number){
    if(drag.current||!e.isPrimary||e.button!==0)return
    const box=plot.current!.getBoundingClientRect()
    // Resolve overlapping touch targets by distance to their visible centres.
    const distance=(p:PenPoint)=>Math.hypot(box.left+p.x*box.width/100-e.clientX,box.bottom-p.y*box.height/100-e.clientY)
    for(let k=0;k<base.length;k++)if(distance(base[k])<distance(base[i]))i=k
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current={id:e.pointerId,index:i,from:base,startX:e.clientX,startY:e.clientY,width:box.width,height:box.height,moved:false}
  }
  function shift(e:React.PointerEvent<HTMLButtonElement>,finish=false){
    const d=drag.current
    if(!d||d.id!==e.pointerId)return
    const dx=e.clientX-d.startX,dy=e.clientY-d.startY,i=d.index,start=d.from[i]
    if(!d.moved&&Math.hypot(dx,dy)<4){
      if(finish){drag.current=null;focus(start.x);select(selected===i?undefined:i)}
      return
    }
    d.moved=true
    const next=moveHandle(d.from,i,start.x+dx/d.width*100,start.y-dy/d.height*100)
    if(finish){
      drag.current=null;show(undefined);select(undefined);move(next,i)
    }else{
      select(i);show(next)
    }
  }
  function cancel(){
    drag.current=null;show(undefined);select(undefined)
  }
  function keys(e:React.KeyboardEvent<HTMLButtonElement>,i:number){
    if(e.key==='Escape'&&(selected!=null||drag.current)){
      e.preventDefault();e.stopPropagation();cancel();return
    }
    const step=deltas[e.key]
    if(!step||drag.current)return
    e.preventDefault();e.stopPropagation()
    const amount=e.shiftKey?5:1
    select(i)
    move(moveHandle(base,i,base[i].x+step[0]*amount,base[i].y+step[1]*amount),i)
  }
  return <div className="score-editor">
    <div className="curve-tools">
      {!chips&&<label><select aria-label={'Käyrän muoto · '+name} value={template?.name??''} onChange={e=>{
        const t=templates.find(t=>t.name===e.target.value)
        if(t)preset(t.points)
      }}><option disabled value="">Oma käyrä</option>{templates.map(t=><option key={t.name}>{t.name}</option>)}</select></label>}
      <button type="button" className="undo" aria-label={'Kumoa käyrä · '+name} disabled={!undo.length} onClick={()=>{
        cancel();focus(undefined);change(undo.at(-1)!);setUndo(undo.slice(0,-1))
      }}><Undo2 size={16}/></button>
      <span>{text(x/100)} → <b>{readout(y)}</b></span>
    </div>
    <div className="score-plot" ref={plot} role="group" aria-label={'Pistekäyrä · '+name}
      onPointerUp={e=>{
        if(e.target!==e.currentTarget||!e.isPrimary||e.button!==0||drag.current)return
        const rect=e.currentTarget.getBoundingClientRect()
        const at=clamp((e.clientX-rect.left)/rect.width)*100
        if(selected==null)focus(at)
        else{move(moveHandle(base,selected,at,(rect.bottom-e.clientY)/rect.height*100),selected);select(undefined)}
      }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor="currentColor" stopOpacity=".26"/><stop offset="1" stopColor="currentColor" stopOpacity=".02"/></linearGradient></defs>
        <path d={path+' V100 H0 Z'} fill={'url(#'+id+')'}/>
        <path d={path} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" strokeWidth="2.5" strokeLinejoin="round"/>
        <path d={'M0 '+(100-y)+' H'+x+' V100'} vectorEffect="non-scaling-stroke" stroke="var(--mint)" opacity=".7" strokeDasharray="4 3" fill="none"/>
      </svg>
      <i className="curve-end" style={{left:0,bottom:0}}/><i className="curve-end" style={{left:'100%',bottom:'100%'}}/>
      {selected==null&&x>0&&x<100&&<i className="curve-value" style={{left:x+'%',bottom:y+'%'}}/>}
      <span className="y-max">100 %</span><span className="y-zero">0 %</span>
      {[0,.25,.5,.75,1].map(f=><span className="x-axis" key={f} style={{left:f*100+'%'}}>{axis(f)}</span>)}
      {knots.map((p,i)=><button type="button" className="curve-knot" key={i} style={{left:p.x+'%',bottom:p.y+'%'}}
        aria-pressed={i===selected} aria-label={'Piste '+(i+1)+' · '+text(p.x/100)+' · '+readout(p.y)} aria-describedby={id+'-help'}
        onPointerDown={e=>grab(e,i)} onPointerMove={e=>shift(e)} onPointerUp={e=>shift(e,true)}
        onLostPointerCapture={e=>{if(drag.current?.id===e.pointerId)cancel()}} onPointerCancel={cancel}
        onKeyDown={e=>keys(e,i)} onClick={e=>{
          if(e.detail===0){focus(p.x);select(i===selected?undefined:i)}
        }}
      />)}
    </div>
    <div className="curve-hint" id={id+'-help'}>Vedä pistettä tai napauta ensin pistettä ja sitten uutta kohtaa.<span> Nuolinäppäimet liikuttavat pistettä.</span></div>
    {chips&&<div className="chips curve-chips">{templates.map(q=><button type="button" key={q.name} aria-pressed={template===q} onClick={()=>preset(q.points)}>{q.name}</button>)}</div>}
    {tryOut&&<input type="range" min="0" max="100" step="1" value={x} onChange={e=>{select(undefined);focus(+e.target.value)}} aria-label="Kokeile toteumaa"/>}
  </div>
}

export function Drawing({value,curveX,change,target,unit,weight}:{value?:Curve,curveX?:number[],change:(next:Shape)=>void,target:number,unit:string,weight:number}){
  return <section className="draw"><h3>Pistekäyrä</h3>
    <ScoreCurve curve={value} curveX={curveX} name="tavoite" weight={weight} change={change}
      text={f=>fixed(target*f)+' '+unit} axis={f=>fixed(target*f)} chips tryOut/>
  </section>
}
