import {specIssue,lineIssue} from './rows.ts'
import {validScale} from './scoring.ts'
import {validBoard} from './board.ts'
import {readValue,setValue} from './insights.ts'
import {validSpread,meanOf} from './spread.ts'
import {type Data,type Node,withTree,treeNode,kinds} from './tree.ts'
import {areas,defaults,goalKeys,timeScale,type TimeUnit} from './model.ts'
import {newStore} from './demo.ts'
import {validMix} from './windows.ts'
import {recursiveView,conditionLabels} from './views.ts'
import {checkMeter,meterKeys,partIssue} from './meters.ts'

const repository='https://api.github.com/repos/Kasibanaani/vault123'
export const path='data/tahti.json'
const file=repository+'/contents/'+path
export const copy=(data:Data):Data=>JSON.parse(JSON.stringify({...data,scoreVersion:1}))
function ordered(_key:string,v:unknown){
  if(v&&typeof v==='object'&&!Array.isArray(v))return Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0))
  return v
}
export const same=(a:unknown,b:unknown)=>a===b||JSON.stringify(a)===JSON.stringify(b)||JSON.stringify(a,ordered)===JSON.stringify(b,ordered)
const object=(o:unknown)=>o!=null&&typeof o==='object'&&!Array.isArray(o)
const date=(v:string)=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))
const period=(v:number)=>Number.isInteger(v)&&v>0&&v<=365
function verifyNodes(nodes:Node[]){
  if(!Array.isArray(nodes))throw Error()
  const byId=new Map(nodes.map(n=>[n.id,n]))
  if(byId.size!==nodes.length)throw Error()
  for(const n of nodes){
    if(typeof n.id!=='string'||typeof n.label!=='string'||!Object.hasOwn(kinds,n.kind))throw Error()
    if(n.field?.time!=null&&typeof n.field.time!=='boolean')throw Error()
    if(n.calc?.parts!=null&&partIssue(n.calc))throw Error()
    if(n.calc?.scale&&(!validScale(n.calc.scale)||n.calc.method!=='raw'||n.calc.format!=='points'||n.calc.inputs?.length!==1))throw Error()
    if(n.secondary!=null&&typeof n.secondary!=='string'||n.formerId!=null&&typeof n.formerId!=='string')throw Error()
    if(n.control==='rows'&&(!n.field||n.calc||n.repeat||n.kind!=='amount'||specIssue(n)))throw Error()
    if([n.fill,n.showTime].some(v=>v!=null&&typeof v!=='boolean'))throw Error()
    if(n.moreTimerForms!=null&&(!n.timerForm||!Array.isArray(n.moreTimerForms)||n.moreTimerForms.some(id=>typeof id!=='string'||!id)))throw Error()
    if(n.timerForm!=null&&typeof n.timerForm!=='string'||n.durationRequired!=null&&typeof n.durationRequired!=='boolean')throw Error()
    if(n.tags!=null&&(!Array.isArray(n.tags)||n.tags.some(tag=>typeof tag!=='string')))throw Error()
    if(n.period!=null&&!period(n.period)||n.method==='blend'&&!validMix(n.mix)||n.curve&&(!Array.isArray(n.curve)||n.curve.length!==101||n.curve.some(v=>!Number.isFinite(v))))throw Error()
    if(n.kind==='choice'&&(!Array.isArray(n.options)||n.options.some(o=>typeof o.label!=='string'||!Number.isFinite(o.value))))throw Error()
    if(!['group','button'].includes(n.kind)&&(!n.field||typeof n.field.key!=='string'||!Number.isFinite(n.field.max)))throw Error()
    const seen=new Set([n.id])
    let parent=n.parent
    while(parent){
      const p=byId.get(parent)
      if(!p||seen.has(parent))throw Error()
      seen.add(parent);parent=p.parent
    }
  }
}
function verify(data:Data,allowSample=false){
  if(!date(data.start)||!object(data.days)||(!allowSample&&data.sampleSections)||!Array.isArray(data.prefs.active)||goalKeys.some(k=>!Number.isFinite(data.prefs.goals[k])))throw Error()
  for(const [key,d] of Object.entries(data.days)){
    if(!date(key)||!object(d))throw Error()
    for(const a of areas){
      const e=d[a]
      if(e&&(!object(e.values)||!Object.values(e.values).every(Number.isFinite)||e.note!=null&&typeof e.note!=='string'||e.exercises&&!Array.isArray(e.exercises)))throw Error()
    }
    if(d.rows!=null&&(!object(d.rows)||Object.values(d.rows).some(lineIssue)))throw Error()
    if(d.tags&&(!Array.isArray(d.tags)||d.tags.some(v=>typeof v!=='string')))throw Error()
    for(const samples of Object.values(d.samples??{}))if(!Array.isArray(samples)||samples.some(row=>row.spread!=null&&(!validSpread(row.spread)||meanOf(row.spread)!==row.value)||!Number.isFinite(row.value)||!Number.isFinite(row.at)||row.picks&&!Array.isArray(row.picks)))throw Error()
    if(d.timeMark&&(!object(d.timeMark)||Object.values(d.timeMark).some(v=>!['plan','skip','none'].includes(v))))throw Error()
    for(const spans of Object.values(d.spans??{})){
      if(!Array.isArray(spans))throw Error()
      for(const row of spans){
        if(!Number.isFinite(row.start)||row.end!=null&&(!Number.isFinite(row.end)||row.end<row.start))throw Error()
        if(row.until!=null&&(!Number.isFinite(row.until)||row.end==null||row.until<row.end))throw Error()
        if(row.event!=null&&typeof row.event!=='string'||row.savedAt!=null&&!Number.isFinite(row.savedAt))throw Error()
        if(row.part!=null&&typeof row.part!=='boolean'||row.manual!=null&&typeof row.manual!=='boolean')throw Error()
      }
    }
    if(d.extra&&!Object.values(d.extra).every(Number.isFinite)||d.answers&&!Object.values(d.answers).every(Array.isArray))throw Error()
  }
  const t=data.tree
  verifyNodes(t.nodes)
  if(t.board&&!validBoard(t.board))throw Error()
  for(const v of data.scoreRules??[]){if(!date(v.until))throw Error();verifyNodes(v.nodes)}
  for(const ids of [t.am,t.day,t.home])if(!Array.isArray(ids)||ids.some(id=>!treeNode(t,id)))throw Error()
  for(const ids of [t.layout,t.ringOrder,t.ringBreaks,t.gridOrder,t.tagNames])if(ids!=null&&(!Array.isArray(ids)||ids.some(id=>typeof id!=='string')))throw Error()
  if(t.tracking&&(!Array.isArray(t.tracking)||t.tracking.some(c=>!period(c.period)||typeof c.source!=='string'||typeof c.label!=='string'||c.method==='blend'&&!validMix(c.mix))))throw Error()
  if(t.schedule&&(!Array.isArray(t.schedule.tags)||!Array.isArray(t.schedule.work)))throw Error()
  if(t.views){
    if(!Array.isArray(t.views)||new Set(t.views.map(v=>v.id)).size!==t.views.length)throw Error()
    for(const v of t.views){
      if(typeof v.label!=='string'||!Array.isArray(v.blocks)||recursiveView(t.views,v))throw Error()
      for(const rule of [v,...v.blocks])if(rule.rules&&(!Array.isArray(rule.rules)||rule.rules.some(c=>!Object.hasOwn(conditionLabels,c.kind))))throw Error()
      if(v.blocks.some(b=>!['view','title','plans','set'].includes(b.type)||b.ids&&!Array.isArray(b.ids)))throw Error()
    }
  }
  if(t.nodes.some(n=>n.calc&&(!n.field||!Array.isArray(n.calc.inputs)||checkMeter(data,'user-draft',n.id))))throw Error()
  if(meterKeys(data).some(k=>checkMeter(data,k)))throw Error()
  return copy(data)
}
export function unpack(text:string,backup=false,allowSample=false):Data{
  try{
    const value=JSON.parse(text, (key,v)=>{
      if(['__proto__','constructor','prototype'].includes(key))throw Error()
      return v
    })
    if(value.app==='tahti'&&(value.version===1||value.version===2))return verify(value.data,allowSample)
    if(backup&&value.tree&&value.days)return verify(value,allowSample)
  }catch{ /* Always leave an unrecognized file untouched. */ }
  throw Error('Tiedosto ei ole luettavissa tällä Tahdin versiolla. Tarkista tiedosto ja seurantatila. Mitään ei korvattu.')
}
export function pack(data:Data){
  return JSON.stringify({app:'tahti',version:2,savedAt:new Date().toISOString(),data:verify(data)})
}
export function isEmpty(d:Data){
  if(Object.keys(d.days).length)return false
  const fresh=d.tree.nodes.length?{days:{},start:d.start,prefs:defaults}:newStore(d.start)
  return same(copy(d),copy(withTree(fresh)))
}
export type Remote={data:Data,sha:string}
export type Merge={data:Data,conflicts:string[]}
// An older offline client can have new readings in a different unit. A normal
// three-way merge would attach them to the other client's scale without a conflict.
function differentScales(a:TimeUnit,b:TimeUnit){
  const from=timeScale(a),to=timeScale(b)
  return !!from&&!!to&&from!==to
}
function checkTimeScales(base:Data,side:Data,tree:Data['tree']){
  if(side.tree===tree)return
  const byId=new Map(tree.nodes.map(n=>[n.id,n]))
  for(const n of side.tree.nodes){
    const other=byId.get(n.id),f=n.field
    if(n.calc||!f||!other?.field||other.calc||f.key!==other.field.key)continue
    const scalar=differentScales(f,other.field)
    const columns=n.rowSpec?.fields.filter(a=>other.rowSpec?.fields.some(b=>a.id===b.id&&differentScales(a,b)))
    if(!scalar&&!columns?.length)continue
    for(const [date,d] of Object.entries(side.days)){
      const before=base.days[date]
      const rows=(day:typeof before,id:string)=>day?.rows?.[n.id]?.filter(r=>r.values[id]!=null).map(r=>[r.id,r.values[id]])??[]
      if(scalar&&(readValue(d,f)!=null&&readValue(d,f)!==readValue(before,f)||
        d.samples?.[f.key]?.length&&!same(d.samples[f.key],before?.samples?.[f.key]))||
        columns?.some(c=>rows(d,c.id).length&&!same(rows(d,c.id),rows(before,c.id)))){
        throw new SyncError('Aikayksiköt eroavat ja kirjauksia on muutettu. Synkronointi keskeytettiin. Ota varmuuskopio ja tarkista kortti '+n.label+' ('+date+').')
      }
    }
  }
}

