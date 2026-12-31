import {defaultScale} from './scoring.ts'
import {spreadNames} from './spread.ts'
import {isBlank,type Tree,type Node,type Data,treeNode,lineage,buttonLike,active,rootOf} from './tree.ts'
import {meterUnit,type SourceOption,type Meter,type Input,type Slot,newInput,letter,descriptor,sources,independent,meterKeys} from './meters.ts'
import {distribute,redistribute,level} from './distribution.ts'
import {ringIds} from './rings.ts'
import {tableRows} from './goal-table.ts'
import {parseFormula} from './formula.ts'

export const methods={weighted:'Painotus',raw:'Yksi arvo',KA:'Keskiarvo',SUMMA:'Summa',MIN:'Pienin',MAX:'Suurin',difference:'Erotus',ratio:'Suhde',score:'Pisteytys',formula:'Oma kaava'}
export type Mode=keyof typeof methods
export const modeOf=(m:Meter):Mode=>m.scale?'score':m.shortcut as Mode??(m.method==='default'?'weighted':m.method)
export function calculation(m:Meter,method:Mode,inputs:Input[]){
  if(method==='score')return {...m,method:'raw' as const,scale:m.scale??defaultScale(),inputs:inputs.slice(0,1),format:'points' as const,min:0,max:100,unit:'',formula:inputs[0]?.name??'A'}
  if(m.scale)m={...m,scale:undefined}
  const names=inputs.map(i=>i.name)
  const formula=method==='difference'?names.join(' - '):method==='ratio'?names.join(' / '):method==='formula'?m.formula:method+'('+names.join('; ')+')'
  if(method==='raw')return {...m,method,inputs:inputs.slice(0,1),formula:names[0]??'A'}
  if(method==='weighted')return {...m,method,inputs,format:'points' as const,min:0,max:100}
  return {...m,inputs,method:'formula' as const,formula}
}
export const emptyMeter=(label:string):Meter=>({label,method:'weighted',inputs:[],formula:'A',format:'points',min:0,max:100,unit:''})
export function calculated(n:Node,m:Meter):Node{
  return {...n,...(m.scale?{goal:undefined,curve:undefined,curveX:undefined,upper:undefined,ceiling:undefined,precise:undefined}:{}),kind:'group',calc:m,control:undefined,repeat:undefined,
    field:{key:'virtual-'+n.id,unit:meterUnit(m),max:m.max,min:m.min,label:n.label}}
}

// The list has its own order and many-to-many tags. Old parent links are kept for existing journals.
export function gridBase(old:Tree):Tree{
  const tree=independent(old)
  const legacy=tableRows(tree)
  const byId=new Map(tree.nodes.map(n=>{
    const root=lineage(tree,n)[0]
    return [n.id,n.tags||tree.tagNames||isBlank(n)?n:{...n,tags:[root.label]}]
  }))
  return {...tree,nodes:[...byId.values()],gridOrder:tree.gridOrder??legacy.map(n=>n.id),tagNames:tree.tagNames??legacy.filter(n=>!n.parent&&!isBlank(n)).map(n=>n.label)}
}
export function orderedRows(t:Tree){
  const rank=new Map(t.gridOrder?.map((id,i)=>[id,i]))
  return t.nodes.filter(n=>active(t,n)).sort((a,b)=>(rank.get(a.id)??Infinity)-(rank.get(b.id)??Infinity))
}
export const allTags=(t:Tree)=>[...new Set([...(t.tagNames??[]),...orderedRows(t).flatMap(n=>n.tags??[])])]
export function archiveOne(t:Tree,id:string){
  const item=treeNode(t,id)!
  return {...t,nodes:t.nodes.map(n=>n.id===id?{...n,archived:true}:n.parent===id?{...n,parent:item.parent,tone:rootOf(t,n)}:n)}
}

