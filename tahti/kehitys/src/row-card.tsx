import {useState} from 'react'
import {ChevronDown,Ellipsis,Plus,Trash2} from 'lucide-react'
import {type Data,type Node,amountText,rawValue} from './tree.ts'
import {type Day,dateLabel,range,num,timeText} from './model.ts'
import {type RowField,atStep,steps,fits,specIssue,readyToAdd} from './rows.ts'
import {type EntryLine,readLines,saveLines,makeLine} from './series.ts'
import {type Draft,useDraft} from './entry-drafts.ts'
import {summaries} from './entries.ts'
import {SymbolIcon} from './history.tsx'
import {Sheet} from './ui.tsx'
import {FieldPicker} from './field-picker.tsx'
import {Glow,sliderBounds} from './controls.tsx'
import {fillStyle,useScrub} from './use-scrub.tsx'

const display=(n:number)=>String(n).replace('.',',')
const unit=(f:RowField,v:number)=>v===1&&f.unit==='toistoa'?'toisto':f.unit||(f.label==='Arvo'?'':f.label)
const valueText=(f:RowField,v:number)=>f.time?timeText(v,f):(display(v)+' '+unit(f,v)).trim()
const clockText=(time:string)=>'klo '+time.replace(':','.')
const pickedText=(n:Node,picks?:string[])=>n.options?.filter(o=>picks?.includes(o.id)).map(o=>o.label).join(', ')||'Valitse'

function RowCell({f,name,value,prior,open,save,free}:{
  f:RowField,name:string,value?:number,prior:()=>number|undefined,open:()=>void,save:(v:number)=>void,free:boolean
}){
  const max=free?f.max:atStep(f,steps(f))
  const {preview,grip}=useScrub({min:f.min,max,step:f.step,value,save,tap:open,initial:()=>{
    const v=prior()
    return v!=null&&fits(f,v)?v:undefined
  }})
  const shown=preview??value,fill=fillStyle(f.fill,shown,f)
  return <button type="button" className="row-cell" {...grip} onClick={open} data-level={!!fill} style={fill}
    aria-label={name+' · '+f.label+' · '+(shown==null?'Tyhjä':f.time?timeText(shown,f):display(shown)+' '+f.unit)}>
    {shown==null?<span>{f.label}{f.required?' *':''}</span>:f.time?<b className="row-time">{timeText(shown,f)}</b>:<><b>{display(shown)}</b> {unit(f,shown)}</>}
  </button>
}

function ChoicePicker({n,picks,close,save,clear}:{n:Node,picks?:string[],close:()=>void,save:(ids:string[])=>void,clear?:()=>void}){
  const [values,set]=useState(picks??[])
  return <Sheet title={n.label} close={close}>
    <div className="chips">{n.options?.map(o=><button type="button" key={o.id} aria-pressed={values.includes(o.id)}
      onClick={()=>n.multi?set(values.includes(o.id)?values.filter(id=>id!==o.id):[...values,o.id]):save([o.id])}>{o.label}</button>)}</div>
    <div className="line">{clear&&<button type="button" className="textbtn" onClick={clear}>Tyhjennä</button>}
      {n.multi&&<button type="button" className="primary" disabled={!values.length} onClick={()=>save(values)}>Valmis</button>}</div>
  </Sheet>
}
type Props={s:Data,n:Node,date:string,period:number,focus?:()=>void,update:(d:Day,saved?:()=>void)=>void,
  extra?:React.ReactNode,session?:number,preview?:boolean}
