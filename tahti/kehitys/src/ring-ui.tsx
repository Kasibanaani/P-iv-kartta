import {DisplayChoice} from './display-choice.tsx'
import {useState} from 'react'
import {Activity,ArrowDown,ArrowUp,ChartSpline,Check,ChevronDown,CornerDownLeft,EyeOff,Plus} from 'lucide-react'
import {type Data,type Tree,reorder,type Node,scoreEnabled} from './tree.ts'
import {type TrackingCard,windows,validMix} from './windows.ts'
import {descriptor,makeReader,sources,slotColor,slotIcons,meterText} from './meters.ts'
import {SymbolPicker,symbolByName} from './symbols.tsx'
import {Gauge} from './ui.tsx'
import {num,clamp} from './model.ts'
import {details} from './tracking.tsx'
import {originalRings,isOriginal,ringIds,ringRows,toggleRing,fromGoal,track} from './rings.ts'
import {WindowCurve} from './window-curve.tsx'

const tones=['#63dcc0','#ff986a','#9abfff','#ffd07f','#c3a0f4','#a6df98']
function ring(store:Data,date:string,id:string,read:ReturnType<typeof makeReader>){
  if(isOriginal(id)){
    const {meter:m,value,gauge}=read(id,date)
    const Icon=symbolByName(m.icon??slotIcons[id])??Activity
    return {label:m.label,icon:<Icon size={22}/>,symbol:m.icon,value,gauge,number:m.format==='points'?Math.round(value??0):value,
      minutes:m.format==='minutes',unit:m.format==='points'?'/ 100':m.unit,text:meterText(m,value),color:slotColor[id]}
  }
  const card=store.tree.tracking!.find(c=>c.id===id)!
  const view=details(store,card,read)
  const value=view.at(date).value
  const gauge=value==null?undefined:100*clamp((value-view.low)/(view.high-view.low))
  return {label:view.label,icon:view.icon,symbol:card.icon,value,gauge,number:value==null?undefined:view.points?Math.round(value):Math.round(value*100)/100,
    minutes:view.minutes,unit:view.points?'/ 100':view.unit,text:view.format(value),color:undefined}
}
type StripProps={store:Data,date:string,ids:string[],read:ReturnType<typeof makeReader>,open:(id:string)=>void}
export function RingStrip({store,date,ids,read,open}:StripProps){
  const order=ringIds(store.tree)
  return <div className="metrics ring-strip">
    {ids.map(id=>{
      const r=ring(store,date,id,read)
      const mins=Math.round(r.value??0)
      const tone=r.color??tones[order.indexOf(id)%tones.length]
      return <button key={id} aria-label={r.label+' · '+r.text} onClick={()=>open(id)}>
        <Gauge value={r.gauge} color={tone}>{r.icon}</Gauge>
        <span><b>{r.value==null?'–':r.minutes?mins<0?r.text:<>{Math.floor(mins/60)}<em> h </em>{mins%60}<em> min</em></>:num(r.number!)}
          {!r.minutes&&r.unit&&<> <small>{r.unit}</small></>}</b>
        <span>{r.label}</span></span>
      </button>
    })}
  </div>
}
type EditProps={store:Data,date:string,save:(t:Tree)=>void}
export function RingsEditor({store:s,date,save}:EditProps){
  const t=s.tree,rows=ringRows(t),ids=ringIds(t),read=makeReader(s)
  const [picked,pick]=useState<string>()
  const [source,select]=useState('')
  const options=sources(s).filter(o=>o.group!=='Arkisto')
  const groups=[...new Set(options.map(o=>o.group))]
  const remaining=t.tracking?.filter(c=>!ids.includes(c.id))??[]
  const breaks=t.ringBreaks??[]
  function add(){
    if(!source)return
    if(source.startsWith('existing:')){
      const id=source.slice(9)
      save(toggleRing(t,id,true));pick(id)
    }else{
      const id='ring-'+Date.now().toString(36)
      save(track(t,{id,source,label:'',method:'mean',period:1},true));pick(id)
    }
    select('')
  }
  function updateIcon(id:string,icon?:string){
    if(isOriginal(id))save({...t,meters:{...t.meters,[id]:{...descriptor(s,id),icon}}})
    else save({...t,tracking:t.tracking?.map(c=>c.id===id?{...c,icon}:c)})
  }
  return <div className="ring-manager">
    <div className="line"><h3>Renkaita rivillä</h3><div className="chips">{[1,2,3].map(count=><button key={count}
      aria-label={count+' rinnakkain'} aria-pressed={(t.ringColumns??3)===count} onClick={()=>save({...t,ringColumns:count})}>{count}</button>)}</div></div>
    <p className="sub">Napauta rengasta vaihtaaksesi sen symbolia. Nuolilla vaihdat järjestystä ja rivinvaihdolla aloitat uuden rivin.</p>
    {rows.length>0&&<div className="ring-sample">{rows.map(row=><RingStrip key={row[0]} store={s} date={date} ids={row} read={read} open={id=>pick(id===picked?undefined:id)}/>)}</div>}
    {ids.map((id,i)=>{
      const r=ring(s,date,id,read)
      const c=t.tracking?.find(v=>v.id===id)
      const v=c&&details(s,c,read)
      const scale=(low:number,high:number)=>{
        if(c&&Number.isFinite(low)&&Number.isFinite(high)&&low<high)save(track(t,{...c,min:low,max:high},true))
      }
      return <div key={id} className={'ring-edit'+(i&&rows.some(row=>row[0]===id)?' row-start':'')}>
        <div className="ring-item">
          <button className="ring-name" aria-expanded={picked===id} onClick={()=>pick(picked===id?undefined:id)}>
            <span style={{color:r.color??tones[i%tones.length]}}>{r.icon}</span><strong>{r.label}</strong><ChevronDown size={14}/></button>
          <button className="plain" disabled={!i} aria-pressed={breaks.includes(id)} title="Aloita uusi rivi" aria-label={'Rivinvaihto · '+r.label}
            onClick={()=>save({...t,ringBreaks:breaks.includes(id)?breaks.filter(k=>k!==id):[...breaks,id]})}><CornerDownLeft size={16}/></button>
          {[-1,1].map(d=><button key={d} className="plain" aria-label={(d<0?'Aiemmaksi · ':'Myöhemmäksi · ')+r.label}
            disabled={i+d<0||i+d>=ids.length} onClick={()=>save({...t,ringOrder:reorder(ids,i,d)})}>{d<0?<ArrowUp size={16}/>:<ArrowDown size={16}/>}</button>)}
          <button className="plain" aria-label={'Piilota rengas · '+r.label} title={c?'Näytä käyräkorttina':'Piilota rengas'} onClick={()=>save(toggleRing(t,id,false))}>
            {c?<ChartSpline size={17}/>:<EyeOff size={16}/>}</button>
        </div>
        {picked===id&&<div className="ring-settings">
          {c&&<label className="edit-line">Kortin nimi<input type="text" maxLength={45} value={c.label} placeholder={r.label} onChange={e=>save(track(t,{...c,label:e.target.value},true))}/></label>}
          <SymbolPicker initialOpen value={r.symbol} choose={icon=>updateIcon(id,icon)} preview={r.icon}/>
          {v&&<div className="line" key={id}>
            <label className="edit-line">Tyhjä rengas<input type="number" step="any" key={v.low} defaultValue={v.low}
              onBlur={e=>{scale(e.target.valueAsNumber,v.high);e.target.value=String(v.low)}}/></label>
            <label className="edit-line">Täysi rengas<input type="number" step="any" key={v.high} defaultValue={v.high}
              onBlur={e=>{scale(v.low,e.target.valueAsNumber);e.target.value=String(v.high)}}/></label></div>}
          {v&&<small>{v.option?.label} · {v.subtitle}</small>}
        </div>}
      </div>
    })}
    <div className="line add-ring">
      <select aria-label="Lisättävä rengas" value={source} onChange={e=>select(e.target.value)}>
        <option value="">Valitse arvo tai kortti</option>
        <optgroup label="Valmiit kortit">
          {originalRings.filter(k=>!ids.includes(k)).map(k=><option key={k} value={'existing:'+k}>{descriptor(s,k).label}</option>)}
          {remaining.map(c=><option key={c.id} value={'existing:'+c.id}>{details(s,c,read).label}</option>)}
        </optgroup>
        {groups.map(g=><optgroup key={g} label={g}>{options.filter(o=>o.group===g).map(o=><option key={o.source} value={o.source}>{o.label}</option>)}</optgroup>)}
      </select>
      <button className="secondary" disabled={!source} aria-label="Lisää rengas" onClick={add}><Plus size={16}/> Lisää</button>
    </div>
  </div>
}

