import {ringMetric} from './ring-ui.tsx'
import {ringIds,isOriginal} from './rings.ts'
import {type Reader,type Slot,meterKeys,slots,makeReader,descriptor,wellnessRoles} from './meters.ts'
import {MeterReport} from './meter-report.tsx'
import {SymbolIcon} from './history.tsx'
import {isBlank,type Data,type Tree,treeNode,children,rootOf,historyValues,round,scoreEnabled,amountText} from './tree.ts'
import {morning,summary} from './insights.ts'
import {useState,useMemo} from 'react'
import {ChevronLeft,ChevronRight,Dumbbell,Info,PencilLine,Plus} from 'lucide-react'
import {clamp,type Area,type Store,type Diary,areas,avg,dateLabel,duration,fields,format,num,offset,range,rest,scores,sleepComparison,titles,totalWeight} from './model.ts'
import {Badge,colors} from './ui.tsx'
import {Chart,Period,Spark,mint,peach,sky} from './chart.tsx'

export type Source={store:Store,date:string}
type Edit=(area:Area,key?:string)=>void
export function Trends({store,date,reader:read,explain,title}:{reader:Reader,title?:string,explain:()=>void,store:Data,date:string}){
  const [n,setN]=useState(7)
  const [page,show]=useState(0)
  const ids=ringIds(store.tree)
  const pages=Math.ceil(ids.length/3)
  const current=Math.min(page,Math.max(0,pages-1))
  const dates=range(date,n)
  const series=useMemo(()=>{
    const previous=range(offset(date,-n),n)
    return ringIds(store.tree).slice(3*current,3*current+3).map((key,i)=>{
      const m=ringMetric(store,key,read,3*current+i)
      const data=dates.map(m.get),before=previous.map(m.get)
      const count=summary(data,before,m.minutes)
      const meanOf=(items:(number|undefined)[])=>avg(items.filter((v):v is number=>v!=null))
      const mean=meanOf(data),old=meanOf(before)
      if(!m.points&&!m.minutes){
        count.value=m.format(mean)
        if(count.delta&&mean!=null&&old!=null)count.delta=(mean>old?'+':'')+num(mean-old)
      }
      return {key,m,data,summary:{key,label:m.label,color:m.color,...count}}
    })
  },[store,date,current,n,read])
  if(!series.length)return <section className="card trends empty-trends"><h2>{title??"Päivän mittarit"}</h2>
    <p>Valitse kortin kynästä tai taulukon Näkyvyys-välilehdeltä arvo tai pisteet. Näet tässä valittujen mittarien keskiarvot ja kehityksen.</p></section>
  return <section className="card trends">
    <div className="line"><h2>{title??"Keskiarvot ja kehitys"}<button className="info" onClick={explain} aria-label="Miten pisteet lasketaan?"><Info size={16}/></button></h2>
      <Period n={n} change={setN}/></div>
    {pages>1&&<div className="line trend-pager">
      <button className="plain" aria-label="Edelliset mittarit" disabled={!current} onClick={()=>show(current-1)}><ChevronLeft size={17}/></button>
      <small aria-live="polite">Mittarit {3*current+1}–{3*current+series.length} / {ids.length}</small>
      <button className="plain" aria-label="Seuraavat mittarit" disabled={current===pages-1} onClick={()=>show(current+1)}><ChevronRight size={17}/></button>
    </div>}
    <Chart key={n+'-'+series.map(a=>a.key).join('|')} dates={dates} limit={100} averages={series.map(a=>a.summary)} lines={series.map(({key,m,data})=>({
      key,label:m.label,color:m.color,values:data.map(v=>v==null?undefined:100*clamp((v-m.low)/(m.high-m.low))),
      format:(_,i)=>m.format(data[i])
    }))}/>
    {series.some(a=>!a.m.points)&&<small>Käyrät näyttävät renkaan täyttöasteen prosentteina. Napauta päivää nähdäksesi lukemat.</small>}
  </section>
}

