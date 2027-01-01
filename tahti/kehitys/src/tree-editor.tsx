import {SymbolPicker} from './symbols.tsx'
import {WindowCurve} from './window-curve.tsx'
import {validMix} from './windows.ts'
import {useState} from 'react'
import {ListChecks,Archive,ArrowDown,ArrowUp,Check,ChevronRight,FolderPlus,Minus,Plus,SlidersHorizontal,ToggleLeft} from 'lucide-react'
import {isBlank,type Tree,type Node,type Kind,type Data,amountText,goalValue,periodDays,kinds,place,replace,append,lineage,active,children,buttonLike,path,treeNode,scoreEnabled,share,round,rootOf} from './tree.ts'
import {areas,duration,localKey,timeUnitFor,minuteFactor} from './model.ts'
import {formSections,saveView,setMembership} from './views.ts'
import {FormMembership} from './form-membership.tsx'
import {savedTimeScale} from './instruments.ts'
import {UnitInput,TimeInput} from './time-unit.tsx'
import {Drawing} from './draw.tsx'
import {SymbolIcon} from './history.tsx'
import {colors} from './ui.tsx'

const choices:Kind[]=['group','button','amount','slider','choice']
const typeIcons={group:FolderPlus,button:ToggleLeft,amount:Plus,slider:SlidersHorizontal,choice:ListChecks}
function make(kind:Kind,id:string,parent:string,label:string):Node{
  const base={kind,id,parent,label,weight:10}
  if(kind==='group')return {...base,plan:true}
  if(kind==='button')return {...base,plan:true,method:'sum',goal:3}
  if(kind==='choice')return {...base,field:{key:id,label,unit:'p',max:10000},method:'today',options:[{id:'a',label:'',value:1},{id:'b',label:'',value:2}]}
  const counter=kind==='amount'
  return {...base,field:{key:id,label,unit:counter?'kpl':'',max:counter?10000:10},amount:1,method:counter?'sum':'today',goal:counter?8:undefined}
}
type Props={store:Data,date:string,t:Tree,n?:Node,parent?:string,save:(t:Tree,node:Node)=>void}
export function TreeEditor({store,date,t,n,parent,save}:Props){
  const [d,set]=useState<Node>(()=>n??make('group','own-'+Date.now().toString(36),parent!,''))
  const [temp,change]=useState(t)
  const time=timeUnitFor(d)
  const unit=d.field?.time?d.field:undefined
  const factor=unit?minuteFactor(unit):1
  const validUnit=(v:number)=>Number.isFinite(v)&&v*factor>=1&&Math.abs(v*factor-Math.round(v*factor))<1e-8
  const [error,setError]=useState('')
  const [confirm,warn]=useState(false)
  const [wantGoal,enable]=useState(!!d.goal)
  const [goal,amount]=useState(d.goal==null?'':String(d.goal))
  const [preset,quantity]=useState(String(d.amount??1))
  const [days,span]=useState(String(d.period??7))
  const [maximum,max]=useState(String(d.field?.max??10))
  const [adjust,open]=useState(!!d.curve)
  const isNew=!n,root=!d.parent,group=d.kind==='group',sleep=d.id==='field-sleep'
  const patch=(p:Partial<Node>)=>{set({...d,...p});setError('')}
  const opt=d.options??[]
  const optMax=d.multi?opt.reduce((s,o)=>s+o.value,0):Math.max(0,...opt.map(o=>o.value))
  const ownChoice=d.kind==='choice'
  const newLabel=d.label.trim()
  const rate=d.kind==='button'&&(d.method==='mean'||d.method==='blend')
  const scored=group||wantGoal
  const draft:Node={...d,label:newLabel,period:group?undefined:Number(days),goal:!group&&scored&&+goal>0?+goal:undefined,weight:n?.weight??d.weight??10,locked:n?.locked,
    field:d.field?{...d.field,label:newLabel,max:+maximum||d.field.max}:undefined,amount:d.kind==='amount'?+preset:undefined}
  const copy=isNew?append(temp,draft):replace(temp,draft)
  const percent=share(copy,draft)
  const target=group?100:+goal||1
  const ownMetric=!ownChoice&&d.field&&!d.field.area&&!d.source&&!d.id.startsWith('link-')
  function choose(kind:Kind){
    if(d.kind===kind)return
    const next=make(kind,d.id,d.parent!,d.label)
    set({...next,icon:d.icon});enable(!!next.goal);amount(next.goal?String(next.goal):'')
    max(String(next.field?.max??10));quantity('1');setError('')
  }
  function submit(){
    if(!newLabel||children(copy,d.parent).some(x=>x.id!==d.id&&x.label.toLowerCase()===newLabel.toLowerCase()))return setError('Valitse nimi, joka erottuu tämän ryhmän muista korteista.')
    if(ownChoice&&(opt.length<2||opt.some(o=>!o.label.trim()||!Number.isFinite(o.value)||o.value<0)||new Set(opt.map(o=>o.label.trim().toLowerCase())).size!==opt.length))return setError('Nimeä vähintään kaksi eri vaihtoehtoa ja anna niille arvot.')
    if(ownMetric&&(!validUnit(+maximum)||+maximum>1000000))return setError('Anna asteikon ylärajaksi positiivinen kokonaisluku.')
    if(d.kind==='amount'&&(!validUnit(+preset)||+preset>+maximum))return setError('Tarkista vakiomäärä.')
    if(scored&&!group){
      if(d.method==='blend'&&!validMix(d.mix))return setError('Anna vähintään yhdelle jaksolle paino.')
      if(d.method!=='today'&&d.method!=='blend'&&(!Number.isInteger(+days)||+days<1||+days>365))return setError('Valitse jakson pituudeksi 1–365 päivää.')
      const limit=rate?100:ownChoice?optMax:d.kind==='button'?1:d.field?(+maximum||d.field.max):1
      if(!(Number(goal)>0)||+goal>limit*(d.method==='sum'||!d.method?periodDays(draft):1)||((sleep||d.kind==='button')&&!Number.isInteger(+goal)))return setError('Tarkista tavoite ja valittu jakso. Anna mahdollinen, nollaa suurempi tavoite.')
    }
    const changed=!n||n.goal!==draft.goal||n.method!==draft.method||n.upper!==draft.upper||periodDays(n)!==periodDays(draft)||n.mix!==draft.mix
    const next={...draft,changed:changed?localKey():n.changed}
    save(replace(copy,next),next)
  }
  return <div className="node-editor">
    {d.parent&&<p className="sub lineage">{path(copy,treeNode(copy,d.parent)!)}</p>}
    {isNew&&!root&&<div className="kinds">{choices.map(k=>{
      const Icon=typeIcons[k]
      return <button aria-pressed={k===d.kind} key={k} onClick={()=>choose(k)}><Icon size={20}/>{kinds[k]}</button>
    })}</div>}
    <label className="edit-line">Nimi<input type="text" maxLength={45} value={d.label} placeholder={root?'Esim. Opiskelu':group?'Esim. Ylävartalo':'Esim. Penkkipunnerrus'} onChange={e=>patch({label:e.target.value})}/></label>
    <SymbolPicker value={d.icon} choose={icon=>patch({icon})} preview={<SymbolIcon n={d} t={copy} size={19}/>}/>
    {root&&<div className="tone-choice">{areas.map((a,i)=><button key={a} style={{'--tone':colors[a]} as React.CSSProperties} aria-label={'Väri · '+['Koralli','Vihreä','Sininen','Minttu','Roosa','Kulta','Violetti'][i]} aria-pressed={a===rootOf(copy,d)} onClick={()=>patch({tone:a})}>{a===rootOf(copy,d)&&<Check size={16}/>}</button>)}</div>}
    {!isNew&&d.parent&&<label className="edit-line">Sijainti<select value={d.parent} onChange={e=>patch({parent:e.target.value})}>
      {t.nodes.filter(x=>x.kind==='group'&&active(t,x)&&!lineage(t,x).some(m=>m.id===d.id)).map(g=><option key={g.id} value={g.id}>{path(t,g)}</option>)}
    </select></label>}
    {ownChoice&&<section className="choice-settings">
      <div className="chips"><button aria-pressed={!d.multi} onClick={()=>patch({multi:false})}>Valitse yksi</button>
        <button aria-pressed={!!d.multi} onClick={()=>patch({multi:true})}>Valitse useita</button></div>
      <p className="sub">Anna valinnoille lukuarvot tilastoja varten. Usean valinnan arvot summataan. Muutos koskee tulevia kirjauksia.</p>
      {opt.map((o,i)=><div className="line choice-line" key={o.id}>
        <input aria-label={'Vaihtoehto '+(i+1)} type="text" maxLength={29} placeholder={'Vaihtoehto '+(i+1)} value={o.label} onChange={e=>patch({options:opt.map(x=>o===x?{...x,label:e.target.value}:x)})}/>
        <input type="number" aria-label={'Arvo '+(i+1)} value={isNaN(o.value)?'':o.value} min={0} step="any" onChange={e=>patch({options:opt.map(x=>o===x?{...x,value:e.target.valueAsNumber}:x)})}/>
        <button className="plain" aria-label={'Poista vaihtoehto '+(i+1)} disabled={opt.length<=2} onClick={()=>patch({options:opt.filter(x=>x!==o)})}><Minus size={17}/></button>
      </div>)}
      <button className="textbtn" onClick={()=>patch({options:[...opt,{label:'',id:String(Date.now()),value:1}]})}><Plus size={16}/> Lisää vaihtoehto</button>
    </section>}
    {ownMetric&&<div className="line"><UnitInput field={d.field!} locked={savedTimeScale(store,n)} maxLength={12} placeholder="esim. sarjaa" change={unit=>patch({field:{...d.field!,unit}})}/>
      {unit?<label className="edit-line">{d.kind==='amount'?'Vakio kerralla':'Asteikon yläraja'}
        <TimeInput field={unit} min={1/factor} value={d.kind==='amount'?+preset:+maximum} change={v=>(d.kind==='amount'?quantity:max)(String(v))}/></label>:
      d.kind==='amount'?<label className="edit-line">Vakio kerralla<input type="number" min={1} value={preset} onChange={e=>quantity(e.target.value)}/></label>:
      <label className="edit-line">Asteikon yläraja<input type="number" min={1} value={maximum} onChange={e=>max(e.target.value)}/></label>}
    </div>}
    {buttonLike(d)&&<div className="line switch-kind"><span>Napautus</span><div className="chips"><button aria-pressed={!!d.plan} onClick={()=>patch({plan:true})}>Aion → Tehty</button><button aria-pressed={!d.plan} onClick={()=>patch({plan:false})}>Heti tehty</button></div></div>}
    {group&&<p className="sub">Ryhmän kuittaus koskee vain tätä korttia. Pisteet tulevat sen alla olevista tavoitteista.</p>}
    <h4>Lomakkeet</h4>
    <FormMembership t={temp} ids={[d.id]} commit={change}/>
    <label className="tile-check"><input type="checkbox" checked={temp.home.includes(d.id)} onChange={()=>change(place(temp,'home',d.id))}/>Päivän tavoitteet</label>
    {!group&&<div className="line switch-kind"><span>Seuranta</span><div className="chips"><button aria-pressed={!wantGoal} onClick={()=>enable(false)}>Kirjaus</button><button aria-pressed={wantGoal} onClick={()=>enable(true)}>Tavoite</button></div></div>}
    {!group&&scored&&<>
      <label className="edit-line">Laskutapa<select aria-label="Laskutapa" value={d.method??'sum'} onChange={e=>patch({method:e.target.value as Node['method']})}>
        <option value="sum">Liukuva summa</option><option value="mean">Liukuva keskiarvo</option><option value="blend">Painotettu keskiarvo</option><option value="today">Valittu päivä</option>
      </select></label>
      {rate&&<p className="sub">Tavoite on tehtyjen päivien osuus. Tehty on 100 %, muu päivä, jolla on kirjauksia, on 0 %. Täysin tyhjät päivät jäävät pois.</p>}
      {d.method==='blend'?<WindowCurve date={date} read={key=>goalValue(draft,store.days[key])} mix={d.mix} change={mix=>patch({mix})} format={v=>amountText(draft,v)}/>:d.method!=='today'&&<div className="period-editor">
        <label className="edit-line">Jakson pituus (pv)<input type="number" min={1} max={365} value={days} onChange={e=>span(e.target.value)}/></label>
        <div className="chips">{[3,7,14,30].map(v=><button key={v} aria-pressed={+days===v} onClick={()=>span(String(v))}>{v} pv</button>)}</div>
        <small>1–365 päivää valittuun päivään asti. {d.method==='mean'?'Keskiarvoon lasketaan kirjatut päivät, myös nollat.':'Vain kirjatut määrät lasketaan mukaan.'}</small>
      </div>}
      {d.kind!=='button'&&<div className="line switch-kind"><span>Raja</span><div className="chips"><button aria-pressed={!d.upper} onClick={()=>patch({upper:false})}>Vähintään</button><button aria-pressed={!!d.upper} onClick={()=>patch({upper:true})}>Enintään</button></div></div>}
      <label className="edit-line">Tavoite ({d.field?.unit|| (rate?'%':d.kind==='button'?'pv':'arvo')}){time?
        <TimeInput field={time} min={1/minuteFactor(time)} value={goal?+goal:NaN} change={v=>amount(String(v))}/>:
        <input type="number" min={0} step="any" value={goal} onChange={e=>amount(e.target.value)}/>}</label>
      {sleep&&<small>Palautumisen unitavoite on {duration((+goal||0)/(d.method==='sum'?periodDays(draft):1) | 0)} yössä.</small>}
    </>}
    {scored&&d.parent&&scoreEnabled(copy,draft)&&<p className="sub">Osuus {round(percent)} %. Voit säätää osuuksia suoraan ryhmän kortissa.</p>}
    {scored&&<><button className="textbtn" aria-expanded={adjust} onClick={()=>open(!adjust)}>{adjust?'Piilota pistekäyrä':'Muokkaa pistekäyrää'}<ChevronRight size={16}/></button>
      {adjust&&<Drawing value={draft.curve} curveX={draft.curveX} target={d.upper?100:target} unit={group?'p':d.upper?'% tavoitteesta':rate?'%':d.field?.unit??'pv'} weight={percent} change={patch}/>}</>}
    {n&&(n.parent||children(t).length>1)&&<div className="archive"><button className="textbtn" onClick={()=>warn(!confirm)}><Archive size={16}/>Arkistoi</button>
      {confirm&&<><p className="sub">Kortti ja sen alla olevat kohteet poistuvat näkymistä ja pisteistä. Voit palauttaa ne arkistosta.</p>
        <button className="secondary" onClick={()=>save(replace(t,{...n,archived:true}),{...n,archived:true})}>Siirrä arkistoon</button></>}</div>}
    <div className="quick-bottom">{error&&<p role="alert">{error}</p>}<button className="primary full" onClick={submit}>{isNew?'Lisää kortti':'Tallenna tavoite'}</button></div>
  </div>
}

