import {useState} from 'react'
import {RingStrip} from './ring-ui.tsx'
import {Report,details} from './tracking.tsx'
import {ringRows,isOriginal} from './rings.ts'
import {type Slot,makeReader,headline,descriptor} from './meters.ts'
import {SymbolIcon} from './history.tsx'
import {Sparkles,ClipboardList,ChartSpline,ArrowUpRight,Check,ChevronRight,Flag,Sunrise,Trophy} from 'lucide-react'
import {type Area,clamp,dateLabel} from './model.ts'
import {colors,Sheet} from './ui.tsx'
import {mint,peach} from './chart.tsx'
import {answerNames,type Data,type Node,type Place,placed,rootOf,buttonLike,markKey,evaluate,week,amountText,round} from './tree.ts'

export function Logo(){
  return <svg viewBox="0 0 46 42" width="44" height="41" fill="none" aria-hidden="true">
    <path d="M5 22a18 18 0 0 1 36 0c-6 2-12 1-17-1-8-3-13-3-19 1" fill="#ff9966"/>
    <path d="M2 28Q10 21 22 26T44 26 M6 35Q12 30 22 34T40 34" stroke="currentColor" strokeWidth="4.3" strokeLinecap="round"/>
  </svg>
}

export function Hero({store,date,explain,challenge,open,guide}:{guide:()=>void,store:Data,date:string,explain:(slot?:Slot)=>void,challenge:()=>void,open:(a:Area)=>void}){
  const read=makeReader(store)
  const [title,subtitle]=headline(store,date,read)
  const [shown,pick]=useState<string>()
  const rows=ringRows(store.tree)
  const card=store.tree.tracking?.find(c=>c.id===shown)
  const tap=(id:string)=>isOriginal(id)?id==='third'&&descriptor(store,id).method==='default'&&!store.tree.general?open('sleep'):explain(id):pick(id)
  return <div className={'daily-hero'+(rows.length>1?' multi-row':'')}>
    <section className="hero">
    <div className="hero-art"/><div className="hero-shade"/>
    <div className="hero-body">
      <div className="eyebrow"><Sunrise size={21} strokeWidth={1.8}/>Päivän tilanne</div>
      <h1>{title}</h1>
      <p>{subtitle}</p>
      {rows[0]&&<RingStrip store={store} date={date} read={read} ids={rows[0]} open={tap}/>}
    </div>
    <button className="guide-launch" onClick={guide}><Sparkles size={16}/>Opas</button>
    {store.prefs.story&&<button className="hero-link" onClick={challenge}><Flag size={16}/> Viikkohaaste <ArrowUpRight size={16}/></button>}
    </section>
    {rows.length>1&&<div className="ring-extension">{rows.slice(1).map(row=><RingStrip key={row[0]} store={store} date={date} read={read} ids={row} open={tap}/>)}</div>}
    {card&&<Sheet title={details(store,card).label} close={()=>pick(undefined)}><Report s={store} date={date} card={card}/></Sheet>}
  </div>
}

export function Goals({store,date,browse,log,quick}:{store:Data,date:string,log:(n?:Node,mode?:Place)=>void,quick?:()=>void,browse:(id?:string)=>void}){
  const {days}=store,read=makeReader(store)
  const plans=store.tree.nodes.filter(n=>n.plan&&!n.source&&!n.archived&&days[date]?.actions?.[n.id]==='plan').length
  const list=placed(store.tree,'home').map(n=>{
    const area=rootOf(store.tree,n)
    const result=evaluate(store,n,date,read.sample)
    const resting=n.field?.key==='min'&&n.method==='today'&&days[date]?.sport?.type==='Lepopäivä'
    const text=n.kind==='choice'&&!n.goal?answerNames(n,days[date])||'–':resting?'Lepopäivä':n.kind==='group'&&!n.goal&&result.score!=null?round(result.score)+' / 100':
      buttonLike(n)&&!n.goal&&!n.calc?(days[date]?.skipped?.[markKey(n)]?'Ei':days[date]?.actions?.[markKey(n)]?(days[date]?.actions?.[markKey(n)]==='done'?'Tehty':'Aion'):'–'):
      amountText(n,result.value)+(n.goal?' / '+amountText(n,n.goal):'')
    return {n,area,met:result.full,ratio:result.ratio,text}
  })
  return <section className="card goals">
    <div className="line"><h2>Päivän tavoitteet {!!list.length&&<span className="counter">{list.filter(r=>r.met).length}/{list.length}</span>}</h2>
      <button className="plain" aria-label="Tavoitteiden kehitys" onClick={()=>browse()}><ArrowUpRight size={20}/></button></div>
    <div className="goal-rows">
      {!list.length&&<button className="secondary" onClick={()=>browse()}>{store.tree.nodes.length?'Valitse seurattavat kortit':'Lisää ensimmäinen kortti'}</button>}
      {list.map(({n,area,met,ratio,text})=>{
        const color=colors[area]
        return <div key={n.id} className="home-goal"><button className="goal-row" onClick={()=>log(n)}>
          <span className="badge" style={{color}}><SymbolIcon t={store.tree} n={n} size={19}/></span>
          <span className="goal-body">
            <span className="line"><strong>{n.label}</strong>
              <span>{text}</span>
            </span>
            <span className="bar"><span style={{width:ratio*100+'%',background:color}}/></span>
          </span>
          {met&&<span className="done" style={{background:color}}><Check size={13} strokeWidth={3}/></span>}
        </button><button className="plain chart-link" aria-label={'Kehitys · '+n.label} onClick={()=>browse(n.id)}><ChartSpline size={17}/></button></div>
      })}
    </div>
    {quick&&<div className="home-log"><button className="daily-open" onClick={()=>log(undefined,'am')}><Sunrise size={18}/>Aamu</button>
      <button className="daily-open" onClick={quick}><ClipboardList size={17}/>Päivä{plans>0&&<small>{plans} auki</small>}<ChevronRight size={16}/></button></div>}
  </section>
}

