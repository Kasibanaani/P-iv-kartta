'use strict';
/* Sladi muilla kulkuneuvoilla: samat säännöt kuin moottoripyörällä. Tiukka mutka on sladilla nopeampi, suora ja loiva eivät. */
const assert=require('node:assert/strict'),{quiet,sarja}=require('./lataa.cjs'),{maa,rata,paras,aja}=require('./sladi.cjs');
const {PI,abs,max}=Math,{test,loppu}=sarja('koneet');
for(const ajoneuvo of ['karting','skuutti']){
  test(ajoneuvo+': tiukka mutka on sladilla nopeampi',()=>{for(const P of maa)for(const [r,v0] of [[14,25],[20,30]]){const R=rata(r,PI/2),o={v0,ajoneuvo},a=paras(P,R,{...o,sladi:0});let b=null;for(const sladi of [.4,.6,.8,1]){const q=paras(P,R,{...o,sladi});if(q&&(!b||q.t<b.t))b=q}console.log('    säde '+r+': '+a.t.toFixed(2)+' s → '+b.t.toFixed(2)+' s');assert.ok(b.t<a.t-.05,'säde '+r+': '+[a.t,b.t])}});
  test(ajoneuvo+': suoralla ja loivassa mutkassa sladi ei kannata',()=>{for(const P of maa)for(const [r,kulma] of [[1e6,1e-4],[90,.8]]){const R=rata(r,kulma),o={v0:20,ajoneuvo},a=paras(P,R,{...o,sladi:0});for(const palautus of [3,5])for(const sladi of [.5,1]){const b=paras(P,R,{...o,sladi,saadot:{palautus}});if(b){assert.ok(b.t>=a.t-.004,'säde '+r+': '+[a.t,b.t]);assert.ok(b.v<=a.v+.02&&b.ylin<=20.05,'vauhti '+[a.v,b.v,b.ylin])}}}});
}
loppu();
