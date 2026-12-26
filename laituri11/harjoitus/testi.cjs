// node laituri11/harjoitus/testi.cjs
'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const {create, place, flight} = require('./valineet.js');
const src = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const TJ = Function(src.match(/<script id="engine">([\s\S]*?)<\/script>/)[1] + ';return TJ')();
const {hypot, cos, sin, PI, atan2} = Math;
const tap = {shot: {move: 'left'}};
const throwAt = a => ({shot: {move: 'throw', a}});
const close = (a, b, e = 1e-6) => assert(Math.abs(a - b) < e, a + ' ≠ ' + b);
const run = (kind, rank) => {
  const s = TJ.practice(rank), v = create(kind, s);
  return {s, v, f: s.foes[0], p: s.P, up: throwAt(-PI / 2)};
};
const allowed = s => JSON.stringify([s.P, s.hits, s.deaths, s.ev, s.stage, s.dump(),
  s.foes.map(({flash, ...rest}) => rest), s.drill.best, s.drill.fixed, s.want, s.attack]);
const types = v => v.drainEvents().map(e => e.type).filter(t => t !== 'whirl');
assert.throws(() => create('linko', TJ.create()), TypeError);
assert.throws(() => create('maila', TJ.practice()), TypeError);
assert.deepEqual(TJ.ranks.map(r => r.at), [0, 2, 5, 11, 22]);

for (const kind of ['linko', 'puukko']) {
  const {s, v, f} = run(kind), before = allowed(s);
  v.step(.8);
  // Pelkkä tähtäys lataa asennon mutta ei heitä.
  assert.equal(v.face(), null);
  v.step(.5, {aim: 1});
  assert.equal(v.face(), 1);
  assert(v.figure().own > .95);
  assert.match(v.status(), /Päästä irti/);
  assert.deepEqual(types(v), []);
  // Peruttu veto palauttaa lepoasennon.
  v.step(.6, {aim: null});
  assert.equal(v.face(), null);
  assert(v.figure().own < .05);
  assert.equal(s.drill.contacts, 0);
  assert.deepEqual(types(v), []);
  v.step(.05, tap);
  v.step(.05, throwAt(0)); // Ei kahta toimintoa päällekkäin.
  assert.equal(s.drill.contacts, 0);
  v.step(.33);
  assert.equal(s.drill.contacts, 1);
  assert.equal(f.flash, 1);
  assert.equal(v.item().state, 'held');
  assert.equal(v.drainEvents().filter(e => e.type === 'start').length, 1);
  assert.deepEqual(tap, {shot: {move: 'left'}});
  v.step(10);
  assert.equal(v.targetState(0).phase, 'idle');
  assert.equal(allowed(s), before);
  s.step(.3, {});
  assert.equal(f.flash, 0);
}
console.log('OK · vain harjoitus, tähtäys ei heitä, peruutus, syötteen eristys, lähi ja kivi, ei pysyviä muutoksia');

// Heitto lähtee vedon suuntaan, vaikka hahmo kävelisi muualle.
for (const kind of ['linko', 'puukko']) for (let i = 0; i < 16; i++) {
  const {s, v, p} = run(kind), a = i * PI / 8;
  s.W = {touch: () => false, sight: () => true};
  s.foes.forEach(f => { f.x += 50; });
  const from = {x: p.x, z: p.z};
  p.ta = p.a = a + 2;
  v.step(.4, {aim: a});
  v.step(1 / 60, throwAt(a));
  let shot;
  for (let j = 0; j < 90; j++) {
    v.step(1 / 60);
    if (v.scene().stone || v.scene().knife && v.item().state === 'flight') assert.equal(v.face(), a);
    for (const e of v.drainEvents()) if (e.type === 'miss' || e.type === 'dropped') shot = e;
  }
  close(shot.x, from.x + cos(a) * flight.pull[kind], 1e-6);
  close(shot.z, from.z + sin(a) * flight.pull[kind], 1e-6);
}
console.log('OK · kuusitoista vetosuuntaa, heitto lähtee tähdättyyn suuntaan katseesta riippumatta');

