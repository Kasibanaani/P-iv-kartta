import {type Data,type Tree,type Node,active,children,lineage,treeNode,replace,periodDays,scoreEnabled,append} from './tree.ts'
import {type Input,checkMeter,newInput,letter} from './meters.ts'
import {localKey} from './model.ts'
import {distribute,redistribute} from './distribution.ts'
import {validMix} from './windows.ts'
import {ringIds,toggleRing,track,fromGoal} from './rings.ts'

export function maximumGoal(n:Node){
  const options=n.options??[]
  const max=n.kind==='button'?n.method==='mean'||n.method==='blend'?100:1:
    n.kind==='choice'?(n.multi?options.reduce((a,o)=>a+o.value,0):Math.max(0,...options.map(o=>o.value))):n.field?.max??1
  return max*(!n.method||n.method==='sum'?periodDays(n):1)
}
export function quickGoal(n:Node){
  const d={...n,method:n.method??(n.kind==='amount'||n.kind==='button'?'sum':'today'),period:n.period??7,weight:n.weight||10,changed:localKey()}
  const max=maximumGoal(d)
  const target=n.kind==='button'?3:n.kind==='amount'?8:n.kind==='choice'?max:Math.max(1,Math.round(max*.8))
  return {...d,goal:Math.min(target,max)||undefined}
}

export function tableRows(t:Tree,root?:string,search='',folded:string[]=[]){
  const needle=search.trim().toLocaleLowerCase('fi')
  const rows:Node[]=[]
  function visit(n:Node,inherited=false){
    const show=inherited||!needle||n.label.toLocaleLowerCase('fi').includes(needle)
    if(show)rows.push(n)
    if(needle||!folded.includes(n.id))children(t,n.id).forEach(ch=>visit(ch,show))
  }
  children(t).filter(n=>!root||n.id===root).forEach(n=>visit(n))
  return rows
}

export function changeMethod(n:Node,method:NonNullable<Node['method']>):Node{
  const rate=(v:Node['method'])=>n.kind==='button'&&(v==='mean'||v==='blend')
  const goal=n.goal&&rate(n.method)!==rate(method)?rate(method)?80:1:n.goal
  return {...n,method,period:method==='today'?1:method==='blend'?n.period??7:periodDays(n),
    goal,ceiling:n.ceiling!=null&&goal!==n.goal?goal:n.ceiling}
}
export function changePeriod(n:Node,days:number):Node{
  const method=n.method==='today'||n.method==='blend'?n.kind==='button'||n.kind==='amount'?'sum':'mean':n.method??'sum'
  return {...changeMethod(n,method),period:days}
}
export function changeTarget(n:Node,value?:number):Node{
  if(value==null)return {...n,goal:undefined,upper:false,precise:false,ceiling:undefined}
  return {...n,goal:value,method:n.method??(n.kind==='button'||n.kind==='amount'?'sum':'today'),period:n.period??7}
}

export function rowIssue(s:Data,n:Node){
  if(!n.label.trim())return 'Anna riville nimi.'
  if(n.calc){
    const problem=checkMeter(s,'user-draft',n.id)
    if(problem)return problem
  }
  if(n.goal!=null){
    if(!(n.goal>0)||n.goal>maximumGoal(n))return 'Tarkista tavoite ja jakso. Enimmäisarvo on '+maximumGoal(n)+'.'
    if(n.ceiling!=null&&n.goal>n.ceiling)return 'Tarkista tavoitealueen yläraja.'
    if(n.method==='blend'&&!validMix(n.mix))return 'Anna vähintään yhdelle jaksolle paino.'
    if(n.kind==='button'&&!Number.isInteger(n.goal))return 'Käytä kokonaista lukua.'
  }
  if(n.kind==='choice'&&(!n.options?.length||n.options.some(o=>!o.label.trim())))return 'Nimeä vaihtoehdot.'
  if(n.field&&!n.calc&&n.field.max<=(n.field.min??0))return 'Tarkista asteikon rajat.'
}
export function updateNode(t:Tree,n:Node,day=localKey()){
  const label=n.label
  const node={...n,changed:day,field:n.field&&{...n.field,label,
    max:n.kind==='choice'?Math.max(1,...(n.options??[]).map(o=>o.value),n.multi?n.options!.reduce((sum,o)=>sum+o.value,0):0):n.field.max},
    calc:n.calc&&{...n.calc,label,icon:n.icon}}
  let tree=replace(t,node)
  const id='quick-'+n.id
  const ring=tree.tracking?.find(c=>c.id===id)
  if(ring){
    const points=ring.source.startsWith('score:')&&scoreEnabled(tree,node)
    tree=track(tree,{...ring,label,icon:n.icon,source:fromGoal(node,points).source},!n.archived&&ringIds(tree).includes(id))
  }
  return tree
}
export function setQuickRing(t:Tree,n:Node,show:'value'|'score'|'off'){
  const id='quick-'+n.id
  if(show==='off')return toggleRing(t,id,false)
  const previous=t.tracking?.find(c=>c.id===id)
  return track(t,{...fromGoal(n,show==='score'),...previous,id,label:n.label,icon:n.icon,source:fromGoal(n,show==='score').source},true)
}

