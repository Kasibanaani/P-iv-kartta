import {useId,useRef,useState} from 'react'
import {clamp,num} from './model.ts'
import {type DailyValue,blend,defaultMix,windows} from './windows.ts'
import {round} from './tree.ts'

export const formatAverage=(unit:string)=>(v?:number)=>v==null?'–':(num(v)+' '+unit).trim()
type Props={date:string,read:DailyValue,mix?:number[],change?:(v:number[])=>void,format:(v?:number)=>string}
const presets=[
  {label:'Viikko ja kuukausi',values:defaultMix},
  {label:'Viime päivät',values:[35,30,20,15,0,0,0]},
  {label:'Pitkä suunta',values:[0,0,0,10,20,30,40]},
  {label:'Tasajako',values:windows.map(()=>50)}
]
export function WindowCurve({date,read,mix=defaultMix,change,format}:Props){
  const [picked,pick]=useState(3)
  const {rows,value}=blend(date,read,mix,true)
  const total=mix.reduce((s,n)=>s+n,0)
  return <section className="window-curve">
    <div className="line"><strong>Painotettu keskiarvo</strong><b>{format(value)}</b></div>
    {change&&<>
      <p className="sub">Vedä pisteitä ylös tai alas. Jokainen piste painottaa oman jaksonsa keskiarvoa.</p>
      <div className="chips">{presets.map(p=><button type="button" key={p.label} aria-pressed={p.values.every((v,i)=>v===mix[i])} onClick={()=>change(p.values)}>{p.label}</button>)}</div>
      <WeightPlot mix={mix} change={change} picked={picked} pick={pick} labels={windows.map(d=>d+' pv')}/>
      <div className="line exact-weight">
        <select aria-label="Painotettava jakso" value={picked} onChange={e=>pick(+e.target.value)}>{windows.map((w,i)=><option key={w} value={i}>{w} pv</option>)}</select>
        <label>Paino<input type="number" min={0} max={100} value={mix[picked]} onChange={e=>change(mix.map((w,j)=>j===picked?Math.round(clamp(+e.target.value,0,100)):w))}/></label>
        <strong>{round(total?100*mix[picked]/total:0)} %</strong>
      </div>
    </>}
    <div className="blend-values">
      <small>Jakso</small><small>Kirjattu</small><small>Keskiarvo</small><small>Osuus</small>
      {rows.filter(r=>r.weight>0).map(r=><div key={r.period}>
        <span>{r.period} pv</span><span>{r.count} pv</span><span>{format(r.value)}</span><b>{round(r.share)} %</b>
      </div>)}
    </div>
    <small>Jaksot päättyvät samaan päivään. Uusimmat päivät vaikuttavat useaan keskiarvoon. Tyhjät jaksot jätetään pois ja painot jaetaan muiden kesken.</small>
  </section>
}

export function WeightPlot({labels,mix,change,picked,pick,prefix='Paino '}:{labels:string[],mix:number[],change:(m:number[])=>void,picked:number,pick:(i:number)=>void,prefix?:string}){
  const drag=useRef<{id:number,index:number}|null>(null)
  const id=useId()
  const x=(i:number)=>100*i/(labels.length-1)
  const path=mix.map((w,i)=>(i?'L':'M')+x(i)+' '+(100-w)).join(' ')
  function update(i:number,v:number){
    pick(i)
    change?.(mix.map((w,j)=>i===j?Math.round(clamp(v,0,100)):w))
  }
  function pointer(e:React.PointerEvent<HTMLDivElement>){
    if(!change)return
    const box=e.currentTarget.getBoundingClientRect()
    if(e.type==='pointerdown'){
      if(e.button!==0||drag.current)return
      const index=Math.round(clamp((e.clientX-box.x)/box.width)*(labels.length-1))
      drag.current={id:e.pointerId,index}
      e.currentTarget.setPointerCapture(e.pointerId)
      pick(index)
      if(Math.abs(box.bottom-e.clientY-box.height*mix[index]/100)<10)return
    }
    if(drag.current?.id===e.pointerId)update(drag.current.index,100*(box.bottom-e.clientY)/box.height)
  }
  return (
      <div className="blend-plot" onPointerDown={pointer} onPointerMove={pointer} onLostPointerCapture={e=>{if(drag.current?.id===e.pointerId)drag.current=null}}>
        {[0,25,50,75,100].map(v=><span className="axis-y" key={v} style={{bottom:v+'%'}}>{v}</span>)}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor="var(--mint)" stopOpacity=".35"/><stop offset="1" stopColor="var(--mint)" stopOpacity=".025"/></linearGradient></defs>
          {labels.map((w,i)=><path key={w} d={'M'+x(i)+' 0 V100'} vectorEffect="non-scaling-stroke" stroke="#acd8e125" strokeDasharray="3 4"/>)}
          <path d={path+' V100 H0 Z'} fill={'url(#'+id+')'}/>
          <path d={path} fill="none" stroke="var(--mint)" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
        </svg>
        {mix.map((weight,i)=><div key={labels[i]}>
          <span className="axis-x" style={{left:x(i)+'%'}}>{labels[i]}</span>
          <span className={'blend-dot'+(picked===i?' picked':'')} style={{left:x(i)+'%',bottom:weight+'%'}}
            role="slider" aria-label={prefix+labels[i]} aria-valuemin={0} aria-valuemax={100} aria-valuenow={weight} tabIndex={0}
            onFocus={()=>pick(i)} onKeyDown={e=>{
              const map:Record<string,number>={ArrowUp:weight+1,ArrowDown:weight-1,PageUp:weight+10,PageDown:weight-10,Home:0,End:100}
              if(Object.hasOwn(map,e.key)){e.preventDefault();update(i,map[e.key])}
            }}/>
        </div>)}
      </div>
  )
}
