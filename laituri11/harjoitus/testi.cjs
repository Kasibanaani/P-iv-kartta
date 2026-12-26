// node laituri11/harjoitus/testi.cjs
'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const {create} = require('./valineet.js');
const src = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const TJ = Function(src.match(/<script id="engine">([\s\S]*?)<\/script>/)[1] + ';return TJ')();
const tap = {shot: {move: 'left'}};
const side = {shot: {move: 'spin', spinDir: -1}};
const close = (a, b) => assert(Math.abs(a - b) < 1e-6, a + ' ≠ ' + b);
const run = (kind, rank) => {
  const s = TJ.practice(rank), v = create(kind, s);
  return {s, v, f: s.foes[0], p: s.P};
};
const allowed = s => JSON.stringify([s.P, s.hits, s.deaths, s.ev, s.stage, s.dump(),
  s.foes.map(({flash, ...rest}) => rest), s.drill.best, s.drill.fixed, s.want, s.attack]);
assert.throws(() => create('linko', TJ.create()), TypeError);
assert.throws(() => create('maila', TJ.practice()), TypeError);
assert.deepEqual(TJ.ranks.map(r => r.at), [0, 2, 5, 11, 22]);

for (const kind of ['linko', 'puukko']) {
  const {s, v, f} = run(kind), before = allowed(s);
  v.step(.8);
  v.step(.5, {ready: true});
  assert.equal(s.drill.contacts, 0);
  assert.equal(typeof v.status(), 'string');
  assert.deepEqual(v.drainEvents(), []);
  v.step(.05, tap);
  v.step(.05, side); // Ei kahta toimintoa päällekkäin.
  assert.equal(s.drill.contacts, 0);
  v.step(.2);
  assert.equal(s.drill.contacts, 1);
  assert.equal(f.flash, 1);
  assert.equal(v.item().state, 'held');
  assert.equal(v.targetState(0).phase, kind === 'linko' ? 'flinch' : 'stagger');
  assert.equal(v.drainEvents().filter(e => e.type === 'start').length, 1);
  assert.deepEqual(tap, {shot: {move: 'left'}});
  v.step(10);
  assert.equal(v.targetState(0).phase, 'idle');
  assert.equal(allowed(s), before);
  s.step(.3, {});
  assert.equal(f.flash, 0);
}
console.log('OK · vain harjoitus, valmius, syötteen eristys, lähi ja kivi, ei pysyviä muutoksia');

