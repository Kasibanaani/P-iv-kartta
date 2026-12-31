import {commitBoard} from './board.ts'
import {spreadNames} from './spread.ts'
import {type Data,type Tree,rootOf,treeNode} from './tree.ts'
import {allInputs,type Input,descriptor,meterKeys} from './meters.ts'

// Removing a row never removes a record in days or silently changes a formula.
export function planRemoval(s:Data,selected:string[]){
  const t=s.tree,ids=new Set(selected)
  for(const n of t.nodes)if(n.source&&ids.has(n.source))ids.add(n.id)
  const keep=(id:string)=>!ids.has(id)
  const removed=t.nodes.filter(n=>!keep(n.id))
  const running=removed.find(n=>Object.values(s.days).some(d=>d.spans?.[n.id]?.some(sp=>sp.end==null)))
  if(running)throw Error('Pysäytä ensin ajanotto kortilta '+running.label+'.')
  const direct=(src:string)=>ids.has(src)||src.startsWith('row:')&&ids.has(src.split(':')[1])||Object.hasOwn(spreadNames,src.split(':')[0])&&ids.has(src.split(':')[1])||/^(value|time|avgtime|runs|done|visits|intent|score|total|target|rate):/.test(src)&&ids.has(src.slice(src.indexOf(':')+1))
  const tracks=new Set(t.tracking?.filter(c=>direct(c.source)||removed.some(n=>c.id==='quick-'+n.id)).map(c=>c.id))
  const uses=({source}:Input)=>direct(source)||source.startsWith('card:')&&tracks.has(source.slice(5))
  const rest=t.nodes.filter(n=>keep(n.id))
  const dependent=rest.filter(n=>n.calc&&allInputs(n.calc).some(uses))
  if(dependent.length)throw Error('Poista lähde ensin näistä laskuista tai valitse myös niiden rivit mukaan poistoon. '+dependent.map(n=>n.label).join(', '))
  const meter=meterKeys(s).map(k=>descriptor(s,k)).find(m=>allInputs(m).some(uses))
  if(meter)throw Error('Vaihda ensin lähde mittarissa '+meter.label+'.')
  const views=t.views?.map(v=>{
    if([v,...v.blocks].some(b=>b.rules?.some(r=>r.id&&ids.has(r.id))))throw Error('Vaihda ensin korttiin viittaava sääntö kirjausnäkymässä '+v.label+'.')
    const blocks=v.blocks.flatMap(b=>{
      if(!b.ids?.some(id=>ids.has(id)))return [b]
      const idsLeft=b.ids.filter(keep)
      // Empty plans filters otherwise expand to every planned activity.
      return idsLeft.length||b.base?[{...b,ids:idsLeft}]:[]
    })
    return {...v,session:v.session&&keep(v.session)?v.session:undefined,blocks}
  })
  const nodes=rest.map(n=>{
    if(n.secondary&&ids.has(n.secondary))n={...n,secondary:undefined}
    if(!n.parent||keep(n.parent))return n
    let parent:string|undefined=n.parent
    while(parent&&ids.has(parent))parent=treeNode(t,parent)?.parent
    return {...n,parent,tone:rootOf(t,n)}
  })
  const tree:Tree={...t,nodes,views,am:t.am.filter(keep),day:t.day.filter(keep),home:t.home.filter(keep),
    gridOrder:t.gridOrder?.filter(keep),tracking:t.tracking?.filter(c=>!tracks.has(c.id)),
    ringOrder:t.ringOrder?.filter(id=>!tracks.has(id)),ringBreaks:t.ringBreaks?.filter(id=>!tracks.has(id))}
  if(t.board)tree.board=commitBoard(t.board,t.board.items.filter(x=>x.kind!=="card"||keep(x.ref!)),false)
  return {tree,removed,trackCount:tracks.size}
}
