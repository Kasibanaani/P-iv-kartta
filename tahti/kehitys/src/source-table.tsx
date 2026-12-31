import {FormulaEditor,MethodChoices,hasFormulaDraft} from './formula-editor.tsx'
import {fresh} from './metric-edit.tsx'
import {TimeInput} from './time-unit.tsx'
import {ScaleEditor} from './scale-editor.tsx'
import type {FormulaHandle} from './formula-editor.tsx'
import {useRef,useState,useMemo,Fragment} from 'react'
import {Check,ChevronDown,LockKeyhole,LockKeyholeOpen,MousePointer2,Plus,SlidersHorizontal,X,GripVertical} from 'lucide-react'
import {type Data,type Node,type Tree,round,rootOf,treeNode} from './tree.ts'
import {type Input,type Meter,makeReader,meterText,meterUnit} from './meters.ts'
import {type Pick,modeOf,combined,equalize,setWeight,removeInput,editableInputs,addInput,pickOptions,meterAt,putMeter,addPart,dropPart,promotePart,references,allTags,orderedRows} from './composition.ts'
import {type Interval,intervalNames,windows} from './windows.ts'
import {WindowCurve,formatAverage} from './window-curve.tsx'
import {colors} from './ui.tsx'
import {Chart,Period} from './chart.tsx'
import {range,offset,clamp,timeText} from './model.ts'

const tones=['#63dcc0','#ffae79','#8cbcf8','#efc56e','#c5a5fc','#f49db4','#b2dc86']
export const dragType='application/x-tahti-source'
export function PickButton({item,onPick,amount}:{item:Pick,onPick:(opt:Pick)=>void,amount:number}){
  const title=item.title+' · '+item.kind
  return <button className="pick-chip" data-source={item.source} aria-label={'Poimi '+title} title={item.blocked?'Tämä lähde muodostaisi kehäviittauksen':title+' · Lisää klikkaamalla tai raahaamalla'}
    disabled={item.blocked} aria-pressed={amount>0} draggable={!item.blocked} data-chosen={amount>0} onClick={()=>onPick(item)}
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
          if(e.key==='Home'||e.key==='End'){e.preventDefault();adjust(e.key==='Home'?0:room)}
        }}>{round(i.weight)} %</button>}
    <button className="lock-source" aria-label={(i.locked?'Vapauta paino ':'Lukitse paino ')+i.name} aria-pressed={!!i.locked} disabled={!i.locked&&fixed}
      onClick={()=>change(inputs.map(row=>row===i?{...row,locked:!row.locked}:row))}>{i.locked?<LockKeyhole size={14}/>:<LockKeyholeOpen size={14}/>}</button>
  </div>
}

function Numeric({value,name,change,time,min=-1e9,max=1e9,whole=false}:{value:number,name:string,change:(v:number)=>void,time?:string,min?:number,max?:number,whole?:boolean}){
  const [text,set]=useState<string>()
  if(time)return <TimeInput field={{unit:time,time:true}} value={value} change={change} min={min} max={max} aria-label={name}/>
  return <input type="text" inputMode="decimal" aria-label={name} value={text??String(value).replace('.',',')} onFocus={e=>e.target.select()}
    onChange={e=>{
      const next=e.target.value,v=Number(next.replace(',','.'))
      set(next)
      if(next.trim()&&Number.isFinite(v)&&v>=min&&v<=max&&(!whole||Number.isInteger(v)))change(v)
    }} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}} onBlur={()=>set(undefined)}/>
}

