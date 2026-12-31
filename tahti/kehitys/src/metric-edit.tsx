import {TimeUnitChoice,TimeBounds} from './time-unit.tsx'
import {minuteFactor} from './model.ts'
import {RowSettings} from './row-settings.tsx'
import {specIssue,defaultRows,rowTemplates} from './rows.ts'
import {TimerForms} from './timer-forms.tsx'
import {instrument,linkedMeters,splitTarget} from './instruments.ts'
import {FormulaEditor,MethodChoices} from './formula-editor.tsx'
import {variables,toNamed} from './named-formula.ts'
import {ScaleEditor} from './scale-editor.tsx'
import {boardOf,onBoard,toggleCard} from './board.ts'
import {combined,pickOptions,modeOf,calculation,emptyMeter,calculated} from './composition.ts'
import {CardPicker,PickBar} from './card-picker.tsx'
import {useLayoutEffect,useState,useRef} from 'react'
import {ArrowUp,ArrowDown,LockKeyhole,LockKeyholeOpen,Archive,X,Check} from 'lucide-react'
import {buttonLike,isBlank,type Data,type Tree,type Node,children,active,path,lineage,treeNode,moveNode,scoreEnabled,replace,append,amountText,evaluate,periodDays,place} from './tree.ts'
import {type Day,areas,titles,localKey} from './model.ts'
import {type Meter,type Input,independent,sources,makeReader,meterText,meterUnit,checkMeter,newInput,letter} from './meters.ts'
import {Factor} from './meter-editor.tsx'
import {distribute,redistribute,level} from './distribution.ts'
import {GoalFields,GoalCurve,quickGoal,maximumGoal} from './goal-controls.tsx'
import {LogRow} from './log-row.tsx'
import {sliderBounds} from './controls.tsx'
import {summaries} from './entries.ts'
import {SymbolIcon} from './history.tsx'
import {SymbolPicker} from './symbols.tsx'
import {required,timed} from './duration.ts'
import {canMark} from './views.ts'
import {ringIds} from './rings.ts'
import {setQuickRing} from './goal-table.ts'
import {Sheet,EditPanel,colors} from './ui.tsx'

