import type {Records} from './entries.ts'
import type {Tree} from './tree.ts'
import type {FormSettings,Comparison} from './insights.ts'
export const areas = ['sport','food','sleep','money','social','work','mind'] as const
export type Area = typeof areas[number]
export const titles:Record<Area,string> = {
  sport:'Liikunta',food:'Ravinto',sleep:'Uni',money:'Talous',social:'Ihmissuhteet',work:'Työ',mind:'Mieli ja kuormitus'
}
export type Exercise = {name:string, sets:number, reps:number, kg:number, rir:number}
export type Entry = {
  values:Record<string,number>, note?:string, type?:string, exercises?:Exercise[]
}
export type Day = Records & Partial<Record<Area,Entry>> & {actions?:Record<string,"plan"|"done">,extra?:Record<string,number>,answers?:Record<string,string[]>}
export type Diary = Record<string,Day>
export type Field = {
  key:string, label:string, unit:string, max:number, step?:number, min?:number,
  time?:boolean, slider?:boolean, ends?:[string,string]
}
export const fields:Record<Area,Field[]> = {
  sport:[
    {key:'min',label:'Kesto',unit:'min',max:1440},
    {key:'rpe',label:'Rasittavuus (RPE)',unit:'/ 10',min:1,max:10,slider:true,ends:['Hyvin kevyt','Maksimaalinen']},
    {key:'steps',label:'Askeleet',unit:'askelta',max:200000}
  ],
  food:[
    {key:'kcal',label:'Energia',unit:'kcal',max:30000},
    {key:'protein',label:'Proteiini',unit:'g',max:1500,step:0.1},
    {key:'water',label:'Vesi',unit:'l',max:20,step:0.1},
    {key:'carbs',label:'Hiilihydraatit',unit:'g',max:5000,step:0.1},
    {key:'fat',label:'Rasva',unit:'g',max:3000,step:0.1}
  ],
  sleep:[
    {key:'sleep',label:'Unen kesto',unit:'min',max:1440},
    {key:'quality',label:'Unen laatu',unit:'/ 5',min:1,max:5,slider:true,ends:['Katkonainen','Levollinen']},
    {key:'energy',label:'Aamuvire',unit:'/ 5',min:1,max:5,slider:true,ends:['Uupunut','Virkeä']}
  ],
  money:[
    {key:'spent',label:'Menot',unit:'€',max:1e8,step:0.01},
    {key:'income',label:'Tulot',unit:'€',max:1e8,step:0.01}
  ],
  social:[
    {key:'time',label:'Yhteinen aika',unit:'min',max:1440},
    {key:'contact',label:'Merkitykselliset kohtaamiset',unit:'kpl',max:1000},
    {key:'closeness',label:'Yhteenkuuluvuus',unit:'/ 5',min:1,max:5,slider:true,ends:['Etäinen','Läheinen']}
  ],
  work:[
    {key:'hours',label:'Työaika',unit:'h',max:24,step:0.1},
    {key:'focus',label:'Keskittynyt työ',unit:'min',max:1440},
    {key:'strain',label:'Työn kuormitus',unit:'/ 10',max:10,slider:true,ends:['Ei kuormitusta','Erittäin raskas']}
  ],
  mind:[
    {key:'mood',label:'Mieliala',unit:'/ 5',min:1,max:5,slider:true,ends:['Matala','Loistava']},
    {key:'stress',label:'Koettu stressi',unit:'/ 10',max:10,slider:true,ends:['Rauhallinen','Kova stressi']},
    {key:'pause',label:'Aikaa itselle',unit:'min',max:1440}
  ]
}
export const rest='Lepopäivä'
export const sports=['Sali','Juoksu','Kävely','Pyöräily','Muu',rest]
export const goals = {
  sleep: {area:'sleep',label:'Yöuni',initial:480},
  min: {area:'sport',label:'Liikunta',initial:45},
  protein: {area:'food',label:'Proteiini',initial:140},
  pause: {area:'mind',label:'Oma aika',initial:20},
  steps: {area:'sport',label:'Askeleet',initial:8000},
  water: {area:'food',label:'Vesi',initial:2},
  spent: {area:'money',label:'Menoraja',initial:40},
  time: {area:'social',label:'Yhteinen aika',initial:30},
  focus: {area:'work',label:'Keskittynyt työ',initial:90}
} as const
export type GoalKey = keyof typeof goals
export const goalKeys = Object.keys(goals) as GoalKey[]
export type Preferences = {
  goals: Record<GoalKey,number>, active:GoalKey[], pace:number, companion:string, story:boolean
}
export const defaults:Preferences = {
  goals:Object.fromEntries(goalKeys.map(k=>[k,goals[k].initial])) as Preferences['goals'],
  active:['sleep','min','protein','pause'], pace:3, companion:'Aava', story:true
}
export type Store={tree?:Tree,scoreRules?:{until:string,nodes:Tree['nodes']}[],snooze?:Record<string,string>,days:Diary, prefs:Preferences, start:string,form?:FormSettings,comparison?:Comparison,sampleSections?:boolean,scoreVersion?:number}
export function localKey(d=new Date()) {
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
export const asDate=(date:string)=>new Date(date+'T12:00:00')
export function offset(date:string,delta:number) {
  const d=asDate(date); d.setDate(d.getDate()+delta); return localKey(d)
}
// Reuse immutable calendar slices across overlapping chart and goal calculations.
const dateRanges=new Map<string,string[]>()
export function range(date:string,n:number){
  const id=date+'/'+n
  const cached=dateRanges.get(id)
  if(cached)return cached
  const cursor=asDate(date)
  const result=new Array<string>(n)
  for(let i=n-1;i>=0;i--){
    result[i]=localKey(cursor)
    cursor.setDate(cursor.getDate()-1)
  }
  if(dateRanges.size>=1600)dateRanges.delete(dateRanges.keys().next().value!)
  dateRanges.set(id,result)
  return result
}
// Charts and the log reuse the same few formats on every pointer or keyboard update.
const dateFormats=new Map<string,Intl.DateTimeFormat>()
const numbers=new Intl.NumberFormat('fi-FI',{maximumFractionDigits:2})
export function dateLabel(date:string,opts:Intl.DateTimeFormatOptions={day:'numeric',month:'numeric'}) {
  const key=JSON.stringify(opts)
  let format=dateFormats.get(key)
  if(!format){
    format=new Intl.DateTimeFormat('fi-FI',opts)
    dateFormats.set(key,format)
  }
  const day=asDate(date)
  return Number.isNaN(day.getTime())?'Invalid Date':format.format(day)
}
export function duration(minutes:number) {
  const h=Math.floor(minutes/60), m=minutes%60
  return h ? h+' h'+(m?' '+m+' min':'') : m+' min'
}
// Existing hours stay in hours, including all formula operands and historical values.
export type TimeUnit={unit:string,time?:boolean}
export const hourUnit=(unit:string)=>/^(h|t|hr|hrs|tunti|tuntia|hours?)$/i.test(unit.trim())
// A display preference must not change the scale of historical numbers or formula inputs.
export function timeScale(f?:TimeUnit){
  if(!f||typeof f.unit!=='string')return
  if(hourUnit(f.unit))return 'h'
  if(f.time||/^(min|minuutti|minuuttia|mins|minutes?)$/i.test(f.unit.trim()))return 'min'
}
export const minuteFactor=(f:TimeUnit)=>f.time&&hourUnit(f.unit)?60:1
export const timeText=(v:number,f:TimeUnit)=>{
  const minutes=Math.round(v*minuteFactor(f))
  return (minutes<0?'−':'')+duration(Math.abs(minutes))
}
export function timeUnitFor(n:import('./tree.ts').Node):TimeUnit|undefined {
  if(n.calc)return n.calc.format==='hours'?{time:true,unit:'h'}:n.calc.format==='minutes'?{time:true,unit:'min'}:undefined
  if(n.repeat==='count')return
  if(n.field?.time)return n.field
  if(n.control==='timer'||n.field?.key==='sleep')return {time:true,unit:'min'}
}
// Bare numbers are minutes even if the underlying unit of an older card is hours.
// Parse the complete input, never a partial number in front of a mistyped unit.
export function readMinutes(input:string){
  const text=input.trim().replace(/^−/,'-').toLowerCase()
  const clock=/^(\d+)\s*:\s*([0-5]?\d)(?:\s*min)?$/.exec(text)
  const hours=/^(-?)(\d+(?:[.,]\d+)?)\s*h(?:\s*([0-5]?\d)(?:\s*min)?)?$/.exec(text)
  const mins=/^(-?\d+)(?:\s*min)?$/.exec(text)
  let result=NaN
  if(clock)result=Number(clock[1])*60+Number(clock[2])
  else if(hours&&!(hours[3]&&/[.,]/.test(hours[2]))){
    const value=Number(hours[2].replace(',','.'))
    result=(hours[1]?-1:1)*(Math.round(value*60)+Number(hours[3]??0))
  }else if(mins)result=Number(mins[1])
  return Number.isSafeInteger(result)?result:NaN
}
export const num=(n:number)=>numbers.format(n)
export function format(value:number|undefined,f:Field){
  if(value==null) return '–'
  if(f.time)return timeText(value,f)
  if(f.key==='sleep')return duration(value)
  return num(value)+' '+f.unit
}
export const fieldFor=(k:GoalKey)=>fields[goals[k].area].find(f=>f.key===k)!
export function progress(day:Day,prefs:Preferences,k:GoalKey) {
  const {area,label}=goals[k], target=prefs.goals[k], entry=day[area], val=entry?.values[k]
  const resting=k==='min'&&entry?.type===rest
  const met=resting||(val!=null&&(k==='spent'?val<=target:val>=target))
  const ratio=met?1:k==='spent'?0:Math.min((val??0)/target,1)
  return {k,area,label,target,val,resting,met,ratio,field:fieldFor(k)}
}
export const clamp=(n:number,min=0,max=1)=>Math.max(min,Math.min(max,n))
export const avg=(values:number[])=>values.length ? values.reduce((a,b)=>a+b,0)/values.length:undefined
export function scores(day:Day,prefs:Preferences) {
  const {sleep,energy,quality}=day.sleep?.values??{}
  const {rpe,min}=day.sport?.values??{}
  const {strain}=day.work?.values??{}
  const {stress}=day.mind?.values??{}
  const sleepRatio=sleep!=null?clamp(sleep/prefs.goals.sleep):undefined
  const recovery=sleepRatio!=null&&quality!=null&&energy!=null
    ?Math.round(sleepRatio*50+(quality-1)*6.25+(energy-1)*6.25):undefined
  const physical=day.sport?.type===rest||min===0 ? 0 : rpe!=null&&min!=null?min*rpe:undefined
  const load=physical!=null&&strain!=null&&stress!=null
    ?Math.round(50*clamp(physical/600)+2*strain+3*stress):undefined
  return {recovery,load,physical,sleep,energy,quality,stress,strain,sleepRatio}
}
export const totalWeight=(ex:Exercise[])=>ex.reduce((sum,e)=>sum+e.kg*e.reps*e.sets,0)
export function weekProgress(data:Store,date:string) {
  const {days,prefs,start}=data
  const mon=offset(date,-((asDate(date).getDay()+6)%7))
  const dates=range(offset(mon,6),7)
  const results=dates.map(key=>{
    const current=key<=date&&key>=start
    const points=current?prefs.active.filter(k=>progress(days[key]||{},prefs,k).met).length:0
    return {key,points,current,pace:current?prefs.pace:0}
  })
  const mine=results.reduce((a,b)=>a+b.points,0), other=results.reduce((a,b)=>a+b.pace,0)
  return {results,mine,other,goal:dates.filter(key=>key>=start).length*prefs.pace}
}
export function sleepComparison(days:Diary,date:string,n:number) {
  const hard:number[]=[],light:number[]=[]
  for(const key of range(date,n)) {
    const mins=days[key]?.sleep?.values.sleep, sport=days[offset(key,-1)]?.sport
    if(mins==null||!sport)continue
    const {min,rpe}=sport.values
    if(sport.type===rest||min===0)light.push(mins)
    else if(min!=null&&rpe!=null)(rpe>=7?hard:light).push(mins)
  }
  return {hard,light}
}
