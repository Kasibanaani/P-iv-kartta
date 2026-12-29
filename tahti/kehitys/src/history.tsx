import {makeReader} from './meters.ts'
import {WindowCurve} from './window-curve.tsx'
import {symbolByName} from './symbols.tsx'
import {useState} from 'react'
import {Bike,Footprints,Dumbbell,Sunrise,Target,Leaf,Utensils,GlassWater,CloudMoon,FolderOpen,HandHeart} from 'lucide-react'
import {type Data,type Node,type Tree,historyValues,amountText,scoreEnabled,periodName,rootOf,path,round,goalValue,rawValue,share,evaluate,buttonLike,dailyRules} from './tree.ts'
import {type Area,avg,range,num} from './model.ts'
import {colors,icons} from './ui.tsx'
import {Chart,Period} from './chart.tsx'
import {templates} from './curve.ts'
import {review} from './patterns.ts'

export function SymbolIcon({n,t,size=21}:{n:Node,t:Tree,size?:number}){
  const label=n.label.toLocaleLowerCase('fi')
  const Icon=symbolByName(n.icon)??(n.id==='gym'||/sali|painonnosto/.test(label)?Dumbbell:n.id==='walk'||/kävel|askele/.test(label)?Footprints:
    /pyörä/.test(label)?Bike:n.id==='relax'||/hetki|aikaa itselle/.test(label)?Leaf:/proteiini|ateri/.test(label)?Utensils:
    /vesi|juonti/.test(label)?GlassWater:/yöuni|nukkumaan/.test(label)?CloudMoon:/aamuvire/.test(label)?Sunrise:/läheis|perhe/.test(label)?HandHeart:
    n.kind==='group'&&((n.parent&&n.id!=='meal')||n.id.startsWith('own-'))?FolderOpen:symbolByName(t.nodes.find(r=>!r.parent&&r.id===n.parent)?.icon)??icons[n.parent?rootOf(t,n):n.id as Area]??Target)
  return <Icon size={size}/>
}
export function MiniCurve({n}:{n:Node}){
  const points=n.curve??templates[0].points
  const p=points.map((y,i)=>(i?'L':'M')+i+' '+(100-y)).join(' ')
  return <svg className="mini-curve" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <path d="M1 0 V99 H100" stroke="currentColor" vectorEffect="non-scaling-stroke" opacity=".3" fill="none"/>
    <path d={p+' V100 H0 Z'} fill="currentColor" opacity=".12"/>
    <path d={p} stroke="currentColor" vectorEffect="non-scaling-stroke" strokeWidth="1.8" fill="none"/>
  </svg>
}
export function valueName(n:Node,value?:number){
  return n.kind==='group'&&!n.calc?round(value)+' p':amountText(n,value)
}
export function HistoryView({store:s,date,n,setup,log,inline}:{inline?:boolean,store:Data,date:string,n:Node,setup?:()=>void,log?:()=>void}){
  const [length,setLength]=useState(30)
  const scored=scoreEnabled(s.tree,n)
  const [scoresOnly,setScores]=useState(scored)
  const color=colors[rootOf(s.tree,n)]
  const dates=range(date,length)
  const score=scoresOnly&&scored
  const reader=makeReader(s)
  const values=score?historyValues(s,n,date,length,reader):dates.map(k=>n.calc?reader.sample('value:'+n.id,k):rawValue(n,s.days[k]))
  const valid=values.filter((v):v is number=>v!=null)
  const mean=avg(valid),r=evaluate(s,n,date,reader.sample)
  const {n:rule,tree}=dailyRules(s,n,date)
  const button=buttonLike(n)&&!n.calc
  const label=score?'Pisteet':button?'Tehty':n.label
  const text=(x?:number)=>x==null?'–':score?round(x)+' p':button?x?'Tehty':'Ei tehty':amountText(n,n.field?.key==='sleep'?Math.round(x):+x.toFixed(2))
  const attention=s.snooze?.[n.id]&&s.snooze[n.id]>=date?undefined:review(s,n,date)
  return <div className="history-card" style={{'--accent':color} as React.CSSProperties}>
    {!inline&&<p className="sub">{path(s.tree,n)}</p>}
    <div className="history-controls line">
      {scored?<div className="chips"><button aria-pressed={score} onClick={()=>setScores(true)}>Pisteet</button>
        <button aria-pressed={!score} onClick={()=>setScores(false)}>{button?'Kuittaukset':'Määrät'}</button></div>:<h3>Kirjaukset</h3>}
      <Period n={length} change={setLength}/>
    </div>
    <div className="history-totals">
      <div><small>Valittu päivä</small><b>{text(values.at(-1))}</b></div>
      <div><small>{button&&!score?'Tehty':'Keskiarvo'}</small><b>{button&&!score?valid.filter(x=>x>0).length+' pv':text(mean)}</b></div>
      <div><small>Havaintoja</small><b>{valid.length} / {length}</b></div>
    </div>
    <Chart key={n.id+label+length} dates={dates} bars={!score&&(button||n.kind==='amount')} limit={score?100:button?1:undefined}
      lines={[{label,color,values,format:text}]} labelY={button&&!score?v=>v===1?'1':v===0?'0':'' : n.field?.key==='sleep'&&!score?v=>num(v/60)+' h':undefined}/>
    {scored&&<div className="scoring-tip"><MiniCurve n={rule}/><div>
      <strong>{rule.kind==='group'&&!rule.goal?rule.calc?'Laskettu arvo':'Alatavoitteiden tulos':periodName(rule)} · {valueName(rule,r.value)} / {rule.kind==='group'&&!rule.goal?'100 p':amountText(rule,rule.goal)}</strong>
      <p className="sub">{round(r.score)} / 100 p{n.parent&&share(tree,rule)>0?' · paino '+round(share(tree,rule))+' %':''}</p>
    </div></div>}
    {rule.method==='blend'&&rule.goal&&<WindowCurve date={date} mix={rule.mix} read={k=>rule.calc?reader.sample('value:'+rule.id,k):goalValue(rule,s.days[k])} format={v=>amountText(n,v)}/>}
    {attention&&<p className="sub review-text">Tavoite jäi saavuttamatta kolmella edellisellä jaksolla. Kokeilisitko pienempää tavoitetta vai eri toteutustapaa?</p>}
    <div className="actions">{log&&<button className="secondary" onClick={log}>Kirjaa</button>}{setup&&<button className="primary full" onClick={setup}>Muokkaa tavoitetta</button>}</div>
  </div>
}
