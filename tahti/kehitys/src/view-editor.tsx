import {useState} from 'react'
import {Check,ChevronDown,ArrowUp,ArrowDown,Trash2,Plus,X,CalendarDays,Eye} from 'lucide-react'
import {isBlank,type Data,type Tree,type Node,treeNode,path,active,reorder,children,lineage} from './tree.ts'
import {type View,type When,type Block,type Condition,type Schedule,conditionLabels,blockIds,canMark,defaults,tagsFor,viewList,resolve,saveView,matches,recursiveView} from './views.ts'
import {SymbolIcon} from './history.tsx'
import {SymbolPicker,symbolByName} from './symbols.tsx'
import {type Day,localKey} from './model.ts'
import {hhmm,status} from './entries.ts'
import {MarkControl,RecordControl,TimerControl} from './controls.tsx'
import {makeReader} from './meters.ts'

const days=[1,2,3,4,5,6,0],abbr=['su','ma','ti','ke','to','pe','la']
const flip=<T,>(a:T[],v:T)=>a.includes(v)?a.filter(x=>x!==v):[...a,v]
export function ViewIcon({name}:{name:string}){
  const Icon=symbolByName(name)??CalendarDays
  return <Icon size={18}/>
}
function Week({value,change}:{value:number[],change:(a:number[])=>void}){
  return <div className="chips workdays">{days.map(i=><button key={i} aria-pressed={value.includes(i)} onClick={()=>change(flip(value,i))}>{abbr[i]}</button>)}</div>
}
export function Tags({calendar,tags,change}:{calendar:Schedule,tags:string[],change:(tags:string[])=>void}){
  return <div className="chips tags">{calendar.tags.map(g=><button key={g} aria-pressed={tags.includes(g)} onClick={()=>{
    const exclude=g==='Työpäivä'?'Vapaapäivä':g==='Vapaapäivä'?'Työpäivä':''
    change(flip(tags,g).filter(tag=>tag!==exclude))
  }}>{g}</button>)}</div>
}
export function ScheduleEdit({t,date,d,change,update,close}:{t:Tree,date:string,d:Day,change:(t:Tree)=>void,update:(d:Day)=>void,close:()=>void}){
  const [calendar,set]=useState(t.schedule??defaults),[name,type]=useState(''),[tags,choose]=useState(d.tags)
  return <div className="builder">
    <h3>Päivän ominaisuudet</h3>
    <p>Valinnat vaikuttavat tämän päivän kysymyksiin. Korvaa oletukset tarvittaessa.</p>
    <Tags calendar={calendar} tags={tags??tagsFor({...t,schedule:calendar},date)} change={choose}/>
    {tags&&<button className="textbtn" onClick={()=>choose(undefined)}>Käytä päivän oletuksia</button>}
    <h4>Toistuvat oletukset</h4>
    <p>Valitse tavalliset työpäivät. Muut ovat vapaapäiviä.</p>
    <Week value={calendar.work} change={work=>set({...calendar,work})}/>
    <label className="edit-line">Lapsiviikon alkamispäivä<input type="date" value={calendar.family??''} onChange={e=>set({...calendar,family:e.target.value})}/></label>
    <small>Alkupäivästä lähtien seitsemän päivää joka toinen viikko. Tyhjä kenttä poistaa toiston.</small>
    <div className="line"><input type="text" aria-label="Uusi ominaisuus" placeholder="Oma ominaisuus" maxLength={32} value={name} onChange={e=>type(e.target.value)}/>
      <button className="secondary" disabled={!name.trim()||calendar.tags.includes(name.trim())} onClick={()=>{set({...calendar,tags:[...calendar.tags,name.trim()]});type('')}}>Lisää</button></div>
    <div className="line"><button className="textbtn" onClick={close}>Peruuta</button><button className="primary" onClick={()=>{
      const day={...d,tags}
      if(!tags)delete day.tags
      change({...t,schedule:calendar});update(day);close()
    }}>Tallenna</button></div>
  </div>
}
function Rules({t,when,set}:{t:Tree,when:When,set:(p:When)=>void}){
  const rules=when.rules??[],calendar=t.schedule??defaults
  function initial(kind:Condition['kind']):Condition{
    const n=t.nodes.find(o=>active(t,o)&&(['plan','done','skip','timer'].includes(kind)?canMark(o):o.field))
    return {kind,id:n?.id,tag:calendar.tags[0],value:0,days:[1,2,3,4,5],from:'06:00',to:'11:59',start:localKey(),every:14,span:7}
  }
  return <div className="conditions">
    {rules.length>1&&<div className="chips"><button aria-pressed={!when.any} onClick={()=>set({any:false})}>Kaikki ehdot</button>
      <button aria-pressed={!!when.any} onClick={()=>set({any:true})}>Jokin ehto</button></div>}
    {rules.map((r,i)=>{
      const put=(p:Partial<Condition>)=>set({rules:rules.map((o,j)=>j===i?{...o,...p}:o)})
      const field=treeNode(t,r.id)?.field
      return <div className="condition-row" key={i}>
        <div className="line"><select aria-label={'Ehto '+(i+1)} value={r.kind} onChange={e=>put(initial(e.target.value as Condition['kind']))}>
          {Object.entries(conditionLabels).map(([k,label])=><option key={k} value={k}>{label}</option>)}</select>
          <button className="plain" aria-label="Poista ehto" onClick={()=>set({rules:rules.filter((_,j)=>i!==j)})}><X size={15}/></button></div>
        {r.kind==='time'?<div className="time-pair">
          <label>Alkaen<input type="time" aria-label="Alkaen" value={r.from} onChange={e=>put({from:e.target.value})}/></label>
          <label>Asti<input type="time" aria-label="Asti" value={r.to} onChange={e=>put({to:e.target.value})}/></label></div>:
        r.kind==='week'?<Week value={r.days??[]} change={days=>put({days})}/>:r.kind==='tag'?
          <select aria-label="Päivän ominaisuus" value={r.tag} onChange={e=>put({tag:e.target.value})}>{calendar.tags.map(g=><option key={g}>{g}</option>)}</select>:
        r.kind==='cycle'?<>
          <label className="edit-line">Ensimmäinen päivä<input type="date" value={r.start} onChange={e=>put({start:e.target.value})}/></label>
          <div className="line"><label className="edit-line">Toistuu (pv)<input type="number" min="1" value={r.every||''} onChange={e=>put({every:+e.target.value})}/></label>
            <label className="edit-line">Kesto (pv)<input type="number" min="1" max={r.every} value={r.span||''} onChange={e=>put({span:+e.target.value})}/></label></div></>:
        r.kind!=='pending'&&<>
          <select aria-label="Ehdon mittari" value={r.id} onChange={e=>put({id:e.target.value})}>
            {t.nodes.filter(n=>active(t,n)&&!isBlank(n)).map(n=><option value={n.id} key={n.id}>{path(t,n)}</option>)}</select>
          {['below','above'].includes(r.kind)&&<label className="edit-line">Raja {field?.unit}<input aria-label="Ehdon raja" type="number" step="any" value={r.value??''} onChange={e=>put({value:e.target.value===''?undefined:+e.target.value})}/></label>}
        </>}
      </div>
    })}
    <button className="textbtn" onClick={()=>set({rules:[...rules,initial('time')]})}><Plus size={15}/> Lisää ehto</button>
  </div>
}
function Move({i,total,move,remove}:{i:number,total:number,move:(d:number)=>void,remove:()=>void}){
  return <div className="move-group">
    <button className="plain" disabled={!i} aria-label="Ylös" onClick={()=>move(-1)}><ArrowUp size={15}/></button>
    <button className="plain" disabled={i===total-1} aria-label="Alas" onClick={()=>move(1)}><ArrowDown size={15}/></button>
    <button className="plain" aria-label="Poista" onClick={remove}><X size={17}/></button>
  </div>
}
function MetricList({t,ids,onChange,plans}:{t:Tree,ids:string[],onChange:(ids:string[])=>void,plans:boolean}){
  const [filter,search]=useState(''),[shown,toggle]=useState(!ids.length&&!plans)
  const [open,expand]=useState<string[]>([])
  const options=t.nodes.filter(n=>active(t,n)&&!isBlank(n)&&(!plans||canMark(n)))
  function render(n:Node):React.ReactNode{
    const kids=children(t,n.id)
    const group=options.filter(c=>c!==n&&lineage(t,c).includes(n)).map(c=>c.id)
    const opened=open.includes(n.id)
    return <div className="pick-branch" key={n.id}>
      <div className="line">
        {kids.length>0&&!filter&&<button className="plain" aria-label={'Avaa ryhmä '+n.label} aria-expanded={opened} onClick={()=>expand(flip(open,n.id))}><ChevronDown size={16}/></button>}
        <button className="pick-one" disabled={!options.includes(n)} aria-pressed={ids.includes(n.id)} onClick={()=>onChange(flip(ids,n.id))}>
          <SymbolIcon t={t} n={n} size={16}/>{n.label}{ids.includes(n.id)&&<Check size={14}/>}</button>
        {!!group.length&&!filter&&<button className="textbtn" onClick={()=>onChange([...new Set([...ids,...group])])}>+ Kaikki</button>}
      </div>
      {opened&&!filter&&kids.map(render)}
    </div>
  }
  return <>
    {ids.map((id,i)=>{
      const n=treeNode(t,id)
      return <div className="line selected-metric" key={id}><span>{n?.label??'Poistettu'}</span><Move i={i} total={ids.length} remove={()=>onChange(ids.filter(k=>k!==id))} move={d=>onChange(reorder(ids,i,d))}/></div>
    })}
    <button className="textbtn" aria-expanded={shown} onClick={()=>toggle(!shown)}>{shown?'Sulje valinta':plans?'Rajaa mittareihin':'Valitse mittarit'} <ChevronDown size={14}/></button>
    {shown&&<><input aria-label="Etsi mittaria" type="search" placeholder="Etsi mittaria" value={filter} onChange={e=>search(e.target.value)}/>
      <div className="pick-scroll">{(filter?options.filter(n=>n.label.toLowerCase().includes(filter.toLowerCase())):children(t)).map(render)}</div></>}
  </>
}
const labels={set:'Mittarit',plans:'Aikomukset',title:'Väliotsikko',view:'Toinen näkymä'}
function BlockEdit({t,b,v,views,index,set,move,remove}:{t:Tree,b:Block,v:View,views:View[],index:number,set:(p:Partial<Block>)=>void,move:(d:number)=>void,remove:()=>void}){
  const ids=b.ids??blockIds(t,b)
  return <section className="view-block">
    <div className="line"><h4>{labels[b.type]}</h4><Move i={index} total={v.blocks.length} move={move} remove={remove}/></div>
    <input type="text" aria-label="Osion otsikko" value={b.label??''} placeholder={b.type==='title'?'Väliotsikko':'Otsikko tarvittaessa'} maxLength={56} onChange={e=>set({label:e.target.value})}/>
    {b.type==='plans'&&<>
      <div className="chips">{['plan','done','skip'].map((state,i)=><button key={state} aria-pressed={(b.states??['plan']).includes(state)} onClick={()=>set({states:flip(b.states??['plan'],state)})}>{['Aion','Tehty','Jäi väliin'][i]}</button>)}</div>
      <select aria-label="Aikomuksista kysytään" value={b.detail??'check'} onChange={e=>set({detail:e.target.value as Block['detail']})}>
        <option value="check">Vain kuittaus</option><option value="values">Alakorttien arvot</option><option value="both">Kuittaus ja alakortit</option></select>
      <small>{!ids.length?'Aikomukset kaikista mittareista':'Vain alla olevien mittarien aikomukset'}</small>
    </>}
    {b.type==='view'&&<select aria-label="Sisällytä näkymä" value={b.link??''} onChange={e=>set({link:e.target.value})}>
      <option value="">Valitse näkymä</option>{views.filter(o=>o.id!==v.id).map(o=><option key={o.id} value={o.id}>{o.label}</option>)}</select>}
    {(b.type==='set'||b.type==='plans')&&<MetricList plans={b.type==='plans'} t={t} ids={ids} onChange={ids=>set({ids})}/>}
    <div className="rule-title">{b.rules?.length?'Näytä osio kun':'Osio näkyy aina'}</div><Rules t={t} when={b} set={set}/>
  </section>
}
export function ViewEditor({s,date,original,save,close}:{s:Data,date:string,original?:View,save:(t:Tree,id:string)=>void,close:()=>void}){
  const t=s.tree,views=viewList(t)
  const [v,set]=useState<View>(()=>original?{...original,blocks:original.blocks.map(b=>b.base?{...b,ids:t[b.base]}:b)}:
    {label:'',id:'view-'+Date.now().toString(36),icon:'Lista',blocks:[{type:'set',ids:[]}]})
  const [demo,test]=useState<Day>(s.days[date]??{}),[time,stamp]=useState(hhmm(Date.now())),[del,confirm]=useState(false)
  const [order,arrange]=useState(views.map(o=>o.id))
  const patch=(p:Partial<View>)=>set({...v,...p})
  const prev=saveView(t,v,order.map(k=>views.find(o=>o.id===k)!)),all=viewList(prev),draft={...s,tree:prev,days:{...s.days,[date]:demo}}
  const cycle=recursiveView(all,v)
  const ctx={store:draft,date,time},rows=cycle?[]:resolve(all.find(o=>o.id===v.id)!,ctx,all)
  const error=!v.label.trim()?'Anna näkymälle nimi.':views.some(o=>o.id!==v.id&&o.label.toLowerCase()===v.label.trim().toLowerCase())?'Valitse eri nimi.':
    cycle?'Näkymä ei voi sisältää itseään.':v.blocks.some(b=>b.type==='view'&&!b.link||b.type==='plans'&&b.states?.length===0)?'Tarkista osioiden valinnat.':
    [v,...v.blocks].some(o=>o.rules?.some(r=>r.kind==='cycle'&&(!r.every||!r.start||!r.span||r.span>r.every||r.span<1)||r.kind==='week'&&!r.days?.length||['below','above'].includes(r.kind)&&r.value==null))?'Tarkista ehtojen arvot.':''
  const idx=order.indexOf(v.id)
  const props={date,t:prev,d:demo,update:test,preview:true}
  return <div className="builder">
    <div className="line"><h3>{original?'Muokkaa näkymää':'Uusi kirjausnäkymä'}</h3><button className="plain" aria-label="Peruuta muokkaus" onClick={close}><X size={18}/></button></div>
    <label className="edit-line">Näkymän nimi<input type="text" placeholder="Esim. Vapaa-aamu" maxLength={36} value={v.label} onChange={e=>patch({label:e.target.value})}/></label>
    <SymbolPicker value={v.icon} preview={<ViewIcon name={v.icon}/>} choose={icon=>patch({icon:icon??'Lista'})}/>
    {idx>=0&&<div className="line"><small>Järjestys {idx+1} / {order.length}</small><div className="chips">
      <button disabled={!idx} onClick={()=>arrange(reorder(order,idx,-1))}>Aiemmaksi</button><button disabled={idx===order.length-1} onClick={()=>arrange(reorder(order,idx,1))}>Myöhemmäksi</button></div></div>}
    <h4>Milloin tarjotaan etusivulla?</h4>
    <div className="chips"><button aria-pressed={!!v.manual} onClick={()=>patch({manual:true})}>Vain plusvalikossa</button>
      <button aria-pressed={!v.manual&&!v.rules?.length} onClick={()=>patch({manual:false,rules:[]})}>Aina</button>
      <button aria-pressed={!v.manual&&!!v.rules?.length} onClick={()=>patch({manual:false,rules:v.rules?.length?v.rules:[{kind:'time',from:'06:00',to:'11:59'}]})}>Ehdot</button></div>
    {!v.manual&&!!v.rules?.length&&<Rules t={t} when={v} set={patch}/>}
    <p>Plusvalikosta voit avata näkymän koska tahansa. Osioiden omat ehdot ratkaisevat, mitä siinä kysytään.</p>
    <div className="chips"><button aria-pressed={!!v.hideDone} onClick={()=>patch({hideDone:!v.hideDone})}>Piilota täytetyt</button>
      <button aria-pressed={!!v.stats} onClick={()=>patch({stats:!v.stats})}>Näytä 7 pv trendi</button></div>
    <label className="edit-line">Ajanotto<select value={v.session??''} onChange={e=>patch({session:e.target.value||undefined})}>
      <option value="">Ei ajanottoa</option>{t.nodes.filter(n=>active(t,n)&&!isBlank(n)).map(n=><option key={n.id} value={n.id}>{path(t,n)}</option>)}</select></label>
    <h3>Sisältö</h3>
    {v.blocks.map((b,i)=><BlockEdit key={i+b.type} b={b} t={t} v={v} views={views} index={i} move={d=>patch({blocks:reorder(v.blocks,i,d)})} remove={()=>patch({blocks:v.blocks.filter((_,j)=>i!==j)})} set={p=>patch({blocks:v.blocks.map((o,j)=>i===j?{...o,...p}:o)})}/>)}
    <div className="chips">{(Object.keys(labels) as Block['type'][]).map(type=><button key={type} onClick={()=>patch({blocks:[...v.blocks,{type}]})}>＋ {labels[type]}</button>)}</div>
    <h3 className="preview-heading"><Eye size={17}/> Esikatselu</h3><small>Kokeile ehtoja ja kirjauksia. Esikatselu ei tallenna arvoja.</small>
    <div className="line"><input aria-label="Kokeile kellonaikaa" type="time" value={time} onChange={e=>stamp(e.target.value)}/>
      <small>{!v.manual&&matches(v,ctx)?'Näkyy etusivulla':'Vain plusvalikossa'}</small></div>
    <Tags calendar={t.schedule??defaults} tags={tagsFor(t,date,demo)} change={tags=>test({...demo,tags})}/>
    <div className="chips">{t.nodes.filter(n=>n.plan&&active(t,n)).map(n=><button key={n.id} aria-pressed={!!demo.actions?.[n.id]} onClick={()=>{
      const st=demo.actions?.[n.id];test(status(demo,n,st==='plan'?'done':st?undefined:'plan'))
    }}>{n.label} · {demo.actions?.[n.id]==='plan'?'Aion':demo.actions?.[n.id]?'Tehty':'–'}</button>)}</div>
    <div className="log-buttons simulated">
      {v.session&&treeNode(t,v.session)&&<TimerControl {...props} n={treeNode(t,v.session)!}/>}
      {rows.map(({title,n,onlyCheck},i)=>!n?<h4 key={i}>{title}</h4>:<Preview key={n.id} {...props} n={n} onlyCheck={onlyCheck} sessionId={v.session} s={draft}/>)}
      {!rows.length&&<p>Ei kysymyksiä näillä valinnoilla.</p>}
    </div>
    {original&&!['am','day'].includes(v.id)&&<button className="textbtn" disabled={views.some(o=>o.blocks.some(b=>b.link===v.id))} onClick={()=>del?save({...t,views:views.filter(o=>o.id!==v.id)},'day'):confirm(true)}><Trash2 size={15}/>{del?'Vahvista poisto · kirjaukset säilyvät':'Poista näkymä'}</button>}
    <div className="builder-footer">{error&&<small>{error}</small>}<div className="line"><button className="textbtn" onClick={close}>Peruuta</button>
      <button className="primary" disabled={!!error} onClick={()=>save(prev,v.id)}>Tallenna näkymä</button></div></div>
  </div>
}
function Preview({s,onlyCheck,sessionId,...props}:{sessionId?:string,s:Data,t:Tree,n:Node,d:Day,date:string,update:(d:Day)=>void,preview:boolean,onlyCheck?:boolean}){
  const {n,date}=props
  return <>
    {canMark(n)&&<MarkControl {...props}/>}
    {!onlyCheck&&n.timer&&sessionId!==n.id&&<TimerControl {...props}/>}
    {!onlyCheck&&(n.calc?canMark(n)?null:<p>{n.label} · {makeReader(s).sample('value:'+n.id,date)??'–'}</p>:n.field&&(n.control!=='timer'||sessionId!==n.id)?<RecordControl {...props}/>:null)}
  </>
}
