import {CircleGauge,ChartSpline} from 'lucide-react'
export function DisplayChoice({ring,change}:{ring:boolean,change:(value:boolean)=>void}){
  return <div className="chips display-choice">
    <button aria-pressed={ring} onClick={()=>change(true)}><CircleGauge size={16}/>Rengas</button>
    <button aria-pressed={!ring} onClick={()=>change(false)}><ChartSpline size={16}/>Käyräkortti</button>
  </div>
}
