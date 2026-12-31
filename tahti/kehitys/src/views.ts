import {isBlank,type Data,type Tree,type Node,treeNode,children,active,markKey,rawValue,buttonLike,evaluate} from './tree.ts'
import {type Day,asDate,localKey} from './model.ts'
import {running,hhmm} from './entries.ts'
export const conditionLabels={time:'Kellonaika',week:'Viikonpäivä',parity:'Parillinen tai pariton viikko',tag:'Päivän ominaisuus',plan:'Aion',done:'Tehty',skip:'Jäi tekemättä',timer:'Ajanotto käynnissä',missing:'Kirjaus puuttuu',below:'Arvo alle',above:'Arvo yli',pending:'Aikomuksia jäljellä',cycle:'Toistuva jakso'}
export type Condition={kind:keyof typeof conditionLabels,id?:string,from?:string,to?:string,days?:number[],value?:number,tag?:string,start?:string,every?:number,span?:number}
export type When={any?:boolean,rules?:Condition[]}
export type Block=When&{type:'set'|'plans'|'view'|'title',label?:string,ids?:string[],link?:string,states?:string[],detail?:'both'|'values'|'check',base?:'am'|'day'}
export type View=When&{id:string,label:string,icon:string,blocks:Block[],manual?:boolean,hideDone?:boolean,stats?:boolean,session?:string}
export type Schedule={tags:string[],work:number[],family?:string}
export const defaults:Schedule={tags:['Työpäivä','Vapaapäivä','Lapsiviikko','Loma','Sairaana'],work:[1,2,3,4,5]}
export function inCycle(date:string,start:string,days:number,length:number){
  const delta=Math.round((Date.parse(date)-Date.parse(start))/86400000)
  return ((delta%days+days)%days)<length
}
export function tagsFor(t:Tree,date:string,d?:Day){
  if(d?.tags)return d.tags
  const calendar=t.schedule??defaults
  const tags=[calendar.work.includes(asDate(date).getDay())?'Työpäivä':'Vapaapäivä']
  if(calendar.family&&date>=calendar.family&&inCycle(date,calendar.family,14,7))tags.push('Lapsiviikko')
  return tags
}
export const canMark=(n:Node)=>n.kind==='button'||n.check!==false&&(buttonLike(n)&&!n.calc||!!n.plan&&!n.field||!!n.check)
export const recordable=(n:Node)=>!n.source&&!isBlank(n)&&(!n.calc&&!!n.field||canMark(n)||n.plan||n.timer)
export const planned=(d:Day,id:string)=>!!d.intents?.[id]||d.actions?.[id]==='plan'
export function filled(day:Day,n:Node){
  const id=markKey(n)
  return !!(day.actions?.[id]==='done'||day.skipped?.[id]||rawValue(n,day)!=null||day.spans?.[n.id]?.some(sp=>sp.end))
}
export type Context={store:Data,date:string,time?:string}
export function matches(when:When,{store:s,date,time=hhmm(Date.now())}:Context){
  const d=s.days[date]??{}
  if(!when.rules?.length)return true
  const test=(c:Condition)=>{
    const node=treeNode(s.tree,c.id),id=node?markKey(node):''
    switch(c.kind){
      case 'tag':return tagsFor(s.tree,date,d).includes(c.tag??'')
      case 'time':{
        const from=c.from||'00:00',to=c.to||'23:59'
        return from<=to?time>=from&&time<=to:time>=from||time<=to
      }
      case 'week':return !!c.days?.includes(asDate(date).getDay())
      case 'parity':{
        // ISO week one contains the first Thursday of the year.
        const thursday=new Date(date+'T00:00Z')
        thursday.setUTCDate(thursday.getUTCDate()+4-(thursday.getUTCDay()||7))
        const week=1+Math.floor((thursday.getTime()-Date.UTC(thursday.getUTCFullYear(),0,1))/604800000)
        return week%2===(c.value??0)
      }
      case 'cycle':return !!c.start&&date>=c.start&&inCycle(date,c.start,c.every||14,c.span||7)
      case 'pending':return Object.values(d.actions??{}).includes('plan')
      case 'timer':return date===localKey()?running(s).some(r=>r.id===id):!!d.spans?.[id]?.some(item=>item.end==null)
      case 'plan':case 'done':return d.actions?.[id]===c.kind
      case 'skip':return !!d.skipped?.[id]
      case 'missing':return !!node&&!filled(d,node)
      default:{
        const v=node&&(node.kind==='group'?evaluate(s,node,date).value:rawValue(node,d))
        return v!=null&&(c.kind==='below'?v<(c.value??0):v>(c.value??0))
      }
    }
  }
  return when.any?when.rules.some(test):when.rules.every(test)
}
export function viewList(t:Tree):View[]{
  if(t.views)return t.views
  const am:View={id:'am',label:'Aamu',icon:'Aamu',stats:true,rules:[{kind:'time',from:'04:00',to:'11:59'}],blocks:[{type:'set',base:'am'}]}
  const day:View={id:'day',label:'Päivä',icon:'Aurinko',blocks:[{type:'set',base:'day'},{type:'plans',states:['plan']}]}
  const gym:View={id:'gym',label:'Salitreeni',session:'gym',icon:'Salitreeni',any:true,rules:[{kind:'plan',id:'gym'},{kind:'timer',id:'gym'}],blocks:[
    {type:'set',ids:['gym',...children(t,'gym').map(n=>n.id)]},{type:'set',label:'Oma olo',ids:['field-mood']}]}
  const night:View={id:'night',label:'Ilta',icon:'Uni',rules:[{kind:'time',from:'18:00',to:'03:59'}],blocks:[
    {type:'plans',label:'Päivän suunnitelmat',states:['plan','done','skip'],detail:'check'},
    {type:'set',label:'Työpäivän arviointi',ids:['field-strain','field-focus'],rules:[{kind:'tag',tag:'Työpäivä'}]},
    {type:'set',label:'Treenin jälkeen',ids:['field-rpe'],rules:[{kind:'done',id:'gym'}]},
    {type:'set',label:'Päivän päätteeksi',ids:['field-mood','field-stress','field-pause']}]}
  // Only legacy stores have the fields used in the original evening questions.
  night.blocks=night.blocks.flatMap(b=>{
    if(!b.ids)return [b]
    const ids=b.ids.filter(id=>treeNode(t,id))
    return ids.length?[{...b,ids}]:[]
  })
  return [am,day,...(treeNode(t,'gym')?[gym]:[]),night]
}
export const blockIds=(t:Tree,b:Block)=>b.base?t[b.base]:b.ids??[]
// Explicit membership is independent of today's conditions, plans and linked forms.
// Keep the original backing lists for legacy forms, even after they are renamed.
export function formSections(t:Tree){
  return viewList(t).flatMap(view=>{
    const sets=view.blocks.flatMap((b,i)=>b.type==='set'?[i]:[])
    // A plans-only form can receive its first explicit row.
    return (sets.length?sets:[undefined]).map((index,j)=>{
      const block=index==null?undefined:view.blocks[index]
      const section=sets.length>1?' · '+(block?.label||'Osio '+(j+1)):''
      return {id:view.id+':'+j,view,index,label:view.label+section,ids:block?blockIds(t,block):[]}
    })
  })
}
export function formNames(t:Tree,id:string,sections=formSections(t)){
  return [...new Set(sections.filter(item=>item.ids.includes(id)).map(item=>item.view))].map(view=>view.label)
}
export function setMembership(t:Tree,ids:string[],viewId:string,on:boolean,blockIndex?:number):Tree{
  const views=viewList(t),v=views.find(view=>view.id===viewId)
  if(!v||!ids.length||blockIndex!=null&&v.blocks[blockIndex]?.type!=='set')return t
  const chosen=new Set(ids)
  const first=v.blocks.findIndex(b=>b.type==='set')
  if(on&&blockIndex==null){
    for(const block of v.blocks)if(block.type==='set')for(const id of blockIds(t,block))chosen.delete(id)
    if(!chosen.size)return t
    if(first<0)return saveView(t,{...v,blocks:[...v.blocks,{type:'set',ids:[...chosen]}]},views)
  }
  let changed=false
  const blocks=v.blocks.map((block,i)=>{
    if(block.type!=='set'||(blockIndex!=null?i!==blockIndex:on&&i!==first))return block
    const old=blockIds(t,block)
    const next=on?[...old,...[...chosen].filter(id=>!old.includes(id))]:old.filter(id=>!chosen.has(id))
    if(old.length===next.length)return block
    changed=true
    return {...block,ids:next}
  })
  if(!changed)return t
  if(!t.views&&blocks.every((b,i)=>b===v.blocks[i]||b.base))return {...t,[blocks[first].base!]:blocks[first].ids}
  return saveView(t,{...v,blocks},views)
}
export type ViewRow={n?:Node,title?:string,onlyCheck?:boolean,plan?:boolean}
export function resolve(view:View,ctx:Context,views=viewList(ctx.store.tree)){
  const {store:s,date}=ctx,t=s.tree,d=s.days[date]??{}
  const seen=new Set<string>(),visited=new Set<string>()
  const rows:ViewRow[]=[]
  function expand(v:View){
    if(visited.has(v.id))return
    visited.add(v.id)
    for(const block of v.blocks){
      if(!matches(block,ctx))continue
      const start=rows.length
      if(block.type==='title'){if(block.label)rows.push({title:block.label});continue}
      const add=(n:Node|undefined,onlyCheck=false,plan=false)=>{
        if(!n||isBlank(n)||!active(t,n)||!n.repeat&&n.control!=='rows'&&(v.hideDone||view.hideDone)&&filled(d,n))return
        const k=n.field?'field:'+n.field.key:'node:'+markKey(n)
        if(seen.has(k)){
          const existing=rows.find(r=>r.n?.id===n.id)
          if(existing&&!onlyCheck)existing.onlyCheck=false
          return
        }
        seen.add(k);rows.push({n,onlyCheck,plan})
      }
      if(block.type==='view'){
        const linked=views.find(other=>other.id===block.link)
        if(linked)expand(linked)
      }else if(block.type==='plans'){
        for(const n of t.nodes){
          if(n.source||!active(t,n)||block.ids?.length&&!block.ids.includes(n.id))continue
          const id=markKey(n),state=d.skipped?.[id]?'skip':d.actions?.[id]
          if(!planned(d,id)||!state||!(block.states??['plan']).includes(state))continue
          const kids=children(t,n.id)
          if(block.detail!=='values'||!kids.length)add(n,block.detail==='check'&&canMark(n),true)
          if(block.detail==='both'||block.detail==='values')kids.forEach(k=>add(k))
        }
      }else blockIds(t,block).forEach(id=>add(treeNode(t,id)))
      if(rows.length>start&&block.label)rows.splice(start,0,{title:block.label})
    }
  }
  expand(view)
  return rows
}
export function saveView(t:Tree,v:View,views=viewList(t)){
  const next={...t}
  const blocks=v.blocks.map(b=>{
    if(!b.base)return b
    if(b.ids)next[b.base]=b.ids
    return {...b,ids:undefined}
  })
  const value={...v,blocks}
  next.views=views.some(o=>o.id===v.id)?views.map(o=>o.id===v.id?value:o):[...views,value]
  return next
}
export function recursiveView(views:View[],v:View,trail:string[]=[]):boolean{
  return trail.includes(v.id)||v.blocks.some(b=>{
    const ref=b.type==='view'&&views.find(other=>other.id===b.link)
    return !!ref&&recursiveView(views,ref,[...trail,v.id])
  })
}
export function rankedForms(ctx:Context){
  return viewList(ctx.store.tree).map(view=>({
    view,score:view.rules?.filter(rule=>matches({rules:[rule]},ctx)).length??0
  })).sort((a,b)=>b.score-a.score)
}
export function viewsFor(ctx:Context){
  const views=rankedForms(ctx).map(row=>row.view)
  return views.filter(v=>!v.manual&&matches(v,ctx)&&(!v.hideDone||resolve(v,ctx,views).some(r=>r.n)))
}
