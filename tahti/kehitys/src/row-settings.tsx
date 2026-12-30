import {ArrowDown,ArrowUp,Plus,Trash2} from 'lucide-react'
import {type Data,type Node,reorder} from './tree.ts'
import {type RowField,type RowSpec,lineKey,fieldInUse,entryMethods,fieldSummaries} from './rows.ts'

export function RowSettings({s,n,patch}:{s:Data,n:Node,patch:(p:Partial<Node>)=>void}){
  const spec=n.rowSpec!,fields=spec.fields
  const set=(p:Partial<RowSpec>)=>patch({rowSpec:{...spec,...p}})
  const add=()=>set({fields:[...fields,{id:lineKey(),label:'',unit:'',min:0,max:100,step:1,method:'number',summary:'sum'}]})
  return <div className="row-settings">
    <small>Yksi painallus lisää yhden rivin valitulle päivälle. Lukumäärä lasketaan automaattisesti.</small>
    <div className="row-pair">
      <label className="edit-line">Rivin nimi<input type="text" maxLength={24} value={spec.name} onChange={e=>set({name:e.target.value})}/></label>
      <label className="edit-line">Lukumäärä kaavassa<input type="text" maxLength={28} value={spec.countLabel} onChange={e=>set({countLabel:e.target.value})}/></label>
    </div>
    <label className="edit-line">Lukumäärän yksikkö<input type="text" maxLength={16} value={n.field!.unit} onChange={e=>patch({field:{...n.field!,unit:e.target.value}})}/></label>
    <small>Rivillä näkyy kaksi ensimmäistä tietoa. Muut löydät rivin kolmesta pisteestä.</small>
    {fields.map((f,i)=>{
      const change=(p:Partial<RowField>)=>set({fields:fields.map(o=>o===f?{...f,...p}:o)})
      const used=fieldInUse(s,n,f)
      return <details key={f.id} className="row-field" ref={el=>{if(el&&!f.label)el.open=true}}>
        <summary>{i+1}. {f.label||'Uusi tieto'} <small>{entryMethods[f.method]}{f.unit?' · '+f.unit:''}</small></summary>
        <div className="row-settings">
          <div className="row-pair">
            <label className="edit-line">Tiedon nimi<input type="text" maxLength={36} value={f.label} onChange={e=>change({label:e.target.value})}/></label>
            <label className="edit-line">Yksikkö<input type="text" maxLength={16} value={f.unit} onChange={e=>change({unit:e.target.value})}/></label>
          </div>
          <div className="row-pair">
            <label className="edit-line">Kirjaamistapa<select value={f.method} onChange={e=>change({method:e.target.value as RowField['method']})}>
              {Object.entries(entryMethods).map(([v,label])=><option key={v} value={v}>{label}</option>)}
            </select></label>
            <label className="edit-line">Päivän arvo<select value={f.summary} onChange={e=>change({summary:e.target.value as RowField['summary']})}>
              {Object.entries(fieldSummaries).map(([v,label])=><option key={v} value={v}>{label}</option>)}
            </select></label>
          </div>
          <div className="row-bounds">
            {(['min','max','step'] as const).map((k,j)=><label key={k} className="edit-line">{['Alaraja','Yläraja','Askel'][j]}
              <input type="number" inputMode="decimal" step="any" value={Number.isFinite(f[k])?f[k]:''}
                onChange={e=>change({[k]:e.target.valueAsNumber})}/></label>)}
          </div>
          <label className="row-suggest"><input type="checkbox" checked={!!f.suggest} onChange={e=>change({suggest:e.target.checked})}/>Ehdota edellistä arvoa</label>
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
