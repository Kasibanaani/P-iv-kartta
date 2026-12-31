import {FormulaEditor,MethodChoices} from './formula-editor.tsx'
import {variables,toNamed} from './named-formula.ts'
import {ScaleEditor} from './scale-editor.tsx'
import type {FormulaHandle} from './formula-editor.tsx'
import {useRef,useState,useMemo,Fragment} from 'react'
import {Check,ChevronDown,LockKeyhole,LockKeyholeOpen,MousePointer2,Plus,SlidersHorizontal,X,GripVertical} from 'lucide-react'
import {type Data,type Node,type Tree,round,rootOf,treeNode} from './tree.ts'
import {type Input,type Meter,makeReader,meterText,meterUnit} from './meters.ts'
import {type Pick,modeOf,combined,equalize,setWeight,removeInput,assignWeights,references,allTags,orderedRows} from './composition.ts'
import {type Interval,intervalNames,windows} from './windows.ts'
import {WindowCurve,formatAverage} from './window-curve.tsx'
import {colors} from './ui.tsx'
import {Chart,Period} from './chart.tsx'
import {range,offset,clamp} from './model.ts'

const tones=['#63dcc0','#ffae79','#8cbcf8','#efc56e','#c5a5fc','#f49db4','#b2dc86']
export const dragType='application/x-tahti-source'
export function PickButton({item,onPick,amount}:{item:Pick,onPick:(opt:Pick)=>void,amount:number}){
  const title=item.title+' · '+item.kind
  return <button className="pick-chip" data-source={item.source} aria-label={'Poimi '+title} title={item.blocked?'Tämä lähde muodostaisi kehäviittauksen':title+' · Lisää klikkaamalla tai raahaamalla'}
    disabled={item.blocked} draggable={!item.blocked} data-chosen={amount>0} onClick={()=>onPick(item)}
    onDragStart={e=>{
      e.dataTransfer.effectAllowed='copy'
      e.dataTransfer.setData(dragType,item.source)
      e.dataTransfer.setData('text/plain',title)
    }}>
    {amount?<Check size={13}/>:<GripVertical size={13}/>}{item.kind}{amount>1&&<sup>{amount}</sup>}
  </button>
}

function Weight({inputs,index,change,preview}:{inputs:Input[],index:number,preview:(rows?:Input[])=>void,change:(list:Input[],key?:string)=>void}){
  const start=useRef<{rows:Input[],left:number,width:number,x:number,id:number,moved:boolean}|undefined>(undefined)
  const [typed,edit]=useState<string>()
  const i=inputs[index],key='Paino '+i.name
  const room=Math.max(0,Math.round((100-inputs.reduce((sum,v)=>sum+(v.locked?v.weight:0),0))*10)/10)
  const fixed=inputs.filter(v=>!v.locked).length<2,disabled=i.locked||fixed
  const adjust=(v:number)=>change(setWeight(inputs,index,v))
  function apply(){
    if(typed?.trim()){
      const v=Number(typed.replace(',','.'))
      if(Number.isFinite(v))adjust(clamp(v,0,room))
    }
    edit(undefined)
  }
  function drag(e:React.PointerEvent<HTMLButtonElement>,release=false){
    const p=start.current
    if(!p||e.pointerId!==p.id)return
    if(Math.abs(e.clientX-p.x)>2)p.moved=true
    if(release){start.current=undefined;preview()}
    if(!p.moved)return
    const next=setWeight(p.rows,index,clamp(100*(e.clientX-p.left)/p.width,0,room))
    if(release)change(next)
    else preview(next)
  }
  function cancel(e:React.PointerEvent<HTMLButtonElement>){
    if(start.current?.id===e.pointerId){start.current=undefined;preview()}
  }
  return <div className="weight-unit">
    {typed!=null?<input className="weight-value" aria-label={'Tarkka paino '+i.name} value={typed} autoFocus onFocus={e=>e.target.select()}
      onChange={e=>edit(e.target.value)} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();edit(undefined)}if(e.key==='Enter')apply()}} onBlur={apply}/>:
      <button type="button" className="weight-drag" role="slider" aria-label={key} aria-valuenow={i.weight} aria-valuemin={0} aria-valuemax={i.locked?100:room}
        title="Vedä painoa tai kaksoisnapsauta ja kirjoita prosentti" disabled={disabled}
        style={{'--share':i.weight+'%'} as React.CSSProperties}
        onPointerDown={e=>{
          if(e.button!==0||!e.isPrimary||start.current)return
          const {left,width}=e.currentTarget.getBoundingClientRect()
          start.current={rows:inputs,left,width,x:e.clientX,id:e.pointerId,moved:false}
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={e=>drag(e)} onPointerUp={e=>drag(e,true)}
        onPointerCancel={cancel} onLostPointerCapture={cancel}
        onDoubleClick={()=>edit(round(i.weight))}
        onKeyDown={e=>{
          if(e.key==='Enter')edit(round(i.weight))
          if(e.key.startsWith('Arrow')){
            e.preventDefault()
            adjust(i.weight+(e.key==='ArrowRight'||e.key==='ArrowUp'?1:-1)*(e.shiftKey ? .1 : 1))
          }
          if(e.key==='Home'||e.key==='End')adjust(e.key==='Home'?0:room)
        }}>{round(i.weight)} %</button>}
    <button className="lock-source" aria-label={(i.locked?'Vapauta paino ':'Lukitse paino ')+i.name} aria-pressed={!!i.locked} disabled={!i.locked&&fixed}
      onClick={()=>change(inputs.map(row=>row===i?{...row,locked:!row.locked}:row))}>{i.locked?<LockKeyhole size={14}/>:<LockKeyholeOpen size={14}/>}</button>
  </div>
}