export function Categories({store,date,reader:read,open,browse}:{reader:Reader,store:Data,date:string,open:(a:Area)=>void,browse:(id:string)=>void}){
  const t=store.tree
  const dates=range(date,14)
  return <div className="areas">
    {children(t).map(n=>{
      const a=n.id as Area,color=colors[rootOf(t,n)]
      const classic=areas.includes(a)&&n.label===titles[a]&&!t.general&&(!n.independent||children(t,n.id).some(c=>c.field?.area===a))
      const entry=classic?store.days[date]?.[a]:undefined
      const field=classic?fields[a][0]:undefined
      const series=field?dates.map(k=>store.days[k]?.[a]?.values[field.key]):historyValues(store,n,date,14,read)
      const value=series.at(-1)
      const text=isBlank(n)?'Tyhjä kortti':field?(a==='sport'&&entry?.type===rest?rest:format(value,field)):scoreEnabled(t,n)?round(value)+' p':
        n.field?amountText(n,value):value?'Tehty':store.days[date]?.actions?.[n.id]==='plan'?'Aion':children(t,n.id).length+' korttia'
      return <button key={n.id} className="area card" style={{'--accent':color} as React.CSSProperties} onClick={()=>classic?open(a):browse(n.id)}>
        <span className="line"><span className="badge" style={{color}}><SymbolIcon t={t} n={n} size={20}/></span><ChevronRight size={16}/></span>
        <span>{classic&&a==='mind'?'Mieli':n.label}</span>
        <strong>{text}</strong>
        <Spark values={series} color={color}/>
      </button>
    })}
  </div>
}

