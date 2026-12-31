import type {RowSpec} from './rows.ts'
import type {Board} from './board.ts'
import type {Aggregate} from './entries.ts'
import type {View,Schedule} from './views.ts'
import {originalRings} from './rings.ts'
import {distribute} from './distribution.ts'
import {type TrackingCard,longest,rolling} from './windows.ts'
import {makeReader,type Meters,type Meter} from './meters.ts'
import {type Store,type Area,type Day,type GoalKey,areas,titles,clamp,format,goals,goalKeys,range,rest,offset,num,asDate} from './model.ts'
import {setValue,type FormSettings,type Rule,type Metric,formFor,metrics,readValue} from './insights.ts'
import {reward} from './curve.ts'

export type Kind='group'|'button'|'amount'|'slider'|'choice'
export type Answer={id:string,label:string,value:number}
export type Node=Rule&{
  showTime?:boolean,fill?:boolean,
  secondary?:string,formerId?:string,
  tags?:string[],calc?:Meter,rowSpec?:RowSpec,control?:'rows'|'spread'|'slider'|'number'|'amount'|'timer',repeat?:Aggregate,check?:boolean,timer?:boolean,durationRequired?:boolean,timerForm?:string,moreTimerForms?:string[],
  precise?:boolean,ceiling?:number,stepSize?:number,sliderMax?:number,independent?:boolean,

  icon?:string,tone?:Area,options?:Answer[],multi?:boolean,
  id:string,label:string,parent?:string,kind:Kind,field?:Metric,amount?:number,
  plan?:boolean,locked?:boolean,archived?:boolean,upper?:boolean,source?:string,changed?:string
}
export type Place='am'|'day'|'home'
export type Tree={board?:Board,gridOrder?:string[],tagNames?:string[],views?:View[],schedule?:Schedule,ringOrder?:string[],ringBreaks?:string[],ringColumns?:number,tracking?:TrackingCard[],meters?:Meters,headline?:string,caption?:string,general?:boolean,layout?:Panel[],nodes:Node[],am:string[],day:string[],home:string[]}
export type Data=Store&{tree:Tree}
export const places:Record<Place,string>={am:'Aamu',day:'Päivä',home:'Etusivu'}
export const kinds:Record<Kind,string>={group:'Ryhmä',button:'Painike',amount:'Määrä',slider:'Liukusäädin',choice:'Valinnat'}
export const round=(n?:number)=>n==null?'–':num(Math.round(n*10)/10)
export const periodDays=(m:{method?:string,mix?:number[],period?:number})=>m.method==='blend'?longest(m.mix):m.method==='today'?1:Math.round(clamp(m.period??7,1,365))
export const periodName=(m:Rule)=>m.method==='blend'?'Painotettu ka.':m.method==='today'?'Päivä':periodDays(m)+' pv '+(m.method==='mean'?'keskiarvo':'summa')
export const fieldId=(key:string)=>'field-'+key
export const isRoot=(node:Node)=>node.parent==null
// An independent group with no calculation is a named, unconfigured card.
export const isBlank=(n:Node)=>n.kind==='group'&&!!n.independent&&!n.calc
export const buttonLike=(n:Node)=>!isBlank(n)&&(n.kind==='group'||n.kind==='button')
export const markKey=(n:Node)=>n.source??n.id
export const treeNode=(t:Tree,id?:string)=>t.nodes.find(n=>n.id===id)
export function lineage(t:Tree,n:Node){
  const chain=[n]
  while(chain[0].parent){
    const p=treeNode(t,chain[0].parent)
    if(!p||chain.includes(p))break
    chain.unshift(p)
  }
  return chain
}
export function rootOf(t:Tree,n:Node):Area {
  const root=lineage(t,n)[0]
  return n.tone??root.tone??(areas.includes(root.id as Area)?root.id as Area:'money')
}
export const path=(t:Tree,n:Node)=>lineage(t,n).map(m=>m.label).join(' › ')
export const active=(t:Tree,n:Node)=>!lineage(t,n).some(m=>m.archived)
export const children=(t:Tree,id?:string)=>t.nodes.filter(n=>n.parent===id&&!n.archived)
export function placed(t:Tree,key:Place){
  return t[key].map(id=>treeNode(t,id)).filter((n):n is Node=>!!n&&!isBlank(n)&&active(t,n))
}
export function place(t:Tree,key:Place,id:string){
  const entries=t[key]
  return {...t,[key]:entries.includes(id)?entries.filter(k=>k!==id):[...entries,id]}
}
export function append(t:Tree,node:Node) {
  const parent=treeNode(t,node.parent)
  if((node.parent&&!parent)||treeNode(t,node.id))throw Error('Virheellinen kohderyhmä.')
  return {...t,nodes:[...t.nodes,node]}
}
export function replace(t:Tree,node:Node) {
  const parent=treeNode(t,node.parent)
  const original=treeNode(t,node.id)
  if(!original||(!isRoot(node)&&(!parent||lineage(t,parent).some(p=>p.id===node.id))))throw Error('Virheellinen siirto.')
  return {...t,nodes:t.nodes.map(n=>n.id===node.id?n.parent!==node.parent?{...node,locked:false}:node:n)}
}

