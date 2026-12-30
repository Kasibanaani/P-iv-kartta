import {useEffect,useImperativeHandle,useMemo,useRef,useState,type Ref} from 'react'
import {Check,Search} from 'lucide-react'
import {type Data,type Node,replace} from './tree.ts'
import {type Pick,type Mode,calculated,methods,modeOf} from './composition.ts'
import {type Meter,checkMeter,makeReader,meterText} from './meters.ts'
import {fold,variables,toNamed,fromNamed} from './named-formula.ts'

export function MethodChoices({meter,change,open}:{meter:Meter,change:(k:Mode)=>void,open:()=>void}){
  const [pending,ask]=useState<Mode>()
  const mode=modeOf(meter)
  function choose(k:Mode){
    ask(undefined)
    if(k==='formula'){open();return}
    if(k===mode)return
    if(mode==='formula'||mode==='score'||k==='score'&&meter.inputs.length){ask(k);return}
    change(k)
  }
  return <>
    <div className="chips mode-options">{(Object.keys(methods) as Mode[]).map(k=><button key={k} disabled={(k==='raw'||k==='score')&&meter.inputs.length>1}
      aria-pressed={mode===k} onClick={()=>choose(k)}>{methods[k]}</button>)}</div>
    {pending&&<div className="fx-confirm"><small>Vaihto korvaa nykyisen {meter.scale?'pistekäyrän':'laskutavan'}.</small>
      <button className="textbtn" onClick={()=>ask(undefined)}>Säilytä</button>
      <button className="secondary" onClick={()=>{change(pending);ask(undefined)}}>Vaihda · {methods[pending]}</button></div>}
  </>
}

