import {useState} from 'react'
import {type Store,num,format,dateLabel,range,clamp} from './model.ts'
import {type Question,formFor,questionStats} from './insights.ts'
import {blend} from './windows.ts'
import {readValue} from './insights.ts'
import {periodDays,periodName} from './tree.ts'
import {Period,Chart,mint} from './chart.tsx'

function weeklyTarget(q:Partial<Question>){
  return periodDays(q)!==7||q.method==='mean'||q.method==='blend'?undefined:q.goal
}
export function Breakdown({store,date}:{store:Store,date:string}){
  const form=formFor(store)
  const groups=form.actions.filter(a=>a.questions?.some(q=>!q.hidden))
  const [chosen,setChosen]=useState('gym')
  const [field,setField]=useState('')
  const [n,setN]=useState(7)
  const group=groups.find(a=>a.id===chosen)??groups[0]
  const [showAll,setShowAll]=useState(!groups.length)
  const showCustom=showAll||!groups.length
  const options=showCustom?form.custom:group?.questions?.filter(q=>!q.hidden)??[]
  const current=options.find(q=>q.key===field)??options[0]
  const data=current&&questionStats(store,date,current,n)
  if(!groups.length&&!form.custom.length)return null
  const rule=current as Question|undefined
  const report=rule&&questionStats(store,date,rule,periodDays(rule))
  const value=rule?.method==='blend'?blend(date,k=>readValue(store.days[k],rule),rule.mix).value:rule?.method==='mean'?report?.mean:report?.total
  const target=rule?.goal
  return <section className="card breakdown">
    <div className="line"><h2>Omat alaosiot</h2></div>
    <div className="chips">{groups.map(a=><button key={a.id} aria-pressed={!showCustom&&group.id===a.id} onClick={()=>{setShowAll(false);setChosen(a.id);setField('')}}>{a.label}</button>)}
      {form.custom.length>0&&<button aria-pressed={showCustom} onClick={()=>{setField('');setShowAll(true)}}>Omat mittarit</button>}</div>
    {current&&data&&<div className="break-grid">
      <div className="matrix-wrap">
        <p className="sub">Viimeiset 7 päivää · {dateLabel(range(date,7)[0])}–{dateLabel(date)}</p>
        <div className="matrix"><div className="matrix-row">{['Mittari',...range(date,7).map(d=>dateLabel(d,{weekday:'short'})),'Yht.'].map((s,i)=><small key={i}>{s}</small>)}</div>
          {options.map(q=>{
            const {values,total}=questionStats(store,date,q,7)
            const target=weeklyTarget(q)
            return <button aria-pressed={current.key===q.key} className="matrix-row" onClick={()=>setField(q.key)} key={q.key}>
              <span>{q.label}<small>{q.unit}</small></span>{values.map((v,i)=><span key={i} style={{opacity:v==null?.36:1}}>{v??'–'}</span>)}
              <b>{total??'–'}{target&&<small>/{target}</small>}</b>
            </button>
          })}
        </div>
      </div>
      <div className="single-measure">
        <div className="line"><h3>{current.label}</h3><Period n={n} change={setN}/></div>
        <div className="sub">Keskiarvo · <b>{format(data.mean,current)}</b> · {data.count}/{n} pv</div>
        {target&&rule&&<div className="target">
          <div className="line"><small>{periodName(rule)}</small><strong>{value==null?'–':num(value)} / {format(target,current)}</strong></div>
          <div className="bar"><span style={{background:mint,width:clamp((value??0)/target)*100+'%'}}/></div></div>}
        <Chart bars={!showCustom} key={current.key+n} dates={range(date,n)} lines={[{label:current.label,color:mint,values:data.values,format:v=>format(v,current)}]}/>
      </div>
    </div>}
    <small>Valitse rivi nähdäksesi sen kehityksen. Nolla lasketaan keskiarvoon, tyhjä jää pois. {!showCustom&&group.id==='gym'?'Mukana ovat vain alaosioon merkityt sarjat.':''}</small>
  </section>
}