function Numeric({value,name,change,min=-1e9,max=1e9,whole=false}:{value:number,name:string,change:(v:number)=>void,min?:number,max?:number,whole?:boolean}){
  const [text,set]=useState<string>()
  return <input type="text" inputMode="decimal" aria-label={name} value={text??String(value).replace('.',',')} onFocus={e=>e.target.select()}
    onChange={e=>{
      const next=e.target.value,v=Number(next.replace(',','.'))
      set(next)
      if(next.trim()&&Number.isFinite(v)&&v>=min&&v<=max&&(!whole||Number.isInteger(v)))change(v)
    }} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}} onBlur={()=>set(undefined)}/>
}

export type PickControls={locate:(o:Pick)=>void,fx:boolean,fxRef:React.RefObject<FormulaHandle|null>,openFx:()=>void,picking:boolean,toggle:()=>void,opts:Pick[],warn:(text:string)=>void}
type BoardProps=PickControls&{s:Data,n:Node,date:string,update:(value:Meter,group?:string)=>void,issue?:string}
export function SourceTable({s,n,date,update,opts,toggle,picking,warn,issue,fx,fxRef,openFx,locate}:BoardProps){
  const m=n.calc!,mode=modeOf(m),weighted=mode==='weighted'
  const [draft,preview]=useState<Input[]>()
  const list=draft??assignWeights(m.inputs)
  const [expanded,expand]=useState<string>()
  const [period,choose]=useState(30)
  const [formatting,format]=useState(false)
  const reader=useMemo(()=>makeReader(s),[s])
  const reading=issue?undefined:reader.node(n.id,date)
  const dates=range(date,period)
  const line=useMemo(()=>issue?[]:dates.map(d=>reader.node(n.id,d).value),[reader,n.id,dates,issue])
  const color=colors[rootOf(s.tree,n)]
  function change(inputs:Input[],group?:string){
    update(combined(m,inputs,opts),group)
  }
  const formatChoices=['number','minutes','hours','points'] as const
  if(fx)return <section className="source-board" data-panel="sources"><FormulaEditor n={n} date={date} s={s} opts={opts} handle={fxRef} locate={locate} apply={v=>update(v)} close={toggle}/></section>
  return <section className="source-board" data-panel="sources" data-pick={picking}>
    <div className="line fx-top"><h3>Laskutapa</h3>
      <button className="pick-mode" aria-label="Kaavatila" onClick={openFx}>ƒx　Kaavatila <kbd>F</kbd></button>
      <button className="pick-mode" aria-pressed={picking} onClick={toggle}><MousePointer2 size={15}/>{picking?'Lopeta poiminta':'Poimi lähteitä'}<kbd>P</kbd></button>
    </div>
    <MethodChoices meter={m} change={k=>update(combined(m,list,opts,k))} open={openFx}/>
    {mode==='formula'&&<button className="fx-summary" onClick={openFx}>{toNamed(m,variables(opts))}</button>}
    <div className="line sources-title"><h3>Lähteet <small>{list.length}</small></h3>
      {weighted&&list.length>0&&<><span>Painot · 100 %</span><button className="textbtn" disabled={list.filter(i=>!i.locked).length<2} onClick={()=>change(equalize(list))}>Jaa tasan</button></>}
    </div>
    {weighted&&!!list.length&&<div className="segments weight-strip">{list.map((i,j)=><i key={i.name} style={{width:i.weight+'%',background:tones[j%tones.length]}}/>)}</div>}
    {list.length>0&&<div className={'source-list'+(weighted?' weighted':'')} role="table" aria-label="Laskennan lähteet">
      <div className="source-line source-head" role="row">
        {['Kortti','Tieto','Jakso','Tapa','Arvo',...(weighted?['Paino']:[]),''].map(k=><span role="columnheader" key={k}>{k}</span>)}
      </div>
      {list.map((item,j)=>{
        const id=item.name
        const src=opts.find(v=>v.source===item.source)
        const owner=treeNode(s.tree,src?.owner)
        const types=owner?opts.filter(o=>o.owner===owner.id&&(!o.alias||o.source===item.source)):src?[src]:[]
        const measured=reading?.components.find(v=>v.input.name===id)??(!issue?reader.component(item,date):undefined)
        const open=expanded===id
        const useUnit=item.method==='count'?'kpl':src?.unit
        const extra=item.lag>0||item.invert
        function patch(partial:Partial<Input>,group?:string){
          const updated={...item,...partial}
          change(list.map(r=>r===item?updated:r),group?id+group:undefined)
        }
        function remove(){
          try{change(removeInput(list,j))}catch(e){warn((e as Error).message)}
        }
        const title=src?.title??'Puuttuva lähde'
        const sameName=owner&&s.tree.nodes.some(v=>!v.archived&&v.id!==owner.id&&v.label===title)
        const label=sameName?title+' · '+(owner.calc?'lasku':owner.field?.unit||'kirjaus'):title
        return <Fragment key={id}>
          <div className="source-line" role="row" data-open={open} style={{'--tone':tones[j%tones.length]} as React.CSSProperties}>
            <div role="cell"><button className="source-label" aria-expanded={open} aria-label={'Lähteen asetukset '+id} title={label+' · Asteikko, siirtymä ja jaksot'} onClick={()=>expand(open?undefined:id)}>
              <b>{id}</b><span>{label}</span>{extra?<SlidersHorizontal size={13}/>:<ChevronDown size={13}/>}</button></div>
            <div role="cell"><select aria-label={'Tieto '+id} title={src?.label} value={item.source} onChange={e=>{
              const option=opts.find(v=>v.source===e.target.value)!
              patch({source:option.source,low:option.low,high:option.high})
            }}>
              {types.map(k=><option key={k.source} disabled={k.blocked} value={k.source}>{k.kind}</option>)}
            </select></div>
            <div role="cell">{item.method==='blend'?<button className="action-link" onClick={()=>expand(open?undefined:id)}>Jaksot</button>:
              <label className="period-cell"><Numeric name={'Jakso '+id} value={item.period} min={1} max={365} whole change={period=>patch({period},'period')}/><span>pv</span></label>}</div>
            <div role="cell"><select aria-label={'Laskentatapa '+id} title={intervalNames[item.method]} value={item.method==='mean'&&item.period===1?'day':item.method}
              onChange={e=>{
                if(e.target.value==='day'){patch({method:'mean',period:1});return}
                const method=e.target.value as Interval
                patch({method,period:method==='mean'&&item.period===1?7:item.period})
                if(method==='blend')expand(id)
              }}>
              <option value="day">Päivän arvo</option>
              {(Object.keys(intervalNames) as Interval[]).map(k=><option key={k} value={k}>{intervalNames[k]}</option>)}
            </select></div>
            <div role="cell" className="source-number" title={round(measured?.value)+' '+(useUnit??'')+(weighted?' → '+round(measured?.scaled)+' p':'')}>
              {round(measured?.value)}{useUnit&&<small>{useUnit}</small>}
            </div>
            {weighted&&<div role="cell"><Weight inputs={list} index={j} preview={preview} change={change}/></div>}
            <div role="cell"><button className="delete-source" aria-label={'Poista lähde '+id} onClick={remove}><X size={15}/></button></div>
          </div>
          {open&&<div className="source-settings" role="row"><div role="cell">
            <div className="line"><strong>{id} · {label}</strong><button className="textbtn" onClick={()=>expand(undefined)}>Valmis</button></div>
            <div className="chips">{windows.map(period=><button key={period} aria-pressed={item.method!=='blend'&&period===item.period}
              onClick={()=>patch({period,method:item.method==='blend'?'mean':item.method})}>{period} pv</button>)}</div>
            {item.method==='blend'&&<WindowCurve date={offset(date,-item.lag)} read={k=>reader.sample(item.source,k)} mix={item.mix}
              change={mix=>patch({mix},'mix')} format={formatAverage(src?.unit??'')}/>}
            <div className="source-scale">
              <label>Siirto taakse (pv)<Numeric name={'Siirto '+id} value={item.lag} min={0} max={365} whole change={lag=>patch({lag},'lag')}/></label>
              {weighted&&<><label>{item.invert?100:0} pistettä<Numeric name={'Alaraja '+id} value={item.low} change={low=>patch({low},'low')}/></label>
                <label>{item.invert?0:100} pistettä<Numeric name={'Yläraja '+id} value={item.high} change={high=>patch({high},'high')}/></label>
                <button className="action-link" onClick={()=>patch({invert:!item.invert})}>{item.invert?'↘ Laskeva':'↗ Nouseva'}</button></>}
            </div>
            <p>{item.method==='blend'?'Painotetut keskiarvot':item.period+' pv · '+intervalNames[item.method]} · {round(measured?.value)} {useUnit}
              {weighted&&' → '+round(measured?.scaled)+' / 100 p'}</p>
          </div></div>}
        </Fragment>
      })}
    </div>}
    <button className="drop-source"  onClick={toggle}>{picking?<><MousePointer2 size={15}/> Klikkaa vasemmalta tai vedä tähän · Esc lopettaa</>:<><Plus size={16}/> {(mode==='raw'||mode==='score')&&list.length?'Vaihda lähde':'Lisää lähde'} <kbd>P</kbd></>}</button>
    {m.scale&&list.length>0&&<ScaleEditor key={list[0].source} scale={m.scale} unit={list[0].method==='count'?'kpl':opts.find(o=>o.source===list[0].source)?.unit??''} measured={reading?.components[0]?.value} change={scale=>update({...m,scale})}/>}
    {weighted&&list.some(v=>!v.source.startsWith('score:'))&&<p className="bounds-note">
      {list.filter(v=>!v.source.startsWith('score:')).map(v=>v.name+' · '+v.low+'–'+v.high+' '+(v.method==='count'?'kpl':opts.find(o=>o.source===v.source)?.unit??'')+' → '+(v.invert?'100–0':'0–100')+' p').join('　')}
    </p>}
    {weighted?<div className="chips missing-rule" ><button aria-pressed={!m.missingZero} onClick={()=>update({...m,missingZero:false})}>Ohita puuttuvat</button>
      <button aria-pressed={!!m.missingZero} onClick={()=>update({...m,missingZero:true})}>Puuttuvasta 0 p</button>
      <small>Asteikko ja siirto rivin nimestä</small></div>:
      !m.scale&&<><button className="textbtn" onClick={()=>format(!formatting)}>Tulos · {meterUnit(m)||'Luku'} <ChevronDown size={14}/></button>
        {formatting&&<div className="chips">{formatChoices.map((v,i)=><button key={v} aria-pressed={m.format===v} onClick={()=>update({...m,format:v,min:0,max:v==='hours'?24:v==='minutes'?1440:100})}>{['Luku','Aika · min','Aika · h','Pisteet'][i]}</button>)}
          {m.format==='number'&&<><label className="edit-line">Yksikkö<input type="text" value={m.unit} onChange={e=>update({...m,unit:e.target.value},'unit')}/></label>
            <label className="edit-line">Asteikon yläraja<Numeric name="Asteikon yläraja" value={m.max} change={max=>update({...m,max},'max')}/></label></>}</div>}</>}
    {reading?.error&&<p role="alert" className="grid-error">{reading.error}</p>}
    <div className="preview-result">
      <div className="line"><div><small>{draft?'Tulos päivittyy kun päästät irti':'Esikatselu nykyisillä asetuksilla'}</small><strong>{m.format==='points'?round(reading?.value)+' / 100':meterText(m,reading?.value)}</strong></div><Period n={period} change={choose}/></div>
      <Chart dates={dates} limit={m.format==='points'?100:undefined} lines={[{label:n.label,values:line,color,format:v=>meterText(m,v)}]}/>
    </div>
  </section>
}

