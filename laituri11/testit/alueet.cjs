// Playwright. No injected scripts, clock control or private browser state.
// Environment: LIVE=1, WEBKIT=1, CHROMIUM, WIDTH, HEIGHT, SHOTS, CITIES.
const pw=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),kit=process.env.WEBKIT==='1',live=process.env.LIVE==='1';
const base=live?'https://kasibanaani.github.io/P-iv-kartta/laituri11/':'https://peli.test/laituri11/';
const sample=process.argv.includes('--pohja');
if(sample&&live)throw Error('Ei testiaineistoa julkaisuun');
const code=fs.readFileSync(path.join(root,'index.html'),'utf8').match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
const cities=Function(code+';return CITIES')();
const data=sample?require('./maailma.cjs').packs:null;
const names={hki:'Helsinki',tre:'Tampere',jyv:'Jyväskylä'};
const width=+(process.env.WIDTH||390),height=+(process.env.HEIGHT||844),touch=width<1100;
async function run(){
 const options=kit?{executablePath:pw.webkit.executablePath()}:{args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']};
 if(!kit&&process.env.CHROMIUM)options.executablePath=process.env.CHROMIUM;
 const browser=await (kit?pw.webkit:pw.chromium).launch(options);
 try{
  const c=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,ignoreHTTPSErrors:false});
  const p=await c.newPage(),errors=[];
  p.setDefaultTimeout(Number(process.env.PW_TIMEOUT)||120000);
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.on('console',e=>{if(e.type()==='error')console.error(e.text().slice(0,200))});
  if(!live)await p.route('https://peli.test/**',async r=>{
    const f=new URL(r.request().url()).pathname.split('/laituri11/')[1]||'index.html';
    if(data&&f.endsWith('alue.json'))return r.fulfill({json:Object.values(data).flat().find(a=>a.id===f.split('/')[1])});
    return r.fulfill({path:path.join(root,f)})
  });
  const click=async l=>touch?l.tap():l.click(),press=name=>click(p.getByRole('button',{name,exact:true}));
  const shot=async label=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'-'+label+'.png'})};
  async function checkView(label){
    const sample=await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{
      const canvas=document.getElementById('c'),gl=canvas.getContext('webgl2');
      const w=Math.min(80,canvas.width),h=Math.min(80,canvas.height),pixels=new Uint8Array(w*h*4);
      gl.readPixels((canvas.width-w)>>1,(canvas.height-h)>>1,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      const values=new Set();let light=0;
      for(let i=0;i<pixels.length;i+=4){values.add(pixels[i]);light+=pixels[i]+pixels[i+1]+pixels[i+2]}
      resolve({error:gl.getError(),shades:values.size,mean:Math.round(light/w/h/3)})
    })));
    console.log('WebGL',label,sample);assert.equal(sample.error,0);assert(sample.shades>4&&sample.mean>2,label+' kuva puuttuu')
  }
  const get=key=>p.evaluate(k=>localStorage.getItem(k),key);
  const old='laituri11:v1',slot=id=>'laituri11:koe:'+id+':v1';
  const check=async()=>{assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&Array.from(document.querySelectorAll('button')).filter(b=>b.offsetWidth).every(b=>b.getBoundingClientRect().right<=innerWidth+1&&b.getBoundingClientRect().left>=-1)));assert.deepEqual(errors,[])};
  await p.goto(base,{waitUntil:'domcontentloaded'});
  await p.waitForSelector('#go:enabled');await checkView('aloitus');await shot('aloitus');await check();
  await click(p.locator('#go'));await p.waitForSelector('#bar:visible');
  await click(p.locator('#pause'));await press('Valitse alue');await check();await shot('alueet');
  const saved=await get(old);assert.equal(JSON.parse(saved).game.stage,0);console.log('OK · päävalikko ja tarina',width,height);
  await p.keyboard.press('Escape');await p.waitForSelector('#districts',{state:'hidden'});await press('Valitse alue');
  const ids=(process.env.CITIES||'hki,tre,jyv').split(',');
  for(const id of ids){
    await press(names[id]);await p.waitForURL(base+'?alue='+id);await p.waitForSelector('#bar:visible');await check();
    const before=JSON.parse(await get(slot(id))).game;
    assert.equal(before.city,id);assert.equal(before.stage,3);
    await checkView(id);await shot(id);
    if(!kit&&touch){
      const cd=await c.newCDPSession(p),fire=(type,touchPoints=[])=>cd.send('Input.dispatchTouchEvent',{type,touchPoints});
      const a={x:72,y:height-90,id:0},b={x:width-72,y:height-90,id:1};
      await fire('touchStart',[a,b]);await fire('touchMove',[{...a,y:a.y-48},{...b,x:b.x-38}]);
      await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))));
      await fire('touchEnd');await cd.detach()
    }else{
      await p.keyboard.down('w');await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))));await p.keyboard.up('w');
      await p.keyboard.press('e')
    }
    await p.waitForSelector('#mini:visible');
    await click(p.locator(id==='tre'?'#map':'#mini'));await p.waitForSelector('#mapView');await shot(id+'-kartta');await check();
    const after=JSON.parse(await get(slot(id))).game;
    assert(Math.hypot(after.x-before.x,after.z-before.z)>.001,id+' liike');
    assert.equal(await get(old),saved);assert(await p.locator('#body a').count()>=2);
    const spec=cities[id];
    const links=await p.locator('#body a').evaluateAll(list=>list.map(a=>a.href));
    const locations=[];
    for(const key of spec.parts){
      const part=sample?data[id].find(a=>a.id===key):require('../maailma/'+key+'/alue.json');
      assert(links.some(url=>url.endsWith('/'+key+'/LAHTEET.md')),key+' lähteet');
      assert(links.includes(new URL(part.licenseUrl).href),key+' lisenssi');
      for(const point of part.landmarks)locations.push({...point,id:key+'/'+point.id})
    }
    const buttons=p.locator('#body button').filter({hasText:/^\d+ · /});
    const labels=await buttons.allTextContents();
    assert.equal(labels.length,locations.length);
    locations.forEach(({name},i)=>assert(labels[i].startsWith((i+1)+' · '+name),name));
    const [left,top,right,bottom]=spec.bounds;
    const size=await p.locator('#mapView').evaluate(c=>[c.width,c.height]);
    assert.deepEqual(size,[1000,Math.floor(1000*(bottom-top)/(right-left))]);
    for(const key of spec.parts.slice(spec.core.length,-1)){
      const first=locations.findIndex(v=>v.id.startsWith(key+'/'));
      await click(buttons.nth(first));await p.waitForSelector('#bar:visible');
      await click(p.locator('#mini'));await p.waitForSelector('#mapView');
      assert.equal(JSON.parse(await get(slot(id))).game.pin,locations[first].id);
      console.log('OK',id,'merkki',locations[first].id)
    }
    const pick=spec.parts.length>spec.core.length?locations.length-1:1;
    await click(buttons.nth(pick));await p.waitForSelector('#bar:visible');
    await click(p.locator('#pause'));
    const paused=await get(slot(id));
    assert.equal(JSON.parse(paused).game.pin,locations[pick].id,id+' valittu kohde');
    console.log('OK',id,right-left+' × '+(bottom-top)+' m',locations.length,'paikkaa ja lähteet, merkki',locations[pick].id);
    await press('Harjoittele');await press('Kehity alusta');await p.waitForSelector('#beat:visible');
    await p.keyboard.press('ArrowUp');
    await p.waitForFunction(()=>document.getElementById('beat').textContent.includes('↑ Nousu'));
    await click(p.locator('#pause'));await press('Palaa tauolle');
    assert.equal(await get(slot(id)),paused,id+' harjoitus muutti tallennetta');
    await press('Tallennus ja uusi peli');
    const exported=JSON.parse(await p.locator('textarea').inputValue());assert.equal(exported.game.city,id);
    await p.locator('textarea').fill(saved);await press('Tuo teksti');
    assert(await p.getByText('Tallennus ei kelpaa.').isVisible());await press('Takaisin');
    await press('Valitse alue');await check();
    console.log('OK',kit?'WebKit':'Chromium',width,height,id,'· valinta, liike, pienkartta, harjoitus, tallenne, tarinan eristys')
  }
  await press('Alkuperäinen peli');await p.waitForURL(base+'?alue=tarina');await p.waitForSelector('#bar:visible');
  assert.equal(JSON.parse(await get(old)).game.stage,0);await check();console.log('OK · paluu alkuperäiseen peliin',base)
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