const key=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7)
export function fresh(parent?:string):Node{
  const id='own-'+key()
  return {id,label:'',kind:'slider',parent,field:{key:id,label:'',max:10,unit:''},method:'today',independent:true}
}
export function sentence(n:Node){
  if(!n.goal)return ''
  const days=periodDays(n),target=amountText(n,n.goal)
  const amount=n.ceiling!=null?target+' – '+amountText(n,n.ceiling):(n.precise?'Tasan ':n.upper?'Enintään ':'Vähintään ')+target
  if(n.method==='blend')return amount+' eri jaksojen keskiarvoja painottamalla.'
  if(days===1)return amount+' päivässä.'
  return amount+(n.method==='mean'?' keskimäärin päivässä':' yhteensä')+' viimeisen '+days+' päivän aikana, valittu päivä mukaan lukien.'+(n.method==='mean'?' Tyhjät päivät ohitetaan.':'')
}
export function NumberBox({value,label,change,min=0}:{value:number,label:string,change:(v:number)=>void,min?:number}){
  const [typed,set]=useState<string>()
  return <label className="edit-line">{label}<input type="number" step="any" min={min} inputMode="decimal" value={typed??String(value)}
    onFocus={e=>e.currentTarget.select()} onBlur={()=>set(undefined)} onChange={e=>{
      const v=e.currentTarget.valueAsNumber
      set(e.currentTarget.value)
      if(Number.isFinite(v)&&v>=min)change(v)
    }}/></label>
}
export const controls={slider:'Liukusäädin',spread:'Painotettu vaihteluväli',number:'Numero',amount:'− / +',button:'Kyllä / ei',choice:'Valinta',multi:'Monivalinta',timer:'Ajanotto',rows:'Rivikirjaus'}
type Control=keyof typeof controls
export const controlOf=(n:Node):Control=>n.kind==='choice'?n.multi?'multi':'choice':n.control??(n.kind==='group'?'button':n.kind)
function normalize(inputs:Input[],weights=distribute(inputs.map(i=>i.weight))){
  return inputs.map((r,j)=>({...r,weight:weights[j]/10}))
}
export function Calculation({s,date,n,update,issue,guided=false}:{guided?:boolean,s:Data,date:string,n:Node,update:(m:Meter)=>void,issue?:string}){
  const m=n.calc!,options=pickOptions(s,n.id)
  const opts=options.filter(o=>(!o.alias&&!o.blocked)||m.inputs.some(i=>i.source===o.source))
  const [more,expand]=useState(false)
  const [fx,formula]=useState(false)
  const mode=modeOf(m)
  const inputs=m.inputs,weights=distribute(inputs.map(i=>i.weight)),locks=inputs.map(i=>!!i.locked)
  const movable=locks.filter(v=>!v).length
  const get=makeReader(s)
  const read=issue?undefined:get.node(n.id,date)
  const starting=useRef<number[]|undefined>(undefined)
  const scored=children(s.tree,n.id).filter(k=>scoreEnabled(s.tree,k)).map(k=>
    opts.find(o=>!o.blocked&&o.source===(k.calc?.scale?'value:':'score:')+k.id)).filter(o=>!!o)
  function change(list:Input[],method=mode){
    if(method==='score'){update(combined(m,list,opts,method));return}
    const value=calculation(m,method,list)
    const source=opts.find(o=>o.source===list[0]?.source)
    const changedSource=list.length!==inputs.length||list.some((item,i)=>item.source!==inputs[i]?.source)
    const sameUnit=list.every(item=>opts.find(o=>o.source===item.source)?.unit===source?.unit)
    if(source&&(method==='raw'||sameUnit&&['KA','MIN','MAX'].includes(method)&&(method!==mode||changedSource))){
      value.format=source.time&&source.unit==='h'?'hours':source.unit==='min'?'minutes':source.unit==='p'?'points':'number'
      value.unit=source.unit;value.min=source.low;value.max=source.high
    }else if(method!==mode&&['SUMMA','difference','ratio'].includes(method)){
      value.format='number';value.unit=method==='ratio'?'':source?.unit??''
    }
    update({...value,shortcut:method})
  }
  function levelRows(list:Input[]){
    const free=list.filter(v=>!v.locked),sum=list.reduce((v,i)=>v+(i.locked?i.weight:0),0)
    if(!free.length||sum>=100)return normalize(list.map(i=>({...i,locked:false})))
    const ticks=distribute(free.map(i=>i.weight),1000-Math.round(10*sum))
    let i=0
    return list.map(v=>v.locked?v:{...v,weight:ticks[i++]/10})
  }
  const patch=(i:number,item:Input)=>change(inputs.map((v,j)=>j===i?item:v))
  const move=(i:number,v:number)=>update({...m,inputs:normalize(inputs,redistribute(starting.current??weights,locks,i,v))})
  const tones=['#65dcc1','#ffae79','#8cbcf8','#efc56e','#c5a5fc','#f49db4','#b2dc86']
  if(fx)return <Sheet title="Kaavatila" className="formula-sheet" close={()=>formula(false)}>
    <FormulaEditor n={n} date={date} s={s} opts={options} apply={update} close={()=>formula(false)}/>
  </Sheet>
  return <div className="calculator">
    <button aria-label="Kaavatila" className="pick-mode" onClick={()=>formula(true)}>ƒx　Kaavatila</button>
    {!guided&&<><h3>Laskutapa</h3>
    <MethodChoices meter={m} change={k=>change(inputs,k)} open={()=>formula(true)}/>
    {!!scored.length&&<button className="textbtn" onClick={()=>change(normalize(scored.map((r,i)=>newInput(letter(i),r))),'weighted')}>Käytä alakorttien pisteitä ({scored.length})</button>}</>}
    {m.method==='weighted'&&<>
      <div className="line" id="card-weights" tabIndex={-1}><div><strong>Painot · 100 %</strong><small>0 % ei vaikuta tulokseen.</small></div><button className="textbtn" disabled={movable<2} onClick={()=>update({...m,inputs:normalize(inputs,level(weights,locks))})}>Jaa tasan</button></div>
      <div className="segments">{inputs.map((r,i)=><i key={r.name} style={{width:weights[i]/10+'%',background:tones[i%tones.length]}}/>)}</div>
      <div className="share-grid">{inputs.map((item,i)=>{
        const c=tones[i%tones.length],name=opts.find(o=>o.source===item.source)?.label.split(' › ').at(-1)?.replace(' · pisteet','')??'Puuttuu'
        const disabled=locks[i]||movable<2
        return <div key={item.name} className="share-row" style={{'--tone':c} as React.CSSProperties}>
          <span><i/>{item.name} · {name}</span>
          <input aria-label={'Osuus · '+name} type="range" min={0} max={100} step={.1} disabled={disabled} value={weights[i]/10} style={{background:'linear-gradient(90deg, '+c+' '+weights[i]/10+'%, #354d58 '+weights[i]/10+'%)'}}
            onPointerDown={()=>starting.current=weights} onPointerUp={()=>starting.current=undefined} onPointerCancel={()=>starting.current=undefined} onBlur={()=>starting.current=undefined}
            onChange={e=>move(i,e.target.valueAsNumber)}/>
          <label><input aria-label={'Paino · '+name} type="number" step={.1} min={0} max={100} value={weights[i]/10} disabled={disabled} onFocus={e=>e.currentTarget.select()} onChange={e=>move(i,e.target.valueAsNumber)}/>%</label>
          <button className="share-lock" aria-label={'Lukitus · '+name} aria-pressed={locks[i]} disabled={!locks[i]&&movable<2} onClick={()=>patch(i,{...item,locked:!locks[i]})}>{locks[i]?<LockKeyhole size={15}/>:<LockKeyholeOpen size={15}/>}</button>
        </div>
      })}</div>
      <small>Alaraja vastaa nollaa ja yläraja sataa pistettä. Suunnan voi kääntää.</small>
      <div className="chips"><button aria-pressed={!m.missingZero} onClick={()=>update({...m,missingZero:false})}>Ohita puuttuvat</button>
        <button aria-pressed={!!m.missingZero} onClick={()=>update({...m,missingZero:true})}>Puuttuvasta 0 p</button></div>
    </>}
    {mode==='formula'&&<button className="fx-summary" onClick={()=>formula(true)}>{toNamed(m,variables(options))}</button>}
    {m.scale&&inputs.length>0&&<ScaleEditor key={inputs[0].source} scale={m.scale} unit={inputs[0].method==='count'?'kpl':opts.find(o=>o.source===inputs[0]?.source)?.unit??''} measured={read?.components[0]?.value} change={scale=>update({...m,scale})}/>}
    {guided?<>{inputs.map(i=><small key={i.name} className="guide-mapping">{i.name} · {opts.find(o=>o.source===i.source)?.label}</small>)}
      <button className="textbtn" aria-expanded={more} onClick={()=>expand(!more)}>{more?'Sulje lisäasetukset':'Jaksot, lähteet ja asteikot'}</button></>:null}
    {(!guided||more)&&<><h3>Lähteet</h3>
    <small>Jakso on 1–365 päivää. Siirto 1 päättää jakson eiliseen. Tehty-merkinnät saat summalla.</small>
    {inputs.map((r,i)=><div className="formula-source" key={r.name}>
      <small className="source-name">{r.name} · {opts.find(o=>o.source===r.source)?.label}</small>
      <Factor inline date={date} item={r} options={opts} read={k=>issue?undefined:get.sample(r.source,k)} edit={v=>patch(i,v)} mode={m.method} total={100}
        measured={read?.components.find(v=>v.input.name===r.name)?.value}
        remove={inputs.length>1?()=>change(levelRows(inputs.filter((_,j)=>i!==j))):undefined}/>
      {m.method==='weighted'&&<div className="line bounds">
        <NumberBox label="Alaraja" min={-1e9} value={r.low} change={low=>patch(i,{...r,low})}/>
        <NumberBox label="Yläraja" min={-1e9} value={r.high} change={high=>patch(i,{...r,high})}/>
        <button className="textbtn" aria-pressed={r.invert} onClick={()=>patch(i,{...r,invert:!r.invert})}>{r.invert?'↘ Laskeva':'↗ Nouseva'}</button>
      </div>}
    </div>)}
    </>}
    {m.method!=='weighted'&&!m.scale&&<>
      <div className="chips">{(['number','minutes','hours','points'] as const).map((format,i)=><button key={format} aria-pressed={m.format===format} onClick={()=>update({...m,format,min:0,max:format==='hours'?24:format==='minutes'?1440:100})}>{['Luku','Aika · min','Aika · h','Pisteet 0–100'][i]}</button>)}</div>
      {m.format==='number'&&<div className="line"><label className="edit-line">Yksikkö<input type="text" value={m.unit} onChange={e=>update({...m,unit:e.target.value})}/></label>
        <NumberBox label="Asteikon yläraja" value={m.max} change={max=>update({...m,max})}/></div>}
    </>}
    <div className="line calc-result"><span>Valittu päivä</span><strong>{meterText(m,read?.value)}</strong></div>
    {(issue||read?.error)&&<p role="alert">{issue??read?.error}</p>}
  </div>
}