export function Tags({tree,n,commit,show}:{tree:Tree,n:Node,commit:(t:Tree)=>void,show:(id:string,t:Tree)=>void}){
  const [text,type]=useState('')
  const names=allTags(tree)
  const rows=orderedRows(tree),idx=rows.indexOf(n)
  function tag(name:string,add=false){
    const label=name.trim()
    if(!label)return
    const tags=n.tags??[]
    const updated=tags.includes(label)?add?tags:tags.filter(k=>k!==label):[...tags,label]
    commit({...tree,tagNames:[...new Set([...names,label])],nodes:tree.nodes.map(v=>v.id===n.id?{...v,tags:updated}:v)})
    type('')
  }
  function move(direction:number){
    const order=rows.map(v=>v.id)
    order.splice(idx,1);order.splice(idx+direction,0,n.id)
    const next={...tree,gridOrder:order}
    commit(next);show(n.id,next)
  }
  return <>
    <h3>Tunnisteet</h3>
    <div className="chips">{names.map(name=><button key={name} aria-pressed={!!n.tags?.includes(name)} onClick={()=>tag(name)}>{name}</button>)}</div>
    <div className="line add-tag"><input aria-label="Uusi tunniste" type="text" maxLength={40} placeholder="Uusi tunniste" value={text} onChange={e=>type(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')tag(text,true)}}/>
      <button className="textbtn" onClick={()=>tag(text,true)}><Plus size={15}/>Lisää</button></div>
    <div className="line"><h3>Rivien järjestys</h3><div className="chips">
      <button disabled={idx===0} onClick={()=>move(-1)}>Ylemmäs</button><button disabled={idx===rows.length-1} onClick={()=>move(1)}>Alemmas</button>
    </div></div>
  </>
}
export function References({s,n,show}:{s:Data,n:Node,show:(id:string,t:Tree)=>void}){
  const {list,more}=references(s,n)
  if(!list.length&&!more.length)return null
  return <section><h3>Käytössä näissä</h3><div className="chips">
    {list.map(o=><button key={o.id} onClick={()=>show(o.id,s.tree)}>{o.label} ↗</button>)}
    {more.map((v,i)=><small key={i}>{v}</small>)}
  </div></section>
}
