import {setShortcut} from './board.ts'
import {type Data,type Tree,type Node,active,append,isBlank,place,replace,scoreEnabled,treeNode} from './tree.ts'
import {type View,viewList,saveView} from './views.ts'
import {ringIds} from './rings.ts'
import {timed,linkedForms,timerLinks} from './duration.ts'
import {setQuickRing,updateNode,rowIssue} from './goal-table.ts'
import {independent,sources,allInputs,localPart,partIssue} from './meters.ts'
import {validMix} from './windows.ts'
import {type Mode} from './storage.ts'
import {same} from './vault.ts'
import {equalize} from './composition.ts'
import {type Meter} from './meters.ts'

export const topics={
  start:'Opas',goal:'Tavoitteet ja seuranta',calc:'Laskettavat mittarit',display:'Etusivu',form:'Lomakkeet',
  log:'Kirjaukset ja aika',report:'Tilastot ja kehitys',settings:'Ulkoasu ja asetukset',storage:'Omat tiedot',ideas:'Tutustu mahdollisuuksiin'
}
export type Topic=keyof typeof topics
export type CardDraft={kind:'goal'|'calc',n:Node,before?:Node,step:number}
export type FormDraft={kind:'form',v:View,links:string[],step:number}
type Ring='value'|'score'|'off'
export type DisplayDraft={kind:'display',step:number,home:Record<string,boolean>,rings:Record<string,Ring>}
export type Draft=CardDraft|FormDraft|DisplayDraft
export type Kind=Draft['kind']
export type Progress={page:Topic,working?:Kind,drafts:Partial<Record<Kind,Draft>>,recent:string[],lastForm?:string}
export const guideKey=(mode:Mode)=>'tahti:v1:opas:'+mode
export const initialGuide=():Progress=>({page:'start',drafts:{},recent:[]})

// This is a local bookmark and draft, never a copy of the user's diary or sync settings.
export function readGuide(raw:string|null):Progress{
  if(!raw)return initialGuide()
  try{
    const p:Progress=JSON.parse(raw)
    if(typeof p.page!=='string'||!Object.hasOwn(topics,p.page)||!Array.isArray(p.recent)||!p.recent.every(k=>typeof k==='string')||!p.drafts||typeof p.drafts!=='object')return initialGuide()
    for(const [key,d] of Object.entries(p.drafts)){
      if(!d||d.kind!==key||!Number.isInteger(d.step)||d.step<0||d.step>12)return initialGuide()
      switch(d.kind){
        case 'goal':case 'calc':
          if(!d.n?.id||typeof d.n.id!=='string'||typeof d.n.label!=='string'||d.n.source||d.n.archived)return initialGuide()
          if(d.kind==='calc'){
            if(d.n.kind!=='group'||!Array.isArray(d.n.calc?.inputs)||d.n.calc.parts&&partIssue(d.n.calc)||allInputs(d.n.calc).some(i=>typeof i.source!=='string'||typeof i.name!=='string'))return initialGuide()
          }else if(!['slider','button','amount','choice'].includes(d.n.kind)||d.n.kind!=='button'&&!d.n.field||
            d.n.kind==='choice'&&!Array.isArray(d.n.options)||d.n.calc)return initialGuide()
          if(d.before&&d.before.id!==d.n.id)return initialGuide()
          break
        case 'form':
          if(!Array.isArray(d.v?.blocks?.[0]?.ids)||typeof d.v.label!=='string'||!Array.isArray(d.links))return initialGuide()
          break
        case 'display':if(!d.home||!d.rings)return initialGuide()
          break
        default:return initialGuide()
      }
    }
    if(p.working&&(!p.drafts[p.working]||p.working!==p.page))return initialGuide()
    return p
  }catch{return initialGuide()}
}
export function keepDraft(p:Progress,d:Draft):Progress{
  return {...p,page:d.kind,working:d.kind,drafts:{...p.drafts,[d.kind]:d}}
}
export function finishDraft(p:Progress,kind:Kind,id?:string):Progress{
  const drafts={...p.drafts}
  delete drafts[kind]
  const recent=id&&(kind==='goal'||kind==='calc')?[id,...p.recent.filter(k=>k!==id)].slice(0,24):p.recent
  return {...p,page:kind,working:undefined,drafts,recent,lastForm:kind==='form'&&id?id:p.lastForm}
}
export const visibleCards=(t:Tree)=>t.nodes.filter(n=>!n.source&&!isBlank(n)&&active(t,n))
export const sameName=(a:string,b:string)=>a.trim().toLocaleLowerCase('fi')===b.trim().toLocaleLowerCase('fi')
export function cardSteps(n:Node){
  const basic=n.calc?['name','method','sources','combine']:['name','type',...(n.field&&n.control!=='timer'?['values']:[]),'time','intent']
  if(n.calc?.scale)return [...basic,'check']
  return [...basic,'target',...(n.goal?['amount']:[]),'check']
}
// On a new card, keep the initial equal split when adding choices one at a time.
// Retain manual weights and every weight on cards which have already been saved.
export function initialSplit(m:Meter,next:Meter,existing:boolean){
  if(existing||m.method!=='weighted'||m.inputs.length>=next.inputs.length||m.inputs.some(i=>i.locked))return next
  const w=m.inputs.map(i=>i.weight)
  return Math.max(...w)-Math.min(...w)>.101?next:{...next,inputs:equalize(next.inputs)}
}
export function draftCard(s:Data,d:CardDraft,date:string){
  const t=independent(s.tree)
  const n={...d.n,label:d.n.label.trim()}
  const current=treeNode(t,n.id)
  // Rebuild against the live tree. A card changed elsewhere cannot be overwritten by resuming.
  const stale=!same(current,d.before)||!!n.parent&&(!treeNode(t,n.parent)||!active(t,n))
  if(stale)return {issue:'Korttia on muutettu muualla. Hylkää vanha luonnos ja avaa kortti uudelleen.',stale,tree:t}
  const tree=updateNode(current?t:append(t,n),n,date)
  const card=treeNode(tree,n.id)!
  const data={...s,tree}
  let issue=rowIssue(data,card)
  if(!issue&&card.method==='blend'&&card.goal&&!validMix(card.mix))issue='Tarkista jaksojen painot.'
  if(!issue&&timed(tree,card)&&linkedForms(tree,card).some(id=>!viewList(tree).some(v=>v.id===id)))issue='Valittu lomake puuttuu. Valitse lomake uudelleen.'
  if(!issue&&card.calc){
    const available=new Set(sources(data,'user-draft').map(v=>v.source))
    if(allInputs(card.calc).some(i=>localPart(i.source)==null&&!available.has(i.source)))issue='Yksi lähteistä puuttuu. Tarkista lähteet ennen tallennusta.'
  }
  return {tree,stale,issue}
}
export const ringOf=(t:Tree,id:string):Ring=>!ringIds(t).includes('quick-'+id)?'off':
  t.tracking?.find(c=>c.id==='quick-'+id)?.source.startsWith('score:')?'score':'value'
