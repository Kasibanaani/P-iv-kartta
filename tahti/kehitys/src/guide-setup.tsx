import {ArrowDown,ArrowUp,Timer,Trash2} from 'lucide-react'
import {type Tree,path,treeNode,scoreEnabled,placed,reorder} from './tree.ts'
import {type View,type Condition,viewList} from './views.ts'
import {linkedForms,timed} from './duration.ts'
import {makeReader} from './meters.ts'
import {ringRows} from './rings.ts'
import {RingStrip} from './ring-ui.tsx'
import {Rules,ViewIcon} from './view-editor.tsx'
import {SymbolPicker} from './symbols.tsx'
import {type FormDraft,type DisplayDraft,addForm,formIssue,arrangeHome,ringOf,visibleCards,sameName} from './guide.ts'
import {Frame,LinkRow,Name,Suggestions,CardChoices,Cards,type Base} from './guide-ui.tsx'

const times:Record<string,Condition>={
  Aamu:{kind:'time',from:'04:00',to:'11:59'},Päivä:{kind:'time',from:'12:00',to:'17:59'},
  Ilta:{kind:'time',from:'18:00',to:'03:59'},Arkisin:{kind:'week',days:[1,2,3,4,5]},
  Viikonloppuna:{kind:'week',days:[6,0]},'Joka toinen viikko':{kind:'parity',value:0}
}
function Order({t,ids,change}:{t:Tree,ids:string[],change:(ids:string[])=>void}){
  return <div className="guide-list">{ids.map((id,i)=>{
    const label=treeNode(t,id)?.label??'Kortti puuttuu'
    return <div className="guide-source" key={id}><b>{i+1}</b><span>{label}</span>
      <button className="plain" aria-label={'Ylös '+label} disabled={!i} onClick={()=>change(reorder(ids,i,-1))}><ArrowUp size={16}/></button>
      <button className="plain" aria-label={'Alas '+label} disabled={i===ids.length-1} onClick={()=>change(reorder(ids,i,1))}><ArrowDown size={16}/></button>
      <button className="plain" aria-label={'Poista valinta · '+label} onClick={()=>change(ids.filter(k=>k!==id))}><Trash2 size={16}/></button>
    </div>
  })}</div>
}
const flip=(list:string[],id:string)=>list.includes(id)?list.filter(k=>k!==id):[...list,id]
export function FormFlow({s,d,edit,save,leave,failed}:Base&{d:FormDraft}){
  const t=s.tree,v=d.v,items=v.blocks[0].ids??[],timers=visibleCards(t).filter(n=>timed(t,n))
  const steps=['name','cards','order','rules',...(timers.length||d.links.length?['link']:[]),'check']
  const i=Math.min(d.step,steps.length-1),page=steps[i]
  function patch(fields:Partial<View>){edit({...d,v:{...v,...fields}})}
  const move=(step:number)=>edit({...d,step})
  const select=(ids:string[])=>patch({blocks:[{type:'set',ids}]})
  const name=v.label.trim()
  const names=viewList(t)
  const captions:Record<string,[string,string]>={
    name:['Minkä lomakkeen haluat tehdä?','Lomake kokoaa samaan tilanteeseen liittyvät kirjaukset. Voit käyttää yhtä korttia monessa lomakkeessa.'],
    cards:['Mitä haluat kirjata yhdessä?','Valitse niin monta korttia kuin tarvitset. Päivän tiedot näkyvät myös muissa lomakkeissa.'],
    order:['Missä järjestyksessä vastaat?','Siirrä kortteja nuolilla. Roskakori poistaa vain valinnan tästä lomakkeesta.'],
    rules:['Milloin lomake olisi hyödyllisin?','Jokainen täyttynyt ehto nostaa lomaketta listalla. Voit aina avata sen plussasta, myös muina aikoina.'],
    link:['Liitetäänkö lomake ajanottoon?','Voit avata lomakkeen Nyt-osiosta myös ennen ajanoton käynnistämistä. Valinnan voi jättää tyhjäksi.'],
    check:['Onko lomake valmis?','Löydät sen plussasta kohdasta Lomakkeet. Kynästä voit myöhemmin lisätä osioita ja niiden omia ehtoja.']
  }
  const available=new Set(visibleCards(t).map(n=>n.id))
  const missing=items.filter(k=>!available.has(k))
  const problem=formIssue(t,d)
  const last=page==='check'
  const issue=last?failed?'Tarkista tallennustila ennen jatkamista.':problem:
    page==='name'?(!name||names.some(o=>sameName(o.label,name))?problem:undefined):
    ['cards','order'].includes(page)?(!items.length||missing.length?problem:undefined):
    page==='rules'&&problem?.includes('ehdot')?problem:undefined
  const next=()=>{if(!issue){if(last)save(addForm(t,d),v.id);else move(i+1)}}
  const rename=(label:string)=>patch({label})
  const rules=v.rules??[]
  const listed=items.map(id=>treeNode(t,id)).filter(o=>!!o)
  return <Frame key={page} step={i} total={steps.length} kicker={i?name:undefined} title={captions[page][0]} intro={captions[page][1]}
    issue={issue} next={next} back={()=>i?move(i-1):leave()} label={last?'Tallenna lomake':'Jatka'} done={last}>
    {page==='name'&&<>
      <Name label="Lomakkeen nimi" value={v.label} change={rename} max={36} submit={next} placeholder="Esim. Salipäivä">
        <SymbolPicker compact value={v.icon} choose={icon=>patch({icon:icon??'Lista'})} preview={<ViewIcon name={v.icon}/>}/>
      </Name>
      <Suggestions items={['Salipäivä','Iltarutiini','Työpäivä','Viikonloppu'].filter(label=>!names.some(o=>sameName(label,o.label)))} choose={rename}/>
    </>}
    {page==='cards'&&<>
      <p className="guide-count" role="status">{items.length} valittu</p>
      {!!missing.length&&<button className="secondary" onClick={()=>select(items.filter(k=>available.has(k)))}>Poista puuttuvat kortit ({missing.length})</button>}
      <CardChoices t={t} selected={items} toggle={n=>select(flip(items,n.id))}/>
    </>}
    {page==='order'&&<Order t={t} ids={items} change={select}/>}
    {page==='rules'&&<div className="builder guide-rules">
      <Suggestions items={Object.keys(times)} choose={label=>{
        const rule=times[label]
        patch({rules:[...rules.filter(r=>r.kind!==rule.kind),rule]})
      }}/>
      <Rules t={t} when={v} set={patch}/>
      <h3>Etusivun pikavalinta</h3>
      <div className="chips"><button aria-pressed={!v.manual} onClick={()=>patch({manual:false})}>{rules.length?'Kun ehdot täyttyvät':'Aina'}</button>
        <button aria-pressed={!!v.manual} onClick={()=>patch({manual:true})}>Vain plusvalikossa</button></div>
    </div>}
    {page==='link'&&<div className="guide-list">
      {timers.map(n=>{
        const prev=names.filter(o=>linkedForms(t,n).includes(o.id))
        return <LinkRow key={n.id} icon={<Timer size={18}/>} label={n.label} selected={d.links.includes(n.id)}
          note={prev.length?'Myös aiemmat lomakkeet säilyvät. ' + prev.map(o=>o.label).join(', '):undefined} click={()=>edit({...d,links:flip(d.links,n.id)})}/>
      })}
      {d.links.some(k=>!timers.some(n=>n.id===k))&&<button className="textbtn" onClick={()=>edit({...d,links:[]})}>Tyhjennä puuttuvat liitokset</button>}
    </div>}
    {last&&<div className="guide-review">
      <div><ViewIcon name={v.icon}/><strong>{name}</strong></div>
      <ol>{listed.map(n=><li key={n.id}>{n.label}</li>)}</ol>
      <p>{rules.length?rules.length===1?'Yksi ehto':rules.length+' ehtoa':'Ei erityisiä ajankohtia'} · {v.manual?'Vain plusvalikossa':'Myös etusivulla'}</p>
      {d.links.length>0&&<p>Ajanotto · {timers.filter(n=>d.links.includes(n.id)).map(n=>n.label).join(', ')}</p>}
    </div>}
  </Frame>
}

