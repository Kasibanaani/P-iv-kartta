import {active,children,panels,treeNode,type Tree} from './tree.ts'
import {viewList,type View} from './views.ts'

// Siirrot ja mitat voi tallentaa erikseen puhelimelle. Sisältö on aina sama.
export type Position={id:string,frame?:string,w:number,h:number,line?:boolean}
export type Tile=Position&{
  kind:'frame'|'card'|'form'|'hero'|'trends'|'goals'|'tracking'
  ref?:string,title?:string,conditional?:boolean,readOnly?:boolean
}
export type Board={items:Tile[],phone?:Position[]}
export const spans=[6,7.5,10,12,15,20,24,30,36,40,45,60]
export const spanNames=['1/10','1/8','1/6','1/5','1/4','1/3','40 %','1/2','60 %','2/3','3/4','Koko']
export const levels=['Painike','Pieni','Keskikoko','Suuri']
export const canShrink=(x:Tile)=>x.kind==='form'||x.kind==='card'
export const minSpan=(x:Tile)=>x.kind==='hero'||x.kind==='tracking'?60:
  x.kind==='frame'?15:canShrink(x)&&x.h<2?6:15
export const widths=(x:Tile,width:number)=>{
  const min=x.kind==='frame'?238:!canShrink(x)?285:x.h===0?102:x.h===1?132:265
  const steps=width<640?[15,20,30,60]:spans
  return steps.filter(w=>w===60||w>=minSpan(x)&&width*w/60>=min+10)
}
export const fit=(x:Tile,width:number)=>widths(x,width).find(w=>w>=x.w)??60
export const cardTile=(id:string):Tile=>({id:'c:'+id,ref:id,kind:'card',w:10,h:1})
export const formTile=(id:string):Tile=>({id:'f:'+id,ref:id,kind:'form',w:6,h:0})
export const blocks:Record<'hero'|'trends'|'goals'|'tracking',Tile>={
  hero:{kind:'hero',id:'hero',w:60,h:2},
  trends:{kind:'trends',id:'trends',w:36,h:2},
  goals:{kind:'goals',id:'goals',w:24,h:2},
  tracking:{kind:'tracking',id:'tracking',w:60,h:2}
}
export function boardOf(t:Tree):Board{
  if(t.board)return t.board
  const items:Tile[]=[]
  // Vanhan näkymän järjestys ja itse valitut pikakuvakkeet säilyvät.
  // Sisäänrakennetut lomakkeet ovat valittavissa kuten muutkin.
  for(const panel of new Set(t.layout??panels)){
    if(panel==='hero'){
      items.push(blocks.hero)
      for(const v of viewList(t)){
        if(!v.manual&&(v.session||v.id.startsWith('view-')))items.push({...formTile(v.id),conditional:true})
      }
    }
    if(panel==='overview')items.push(blocks.trends,blocks.goals)
    if(panel==='areas')items.push(...children(t).map(n=>cardTile(n.id)))
    if(panel==='tracking')items.push(blocks.tracking)
  }
  if(!items.includes(blocks.tracking))items.push(blocks.tracking)
  return {items}
}
export function usable(t:Tree,tiles:Tile[]){
  const views=viewList(t)
  return tiles.filter(x=>{
    if(x.kind==='form')return views.some(v=>v.id===x.ref)
    if(x.kind==='card'){const n=treeNode(t,x.ref);return n&&active(t,n)}
    return true
  })
}
export function position({id,frame,w,h,line}:Position):Position{return {id,frame,w,h,line}}
export function arrange(board:Board,small:boolean):Tile[]{
  if(!small||!board.phone)return board.items
  const refs=new Map(board.items.map(x=>[x.id,x]))
  return board.phone.map(p=>({...refs.get(p.id)!,...position(p)}))
}
export function commitBoard(board:Board,tiles:Tile[],small:boolean):Board{
  if(!small&&!board.phone)return {items:tiles}
  // Säilytä toisen leveyden järjestys. Poistetun kehyksen lapset palaavat sivulle.
  const next=new Map(tiles.map(v=>[v.id,v]))
  const other:Tile[]=[]
  for(const prev of arrange(board,!small)){
    const x=next.get(prev.id)
    if(!x)continue
    other.push({...x,...position(prev),frame:tiles.some(t=>t.id===prev.frame)?prev.frame:undefined})
    next.delete(prev.id)
  }
  other.push(...next.values())
  return {items:small?other:tiles,phone:(small?tiles:other).map(position)}
}
export function onBoard(t:Tree,id:string){
  if(t.board)return t.board.items.some(x=>x.kind==='card'&&x.ref===id)
  const n=treeNode(t,id)
  return !!n&&!n.archived&&!n.parent&&(t.layout??panels).includes('areas')
}
export function toggleCard(t:Tree,id:string){
  const b=boardOf(t)
  const items=onBoard(t,id)?b.items.filter(x=>x.kind!=='card'||x.ref!==id):[...b.items,cardTile(id)]
  return {...t,board:commitBoard(b,items,false)}
}
export function removeTile(tiles:Tile[],id:string){
  const children=tiles.filter(x=>x.frame===id).map(x=>({...x,frame:undefined}))
  return tiles.flatMap(x=>x.id===id?children:x.frame===id?[]:[x])
}
export function moveTile(tiles:Tile[],id:string,frame?:string,before?:string){
  const item=tiles.find(x=>x.id===id)
  if(!item||before===id||frame&&(item.kind==='frame'||item.kind==='hero'||!tiles.some(x=>x.id===frame&&x.kind==='frame')))return tiles
  const rest=tiles.filter(x=>x.id!==id)
  const i=rest.findIndex(x=>x.id===before&&x.frame===frame)
  rest.splice(i<0?rest.length:i,0,{...item,frame})
  return rest
}
export function resizeTile(tiles:Tile[],id:string,w:number,h:number,width:number){
  const item=tiles.find(x=>x.id===id)!
  const group=tiles.filter(x=>x.frame===item.frame)
  // Vierekkäisten kehysten yhteinen reuna, esim. 60/40 → 2/3 + 1/3.
  const i=group.indexOf(item)
  const pair=(x?:Tile)=>x&&['trends','goals','frame'].includes(x.kind)
  const left=group[i-1],right=group[i+1]
  const neighbor=pair(item)&&fit(item,width)!==w&&w<60&&[right,left].find(x=>
    pair(x)&&!(x===right?x.line:item.line)&&fit(x,width)+fit(item,width)===60&&widths(x,width).includes(60-w))
  return tiles.map(x=>x===item?{...item,w,h}:x===neighbor?{...x,w:60-w}:x)
}
export function validBoard(b:Board){
  if(!Array.isArray(b.items))return false
  const map=new Map(b.items.map(t=>[t.id,t]))
  const check=(list:Position[])=>Array.isArray(list)&&list.length===map.size&&new Set(list.map(x=>x.id)).size===list.length&&list.every(p=>{
    const t=map.get(p.id)
    return t&&typeof p.id==='string'&&spans.includes(p.w)&&Number.isInteger(p.h)&&p.h>=0&&p.h<=3&&
      (p.line===undefined||typeof p.line==='boolean')&&(p.frame===undefined||t.kind!=='frame'&&t.kind!=='hero'&&map.get(p.frame)?.kind==='frame')
  })
  return check(b.items)&&(!b.phone||check(b.phone))&&b.items.every(x=>
    (canShrink(x)?typeof x.ref==='string':x.kind==='frame'||Object.hasOwn(blocks,x.kind))&&
    (x.title===undefined||typeof x.title==='string')&&[x.conditional,x.readOnly].every(v=>v===undefined||typeof v==='boolean'))
}

// Asettelumuokkain ja lomakkeen pikavalinta käyttävät samaa paikkaa.
// Muutokset eivät nollaa aiemmin valittua kokoa tai kehystä.
export function setShortcut(t:Tree,v:View,show:boolean,conditional=true):Tree{
  const b=boardOf(t)
  const old=b.items.find(x=>x.kind==='form'&&x.ref===v.id)
  if(!old&&!show)return t
  const items=old?show?b.items.map(x=>x===old?{...old,conditional}:x):removeTile(b.items,old.id):
    [...b.items,{...formTile(v.id),conditional}]
  return {...t,board:commitBoard(b,items,false)}
}
