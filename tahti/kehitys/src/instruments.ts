import {type Data,type Node,type Tree,treeNode,rootOf,active,scoreEnabled,round,amountText,replace,append} from './tree.ts'
import {allInputs,type Meter,type Reader,newInput} from './meters.ts'
import {combined,calculated,pickOptions,emptyMeter} from './composition.ts'
import {timeScale} from './model.ts'
import {readValue} from './insights.ts'
import {boardOf} from './board.ts'

export function instrument(s:Data,n:Node,seed:Node,legacy=false){
  const opts=pickOptions(s)
  const key=!legacy&&n.formerId&&n.goal?'score:'+n.id:n.calc?'value:'+n.id:n.source??n.id
  const source=opts.find(o=>o.source===key)??opts.find(o=>o.source==='score:'+n.id)
  if(!source)throw Error('Kortilta puuttuu lähde.')
  const base=n.label.trim().slice(0,55)+' · pisteet'
  let label=base,count=1
  while(s.tree.nodes.some(o=>o.label===label))label=base+' '+(++count)
  const calc=combined(emptyMeter(label),[{...newInput('A',source),weight:100}],opts,legacy?'raw':'score')
  if(legacy&&n.kind==='button'&&(n.method==='mean'||n.method==='blend')){calc.max=100;calc.unit='%'}
  if(legacy&&n.field)calc.max=Math.max(calc.max,n.field.max)
  return calculated({...seed,label,parent:n.parent,tags:n.tags,icon:n.icon,tone:rootOf(s.tree,n),independent:true},calc)
}

export function savedTimeScale(s:Data,n?:Node){
  const f=n?.field,unit=timeScale(f)
  if(!unit||!n||!f||n.calc||n.control==='rows'||n.kind==='choice')return
  const uses=(source:string)=>source===n.id||source.split(':')[1]===n.id
  if(f.time||n.goal!=null||Object.values(s.days).some(d=>readValue(d,f)!=null||d.samples?.[f.key]?.length)||
    s.tree.nodes.some(o=>o.calc&&allInputs(o.calc).some(i=>uses(i.source)))||
    s.tree.tracking?.some(c=>uses(c.source))||Object.values(s.tree.meters??{}).some(m=>m&&allInputs(m).some(i=>uses(i.source))))return unit
}

export function linkedMeters(t:Tree,n:Node){
  const id=n.source??n.id
  return t.nodes.filter(m=>m.id!==n.id&&m.calc&&active(t,m)&&allInputs(m.calc).some(i=>
    i.source===id||i.source.split(':')[1]===n.id))
}
export function supplement(t:Tree,n:Node,date:string,read:Reader){
  if(!n.secondary)return ''
  const item=linkedMeters(t,n).find(v=>v.id===n.secondary)
  if(!item)return ''
  const scored=scoreEnabled(t,item)
  const value=read.sample((scored?'score:':'value:')+item.id,date)
  return value==null?'':scored?round(value)+' p':amountText(item,value)
}

// A deliberate, atomic split. All observation keys, raw references and forms keep
// their identity. Only references to the original target follow its new owner.
export function splitTarget(s:Data,n:Node,seed:Node):Tree{
  if(!n.goal||n.calc||!treeNode(s.tree,n.id))return s.tree
  const {goal,period,method,mix,curve,curveX,upper,precise,ceiling,weight,locked,...input}=n
  const card={...instrument(s,n,seed,true),goal,period,method,mix,curve,curveX,upper,precise,ceiling,weight,locked,formerId:n.id}
  const a='quick-'+n.id,b='quick-'+card.id
  const refs=new Map(['score','total','target','rate'].map(k=>[k+':'+n.id,k+':'+card.id]))
  const old=s.tree.tracking?.find(c=>c.id===a)
  const moveRing=!!old&&refs.has(old.source)
  if(moveRing)refs.set('card:'+a,'card:'+b)
  const ring=(id:string)=>id===a&&moveRing?b:id
  function remap(m:Meter):Meter{
    if(!allInputs(m).some(i=>refs.has(i.source)))return m
    const inputs=m.inputs.map(i=>({...i,source:refs.get(i.source)??i.source}))
    return {...m,inputs,...(m.parts?{parts:m.parts.map(p=>({...p,calc:remap(p.calc)}))}:{})}
  }
  const t=append(replace(s.tree,{...input,secondary:n.secondary??card.id}),card)
  const order=t.gridOrder?.flatMap(id=>id===n.id?[id,card.id]:[id])
  return {...t,gridOrder:order,board:boardOf(s.tree),nodes:t.nodes.map(o=>o.calc?{...o,calc:remap(o.calc)}:o),
    home:t.home.map(id=>id===n.id?card.id:id),
    tracking:t.tracking?.map(c=>({...c,source:refs.get(c.source)??c.source,id:ring(c.id),label:moveRing&&c.id===a?card.label:c.label})),
    ringOrder:t.ringOrder?.map(ring),ringBreaks:t.ringBreaks?.map(ring),
    meters:t.meters&&Object.fromEntries(Object.entries(t.meters).map(([id,m])=>[id,m&&remap(m)]))}
}
