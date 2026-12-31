import {useRef,useState} from 'react'
import {ChevronDown,LockKeyhole,LockKeyholeOpen} from 'lucide-react'
import {type Data,type Tree,type Node,type Result,allocation,amountText,assignWeights,toggleLock,goalValue,periodDays,round,share} from './tree.ts'
import {TimeInput} from './time-unit.tsx'
import {num,localKey,minuteFactor,timeUnitFor} from './model.ts'
import {redistribute,level} from './distribution.ts'
import {ScoreCurve} from './draw.tsx'
import {WindowCurve} from './window-curve.tsx'
import {maximumGoal} from './goal-table.ts'
import {makeReader} from './meters.ts'
import {validMix} from './windows.ts'

type GoalEdit={store:Data,n:Node,date:string,change:(node:Node)=>void}
const palette=['#66ddc0','#ffab79','#a6bafa','#f2ca78','#c5a5fd','#f49db4','#afe68b','#87d5ef']
function NumberEdit({value,min,max,step='any',label,change,disabled=false}:{value:number,min:number,max:number,step?:number|string,label:string,change:(value:number)=>void,disabled?:boolean}){
  const [draft,set]=useState<string>()
  const parsed=Number(draft)
  const invalid=draft!=null&&(!draft.trim()||!Number.isFinite(parsed)||parsed<min||parsed>max||step===1&&!Number.isInteger(parsed))
  return <input type="number" inputMode={step===1?'numeric':'decimal'} value={draft??String(value)} aria-label={label}
    aria-invalid={invalid} min={min} max={max} step={step} disabled={disabled}
    onFocus={e=>e.currentTarget.select()}
    onChange={e=>{
      const v=e.currentTarget.valueAsNumber
      set(e.currentTarget.value)
      if(Number.isFinite(v)&&v>=min&&v<=max&&(step!==1||Number.isInteger(v)))change(v)
    }} onBlur={()=>set(undefined)}
    onKeyDown={e=>{if(e.key==='Enter'||e.key==='Escape')e.currentTarget.blur()}}/>
}
export function WeightRows({t,n,save}:{t:Tree,n:Node,save:(t:Tree)=>void}){
  const rows=allocation(t,n.id)
  const [shown,open]=useState(true)
  const seeded=useRef<number[]|undefined>(undefined)
  const fixed=rows.map(({node})=>!!node.locked)
  const ticks=rows.map(r=>r.ticks)
  const movable=fixed.filter(v=>!v).length
  if(!rows.length)return null
  const room=ticks.reduce((v,w,i)=>fixed[i]?v:v+w,0)
  function edit(i:number,v:number){
    const changed=redistribute(seeded.current??ticks,fixed,i,v)
    save(assignWeights(t,n.id,changed))
  }
  return <div className="shares">
    <div className="share-top">
      <button aria-expanded={shown} aria-label={'Painot · '+n.label} onClick={()=>open(!shown)}><ChevronDown size={16}/>Painot <strong>100 %</strong></button>
      {shown&&rows.length>1&&<button className="textbtn" disabled={movable<2} onClick={()=>save(assignWeights(t,n.id,level(ticks,fixed)))}>Jaa tasan</button>}
    </div>
    <div className="segments" aria-hidden="true">{rows.map((r,i)=><i key={r.node.id} style={{width:r.ticks/10+'%',background:palette[i%palette.length]}}/>)}</div>
    {shown&&<div className="share-grid">{rows.map(({node,ticks:w},i)=>{
      const tone=palette[i%palette.length],pct=w/10
      const disabled=fixed[i]||movable<2
      return <div key={node.id} className="share-row" style={{'--tone':tone} as React.CSSProperties}>
        <span><i/>{node.label}</span>
        <input type="range" min={0} max={100} step={0.1} value={pct} disabled={disabled}
          style={{background:'linear-gradient(90deg, '+tone+' '+pct+'%, #354d58 '+pct+'%)'}}
          aria-label={'Osuus · '+node.label} aria-valuetext={num(pct)+' %'}
          onPointerDown={()=>{seeded.current=ticks}} onPointerUp={()=>{seeded.current=undefined}} onPointerCancel={()=>{seeded.current=undefined}} onBlur={()=>{seeded.current=undefined}}
          onChange={e=>edit(i,Math.min(e.target.valueAsNumber,room/10))}/>
        <label><NumberEdit label={'Paino · '+node.label} min={0} max={fixed[i]?100:room/10} step={.1} value={pct} disabled={disabled} change={v=>edit(i,v)}/>%</label>
        {(rows.length>1||fixed[i])&&<button className="share-lock" aria-label={(fixed[i]?'Vapauta ':'Lukitse ')+node.label} aria-pressed={fixed[i]}
          disabled={!fixed[i]&&movable<=1}
          onClick={()=>save(toggleLock(t,n.id,node))}>
          {fixed[i]?<LockKeyhole size={15}/>:<LockKeyholeOpen size={15}/>}
        </button>}
      </div>
    })}</div>}
    {shown&&rows.length>1&&<small>{movable<2?'Vapauta lukitus, jotta kaksi osuutta voi muuttua.':fixed.some(Boolean)?'Lukitut osuudet pysyvät paikoillaan.':'Muut osuudet tasaantuvat automaattisesti. Lukitse haluamasi osuudet.'}</small>}
  </div>
}

