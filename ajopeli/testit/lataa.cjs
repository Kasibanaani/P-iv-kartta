'use strict';
// Lukee pelin maailman ja säännöt samasta sivusta, jonka pelaaja saa. PELI=<polku> vaihtaa sivun: aja.sh antaa osista juuri kootun.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const page=fs.readFileSync(process.env.PELI||path.resolve(__dirname,'../index.html'),'utf8');
const blocks=[...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1].replace(/module\.exports\s*=\s*\w+/g,'void 0'));
const box={console,Math,performance};box.globalThis=box;vm.createContext(box);
for(const b of blocks.slice(0,3))vm.runInContext(b,box);
// Rata ympäristömuuttujasta. Vartiotestit ajavat laaksossa, koska Karkun luvut on mitattu siellä.
vm.runInContext('lataaRata('+JSON.stringify(process.env.RATA||'laakso')+')',box);
const [Maa,Ajo,Kisa]=['Maa','Ajo','Kisa'].map(n=>vm.runInContext(n,box));
// Sama ajo loputtomalla tasaisella pinnalla: pelkkä pyörä ilman mäkiä ja puita. pinta 1 asfaltti, 0 hiekka.
function tasainen(pinta=1){
  const S=pinta?{tar:1,dirt:0,grip:1}:{tar:0,dirt:1,grip:.70},own={console,Math,performance};
  own.Maa={...Maa,ground:()=>0,height:()=>0,slope:()=>[0,0],surface:()=>S,water:()=>-99,roadNear:()=>null,around:()=>[],posts:[],poles:[]};
  own.globalThis=own;vm.createContext(own);return vm.runInContext(blocks[1]+';teeAjo(Maa)',own);
}
const quiet={steer:0,set:undefined,brake:0,pull:0,x:0,y:0,slide:0};
// Kaikki testit yhdestä paikasta: kirjaa, tulostaa ja päättää paluuarvon.
function sarja(nimi){let bad=0,n=0;return {test(name,f){n++;const t=performance.now();try{f();console.log('ok  '+name+' ('+((performance.now()-t)/1000).toFixed(1)+' s)')}catch(e){bad++;console.log('VIRHE '+name+'\n'+String(e.message).split('\n').slice(0,14).join('\n'))}},loppu(){console.log(nimi+': '+(bad?bad+' virhettä / ':'läpi, ')+n);process.exitCode=bad?1:0}}}
module.exports={Maa,Ajo,Kisa,tasainen,quiet,sarja,page,blocks};
