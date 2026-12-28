import {type Store,type Exercise,type Diary,rest,defaults,offset} from './model.ts'

export function newStore(date:string,sample=false): Store {
  const days:Diary={}
  if(!sample)return {days,prefs:{...defaults,active:[],story:false},start:date,
    tree:{nodes:[],am:[],day:[],home:[],tagNames:[]},form:{actions:[],custom:[],selected:[]}}
  // Stable synthetic history. Never use sample values for missing personal entries.
  let seed=127
  const rand=(max:number)=>{seed=seed*16807%2147483647;return Math.floor(max*seed/2147483647)}
  const lastNights=[[396,3,3],[455,4,4],[322,3,2],[429,3,4],[493,5,4],[382,3,4],[465,4,4]]
  const lastSessions:[string,number,number,number,number][]=[
    ['Kävely',45,4,5,4],['Sali',55,6,6,3],['Juoksu',65,8,5,5],
    [rest,0,0,5,7],['Sali',65,7,3,3],['Pyöräily',70,7,6,4],['Sali',50,6,4,3]
  ]
  for(let i=89;i>=0;i--) {
    const key=offset(date,-i)
    const [type,min,rpe,strain,stress]=lastSessions[6-i]??[
      ['Sali','Kävely',rest,'Juoksu','Sali',rest,'Pyöräily'][i%7],30+rand(51),3+rand(7),rand(9),rand(8)+1]
    const [sleep,quality,energy]=lastNights[6-i]??[369+rand(149),2+rand(4),2+rand(4)]
    const exercises:Exercise[]=[
      {name:'Penkkipunnerrus',sets:3,reps:8,kg:65-2.5*Math.floor(i/16),rir:2},
      {name:'Kulmasoutu',sets:3,reps:10,kg:52.5-2.5*Math.floor(i/21),rir:2},
      {name:'Jalkakyykky',sets:4,reps:6,kg:85-2.5*Math.floor(i/14),rir:1}
    ]
    days[key]={
      sport:{type,values:{min:type===rest?0:min,rpe:type===rest?0:rpe,steps:i?3200+rand(9500):8420},exercises:type==='Sali'?exercises:[],
        note:i===0?'Viimeisessä penkkisarjassa jäi vielä pari toistoa varastoon.':''},
      food:{values:{kcal:i?1700+rand(970):2140,protein:i?91+rand(95):112,water:i?1+rand(20)/10:1.8,carbs:i?200+rand(135):252,fat:i?55+rand(50):76}},
      sleep:{values:{sleep,quality,energy}},
      money:{values:{spent:i?rand(9000)/100:24.50,income:i%30===12?2650:0}},
      social:{values:{time:i?rand(170):45,contact:i?rand(6):2,closeness:2+rand(4)}},
      work:{values:{hours:i?5+rand(5):7.5,focus:i?45+rand(150):135,strain}},
      mind:{values:{mood:i?2+rand(4):4,stress,pause:i?rand(55):25}}
    }
  }
  return {days,prefs:defaults,start:offset(date,-89)}
}

// Demonstration-only entries for the optional subsections. Keep the last day free for trying the buttons.
export function extendSample(store:Store):Store {
  if(store.form || store.sampleSections)return store
  const days={...store.days}
  const keys=Object.keys(days).sort().slice(0,-1)
  keys.forEach((key,i)=>{
    const day=days[key]
    if(day.actions||day.extra)return
    const gym=day.sport?.type==='Sali'
    const extra:Record<string,number>={meal0:2+i%3,meal1:1+i%4,meal2:i%3}
    if(gym)Object.assign(extra,{gym0:3,gym1:3,gym2:4,gym3:i%3?2:0,gym4:2,gym5:i%2?0:2})
    days[key]={...day,extra,actions:gym?{gym:'done',meal:'done'}:{meal:'done'}}
  })
  return {...store,days,sampleSections:true}
}
