import {range} from './model.ts'

export const windows=[1,2,3,7,30,90,365]
export const defaultMix=[0,0,0,70,30,0,0]
export type Blend={mix?:number[]}
export type TrackingCard=Blend&{min?:number,max?:number,id:string,label:string,icon?:string,source:string,period:number,method:'mean'|'blend'}
export type DailyValue=(date:string)=>number|undefined
export const validMix=(mix:number[]=defaultMix)=>mix.length===windows.length&&mix.some(w=>w>0)&&mix.every(w=>Number.isFinite(w)&&w>=0&&w<=100)
export const longest=(mix:number[]=defaultMix)=>windows.filter((_,i)=>mix[i]>0).at(-1)??1
export const intervalNames={mean:'Keskiarvo',sum:'Summa',max:'Suurin',min:'Pienin',median:'Mediaani',last:'Viimeisin',count:'Kirjauskerrat',blend:'Painotettu'}
export type Interval=keyof typeof intervalNames
// One backwards pass serves all nested time windows. Empty dates do not become zero.
export function blend(date:string,read:DailyValue,mix:number[]=defaultMix,all=false){
  const max=all?365:longest(mix)
  const days=range(date,max)
  let count=0,sum=0,total=0,numerator=0,length=0
  const rows=windows.map((period,i)=>{
    const weight=mix[i]??0
    while(length<period&&length<max){
      const v=read(days[max-1-length++])
      if(v!=null&&Number.isFinite(v)){count++;sum+=v}
    }
    const value=period<=max&&count?sum/count:undefined
    if(value!=null&&weight>0){total+=weight;numerator+=value*weight}
    return {period,weight,value,count:period<=max?count:0,share:0}
  })
  for(const row of rows)row.share=total&&row.value!=null?row.weight*100/total:0
  return {value:total?numerator/total:undefined,rows,count}
}
export function rolling(date:string,read:DailyValue,settings:Blend&{method:string,period:number}){
  if(settings.method==='blend')return blend(date,read,settings.mix)
  if(settings.period===1){
    const value=read(date)
    if(value==null||!Number.isFinite(value))return {value:undefined,count:0}
    return {value:settings.method==='count'?1:value,count:1}
  }
  const days=range(date,settings.period)
  const values:number[]=[]
  for(const k of days){
    const value=read(k)
    if(value!=null&&Number.isFinite(value))values.push(value)
  }
  const count=values.length
  if(!count)return {value:undefined,count}
  let value:number
  switch(settings.method){
    case 'max':value=Math.max(...values);break
    case 'min':value=Math.min(...values);break
    case 'last':value=values[count-1];break
    case 'count':value=count;break
    case 'median':{
      values.sort((a,b)=>a-b)
      value=(values[Math.floor((count-1)/2)]+values[Math.floor(count/2)])/2
      break
    }
    default:{
      const sum=values.reduce((a,b)=>a+b,0)
      value=settings.method==='sum'?sum:sum/count
    }
  }
  return {value,count}
}
