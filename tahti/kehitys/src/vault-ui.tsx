import {useEffect,useMemo,useRef,useState} from 'react'
import {ArrowRight,Check,CloudOff,Download,RefreshCw,ShieldCheck,Upload} from 'lucide-react'
import {type Data,amountText,answerNames,rawValue} from './tree.ts'
import {currentRaw,modeKey,write,type Mode} from './storage.ts'
import {type Remote,copy,same,fetchVault,putVault,reconcile,unpack,SyncError,path} from './vault.ts'
import {dateLabel} from './model.ts'

const keyName='tahti:v1:token',baseName='tahti:v1:base',autoName='tahti:v1:auto'
function get(name:string){try{return localStorage.getItem(name)}catch{return null}}
function loadBase(){
  try{
    const v=get(baseName)
    if(v)return unpack(v,true)
  }catch{ /* No trusted common ancestor. */ }
}
function when(value?:Date){
  return value?value.toLocaleString('fi-FI',{day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'}):'Ei vielä tarkistettu'
}
type Review={local:Data,remote?:Remote,issues:string[]}
type Choice='local'|'remote'
type Options={store:Data,mode:Mode,blocked:boolean,replace:(s:Data)=>void,notify:(s:string)=>void,open:()=>void,close:()=>void}
export function useVault({store,mode,blocked,replace,notify,open,close}:Options){
  const personal=mode==='personal'
  const [key,setKey]=useState(()=>get(keyName)??'')
  const [auto,automatic]=useState(()=>get(autoName)!=='off')
  const [base,setBase]=useState(loadBase)
  const [checked,stamp]=useState<Date>()
  const [problem,warn]=useState<SyncError>()
  const [busy,working]=useState(false)
  const [review,ask]=useState<Review>()
  const [failed,fail]=useState(false)
  const [stale,conflict]=useState(false)
  const initial=useRef<{mode:Mode,value:string|null}|undefined>(undefined)
  // Keep an unsaved edit together with the storage version it was based on, even across mode changes.
  const pending=useRef<Partial<Record<Mode,{store:Data,value:string|null}>>>({})
  const unsaved=(m:Mode)=>pending.current[m]?.store
  const current=useRef({store,mode,blocked,key})
  current.current={store,mode,blocked,key}
  const syncing=useRef(false)
  const dirty=useMemo(()=>personal&&!!key&&(!base||!same({...store,scoreVersion:1},base)),[personal,key,store,base])
  const status=failed?'Tallennus epäonnistui':stale?'Toinen välilehti muuttui':!personal?'Holvi · vain omalle seurannalle':busy?'Synkronoidaan…':
    review?'Tarkista ristiriita':problem?problem.message:!key?'Tallessa laitteella · yhdistä Holvi':dirty?'Tallessa laitteella · lähetys odottaa':
    checked?'Holvi ajan tasalla':'Tarkista Holvi'
  const tone=failed||stale||personal&&problem?'error':!personal||!key?'off':review||dirty?'pending':checked?'ok':'off'
  useEffect(()=>{
    // A second tab must never overwrite a newer local save it has not seen.
    const raw=currentRaw(mode)
    const continuing=initial.current?.mode===mode
    const expected=continuing?initial.current:pending.current[mode]
    if(expected&&expected.value!==raw){
      initial.current={mode,value:expected.value}
      pending.current[mode]={store,value:expected.value}
      conflict(true)
      return
    }
    if(!continuing)conflict(false)
    const ok=write(mode,store)
    fail(!ok)
    initial.current={mode,value:currentRaw(mode)}
    if(ok)delete pending.current[mode]
    else pending.current[mode]={store,value:initial.current.value}
    if(review&&!same({...store,scoreVersion:1},review.local))ask(undefined)
  },[mode,store])
  useEffect(()=>{
    function changed(e:StorageEvent){
      if(e.key===modeKey+'-'+mode&&e.newValue!==initial.current?.value||e.key===null)conflict(true)
      if(e.key===keyName){setKey(e.newValue??'');stamp(undefined);ask(undefined);warn(undefined)}
      if(e.key===baseName)setBase(loadBase())
    }
    window.addEventListener('storage',changed)
    return ()=>window.removeEventListener('storage',changed)
  },[mode])
  async function run(manual=false,token=key,choice?:Choice){
    if(!personal||!token||syncing.current||stale||failed)return
    if(!manual&&(blocked||review||problem&&!problem.retry||document.hidden))return
    const local=copy(store)
    const unchanged=()=>current.current.store===store&&current.current.mode===mode&&current.current.key===token&&
      currentRaw(mode)===initial.current?.value
    syncing.current=true
    working(true);warn(undefined)
    try{
      if(!navigator.onLine)throw new SyncError('Odottaa yhteyttä. Tiedot ovat laitteella.',true)
      const remote=await fetchVault(token)
      if(!unchanged())throw new SyncError('Tietoja muutettiin tarkistuksen aikana. Synkronoi uudelleen.',true)
      const sameChoice=choice&&review&&review.remote?.sha===remote?.sha&&same(local,review.local)
      const merged=remote?reconcile(base,local,remote.data,sameChoice?choice:undefined):
        {data:local,conflicts:base?['Tahdin tiedosto on poistunut Holvista']:[]}
      if(merged.conflicts.length&&!sameChoice){
        ask({remote,local,issues:merged.conflicts})
        if(manual&&!current.current.blocked)open()
        else notify('Tarkista muutokset nuolikehästä')
        return
      }
      if(!unchanged()||current.current.blocked)throw new SyncError('Tarkistus jatkuu, kun kirjaus on valmis.',true)
      if(!same(merged.data,local)){
        localStorage.setItem('tahti:v1:previous',JSON.stringify(local))
      }
      const upload=!remote||!same(merged.data,remote.data)
      if(upload)await putVault(token,merged.data,remote?.sha)
      if(!unchanged()||current.current.blocked)throw new SyncError('Tallennus on kesken. Tarkista Holvi uudelleen.',true)
      ask(undefined)
      if(!same(local,merged.data)){
        if(!write(mode,merged.data))throw new SyncError('Selaimen tila ei riitä. Ota varmuuskopio ennen jatkamista.')
        initial.current={mode,value:currentRaw(mode)}
        replace(merged.data)
      }
      localStorage.setItem(baseName,JSON.stringify(merged.data))
      setBase(merged.data);stamp(new Date())
      if(manual||!same(local,merged.data))notify(upload?'Holvi synkronoitu':same(local,merged.data)?'Holvi ajan tasalla':'Muutokset haettu Holvista')
    }catch(error){
      const msg=error instanceof SyncError?error:new SyncError(error instanceof Error&&!(error instanceof DOMException)?error.message:'Tallennus ei onnistunut. Tarkista selaimen vapaa tila.')
      warn(msg)
      if(manual&&current.current.mode===mode&&!current.current.blocked)open()
    }finally{syncing.current=false;working(false)}
  }
  const action=useRef(run);action.current=run
  useEffect(()=>{
    if(!personal||!key||!auto||stale||failed)return
    const check=()=>void action.current()
    const timer=setInterval(check,45000)
    document.addEventListener('visibilitychange',check)
    window.addEventListener('online',check)
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',check);window.removeEventListener('online',check)}
  },[personal,key,auto,stale,failed])
  useEffect(()=>{
    if(!personal||!key||blocked||!auto||failed||stale||review)return
    const timer=setTimeout(()=>void action.current(),dirty?3500:900)
    return ()=>clearTimeout(timer)
  },[personal,key,blocked,store,auto,stale,failed,review])
  function settings(value:string|undefined,persist:boolean,automaticSync:boolean){
    const token=value??key
    if(!token.trim())return 'Anna ensin GitHub-avain.'
    try{
      localStorage.setItem(autoName,automaticSync?'on':'off')
      if(persist)localStorage.setItem(keyName,token.trim())
      else localStorage.removeItem(keyName)
    }catch{return 'Selain ei salli asetusten tallentamista.'}
    setKey(token.trim());automatic(automaticSync);ask(undefined);warn(undefined);stamp(undefined)
    close()
    setTimeout(()=>void action.current(true,token.trim()),0)
  }
  function forget(){
    localStorage.removeItem(keyName)
    setKey('');ask(undefined);warn(undefined);stamp(undefined)
  }
  function choose(choice:Choice){
    close();setTimeout(()=>void action.current(true,key,choice),0)
  }
  const click=()=>!personal||!key||stale||failed||review||problem&&!problem.retry?open():void run(true)
  return {status,tone,checked,auto,busy,review,settings,click,forget,connected:!!key,persisted:!!get(keyName),choose,problem,stale,failed,unsaved}
}

type Vault=ReturnType<typeof useVault>
export function SyncButton({vault:v}:{vault:Vault}){
  return <button className={'sync-button plain '+v.tone} aria-label={'Synkronoi Holvi · '+v.status} title={v.status}
    aria-busy={v.busy} disabled={v.busy} onClick={v.click}><RefreshCw size={20}/></button>
}
function summary(d:Data){
  const days=Object.keys(d.days).sort()
  return days.length+' kirjauspäivää · '+d.tree.nodes.filter(n=>!n.archived).length+' korttia'+(days.length?' · viimeisin '+dateLabel(days.at(-1)!):'')
}
function Differences({review:r}:{review:Review}){
  if(!r.remote)return null
  const rhs=r.remote.data
  const differences:{name:string,left:string,right:string}[]=[]
  const ids=new Map([...r.local.tree.nodes,...rhs.tree.nodes].map(n=>[n.id,n]))
  const add=(name:string,left:string,right:string)=>{if(left!==right)differences.push({name,left,right})}
  for(const key of r.issues){
    if(key==='Tavoitteet ja asetukset'){
      for(const [id,n] of ids){
        const label=(d:Data)=>{
          const current=d.tree.nodes.find(o=>o.id===id)
          if(!current||current.archived)return 'Ei käytössä'
          return [current.label,current.goal&&amountText(current,current.goal),current.period&&current.period+' pv',
            current.weight!=null?'paino '+current.weight:''].filter(Boolean).join(' · ')
        }
        add(n.label,label(r.local),label(rhs))
      }
      add('Renkaita rivillä',String(r.local.tree.ringColumns??3),String(rhs.tree.ringColumns??3))
    }
    if(!/^\d{4}-/.test(key))continue
    for(const n of ids.values()){
      if(n.source)continue
      const value=(d:Data)=>{
        const day=d.days[key]
        if(!n.field)return ({done:'Tehty',plan:'Aion'} as Record<string,string>)[day?.actions?.[n.id]??'']??'–'
        return answerNames(n,day)||amountText(n,rawValue(n,day))
      }
      add(dateLabel(key)+' · '+n.label,value(r.local),value(rhs))
    }
    for(const a of ['sport','food','sleep','money','social','work','mind'] as const){
      add(dateLabel(key)+' · Muistio',r.local.days[key]?.[a]?.note||'–',rhs.days[key]?.[a]?.note||'–')
    }
  }
  if(!differences.length)return null
  return <div className="conflicts"><div><span>Erot</span><strong>Laite</strong><strong>Holvi</strong></div>
    {differences.map(({name,left,right},i)=><div key={i}><span>{name}</span><b>{left}</b><b>{right}</b></div>)}
  </div>
}
export function VaultPanel({vault:v,sample,personal,backup}:{vault:Vault,sample:boolean,personal:()=>void,backup:()=>void}){
  const [auto,setAuto]=useState(v.auto)
  const [keep,remember]=useState(v.persisted)
  const [token,change]=useState('')
  const [replace,setReplace]=useState(!v.connected)
  const [message,warn]=useState('')
  const [choice,select]=useState<Choice>()
  const [forget,ask]=useState(false)
  const r=v.review
  if(v.stale||v.failed)return <div className="prose"><p>{v.stale?'Toinen välilehti muutti tietoja.':'Selain ei salli tallentamista.'} Ota tästä versiosta varmuuskopio ennen kuin avaat Tahdin uudelleen. Synkka on keskeytetty.</p>
    <button className="secondary full" onClick={backup}><Download size={17}/>Lataa tiedot</button></div>
  if(sample)return <div className="prose"><p>Esimerkkidata pysyy tässä selaimessa. Siirry omaan seurantaan, jos haluat yhdistää omat kirjauksesi, tavoitteesi ja korttisi Holviin.</p>
    <button className="primary full" onClick={personal}>Siirry omaan seurantaan <ArrowRight size={17}/></button></div>
  if(r)return <div className="prose vault">
    <h3>Tarkista erot</h3>
    <p>{r.issues.slice(0,6).join(' · ')}{r.issues.length>6?' …':''}</p>
    <p>{r.issues[0].startsWith('Yhteinen')?'Valinta koskee koko seurantaa. Ota ensin varmuuskopio laitteelta.':r.remote?'Valitse kumpi versio säilytetään ristiriidoissa. Muut muutokset yhdistetään.':'Voit palauttaa tiedoston tämän laitteen tiedoista.'}</p>
    <Differences review={r}/>
    <button className="textbtn" onClick={backup}><Download size={17}/> Lataa laitteen varmuuskopio</button>
    <button className="version" aria-pressed={choice==='local'} onClick={()=>select('local')}>Tämä laite <small>{summary(r.local)}</small></button>
    {r.remote&&<button className="version" aria-pressed={choice==='remote'} onClick={()=>select('remote')}>Holvi <small>{summary(r.remote.data)}</small></button>}
    {v.problem&&<p role="alert">{v.problem.message}</p>}
    {choice&&<button className="primary full" onClick={()=>v.choose(choice)}>Vahvista {choice==='local'?'laitteen':'Holvin'} versio</button>}
  </div>
  return <div className="vault">
    <div className="vault-id"><ShieldCheck size={23}/><div>Yksityinen Holvi<small>vault123 · {path}</small></div></div>
    {v.connected&&<p className="sub">{v.status} · {when(v.checked)}</p>}
    <p>Oman seurannan kirjaukset ja asetukset synkronoidaan yksityiseen GitHub-repoon. Ne jäävät selväkielisinä sen versiohistoriaan. Esimerkkidata pysyy laitteella.</p>
    {replace?<><label className="edit-line">GitHub-avain<input type="password" autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="Liitä avain" value={token} onChange={e=>change(e.target.value)}/></label>
      <small>Rajaa avain vain vault123-repoon. Anna Contents-luku- ja kirjoitusoikeus.</small></>:<button className="textbtn" onClick={()=>setReplace(true)}>Vaihda avain</button>}
    <label className="vault-switch"><input type="checkbox" checked={keep} onChange={e=>remember(e.target.checked)}/>Muista avain tällä laitteella</label>
    <small>{keep?'Vain omalle laitteelle. Myös muut saman verkkotunnuksen sivut voivat lukea selaimeen tallennetun avaimen.':'Avain säilyy vain tämän sivun sulkemiseen tai lataamiseen asti.'}</small>
    <label className="vault-switch"><input type="checkbox" checked={auto} onChange={e=>setAuto(e.target.checked)}/>Automaattinen synkronointi</label>
    <small>Muutokset lähetetään lyhyen tauon jälkeen. Avoin sivu tarkistaa Holvin noin 45 sekunnin välein. Nuolikehä tarkistaa heti.</small>
    {(message||v.problem)&&<p role="alert">{message||v.problem?.message}</p>}
    <button className="primary full" disabled={v.busy} onClick={()=>warn(v.settings(replace?token:undefined,keep,auto)??'')}><RefreshCw size={17}/> Synkronoi</button>
    {v.connected&&<button className="textbtn" onClick={()=>{if(!forget)ask(true);else{v.forget();setReplace(true);change('');ask(false)}}}><CloudOff size={16}/> {forget?'Vahvista avaimen unohtaminen':'Unohda avain'}</button>}
  </div>
}

export function Transfer({store,sample,backup,apply}:{store:Data,sample:boolean,backup:()=>void,apply:(d:Data)=>void}){
  const [value,set]=useState('')
  const [draft,preview]=useState<Data>()
  const [error,warn]=useState('')
  const previous=get('tahti:v1:previous')
  function check(text:string){
    try{
      const data=unpack(text,true,sample)
      if(!!data.sampleSections!==sample)throw Error('Vaihda ensin varmuuskopion mukaiseen seurantatilaan.')
      preview(data);warn('')
    }catch(e){warn((e as Error).message);preview(undefined)}
  }
  return <div className="vault">
    <p>Tiedosto sisältää tämän tilan kirjaukset ja asetukset selväkielisinä. Avain jää pois.</p>
    <button className="secondary full" onClick={backup}><Download size={16}/>Lataa JSON-varmuuskopio</button>
    <label className="edit-line">Tuo tiedostosta<input type="file" accept=".json,application/json" onChange={async e=>{
      const file=e.target.files?.[0]
      if(file)try{check(await file.text())}catch{warn('Tiedostoa ei voitu lukea.')}
    }}/></label>
    <label className="edit-line">JSON-teksti<textarea rows={3} value={value} onChange={e=>{set(e.target.value);preview(undefined)}}/></label>
    <div className="line"><button className="textbtn" onClick={()=>{set(JSON.stringify(store));preview(undefined)}}>Näytä oma teksti</button>
      <button className="textbtn" disabled={!value} onClick={()=>check(value)}><Upload size={15}/>Tuo tekstistä</button></div>
    {!sample&&previous&&<button className="textbtn" onClick={()=>check(previous)}>Palauta synkkaa edeltävä versio</button>}
    {error&&<p role="alert">{error}</p>}
    {draft&&<><p>{summary(draft)}. Korvaa tämän tilan tiedot. Jos käytät Holvia, muutos siirtyy myös sinne synkronoitaessa.</p>
      <button className="primary full" onClick={()=>apply(draft)}><Check size={17}/>Vahvista tuonti</button></>}
  </div>
}
