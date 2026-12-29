'use strict';
// node karku/testit/m1a-kyla.cjs (PELI=koottu.html, VERTAA=commit tai HTML)
// Perinteisten umpinaisten rakennusten törmäys ja kameran säde ennen ja jälkeen M1a:n.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..');
const ref=process.env.VERTAA || '4110cb3f1aaa617dafa5d91de437cf8d7889b06b';
const vanha=fs.existsSync(ref)?fs.readFileSync(ref,'utf8'):
  execFileSync('git',['-C',root,'show',ref+':karku/index.html'],{encoding:'utf8',maxBuffer:16*1024*1024});
if (!process.env.PELI) {
  const temp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'t1-kyla-'));
  process.env.PELI=path.join(temp,'koe.html');
  execFileSync('python3',[path.join(root,'karku/kokoa.py'),process.env.PELI]);
}
const {Maa,maailma}=require('./lataa.cjs');
const vertailu=vanha.match(/<script>([\s\S]*?)<\/script>/)[1];

// Sama muistissa luotu esimerkkikylä kuin peli.cjs:ssä. Kootut tiedostot pysyvät koskemattomina.
function kyla(koodi) {
  const kohta='const hamlets=[];';
  assert.equal(koodi.split(kohta).length,2,'Kylän koekohta');
  return koodi.replace(kohta,"const hamlets=[['Rantakylä',1,300,430,24,['talo','talo','vaja','talo','kauppa']]];");
}

function mittaa(m) {
  const esteet=m.blocks.filter(b=>b.type);
  assert.equal(esteet.length,m.builds.length);
  const tulos=[];
  for(const b of esteet) {
    const {type,x,z,y,c,s,hw,hd,h}=b;
    const id=[type,x,z,m.aika].join(' ');
    assert.ok(m.around(x,z).includes(b),id+' puuttuu törmäyshausta');
    assert.ok(m.gap(b,x,z)[0]<0,id+' ei ole umpinainen');
    tulos.push([type,x,z,y,c,s,hw,hd,h]);
    for(const [dx,dz,r] of [[c,-s,hw],[-c,s,hw],[s,c,hd],[-s,-c,hd]]) {
      for(const poikkeama of [-.2,.2]) {
        const X=x+dx*(r+poikkeama), Z=z+dz*(r+poikkeama);
        const [d,nx,nz]=m.gap(b,X,Z);
        assert.ok(Math.abs(d-poikkeama)<1e-8 && nx*dx+nz*dz>.999999,id+' seinä tai normaali');
        if (d<0) assert.ok(m.around(X,Z).includes(b),id+' seinä puuttuu hausta');
        tulos.push([d,nx,nz]);
      }
      // Paikallisen kattorajan molemmat puolet, myös matalammat rauniot.
      for(const korkeus of [1.5,h-.05,h+.05]) {
        const pituus=m.clear(x+dx*(r+2),z+dz*(r+2),y+korkeus,-dx,-dz,0,4);
        assert.ok(pituus>0 && pituus<=4,id+' virheellinen kameran säde');
        if (korkeus<h) assert.ok(pituus<2,id+' kamera läpi seinästä');
        tulos.push(pituus);
      }
    }
  }
  return tulos;
}

function tarkista(nimi,ennen,nyt) {
  for(const aika of ['nyky','tuleva','nyky']) {
    ennen.vaihda(aika);
    nyt.vaihda(aika);
    assert.deepEqual(mittaa(nyt),mittaa(ennen),nimi+' '+aika+' seinä tai kameran säde muuttui');
    assert.equal(JSON.stringify(nyt.builds),JSON.stringify(ennen.builds),nimi+' talot');
    assert.equal(JSON.stringify(nyt.trees),JSON.stringify(ennen.trees),nimi+' metsä');
  }
  const n=nyt.builds.length;
  console.log(nimi,n,'taloa,',n*8,'seinäpistettä ja',n*12,'sädettä per aika, myös paluu');
}
tarkista('Laakso',maailma(()=>vertailu),Maa);
const lisatty=maailma(kyla);
assert.ok(lisatty.builds.length>=Maa.builds.length+8);
tarkista('Esimerkkikylän kanssa',maailma(()=>kyla(vertailu)),lisatty);
console.log('Laakson törmäykset läpi');
