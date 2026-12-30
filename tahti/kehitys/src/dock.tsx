import {useLayoutEffect,useState} from 'react'
import {createPortal} from 'react-dom'

// The toolbar stays owned by the page (search, filters and active item).
export function Dock({children}:{children:React.ReactNode}){
  const [target,set]=useState<HTMLElement|null>(null)
  useLayoutEffect(()=>set(document.getElementById('page-actions')),[])
  return target?createPortal(children,target):null
}
