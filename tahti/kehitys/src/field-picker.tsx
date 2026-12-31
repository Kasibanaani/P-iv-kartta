import {minuteFactor,timeText,readMinutes} from './model.ts'
import {useEffect,useRef,useState} from 'react'
import {Minus,Plus} from 'lucide-react'
import {type RowField,atStep,steps,fits} from './rows.ts'
import {Sheet} from './ui.tsx'
import {Wheel} from './duration-ui.tsx'
import {ScrubInput} from './use-scrub.tsx'

const display=(n:number)=>String(n).replace('.',',')
export function FieldPicker({f,name,current,previous,save,close,free=false,canClear=true}:{
  f:RowField,name:string,free?:boolean,canClear?:boolean,current?:number,previous?:number,save:(v?:number)=>void,close:()=>void
}){
  // Work with integer minutes here, even when the linked formulas use hours.
  if(f.time&&minuteFactor(f)===60){
    const toMin=(v:number)=>Math.round(v*60)
    return <FieldPicker {...{name,close,free,canClear}} f={{...f,unit:'min',min:toMin(f.min),max:toMin(f.max),step:toMin(f.step)}}
      current={current==null?undefined:toMin(current)} previous={previous==null?undefined:toMin(previous)} save={v=>save(v==null?undefined:v/60)}/>
  }
  return <Picker {...{f,name,current,previous,save,close,free,canClear}}/>
}
function Picker({f,name,current,previous,save,close,free,canClear}:Parameters<typeof FieldPicker>[0]){
  const suggested=current==null&&previous!=null&&fits(f,previous)?previous:undefined
  const initial=current??suggested??(f.method!=='number'?f.min:undefined)
  const [text,set]=useState(initial==null?'':display(initial))
  const value=f.time?readMinutes(text):Number(text.replace(',','.'))
  const valid=(f.time?Number.isFinite(value):/^-?(?:\d+[.,]?\d*|[.,]\d+)$/.test(text.trim()))&&(free?value>=f.min&&value<=f.max:fits(f,value))
  const last=steps(f),index=valid?Math.max(0,Math.min(last,Math.round((value-f.min)/f.step))):0
  const pick=(k:number)=>set(display(atStep(f,k)))
  const input=useRef<HTMLInputElement>(null)
  useEffect(()=>{
    if(f.method==='number'){input.current?.focus();input.current?.select()}
  },[f.method])
  return <Sheet className="duration-sheet" title={name===f.label?name:name+' · '+f.label} close={close}>
    <form className="row-picker" aria-label={f.label} onSubmit={e=>{e.preventDefault();e.stopPropagation();if(valid)save(value)}}>
      {f.time&&<strong className="time-preview" aria-live="polite">{valid?timeText(value,f):'Esim. 8 h 30 min tai 510'}</strong>}
      {f.method==='wheel'?<div className="wheels">
        <Wheel value={index} max={last} label={f.label} valueAt={i=>atStep(f,i)} onChange={pick}/>
        <b>{f.unit}</b>
      </div>:<>
        <div className="row-stepper">
          <button type="button" className="plain" aria-label="Vähennä" disabled={valid&&!index} onClick={()=>pick(Math.max(0,index-1))}><Minus size={19}/></button>
          <ScrubInput ref={input} name="value" aria-label={f.label} type="text" inputMode={f.time?'text':'decimal'} autoComplete="off" value={text}
            parse={f.time?readMinutes:undefined} onBlur={()=>{if(f.time&&valid)set(timeText(value,f))}}
            bounds={{...f,max:free?f.max:atStep(f,last)}} apply={v=>set(display(v))} comma
            onChange={e=>set(e.target.value)} onFocus={e=>e.currentTarget.select()} aria-invalid={!!text&&!valid}/>
          {f.unit&&!f.time&&<b>{f.unit}</b>}
          <button type="button" className="plain" aria-label="Lisää" disabled={index>=last} onClick={()=>pick(valid?index+1:0)}><Plus size={19}/></button>
        </div>
        {f.method==='slider'&&<input type="range" min={f.min} max={atStep(f,last)} step={f.step} value={atStep(f,index)}
          style={{'--ratio':100*index/last+'%'} as React.CSSProperties} aria-label={f.label+' · liukusäädin'} onChange={e=>set(display(e.target.valueAsNumber))}/>}
      </>}
      <small role="status">{suggested!=null&&value===suggested?'Edellinen arvo · ':''}
        {f.time?timeText(f.min,f)+' – '+timeText(free?f.max:atStep(f,last),f):display(f.min)+'–'+display(free?f.max:atStep(f,last))+' '+f.unit} · askel {f.time?timeText(f.step,f):display(f.step)}</small>
      {text&&!valid&&<small role="alert">Tarkista {f.time?'aika':'luku'}, rajat ja askel.</small>}
      <div className="line">
        {canClear&&current!=null&&<button type="button" className="textbtn" onClick={()=>save()}>Tyhjennä</button>}
        <button type="submit" className="primary" disabled={!valid}>Valmis</button>
      </div>
    </form>
  </Sheet>
}