// Esine irtoaa kädestä: ei hyppäystä käden ja lennon välissä.
for (const kind of ['linko', 'puukko']) for (const held of [0, .1, .37, .8, 1.31]) {
  const {s, v, p} = run(kind);
  s.foes.forEach(f => { f.x += 50; });
  p.a = p.ta = -PI / 2;
  if (held) v.step(held, {aim: -PI / 2});
  const spot = () => {
    const g = v.figure(), out = v.scene();
    if (out.stone || out.knife) return out.stone || out.knife;
    let q = g.right;
    if (g.whirl) {
      const {phi, r} = g.whirl;
      q = [q[0] - r * sin(phi), q[1] + .1, q[2] + r * cos(phi)];
    }
    return {x: p.x + q[2] * cos(p.a) + q[0] * sin(p.a), y: q[1], z: p.z + q[2] * sin(p.a) - q[0] * cos(p.a)};
  };
  let last = null, flying = false, move = 0, before = 0;
  v.step(0, throwAt(-PI / 2));
  for (let i = 0; i < 200 && !flying; i++) {
    v.step(1 / 240);
    const q = spot(), out = v.scene();
    flying = !!(out.stone || out.knife);
    before = move;
    if (last) move = hypot(q.x - last.x, q.y - last.y, q.z - last.z);
    last = q;
  }
  assert(flying);
  // Irrotuksen askel on enintään saman mittainen kuin vauhti juuri ennen sitä.
  assert(move < before * 1.15, kind + ' ' + held + ' hyppäys ' + before + ' → ' + move);
}
console.log('OK · kivi ja puukko irtoavat kädestä ilman hyppäystä');

for (const pull of [false, true]) {
  let prev = -1;
  for (const [i, rank] of TJ.ranks.entries()) {
    const {s, v, f, up} = run('linko', rank), before = allowed(s), input = pull ? up : tap;
    let contact;
    v.step(0, input);
    for (let j = 0; j < 60 && !contact; j++) {
      v.step(1 / 60);
      contact = v.drainEvents().find(e => e.type === 'contact');
    }
    assert.equal(contact.rank, i);
    assert.equal(contact.move, pull ? 'orbit' : 'stone');
    v.step(.16);
    assert.equal(v.targetState(f.id).stopped, i > 0);
    assert(contact.stop > prev);
    prev = contact.stop;
    v.step(2);
    assert.equal(v.targetState(f.id).phase, 'idle');
    for (let j = 0; j < 3; j++) v.step(2, tap);
    assert(v.drainEvents().filter(e => e.type === 'contact').every(e => e.rank === i));
    assert.equal(allowed(s), before);
  }
}
{
  const {s, v} = run('linko');
  const logs = [];
  for (let i = 0; i < 23; i++) { v.step(1, tap); logs.push(...v.drainEvents()); }
  assert.equal(s.drill.contacts, 23);
  assert.equal(s.hits, 0);
  assert.deepEqual(logs.filter(e => e.type === 'level').map(e => e.rank), [1, 2, 3, 4]);
  assert.equal(logs.filter(e => e.type === 'contact').at(-1).rank, 4);
  assert.match(v.status(), /Pyörre/);
}
console.log('OK · veto ja napautus lingolla, viisi lukittua tasoa, oma kehitys ja pysäytyksen päättyminen');