export function controlFields(n:Node,kind:Control,old?:Node,original=n):Partial<Node>{
    const title=n.label.trim(),m=n.calc
    const choice=kind==='choice'||kind==='multi',timer=kind==='timer',button=kind==='button'
    if(kind==='rows'){
      return {calc:undefined,kind:'amount',control:'rows',repeat:undefined,rowSpec:n.rowSpec??defaultRows(),
        field:{key:'rows-'+n.id,label:title,max:10000,unit:n.control==='rows'?n.field!.unit:old?.control==='rows'?old.field!.unit:
          n.rowSpec&&n.field?.key==='rows-'+n.id?n.field.unit:rowTemplates.general.unit},
        options:undefined,multi:undefined,amount:1,goal:undefined,check:false,sliderMax:undefined,stepSize:undefined,
        ...(n.control==='timer'?{timer:false,durationRequired:false}:{})}
    }
    const prev=n.control==='rows'?undefined:!n.calc&&n.field&&n.control!=='timer'&&(old||n.field.unit||n.field.max!==10)?n.field:old?.field&&!old.calc?old.field:undefined
    const fieldKey=isBlank(n)||isBlank(original)?'input-'+n.id:n.id
    const field=timer?{key:prev?.key??fieldKey,label:title,max:1440,unit:'min'}:prev??{key:original.field?.key&&!original.calc&&original.control!=='rows'?original.field.key:fieldKey,label:title,max:timer?1440:kind==='amount'?9999:choice?100:10,unit:timer?'min':kind==='amount'?'kpl':''}
    const options=n.options??[0,50,100].map((value,i)=>({id:key(),value,label:['Vähän','Jonkin verran','Paljon'][i]}))
    return {calc:undefined,kind:button?'button':choice?'choice':kind==='amount'?'amount':'slider',
      field:button?undefined:choice?{...field,time:undefined}:field,options:choice?options:undefined,multi:kind==='multi',
      control:kind==='spread'||kind==='number'||timer||kind==='slider'||kind==='amount'?kind:undefined,amount:field.time&&kind==='amount'?(n.stepSize??n.amount??1):n.amount??1,
      repeat:button||timer||kind==='spread'?undefined:n.repeat,check:button?true:n.check,timer:timer?true:n.timer,durationRequired:timer?true:n.durationRequired,
      goal:button!== (n.kind==='button')||m?undefined:n.goal,sliderMax:undefined,stepSize:field.time?(n.control==='amount'?n.amount:n.stepSize):undefined}
}

