import type {Curve} from './curve.ts'
import {type Store, type Day, type Field, type Area, areas, fields, avg, offset, range, scores, format, duration, num} from './model.ts'

const defined=(n:number|undefined):n is number=>n!=null&&Number.isFinite(n)
export function morning(store:Store,date:string) {
  const {days,prefs}=store
  const today=scores(days[date]??{},prefs).recovery
  const recent=range(offset(date,-1),3).map(d=>scores(days[d]??{},prefs))
  const rest=recent.map(s=>s.recovery).filter(defined)
  const loads=recent.map(s=>s.load).filter(defined)
  const previous=avg(rest),load=avg(loads)
  // Use only known components. A missing day is neither a day of rest nor a bad night.
  const share=60+(previous!=null?25:0)+(load!=null?15:0)
  const value=today==null?undefined:Math.round((today*60+(previous??0)*25+(load==null?0:(100-load)*15))/share)
  return {value,today,previous,load,nRest:rest.length,nLoad:loads.length,share}
}
export function advice(store:Store,date:string,custom?:{value?:number,load?:number}) {
  const {value}=custom??morning(store,date)
  const {load}=custom??scores(store.days[date]??{},store.prefs)
  const gym=store.days[date]?.actions?.gym
  if(load!=null&&load>=70)return ['Aika hengähtää','Päivään on mahtunut paljon. Varaa hetki levolle.']
  if(value==null)return ['Miten voit tänään?','Kirjaa unen kesto, laatu ja aamuvire päivän lomakkeelle.']
  if(value<60)return ['Tänään kevyemmin',gym==='plan'?'Harkitse salin sijaan kävelyä tai lepoa.':'Varaa aikaa palautumiseen. Lyhyt ulkoilu voi riittää.']
  if(gym==='done')return ['Treeni tehty','Varaa aikaa palautumiseen ja rauhoita ilta.']
  if(value<75)return ['Omaa tahtia',gym==='plan'?'Aloita salilla kevyesti ja arvioi olo lämmittelyn jälkeen.':'Jätä päivään joustoa ja sovita liikkuminen oloosi.']
  return ['Hyvässä vireessä',gym==='plan'?'Salipäivä suunnitteilla. Tarkista vire vielä lämmittelyssä.':
    load!=null&&load>=55?'Jätä loppupäivään aikaa myös levolle.':'Jos olo tuntuu hyvältä, etene suunnitelmasi mukaan.']
}
export function summary(data:(number|undefined)[],previous:(number|undefined)[],sleep=false){
  const current=data.filter(defined), before=previous.filter(defined)
  const value=avg(current), old=avg(before)
  const min=Math.ceil(data.length/2)
  const change=current.length>=min&&before.length>=min&&value!=null&&old!=null?Math.round(value)-Math.round(old):undefined
  return {count:current.length,past:before.length,value:value==null?'–':sleep?duration(Math.round(value)):num(Math.round(value)),
    delta:change==null?'':(change>0?'+':change<0?'−':'')+Math.abs(change)+(sleep?' min':'')}
}