export function RowCard({s,n,date,period,focus,update,extra,session,preview}:Props){
  const day=s.days[date]??{},lines=readLines(n,day,date),multiField=n.control==='rows'
  const choice=n.kind==='choice',spec=multiField?n.rowSpec:undefined
  const stamp=n.showTime??!multiField,mode=n.control??n.kind
  const scale=sliderBounds(n)
  const fields:RowField[]=spec?.fields??[{id:'value',label:'Arvo',unit:n.field!.unit,time:n.field!.time,method:'number',
    min:scale.min,max:n.field!.max,step:mode==='amount'?n.amount||1:scale.step,summary:'last',fill:n.fill}]
  // A mode change must never conceal or replace old rows on a day with several entries.
  const single=!!spec?.single&&lines.length<=1
  const [draft,setDraft]=useDraft(JSON.stringify([date,n.id,mode,fields.map(f=>f.id)]),preview)
  const head:Draft=single?lines[0]??{values:{}}:draft
  const [expanded,fold]=useState(false),[more,expand]=useState(false)
  const [detail,show]=useState<string>(),[remove,ask]=useState<string>()
  const [edit,pick]=useState<{row?:string,field:string}>()
  const [pulse,animate]=useState(0)
  const previous=expanded&&period>1?range(date,period).slice(0,-1).reverse().flatMap(k=>{
    const list=readLines(n,s.days[k]??{},k)
    return list.length?[{date:k,lines:list}]:[]
  }):[]
  const title=(i:number)=>(spec?.name??'Havainto')+' '+(i+1)
  const row=edit?.row?lines.find(o=>o.id===edit.row):undefined
  const field=fields.find(f=>f.id===edit?.field)
  const issue=specIssue(n)
  const valid=multiField?readyToAdd(fields,head.values):
    choice?!!head.picks?.length&&head.picks.every(id=>n.options?.some(o=>o.id===id)):
    head.values.value>=fields[0].min&&head.values.value<=fields[0].max
  function commit(next:EntryLine[],saved?:()=>void){
    focus?.()
    update(saveLines(n,day,date,next),saved)
  }
  function add(){
    if(!valid||issue||single)return
    const values=Object.fromEntries(fields.filter(f=>head.values[f.id]!=null).map(f=>[f.id,head.values[f.id]]))
    commit([...lines,makeLine(n,date,{...draft,values},session)],()=>{
      setDraft();animate(v=>v+1);expand(false)
    })
  }
  function change(line:EntryLine|undefined,f:RowField,value?:number,picks?:string[]){
    if(issue||multiField&&value!=null&&!fits(f,value))return
    const values={...(line??head).values}
    if(value==null)delete values[f.id]
    else values[f.id]=value
    if(line)commit(lines.map(l=>l===line?{...l,values,picks}:l))
    else if(single)commit(Object.keys(values).length?[lines[0]?{...lines[0],values}:makeLine(n,date,{values})]:[])
    else setDraft({values,picks})
    pick(undefined)
  }
  function prior(f:RowField,line?:EntryLine){
    if(!f.suggest)return
    for(let i=(line?lines.indexOf(line):single?0:lines.length)-1;i>=0;i--){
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
  function cell(f:RowField,line?:EntryLine){
    const value=(line??head).values[f.id],name=line?title(lines.indexOf(line)):n.label
    const open=()=>pick({row:line?.id,field:f.id})
    const save=(v:number)=>change(line,f,v)
    if(choice)return <button type="button" key={f.id} className="row-cell" onClick={open}
      aria-label={name+' · Valinta'}>{pickedText(n,(line??head).picks)}</button>
    if(!line&&mode==='slider')return <Glow key={f.id} compact n={n} t={s.tree} value={value}
      focus={()=>focus?.()} save={save} exact={open}/>
    return <RowCell key={f.id} f={f} name={name} value={value} prior={()=>prior(f,line)}
      free={!multiField} open={open} save={save}/>
  }
  const extraFields=fields.slice(2)
  const hasOptional=extraFields.some(f=>!f.required)
  const visible=extraFields.filter(f=>f.required||more)
  function otherFields(line?:EntryLine){
    return (line?extraFields:visible).map(f=><div key={f.id} className="row-pair"><small>{f.label}</small>{cell(f,line)}</div>)
  }
  const total=rawValue(n,day)
  const current=(row??head).values
  const clearable=!row||multiField&&!field?.required&&Object.keys(current).length>1
  return <div className="row-card" role="group" aria-label={n.label} data-open={expanded}>
    <div className="row-head" data-fields={Math.min(2,fields.length)} data-many={hasOptional}>
      <button type="button" className="row-fold" aria-expanded={expanded}
        aria-label={(expanded?'Sulje rivit · ':'Avaa rivit · ')+n.label} onClick={()=>{fold(!expanded);ask(undefined)}}>
        <span className="row-card-symbol"><SymbolIcon n={n} t={s.tree} size={19}/></span>
        <strong>{n.label}</strong>
        {!single&&<b key={pulse} data-pulse={pulse>0} aria-live="polite">{lines.length}</b>}
        <ChevronDown size={16}/>
      </button>
      {fields.slice(0,2).map(f=>cell(f))}
      {hasOptional&&<button type="button" className="row-more" aria-label={'Lisätiedot · '+n.label}
        aria-expanded={more}
        onClick={()=>expand(!more)}><Ellipsis size={18}/></button>}
      {!single&&<button type="button" className="row-plus" aria-label={'Lisää rivi · '+n.label}
        disabled={!!issue||!valid} onClick={add}><Plus size={22}/></button>}
    </div>
    {visible.length>0&&<div className="row-detail">{otherFields()}</div>}
    <div className="row-reveal" inert={!expanded} aria-hidden={!expanded}>
      <div>
        {expanded&&<>
          <div className="line row-summary">
            <small>{n.repeat?summaries[n.repeat]+(total==null?'': ' · '+(n.repeat==='count'?num(total):amountText(n,total))):
              single?'Yksi kirjaus':lines.length===1?'1 '+spec!.name.toLocaleLowerCase('fi'):lines.length+' '+n.field!.unit}</small>
            {!single&&Object.keys(draft.values).length>0&&<button className="textbtn" type="button" onClick={()=>setDraft()}>Tyhjennä syöttö</button>}
            {extra}
          </div>
          {!single&&lines.slice().reverse().map((line,j)=>{
            const i=lines.length-1-j,open=detail===line.id
            return <div key={line.id}>
              <div className="row-values" data-single={fields.length===1}>
                <small>{stamp&&line.time?clockText(line.time):title(i)}</small>
                {fields.slice(0,2).map(f=>cell(f,line))}
                <button type="button" className="row-more" aria-label={title(i)+' · Lisätiedot'} aria-expanded={open}
                  onClick={()=>{show(open?undefined:line.id);ask(undefined)}}><Ellipsis size={19}/></button>
              </div>
              {open&&<div className="row-detail">
                {otherFields(line)}
                {stamp&&<label className="line">Kellonaika<input type="time" aria-label={title(i)+' · Kellonaika'} value={line.time??''}
                  onChange={e=>{const time=e.target.value;if(time)commit(lines.map(l=>l===line?{...l,time}:l))}}/></label>}
                <div className="line">
                  <button type="button" className="textbtn" onClick={()=>{
                    if(remove!==line.id){ask(line.id);return}
                    commit(lines.filter(item=>item!==line));ask(undefined);show(undefined)
                  }}><Trash2 size={15}/>{remove===line.id?'Vahvista poisto':'Poista rivi'}</button>
                  {remove===line.id&&<button type="button" className="textbtn" onClick={()=>ask(undefined)}>Peruuta</button>}
                </div>
              </div>}
            </div>
          })}
          {previous.map(past=><div className="row-past" key={past.date}>
            <div className="row-date">{dateLabel(past.date)} · {past.lines.length}</div>
            {past.lines.slice().reverse().map((line,j)=><div key={line.id}>
              <small>{stamp&&line.time?clockText(line.time):title(past.lines.length-1-j)}</small>
              <span>{choice?pickedText(n,line.picks):fields.map(f=>line.values[f.id]==null?f.label+' –':valueText(f,line.values[f.id])).join(' · ')}</span>
            </div>)}
          </div>)}
        </>}
      </div>
    </div>
    {edit&&field&&(!edit.row||row)&&!issue&&(choice?
      <ChoicePicker n={n} picks={(row??head).picks} close={()=>pick(undefined)}
        clear={!row&&head.picks?.length?()=>change(undefined,field):undefined}
        save={ids=>change(row,field,n.options!.filter(o=>ids.includes(o.id)).reduce((v,o)=>v+o.value,0),ids)}/>:
      <FieldPicker key={edit.row+':'+field.id} name={row?title(lines.indexOf(row)):n.label} f={field}
        current={current[field.id]} previous={prior(field,row)} free={!multiField} canClear={clearable}
        close={()=>pick(undefined)} save={v=>change(row,field,v)}/>)}
  </div>
}