export function ValueFields({s,n,frozen,patch,reset,existingRows,isNew}:{isNew:boolean,s:Data,n:Node,frozen:boolean,patch:(p:Partial<Node>)=>void,reset:()=>void,existingRows:boolean}){
  if(n.control==='rows'&&n.rowSpec)return <RowSettings key={n.id} {...{s,n,patch,reset}} existing={existingRows}/>
  const f=n.field,type=controlOf(n),style=f&&!n.calc?sliderBounds(n):undefined
  const factor=f?minuteFactor(f):1
  const minutes=(v:number)=>f?.time?Math.round(v*factor):v
  const raw=(v:number)=>f?.time?Math.round(v)/factor:v
  const suffix=f?.time?' (min)':''
  const amount=type==='amount'
  const step=amount?n.amount??1:style?.step??1
  return <>
        {f&&type!=='timer'&&<>
          {n.kind!=='choice'&&(!frozen||f.unit==='min'||f.unit==='h')&&<TimeUnitChoice field={f} change={unit=>{
            const fresh=unit.time&&!frozen&&(!f.unit||amount&&f.unit==='kpl')&&isNew&&!f.min&&(f.max===10||f.max===9999)
            const max=fresh?720:f.max
            const scale=minuteFactor(unit)
            const delta=(fresh?15:Math.max(1,Math.round(step*scale)))/scale
            patch({field:{...f,...unit,max},...(!unit.time?{}:amount?{amount:delta}:{stepSize:delta})})
          }}/>}
          {!frozen&&<div className="line">{!f.time&&<label className="edit-line">Yksikkö<input type="text" maxLength={16} placeholder="kpl" value={f.unit} onChange={e=>patch({field:{...f,unit:e.target.value}})}/></label>}
            {n.kind!=='choice'&&<NumberBox label={'Vähintään'+suffix} value={minutes(f.min??0)} min={-1e6} change={min=>patch({field:{...f,min:raw(min)}})}/>}
            {n.kind!=='choice'&&<NumberBox label={'Enintään'+suffix} value={minutes(f.max)} min={f.time?1:.001} change={max=>patch({field:{...f,max:raw(max)}})}/>}</div>}
          {(type==='slider'||type==='spread'||type==='number')&&style&&<div className="line">
            {frozen&&type!=='number'&&<NumberBox label={'Asteikon loppu ('+(f.time?'min':f.unit)+')'} value={minutes(style.max)} min={f.time?1:.001} change={v=>patch({sliderMax:Math.min(f.max,raw(v))})}/>}
            <NumberBox label={'Askel'+(suffix||(f.unit?' ('+f.unit+')':''))} value={minutes(style.step)} min={f.time?1:.0001} change={v=>patch({stepSize:raw(v)})}/></div>}
          {type==='amount'&&<NumberBox label={'Yhdellä painalluksella'+suffix} value={minutes(step)} min={f.time?1:.001} change={amount=>patch({amount:Math.min(f.max,raw(amount))})}/>}
          {f.time&&style&&<TimeBounds field={f} min={style.min} max={amount||type==='number'?f.max:style.max} step={step}/>}
          {n.kind==='choice'&&<>
            <small>{n.multi?'Valittujen vaihtoehtojen arvot lasketaan yhteen.':'Yhden valinnan arvo kirjautuu päivälle.'}</small>
            {n.options!.map((o,i)=><div className="line choice-row" key={o.id}><label className="edit-line">Vaihtoehto {i+1}<input type="text" value={o.label} onChange={e=>patch({options:n.options!.map(v=>v===o?{...o,label:e.target.value}:v)})}/></label>
              <NumberBox label="Arvo" value={o.value} change={value=>patch({options:n.options!.map(v=>v===o?{...o,value}:v)})}/>
              <button className="plain" aria-label="Poista vaihtoehto" disabled={n.options!.length<=1} onClick={()=>patch({options:n.options!.filter(v=>v!==o)})}><X size={15}/></button></div>)}
            <button className="textbtn" onClick={()=>patch({options:[...n.options!,{id:key(),label:'',value:1}]})}>＋ Lisää vaihtoehto</button>
          </>}
          {type==='spread'?<small>Siirrä pisteitä sivulle ja muuta niiden painoa vetämällä ylös tai alas. Päivälle jää yksi käyrä ja sen painotettu keskiarvo.</small>:<label className="edit-line" data-panel="repeat">Päivän arvo<select value={n.repeat??''} onChange={e=>{reset();patch({repeat:e.target.value as Node['repeat']||undefined})}}>
            <option value="">Yksi kirjaus · korvaa edellisen</option>
            {Object.entries(summaries).map(([v,label])=><option key={v} value={v}>Monta havaintoa · {label.toLowerCase()}</option>)}
          </select></label>}
          {(type==='number'||type==='amount')&&<label className="row-suggest"><input type="checkbox" checked={!!n.fill} onChange={e=>patch({fill:e.target.checked})}/>Näytä täyttöaste</label>}
          {n.repeat&&<><label className="row-suggest"><input type="checkbox" checked={n.showTime!==false} onChange={e=>patch({showTime:e.target.checked})}/>Näytä kellonaika</label>
            <small>Täytä havainto ja tallenna plussasta. Väkäsestä näet päivän havainnot.</small></>}
          {type==='slider'&&<small>Aloita veto sivulle. Tarkenna siirtämällä sormea ylemmäs tai alemmas. Voit myös napauttaa lukua.</small>}
        </>}
  </>
}

