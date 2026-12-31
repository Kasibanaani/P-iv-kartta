import {DisplayChoice} from './display-choice.tsx'
import {ringIds} from './rings.ts'
import {MeterReport} from './meter-report.tsx'
import {useState} from 'react'
import {ArrowDown,ArrowUp,ChartSpline,Plus,Pencil,Trash2} from 'lucide-react'
import {type Data,type Tree,reorder,treeNode,buttonLike,rootOf} from './tree.ts'
import {type TrackingCard,windows,rolling,validMix} from './windows.ts'
import {allInputs,type Reader,type Slot,meterKeys,checkMeter,makeReader,sources,slotColor,descriptor,slotIcons} from './meters.ts'
import {range,duration,num} from './model.ts'
import {SymbolPicker,symbolByName} from './symbols.tsx'
import {SymbolIcon} from './history.tsx'
import {WindowCurve} from './window-curve.tsx'
import {Sheet,colors} from './ui.tsx'
import {Spark,Chart,Period} from './chart.tsx'

export function details(store:Data,card:TrackingCard,reader=makeReader(store)){
  const s=card.source,slot=s.startsWith('meter:')?s.slice(6) as Slot:undefined
  const option=reader.option(s)
  const n=treeNode(store.tree,s.replace(/^(score|value):/,''))
  const rate=n&&buttonLike(n)&&!/^(value|score):/.test(s)
  const minutes=option?.time||s==='field-sleep'||s.startsWith('value:')&&n?.calc?.format==='minutes'||slot&&descriptor(store,slot).format==='minutes'
  const color=slot?slotColor[slot]??'#68dcc2':n?colors[rootOf(store.tree,n)]:'var(--mint)'
  const label=card.label||n?.label||option?.label.split(' › ').at(-1)||'Keskiarvo'
  const unit=rate?'%':option?.unit??''
  const read=(k:string)=>rate?store.days[k]?reader.sample(s,k)===1?100:0:undefined:reader.sample(s,k)
  const Icon=symbolByName(card.icon??(slot?descriptor(store,slot).icon??slotIcons[slot]:undefined))
  const icon=Icon?<Icon size={20}/>:n?<SymbolIcon t={store.tree} n={n} size={20}/>:<ChartSpline size={20}/>
  const format=(v?:number)=>v==null?'–':minutes?(v<0?'−':'')+duration(Math.round(Math.abs(v)*(unit==='h'?60:1))):(num(v)+' '+unit).trim()
  const at=(k:string)=>rolling(k,read,card)
  const subtitle=s.startsWith('score:')&&card.period===1&&card.method==='mean'?'Päivän pisteet':card.method==='blend'?'Painotettu keskiarvo':card.period===1?'Päivän arvo':card.period+' pv keskiarvo'
  const points=s.startsWith('score:')||s.startsWith('value:')&&n?.calc?.format==='points'||!!slot&&descriptor(store,slot).format==='points'
  const low=card.min??(rate?0:option?.low??0)
  const high=Math.max(low+.0001,card.max??(points||rate?100:n?.goal&&n.goal>low?n.goal:Math.max(low+1,option?.high??100)))
  return {option,rate,label,color,read,format,at,icon,subtitle,low,high,minutes,points,unit}
}
export function Report({s,card,date}:{s:Data,card:TrackingCard,date:string}){
  const [length,change]=useState(30)
  const view=details(s,card)
  const slot=card.source.startsWith('meter:')?card.source.slice(6) as Slot:undefined
  if(slot&&descriptor(s,slot).method!=='default'&&card.method==='mean'&&card.period===1)return <MeterReport store={s} date={date} slot={slot} graph/>
  const dates=range(date,length)
  const values=dates.map(k=>view.at(k).value)
  return <>
    <p className="sub">{view.option?.label}</p>
    <div className="line"><h3>{view.subtitle} · {view.format(values.at(-1))}</h3><Period n={length} change={change}/></div>
    <Chart key={length} lines={[{label:view.label,color:view.color,values,format:view.format}]} dates={dates}/>
    {card.method==='blend'?<WindowCurve date={date} mix={card.mix} read={view.read} format={view.format}/>:
      <p className="sub">Viimeisellä jaksolla on kirjauksia {view.at(date).count}/{card.period} päivältä. Piste käyrällä kertoo kyseiseen päivään päättyvän jakson keskiarvon.</p>}
    {view.rate&&<small>Tehtyjen päivien osuus kaikista päivistä, joilla on jokin kirjaus.</small>}
  </>
}
export function Trackers({store,date,reader:read,all=false}:{reader:Reader,store:Data,date:string,all?:boolean}){
  const [shown,open]=useState<TrackingCard>()
  const ids=ringIds(store.tree)
  const list=store.tree.tracking?.filter(c=>c.id.startsWith('quick-')?all&&ids.includes(c.id):all||!ids.includes(c.id))??[]
  if(!list.length)return null
  return <section className="tracking">
    <h2>{list.some(c=>c.method==='mean'&&c.period===1)?'Omat mittarit':'Omat keskiarvot'}</h2>
    <div className="tracker-grid">
      {list.map(card=>{
        const v=details(store,card,read)
        const series=range(date,30).map(k=>v.at(k).value)
        return <button className="card tracker" style={{'--accent':v.color} as React.CSSProperties} key={card.id} onClick={()=>open(card)}>
          <span className="line"><span className="badge" style={{color:v.color}}>{v.icon}</span><ChartSpline size={17}/></span>
          <strong>{v.label}</strong><b>{v.format(series.at(-1))}</b><small>{v.subtitle}</small>
          <Spark color={v.color} values={series}/>
        </button>
      })}
    </div>
    {shown&&<Sheet title={details(store,shown).label} close={()=>open(undefined)}><Report s={store} date={date} card={shown}/></Sheet>}
  </section>
}

