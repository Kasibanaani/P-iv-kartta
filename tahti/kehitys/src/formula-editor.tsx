import {useLayoutEffect,useImperativeHandle,useMemo,useRef,useState,type Ref} from 'react'
import {Check,Search} from 'lucide-react'
import {type Data,type Node,replace} from './tree.ts'
import {type Pick,type Mode,calculated,meterAt,putMeter,methods,modeOf} from './composition.ts'
import {type Meter,checkMeter,makeReader,meterText} from './meters.ts'
import {fold,variables,toNamed,fromNamed} from './named-formula.ts'

export function MethodChoices({meter,change,open,editing}:{meter:Meter,change:(k:Mode)=>void,open:()=>void,editing?:boolean}){
  const [pending,ask]=useState<Mode>()
  const mode=modeOf(meter)==='weighted'?'KA':modeOf(meter)
  function choose(k:Mode){
    ask(undefined)
    if(k==='formula'){open();return}
    if(k===mode){if(editing)open();return}
    if(mode==='formula'||mode==='score'||k==='score'&&meter.inputs.length){ask(k);return}
    change(k)
  }
  return <>
    <div className="chips mode-options">{(Object.keys(methods) as Mode[]).filter(k=>k!=='weighted').map(k=><button key={k} disabled={(k==='raw'||k==='score')&&meter.inputs.length>1}
      aria-pressed={editing?k==='formula':mode===k} onClick={()=>choose(k)}
      aria-keyshortcuts={k==='formula'&&editing!=null?'F':undefined}
      title={k==='formula'&&editing!=null?'Kaavatila (F)':undefined}>{methods[k]}</button>)}</div>
    {pending&&<div className="fx-confirm"><small>Vaihto korvaa nykyisen {meter.scale?'pistekäyrän':'laskutavan'}.</small>
      <button className="textbtn" onClick={()=>ask(undefined)}>Säilytä</button>
      <button className="secondary" onClick={()=>{change(pending);ask(undefined)}}>Vaihda · {methods[pending]}</button></div>}
  </>
}

