'use strict';
// node karku/testit/m1a-protokolla.cjs. M1A on paikallinen Git-commit (40 merkkiä).
// Kokeet kokoavat osat vain tilapäishakemistoon. Mitään näistä malleista ei julkaista peliin.
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..');
const ref=process.env.M1A || 'f59366c4f9114e2e5935c93e9ea1aa7ece1b9128';

function sarja(nimi) {
  const sama=x=>({nyky:x,tuleva:x});
  const tyypit={
    lato:{
      nyky:{mitat:[6,6.2,5],seinat:[[-5,6,2,.4,5],[3,6,6,.4,5]]},
      tuleva:{mitat:[6,6.2,3],seinat:[[-3,6,6,.4,3],[5,6,2,.4,3]]}
    },
    sivu:sama({mitat:[6.8,8,5],seinat:[[-6.5,0,.6,16,5],[6.5,0,.6,16,5]]}),
    umpi:sama({mitat:[3,2,4]}),
    auki:sama({mitat:[3,2,4],seinat:[]}),
    kaanto:sama({mitat:[3,3,4],seinat:[[0,0,6,.4,4,Math.PI/2]]})
  };
  // Molemmissa kansioissa samat paikalliset nimet ja viittaus aiempaan tiedostoon.
  function malli(k,aika) {
    return tee=>{
      const s=tee(),id=nimi+'/'+k,{mitat:[w,d,h],seinat}=Maa.sarjat[id][aika];
      const lista=seinat??[[0,0,2*w,2*d,h]];
      for(const [x,z,l,p,y,a=0] of lista.length?lista:[[0,0,2*w,2*d,.1]])
        s.box(turn(basis([x,0,z]),a),0,y/2,0,l,y,p,wall.red);
      const m=model(s,1);
      (globalThis.tMallit??=[]).push({id,aika,lahikuva:tee===sheet,m});
      return [m];
    };
  }
  return {
    'mitat.js':'const tiedot='+JSON.stringify(tyypit)+';\nObject.assign(sarja,tiedot);',
    '00-apu.js':'const nimi='+JSON.stringify(nimi)+';\n'+malli.toString(),
    'mallit.js':'for(const k of '+JSON.stringify(Object.keys(tyypit))+') mallit[k]={nyky:malli(k,"nyky"),tuleva:malli(k,"tuleva")};'
  };
}

function avaa({juuri,palaa,aika,hahmo}) {
  const b=document.createElement('button');
  b.id='testipaluu'; b.textContent='Takaisin'; b.onclick=palaa;
  b.style.cssText='width:150px;height:60px';
  const kuva=new Image();
  // Toisella avauksella eri osoite, jotta jo purettu kuva ei korvaa virhevastausta.
  kuva.src='kuvat/tupa.webp'+(window.tSiivous?'?puuttuu=1':'');
  juuri.append(b,kuva);
  window.tAvattu=[aika,hahmo];
  return ()=>{window.tSiivous=(window.tSiivous||0)+1};
}

function kokoa() {
  assert.match(ref,/^[a-f0-9]{40}$/);
  const kansio=fs.mkdtempSync(path.join(os.tmpdir(),'t1-protokolla-'));
  try {
    const arkisto=execFileSync('git',['-C',root,'archive',ref,'karku/osat','karku/kokoa.py'],{maxBuffer:16*1024*1024});
    execFileSync('tar',['-xf','-','-C',kansio],{input:arkisto});
    const peli=path.join(kansio,'karku'),osat=path.join(peli,'osat');
    const html=()=>{
      const polku=path.join(kansio,'koe.html');
      execFileSync('python3',[path.join(peli,'kokoa.py'),polku]);
      return fs.readFileSync(polku,'utf8');
    };
    const kirjoita=(nimi,koodi)=>{
      const p=path.join(osat,nimi);
      fs.mkdirSync(path.dirname(p),{recursive:true});
      fs.writeFileSync(p,koodi+'\n',{flag:'wx'});
    };
    const tyhja=html();
    fs.mkdirSync(path.join(osat,'sarjat','tyhja'),{recursive:true});
    assert.equal(html()===tyhja,true,'Tyhjä kansio muutti koontia');
    kirjoita('kohtaukset/tupa.js',"Kohtaukset.tupa={teksti:'Avaa ovi',avaa:"+avaa.toString()+"};");
    kirjoita('laitos/pohja.js','Laitos.pohja=()=>('+JSON.stringify({
      alku:[0,0,0],lattiat:[[0,0,20,20,0x8a8390]],katot:[[0,0,20,20,6,0x54465a]],
      seinat:[[0,10,20,.4],[0,-10,20,.4],[10,0,.4,20],[-10,0,.4,20]].map(v=>[...v,6,0,0x716a7c]),
      valot:[[0,5,0,12]]
    })+');');
    kirjoita('laitos/kamera.js','Laitos.kamera=({back,pitch,prefs})=>{window.tKamera=prefs.distance;return window.tOhitus||{back,pitch}};');
    const tiedostot=['malli','verrokki'].flatMap(s=>Object.entries(sarja(s)).map(([p,k])=>['sarjat/'+s+'/'+p,k]));
    for(const [p,k] of tiedostot) kirjoita(p,k);
    const tulos=html();
    for(const nimi of ['malli','verrokki']) fs.rmSync(path.join(osat,'sarjat',nimi),{recursive:true});
    for(const [p,k] of tiedostot.reverse()) kirjoita(p,k);
    assert.equal(html()===tulos,true,'Tiedostojen luontijärjestys vaikutti');
    console.log(ref,'koonti vakaa');
    return tulos;
  } finally {fs.rmSync(kansio,{recursive:true,force:true})}
}