// Keep configuration atomic. Daily fields can change independently. Conflicting writes
// (including a deletion vs an edit) require a choice before any PUT.
export function reconcile(base:Data|undefined,local:Data,remote:Data,prefer:'local'|'remote'='local'):Merge{
  const conflicts:string[]=[]
  const resolve=(label:string,l:unknown,r:unknown)=>{
    if(!conflicts.includes(label))conflicts.push(label)
    return prefer==='local'?l:r
  }
  if(same(local,remote))return {data:local,conflicts}
  if(!base){
    if(isEmpty(local))return {data:remote,conflicts}
    return {data:resolve('Yhteinen lähtötilanne puuttuu',local,remote) as Data,conflicts}
  }
  function merge(b:unknown,l:unknown,r:unknown,label:string,depth:number):unknown{
    if(same(l,r)||same(b,r))return l
    if(same(b,l))return r
    if(depth>0&&object(l)&&object(r)&&(b===undefined||object(b))){
      const before=(b??{}) as Record<string,unknown>,left=l as typeof before,right=r as typeof before
      const result:typeof before={}
      for(const key of new Set([...Object.keys(before),...Object.keys(left),...Object.keys(right)])){
        const value=merge(before[key],left[key],right[key],label||key,depth-1)
        if(value!==undefined)result[key]=value
      }
      return Object.keys(result).length?result:undefined
    }
    return resolve(label,l,r)
  }
  const settings=(d:Data)=>({tree:d.tree,prefs:d.prefs,scoreRules:d.scoreRules})
  const config=merge(settings(base),settings(local),settings(remote),'Tavoitteet ja asetukset',0) as ReturnType<typeof settings>
  checkTimeScales(base,local,config.tree)
  checkTimeScales(base,remote,config.tree)
  const days=(merge(base.days,local.days,remote.days,'',4)??{}) as Data['days']
  // A change of shape may keep the old mean. Resolve concurrent edits of
  // the shape and its scalar as a single field, even when only one mean changed.
  for(const [date,day] of Object.entries(days)){
    const l=local.days[date],r=remote.days[date],b=base.days[date]
    if(!l||!r||same(l,r)||same(b,l)||same(b,r))continue
    for(const key of new Set([b,l,r].flatMap(d=>Object.keys(d?.samples??{})))){
      if(![b,l,r].some(d=>d?.samples?.[key]?.some(row=>row.spread)))continue
      const field=config.tree.nodes.find(n=>n.field?.key===key)?.field
      if(!field)continue
      const pair=(d:typeof day|undefined)=>[readValue(d,field),d?.samples?.[key]] as const
      const [value,rows]=merge(pair(b),pair(l),pair(r),date,0) as ReturnType<typeof pair>
      const current=days[date]
      if(same(pair(current),[value,rows]))continue
      const samples={...current.samples}
      if(rows)samples[key]=rows
      else delete samples[key]
      const next=setValue(current,field,value)
      if(Object.keys(samples).length)next.samples=samples
      else delete next.samples
      days[date]=next
    }
  }
  const snooze=merge(base.snooze,local.snooze,remote.snooze,'Muistutukset',1) as Data['snooze']
  const comparison=merge(base.comparison,local.comparison,remote.comparison,'Vertailu',0) as Data['comparison']
  const data=withTree({...local,...config,days,start:local.start<remote.start?local.start:remote.start,snooze,comparison})
  return {data:verify(data),conflicts}
}

