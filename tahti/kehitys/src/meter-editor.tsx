import {intervalNames,type Interval} from './windows.ts'
import {DisplayChoice} from './display-choice.tsx'
import {ringIds,toggleRing,track} from './rings.ts'
import {WindowCurve,WeightPlot,formatAverage} from './window-curve.tsx'
import {offset,timeText} from './model.ts'
import {TimeInput} from './time-unit.tsx'
import {combined,equalize} from './composition.ts'
import {useRef,useState} from 'react'
import {ChevronDown,Plus,X,Activity} from 'lucide-react'
import {type Data,type Tree,round} from './tree.ts'
import {allInputs,timeFormat,type Slot,type Input,type Meter,type SourceOption,descriptor,createMeter,meterKeys,isExtra,slots,slotIcons,slotNames,slotColor,sources,checkMeter,prepare,newInput,makeReader,meterText} from './meters.ts'
import {SymbolPicker,symbolByName} from './symbols.tsx'
import {EditPanel,Gauge} from './ui.tsx'
import {dateLabel} from './model.ts'

const operations:Record<Meter['method'],string>={default:'Oletus',raw:'Yksi arvo',weighted:'Keskiarvo',formula:'Kaava'}
const notes:Record<Slot,string>={power:'Aamun palautuminen sekä kolmen edellisen päivän palautuminen ja kuormitus.',load:'Treenikuorma, työn kuormitus ja koettu stressi.',third:'Kirjattu yöuni verrattuna omaan unitavoitteeseen.'}
const numberValue=(v:number)=>Number.isFinite(v)?v:''
export function Factor({inline,scaled=true,compact=inline,date,read,item,options,edit,remove,mode,total,measured}:{scaled?:boolean,compact?:boolean,inline?:boolean,date:string,read:(k:string)=>number|undefined,item:Input,options:SourceOption[],mode:Meter['method'],total:number,measured?:number,edit:(v:Input)=>void,remove?:()=>void}){
  const [detail,expand]=useState(false)
  const patch=(p:Partial<Input>)=>edit({...item,...p})
  const picked=options.find(o=>o.source===item.source)
  const weight=mode==='weighted'
  const time=picked?.time&&item.method!=='count'?picked:undefined
  const result=time&&measured!=null?timeText(measured,time):round(measured)+' '+(item.method==='count'?'kpl':picked?.unit??'')
  const groups=[...new Set(options.map(o=>o.group))]
  const id=item.name
  return <section className="factor">
    <div className="line">
      <b>{id}</b>
      <select aria-label={'Arvo '+id} value={item.source} onChange={e=>{
        const option=options.find(o=>o.source===e.target.value)!
        patch({source:option.source,low:option.low,high:option.high})
      }}>
        {!picked&&<option value={item.source}>Lähde puuttuu</option>}
        {groups.map(g=><optgroup key={g} label={g}>{options.filter(o=>o.group===g).map(o=>
          <option value={o.source} key={o.source}>{o.label}{o.unit?' ('+o.unit+')':''}</option>)}</optgroup>)}
      </select>
      {remove&&<button className="plain" aria-label={'Poista muuttuja '+id} onClick={remove}><X size={17}/></button>}
    </div>
    {!compact&&<div className="line factor-status">
      <button className="textbtn" aria-expanded={detail} aria-label={'Jakso ja laskenta '+id} onClick={()=>expand(!detail)}>
        {item.method==='blend'?'Painotettu ka.':item.period===1?(item.lag?'Aiempi päivä':'Päivä'):item.period+' pv '+intervalNames[item.method].toLowerCase()}
        {item.lag>0?' · −'+item.lag+' pv':''}<ChevronDown size={14}/>
      </button>
      <small>{result}</small>
    </div>}
    {picked?.group==='Tavoitepisteet'&&measured==null&&<small>Ei vielä pisteitä. Tarkista ryhmän tavoitteet ja kirjaukset.</small>}
    {(compact||detail)&&<><div className="line inputs">
      {compact&&<label className="edit-line">Laskenta<select aria-label={'Laskentatapa '+id} value={item.method} onChange={e=>{
        const method=e.target.value as Interval
        patch(method==='blend'?{method,period:1}:{method})
      }}>{Object.entries(intervalNames).map(([method,name])=><option key={method} value={method}>{name}</option>)}</select></label>}
      {item.method!=='blend'&&<label className="edit-line">Päiviä<input aria-label={'Päiviä '+id} type="number" min={1} max={365} value={numberValue(item.period)} onChange={e=>patch({period:e.target.valueAsNumber})}/></label>}
      <label className="edit-line">{compact?'Siirto (pv)':'Siirrä taakse (pv)'}<input type="number" aria-label={'Siirrä taakse '+id} min={0} max={365} value={numberValue(item.lag)} onChange={e=>patch({lag:e.target.valueAsNumber})}/></label>
    </div>{compact?<small className="factor-value">Tulos · {result}</small>:<div className="chips"><button aria-pressed={item.method==='mean'} onClick={()=>patch({method:'mean'})}>Keskiarvo</button>
      <button aria-pressed={item.method==='sum'} onClick={()=>patch({method:'sum'})}>Summa</button><button aria-pressed={item.method==='blend'} onClick={()=>patch({method:'blend',period:1})}>Painotettu</button>
      {(['min','max','last','median','count'] as Interval[]).map(k=><button key={k} aria-pressed={item.method===k} onClick={()=>patch({method:k})}>{intervalNames[k]}</button>)}</div>}
      {item.method==='blend'&&<WindowCurve date={Number.isInteger(item.lag)&&item.lag>=0&&item.lag<=365?offset(date,-item.lag):date} read={read} mix={item.mix} change={mix=>patch({mix})} format={time?v=>v==null?'–':timeText(v,time):formatAverage(picked?.unit??'')}/>}
      {!inline&&<small>1–365 päivää. Siirto 1 päättää jakson eiliseen. Tehty-merkintöjen määrän saat summalla. Muut kirjauspäivät tuovat nollan.</small>}</>}
    {weight&&!inline&&<><div className="line inputs">
      <label className="edit-line">Paino <small>{round(total?item.weight*100/total:0)} %</small><input type="number" aria-label={'Paino '+id} step="any" min={0} max={100} value={numberValue(item.weight)} onChange={e=>patch({weight:e.target.valueAsNumber})}/></label>
      {scaled&&(['low','high'] as const).map(key=>{
        const label=key==='low'?'Alaraja':'Yläraja'
        const change=(v:number)=>patch({[key]:v})
        return <label key={key} className="edit-line">{label}{time?
          <TimeInput aria-label={label+' '+id} field={time} value={item[key]} change={change}/>:
          <input type="number" aria-label={label+' '+id} step="any" value={numberValue(item[key])} onChange={e=>change(e.target.valueAsNumber)}/>}</label>
      })}
    </div>{scaled&&<div className="chips"><button aria-pressed={!item.invert} onClick={()=>patch({invert:false})}>Suurempi nostaa</button>
      <button aria-pressed={item.invert} onClick={()=>patch({invert:true})}>Suurempi laskee</button></div>}</>}
  </section>
}