for (const hz of [20, 60, 120]) {
  const {s, v, p, f, up} = run('puukko');
  const id = v.item().id;
  const wait = seconds => {
    for (let i = 0; i < Math.round(hz * seconds); i++) v.step(1 / hz);
  };
  // Tuloaskel ja odotus erikseen, jotta tapahtumat ovat samat kaikilla taajuuksilla.
  v.step(0, up);
  wait(.2);
  for (let i = 0; i < 4 && v.item().state !== 'attached'; i++) wait(.05);
  assert.equal(v.item().state, 'attached');
  assert.equal(v.item().targetId, 0);
  assert.equal(v.targetState(0).phase, 'stagger');
  assert.equal(s.drill.contacts, 1);
  assert.deepEqual(types(v), ['start', 'launch', 'contact', 'attached', 'shout']);
  assert.deepEqual(v.drainEvents(), []);
  p.x -= 9; // Kauempana nouto ei laukea.
  for (const [time, phase] of [[.2, 'fall'], [.35, 'down'], [.65, 'rise'], [.5, 'idle']]) {
    wait(time);
    f.x += .47;
    f.z -= .34;
    f.a += .42;
    const pose = v.targetState(f.id);
    assert.equal(pose.phase, phase);
    assert.equal(v.item().id, id);
    for (const key of ['x', 'z', 'y']) close(v.item()[key], pose.slot[key]);
    if (phase === 'down') assert(pose.slot.y < .4);
  }
  // Paikka ei ole osuman aikainen koordinaatti eikä listan ensimmäinen alkio.
  s.foes.reverse();
  const first = v.item();
  first.id = 'ei muuta tilaa';
  f.x += 3;
  f.z += 1;
  close(v.item().x, first.x + 3);
  close(v.item().z, first.z + 1);
  // Tyhjin käsin syöte ei tee mitään eikä puukko palaa itsestään.
  v.step(30, tap);
  v.step(1, up);
  assert.equal(v.face(), null);
  assert.equal(v.item().state, 'attached');
  assert.equal(s.drill.contacts, 1);
  assert.match(v.status(), /kävele sen luo/);
  p.x = f.x;
  p.z = f.z + 1.6;
  v.step(.5);
  assert.equal(v.item().state, 'attached');
  // Lähelle käveleminen riittää, nappia ei tarvita.
  p.z = f.z + .8;
  v.step(1 / hz);
  assert.deepEqual(types(v), ['pickup']);
  assert.equal(v.item().id, id);
  assert.equal(v.item().state, 'held');
  assert.equal(s.drill.contacts, 1);
  // Heti noudon jälkeen annettu heitto ei katoa.
  v.step(1 / hz, throwAt(atan2(f.z - p.z, f.x - p.x)));
  v.step(.6);
  assert.equal(s.drill.contacts, 2);
}
{
  const {s, v, f, up} = run('puukko');
  v.step(.5, up);
  assert.equal(v.item().state, 'attached');
  s.foes = s.foes.filter(x => x !== f);
  v.step(1, tap);
  v.step(5, up);
  assert.equal(v.item().state, 'lost');
  assert.equal(v.drainEvents().filter(e => e.type === 'lost').length, 1);
  assert.equal(s.drill.contacts, 1);
}
console.log('OK · 20/60/120 Hz, liikkuva maali ja sen paikka, vaiheet, yksi tunnus ja itsestään tapahtuva nouto');
{
  const {s, v, p} = run('puukko');
  s.W = {touch: () => false, sight: () => true};
  v.step(1.5, throwAt(0));
  const ground = v.item();
  assert.equal(ground.state, 'ground');
  close(ground.x, p.x + flight.pull.puukko);
  close(ground.z, p.z);
  v.step(4, throwAt(0));
  assert.deepEqual(v.item(), ground);
  p.x = ground.x - .9;
  v.step(1 / 60);
  assert.equal(v.item().state, 'held');
  assert.equal(v.item().id, ground.id);
  assert.equal(s.drill.contacts, 0);
}
{
  // Seinään osunut puukko jää seinän eteen, eikä seinän läpi voi noutaa.
  const {s, v, p, f, up} = run('puukko');
  const start = p.z;
  s.W = {...s.W, touch: (x, z) => z < start - .6};
  v.step(.5, up);
  assert.equal(v.item().state, 'ground');
  assert(v.item().z >= start - .6);
  assert.equal(s.drill.contacts, 0);
  assert.equal(f.flash, 0);
  s.W = {...s.W, sight: () => false};
  v.step(2);
  assert.equal(v.item().state, 'ground');
  s.W = {...s.W, sight: () => true};
  v.step(1 / 60);
  assert.equal(v.item().state, 'held');
}
console.log('OK · ohimeno, este, pudotus, nouto läheltä ja näköyhteys');
{
  // Heitetty puukko jää aina paikkaan, johon pääsee kävelemään.
  const {s, v: _, p} = run('puukko'), W = s.W, g = .25, x0 = p.x, z0 = p.z, seen = new Set(['0,0']), queue = [[0, 0]];
  while (queue.length) {
    const [i, j] = queue.shift();
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const u = i + a, w = j + b, key = u + ',' + w;
      if (seen.has(key) || hypot(u, w) * g > 22 || !W.free(x0 + u * g, z0 + w * g, .27)) continue;
      seen.add(key);
      queue.push([u, w]);
    }
  }
  const cells = [...seen].map(k => k.split(',').map(Number)).filter(([i, j]) => hypot(i, j) * g < 15), rnd = TJ.rng(71);
  s.foes = [];
  for (let n = 0; n < 3000; n++) {
    const [i, j] = cells[rnd() * cells.length | 0];
    p.x = x0 + i * g;
    p.z = z0 + j * g;
    const v = create('puukko', s);
    v.step(.9, throwAt(rnd() * 7));
    const at = v.item();
    if (at.state === 'held') continue;
    const ci = Math.round((at.x - x0) / g), cj = Math.round((at.z - z0) / g);
    let ok = false;
    for (let u = -5; u <= 5 && !ok; u++) for (let w = -5; w <= 5 && !ok; w++) {
      if (!seen.has((ci + u) + ',' + (cj + w))) continue;
      const q = {x: x0 + (ci + u) * g, z: z0 + (cj + w) * g};
      ok = hypot(q.x - at.x, q.z - at.z) <= 1.1 && W.sight(q, at);
    }
    assert(ok, 'Puukko jäi tavoittamattomiin ' + JSON.stringify(at));
  }
  const drill = TJ.practice();
  place(drill);
  drill.foes.forEach((f, i) => {
    assert(W.sight(drill.P, f));
    assert(hypot(f.x - drill.P.x, f.z - drill.P.z) >= 1.4, 'taulu ' + i);
  });
}
console.log('OK · 3000 heittoa oikeassa maailmassa, jokaisen puukon saa takaisin, taulut avoimessa paikassa');
for (const kind of ['linko', 'puukko']) {
  const {s, v, up} = run(kind);
  let depth = 0;
  const colors = new Set();
  const canvas = new Proxy({
    save() { depth++; },
    restore() { assert(depth > 0); depth--; }
  }, {
    get(o, k) { return k in o ? o[k] : (...args) => assert(args.every(Number.isFinite), k); },
    set(o, k, x) { if (/Style$/.test(k)) colors.add(x); return true; }
  });
  const pos = (x, z, y = 0) => [x * 27, z * 27 - y * 17];
  for (const [seconds, input] of [[.2, {aim: 1}], [.3, {aim: -PI / 2}], [.17, up], [.1], [.3], [.4], [2]]) {
    v.step(seconds, input);
    const look = () => JSON.stringify([allowed(s), v.item(), v.targetState(0), v.status(), v.figure(), v.scene()]);
    const before = look();
    v.draw(canvas, pos, 1);
    v.draw(canvas, pos, 1);
    assert.equal(look(), before);
    assert(!/null/.test(JSON.stringify(v.figure().right)));
    assert.equal(depth, 0);
  }
  // Turkoosia voimakenttää ei ole: sinivihreän hehkun sävyjä ei käytetä.
  for (const c of colors) {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
    assert(!(g > 150 && b > 150 && r < .75 * Math.min(g, b)), 'turkoosi ' + c);
  }
}
console.log('OK · HUD palautuu, piirto jättää tilan ennalleen, ei turkoosia');
