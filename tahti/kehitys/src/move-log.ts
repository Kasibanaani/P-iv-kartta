import {type Data,type Node,buttonLike,markKey,rawValue} from './tree.ts'
import {type Day,rest} from './model.ts'
import {setValue} from './insights.ts'

export const hasLog=(d:Day|undefined,n:Node)=>buttonLike(n)?!!d?.actions?.[markKey(n)]:rawValue(n,d)!=null
export function moveReason(s:Data,n:Node,from:string,to:string){
  if(from===to)return 'Valitse toinen päivä.'
  if(!hasLog(s.days[from],n))return 'Päivällä ei ole siirrettävää kirjausta.'
  if(hasLog(s.days[to],n))return 'Tälle päivälle on jo kirjaus. Vaihda päivää, jotta kummankin päivän tiedot säilyvät.'
  if(n.field?.area==='sport'&&['min','rpe'].includes(n.field.key)&&[from,to].some(k=>s.days[k]?.sport?.type===rest))
    return 'Lepopäivän kesto ja rasittavuus kuuluvat yhteen. Muuta ne liikuntakirjauksesta.'
}
export function moveLog(s:Data,n:Node,from:string,to:string):Data{
  if(moveReason(s,n,from,to))return s
  const days={...s.days}
  let source={...days[from]},dest={...days[to]}
  if(buttonLike(n)){
    const k=markKey(n)
    dest.actions={...dest.actions,[k]:source.actions![k]}
    source.actions={...source.actions}
    delete source.actions[k]
    if(!Object.keys(source.actions).length)delete source.actions
  }else if(n.field){
    dest=setValue(dest,n.field,rawValue(n,source))
    source=setValue(source,n.field)
    if(source.answers?.[n.id]){
      dest.answers={...dest.answers,[n.id]:source.answers[n.id]}
      source.answers={...source.answers}
      delete source.answers[n.id]
      if(!Object.keys(source.answers).length)delete source.answers
    }
  }
  if(Object.keys(source).length)days[from]=source
  else delete days[from]
  days[to]=dest
  return {...s,days,start:to<s.start?to:s.start}
}
