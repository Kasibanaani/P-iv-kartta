import {useState} from 'react'
import {ArrowRight} from 'lucide-react'
import {dateLabel,format,num} from './model.ts'
import {type Comparison,initialComparison} from './insights.ts'

const preset:({name:string}&Omit<Comparison,'n'>)[]=[
  {name:'Stressi ja seuraava yö',x:'stress',y:'sleep',lag:1},
  {name:'Uni ja aamuvire',x:'sleep',y:'energy',lag:0},
  {name:'Treeni ja seuraava aamu',x:'exerciseLoad',y:'energy',lag:1},
  {name:'Työ ja stressi',x:'hours',y:'stress',lag:0}
]
export function Correlations({store,date,change}:{store:Data,date:string,change:(c:Comparison)=>void}){
  const selected=store.comparison??(store.tree.general?{x:'meter:power',y:'meter:load',lag:0,n:30}:initialComparison)
  const {x,y,pairs,options,r,xs,ys,slope,xMean,yMean}=compareReader(store)(date,selected)
  const c={...selected,x:x.key,y:y.key}
  const [picked,setPicked]=useState<number>()
  const point=picked==null?undefined:pairs[picked]
  const update=(patch:Partial<Comparison>)=>{
    const next={...c,...patch}
    if(next.x===next.y&&!next.lag)next.lag=1
    change(next);setPicked(undefined)
  }
  const opts=[...new Set(options.map(o=>o.section))].map(group=><optgroup label={group==='Muut renkaat'?'Päivän mittarit':group} key={group}>
    {options.filter(m=>m.section===group).map(m=><option key={m.key} value={m.key}>{m.label}</option>)}</optgroup>)
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys)
  const toX=(v:number)=>x0===x1?50:5+90*(v-x0)/(x1-x0)
  const toY=(v:number)=>y0===y1?50:95-90*(v-y0)/(y1-y0)
  const description=r==null?(pairs.length<10?'Tarvitaan vielä '+(10-pairs.length)+' havaintoparia.':'Ainakin yksi mittari pysyi samana.'):
    Math.abs(r)<.2?'Selvää lineaarista yhteyttä ei näy.':
    (r>0?'Suuret arvot osuvat usein samoihin pareihin.':'Kun ensimmäinen arvo on suurempi, toinen on usein pienempi.')
  const strength=r==null?'Ei vielä arviota':Math.abs(r)<.2?'Heikko yhteys':
    (Math.abs(r)<.4?'Lievä ':Math.abs(r)<.7?'Kohtalainen ':'Vahva ')+(r>=0?'positiivinen':'negatiivinen')+' yhteys'
  return <section className="card correlations">
    <div className="line"><h2>Mittarien yhteydet</h2><div className="period">{[30,60,90].map(n=><button key={n} aria-pressed={c.n===n} onClick={()=>update({n})}>{n} pv</button>)}</div></div>
    {!store.tree.general&&<div className="chips">{preset.filter(p=>[p.x,p.y].every(key=>options.some(o=>o.key===key))).map(p=><button key={p.name} aria-pressed={p.x===c.x&&p.y===c.y&&p.lag===c.lag} onClick={()=>update({x:p.x,y:p.y,lag:p.lag})}>{p.name}</button>)}</div>}
    <div className="compare-grid">
      <div>
        <div className="pair-select"><label>Ensimmäinen mittari<select aria-label="Ensimmäinen mittari" value={c.x} onChange={e=>update({x:e.target.value})}>{opts}</select></label>
          <ArrowRight size={17}/><label>Toinen mittari<select aria-label="Toinen mittari" value={c.y} onChange={e=>update({y:e.target.value})}>{opts}</select></label></div>
        <div className="period lag"><button disabled={c.x===c.y} aria-pressed={!c.lag} onClick={()=>update({lag:0})}>Sama päivä</button>
          <button aria-pressed={!!c.lag} onClick={()=>update({lag:1})}>Seuraava päivä</button></div>
        <div className="result"><strong>{r!=null?'r = '+num(+r.toFixed(2)):'–'}</strong><small>{pairs.length} havaintoparia</small></div>
        <h3>{strength}</h3>
        <p className="sub">{description} {c.lag?'Ensimmäinen lukema on toista edeltävältä päivältä.':'Molemmat lukemat ovat samalta päivältä.'}</p>
      </div>
      {pairs.length?<div className="scatter-wrap">
        <small>{y.label}</small>
        <div className="scatter" onPointerLeave={e=>{if(e.pointerType==='mouse')setPicked(undefined)}}>
          <span className="hi">{format(y1,y)}</span><span className="lo">{format(y0,y)}</span>
          {r!=null&&<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <line x1="5" x2="95" y1={toY(yMean+(x0-xMean)*slope)} y2={toY(yMean+(x1-xMean)*slope)} stroke="var(--peach)" strokeWidth="2" strokeDasharray="5 4" vectorEffect="non-scaling-stroke"/>
          </svg>}
          {pairs.map(({a,b,from},i)=><button key={from} style={{left:toX(a)+'%',top:toY(b)+'%'}} aria-label={dateLabel(from)+', '+format(a,x)+', '+format(b,y)} onClick={()=>setPicked(i)} onFocus={()=>setPicked(i)} onPointerEnter={()=>setPicked(i)}/>)}
          {point&&<div className={'tip '+(toX(point.a)>50?'flip':'')} style={{left:toX(point.a)+'%'}}>
            <b>{dateLabel(point.from)}{c.lag===1&&' → '+dateLabel(point.to)}</b>
            <div>{format(point.a,x)} · {format(point.b,y)}</div>
          </div>}
        </div>
        <div className="line"><small>{format(x0,x)}</small><small>{x.label}</small><small>{format(x1,x)}</small></div>
      </div>:<div className="empty-chart">Ei yhteisiä havaintoja</div>}
    </div>
    <small>Yksi piste on yksi havaintopari. Pearsonin korrelaatio (−1…1) lasketaan vähintään 10 parista. Yhteys ei osoita syytä. Yhteiset lähtöarvot tai päällekkäiset jaksot voivat vahvistaa yhteyttä.{!store.tree.general&&' Uni kuuluu heräämispäivälle.'}</small>
  </section>
}

import {compareReader,signals} from './patterns.ts'
import type {Data} from './tree.ts'
export function Observations({store,date,change}:{store:Data,date:string,change:(c:Comparison)=>void}){
  const found=signals(store,date)
  return <section className="card observations">
    <h2>Toistuvat yhteydet</h2>
    <p className="sub">Tarkastelen kuutta mittariparia ja omaa vertailuasi 60 päivän ajalta. Nostan esiin yhteyden, kun sen suunta toistuu molemmilla 30 päivän jaksoilla, kummassakin on vähintään 10 paria ja koko jakson korrelaation itseisarvo on vähintään 0,35.</p>
    {!found.length?<p>Näillä kirjauksilla ei vielä näy näin toistuvaa yhteyttä.</p>:
    found.map(({x,y,c,r,count})=><button key={x.key+y.key} className="listrow" onClick={()=>{
      change(c);document.querySelector('.correlations')?.scrollIntoView({block:'start'})
    }}><span>{x.label} ja {y.label.toLocaleLowerCase('fi')}<small>{count} paria · {c.lag?'seuraava päivä':'sama päivä'}</small></span><b>r = {num(+r.toFixed(2))}</b><ArrowRight size={17}/></button>)}
    <small>Yhteys on havainto, ja se voi syntyä sattumalta. Se ei osoita syytä.</small>
  </section>
}