type InputsProps={s:Data,date:string,n:Node,old?:Node,original:Node,patch:(fields:Partial<Node>)=>void,issue?:string,desktop?:boolean}
export function MetricInputs({s,date,n,old,original,patch,issue:resultIssue,desktop}:InputsProps){
  const [trial,tryIt]=useState<Day>({})
  const title=n.label.trim(),f=n.field,m=n.calc,t=s.tree
  const linked=m?[]:linkedMeters(t,n)
  const type=controlOf(n),hasTime=timed(t,n)
  function calcChange(calc:Meter){
    patch({...(calc.scale?{goal:undefined,curve:undefined,curveX:undefined,upper:undefined,ceiling:undefined,precise:undefined}:{}),kind:'group',calc,field:{key:'virtual-'+n.id,unit:meterUnit(calc),max:calc.max,min:calc.min,label:n.label},
      control:undefined,repeat:undefined,check:!m?!!n.plan:n.check})
  }
  function convert(){
    if(desktop||!s.sampleSections||isBlank(n)||old&&isBlank(old)){calcChange(emptyMeter(title));return}
    const opts=sources(s)
    const kids=children(t,n.id).filter(c=>scoreEnabled(t,c)).map(c=>opts.find(o=>o.source==='score:'+c.id)!)
    const presets=opts.filter(v=>v.group==='Tavoitepisteet'&&v.source!=='score:'+n.id)
    const defaults=['score:gym','score:money'].map(id=>presets.find(o=>o.source===id)).filter(o=>!!o)
    const list=kids.length?kids:defaults.length?defaults:presets.length?presets.slice(0,2):[opts[0]]
    calcChange({label:title,method:'weighted',inputs:normalize(list.map((v,i)=>newInput(letter(i),v))),formula:'A',format:'points',unit:'',min:0,max:100})
  }
  function select(kind:Control){
    tryIt({})
    patch(controlFields(n,kind,old,original))
  }
  const frozen=!!old?.field?.area&&!old.calc
  return <>
      {desktop&&<h3>Mistä arvo saadaan?</h3>}
      <div className="chips" role="group" aria-label="Mistä arvo saadaan?"><button aria-pressed={!m&&!isBlank(n)} onClick={()=>(m||isBlank(n))&&select(old&&!old.calc&&!isBlank(old)?controlOf(old):'slider')}>Kirjaan itse</button>
        <button aria-pressed={!!m} disabled={frozen||!!n.source} onClick={()=>!m&&convert()}>Lasketaan</button></div>
      {frozen&&<small>Valmis mittari on käytössä myös tarkassa kirjauksessa. Voit vaihtaa sen säädintä. Tee laskua varten uusi kortti.</small>}
      {!m&&<>
        <h3>Kirjaamistapa</h3>
        <div className="chips">{(Object.keys(controls) as Control[]).map(k=><button key={k} aria-pressed={!isBlank(n)&&type===k} disabled={n.source?k!=='button':frozen&&!['slider','number','amount','spread'].includes(k)}
          onClick={()=>(isBlank(n)||type!==k)&&select(k)}>{controls[k]}</button>)}</div>
        <ValueFields isNew={!old} s={s} n={n} frozen={frozen} patch={patch} existingRows={!!old?.rowSpec} reset={()=>tryIt({})}/>
      </>}

      {!!linked.length&&<label className="edit-line">Lisälukema kortilla<select aria-label="Lisälukema kortilla" value={n.secondary??''} onChange={e=>patch({secondary:e.target.value||undefined})}>
        <option value="">Pelkkä havainto</option>{linked.map(o=><option key={o.id} value={o.id}>{o.label}</option>)}
      </select></label>}
      {m&&!desktop&&<Calculation s={s} date={date} n={n} update={calcChange} issue={resultIssue}/>}
      {!isBlank(n)&&<><h3>Lisätoiminnot</h3>
      <div className="chips">
        {!buttonLike(n)&&type!=='timer'&&<button aria-pressed={!!n.check} onClick={()=>patch({check:!n.check})}>Kuittaus</button>}
        {m&&<button aria-pressed={canMark(n)} onClick={()=>patch({check:!canMark(n)})}>Kuittaus</button>}
        <button aria-pressed={!!n.plan} onClick={()=>patch({plan:!n.plan})}>Aion</button>
      </div>
      {!n.source&&<>
        <h3>Keston seuranta</h3>
        {type==='timer'?<small>Ajanotto mittaa keston ja kuittaa suorituksen.</small>:
          <div className="chips" role="group" aria-label="Keston seuranta">{['Ei käytössä','Valinnainen','Pakollinen'].map((label,i)=>
            <button key={label} aria-pressed={i===(!hasTime?0:required(n)?2:1)} onClick={()=>patch({timer:i>0,durationRequired:i===2})}>{label}</button>)}</div>}
        {hasTime&&<>
          <TimerForms {...{t,n,patch}}/>
          <small>{required(n)?'Kuittaus vaatii keston.':'Voit kuitata myös ilman kestoa.'} Käynnistä Nyt-palkista tai lisää kesto kirjauksen kellosta.</small>
        </>}
      </>}
      {(!m||canMark(n)||hasTime||n.plan)&&<div className="metric-preview"><small>Kokeile kirjausta · ei tallennu</small>
        <div className="log-buttons" key={type+n.repeat}>
          <LogRow preview s={{...s,days:{[date]:trial}}} n={{...n,label:title||'Uusi mittari'}} date={date} save={data=>tryIt(data.days[date]??{})}/>
        </div></div>}
      </>}
  </>
}

