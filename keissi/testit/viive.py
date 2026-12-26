"""Keissin selaintyön toistomittaus. Aja python3 keissi/testit/viive.py [index.html ...]."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from taulukot import setup

# Same inputs for each revision. Include synchronous style/layout up to the
# updated cell, exclude browser frame scheduling and the async IndexedDB queue.
measure = """async()=>{
 const m=M();
 for(let i=0;i<60;i++)insertBox(m,{...box('Projektin työvaihe '+i,i%4),x:i%10*320,y:500+Math.floor(i/10)*230});
 draw();
 const flush=()=>document.body.offsetHeight;
 const median=async(count,work)=>{
  let ms=[];
  for(let i=0;i<count+4;i++){
   let start=performance.now();work(i);flush();
   if(i>=4)ms.push(performance.now()-start);
   await localQueue
  }
  return +ms.sort((a,b)=>a-b)[count>>1].toFixed(2)
 };
 let map=await median(25,i=>choose(m.nodes[i].id));
 let n=gridNew('','Mittaus'),s=n.book.tabs[0];
 s.rows=10000;s.cols=20;
 for(let r=0;r<s.rows;r++){let row=s.cells['r'+r]={};for(let c=0;c<19;c++)row[c]=r+c;row[19]='=A'+(r+1)+'+B'+(r+1)}
 persist();draw();await localQueue;
 const ctx=()=>document.querySelector('#gridFull .kGrid').ctx;
 let a=ctx();flush();
 let select=await median(41,i=>gridSelect(a,i%6,i%5));
 let scroll=await median(41,i=>{a.port.scrollTop=i*a.rh;gridPaint(a)});
 gridSelect(a,0,0);flush();
 let edit=await median(25,i=>{
  let c=ctx();c.input.value=''+(1000+i);c.input.dispatchEvent(new Event('input'));
  c.input.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));
  if(gridResult(ctx().g,i,19).value!==1001+2*i||ctx().u.r!==i+1)throw Error('Muokkaus')
 });
 return {map,select,scroll,edit}
}"""

# Include both a first Shift after a repaint and a repeated Shift on the same map.
appearance = """async()=>{
 const m=M();m.frames=[];m.nodes=[];m.placements=[];m.edges=[];
 for(let i=0;i<42;i++){
  let a=insertBox(m,{...box('Tehtävä '+i,i%5,'item'+i),x:i%7*410,y:Math.floor(i/7)*230});
  if(i%7)m.edges.push(arrow('item'+(i-1),a.id))
 }
 draw(true);
 function bench(fn,prepare=null,count=25){
  let a=[];
  for(let i=0;i<count+4;i++){
   if(prepare){prepare();document.body.offsetHeight}
   let t=performance.now();fn(i);document.body.offsetHeight;
   if(i>=4)a.push(performance.now()-t)
  }
  return +a.sort((a,b)=>a-b)[count>>1].toFixed(2)
 }
 let select=bench(i=>choose(m.nodes[i].id));sel='';draw();
 let toggle=()=>{shiftMode(true);document.body.offsetHeight;shiftMode(false)};
 let firstShift=bench(toggle,()=>draw(),9),shift=bench(toggle);
 let pan=bench(i=>{tx+=5;move()});
 let card=bench(i=>{details('item'+i);document.body.offsetHeight;done()});
 let items=[];
 for(let j=0;j<5;j++){
  let n=m.nodes[j];n.widgets=[];
  for(let i=0;i<4;i++){
   let k='r'+j+'x'+i;
   n.widgets.push({id:k,kind:'range',ref:m.id+':'+k,low:0,high:100,step:1,label:'Arvo '+i,
    local:{id:k,name:'Luku '+k,type:'number',value:35+i}})
  }
  items.push(nvRef(m,placeBy(n.id,m)))
 }
 db.views=[{id:'one',name:'Lukemat',pin:true,items},
  {id:'two',name:'Mittaus',pin:true,items:items.map(it=>({...it,id:uid()}))}];
 dirty=true;draw();persist();await localQueue;nvUse('one');
 let openView=bench(i=>nvUse(i%2?'one':'two'),null,13);
 nvUse('one');
 let refresh=bench(()=>nvShow(0),null,13);
 function slide(){
  let input=document.querySelector('.nvRange input');
  let ms=bench(i=>{input.value=i;nvWriteInput(input)},null,41);
  nvWriteInput(input,true);
  if(m.nodes[0].widgets[0].local.value!==44)throw Error('Säätimen arvo');
  return ms
 }
 let slider=slide();await localQueue;
 let result={select,firstShift,shift,pan,card,openView,refresh,slider};
 if(typeof nvGraphic==='function'){
  Object.assign(items[0],{plot:'donut',dataKey:'numbers:'});nvShow(0);
  result.withChart=slide();await localQueue;
  if(document.querySelector('.nvWheel b').textContent!=='155')throw Error('Kaavion summa')
 }
 return result
}"""

# --navigation times the layout algorithm separately from SVG work. Exercise
# switching and opening an editor without browser/network or storage delays.
navigation = """()=>{
 function bench(work,count=25){
  let times=[];
  for(let i=0;i<count+4;i++){
   let start=performance.now();
   work(i);document.body.offsetHeight;
   if(i>=4)times.push(performance.now()-start)
  }
  return +times.sort((a,b)=>a-b)[count>>1].toFixed(2)
 }
 let chain=mapOf('Ketju');
 for(let i=0;i<1000;i++){
  insertBox(chain,box('Vaihe '+i,i%4,'step'+i));
  if(i)chain.edges.push(arrow('step'+(i-1),'step'+i))
 }
 let arrange=bench(()=>layout(chain),9);
 if(chain.placements.some((p,i)=>i&&p.y<=chain.placements[i-1].y))throw Error('Rivijärjestys');
 let units=chain.placements.slice(0,200).map(p=>({id:p.id,x:0,y:0,w:240,h:80,nodes:[{x:0,y:0}]}));
 let arrows=chain.edges.slice(0,199).map(e=>[e.fromNode,e.toNode]);
 let reorder=bench(()=>placeUnits(units,arrows,'horiz'),9);
 if(units.some((u,i)=>i&&u.x<=units[i-1].x))throw Error('Vaakajärjestys');
 let m=M();
 m.frames=[];m.nodes=[];m.placements=[];m.edges=[];
 for(let i=0;i<200;i++){
  insertBox(m,{...box('Ruutu '+i,i%5,'card'+i),x:i%10*320,y:Math.floor(i/10)*230});
  if(i%10)m.edges.push(arrow('card'+(i-1),'card'+i))
 }
 draw(true);
 let select=bench(i=>choose('card'+i));
 let edit=bench(i=>{startInline('card'+i);document.body.offsetHeight;finishInline(true)},13);
 if(sel!=='card16'||inlineState||boxes.length!==200)throw Error('Valinta');
 return {arrange,reorder,select,edit}
}"""

if __name__ == '__main__':
    args = sys.argv[1:]
    if '--map' in args:
        args.remove('--map')
        measure = appearance
    if '--navigation' in args:
        args.remove('--navigation')
        measure = navigation
    with sync_playwright() as pw:
        for engine in os.getenv("BROWSERS", "chromium webkit").split():
            opts = {}
            if engine == 'chromium' and os.getenv('CHROMIUM'):
                opts.update(executable_path=os.environ['CHROMIUM'], args=['--disable-gpu'])
            browser = getattr(pw, engine).launch(**opts)
            for path in args or [Path(__file__).resolve().parents[1]/'index.html']:
                for w, h in [(390, 844), (1280, 800)]:
                    page, errors = setup(browser, w, h, Path(path).resolve())
                    print(engine, w, path, 'p50 ms', page.evaluate(measure), flush=True)
                    assert not errors, errors
                    page.close()
            browser.close()
