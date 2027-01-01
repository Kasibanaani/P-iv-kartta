import {UnitInput,TimeUnitChoice,TimeBounds,TimeInput} from './time-unit.tsx'
import {EntryDialog} from './entry-dialog.tsx'
import {minuteFactor,timeText,timeScale} from './model.ts'
import {useLayoutEffect,useRef,useState} from 'react'
import {ArrowLeft,ArrowRight,ArrowDown,ArrowUp,ChevronRight,Plus,Trash2} from 'lucide-react'
import {type Data,type Node,reorder} from './tree.ts'
import {type RowField,type RowSpec,type RowTemplate,blankField,defaultRows,rowTemplates,lineKey,fieldInUse,specIssue,entryMethods,fieldSummaries} from './rows.ts'

export function RowSettings({s,n,patch,reset,existing,visual=false}:{visual?:boolean,s:Data,n:Node,patch:(p:Partial<Node>)=>void,reset:()=>void,existing:boolean}){
  const spec=n.rowSpec!,fields=spec.fields
  const set=(p:Partial<RowSpec>)=>patch({rowSpec:{...spec,...p}})
  const add=()=>set({fields:[...fields,{...blankField,id:lineKey()}]})
  const templates=Object.keys(rowTemplates) as RowTemplate[]
  // Keep the user's customisations when exploring the other template during creation.
  const [current,select]=useState<RowTemplate>(()=>spec.name===rowTemplates.gym.name?'gym':'general')
  const drafts=useRef<Partial<Record<RowTemplate,{spec:RowSpec,unit:string}>>>({})
  const canChoose=!existing&&!fields.some(f=>fieldInUse(s,n,f))&&!Object.values(s.days).some(d=>d.rows?.[n.id]?.length)
  const choices=canChoose&&<div className="chips row-templates" role="group" aria-label="Rivikirjauksen pohja">
      <small>Pohja</small>
      {templates.map(k=><button type="button" key={k} aria-pressed={current===k} onClick={()=>{
        if(current===k)return
        drafts.current[current]={spec,unit:n.field!.unit}
        const draft=drafts.current[k]
        reset();select(k)
        patch({rowSpec:draft?.spec??defaultRows(k),field:{...n.field!,unit:draft?.unit??rowTemplates[k].unit}})
      }}>{rowTemplates[k].label}</button>)}
    </div>
  const options=<>
    <label className="edit-line">Kirjauksia päivässä<select value={spec.single?'one':'many'} onChange={e=>{reset();set({single:e.target.value==='one'})}}>
      <option value="one">Yksi kirjaus</option><option value="many">Useita kirjauksia</option>
    </select></label>
    <small>{spec.single?'Arvot tallentuvat suoraan. Aiemmat usean rivin päivät säilyvät listana.':'Täytä luvut ja tallenna rivi plussasta. Väkäsestä näet aiemmat rivit.'} Säädä lukua vetämällä tai napauta sitä.</small>
    {!spec.single&&<label className="row-suggest"><input type="checkbox" checked={!!n.showTime} onChange={e=>patch({showTime:e.target.checked})}/>Lisää ja näytä kellonaika</label>}
    <div className="row-pair">
      <label className="edit-line">Rivin nimi<input type="text" maxLength={24} value={spec.name} onChange={e=>set({name:e.target.value})}/></label>
      <label className="edit-line">Lukumäärä kaavassa<input type="text" maxLength={28} value={spec.countLabel} onChange={e=>set({countLabel:e.target.value})}/></label>
    </div>
    <label className="edit-line">Lukumäärän yksikkö<input type="text" maxLength={16} value={n.field!.unit} onChange={e=>patch({field:{...n.field!,unit:e.target.value}})}/></label>
  </>
  if(visual)return <RowBuilder {...{s,n,existing,patch,options}} templates={choices}/>
  return <div className="row-settings">
    {choices}{options}
    {fields.length>2&&<small>Rivillä näkyvät kaksi ensimmäistä tietoa ja kaikki pakolliset tiedot. Muut löydät kolmesta pisteestä.</small>}
    {fields.map((f,i)=>{
      const change=(p:Partial<RowField>)=>set({fields:fields.map(o=>o===f?{...f,...p}:o)})
      const used=fieldInUse(s,n,f)
      return <details key={f.id} className="row-field" ref={el=>{if(el&&!f.label)el.open=true}}>
        <summary><ChevronRight size={16} aria-hidden="true"/>{i+1}. {f.label||'Uusi tieto'} <small>{entryMethods[f.method]}{f.unit?' · '+f.unit:''}</small></summary>
        <div className="row-settings">
          <FieldOptions {...{f,change,spec,existing,used}}/>
          <div className="line">
            <button type="button" className="plain" aria-label="Siirrä ylemmäs" disabled={!i} onClick={()=>set({fields:reorder(fields,i,-1)})}><ArrowUp size={17}/></button>
            <button type="button" className="plain" aria-label="Siirrä alemmas" disabled={i===fields.length-1} onClick={()=>set({fields:reorder(fields,i,1)})}><ArrowDown size={17}/></button>
            <button type="button" className="textbtn" disabled={fields.length===1||used} onClick={()=>set({fields:fields.filter(o=>o!==f)})}><Trash2 size={15}/>Poista tieto</button>
          </div>
          {used&&<small>Kirjauksessa tai laskussa käytetty tieto säilytetään.</small>}
        </div>
      </details>
    })}
    <button className="textbtn" type="button" onClick={add}><Plus size={16}/> Lisää tieto</button>
  </div>
}

