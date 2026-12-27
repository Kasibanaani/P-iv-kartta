// node laituri11/harjoitus/kaupunki5.cjs
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {city} = require('./valineet.js');
const src = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const {TJ, CITIES, joinCity, makeEngine} = Function(
  src.match(/<script id="engine">([\s\S]*?)<\/script>/)[1] +
  ';return {TJ, CITIES, joinCity, makeEngine}'
)();
const copy = o => JSON.parse(JSON.stringify(o));
const tap = {shot: {move: 'left'}};
const east = {shot: {move: 'throw', a: 0}};
const same = (a, b) => assert(Math.abs(a - b) < 1e-6, a + ' ≠ ' + b);
const original = TJ.create();
const story = original.dump();
assert.throws(() => city(original), TypeError);
assert.throws(() => city(TJ.practice()), TypeError);
assert.deepEqual(original.dump(), story);

function expectOnlyStagger(g, f, input) {
  const before = {...f};
  g.step(.6, input);
  assert.equal(f.st, 'stagger');
  if (g.item().kind === 'linko') same(f.tm, .14 + 2.7);
  else assert(f.tm > 0 && f.tm <= 1.23);
  assert.deepEqual(f, {...before, st: 'stagger', tm: f.tm});
  const contacts = g.drainEvents().filter(e => e.type === 'contact');
  assert.equal(contacts.length, 1);
  assert.equal(contacts[0].targetId, f.id);
  assert.equal(contacts[0].rank, 4);
}

function test(t, id) {
  const s = t.create(), {P, foes} = s;
  const before = s.dump(), kit = city(s);
  assert(!s.drill);
  assert.equal(kit.gear(), null);
  assert.equal(kit.save().kind, 'maila');
  for (const key of ['toString', '__proto__', 'muu', '', null]) assert(!kit.select(key));
  assert.equal(kit.gear(), null);
  assert.equal(city(s, {city: id, kind:'puukko', knife:{id:'puukko-1',state:'ground',x:Infinity,z:0}}).gear().item().state, 'held');
  assert.equal(city(s, {city:'tarina', kind:'linko'}).gear(), null);
  assert(kit.select('puukko'));
  const g = kit.gear(), token = g.item().id;
  g.step(.5, {aim: 0});
  assert.equal(g.face(), 0);
  assert(g.figure().own > .95 && g.figure().knife);
  assert(kit.select('linko'));
  const sling = kit.gear();
  assert.equal(sling.face(), null);
  g.step(1, east); // vanha kahva ei päästä läpi viivästynyttä syötettä
  assert.equal(kit.save().knife.state, 'held');
  assert(kit.select('puukko'));
  assert.equal(kit.gear().face(), null);
  assert.deepEqual(g.scene().targets, []);
  assert.deepEqual(s.dump(), before);
  const f = foes[0];
  Object.assign(f, {x: P.x + 3, z: P.z, a: Math.PI});
  assert(s.W.free(f.x,f.z,.33) && s.W.sight(P,f));
  const at = s.dump();
  g.step(.5, {aim: 0});
  g.step(.2, east);
  assert.equal(g.item().state, 'flight');
  const mid = copy(kit.save());
  assert.equal(mid.knife.state,'ground');
  assert.equal(city(s,mid).gear().item().state,'ground');
  assert.equal(g.item().state,'flight');
  assert(!g.figure().knife && g.scene().knife);
  assert(kit.select('linko'));
  sling.step(.4);
  const attached = kit.save();
  assert.equal(attached.knife.state, 'attached');
  assert.equal(attached.knife.uid, f.uid);
  assert.equal(sling.scene().knife.id, token);
  assert.deepEqual(sling.scene().targets, []);
  assert.deepEqual(s.dump(), at);
  assert.equal(sling.drainEvents().filter(e => e.type === 'attached').length, 1);
  const anchor = sling.scene().knife;
  f.x += .4;
  f.z += .15;
  same(sling.scene().knife.x, anchor.x + .4);
  same(sling.scene().knife.z, anchor.z + .15);
  assert(kit.select('maila'));
  assert.equal(kit.gear(), null);
  const saved = copy(kit.save()), game = copy(s.dump());
  assert(t.okSave(game));
  const restored = t.create(game);
  const moved = restored.foes.find(q => q.uid === f.uid);
  // Vastusten järjestys voi muuttua alueen kasvaessa. Tunnus säilyy.
  restored.foes.reverse().forEach((q, i) => { q.id = i; });
  const bag = city(restored, saved);
  assert.equal(bag.gear(), null);
  assert(bag.select('puukko'));
  const knife = bag.gear();
  assert.equal(knife.item().id, token);
  assert.equal(knife.item().state, 'attached');
  assert.equal(knife.item().targetId, moved.id);
  knife.step(1, east);
  assert.equal(knife.item().state, 'attached');
  assert.equal(knife.drainEvents().length, 0);
  restored.P.x = moved.x - .5;
  restored.P.z = moved.z;
  knife.step(.016);
  assert.equal(knife.item().state, 'held');
  assert(knife.figure().grab && !knife.scene().knife);
  assert.deepEqual(knife.drainEvents().map(e=>e.type), ['pickup']);
  assert.equal(knife.item().id, token);
  knife.step(.5);
  restored.P.ta = 0;
  expectOnlyStagger(knife, moved, tap);
  assert.equal(knife.item().state, 'held');
  assert(bag.select('linko'));
  const linko = bag.gear();
  linko.step(.6,{aim: 0});
  assert(linko.figure().whirl);
  expectOnlyStagger(linko, moved, east);
  assert(linko.targetState(moved.id).stopped);
  const duration = moved.tm;
  for (let i=0; i<Math.ceil(duration*60)+2; i++) restored.step(1/60,{});
  assert.notEqual(moved.st, 'stagger');
  same(duration, .14 + 2.7);
  const hp = moved.hp;
  restored.freePlay = true;
  Object.assign(moved, {x:restored.P.x+.5,z:restored.P.z});
  linko.step(2);
  linko.step(.6, east);
  assert.equal(moved.st, 'stagger');
  same(moved.tm, .14 + 2.7);
  for(let i=0;i<150;i++)restored.step(1/60,{});
  assert.equal(moved.st,'stagger');
  for(let i=0;i<24;i++)restored.step(1/60,{});
  assert.notEqual(moved.st,'stagger');
  assert.equal(moved.hp,hp);
  assert(!moved.dead);
  assert.equal(restored.hits, game.hits);
  assert(!restored.drill);
  assert.deepEqual(s.ev, []);
  console.log('OK', id, '· valinta, eleet, lentävä esine, vaihto, liikkuva kohde, V1, yksi tunnus, nouto, horjahdus');
}