export function assignWeights(inputs:Input[],weights=distribute(inputs.map(i=>i.weight))){
  return inputs.map((row,j)=>({...row,weight:weights[j]/10}))
}
const shares=(inputs:Input[])=>distribute(inputs.map(i=>i.weight))
const locks=(inputs:Input[])=>inputs.map(i=>!!i.locked)
function nextInput(inputs:Input[],opt:SourceOption){
  let j=0
  while(inputs.some(v=>v.name===letter(j)))j++
  return newInput(letter(j),opt)
}
export function addInput(inputs:Input[],opt:SourceOption){
  const item=nextInput(inputs,opt)
  if(!inputs.length)return [{...item,weight:100}]
  const weights=redistribute([...shares(inputs),0],[...locks(inputs),false],inputs.length,100/(inputs.length+1))
  return assignWeights([...inputs,item],weights)
}
export function removeInput(inputs:Input[],index:number){
  const next=inputs.filter((_,i)=>i!==index)
  if(!next.length)return []
  const movable=next.findIndex(i=>!i.locked)
  if(movable<0&&inputs[index].weight>0)throw Error('Vapauta ainakin yksi jäljelle jäävä paino.')
  const free=next.filter(i=>!i.locked).map(i=>i.weight)
  const adjusted=redistribute(shares(inputs),locks(inputs),index,0)
  // Reversing an even split should exactly restore e.g. 50/50 after 33.4/33.3/33.3.
  if(free.length>1&&Math.max(...free)-Math.min(...free)<.101)return equalize(assignWeights(next,adjusted.filter((_,i)=>i!==index)))
  return assignWeights(next,adjusted.filter((_,i)=>i!==index))
}
export function equalize(list:Input[]){
  return assignWeights(list,level(shares(list),locks(list)))
}
export function setWeight(inputs:Input[],i:number,v:number){
  return assignWeights(inputs,redistribute(shares(inputs),locks(inputs),i,v))
}
export function combined(m:Meter,inputs:Input[],opts:SourceOption[],mode:Mode=modeOf(m)){
  const next={...calculation(m,mode,inputs),shortcut:mode}
  const item=inputs[0],source=opts.find(o=>o.source===item?.source)
  if(mode==='score'){
    if(!m.scale||m.inputs[0]?.source!==item?.source)next.scale=defaultScale(source)
    return next
  }
  const unit=item?.method==='count'?'kpl':source?.unit
  const same=inputs.every(i=>(i.method==='count'?'kpl':opts.find(o=>o.source===i.source)?.unit)===unit)
  if(source&&(mode==='raw'||same&&['KA','MIN','MAX'].includes(mode))){
    next.format=unit==='h'&&source.time?'hours':unit==='min'?'minutes':unit==='p'&&item.method!=='sum'?'points':'number'
    next.unit=unit??'';next.min=source.low;next.max=source.high
  }else if(same&&source?.time&&item.method!=='count'&&['SUMMA','difference'].includes(mode)){
    next.format=unit==='h'?'hours':'minutes'
    next.unit=unit??''
  }else if(!same&&['KA','MAX','MIN','SUMMA','difference'].includes(mode)){
    next.format='number';next.unit=''
  }else if(mode!==modeOf(m)&&['SUMMA','difference','ratio'].includes(mode)){
    next.format='number';next.unit=mode==='ratio'?'':unit??''
  }
  return next
}

