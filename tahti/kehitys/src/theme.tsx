import {useState} from 'react'
import {Check} from 'lucide-react'

const key='tahti:v1:theme'
const themes=[
  {id:'aamu',name:'Alkuperäinen',color:'#0a171f'},
  {id:'havu',name:'Havu',color:'#0a1914'},
  {id:'rusko',name:'Iltarusko',color:'#21121e'},
  {id:'revontulet',name:'Revontulet',color:'#0b142c'}
] as const
type Theme=typeof themes[number]

function readTheme(){
  try{
    const id=localStorage.getItem(key)
    return themes.find(t=>t.id===id)??themes[0]
  }catch{return themes[0]}
}

// Apply before the dashboard mounts. Switching themes only rerenders the picker.
function apply(theme:Theme){
  const root=document.documentElement
  if(theme===themes[0])delete root.dataset.theme
  else root.dataset.theme=theme.id
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',theme.color)
}
apply(readTheme())

export function ThemePicker(){
  const [selected,select]=useState(()=>document.documentElement.dataset.theme??themes[0].id)
  const [temporary,warn]=useState(false)
  function choose(theme:Theme){
    apply(theme)
    select(theme.id)
    try{localStorage.setItem(key,theme.id);warn(false)}
    catch{warn(true)}
  }
  return <fieldset className="themes">
    <legend>Ulkoasu</legend>
    <div className="theme-options">
      {themes.map(t=><label key={t.id}>
        <input type="radio" name="theme" value={t.id} checked={selected===t.id} onChange={()=>choose(t)}/>
        <span><i className={'swatch-'+t.id} aria-hidden="true"/>{t.name}
          {selected===t.id&&<Check size={16} aria-hidden="true"/>}
        </span>
      </label>)}
    </div>
    {temporary&&<small role="status">Selain ei tallenna valintaa. Ulkoasu on käytössä tämän istunnon ajan.</small>}
  </fieldset>
}