for (const input of [tap, side]) {
  let prev = -1;
  for (const [i, rank] of TJ.ranks.entries()) {
    const {s, v, f} = run('linko', rank), before = allowed(s);
    v.step(input === tap ? .41 : .57, input);
    const contact = v.drainEvents().find(e => e.type === 'contact');
    assert.equal(contact.rank, i);
    assert.equal(contact.move, input === tap ? 'stone' : 'orbit');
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
console.log('OK · molemmat linkoliikkeet, viisi lukittua tasoa, oma kehitys ja pysäytyksen päättyminen');

for (const hz of [20, 60, 120]) {
  const {s, v, p, f} = run('puukko');
  const id = v.item().id;
  const wait = seconds => {
    for (let i = 0; i < Math.round(hz * seconds); i++) v.step(1 / hz);
  };
  v.step(0, side);
  wait(.15);
  assert.equal(v.item().state, 'flight');
  v.step(0, tap);
  wait(.15);
  assert.equal(v.item().state, 'attached');
  assert.equal(v.item().targetId, 0);
  assert.equal(v.targetState(0).phase, 'stagger');
  assert.equal(s.drill.contacts, 1);
  assert.deepEqual(v.drainEvents().map(e => e.type), ['start', 'launch', 'contact', 'attached', 'shout']);
  assert.deepEqual(v.drainEvents(), []);
  for (const [time, phase] of [[.25, 'fall'], [.3, 'down'], [.65, 'rise'], [.4, 'idle']]) {
    wait(time);
    f.x += .47;
    f.z -= .34;
    f.a += .42;
    const pose = v.targetState(f.id);
    assert.equal(pose.phase, phase);
    assert.equal(v.item().id, id);
    for (const key of ['x', 'z', 'y']) close(v.item()[key], pose.slot[key]);
    if (phase === 'down') assert(pose.slot.y < .2);
  }
  // Paikka ei ole osuman aikainen koordinaatti eikä listan ensimmäinen alkio.
  s.foes.reverse();
  const first = v.item();
  first.id = 'ei muuta tilaa';
  f.x += 3;
  f.z += 1;
  close(v.item().x, first.x + 3);
  close(v.item().z, first.z + 1);
  v.step(30, tap);
  v.step(1, side);
  assert.equal(v.item().state, 'attached');
  assert.equal(s.drill.contacts, 1);
  assert.equal(v.item().targetId, f.id);
  p.x = f.x;
  p.z = f.z + .5;
  v.step(4);
  assert.equal(v.item().state, 'attached');
  assert.match(v.status(), /Nouda/);
  v.step(.25, tap);
  assert.deepEqual(v.drainEvents().map(e => e.type), ['pickup']);
  assert.equal(v.item().id, id);
  assert.equal(v.item().state, 'held');
  assert.equal(s.drill.contacts, 1);
  v.step(1, side);
  assert.equal(v.item().id, id);
  assert.equal(v.item().state, 'attached');
  assert.equal(s.drill.contacts, 2);
  s.foes = s.foes.filter(x => x !== f);
  v.step(1, tap);
  v.step(5, side);
  assert.equal(v.item().state, 'lost');
  assert.equal(v.drainEvents().filter(e => e.type === 'lost').length, 1);
  assert.equal(s.drill.contacts, 2);
}
console.log('OK · 20/60/120 Hz, liikkuva maali ja sen paikka, vaiheet, huuto, yksi tunnus ja nouto');
{
  const {s, v, p} = run('puukko');
  p.ta = 0;
  v.step(1.5, side);
  const ground = v.item();
  assert.equal(ground.state, 'ground');
  close(ground.x, p.x + 4.2);
  close(ground.z, p.z);
  v.step(4, side);
  assert.deepEqual(v.item(), ground);
  p.x = ground.x;
  v.step(1, tap);
  assert.equal(v.item().state, 'held');
  assert.equal(v.item().id, ground.id);
  assert.equal(s.drill.contacts, 0);
}
{
  const {s, v, p, f} = run('puukko');
  const start = p.z;
  s.W = {...s.W, touch: (x, z) => z < start - .6};
  v.step(1, side);
  assert.equal(v.item().state, 'ground');
  assert(v.item().z >= start - .6);
  assert.equal(s.drill.contacts, 0);
  assert.equal(f.flash, 0);
}
console.log('OK · suunta P.ta, ohimeno, este, pudotus ja nouto');
{
  const {s, v} = run('puukko');
  let depth = 0;
  const canvas = new Proxy({
    save() { depth++; },
    restore() { assert(depth > 0); depth--; }
  }, {get(o, k) { return k in o ? o[k] : (...args) => assert(args.every(Number.isFinite), k); }});
  const pos = (x,z,y=0) => [x * 27, z * 27 - y * 17];
  for (const [seconds, input] of [[.17,side],[.3],[.4],[2]]) {
    v.step(seconds,input);
    const before = [allowed(s),v.item(),v.targetState(0),v.status()];
    v.draw(canvas,pos,1);
    v.draw(canvas,pos,1);
    assert.deepEqual([allowed(s),v.item(),v.targetState(0),v.status()],before);
    assert.equal(depth,0);
  }
  assert.equal(v.drainEvents().filter(e => e.type==='shout').length,1);
}
console.log('OK · HUD palautuu ja kaksi piirtoa jättävät tilan ennalleen');
