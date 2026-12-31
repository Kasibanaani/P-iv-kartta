import type {Node,Tree} from './tree.ts'
import {viewList} from './views.ts'
import {linkedForms,timerLinks} from './duration.ts'

export function TimerForms({t,n,patch}:{t:Tree,n:Node,patch:(p:Partial<Node>)=>void}){
  const views=viewList(t)
  const ids=linkedForms(t,n).filter(id=>views.some(v=>v.id===id))
  const slots=ids.length&&ids.length>=views.length?ids:[...ids,'']
  const label=(id:string,i:number)=>!i?'Nyt-lomake':id?'Lomake '+(i+1):i===1?'Liitä toinen lomake':'Liitä vielä yksi lomake'
  return <div className="timer-links">
    {slots.map((id,i)=><label className="edit-line" key={i}>{label(id,i)}
      <select aria-label={label(id,i)} value={id} onChange={e=>patch(timerLinks(slots.map((v,j)=>j===i?e.target.value:v)))}>
        <option value="">{id?'Poista liitos':i?'＋ Valitse lomake':'Ei liitettyä lomaketta'}</option>
        {views.filter(v=>v.id===id||!ids.includes(v.id)).map(v=><option key={v.id} value={v.id}>{v.label}</option>)}
      </select>
    </label>)}
    <small>{!views.length?'Luo ensin lomake plussasta.':'Avaa lomake Nyt-osion kuvakkeesta myös ennen ajanottoa. Useasta lomakkeesta saat valintalistan.'}</small>
  </div>
}
