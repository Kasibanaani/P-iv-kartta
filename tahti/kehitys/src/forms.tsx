import {useSlide} from './use-slide.ts'
import {ScrubInput,useScrub} from './use-scrub.tsx'
import {useState} from 'react'
import {Check,ChevronRight,CopyPlus,Plus,Trash2,X} from 'lucide-react'
import {type Area,type Diary,type Entry,type Exercise,type Field,type Preferences,areas,clamp,dateLabel,fields,rest,sports,titles,totalWeight,num} from './model.ts'
import {Badge,colors} from './ui.tsx'

export function PickArea({day,choose}:{day:Diary[string],choose:(a:Area)=>void}){
  return <div className="list">{areas.map(a=>
    <button className="listrow" key={a} onClick={()=>choose(a)}><Badge area={a}/>{titles[a]}
      <span className="push">{day[a]?'Muokkaa':'Kirjaa'}</span><ChevronRight size={17}/></button>)}</div>
}
function NumberBox({field,value,set,required=false}:{field:Field,value?:number,set:(v:number|undefined)=>void,required?:boolean}) {
  const {min=0,max,unit,label,step=1,key}=field
  const change=(e:React.ChangeEvent<HTMLInputElement>)=>set(isNaN(e.target.valueAsNumber)?undefined:e.target.valueAsNumber)
  if(key==='sleep') {
    const h=Math.floor((value??0)/60),m=(value??0)%60
    return <div className="inputs">
      <span className="num"><ScrubInput aria-label="Tunnit" type="number" placeholder="0" inputMode="numeric" min={0} max={m===0?24:23}
        bounds={{min:0,max:m===0?24:23,step:1}} apply={v=>set(v*60+m)} value={value==null?'':h} onChange={e=>set(+e.target.value*60+m)}/>h</span>
      <span className="num"><ScrubInput aria-label="Minuutit" type="number" placeholder="0" inputMode="numeric" min={0} max={h===24?0:59}
        bounds={{min:0,max:h===24?0:59,step:1}} apply={v=>set(h*60+v)} value={value==null?'':m} onChange={e=>set(h*60+ +e.target.value)}/>min</span>
    </div>
  }
  return <span className="num"><ScrubInput aria-label={label} type="number" placeholder="–" required={required} min={min} max={max} step={step}
    bounds={{min,max,step}} apply={set} value={value??''}
    inputMode={step<1?'decimal':'numeric'} onChange={change}/>{unit}</span>
}
function Slider({f,value,set}:{f:Field,value?:number,set:(n:number|undefined)=>void}){
  const low=f.min??0
  const {visible,ratio,sliding,handlers}=useSlide({min:low,max:f.max,step:f.step??1,value,save:set})
  const {preview,grip}=useScrub({min:low,max:f.max,step:f.step??1,value,save:set})
  return <div className="slider">
    <div className="line"><span id={'label-'+f.key}>{f.label}</span>
      {visible!=null?<button type="button" className="textbtn" {...grip} onClick={()=>set(undefined)} title="Poista arvo">{preview??visible} {f.unit} <X size={14}/></button>:
        <span {...grip}>{preview!=null?preview+' '+f.unit:'Ei valittu'}</span>}</div>
    <div className={'fine-slide'+(sliding?' sliding':'')} tabIndex={0} role="slider" aria-labelledby={'label-'+f.key}
      aria-valuemin={low} aria-valuemax={f.max} aria-valuenow={visible??low} aria-valuetext={visible==null?'Ei valittu':String(visible)}
      style={{'--filled':100*ratio+'%',opacity:visible==null?.55:1} as React.CSSProperties} {...handlers}><i/></div>
    <div className="line"><small>{f.ends?.[0]}</small><small>{f.ends?.[1]}</small></div>
  </div>
}
const movements=['Penkkipunnerrus','Jalkakyykky','Maastaveto','Kulmasoutu','Pystypunnerrus','Leuanveto','Jalkaprässi']
function Lifts({exercises,set,prev}:{exercises:Exercise[],set:(list:Exercise[])=>void,prev?:Exercise[]}) {
  const modify=(index:number,patch:Partial<Exercise>)=>set(exercises.map((v,i)=>i===index?{...v,...patch}:v))
  const add=()=>set([...exercises,{name:'',sets:3,reps:8,kg:0,rir:2}])
  return <section className="lifts">
    <div className="line"><h3>Saliliikkeet</h3><span>{num(totalWeight(exercises))} kg</span></div>
    <p className="sub">Kirjaa samalla painolla tehdyt sarjat yhdelle riville. RIR kertoo, montako toistoa olisi vielä onnistunut viimeisessä sarjassa.</p>
    {prev&&exercises.length===0&&<button className="textbtn" type="button" onClick={()=>set(prev)}><CopyPlus size={16}/> Kopioi edellinen salitreeni</button>}
    <datalist id="moves">{movements.map(m=><option key={m}>{m}</option>)}</datalist>
    {exercises.map((e,i)=><div className="exercise" key={i}>
      <div className="line"><input type="text" aria-label="Liike" placeholder="Liikkeen nimi" list="moves" required pattern=".*\S.*" maxLength={70} value={e.name} onChange={ev=>modify(i,{name:ev.target.value})}/>
        <button aria-label="Poista liike" type="button" className="plain" onClick={()=>set(exercises.filter((_,idx)=>idx!==i))}><X size={19}/></button></div>
      <div className="exercise-numbers">{(['sets','reps','kg','rir'] as const).map((field,j)=>
        <label key={field}>{['Sarjat','Toistot','Paino (kg)','RIR'][j]}<ScrubInput type="number" required inputMode={j===2?'decimal':'numeric'} step={j===2?.01:1} min={j<2?1:0} max={[100,500,2000,10][j]}
          bounds={{min:j<2?1:0,max:[100,500,2000,10][j],step:j===2?.01:1}} apply={v=>modify(i,{[field]:v})}
          value={isNaN(e[field])?'':e[field]} onChange={ev=>modify(i,{[field]:ev.target.valueAsNumber})}/></label>)}</div>
    </div>)}
    <button className="secondary full" type="button" onClick={add}><Plus size={18}/> Lisää liike</button>
  </section>
}
export function EntryForm({area,date,days,save}:{area:Area,date:string,days:Diary,save:(entry?:Entry)=>void}){
  const entry=days[date]?.[area]
  const [values,setValues]=useState({...entry?.values})
  const [type,setType]=useState(entry?.type??'Sali')
  const [exercises,setExercises]=useState(entry?.exercises??[])
  const [note,setNote]=useState(entry?.note??'')
  const [remove,setRemove]=useState(false)
  const [error,setError]=useState('')
  const resting=area==='sport'&&type===rest
  const last=Object.keys(days).filter(k=>k<date&&days[k].sport?.exercises?.length).sort().at(-1)
  const update=(k:string,v:number|undefined)=>{
    const next={...values}
    if(v==null)delete next[k]
    else next[k]=v
    setValues(next); setError('')
  }
  function submit(e:React.FormEvent){
    e.preventDefault()
    const result:Entry={values:{...values},note:note.trim()}
    if(area==='sport'){
      result.type=type
      if(resting){result.values.min=0;result.values.rpe=0}
      if(type==='Sali')result.exercises=exercises.map(ex=>({...ex,name:ex.name.trim()}))
    }
    if(!Object.keys(result.values).length&&!result.note&&!result.exercises?.length){
      setError('Kirjaa vähintään yksi tieto tai muistiinpano.');return
    }
    if(area==='work'&&values.hours!=null&&values.focus>values.hours*60){setError('Keskittynyt työ ei voi ylittää työaikaa.');return}
    save(result)
  }
  return <form onSubmit={submit} style={{'--accent':colors[area]} as React.CSSProperties}>
    <p className="sub date-note">{dateLabel(date,{weekday:'long',day:'numeric',month:'long'})} · {area==='sleep'?'Edeltävä yö':'Päivän tiedot'}</p>
    {area==='sport'&&<div className="chips">{sports.map(s=><button type="button" key={s} onClick={()=>setType(s)} aria-pressed={s===type}>{s}</button>)}</div>}
    {resting&&<p className="sub">Suunniteltu lepopäivä täyttää liikuntatavoitteen. Lepo on osa harjoittelua.</p>}
    {fields[area].map(f=>{
      if(resting&&f.key!=='steps')return null
      const set=(v?:number)=>update(f.key,v)
      return f.slider?<Slider key={f.key} f={f} value={values[f.key]} set={set}/>:
        <div className="line field" key={f.key}><span>{f.label}</span><NumberBox field={f} value={values[f.key]} set={set}/></div>
    })}
    {area==='sport'&&type==='Sali'&&<Lifts exercises={exercises} set={setExercises} prev={last?days[last].sport?.exercises:undefined}/>}
    <label className="note">Muistiinpano<textarea rows={2} placeholder="Mikä jäi mieleen?" value={note} maxLength={1500} onChange={e=>setNote(e.target.value)}/></label>
    {error&&<p role="alert">{error}</p>}
    <div className="actions">{entry&&<button type="button" className="secondary" aria-label="Poista merkintä" onClick={()=>setRemove(true)}><Trash2 size={18}/></button>}
      <button className="primary full"><Check size={18}/> Tallenna</button></div>
    {remove&&<div className="confirm"><p>Poistetaanko tämän kortin kirjaus valitulta päivältä?</p>
      <div className="actions"><button type="button" onClick={()=>setRemove(false)} className="secondary">Peruuta</button><button type="button" className="danger" onClick={()=>save()}>Poista</button></div></div>}
  </form>
}