export function ScoreDetails({store,date,edit,slot}:{store:Data,date:string,edit:Edit,slot?:Slot}){
  if(!slot&&!store.sampleSections&&!ringIds(store.tree).some(isOriginal)){
    const read=makeReader(store)
    return <div className="prose"><h3>Päivän mittarit</h3>
      <p>Valitse kortin arvo tai pisteet Seurattavat-taulukon Näkyvyys-välilehdeltä tai kortin kynästä. Arvo on päivän kirjaus tai laskun tulos. Pisteet huomioivat oman tavoitejakson ja pistekäyrän.</p>
      {ringIds(store.tree).map((id,i)=>{
        const m=ringMetric(store,id,read,i)
        const c=store.tree.tracking?.find(c=>c.id===id)
        return <p key={id}><b>{m.label}</b> · {c&&read.option(c.source)?.label} · {m.format(m.get(date))}<br/>Renkaan asteikko {num(m.low)}–{num(m.high)} {m.unit}</p>
      })}
      <p>Keskiarvoon lasketaan jakson saatavilla olevat lukemat. Muutosta verrataan edelliseen yhtä pitkään jaksoon. Paina etusivun rengasta nähdäksesi oman käyrän.</p></div>
  }
  const custom=meterKeys(store).filter(k=>descriptor(store,k).method!=='default')
  if(slot&&custom.includes(slot))return <div className="prose"><MeterReport store={store} date={date} slot={slot} graph/></div>
  if(!custom.length&&!store.tree.general&&!store.tree.meters)return <Defaults store={store} date={date} edit={edit}/>
  return <div className="prose">
    {custom.map(k=><MeterReport key={k} store={store} date={date} slot={k}/>)}
    <p>Keskiarvo perustuu valitun jakson saatavilla oleviin lukemiin. Vertailujakso on sitä edeltävä yhtä pitkä jakso. Historiassa käytetään nykyistä laskutapaa.</p>
    {slots.some(k=>!custom.includes(k))&&<><h3>Oletuslaskut</h3>
      {slots.filter(k=>!custom.includes(k)).map(k=><p key={k}>{descriptor(store,k).label} · {k==='power'?'Aamun palautuminen 60 %, kolmen edellisen päivän palautuminen 25 % ja käänteinen oletuskuormitus 15 %.':k==='load'?'Treenikuorma 50 %, työn kuormitus 20 % ja stressi 30 %.':'Kirjattu yöuni. Täysi rengas vastaa unta '+duration(store.prefs.goals.sleep)+'.'}</p>)}
      <details><summary>Oletuslaskujen erittely</summary><Defaults store={store} date={date} edit={edit}/></details></>}
  </div>
}
function Defaults({store,date,edit}:{edit:Edit}&Source) {
  const d=store.days[date]??{},s=scores(d,store.prefs)
  const power=morning(store,date)
  const missing=[
    s.recovery==null?'sleep':null,s.physical==null?'sport':null,s.strain==null?'work':null,s.stress==null?'mind':null
  ].filter(Boolean) as Area[]
  const mark=(n?:number)=>n==null?'–':num(Math.round(n*10)/10)
  return <div className="prose">
    <p>Nämä ovat suuntaa antavia arvioita omista kirjauksistasi. Pisteytys on kokeellinen, eikä se mittaa terveydentilaa tai treenikelpoisuutta.</p>
    <h3 style={{color:mint}}>Voimavarat · {power.value??'–'} / 100</h3>
    <p>Aamun arvio yhdistää tämän päivän palautumisen ja kolmen edellisen päivän keskiarvot. Suuri aiempi kuormitus vähentää arviota.</p>
    <div className="eq">
      <div className="line">Aamun palautuminen (60 %)<b>{power.today??'–'}</b></div>
      <div className="line">Aiempi palautuminen (25 %)<b>{mark(power.previous)}</b></div>
      <div className="line">100 − aiempi kuormitus (15 %)<b>{mark(power.load==null?undefined:100-power.load)}</b></div>
    </div>
    <p>Mukana on {power.nRest}/3 aiempaa palautumisarviota ja {power.nLoad}/3 kuormitusarviota. Aamun tiedot tarvitaan aina. Jos jokin keskiarvo puuttuu, muut painot skaalataan sataan prosenttiin.</p>
    <p>Alle 60 pistettä puoltaa kevyttä päivää ja 60–74 joustoa suunnitelmaan. Vähintään 75 pisteellä voit edetä oman olon mukaan. Päivän kuormitus vähintään 70 nostaa levon suositukseksi.</p>
    <h3>Keskiarvot ja kehitys</h3>
    <p>Valittu jakso päättyy valittuun päivään. Muutos vertaa pyöristettyä keskiarvoa edeltävään yhtä pitkään jaksoon. Muutos näkyy, kun molemmilta jaksoilta on kirjauksia vähintään puolelta päivistä.</p>
    <h3 style={{color:mint}}>Palautuminen · {s.recovery??'–'} / 100</h3>
    <p>Unen kestosta saa enintään 50 pistettä suhteessa omaan tavoitteeseen ({duration(store.prefs.goals.sleep)}). Unen laatu ja aamuvire tuovat kumpikin 0–25 pistettä asteikolla 1–5.</p>
    <div className="eq">
      <div className="line">Unen kesto<b>{mark(s.sleepRatio!=null?s.sleepRatio*50:undefined)} / 50</b></div>
      <div className="line">Unen laatu<b>{mark(s.quality?(s.quality-1)*6.25:undefined)} / 25</b></div>
      <div className="line">Aamuvire<b>{mark(s.energy?(s.energy-1)*6.25:undefined)} / 25</b></div>
    </div>
    <h3 style={{color:peach}}>Kuormitus · {s.load??'–'} / 100</h3>
    <p>Treenin kesto minuutteina kerrotaan rasittavuudella (RPE 1–10). Tulos jaetaan 12:lla ja rajataan 50 pisteeseen. Lepopäivä tuo 0 pistettä. Työn kuormitus kerrotaan kahdella ja stressi kolmella.</p>
    <div className="eq">
      <div className="line">Liikunta<b>{mark(s.physical!=null?Math.min(50,s.physical/12):undefined)} / 50</b></div>
      <div className="line">Työ<b>{mark(s.strain!=null?s.strain*2:undefined)} / 20</b></div>
      <div className="line">Stressi<b>{mark(s.stress!=null?s.stress*3:undefined)} / 30</b></div>
    </div>
    <p>Pisteet pyöristetään kokonaisluvuksi vasta summan laskemisen jälkeen. Puuttuva tieto jättää tuloksen avoimeksi.</p>
    {missing.map(a=><button key={a} className="listrow" onClick={()=>edit(a)}><Badge area={a}/>Täydennä · {titles[a]} <ChevronRight className="push" size={18}/></button>)}
  </div>
}