export function buildTree(store:Store):Tree {
  if(store.tree)return store.tree
  const form=formFor(store),available=metrics(form)
  const t:Tree={nodes:areas.map(a=>({id:a,label:titles[a],kind:'group',plan:true})),am:[],day:[],home:[]}
  for(const a of form.actions){
    const parent=a.area??'mind'
    const oldDone=a.links?.find(l=>l.key==='__done')
    const onlyButton=oldDone&&!a.questions?.length&&a.links?.length===1
    t.nodes.push({id:a.id,label:a.label,parent,kind:onlyButton?'button':'group',weight:a.weight??10,plan:a.plan,
      method:onlyButton?oldDone.method:undefined,period:onlyButton?oldDone.period:undefined,goal:onlyButton?oldDone.goal:undefined,curve:onlyButton?oldDone.curve:undefined,curveX:onlyButton?oldDone.curveX:undefined})
    if(!a.hidden)t.day.push(a.id)
    if(!a.hidden&&a.plan)t.am.push(a.id)
    for(const q of a.questions??[]){
      t.nodes.push({id:'counter-'+q.key,label:q.label,parent:a.id,kind:'amount',field:{label:q.label,key:q.key,unit:q.unit,max:q.max},
        amount:q.amount,weight:q.weight??10,archived:q.hidden,curve:q.curve,curveX:q.curveX,goal:q.goal,method:q.method??'sum',period:q.period})
    }
    for(const link of a.links??[]){
      if(onlyButton)break
      const m=available.find(v=>v.key===link.key)
      const id='link-'+a.id+'-'+link.key
      if(m)t.nodes.push({...link,id,label:m.label,kind:'slider',parent:a.id,field:m})
      else if(link.key==='__done')t.nodes.push({...link,id,label:'Tehdyt päivät',kind:'button',parent:a.id,source:a.id,plan:a.plan})
    }
  }
  if(!form.actions.some(a=>a.label.toLowerCase()==='pyöräily'||a.id==='cycle')){
    t.nodes.push({id:'cycle',parent:'sport',label:'Pyöräily',kind:'group',plan:true,weight:10})
    t.am.splice(1,0,'cycle')
  }
  for(const m of available){
    const k=m.key as GoalKey, pin=store.prefs.active.includes(k),target=goalKeys.includes(k)?store.prefs.goals[k]:undefined
    const parent=m.area??'mind'
    const inherited=t.nodes.some(n=>n.goal&&rootOf(t,n)===parent)
    t.nodes.push({id:fieldId(m.key),kind:'slider',label:goals[k]?.label??m.label,field:m,parent,method:'today',
      weight:inherited?0:10,goal:pin||k==='sleep'||(store.sampleSections&&k==='spent'&&!inherited)?target:undefined,upper:k==='spent'})
  }
  t.home=store.prefs.active.map(fieldId)
  t.day.push(...form.selected.map(fieldId))
  t.am.push(...['sleep','quality','energy'].map(fieldId))
  return t
}
// Keep journal, comparisons and weekly tables on the same measurement keys as the tree.
function formFrom(t:Tree):FormSettings{
  const actions=t.nodes.filter(buttonLike).filter(n=>!n.source).map(n=>({
    id:n.id,label:n.label,area:rootOf(t,n),plan:!!n.plan,hidden:!active(t,n)||!t.day.includes(n.id),
    questions:t.nodes.filter(ch=>ch.parent===n.id&&ch.kind==='amount').map(q=>({...q.field!,label:q.label,
      amount:q.amount??1,hidden:!active(t,q),goal:q.goal,weight:q.weight,method:q.method,period:q.period,mix:q.mix,curve:q.curve,curveX:q.curveX}))
  }))
  const custom:Metric[]=[]
  for(const n of t.nodes)if((n.kind==='slider'||n.kind==='choice')&&n.field&&!n.field.area&&!custom.some(m=>m.key===n.field!.key))custom.push({...n.field,label:n.label})
  return {actions,custom,selected:placed(t,'day').filter(n=>n.kind==='slider').map(n=>n.field!.key)}
}
export function withTree(store:Store,t=store.tree??buildTree(store)):Data{
  if(store.sampleSections&&!t.ringOrder)t={...t,ringOrder:[...originalRings]}
  const source=treeNode(t,fieldId('sleep'))
  const sleep=source?.goal?Math.max(1,Math.round(source.goal/(source.method==='sum'?periodDays(source):1))):undefined
  const prefs={...store.prefs,goals:{...store.prefs.goals,sleep:sleep??store.prefs.goals.sleep}}
  const removed=store.tree&&store.tree!==t?store.tree.nodes.filter(n=>!treeNode(t,n.id)):[]
  if(!removed.length)return {...store,tree:t,prefs,form:formFrom(t)}
  prefs.active=prefs.active.filter(k=>!removed.some(n=>n.id===fieldId(k)))
  const snooze=store.snooze&&Object.fromEntries(Object.entries(store.snooze).filter(([id])=>treeNode(t,id)))
  const used=(key:string)=>removed.some(n=>key===n.field?.key||key===n.id||key.split(':')[1]===n.id)||
    store.tree?.tracking?.some(c=>c.id===key&&!t.tracking?.some(v=>v.id===key))
  const c=store.comparison
  return {...store,tree:t,prefs,form:formFrom(t),snooze,comparison:c&&(used(c.x)||used(c.y))?undefined:c}
}
export const amountText=(n:Node,v?:number)=>v==null?'–':n.control==='rows'&&v===1&&n.rowSpec?'1 '+n.rowSpec.name.toLocaleLowerCase('fi'):n.calc?.format==='minutes'||n.calc?.format==='hours'?format(v,{key:'time',label:n.label,max:1440,unit:n.calc.format==='hours'?'h':'min',time:true}):n.repeat==='count'&&n.field?.time?num(v)+' kpl':n.kind==='button'&&(n.method==='mean'||n.method==='blend')?num(v)+' %':n.field?format(n.field.key==='sleep'?Math.round(v):v,n.field):num(v)+' pv'
export function rawValue(n:Node,d?:Day){
  if(n.control==='rows')return d?.rows?.[n.id]?.length||undefined
  if(buttonLike(n))return d?.actions?.[markKey(n)]==='done'?1:d?.skipped?.[markKey(n)]?0:undefined
  return n.field&&readValue(d,n.field)
}
export function goalValue(n:Node,d?:Day){
  if(n.kind==='button'&&(n.method==='mean'||n.method==='blend'))return d?rawValue(n,d)===1?100:0:undefined
  return rawValue(n,d)
}
export function mark(day:Day,n:Node,planMode=false){
  const k=markKey(n),states={...day.actions}
  if(states[k]==='done')delete states[k]
  else if(states[k]==='plan'||(!planMode&&!n.plan))states[k]='done'
  else states[k]='plan'
  const d={...day}
  if(Object.keys(states).length)d.actions=states
  else delete d.actions
  return d
}
export function scoreEnabled(t:Tree,n:Node):boolean{
  return n.calc?!!n.goal||n.calc.format==='points':n.kind!=='group'||n.independent?!!n.goal:children(t,n.id).some(ch=>scoreEnabled(t,ch))
}
export function allocation(t:Tree,parent:string){
  const kids=children(t,parent).filter(c=>scoreEnabled(t,c))
  const values=kids.map(c=>Math.max(0,c.weight??10))
  const total=values.reduce((a,b)=>a+b,0)
  const locked=kids.map((n,i)=>n.locked?Math.round(values[i]*10):0)
  const remaining=1000-locked.reduce((sum,w)=>sum+w,0)
  if(remaining>=0&&kids.some(n=>n.locked)&&kids.some(n=>!n.locked)){
    const pool=distribute(values.filter((_,i)=>!kids[i].locked),remaining)
    let j=0
    return kids.map((node,i)=>{
      const ticks=node.locked?locked[i]:pool[j++]
      return {node,ticks,fraction:ticks/1000}
    })
  }
  const ticks=distribute(values)
  return kids.map((node,i)=>({node,ticks:ticks[i],fraction:total?values[i]/total:1/kids.length}))
}
export function toggleLock(t:Tree,parent:string,node:Node){
  const shares=allocation(t,parent)
  const normalized=assignWeights(t,parent,shares.map(r=>r.ticks))
  return replace(normalized,{...treeNode(normalized,node.id)!,locked:!node.locked})
}
export function assignWeights(t:Tree,parent:string,ticks:number[]){
  const rows=allocation(t,parent)
  if(rows.length!==ticks.length||ticks.some(w=>w<0||!Number.isInteger(w))||ticks.reduce((a,b)=>a+b,0)!==1000)return t
  const weights=new Map(rows.map(({node},i)=>[node.id,ticks[i]/10]))
  return {...t,nodes:t.nodes.map(n=>weights.has(n.id)?{...n,weight:weights.get(n.id)}:n)}
}
export function share(t:Tree,n:Node){
  if(!n.parent)return 100
  const p=treeNode(t,n.parent)
  if(p?.calc){
    const inputs=p.calc.inputs
    const sum=inputs.reduce((v,i)=>v+i.weight,0)
    return p.calc.method==='weighted'&&sum?100*inputs.filter(i=>i.source==='score:'+n.id).reduce((v,i)=>v+i.weight,0)/sum:0
  }
  if(p?.independent||p?.kind!=='group')return 0
  return (allocation(t,n.parent).find(row=>row.node.id===n.id)?.ticks??0)/10
}
export type Result={value?:number,score?:number,ratio:number,full:boolean,observations:number}
// A scored card can read a field from an unscored source, including through a
// local intermediate calculation. Keep the source's interpretation with the score.
function rules(n:Node){
  const fields=n.rowSpec?.fields.map(f=>[f.id,f.summary,f.unit,!!f.time]).sort((a,b)=>String(a[0]).localeCompare(String(b[0])))
  return JSON.stringify([
    n.parent,!!n.archived,n.goal,n.weight??10,!!n.locked,n.method,n.period,n.mix,n.curve,!!n.upper,n.precise,n.ceiling,n.calc,
    n.kind,n.control,n.repeat,n.source,n.formerId,n.field?.key,n.field?.area,n.field?.unit,!!n.field?.time,fields
  ],(key,value)=>key==='label'||key==='icon'?undefined:value)
}
function rulesChanged(before:Node[],after:Node[]){
  if(before===after)return false
  const old=new Map(before.map(n=>[n.id,n]))
  for(const n of after){
    const previous=old.get(n.id)
    old.delete(n.id)
    if(previous===n)continue
    // A brand new observation has no earlier score or dependants.
    if(!previous){
      if(n.goal||n.calc?.format==='points')return true
    }else if(rules(previous)!==rules(n))return true
  }
  return old.size>0
}
// One snapshot per change day, so a later correction to an old log uses that day's scoring rules.
export function preserveScores(before:Data,after:Data,today:string):Data{
  const log=before.scoreRules??[]
  if(log.some(v=>v.until===today)||!Object.keys(before.days).some(d=>d<today)||!rulesChanged(before.tree.nodes,after.tree.nodes))return after
  return {...after,scoreRules:[...log,{until:today,nodes:before.tree.nodes}].sort((a,b)=>a.until.localeCompare(b.until))}
}
export function dailyRules(store:Data,n:Node,date:string){
  const version=store.scoreRules?.find(v=>date<v.until)
  const tree=version&&(store.tree.nodes===version.nodes?store.tree:{...store.tree,nodes:version.nodes})
  const previous=tree&&(treeNode(tree,n.id)??(n.formerId?treeNode(tree,n.formerId):undefined))
  if(previous?.goal&&!n.calc&&!n.goal&&store.tree.nodes.some(v=>v.formerId===n.id))return {tree:store.tree,n}
  if(tree&&previous&&scoreEnabled(tree,previous))return {tree,n:previous}
  return {tree:store.tree,n}
}
export type Sampler=(key:string,date:string)=>number|undefined
export function evaluate(store:Data,n:Node,date:string,sample?:Sampler):Result{
  const daily=dailyRules(store,n,date)
  return calculate(daily.tree===store.tree?store:{...store,tree:daily.tree},daily.n,date,daily.tree===store.tree?sample:undefined)
}
function calculate(store:Data,n:Node,date:string,sample?:Sampler):Result{
  if(n.kind==='group'&&!n.calc&&!n.independent){
    const list=allocation(store.tree,n.id).filter(k=>k.fraction>0)
    let sum=0,count=0
    for(const {node,fraction} of list){
      const r=calculate(store,node,date,sample)
      if(r.score!=null){sum+=r.score*fraction;count++}
    }
    const value=count?clamp(sum,0,100):undefined
    const marked=!list.length&&rawValue(n,store.days[date])===1
    return {observations:count,value,score:value==null?undefined:100*reward(n.curve,value/100),ratio:marked?1:(value??0)/100,
      full:value!=null?value>=99.999999:marked}
  }
  const today=periodDays(n)===1||!n.goal
  const get=sample??(n.calc?makeReader(store).sample:undefined)
  const original=n.formerId&&n.goal&&n.calc?.method==='raw'&&!n.calc.scale?treeNode(store.tree,n.formerId):undefined
  const input=n.calc?.inputs[0]
  const plain=original&&input?.source===markKey(original)&&input.method==='mean'&&input.period===1&&!input.lag?{...original,method:n.method}:undefined
  const {value,count}=rolling(date,k=>plain?goalValue(plain,store.days[k]):n.calc?get!('value:'+n.id,k):goalValue(n,store.days[k]),{method:n.goal?n.method??'sum':'today',period:today?1:periodDays(n),mix:n.mix})
  const resting=(plain??n).field?.key==='min'&&today&&store.days[date]?.sport?.type===rest
  const target=n.goal??(n.calc?.format==='points'?100:undefined)
  const upper=n.ceiling??(n.precise||n.upper?target:undefined)
  const ratio=resting?1:value==null?0:!target?1:upper!=null&&value>upper?clamp(upper/value):n.upper?1:clamp(value/target)
  const score=target!=null&&(value!=null||resting)?100*reward(n.curve,ratio):undefined
  return {value,score,ratio,observations:count,full:ratio>=1}
}
export function history(s:Data,n:Node,date:string,length:number,read=makeReader(s)){
  return range(date,length).map(key=>evaluate(s,n,key,read.sample))
}
export function historyValues(s:Data,n:Node,date:string,length:number,read=makeReader(s)){
  if(!scoreEnabled(s.tree,n))return range(date,length).map(k=>n.calc?read.sample('value:'+n.id,k):rawValue(n,s.days[k]))
  return range(date,length).map(k=>read.sample('score:'+n.id,k))
}
export function week(s:Data,date:string){
  const mon=offset(date,-((asDate(date).getDay()+6)%7))
  const list=placed(s.tree,'home')
  const dates=range(offset(mon,6),7)
  const results=dates.map(key=>{
    const current=key<=date&&key>=s.start
    return {key,current,points:current?list.filter(n=>evaluate(s,n,key).full).length:0,pace:current?s.prefs.pace:0}
  })
  return {results,mine:results.reduce((a,b)=>a+b.points,0),other:results.reduce((a,b)=>a+b.pace,0),goal:dates.filter(k=>k>=s.start).length*s.prefs.pace}
}

