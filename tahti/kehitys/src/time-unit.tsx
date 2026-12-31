import {type TimeUnit,hourUnit,minuteFactor,timeText} from './model.ts'

export function TimeUnitChoice({field,change}:{field:TimeUnit,change:(f:TimeUnit)=>void}){
  return <label className="time-unit">
    <input type="checkbox" aria-label="Aika (h/min)" checked={!!field.time} onChange={e=>change({
      time:e.target.checked||undefined,unit:e.target.checked?(hourUnit(field.unit)?'h':'min'):field.unit
    })}/>
    Aika (h/min)
    {field.time&&<small>Laskuissa {minuteFactor(field)===60?'tunnit':'minuutit'}</small>}
  </label>
}
export function TimeBounds({field,min,max,step}:{field:TimeUnit,min:number,max:number,step:number}){
  return <small className="time-bounds">{timeText(min,field)} – {timeText(max,field)} · askel {timeText(step,field)}</small>
}