export function Selections({t,save,initial}:{t:Tree,save:(t:Tree)=>void,initial:'forms'|'home'}){
  const [draft,set]=useState(t)
  const sections=formSections(draft)
  const [tab,setTab]=useState(initial==='home'?'home':sections[0]?.id??'home')
  const [find,search]=useState('')
  const section=sections.find(o=>o.id===tab)
  const ids=section?.ids??draft.home
  const list=ids.filter(id=>{
    const n=treeNode(draft,id)
    return n&&!isBlank(n)&&active(draft,n)
  })
  function toggle(id:string){
    set(section?setMembership(draft,[id],section.view.id,!ids.includes(id),section.index):place(draft,'home',id))
  }
  function order(id:string,delta:number){
    const from=list.indexOf(id),a=ids.indexOf(id),b=ids.indexOf(list[from+delta])
    if(a<0||b<0)return
    const next=[...ids]
    next[a]=ids[b];next[b]=ids[a]
    if(!section){set({...draft,home:next});return}
    const {view,index}=section
    if(index==null)return
    const block=view.blocks[index]
    if(block.base)set({...draft,[block.base]:next})
    else set(saveView(draft,{...view,blocks:view.blocks.map(b=>b===block?{...b,ids:next}:b)}))
  }
  const visible=draft.nodes.filter(n=>!isBlank(n)&&!list.includes(n.id)&&active(draft,n)&&path(t,n).toLowerCase().includes(find.toLowerCase()))
  return <div className="selections">
    <div className="chips form-membership">{sections.map(o=><button key={o.id} aria-pressed={tab===o.id} onClick={()=>setTab(o.id)}>{o.label}</button>)}
      <button aria-pressed={tab==='home'} onClick={()=>setTab('home')}>Päivän tavoitteet</button>
    </div>
    <p className="sub">{tab==='home'?'Valitut kortit näkyvät Päivän tavoitteet -listalla ja kerryttävät viikkohaasteen pisteitä.':'Valitse lomakkeen kortit ja järjestä ne nuolilla. Lomakkeen omat ehdot säilyvät.'}</p>
    {draft.nodes.some(isBlank)&&<p className="sub">Tyhjät kortit tulevat valittaviksi, kun olet valinnut niille kirjaustavan tai laskennan.</p>}
    {list.map((id,i)=>{
      const n=treeNode(draft,id)
      if(!n||!active(t,n))return null
      return <div className="line order" key={id}><button className="pick-node" onClick={()=>toggle(id)}>
        <Check size={17} color="var(--mint)"/><span>{n.label}<small>{lineage(t,n).slice(0,-1).map(p=>p.label).join(' › ')}</small></span></button>
        <div><button className="plain" aria-label={'Ylös '+n.label} disabled={!i} onClick={()=>order(id,-1)}><ArrowUp size={16}/></button>
        <button className="plain" aria-label={'Alas '+n.label} disabled={i===list.length-1} onClick={()=>order(id,1)}><ArrowDown size={16}/></button></div></div>
    })}
    <input type="text" placeholder="Etsi lisättäviä kortteja" aria-label="Etsi lisättäviä kortteja" value={find} onChange={e=>search(e.target.value)}/>
    <div className="other-nodes">{visible.map(n=><button key={n.id} className="pick-node" onClick={()=>toggle(n.id)}>
      <Plus size={16} color={colors[rootOf(t,n)]}/><span>{n.label}<small>{lineage(t,n).slice(0,-1).map(p=>p.label).join(' › ')}</small></span></button>)}</div>
    <div className="quick-bottom"><button className="primary full" onClick={()=>save(draft)}>Tallenna valinnat</button></div>
  </div>
}

