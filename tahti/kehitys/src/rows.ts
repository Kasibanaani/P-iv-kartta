import {allInputs} from './meters.ts'
import type {Data,Node} from './tree.ts'
import type {Day} from './model.ts'

export const entryMethods={slider:'Liukusäädin',wheel:'Numerorulla',number:'Numero'}
export const fieldSummaries={sum:'Summa',mean:'Keskiarvo',min:'Pienin',max:'Suurin',last:'Viimeisin'}
export type RowField={
  id:string,label:string,unit:string,time?:boolean,method:keyof typeof entryMethods,
  min:number,max:number,step:number,summary:keyof typeof fieldSummaries,suggest?:boolean,fill?:boolean,required?:boolean
}
export type RowSpec={name:string,countLabel:string,fields:RowField[],single?:boolean}
// Optional local clock labels do not change the order of lines or the day they belong to.
export type LogLine={id:string,values:Record<string,number>,time?:string}
export const lineKey=()=>crypto.randomUUID?.()??crypto.getRandomValues(new Uint32Array(4)).join('-')
export const blankField={label:'',unit:'',min:0,max:100,step:1,method:'number',summary:'sum'} as const
export const rowTemplates={
  general:{label:'Yleinen',unit:'kirjausta',name:'Kirjaus',countLabel:'Kirjaukset',fields:[{...blankField,label:'Arvo'}]},
  gym:{label:'Salitreeni',unit:'sarjaa',name:'Sarja',countLabel:'Sarjat',fields:[
    {label:'Paino',unit:'kg',method:'slider',min:0,max:300,step:2.5,summary:'mean',suggest:true},
    {label:'Toistot',unit:'toistoa',method:'wheel',min:1,max:50,step:1,summary:'sum'}
  ]}
} as const
export type RowTemplate=keyof typeof rowTemplates
export function defaultRows(template:RowTemplate='general'):RowSpec{
  const {name,countLabel,fields}=rowTemplates[template]
  return {name,countLabel,fields:fields.map(f=>({...f,id:lineKey()}))}
}
export const fieldSource=(id:string,f:RowField)=>'row:'+id+':'+f.id
export const steps=(f:RowField)=>Math.floor((f.max-f.min)/f.step+1e-8)
export const atStep=(f:RowField,i:number)=>+(f.min+i*f.step).toFixed(8)
export const fits=(f:RowField,v:number)=>{
  const k=(v-f.min)/f.step
  return Number.isFinite(v)&&v>=f.min&&v<=f.max&&Math.abs(k-Math.round(k))<1e-7
}
const named=(s:string)=>typeof s==='string'&&!!s.trim()
export function specIssue(n:Node){
  if(n.control!=='rows')return
  const spec=n.rowSpec
  if(!spec||!named(spec.name)||!named(spec.countLabel))return 'Nimeä rivi ja lukumäärä.'
  if(spec.single!=null&&typeof spec.single!=='boolean')return 'Valitse kirjauskerrat.'
  if(!Array.isArray(spec.fields)||!spec.fields.length)return 'Lisää riville ainakin yksi tieto.'
  const ids=new Set<string>(),names=new Set([spec.countLabel.trim().toLocaleUpperCase('fi')])
  for(const f of spec.fields){
    if(!f||!named(f.id)||f.id.includes(':')||ids.has(f.id)||!named(f.label)||typeof f.unit!=='string')return 'Nimeä jokainen tieto.'
    ids.add(f.id)
    const name=f.label.trim().toLocaleUpperCase('fi')
    if(names.has(name))return 'Anna tiedoille ja lukumäärälle eri nimet.'
    names.add(name)
    if(!Object.hasOwn(entryMethods,f.method)||!Object.hasOwn(fieldSummaries,f.summary)||[f.suggest,f.fill,f.required,f.time].some(v=>v!=null&&typeof v!=='boolean'))return 'Valitse kirjaamistapa ja päivän arvo.'
    if(![f.min,f.max,f.step].every(Number.isFinite)||f.step<1e-8||steps(f)<1||!Number.isSafeInteger(steps(f)))return f.label+' – tarkista rajat ja askel.'
    if(f.method==='wheel'&&steps(f)>499)return f.label+' – rullaan mahtuu 500 arvoa. Suurenna askelta tai valitse Numero.'
  }
}
export function lineIssue(lines:LogLine[]){
  const ids=new Set<string>()
  return !Array.isArray(lines)||lines.some(row=>{
    if(!row||!named(row.id)||ids.has(row.id)||!row.values||typeof row.values!=='object'||Array.isArray(row.values))return true
    if(row.time!=null&&(typeof row.time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(row.time)))return true
    ids.add(row.id)
    return !Object.values(row.values).every(Number.isFinite)
  })
}
export function readyToAdd(fields:RowField[],values:Record<string,number>){
  return fields.some(f=>values[f.id]!=null)&&fields.every(f=>values[f.id]==null?!f.required:fits(f,values[f.id]))
}
export function fieldInUse(s:Data,n:Node,f:RowField){
  const key=fieldSource(n.id,f)
  return s.tree.nodes.some(o=>o.calc&&allInputs(o.calc).some(i=>i.source===key))||s.tree.tracking?.some(c=>c.source===key)||
    Object.values(s.tree.meters??{}).some(m=>m&&allInputs(m).some(i=>i.source===key))||
    Object.values(s.days).some(d=>d.rows?.[n.id]?.some(row=>row.values[f.id]!=null))
}
export function writeLines(day:Day,id:string,lines:LogLine[]):Day{
  const result={...day},rows={...day.rows}
  if(lines.length)rows[id]=lines
  else delete rows[id]
  if(Object.keys(rows).length)result.rows=rows
  else delete result.rows
  return result
}
export function fieldValue(rows:LogLine[]|undefined,f:RowField){
  const v=rows?.map(r=>r.values[f.id]).filter(x=>x!=null)
  if(!v?.length)return
  switch(f.summary){
    case 'min':return v.reduce((a,b)=>Math.min(a,b))
    case 'max':return v.reduce((a,b)=>Math.max(a,b))
    case 'last':return v.at(-1)
    default:return v.reduce((sum,value)=>sum+value,0)/(f.summary==='mean'?v.length:1)
  }
}
