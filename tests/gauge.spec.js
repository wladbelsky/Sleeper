// Where the gauge changes (js/world.js `breaks`, js/gauge.js): the events of a route; the hall — the locomotive goes,
// the cars are lifted, a tug pushes their bogies out into the siding and brings the others, a locomotive of the new
// gauge comes —; the changer
const { test, expect } = require('./support/harness');

test('the borders of every edge lead from the one city’s country to the other’s', async ({ wp }) => {
  await wp.boot();
  const r = await wp.eval(() => {
    const bad = [];
    for (const e of WORLD.edges) {
      let now = WORLD.cities[e.a].country,
        k = -1;
      for (const [km, a, b] of e.bx) {
        if (a !== now || a === b || km < k || km < 0 || km > e.km) bad.push(e.id + ':' + km);
        now = b;
        k = km;
      }
      if (now !== WORLD.cities[e.b].country) bad.push(e.id);
    }
    return bad;
  });
  expect(r).toEqual([]);
});

test('the gauge changes where the countries’ gauges differ: once, a little after the border', async ({ wp }) => {
  await wp.boot();
  const r = await wp.eval(() => {
    const iso = c => WORLD.countries[c].iso,
      id = (n, c) => WORLD.byName(n, c).id,
      of = (a, b) =>
        WORLD.route(id(...a), id(...b))
          .events.filter(e => e.kind === 'gauge')
          .map(e => [iso(e.from) + '>' + iso(e.to), ...e.g, e.jacks]),
      bad = [],
      rnd = seeded(11),
      C = WORLD.cities;
    let n = 0;
    for (let i = 0; i < 300; i++) {
      const r = WORLD.route(Math.floor(rnd() * C.length), Math.floor(rnd() * C.length));
      if (!r) continue;
      let g = WORLD.gauge(C[r.from].country),
        last = 0;
      if (r.gauge !== g) bad.push('start');
      for (const e of r.events) {
        if (e.km < last - 1e-9) bad.push('order');
        last = e.km;
        if (e.kind !== 'gauge') continue;
        n++;
        if (e.g[0] !== g || e.g[1] === g || e.g[1] !== WORLD.gauge(e.to)) bad.push(iso(e.from) + '>' + iso(e.to));
        if (e.km <= e.of || !(e.km < r.length)) bad.push('place');
        g = e.g[1];
      }
      if (WORLD.gaugeAt(r, r.length) !== g || WORLD.gaugeAt(r, 0) !== r.gauge) bad.push('at');
      // (a locomotive is changed in the hall, not at the post before it too)
      const m = RAILS.along(r).filter(q => q.ev);
      for (const e of r.events)
        if (e.kind === 'gauge' && e.jacks && m.some(q => q.ev.kind === 'border' && Math.abs(q.km - e.of) < 0.05))
          bad.push('twice');
    }
    return {
      bad,
      n,
      brest: of(['Warsaw', 'PL'], ['Minsk', 'BY']),
      spain: of(['Madrid', 'ES'], ['Paris', 'FR']),
      none: of(['Berlin', 'DE'], ['Rome', 'IT']),
      finland: of(['Saint Petersburg', 'RU'], ['Helsinki', 'FI']),
      china: of(['Beijing', 'CN'], ['Moscow', 'RU']).map(q => q[1] + '>' + q[2]),
    };
  });
  expect(r.bad).toEqual([]);
  expect(r.n).toBeGreaterThan(100);
  expect(r.brest).toEqual([['PL>BY', 1435, 1520, true]]);
  expect(r.spain).toEqual([['ES>FR', 1668, 1435, false]]);
  expect(r.none).toEqual([]);
  expect(r.finland).toEqual([]);
  expect(r.china).toEqual(['1435>1520']);
});

/* on to a little before the route's first change of gauge */
const TO = `() => {
  const ev = JOURNEY.route.events.find(e => e.kind === 'gauge');
  for (let i = 0; i < 40000 && JOURNEY.st.km < ev.km - 3.1; i++)
    skip(Math.max(1, Math.min(600, ((ev.km - 2.6 - JOURNEY.st.km) / JOURNEY.speed()) * 3600)));
  return ev;
}`;