export function TrackingEditor({store:s,date,save}:{store:Data,date:string,save:(t:Tree)=>void}){
  const [message,warn]=useState('')
  const pinned=s.tree.tracking?.filter(c=>c.id.startsWith('quick-'))??[]
  const [list,set]=useState(s.tree.tracking?.filter(c=>!c.id.startsWith('quick-'))??[])
  const [draft,select]=useState<TrackingCard>()
  const [order,arrange]=useState(()=>ringIds(s.tree))
  const [ring,display]=useState(false)
  const edit=(c:TrackingCard)=>{display(order.includes(c.id));select(c)}
  const options=sources(s)
  const groups=[...new Set(options.map(o=>o.group))]
  const uses=(key:string)=>[...meterKeys(s).map(k=>descriptor(s,k)),...s.tree.nodes.flatMap(n=>n.calc?[n.calc]:[])]
    .filter(m=>allInputs(m).some(i=>i.source==='card:'+key)).map(m=>m.label)
  function apply(){
    const tracking=[...pinned,...list]
    const ringOrder=ringIds({...s.tree,tracking,ringOrder:order})
    const next={...s,tree:{...s.tree,tracking,ringOrder,ringBreaks:s.tree.ringBreaks?.filter(id=>ringOrder.includes(id))}}
    const broken=meterKeys(s).map(k=>checkMeter(next,k)).find(Boolean)??next.tree.nodes.map(n=>n.calc&&checkMeter(next,'user-draft',n.id)).find(Boolean)
    if(broken)return warn(broken)
    save(next.tree)
  }
  if(!draft)return <div className="order-list">
    <p className="sub">Nosta etusivulle arvoja kirjauksista, tavoitepisteistä tai mittareista. Yksi päivä näyttää päivän arvon. Voit seurata samaa asiaa usealla aikavälillä. Kortit eivät kerrytä haastepisteitä.</p>
    {list.map((c,i)=>{
      const v=details(s,c)
      return <div key={c.id} className="line order">
        <button className="pick-node" onClick={()=>edit(c)}>{v.icon}<span>{v.label}<small>{order.includes(c.id)?'Rengas':'Käyrä'} · {v.subtitle}</small></span><Pencil size={14}/></button>
        <span><button aria-label={'Ylös '+v.label} disabled={!i} className="plain" onClick={()=>set(reorder(list,i,-1))}><ArrowUp size={18}/></button>
          <button aria-label={'Alas '+v.label} disabled={i===list.length-1} className="plain" onClick={()=>set(reorder(list,i,1))}><ArrowDown size={18}/></button></span>
      </div>
    })}
    <button className="textbtn" onClick={()=>edit({id:'avg-'+Date.now().toString(36),source:'meter:power',label:'',period:7,method:'mean'})}><Plus size={16}/> Lisää keskiarvokortti</button>
    <div className="quick-bottom">{message&&<p role="alert">{message}</p>}<button className="primary full" onClick={apply}>Tallenna kortit</button></div>
  </div>
  const patch=(p:Partial<TrackingCard>)=>select({...draft,...p})
  const v=details(s,draft)
  const original=list.find(c=>c.id===draft.id)
  const ok=draft.method==='blend'?validMix(draft.mix):Number.isInteger(draft.period)&&draft.period>=1&&draft.period<=365
  function commit(){
    if(!ok||!draft)return
    const c={...draft,label:draft.label.trim(),period:draft.period||7}
    if(ring!==order.includes(c.id))arrange(ring?[...order,c.id]:order.filter(id=>id!==c.id))
    warn('');set(original?list.map(o=>o.id===c.id?c:o):[...list,c]);select(undefined)
  }
  return <div className="node-editor track-edit">
    <label className="edit-line">Seurattava arvo<select aria-label="Seurattava arvo" value={draft.source} onChange={e=>patch({source:e.target.value,min:undefined,max:undefined})}>
      {!v.option&&<option value={draft.source}>Lähde puuttuu</option>}
      {groups.map(g=><optgroup label={g} key={g}>{options.filter(o=>o.group===g).map(o=><option key={o.source} value={o.source}>{o.label}</option>)}</optgroup>)}
    </select></label>
    <label className="edit-line">Kortin nimi<input type="text" maxLength={45} value={draft.label} placeholder={v.label} onChange={e=>patch({label:e.target.value})}/></label>
    <SymbolPicker value={draft.icon} choose={icon=>patch({icon})} preview={v.icon}/>
    <DisplayChoice ring={ring} change={display}/>
    <div className="chips"><button aria-pressed={draft.method==='mean'} onClick={()=>patch({method:'mean'})}>Yksi jakso</button>
      <button aria-pressed={draft.method==='blend'} onClick={()=>patch({method:'blend'})}>Painotettu keskiarvo</button></div>
    {draft.method==='mean'?<>
      <label className="edit-line">Jakson pituus (pv)<input type="number" min={1} max={365} value={draft.period||''} onChange={e=>patch({period:e.target.valueAsNumber})}/></label>
      <div className="chips">{windows.map(p=><button key={p} aria-pressed={p===draft.period} onClick={()=>patch({period:p})}>{p} pv</button>)}</div>
      {ok&&<div className="eq"><div className="line">{v.label} <b>{v.format(v.at(date).value)}</b></div><small>Kirjauksia {v.at(date).count}/{draft.period} päivältä</small></div>}
    </>:<WindowCurve date={date} read={v.read} mix={draft.mix} change={mix=>patch({mix})} format={v.format}/>}
    {v.rate&&<p className="sub">Tehtyjen päivien osuus kaikista päivistä, joilla on jokin kirjaus.</p>}
    {original&&uses(draft.id).length>0&&<p className="sub">Kortti on käytössä mittarissa {uses(draft.id).join(', ')}.</p>}
    {original&&!uses(draft.id).length&&<button className="textbtn"  onClick={()=>{set(list.filter(c=>c.id!==draft.id));select(undefined)}}><Trash2 size={16}/> Poista kortti</button>}
    <div className="quick-bottom">
      {!ok&&<p role="alert">{draft.method==='mean'?'Valitse 1–365 päivää.':'Anna ainakin yhdelle jaksolle paino.'}</p>}
      <div className="line"><button className="secondary" onClick={()=>select(undefined)}>Takaisin</button><button className="primary" onClick={commit} disabled={!ok}>{original?'Päivitä kortti':'Lisää kortti'}</button></div>
    </div>
  </div>
}
