import {timeUnitFor} from './model.ts'
import {TimerForms} from './timer-forms.tsx'
import {splitTarget} from './instruments.ts'
import {useState} from 'react'
import {Check,Clock3,Flag,Plus,Trash2} from 'lucide-react'
import {type Tree,type Node,type Data,treeNode,scoreEnabled,active,evaluate} from './tree.ts'
import {type Meter,makeReader,meterText} from './meters.ts'
import {applyPicks,calculated,combined,editableInputs,methods,modeOf,pickOptions,removeInput,type Mode} from './composition.ts'
import {type CardDraft,cardSteps,draftCard,initialSplit,sameName,visibleCards} from './guide.ts'
import {Frame,LinkRow,Name,Suggestions,type Base} from './guide-ui.tsx'
import {fresh,Calculation,controlFields,controlOf,controls,NumberBox,sentence,ValueFields} from './metric-edit.tsx'
import {CardPicker} from './card-picker.tsx'
import {GoalFields,GoalCurve} from './goal-controls.tsx'
import {changeTarget,quickGoal} from './goal-table.ts'
import {SymbolPicker} from './symbols.tsx'
import {SymbolIcon} from './history.tsx'
import {required,timed} from './duration.ts'
import {summaries} from './entries.ts'

const how={
  rows:'Lisää yksi kirjaus kerrallaan. Valitse riville yksi tai useita lukuja, kuten määrä ja hinta.',
  button:'Kuittaa päivän suoritus yhdellä napautuksella. Sopii esimerkiksi salitreeniin.',
  amount:'Lisää tai vähennä määrää painamalla. Sopii vaikkapa vesilaseihin.',
  spread:'Valitse päivän alin ja ylin arvo sekä piste niiden väliltä. Nosta sitä kohtaa, joka kuvasi päivääsi parhaiten.',
  slider:'Vedä arvo asteikolle. Voit arvioida esimerkiksi vireystilaa.',
  number:'Kirjoita tarkka lukema tai säädä sitä liu’uttamalla sormea luvun päällä.',
  choice:'Valitse yksi nimeämistäsi vaihtoehdoista.',
  multi:'Valitse monta vaihtoehtoa. Niiden arvot lasketaan yhteen.',
  timer:'Ajanotto on samalla kirjaus. Päivän arvoksi tulee kesto minuutteina.'
}
const why:Record<Mode,string>={
  weighted:'Muunna eri asteikot pisteiksi ennen keskiarvon laskemista.',
  SUMMA:'Laske yhteen esimerkiksi usean liikuntalajin minuutit.',KA:'Voit painottaa lähteitä eri tavoin tai jakaa niiden osuudet tasan.',
  score:'Muunna yksi lukema tai jakson tulos pisteiksi. Valitse ensin lähde ja muotoile käyrä.',
  raw:'Seuraa yhtä tietoa, kuten viimeisen viikon treeniminuutteja.',MIN:'Näytä pienin valituista arvoista.',
  MAX:'Näytä suurin valituista arvoista.',difference:'Vähennä ensimmäisestä arvosta muut arvot.',
  ratio:'Jaa ensimmäinen arvo seuraavalla.',formula:'Poimi lähteet ja kirjoita lasku niiden nimillä.'
}
export function TimeChoice({t,n,patch}:{t:Tree,n:Node,patch:(p:Partial<Node>)=>void}){
  const has=timed(t,n)
  return <>
    {n.control==='timer'?<p className="guide-note">Kesto on tämän kortin arvo. Ajanotto löytyy Nyt-osiosta.</p>:
      <div className="guide-list">{['Ei käytössä','Valinnainen','Pakollinen'].map((label,i)=><LinkRow key={label} label={label}
        note={['Kirjaa ilman ajanottoa.','Voit kuitata myös ilman kestoa. Puuttuva aika jää pois keskiarvosta.','Kirjauksen voi vahvistaa vasta, kun kesto on tiedossa.'][i]}
        selected={i===(!has?0:required(n)?2:1)} click={()=>patch({timer:i>0,durationRequired:i===2})}/>)}</div>}
    {has&&<TimerForms {...{t,n,patch}}/>}
  </>
}
function Sources({s,n,recent,put}:{s:Data,n:Node,recent:string[],put:(m:Meter)=>void}){
  const [picking,open]=useState(false),[error,alert]=useState('')
  const m=n.calc!,mode=modeOf(m),opts=pickOptions(s,n.id)
  const shortcuts=visibleCards(s.tree).filter(v=>v.id!==n.id).sort((a,b)=>
    (recent.indexOf(a.id)<0?100:recent.indexOf(a.id))-(recent.indexOf(b.id)<0?100:recent.indexOf(b.id)))
    .map(v=>{
      const key=mode==='weighted'&&scoreEnabled(s.tree,v)&&!v.calc?.scale?'score:'+v.id:v.calc?'value:'+v.id:v.id
      return opts.find(o=>o.source===key&&!o.blocked)
    }).filter(o=>!!o).slice(0,5)
  function remove(i:number){
    try{put(combined(m,removeInput(editableInputs(m),i),opts));alert('')}catch(e){alert((e as Error).message)}
  }
  return <>
    <button className="secondary full" onClick={()=>open(true)} aria-label="Poimi"><Plus size={18}/>Poimi lähteitä</button>
    {!!m.inputs.length&&<div className="guide-list">
      {m.inputs.map((r,i)=><div className="guide-source" key={r.name}><b>{r.name}</b>
        <span>{opts.find(o=>o.source===r.source)?.label??'Lähde puuttuu'}</span>
        <button className="plain" aria-label={'Poista lähde '+r.name} onClick={()=>remove(i)}><Trash2 size={16}/></button></div>)}
    </div>}
    {error&&<p role="alert">{error}</p>}
    {!!shortcuts.length&&<><h3>Nopeat valinnat</h3><div className="guide-list">
      {shortcuts.map(o=>{
        const i=m.inputs.findIndex(r=>r.source===o.source)
        return <LinkRow key={o.source} label={o.title+' · '+o.kind} selected={i>=0}
          click={()=>i>=0?remove(i):put(applyPicks(m,[o.source],opts))}/>
      })}
    </div></>}
    {picking&&<CardPicker s={s} n={n} close={()=>open(false)} accept={v=>{put(v);open(false)}}/>}
  </>
}
export function CardFlow({s,date,d,recent,edit,save,leave,failed}:Base&{d:CardDraft,recent:string[]}){
  const n=d.n,m=n.calc,t=s.tree
  const {tree,issue,stale}=draftCard(s,d,date)
  if(stale)return <Frame title="Kortti on muuttunut" back={leave} intro={issue}>
    <p>Poista luonnos yläreunan roskakorista. Aiemmin tallennettu kortti säilyy.</p>
  </Frame>
  const current={...s,tree}
  const steps=cardSteps(n),i=Math.min(d.step,steps.length-1)
  const page=steps[i],last=page==='check'
  const set=(v:Node)=>edit({...d,n:v})
  const patch=(p:Partial<Node>)=>set({...n,...p})
  const put=(v:Meter)=>set(calculated(n,v))
  const rename=(label:string)=>m?set(calculated({...n,label},{...m,label})):patch({label})
  const type=controlOf(n),frozen=!!d.before?.field?.area
  const duration=timed(t,n)
  const move=(step:number)=>edit({...d,step})
  const method=m?modeOf(m):'weighted'
  const mean=method==='weighted'||method==='KA'
  const name=n.label.trim()
  const missingGoal=!!n.goal&&issue&&page!=='amount'
  const captions:Record<string,[string,string]>={
    name:m?['Mitä haluat laskea?','Laskettava mittari kokoaa tietoa muista korteista. Anna sille nimi, jonka tunnistat etusivulla.']:
      ['Mitä haluat seurata?','Yksi kortti seuraa yhtä asiaa. Voit asettaa sille tavoitteen tai kerätä pelkkiä kirjauksia.'],
    type:['Miten haluat kirjata sen?','Valitse tapa, joka tuntuu arjessa helpoimmalta. Kestoa voit seurata myös muiden kirjaustapojen rinnalla.'],
    values:['Millaisia arvoja kirjaat?',type==='rows'?'Nimeä rivi ja valitse tiedot. Napauta tietoa vaihtaaksesi sen nimen tai kirjaamistavan.':n.kind==='choice'?'Nimeä vaihtoehdot ja anna niille arvot. Voit käyttää niitä myöhemmin laskuissa.':
      'Valitse yksikkö ja sopiva asteikko. Päivän arvo ratkaisee, korvaako uusi kirjaus aiemman vai yhdistetäänkö useita havaintoja.'],
    time:['Haluatko seurata kestoa?', 'Ajanoton voi aloittaa Nyt-osiosta tai keston voi lisätä jälkikäteen. Minuutit ja suorituskerrat saa myös erikseen laskuihin.'],
    intent:['Haluatko suunnitella etukäteen?', 'Aion merkitsee suunnitelman. Toteutuminen kirjautuu vasta, kun kuittaat suorituksen tai annat arvon.'],
    target:['Haluatko asettaa tavoitteen?', 'Tavoite kertoo, mihin pyrit. Se voi olla esimerkiksi kolme treenipäivää viimeisten seitsemän päivän aikana.'],
    amount:['Mikä on sopiva tavoite?',n.kind==='button'?'Summa laskee toteutuneet päivät. Keskiarvo kertoo niiden osuuden prosentteina.':
      'Valitse, tarkastellaanko yhtä päivää, usean päivän summaa vai keskiarvoa. Jakso päättyy aina valittuun päivään.'],
    method:['Miten tiedot yhdistetään?', 'Jos lähteillä on eri yksiköt, voit muuntaa ne pisteiksi ennen keskiarvon laskemista.'],
    sources:['Mistä tiedot tulevat?', 'Poimi kortilta arvo, tavoitepisteet, kesto tai muu tieto. Pikavalinnoista saat tutut kortit suoraan mukaan.'],
    combine:[mean?'Kuinka paljon kukin vaikuttaa?':'Miltä lasku näyttää?',mean?'Osuudet ovat yhteensä 100 %. Voit säätää ja lukita niitä. Nollan prosentin lähde ei vaikuta tulokseen.':
      'Tarkista lähteet ja tuloksen yksikkö. Voit vaihtaa kunkin lähteen laskutapaa ja tarkastelujaksoa erikseen.'],
    check:[d.before?'Sopivatko muutokset?':'Tarkistetaan vielä yhdessä','Tallennettu kortti löytyy Seurattavat-osiosta. Voit muokata sitä siellä.']
  }
  let problem:string|undefined
  if(!name)problem='Anna kortille nimi.'
  else if(page==='sources'&&!m?.inputs.length)problem='Valitse ainakin yksi lähde.'
  else if(page==='sources'&&m&&['ratio','difference'].includes(method)&&m.inputs.length<2)problem='Valitse vähintään kaksi lähdettä.'
  else if(['values','combine','amount','check'].includes(page)&&issue&&!(missingGoal&&!last&&issue.startsWith('Tarkista tavoite')))problem=issue
  if(last&&failed)problem='Tarkista tallennustila ennen jatkamista.'
  const submit=()=>{if(!problem){if(last)save(!m&&n.goal&&!d.before?.goal?splitTarget({...s,tree},treeNode(tree,n.id)!,fresh()):tree,n.id);else move(i+1)}}
  const title=captions[page]
  const duplicate=page==='name'&&name&&t.nodes.some(o=>o.id!==n.id&&active(t,o)&&sameName(o.label,name))
  const options=page==='method'&&m?pickOptions(current,n.id):[]
  const sample=last&&m&&!issue?makeReader(current).node(n.id,date):undefined
  return <Frame key={page} title={title[0]} intro={title[1]} step={i} total={steps.length} kicker={i?name:undefined}
    back={()=>i?move(i-1):leave()} next={submit} issue={problem} done={last} label={last?m?'Tallenna mittari':'Tallenna kortti':'Jatka'}>
    {page==='name'&&<>
      <Name label={m?'Mittarin nimi':'Kortin nimi'} value={n.label} placeholder={m?'Esim. Liikunta':'Esim. Salitreeni'} change={rename} submit={submit}>
        <SymbolPicker compact value={n.icon} choose={icon=>patch({icon})} preview={<SymbolIcon n={n} t={tree}/>}/>
      </Name>
      {!d.before&&<Suggestions items={m?['Liikunta','Hyvinvointi','Aktiiviset minuutit']:['Salitreeni','Kävely','Vireystila','Lukeminen']} choose={rename}/>}
      {duplicate&&<p className="guide-note">Sinulla on jo samanniminen kortti. Eri nimet helpottavat tunnistamista.</p>}
    </>}
    {page==='type'&&<div className="guide-list">{(Object.keys(how) as (keyof typeof how)[]).map(k=>
      <LinkRow key={k} label={controls[k]} note={how[k]} selected={type===k} disabled={frozen&&!['slider','amount','number','spread'].includes(k)}
        click={()=>{
          if(k===type)return
          const next={...n,...controlFields(n,k,d.before,n)}
          if(!d.before){
            next.method=undefined;next.period=undefined;next.goal=undefined;next.check=k==='button'
            if(type==='timer'&&k!=='timer'){next.timer=false;next.durationRequired=false}
          }
          set(next)
        }}/>)}</div>}
    {page==='values'&&<div className="metric-section"><ValueFields isNew={!d.before} s={s} n={n} frozen={frozen} patch={patch} existingRows={!!d.before?.rowSpec} reset={()=>{}}/></div>}
    {page==='time'&&<TimeChoice t={t} n={n} patch={patch}/>}
    {page==='intent'&&<div className="guide-list">
      <LinkRow icon={<Flag size={19}/>} selected={!!n.plan} label="Aion" note="Näytä aikomus omana painikkeenaan kirjauksissa." click={()=>patch({plan:!n.plan})}/>
      {n.field&&type!=='timer'&&<LinkRow icon={<Check size={19}/>} selected={!!n.check} label="Erillinen kuittaus" note="Voit merkitä tehdyksi myös antamatta lukemaa." click={()=>patch({check:!n.check})}/>}
    </div>}
    {page==='target'&&<div className="guide-list">
      <LinkRow label="Aseta tavoite" selected={!!n.goal} note={!m&&!d.before?.goal?'Luo kirjauksen rinnalle erillinen tavoitemittari.':'Valitse seuraavaksi määrä ja jakso.'} click={()=>{
        if(!n.goal)set(type==='timer'?{...n,method:'sum',period:7,goal:60}:quickGoal(n))
      }}/>
      <LinkRow label={d.before?.goal?'Poista tavoite':'Ei vielä'} selected={!n.goal} note={m?'Seuraa laskun tulosta sellaisenaan.':'Voit asettaa tavoitteen myöhemmin.'}
        click={()=>set(changeTarget(n,undefined))}/>
    </div>}
    {page==='amount'&&<div className="metric-section">
      <div className="chips">{['Vähintään','Enintään','Tasan','Välillä'].map((v,j)=><button key={v} aria-pressed={j===(n.ceiling!=null?3:n.precise?2:n.upper?1:0)}
        onClick={()=>patch({upper:j===1,precise:j===2,ceiling:j===3?n.goal:undefined})}>{v}</button>)}</div>
      <GoalFields store={current} date={date} n={n} change={set}/>
      {n.ceiling!=null&&<NumberBox label="Tavoitealueen yläraja" field={timeUnitFor(n)} value={n.ceiling} change={ceiling=>patch({ceiling})}/>}
      <p className="guide-note">{sentence(n)}</p>
      {!issue&&<details><summary>Pistekäyrä</summary><p>Vaaka-akseli näyttää tuloksen ja korkeus kertoo pisteet. Valitse valmis käyrä tai muotoile oma.</p>
        <GoalCurve store={current} n={n} change={set} result={evaluate({...current,scoreRules:undefined},n,date)}/></details>}
    </div>}
    {page==='method'&&m&&<div className="guide-list">{(Object.keys(why) as Mode[]).filter(k=>k!=='weighted').map(k=>
      <LinkRow key={k} label={methods[k]} note={why[k]} selected={k==='KA'?mean:method===k} disabled={(k==='raw'||k==='score')&&m.inputs.length>1}
        click={()=>{if(k!==method&&!(k==='KA'&&mean))put(combined(m,editableInputs(m),options,k))}}/>)}
      {mean&&<label className="tile-check"><input type="checkbox" checked={method==='weighted'}
        onChange={e=>put(combined(m,editableInputs(m),options,e.target.checked?'weighted':'KA'))}/>Muunna pisteiksi</label>}
    </div>}
    {page==='sources'&&m&&<Sources s={current} n={n} recent={recent} put={v=>put(initialSplit(m,v,!!d.before))}/>}
    {page==='combine'&&m&&<Calculation s={current} date={date} n={n} guided update={put} issue={issue}/>}
    {last&&<div className="guide-review">
      <div><SymbolIcon t={tree} n={n}/><strong>{name}</strong></div>
      {m?<><p>{method==='weighted'?'Keskiarvo · pisteet':methods[method]} · {m.inputs.length} {m.inputs.length===1?'lähde':'lähdettä'}</p>
        <p>{sample?.value!=null?'Tänään '+meterText(m,sample.value):'Tulos näkyy, kun tarvittavat tiedot on kirjattu.'}</p></>:
        <><p>{controls[type]}{n.repeat?' · '+summaries[n.repeat]:''}{n.plan?' · Aion':''}</p>
          {duration&&<p><Clock3 size={15}/> Kesto {required(n)?'vaaditaan':'on valinnainen'}</p>}</>}
      {!m&&n.goal&&!d.before?.goal&&<p>Tallennetaan havainto ja erillinen mittari sen pisteille.</p>}
      <p>{sentence(n)||'Ei erillistä tavoitetta'}</p>
    </div>}
  </Frame>
}