export type PickControls={
  locate:(o:Pick)=>void,fx:boolean,fxRef:React.RefObject<FormulaHandle|null>,openFx:(part?:string)=>void,
  picking:boolean,toggle:(part?:string)=>void,opts:Pick[],warn:(text:string)=>void,
  part?:string,activate:(part?:string)=>void,showList?:()=>void
}
type BoardProps=PickControls&{
  s:Data,n:Node,date:string,update:(value:Meter,group?:string)=>void,issue?:string,
  commit:(next:Tree,key?:string)=>void,show:(id:string,t:Tree)=>void
}
export function SourceTable(props:BoardProps){
  const {s,n,part,opts,update,activate,warn}=props
  const m=n.calc!,parts=m.parts??[]
  const reader=useMemo(()=>makeReader(s),[s])
  // Build options only once for the card, even when many steps are open.
  const all=useMemo(()=>part?pickOptions(s,n.id):opts,[s,n.id,part,opts])
  const board=useRef<HTMLElement>(null)
  function add(){
    try{
      const next=addPart(m),id=next.parts!.at(-1)!.id
      if(props.picking)props.toggle(part)
      update(next);activate(id)
      requestAnimationFrame(()=>{
        const fields=board.current?.querySelectorAll<HTMLInputElement>('.stage-title input')
        const input=fields?.[fields.length-1]
        input?.scrollIntoView({block:'nearest'});input?.focus({preventScroll:true});input?.select()
      })
    }catch(error){warn((error as Error).message)}
  }
  const addButton=<button className="textbtn stage-add" onClick={add}><Plus size={16}/> Lisää välilasku</button>
  return <section className="source-board" ref={board} data-panel="sources" data-stages={!!parts.length}>
    {parts.map((step,index)=><Stage key={step.id} {...props} all={all} reader={reader} id={step.id} index={index}/>)}
    {!!parts.length&&addButton}
    <Stage {...props} reader={reader} all={all}/>
    {!parts.length&&addButton}
  </section>
}