test('the hall: the cars are lifted, the old bogies go, the new ones come, the clock waits, nothing is left behind', async ({
  wp,
}) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'ts=20&from=Warsaw,PL' });
  const o = await wp.eval(TO => {
    JOURNEY.go(WORLD.byName('Minsk', 'BY').id);
    const ev = eval(TO)(),
      out = { stages: [], held: true, jump: 0, up: 0, float: 0, gauge0: TRAIN.st.gauge, key0: TRAIN.headKey() };
    for (let i = 0; i < 1600 && !TRAIN.shunting; i++) __t.sim(0.25);
    const p = LINE.border(),
      cars = () => TRAIN.vehicles().filter(v => !v.eng),
      mm = v => v.wheels.map(w => Math.round(w.bone.sz * v.def.gauge * 1000)),
      nose = x => x - p.x;
    out.at = JOURNEY.st.km === ev.km && p.gauge;
    out.units = [p.units.length, p.n, p.units.map(u => u.end).join('|')];
    out.wires = [WIRES.at(p.x0 - 60), WIRES.at(p.x), WIRES.at(p.x1 + 60)];
    // (all the cars in the hall, the locomotive before it)
    out.in = cars().every(v => Math.abs(nose(TRAIN.st.x + v.mesh.position.x)) + v.length / 2 < (p.n * 100) / 2);
    out.eng = nose(TRAIN.st.x) > (p.n * 100) / 2 + 10;
    HUD.update(true);
    out.hud = document.getElementById('phase').textContent;
    const x0 = TRAIN.st.x + cars()[0].mesh.position.x,
      // (a bogie: where it is along the line, how far beside our track; what the camera sees of it)
      seen = () =>
        cars().flatMap(v => {
          const f = v.flip ? -1 : 1;
          return v.wheels.map(w => [TRAIN.st.x + v.mesh.position.x + f * (w.x + w.bone.x), f * w.bone.z]);
        }),
      q = new THREE.Vector3(),
      sees = ([x, z]) => {
        CAM.view.updateMatrixWorld();
        return Math.abs(q.set(x - ORIGIN.x, 1, LAND.TRACKS.ours + z).project(CAM.view).x) < 1.02;
      };
    Object.assign(out, { hops: 0, widths: [], aside: 0, near: 9, tug: [0, 0], loco: 0 });
    let was = null;
    for (let i = 0; i < 4000 && TRAIN.shunting; i++) {
      const s = TRAIN.shunting.stage;
      if (out.stages.at(-1) !== s) out.stages.push(s);
      __t.sim(0.05);
      const sh = TRAIN.shunting;
      if (!sh) break;
      out.jump = Math.max(out.jump, Math.abs(TRAIN.st.x + cars()[0].mesh.position.x - x0));
      if (JOURNEY.st.km !== ev.km || JOURNEY.st.wait < 7) out.held = false;
      out.up = Math.max(out.up, ...cars().map(v => v.mesh.position.y));
      // (a bogie stays on its rails, however high the car)
      for (const v of TRAIN.vehicles())
        for (const w of v.wheels) out.float = Math.max(out.float, Math.abs(w.bone.y + v.mesh.position.y));
      if (sh.stage === 'off') out.loco = Math.max(out.loco, TRAIN.vehicles()[0].mesh.position.z);
      if (sh.stage === 'out' || sh.stage === 'in' || sh.stage === 'down') {
        const now = seen();
        // (what is in the picture moves, it does not vanish or appear there)
        if (was) now.forEach((b, k) => (out.hops += Math.abs(b[0] - was[k][0]) > 0.4 && (sees(b) || sees(was[k]))));
        was = now;
        if (sh.stage === 'down') continue;
        for (const b of now) out.aside = Math.max(out.aside, b[1]);
        // the string: nowhere two in one place, nor in the tug
        const l = sh.list.map(b => b.at).sort((a, b) => a - b);
        for (let k = 1; k < l.length; k++) out.near = Math.min(out.near, l[k] - l[k - 1]);
        out.near = Math.min(out.near, ...l.map(x => Math.abs(x - sh.tug)).filter(d => d < 3.4));
        const m = p.tug.mesh;
        if (m.visible && sees([sh.tug, m.position.z - LAND.TRACKS.ours])) out.tug[+(sh.stage === 'in')]++;
        // (the old ones go, the others come)
        const g = [...new Set(cars().flatMap(mm))].join();
        if (!out.widths.includes(sh.stage + g)) out.widths.push(sh.stage + g);
      }
    }
    out.gauge = TRAIN.st.gauge;
    out.all = [...new Set(TRAIN.vehicles().flatMap(mm))];
    out.home = TRAIN.vehicles().every(v => v.mesh.position.y === 0 && v.wheels.every(w => !w.bone.x && !w.bone.y));
    out.key = TRAIN.headKey();
    out.rails = [GAUGE.at(p.x - 400), GAUGE.at(p.x + 400)];
    for (let i = 0; i < 2000 && TRAIN.st.x < p.x1 + 900; i++) __t.sim(0.25);
    out.geo = LAND.slots
      .filter(s => s.track && s.seg !== null)
      .every(s => {
        const a = s.track.geometry.attributes.position.array;
        let z = 0;
        for (let i = 1; i < a.length; i += 3) if (a[i] > 0.89) z = Math.max(z, a[i + 1]);
        return Math.abs(z - (LAND.TRACKS.ours + 0.76 + 0.0375)) < 0.002;
      });
    for (let i = 0; i < 400 && LINE.places.includes(p); i++) __t.sim(2);
    out.gone = [!LINE.places.includes(p), !p.units && !p.siding && !p.tug, p.group.children.length];
    out.loops = LOOP.list.filter(l => l.dead).length;
    return out;
  }, TO);
  expect(o.at).toBe(true);
  expect(o.units).toEqual([3, 3, 'w||e']);
  expect(o.wires).toEqual([true, false, true]);
  expect(o.in).toBe(true);
  expect(o.eng).toBe(true);
  expect(o.hud).toContain('Changing gauge: 1435 → 1520 mm');
  expect(o.stages).toEqual(['wait', 'off', 'gap', 'lift', 'out', 'in', 'down', 'on', 'couple']);
  expect(o.jump).toBeLessThan(0.1);
  expect(o.held).toBe(true);
  expect(o.up).toBeCloseTo(1.7, 2);
  expect(o.float).toBeLessThan(1e-6);
  // (the locomotive and the bogies leave by the siding; the tug is seen at its work both ways)
  expect(o.loco).toBeGreaterThan(3.5);
  expect(o.aside).toBeGreaterThan(3.5);
  expect(o.hops).toBe(0);
  expect(o.near).toBeGreaterThan(2);
  for (const n of o.tug) expect(n).toBeGreaterThan(100);
  expect(o.widths).toEqual(['out1435', 'in1520']);
  expect([o.gauge0, o.gauge]).toEqual([1435, 1520]);
  expect(o.all).toEqual([1520]);
  expect(o.home).toBe(true);
  expect(o.key0).toMatch(/^eur-/);
  expect(o.key).toMatch(/^sov-/);
  expect(o.rails).toEqual([1435, 1520]);
  expect(o.geo).toBe(true);
  expect(o.gone).toEqual([true, true, 0]);
  expect(o.loops).toBe(0);
});

