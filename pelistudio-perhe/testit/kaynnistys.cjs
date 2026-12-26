'use strict';
/* Kylmäkäynnistys uudessa selainprosessissa. Ensimmäiset värit luetaan itse
   WebGL-pinnasta ennen puskurin vaihtoa. HUD tai valikko ei voi läpäistä koetta. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {webkit,chromium}=require('playwright');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const url='http://127.0.0.1/P-iv-kartta/pelistudio-perhe/';
const wk=process.env.SELAIN==='webkit';
async function run(name,stall,offset){
  const browser=await (wk?webkit.launch():chromium.launch({executablePath:process.env.CHROMIUM||undefined,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}));
  try{
    const p=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true}),errors=[];
    p.setDefaultTimeout(180000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|INVALID_OPERATION/.test(m.text()))errors.push(m.text());});
    await p.route(url,r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}));
    await p.addInitScript(({stall,offset})=>{
      if(stall){
        const get=HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext=function(...args){
          if(args[0]==='webgl2'){
            const end=performance.now()+stall;
            while(performance.now()<end){} // hidas synkroninen alustus, selaimen oma kello
          }
          return get.apply(this,args);
        };
      }
      const request=window.requestAnimationFrame.bind(window);
      window.samples=[];
      window.requestAnimationFrame=fn=>request(ts=>{
        const app=window.PILVI,phase=app?.mode;
        if(fn.name!=='loop'||!['title','play'].includes(phase)||samples.some(s=>s.phase===phase))return fn(ts);
        // Normaalissa ja hidastetussa tapauksessa aikaleima annetaan sellaisenaan.
        const now=ts+offset,start=app.S.t;
        fn(now);
        const gl=app.Gfx.gl,ext=gl.getExtension('WEBGL_debug_renderer_info');
        const pixels=new Uint8Array(96*128*4);
        gl.readPixels((gl.drawingBufferWidth-96)>>1,(gl.drawingBufferHeight-128)>>1,96,128,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        let lit=0,colors=new Set();
        for(let j=0;j<pixels.length;j+=4){
          const r=pixels[j],g=pixels[j+1],b=pixels[j+2];
          if(r+g+b>135)lit++;
          colors.add((r>>4)*256+(g>>4)*16+(b>>4));
        }
        samples.push({phase,ratio:lit/(96*128),palette:colors.size,dt:app.S.t-start,error:gl.getError(),
          renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'',ok:app.TJ.okSave(app.S.dump()),
          warning:document.querySelector('#say').textContent,loading:!document.querySelector('#load').hidden});
      });
    },{stall,offset});
    await p.goto(url);
    const sample=async index=>{
      await p.waitForFunction(n=>window.samples?.length>n,index,{polling:150});
      const s=await p.evaluate(i=>samples[i],index);
      console.log(name,s.phase,'valo',s.ratio.toFixed(3),'värisävyjä',s.palette,'dt',s.dt,s.renderer);
      assert.equal(s.phase,index?'play':'title');assert.equal(s.error,0);assert(!s.loading);
      assert(s.ratio>.38&&s.palette>20,'Ensimmäinen ympäristökuva on tumma tai tasavärinen');
      assert(s.ok&&!/tallenn/i.test(s.warning),'Tallennuksen tila ei kelpaa');
      if(index)assert(s.dt>0&&s.dt<=.05,'Peliaika lähti väärään suuntaan tai hyppäsi');
      if(!wk&&s.renderer)assert.match(s.renderer,/SwiftShader/i);
    };
    await sample(0);
    await p.evaluate(()=>{
      document.getElementById('go').click();
      document.querySelector('[data-do="resume"]').click();
    });
    await sample(1);
    await p.evaluate(()=>document.getElementById('pause').click());
    assert(await p.evaluate(()=>PILVI.TJ.okSave(JSON.parse(localStorage.getItem('pilviposti:v1')).game)));
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
(async()=>{
  for(const args of [['normaali',0,0],['hidas',1800,0],['vanha leima',0,-120000],['pitkä väli',0,120000]])await run(...args);
})().catch(e=>{console.error(e);process.exit(1);});