function tutki(html) {
  const osat=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>new vm.Script(m[1]));
  assert.equal(osat.length,5);
  const ctx=vm.createContext({console,Math,performance,location:{search:'?sarja=malli&zombit=1'},URLSearchParams});
  for(const o of osat.slice(0,2)) o.runInContext(ctx);
  const {Maa,Karku}=vm.runInContext('({Maa,Karku})',ctx);
  const etene=(g,s,y=0,set=0)=>{
    for(let i=0;i<Math.round(s/Karku.step);i++)
      Karku.advance(g,Karku.step,{x:0,y,steer:0,pull:0,brake:0,set});
  };
  assert.deepEqual(Array.from(Maa.builds,b=>b.type),['malli/lato','malli/sivu','malli/umpi','malli/auki','malli/kaanto','talo']);
  for(const aika of ['nyky','tuleva','nyky']) {
    const uusi=(zombit=false)=>{
      const g=Karku.fresh('vapaa',2,'alku',{aika});
      if(!zombit) g.zombies.length=0;
      return g;
    };
    const aukko=aika==='nyky'?-2:2,h=aika==='nyky'?5:3;
    const alku=uusi();
    assert.equal(alku.boy.z,19.2);
    assert.deepEqual([...Maa.sizes['malli/lato']],[6,6.2,h]);
    const [lato,,umpi,auki,kaanto]=Maa.builds;
    const osuu=(x,z)=>Maa.around(x,z).some(o=>Maa.gap(o,x,z)[0]<0);
    assert.equal(lato.x,0);
    assert.equal(osuu(umpi.x,0),true);
    assert.equal(osuu(auki.x,0),false);
    assert.equal(osuu(kaanto.x,2),true);
    assert.equal(osuu(kaanto.x+2,0),false);
    const seinat=Maa.blocks.filter(o=>o.malli===lato.type);
    assert.equal(seinat.length,2);
    assert.ok(seinat.every(o=>o.h===h && o.seina));
    for(const x of [aukko,-aukko,aukko-1.5,aukko+1.5,aukko-2.2,aukko+2.2]) {
      const auki=Math.abs(x-aukko)<2;
      assert.equal(osuu(x,6),!auki);
      assert.equal(Maa.clear(x,9,h-.05,0,-1,0,6)===6,auki);
      assert.equal(Maa.clear(x,9,h+.05,0,-1,0,6),6);
      Object.assign(alku.boy,{x,z:7});
      Object.assign(alku.bike,{x,z:5});
      assert.equal(Karku.action(alku),auki?'selkaan':null);
    }
    for(const x of [aukko,-aukko]) for(const suunta of [-1,1]) {
      const auki=x===aukko,z=6-suunta*3,yaw=suunta===1?0:Math.PI;
      for(const tapa of ['kävely','juoksu','pyörä','vino','zombi','liito','ylilento']) {
        const g=uusi(tapa==='zombi'),p=g.boy,b=g.bike,paikka={x,z,yaw,look:yaw};
        Object.assign(p,paikka);
        let kohde=p;
        if(tapa==='zombi') {
          g.zombies.length=1;
          kohde=Object.assign(g.zombies[0],paikka,{state:'chase',tx:x,tz:6+suunta*3,seen:3,wake:8,pace:3});
          p.z=6+suunta*3;
          etene(g,2.15);
        } else if(['pyörä','liito','ylilento'].includes(tapa)) {
          p.on=true; kohde=b;
          const lento=tapa!=='pyörä',v=lento?36:5;
          Object.assign(b,paikka,{v,set:v,y:tapa==='ylilento'?h+1:lento?1.6:0});
          if(lento) assert.ok(Karku.glide(g));
          etene(g,lento?.16:1.2,0,v);
          if(lento) {
            assert.equal(!!p.fall,!auki&&tapa==='liito',aika+' '+tapa);
            if(p.fall) continue;
          }
        } else {
          if(tapa==='vino') p.look+=.17;
          etene(g,tapa==='kävely'?2.6:1.2,tapa==='kävely'?.6:1);
        }
        const matka=(kohde.z-6)*suunta, lapi=auki||tapa==='ylilento';
        assert.ok(lapi?matka>1:matka<-.45 && matka>-2,aika+' '+tapa+' x='+x+' suunta='+suunta+' matka='+matka);
      }
    }
    // Kulman vierestä irti peruuttaen. Seinä ei saa sitoa hahmoa paikalleen.
    const g=uusi();
    Object.assign(g.boy,{x:aukko+2.2,z:7,look:Math.PI});
    etene(g,.5,1);
    assert.ok(g.boy.z>=6.5 && g.boy.z<6.51);
    etene(g,.6,-1);
    assert.ok(g.boy.z>7.5);
    console.log(aika,'aukko x='+aukko,'korkeus',h,'molemmat suunnat läpi');
  }
}

if(require.main===module) tutki(kokoa());
module.exports={kokoa,ref};
