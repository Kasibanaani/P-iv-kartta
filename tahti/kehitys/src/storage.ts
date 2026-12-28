import {type Store} from './model.ts'
import {initialForm} from './insights.ts'
import {newStore,extendSample} from './demo.ts'
export const modeKey='seuranta-v1-mode'
export type Mode='sample'|'personal'
export function currentMode():Mode {
  try{return localStorage.getItem(modeKey)==='personal'?'personal':'sample'}
  catch{return 'sample'}
}
export function read(mode:Mode, date:string):Store{
  try {
    const s=localStorage.getItem(modeKey+'-'+mode)
    if(s) {
      const loaded:Store=JSON.parse(s)
      if(loaded.form&&!loaded.scoreVersion){
        for(const a of loaded.form.actions)a.area=initialForm.actions.find(b=>b.id===a.id)?.area
      }
      loaded.scoreVersion=1;return mode==="sample"?extendSample(loaded):loaded
    }
  } catch { /* The user can still work in memory. */ }
  return mode==="sample"?extendSample(newStore(date,true)):newStore(date)
}
export function write(mode:Mode, value:Store){
  try{
    localStorage.setItem(modeKey+'-'+mode, JSON.stringify({...value,scoreVersion:1}))
    localStorage.setItem(modeKey,mode)
    return true
  } catch{return false}
}
export function currentRaw(mode:Mode){
  try{return localStorage.getItem(modeKey+'-'+mode)}
  catch{return null}
}
