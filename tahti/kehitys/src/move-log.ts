import {type Data,type Node,markKey,rawValue} from './tree.ts'
import {type Day,rest} from './model.ts'
import {setValue} from './insights.ts'

export const hasLog=(d:Day|undefined,n:Node)=>!!d&&(!!d.actions?.[markKey(n)]||!!d.skipped?.[markKey(n)]||
  !!d.spans?.[n.id]?.length||!!(n.field&&d.samples?.[n.field.key]?.length)||rawValue(n,d)!=null)
export function moveReason(s:Data,n:Node,from:string,to:string){
  if(from===to)return 'Valitse toinen päivä.'
  if(!hasLog(s.days[from],n))return 'Päivällä ei ole siirrettävää kirjausta.'
  if(s.days[from].spans?.[n.id]?.some(v=>v.end==null))return 'Pysäytä ajanotto ennen siirtämistä.'
  if(s.days[from].spans?.[n.id]?.some(v=>v.part||v.until))return 'Muokkaa vuorokauden ylittävää aikaa Nyt-näkymässä.'
  if(hasLog(s.days[to],n))return 'Tälle päivälle on jo kirjaus. Vaihda päivää, jotta kummankin päivän tiedot säilyvät.'
  if(n.field?.area==='sport'&&['min','rpe'].includes(n.field.key)&&[from,to].some(k=>s.days[k]?.sport?.type===rest))
    return 'Lepopäivän kesto ja rasittavuus kuuluvat yhteen. Muuta ne liikuntakirjauksesta.'
}
export function moveLog(s:Data,n:Node,from:string,to:string):Data{
  if(moveReason(s,n,from,to))return s
  const days={...s.days}
  let source={...days[from]},dest={...days[to]}
  const shift=(timestamp:number)=>{
    const at=new Date(timestamp)
    at.setDate(at.getDate()+Math.round((Date.parse(to)-Date.parse(from))/86400000))
    return at.getTime()
  }
  function move<K extends 'rows'|'samples'|'spans'|'timeMark'|'skipped'|'intents'|'actions'|'answers'>(name:K,key:string){
    const map=source[name]
    if(!map||map[key]==null)return
    dest[name]={...dest[name],[key]:map[key]} as Day[K]
    const remaining={...map}
    delete remaining[key]
    if(Object.keys(remaining).length)source[name]=remaining as Day[K]
    else delete source[name]
  }
  for(const name of ['actions','intents','skipped'] as const)move(name,markKey(n))
  move('answers',n.id);move('timeMark',n.id);move('spans',n.id)
  if(dest.spans?.[n.id])dest.spans[n.id]=dest.spans[n.id].map(span=>{
    const start=shift(span.start)
    return {...span,start,end:start+(span.end!-span.start)}
  })
  if(n.control==='rows')move('rows',n.id)
  else if(n.field&&!n.calc){
    const key=n.field.key
    dest=setValue(dest,n.field,rawValue(n,source))
    move('samples',key)
    source=setValue(source,n.field)
    if(dest.samples?.[key])dest.samples[key]=dest.samples[key].map(v=>({...v,at:shift(v.at),session:v.session&&shift(v.session)}))
  }
  if(Object.keys(source).length)days[from]=source
  else delete days[from]
  days[to]=dest
  return {...s,days,start:to<s.start?to:s.start}
}