function FieldOptions({f,spec,existing,change,compact,used}:{f:RowField,used:boolean,spec:RowSpec,existing:boolean,change:(p:Partial<RowField>)=>void,compact?:boolean}){
  const [original]=useState(f)
  const locked=used?timeScale(original):undefined
  const factor=minuteFactor(f)
  const method=<>
    <div className="row-pair">
      <label className="edit-line">Kirjaamistapa<select value={f.method} onChange={e=>change({method:e.target.value as RowField['method']})}>
        {Object.entries(entryMethods).map(([v,label])=><option key={v} value={v}>{label}</option>)}
      </select></label>
      <label className="edit-line">Päivän arvo<select value={f.summary} onChange={e=>change({summary:e.target.value as RowField['summary']})}>
        {Object.entries(fieldSummaries).map(([v,label])=><option key={v} value={v}>{label}</option>)}
      </select></label>
    </div>
    <label className="row-suggest"><input type="checkbox" checked={!!f.suggest} onChange={e=>change({suggest:e.target.checked})}/>Ehdota edellistä arvoa</label>
    <label className="row-suggest"><input type="checkbox" checked={!!f.fill} onChange={e=>change({fill:e.target.checked})}/>Näytä täyttöaste</label>
    {!spec.single&&<label className="row-suggest"><input type="checkbox" checked={!!f.required} onChange={e=>change({required:e.target.checked})}/>Pakollinen tieto</label>}
  </>
  return <>
    <div className="row-pair">
      <label className="edit-line">Tiedon nimi<input type="text" maxLength={36} value={f.label} onChange={e=>change({label:e.target.value})}/></label>
      <UnitInput field={f} locked={locked} change={unit=>change({unit})}/>
    </div>
    <TimeUnitChoice field={f} locked={locked} change={unit=>change({...unit,...(unit.time&&!existing&&!f.unit&&f.max===100&&f.step===1&&!f.min?{max:720,step:15}:
      unit.time&&!locked?{step:Math.max(1,Math.round(f.step*minuteFactor(unit)))/minuteFactor(unit)}:{})})}/>
    <div className="row-bounds">
      {(['min','max','step'] as const).map((k,j)=><label key={k} className="edit-line">{['Alaraja','Yläraja','Askel'][j]}{f.time?' (min)':''}
        {f.time?<TimeInput field={f} value={f[k]} min={k==='step'?1/factor:undefined} change={v=>change({[k]:v})}/>:
          <input type="number" inputMode="decimal" step="any" value={Number.isFinite(f[k])?f[k]:''}
            onChange={e=>change({[k]:e.target.valueAsNumber})}/>}</label>)}
    </div>
    {f.time&&<TimeBounds field={f} min={f.min} max={f.max} step={f.step}/>}
    {compact?<details className="entry-fold"><summary>Lisävalinnat <small>{entryMethods[f.method]} · {fieldSummaries[f.summary]}</small></summary>
      <div className="row-settings">{method}</div>
    </details>:method}
  </>
}

