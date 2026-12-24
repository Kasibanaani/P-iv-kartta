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

if __name__ == '__main__':
    with sync_playwright() as pw:
        for engine in os.getenv("BROWSERS", "chromium webkit").split():
            opts = {}
            if engine == 'chromium' and os.getenv('CHROMIUM'):
                opts.update(executable_path=os.environ['CHROMIUM'], args=['--disable-gpu'])
            browser = getattr(pw, engine).launch(**opts)
            for path in sys.argv[1:] or [Path(__file__).resolve().parents[1]/'index.html']:
                for w, h in [(390, 844), (1280, 800)]:
                    page, errors = setup(browser, w, h, Path(path).resolve())
                    print(engine, w, path, 'p50 ms', page.evaluate(measure), flush=True)
                    assert not errors, errors
                    page.close()
            browser.close()
