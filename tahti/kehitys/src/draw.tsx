import {useRef,useState} from 'react'
import {Undo2} from 'lucide-react'
import {clamp,num} from './model.ts'
import {type Curve,type PenPoint,reward,stroke,templates} from './curve.ts'

export function Drawing({value,change,target,unit,weight}:{value?:Curve,change:(next:Curve)=>void,target:number,unit:string,weight:number}){
  const [history,setHistory]=useState<Curve[]>([])
  const [test,setTest]=useState(75)
  const points=value??templates[0].points
  const ref=useRef<{last:PenPoint,points:Curve,id:number}|null>(null)
  function remember(){setHistory(prev=>[...prev.slice(-19),points])}
  function toPoint(e:React.PointerEvent<HTMLDivElement>){
    const box=e.currentTarget.getBoundingClientRect()
    return {x:Math.round(clamp((e.clientX-box.x)/box.width)*100),y:Math.round(clamp((box.bottom-e.clientY)/box.height)*100)}
  }
  function draw(e:React.PointerEvent<HTMLDivElement>){
    if(e.type==='pointerdown'){
      if(ref.current||e.button!==0)return
      e.currentTarget.setPointerCapture(e.pointerId)
      remember()
      ref.current={last:toPoint(e),points,id:e.pointerId}
    }
    const current=ref.current
    if(!current||current.id!==e.pointerId)return
    const to=toPoint(e)
    current.points=stroke(current.points,current.last,to)
    current.last=to
    change(current.points)
    setTest(to.x)
  }
  const y=reward(points,test/100)*100
  const button=templates.find(t=>t.points.every((v,i)=>v===points[i]))
  const path=button===templates[3]?'M0 100 H100 V0':points.map((v,i)=>(i?'L':'M')+i+' '+(100-v)).join(' ')
  return <section className="draw">
    <div className="line"><h3>Pistekäyrä</h3><button type="button" className="textbtn" disabled={!history.length} onClick={()=>{
      change(history.at(-1)!);setHistory(history.slice(0,-1))
    }}><Undo2 size={15}/>Kumoa</button></div>
    <p className="sub">Piirrä sormella tai hiirellä. Käyrä voi nousta tai pysyä tasaisena. Täydestä tavoitteesta saat aina kaikki pisteet.</p>
    <div className="chips">{templates.map(t=><button type="button" key={t.name} aria-pressed={button===t} onClick={()=>{remember();change(t.points)}}>{t.name}</button>)}</div>
    <div className="line chart-label"><small>Osuus pisteistä</small><strong>{num(y)} %</strong></div>
    <div className="draw-plot" role="slider" aria-label="Pisteosuus valitulla toteumalla" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(y)}
      aria-valuetext={num(test)+' % toteuma, '+num(y)+' % pisteistä'} tabIndex={0}
      onKeyDown={e=>{
        if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();setTest(clamp(test+(e.key==='ArrowRight'?1:-1),0,100))}
        if(e.key==='ArrowUp'||e.key==='ArrowDown'){
          e.preventDefault();remember()
          const p={x:test,y:y+(e.key==='ArrowUp'?1:-1)}
          change(stroke(points,p,p))
        }
      }}
      onPointerDown={draw} onPointerMove={draw}
      onLostPointerCapture={e=>{if(e.pointerId===ref.current?.id)ref.current=null}}>
      {[0,25,50,75,100].map(t=><div key={t}><span className="axis-y" style={{bottom:t+'%'}}>{t}%</span><span className="axis-x" style={{left:t+'%'}}>{t}%</span></div>)}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="tint" x2="0" y2="1"><stop stopColor="#63dcc0" stopOpacity=".33"/><stop offset="1" stopColor="#63dcc0" stopOpacity=".02"/></linearGradient></defs>
        <path d={path+' V100 H0Z'} fill="url(#tint)"/>
        <path d={path} fill="none" vectorEffect="non-scaling-stroke" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" stroke="var(--mint)"/>
        <path d={'M0 '+(100-y)+' H'+test+' V100'} vectorEffect="non-scaling-stroke" stroke="var(--peach)" strokeWidth="1.5" strokeDasharray="4 3" fill="none"/>
      </svg>
      <span className="point big" style={{color:'var(--peach)',left:test+'%',bottom:y+'%'}}/>
    </div>
    <label className="line"><small>Kokeile toteumaa</small><b>{num(test)} %</b></label>
    <input type="range" min="0" max="100" step="1" value={test} onChange={e=>setTest(+e.target.value)} aria-label="Kokeile toteumaa"/>
    <div className="line try-out"><span>{num(target*test/100)} / {num(target)} {unit}</span><b>{num(weight*y/100)} / {num(weight)} p</b></div>
  </section>
}