export {maximumGoal,quickGoal} from './goal-table.ts'
export function GoalFields({store,date,n,change}:GoalEdit){
  const rate=n.kind==='button'&&(n.method==='mean'||n.method==='blend')
  const time=timeUnitFor(n)
  const unit=n.field?.unit??(rate?'%':'pv')
  const [mix,expand]=useState(true)
  const [temp,set]=useState<number[]>()
  function update(p:Partial<Node>){
    const next={...n,...p,changed:localKey()}
    const max=maximumGoal(next)
    if(max>0&&next.goal&&next.goal<=max)change(next)
  }
  const max=maximumGoal(n)
  const whole=n.kind==='button'||n.field?.key==='sleep'||n.kind==='amount'&&n.method==='sum'
  function method(m:Node['method']){
    const next={...n,method:m,period:n.period??7}
    const changedRate=n.kind==='button'&&rate!==(m==='mean'||m==='blend')
    const goal=changedRate?(rate?1:80):n.goal!
    update({...next,goal:Math.min(goal,maximumGoal(next))})
    expand(m==='blend')
  }
  const minDays=n.method==='sum'||!n.method?Math.max(1,Math.ceil(n.goal!/(maximumGoal({...n,period:1})||1))):1
  return <>
    <div className="goal-parameters">
      <div className="edit-amount">
        {n.kind!=='button'&&<button aria-label={'Raja · '+n.label} title={n.upper?'Enintään':'Vähintään'} onClick={()=>update({upper:!n.upper,precise:false,ceiling:undefined})}>{n.upper?'≤':'≥'}</button>}
        {time?<TimeInput aria-label={'Tavoite · '+n.label} min={1/minuteFactor(time)} max={max} field={time} value={n.goal!} change={goal=>update({goal})}/>:
        <><NumberEdit label={'Tavoite · '+n.label} min={whole?1:.000001} max={max} step={whole?1:'any'} value={n.goal!} change={goal=>update({goal})}/>
        <span>{unit}</span></>}
      </div>
      <select aria-label={'Laskutapa · '+n.label} value={n.method??'sum'} onChange={e=>method(e.target.value as Node['method'])}>
        <option value="sum">Summa</option><option value="mean">Keskiarvo</option><option value="blend">Painotettu</option><option value="today">Päivä</option>
      </select>
      {n.method==='blend'?<button className="period-mix" aria-expanded={mix} onClick={()=>expand(!mix)}>Jaksot <ChevronDown size={14}/></button>:
        <label className="edit-period"><NumberEdit label={'Jakso · '+n.label} min={minDays} max={365} step={1} value={periodDays(n)}
          change={period=>update({period,method:n.method==='today'&&period>1?n.kind==='button'?'sum':'mean':n.method})}/>pv</label>}
    </div>
    <small className="bad-goal">Tarkista tavoite ja jakso. Arvo säilyy ennallaan, kunnes se on kelvollinen.</small>
    {n.method==='blend'&&mix&&<>
      <WindowCurve date={date} read={n.calc?((r)=>key=>r.sample('value:'+n.id,key))(makeReader(store)):key=>goalValue(n,store.days[key])} mix={temp??n.mix}
        format={v=>amountText(n,v)} change={value=>{if(validMix(value)){set(undefined);update({mix:value})}else set(value)}}/>
      {temp&&<small role="alert">Anna ainakin yhdelle jaksolle paino. Edellinen painotus on yhä käytössä.</small>}
    </>}
  </>
}
export function GoalCurve({store,n,result,change,chips}:{store:Data,n:Node,result:Result,change:(n:Node)=>void,chips?:boolean}){
  const percent=n.upper||n.ceiling||n.precise
  const group=n.kind==='group'&&!n.goal
  const top=percent||group?100:n.goal??100
  const weight=n.independent?100:share(store.tree,n)
  const text=(v:number)=>percent?round(v)+' %':group?round(v)+' p':amountText(n,v)
  return <ScoreCurve key={n.id} name={n.label} curve={n.curve} curveX={n.curveX} weight={weight} chips={chips}
    ratio={result.value!=null?result.ratio:undefined} text={f=>text(top*f)} axis={f=>round(top*f)}
    change={shape=>change({...n,...shape,changed:localKey()})}/>
}
