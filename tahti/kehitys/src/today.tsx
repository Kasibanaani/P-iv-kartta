import {useEffect,useLayoutEffect,useMemo,useRef,useState,type RefObject} from 'react'
import {ArrowDown,ArrowUp,Check,ChevronRight,Columns2,GripVertical,PanelTop,Plus,Settings2,Trash2,Undo2,X} from 'lucide-react'
import {active,isBlank,type Tree} from './tree.ts'
import {viewList,matches,resolve} from './views.ts'
import {ViewIcon} from './view-editor.tsx'
import {timed} from './duration.ts'
import {hhmm} from './entries.ts'
import {ringIds} from './rings.ts'
import {useClock} from './controls.tsx'
import {PageCards,Sheet,colors} from './ui.tsx'
import {SymbolIcon} from './history.tsx'
import {rootOf} from './tree.ts'
import {arrange,blocks,boardOf,canShrink,cardTile,commitBoard,fit,formTile,levels,moveTile,removeTile,resizeTile,spanNames,spans,usable,widths,type Tile} from './board.ts'
import {TileContent,tileLabel,type TodayProps} from './board-content.tsx'
import {useBoardDrag} from './board-drag.ts'

const phoneQuery='(max-width:680px), (pointer:coarse) and (max-width:959px) and (max-height:550px)'
function usePhone(){
  const [small,set]=useState(()=>matchMedia(phoneQuery).matches)
  useEffect(()=>{
    const screen=matchMedia(phoneQuery)
    const update=()=>set(screen.matches)
    screen.addEventListener('change',update)
    return ()=>screen.removeEventListener('change',update)
  },[])
  return small
}
function useWidth(ref:RefObject<HTMLDivElement|null>){
  const [width,set]=useState(window.innerWidth)
  useLayoutEffect(()=>{
    const node=ref.current!
    const update=()=>set(node.clientWidth)
    const observer=new ResizeObserver(update)
    observer.observe(node);update()
    return ()=>observer.disconnect()
  },[ref])
  return width
}
type Tools={
  add:(frame?:string)=>void, settings:(x:Tile,w:number)=>void,
  begin:ReturnType<typeof useBoardDrag>['begin'],moving?:string,
  step:(x:Tile,d:number)=>void
}
type GridProps={p:TodayProps,items:Tile[],tools?:Tools,frame?:string}
function TileGrid({p,items,frame,tools}:GridProps){
  const ref=useRef<HTMLDivElement>(null)
  const width=useWidth(ref)
  const here=items.filter(x=>x.frame===frame)
  return <div ref={ref} className="tile-grid" data-frame={frame}>
    <PageCards items={here} columns={Math.max(1,Math.floor(width/136))}
      immediate={!!tools} compact={here.filter(x=>x.h===0).length}>{x=>{
      const label=tileLabel(p.store.tree,x)
      const group=x.kind==='frame'
      const span=fit(x,width)
      const grow=x.kind!=='hero'&&x.kind!=='tracking'
      return <div key={x.id} data-tile={x.id} data-kind={x.kind} data-level={x.h} data-moving={tools?.moving===x.id}
        className="board-tile" style={{gridColumn:(x.line?'1 / ':'')+'span '+(span*2)}}>
        <div className="tile-shell">
          {tools&&<div className="tile-tools">
            <button type="button" className="move-tile" aria-label={'Siirrä · '+label} title="Vedä tai siirrä nuolinäppäimillä"
              onPointerDown={e=>tools.begin(e,x)} onKeyDown={e=>{
                if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return
                e.preventDefault();tools.step(x,e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1)
              }}><GripVertical size={18}/><span>{spanNames[spans.indexOf(span)]}</span></button>
            {group&&<button aria-label={'Lisää sisältöä · '+label} onClick={()=>tools.add(x.id)}><Plus size={18}/></button>}
            <button aria-label={'Asettelu · '+label} onClick={()=>tools.settings(x,width)}><Settings2 size={17}/></button>
          </div>}
          {group?<section className="card board-frame">
            {x.title&&<h2>{x.title}</h2>}
            <TileGrid {...{p,items,tools}} frame={x.id}/>
            {tools&&!items.some(y=>y.frame===x.id)&&<button className="empty-frame" onClick={()=>tools.add(x.id)}>
              <Plus size={18}/>Lisää tai vedä tähän</button>}
          </section>:<div className="tile-content" inert={!!tools}>
            <TileContent key={p.date} p={p} x={x}/>
          </div>}
          {tools&&grow&&<button className="size-tile" aria-label={'Muuta kokoa · '+label} title="Muuta kokoa vetämällä kulmasta"
            onPointerDown={e=>tools.begin(e,x,true)} onClick={e=>{if(e.detail===0)tools.settings(x,width)}}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 15 15 5M11 15l4-4"/></svg>
          </button>}
        </div>
      </div>
    }}</PageCards>
  </div>
}

