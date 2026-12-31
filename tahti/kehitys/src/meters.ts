import {fieldSource,fieldValue} from './rows.ts'
import {part,spreadItem,spreadNames} from './spread.ts'
import {dayTime,timed} from './duration.ts'
import {ringIds} from './rings.ts'
import {type Interval,validMix,rolling} from './windows.ts'
import {clamp,duration,num,offset,scores} from './model.ts'
import {isBlank,type Data, type Tree,allocation,markKey,active,buttonLike,path,rawValue,dailyRules,evaluate,scoreEnabled,periodDays} from './tree.ts'
import {advice,morning} from './insights.ts'
import {type Scale,validScale,pointsAt} from './scoring.ts'
import {parseFormula,type RowColumn} from './formula.ts'

export const slots=['power','load','third'] as const
export type Slot=typeof slots[number]|`user-${string}`
export const isExtra=(k:Slot)=>k.startsWith('user-')
export const meterKeys=(s:Data):Slot[]=>[...slots,...(Object.keys(s.tree.meters??{}) as Slot[]).filter(k=>isExtra(k)&&!!s.tree.meters?.[k])]
export type Input={
  locked?:boolean,name:string,source:string,period:number,lag:number,mix?:number[],method:Interval,
  low:number,high:number,invert:boolean,weight:number
}
export type MeterPart={id:string,label:string,calc:Meter}
export type Meter={
  parts?:MeterPart[]
  // Older KA formulas have dormant weights. Only an explicit edit enables raw weights.
  weightedMean?:boolean
  scale?:Scale
  shortcut?:string,missingZero?:boolean,label:string,icon?:string,method:'default'|'raw'|'weighted'|'formula',inputs:Input[],formula:string,
  format:'points'|'number'|'minutes'|'hours',unit:string,min:number,max:number
}
export const allInputs=(m:Meter)=>m.parts?.length?[...m.inputs,...m.parts.flatMap(p=>p.calc.inputs)]:m.inputs
export const localPart=(source:string)=>/^localp?:/.test(source)?source.slice(source.indexOf(':')+1):undefined
export type Meters=Partial<Record<Slot,Meter>>
export type SourceOption={time?:boolean,source:string,label:string,unit:string,low:number,high:number,group:string}
export const slotNames:Record<Slot,string>={power:'Voimavarat',load:'Kuormitus',third:'Yöuni'}
export const slotIcons:Record<Slot,string>={power:'Voimavarat',load:'Kuormitus',third:'Uni'}
export const slotColor:Record<Slot,string>={power:'#63dcc0',load:'#ff986a',third:'#9abfff'}
const templates:Record<Slot,string>={power:'A * 0,5 + B * 0,25 + C * 0,25',load:'A * 0,5 + B * 0,2 + C * 0,3',third:'A'}
export function descriptor(s:Data,key:Slot):Meter{
  const fallback:Meter={label:slotNames[key]??'Oma mittari',method:'default',inputs:[],formula:templates[key]??'A',
    format:key==='third'?'minutes':'points',unit:'',min:0,max:key==='third'?s.prefs.goals.sleep:100}
  const custom=s.tree.meters?.[key]
  return custom?.method==='default'?{...fallback,label:custom.label,icon:custom.icon}:custom??fallback
}
export function sources(s:Data,current?:Slot):SourceOption[]{
  const options:SourceOption[]=[]
  const group='Kirjaukset'
  for(const n of s.tree.nodes){
    if(isBlank(n))continue
    const archived=!active(s.tree,n)
    const field=n.field

    const unit=n.repeat==='count'&&field?.time?'kpl':field?.unit??'pv'
    const time=n.repeat!=='count'&&(field?.time||n.control==='timer'||field?.key==='sleep'||undefined)
    const high=n.control==='rows'?10:field?.key==='sleep'?480:n.kind==='amount'?Math.max(n.amount??1,1):
      n.kind==='choice'?Math.max(1,n.multi?n.options!.reduce((sum,o)=>sum+o.value,0):Math.max(...n.options!.map(o=>o.value))):field?.max??1
    const label=path(s.tree,n)
    const srcGroup=archived?'Arkisto':buttonLike(n)?'Tehty-merkinnät':group
    if(!n.source&&(!n.calc||n.plan||n.check))options.push({source:n.id,label:n.calc?label+' · tehty':n.control==='spread'?label+' · Painotettu keskiarvo':label,time,unit:n.calc?'pv':unit,low:n.calc?0:field?.min??0,high:n.calc?1:high,group:srcGroup})
    if(n.control==='rows'&&n.rowSpec){
      for(const f of n.rowSpec.fields)options.push({source:fieldSource(n.id,f),label:label+' · '+f.label,unit:f.unit,time:f.time,
        low:f.min,high:f.max,group:archived?'Arkisto':'Rivikirjaukset'})
    }
    if(n.control==='spread'&&field&&!n.calc){
      for(const [key,name] of Object.entries(spreadNames)){
        const weight=key.startsWith('weight'),width=key==='rangeWidth',low=field.min??0
        options.push({source:key+':'+n.id,label:label+' · '+name,unit:weight?'%':unit,time:!weight&&time,
          low:weight||width?0:low,high:weight?100:width?field.max-low:field.max,group:archived?'Arkisto':'Painotettu vaihteluväli'})
      }
    }
    if(n.calc)options.push({source:'value:'+n.id,label:label+(n.calc.scale?' · pisteet':' · arvo'),unit:meterUnit(n.calc),time:isTime(n.calc),low:n.calc.min,high:n.calc.max,group:'Lasketut arvot'})
    if(n.goal){
      const scoredUnit=n.kind==='button'&&(n.method==='mean'||n.method==='blend')?'%':unit
      options.push({source:'total:'+n.id,label:label+' · toteuma',unit:scoredUnit,time,low:0,high:n.goal,group:'Tavoitejakson toteumat'},
        {source:'rate:'+n.id,label:label+' · täyttymisaste',unit:'%',low:0,high:100,group:'Täyttymisasteet'},
        {source:'target:'+n.id,label:label+' · tavoite',unit:scoredUnit,time,low:0,high:n.goal,group:'Tavoitemäärät'})
    }
    if(!n.source&&timed(s.tree,n)){
      options.push({source:'time:'+n.id,label:label+' · kesto',unit:'min',time:true,low:0,high:60,group:'Ajanotto'},
        {source:'runs:'+n.id,label:label+' · suorituskerrat',unit:'kpl',low:0,high:5,group:'Ajanotto'},
        {source:'avgtime:'+n.id,label:label+' · keskikesto',unit:'min',time:true,low:0,high:60,group:'Ajanotto'})
    }
    if(!n.source&&(!buttonLike(n)&&(n.plan||n.check||timed(s.tree,n))||n.calc&&!n.plan&&!n.check&&timed(s.tree,n)))
      options.push({source:'done:'+n.id,label:label+' · tehty',unit:'pv',low:0,high:1,group:'Tehty-merkinnät'})
    if(n.repeat)options.push({source:'visits:'+n.id,label:label+' · havaintoja',unit:'kpl',low:0,high:10,group:'Havaintomäärät'})
    if(n.plan)options.push({source:'intent:'+n.id,label:label+' · aikomus',unit:'pv',low:0,high:1,group:'Aikomukset'})
    if(n.kind==='group'&&!n.independent||scoreEnabled(s.tree,n))options.push({source:'score:'+n.id,label:label+' · pisteet',unit:'p',low:0,high:100,group:archived?'Arkisto':'Tavoitepisteet'})
  }
  for(const key of meterKeys(s))if(key!==current){
    const metric=descriptor(s,key)
    options.push({source:'meter:'+key,label:metric.label,unit:meterUnit(metric),time:isTime(metric),low:metric.min,high:metric.max,group:isExtra(key)?'Omat mittarit':'Muut renkaat'})
  }
  if(current)for(const card of s.tree.tracking??[]){
    if(card.id.startsWith('quick-')&&!s.tree.nodes.some(n=>n.calc&&allInputs(n.calc).some(i=>i.source==='card:'+card.id))&&!meterKeys(s).some(k=>allInputs(descriptor(s,k)).some(i=>i.source==='card:'+card.id)))continue
    const o=options.find(v=>v.source===card.source)
    if(!o)continue
    const rate=o.group==='Tehty-merkinnät'
    const label=(card.label||o.label)+' · '+(card.method==='blend'?'painotettu':card.period+' pv')
    options.push({source:'card:'+card.id,label,time:o.time,unit:rate?'%':o.unit,low:o.low,high:rate?100:o.high,group:'Keskiarvokortit'})
  }
  for(const [id,label,high] of [['physical','Treenikuorma (min × RPE)',600],['recovery','Palautuminen',100],['load','Kuormitus',100],['power','Voimavarat',100]] as const){
    options.push({source:'base:'+id,label:label+' · oletus',unit:id==='physical'?'':'p',low:0,high,group:'Valmiit laskut'})
  }
  return options
}
export function newInput(name:string,option:SourceOption):Input{
  return {name,source:option.source,period:1,lag:0,method:'mean',weight:1,low:option.low,high:option.high,invert:false}
}
export const isTime=(m:Meter)=>m.format==='hours'||m.format==='minutes'
export const timeFormat=(opt?:SourceOption):Meter['format']=>opt?.time&&opt.unit==='h'?'hours':opt?.time||opt?.source==='field-sleep'?'minutes':'number'
export const meterUnit=(m:Meter)=>m.format==='hours'?'h':m.format==='minutes'?'min':m.format==='points'?'p':m.unit
export function meterText(m:Meter,value?:number){
  if(value==null)return '–'
  if(isTime(m))return (value<0?'−':'')+duration(Math.round(Math.abs(value)*(m.format==='hours'?60:1)))
  return m.format==='points'?num(Math.round(value*10)/10)+' / 100':(num(value)+' '+m.unit).trim()
}
export function prepare(s:Data,key:Slot,method:Meter['method'],old:Meter):Meter{
  if(method==='default')return {...descriptor({...s,tree:{...s.tree,meters:undefined}},key),label:old.label,icon:old.icon}
  const available=sources(s,key)
  // Legacy shortcuts need their original fields. Never map a missing field to an unrelated card.
  const fields=key==='power'?['field-sleep','field-quality','field-energy']:key==='load'?['field-strain','field-stress']:['field-sleep']
  if(!old.inputs.length&&!fields.every(src=>available.some(o=>o.source===src))){
    const first=available.find(o=>o.group==='Kirjaukset')??available.find(o=>o.source==='base:'+key)??available[0]
    return {...old,method,formula:'A',inputs:[{...newInput('A',first),weight:100}],
      ...(method==='weighted'?{min:0,max:100,format:'points' as const,unit:''}:{min:first.low,max:first.high,format:timeFormat(first),unit:first.unit})}
  }
  const input=(name:string,src:string,weight:number,period=1,lag=0)=>({...newInput(name,available.find(o=>o.source===src)!),period,weight,lag})
  const inputs=old.inputs.length?old.inputs:key==='power'?[input('A','field-sleep',50,3),input('B','field-quality',25),input('C','field-energy',25)]:
    key==='load'?[input('A','base:physical',50),input('B','field-strain',20),input('C','field-stress',30)]:[input('A','field-sleep',100)]
  if(method==='raw'){
    const first=inputs[0]
    const opt=available.find(o=>o.source===first.source)
    return {...old,method,inputs:[first],formula:first.name,min:first.low,max:first.high,unit:opt?.unit??'',format:timeFormat(opt)}
  }
  const formula=old.method!=='default'?old.formula:key==='power'?'MIN(100; A / 480 * 100) * 0,5 + (B - 1) * 6,25 + (C - 1) * 6,25':
    key==='load'?'MIN(50; A / 12) + B * 2 + C * 3':'A'
  if(method==='weighted')return {...old,method,inputs,formula,min:0,max:100,format:'points',unit:''}
  return {...old,method,inputs,formula}
}
export function createMeter(s:Data):Meter{
  const opts=sources(s)
  const scored=opts.filter(o=>o.group==='Tavoitepisteet')
  const first=scored.find(o=>o.source==='score:gym')??scored[0]??opts[0]
  const second=scored.find(o=>o.source==='score:money')??scored[1]??opts[1]
  return {method:'weighted',label:'',icon:'Mittari',formula:'A * 0,4 + B * 0,6',
    inputs:[{...newInput('A',first),weight:40},{...newInput('B',second),weight:60}],format:'points',min:0,max:100,unit:''}
}
function validInputs(m:Meter){
  if(m.method==='default'||!m.inputs.length)return []
  if(m.method==='formula'){
    const {used}=parseFormula(m.formula,m.inputs.map(i=>i.name))
    return m.inputs.filter(i=>used.has(i.name))
  }
  return m.inputs
}
export function independent(t:Tree):Tree{
  if(t.nodes.every(n=>n.independent))return t
  return {...t,nodes:t.nodes.map(node=>{
    if(node.independent)return node
    const n={...node,independent:true}
    if(n.kind!=='group'||n.calc)return n
    const rows=allocation(t,n.id)
    if(!rows.length)return {...n,kind:'button' as const}
    const inputs=rows.map(({node:ch,fraction},i)=>({...newInput(letter(i),{label:ch.label,group:'',source:'score:'+ch.id,low:0,high:100,unit:'p'}),weight:fraction*100,locked:ch.locked}))
    const calc:Meter={method:'weighted',inputs,format:'points',formula:'A',label:n.label,unit:'',min:0,max:100,missingZero:true}
    return {...n,calc,check:true,field:{key:'virtual-'+n.id,max:100,unit:'p',label:n.label}}
  })}
}
export const letter=(i:number)=>i<26?String.fromCharCode(65+i):'X'+(i+1)
function ensureAcyclic(s:Data,slot:string,trail:string[]=[],seen=new Set<string>()){
  if(seen.has(slot))return
  if(trail.includes(slot))throw Error('Kehäviittaus. Mittari ei voi riippua omasta tuloksestaan.')
  const n=slot.startsWith('value:')?s.tree.nodes.find(n=>n.id===slot.slice(6)):undefined
  const m=slot.startsWith('value:')?n?.calc:descriptor(s,slot as Slot)
  if(!m&&n?.kind==='group'&&!n.independent)for(const ch of allocation(s.tree,n.id))ensureAcyclic(s,'value:'+ch.node.id,[...trail,slot],seen)
  for(const input of m?[...validInputs(m),...(m.parts??[]).flatMap(p=>validInputs(p.calc))]:[]){
    const edge=input.source.startsWith('card:')?s.tree.tracking?.find(c=>c.id===input.source.slice(5))?.source:input.source
    if(edge&&/^(value|score|total|rate):/.test(edge))ensureAcyclic(s,'value:'+edge.split(':')[1],[...trail,slot],seen)
    if(edge?.startsWith('meter:'))ensureAcyclic(s,edge.slice(6) as Slot,[...trail,slot],seen)
  }
  seen.add(slot)
}
// Part identifiers are local to the card. The order makes the local graph acyclic by construction.
export function partIssue(m:Meter){
  if(m.parts!=null&&!Array.isArray(m.parts))return 'Tarkista välilaskut.'
  const ids=new Set<string>(),names=new Set<string>()
  const invalidRef=(i:Input)=>{
    const id=localPart(i.source)
    return id!=null&&!ids.has(id)
  }
  for(const p of m.parts??[]){
    if(!p||typeof p.id!=='string'||!p.id||p.id.includes(':')||ids.has(p.id)||!p.calc||p.calc.parts!=null||
      typeof p.calc.label!=='string'||!Array.isArray(p.calc.inputs)||!['raw','weighted','formula'].includes(p.calc.method))return 'Tarkista välilaskun tiedot.'
    const name=typeof p.label==='string'&&p.label.trim().toLocaleLowerCase('fi')
    if(!name||names.has(name))return 'Anna jokaiselle välilaskulle oma nimi.'
    if(p.calc.inputs.some(invalidRef))return 'Välilasku voi käyttää vain sitä edeltäviä välilaskuja.'
    ids.add(p.id);names.add(name)
  }
  if(m.inputs.some(invalidRef))return 'Vaihda puuttuva välilasku.'
}
export function checkMeter(s:Data,slot:Slot,calcId?:string,partId?:string){
  const m=calcId?s.tree.nodes.find(n=>n.id===calcId)?.calc:descriptor(s,slot)
  if(!m?.label.trim())return 'Anna mittarille nimi.'
  if(!calcId&&meterKeys(s).some(k=>k!==slot&&descriptor(s,k).label.trim().toLocaleLowerCase('fi')===m.label.trim().toLocaleLowerCase('fi')))return 'Valitse eri nimi kuin toisella mittarilla.'
  const local=partIssue(m)
  if(local)return local
  if(partId&&!m.parts?.some(p=>p.id===partId))return 'Välilasku puuttuu.'
  for(const p of m.parts??[]){
    if(partId&&p.id!==partId)continue
    const issue=checkStep(s,p.calc)
    if(issue)return p.label+' – '+issue
  }
  if(!partId){
    const issue=checkStep(s,m)
    if(issue)return issue
  }
  try{ensureAcyclic(s,calcId?'value:'+calcId:slot)}
  catch(e){return (e as Error).message}
}
function checkStep(s:Data,m:Meter){
  if(m.method==='default')return
  if(m.weightedMean!=null&&(typeof m.weightedMean!=='boolean'||m.weightedMean&&(m.method!=='formula'||m.shortcut!=='KA')))return 'Tarkista keskiarvon laskutapa.'
  if(!Number.isFinite(m.min)||!Number.isFinite(m.max)||m.min>=m.max)return 'Tarkista renkaan ala- ja yläraja.'
  if(m.scale&&(!validScale(m.scale)||m.method!=='raw'||m.format!=='points'||m.inputs.length!==1))return 'Pisteytys tarvitsee yhden lähteen ja vähintään kaksi eri kohtaa käyrälle.'
  if(!m.inputs.length)return 'Lisää ainakin yksi arvo.'
  for(const i of m.inputs){
    if(i.source.startsWith('card:')&&!s.tree.tracking?.some(c=>c.id===i.source.slice(5)))return 'Vaihda puuttuva kortti muuttujalle '+i.name+'.'
    if(i.method==='blend'&&!validMix(i.mix))return 'Anna vähintään yhdelle jaksolle paino.'
    if(!Number.isInteger(i.period)||i.period<1||i.period>365||!Number.isInteger(i.lag)||i.lag<0||i.lag>365)return 'Valitse 1–365 päivää ja 0–365 päivää siirtymää.'
    if((m.method==='weighted'&&(![i.low,i.high].every(Number.isFinite)||i.low>=i.high))||
      (m.method==='weighted'||m.weightedMean)&&(!Number.isFinite(i.weight)||i.weight<0||i.weight>100))return 'Tarkista muuttujan '+i.name+' asteikko ja valitse paino väliltä 0–100.'
  }
  if((m.method==='weighted'||m.weightedMean)&&!m.inputs.some(i=>i.weight>0))return 'Anna vähintään yhdelle muuttujalle paino.'
  try{
    if(!validInputs(m).length)return 'Käytä kaavassa vähintään yhtä muuttujaa.'
  }catch(e){return (e as Error).message}
}
export type Component={input:Input,value?:number,count:number,scaled?:number,share?:number}
export type Reading={meter:Meter,value?:number,gauge?:number,components:Component[],error?:string}
function result(meter:Meter,value?:number,components:Component[]=[],error?:string):Reading{
  if(value!=null&&!Number.isFinite(value))return {meter,components,error:'Tulos on liian suuri.'}
  if(meter.format==='points'&&value!=null)value=clamp(value,0,100)
  const gauge=value==null?undefined:100*clamp((value-meter.min)/(meter.max-meter.min))
  return {meter,value,components,gauge,error}
}
// A scoped reader memoizes shared inputs when a chart contains many overlapping windows.
export type Reader=ReturnType<typeof makeReader>
export function makeReader(s:Data){
  const cache=new Map<string,Reading>()
  const values=new Map<string,number|undefined>()
  const formulas=new Map<Meter,ReturnType<typeof parseFormula>>()
  const measures=new Map(meterKeys(s).map(k=>[k,descriptor(s,k)]))
  const owners=new Map<Slot,string>()
  const localKey=(owner:string,id:string)=>('part:'+owner+':'+id) as Slot
  for(const n of s.tree.nodes)if(n.calc){
    const slot=('node:'+n.id) as Slot
    measures.set(slot,n.calc)
    if(!n.calc.parts?.length)continue
    owners.set(slot,n.id)
    for(const p of n.calc.parts){
      const key=localKey(n.id,p.id)
      measures.set(key,p.calc)
      owners.set(key,n.id)
    }
  }
  const index=new Map(s.tree.nodes.map(n=>[n.id,n]))
  function partValue(owner:string,id:string,date:string,points=false,trail:Slot[]=[]){
    const r=read(localKey(owner,id),date,trail)
    if(points)return r.meter.format==='points'?r.value:r.gauge
    return r.meter.scale?r.components[0]?.value:r.value
  }
  function sample(id:string,date:string,trail:Slot[],owner?:string){
    const local=localPart(id)
    // Keep local aliases out of the global cache. read() caches each owner and part separately.
    if(local!=null)return owner?partValue(owner,local,date,id.startsWith('localp:'),trail):undefined
    const key=date+'|'+id
    if(values.has(key))return values.get(key)
    let v:number|undefined
    if(id.startsWith('value:')){
      const n=index.get(id.slice(6))
      // A scoring curve may have moved inside a part. Its older value references
      // still mean the points earned under that day's original curve.
      const previous=n&&(n.calc?.scale||n.calc?.parts?.length)&&dailyRules(s,n,date)
      v=previous&&previous.tree!==s.tree&&(n?.calc?.scale||previous.n.calc?.scale)
        ?evaluate(s,n!,date).score:read(('node:'+id.slice(6)) as Slot,date,trail).value
    }
    else if(id.startsWith('row:')){
      const [,owner,field]=id.split(':'),n=index.get(owner)
      const f=n?.control==='rows'&&n.rowSpec?.fields.find(o=>o.id===field)
      if(f)v=fieldValue(s.days[date]?.rows?.[owner],f)
    }
    else if(id.includes(':')&&Object.hasOwn(spreadNames,id.split(':')[0])){
      const [type,key]=id.split(':'),n=index.get(key)
      const spread=n?.field&&spreadItem(s.days[date],n.field.key)
      if(spread)v=part(spread,type)
    }else if(id.startsWith('time:')){
      const ended=s.days[date]?.spans?.[id.slice(5)]?.filter(s=>s.end!=null)
      if(ended?.length)v=ended.reduce((sum,row)=>sum+row.end!-row.start,0)/60000
    }else if(/^(runs|avgtime|done):/.test(id)){
      const n=index.get(id.split(':')[1]),d=s.days[date]
      if(n&&d){
        const {average,count}=dayTime(d,n)
        v=id.startsWith('runs:')?count:id.startsWith('done:')?Number(d.actions?.[markKey(n)]==='done'):average==null?undefined:average/60000
      }
    }else if(id.startsWith('visits:')){
      const n=index.get(id.slice(7))
      if(n?.field)v=s.days[date]?.samples?.[n.field.key]?.length??(rawValue(n,s.days[date])==null?undefined:1)
    }else if(id.startsWith('intent:')){
      const n=index.get(id.slice(7)),d=s.days[date]
      if(n&&d)v=d.intents?.[markKey(n)]||d.actions?.[markKey(n)]==='plan'?1:0
    }else if(id.startsWith('meter:'))v=read(id.slice(6) as Slot,date,trail).value
    else if(id.startsWith('card:')){
      const card=s.tree.tracking?.find(c=>c.id===id.slice(5))
      if(card){
        const n=index.get(card.source)
        const rate=n&&buttonLike(n)
        v=rolling(date,k=>{
          const x=sample(card.source,k,trail)
          return rate&&x!=null?100*x:x
        },card).value
      }
    }else if(id.startsWith('base:')){
      const prop=id.slice(5) as 'power'|'physical'|'recovery'|'load'
      v=prop==='power'?morning(s,date).value:scores(s.days[date]??{},s.prefs)[prop]
    }else if(id.startsWith('target:')){
      v=index.get(id.slice(7))?.goal
    }else if(id.startsWith('total:')||id.startsWith('rate:')){
      const n=index.get(id.split(':')[1])
      if(n){
        const r=evaluate(s,n,date,(id,k)=>sample(id,k,trail))
        if(r.value!=null)v=id.startsWith('rate:')?r.ratio*100:r.value
      }
    }else if(id.startsWith('score:')){
      const n=index.get(id.slice(6))
      if(n)v=evaluate(s,n,date,(id,k)=>sample(id,k,trail)).score
    }else{
      const n=index.get(id)
      if(n){
        const day=s.days[date]
        v=buttonLike(n)&&day?rawValue(n,day)??0:rawValue(n,day)
      }
    }
    values.set(key,v)
    return v
  }
  function read(slot:Slot,date:string,trail:Slot[]=[]):Reading{
    const meter=measures.get(slot)
    if(!meter)return result(descriptor(s,slot),undefined,[],'Mittari puuttuu.')
    if(trail.includes(slot))return result(meter,undefined,[],'Kehäviittaus.')
    const key=slot+date
    if(cache.has(key))return cache.get(key)!
    const r=calculate(slot,meter,date,[...trail,slot])
    cache.set(key,r)
    return r
  }
  function component(input:Input,date:string,trail:Slot[]=[],owner?:string){
    const day=input.lag?offset(date,-input.lag):date
    const raw=index.get(input.source)
    const countField=input.method==='count'&&input.source.startsWith('row:')
    const occurrences=input.method==='count'&&raw
    const {value,count}=rolling(day,k=>{
      if(countField){
        const [,owner,field]=input.source.split(':')
        return s.days[k]?.rows?.[owner]?.filter(r=>r.values[field]!=null).length
      }
      if(!occurrences)return sample(input.source,k,trail,owner)
      const d=s.days[k]
      if(!d)return
      if(raw.control==='rows')return d.rows?.[raw.id]?.length
      const samples=raw.field&&d.samples?.[raw.field.key]
      return samples?.length??(rawValue(raw,d)!=null?1:0)
    },{...input,method:occurrences||countField?'sum':input.method,period:periodDays(input)})
    const ratio=clamp(((value??0)-input.low)/(input.high-input.low))
    const scaled=value==null?undefined:100*(input.invert?1-ratio:ratio)
    return {input,value,count,scaled}
  }
  function calculate(slot:Slot,m:Meter,date:string,trail:Slot[]):Reading{
    if(m.method==='default'){
      const v=slot==='power'?morning(s,date).value:scores(s.days[date]??{},s.prefs)[slot==='third'?'sleep':'load']
      return result(m,v)
    }
    let components:Component[]=[]
    try{
      if(m.method==='formula'&&!formulas.has(m))formulas.set(m,parseFormula(m.formula,m.inputs.map(i=>i.name)))
      const parsed=formulas.get(m)
      components=m.inputs.filter(i=>!parsed||parsed.used.has(i.name)).map(input=>component(input,date,trail,owners.get(slot)))
      if(m.method==='raw'){
        const v=components[0]?.value
        return result(m,m.scale?pointsAt(m.scale,v):v,components)
      }
      if(m.weightedMean&&m.method==='formula'&&m.shortcut==='KA'){
        const total=components.reduce((sum,c)=>sum+c.input.weight,0)
        if(!total||components.some(c=>c.input.weight>0&&c.value==null))return result(m,undefined,components)
        for(const c of components)c.share=c.input.weight/total
        return result(m,components.reduce((sum,c)=>sum+(c.value??0)*c.share!,0),components)
      }
      if(parsed){
        const refs=Object.fromEntries(components.map(c=>[c.input.name,c.value]))
        const columns:Record<string,RowColumn>={}
        for(const {input:i} of components){
          if(!i.source.startsWith('row:')||i.period!==1||i.method!=='mean')continue
          const [,owner,field]=i.source.split(':'),day=i.lag?offset(date,-i.lag):date
          const lines=s.days[day]?.rows?.[owner]??[]
          columns[i.name]={group:owner+'|'+day,values:lines.map(row=>row.values[field])}
        }
        return result(m,parsed.evaluate(refs,columns),components)
      }
      const valid=components.filter(c=>c.scaled!=null)
      const total=(m.missingZero?components:valid).reduce((sum,c)=>sum+c.input.weight,0)
      for(const row of valid)row.share=total?row.input.weight/total:0
      return result(m,total&&valid.some(c=>c.input.weight>0)?valid.reduce((sum,c)=>sum+c.scaled!*c.share!,0):undefined,components)
    }catch(error){return result(m,undefined,components,(error as Error).message)}
  }
  let options:Map<string,SourceOption>|undefined
  function option(id:string){
    options??=new Map(sources(s).map(o=>[o.source,o]))
    return options.get(id)
  }
  return Object.assign(read,{component,option,partValue,
    part:(owner:string,id:string,date:string)=>read(localKey(owner,id),date),
    node:(id:string,date:string)=>read(('node:'+id) as Slot,date),
    sample:(id:string,date:string,owner?:string)=>sample(id,date,[],owner)})
}
export function headline(s:Data,date:string,read=makeReader(s)){
  if(!wellnessRoles(s))return [s.tree.headline||'Oma päivä',s.tree.caption||'Pienetkin askeleet näkyvät ajan mittaan.']
  const power=read('power',date),load=read('load',date)
  if(power.meter.method!=='default'&&power.value==null)return ['Miltä tänään tuntuu?','Tämän päivän arvio odottaa kirjauksia.']
  return advice(s,date,{value:power.gauge,load:load.gauge})
}
export function wellnessRoles(s:Data){
  const shown=ringIds(s.tree)
  return !s.tree.general&&(['power','load'] as const).every(k=>{
    if(!shown.includes(k))return false
    const m=descriptor(s,k)
    return m.format==='points'&&m.label===slotNames[k]
  })
}