export function arrangeHome(t:Tree,d:DisplayDraft){
  let next=t
  for(const n of visibleCards(t)){
    const home=d.home[n.id],ring=d.rings[n.id]
    if(typeof home==='boolean'&&home!==t.home.includes(n.id))next=place(next,'home',n.id)
    if(ring&&ring!==ringOf(t,n.id)&&(ring!=='score'||scoreEnabled(t,n)))next=setQuickRing(next,n,ring)
  }
  return next
}
export function newForm(id:string):FormDraft{
  return {kind:'form',step:0,links:[],v:{id,label:'',icon:'Lista',blocks:[{type:'set',ids:[]}]}}
}
export function formIssue(t:Tree,d:FormDraft){
  const {v,links}=d
  const views=viewList(t)
  if(!v.label.trim())return 'Anna lomakkeelle nimi.'
  if(views.some(o=>o.id===v.id||sameName(v.label,o.label)))return 'Tämänniminen lomake on jo olemassa.'
  const ids=v.blocks[0].ids??[]
  if(!ids.length)return 'Valitse ainakin yksi kortti.'
  const cards=visibleCards(t)
  if(ids.some(id=>!cards.some(n=>n.id===id)))return 'Tarkista puuttuvat kortit.'
  if(v.rules?.some(r=>r.kind==='week'&&!r.days?.length||r.kind==='time'&&(!r.from||!r.to)||
    r.kind==='cycle'&&(!r.start||!r.span||!r.every||r.span<1||r.span>r.every)||
    ['plan','done','skip','timer','below','above','missing'].includes(r.kind)&&!cards.some(n=>n.id===r.id)||
    ['below','above'].includes(r.kind)&&r.value==null))return 'Tarkista lomakkeen ehdot.'
  if(links.some(id=>!cards.some(n=>n.id===id&&timed(t,n))))return 'Valitse ajanotto uudelleen.'
}
export function addForm(t:Tree,d:FormDraft){
  const issue=formIssue(t,d)
  if(issue)throw Error(issue)
  // Keep old session-based timers working also after the first named form has been added.
  const next=setShortcut(saveView(t,{...d.v,label:d.v.label.trim()}),d.v,!d.v.manual)
  return {...next,nodes:next.nodes.map(n=>d.links.includes(n.id)?{...n,...timerLinks([...linkedForms(t,n),d.v.id])}:n)}
}
export function setTimer(t:Tree,n:Node,mode:'none'|'optional'|'required',form?:string){
  if(n.control==='timer'&&mode!=='required')return t
  return replace(t,{...n,timer:mode!=='none',durationRequired:mode==='required',...(form==null?{}:timerLinks([form]))})
}
export function nextTopic(s:Data):Topic{
  const t=s.tree,items=visibleCards(independent(t))
  if(!items.length)return 'goal'
  if(items.length>1&&!items.some(n=>n.calc))return 'calc'
  if(!ringIds(t).length&&!t.home.length)return 'display'
  if(!t.views?.some(v=>v.id.startsWith('view-')))return 'form'
  if(!Object.keys(s.days).length)return 'log'
  return 'report'
}
