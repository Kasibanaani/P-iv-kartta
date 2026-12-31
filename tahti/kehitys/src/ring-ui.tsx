import {TimeInput} from './time-unit.tsx'
import {DisplayChoice} from './display-choice.tsx'
import {useState} from 'react'
import {Activity,ArrowDown,ArrowUp,ChartSpline,Check,ChevronDown,CornerDownLeft,EyeOff,Plus} from 'lucide-react'
import {treeNode,isBlank,lineage,type Data,type Tree,reorder,type Node,scoreEnabled} from './tree.ts'
import {type TrackingCard,windows,validMix} from './windows.ts'
import {descriptor,makeReader,sources,slotColor,slotIcons,meterText} from './meters.ts'
import {SymbolPicker,symbolByName} from './symbols.tsx'
import {Gauge} from './ui.tsx'
import {num,clamp,areas} from './model.ts'
import {details} from './tracking.tsx'
import {setQuickRing,updateNode} from './goal-table.ts'
import {orderedRows} from './composition.ts'
import {originalRings,isOriginal,ringIds,ringRows,toggleRing,fromGoal,track} from './rings.ts'
import {WindowCurve} from './window-curve.tsx'

const tones=['#63dcc0','#ff986a','#9abfff','#ffd07f','#c3a0f4','#a6df98']
// The hero and trend graph read the same source, unit, scale and colour.
export function ringMetric(store:Data,id:string,read:ReturnType<typeof makeReader>,index:number){
  if(isOriginal(id)){
    const m=descriptor(store,id)
    const Icon=symbolByName(m.icon??slotIcons[id])??Activity
    return {label:m.label,icon:<Icon size={22}/>,symbol:m.icon,points:m.format==='points',
      minutes:m.format==='minutes'||m.format==='hours',unit:m.format==='points'?'/ 100':m.format==='hours'?'h':m.format==='minutes'?'min':m.unit,color:slotColor[id],
      low:m.min,high:m.max,format:(v?:number)=>meterText(m,v),get:(day:string)=>read(id,day).value}
  }
  const card=store.tree.tracking!.find(c=>c.id===id)!
  const view=details(store,card,read)
  const n=id.startsWith('quick-')?treeNode(store.tree,id.slice(6)):undefined
  const root=n&&lineage(store.tree,n)[0]
  const custom=n?.tone||root?.tone||areas.some(a=>a===root?.id)
  return {...view,symbol:card.icon,unit:view.points?'/ 100':view.unit,
    color:custom?view.color:tones[index%tones.length],get:(day:string)=>view.at(day).value}
}
function ring(store:Data,date:string,id:string,read:ReturnType<typeof makeReader>,index:number){
  const view=ringMetric(store,id,read,index)
  const value=view.get(date)
  const gauge=value==null?undefined:100*clamp((value-view.low)/(view.high-view.low))
  return {...view,value,gauge,text:view.format(value),
    number:value==null?undefined:view.points?Math.round(value):Math.round(value*100)/100}
}
type StripProps={store:Data,date:string,ids:string[],read:ReturnType<typeof makeReader>,open:(id:string)=>void}
export function RingStrip({store,date,ids,read,open}:StripProps){
  const order=ringIds(store.tree)
  return <div className="metrics ring-strip">
    {ids.map(id=>{
      const r=ring(store,date,id,read,order.indexOf(id))
      const tone=r.color
      return <button key={id} aria-label={r.label+' · '+r.text} onClick={()=>open(id)}>
        <Gauge value={r.gauge} color={tone}>{r.icon}</Gauge>
        <span><b>{r.value==null?'–':r.minutes?r.text:num(r.number!)}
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
  const cards=orderedRows(t).filter(n=>!isBlank(n)&&!n.source&&!ids.includes('quick-'+n.id))
  const options=s.sampleSections?sources(s).filter(o=>o.group!=='Arkisto'):[]
  const groups=[...new Set(options.map(o=>o.group))]
  const remaining=t.tracking?.filter(c=>!ids.includes(c.id)&&!c.id.startsWith('quick-'))??[]
  const breaks=t.ringBreaks??[]
  function add(){
    if(!source)return
    if(source.startsWith('pin:')){
      const [,type,key]=source.split(':')
      const n=treeNode(t,key)
      if(!n)return
      save(setQuickRing(t,n,type==='score'?'score':'value'));pick('quick-'+key)
    }else if(source.startsWith('existing:')){
      const id=source.slice(9)
      save(toggleRing(t,id,true));pick(id)
    }else{
      const id='ring-'+Date.now().toString(36)
      save(track(t,{id,source,label:'',method:'mean',period:1},true));pick(id)
    }
    select('')
  }
  function updateIcon(id:string,icon?:string){
    const linked=id.startsWith('quick-')&&treeNode(t,id.slice(6))
    if(linked){save(updateNode(t,{...linked,icon}));return}
    if(isOriginal(id))save({...t,meters:{...t.meters,[id]:{...descriptor(s,id),icon}}})
    else save({...t,tracking:t.tracking?.map(c=>c.id===id?{...c,icon}:c)})
  }
  return <div className="ring-manager">
    {!s.sampleSections&&<details className="hero-copy"><summary>Etusivun otsikko ja teksti</summary>
      <label className="edit-line">Otsikko<input type="text" maxLength={45} value={t.headline??''} placeholder="Oma päivä" onChange={e=>save({...t,headline:e.target.value})}/></label>
      <label className="edit-line">Kuvaus<input type="text" maxLength={150} value={t.caption??''} placeholder="Pienetkin askeleet näkyvät ajan mittaan." onChange={e=>save({...t,caption:e.target.value})}/></label>
      <div className="chips"><button aria-pressed={!t.general} onClick={()=>save({...t,general:false})}>Hyvinvointi</button>
        <button aria-pressed={!!t.general} onClick={()=>save({...t,general:true})}>Yleinen seuranta</button></div>
    </details>}
    <div className="line"><h3>Renkaita rivillä</h3><div className="chips">{[1,2,3].map(count=><button key={count}
      aria-label={count+' rinnakkain'} aria-pressed={(t.ringColumns??3)===count} onClick={()=>save({...t,ringColumns:count})}>{count}</button>)}</div></div>
    {!s.sampleSections&&<p className="sub">Valitse kortin arvo tai pisteet täältä tai Seurattavat-taulukon Näkyvyys-välilehdeltä. Tyhjä kortti tulee valittavaksi, kun olet määrittänyt sen.</p>}
    <p className="sub">Napauta rengasta vaihtaaksesi sen symbolia. Nuolilla vaihdat järjestystä ja rivinvaihdolla aloitat uuden rivin.</p>
    {rows.length>0&&<div className="ring-sample">{rows.map(row=><RingStrip key={row[0]} store={s} date={date} ids={row} read={read} open={id=>pick(id===picked?undefined:id)}/>)}</div>}
    {ids.map((id,i)=>{
      const r=ring(s,date,id,read,i)
      const c=t.tracking?.find(v=>v.id===id)
      const quick=id.startsWith('quick-')&&treeNode(t,id.slice(6))
      const v=c&&details(s,c,read)
      const time=v?.minutes&&!v.rate&&!v.points?{unit:v.unit,time:true}:undefined
      const scale=(low:number,high:number)=>{
        if(c&&Number.isFinite(low)&&Number.isFinite(high)&&low<high)save(track(t,{...c,min:low,max:high},true))
      }
      return <div key={id} className={'ring-edit'+(i&&rows.some(row=>row[0]===id)?' row-start':'')}>
        <div className="ring-item">
          <button className="ring-name" aria-expanded={picked===id} onClick={()=>pick(picked===id?undefined:id)}>
            <span style={{color:r.color}}>{r.icon}</span><strong>{r.label}</strong><ChevronDown size={14}/></button>
          <button className="plain" disabled={!i} aria-pressed={breaks.includes(id)} title="Aloita uusi rivi" aria-label={'Rivinvaihto · '+r.label}
            onClick={()=>save({...t,ringBreaks:breaks.includes(id)?breaks.filter(k=>k!==id):[...breaks,id]})}><CornerDownLeft size={16}/></button>
          {[-1,1].map(d=><button key={d} className="plain" aria-label={(d<0?'Aiemmaksi · ':'Myöhemmäksi · ')+r.label}
            disabled={i+d<0||i+d>=ids.length} onClick={()=>save({...t,ringOrder:reorder(ids,i,d)})}>{d<0?<ArrowUp size={16}/>:<ArrowDown size={16}/>}</button>)}
          <button className="plain" aria-label={'Piilota rengas · '+r.label} title={c&&!quick?'Näytä käyräkorttina':'Piilota rengas'} onClick={()=>save(toggleRing(t,id,false))}>
            {c&&!quick?<ChartSpline size={17}/>:<EyeOff size={16}/>}</button>
        </div>
        {picked===id&&<div className="ring-settings">
          {quick&&c&&<div className="chips">{(['value','score'] as const).map(type=><button key={type}
            disabled={type==='score'&&!scoreEnabled(t,quick)} aria-pressed={c.source.startsWith('score:')===(type==='score')}
            onClick={()=>save(setQuickRing(t,quick,type))}>{type==='score'?'Pisteet':'Arvo'}</button>)}</div>}
          {c&&!quick&&<label className="edit-line">Kortin nimi<input type="text" maxLength={45} value={c.label} placeholder={r.label} onChange={e=>save(track(t,{...c,label:e.target.value},true))}/></label>}
          <SymbolPicker initialOpen value={r.symbol} choose={icon=>updateIcon(id,icon)} preview={r.icon}/>
          {v&&<div className="line" key={id}>
            <label className="edit-line">Tyhjä rengas{time?
              <TimeInput field={time} value={v.low} change={low=>scale(low,v.high)}/>:
              <input type="number" step="any" key={v.low} defaultValue={v.low}
              onBlur={e=>{scale(e.target.valueAsNumber,v.high);e.target.value=String(v.low)}}/>}</label>
            <label className="edit-line">Täysi rengas{time?
              <TimeInput field={time} value={v.high} change={high=>scale(v.low,high)}/>:
              <input type="number" step="any" key={v.high} defaultValue={v.high}
              onBlur={e=>{scale(v.low,e.target.valueAsNumber);e.target.value=String(v.high)}}/>}</label></div>}
          {v&&<small>{v.option?.label} · {v.subtitle}</small>}
        </div>}
      </div>
    })}
    <div className="line add-ring">
      <select aria-label="Lisättävä rengas" value={source} onChange={e=>select(e.target.value)}>
        <option value="">Valitse arvo tai kortti</option>
        {!s.sampleSections&&<><optgroup label="Kortin arvo">{cards.map(n=><option key={n.id} value={'pin:value:'+n.id}>{n.label} · arvo</option>)}</optgroup>
          <optgroup label="Kortin pisteet">{cards.filter(n=>scoreEnabled(t,n)).map(n=><option key={n.id} value={'pin:score:'+n.id}>{n.label} · pisteet</option>)}</optgroup></>}
        <optgroup label="Valmiit kortit">
          {originalRings.filter(k=>!ids.includes(k)&&(s.sampleSections||t.meters?.[k])).map(k=><option key={k} value={'existing:'+k}>{descriptor(s,k).label}</option>)}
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