// Only a unique, explicit reference in a weighted parent has an editable share.
export function weightRow(t:Tree,n:Node){
  const parent=treeNode(t,n.parent)
  const m=parent?.calc
  if(!parent||!m||m.method!=='weighted')return
  const rows=m.inputs.filter(i=>i.source==='score:'+n.id||i.source==='value:'+n.id||i.source===n.id)
  if(rows.length!==1)return
  const index=m.inputs.indexOf(rows[0]),ticks=distribute(m.inputs.map(i=>i.weight)),locks=m.inputs.map(i=>!!i.locked)
  const free=locks.filter(v=>!v).length
  const max=ticks.reduce((v,w,i)=>locks[i]?v:v+w,0)/10
  return {parent,m,index,ticks,locks,max,free,value:ticks[index]/10,locked:locks[index]}
}
export function changeWeight(t:Tree,n:Node,value:number|'lock'){
  const row=weightRow(t,n)
  if(!row)return t
  const {parent,m,ticks,locks,index,locked,free}=row
  if(!locked&&free<2)return t
  if(value==='lock')locks[index]=!locked
  else if(locked)return t
  const next=typeof value==='number'?redistribute(ticks,locks,index,value):ticks
  return updateNode(t,{...parent,calc:{...m,inputs:m.inputs.map((input,i)=>({...input,weight:next[i]/10,locked:locks[i]}))}})
}
export function connectScore(t:Tree,n:Node){
  const parent=treeNode(t,n.parent),m=parent?.calc
  if(!parent||!m||m.method!=='weighted'||!scoreEnabled(t,n)||weightRow(t,n))return t
  if(m.inputs.some(input=>input.source==='score:'+n.id)||m.inputs.every(i=>i.locked))return t
  let i=0
  while(m.inputs.some(v=>v.name===letter(i)))i++
  const item:Input=newInput(letter(i),{label:n.label,source:'score:'+n.id,unit:'p',low:0,high:100,group:''})
  const ticks=distribute(m.inputs.map(v=>v.weight)),locks=m.inputs.map(v=>!!v.locked)
  const weights=redistribute([...ticks,0],[...locks,false],ticks.length,100/(ticks.length+1))
  return updateNode(t,{...parent,calc:{...m,inputs:[...m.inputs,item].map((v,j)=>({...v,weight:weights[j]/10}))}})
}
export type DataColumn='label'|'goal'|'period'|'weight'
export function decimal(text:string){
  const value=text.trim().replace(',','.')
  return /^\d+(?:\.\d+)?$/.test(value)&&Number.isFinite(Number(value))?Number(value):undefined
}
export function putValue(t:Tree,id:string,col:DataColumn,text:string):Tree{
  const n=treeNode(t,id)!
  if(col==='label'){
    if(text.length>70)throw Error('Nimen enimmäispituus on 70 merkkiä.')
    return updateNode(t,{...n,label:text})
  }
  const v=decimal(text)
  if(col==='goal'&&!text.trim())return updateNode(t,changeTarget(n))
  if(v==null)throw Error('Syötä numero.')
  if(col==='weight'){
    const w=weightRow(t,n)
    if(!w||w.locked||w.free<2)throw Error('Painoa ei voi muuttaa tällä rivillä.')
    if(v>w.max)throw Error('Suurin vapaa paino on '+w.max+' %.')
    return changeWeight(t,n,v)
  }
  if(col==='period'&&(!Number.isInteger(v)||v<1||v>365))throw Error('Jakso on 1–365 päivää.')
  if(col==='goal'&&v<=0)throw Error('Tavoitteen on oltava suurempi kuin nolla.')
  return updateNode(t,col==='period'?changePeriod(n,v):changeTarget(n,v))
}
// A clipboard operation succeeds as one draft change, or the old tree stays intact.
export function pasteCells(t:Tree,ids:string[],first:DataColumn,source:string){
  const cols:DataColumn[]=['label','goal','period']
  const rows=source.replace(/\r\n?/g,'\n').replace(/\n$/,'').split('\n')
  if(first==='weight')throw Error('Muuta painot yksi kerrallaan, jotta osuudet pysyvät sadassa prosentissa.')
  if(rows.length>ids.length)throw Error('Liitettävälle alueelle ei ole tarpeeksi näkyviä rivejä.')
  let out=t
  for(const [i,row] of rows.entries()){
    const data=row.split('\t')
    for(const [j,text] of data.entries()){
      const column=cols[cols.indexOf(first)+j]
      if(!column)throw Error('Liitä enintään nimi, tavoite ja päivät.')
      if(text.trim())out=putValue(out,ids[i],column,text.trim())
    }
  }
  return out
}

export function insertNode(t:Tree,n:Node,after?:string){
  const next=append(t,n)
  const index=t.nodes.findIndex(v=>v.id===after&&v.parent===n.parent)
  if(index<0)return next
  const nodes=[...t.nodes]
  nodes.splice(index+1,0,n)
  return {...next,nodes}
}
export function duplicateRow(n:Node,id:string):Node{
  // Duplicate the settings only. Manual values and check-ins need new storage keys.
  const key=n.calc?'virtual-'+id:id
  const label=n.label.slice(0,62)+' (kopio)'
  return {...n,id,label,source:undefined,locked:false,changed:localKey(),options:n.options?.map(o=>({...o})),
    field:n.field&&{...n.field,label,key,area:undefined},calc:n.calc&&{...n.calc,label}}
}
export const allowedParents=(t:Tree,n:Node)=>t.nodes.filter(v=>active(t,v)&&!lineage(t,v).includes(n))