import {moveNode,panels,reorder,type Panel} from './tree.ts'
const sectionNames:Record<Panel,string>={hero:'Päivän tilanne',overview:'Keskiarvot ja tavoitteet',tracking:'Omat keskiarvot',areas:'Kortit'}
export function OrderEditor({t,folder,save}:{t:Tree,folder?:string,save:(next:Tree)=>void}){
  const [draft,set]=useState(t)
  const list=children(draft,folder)
  const layout:Panel[]=draft.layout?draft.layout.includes('tracking')?draft.layout:[...draft.layout,'tracking']:panels
  function buttons(name:string,index:number,total:number,move:(d:number)=>void){
    return <span><button aria-label={'Ylös '+name} className="plain" disabled={index===0} onClick={()=>move(-1)}><ArrowUp size={17}/></button>
      <button aria-label={'Alas '+name} className="plain" disabled={index===total-1} onClick={()=>move(1)}><ArrowDown size={17}/></button></span>
  }
  return <div className="order-list">
    {!folder&&!draft.board&&<><h3>Etusivun osiot</h3>
      {layout.map((k,i)=><div className="line order" key={k}><strong>{sectionNames[k]}</strong>{buttons(sectionNames[k],i,layout.length,d=>set({...draft,layout:reorder(layout,i,d)}))}</div>)}
    </>}
    <h3>{folder?treeNode(draft,folder)?.label:'Kortit'}</h3>
    {list.map((n,i)=><div className="line order" key={n.id}><span className="badge" style={{color:colors[rootOf(draft,n)]}}><SymbolIcon n={n} t={draft} size={17}/></span>
      <strong>{n.label}</strong>{buttons(n.label,i,list.length,d=>set(moveNode(draft,n,d)))}</div>)}
    <div className="quick-bottom"><button className="primary full" onClick={()=>save(draft)}>Tallenna järjestys</button></div>
  </div>
}
