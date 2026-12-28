import {useState} from 'react'
import {type Data,round,periodDays} from './tree.ts'
import {type Slot,makeReader,sources,meterText,slotColor} from './meters.ts'
import {range,avg,num} from './model.ts'
import {Chart,Period} from './chart.tsx'

export function MeterReport({store,date,slot,graph=false}:{store:Data,date:string,slot:Slot,graph?:boolean}){
  const [length,setLength]=useState(30)
  const read=makeReader(store)
  const {meter:m,value,components,error}=read(slot,date)
  const options=sources(store,slot)
  const dates=graph?range(date,length):[]
  const data=dates.map(k=>read(slot,k).value)
  const valid=data.filter((n):n is number=>n!=null)
  const color=slotColor[slot]??'var(--mint)'
  return <div className="meter-report">
    <div className="line"><h3 style={{color}}>{m.label} · {meterText(m,value)}</h3>{graph&&<Period n={length} change={setLength}/>}</div>
    {graph&&<><small>Keskiarvo · {meterText(m,avg(valid))} · {valid.length}/{length} pv</small>
      <Chart key={slot+length} dates={dates} limit={m.format==='points'?100:undefined} lines={[{label:m.label,color,values:data,format:n=>meterText(m,n)}]}/></>}
    {m.method==='formula'&&<code>{m.formula}</code>}
    {error&&<p>{error}</p>}
    <div className="eq">{components.map(c=>{
      const i=c.input
      const o=options.find(opt=>opt.source===i.source)
      return <div key={i.name} className="component">
        <div className="line"><span>{i.name} · {o?.label??'Tuntematon lähde'}</span><b>{round(c.value)} {o?.unit}</b></div>
        <small>{i.method==='blend'?'Painotettu keskiarvo':i.period===1?'Päivä':i.period+' pv '+(i.method==='mean'?'keskiarvo':'summa')}{i.lag?' · '+i.lag+' pv aiemmin':''} · {c.count}/{periodDays(i)} pv</small>
        {m.method==='weighted'&&<small>{num(i.low)}–{num(i.high)} · {i.invert?'laskeva':'nouseva'} · {round(c.scaled)} p · osuus {round((c.share??0)*100)} %</small>}
      </div>
    })}</div>
    <p>{m.method==='weighted'?'Painot jakautuvat niiden arvojen kesken, joista on kirjauksia.':'Puuttuva arvo näkyy viivana.'} Rengas täyttyy välillä {num(m.min)}–{num(m.max)}.</p>
  </div>
}
