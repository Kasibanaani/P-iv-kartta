'use strict';
// node irrota.cjs polku/oma.json uusi-peli.html
// Only the checked project and the selected module enter the independent file.
const fs=require('node:fs'),vm=require('node:vm');
function build(json){
  const html=fs.readFileSync(__dirname+'/index.html','utf8');
  function source(id){
    const tag='<script id="'+id+'">';
    const start=html.indexOf(tag);
    if(start<0)throw Error('Puuttuva lohko '+id);
    return html.slice(start+tag.length,html.indexOf('</script>',start))
  }
  const parse=vm.runInNewContext(source('projects')+';Projects.parse');
  const project=parse(json);
  const factory={football:'Football',arcade:'Arcade',trio:'Trio',arena:'Arena'}[project.type];
  const cfg=JSON.stringify(project).replaceAll('<','\\u003c');
  return `<!doctype html>
<html lang="fi"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
<title>Peli</title>
<style>
*{box-sizing:border-box}
body{margin:0;overflow:hidden;background:#132634;color:white;font:600 15px system-ui;user-select:none;-webkit-user-select:none}
canvas{display:block;width:100vw;height:100vh;height:100dvh;touch-action:none}
header{position:fixed;top:max(8px,env(safe-area-inset-top));left:max(10px,env(safe-area-inset-left));right:max(10px,env(safe-area-inset-right));display:flex;align-items:center;justify-content:space-between;pointer-events:none}
span,button,dialog{background:#122c3a;color:white;padding:10px;border:0;border-radius:12px}
button{min-height:44px;font:inherit;pointer-events:auto;cursor:pointer}
dialog{max-width:min(430px,90vw);padding:20px;line-height:1.55}
dialog::backdrop{background:#10233288}
dialog button{background:#abefd6;color:#123543}
</style></head>
<body><canvas></canvas><header><span></span><button id="pause">Tauko</button></header>
<dialog><b></b><p></p><button id="resume">Jatka</button> <button id="again">Alusta</button></dialog>
<script>
${source('engine')}
${source('graphics')}
${source(project.type)}
${source('controls')}
const project=${cfg}, cfg=project.settings;
const canvas=document.querySelector('canvas'),stage=Stage.create(canvas);
const dialog=document.querySelector('dialog'),score=document.querySelector('span');
const start=()=>Engine.create(cfg,${factory}(cfg));
let game=start(),last=0;
document.title=document.querySelector('b').textContent=project.name;
document.querySelector('p').textContent='Liiku vasemmalla tai WASD-näppäimillä. '+game.game.help()+' Näppäimistöllä E ja välilyönti toimivat oikean peukalon tavoin. Napauta vasemmalta tai paina Q oikaistaksesi kameran.';
function pause(){input.clear();dialog.showModal()}
const input=Controls(canvas,()=>!dialog.open&&!document.hidden,()=>game,{pause,map:pause});
document.querySelector('#pause').onclick=pause;
document.querySelector('#again').onclick=()=>{game=start();last=0;document.querySelector('b').textContent=project.name;document.querySelector('#resume').hidden=false;dialog.close()};
document.querySelector('#resume').onclick=()=>dialog.close();
const media=matchMedia('(prefers-color-scheme: dark)');
function tick(t){
  if(!dialog.open&&!document.hidden&&!game.finished){
    if(last)game.advance((t-last)/1000,input.read());
    last=t;
    stage.draw(game,{night:cfg.light==='dark'||cfg.light==='auto'&&media.matches});
    score.textContent=game.time<game.until?game.notice:game.game.score(game);
    if(game.finished){
      score.textContent=game.game.score(game);
      document.querySelector('b').textContent=game.finished+' · '+score.textContent;
      document.querySelector('#resume').hidden=true;pause()
    }
  }else last=0;
  requestAnimationFrame(tick)
}
requestAnimationFrame(tick)
</script></body></html>\n`
}
module.exports=build;
if(require.main===module){
  const [file,destination]=process.argv.slice(2);
  if(!file||!destination||!destination.endsWith('.html'))throw Error('Anna JSON-lähde ja uusi .html-polku.');
  fs.writeFileSync(destination,build(fs.readFileSync(file,'utf8')),{flag:'wx'})
}
