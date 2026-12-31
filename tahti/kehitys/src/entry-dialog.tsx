import {type ReactNode} from 'react'
import {useModal} from './ui.tsx'

// A change to several properties should form one undo step. Only Valmis commits
// the draft. The native modal keeps the grid inert and restores focus on close.
export function EntryDialog({title,close,apply,error,children,tools}:{
  title:string,close:()=>void,apply:()=>void,error?:string,children:ReactNode,tools?:ReactNode
}){
  const ref=useModal(true)
  function finish(){
    const invalid=ref.current?.querySelector<HTMLInputElement>('input[aria-invalid=true]')
    if(invalid){invalid.focus();return}
    if(!error){apply();close()}
  }
  return <dialog className="entry-dialog metric-form" ref={ref} aria-label={title}
    onKeyDown={e=>e.stopPropagation()} onCancel={e=>{e.preventDefault();close()}}
    onClick={e=>{if(e.target===ref.current)close()}}>
    <div className="entry-body">
      <header><h2>{title}</h2></header>
      <div className="entry-options">{children}</div>
      {error&&<div role="status" className="entry-error">{error}</div>}
      <footer>{tools}<button type="button" className="textbtn" onClick={close}>Peruuta</button>
        <button type="button" className="primary" disabled={!!error} onClick={finish}>Valmis</button>
      </footer>
    </div>
  </dialog>
}