function available(p:TodayProps,items:Tile[]){
  const t=p.store.tree
  const ids=ringIds(t)
  const hasTrack=t.tracking?.some(c=>!c.id.startsWith('quick-')&&!ids.includes(c.id))
  return usable(t,items).filter(x=>x.kind!=='tracking'||hasTrack)
}
export function Today({p}:{p:TodayProps}){
  const small=usePhone(),t=p.store.tree
  const tiles=useMemo(()=>available(p,arrange(boardOf(t),small)),[t,small])
  const now=useClock(tiles.some(x=>x.conditional),30000)
  const ctx={store:p.store,date:p.date,time:hhmm(now)}
  const forms=viewList(t)
  const visible=tiles.filter(x=>{
    if(!x.conditional)return true
    const v=forms.find(v=>v.id===x.ref)
    return v&&matches(v,ctx)&&(!v.hideDone||resolve(v,ctx,forms).some(r=>r.n))
  })
  const items=visible.filter(x=>x.kind!=='frame'||visible.some(c=>c.frame===x.id))
  if(!items.length)return <section className="card"><h2>Oma päivä</h2><p className="sub">Lisää sisältöä yläreunan kynästä.</p></section>
  return <TileGrid p={p} items={items}/>
}

function AddTile({p,items,frame,create,close,add}:{create?:boolean,p:TodayProps,items:Tile[],frame?:string,close:()=>void,add:(x:Tile)=>void}){
  const [tab,select]=useState<'card'|'form'|'frame'|'extra'>(create?'frame':'card')
  const [title,name]=useState(''),[search,filter]=useState('')
  const t=p.store.tree
  const cards=t.nodes.filter(n=>active(t,n))
  const forms=viewList(t)
  const match=(s:string)=>s.toLocaleLowerCase('fi').includes(search.toLocaleLowerCase('fi').trim())
  const rows=tab==='card'?cards.map(n=>({
    x:{...cardTile(n.id),h:isBlank(n)?1:2,w:isBlank(n)?12:20},
    label:n.label,icon:<span style={{color:colors[rootOf(t,n)]}}><SymbolIcon t={t} n={n} size={19}/></span>,
    note:timed(t,n)?'Ajanotto':n.calc?'Laskettu':undefined
  })):tab==='form'?forms.map(v=>({x:formTile(v.id),label:v.label,icon:<ViewIcon name={v.icon}/>,note:undefined})):
    available(p,Object.values(blocks)).filter(x=>!frame||x.kind!=='hero').map(x=>({x,label:tileLabel(t,x),icon:<PanelTop size={19}/>,note:undefined}))
  const list=rows.filter(r=>match(r.label))
  return <Sheet title={frame?'Lisää kehykseen':'Lisää Tänään-sivulle'} close={close} className="board-sheet">
    <div className="chips board-options">
      {(['card','form','frame','extra'] as const).map((v,i)=>frame&&v==='frame'?null:<button key={v} aria-pressed={tab===v}
        onClick={()=>{select(v);filter('')}}>{['Kortit','Lomakkeet','Kehys','Koosteet'][i]}</button>)}
    </div>
    {tab==='frame'?<div className="tile-fields">
      <label>Otsikko (valinnainen)<input autoFocus value={title} maxLength={70} placeholder="Esim. Aamun rutiinit" onChange={e=>name(e.target.value)}/></label>
      <button className="primary" onClick={()=>add({id:'group-'+crypto.randomUUID(),title:title.trim(),kind:'frame',w:30,h:1})}><Plus size={17}/>Luo kehys</button>
    </div>:<>
      {rows.length>5&&<input className="log-search" type="search" aria-label="Hae lisättävää" value={search} placeholder="Hae nimellä" onChange={e=>filter(e.target.value)}/>}
      <div className="tile-list">{list.map(({x,label,icon,note})=>{
        const old=items.find(a=>a.id===x.id)
        const same=old&&old.frame===frame
        return <button className="listrow" key={x.id} aria-label={(same?'Valittu':old?'Siirrä':'Lisää')+' · '+label} disabled={same}
          onClick={()=>add({...old??x,frame})}>{icon}<strong>{label}</strong><small className="push">{old?same?'Lisätty':'Siirrä':note}</small>
          {same?<Check size={17}/>:old?<ChevronRight size={17}/>:<Plus size={17}/>}</button>
      })}</div>
      {!list.length&&<p className="sub">{search?'Ei hakutuloksia.':tab==='card'?'Luo ensin kortti Seurattavat-sivulla. Voit lisätä myös lomakkeen tai tyhjän kehyksen.':'Ei lisättävää.'}</p>}
    </>}
  </Sheet>
}

