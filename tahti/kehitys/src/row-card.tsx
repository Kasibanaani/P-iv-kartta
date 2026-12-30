import {useEffect,useRef,useState} from 'react'
import {ChevronDown,Ellipsis,Minus,Plus,Trash2} from 'lucide-react'
import type {Data,Node} from './tree.ts'
import {type Day,dateLabel,range} from './model.ts'
import {type LogLine,type RowField,atStep,steps,fits,lineKey,writeLines,specIssue} from './rows.ts'
import {SymbolIcon} from './history.tsx'
import {Sheet} from './ui.tsx'
import {Wheel} from './duration-ui.tsx'
import {ScrubInput,useScrub} from './use-scrub.tsx'

const display=(n:number)=>String(n).replace('.',',')
const unit=(f:RowField,v:number)=>v===1&&f.unit==='toistoa'?'toisto':f.unit||(f.label==='Arvo'?'':f.label)
const valueText=(f:RowField,v:number)=>(display(v)+' '+unit(f,v)).trim()
const title=(spec:{name:string},i:number)=>spec.name+' '+(i+1)

function FieldPicker({f,name,current,previous,save,close}:{
  f:RowField,name:string,current?:number,previous?:number,save:(v?:number)=>void,close:()=>void
}){
  const suggested=current==null&&previous!=null&&fits(f,previous)?previous:undefined
  const initial=current??suggested??(f.method!=='number'?f.min:undefined)
  const [text,set]=useState(initial==null?'':display(initial))
  const value=Number(text.replace(',','.'))
  const valid=/^-?(?:\d+[.,]?\d*|[.,]\d+)$/.test(text.trim())&&fits(f,value)
  const last=steps(f),index=valid?Math.max(0,Math.min(last,Math.round((value-f.min)/f.step))):0
  const pick=(k:number)=>set(display(atStep(f,k)))
  const input=useRef<HTMLInputElement>(null)
  useEffect(()=>{
    if(f.method==='number'){input.current?.focus();input.current?.select()}
  },[f.method])
  return <Sheet className="duration-sheet" title={name+' · '+f.label} close={close}>
    <form className="row-picker" aria-label={f.label} onSubmit={e=>{e.preventDefault();e.stopPropagation();if(valid)save(value)}}>
      {f.method==='wheel'?<div className="wheels">
        <Wheel value={index} max={last} label={f.label} valueAt={i=>atStep(f,i)} onChange={pick}/>
        <b>{f.unit}</b>
      </div>:<>
        <div className="row-stepper">
          <button type="button" className="plain" aria-label="Vähennä" disabled={valid&&!index} onClick={()=>pick(Math.max(0,index-1))}><Minus size={19}/></button>
          <ScrubInput ref={input} name="value" aria-label={f.label} type="text" inputMode="decimal" autoComplete="off" value={text}
            bounds={{...f,max:atStep(f,last)}} apply={v=>set(display(v))} comma
            onChange={e=>set(e.target.value)} onFocus={e=>e.currentTarget.select()} aria-invalid={!!text&&!valid}/>
          {f.unit&&<b>{f.unit}</b>}
          <button type="button" className="plain" aria-label="Lisää" disabled={index>=last} onClick={()=>pick(valid?index+1:0)}><Plus size={19}/></button>
        </div>
        {f.method==='slider'&&<input type="range" min={f.min} max={atStep(f,last)} step={f.step} value={atStep(f,index)}
          style={{'--ratio':100*index/last+'%'} as React.CSSProperties} aria-label={f.label+' · liukusäädin'} onChange={e=>set(display(e.target.valueAsNumber))}/>}
      </>}
      <small role="status">{suggested!=null&&value===suggested?'Edellinen arvo · ':''}
        {display(f.min)}–{display(atStep(f,last))} {f.unit} · askel {display(f.step)}</small>
      {text&&!valid&&<small role="alert">Tarkista luku, rajat ja askel.</small>}
      <div className="line">
        {current!=null&&<button type="button" className="textbtn" onClick={()=>save()}>Tyhjennä</button>}
        <button type="submit" className="primary" disabled={!valid}>Valmis</button>
      </div>
    </form>
  </Sheet>
}

function RowCell({f,name,value,prior,open,save}:{f:RowField,name:string,value?:number,
  prior:()=>number|undefined,open:()=>void,save:(v:number)=>void}){
  const {preview,grip}=useScrub({min:f.min,max:atStep(f,steps(f)),step:f.step,value,save,tap:open,initial:()=>{
    const v=prior()
    return v!=null&&fits(f,v)?v:undefined
  }})
  const shown=preview??value
  return <button type="button" className="row-cell" {...grip} onClick={open}
    aria-label={name+' · '+f.label+' · '+(shown==null?'Tyhjä':display(shown)+' '+f.unit)}>
    {shown==null?<span>{f.label}</span>:<><b>{display(shown)}</b> {unit(f,shown)}</>}
  </button>
}