const story=[
  ['Lähtö rannasta','Rantakatu on vielä hiljainen. Ensimmäinen päivän tavoite vie sinut lähtöviivalta liikkeelle.'],
  ['Kauppatori','Ensimmäiset kauppiaat nostavat telttoja. Hörppäät vettä ja katsot, kuinka valo osuu sataman ikkunoihin.'],
  ['Puiston halki','Asfaltti vaihtuu hiekkatieksi. Puiston penkillä on tilaa hengähtää hetki.'],
  ['Viimeinen mutka','Meren tuoksu voimistuu. Laiturin pää näkyy jo puiden välistä.'],
  ['Perillä laiturilla','Viikon tavoite täyttyi! Istahdat laiturille ja annat jalkojen keinua veden yllä.']
]
export function Challenge({store,date,browse,log,select}:{browse:(id?:string)=>void,store:Data,date:string,log:(n?:Node)=>void,select:(d:string)=>void}){
  const {results,mine,other,goal}=week(store,date)
  const {companion,pace}=store.prefs
  const diff=mine-other
  const stage=goal===0||!mine?0:Math.min(4,Math.ceil(mine/goal*3)+(mine>=goal?1:0))
  const next=placed(store.tree,'home').find(n=>!evaluate(store,n,date).full)
  return <>
    <div className="page-title"><h1>Viikkohaaste</h1></div>
    <section className="hero challenge">
      <div className="hero-art"/><div className="hero-shade"/>
      <div className="hero-body">
        <div className="eyebrow"><Flag size={18}/>{dateLabel(results[0].key)} – {dateLabel(results.at(-1)!.key)}</div>
        <h1>{story[stage][0]}</h1>
        <p>{story[stage][1]}</p>
      </div>
    </section>
    <div className="columns">
      <section className="card race">
        <div className="line"><h2>{diff===0?'Samassa tahdissa':Math.abs(diff)+(Math.abs(diff)===1?' piste':' pistettä')+(diff>0?' edellä':' jäljessä')}</h2><Trophy color={peach} size={21}/></div>
        <p className="sub">Saat yhden pisteen jokaisesta täyttyneestä päivätavoitteesta. {companion} kerää {pace} {pace===1?'pisteen':'pistettä'} päivässä. Haaste alkaa maanantaisin alusta.</p>
        {[{who:'Sinä',total:mine,color:mint},{who:companion,total:other,color:peach}].map(({who,total,color},i)=><div className="studyrow" key={i}>
          <div className="line"><strong>{who}</strong><b>{total} / {goal}</b></div>
          <div className="bar"><span style={{background:color,width:clamp(total/(goal||1))*100+'%'}}/></div></div>)}
        <div className="weekboxes">{results.map(({points,current,key})=>
          <button key={key} disabled={!current} aria-pressed={key===date} onClick={()=>select(key)}>
            {dateLabel(key,{weekday:'short'})}<b>{current?points:'–'}</b>
          </button>)}</div>
        {next&&<button className="textbtn" onClick={()=>log(next)}>Seuraava tavoite · {next.label} <ChevronRight size={17}/></button>}
      </section>
      <Goals store={store} date={date} browse={browse} log={log}/>
    </div>
  </>
}