export type FormulaHandle={insert:(o:Pick)=>void,keep:()=>void,submit:()=>void}
function draftKey(s:Data,n:Node,part?:string){
  return 'tahti-fx-1-'+(s.sampleSections?'demo':'own')+'-'+n.id+(part?'/'+part:'')
}
export function hasFormulaDraft(s:Data,n:Node,part?:string){
  try{return sessionStorage.getItem(draftKey(s,n,part)+'/table')!=null}
  catch{return false}
}
type Props={s:Data,n:Node,date:string,opts:Pick[],part?:string,inline?:boolean,active?:boolean,open?:()=>void,handle?:Ref<FormulaHandle>,locate?:(o:Pick)=>void,apply:(m:Meter)=>void,close:()=>void}
const operations=['+','−','×','/','; ','MAX','MIN','SUMMA','KESKIARVO','JOS','JOSPUUTTUU','KESKIARVO.JAKSO','SUMMA.JAKSO']
export function FormulaEditor({s,n,date,opts,part,inline=false,active=true,open,handle,locate,apply,close}:Props){
  const m=meterAt(n.calc!,part),v=useMemo(()=>variables(opts),[opts])
  const initial=toNamed(m,v)
  const key=draftKey(s,n,part)+(inline?'/table':'')
  // Only unfinished edits live in the tab. Valid table expressions go straight
  // to the card's ordinary change history and autosave.
  const [draft,set]=useState(()=>{
    try{
      const data=JSON.parse(sessionStorage.getItem(key)??'null')
      if(data?.base===initial&&typeof data.text==='string')return {base:initial,text:data.text as string}
    }catch{/* session storage can be disabled */}
    return {base:initial,text:initial}
  })
  const text=draft.base===initial?draft.text:initial
  const [notice,warn]=useState(''),[query,search]=useState(''),[pos,move]=useState(text.length)
  const box=useRef<HTMLTextAreaElement>(null),mirror=useRef<HTMLPreElement>(null)
  useLayoutEffect(()=>{
    const input=box.current
    if(!active||!input||document.activeElement===input)return
    input.focus({preventScroll:true})
    input.setSelectionRange(input.value===initial?1:input.value.length,input.value.length)
    // Keyboard shortcut F may be used while this section is out of view.
    const area=input.closest('.detail-scroll')
    if(area){
      const rect=area.getBoundingClientRect(),field=input.getBoundingClientRect()
      if(field.bottom>rect.bottom)area.scrollTop+=field.bottom-rect.bottom+8
      else if(field.top<rect.top)area.scrollTop+=field.top-rect.top-8
    }
  },[active])
  function validate(value:string,read=true){
    try{
      const calc=fromNamed(value,m,opts,v)
      const next=putMeter(n.calc!,part,{...calc,label:(part?m.label:n.label).trim()||'Esikatselu'})
      const trial={...s,scoreRules:undefined,tree:replace(s.tree,calculated(n,next))}
      const issue=checkMeter(trial,'user-draft',n.id,part)
      if(issue)return {issue}
      if(!read)return {calc}
      const reader=makeReader(trial)
      return {calc,reading:part?reader.part(n.id,part,date):reader.node(n.id,date)}
    }catch(e){return {issue:(e as Error).message}}
  }
  const preview=useMemo(()=>active||text!==initial?validate(text):{calc:undefined,reading:undefined,issue:undefined},[s,n,date,text,m,opts,v,active,part,initial])
  function clear(){try{sessionStorage.removeItem(key)}catch{/* optional */}}
  function store(value:string){
    try{sessionStorage.setItem(key,JSON.stringify({base:initial,text:value}));return true}
    catch{warn('Selain ei sallinut luonnoksen säilyttämistä.');return false}
  }
  function edit(value:string){
    warn('')
    const calc=inline?validate(value,false).calc:undefined
    if(calc&&(!m.scale||calc.scale)){
      clear()
      set({base:toNamed(calc,v),text:value})
      if(m!==calc)apply(calc)
    }else{
      set({base:initial,text:value})
      if(inline)store(value)
    }
  }
  const fragment=/\[[^\[\]]*$|[a-zåäö_][a-zåäö_0-9]*(?:\.[a-zåäö_0-9]*)?$/i.exec(text.slice(0,pos))?.[0]??''
  const find=fold(query||fragment.replace(/^\[/,''))
  const matches=[...v.sources.values()].filter(o=>!o.blocked&&!o.alias&&(!find||fold(v.names.get(o.source)!).includes(find)))
  function put(value:string,back=0,complete=false){
    const t=box.current!
    let a=t.selectionStart,b=t.selectionEnd
    if(a===b&&complete&&fragment&&a===pos){
      a-=fragment.length
      if(fragment.startsWith('['))b+=text.slice(b).match(/^[^\[\]]*\]/)?.[0].length??0
    }
    const next=text.slice(0,a)+value+text.slice(b),caret=a+value.length-back
    edit(next);move(caret);search('')
    t.focus({preventScroll:true})
    requestAnimationFrame(()=>{t.setSelectionRange(caret,caret);if(mirror.current)mirror.current.scrollTop=t.scrollTop})
  }
  function insert(o:Pick){
    const name=v.names.get(o.source)
    if(name&&!o.blocked)put('['+name+']',0,true)
  }
  useImperativeHandle(handle,()=>({insert,keep,submit:useFormula}))
  function useFormula(){
    if(!preview.calc)return
    clear()
    if(!inline||m.scale&&!preview.calc.scale)apply(preview.calc)
    finish()
  }
  function finish(){
    if(inline)box.current?.blur()
    close()
  }
  function keep(){
    const complete=inline&&!preview.issue&&(!m.scale||preview.calc?.scale)
    if(complete||store(text))finish()
  }
  const {calc,reading,issue}=preview
  const refs=[...new Set(calc?.inputs.map(i=>i.source))].map(k=>opts.find(o=>o.source===k)).filter((o):o is Pick=>!!o)
  function reset(){
    clear();set({base:initial,text:initial});move(initial.length);warn('');finish()
  }
  function wipe(){edit('=');move(1);box.current?.focus({preventScroll:true})}
  if(inline&&!active&&modeOf(m)!=='formula'&&text===initial)return null
  return <div className="formula-editor" data-inline={inline} data-active={active} onKeyDown={e=>{
    e.stopPropagation()
    if(e.nativeEvent.isComposing)return
    if(e.key==='Escape'){e.preventDefault();keep()}
    else if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();useFormula()}
  }}>
    {!inline&&<div className="line"><h3>{n.label||'Uusi mittari'}</h3><button className="textbtn" onClick={wipe}>Tyhjennä</button></div>}
    <div className="formula-field">
      <pre aria-hidden="true" ref={mirror}>{text.split(/(\[[^\[\]]*\]|[a-zåäö_][a-zåäö_0-9]*(?:\.[a-zåäö_0-9]*)?)/gi).map((part,i)=>{
        const o=v.sources.get(fold(part.startsWith('[')?part.slice(1,-1):part))
        return o&&!o.blocked?<span key={i}>{part}</span>:part
      })}{'\n'}</pre>
      <textarea ref={box} aria-label="Laskukaava" aria-invalid={!!issue} onFocus={()=>{if(!active)open?.()}} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off"
        value={text} onChange={e=>{edit(e.target.value);move(e.target.selectionStart)}}
        onSelect={e=>move(e.currentTarget.selectionStart)} onScroll={e=>{mirror.current!.scrollTop=e.currentTarget.scrollTop}}
        onKeyDown={e=>{
          if(!e.nativeEvent.isComposing&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&fragment&&matches.length&&(e.key==='Enter'||e.key==='Tab')){
            e.preventDefault();insert(matches[0])
          }
        }}/>
    </div>
    {(active||issue||notice)&&<div className="fx-status" role="status">
      {notice||(issue&&inline?<span>Luonnos · {issue} Viimeinen toimiva lasku säilyy.</span>:issue)||reading?.error||
        (calc&&<><span>{modeOf(calc)==='weighted'?'Keskiarvo · pisteet':methods[modeOf(calc)]} · Esikatselu</span><strong>{reading?.value==null?'Ei havaintoa':meterText(calc,reading.value)}</strong></>)}
      {inline&&issue&&<button className="textbtn" onClick={reset}>Hylkää luonnos</button>}
      {inline&&active&&<button className="textbtn" onClick={wipe}>Tyhjennä</button>}
      {inline&&active&&<button className="textbtn" onClick={keep}>Sulje kaavatila</button>}
    </div>}
    {active&&<>
    {locate&&!!refs.length&&<div className="fx-locate">{refs.map(o=><button key={o.source} title="Paikanna lähde" aria-label={'Paikanna '+v.names.get(o.source)} onClick={()=>locate(o)}>
      <Search size={12}/>{v.names.get(o.source)}
    </button>)}</div>}
    <div className="chips fx-keys">{operations.map(op=><button key={op} onClick={()=>{
      const suffix=op.endsWith('.JAKSO')?'; 7)':')'
      if(op.length>2)put(op+'('+suffix,suffix.length)
      else put(op)
    }}>{op}</button>)}</div>
    {!handle&&<label className="fx-search"><Search size={16}/><input aria-label="Hae kaavaan" placeholder="Poimi tai kirjoita nimi" type="search" value={query} onChange={e=>search(e.target.value)}/></label>}
    {(!handle||fragment)&&<div className="fx-sources">{matches.map(o=><button key={o.source} onClick={()=>insert(o)}><span>{v.names.get(o.source)}</span><small>{o.unit}</small></button>)}
      {!matches.length&&<small>Ei osumia. Tarkista nimi.</small>}</div>}
    <small>{inline?'Poimi listalta tai täydennä nimi sarkaimella.':'Napauta lähdettä lisätäksesi sen kursorin kohdalle.'} Käytä desimaalipilkkua ja erota arvot puolipisteellä.</small>
    <details><summary>Esimerkit ja jaksot</summary>
      <p>=MAX([Kävely]; [Juoksu])</p>
      <p>=SUMMA(Jalkaprässi.Paino * Jalkaprässi.Toistot)</p>
      <small>SUMMA, KESKIARVO, MIN ja MAX käsittelevät yhden lausekkeen saman kortin riveittäin. Puuttuva tulo jää pois. Muissa laskuissa käytetään tiedon päivän arvoa.</small>
      <p>=JOS([Unimäärä] &gt;= 8; 100; [Unimäärä] / 8 * 100)</p>
      <p>=KESKIARVO.JAKSO([Unimäärä]; 7; 1)</p>
      <small>Jakson toinen luku on päivien määrä. Kolmas siirtää jaksoa taaksepäin. Esimerkissä lasketaan seitsemän päivää eiliseen asti. Myös SUMMA, MIN, MAX, MEDIAANI, MÄÄRÄ ja VIIMEISIN toimivat jaksoilla. Puuttuvan arvon voi korvata funktiolla JOSPUUTTUU.</small>
    </details>
    {m.scale&&calc&&!calc.scale&&<small role="alert">Tämä kaava korvaa pistekäyrän, kun valitset Käytä kaavaa.</small>}
    {inline?m.scale&&calc&&!calc.scale&&<div className="fx-actions"><button className="textbtn" onClick={reset}>Peruuta</button><button className="primary" onClick={useFormula}>Käytä kaavaa</button></div>:<><div className="fx-actions"><button className="textbtn" onClick={()=>{clear();close()}}>Peruuta</button>
      <button className="textbtn" onClick={keep}>Jätä luonnokseksi</button>
      <button className="primary" disabled={!calc} onClick={useFormula}><Check size={16}/>Käytä kaavaa</button></div>
    <small>Luonnos säilyy tässä välilehdessä. Tallenna vielä kortti kaavan vahvistamisen jälkeen.</small></>}
    </>}
  </div>
}
