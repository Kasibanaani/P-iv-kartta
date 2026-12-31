import {memo,useCallback,useMemo,useRef,useState} from 'react'
import {Ban,Calculator,Check,Search,Square} from 'lucide-react'
import {type Data,type Node,rootOf} from './tree.ts'
import {type Meter} from './meters.ts'
import {type Pick,allTags,applyPicks,gridBase,modeOf,orderedRows,pickOptions,rowPicks} from './composition.ts'
import {SymbolIcon} from './history.tsx'
import {colors,Sheet} from './ui.tsx'

export function PickBar({count,open}:{count:number,open:()=>void}){
  return <div className="card-pick-bar">
    <button className="secondary" aria-haspopup="dialog" aria-label="Poimi" aria-description={'Lähteitä '+count} onClick={open}>Poimi <b>{count}</b></button>
  </div>
}

const Choice=memo(function Choice({item,selected,existing,toggle}:{item:Pick,selected:boolean,existing:boolean,toggle:(key:string)=>void}){
  const reason=item.blocked?'Kehäviittaus':existing?'Jo mukana':undefined
  return <button aria-label={'Poimi '+item.title+' · '+item.kind} aria-pressed={selected||existing}
    disabled={!!reason} title={reason} aria-description={reason} onClick={()=>toggle(item.source)}>
    {item.blocked?<Ban size={16}/>:selected||existing?<Check size={16}/>:<Square size={16}/>}
    {item.kind}{existing&&' · mukana'}
  </button>
})

export function CardPicker({s,n,close,accept}:{s:Data,n:Node,close:()=>void,accept:(m:Meter)=>void}){
  const m=n.calc!,mode=modeOf(m),single=mode==='raw'||mode==='score'
  const locked=mode==='weighted'&&m.inputs.length>0&&m.inputs.every(i=>i.locked)
  const [selected,choose]=useState<string[]>([])
  const [tag,filter]=useState(''),[query,search]=useState('')
  const list=useRef<HTMLDivElement>(null)
  // Use the table's derived order and legacy tags for browsing only.
  const {opts,rows,tags}=useMemo(()=>{
    const tree=gridBase(s.tree)
    const opts=pickOptions({...s,tree},n.id)
    const cards=orderedRows(tree)
    const rows=cards.filter(v=>v.id!==n.id).map(v=>({
      key:v.id,title:v.label,tags:v.tags,items:rowPicks(v,opts),
      detail:cards.some(other=>other.id!==v.id&&other.label===v.label)?v.calc?'lasku':v.field?.unit||'kirjaus':'',
      icon:<SymbolIcon t={tree} n={v} size={18}/>,tone:colors[rootOf(tree,v)]
    })).filter(r=>r.items.length)
    for(const o of opts)if(!o.owner)rows.push({
      key:o.source,title:o.title,tags:undefined,items:[o],detail:'',icon:<Calculator size={18}/>,tone:'var(--mint)'
    })
    return {opts,rows,tags:allTags(tree)}
  },[s,n.id])
  const toggle=useCallback((key:string)=>choose(prev=>prev.includes(key)?prev.filter(k=>k!==key):single?[key]:[...prev,key]),[single])
  const existing=new Set(m.inputs.map(i=>i.source))
  const word=query.trim().toLocaleLowerCase('fi')
  const visible=rows.filter(r=>(!tag||r.tags?.includes(tag))&&r.title.toLocaleLowerCase('fi').includes(word))
  const note=single?(m.inputs.length?'Valitse yksi uusi tieto nykyisen tilalle.':'Valitse yksi tieto.'):
    mode==='weighted'&&m.inputs.length?'Vanhat painot säilyvät. Uusien lähteiden paino on aluksi 0 %.':
    mode==='formula'?'Lisää poimitut muuttujat myös kaavaan.':'Voit valita monta tietoa samalta kortilta.'
  return <Sheet className="card-picker" title={'Poimi · '+(n.label.trim()||'Uusi kortti')} close={close}>
    {locked?<p role="alert">Vapauta paino ennen uuden lähteen lisäämistä.</p>:<>
      <div className="pick-filters">
        <label><Search size={16}/><input type="search" aria-label="Hae lähdettä" placeholder="Hae lähdettä" value={query}
          onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}
          onChange={e=>{search(e.target.value);list.current!.scrollTop=0}}/></label>
        {!!tags.length&&<select aria-label="Tunniste" value={tag} onChange={e=>{filter(e.target.value);list.current!.scrollTop=0}}>
          <option value="">Kaikki</option>{tags.map(k=><option key={k} value={k}>{k}</option>)}
        </select>}
      </div>
      <div className="pick-rows" ref={list}>
        <small>{note}</small>
        {visible.map(r=><div key={r.key} className="card-pick-row" role="group" aria-label={r.title+(r.detail?' · '+r.detail:'')}>
          <div className="pick-title" style={{'--accent':r.tone} as React.CSSProperties}>{r.icon}<span>{r.title}</span>{r.detail&&<small>{r.detail}</small>}</div>
          <div className="pick-items">{r.items.map(o=><Choice key={o.source} item={o} selected={selected.includes(o.source)}
            existing={existing.has(o.source)} toggle={toggle}/>)}</div>
        </div>)}
        {!visible.length&&<p>Ei osumia. <button className="textbtn" onClick={()=>{filter('');search('')}}>Näytä kaikki</button></p>}
      </div>
    </>}
    <footer>
      <button className="textbtn" onClick={close}>Peruuta</button>
      <span role="status">{selected.length} valittu</span>
      <button className="primary" disabled={!selected.length} onClick={()=>accept(applyPicks(m,selected,opts))}>OK</button>
    </footer>
  </Sheet>
}
