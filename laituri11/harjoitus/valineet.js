// Harjoitus elää vain niin kauan kuin kutsuja pitää siitä kiinni.
(function () {
  'use strict';
  const {sin, cos, hypot, PI, max, min} = Math;
  const TAU = 2 * PI;
  const clamp = x => min(1, max(0, x));
  const ease = x => x * x * (3 - 2 * x);
  const levels = [0, 2, 5, 11, 22];
  const names = ['Alku', 'Askel', 'Rytmi', 'Virta', 'Pyörre'];
  const stops = [0, .22, .45, .74, 1.08];
  const stepFrom = (p, a, d) => ({x: p.x + cos(a) * d, z: p.z + sin(a) * d});
  const distance = (a, b) => hypot(a.x - b.x, a.z - b.z);
  const ink = '#102331', mint = '#85fff0', gold = '#ffcb75', white = '#fff6db';

  function create(kind, S) {
    if (!S?.drill || !['linko', 'puukko'].includes(kind)) {
      throw new TypeError('Valitse harjoituksessa linko tai puukko.');
    }
    const sling = kind === 'linko', {P, drill} = S;
    const token = {id: kind + '-1', kind, state: 'held', targetId: null};
    const reactions = new Map(), events = [];
    let now = 0, skill = S.hits || 0, ready = false, action = null, cooldown = 0, cycle = 0;
    const level = () => levels.filter(n => n <= skill).length - 1;
    const target = id => S.foes.find(f => f.id === id);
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
      const drop = phase === 'fall' ? ease(progress) : phase === 'down' ? 1 :
        phase === 'rise' ? 1 - ease(progress) : 0;
      const tilt = sin(progress * PI) *
        (phase === 'stagger' ? .34 : phase === 'flinch' ? .09 : 0);
      const slot = stepFrom(f, (f.a || 0) + PI, .37 * drop + tilt);
      slot.y = .96 - .83 * drop - tilt * .4;
      return {id, phase, progress, remaining, stopped: phase === 'stopped', drop, tilt, slot};
    }

    function item() {
      if (token.state === 'attached') {
        const pose = targetState(token.targetId);
        return pose ? {...token, ...pose.slot} : {...token, state: 'lost', targetId: null};
      }
      if (token.state === 'held') {
        const swing = action?.move === 'near' ? ease(clamp(action.age / .28)) : 0;
        const a = P.ta + 1.2 - sin(swing * PI) * 1.2;
        return {...token, ...stepFrom(P, a, .4 + .67 * sin(swing * PI)), y: .9};
      }
      return {...token};
    }
    const canPick = point => distance(P, point) <= .94 && clear(P, point);

    function hit(f, a) {
      const rank = level(), stop = stops[rank];
      const thrown = a.move === 'throw';
      const phases = sling ? [['flinch', .14], ['stopped', stop]] :
        thrown ? [['stagger', .17], ['fall', .3], ['down', .64], ['rise', .4]] :
          [['stagger', .36]];
      reactions.set(f.id, {start: now, phases, from: {...targetState(f.id).slot}, dir: a.dir});
      f.flash = 1; // TJ.practice laskee välähdyksen takaisin nollaan.
      drill.contacts++;
      drill.result = sling ? (stop ? 'Pysäytys' : 'Hipaisu') : thrown ? 'Kiinni maalissa' : 'Horjahdus';
      emit('contact', f.id, {move: a.move, rank, stop: sling ? stop : 0});
      if (thrown) {
        token.state = 'attached';
        token.targetId = f.id;
        emit('attached', f.id);
        emit('shout', f.id);
      }
      if (!drill.fixed) {
        skill++;
        if (level() !== rank) emit('level', null, {rank: level()});
      }
    }

    function end(a, f) {
      if (f) hit(f, a);
      else {
        drill.result = 'Ohi';
        if (a.move === 'throw') {
          Object.assign(token, a.point, {state: 'ground', y: .06});
          emit('dropped');
        } else emit('miss');
      }
      if (a.move !== 'near') action = null;
    }

    // Yksi syöte käynnistää yhden liikkeen. Pelkkä valmius ei käytä välinettä.
    function begin(move, dir) {
      if (token.state === 'attached' || token.state === 'ground') {
        if (move !== 'spin' && canPick(item())) {
          emit('pickup', token.targetId);
          token.state = 'held';
          token.targetId = null;
          drill.result = 'Noudettu';
          cooldown = cycle = .16;
        }
        return;
      }
      if (action || cooldown > 0 || token.state !== 'held') return;
      const side = move === 'spin';
      const type = sling ? (side ? 'orbit' : 'stone') : side ? 'throw' : 'near';
      const wind = type === 'near' ? .14 : type === 'orbit' ? .28 : .12;
      action = {move: type, age: 0, wind, dir: dir === -1 ? -1 : 1,
        angle: P.ta, distance: 0, limit: type === 'orbit' ? 5.6 : 4.2};
      cycle = wind + .35 - .023 * level();
      cooldown = cycle;
      drill.result = {near: 'Lähi', throw: 'Heitto', orbit: 'Kiertokivi', stone: 'Kivi'}[type];
      emit('start', null, {move: type});
    }

    function advance(dt) {
      now += dt;
      cooldown = max(0, cooldown - dt);
      const a = action;
      if (!a) return;
      const before = a.age;
      a.age += dt;
      if (a.age < a.wind) return;
      if (a.move === 'near') {
        if (before < a.wind) {
          const candidates = S.foes.filter(f => {
            const d = distance(P, f);
            return d <= 1.58 && (f.x - P.x) * cos(a.angle) + (f.z - P.z) * sin(a.angle)
              >= .8 * d && clear(P, f);
          });
          end(a, candidates.sort((f, g) => distance(P, f) - distance(P, g))[0]);
        }
        if (a.age >= .28) action = null;
        return;
      }
      if (!a.origin) {
        a.origin = {x: P.x, z: P.z};
        a.point = {...a.origin, y: .9};
        if (!sling) token.state = 'flight';
        emit('launch', null, {move: a.move});
      }
      const d = min(a.limit, (a.age - a.wind) * 8);
      const point = stepFrom(a.origin, a.angle, d);
      if (S.W?.touch?.(point.x, point.z, .05)) return end(a);
      a.distance = d;
      a.point = {...point, y: .9 + .32 * sin(PI * d / a.limit) - .84 * (d / a.limit) ** 4};
      if (!sling) Object.assign(token, a.point);
      const f = S.foes.find(f => distance(point, f) <= .38 && clear(a.origin, f));
      if (f || d >= a.limit) end(a, f);
    }

    function step(dt, I = {}) {
      if (!S.drill || S.drill !== drill || !Number.isFinite(dt) || dt < 0) return;
      if (token.state === 'attached' && !target(token.targetId)) {
        emit('lost', token.targetId);
        Object.assign(token, {state: 'lost', targetId: null});
        drill.result = 'Menetetty';
      }
      ready = !!I.ready;
      if (I.shot) begin(I.shot.move, I.shot.spinDir);
      // Myös pitkän ruudun aikana tarkistetaan koko liikerata.
      while (action && dt > 0) {
        const part = min(dt, 1 / 120);
        advance(part);
        dt -= part;
      }
      if (dt > 0) advance(dt);
      for (const [id, r] of reactions) {
        if (now - r.start > 1.6 || !target(id)) reactions.delete(id);
      }
    }

    function status() {
      if (token.state === 'lost') return 'Menetetty · aloita uudelleen';
      if (token.state === 'ground' || token.state === 'attached') {
        return canPick(item()) ? 'Nouda napauttamalla' :
          (token.state === 'ground' ? 'Maassa' : 'Maalissa') + ' · siirry lähelle';
      }
      const cue = action ? drill.result : cooldown > 0 ? 'Odota' : ready ? 'Valmiina' :
        (sling ? 'Kivi · ↔ Kierto' : 'Lähi · ↔ Heitto');
      return names[level()] + ' · ' + cue;
    }

    function draw(c, pos, t = now) {
      if (S.drill !== drill) return;
      const xy = p => pos(p.x, p.z, p.y || 0);
      const [u, v] = xy(P);
      const span = ([x, y]) => hypot(x - u, y - v);
      const size = min(23, max(11, .38 * max(span(pos(P.x + 1, P.z)), span(pos(P.x, P.z + 1)))));
      const line = (points, color, width) => {
        c.beginPath();
        for (const [x, y] of points) c.lineTo(x, y);
        c.strokeStyle = color;
        c.lineWidth = width;
        c.stroke();
      };
      function disc(x, y, radius, fill, stroke, width = 1, begin = 0, end = TAU) {
        c.beginPath();
        c.arc(x, y, radius, begin, end);
        if (fill) { c.fillStyle = fill; c.fill(); }
        if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
      }
      function board(f) {
        const s = targetState(f.id), [x, y] = xy(s.slot), [bx, by] = xy(f);
        const color = s.stopped ? mint : gold;
        c.save();
        c.translate(bx, by);
        c.scale(1, .47);
        disc(0, 0, size * .82, '#07142099', '#d2ede69e');
        c.restore();
        line([[bx, by], [x, y]], ink, size * .36);
        line([[bx, by], [x, y]], '#9babad', size * .14);
        c.save();
        c.translate(x, y);
        c.rotate(s.tilt * 1.4);
        c.scale(size, size * (1 - .63 * s.drop));
        disc(0, 0, 1, ink, '#061422', .14);
        disc(0, 0, .9, f.flash > .55 ? '#fff1b6' : '#173448', color, .1);
        const turn = (s.stopped ? reactions.get(f.id).start + .14 : t) * .85 + f.id;
        for (let i = 0; i < 3; i++) {
          const a = turn + i * TAU / 3;
          disc(0, 0, .68, null, color, .095, a, a + 1.38);
        }
        if (s.stopped) {
          for (const dx of [-.14, .14]) line([[dx, -.24], [dx, .24]], mint, .15);
          disc(0, 0, 1.19, null, mint, .14, -PI / 2, TAU * (1 - s.progress) - PI / 2);
        } else {
          c.rotate(PI / 4);
          c.fillStyle = color;
          c.fillRect(-.23, -.23, .46, .46);
        }
        c.restore();
      }

      // Värisirpaleet seuraavat peliaikaa. Piirtokertojen määrä ei muuta animaatiota.
      function splash(r) {
        const age = now - r.start, [x, y] = xy(r.from);
        const wave = clamp(age / .32);
        c.save();
        c.translate(x, y);
        c.scale(size, size);
        c.globalAlpha = (1 - wave) ** 2;
        disc(0, 0, 1 + 2.15 * wave, null, sling ? mint : white, .26);
        if (r.phases.length > 2 && age < .64) {
          c.globalAlpha = 1 - (age / .64) ** 3;
          for (const d of [-1, 0, 1]) {
            const h = 1.42 + age + .18 * cos(15 * age);
            line([[d * .55, -h], [d * .84, -h - .55]], ink, .34);
            line([[d * .55, -h], [d * .84, -h - .55]], white, .16);
          }
        }
        const p = clamp((age - (sling ? 0 : .09)) / .72);
        if (p > 0 && p < 1) {
          // Kolme eripituista siveltimenvetoa ja viuhkasta irtoavat pisarat.
          if (!sling) {
            for (let k = -1; k <= 1; k++) {
              const head = 1 - (1 - p) ** 3;
              const curve = h => [r.dir * (4.4 + k) * h, -(4.1 + k) * h + (3 + 2 * k) * h * h];
              c.globalAlpha = 1 - p * p;
              for (let j = 0; j < 8; j++) {
                const h = head - (head - p * p) * j / 8;
                line([curve(h), curve(h - (head - p * p) / 8)], k ? '#e31244' : '#ff4746',
                  (.13 + j * .045) * (1 - p));
              }
            }
          }
          for (let i = 0; i < (sling ? 11 : 23); i++) {
            const q = clamp(1.28 * p - (i % 5) * .04);
            if (!q || q === 1) continue;
            const angle = i * 2.4, speed = 2.4 + (i % 4) * .93;
            const at = k => [r.dir * (cos(angle) * speed + 1.43) * k,
              (sin(angle) * speed - 2.7) * k + 3.8 * k * k];
            const end = at(q), start = at(max(0, q - .21 * (1 - q)));
            c.globalAlpha = 1 - q ** 3;
            const color = sling ? (i % 3 ? mint : white) : (i % 3 ? '#ff3348' : '#b50c35');
            line([start, end], color, (.19 + .085 * (i % 3)) * (1 - q));
            disc(...end, .21 * (1 - q), i % 5 ? color : white);
          }
        }
        c.restore();
      }

      function gear() {
        const point = item();
        if (point.state === 'lost') return;
        const [x, y] = xy(point), a = action;
        const [dx, dy] = xy(stepFrom(P, P.ta, 1));
        const angle = Math.atan2(dy - v, dx - u);
        if (point.state === 'ground' || point.state === 'attached') {
          const near = canPick(point), pulse = sin(6 * t);
          // Noutosuunta säilyy, vaikka esine olisi jo kuvan ulkopuolella.
          if (distance(P, point) > 3) {
            c.save();
            c.translate(u, v);
            c.rotate(Math.atan2(y - v, x - u));
            const offset = 2.45 * size + 2 * pulse;
            const arrow = [[offset, -5], [offset + 6, 0], [offset, 5]];
            line(arrow, ink, 5);
            line(arrow, gold, 2.6);
            c.restore();
          }
          disc(x, y, size * (1.24 + .13 * pulse), '#16304177', near ? mint : white, 1.6);
          const tip = y - size * (1.67 + pulse * .16);
          line([[x - 5, tip - 4], [x, tip], [x + 5, tip - 4]], near ? mint : white, 2.2);
        } else if (ready && !a) {
          for (let i = 1; i <= 3; i++) {
            disc(...xy(stepFrom(P, P.ta, .36 + .24 * i)), 2, mint, ink);
          }
        }
        if (a?.point) {
          const tip = xy(a.point);
          for (let i = 1; i <= 7; i++) {
            const prev = stepFrom(a.point, a.angle, -min(a.distance, .13 * i));
            prev.y = a.point.y;
            line([xy(prev), tip], sling ? '#86fff43d' : '#ff485744', size * (.57 - i * .06));
          }
          if (sling) {
            disc(...tip, .39 * size, '#3f5564', mint, 2);
            disc(tip[0] - 1, tip[1] - 2, .15 * size, white);
          }
        }
        c.save();
        c.translate(x, y);
        c.scale(size, size);
        if (sling) {
          const wind = a && !a.point ? ease(clamp(a.age / a.wind)) : 0;
          c.rotate(angle + (a?.dir || 1) * TAU * wind + .09 * sin(t * 3));
          if (wind > 0) {
            disc(0, 0, 1.16, null, '#8ffff9b3', .21, -2.35, 0);
            disc(0, 0, 1.16, null, white, .1, -1.38, 0);
          }
          const cord = [[0, 0], [.65, -.27], [1.01, 0], [.65, .27], [0, 0]];
          line(cord, ink, .26);
          line(cord, gold, .12);
          disc(1, 0, .23, a?.point ? ink : mint, ink, .08);
        } else {
          c.rotate(point.state === 'held' ? angle + .48 - (a ? sin(PI * a.age / .28) : 0) :
            point.state === 'flight' ? a.dir * a.age * 24 : -.76);
          line([[-.7, 0], [.72, 0]], ink, .36);
          line([[-.65, 0], [-.17, 0]], '#e96b4a', .21);
          line([[-.13, -.25], [-.13, .25]], gold, .14);
          c.beginPath();
          c.moveTo(-.06, -.14);
          c.lineTo(.9, -.11);
          c.lineTo(.45, .16);
          c.lineTo(-.06, .16);
          c.fillStyle = white;
          c.fill();
        }
        c.restore();
      }

      c.save();
      c.lineCap = c.lineJoin = 'round';
      for (const f of S.foes) board(f);
      for (const r of reactions.values()) splash(r);
      gear();
      if (cooldown > 0) {
        line([[u - 11, v + 7], [u + 11, v + 7]], ink, 4);
        line([[u - 11, v + 7], [u + 11 - 22 * cooldown / cycle, v + 7]], mint, 2);
      }
      c.restore();
    }

    return {step, draw, status, item, targetState, drainEvents: () => events.splice(0)};
  }

  const api = {create};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalThis.LautturiValineet = api;
})();