export function answer(day:Day,n:Node,id:string){
  const was=day.answers?.[n.id]??[]
  const next=was.includes(id)?was.filter(k=>k!==id):n.multi?[...was,id]:[id]
  const answers={...day.answers}
  if(next.length)answers[n.id]=next
  else delete answers[n.id]
  const total=n.options!.filter(o=>next.includes(o.id)).reduce((sum,o)=>sum+o.value,0)
  const d=setValue(day,n.field!,next.length?total:undefined)
  if(Object.keys(answers).length)d.answers=answers
  else delete d.answers
  return d
}
export function answerNames(n:Node,d?:Day){
  return n.options?.filter(o=>d?.answers?.[n.id]?.includes(o.id)).map(o=>o.label).join(', ')??''
}
export type Panel='hero'|'overview'|'tracking'|'areas'
export const panels:Panel[]=['hero','overview','tracking','areas']
export function reorder<T>(items:T[],i:number,step:number){
  const next=items.slice()
  if(i>=0&&i<items.length&&i+step>=0&&i+step<items.length)next.splice(i+step,0,...next.splice(i,1))
  return next
}
export function moveNode(t:Tree,n:Node,step:number){
  const list=children(t,n.parent)
  const moved=reorder(list,list.indexOf(n),step)
  return {...t,nodes:t.nodes.map(x=>list.includes(x)?moved[list.indexOf(x)]:x)}
}