test('the changer: run through slowly without a stop, bogie after bogie; a train kept to one theme goes on as it is', async ({
  wp,
}) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'ts=5&from=Barcelona,ES&train=european:express:7' });
  const o = await wp.eval(TO => {
    JOURNEY.go(WORLD.byName('Toulouse', 'FR').id);
    const ev = eval(TO)(),
      out = { gauge0: TRAIN.st.gauge, key: TRAIN.headKey(), fast: 0, slow: 99, wrong: 0, stood: false };
    const p = () => LINE.places.find(q => q.gauge);
    for (let i = 0; i < 4000 && !(p() && TRAIN.st.x > p().x0); i++) __t.sim(0.25);
    const c = p();
    out.stops = [c.stops, JOURNEY.halts(ev)];
    HUD.update(true);
    out.hud = document.getElementById('phase').textContent;
    for (let i = 0; i < 2000 && TRAIN.st.x - TRAIN.length() < c.x1; i++) {
      __t.sim(0.25);
      out.fast = Math.max(out.fast, TRAIN.st.v);
      out.slow = Math.min(out.slow, TRAIN.st.v);
      if (TRAIN.st.gauge !== 1668) break;
      for (const v of TRAIN.vehicles())
        for (const w of v.wheels) {
          const x = TRAIN.st.x + v.mesh.position.x + (v.flip ? -w.x : w.x),
            g = w.bone.sz * v.def.gauge * 1000;
          if (Math.abs(x - c.x) > 2 && Math.abs(g - (x > c.x ? 1435 : 1668)) > 0.5) out.wrong++;
        }
    }
    __t.sim(3);
    out.gauge = TRAIN.st.gauge;
    out.same = TRAIN.headKey() === out.key;
    return out;
  }, TO);
  expect(o.stops).toEqual([false, false]);
  expect(o.hud).toContain('Changing gauge: 1668 → 1435 mm');
  expect(o.fast).toBeLessThan(6);
  expect(o.slow).toBeGreaterThan(4);
  expect(o.wrong).toBe(0);
  expect([o.gauge0, o.gauge]).toEqual([1668, 1435]);
  expect(o.same).toBe(true);
});

