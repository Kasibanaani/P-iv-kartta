import {type Pick,type Mode,modeOf,combined} from './composition.ts'
import {type Meter,type Input,letter,newInput} from './meters.ts'
import {parseFormula} from './formula.ts'

export const fold=(s:string)=>s.trim().toLocaleUpperCase('fi')
const functions={mean:'KESKIARVO',sum:'SUMMA',max:'MAX',min:'MIN',median:'MEDIAANI',last:'VIIMEISIN',count:'MÄÄRÄ',blend:'PAINOTETTU'}
const aliases:Record<string,string>={KA:'KESKIARVO',AVG:'KESKIARVO',SUM:'SUMMA',SUURIN:'MAX',MAKSIMI:'MAX',PIENIN:'MIN',MINIMI:'MIN'}
export function variables(opts:Pick[]){
  const values=new Set(opts.map(o=>o.source))
  const labels=opts.map(o=>{
    if(o.part)return (o.title.trim()+(o.kind==='Pisteet'?' · pisteet':'')).replaceAll('[','(').replaceAll(']',')')
    if(o.rowField)return (o.title.trim()+'.'+o.kind.trim()).replaceAll('[','(').replaceAll(']',')')
    const main=o.primaryScore?o.source==='score:'+o.owner:o.source==='value:'+o.owner||o.source===o.owner&&!values.has('value:'+o.owner)
    return ((o.title.trim()||'Nimetön')+(!o.owner||main?'':' · '+(o.source===o.owner?'Tehty':o.kind))).replaceAll('[','(').replaceAll(']',')')
  })
  const counts=new Map<string,number>(),seen=new Set<string>()
  for(const name of labels)counts.set(fold(name),(counts.get(fold(name))??0)+1)
  const names=new Map<string,string>(),sources=new Map<string,Pick>()
  opts.forEach((opt,i)=>{
    const label=labels[i]
    let name=label,j=1
    while(seen.has(fold(name))||(name===label?(counts.get(fold(name))??0)>1:counts.has(fold(name))))name=label+' · '+j++
    seen.add(fold(name));names.set(opt.source,name);sources.set(fold(name),opt)
  })
  return {names,sources}
}
export type Variables=ReturnType<typeof variables>
function term(i:Input,v:Variables){
  const key='['+(v.names.get(i.source)??'Puuttuva lähde '+i.name)+']'
  if(i.method==='mean'&&i.period===1&&!i.lag)return key
  return functions[i.method]+'.JAKSO('+key+'; '+(i.method==='blend'?i.name:i.period)+(i.lag?'; '+i.lag:'')+')'
}
export function toNamed(m:Meter,v:Variables){
  if(!m.inputs.length)return '='
  const refs=new Map(m.inputs.map(i=>[i.name.toUpperCase(),term(i,v)]))
  if(m.scale)return '=PISTEYTÄ('+term(m.inputs[0],v)+')'
  if(m.weightedMean){
    const terms=m.inputs.map(i=>term(i,v)+' * '+String(i.weight).replace('.',','))
    const sum=Number(m.inputs.reduce((v,i)=>v+i.weight,0).toFixed(8))
    return '=(' + terms.join(' + ')+') / '+String(sum).replace('.',',')
  }
  if(m.method==='weighted')return '=PAINOTUS('+m.inputs.map(i=>term(i,v)).join('; ')+')'
  if(m.method==='raw')return '='+term(m.inputs[0],v)
  return '='+m.formula.trim().replace(/^=/,'').replace(/[a-zåäö_][a-zåäö_0-9]*/gi,key=>refs.get(fold(key))??key)
}

