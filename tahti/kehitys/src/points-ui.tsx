import {useState} from 'react'
import {ChevronRight,Plus,Settings2,Spline,Info} from 'lucide-react'
import {type Store,type Area,areas,avg,clamp,num,range,titles,dateLabel} from './model.ts'
import {type Action,type FormSettings,type Rule,type Question,formFor} from './insights.ts'
import {activeItems,areaPoints,configureItem,itemsOf,pct,raw} from './points.ts'
import {Gauge,Sheet,colors} from './ui.tsx'
import {Spark} from './chart.tsx'
import {Drawing} from './draw.tsx'
import './points.css'

const decimal=(n?:number)=>n==null?'–':num(Math.round(n*10)/10)
const title=(m:Rule)=>m.method==='today'?'Päivä':m.method==='mean'?'7 pv keskiarvo':'7 pv yhteensä'
type Save=(next:FormSettings)=>void
type GroupProps={form:FormSettings,save:Save}

function Groups({form,save,area}:{area:Area}&GroupProps){
  const [list,setList]=useState(form.actions)
  const [name,setName]=useState('')
  const [error,setError]=useState('')
  const patch=(id:string,data:Partial<Action>)=>setList(list.map(a=>a.id===id?{...a,...data}:a))
  const members=list.filter(a=>a.area===area)
  const total=members.reduce((sum,a)=>sum+(activeItems(form,a).length?raw(a):0),0)
  function add(){
    const label=name.trim()
    if(!label||list.some(a=>a.label.toLocaleLowerCase('fi')===label.toLocaleLowerCase('fi'))){
      setError('Valitse uusi, yksilöllinen nimi.');return
    }
    setList([...list,{id:'act'+Date.now(),label,area,weight:10,plan:true}])
    setName('');setError('')
  }
  return <div className="groups-editor">
    <p className="sub">Anna painot suhteessa toisiinsa. Sovellus jakaa 100 pistettä ryhmille, joilla on tavoitteita. Paino 0 jättää ryhmän pois pisteistä.</p>
    <div className="gline headings"><span>Alaryhmä</span><span>Paino</span><span>Osuus</span></div>
    {members.map(a=>{
      const active=activeItems(form,a).length>0
      return <div className="gline" key={a.id}>
        <div><strong>{a.label}</strong><select aria-label={'Pääryhmä · '+a.label} value={a.area??''} onChange={e=>patch(a.id,{area:(e.target.value||undefined) as Area|undefined})}>
          {areas.map(key=><option key={key} value={key}>{titles[key]}</option>)}<option value="">Ei ryhmää</option></select></div>
        <input aria-label={'Paino · '+a.label} type="number" min="0" max="1000" inputMode="numeric" value={a.weight??10} onChange={e=>patch(a.id,{weight:clamp(Math.round(+e.target.value),0,1000)})}/>
        <span>{active?decimal(pct(raw(a),total))+' %':<small>Ei vielä tavoitteita</small>}</span>
      </div>
    })}
    {list.some(a=>!a.area)&&<div className="more-fields">
      <h4>Liitä lomakkeen painike</h4>
      <div className="chips">{list.filter(a=>!a.area).map(a=><button key={a.id} onClick={()=>patch(a.id,{area})}>+ {a.label}</button>)}</div>
    </div>}
    <div className="create-control"><h3>Uusi alaryhmä</h3>
      <input type="text" maxLength={32} placeholder="Esim. Pyöräily" aria-label="Alaryhmän nimi" value={name} onChange={e=>setName(e.target.value)}/>
      {error&&<p role="alert">{error}</p>}
      <button className="secondary full" disabled={!name.trim()} onClick={add}><Plus size={16}/> Lisää alaryhmä</button>
    </div>
    <p className="sub">Uusi ryhmä saa oman painikkeen päivän lomakkeelle. Tallenna ryhmä ja lisää sitten sille tavoite.</p>
    <div className="quick-bottom"><button className="primary full" disabled={!!name.trim()} onClick={()=>save({...form,actions:list})}>Tallenna ryhmät</button></div>
  </div>
}
function TargetEditor({form,save,a,selected}:{a:Action,selected?:string}&GroupProps){
  const [key,setKey]=useState(selected??'new')
  const [name,setName]=useState(''),[unit,setUnit]=useState('sarjaa')
  const [amount,setAmount]=useState('3')
  const [error,setError]=useState('')
  const fresh:Question={key:'new',label:name,unit,amount:+amount,max:10000}
  const source=itemsOf(form,a)
  const item=key==='new'?{...fresh,source:'question' as const}:source.find(m=>m.key===key)!
  const [goal,setGoal]=useState(item.goal?String(item.goal):'')
  const [weight,setWeight]=useState(String(item.weight??10))
  const [method,setMethod]=useState<Rule['method']>(item.method??'sum')
  const [shape,setShape]=useState<Pick<Rule,'curve'|'curveX'>>({curve:item.curve,curveX:item.curveX})
  const others=activeItems(form,a).filter(m=>m.key!==key).reduce((sum,m)=>sum+raw(m),0)
  const percent=pct(+weight,others+ +weight)
  function choose(v:string){
    setKey(v);setError('');setGoal('');setShape({curve:undefined,curveX:undefined})
    setMethod(v==='sleep'?'mean':'sum')
  }
  const time=item.key==='sleep'
  function apply(clear=false){
    if(key==='new'&&(!name.trim()||source.some(m=>m.label.toLocaleLowerCase('fi')===name.trim().toLocaleLowerCase('fi')))){
      setError('Anna riville yksilöllinen nimi.');return
    }
    if(!clear&&(!(+goal>0&&+goal<=1e8)||!(+weight>=1&&+weight<=1000)||key==='new'&&(!Number.isInteger(+amount)||+amount<=0||+amount>10000))){
      setError('Anna positiivinen tavoite ja paino (1–1 000). Käytä vakiona kokonaislukua.');return
    }
    if(!clear&&item.source==='button'&&(!Number.isInteger(+goal)||+goal>7)){
      setError('Voit kuitata painikkeen kerran päivässä. Valitse 1–7 päivää.');return
    }
    if(!clear&&+goal>item.max*(method==='sum'?7:1)){
      setError('Tavoite ylittää tämän mittarin enimmäisarvon.');return
    }
    const rule:Rule=clear?{goal:undefined,curve:undefined,curveX:undefined,method:undefined,weight:undefined}:{goal:+goal,weight:+weight,method,...shape}
    const next=key==='new'?{...a,questions:[...a.questions??[],{...fresh,...rule,key:'q-'+Date.now(),label:name.trim(),unit:unit.trim()||'kpl'}]}:configureItem(a,item,rule)
    save({...form,actions:form.actions.map(g=>g.id===a.id?next:g)})
  }
  return <div className="target-editor">
    {selected?<h3>{item.label}</h3>:<>
      <label>Mitä seurataan?
        <select value={key} onChange={e=>choose(e.target.value)}>
          <option value="new">Uusi rivi päivän lomakkeelle</option>
          {(['button','question','field'] as const).map((kind,i)=><optgroup key={kind} label={['Tämän ryhmän painike','Alaosion rivit','Muut kirjaukset'][i]}>
            {source.filter(m=>m.source===kind&&!m.goal).map(m=><option key={m.key} value={m.key}>{m.label}</option>)}</optgroup>)}
        </select>
      </label>
      {key==='new'&&<>
        <input type="text" aria-label="Uuden rivin nimi" placeholder="Esim. Pohkeet" value={name} maxLength={36} onChange={e=>setName(e.target.value)}/>
        <div className="line"><label>Yksikkö<input type="text" value={unit} maxLength={12} onChange={e=>setUnit(e.target.value)}/></label>
          <label>Vakio kerralla<input type="number" min="1" inputMode="numeric" value={amount} onChange={e=>setAmount(e.target.value)}/></label></div>
      </>}
    </>}
    {item.source==='button'?<p className="sub">Lasketaan päivät, joina painike on tilassa Tehty, valittu päivä ja kuusi aiempaa päivää mukaan lukien.</p>:
      <label>Laskutapa<select value={method} onChange={e=>setMethod(e.target.value as Rule['method'])}>
        <option value="sum">7 päivän summa</option>
        <option value="mean">7 päivän keskiarvo kirjauksista</option>
        <option value="today">Valitun päivän arvo</option>
      </select></label>}
    <div className="line"><label>Tavoite{item.unit&&' ('+item.unit+')'}<input type="number" inputMode="decimal" step="any" min=".01" value={goal} placeholder={time?'480':'8'} onChange={e=>setGoal(e.target.value)}/></label>
      <label>Paino<input type="number" inputMode="decimal" min="1" max="1000" value={weight} onChange={e=>setWeight(e.target.value)}/></label></div>
    <p className="sub">Osuus ryhmän pisteistä <b>{decimal(percent)} / 100</b>. Muiden tavoitteiden painot yhteensä {num(others)}.</p>
    <Drawing value={shape.curve} curveX={shape.curveX} target={+goal||8} unit={item.unit} weight={percent} change={setShape}/>
    {error&&<p role="alert">{error}</p>}
    {selected&&<button className="textbtn" onClick={()=>apply(true)}>Poista tavoite ja säilytä kirjaukset</button>}
    <div className="quick-bottom"><button className="primary full" onClick={()=>apply()}>Tallenna tavoite</button></div>
  </div>
}
export function Points({store,date,save}:{store:Store,date:string,save:Save}){
  const [area,select]=useState<Area>('sport')
  const [group,change]=useState('')
  const [editor,setEditor]=useState<'groups'|'target'|'info'>()
  const [key,setKey]=useState<string>()
  const form=formFor(store)
  const {groups,value}=areaPoints(store,date,area)
  const selected=groups.find(g=>g.a.id===group)??groups[0]
  const week=range(date,7).map(d=>areaPoints(store,d,area).value)
  const valid=week.filter((v):v is number=>v!=null)
  const done=(next:FormSettings)=>{
    const newGroup=next.actions.find(a=>!form.actions.some(old=>old.id===a.id))
    if(newGroup)change(newGroup.id)
    save(next);setEditor(undefined)
  }
  function target(k?:string){setKey(k);setEditor('target')}
  return <section className="card points-panel" style={{'--accent':colors[area]} as React.CSSProperties}>
    <div className="line"><h2>Tavoitepisteet<button className="info" onClick={()=>setEditor('info')} aria-label="Miten tavoitepisteet toimivat?"><Info size={16}/></button></h2>
      <button className="textbtn" onClick={()=>setEditor('groups')}><Settings2 size={16}/>Ryhmät ja painot</button></div>
    <div className="chips">{areas.map(a=><button key={a} aria-pressed={a===area} onClick={()=>{select(a);change('')}}>{titles[a]}</button>)}</div>
    <div className="points-split">
      <div>
        <div className="score-head">
          <Gauge size={74} value={value} color={colors[area]}><strong>{decimal(value)}</strong></Gauge>
          <div><h3>{titles[area]}</h3><small>{dateLabel(date)} · {decimal(value)} / 100</small></div>
          <div className="week-avg"><Spark values={week} color={colors[area]}/><small>7 pv ka. <b>{decimal(avg(valid))}</b></small></div>
        </div>
        {groups.map(g=><button key={g.a.id} className="score-row" aria-pressed={selected===g} onClick={()=>change(g.a.id)}>
          <span><span className="line"><strong>{g.a.label}</strong><b>{decimal(g.value)} / 100</b></span>
            <span className="bar"><span style={{background:'var(--accent)',width:(g.value??0)+'%'}}/></span>
            <small>{g.rows.length?'Paino '+decimal(g.weight)+' % · '+decimal(g.earned)+' p':'Lisää ensimmäinen tavoite'}</small>
          </span><ChevronRight size={17}/></button>)}
        <button className="textbtn new-group" onClick={()=>setEditor('groups')}><Plus size={16}/> Lisää alaryhmä</button>
      </div>
      {selected?<div className="rules">
        <div className="line"><h3>{selected.a.label}</h3><button className="textbtn" onClick={()=>target()}><Plus size={16}/>Lisää tavoite</button></div>
        <p className="sub">Muokkaa tavoitetta, painoa ja pistekäyrää napauttamalla riviä.</p>
        {selected.rows.map(({m,weight,earned,value:v,count})=><button key={m.key} className="rule-row" onClick={()=>target(m.key)}>
          <span><strong>{m.label}</strong><small>{title(m)} · {decimal(v)} / {num(m.goal!)} {m.unit}{m.method==='mean'?' ('+count+'/7)':''}</small></span>
          <b>{decimal(earned)} / {decimal(weight)} p</b><Spline size={17}/>
        </button>)}
      </div>:<p className="sub">Luo ensin alaryhmä ja anna sille oma tavoite. Alaryhmä näkyy myös päivän lomakkeessa.</p>}
    </div>
    {editor&&<Sheet title={editor==='groups'?titles[area]+' · Alaryhmät':editor==='info'?'Miten pisteet lasketaan?':selected?.a.label+' · Tavoite'} close={()=>setEditor(undefined)}>
      {editor==='groups'&&<Groups form={form} area={area} save={done}/>}
      {editor==='target'&&selected&&<TargetEditor a={selected.a} form={form} selected={key} save={done}/>}
      {editor==='info'&&<div className="prose">
        <p>Jokaisella alaryhmällä on 100 pistettä. Painot jaetaan suhteessa niiden summaan. Esimerkiksi painot 3 ja 1 antavat tavoitteille 75 ja 25 pistettä.</p>
        <p>Käyrä kertoo, mikä osuus pisteistä saadaan kullakin toteumalla. Tavoitteen ylittäminen ei tuota lisäpisteitä. Sama painotus tehdään vielä alaryhmien välillä.</p>
        <p>Jokaiselle päivälle lasketaan oma tulos. Viikkotavoitteissa käytetään valittua päivää ja kuutta aiempaa päivää. Osion 7 päivän keskiarvo lasketaan viimeisistä seitsemästä päivätuloksesta.</p>
        <p>Tyhjät havainnot eivät laske mittarin keskiarvoa. Kirjaamattomasta tavoitteesta ei saa pisteitä, ja sen paino säilyy. Jos yhdestäkään tavoitteesta ei ole kirjausta, päivän tulos jää tyhjäksi.</p>
        <p>Muutokset lasketaan myös aiemmille päiville nykyisillä tavoitteilla. Pisteet eivät muuta kuormitusta, voimavaroja tai viikkohaastetta.</p>
      </div>}
    </Sheet>}
  </section>
}