test('at 240× every hall is stopped at, in its own ground, in the order of the route', async ({ wp }) => {
  test.setTimeout(400000);
  await wp.boot({ query: 'ts=240&from=Almaty,KZ&train=soviet:box:28' });
  const r = await wp.eval(() => {
    const out = [];
    for (const to of [
      ['Xi’an', 'CN'],
      ['Hanoi', 'VN'],
    ]) {
      const c = WORLD.byName(...to) || WORLD.cities.filter(q => q.cc === to[1]).sort((a, b) => b.pop - a.pop)[0];
      JOURNEY.go(c.id);
      const route = JOURNEY.route,
        halls = route.events.filter(e => e.kind === 'gauge').map(e => GAUGE.idOf(e)),
        met = new Set(),
        bad = new Set();
      for (let i = 0; i < 12000 && JOURNEY.st.phase !== 'arrived'; i++) {
        __t.sim(0.25);
        const q = LINE.border();
        if (q && q.gauge && TRAIN.shunting && TRAIN.shunting.stage === 'out') met.add(q.id);
        const l = LINE.places.filter(p => p.of === route).sort((a, b) => a.km - b.km);
        for (let k = 1; k < l.length; k++) {
          if (l[k].x <= l[k - 1].x) bad.add(['order', l[k - 1].id, l[k].id].join(' '));
          if ((l[k].border || l[k - 1].border) && l[k].x - l[k].half < l[k - 1].x + l[k - 1].half - 2)
            bad.add(['over', l[k - 1].id, l[k].id].join(' '));
        }
      }
      out.push({ end: JOURNEY.st.phase, halls, met: [...met], bad: [...bad], gauge: TRAIN.st.gauge });
    }
    return out;
  });
  for (const q of r) {
    expect(q.end).toBe('arrived');
    expect(q.halls.length).toBeGreaterThan(0);
    expect(q.met).toEqual(q.halls);
    expect(q.bad).toEqual([]);
  }
  expect(r.map(q => q.gauge)).toEqual([1435, 1000]);
});

test('a gap made up while the cars are on the jacks: the train that is there afterwards stands on its rails', async ({
  wp,
}) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'ts=20&from=Warsaw,PL' });
  const r = await wp.eval(TO => {
    JOURNEY.go(WORLD.byName('Minsk', 'BY').id);
    eval(TO)();
    for (let i = 0; i < 4000 && !(TRAIN.shunting && TRAIN.shunting.stage === 'out'); i++) __t.sim(0.25);
    const up = () => Math.max(...TRAIN.vehicles().map(v => v.mesh.position.y)),
      before = { stage: TRAIN.shunting.stage, up: up() > 1 };
    skip(1800);
    __t.sim(0.1);
    const eng = TRAIN.vehicles()[0];
    return {
      before,
      after: {
        shunts: !!TRAIN.shunting,
        up: up(),
        gauge: TRAIN.st.gauge,
        wrong: TRAIN.wrong(),
        eng: !!eng.eng,
        at: eng.mesh.position.x === eng.x,
      },
    };
  }, TO);
  expect(r.before).toEqual({ stage: 'out', up: true });
  expect(r.after).toEqual({ shunts: false, up: 0, gauge: 1520, wrong: false, eng: true, at: true });
});