export type Rule={mix?:number[],period?:number,goal?:number,weight?:number,method?:'sum'|'mean'|'today'|'blend',curve?:Curve,curveX?:number[]}
export type Link=Rule&{key:string}
export type Question=Field&Rule&{amount:number,hidden?:boolean}
export type Action={id:string,label:string,plan:boolean,hidden?:boolean,questions?:Question[],area?:Area,weight?:number,links?:Link[]}
export const muscleRows:Question[]=['Rinta','Selkä','Jalat','Olkapäät','Hauis','Ojentaja'].map((label,i)=>({
  key:'gym'+i,label,amount:3,unit:'sarjaa',max:1000
}))
const mealRows:Question[]=['Proteiinia sisältäneet ateriat','Kasvisannokset','Hedelmä- ja marja-annokset'].map((label,i)=>({
  key:'meal'+i,label,amount:1,unit:i?'annosta':'kpl',max:1000
}))
export type FormSettings={actions:Action[],custom:Field[],selected:string[]}
export type Comparison={x:string,y:string,lag:0|1,n:number}
export const initialForm:FormSettings={
  actions:[{id:'gym',area:'sport',label:'Salitreeni',plan:true,questions:muscleRows},{id:'walk',area:'sport',label:'Kävely',plan:true},
    {id:'meal',area:'food',label:'Ravinto',plan:false,questions:mealRows},{id:'relax',area:'mind',label:'Oma hetki',plan:false}],
  custom:[],selected:['sleep','quality','energy','stress','strain','protein','water']
}
export const initialComparison:Comparison={x:'stress',y:'sleep',lag:1,n:30}
const sampleForm:FormSettings={...initialForm,actions:initialForm.actions.map(a=>{
  if(a.id==='gym')return {...a,weight:65,questions:muscleRows.map((q,i)=>({...q,goal:8,weight:[20,20,25,15,10,10][i]}))}
  if(a.id==='walk')return {...a,weight:35,links:[{key:'steps',goal:8000,method:'mean'}]}
  if(a.id==='meal')return {...a,questions:mealRows.map((q,i)=>({...q,goal:[21,21,14][i],weight:[40,40,20][i]}))}
  return a
})}
export const formFor=(store:Store)=>store.form??(store.sampleSections?sampleForm:initialForm)
export function actionValue(day:Day,action:Action){
  const last=day.actions?.[action.id]
  return last==='done'?undefined:last==='plan'||!action.plan?'done':'plan'
}
export function markAction(day:Day,a:Action):Day{
  const actions={...day.actions}
  const next=actionValue(day,a)
  if(next)actions[a.id]=next
  else delete actions[a.id]
  const result:Day={...day,actions}
  if(!Object.keys(actions).length)delete result.actions
  return result
}
export const limits:Record<string,[number,number]>={
  sleep:[840,5],steps:[30000,100],time:[300,5],pause:[240,5],focus:[600,5],contact:[20,1],
  protein:[250,1],water:[6,.1],carbs:[500,5],fat:[200,1],kcal:[4500,25],spent:[300,1],income:[500,5],hours:[16,.5]
}
export type Metric=Field&{area?:Area}
export function metrics(form:FormSettings):Metric[]{
  return [...areas.flatMap(a=>fields[a].map(f=>({...f,area:a}))),...form.custom]
}
export function readValue(day:Day|undefined,metric:Metric) {
  if(metric.key==='exerciseLoad')return day?.sport?.values.min===0?0:
    day?.sport?.values.min!=null&&day.sport.values.rpe!=null?day.sport.values.rpe*day.sport.values.min:undefined
  return metric.area?day?.[metric.area]?.values[metric.key]:day?.extra?.[metric.key]
}
export function setValue(day:Day,m:Metric,value?:number):Day {
  const result={...day}
  // A direct scalar edit supersedes an earlier weighted entry for this field.
  if(day.samples?.[m.key]?.some(row=>row.spread)){
    result.samples={...day.samples}
    delete result.samples[m.key]
    if(!Object.keys(result.samples).length)delete result.samples
  }
  const entry=m.area?day[m.area]:undefined
  const values={...(m.area?entry?.values:day.extra)}
  if(value!=null)values[m.key]=value
  else delete values[m.key]
  if(m.area) {
    if(!Object.keys(values).length&&!entry?.note&&!entry?.exercises?.length&&!entry?.type)delete result[m.area]
    else result[m.area]={...entry,values}
  } else if(Object.keys(values).length)result.extra=values
  else delete result.extra
  return result
}
export function quickSummary(day:Day,form:FormSettings) {
  return [
    ...form.actions.filter(a=>day.actions?.[a.id]).map(a=>a.label+' · '+(day.actions![a.id]==='plan'?'Aion':'Tehty')),
    ...[...form.custom,...submetrics(form)].filter(f=>day.extra?.[f.key]!=null).map(f=>f.label+' '+format(day.extra![f.key],f))
  ]
}
export function submetrics(form:FormSettings):Metric[]{
  return form.actions.flatMap(a=>(a.questions??[]).map(q=>({...q,label:a.label+' · '+q.label})))
}
export function questionStats(store:Store,date:string,m:Metric,n:number){
  const values=range(date,n).map(k=>readValue(store.days[k],m))
  const valid=values.filter(defined)
  const total=valid.length?valid.reduce((sum,v)=>sum+v,0):undefined
  return {values,total,mean:avg(valid),count:valid.length}
}
export const exerciseLoad:Metric={label:'Treenikuorma (min × RPE)',key:'exerciseLoad',unit:'',max:14400,area:'sport'}
export function relationship(store:Store,date:string,c:Comparison){
  const options=[...metrics(formFor(store)),exerciseLoad,...submetrics(formFor(store))]
  return correlate(date,c,options,(d,m)=>readValue(store.days[d],m))
}
export function correlate<M extends Metric>(date:string,c:Comparison,options:M[],get:(d:string,m:M)=>number|undefined){
  const x=options.find(m=>m.key===c.x)??options[0],y=options.find(m=>m.key===c.y)??options[1]??options[0]
  const pairs=range(date,c.n).flatMap(d=>{
    const from=offset(d,-c.lag)
    const a=get(from,x),b=get(d,y)
    return defined(a)&&defined(b)?[{a,b,from,to:d}]:[]
  })
  const xs=pairs.map(p=>p.a),ys=pairs.map(p=>p.b)
  const xMean=avg(xs)??0,yMean=avg(ys)??0
  let xy=0,xx=0,yy=0
  for(const {a,b} of pairs){xy+=(a-xMean)*(b-yMean);xx+=(a-xMean)**2;yy+=(b-yMean)**2}
  const constant=new Set(xs).size<2||new Set(ys).size<2
  const r=pairs.length>=10&&!constant&&xx*yy>0?Math.max(-1,Math.min(1,xy/Math.sqrt(xx*yy))):undefined
  return {options,x,y,pairs,xs,ys,r,constant,xMean,yMean,slope:xx?xy/xx:0}
}
