// Harjoituksella ja kaupunkikokeella on erillinen tila. Vain kaupungissa on reppu.
// Tämä tiedosto laskee säännöt, asennot ja HUD-tehosteet. Hahmon ja esineet piirtää index.html.
(function () {
  'use strict';
  const {sin, cos, hypot, PI, max, min, exp, atan2} = Math;
  const TAU = 2 * PI;
  const clamp = x => min(1, max(0, x));
  const ease = x => x * x * (3 - 2 * x);
  const mix = (a, b, k) => a + (b - a) * k;
  const levels = [0, 2, 5, 11, 22];
  const names = ['Alku', 'Askel', 'Rytmi', 'Virta', 'Pyörre'];
  const stops = [0, .22, .45, .74, 1.08];
  // Kantama metreinä ja lentovauhti m/s. pull on vedetty heitto, tap napautus.
  const flight = {pull: {linko: 7.5, puukko: 6}, tap: 5, speed: {linko: 17, puukko: 13}};
  const near = 1.55, pick = 1.15;
  const stepFrom = (p, a, d) => ({x: p.x + cos(a) * d, z: p.z + sin(a) * d});
  const distance = (a, b) => hypot(a.x - b.x, a.z - b.z);
  const ink = '#102331', chalk = '#ffe9bd', gold = '#ffcb75', white = '#fff6db';

  /* Asento on lukujono, joten jokainen liike on sama käyrä läpi avainasentojen.
     Kädet ja terä ovat hahmon omassa suunnassa: vasemmalle, ylös, eteen. */
  const pose = (twist, pitch, lean, dip, fwd, step, right, left, blade, own = 1) =>
    [twist, pitch, lean, dip, fwd, step, ...right, ...left, ...blade, own];
  const rest = pose(0, 0, 0, 0, 0, 0, [-.3, .6, .14], [.3, .6, .14], [-.12, -.3, .95], 0);
  // Avaimen aika 1 on irrotus tai osuma, 2 paluu lepoon.
  const moves = {
    throw: [
      [.36, pose(.72, -.16, .06, .07, -.09, .8, [-.35, 1.1, -.25], [.1, 1.02, .42], [-.15, .25, -.95])],
      [.74, pose(.12, .02, .02, .04, .06, 1, [-.25, 1.36, .08], [.26, .9, .24], [-.05, .98, -.1])],
      [1, pose(-.38, .28, -.05, .04, .18, 1, [-.08, 1.13, .46], [.36, .72, -.12], [0, .2, .98])],
      [1.36, pose(-.8, .46, -.12, .1, .21, 1, [.22, .6, .4], [.4, .62, -.22], [.5, -.62, .6])],
      [1.62, pose(-.55, .3, -.08, .07, .14, .8, [.12, .56, .34], [.36, .6, -.1], [.35, -.6, .7], .8)]
    ],
    near: [
      [.5, pose(.85, .04, .1, .09, -.06, .7, [-.45, .86, -.12], [.2, .86, .32], [-.75, .05, -.6])],
      [1, pose(-.02, .2, 0, .07, .3, 1, [-.1, .86, .5], [.36, .74, -.1], [-.05, 0, 1])],
      [1.3, pose(-.85, .22, -.1, .08, .3, 1, [.34, .84, .26], [.4, .66, -.3], [.92, .05, .25])],
      [1.6, pose(-.6, .14, -.06, .05, .18, .7, [.3, .76, .24], [.36, .62, -.1], [.8, -.1, .5], .85)]
    ],
    sling: [
      [.5, pose(.42, -.08, .04, .06, -.05, .8, [-.2, 1.3, -.02], [.14, 1.04, .42], [0, -1, .1])],
      [1, pose(-.28, .22, -.05, .02, .16, 1, [-.04, 1.24, .36], [.34, .76, .02], [0, -1, .1])],
      [1.34, pose(-.72, .4, -.12, .1, .2, 1, [.2, .74, .44], [.4, .62, -.22], [0, -1, .1])],
      [1.62, pose(-.45, .24, -.06, .06, .12, .7, [.08, .6, .34], [.36, .6, -.08], [0, -1, .1], .8)]
    ]
  };
  // Epätasavälinen Catmull–Rom. Nopeus jatkuu avainten yli, joten liike ei nyi.
  function track(keys, u) {
    let i = 0;
    while (i < keys.length - 2 && u > keys[i + 1][0]) i++;
    const [t0, a] = keys[i], [t1, b] = keys[i + 1], p = keys[i - 1], n = keys[i + 2], h = t1 - t0;
    const q = clamp((u - t0) / h), q2 = q * q, q3 = q2 * q;
    return a.map((v, j) => {
      const s = p ? (b[j] - p[1][j]) / (t1 - p[0]) : 0, e = n ? (n[1][j] - v) / (n[0] - t0) : 0;
      return (2 * q3 - 3 * q2 + 1) * v + (q3 - 2 * q2 + q) * h * s + (3 * q2 - 2 * q3) * b[j] + (q3 - q2) * h * e;
    });
  }

  // Heittoharjoituksen taulut kauemmas kuin mailan ulottuville, avoimeen paikkaan.
  function place(S) {
    [[0, 3], [-.62, 4.3], [.66, 4.8], [PI, 1.9]].forEach(([a, d], i) => {
      const f = S.foes[i];
      for (; d > 1.5; d -= .3) {
        const at = {x: S.P.x + d * sin(a), z: S.P.z - d * cos(a)};
        let open = S.W.free(at.x, at.z, f.r) && S.W.sight(S.P, at);
        for (let q = .3; open && q < d; q += .1) {
          open = !S.W.touch(S.P.x + q * sin(a), S.P.z - q * cos(a), .06);
        }
        if (open) { Object.assign(f, at); return; }
      }
    });
  }

  function create(kind, S) {
    if (!S?.drill || !['linko', 'puukko'].includes(kind)) {
      throw new TypeError('Valitse harjoituksessa linko tai puukko.');
    }
    return build(kind, S);
  }

  function build(kind, S, town = false) {
    const sling = kind === 'linko';
    let P = S.P, room = null, droppedIn = null;
    // Kadun ja kerroksen metrit ovat eri koordinaatistoja. Maassa
    // oleva esine pysyy siinä kerroksessa, johon se jäi.
    const here = () => droppedIn === (room?.id ?? null);
    const sameArea = (a, b) => {
      if (!room) return true;
      const {at} = globalThis.LautturiRetki.indoorPlan(room);
      return at(a.x, a.z) === at(b.x, b.z);
    };
    const blocked = (x, z) => room ?
      !globalThis.LautturiRetki.free(room, x, z, .05) || !sameArea(P, {x, z}) :
      S.W?.touch?.(x, z, .05);
    const drill = town ? {contacts: 0, fixed: true} : S.drill;
    const active = () => town ? !S.drill : S.drill === drill;
    // Kaupungissa osumatarkistukseen riittävät lähistön elävät zombit.
    // Kiinnittynyt esine löytää kohteensa koko alueelta myös pelaajan siirtyessä.
    const zombie = f => f.t === 'raato' && !f.dead && f.hp > 0;
    const nearby = () => room ? [] : town ? S.foes.filter(f => zombie(f) &&
      Math.abs(P.x - f.x) < 12 && Math.abs(P.z - f.z) < 12) : S.foes;
    const token = {id: kind + '-1', kind, state: 'held', targetId: null};
    const reactions = new Map(), turns = new Map(), events = [];
    let now = 0, skill = town ? levels[levels.length - 1] : S.hits || 0, action = null, cooldown = 0, cycle = 1, want = null;
    // aim on vedon suunta tai null. phi on lingon kulma: 0 eteen, + oikealle, kiertää pienenevään suuntaan.
    let aim = null, held = 0, phi = 1.2, omega = 0, body = rest.slice(), landed = -9, grab = null, drop = .06;
    const level = () => town && S.voima ? S.voima.rank(kind) : levels.filter(n => n <= skill).length - 1;
    const target = id => S.foes.find(f => f.id === id && (!town || zombie(f)));
    const clear = (a, b) => !S.W?.sight || S.W.sight(a, b);
    function emit(type, targetId = null, data = {}) {
      if (events.length === 64) events.shift();
      events.push({type, time: now, itemId: token.id, targetId, ...data});
    }

    // Julkinen asento ja piirto käyttävät samaa liikkuvaa esinepistettä.
    function targetState(id) {
      const f = target(id);
      if (!f) return null;
      const r = reactions.get(id);
      let age = r ? now - r.start : 0;
      let phase = 'idle', progress = 0, remaining = 0;
      for (const [name, duration] of r?.phases || []) {
        if (age < duration) {
          phase = name;
          progress = clamp(age / duration);
          remaining = duration - age;
          break;
        }
        age -= duration;
      }
      const fallen = phase === 'fall' ? progress ** 2 : phase === 'down' ? 1 - .06 * sin(PI * clamp(progress * 5)) :
        phase === 'rise' ? 1 - ease(progress) : 0;
      // Isku kallistaa taulua taakse. Se heilahtaa vaimeten takaisin.
      const since = r ? now - r.start : 9;
      const tilt = r && phase !== 'fall' && phase !== 'down' && phase !== 'rise' ?
        r.force * exp(-5 * since) * sin(19 * since + .35) : 0;
      const lean = 1.38 * fallen + tilt, h = .92;
      const slot = stepFrom(f, (f.a || 0) + PI, h * sin(lean) - .07 * cos(lean + .4));
      slot.y = h * cos(lean) + .07 * sin(lean + .4);
      return {id, phase, progress, remaining, stopped: phase === 'stopped', drop: fallen, tilt, lean,
        turn: turns.get(id) || 0, slot};
    }

    // Hahmon oma suunta → maailma.
    const world = (v, a = P.a) => ({
      x: P.x + v[2] * cos(a) + v[0] * sin(a), z: P.z + v[2] * sin(a) - v[0] * cos(a), y: v[1]
    });
    const current = (a = action, age = a?.age) => a ? track(a.keys, age < a.wind ? age / a.wind :
      min(2, 1 + (age - a.wind) / a.after)) : body;
    // Askel eteen siirtää myös käsiä.
    const hand = (b, i = 6) => [b[i], b[i + 1], b[i + 2] + b[4]];
    const whirling = () => sling && (action ? !action.origin : held > .02);
    const radius = () => mix(.3, .64, ease(clamp(held * 1.4 + (action ? 1.6 * action.age / action.wind : 0))));
    function stoneSpot(b = current(), angle = phi, r = radius()) {
      return [b[6] - r * sin(angle), b[7] + .1, b[8] + b[4] + r * cos(angle)];
    }

    function item() {
      if (token.state === 'attached') {
        const at = targetState(token.targetId);
        return at ? {...token, ...at.slot} :
          {...token, state: town ? 'ground' : 'lost', targetId: null, y: .06};
      }
      if (token.state === 'held') return {...token, ...world(hand(current()))};
      if (token.state === 'ground') {
        return {...token, y: max(.06, drop - 6 * (now - landed) ** 2)};
      }
      return {...token};
    }
    const canPick = point => here() && distance(P, point) <= pick &&
      (room ? globalThis.LautturiRetki.indoorSight(room, P, point) : clear(P, point));

    function hit(f, a) {
      const rank = level(), stop = town && sling ? 2.7 : stops[rank];
      const thrown = a.move === 'throw';
      const phases = sling ? [['flinch', .14], ['stopped', stop]] :
        town ? [['stagger', thrown ? .64 : .36]] :
        thrown ? [['stagger', .17], ['fall', .3], ['down', .64], ['rise', .4]] :
          [['stagger', .36]];
      const from = thrown || sling ? {...a.point} : {...targetState(f.id).slot};
      reactions.set(f.id, {start: now, phases, from, force: sling ? .34 : thrown ? .4 : .22, dir: a.dir});
      if (town) {
        S.voima?.assisted(f);
        const duration = phases.reduce((sum, phase) => sum + phase[1], 0);
        f.tm = max(f.st === 'stagger' ? f.tm : 0, duration);
        f.st = 'stagger';
        if (S.voima?.gearHit?.(f, kind, a.angle)) reactions.delete(f.id);
        else S.voima?.react?.(f, a.move === 'orbit' || S.voima && !S.voima.can(f) ? 'fall' : 'stumble', a.angle, thrown || sling ? 1.1 : .9);
      } else f.flash = 1; // TJ.practice häivyttää välähdyksen.
      drill.contacts++;
      drill.result = sling ? (stop ? 'Pysäytys' : 'Hipaisu') : thrown ? (town ? 'Puukko kiinni' : 'Kiinni maalissa') : 'Horjahdus';
      emit('contact', f.id, {move: a.move, rank, stop: sling ? stop : 0, angle: a.angle, ...from});
      if (town && f.dead) drill.result = 'Zombi kaatui';
      if (thrown && town && f.dead) {
        // Yksi ja sama esine putoaa heti takaisin noudettavaksi.
        landed = now; drop = .55;
        Object.assign(token, {state: 'ground', targetId: null, x: f.x, z: f.z, y: .06});
        emit('dropped', null, {x: f.x, z: f.z, y: drop, angle: a.angle});
      } else if (thrown) {
        token.state = 'attached';
        token.targetId = f.id;
        landed = now;
        emit('attached', f.id);
        if (!town) emit('shout', f.id);
      }
      if (!drill.fixed) {
        skill++;
        if (level() !== rank) emit('level', null, {rank: level()});
      }
    }

    function end(a, f) {
      a.done = true;
      if (f) hit(f, a);
      else {
        drill.result = 'Ohi';
        if (a.move === 'throw') {
          drop = a.point.y;
          landed = now;
          Object.assign(token, a.point, {state: 'ground'});
          emit('dropped', null, {...a.point, angle: a.angle});
        } else emit('miss', null, {move: a.move, angle: a.angle, ...a.point});
      }
    }

    // Heiton suora rata: ensimmäinen taulu, seinä tai kantaman pää.
    function trace(angle, limit, foes = nearby()) {
      for (let d = 0; d < limit; d += .05) {
        const q = stepFrom(P, angle, d);
        if (blocked(q.x, q.z)) return {d, f: null, wall: true};
        const f = foes.find(f => distance(q, f) <= .38 && clear(P, f));
        if (f) return {d, f, wall: false};
      }
      return {d: limit, f: null, wall: false};
    }
    const canThrow = () => token.state === 'held' && !grab;

    // Yksi syöte käynnistää yhden liikkeen. Pelkkä tähtäys ei käytä välinettä.
    function begin({move, a: angle = P.ta, spinDir}) {
      if (token.state !== 'held') return;
      if (action || grab || cooldown > 0) {
        // Hiukan etuajassa irrotettu heitto lähtee heti, kun käsi vapautuu.
        if (cooldown < .26) want = {shot: {move, a: angle, spinDir}, until: now + .3};
        return;
      }
      const pull = move === 'throw' || move === 'spin';
      const type = sling ? (pull ? 'orbit' : 'stone') : pull ? 'throw' : 'near';
      if (town && S.voima && type !== 'near') angle = S.voima.vary(angle, kind);
      const a = action = {move: type, age: 0, angle, dir: spinDir === -1 ? -1 : 1, distance: 0, after: .34,
        limit: sling && !pull ? flight.tap : flight.pull[kind], speed: flight.speed[kind]};
      if (sling) {
        // Kivi lähtee kehän siitä kohdasta, jossa kulkusuunta osoittaa maaliin.
        const exit = .62;
        a.phi = phi;
        a.omega = omega;
        a.turn = ((phi - exit - 1.9) % TAU + TAU) % TAU + 1.9;
        a.wind = .13 + .1 * (a.turn - 1.9) / TAU + .1 * (1 - clamp(held * 1.6));
      } else a.wind = type === 'near' ? .14 : .11 + .09 * (1 - clamp(held * 1.3));
      a.keys = [[0, body.slice()], ...moves[sling ? 'sling' : type], [2, rest]];
      cycle = (a.wind + a.after + .05 - .023 * level()) / max(.6, S.voima?.pace(S.P) ?? 1);
      cooldown = cycle;
      drill.result = {near: 'Lähi', throw: 'Heitto', orbit: 'Linko', stone: 'Pikakivi'}[type];
      emit('start', null, {move: type});
    }

    function launch(a) {
      a.origin = {x: P.x, z: P.z};
      const b = current(a, a.wind), v = sling ? stoneSpot(b, .62, .64) : hand(b);
      // Esine lähtee kädestä ja liukuu ensimetreillä heiton keskilinjalle.
      a.side = v[0];
      a.start = max(0, v[2]);
      a.high = v[1];
      a.aimed = max(.5, trace(a.angle, a.limit).d);
      // Este mitataan pelaajasta asti, joten ojennettu käsi ei heitä ohuen aidan läpi.
      const wall = trace(a.angle, a.limit, []);
      a.stop = wall.wall ? max(0, wall.d - .1) : a.limit;
      a.point = world(v, a.angle);
      a.flights = max(1, Math.round(a.aimed / 1.9));
      if (!sling) {
        droppedIn = room?.id ?? null;
        token.state = 'flight';
      }
      emit('launch', null, {move: a.move, angle: a.angle, ...a.point});
    }
    function along(a, d) {
      const off = a.side * (1 - ease(clamp((d - a.start) / 1.6))), k = d / a.limit;
      const p = stepFrom(a.origin, a.angle, d);
      return {x: p.x + off * sin(a.angle), z: p.z - off * cos(a.angle),
        y: mix(a.high, .92, ease(clamp((d - a.start) / 1.3))) + .16 * sin(PI * k) - .84 * k ** 5};
    }

    function advance(dt) {
      now += dt;
      cooldown = max(0, cooldown - dt);
      if (grab && now - grab.start > .2) grab = null;
      if (!town) for (const f of S.foes) if (!targetState(f.id).stopped) turns.set(f.id, (turns.get(f.id) || f.id) + dt * 1.15);
      if (want && !action && !grab && cooldown === 0) {
        const {shot, until} = want;
        want = null;
        if (now < until) begin(shot);
      }
      const a = action;
      if (!a) {
        const on = aim != null && canThrow() ? 1 : 0;
        held = on ? min(1, held + dt / .34) : max(0, held - dt / .16);
        // Linko kiihtyy pään päällä niin kauan kuin tähtäät.
        const speed = on * (9 + 9 * ease(held)), before = phi;
        omega += (speed - omega) * (1 - exp(-9 * dt));
        phi -= omega * dt;
        if (sling && on && Math.floor(before / TAU) !== Math.floor(phi / TAU)) emit('whirl', null, {speed: omega});
        const goal = on ? ready() : rest, k = 1 - exp(-(on ? 17 : 11) * dt);
        for (let i = 0; i < body.length; i++) body[i] += (goal[i] - body[i]) * k;
        return;
      }
      const before = a.age;
      a.age += dt;
      if (sling && a.age < a.wind) {
        // Kulma jatkuu tähtäyksen vauhdista ja on nopeimmillaan irrotuksessa.
        const q = a.age / a.wind, s = min(a.omega * a.wind, a.turn * .9), e = a.turn * 1.9;
        phi = a.phi - ((3 * q * q - 2 * q ** 3) * a.turn + (q ** 3 - 2 * q * q + q) * s + (q ** 3 - q * q) * e);
      }
      if (a.age >= a.wind && !a.done) {
        if (a.move === 'near') {
          const candidates = nearby().filter(f => {
            const d = distance(P, f);
            return d <= near && (f.x - P.x) * cos(a.angle) + (f.z - P.z) * sin(a.angle) >= .7 * d && clear(P, f);
          });
          a.point = world([0, .9, .9], a.angle);
          end(a, candidates.sort((f, g) => distance(P, f) - distance(P, g))[0]);
        } else {
          if (before < a.wind) launch(a);
          const d = min(a.stop, max(a.start, .1) + (a.age - a.wind) * a.speed);
          const point = stepFrom(a.origin, a.angle, d);
          // Lähellä seisova taulu osuu heti, vaikka esine lähtee ojennetusta kädestä.
          const f = nearby().find(f => (distance(point, f) <= .38 ||
            !a.checked && distance(a.origin, f) < d && distance(stepFrom(a.origin, a.angle, distance(a.origin, f)), f) <= .38) && clear(a.origin, f));
          a.checked = true;
          a.distance = d;
          a.point = along(a, d);
          // Lyhyellä matkalla käden sivusiirtymä ei saa viedä
          // esinettä seinän taakse tai viereisen tilan puolelle.
          if (room && (!sameArea(a.origin, a.point) ||
            !globalThis.LautturiRetki.free(room, a.point.x, a.point.z, .02))) {
            a.point.x = point.x; a.point.z = point.z;
          }
          if (!sling) Object.assign(token, a.point);
          if (f || d >= a.stop) end(a, f);
        }
      }
      if (a.age >= a.wind + a.after && a.done) {
        action = null;
        body = rest.slice();
        held = omega = 0;
        phi = 1.2;
      }
    }
    // Tähtäysasento. Vasen käsi osoittaa maaliin, oikea on ladattu.
    function ready() {
      if (!sling) {
        return pose(.6, -.1, .05, .06 + .008 * sin(now * 5), -.06, .75,
          [-.33, 1.14 + .012 * sin(now * 5), -.2], [.1, 1.04, .43], [-.12, .45, -.88]);
      }
      const lead = phi - .8;
      return pose(.3 + .07 * sin(phi), .03, .05 * sin(phi), .05 + .012 * cos(phi), -.03 + .03 * cos(phi), .7,
        [-.13 - .06 * sin(lead), 1.32, .06 + .06 * cos(lead)], [.12, 1.04, .43], [0, -1, .1]);
    }

    function step(dt, I = {}) {
      if (!active() || !Number.isFinite(dt) || dt < 0) return;
      if (!town && token.state === 'attached' && !target(token.targetId)) {
        emit('lost', token.targetId);
        Object.assign(token, {state: 'lost', targetId: null});
        drill.result = 'Menetetty';
      }
      aim = Number.isFinite(I.aim) ? I.aim : null;
      if (I.shot) begin(I.shot);
      // Myös pitkän ruudun aikana tarkistetaan koko liikerata.
      while (dt > 1e-9) {
        const part = min(dt, 1 / 120);
        advance(part);
        dt -= part;
      }
      if (town) follow();
      // Puukko tulee mukaan itsestään, kun sen luo kävelee.
      if ((token.state === 'ground' || token.state === 'attached') && now - landed > .55) {
        const point = item();
        if (canPick(point)) {
          emit('pickup', token.targetId, {x: point.x, y: point.y, z: point.z});
          grab = {start: now, from: point};
          token.state = 'held';
          token.targetId = null;
          drill.result = 'Noudettu';
        }
      }
      for (const [id, r] of reactions) {
        if (now - r.start > 1.6 || !target(id)) reactions.delete(id);
      }
    }

    function status() {
      if (token.state === 'lost') return 'Menetetty · aloita uudelleen';
      if (token.state !== 'held' && (!here() || !sameArea(P, token))) return 'Puukko jäi toiseen tilaan';
      if (token.state === 'ground' || token.state === 'attached') {
        return 'Puukko ' + (token.state === 'ground' ? 'maassa' : town ? 'kiinni' : 'taulussa') + ' · kävele sen luo';
      }
      const cue = action ? drill.result : aim != null ? 'Päästä irti' : cooldown > 0 ? 'Odota' : 'Vedä ja päästä irti';
      return names[level()] + ' · ' + cue;
    }

    /* Hahmon piirtoa varten. Suunta säilyy heiton loppuun, vaikka juokset muualle. */
    const face = () => action ? action.angle : aim != null && canThrow() ? aim : null;
    function figure() {
      const b = current(), g = grab ? clamp((now - grab.start) / .2) : 1, bend = sin(PI * g);
      return {twist: b[0], pitch: b[1] + .3 * bend, lean: b[2], dip: b[3] + .1 * bend, fwd: b[4], step: clamp(b[5]),
        right: hand(b), left: hand(b, 9), blade: b.slice(12, 15), own: clamp(b[15]), lead: -1, hop: 0, turn: 0,
        kind, whirl: whirling() ? {phi, r: radius()} : null, loaded: sling && !action?.origin,
        knife: !sling && token.state === 'held', grab: grab ? {k: ease(g), ...grab.from} : null};
    }
    // Lentävät ja irralliset esineet sekä taulut kolmiulotteista piirtoa varten.
    function scene() {
      const a = action, out = {targets: town ? [] : S.foes.map(f => ({f, ...targetState(f.id)})), stone: null, knife: null};
      if (a?.point && !a.done && sameArea(P, a.point)) {
        if (sling) out.stone = {...a.point, spin: a.distance * 5};
        else {
          // Pyörähdysten määrä sovitetaan matkaan, joten terä saapuu aina kärki edellä.
          const turn = TAU * a.flights * clamp((a.distance - a.start) / max(.2, a.aimed - a.start));
          const c = cos(turn), s = -sin(turn);
          out.knife = {...a.point, dir: [c * cos(a.angle) - .5 * s * sin(a.angle), .85 * s + .05, c * sin(a.angle) + .5 * s * cos(a.angle)]};
        }
        out.angle = a.angle;
      } else if (token.state === 'ground' || token.state === 'attached') {
        if (!here() || !sameArea(P, token)) return out;
        const at = item(), shake = .3 * exp(-7 * (now - landed)) * sin(58 * (now - landed));
        if (at.state === 'attached') {
          const s = targetState(token.targetId), n = target(token.targetId).a + PI, l = s.lean + .4;
          out.knife = {...at, dir: [cos(n) * cos(l) - shake * sin(n), -sin(l) + shake * .4, sin(n) * cos(l) + shake * cos(n)], stuck: true, target: town ? target(token.targetId) : null};
        } else out.knife = {...at, dir: [.5 + shake, -.8, .3], stuck: true};
      }
      return out;
    }

    function draw(c, pos, t = now) {
      if (!active()) return;
      const xy = p => pos(p.x, p.z, p.y || 0);
      const [u, v] = xy(P);
      const span = ([x, y]) => hypot(x - u, y - v);
      const metre = max(span(pos(P.x + 1, P.z)), span(pos(P.x, P.z + 1)));
      const size = min(23, max(11, .38 * metre));
      const line = (points, color, width) => {
        c.beginPath();
        for (const [x, y] of points) c.lineTo(x, y);
        c.strokeStyle = color;
        c.lineWidth = width;
        c.stroke();
      };
      const shape = (points, color) => {
        c.beginPath();
        for (const [x, y] of points) c.lineTo(x, y);
        c.closePath();
        c.fillStyle = color;
        c.fill();
      };
      function disc(x, y, radius, fill, stroke, width = 1, begin = 0, end = TAU) {
        c.beginPath();
        c.arc(x, y, radius, begin, end);
        if (fill) { c.fillStyle = fill; c.fill(); }
        if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
      }
      const ring = (p, r, color, width, from = 0, to = TAU) => {
        const n = 26, points = [];
        for (let i = 0; i <= n; i++) {
          const q = mix(from, to, i / n);
          points.push(pos(p.x + r * cos(q), p.z + r * sin(q), .03));
        }
        line(points, color, width);
      };
      // Kapeneva häntä: sisäkkäiset kerrokset, kirkkain esineen puolella.
      function streak(points, width, color, alpha) {
        for (let k = 1; k <= 4; k++) {
          const n = Math.ceil((points.length - 1) * k / 4), left = [], right = [];
          for (let i = 0; i <= n; i++) {
            const [x, y] = points[i], [a, b] = points[min(i + 1, points.length - 1)], [e, f] = points[max(0, i - 1)];
            const l = hypot(a - e, b - f) || 1, w = width * (1 - i / n) / 2;
            left.push([x - (b - f) / l * w, y + (a - e) / l * w]);
            right.unshift([x + (b - f) / l * w, y - (a - e) / l * w]);
          }
          c.globalAlpha = alpha / 3;
          shape([...left, ...right], color);
        }
        c.globalAlpha = 1;
      }

      // Tähtäyskaista maassa näyttää koko kantaman ja sen, mihin heitto pysähtyy.
      function lane() {
        const way = trace(aim, flight.pull[kind]), show = clamp(held * 2.5);
        // Ylöspäin tähdätessä kaista alkaa vasta hahmon pään takaa.
        const [ax, ay] = pos(P.x + cos(aim), P.z + sin(aim));
        const from = .55 + .95 * max(0, (v - ay) / (hypot(ax - u, ay - v) || 1)) ** 2;
        if (way.d <= from + .1) return;
        const spot = (d, s) => pos(P.x + d * cos(aim) - s * sin(aim), P.z + d * sin(aim) + s * cos(aim), .03);
        const tip = way.d, spread = S.voima?.spread(kind);
        const w = spread ? tip * Math.tan(spread) : sling ? .13 : .16;
        c.globalAlpha = .2 * show;
        const baseWidth = spread ? from * Math.tan(spread) : w * .5;
        shape([spot(from, baseWidth), spot(tip, w), spot(tip, -w), spot(from, -baseWidth)], white);
        c.globalAlpha = .75 * show;
        for (const s of [-1, 1]) line([spot(from, s * baseWidth), spot(tip, s * w)], white, 1.1);
        for (let i = 0; i < 9; i++) {
          const d = from + ((i + t * 2.2 % 1) * .8);
          if (d > tip - .22) break;
          c.globalAlpha = .7 * show * min(1, (d - from) * 2, (tip - d) * 2);
          line([spot(d, min(.12,w * .55)), spot(d + .13, 0), spot(d, -min(.12,w * .55))], chalk, 1.8);
        }
        c.globalAlpha = show;
        if (way.f) {
          const r = .52 + .035 * sin(t * 9);
          for (let i = 0; i < 4; i++) ring(way.f, r, ink, 4.4, i * PI / 2 + t + .3, i * PI / 2 + t + 1.27);
          for (let i = 0; i < 4; i++) ring(way.f, r, gold, 2.3, i * PI / 2 + t + .3, i * PI / 2 + t + 1.27);
        } else {
          const end = stepFrom(P, aim, tip);
          ring(end, .2, ink, 3.6);
          ring(end, .2, way.wall ? '#e9a184' : chalk, 1.8);
        }
        c.globalAlpha = 1;
      }

      // Taulun oma merkki: jäljellä oleva pysähdys hupenevana kehänä.
      function halt(f) {
        const s = targetState(f.id);
        if (!s.stopped) return;
        const k = 1 - s.progress;
        ring(f, .62, '#102331aa', 4.6);
        ring(f, .62, gold, 2.4, -PI / 2, -PI / 2 + TAU * k);
      }

      // Osuma seuraa peliaikaa. Piirtokertojen määrä ei muuta animaatiota.
      function splash(r) {
        const age = now - r.start, [x, y] = xy(r.from);
        const wave = clamp(age / .2);
        c.save();
        c.translate(x, y);
        c.scale(size, size);
        if (wave < 1) {
          c.globalAlpha = (1 - wave) ** 1.5;
          for (let i = 0; i < 7; i++) {
            const q = i * TAU / 7 + .4, a = .35 + 1.1 * (1 - (1 - wave) ** 3), l = .55 * (1 - wave);
            line([[a * cos(q), a * sin(q)], [(a + l) * cos(q), (a + l) * sin(q)]], i % 2 ? white : '#e8d3ab', .13);
          }
        }
        if (r.phases.length > 2 && age < .64) {
          c.globalAlpha = 1 - (age / .64) ** 3;
          for (const d of [-1, 0, 1]) {
            const h = 1.72 + age + .18 * cos(15 * age);
            line([[d * .55, -h], [d * .84, -h - .55]], ink, .34);
            line([[d * .55, -h], [d * .84, -h - .55]], white, .16);
          }
        }
        const p = clamp((age - .03) / .62);
        if (!sling && p > 0 && p < 1) {
          // Taulun punainen maali roiskahtaa: kolme vetoa ja irtoavat pisarat.
          for (let k = -1; k <= 1; k++) {
            const head = 1 - (1 - p) ** 3;
            const curve = h => [r.dir * (3.4 + k) * h, -(3.3 + k) * h + (3 + 2 * k) * h * h];
            c.globalAlpha = 1 - p * p;
            for (let j = 0; j < 8; j++) {
              const h = head - (head - p * p) * j / 8;
              line([curve(h), curve(h - (head - p * p) / 8)], k ? '#d3163a' : '#f0403c', (.1 + j * .035) * (1 - p));
            }
          }
          for (let i = 0; i < 17; i++) {
            const q = clamp(1.28 * p - (i % 5) * .04);
            if (!q || q === 1) continue;
            const angle = i * 2.4, speed = 2.1 + (i % 4) * .8;
            const at = k => [r.dir * (cos(angle) * speed + 1.2) * k, (sin(angle) * speed - 2.4) * k + 3.8 * k * k];
            const end = at(q), start = at(max(0, q - .21 * (1 - q)));
            c.globalAlpha = 1 - q ** 3;
            const color = i % 3 ? '#f0303f' : '#a80f30';
            line([start, end], color, (.15 + .07 * (i % 3)) * (1 - q));
            disc(...end, .17 * (1 - q), color);
          }
        }
        c.restore();
      }

      // Ilma, jonka kivi, terä ja lingon pää halkaisevat. Ei hehkua, vain vaalea viiru.
      function air() {
        const a = action;
        if (whirling() && (omega > 5 || a)) {
          const b = current(), points = [], fast = a ? 1 : clamp((omega - 5) / 11);
          for (let i = 0; i <= 12; i++) points.push(xy(world(stoneSpot(b, phi + i * .115 * (.6 + .6 * fast)))));
          streak(points, .24 * metre, '#f4eee0', .62 * fast);
        }
        if (a?.point && !a.done && sameArea(P, a.point)) {
          const points = [], length = sling ? 1.5 : .9;
          for (let i = 0; i <= 8; i++) points.push(xy(along(a, max(a.start, a.distance - i * length / 8))));
          if (a.distance > a.start + .1) streak(points, (sling ? .22 : .13) * metre, sling ? '#efe6d2' : '#f3f8fb', sling ? .6 : .7);
        }
        if (a?.move === 'near' && a.age > a.wind * .55 && a.age < a.wind + .16) {
          const points = [];
          for (let i = 0; i <= 14; i++) {
            const at = max(a.wind * .5, a.age - i * .0065), b = track(a.keys, at < a.wind ? at / a.wind : 1 + (at - a.wind) / a.after);
            const l = hypot(b[12], b[13], b[14]) || 1;
            points.push(xy(world([0, 1, 2].map(j => b[6 + j] + .5 * b[12 + j] / l + (j === 2 ? b[4] : 0)), a.angle)));
          }
          streak(points, .17 * metre, '#f3f8fb', .85 * clamp((a.wind + .16 - a.age) / .1));
        }
      }

      function lost() {
        if (room || !here() || token.state !== 'ground' && token.state !== 'attached' || now - landed < .5) return;
        const point = item(), [x, y] = xy(point), pulse = sin(6 * t);
        // Suunta puukolle säilyy, vaikka se olisi jo kuvan ulkopuolella.
        if (distance(P, point) > 4.6) {
          c.save();
          c.translate(u, v);
          c.rotate(atan2(y - v, x - u));
          const offset = 2.45 * size + 2 * pulse;
          const arrow = [[offset, -5], [offset + 6, 0], [offset, 5]];
          line(arrow, ink, 5);
          line(arrow, gold, 2.6);
          c.restore();
        }
        const tip = y - size * (1.5 + pulse * .16);
        line([[x - 5, tip - 4], [x, tip], [x + 5, tip - 4]], ink, 5);
        line([[x - 5, tip - 4], [x, tip], [x + 5, tip - 4]], gold, 2.4);
      }

      c.save();
      c.lineCap = c.lineJoin = 'round';
      if (aim != null && canThrow() && !action) lane();
      if (sling && reactions.size) for (const f of nearby()) halt(f);
      if (!action?.point || sameArea(P, action.point)) air();
      if (!room) for (const r of reactions.values()) splash(r);
      lost();
      if (cooldown > 0) {
        line([[u - 11, v + 9], [u + 11, v + 9]], ink, 4);
        line([[u - 11, v + 9], [u + 11 - 22 * clamp(cooldown / cycle), v + 9]], gold, 2);
      }
      c.restore();
    }

    // Pidä myös viimeinen paikka. Jos kohde poistuu, esine jää noudettavaksi.
    function follow() {
      if (token.state !== 'attached') return;
      const f = target(token.targetId);
      if (f) {
        token.x = f.x;
        token.z = f.z;
      } else {
        Object.assign(token, {state: 'ground', targetId: null, y: .06});
        drop = .06;
        emit('dropped', null, {x: token.x, z: token.z, y: .06});
      }
    }

    function stow() {
      // Vedon ja jonoon jääneen komennon voi perua. Ilmassa oleva esine jatkaa.
      aim = want = grab = null;
      if (!action?.origin || action.done) {
        action = null;
        body = rest.slice();
        held = omega = 0;
        phi = 1.2;
      }
    }

    function changeSpace(person, floor) {
      // Katkaise vain keskeneräinen ele. Irronnut esine jää vanhalle puolelle.
      if (token.state === 'flight') {
        token.state = 'ground'; landed = now; drop = .06;
      }
      action = null;
      stow();
      P = person; room = floor;
    }

    // Älä tallenna animaatiota tai kopioi koko kohdetta. Keskeneräinen lento
    // tallentuu maahan senhetkiseen paikkaan. Käynnissä oleva lento jatkuu.
    function pack() {
      const {id, state, x, z} = token;
      if (state === 'held') return {id, state};
      const f = state === 'attached' && target(token.targetId);
      const wait = state === 'flight' ? .55 : max(0, .55 - (now - landed));
      return f ? {id, state, x: f.x, z: f.z, uid: f.uid, wait} :
        {id, state: 'ground', x, z, wait, ...(droppedIn ? {room: droppedIn} : {})};
    }
    function restore(data) {
      if (!data || data.id !== token.id || !['attached', 'ground'].includes(data.state)) return;
      const f = data.state === 'attached' && typeof data.uid === 'string' &&
        S.foes.find(q => q.uid === data.uid && zombie(q));
      if (f) {
        Object.assign(token, {state: 'attached', targetId: f.id, x: f.x, z: f.z});
      } else {
        const {x, z} = data;
        if (!Number.isFinite(x) || !Number.isFinite(z)) return;
        if (data.room) {
          const floor = S.trip?.find(data.room);
          if (!floor?.walls || !globalThis.LautturiRetki.free(floor, x, z, .01)) return;
          droppedIn = floor.id;
        } else if (S.W.touch(x, z, .01)) return;
        Object.assign(token, {state: 'ground', x, z, y: .06});
      }
      landed = Number.isFinite(data.wait) ? min(.55, max(0, data.wait)) - .55 : -.55;
    }

    const gear = {step, draw, status, item, targetState, face, figure, scene, drainEvents: () => events.splice(0)};
    return town ? {gear, pack, restore, stow, changeSpace} : gear;
  }

  function city(S, saved) {
    // V1:n aluetta käytetään vain luonnissa. Tämä moduuli ei kutsu tallennusta.
    const id = !S?.drill && S?.dump?.()?.city;
    if (!['hki', 'tre', 'jyv'].includes(id)) throw new TypeError('Valitse kokeilukaupunki.');
    const tools = {linko: build('linko', S, true), puukko: build('puukko', S, true)};
    let kind = 'maila';
    const usable = () => !S.drill && !S.P.dead && !S.trip?.cycling() && (!S.trip?.local() || !!S.trip.inside);
    function changeSpace(person, floor) {
      for (const tool of Object.values(tools)) tool.changeSpace(person, floor);
    }
    if (S.trip?.inside) changeSpace(S.trip.person, S.trip.inside);
    const valid = name => name === 'maila' || name === 'puukko' || name === 'linko';
    if (saved && (saved.city == null || saved.city === id)) {
      if (valid(saved.kind)) kind = saved.kind;
      tools.puukko.restore(saved.knife);
    }
    function select(name) {
      if (!valid(name) || !usable()) return false;
      if (name !== kind) {
        tools[kind]?.stow();
        kind = name;
      }
      return true;
    }

    // Yksi väline kerrallaan ottaa syötteen. Myös jo irronneet esineet
    // liikkuvat ja puukon voi noutaa linko kädessä.
    const knife = tools.puukko.gear, sling = tools.linko.gear;
    function step(dt, I) {
      if (!usable()) return;
      knife.step(dt, kind === 'puukko' ? I : undefined);
      sling.step(dt, kind === 'linko' ? I : undefined);
    }
    function scene() {
      const a = sling.scene(), b = knife.scene();
      return {targets: [], stone: a.stone, angle: a.angle ?? b.angle, knife: b.knife};
    }
    const drainEvents = () => [...knife.drainEvents(), ...sling.drainEvents()];
    const handles = {};
    for (const name of ['puukko', 'linko']) {
      handles[name] = {...tools[name].gear, scene, drainEvents,
        step(dt, input) { if (kind === name) step(dt, input); }};
    }
    return {
      select, changeSpace, gear: () => handles[kind] || null,
      save: () => ({city: id, kind, knife: tools.puukko.pack()}),
      // Mailalla ei ole gear-oliota. Isäntä voi silti piirtää ja askeltaa irralliset esineet.
      scene, idle(dt) {
        if (kind !== 'maila') return [];
        step(dt);
        return drainEvents();
      }
    };
  }

  const api = {create, place, flight, city};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalThis.LautturiValineet = api;
})();