export function DisplayFlow({s,date,d,edit,save,leave,failed}:Base&{d:DisplayDraft}){
  const t=s.tree,list=visibleCards(t),i=Math.min(d.step,2)
  const tree=arrangeHome(t,d),preview={...s,tree},rows=ringRows(tree),home=placed(tree,'home')
  const move=(step:number)=>edit({...d,step})
  const titles=['Mihin tavoitteisiin haluat palata?','Mitä haluat nähdä renkaissa?','Miltä etusivu näyttää?']
  const hints=['Valitse kortit, jotka haluat Päivän tavoitteet -listalle. Samat kortit kerryttävät viikkohaasteen pisteitä.',
    'Arvo näyttää lukeman tai laskun tuloksen. Pisteet kertovat tavoitteen toteutumisesta asteikolla 0–100. Voit valita monta rengasta.',
    'Renkaat näkyvät päivän tilanteessa ja valitut kortit omassa listassaan. Rengasta napauttamalla pääset takaisin valintoihin.']
  const read=i===2?makeReader(preview):undefined
  return <Frame key={i} step={i} total={3} title={titles[i]} intro={hints[i]} back={()=>i?move(i-1):leave()}
    label={i===2?'Tallenna etusivu':'Jatka'} next={()=>i===2?save(tree):move(i+1)} done={i===2}
    issue={failed&&i===2?'Tarkista tallennustila ennen jatkamista.':undefined}>
    {i===0&&<CardChoices t={t} nodes={list} selected={tree.home} toggle={n=>edit({...d,home:{...d.home,[n.id]:!tree.home.includes(n.id)}})}/>}
    {i===1&&<Cards t={t} nodes={list} render={n=><div className="guide-ring">
      <strong>{n.parent?path(t,n):n.label}</strong><div className="chips">
        {(['off','value','score'] as const).map((v,j)=><button key={v} disabled={v==='score'&&!scoreEnabled(t,n)}
          aria-pressed={ringOf(tree,n.id)===v} aria-label={['Pois','Arvo','Pisteet'][j]+' · '+n.label}
          onClick={()=>edit({...d,rings:{...d.rings,[n.id]:v}})}>{['Pois','Arvo','Pisteet'][j]}</button>)}
      </div></div>}/>}
    {i===2&&<div className="guide-review">
      <h3>Päivän mittarit</h3>
      {read&&rows.map(row=><RingStrip store={preview} date={date} ids={row} key={row[0]} read={read} open={()=>move(1)}/>)}
      {!rows.length&&<p>Ei renkaita</p>}
      <h3>Päivän tavoitteet</h3>
      {home.length?<ol>{home.map(n=><li key={n.id}>{n.label}</li>)}</ol>:<p>Ei kortteja tällä listalla</p>}
    </div>}
  </Frame>
}
