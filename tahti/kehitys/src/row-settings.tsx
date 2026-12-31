import {TimeUnitChoice,TimeBounds,TimeInput} from './time-unit.tsx'
import {minuteFactor} from './model.ts'
import {useRef,useState} from 'react'
import {ArrowDown,ArrowUp,ChevronRight,Plus,Trash2} from 'lucide-react'
import {type Data,type Node,reorder} from './tree.ts'
import {type RowField,type RowSpec,type RowTemplate,blankField,defaultRows,rowTemplates,lineKey,fieldInUse,entryMethods,fieldSummaries} from './rows.ts'

export function RowSettings({s,n,patch,reset,existing}:{s:Data,n:Node,patch:(p:Partial<Node>)=>void,reset:()=>void,existing:boolean}){
  const spec=n.rowSpec!,fields=spec.fields
  const set=(p:Partial<RowSpec>)=>patch({rowSpec:{...spec,...p}})
  const add=()=>set({fields:[...fields,{...blankField,id:lineKey()}]})
  const templates=Object.keys(rowTemplates) as RowTemplate[]
  // Keep the user's customisations when exploring the other template during creation.
  const [current,select]=useState<RowTemplate>(()=>spec.name===rowTemplates.gym.name?'gym':'general')
  const drafts=useRef<Partial<Record<RowTemplate,{spec:RowSpec,unit:string}>>>({})
  const canChoose=!existing&&!fields.some(f=>fieldInUse(s,n,f))&&!Object.values(s.days).some(d=>d.rows?.[n.id]?.length)
  return <div className="row-settings">
    {canChoose&&<div className="chips row-templates" role="group" aria-label="Rivikirjauksen pohja">
      <small>Pohja</small>
      {templates.map(k=><button type="button" key={k} aria-pressed={current===k} onClick={()=>{
        if(current===k)return
        drafts.current[current]={spec,unit:n.field!.unit}
        const draft=drafts.current[k]
        reset();select(k)
        patch({rowSpec:draft?.spec??defaultRows(k),field:{...n.field!,unit:draft?.unit??rowTemplates[k].unit}})
      }}>{rowTemplates[k].label}</button>)}
    </div>}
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
    {fields.length>2&&<small>Rivillä näkyvät kaksi ensimmäistä tietoa ja kaikki pakolliset tiedot. Muut löydät kolmesta pisteestä.</small>}
    {fields.map((f,i)=>{
      const change=(p:Partial<RowField>)=>set({fields:fields.map(o=>o===f?{...f,...p}:o)})
      const used=fieldInUse(s,n,f),factor=minuteFactor(f)
      return <details key={f.id} className="row-field" ref={el=>{if(el&&!f.label)el.open=true}}>
        <summary><ChevronRight size={16} aria-hidden="true"/>{i+1}. {f.label||'Uusi tieto'} <small>{entryMethods[f.method]}{f.unit?' · '+f.unit:''}</small></summary>
        <div className="row-settings">
          <div className="row-pair">
            <label className="edit-line">Tiedon nimi<input type="text" maxLength={36} value={f.label} onChange={e=>change({label:e.target.value})}/></label>
            {!f.time&&<label className="edit-line">Yksikkö<input type="text" maxLength={16} value={f.unit} onChange={e=>change({unit:e.target.value})}/></label>}
          </div>
          <div className="row-pair">
            <label className="edit-line">Kirjaamistapa<select value={f.method} onChange={e=>change({method:e.target.value as RowField['method']})}>
              {Object.entries(entryMethods).map(([v,label])=><option key={v} value={v}>{label}</option>)}
            </select></label>
            <label className="edit-line">Päivän arvo<select value={f.summary} onChange={e=>change({summary:e.target.value as RowField['summary']})}>
              {Object.entries(fieldSummaries).map(([v,label])=><option key={v} value={v}>{label}</option>)}
            </select></label>
          </div>
          <TimeUnitChoice field={f} change={unit=>change({...unit,...(unit.time&&!existing&&!f.unit&&f.max===100&&f.step===1&&!f.min?{max:720,step:15}:
            unit.time?{step:Math.max(1,Math.round(f.step*minuteFactor(unit)))/minuteFactor(unit)}:{})})}/>
          <div className="row-bounds">
            {(['min','max','step'] as const).map((k,j)=><label key={k} className="edit-line">{['Alaraja','Yläraja','Askel'][j]}{f.time?' (min)':''}
              {f.time?<TimeInput field={f} value={f[k]} min={k==='step'?1/factor:undefined} change={v=>change({[k]:v})}/>:
                <input type="number" inputMode="decimal" step="any" value={Number.isFinite(f[k])?f[k]:''}
                  onChange={e=>change({[k]:e.target.valueAsNumber})}/>}</label>)}
          </div>
          {f.time&&<TimeBounds field={f} min={f.min} max={f.max} step={f.step}/>}
          <label className="row-suggest"><input type="checkbox" checked={!!f.suggest} onChange={e=>change({suggest:e.target.checked})}/>Ehdota edellistä arvoa</label>
          <label className="row-suggest"><input type="checkbox" checked={!!f.fill} onChange={e=>change({fill:e.target.checked})}/>Näytä täyttöaste</label>
          {!spec.single&&<label className="row-suggest"><input type="checkbox" checked={!!f.required} onChange={e=>change({required:e.target.checked})}/>Pakollinen tieto</label>}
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