function testDrop(t, id) {
  const s=t.create(), k=city(s), f=s.foes[0];
  assert(k.select('puukko'));
  const g=k.gear();
  const ignored=[
    {...f,id:-1,t:'hahmo',x:s.P.x+1,z:s.P.z},
    {...f,id:-2,dead:true,x:s.P.x+2,z:s.P.z},
    {...f,id:-3,hp:0,x:s.P.x+2.3,z:s.P.z}
  ];
  const intact=copy(ignored);
  s.foes.push(...ignored);
  g.step(1,east);
  assert.equal(g.item().state, 'ground');
  assert.deepEqual(copy(ignored),intact);
  const save=copy(k.save()), old=g.item();
  assert.equal(save.kind,'puukko');
  const resume=city(s,save);
  assert.deepEqual(resume.gear().item(),old);
  assert(resume.select('linko'));
  s.P.x=old.x;s.P.z=old.z;
  resume.gear().step(.6);
  assert.equal(resume.save().knife.state,'held');
  assert.equal(resume.scene().knife,null);
  assert(resume.select('puukko'));
  assert.equal(resume.gear().item().id,old.id);
  const fresh=t.create(), bag=city(fresh);
  const q=fresh.foes[0];
  Object.assign(q, {x: fresh.P.x + 3, z: fresh.P.z});
  bag.select('puukko');
  bag.gear().step(.65,east);
  assert.equal(bag.gear().item().state,'attached');
  q.dead=true;
  assert(bag.gear().scene().knife);
  bag.gear().step(.1);
  assert.equal(bag.gear().item().state,'ground');
  assert.equal(bag.gear().item().targetId,null);
  fresh.trip={cycling:()=>true,local:()=>false};
  fresh.P.x=q.x;
  assert(!bag.select('linko'));
  bag.gear().step(1,east);
  assert.equal(bag.save().knife.state,'ground');
  fresh.trip={cycling:()=>false,local:()=>true};
  bag.gear().step(1,east);
  assert.equal(bag.save().knife.state,'ground');
  fresh.trip=null;
  bag.select('maila');
  bag.idle(1);
  assert.equal(bag.save().knife.state,'held');
  console.log('OK', id, '· ohimeno, muut kohteet ohitetaan, putoaminen, pyörä, sisätila, nouto eri välineellä');
}
for (const id of ['hki','tre','jyv']) {
  const t=makeEngine(joinCity(id,CITIES[id].parts.map(k=>require('../maailma/'+k+'/alue.json'))));
  test(t,id);testDrop(t,id);
}