export type Pick=SourceOption&{title:string,kind:string,owner?:string,blocked?:boolean,primaryScore?:boolean,rowField?:boolean,alias?:boolean}
const used=(m:Meter)=>{
  if(m.method==='formula')try{
    const vars=parseFormula(m.formula,m.inputs.map(i=>i.name)).used
    return m.inputs.filter(i=>vars.has(i.name))
  }catch{return m.inputs}
  return m.inputs
}
function depends(s:Data,source:string,id:string,seen=new Set<string>()):boolean{
  if(seen.has(source))return false
  seen.add(source)
  const [type,key]=source.split(':')
  if(type==='card'){
    const ref=s.tree.tracking?.find(c=>c.id===key)
    return !!ref&&depends(s,ref.source,id,seen)
  }
  if(!['value','score','total','rate','meter'].includes(type))return false
  if(type!=='meter'&&key===id)return true
  const m=type==='meter'?descriptor(s,key as Slot):treeNode(s.tree,key)?.calc
  return !!m&&used(m).some(i=>depends(s,i.source,id,seen))
}
export function sourceName(n:Node,source:string){
  if(n.calc?.scale&&source==='value:'+n.id)return 'Pisteet'
  if(n.control==='rows'&&n.rowSpec){
    if(source===n.id)return n.rowSpec.countLabel
    if(source.startsWith('row:'))return n.rowSpec.fields.find(f=>f.id===source.split(':')[2])?.label??'Tieto'
  }
  const type=source.split(':')[0]
  const labels:Record<string,string>={...spreadNames,value:'Arvo',time:'Kesto',avgtime:'Keskikesto',runs:'Suorituskerrat',done:'Tehty',intent:'Aion',visits:'Havainnot',score:'Pisteet',total:'Toteuma',target:'Tavoite',rate:'Täyttö %'}
  if(source===n.id||source===n.source)return n.control==='spread'?'Painotettu keskiarvo':buttonLike(n)?'Tehty':n.field?.unit==='sarjaa'?'Sarjat':n.field?.unit==='min'?'Aika':n.field?.unit?.startsWith('/')?'Arvo '+n.field.unit:n.field?.unit||'Arvo'
  return labels[type]??'Arvo'
}
export function pickOptions(s:Data,target?:string):Pick[]{
  const nodes=new Map(s.tree.nodes.map(n=>[n.id,n]))
  return sources(s,'user-draft').map(opt=>{
    const owner=nodes.get(opt.source.split(':')[1]??opt.source)
    const blocked=!!target&&(owner?.id===target||depends(s,opt.source,target))
    return {...opt,owner:owner?.id,rowField:owner?.control==='rows'&&(opt.source===owner.id||opt.source.startsWith('row:')),primaryScore:!!(owner?.formerId&&owner.goal),alias:!!owner?.calc?.scale&&opt.source==='score:'+owner.id,kind:owner?sourceName(owner,opt.source):opt.unit||'Arvo',title:owner?owner.label:opt.label,blocked}
  })
}
export function rowPicks(n:Node,opts:Pick[]){
  const options=opts.filter(v=>v.owner===n.id&&!v.alias)
  const linked=n.source&&opts.find(v=>v.source===n.source)
  if(linked)options.unshift({...linked,kind:'Tehty',title:n.label})
  return options
}

// Commit a whole card selection once. Aliases share a source key, not a row or a label.
export function applyPicks(m:Meter,selected:string[],opts:Pick[]):Meter{
  const available=new Map(opts.filter(o=>!o.blocked).map(o=>[o.source,o]))
  const inputs=m.inputs.slice(),mode=modeOf(m)
  if(mode==='weighted'&&inputs.length&&inputs.every(i=>i.locked))return m
  for(const key of selected){
    const opt=available.get(key)
    if(!opt||inputs.some(i=>i.source===key))continue
    if(mode==='raw'||mode==='score'){
      const current=inputs[0]
      const item=current?{...current,source:key,low:opt.low,high:opt.high}:addInput([],opt)[0]
      return combined(m,[item],opts)
    }
    // Keep every existing share (including unlocked and unrounded shares) intact.
    inputs.push({...nextInput(inputs,opt),weight:0})
  }
  if(inputs.length===m.inputs.length)return m
  if(!m.inputs.length)return combined(m,assignWeights(inputs),opts)
  const formula=calculation(m,mode,inputs).formula
  return {...m,inputs,formula}
}
export function references(s:Data,n:Node){
  const isDirect=(i:Input)=>i.source===n.id||i.source.split(':')[1]===n.id
  const list=orderedRows(s.tree).filter(v=>v.calc&&used(v.calc).some(isDirect))
  const visible=new Set(ringIds(s.tree))
  const more=[...meterKeys(s).map(k=>descriptor(s,k)).filter(m=>used(m).some(isDirect)).map(m=>m.label),
    ...(s.tree.tracking??[]).filter(c=>(!c.id.startsWith('quick-')||visible.has(c.id))&&(c.source===n.id||c.source.split(':')[1]===n.id)).map(c=>c.label||'Seurantakortti')]
  return {list,more}
}