export function SleepStudy({days,date}:{days:Diary,date:string}){
  const [n,setN]=useState(30)
  const {hard,light}=sleepComparison(days,date,n)
  const a=avg(hard),b=avg(light),enough=hard.length>=3&&light.length>=3
  const difference=Math.round((a??0)-(b??0))
  return <section className="card study">
    <div className="line"><h2>Uni treenin jälkeen</h2><Period n={n} change={setN}/></div>
    <p className="sub">Keskimääräinen yöuni edellisen päivän rasituksen mukaan</p>
    {[{label:'Raskas treeni',data:hard,color:peach},{label:'Kevyempi päivä tai lepo',data:light,color:sky}].map(({label,data,color})=>{
      const mins=avg(data)
      return <div className="studyrow" key={label}>
        <div className="line"><span>{label} <small>({data.length} {data.length===1?'yö':'yötä'})</small></span><b>{mins!=null?duration(Math.round(mins)):'–'}</b></div>
        <div className="bar"><span style={{width:100*(mins??0)/Math.max(540,a??0,b??0)+'%',background:color}}/></div>
      </div>
    })}
    <p>{!enough?'Vertailu tarkentuu, kun kummassakin ryhmässä on vähintään kolme yötä.':difference===0?'Ryhmien keskimääräinen unen kesto oli sama minuutin tarkkuudella.':
      'Raskaan treenin jälkeen nukuit keskimäärin '+Math.abs(difference)+' min '+(difference>0?'pidempään':'vähemmän')+'.'}</p>
    <small>Raskas treeni tarkoittaa rasittavuutta 7–10. Mukana ovat vain peräkkäiset liikunta- ja unikirjaukset. Vertailu ei osoita syy-yhteyttä.</small>
  </section>
}