export function MetricEdit({store,date,original,cancel,save,pickFirst,derive}:{derive?:(n:Node)=>void,store:Data,date:string,original:Node,cancel:()=>void,save:(t:Tree,n:Node)=>void,pickFirst:boolean}){
  const [base]=useState(()=>independent(store.tree))
  const old=treeNode(base,original.id)
  const [n,set]=useState<Node>(old??original)
  const [picking,pick]=useState<'direct'|'edit'|undefined>(pickFirst?'direct':undefined)
  const anchor=useRef<{el:HTMLElement,top:number}|undefined>(undefined)
  function openPicker(){
    // Newly added weights appear above the source being edited.
    const body=document.querySelector<HTMLElement>('.metric-form>.sheet-body')
    if(body&&body.scrollTop>0){
      const top=body.getBoundingClientRect().top
      const el=Array.from(body.querySelectorAll<HTMLElement>('.formula-source,.metric-section:not(:first-child)'))
        .find(item=>item.getBoundingClientRect().bottom>top)
      if(el&&el.getBoundingClientRect().top<=top+12)anchor.current={el,top:el.getBoundingClientRect().top}
    }
    pick('edit')
  }
  useLayoutEffect(()=>{
    if(picking||!anchor.current)return
    const {el,top}=anchor.current
    anchor.current=undefined
    el.closest('.sheet-body')?.scrollBy(0,Math.round(el.getBoundingClientRect().top-top))
  },[picking])
  const [prefs,arrange]=useState(base)
  const [archive,confirm]=useState(false)
  const ringId='quick-'+n.id
  const existing=base.tracking?.find(c=>c.id===ringId)
  const initialRing=existing&&ringIds(base).includes(ringId)?existing.source.startsWith('score:')?'score':'value':'off'
  const [ring,display]=useState<'off'|'value'|'score'>(initialRing)
  const layout=!old&&n.calc&&!prefs.board?{...prefs,board:boardOf(prefs)}:prefs
  const t=treeNode(layout,n.id)?replace(layout,n):append(layout,n)
  const s={...store,tree:t}
  const title=n.label.trim(),f=n.field,m=n.calc
  const patch=(fields:Partial<Node>)=>set({...n,...fields})
  const siblings=children(t,n.parent)
  const idx=siblings.findIndex(v=>v.id===n.id)
  const changeOrder=(step:number)=>arrange(moveNode(t,treeNode(t,n.id)!,step))
  const scored=scoreEnabled(t,n)
  const resultIssue=m?checkMeter(s,'user-draft',n.id):undefined
  const issue=!title?'Anna kortille nimi.':resultIssue??specIssue(n)??(n.kind==='choice'&&(!n.options?.length||n.options.some(o=>!o.label.trim()))?'Nimeä kaikki vaihtoehdot.':
    n.ceiling!=null&&n.goal&&n.ceiling<n.goal?'Ylärajan on oltava vähintään alarajan suuruinen.':
    n.goal&&maximumGoal(n)<n.goal?'Tavoite ylittää asteikon. Muuta määrää tai jaksoa.':
    f&&!m&&f.max<=(f.min??0)?'Ylärajan on oltava alarajaa suurempi.':undefined)
  function submit(archived=false,separate=false){
    if(issue)return
    const node:Node={...n,archived,changed:localKey(),label:title,field:f&&{...f,label:title,max:n.kind==='choice'?Math.max(1,...(n.options??[]).map(o=>o.value),n.multi?n.options!.reduce((sum,o)=>sum+o.value,0):0):f.max},calc:m&&{...m,label:title,icon:n.icon}}
    let next=replace(t,node)
    next=setQuickRing(next,node,archived?'off':ring==='score'&&!scored?'value':ring)
    if(separate)next=splitTarget({...store,tree:next},node,fresh())
    save(next,treeNode(next,node.id)!)
  }
  const picker=m&&picking&&<CardPicker s={s} n={n} close={()=>picking==='direct'?cancel():pick(undefined)}
    accept={calc=>{set(calculated(n,calc));pick(undefined)}}/>
  if(picker&&picking==='direct')return picker
  const tools=m&&<>
    {m.method==='weighted'&&<button className="textbtn" aria-label="Säädä painoja" onClick={()=>{
      const weights=document.getElementById('card-weights')
      weights?.focus({preventScroll:true});weights?.scrollIntoView({block:'start'})
    }}>Painot</button>}
    <PickBar count={m.inputs.length} open={openPicker}/>
  </>
  const footer=<>{issue&&<small role="status">{issue}</small>}<div className="line"><button className="textbtn" onClick={cancel}>Peruuta</button>
    <button className="primary" disabled={!!issue} onClick={()=>submit()}><Check size={16}/>Tallenna kortti</button></div></>
  return <><EditPanel className="metric-form" title={old?.label||'Uusi kortti'} tools={tools} footer={footer} cancel={cancel}
    dirty={n!==(old??original)||prefs!==base||ring!==initialRing}>
    <div className="metric-section">
      <div className="edit-name">
        <label className="edit-line">Kortin nimi<input type="text" maxLength={70} placeholder="Esim. Kahvi" value={n.label} onChange={e=>patch({label:e.target.value,calc:m&&{...m,label:e.target.value}})}/></label>
        <SymbolPicker compact value={n.icon} choose={icon=>patch({icon})} preview={<SymbolIcon n={n} t={t}/>}/>
      </div>
      {!!derive&&old&&!isBlank(old)&&!old.calc&&<button className="textbtn" disabled={n!==old||prefs!==base||ring!==initialRing}
        aria-label="Luo mittari tästä" onClick={()=>derive(instrument(s,n,fresh()))}>＋ Luo mittari tästä</button>}
      <MetricInputs s={s} date={date} n={n} old={old} original={original} patch={patch} issue={resultIssue}/>
    </div>
    {!m&&!!n.goal&&<div className="metric-section">
      <h3>Aiempi yhdistelmäkortti</h3><small>Erottaminen säilyttää kirjaukset tässä kortissa. Tavoite, pistekäyrä ja pisteitä käyttävät laskut siirtyvät omalle mittarilleen.</small>
      <button className="secondary" disabled={!!issue} onClick={()=>submit(false,true)}>Erota pisteytys ja tallenna</button>
    </div>}
    {!isBlank(n)&&!m?.scale&&!!(m||n.goal)&&<div className="metric-section">
      <div className="line"><h3>Tavoite ja pisteet</h3><button className="textbtn" onClick={()=>n.goal?patch({goal:undefined,upper:false,precise:false,ceiling:undefined}):set(quickGoal(n))}>{n.goal?'Poista tavoite':'＋ Aseta tavoite'}</button></div>
      {n.goal?<><div className="chips">{['Vähintään','Enintään','Tasan','Välillä'].map((v,i)=><button key={v} aria-pressed={i===(n.ceiling!=null?3:n.precise?2:n.upper?1:0)}
        onClick={()=>patch({upper:i===1,precise:i===2,ceiling:i===3?n.goal:undefined})}>{v}</button>)}</div>
        <GoalFields store={s} date={date} n={n} change={set}/>
        {n.ceiling!=null&&<NumberBox label="Tavoitealueen yläraja" value={n.ceiling} change={ceiling=>patch({ceiling})}/>}
        <p className="explain-goal">{sentence(n)}</p></>:<small>{scored?'Laskun tulos antaa suoraan 0–100 pistettä.':'Pelkkä seuranta. Lisää tavoite, jos haluat myös pisteet.'}</small>}
      {scored&&!issue&&<>
        <GoalCurve n={n} store={s} result={evaluate({...s,scoreRules:undefined},n,date)} change={set}/>
        <small>Vaaka-akselilla on {n.upper||n.ceiling||n.precise?'tavoitteen täyttyminen prosentteina':'tulos'}, pystyakselilla osuus sadasta pisteestä.</small>
      </>}
    </div>}
    <div className="metric-section">
      <h3>Paikka ja näkyvyys</h3>
      <label className="edit-line">Sijainti<select value={n.parent??''} onChange={e=>patch({parent:e.target.value||undefined})}>
        <option value="">Ylin taso</option>{t.nodes.filter(v=>active(t,v)&&!lineage(t,v).some(p=>p.id===n.id)).map(v=><option key={v.id} value={v.id}>{path(t,v)}</option>)}</select></label>
      {!n.parent&&<div className="chips">{areas.map(a=><button key={a} aria-label={'Sävy · '+titles[a]} aria-pressed={(n.tone??n.id)===a} onClick={()=>patch({tone:a})}><i style={{background:colors[a]}} className="color-dot"/></button>)}</div>}
      <div className="line"><small>Järjestys {idx+1} / {siblings.length}</small>
        <div className="move-group"><button className="plain" aria-label="Siirrä ylemmäs" disabled={idx===0} onClick={()=>changeOrder(-1)}><ArrowUp size={16}/></button>
          <button className="plain" aria-label="Siirrä alemmas" disabled={idx===siblings.length-1} onClick={()=>changeOrder(1)}><ArrowDown size={16}/></button></div></div>
      <small>Sijainti ei vaikuta pisteisiin. Valitse lähteet laskettavalta kortilta. Havainnot löytyvät plusvalikosta. Mittareiden tulokset lasketaan automaattisesti.</small>
      <label className="tile-check"><input type="checkbox" checked={onBoard(t,n.id)} onChange={()=>arrange({...prefs,board:toggleCard(t,n.id).board})}/>Näytä Tänään-sivulla</label>
      {!isBlank(n)&&<><div className="chips">{(['am','day','home'] as const).map((p,i)=><button key={p} aria-pressed={prefs[p].includes(n.id)} onClick={()=>arrange(place(prefs,p,n.id))}>{['Aamu','Päivä','Päivän tavoitteet'][i]}</button>)}</div>
      <small>Päivän mittari etusivulla</small><div className="chips">{(['off','value','score'] as const).map((v,i)=><button key={v} disabled={v==='score'&&!scored} aria-pressed={ring===v} onClick={()=>display(v)}>{['Ei rengasta','Arvo','Pisteet'][i]}</button>)}</div>
      <small>Arvo näyttää päivän lukeman. Pisteet näyttävät tavoitteen tuloksen asteikolla 0–100.</small>
      </>}
      {old&&<button className="textbtn" onClick={()=>archive?submit(true):confirm(true)}><Archive size={16}/>{archive?'Vahvista arkistointi alakortteineen':'Arkistoi kortti'}</button>}
    </div>
  </EditPanel>{picker}</>
}
