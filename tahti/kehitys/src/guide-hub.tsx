import {useLayoutEffect,useState,useRef,useMemo} from 'react'
import {BookOpen,ChartSpline,Check,ClipboardList,Compass,Database,House,Plus,Settings,Sparkles,Sigma,Target,Timer,Trash2,X} from 'lucide-react'
import {type Data,type Tree,type Node,path} from './tree.ts'
import {type Mode} from './storage.ts'
import {independent} from './meters.ts'
import {calculated,emptyMeter} from './composition.ts'
import {recordable,viewList} from './views.ts'
import {timed} from './duration.ts'
import {type Topic,type Draft,type Kind,topics,visibleCards,readGuide,guideKey,keepDraft,finishDraft,newForm,nextTopic} from './guide.ts'
import {Frame,LinkRow,Cards} from './guide-ui.tsx'
import {CardFlow} from './guide-card.tsx'
import {FormFlow,DisplayFlow} from './guide-setup.tsx'
import {Tools,type Tool,type Changes} from './guide-tools.tsx'
import {Sheet,useModal} from './ui.tsx'
import {fresh} from './metric-edit.tsx'
import {ViewIcon} from './view-editor.tsx'
import {SymbolIcon} from './history.tsx'
import {ThemePicker} from './theme.tsx'

export type Action='board'|'logCard'|'daily'|'now'|'stats'|'journal'|'challenge'|'table'|'studio'|'vault'|'transfer'|'data'|'score'|'tree'
type Props=Changes&{s:Data,date:string,mode:Mode,close:()=>void,failed:boolean,launch:(action:Action,id?:string)=>void}
const routes=[
  ['goal',Target,'Haluan luoda tavoitteita','Seuraa mitä tahansa, myös ilman tavoitetta.'],
  ['calc',Sigma,'Haluan laskea mittarin','Yhdistä korttien tietoja ja säädä painoja.'],
  ['display',House,'Haluan muokata etusivua','Valitse renkaat ja päivän tavoitteet.'],
  ['form',ClipboardList,'Haluan tehdä lomakkeen','Kokoa kirjaukset yhteen ja valitse ajankohta.'],
  ['log',Timer,topics.log,'Kirjaa, suunnittele tai käynnistä ajanotto.'],
  ['report',ChartSpline,topics.report,'Tutki historiaa, pisteitä ja ajankäyttöä.'],
  ['settings',Settings,topics.settings,'Vaihda teemaa tai muokkaa viikkohaastetta.'],
  ['storage',Database,topics.storage,'Seurantatila, varmuuskopiot ja Holvi.'],
  ['ideas',Compass,topics.ideas,'Katso omiin kortteihisi sopivia ideoita.']
] as const
const draftLabel=(d:Draft)=>d.kind==='display'?'Etusivun valinnat':(d.kind==='form'?d.v.label:d.n.label).trim()||topics[d.kind]
function bookmark(key:string){
  try{return localStorage.getItem(key)}catch{return null}
}