export function Strength({store,date,edit}:{store:Data,date:string,edit:Edit}) {
  const {days}=store
  const sessions=Object.keys(days).filter(k=>k<=date&&days[k].sport?.exercises?.length).sort().reverse()
  const records=sessions.flatMap(key=>days[key].sport!.exercises!.map(e=>({...e,key})))
  const names=[...new Set(records.map(e=>e.name))]
  const [chosen,setChosen]=useState('')
  const move=names.includes(chosen)?chosen:names[0]
  const items=records.filter(e=>e.name===move)
  const latest=items[0],previous=items.find(r=>r.key!==latest.key)
  const read=makeReader(store)
  const load=read('load',date).gauge,recovery=read('power',date).gauge
  const tired=wellnessRoles(store)&&((recovery!=null&&recovery<60)||(load!=null&&load>=70))
  const repeated=previous&&latest.kg===previous.kg&&latest.reps>=previous.reps&&latest.sets>=previous.sets&&previous.rir>=2&&latest.rir>=2
  const advice=tired?'Kuormitus tai aamuvire puoltaa kevyempää päivää. Arvioi olo lämmittelyssä ja jätä tarvittaessa sarja väliin.':
    latest?.rir<=1?'Viimeinen sarja oli lähellä maksimia. Kokeile samaa painoa ja jätä pari toistoa varastoon.':
    repeated?'Kaksi treeniä samalla painolla ja vähintään kaksi toistoa varastossa. Jos tekniikka pysyy hyvänä, kokeile pientä painonlisäystä tai yhtä lisätoistoa.':
    'Pidä paino ennallaan. Jos olo ja tekniikka ovat hyvät, kokeile yhtä lisätoistoa ensimmäiseen sarjaan.'
  return <section className="card strength">
    <div className="line"><h2>Salitreeni</h2><button className="textbtn" onClick={()=>edit('sport')}><Dumbbell size={17}/> {days[date]?.sport?'Muokkaa':'Kirjaa'}</button></div>
    {!latest?<p className="sub">Lisää salitreeniin liike, sarjat, toistot ja paino. Saat ehdotuksen seuraavaan harjoitukseen.</p>:<>
      <select aria-label="Tarkasteltava liike" value={move} onChange={e=>setChosen(e.target.value)}>{names.map(n=><option key={n}>{n}</option>)}</select>
      <div className="last-sessions">{[latest,previous].filter(Boolean).map(r=><div key={r!.key} className="line">
        <small>{dateLabel(r!.key)}</small><b>{r!.sets} × {r!.reps} × {num(r!.kg)} kg</b><span>RIR {r!.rir}</span></div>)}</div>
      <p className="sub">Viime treenin kokonaisvolyymi · {num(totalWeight(days[latest.key].sport!.exercises!))} kg</p>
      <div className="advice"><strong>Seuraava harjoitus</strong><p>{advice}</p></div>
    </>}
  </section>
}
export function AreaDetail({store,date,area,edit}:{area:Area,edit:Edit,store:Data,date:string}){
  const {days}=store
  const [n,setN]=useState(7)
  const [measure,setMeasure]=useState(0)
  const dates=range(date,n)
  const f=fields[area][measure]
  const values=dates.map(k=>days[k]?.[area]?.values[f.key])
  const entries=values.filter((v):v is number=>v!=null)
  const mean=avg(entries),value=values.at(-1),isSleep=f.key==='sleep'
  const history=dates.filter(k=>days[k]?.[area]).reverse()
  const total=(key:string)=>dates.reduce((s,k)=>s+(days[k]?.[area]?.values[key]??0),0)
  return <div className="detail" style={{'--accent':colors[area]} as React.CSSProperties}>
    <div className="chips">{fields[area].map((field,i)=><button key={field.key} aria-pressed={i===measure} onClick={()=>setMeasure(i)}>{field.label}</button>)}</div>
    <div className="line detail-value"><b>{format(value,f)}</b><Period n={n} change={setN}/></div>
    <div className="sub">Keskiarvo · {format(mean==null?undefined:isSleep?Math.round(mean):mean,f)} ({entries.length}/{n} pv)</div>
    <Chart key={f.key+n} dates={dates} lines={[{label:f.label,values,color:colors[area],format:v=>format(v,f)}]}
      limit={f.slider?f.max:isSleep?Math.max(600,...entries):undefined} labelY={isSleep?v=>num(Math.round(v/6)/10)+' h':undefined}/>
    {area==='money'&&history.length>0&&<div className="eq">
      <div className="line">Tulot yhteensä <b>{num(total('income'))} €</b></div>
      <div className="line">Menot yhteensä <b>{num(total('spent'))} €</b></div>
      <div className="line">Erotus <b>{num(total('income')-total('spent'))} €</b></div>
    </div>}
    <button className="primary full" onClick={()=>edit(area)}>{days[date]?.[area]?<><PencilLine size={17}/> Muokkaa</>:<><Plus size={18}/> Kirjaa</>} · {dateLabel(date)}</button>
    {area==='sport'&&<Strength store={store} date={date} edit={edit}/>}
    {area==='sleep'&&<SleepStudy days={days} date={date}/>}
    {!!history.length&&<h3>Kirjaukset</h3>}
    {history.map(key=><EntryRow key={key} date={key} area={area} days={days} edit={edit} showDate/>)}
  </div>
}
export function EntryRow({date,area,days,edit,tree,showDate=false}:{tree?:Tree,date:string,area:Area,days:Diary,edit:Edit,showDate?:boolean}) {
  const e=days[date][area]!
  const root=tree&&treeNode(tree,area)
  const summary=fields[area].filter(f=>e.values[f.key]!=null&&(e.type!==rest||f.key==='steps')).map(f=>{
    const label=tree?treeNode(tree,'field-'+f.key)?.label:f.label
    return (label??f.label)+' '+format(e.values[f.key],f)
  })
  return <button className="listrow entry" onClick={()=>edit(area,date)}>
    {tree&&root?<span className="badge" style={{color:colors[rootOf(tree,root)]}}><SymbolIcon t={tree} n={root} size={19}/></span>:<Badge area={area}/>}<div><h4>{showDate?dateLabel(date):titles[area]}{e.type?' · '+e.type:''}</h4>
    <small>{summary.join(' · ')}</small>
    {e.exercises?.map((x,i)=><small key={i}>{x.name} · {x.sets} × {x.reps} × {num(x.kg)} kg · RIR {x.rir}</small>)}
    {e.note&&<p>{e.note}</p>}</div><PencilLine className="push" size={17}/>
  </button>
}