// Text is only an editing view. The persisted expression refers to input slots, whose
// sources are stable identifiers. Each window is an independent input to the reader.
const token=/([a-zåäö_]+)\.JAKSO\(\s*(\[[^\[\]]+\]|[a-zåäö_][a-zåäö_0-9]*(?:\.[a-zåäö_][a-zåäö_0-9]*)?)\s*[;,]\s*(\d+|[a-z]\d*)\s*(?:;\s*(\d+)\s*)?\)|\[[^\[\]]+\]|[a-zåäö_][a-zåäö_0-9]*(?:\.[a-zåäö_][a-zåäö_0-9]*)?/gi
export function fromNamed(text:string,m:Meter,opts:Pick[],v=variables(opts)):Meter{
  if(text.length>10000)throw Error('Lyhennä kaavaa.')
  const inputs:Input[]=[]
  const raw=text.trim().replace(/^=/,'')
  if(text.trim()===toNamed(m,v)&&m.inputs.length)return m
  const body=raw.replace(token,(match:string,fn:string,arg:string,size:string,offset:string,at:number)=>{
    const label=arg||match
    if(!fn&&!label.startsWith('[')&&raw.slice(at+match.length).trimStart().startsWith('('))return match
    const name=fold(label.startsWith('[')?label.slice(1,-1):label)
    const source=v.sources.get(name)
    if(!source)throw Error('Tuntematon lähde ”'+name+'”. Poimi nimi listasta.')
    if(source.blocked)throw Error('Tämä lähde viittaisi takaisin samaan mittariin.')
    const key=fn?aliases[fold(fn)]??fold(fn):'KESKIARVO'
    const method=(Object.keys(functions) as Input['method'][]).find(k=>functions[k]===key)
    if(!method)throw Error('Tuntematon jaksolasku '+fn+'.')
    const lag=Number(offset??0),period=method==='blend'?1:Number(size??1)
    if(!(period>=1&&period<=365&&lag>=0&&lag<=365))throw Error('Valitse 1–365 päivää ja 0–365 päivää siirtymää.')
    const same=(i:Input)=>i.source===source.source&&i.method===method&&i.lag===lag&&i.period===period
    const previous=method==='blend'?m.inputs.find(i=>i.name===size&&i.source===source.source&&i.method===method):m.inputs.find(same)
    if(method==='blend'&&!previous)throw Error('Valitse painotetut jaksot ensin lähderiviltä.')
    const found=inputs.find(i=>same(i)&&i.mix===previous?.mix)
    if(found)return found.name
    const id=letter(inputs.length)
    inputs.push({...(previous??newInput(id,source)),name:id,method,lag,period:previous?.period??period})
    return id
  })
  // Accept unambiguous argument commas while keeping Finnish numbers such as 0,5.
  const formula=body.replace(/([A-ZÅÄÖ)])\s*,/gi,'$1;').replace(/,(?=\s*[A-ZÅÄÖ(])/gi,';')
  const names=inputs.map(i=>i.name),short=fold(formula).replace(/\s/g,'')
  if(!names.length)throw Error('Poimi tai kirjoita vähintään yksi lähde.')
  const tuple='('+names.join(';')+')'
  if(short==='PISTEYTÄ'+tuple&&names.length===1)return combined(m,inputs,opts,'score')
  if(short==='PAINOTUS'+tuple)return combined(m,inputs,opts,'weighted')
  parseFormula(formula,names)
  let mode:Mode='formula'
  if(short==='A')mode='raw'
  else if(short==='A-B')mode='difference'
  else if(short==='A/B')mode='ratio'
  else if(short===names.join('+'))mode='SUMMA'
  else for(const k of ['KESKIARVO','MAX','MIN','SUMMA'] as const){
    const f=short.split('(')[0]
    if((aliases[f]??f)===k&&short===f+tuple)mode=k==='KESKIARVO'?'KA':k
  }
  // Writing KESKIARVO explicitly always means the arithmetic mean, including after a weighted edit.
  const next=combined({...m,formula},mode==='KA'?inputs.map(i=>({...i,weight:1})):inputs,opts,mode)
  if(mode==='formula'&&modeOf(m)!=='formula')return {...next,format:'number',unit:'',min:0,max:100}
  return next
}