function encode(text:string){
  const bytes=new TextEncoder().encode(text)
  let s=''
  for(let i=0;i<bytes.length;i+=16000)s+=String.fromCharCode(...bytes.slice(i,i+16000))
  return btoa(s)
}
export class SyncError extends Error{
  retry:boolean
  constructor(message:string,retry=false){super(message);this.retry=retry}
}
async function call(key:string,url:string,body?:object,raw=false){
  const controller=new AbortController()
  const timeout=setTimeout(()=>controller.abort(),30000)
  try{
    const resp=await fetch(url,{headers:{
      Authorization:'Bearer '+key,Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json',
      ...(body?{'Content-Type':'application/json'}:{})},
      cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:controller.signal,
      method:body?'PUT':'GET',body:body?JSON.stringify(body):undefined})
    if(resp.status===404&&url===file&&!body&&!raw)return null
    if([401,403,404].includes(resp.status))throw new SyncError('Tarkista avain ja vault123-repon luku- ja kirjoitusoikeus.')
    if(resp.status===409||resp.status===422)throw new SyncError('Holvi muuttui tai tallennus estyi. Tarkista uusin versio nuolikehästä.',true)
    if(!resp.ok)throw new SyncError('Holvi ei vastaa normaalisti ('+resp.status+'). Yritä myöhemmin.',resp.status>=500||resp.status===429)
    return raw?await resp.text():await resp.json()
  }catch(e){
    if(e instanceof SyncError)throw e
    throw new SyncError('Yhteys katkesi. Tiedot ovat laitteella. Tarkista Holvi uudelleen.',true)
  }finally{clearTimeout(timeout)}
}
export async function fetchVault(key:string):Promise<Remote|undefined>{
  const repo=await call(key,repository)
  if(repo?.private!==true)throw new SyncError('Holvin yksityisyyttä ei voitu varmistaa. Siirto keskeytettiin.')
  const record=await call(key,file)
  if(record===null)return
  if(!record.sha||record.type!=='file'||record.size>10_000_000)throw new SyncError('Holvin tiedosto ei ole tuetussa muodossa tai se on liian suuri.')
  const content=record.encoding==='base64'&&record.content?
    new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(record.content),v=>v.charCodeAt(0))):
    await call(key,repository+'/git/blobs/'+record.sha,undefined,true)
  return {sha:record.sha,data:unpack(content)}
}
export async function putVault(key:string,data:Data,sha?:string){
  const content=encode(pack(data))
  if(content.length>13_333_332)throw new SyncError('Tiedosto on liian suuri synkronoitavaksi. Ota JSON-varmuuskopio.')
  const out=await call(key,file,{message:'Tahti · synkronointi',content,sha})
  if(!out?.content?.sha)throw new SyncError('Vahvistus puuttuu. Tarkista Holvi uudelleen.',true)
  return {sha:out.content.sha as string,data}
}