export type FormulaHandle={insert:(o:Pick)=>void,keep:()=>void,submit:()=>void}
type Props={s:Data,n:Node,date:string,opts:Pick[],handle?:Ref<FormulaHandle>,locate?:(o:Pick)=>void,apply:(m:Meter)=>void,close:()=>void}
const operations=['+','−','×','/','; ','MAX','MIN','SUMMA','KESKIARVO','JOS','JOSPUUTTUU','KESKIARVO.JAKSO','SUMMA.JAKSO']
export function FormulaEditor({s,n,date,opts,handle,locate,apply,close}:Props){
  const m=n.calc!,v=useMemo(()=>variables(opts),[opts])
  const initial=toNamed(m,v)
  const key='tahti-fx-1-'+(s.sampleSections?'demo':'own')+'-'+n.id
  const [text,set]=useState(()=>{
    try{
      const data=JSON.parse(sessionStorage.getItem(key)??'null')
      if(data?.base===initial&&typeof data.text==='string')return data.text as string
    }catch{/* session storage can be disabled */}
    return initial
  })
  const [notice,warn]=useState(''),[query,search]=useState(''),[pos,move]=useState(text.length)
  const box=useRef<HTMLTextAreaElement>(null),mirror=useRef<HTMLPreElement>(null)
  useEffect(()=>{
    const input=box.current!
    input.focus();input.setSelectionRange(input.value===initial?1:input.value.length,input.value.length)
  },[])
  const preview=useMemo(()=>{
    try{
      const calc=fromNamed(text,m,opts,v),trial={...s,scoreRules:undefined,tree:replace(s.tree,calculated(n,{...calc,label:n.label.trim()||'Esikatselu'}))}
      const issue=checkMeter(trial,'user-draft',n.id)
      if(issue)return {issue}
      const reading=makeReader(trial).node(n.id,date)
      return {calc,reading}
    }catch(e){return {issue:(e as Error).message}}
  },[s,n,date,text,m,opts,v])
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
    set(next);move(caret);search('');warn('')
    t.focus({preventScroll:true})
    requestAnimationFrame(()=>{t.setSelectionRange(caret,caret);if(mirror.current)mirror.current.scrollTop=t.scrollTop})
  }
  function insert(o:Pick){
    const name=v.names.get(o.source)
    if(name&&!o.blocked)put('['+name+']',0,true)
  }
  useImperativeHandle(handle,()=>({insert,keep,submit:useFormula}))
  function clear(){try{sessionStorage.removeItem(key)}catch{/* optional */}}
  function useFormula(){
    if(!preview.calc)return
    clear();apply(preview.calc);close()
  }
  function keep(){
    try{sessionStorage.setItem(key,JSON.stringify({base:initial,text}));close()}
    catch{warn('Selain ei sallinut luonnoksen säilyttämistä.')}
  }
  const {calc,reading,issue}=preview
  const refs=[...new Set(calc?.inputs.map(i=>i.source))].map(k=>opts.find(o=>o.source===k)).filter((o):o is Pick=>!!o)
  return <div className="formula-editor" onKeyDown={e=>{
    e.stopPropagation()
    if(e.nativeEvent.isComposing)return
    if(e.key==='Escape'){e.preventDefault();keep()}
    else if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();useFormula()}
  }}>
    <div className="line"><h3>{handle?'ƒx　Kaavatila':n.label||'Uusi mittari'}</h3><button className="textbtn" onClick={()=>{set('=');move(1);box.current?.focus()}}>Tyhjennä</button></div>
    <div className="formula-field">
      <pre aria-hidden="true" ref={mirror}>{text.split(/(\[[^\[\]]*\]|[a-zåäö_][a-zåäö_0-9]*(?:\.[a-zåäö_0-9]*)?)/gi).map((part,i)=>{
        const o=v.sources.get(fold(part.startsWith('[')?part.slice(1,-1):part))
        return o&&!o.blocked?<span key={i}>{part}</span>:part
      })}{'\n'}</pre>
      <textarea ref={box} aria-label="Laskukaava" spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off"
        value={text} onChange={e=>{set(e.target.value);move(e.target.selectionStart);warn('')}}
        onSelect={e=>move(e.currentTarget.selectionStart)} onScroll={e=>{mirror.current!.scrollTop=e.currentTarget.scrollTop}}
        onKeyDown={e=>{
          if(!e.nativeEvent.isComposing&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&fragment&&matches.length&&(e.key==='Enter'||e.key==='Tab')){
            e.preventDefault();insert(matches[0])
          }
        }}/>
    </div>
    <div className="fx-status" role="status">{notice||issue||reading?.error||<><span>{methods[modeOf(calc!)]} · Esikatselu</span><strong>{reading?.value==null?'Ei havaintoa':meterText(calc!,reading.value)}</strong></>}</div>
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
    <small>{handle?'Poimi vasemmalta tai täydennä nimi sarkaimella.':'Napauta lähdettä lisätäksesi sen kursorin kohdalle.'} Käytä desimaalipilkkua ja erota arvot puolipisteellä.</small>
    <details><summary>Esimerkit ja jaksot</summary>
      <p>=MAX([Kävely]; [Juoksu])</p>
      <p>=SUMMA(Jalkaprässi.Paino * Jalkaprässi.Toistot)</p>
      <small>SUMMA, KESKIARVO, MIN ja MAX käsittelevät yhden lausekkeen saman kortin riveittäin. Puuttuva tulo jää pois. Muissa laskuissa käytetään tiedon päivän arvoa.</small>
      <p>=JOS([Unimäärä] &gt;= 8; 100; [Unimäärä] / 8 * 100)</p>
      <p>=KESKIARVO.JAKSO([Unimäärä]; 7; 1)</p>
      <small>Jakson toinen luku on päivien määrä. Kolmas siirtää jaksoa taaksepäin. Esimerkissä lasketaan seitsemän päivää eiliseen asti. Myös SUMMA, MIN, MAX, MEDIAANI, MÄÄRÄ ja VIIMEISIN toimivat jaksoilla. Puuttuvan arvon voi korvata funktiolla JOSPUUTTUU.</small>
    </details>
    {m.scale&&calc&&!calc.scale&&<small role="alert">Tämä kaava korvaa pistekäyrän, kun valitset Käytä kaavaa.</small>}
    <div className="fx-actions"><button className="textbtn" onClick={()=>{clear();close()}}>Peruuta</button>
      <button className="textbtn" onClick={keep}>Jätä luonnokseksi</button>
      <button className="primary" disabled={!calc} onClick={useFormula}><Check size={16}/>Käytä kaavaa</button></div>
    <small>Luonnos säilyy tässä välilehdessä. {handle?'Ctrl tai ⌘ ja Enter vahvistaa kaavan. Tallenna vielä taulukko.':'Tallenna vielä kortti kaavan vahvistamisen jälkeen.'}</small>
  </div>
}
