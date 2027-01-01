import './field-controls.css'
import {useState,type InputHTMLAttributes} from 'react'
import {type TimeUnit,hourUnit,minuteFactor,timeText,readMinutes} from './model.ts'

type TimeProps=Omit<InputHTMLAttributes<HTMLInputElement>,'value'|'defaultValue'|'min'|'max'|'onChange'>&{
  field:TimeUnit,value:number,change:(v:number)=>void,clear?:()=>void,min?:number,max?:number
}
const hint='Esim. 8 h 30 min, 8:30 tai 510. Pelkkä luku tarkoittaa minuutteja.'
export function TimeInput({field,value,change,clear,min=-Infinity,max=Infinity,...props}:TimeProps){
  const [draft,set]=useState<string>()
  const [error,warn]=useState(false)
  const text=Number.isFinite(value)?timeText(value,field):''
  const parse=(input:string)=>readMinutes(input)/minuteFactor(field)
  const invalid=(v:number)=>!Number.isFinite(v)||v<min||v>max
  return <input title={hint} aria-description={hint} placeholder="8 h 30 min" {...props} className={'time-input '+(props.className??'')}
    type="text" inputMode="text" autoComplete="off" spellCheck={false} enterKeyHint="done"
    aria-invalid={error||draft!=null&&!(clear&&!draft.trim())&&invalid(parse(draft))}
    value={draft??text}
    onFocus={e=>{warn(false);e.currentTarget.select();props.onFocus?.(e)}}
    onChange={e=>set(e.currentTarget.value)}
    onKeyDown={e=>{
      if(e.key==='Escape'||e.key==='Enter'){
        e.preventDefault();e.stopPropagation()
        if(e.key==='Escape')e.currentTarget.value=text
        e.currentTarget.blur()
      }else props.onKeyDown?.(e)
    }}
    onBlur={e=>{
      const input=e.currentTarget.value
      set(undefined)
      if(clear&&!input.trim()&&text)clear()
      else if(input!==text){
        const v=parse(input)
        if(invalid(v))warn(true)
        else if(v!==value)change(v)
      }
      props.onBlur?.(e)
    }}/>
}

export function UnitInput({field,locked,change,placeholder,maxLength=16}:{field:TimeUnit,locked?:string,change:(unit:string)=>void,placeholder?:string,maxLength?:number}){
  if(field.time)return null
  const reason=locked?'Kirjaukset ja laskut säilyvät '+(locked==='h'?'tunteina.':'minuutteina.'):undefined
  return <label className="edit-line">Yksikkö<input type="text" maxLength={maxLength} placeholder={placeholder}
    readOnly={!!locked} title={reason} aria-description={reason} value={field.unit} onChange={e=>change(e.target.value)}/>
  </label>
}

export function TimeUnitChoice({field,change,locked}:{field:TimeUnit,change:(f:TimeUnit)=>void,locked?:string}){
  return <label className="time-unit">
    <input type="checkbox" aria-label="Aika (h/min)" checked={!!field.time} onChange={e=>change({
      time:e.target.checked||undefined,unit:e.target.checked?locked??(hourUnit(field.unit)?'h':'min'):field.unit
    })}/>
    Aika (h/min)
    {(field.time||locked)&&<small>Laskuissa {locked==='h'||minuteFactor(field)===60?'tunnit':'minuutit'}</small>}
  </label>
}
export function TimeBounds({field,min,max,step}:{field:TimeUnit,min:number,max:number,step:number}){
  return <small className="time-bounds">{timeText(min,field)} – {timeText(max,field)} · askel {timeText(step,field)}<br/>{hint}</small>
}
