import {useState} from 'react'
import {Check} from 'lucide-react'

const key='tahti:v1:theme'
const sceneKey='tahti:v1:variton:scene'
const themes=[
  {id:'aamu',name:'Alkuperäinen',color:'#0a171f'},
  {id:'havu',name:'Havu',color:'#0a1914'},
  {id:'rusko',name:'Iltarusko',color:'#21121e'},
  {id:'revontulet',name:'Revontulet',color:'#0b142c'},
  {id:'variton',name:'Väritön',color:'#151515'}
] as const
const scenes=[
  {id:'kaste',name:'Kaste'},
  {id:'saniainen',name:'Saniainen'},
  {id:'seitti',name:'Seitti'},
  {id:'lumme',name:'Lumme'},
  {id:'sumu',name:'Aamusumu'}
] as const

function read<T extends {id:string}>(key:string,options:readonly T[]){
  try{
    const id=localStorage.getItem(key)
    return options.find(t=>t.id===id)??options[0]
  }catch{return options[0]}
}

type Theme=typeof themes[number]
type Scene=typeof scenes[number]
// Apply before the dashboard mounts. Keep the current choices even without storage.
function apply(theme:Theme,scene:Scene){
  const root=document.documentElement
  root.dataset.scene=scene.id
  if(theme.id==='variton')root.style.setProperty('--mono-scene',`url("./teemat/${scene.id}.webp")`)
  else root.style.removeProperty('--mono-scene')
  if(theme===themes[0])delete root.dataset.theme
  else root.dataset.theme=theme.id
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',theme.color)
}
apply(read(key,themes),read(sceneKey,scenes))

export function ThemePicker(){
  const [selected,select]=useState(()=>themes.find(t=>t.id===document.documentElement.dataset.theme)??themes[0])
  const [picture,show]=useState(()=>scenes.find(s=>s.id===document.documentElement.dataset.scene)??scenes[0])
  const [temporary,warn]=useState(false)
  function choose(next:Theme,image=picture){
    apply(next,image)
    select(next)
    show(image)
    try{
      localStorage.setItem(key,next.id)
      if(next.id==='variton')localStorage.setItem(sceneKey,image.id)
      warn(false)
    }
    catch{warn(true)}
  }
  return <fieldset className="themes">
    <legend>Ulkoasu</legend>
    <div className="theme-options">
      {themes.map(t=><label key={t.id}>
        <input type="radio" name="theme" value={t.id} checked={selected===t} onChange={()=>choose(t)}/>
        <span><i className={'swatch-'+t.id} aria-hidden="true"/>{t.name}
          {selected===t&&<Check size={16} aria-hidden="true"/>}
        </span>
      </label>)}
    </div>
    {selected.id==='variton'&&<fieldset className="scene-picker">
      <legend>Tänään-sivun taustakuva</legend>
      <div className="scene-options">
        {scenes.map(s=><label key={s.id}>
          <input type="radio" name="scene" value={s.id} checked={picture===s} onChange={()=>choose(selected,s)}/>
          <span>
            <img src={`./teemat/${s.id}-pieni.webp`} alt=""/>
            {s.name}{picture===s&&<Check size={16} aria-hidden="true"/>}
          </span>
        </label>)}
      </div>
    </fieldset>}
    {temporary&&<small role="status">Selain ei tallenna valintaa. Ulkoasu on käytössä tämän istunnon ajan.</small>}
  </fieldset>
}