type Props={s:Data,n:Node,date:string,period:number,focus?:()=>void,update:(d:Day)=>void,extra?:React.ReactNode}
export function RowCard({s,n,date,period,focus,update,extra}:Props){
  const spec=n.rowSpec!,day=s.days[date]??{},lines=day.rows?.[n.id]??[]
  const [collapsed,fold]=useState(false)
  const [detail,show]=useState<string>()
  const [remove,ask]=useState<string>()
  const [edit,pick]=useState<{row:string,field:string}>()
  const [added,mark]=useState<string>()
  const last=useRef<HTMLDivElement>(null)
  const previous=period>1?range(date,period).slice(0,-1).reverse().flatMap(k=>{
    const past=s.days[k]?.rows?.[n.id]
    return past?.length?[{date:k,lines:past}]:[]
  }):[]
  const countText=(count:number)=>count+' '+(count===1?spec.name.toLocaleLowerCase('fi'):n.field?.unit??'')
  const available=!!lines.length||!!previous.length
  const expanded=available&&!collapsed
  const index=lines.findIndex(row=>row.id===edit?.row),field=spec.fields.find(f=>f.id===edit?.field)
  const issue=specIssue(n)
  useEffect(()=>{
    if(added&&last.current){
      const timeout=setTimeout(()=>last.current?.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}),195)
      return ()=>clearTimeout(timeout)
    }
  },[added])
  function commit(next:LogLine[]){
    focus?.()
    update(writeLines(day,n.id,next))
  }
  function add(){
    const id=lineKey()
    fold(false);show(undefined);ask(undefined);mark(id)
    commit([...lines,{id,values:{}}])
  }
  function saveCell(row:LogLine,f:RowField,value?:number){
    if(issue||value!=null&&!fits(f,value))return
    const values={...row.values}
    if(value==null)delete values[f.id]
    else values[f.id]=value
    commit(lines.map(line=>line===row?{...line,values}:line))
    pick(undefined)
  }
  function prior(f:RowField,before:number){
    if(!f.suggest)return
    for(let i=before-1;i>=0;i--){
      const v=lines[i].values[f.id]
      if(v!=null)return v
    }
    for(const k of Object.keys(s.days).filter(k=>k<date).sort().reverse()){
      const list=s.days[k].rows?.[n.id]
      if(!list)continue
      for(let i=list.length-1;i>=0;i--){
        const v=list[i].values[f.id]
        if(v!=null)return v
      }
    }
  }
  function cell(row:LogLine,i:number,f:RowField){
    return <RowCell key={f.id} f={f} name={title(spec,i)} value={row.values[f.id]} prior={()=>prior(f,i)}
      open={()=>pick({row:row.id,field:f.id})} save={v=>saveCell(row,f,v)}/>
  }
  return <div className="row-card" role="group" aria-label={n.label} data-open={expanded}>
    <div className="row-head">
      <button type="button" className="row-fold" aria-expanded={expanded} disabled={!available}
        aria-label={(expanded?'Sulje rivit · ':'Avaa rivit · ')+n.label} onClick={()=>{fold(expanded);ask(undefined)}}>
        <span className="row-card-symbol"><SymbolIcon n={n} t={s.tree} size={19}/></span>
        <strong>{n.label}</strong>
        {!!lines.length&&<b aria-live="polite">{lines.length}</b>}
        {available&&<ChevronDown size={20}/>}
      </button>
      <button type="button" className="row-plus" aria-label={'Lisää rivi · '+n.label} disabled={!!issue} onClick={add}><Plus size={23}/></button>
    </div>
    <div className="row-reveal" inert={!expanded} aria-hidden={!expanded}>
      <div>
        {previous.length>0&&<div className="row-date">{dateLabel(date)} · {countText(lines.length)}</div>}
        {lines.map((row,i)=><div className="row-enter" key={row.id} data-new={row.id===added} ref={row.id===added?last:undefined}>
          <div>
            <div className="row-values" data-single={spec.fields.length===1}>
              <small>{title(spec,i)}</small>
              {spec.fields.slice(0,2).map(f=>cell(row,i,f))}
              <button type="button" className="row-more" aria-label={title(spec,i)+' · Lisätiedot'} aria-expanded={detail===row.id}
                onClick={()=>{show(detail===row.id?undefined:row.id);ask(undefined)}}><Ellipsis size={19}/></button>
            </div>
            {detail===row.id&&<div className="row-detail">
              {spec.fields.slice(2).map(f=><div key={f.id} className="row-pair"><small>{f.label}</small>{cell(row,i,f)}</div>)}
              <div className="line">
                <button type="button" className="textbtn" onClick={()=>{
                  if(remove!==row.id){ask(row.id);return}
                  commit(lines.filter(item=>item!==row));ask(undefined);show(undefined)
                }}><Trash2 size={15}/>{remove===row.id?'Vahvista poisto':'Poista rivi'}</button>
                {remove===row.id?<button className="textbtn" onClick={()=>ask(undefined)}>Peruuta</button>:extra}
              </div>
            </div>}
          </div>
        </div>)}
        {expanded&&previous.map(past=><div className="row-past" key={past.date}>
          <div className="row-date">{dateLabel(past.date)} · {countText(past.lines.length)}</div>
          {past.lines.map((line,i)=><div key={line.id}>
            <small>{title(spec,i)}</small>
            <span>{spec.fields.map(f=>line.values[f.id]==null?f.label+' –':valueText(f,line.values[f.id])).join(' · ')}</span>
          </div>)}
        </div>)}
      </div>
    </div>
    {edit&&index>=0&&field&&!issue&&<FieldPicker key={edit.row+field.id} name={title(spec,index)} f={field}
      current={lines[index].values[field.id]} previous={prior(field,index)} close={()=>pick(undefined)} save={v=>saveCell(lines[index],field,v)}/>}
  </div>
}