type StageProps=BoardProps&{reader:ReturnType<typeof makeReader>,id?:string,index?:number,all:Pick[]}
function Stage(props:StageProps){
  const {s,n,date,toggle,part,activate,warn,issue,fxRef,openFx,locate,showList,id,index,reader,all}=props
  const root=n.calc!,m=meterAt(root,id),mode=modeOf(m),scored=mode==='weighted',weighted=scored||mode==='KA'
  const active=part===id,picking=active&&props.picking,fx=active&&props.fx
  const pending=useMemo(()=>!fx&&hasFormulaDraft(s,n,id),[s.sampleSections,n.id,id,fx])
  const [folded,fold]=useState(false),[removing,ask]=useState(false)
  const collapsed=folded&&!picking
  const [draft,preview]=useState<Input[]>()
  const list=draft??editableInputs(m)
  const [expanded,expand]=useState<string>()
  const [period,choose]=useState(30)
  const [formatting,format]=useState(false)
  const opts=useMemo(()=>{
    if(active)return props.opts
    if(!id)return all
    const earlier=new Set(root.parts?.slice(0,index).map(v=>v.id))
    return all.filter(o=>!o.part||earlier.has(o.part))
  },[active,all,id,index,root.parts,props.opts])
  const reading=id?reader.part(n.id,id,date):issue?undefined:reader.node(n.id,date)
  const dates=useMemo(()=>range(date,period),[date,period])
  const line=useMemo(()=>id||issue?[]:dates.map(d=>reader.node(n.id,d).value),[reader,n.id,dates,issue,id])
  const color=colors[rootOf(s.tree,n)]
  function update(value:Meter,group?:string){
    props.update(putMeter(root,id,value),group&&id?id+'-'+group:group)
  }
  function change(inputs:Input[],group?:string){
    update(combined(m,inputs,opts),group)
  }
  function removePart(){
    if(!id)return
    try{
      const next=dropPart(root,id)
      if(picking)toggle(id)
      props.update(next)
      if(active)activate()
    }catch(error){warn((error as Error).message);ask(false)}
  }
  function copy(){
    if(!id)return
    try{
      const seed=fresh(),next=promotePart(s.tree,n,id,seed)
      props.commit(next);props.show(seed.id,next)
    }catch(error){warn((error as Error).message)}
  }
  function formula(){
    if(fx)toggle(id)
    else {fold(false);openFx(id)}
  }
  function pick(){
    fold(false)
    if(fx&&showList)showList()
    else if(!fx&&mode==='formula'){openFx(id);showList?.()}
    else toggle(id)
  }
  const formatChoices=['number','minutes','hours','points'] as const
  const title=id?m.label:'Lopputulos'
  const stages=!!root.parts?.length
  const points=id?reader.partValue(n.id,id,date,true):undefined
  const scaleSource=m.scale&&list[0]?.method!=='count'?opts.find(o=>o.source===list[0]?.source):undefined
  const result=m.format==='points'?round(reading?.value)+' / 100':meterText(m,reading?.value)
  return <section className="calc-stage" data-part={id??'final'} data-active={active} data-pick={picking}
      aria-label={stages?title:'Laskutapa'}
      onFocusCapture={e=>{if(!active&&!props.picking&&!e.target.closest('.pick-mode'))activate(id)}}>
    {stages&&<div className="stage-title">
      {id?<><button aria-expanded={!collapsed} className="stage-fold" aria-label={(collapsed?'Avaa ':'Sulje ')+title} onClick={()=>{
        if(picking)toggle(id)
        fold(!collapsed)
      }}><ChevronDown size={16}/>{index!+1}</button>
        {collapsed?<button className="stage-name" onClick={()=>fold(false)}>{title}</button>:
          <input type="text" aria-label={'Välilaskun nimi '+(index!+1)} value={title} maxLength={100}
            placeholder="Välilaskun nimi" onChange={e=>update({...m,label:e.target.value},'name')}/>}</>:
        <h3>Lopputulos</h3>}
      <strong>{result}{m.format!=='points'&&points!=null&&' · '+round(points)+' p'}</strong>
    </div>}
    <div hidden={collapsed} className="stage-body">
      <div className="line fx-top"><h3>Laskutapa</h3>
        <button className="pick-mode" aria-pressed={picking} onClick={pick}><MousePointer2 size={15}/>{picking&&!(fx&&showList)?'Lopeta poiminta':'Poimi lähteitä'}<kbd>P</kbd></button>
      </div>
      <MethodChoices meter={m} editing={fx} change={k=>{if(fx)toggle(id);update(combined(m,list,opts,k))}} open={formula}/>
      {(fx||pending||mode==='formula')&&<FormulaEditor inline active={fx} part={id} open={()=>openFx(id)} n={n} date={date} s={s} opts={opts}
        handle={fx?fxRef:undefined} locate={locate} apply={v=>update(v,'formula')} close={()=>{if(fx)toggle(id)}}/>}
      <div className="line sources-title"><h3>Lähteet <small>{list.length}</small></h3>
        {weighted&&<label className="score-toggle">
          <input type="checkbox" checked={scored} onChange={e=>update(combined(m,list,opts,e.target.checked?'weighted':'KA'))}/>
          Muunna pisteiksi
        </label>}
      </div>
      {weighted&&!!list.length&&<div className="segments weight-strip">{list.map((i,j)=><i key={i.name} style={{width:i.weight+'%',background:tones[j%tones.length]}}/>)}</div>}
      {list.length>0&&<div className={'source-list'+(weighted?' weighted':'')} role="table" aria-label="Laskennan lähteet">
        <div className="source-line source-head" role="row">
          {['Kortti','Tieto','Jakso','Tapa','Arvo'].map(k=><span role="columnheader" key={k}>{k}</span>)}
          {weighted&&<span role="columnheader" className="weight-head">Paino <button className="textbtn" disabled={list.filter(i=>!i.locked).length<2} onClick={()=>change(equalize(list))}>Jaa tasan</button></span>}
          <span role="columnheader" aria-label="Poista"/>
        </div>
        {list.map((item,j)=>{
          const id=item.name
          const src=opts.find(v=>v.source===item.source)
          const owner=treeNode(s.tree,src?.owner)
          const types=src?.part?opts.filter(o=>o.part===src.part):owner?opts.filter(o=>o.owner===owner.id&&(!o.alias||o.source===item.source)):src?[src]:[]
          const measured=reading?.components.find(v=>v.input.name===id)??(!issue?reader.component(item,date,[],n.id):undefined)
          const open=expanded===id
          const useUnit=item.method==='count'?'kpl':src?.unit
          const time=src?.time&&item.method!=='count'?useUnit:undefined
          const value=time&&measured?.value!=null?timeText(measured.value,{unit:time,time:true}):round(measured?.value)
          const extra=item.lag>0||item.invert
          function patch(partial:Partial<Input>,group?:string){
            const updated={...item,...partial}
            change(list.map(r=>r===item?updated:r),group?id+group:undefined)
          }
          function remove(){
            try{change(removeInput(list,j))}catch(e){warn((e as Error).message)}
          }
          function duplicate(){
            if(!src)return
            if(weighted&&list.every(v=>v.locked)){warn('Vapauta paino ennen uuden lähteen lisäämistä.');return}
            const items=addInput(list,src)
            const last=items[items.length-1]
            items[items.length-1]={...item,name:last.name,locked:false,weight:last.weight}
            change(items);expand(last.name)
          }
          const title=src?.title??'Puuttuva lähde'
          const sameName=owner&&s.tree.nodes.some(v=>!v.archived&&v.id!==owner.id&&v.label===title)
          const label=sameName?title+' · '+(owner.calc?'lasku':owner.field?.unit||'kirjaus'):title
          return <Fragment key={id}>
            <div className="source-line" role="row" data-open={open} style={{'--tone':tones[j%tones.length]} as React.CSSProperties}>
              <div role="cell"><button className="source-label" aria-expanded={open} aria-label={'Lähteen asetukset '+id} title={label+' · Asteikko, siirtymä ja jaksot'} onClick={()=>expand(open?undefined:id)}>
                <b>{id}</b><span>{label}</span>{extra?<SlidersHorizontal size={13}/>:<ChevronDown size={13}/>}</button></div>
              <div role="cell" data-label="Tieto"><select aria-label={'Tieto '+id} title={src?.label} value={item.source} onChange={e=>{
                const option=opts.find(v=>v.source===e.target.value)!
                patch({source:option.source,low:option.low,high:option.high})
              }}>
                {types.map(k=><option key={k.source} disabled={k.blocked} value={k.source}>{k.kind}</option>)}
              </select></div>
              <div role="cell" data-label="Jakso">{item.method==='blend'?<button className="action-link" onClick={()=>expand(open?undefined:id)}>Jaksot</button>:
                <label className="period-cell"><Numeric name={'Jakso '+id} value={item.period} min={1} max={365} whole change={period=>patch({period},'period')}/><span>pv</span></label>}</div>
              <div role="cell" data-label="Tapa"><select aria-label={'Laskentatapa '+id} title={intervalNames[item.method]} value={item.method==='mean'&&item.period===1?'day':item.method}
                onChange={e=>{
                  if(e.target.value==='day'){patch({method:'mean',period:1});return}
                  const method=e.target.value as Interval
                  patch({method,period:method==='mean'&&item.period===1?7:item.period})
                  if(method==='blend')expand(id)
                }}>
                <option value="day">Päivän arvo</option>
                {(Object.keys(intervalNames) as Interval[]).map(k=><option key={k} value={k}>{intervalNames[k]}</option>)}
              </select></div>
              <div role="cell" className="source-number" title={value+(time?'':' '+(useUnit??''))+(scored?' → '+round(measured?.scaled)+' p':'')}>
                {value}{!time&&useUnit&&<small>{useUnit}</small>}
              </div>
              {weighted&&<div role="cell" data-label="Paino"><Weight inputs={list} index={j} preview={preview} change={change}/></div>}
              <div role="cell"><button className="delete-source" aria-label={'Poista lähde '+id} onClick={remove}><X size={15}/></button></div>
            </div>
            {open&&<div className="source-settings" role="row"><div role="cell">
              <div className="line"><strong>{id} · {label}</strong><button className="textbtn" onClick={()=>expand(undefined)}>Valmis</button></div>
              <div className="chips">
                {src&&mode!=='score'&&mode!=='raw'&&mode!=='formula'&&<button onClick={duplicate}><Plus size={13}/> Kopioi lähde</button>}
                {windows.map(period=><button key={period} aria-pressed={item.method!=='blend'&&period===item.period}
                onClick={()=>patch({period,method:item.method==='blend'?'mean':item.method})}>{period} pv</button>)}</div>
              {item.method==='blend'&&<WindowCurve date={offset(date,-item.lag)} read={k=>reader.sample(item.source,k,n.id)} mix={item.mix}
                change={mix=>patch({mix},'mix')} format={formatAverage(src?.unit??'')}/>}
              <div className="source-scale">
                <label>Siirto taakse (pv)<Numeric name={'Siirto '+id} value={item.lag} min={0} max={365} whole change={lag=>patch({lag},'lag')}/></label>
                {scored&&<><label>{item.invert?100:0} pistettä<Numeric time={time} name={'Alaraja '+id} value={item.low} change={low=>patch({low},'low')}/></label>
                  <label>{item.invert?0:100} pistettä<Numeric time={time} name={'Yläraja '+id} value={item.high} change={high=>patch({high},'high')}/></label>
                  <button className="action-link" onClick={()=>patch({invert:!item.invert})}>{item.invert?'↘ Laskeva':'↗ Nouseva'}</button></>}
              </div>
              <p>{item.method==='blend'?'Painotetut keskiarvot':item.period+' pv · '+intervalNames[item.method]} · {value} {!time&&useUnit}
                {scored&&' → '+round(measured?.scaled)+' / 100 p'}</p>
            </div></div>}
          </Fragment>
        })}
      </div>}
      <button className="drop-source" onClick={pick}>{picking&&!(fx&&showList)?<><MousePointer2 size={15}/> Lopeta poiminta <kbd>Esc</kbd></>:<><Plus size={16}/> {(mode==='raw'||mode==='score')&&list.length?'Vaihda lähde':'Lisää lähde'} <kbd>P</kbd></>}</button>
      {m.scale&&list.length>0&&<ScaleEditor key={list[0].source} scale={m.scale} unit={list[0].method==='count'?'kpl':scaleSource?.unit??''} field={scaleSource?.time?scaleSource:undefined} measured={reading?.components[0]?.value} change={scale=>update({...m,scale})}/>}
      {scored&&list.some(v=>!v.source.startsWith('score:'))&&<p className="bounds-note">
        {list.filter(v=>!v.source.startsWith('score:')).map(v=>{
          const opt=opts.find(o=>o.source===v.source)
          const bounds=opt?.time&&v.method!=='count'?timeText(v.low,opt)+'–'+timeText(v.high,opt):v.low+'–'+v.high+' '+(v.method==='count'?'kpl':opt?.unit??'')
          return v.name+' · '+bounds+' → '+(v.invert?'100–0':'0–100')+' p'
        }).join('　')}
      </p>}
      {scored?<div className="chips missing-rule"><button aria-pressed={!m.missingZero} onClick={()=>update({...m,missingZero:false})}>Ohita puuttuvat</button>
        <button aria-pressed={!!m.missingZero} onClick={()=>update({...m,missingZero:true})}>Puuttuvasta 0 p</button>
        <small>Asteikko ja siirto rivin nimestä</small></div>:
        !m.scale&&<><button className="textbtn" aria-expanded={formatting} onClick={()=>format(!formatting)}>Tulos · {meterUnit(m)||'Luku'} <ChevronDown size={14}/></button>
          {formatting&&<>
            <div className="chips">{formatChoices.map((v,i)=><button key={v} aria-pressed={m.format===v} onClick={()=>{if(m.format!==v)update({...m,format:v,min:0,max:v==='hours'?24:v==='minutes'?1440:100})}}>{['Luku','Aika · min','Aika · h','Pisteet'][i]}</button>)}</div>
            {m.format!=='points'&&<div className="source-scale stage-range">
              {m.format==='number'&&<label>Yksikkö<input type="text" value={m.unit} onChange={e=>update({...m,unit:e.target.value},'unit')}/></label>}
              <label>0 pistettä<Numeric name="Asteikon alaraja" time={m.format==='number'?undefined:meterUnit(m)} value={m.min} change={min=>update({...m,min},'min')}/></label>
              <label>100 pistettä<Numeric name="Asteikon yläraja" time={m.format==='number'?undefined:meterUnit(m)} value={m.max} change={max=>update({...m,max},'max')}/></label>
            </div>}
            {id&&m.format!=='points'&&<p>Kun poimit pisteet, arvo muunnetaan tällä asteikolla välille 0–100.</p>}
          </>}
        </>}
      {reading?.error&&<p role="alert" className="grid-error">{reading.error}</p>}
      {id?<div className="stage-actions">
        <button className="textbtn stage-copy" onClick={copy} disabled={!m.inputs.length}>Kopioi omaksi kortiksi</button>
        {removing?<><button className="textbtn" onClick={()=>ask(false)}>Peruuta</button><button className="textbtn stage-delete" onClick={removePart}>Vahvista poisto</button></>:
          <button className="textbtn stage-delete" onClick={()=>ask(true)}>Poista välilasku</button>}
      </div>:<div className="preview-result">
        <div className="line"><div><small>{draft?'Tulos päivittyy kun päästät irti':'Esikatselu nykyisillä asetuksilla'}</small><strong>{result}</strong></div><Period n={period} change={choose}/></div>
        <Chart dates={dates} limit={m.format==='points'?100:undefined} lines={[{label:n.label,values:line,color,format:v=>meterText(m,v)}]}/>
      </div>}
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