export function Guide(props:Props){
  const {s,date,launch,close,mode,failed,onTree}=props
  const key=guideKey(mode)
  const ref=useModal(true)
  const [original]=useState(()=>bookmark(key))
  const previous=useRef(original)
  const [p,set]=useState(()=>readGuide(original))
  const [warning,warn]=useState('')
  const [tool,open]=useState<Tool>()
  const [note,say]=useState('')
  const [confirm,ask]=useState(false)
  useLayoutEffect(()=>{
    try{
      const latest=localStorage.getItem(key)
      const value=JSON.stringify(p)
      if(latest===value)return
      if(latest!==previous.current){
        warn('Opas on muuttunut toisessa välilehdessä. Tämän ikkunan luonnos säilyy vain, kunnes suljet oppaan.')
        return
      }
      localStorage.setItem(key,value)
      previous.current=value
      warn('')
    }catch{warn('Selain ei voi säilyttää luonnosta sulkemisen jälkeen.')}
  },[p,key])
  const t=s.tree,items=useMemo(()=>visibleCards(independent(t)),[t]),manual=items.filter(n=>!n.calc)
  const forms=viewList(t)
  const latest=forms.find(v=>v.id===p.lastForm)
  const recommended=useMemo(()=>nextTopic(s),[s])
  const {page,working,drafts}=p
  const d=working&&drafts[working]
  const waiting=drafts[page as Kind]
  const go=(page:Topic)=>{say('');set({...p,page,working:undefined})}
  const leave=()=>go(page)
  const back=()=>go('start')
  const edit=(draft:Draft)=>{say('');set(keepDraft(p,draft))}
  const start=(kind:Kind)=>{
    const existing=drafts[kind]
    if(existing)return edit(existing)
    if(kind==='form')return edit(newForm('view-'+Date.now().toString(36)))
    if(kind==='display')return edit({kind,step:0,home:{},rings:{}})
    const base={...fresh(),method:undefined,field:undefined}
    edit({kind,step:0,n:kind==='goal'?{...base,kind:'button',check:true}:calculated(base,emptyMeter(''))})
  }
  const save=(tree:Tree,id?:string)=>{
    if(!d||failed)return
    onTree(tree)
    set(finishDraft(p,d.kind,id))
    say(d.kind==='display'?'Etusivu tallennettu':draftLabel(d)+' tallennettu')
  }
  const base={s,date,edit,save,leave,failed}
  const saved=note&&<p role="status" className="guide-saved"><Check size={18}/>{note}</p>
  const more=(topic:Topic,label:string,note?:string)=><LinkRow label={label} note={note} click={()=>go(topic)}/>
  const resume=(k:Kind,label:string)=><LinkRow accent icon={drafts[k]?<BookOpen size={19}/>:<Plus size={19}/>}
    label={drafts[k]?'Jatka luonnosta':label} note={drafts[k]?draftLabel(drafts[k]):undefined} click={()=>start(k)}/>
  const makeGoal=()=>more('goal','Luo ensin seurattava asia','Sen jälkeen voit käyttää korttia tässä.')
  const action=(a:Action,label:string,note?:string,id?:string)=><LinkRow label={label} note={note} click={()=>launch(a,id)}/>
  const toolRow=(type:Tool['type'],label:string,note?:string)=><LinkRow label={label} note={note} click={()=>open({type})}/>
  const next=()=>go(recommended)
  const nextLabel=recommended==='display'?'Etusivun valinnat':topics[recommended]
  const topicsBar=recommended===page?{back}:{back,next,label:nextLabel}

  function cardTopic(kind:'goal'|'calc'){
    const calc=kind==='calc'
    const list=items.filter(n=>!!n.calc===calc).sort((a,b)=>rank(a)-rank(b))
    function rank(n:Node){const i=p.recent.indexOf(n.id);return i<0?Infinity:i}
    const first=list[0]
    return <Frame title={topics[kind]} intro={calc?'Käytä jo tehtyjä kirjauksia. Esimerkiksi Liikunta voi yhdistää usean lajin pisteet tai minuutit.':
      'Aloita yhdestä asiasta, kuten salitreenistä. Opastan kirjaustavan ja tavoitteen valinnassa. Voit lisätä niin monta korttia kuin haluat.'} {...topicsBar}>
      {saved}
      <div className="guide-list">
        {calc&&!items.length&&!waiting?makeGoal():resume(kind,calc?'Luo laskettava mittari':'Luo seurattava asia')}
        {first&&note===first.label+' tallennettu'&&<>
          <LinkRow label="Näytä etusivulla" note="Tarkista valinnat ja tallenna etusivu." click={()=>edit(drafts.display??{kind:'display',step:0,home:{[first.id]:true},rings:{}})}/>
          {!calc&&recordable(first)&&action('logCard','Kirjaa nyt',first.label,first.id)}
        </>}
        {list.length>0&&toolRow('timer','Muuta ajanottoa tai liitä lomake')}
        {items.length>0&&toolRow('card','Kortin kaikki asetukset','Lisävalinnat, järjestys ja arkistointi.')}
        {action('tree','Avaa Tavoitteet','Selaa kaikkia kortteja, tee kirjauksia tai muokkaa kynästä.')}
        <div className="open-grid">{action('table','Tavoitetaulukko','Muokkaa monta korttia kerralla. Palaa oppaaseen Kortit-painikkeesta.')}</div>
      </div>
      {list.length>0&&<><h3>{calc?'Laskettavat mittarisi':'Seurattavat asiasi'}</h3>
        <p className="guide-note">{waiting?'Viimeistele luonnos ensin. Sen jälkeen voit muokata näitä vaiheittain.':'Valitse kortti, niin käydään sen valinnat läpi yhdessä.'}</p>
        <Cards t={t} nodes={list} render={n=><LinkRow icon={<SymbolIcon t={t} n={n} size={19}/>} label={n.label}
          note={n.parent?path(t,n):undefined} disabled={!!waiting} click={()=>edit({kind,n,before:n,step:0})}/>}/></>}
    </Frame>
  }
  function content(){
    if(d){
      if(d.kind==='form')return <FormFlow d={d} {...base}/>
      if(d.kind==='display')return <DisplayFlow d={d} {...base}/>
      return <CardFlow d={d} recent={p.recent} {...base}/>
    }
    switch(page){
      case 'start':return <Frame title="Mitä haluaisit tehdä?" kicker={mode==='sample'?'Esimerkkitila':'Oma seuranta'}
        intro="Tehdään yksi asia kerrallaan. Tallentamasi muutokset näkyvät heti Tahdissa. Voit sulkea oppaan ja jatkaa myöhemmin tässä selaimessa.">
        <div className="guide-list">
          {Object.values(drafts).map(o=><LinkRow key={o.kind} accent label={'Jatka · '+draftLabel(o)}
            icon={<BookOpen size={18}/>} note={topics[o.kind]+' · Vaihe '+(o.step+1)} click={()=>edit(o)}/>)}
          {routes.map(([id,Icon,label,desc])=><LinkRow key={id} icon={<Icon size={20}/>} label={label} accent={id===recommended}
            note={(id===recommended?'Ehdotus · ':'')+desc} click={()=>go(id)}/>)}
        </div>
      </Frame>
      case 'goal':case 'calc':return cardTopic(page)
      case 'display':return <Frame title="Tee etusivusta omasi" intro="Valitse ensin päivän tärkeät kortit. Seuraavaksi voit näyttää lukemat tai tavoitepisteet renkaina." {...topicsBar}>
        {saved}<div className="guide-list">
          {note&&<LinkRow accent label="Katso etusivua" click={close}/>}
          {items.length||waiting?resume('display','Valitse etusivun tiedot'):makeGoal()}
          {toolRow('rings','Järjestä renkaat','Säädä rivejä, asteikkoja ja rinnakkaisten renkaiden määrää.')}
          {toolRow('tracking','Lisää seurantakortti','Näytä esimerkiksi viimeisten 30 päivän kehitys.')}
          {action('board','Muokkaa Tänään-näkymää','Lisää kehyksiä, lomakkeita ja kortteja. Siirrä kahvasta ja muuta kokoa kulmasta.')}
          {toolRow('place','Muokkaa pikalistoja','Järjestä kortit etusivulla ja kirjauslistoilla.')}
          {!note&&<LinkRow label="Katso etusivua" click={close}/>}
        </div>
      </Frame>
      case 'form':return <Frame title="Lomakkeet" intro="Voit tehdä salille ja iltaan omat listat. Saman päivän kirjaus näkyy jokaisella lomakkeella, jossa kortti on mukana." {...topicsBar}>
        {saved}<div className="guide-list">
          {items.length||waiting?resume('form','Luo lomake'):makeGoal()}
          {latest&&action('daily','Täytä lomake',latest.label,latest.id)}
          {action('daily','Kaikki lomakkeet','Avaa päivän mukaan järjestetty lista.','forms')}
          {toolRow('schedule','Määritä päivän ominaisuudet','Työpäivät, vuoroviikot ja omat tunnisteet.')}
          {items.length>0&&toolRow('timer','Liitä lomake ajanottoon')}
          {toolRow('view','Luo moniosainen lomake','Yhdistä muita lomakkeita tai vaihda kysymyksiä vastausten mukaan.')}
        </div>
        {!!forms.length&&<><h3>Muokkaa lomaketta</h3><div className="guide-list">
          {forms.map(v=><LinkRow key={v.id} label={v.label} icon={<ViewIcon name={v.icon}/>} click={()=>open({type:'view',id:v.id})}/>)}
        </div></>}
      </Frame>
      case 'log':return <Frame title="Mitä haluat kirjata?" intro="Aloitat tästä päivästä. Vaihda päivää kirjausnäkymän alareunasta. Päivän kirjaukset tallentuvat heti." back={back}>
        {saved}<div className="guide-list">
          {!items.length&&makeGoal()}
          {action('daily','Kaikki kirjattavat','Merkitse toteuma tai valitse Aion, jos suunnittelet vasta.')}
          {items.length>0&&toolRow('plans','Valitse Aion-kortit','Ota suunnittelu käyttöön monelle kortille kerralla.')}
          {action('daily','Suunnitellut tänään','Täytä aikomus kortin omalla kirjaustavalla.','plans')}
          {action('daily','Täytä lomake','Valitse sopiva kysymyslista.','forms')}
          {action('now','Nyt · aloita ajanotto','Napauta aloittaaksesi ja uudelleen lopettaaksesi. Pitkä painallus avaa jälkikirjauksen.')}
          {items.length>0&&toolRow('timer','Valitse ajastettavat asiat','Voit sallia keston tai vaatia sen aina.')}
          {toolRow('schedule','Päivän ominaisuudet')}
          {action('journal','Päiväkirja','Palaa aiempiin merkintöihin.')}
        </div>
      </Frame>
      case 'report':return <Frame title="Miten sinulla menee?" intro="Toteuma kertoo, mitä kirjasit. Pisteet kuvaavat, kuinka lähelle tavoitetta pääsit valitulla jaksolla." back={back}>
        {saved}<div className="guide-list">
          {items.length?toolRow('history','Tutki yhden kortin historiaa','Vaihda ajanjaksoa ja tutki arvoja.'):makeGoal()}
          {action('stats','Tilastot ja ajankäyttö','Tutki kehitystä, käytettyä aikaa ja asioiden välisiä yhteyksiä.')}
          {action('score','Näin pisteet lasketaan')}
          {action('journal','Päiväkirja')}
          {s.prefs.story&&action('challenge','Viikkohaaste')}
          {toolRow('tracking','Valitse seurattava kuvaaja')}
        </div>
      </Frame>
      case 'settings':return <Frame title="Säädä Tahti itsellesi" intro="Kokeile eri teemoja. Valinta tulee heti käyttöön tässä selaimessa." back={back}>
        {saved}<ThemePicker/><div className="guide-list">
          {toolRow('prefs','Muokkaa viikkohaastetta','Valitse itsellesi sopiva tahti ja seuralainen.')}
          {toolRow('schedule','Päivän ominaisuudet ja viikkorytmi')}
          {more('display','Muokkaa etusivua')}
          {action('studio','Muokkaustila','Kaikki työkalut ja arkisto. Vahvista muutokset lopuksi Valmis-painikkeella.')}
          {more('storage','Seurantatila ja varmuuskopiot')}
        </div>
      </Frame>
      case 'storage':return <Frame title="Pidä tiedot tallessa" intro={(mode==='sample'?'Olet esimerkkitilassa. ':'Oma seuranta on käytössä. ')+'Tiedot tallentuvat tähän selaimeen. Oppaan keskeneräiset vaiheet säilyvät tässä selaimessa erikseen kummallekin tilalle.'} back={back}>
        <div className="guide-list">
          {action('data','Vaihda seurantatilaa','Kokeile esimerkkitiedoilla tai palaa omaan seurantaan.')}
          {action('transfer','Varmuuskopiot ja tuonti','Lataa omat tiedot talteen tai tarkista tuotava tiedosto. Säilytä kopio suojassa.')}
          {action('vault','Holvi ja avain','Yhdistä oma seuranta synkronointiin tai tarkista sen tila.')}
        </div>
      </Frame>
      case 'ideas':{
        const timer=items.find(n=>timed(t,n))
        const duo=manual.slice(0,2).map(n=>n.label).join(' ja ')
        return <Frame title="Kokeile seuraavaksi" intro="Ehdotukset perustuvat oman näkymäsi kortteihin. Päätät itse, mitä tallennat." back={back}>
          <div className="guide-list">
            {!manual.length&&more('goal','Aloita yhdestä asiasta','Kokeile esimerkiksi Salitreeniä. Valitse Kyllä / ei ja tavoitteeksi kolme päivää seitsemästä.')}
            {manual.length>=2&&more('calc','Yhdistä kaksi korttia',duo+' voivat muodostaa painotetun mittarin. Poimi molemmat ja säädä osuuksia.')}
            {timer&&more('form','Avaa lomake, kun '+timer.label+' on käynnissä','Valitse kortit, järjestä ne ja liitä lomake lopuksi ajanottoon.')}
            {timer&&more('calc','Seuraa minuutteja','Valitse Yksi arvo ja poimi kortilta '+timer.label+' kesto. Valitse jaksoksi seitsemän päivää ja laske summa.')}
            {manual[0]&&more('display','Nosta '+manual[0].label+' etusivulle','Seuraa lukemaa renkaasta tai lisää kortti päivän listalle.')}
            {more('goal','Seuraa vireyttä useasti päivässä','Valitse liukusäädin ja päivän arvoksi keskiarvo.')}
            {more('form','Tee iltarutiini','Valitse ehdoksi Ilta, niin lomake nousee silloin listalla.')}
          </div>
        </Frame>
      }
    }
  }
  return <dialog ref={ref} className="edit-panel guide" aria-label="Opas"
    onCancel={e=>{if(e.target===ref.current){e.preventDefault();close()}}}
    onClick={e=>{if(e.target===ref.current)close()}}>
    <header>
      <span className="guide-brand"><Sparkles size={18}/>Opas</span>
      {page!=='start'&&<button className="textbtn" onClick={back}>Aiheet</button>}
      {d&&<button className="plain" aria-label="Hylkää luonnos" onClick={()=>ask(true)}><Trash2 size={17}/></button>}
      <button className="plain" aria-label="Sulje opas" onClick={close}><X size={21}/></button>
    </header>
    {warning&&<small role="alert">{warning}</small>}
    {failed&&<small role="alert">Tallennus on estynyt. Sulje opas ja tarkista seurantatila ennen muutoksia.</small>}
    {content()}
    {confirm&&d&&<Sheet title="Hylätäänkö luonnos?" close={()=>ask(false)}>
      <p>{draftLabel(d)} · Aiemmin tallentamasi tiedot säilyvät.</p>
      <div className="actions"><button className="secondary" onClick={()=>ask(false)}>Jatka</button>
        <button className="danger" onClick={()=>{ask(false);set(finishDraft(p,d.kind))}}>Hylkää luonnos</button></div>
    </Sheet>}
    {tool&&<Tools key={tool.type+tool.id} {...props} tool={tool} open={open} close={msg=>{open(undefined);if(msg)say(msg)}}/>}
  </dialog>
}
