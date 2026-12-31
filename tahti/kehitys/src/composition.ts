import {lineKey} from './rows.ts'
import {defaultScale} from './scoring.ts'
import {spreadNames} from './spread.ts'
import {isBlank,type Tree,type Node,type Data,treeNode,lineage,buttonLike,active,rootOf,append} from './tree.ts'
import {localPart,isTime,meterUnit,type MeterPart,type SourceOption,type Meter,type Input,type Slot,newInput,letter,descriptor,sources,independent,meterKeys} from './meters.ts'
import {distribute,redistribute,level} from './distribution.ts'
import {ringIds} from './rings.ts'
import {tableRows} from './goal-table.ts'
import {parseFormula} from './formula.ts'

export const methods={weighted:'Painotus',raw:'Yksi arvo',KA:'Keskiarvo',SUMMA:'Summa',MIN:'Pienin',MAX:'Suurin',difference:'Erotus',ratio:'Suhde',score:'Pisteytys',formula:'Oma kaava'}
export type Mode=keyof typeof methods
export const modeOf=(m:Meter):Mode=>m.scale?'score':m.shortcut as Mode??(m.method==='default'?'weighted':m.method)
export function calculation(m:Meter,method:Mode,inputs:Input[]){
  // At tenth-percent precision, 33.4/33.3/33.3 is still an exact arithmetic mean.
  if(m.weightedMean!=null){m={...m};delete m.weightedMean}
  if(method==='KA'&&inputs.length>1){
    const weights=shares(inputs)
    if(Math.max(...weights)-Math.min(...weights)>1)m={...m,weightedMean:true}
  }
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
export function editableInputs(m:Meter){
  if(modeOf(m)==='KA'&&!m.weightedMean)return assignWeights(m.inputs,distribute(m.inputs.map(()=>1)))
  return assignWeights(m.inputs)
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
  // Weight, period and lag edits must not reset a user-defined unit or points scale.
  if(mode===modeOf(m)&&m.inputs.length===inputs.length&&inputs.every((v,i)=>
    v.source===m.inputs[i].source&&(v.method==='count')===(m.inputs[i].method==='count')&&
    (v.method==='sum')===(m.inputs[i].method==='sum')))return next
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

export type Pick=SourceOption&{part?:string,title:string,kind:string,owner?:string,blocked?:boolean,primaryScore?:boolean,rowField?:boolean,alias?:boolean}
const used=(m:Meter):Input[]=>{
  if(m.parts?.length)return [...used({...m,parts:undefined}),...m.parts.flatMap(p=>used(p.calc))]

  if(m.method==='formula')try{
    const vars=parseFormula(m.formula,m.inputs.map(i=>i.name)).used
    return m.inputs.filter(i=>vars.has(i.name))
  }catch{return m.inputs}
  return m.inputs
}
// One dependency walk per picker, shared by every score, value and rate alias.
function depends(s:Data,source:string,id:string,memo:Map<string,boolean>):boolean{
  const [type,key]=source.split(':')
  if(!['value','score','total','rate','meter','card'].includes(type))return false
  const node=type==='meter'||type==='card'?source:'value:'+key
  if(node==='value:'+id)return true
  if(memo.has(node))return memo.get(node)!
  memo.set(node,false)
  let blocked:boolean
  if(type==='card'){
    const ref=s.tree.tracking?.find(c=>c.id===key)
    blocked=!!ref&&depends(s,ref.source,id,memo)
  }else{
    const m=type==='meter'?descriptor(s,key as Slot):treeNode(s.tree,key)?.calc
    blocked=!!m&&used(m).some(i=>depends(s,i.source,id,memo))
  }
  memo.set(node,blocked)
  return blocked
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
function partOptions(p:MeterPart,opts:SourceOption[]):Pick[]{
  const m=p.calc,a=m.scale?m.inputs[0]:undefined
  const raw=a&&opts.find(o=>o.source===a.source)
  const base={part:p.id,title:p.label,group:'Välilaskut'}
  return [
    {...base,source:'local:'+p.id,kind:'Arvo',label:p.label+' · arvo',
      unit:a?.method==='count'?'kpl':raw?.unit??meterUnit(m),time:raw?.time??isTime(m),
      low:a?.low??m.min,high:a?.high??m.max},
    {...base,source:'localp:'+p.id,kind:'Pisteet',label:p.label+' · pisteet',unit:'p',low:0,high:100}
  ]
}
export function pickOptions(s:Data,target?:string,partId?:string):Pick[]{
  const nodes=new Map(s.tree.nodes.map(n=>[n.id,n]))
  const memo=new Map<string,boolean>()
  const opts:Pick[]=sources(s,'user-draft').map(opt=>{
    const owner=nodes.get(opt.source.split(':')[1]??opt.source)
    const blocked=!!target&&(owner?.id===target||depends(s,opt.source,target,memo))
    return {...opt,owner:owner?.id,rowField:owner?.control==='rows'&&(opt.source===owner.id||opt.source.startsWith('row:')),primaryScore:!!(owner?.formerId&&owner.goal),alias:!!owner?.calc?.scale&&opt.source==='score:'+owner.id,kind:owner?sourceName(owner,opt.source):opt.unit||'Arvo',title:owner?owner.label:opt.label,blocked}
  })
  const parts=target&&nodes.get(target)?.calc?.parts
  if(!parts||partId&&!parts.some(p=>p.id===partId))return opts
  const local:Pick[]=[]
  for(const p of parts){
    if(p.id===partId)break
    local.push(...partOptions(p,[...local,...opts]))
  }
  return [...local,...opts]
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
  if((mode==='weighted'||mode==='KA')&&inputs.length&&inputs.every(i=>i.locked))return m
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
  if(mode==='KA'&&m.weightedMean)return combined(m,inputs,opts)
  const formula=calculation(m,mode,inputs).formula
  return {...m,inputs,formula}
}
// Chip toggles never remove a whole family of windows, or another locked input.
export function toggleInput(m:Meter,opt:Pick,opts:Pick[]):Meter{
  const match=opts.find(o=>o.source===opt.source)
  if(!match||match.blocked||opt.blocked)return m
  const mode=modeOf(m),single=mode==='raw'||mode==='score'
  const list=editableInputs(m),index=list.findIndex(i=>i.source===match.source)
  if(index>=0){
    if(list.filter(i=>i.source===match.source).length>1)throw Error('Lähteellä on useita rivejä. Poista haluamasi rivi laskusta.')
    if(list[index].locked)throw Error('Vapauta painon lukitus ensin.')
    if(mode==='formula'&&used(m).some(i=>i.source===match.source))throw Error('Poista lähde ensin kaavasta.')
    return combined(m,removeInput(list,index),opts)
  }
  if(single)return applyPicks(m,[match.source],opts)
  const average=mode==='KA'||mode==='weighted'
  if(average&&list.length&&list.every(i=>i.locked))throw Error('Vapauta ensin vähintään yksi paino.')
  const added=addInput(list,match)
  const inputs=mode==='KA'&&!m.weightedMean?equalize(added):added
  return combined(m,inputs,opts)
}

export function meterAt(m:Meter,partId?:string):Meter{
  if(!partId)return m
  const p=m.parts?.find(p=>p.id===partId)
  if(!p)throw Error('Välilaskua ei löydy.')
  return p.calc
}
export function putMeter(m:Meter,partId:string|undefined,calc:Meter):Meter{
  if(!partId)return m.parts&&!Object.hasOwn(calc,'parts')?{...calc,parts:m.parts}:calc
  if(!m.parts?.some(p=>p.id===partId))throw Error('Välilaskua ei löydy.')
  const {parts,...step}=calc
  return {...m,parts:m.parts.map(p=>p.id===partId?{...p,label:step.label,calc:step}:p)}
}
function emptyPart(parts:MeterPart[]):MeterPart{
  let j=1
  while(parts.some(p=>p.label.trim().toLocaleLowerCase('fi')==='välilasku '+j))j++
  const label='Välilasku '+j
  return {label,id:lineKey(),calc:combined({...emptyMeter(label),format:'number'},[],[],'KA')}
}
export function addPart(m:Meter):Meter{
  if(m.parts?.length)return {...m,parts:[...m.parts,emptyPart(m.parts)]}
  const {parts,...calc}=m
  const first=emptyPart([])
  if(m.inputs.length)first.calc={...calc,label:first.label}
  const opts=partOptions(first,[])
  const firstInput=addInput([],opts[m.scale?1:0])
  const final=combined(emptyMeter(m.label),firstInput,opts,'KA')
  // When splitting an existing calculation the result and its display stay intact.
  return {...final,...(m.inputs.length?{format:m.format,unit:m.unit,min:m.min,max:m.max}:{}),
    icon:m.icon,parts:m.inputs.length?[first,emptyPart([first])]:[first]}
}
export function dropPart(m:Meter,partId:string):Meter{
  if(!m.parts?.some(p=>p.id===partId))throw Error('Välilaskua ei löydy.')
  const parts=m.parts.filter(p=>p.id!==partId)
  const ref=[...parts.map(p=>p.calc),m].find(calc=>calc.inputs.some(i=>localPart(i.source)===partId))
  if(ref)throw Error('Vaihda välilaskuun viittaava lähde ensin laskussa '+ref.label+'.')
  return {...m,parts:parts.length?parts:undefined}
}
export function promotePart(t:Tree,n:Node,partId:string,seed:Node):Tree{
  const p=n.calc?.parts?.find(p=>p.id===partId)
  if(!p||!p.calc.inputs.length||!p.label.trim())throw Error('Nimeä ja täytä välilasku ensin.')
  // Copy only the transitive predecessors, retaining their card-scoped identifiers.
  const needed=new Set<string>()
  function collect(calc:Meter){
    for(const input of calc.inputs){
      const id=localPart(input.source)
      if(id)needed.add(id)
    }
  }
  collect(p.calc)
  const parts:MeterPart[]=[]
  for(const previous of [...n.calc!.parts!].reverse()){
    if(!needed.has(previous.id))continue
    parts.unshift(previous)
    collect(previous.calc)
  }
  if(parts.length!==needed.size)throw Error('Tarkista välilaskun lähteet.')
  const base=p.label.trim().slice(0,64)
  let label=base,j=1
  while(t.nodes.some(o=>o.label===label))label=base+' '+(++j)
  const calc={...p.calc,label,parts:parts.length?parts:undefined}
  const card=calculated({...seed,label,icon:n.icon,parent:n.parent,tags:n.tags,tone:rootOf(t,n),independent:true},calc)
  const tree=append(t,card)
  if(!tree.gridOrder?.includes(n.id))return tree
  return {...tree,gridOrder:tree.gridOrder.flatMap(id=>id===n.id?[id,card.id]:[id])}
}

export function references(s:Data,n:Node){
  const isDirect=(i:Input)=>i.source===n.id||i.source.split(':')[1]===n.id
  const list=orderedRows(s.tree).filter(v=>v.calc&&used(v.calc).some(isDirect))
  const visible=new Set(ringIds(s.tree))
  const more=[...meterKeys(s).map(k=>descriptor(s,k)).filter(m=>used(m).some(isDirect)).map(m=>m.label),
    ...(s.tree.tracking??[]).filter(c=>(!c.id.startsWith('quick-')||visible.has(c.id))&&(c.source===n.id||c.source.split(':')[1]===n.id)).map(c=>c.label||'Seurantakortti')]
  return {list,more}
}