export function PreferencesForm({initial,save,total}:{total:number,initial:Preferences,save:(p:Preferences)=>void}){
  const [p,setP]=useState(initial)
  const [error,setError]=useState('')
  const update=(patch:Partial<Preferences>)=>{setP({...p,...patch});setError('')}
  return <form onSubmit={e=>{
    e.preventDefault()
    save({...p,pace:clamp(p.pace,1,Math.max(total,1)),companion:p.companion.trim()||'Aava'})
  }}>
    <p className="sub">Päivän tavoitteisiin valitut kortit kerryttävät haastepisteitä. Muuta valintaa Seurattavat-näkymässä.</p>
    <div className="line challenge-settings"><h3>Viikkohaaste</h3>
      <label className="switch"><input type="checkbox" aria-label="Viikkohaaste" checked={p.story} onChange={()=>update({story:!p.story})}/><span/></label></div>
    {p.story&&<>
      <label className="field line">Hahmon nimi<input value={p.companion} type="text" onChange={e=>update({companion:e.target.value})} maxLength={16}/></label>
      <label className="field line">Hahmon tavoitteita päivässä<select value={p.pace} onChange={e=>update({pace:+e.target.value})}>
        {Array.from({length:Math.max(total,1)},(_,i)=>i).map((k,i)=><option key={k} value={i+1}>{i+1}</option>)}</select></label>
    </>}
    {error&&<p role="alert">{error}</p>}
    <div className="actions"><button className="primary full">Tallenna haaste</button></div>
  </form>
}