function RowBuilder({s,n,existing,patch,options,templates}:{
  s:Data,n:Node,existing:boolean,patch:(p:Partial<Node>)=>void,options:React.ReactNode,templates:React.ReactNode
}){
  const spec=n.rowSpec!,fields=spec.fields
  const [selected,open]=useState<RowField>()
  useLayoutEffect(()=>open(undefined),[n])
  return <div className="row-settings row-builder">
    <div className="row-builder-head"><strong>Kirjauksen kentät</strong>{templates}</div>
    <div className="row-layout" role="group" aria-label="Muokkaa kirjauksen kenttiä">
      {fields.map((f,i)=>{
        const value=(v:number)=>!Number.isFinite(v)?'–':f.time?timeText(v,f):String(v).replace('.',',')
        const range=value(f.min)+'–'+value(f.max)
        return <button type="button" key={f.id} className="row-slot" aria-haspopup="dialog"
          aria-label={'Muokkaa kenttää · '+(f.label||i+1)} title={'Muokkaa · '+f.label+' · '+range} onClick={()=>open(f)}>
          <b>{f.label||'Nimeä kenttä'}{f.required&&!spec.single&&' *'}</b>
          <small>{range}{!f.time&&f.unit?' '+f.unit:''}</small>
        </button>
      })}
      <button type="button" className="row-slot-add" aria-label="Lisää kenttä" aria-haspopup="dialog"
        onClick={()=>open({...blankField,id:lineKey()})}><Plus size={20}/>Kenttä</button>
    </div>
    <small>Muokkaa valitsemalla kenttä.{fields.length>2?' Kirjatessa kaksi ensimmäistä ja pakolliset kentät näkyvät heti. Muut löydät painikkeesta …':''}</small>
    <details className="entry-fold"><summary>Rivin asetukset <small>{spec.single?'Yksi kirjaus':'Useita kirjauksia'} · {spec.countLabel}</small></summary>
      <div className="row-settings">{options}</div>
    </details>
    {selected&&<FieldDialog {...{s,n,existing,patch}} initial={selected} close={()=>open(undefined)}/>}
  </div>
}

function FieldDialog({s,n,existing,patch,initial,close}:{
  s:Data,n:Node,existing:boolean,patch:(p:Partial<Node>)=>void,initial:RowField,close:()=>void
}){
  const spec=n.rowSpec!,fields=spec.fields,index=fields.findIndex(f=>f.id===initial.id)
  const adding=index<0,used=!adding&&fieldInUse(s,n,initial)
  const [f,update]=useState(initial)
  const [place,move]=useState(adding?fields.length:index)
  const [removing,ask]=useState(false)
  const change=(p:Partial<RowField>)=>{ask(false);update(prev=>({...prev,...p}))}
  const other=fields.filter(o=>o.id!==f.id)
  const key=(name:string)=>name.trim().toLocaleUpperCase('fi')
  const error=!key(f.label)?'Anna kentälle nimi.':
    other.some(o=>key(o.label)===key(f.label))?'Tämänniminen kenttä on jo rivillä.':
    specIssue({...n,rowSpec:{...spec,fields:[f]}})
  const save=(next:RowField[])=>patch({rowSpec:{...spec,fields:next}})
  return <EntryDialog title={adding?'Lisää kenttä':'Muokkaa kenttää'} close={close} error={error}
    apply={()=>{if(adding||initial!==f||index!==place)save([...other.slice(0,place),{...f,label:f.label.trim(),unit:f.unit.trim()},...other.slice(place)])}}
    tools={!adding&&fields.length>1&&<button type="button" className="entry-delete" title={removing?'Vahvista kentän poisto':'Poista kenttä'} aria-label={removing?'Vahvista kentän poisto':'Poista kenttä'}
      disabled={used} onClick={()=>{if(!removing){ask(true);return}save(other);close()}}>
      {removing?'Poista?':<Trash2 size={18}/>}</button>}>
    <div className="row-settings">
      <FieldOptions {...{f,change,spec,used}} existing={existing&&!adding} compact/>
      {other.length>0&&<div className="field-place">
        <span>Paikka rivillä</span>
        <button type="button" className="plain" aria-label="Siirrä vasemmalle" disabled={!place} onClick={()=>{ask(false);move(place-1)}}><ArrowLeft size={17}/></button>
        <b>{place+1} / {other.length+1}</b>
        <button type="button" className="plain" aria-label="Siirrä oikealle" disabled={place===other.length} onClick={()=>{ask(false);move(place+1)}}><ArrowRight size={17}/></button>
      </div>}
      {used&&<small>Kirjauksessa tai laskussa käytettyä kenttää ei voi poistaa.</small>}
    </div>
  </EntryDialog>
}