const autoCard=(id:string)=>({id:'auto-'+id,source:'meter:'+id,label:'',period:1,method:'mean' as const})
export function MeterEditor({store,date,save,formula=false,source,initialSlot,cancel}:{cancel?:()=>void,initialSlot?:Slot,store:Data,date:string,save:(t:Tree)=>void,formula?:boolean,source?:string}){
  const [slot,pick]=useState<Slot>(()=>formula?'user-'+Date.now().toString(36) as Slot:initialSlot??'power')
  const [tree,set]=useState<Tree>(()=>{
    if(!formula)return store.tree
    const m=createMeter(store)
    const opt=sources(store).find(o=>o.source===source)
    if(opt){
      if(m.inputs[1].source===opt.source)m.inputs[1]={...m.inputs[0],name:'B',weight:60}
      m.inputs[0]={...newInput('A',opt),weight:40}
      if(opt.group!=='Tavoitepisteet'){
        m.formula='A'
        m.inputs.length=1
        m.format=timeFormat(opt)
        m.unit=opt.unit
        m.min=opt.low
        m.max=opt.high
      }
    }
    m.method='formula'
    return track({...store.tree,meters:{...store.tree.meters,[slot]:m}},autoCard(slot),false)
  })
  const s={...store,tree}
  const text=useRef<HTMLTextAreaElement>(null)
  const m=descriptor(s,slot)
  const options=sources(s,slot)
  const keys=meterKeys(s),extra=isExtra(slot)
  const pinned=tree.tracking?.some(c=>c.source==='meter:'+slot&&c.id==='auto-'+slot)
  const usesCard=(id:string)=>tree.nodes.some(n=>n.calc&&allInputs(n.calc).some(i=>i.source==='card:'+id))||keys.some(k=>allInputs(descriptor(s,k)).some(i=>i.source==='card:'+id))
  const usedBy=keys.filter(k=>k!==slot&&allInputs(descriptor(s,k)).some(i=>i.source==='meter:'+slot||(i.source.startsWith('card:')&&tree.tracking?.find(c=>c.id===i.source.slice(5))?.source==='meter:'+slot)))
  const dependencies=tree.nodes.filter(n=>n.calc&&allInputs(n.calc).some(i=>i.source==='meter:'+slot||i.source.startsWith('card:')&&tree.tracking?.find(c=>c.id===i.source.slice(5))?.source==='meter:'+slot))
  const [picked,setPicked]=useState(0)
  const [confirm,ask]=useState(false)
  const issues=keys.map(k=>({slot:k,error:checkMeter(s,k)}))
  const error=issues.find(o=>o.slot===slot&&o.error)??issues.find(o=>o.error)
  const read=makeReader(s)
  const rawMean=m.method==='formula'&&m.shortcut==='KA'
  const mode=rawMean?'weighted':m.method
  const time=m.format==='hours'||m.format==='minutes'?{time:true,unit:m.format==='hours'?'h':'min'}:undefined
  function put(next:Meter){
    set({...tree,meters:{...tree.meters,[slot]:next}})
  }
  function setMeter(p:Partial<Meter>){
    put(rawMean&&p.inputs?combined(m,p.inputs,options,'KA'):{...m,...p})
  }
  const total=m.inputs.reduce((sum,i)=>sum+i.weight,0)
  const letter='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').find(n=>!m.inputs.some(i=>i.name===n))
  const row=error?undefined:read(slot,date)
  const Icon=symbolByName(m.icon??slotIcons[slot])??Activity
  const activate=(k:Slot)=>{pick(k);ask(false)}
  function add(){
    const id:Slot=`user-${Date.now().toString(36)}`
    const custom=createMeter(s)
    set({...tree,meters:{...tree.meters,[id]:custom},tracking:[...tree.tracking??[],autoCard(id)]})
    activate(id)
  }
  function remove(){
    const meters={...tree.meters}
    delete meters[slot]
    set({...tree,meters,tracking:tree.tracking?.filter(c=>c.source!=='meter:'+slot)})
    activate('power')
  }
  const insert=(token:string)=>{
    const ta=text.current
    if(!ta)return
    const a=ta.selectionStart,b=ta.selectionEnd
    const result=m.formula.slice(0,a)+token+m.formula.slice(b)
    if(result.length>500)return
    setMeter({formula:result})
    requestAnimationFrame(()=>{ta.focus({preventScroll:true});ta.setSelectionRange(a+token.length,a+token.length)})
  }
  function apply(){
    if(error){pick(error.slot);return}
    const meters={...tree.meters}
    for(const slot of keys){
      const metric=meters[slot]
      if(metric)meters[slot]={...metric,label:metric.label.trim(),inputs:metric.inputs.map(i=>({...i,weight:Number.isFinite(i.weight)?i.weight:1,low:Number.isFinite(i.low)?i.low:0,high:Number.isFinite(i.high)?i.high:100}))}
    }
    if(formula){
      const combined=track({...store.tree,meters:{...store.tree.meters,[slot]:meters[slot]}},autoCard(slot),ringIds(tree).includes('auto-'+slot))
      save(combined)
    }else save({...tree,meters})
  }
  const style={'--accent':slotColor[slot]??'var(--mint)'} as React.CSSProperties
  const content=<>
    {!formula&&!initialSlot&&<><div className="ring-tabs">
      {slots.map((k,i)=>{
        const metric=descriptor(s,k),Icon=symbolByName(metric.icon??slotIcons[k])??Activity
        const current=error?undefined:read(k,date)
        return <button aria-pressed={k===slot} key={k} aria-label={'Rengas '+(i+1)} onClick={()=>activate(k)} style={{'--tone':slotColor[k]} as React.CSSProperties}>
          <Gauge size={43} value={current?.gauge} color={slotColor[k]}><Icon size={19}/></Gauge>
          <strong>{meterText(metric,current?.value)}</strong><small>{metric.label||'Rengas '+(i+1)}</small>
        </button>
      })}
    </div>
    <div className="chips own-meters">{keys.filter(isExtra).map(k=><button key={k} aria-pressed={slot===k} onClick={()=>activate(k)}>{descriptor(s,k).label||'Uusi mittari'}</button>)}
      <button onClick={add} className="add-own"><Plus size={15}/> Lisää oma mittari</button>
    </div>
    </>}
    <div key={slot}>
      <div className={cancel?'edit-name':undefined}>
        <label className="edit-line">Mittarin nimi<input type="text" maxLength={extra?45:24} placeholder={extra?"Esim. Valmius":slotNames[slot]} value={m.label} onChange={e=>setMeter({label:e.target.value})}/></label>
        <SymbolPicker compact={!!cancel} value={m.icon} preview={<Icon size={19}/>} choose={icon=>setMeter({icon})}/>
      </div>
      {extra&&!formula&&<div className="line switch-kind"><span>Oma kortti</span><div className="chips"><button aria-pressed={!!pinned} disabled={pinned&&usesCard('auto-'+slot)} onClick={()=>set({...tree,tracking:pinned?tree.tracking?.filter(c=>c.id!=='auto-'+slot):[...tree.tracking??[],autoCard(slot)]})}>{pinned?'Etusivulla':'Näytä etusivulla'}</button></div></div>}
      {extra&&pinned&&<DisplayChoice ring={ringIds(tree).includes('auto-'+slot)} change={v=>set(toggleRing(tree,'auto-'+slot,v))}/>}
      <h4>Laskutapa</h4>
      <div className="chips meter-mode">{(Object.keys(operations) as Meter['method'][]).filter(k=>!extra||k!=='default').map(k=><button key={k} aria-pressed={mode===k} onClick={()=>{if(k!==mode)put(prepare(s,slot,k,{...m,shortcut:undefined,weightedMean:undefined}))}}>{operations[k]}</button>)}</div>
      {mode==='default'?<p className="sub">{notes[slot]}</p>:<>
        {mode==='weighted'&&<label className="tile-check"><input type="checkbox" checked={!rawMean}
          onChange={e=>put(combined(m,m.inputs,options,e.target.checked?'weighted':'KA'))}/>Muunna pisteiksi</label>}
        <p className="sub">{rawMean?'Keskiarvo käyttää lähteiden omia arvoja. Painot määrittävät niiden osuudet.':mode==='weighted'?'Kukin arvo muunnetaan asteikolle 0–100. Puuttuvat arvot jäävät pois, ja painot jaetaan muiden kesken.':
          mode==='formula'?'Valitse muuttujille lähteet. Käytä kaavassa niiden kirjaimia.':'Näytä yhden kirjauksen, tavoitteen tai toisen renkaan arvo.'}</p>
        {mode==='formula'&&<>
          <label className="edit-line formula-label">Kaava<textarea aria-label="Laskukaava" maxLength={500} spellCheck={false} ref={text} value={m.formula} onChange={e=>setMeter({formula:e.target.value})}/></label>
          <div className="chips formula-keys named-keys">{m.inputs.map(i=>{
            const o=options.find(q=>q.source===i.source)
            return <button key={i.name} aria-label={'Lisää kaavaan '+i.name} onClick={()=>insert(i.name)}><b>{i.name}</b> {o?.label.split(' › ').at(-1)??'–'}</button>
          })}</div>
          <div className="chips formula-keys">{['+','−','×','/','(',')',';'].map(k=>
            <button key={k} aria-label={'Lisää kaavaan '+k} onClick={()=>insert(k)}>{k}</button>)}</div>
          <details className="formula-guide"><summary>Kaavaohje ja esimerkit</summary>
            <p>Viittaa arvoihin kirjaimilla. Käytä desimaalipilkkua tai -pistettä. Erota funktion arvot puolipisteellä.</p>
            <code>0,6 * A + 0,4 * B</code><code>JOS(B = 0; 0; A / B)</code><code>RAJAA(A - B; 0; 100)</code>
            <p>Funktioita ovat MIN, MAX, SUMMA, KA, PYÖRISTÄ, ITSEISARVO, RAJAA, JOS ja JOSPUUTTUU. Vertailuun käyvät =, &lt;&gt;, &lt;, &gt;, &lt;= ja &gt;=.</p>
            <p>Tyhjä arvo jättää tuloksen avoimeksi. Käytä esimerkiksi JOSPUUTTUU(A; 0), jos haluat tilalle nollan. Nollalla jako jättää tuloksen avoimeksi.</p>
          </details>
        </>}
        {mode==='weighted'&&m.inputs.length>1&&<div className="factor-curve">
          <div className="line"><h4>Arvojen painot</h4><button className="textbtn" onClick={()=>setMeter({inputs:equalize(m.inputs)})}>Jaa tasan</button></div>
          <div className="weight-scroll">
            <div style={{minWidth:m.inputs.length*38+'px'}}>
              <WeightPlot labels={m.inputs.map(i=>i.name)} mix={m.inputs.map(i=>Number.isFinite(i.weight)?Math.min(100,i.weight):0)} prefix="Käyräpaino "
                picked={picked} pick={setPicked} change={values=>setMeter({inputs:m.inputs.map((i,j)=>({...i,weight:values[j]}))})}/>
            </div>
          </div>
          <div className="weight-key">{m.inputs.map(i=><div key={i.name} className="line"><strong>{i.name}</strong><span>{options.find(o=>o.source===i.source)?.label.split(' › ').at(-1)??'–'}</span><b>{round(total?100*i.weight/total:0)} %</b></div>)}</div>
        </div>}
        {mode!=='raw'&&<h4>Muuttujat</h4>}
        {m.inputs.map(i=><Factor key={i.name} compact={!!cancel} date={date} read={k=>read.sample(i.source,k)} item={i} mode={mode} scaled={!rawMean} options={options} total={total}
          measured={row?.components.find(c=>c.input===i)?.value}
          edit={v=>{
            const opt=options.find(o=>o.source===v.source)
            const raw=mode==='raw'&&i.source!==v.source&&opt?{format:timeFormat(opt),unit:opt.unit,min:opt.low,max:opt.high}:{}
            setMeter({...raw,inputs:m.inputs.map(old=>old.name===v.name?v:old)})
          }}
          remove={mode==='raw'||m.inputs.length<2?undefined:()=>setMeter({inputs:m.inputs.filter(v=>v!==i)})}/>)}
        {mode!=='raw'&&letter&&<button className="textbtn add-variable" onClick={()=>setMeter({inputs:[...m.inputs,newInput(letter,options.find(o=>o.group==='Kirjaukset'&&!m.inputs.some(i=>i.source===o.source))??options[0])]})}><Plus size={16}/> Lisää muuttuja</button>}
        {(mode!=='weighted'||rawMean)&&<>
          <h4>Tuloksen esitys</h4>
          <div className="chips">{(['points','number','minutes','hours'] as const).map((format,i)=><button key={format} aria-pressed={m.format===format} onClick={()=>setMeter({format,min:0,max:format==='hours'?8:format==='minutes'?480:100})}>{['Pisteet','Luku','Aika · min','Aika · h'][i]}</button>)}</div>
          {m.format!=='points'&&<div className="line inputs">
            {m.format==='number'&&<label className="edit-line">Yksikkö<input type="text" maxLength={10} value={m.unit} onChange={e=>setMeter({unit:e.target.value})}/></label>}
            {(['min','max'] as const).map(k=>{
              const change=(v:number)=>setMeter({[k]:v})
              return <label key={k} className="edit-line">{k==='min'?'Tyhjä rengas':'Täysi rengas'}
                {time?<TimeInput field={time} value={m[k]} change={change}/>:
                <input type="number" step="any" value={numberValue(m[k])} onChange={e=>change(e.target.valueAsNumber)}/>}</label>
            })}
          </div>}
          {m.format==='points'&&<small>Pistemäärä rajataan välille 0–100. Valitse Luku, jos haluat näyttää tuloksen ilman tätä rajausta.</small>}
        </>}
      </>}
      {formula?null:extra?usedBy.length||dependencies.length?<p className="sub">Käytössä myös mittarissa {[...usedBy.map(k=>descriptor(s,k).label),...dependencies.map(n=>n.label)].join(', ')}.</p>:
        <><button className="textbtn reset-meter" onClick={()=>ask(!confirm)}>Poista mittari</button>
        {confirm&&<><p className="sub">Mittari ja sen omat seurantakortit poistuvat. Alkuperäiset kirjaukset säilyvät.</p>
         <button className="danger" onClick={remove}>Poista mittari ja kortit</button></>}</>:
        <button className="textbtn reset-meter" onClick={()=>set({...tree,meters:{...tree.meters,[slot]:undefined}})}>Palauta oletus · {slotNames[slot]}</button>}
    </div>
    {!extra&&<section className="meter-purpose">
      <h4>Päivän tilanne</h4>
      <div className="chips"><button aria-pressed={!tree.general} onClick={()=>set({...tree,general:false})}>Hyvinvointi</button>
        <button aria-pressed={!!tree.general} onClick={()=>set({...tree,general:true})}>Yleinen seuranta</button></div>
      {tree.general?<><p className="sub">Piilottaa hyvinvointiohjeet ja erilliset treeni- ja unikatsaukset. Renkaat ja omat kirjauksesi säilyvät.</p>
        <label className="edit-line">Otsikko<input type="text" placeholder="Oma päivä" value={tree.headline??''} maxLength={32} onChange={e=>set({...tree,headline:e.target.value})}/></label>
        <label className="edit-line">Päivän teksti<input type="text" maxLength={120} placeholder="Pienetkin askeleet näkyvät ajan mittaan." value={tree.caption??''} onChange={e=>set({...tree,caption:e.target.value})}/></label></>:
        <p className="sub">Päivän ohje käyttää kahta ensimmäistä rengasta, kun ne kuvaavat voimavaroja ja kuormitusta oletusnimillä ja pisteasteikolla.</p>}
    </section>}
  </>
  const footer=<>
      {error?<p role="alert">{isExtra(error.slot)?descriptor(s,error.slot).label||'Oma mittari':'Rengas '+(keys.indexOf(error.slot)+1)} · {error.error}</p>:
        <div className="line preview-value"><small>{dateLabel(date)} · {row?.error??(row?.value==null?'Odottaa kirjauksia':m.label)}</small><b>{meterText(m,row?.value)}</b></div>}
      <div className={cancel?'line':undefined}>
        {cancel&&<button className="textbtn" onClick={cancel}>Peruuta</button>}
        <button className={cancel?'primary':'primary full'} onClick={apply}>{error&&error.slot!==slot?'Tarkista mittari '+(keys.indexOf(error.slot)+1):formula?'Tallenna kaavakortti':'Tallenna mittarit'}</button>
      </div>
  </>
  if(cancel)return <EditPanel className="meter-editor" title={descriptor(store,slot).label||'Mittari'} footer={footer} cancel={cancel} dirty={tree!==store.tree}>
    <div style={style}>{content}</div>
  </EditPanel>
  return <div className="meter-editor" style={style}>{content}<div className="quick-bottom">{footer}</div></div>
}