export function QuickTracker({store:s,n,date,save,close}:EditProps&{n:Node,close:()=>void}){
  const scored=scoreEnabled(s.tree,n)
  const cards=(s.tree.tracking??[]).filter(c=>!c.id.startsWith('direct-')&&(c.source==='score:'+n.id||c.source===(n.source??n.id)))
  const [c,set]=useState<TrackingCard>(()=>cards[0]??fromGoal(n,scored,true))
  const ids=ringIds(s.tree)
  const existing=cards.some(card=>card.id===c.id)
  const [asRing,choose]=useState(!existing||ids.includes(c.id))
  const patch=(p:Partial<TrackingCard>)=>set({...c,...(p.source&&p.source!==c.source?{min:undefined,max:undefined}:{}),...p})
  const v=details(s,c)
  const valid=c.method==='blend'?validMix(c.mix):c.period>=1&&c.period<=365&&Number.isInteger(c.period)
  return <div className="inline-tracker inline-draft">
    <h3>Oma keskiarvokortti</h3>
    {!!cards.length&&<div className="chips existing-trackers">
      {cards.map(card=><button key={card.id} aria-pressed={c.id===card.id} onClick={()=>{set(card);choose(ids.includes(card.id))}}>{details(s,card).label}</button>)}
      <button aria-pressed={!existing} onClick={()=>{set(fromGoal(n,scored,true));choose(true)}}>+ Uusi</button>
    </div>}
    <label className="edit-line">Kortin nimi<input aria-label={'Keskiarvon nimi · '+n.label} type="text" value={c.label}
      maxLength={45} placeholder={v.label} onChange={e=>patch({label:e.target.value})}/></label>
    {scored&&!n.source&&<div className="chips">
      <button aria-pressed={c.source.startsWith('score:')} onClick={()=>patch({source:'score:'+n.id})}>Päivän pisteet</button>
      <button aria-pressed={c.source===n.id} onClick={()=>patch({source:n.id})}>{v.rate||n.kind==='group'||n.kind==='button'?'Kuittaukset':'Kirjattu arvo'}</button>
    </div>}
    <div className="line"><small>{v.option?.label}</small><b>{valid?v.format(v.at(date).value):"–"}</b></div>
    <SymbolPicker value={c.icon} preview={v.icon} choose={icon=>patch({icon})}/>
    <DisplayChoice ring={asRing} change={choose}/>
    <div className="chips"><button aria-pressed={c.method==='mean'} onClick={()=>patch({method:'mean'})}>Yksi jakso</button>
      <button aria-pressed={c.method==='blend'} onClick={()=>patch({method:'blend'})}>Painotettu keskiarvo</button></div>
    {c.method==='blend'?<WindowCurve date={date} read={v.read} mix={c.mix} change={mix=>patch({mix})} format={v.format}/>:<>
      <label className="edit-line">Päiviä<input type="number" min={1} max={365} value={c.period||''} onChange={e=>patch({period:e.target.valueAsNumber})}/></label>
      <div className="chips">{windows.map(w=><button key={w} aria-pressed={c.period===w} onClick={()=>patch({period:w})}>{w} pv</button>)}</div>
    </>}
    {!valid&&<p role="alert">{c.method==='blend'?'Valitse paino ainakin yhdelle jaksolle.':'Valitse 1–365 päivää.'}</p>}
    <div className="line"><button className="textbtn" onClick={close}>Peruuta</button>
      <button className="primary" disabled={!valid} onClick={()=>{save(track(s.tree,{...c,label:c.label.trim(),period:c.period||7},asRing));close()}}><Check size={16}/>{existing?'Päivitä kortti':'Lisää kortti'}</button></div>
  </div>
}
