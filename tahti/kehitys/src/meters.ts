import {validMix,rolling} from './windows.ts'
import {clamp,duration,num,offset,scores} from './model.ts'
import {type Data,active,buttonLike,path,rawValue,evaluate,scoreEnabled,periodDays} from './tree.ts'
import {advice,morning} from './insights.ts'
import {parseFormula} from './formula.ts'

export const slots=['power','load','third'] as const
export type Slot=typeof slots[number]|`user-${string}`
export const isExtra=(k:Slot)=>k.startsWith('user-')
export const meterKeys=(s:Data):Slot[]=>[...slots,...(Object.keys(s.tree.meters??{}) as Slot[]).filter(k=>isExtra(k)&&!!s.tree.meters?.[k])]
export type Input={
  name:string,source:string,period:number,lag:number,mix?:number[],method:'mean'|'sum'|'blend',
  low:number,high:number,invert:boolean,weight:number
}
export type Meter={
  label:string,icon?:string,method:'default'|'raw'|'weighted'|'formula',inputs:Input[],formula:string,
  format:'points'|'number'|'minutes',unit:string,min:number,max:number
}
export type Meters=Partial<Record<Slot,Meter>>
export type SourceOption={source:string,label:string,unit:string,low:number,high:number,group:string}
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
    const archived=!active(s.tree,n)
    const field=n.field

    const unit=field?.unit??'pv'
    const high=field?.key==='sleep'?480:n.kind==='amount'?Math.max(n.amount??1,1):
      n.kind==='choice'?Math.max(1,n.multi?n.options!.reduce((sum,o)=>sum+o.value,0):Math.max(...n.options!.map(o=>o.value))):field?.max??1
    const label=path(s.tree,n)
    const srcGroup=archived?'Arkisto':buttonLike(n)?'Tehty-merkinnät':group
    if(!n.source)options.push({source:n.id,label,unit,low:field?.min??0,high,group:srcGroup})
    if(n.kind==='group'||scoreEnabled(s.tree,n))options.push({source:'score:'+n.id,label:label+' · pisteet',unit:'p',low:0,high:100,group:archived?'Arkisto':'Tavoitepisteet'})
  }
  for(const key of meterKeys(s))if(key!==current){
    const metric=descriptor(s,key)
    options.push({source:'meter:'+key,label:metric.label,unit:meterUnit(metric),low:metric.min,high:metric.max,group:isExtra(key)?'Omat mittarit':'Muut renkaat'})
  }
  if(current)for(const card of s.tree.tracking??[]){
    const o=options.find(v=>v.source===card.source)
    if(!o)continue
    const rate=o.group==='Tehty-merkinnät'
    const label=(card.label||o.label)+' · '+(card.method==='blend'?'painotettu':card.period+' pv')
    options.push({source:'card:'+card.id,label,unit:rate?'%':o.unit,low:o.low,high:rate?100:o.high,group:'Keskiarvokortit'})
  }
  for(const [id,label,high] of [['physical','Treenikuorma (min × RPE)',600],['recovery','Palautuminen',100],['load','Kuormitus',100],['power','Voimavarat',100]] as const){
    options.push({source:'base:'+id,label:label+' · oletus',unit:id==='physical'?'':'p',low:0,high,group:'Valmiit laskut'})
  }
  return options
}
export function newInput(name:string,option:SourceOption):Input{
  return {name,source:option.source,period:1,lag:0,method:'mean',weight:1,low:option.low,high:option.high,invert:false}
}
export const meterUnit=(m:Meter)=>m.format==='minutes'?'min':m.format==='points'?'p':m.unit
export function meterText(m:Meter,value?:number){
  if(value==null)return '–'
  if(m.format==='minutes')return (value<0?'−':'')+duration(Math.round(Math.abs(value)))
  return m.format==='points'?num(Math.round(value))+' / 100':(num(value)+' '+m.unit).trim()
}
export function prepare(s:Data,key:Slot,method:Meter['method'],old:Meter):Meter{
  if(method==='default')return {...descriptor({...s,tree:{...s.tree,meters:undefined}},key),label:old.label,icon:old.icon}
  const available=sources(s,key)
  const input=(name:string,src:string,weight:number,period=1,lag=0)=>({...newInput(name,available.find(o=>o.source===src)!),period,weight,lag})
  const weights=key==='power'?[input('A','field-sleep',50,3),input('B','field-quality',25),input('C','field-energy',25)]:
    key==='load'?[input('A','base:physical',50),input('B','field-strain',20),input('C','field-stress',30)]:[input('A','field-sleep',100)]
  const inputs=old.inputs.length?old.inputs:weights
  if(method==='raw'){
    const first=inputs[0]
    const opt=available.find(o=>o.source===first.source)
    return {...old,method,inputs:[first],formula:first.name,min:first.low,max:first.high,unit:opt?.unit??'',format:first.source==='field-sleep'?'minutes':'number'}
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
  if(m.method==='default')return []
  if(m.method==='formula'){
    const {used}=parseFormula(m.formula,m.inputs.map(i=>i.name))
    return m.inputs.filter(i=>used.has(i.name))
  }
  return m.inputs
}
function ensureAcyclic(s:Data,slot:Slot,trail:Slot[]=[],seen=new Set<Slot>()){
  if(seen.has(slot))return
  if(trail.includes(slot))throw Error('Kehäviittaus. Mittari ei voi riippua omasta tuloksestaan.')
  for(const input of validInputs(descriptor(s,slot))){
    const edge=input.source.startsWith('card:')?s.tree.tracking?.find(c=>c.id===input.source.slice(5))?.source:input.source
    if(edge?.startsWith('meter:'))ensureAcyclic(s,edge.slice(6) as Slot,[...trail,slot],seen)
  }
  seen.add(slot)
}
export function checkMeter(s:Data,slot:Slot){
  const m=descriptor(s,slot)
  if(!m.label.trim())return 'Anna mittarille nimi.'
  if(meterKeys(s).some(k=>k!==slot&&descriptor(s,k).label.trim().toLocaleLowerCase('fi')===m.label.trim().toLocaleLowerCase('fi')))return 'Valitse eri nimi kuin toisella mittarilla.'
  if(m.method==='default')return
  if(!Number.isFinite(m.min)||!Number.isFinite(m.max)||m.min>=m.max)return 'Tarkista renkaan ala- ja yläraja.'
  if(!m.inputs.length)return 'Lisää ainakin yksi arvo.'
  for(const i of m.inputs){
    if(i.source.startsWith('card:')&&!s.tree.tracking?.some(c=>c.id===i.source.slice(5)))return 'Vaihda puuttuva kortti muuttujalle '+i.name+'.'
    if(i.method==='blend'&&!validMix(i.mix))return 'Anna vähintään yhdelle jaksolle paino.'
    if(!Number.isInteger(i.period)||i.period<1||i.period>365||!Number.isInteger(i.lag)||i.lag<0||i.lag>365)return 'Valitse 1–365 päivää ja 0–365 päivää siirtymää.'
    if(m.method==='weighted'&&(![i.low,i.high,i.weight].every(Number.isFinite)||i.low>=i.high||i.weight<0||i.weight>100))return 'Tarkista muuttujan '+i.name+' asteikko ja valitse paino väliltä 0–100.'
  }
  if(m.method==='weighted'&&!m.inputs.some(i=>i.weight>0))return 'Anna vähintään yhdelle muuttujalle paino.'
  try{
    ensureAcyclic(s,slot)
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
export function makeReader(s:Data){
  const cache=new Map<string,Reading>()
  const values=new Map<string,number|undefined>()
  const formulas=new Map<Meter,ReturnType<typeof parseFormula>>()
  const measures=new Map(meterKeys(s).map(k=>[k,descriptor(s,k)]))
  const index=new Map(s.tree.nodes.map(n=>[n.id,n]))
  function sample(id:string,date:string,trail:Slot[]){
    const key=date+'|'+id
    if(values.has(key))return values.get(key)
    let v:number|undefined
    if(id.startsWith('meter:'))v=read(id.slice(6) as Slot,date,trail).value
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
    }else if(id.startsWith('score:')){
      const n=index.get(id.slice(6))
      if(n)v=evaluate(s,n,date).score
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
  function calculate(slot:Slot,m:Meter,date:string,trail:Slot[]):Reading{
    if(m.method==='default'){
      const v=slot==='power'?morning(s,date).value:scores(s.days[date]??{},s.prefs)[slot==='third'?'sleep':'load']
      return result(m,v)
    }
    let components:Component[]=[]
    try{
      if(m.method==='formula'&&!formulas.has(m))formulas.set(m,parseFormula(m.formula,m.inputs.map(i=>i.name)))
      const parsed=formulas.get(m)
      components=m.inputs.filter(i=>!parsed||parsed.used.has(i.name)).map(input=>{
        const {value,count}=rolling(input.lag?offset(date,-input.lag):date,k=>sample(input.source,k,trail),{...input,period:periodDays(input)})
        const ratio=clamp(((value??0)-input.low)/(input.high-input.low))
        const scaled=value==null?undefined:100*(input.invert?1-ratio:ratio)
        return {input,value,count,scaled}
      })
      if(m.method==='raw')return result(m,components[0]?.value,components)
      if(parsed){
        const refs=Object.fromEntries(components.map(c=>[c.input.name,c.value]))
        return result(m,parsed.evaluate(refs),components)
      }
      const valid=components.filter(c=>c.scaled!=null)
      const total=valid.reduce((sum,c)=>sum+c.input.weight,0)
      for(const row of valid)row.share=total?row.input.weight/total:0
      return result(m,total?valid.reduce((sum,c)=>sum+c.scaled!*c.share!,0):undefined,components)
    }catch(error){return result(m,undefined,components,(error as Error).message)}
  }
  return Object.assign(read,{sample:(id:string,date:string)=>sample(id,date,[])})
}
export function headline(s:Data,date:string,read=makeReader(s)){
  if(!wellnessRoles(s))return [s.tree.headline||'Oma päivä',s.tree.caption||'Pienetkin askeleet näkyvät ajan mittaan.']
  const power=read('power',date),load=read('load',date)
  if(power.meter.method!=='default'&&power.value==null)return ['Miltä tänään tuntuu?','Tämän päivän arvio odottaa kirjauksia.']
  return advice(s,date,{value:power.gauge,load:load.gauge})
}
export function wellnessRoles(s:Data){
  return !s.tree.general&&(['power','load'] as const).every(k=>{
    const m=descriptor(s,k)
    return m.format==='points'&&m.label===slotNames[k]
  })
}