function TileSettings({x,t,items,width,close,apply}:{x:Tile,t:Tree,items:Tile[],width:number,close:()=>void,apply:(tiles:Tile[],id?:string)=>void}){
  const [tile,update]=useState(x)
  const patch=(changes:Partial<Tile>)=>update({...tile,...changes})
  const frames=items.filter(v=>v.kind==='frame')
  const list=items.filter(v=>v.frame===tile.frame)
  const index=list.indexOf(x)
  const size=fit(tile,width)
  const finish=(d=0)=>{
    let next=items.map(v=>v===x?tile:v)
    if(tile.frame!==x.frame)next=moveTile(next,x.id,tile.frame)
    else if(d)next=moveTile(next,x.id,x.frame,list[index+(d<0?-1:2)]?.id)
    else if(x.w!==tile.w||x.h!==tile.h)
      next=resizeTile(items,x.id,size,tile.h,width).map(v=>v.id===x.id?{...tile,w:size}:v)
    apply(next,x.id)
  }
  return <Sheet className="board-sheet" title={tileLabel(t,x)} close={close}>
    <div className="tile-fields">
      {(x.kind==='frame'||x.kind==='trends'||x.kind==='goals')&&<label>Otsikko<input value={tile.title??''} maxLength={70}
        placeholder={x.kind==='frame'?'Ei otsikkoa':tileLabel(t,{...x,title:undefined})} onChange={e=>patch({title:e.target.value||undefined})}/></label>}
      {x.kind!=='hero'&&x.kind!=='tracking'&&<>
        <div><h4>{canShrink(x)?'Esitystapa':'Korkeus'}</h4>
          <div className="chips">{levels.map((text,h)=>!canShrink(x)&&h===0?null:<button key={h} aria-pressed={tile.h===h} onClick={()=>patch({h})}>{text}</button>)}</div></div>
        <div><h4>Leveys</h4>
          <div className="chips">{widths(tile,width).map(w=><button key={w} aria-pressed={size===w} onClick={()=>patch({w})}>{spanNames[spans.indexOf(w)]}</button>)}</div></div>
        <label className="tile-check"><input type="checkbox" checked={!!tile.line} onChange={e=>patch({line:e.target.checked})}/>Aloita uusi rivi</label>
      </>}
      {x.kind==='card'&&tile.h>1&&<label className="tile-check"><input type="checkbox" checked={!!tile.readOnly} onChange={e=>patch({readOnly:e.target.checked})}/>Näytä vain yhteenveto ja kehitys</label>}
      {x.kind==='form'&&<label className="tile-check"><input type="checkbox" checked={!!tile.conditional} onChange={e=>patch({conditional:e.target.checked})}/>Noudata lomakkeen näkyvyysehtoja</label>}
      {x.kind!=='frame'&&x.kind!=='hero'&&frames.length>0&&<label>Sijainti<select value={tile.frame??''} onChange={e=>patch({frame:e.target.value||undefined})}>
        <option value="">Ilman kehystä</option>
        {frames.map((f,i)=><option key={f.id} value={f.id}>{f.title||'Kehys '+(i+1)}</option>)}
      </select></label>}
      {tile.frame===x.frame&&list.length>1&&<div className="board-pair">
        <button className="secondary" disabled={!index} onClick={()=>finish(-1)}><ArrowUp size={16}/>Aiemmaksi</button>
        <button className="secondary" disabled={index===list.length-1} onClick={()=>finish(1)}><ArrowDown size={16}/>Myöhemmäksi</button>
      </div>}
      <div className="board-pair">
        <button className="textbtn board-remove" onClick={()=>apply(removeTile(items,x.id))}><Trash2 size={16}/>{x.kind==='frame'?'Pura kehys':'Piilota sivulta'}</button>
        <button className="primary" onClick={()=>finish()}><Check size={16}/>Käytä</button>
      </div>
    </div>
  </Sheet>
}
export function BoardEditor({p,exit}:{p:TodayProps,exit:(t?:Tree)=>void}){
  const t=p.store.tree
  const [stack,setStack]=useState(()=>[boardOf(t)])
  const [dialog,open]=useState<{tile?:Tile,width?:number,frame?:string,create?:boolean}>()
  const [message,tell]=useState('')
  useEffect(()=>{
    if(stack.length===1)return
    const warn=(e:BeforeUnloadEvent)=>e.preventDefault()
    window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[stack.length])
  const small=usePhone()
  const board=stack.at(-1)!
  const items=arrange(board,small)
  const commit=(next:Tile[])=>{
    const b=commitBoard(board,next,small)
    setStack([...stack.slice(-39),b])
    tell('Asettelua muutettu')
  }
  const {root,preview,begin,apply}=useBoardDrag(items,commit)
  const close=()=>open(undefined)
  const tools:Tools={
    settings:(tile,width)=>open({tile,width}),add:frame=>open({frame}),begin,moving:preview?.id,
    step:(x,d)=>{
      const group=available(p,items).filter(y=>y.frame===x.frame),i=group.indexOf(x)
      if(!group[i+d])return
      apply(moveTile(items,x.id,x.frame,group[i+(d<0?-1:2)]?.id),x.id)
      tell(tileLabel(t,x)+', paikka '+(i+d+1)+' / '+group.length)
    }
  }
  // Dialogs stay bound to the committed tile, not a responsive preview copy.
  const selected=items.find(v=>v.id===dialog?.tile?.id)
  const finish=(tiles:Tile[],id?:string)=>{close();apply(tiles,id)}
  return <div className="shell board-editor">
    <div className="board-bar">
      <button className="plain" aria-label="Peruuta muokkaus" onClick={()=>exit()}><X size={21}/></button>
      <h2>Muokkaa näkymää</h2>
      <button className="plain" aria-label="Kumoa" disabled={stack.length===1} onClick={()=>{setStack(stack.slice(0,-1));tell('Muutos kumottu')}}><Undo2 size={19}/></button>
      <button className="primary" onClick={()=>exit({...t,board})}><Check size={17}/>Valmis</button>
    </div>
    <p className="board-intro">Siirrä kahvasta ja muuta kokoa oikeasta alakulmasta. {small?'Puhelimen':'Ison näytön'} asettelu tallentuu erikseen.</p>
    <div ref={root} className="board-canvas">
      <TileGrid p={p} items={available(p,preview?.tiles??items)} tools={tools}/>
      {!available(p,items).length&&<p className="card">Lisää ensimmäinen kortti, lomake tai kehys.</p>}
    </div>
    <div className="board-actions">
      <button className="primary" onClick={()=>open({})}><Plus size={19}/>Lisää sisältöä</button>
      <button className="secondary" onClick={()=>open({create:true})}>
        <Columns2 size={18}/>Uusi kehys</button>
    </div>
    <span className="board-announce" role="status">{message}</span>
    {dialog&&(selected?<TileSettings x={selected} t={t} items={items} width={dialog.width!} close={close} apply={finish}/>:
      <AddTile {...{p,items,close}} create={dialog.create} frame={dialog.frame} add={x=>finish([...items.filter(a=>a.id!==x.id),x],x.id)}/>)}
  </div>
}
