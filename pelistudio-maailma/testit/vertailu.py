"""WebKit-vertailu. Aja juuresta, BROWSER_PATH tarvittaessa."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os, statistics, time, sys
root=Path(__file__).resolve().parents[2]
with sync_playwright() as pw:
    b=pw.webkit.launch(executable_path=os.getenv("BROWSER_PATH") or None)
    for app in sys.argv[1:] or ['tuhkajaba','pelistudio-maailma']:
        p=b.new_page(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True)
        p.on('pageerror',lambda e:print(e))
        t=time.monotonic()
        p.goto((root/app/'index.html').as_uri(),timeout=180000)
        p.wait_for_function("document.getElementById('load').hidden",timeout=120000)
        init=round(time.monotonic()-t,2)
        p.evaluate("()=>{document.getElementById('go').click();document.querySelector('#body button.primary')?.click()}")
        result=p.evaluate("""async()=>{
          const gl=document.querySelector('#c').getContext('webgl2'),times=[];
          const info=gl.getExtension('WEBGL_debug_renderer_info');
          let last=performance.now();
          for(let i=0;i<24;i++){
            if(i===8)dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));
            await new Promise(r=>requestAnimationFrame(r));
            let t=performance.now();times.push(Math.round(t-last));last=t;
          }
          return {renderer:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'',times,size:[gl.drawingBufferWidth,gl.drawingBufferHeight],error:gl.getError()};
        }""")
        print(app, 'start',init, 'median_ms',statistics.median(result['times'][4:]),result,flush=True)
        p.close()
    b.close()
