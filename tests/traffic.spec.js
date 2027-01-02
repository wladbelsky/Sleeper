// What else runs on the line (js/traffic.js) and the level crossings at work (js/crossing.js)
const { test, expect } = require('./support/harness');

const TO = { tver: ['Saint Petersburg', 'RU'], wichita: ['Denver', 'US'] };

test('each kind of train does what it is there for', async ({ wp }) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'hour=13&ts=1&from=Tver,RU&train=soviet:express:8' });
  const r = await wp.eval(to => {
    const S = TRAFFIC.st,
      out = {};
    JOURNEY.go(WORLD.byName(...to).id);
    __t.sim(120);
    for (const kind of ['meet', 'over', 'slow', 'held']) {
      TRAFFIC.ask(kind);
      for (let k = 0; k < 900 && !S.on; k++) __t.sim(0.5);
      const half = (CAM.view.position.z + 2) * Math.tan((CAM.view.fov * Math.PI) / 360) * CAM.view.aspect,
        cx = () => CAM.view.position.x + ORIGIN.x,
        [a, b] = TRAFFIC.span(),
        o = {
          kind: S.kind,
          dir: S.dir,
          // (nobody sees it set down …)
          hidden: a > cx() + half + 40 || b < cx() - half - 40,
          before: S.x > TRAIN.st.x,
          stood: S.v === 0,
          length: Math.abs(b - a - TRAFFIC.length()) < 1e-6,
          gauge: TRAFFIC.theme(),
          z: TRAFFIC.train.group.position.z + TRAFFIC.train.vehicles[0].mesh.position.z,
        };
      let last = null,
        shut = 0;
      for (let k = 0; k < 1600 && S.on; k++) {
        const q = TRAFFIC.span();
        last = [q[0] - cx(), q[1] - cx()];
        o.behind = S.x < TRAIN.st.x;
        // (a crossing it is on is shut)
        const c = CROSSING.at;
        if (c && c.x > q[0] && c.x < q[1] && c.shut < 0.9) shut++;
        __t.sim(0.25);
      }
      // (… nor taken away)
      o.gone = !S.on && (last[0] > half + 40 || last[1] < -half - 40);
      o.open = shut;
      out[kind] = o;
    }
    return out;
  }, TO.tver);
  const ok = { hidden: true, length: true, gauge: 'soviet', gone: true, open: 0 };
  expect(r.meet).toMatchObject({ ...ok, kind: 'meet', dir: -1, before: true, stood: false, behind: true });
  expect(r.over).toMatchObject({ ...ok, kind: 'over', dir: 1, before: false, behind: false });
  expect(r.over.z).toBe(2.05);
  expect(r.slow).toMatchObject({ ...ok, kind: 'slow', dir: 1, before: true, stood: true, behind: true });
  expect(r.slow.z).toBeCloseTo(6.15, 3);
  expect(r.held).toMatchObject({ ...ok, kind: 'held', dir: -1, stood: true, behind: true });
});

test('the suburban trains one meets where there are no wires: a short diesel set of the country’s', async ({ wp }) => {
  const SETS = {
    'Ulaanbaatar,MN': ['sov-dmu-end', 3, 4, 'Beijing', 'CN'],
    'Dublin,IE': ['eur-dmu-end', 2, 2, 'Cork', 'IE'],
    'Hanoi,VN': ['asia-dmu', 1, 2, 'Da Nang', 'VN'],
  };
  for (const from in SETS) {
    await wp.boot({ query: 'hour=13&ts=1' });
    const r = await wp.eval(
      ([from, ...to]) => {
        STORE.set('journey.E', null);
        JOURNEY.load(WORLD.byName(...from.split(',')).id);
        JOURNEY.go(WORLD.byName(...to).id);
        __t.sim(1);
        const D = STOCK.DEFS,
          out = { sets: {}, bad: [], n: 0 };
        for (let i = 0; i < 500; i++) {
          const q = TRAFFIC.draw('meet', null),
            names = q.list.map(v => v.name);
          if (!names.some(n => D[n].power === 'diesel')) out.bad.push(names.join());
          if (!/dmu/.test(names[0]) || names.some(n => /motor|commuter/.test(n))) continue;
          out.n++;
          (out.sets[names[0]] ??= []).includes(names.length) || out.sets[names[0]].push(names.length);
        }
        return out;
      },
      [from, ...SETS[from].slice(3)]
    );
    const [name, a, b] = SETS[from];
    expect(r.bad).toEqual([]);
    expect(r.n, from).toBeGreaterThan(15);
    expect(Object.keys(r.sets)).toEqual([name]);
    expect(Math.min(...r.sets[name])).toBe(a);
    expect(Math.max(...r.sets[name])).toBe(b);
  }
});

test('a faster train goes by while ours stands in a loop, wholly off the line', async ({ wp }) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'hour=13&ts=1&from=Tver,RU&train=soviet:mixed:16' });
  const r = await wp.eval(to => {
    const S = TRAFFIC.st,
      out = { bad: [], beside: 0, held: 0 },
      zs = () => TRAIN.vehicles().map(v => TRAIN.st && LAND.TRACKS.ours + v.mesh.position.z);
    JOURNEY.go(WORLD.byName(...to).id);
    __t.sim(120);
    TRAFFIC.ask('over');
    let l = null,
      last = zs();
    for (let k = 0; k < 6000; k++) {
      __t.sim(0.1);
      l = l || LOOP.own;
      if (!l) continue;
      const now = zs(),
        nose = TRAIN.st.x;
      // (no vehicle jumps aside)
      now.forEach((z, i) => Math.abs(z - last[i]) > 0.15 && out.bad.push(['a jump', i, z - last[i]]));
      last = now;
      if (nose > l.x0 && nose - TRAIN.length() < l.x1 && TRAIN.st.v > 11.4) out.bad.push(['too fast', TRAIN.st.v]);
      if (S.on && S.kind === 'over') {
        const [a, b] = TRAFFIC.span();
        if (b > nose - TRAIN.length() && a < nose) {
          out.beside++;
          if (now.some(z => Math.abs(z - LOOP.ZS) > 1e-3)) out.bad.push(['on the line']);
          if (TRAIN.st.v > 0) out.bad.push(['moves']);
        }
      }
      if (TRAIN.st.v === 0) out.held = Math.max(out.held, 1 - JOURNEY.pace);
      if ([...COUNTRY.stretches.values()].some(s => s.made && s.made.cross && LOOP.near(s.made.cross.x)))
        out.bad.push(['a crossing']);
      if (WATER.over(l.x0, l.x1)) out.bad.push(['water']);
      if (!LOOP.list.length) break;
    }
    __t.sim(20);
    return {
      ...out,
      n: out.bad.length,
      bad: out.bad.slice(0, 5),
      laid: !!l,
      left: LOOP.list.length,
      units: l.units.filter(u => u.mesh.parent).length,
      z: Math.max(...zs().map(z => Math.abs(z - LAND.TRACKS.ours))),
      pace: JOURNEY.pace,
      v: TRAIN.st.v,
    };
  }, TO.tver);
  expect(r).toMatchObject({ n: 0, bad: [], laid: true, held: 1, left: 0, units: 0, z: 0, pace: 1 });
  expect(r.beside).toBeGreaterThan(20);
  expect(r.v).toBeGreaterThan(10);
});

test('beyond the far track stands who comes the other way, and is passed by one who does', async ({ wp }) => {
  test.setTimeout(120000);
  await wp.boot({ query: 'hour=13&ts=1&from=Tver,RU&train=soviet:express:8' });
  const r = await wp.eval(to => {
    const S = TRAFFIC.st;
    JOURNEY.go(WORLD.byName(...to).id);
    __t.sim(120);
    TRAFFIC.ask('aside');
    let l = null,
      beside = 0,
      z = null,
      seen = null;
    for (let k = 0; k < 1600 && !(l && !LOOP.list.length); k++) {
      __t.sim(0.25);
      if (!l && LOOP.list.length) {
        l = LOOP.list[0];
        const g = l.guest.group;
        z = [l.side, +g.position.z.toFixed(3), g.rotation.y, l.stop > l.a && l.stop + l.guest.length < l.b];
        seen = l.x0 > CAM.view.position.x + ORIGIN.x + 150;
      }
      if (l && S.on) {
        const q = TRAFFIC.span();
        // (three abreast: ours, the faster one, the one that waits)
        if (q[1] > l.stop && q[0] < l.stop + l.guest.length && TRAIN.st.x > l.stop && S.dir < 0) beside++;
      }
    }
    return { laid: !!l, beside, z, seen, left: LOOP.list.length, gone: !l.guest.group.parent };
  }, TO.tver);
  expect(r).toMatchObject({ laid: true, z: [-1, -6.15, Math.PI, true], seen: true, left: 0, gone: true });
  expect(r.beside).toBeGreaterThan(8);
});

test('a train made longer than its loop, a journey begun anew: ours waits for nobody', async ({ wp }) => {
  test.setTimeout(180000);
  await wp.boot({ query: 'hour=13&ts=1&from=Tver,RU&train=soviet:mixed:6' });
  const r = await wp.eval(to => {
    JOURNEY.go(WORLD.byName(...to).id);
    __t.sim(120);
    TRAFFIC.ask('over');
    for (let k = 0; k < 600 && !(LOOP.own && TRAIN.st.v < 0.01); k++) __t.sim(0.5);
    const stood = !!LOOP.own;
    TRAIN.set({ cars: 24 });
    __t.sim(30);
    const on = [TRAFFIC.st.on, TRAIN.st.v];
    LOOP.reset();
    TRAFFIC.reset();
    __t.sim(20);
    return { stood, on, own: !!LOOP.own, v: TRAIN.st.v, pace: JOURNEY.pace };
  }, TO.tver);
  expect(r.stood).toBe(true);
  expect(r.on[0]).toBe(false);
  expect(r.on[1]).toBeGreaterThan(1);
  expect(r).toMatchObject({ own: false, pace: 1 });
  expect(r.v).toBeGreaterThan(5);
});

test('what comes by itself: mostly the other way; nobody runs our way on the far track', async ({ wp }) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'hour=13&ts=1&from=Tver,RU&train=soviet:mixed:12' });
  const r = await wp.eval(to => {
    JOURNEY.go(WORLD.byName(...to).id);
    const S = TRAFFIC.st;
    let wrong = 0;
    for (let k = 0; k < 9000; k++) {
      __t.sim(0.5);
      if (S.on && S.dir > 0 && S.kind !== 'over' && !S.loop) wrong++;
    }
    return { count: TRAFFIC.count, wrong };
  }, TO.tver);
  console.log(JSON.stringify(r.count));
  expect(r.wrong).toBe(0);
  const all = Object.values(r.count).reduce((a, b) => a + b, 0);
  expect(all).toBeGreaterThan(15);
  expect((r.count.meet || 0) + (r.count.held || 0) + (r.count.call || 0) + (r.count.aside || 0)).toBeGreaterThan(
    all / 2
  );
  expect((r.count.over || 0) + (r.count.slow || 0)).toBeGreaterThan(0);
});

test('a train that calls at a town stands at its platform, with its doors open', async ({ wp }) => {
  test.setTimeout(120000);
  await wp.boot({ query: 'hour=12&ts=1&from=Tver,RU&train=soviet:express:8' });
  const r = await wp.eval(() => {
    const S = TRAFFIC.st;
    __t.sim(3);
    // (ours stays where it is)
    JOURNEY.st.wait = 1e9;
    TRAFFIC.ask('call');
    for (let k = 0; k < 400 && !(S.on && S.doors >= 1); k++) __t.sim(0.5);
    const p = LINE.places[0],
      row = p.lay.rows.find(q => q.kind === 'station'),
      [a, b] = TRAFFIC.span(),
      out = { v: S.v, doors: S.doors, pass: S.pass, in: [a - p.x - row.x0, p.x + row.x1 - b] };
    for (let k = 0; k < 300 && S.on && S.v < 5; k++) __t.sim(0.5);
    return { ...out, left: S.v >= 5 || !S.on, shut: S.doors };
  });
  expect(r).toMatchObject({ v: 0, doors: 1, pass: true, left: true, shut: 0 });
  for (const d of r.in) expect(d).toBeGreaterThan(-15);
});

test('signals: red behind a train, then yellow, then green; none in a town or on a crossing', async ({ wp }) => {
  test.setTimeout(180000);
  await wp.boot({ query: 'hour=13&ts=1&from=Tver,RU&train=soviet:express:8' });
  const r = await wp.eval(to => {
    JOURNEY.go(WORLD.byName(...to).id);
    __t.sim(120);
    const bad = [],
      seen = {};
    for (let k = 0; k < 1400; k++) {
      __t.sim(0.5);
      for (const s of TRAFFIC.sigs.values()) {
        const nose = TRAIN.st.x - s.x,
          a = s.ours.st.aspect;
        seen[a] = (seen[a] || 0) + 1;
        // (it is looked at a few times a second)
        if (nose > 14 && nose - TRAIN.length() < 1100 && a !== 'stop') bad.push(['open behind us', nose, a]);
        if (nose < 0 && a === 'stop') bad.push(['shut before us', nose]);
        if (LINE.places.some(p => p.border && Math.abs(p.x - s.x) < p.half)) bad.push(['at a post']);
        const c = CROSSING.at;
        if (c && Math.abs(c.x - s.x) < 30) bad.push(['on a crossing']);
      }
    }
    return { bad: bad.slice(0, 5), seen, most: TRAFFIC.sigs.size };
  }, TO.tver);
  expect(r.bad).toEqual([]);
  expect(r.seen.stop).toBeGreaterThan(0);
  expect(r.seen.clear).toBeGreaterThan(0);
  expect(r.most).toBeLessThanOrEqual(2);
});

for (const [name, from] of [
  ['tver', 'Tver,RU'],
  ['wichita', 'Wichita,US&hemi=W'],
])
  test(`cars at a level crossing keep off the rails and off each other: ${name}`, async ({ wp }) => {
    test.setTimeout(240000);
    await wp.boot({ query: `hour=13&ts=1&from=${from}` });
    const r = await wp.eval(to => {
      JOURNEY.go(WORLD.byName(...to).id);
      __t.sim(100);
      const bad = [];
      let over = 0,
        waited = 0,
        most = 0;
      const was = new Map();
      // (till some have had to wait)
      for (let k = 0; k < 15000 && (k < 6000 || waited < 30); k++) {
        __t.sim(0.1);
        const c = CROSSING.at;
        if (!c) continue;
        most = Math.max(most, CROSSING.cars().length);
        const trains = [[TRAIN.st.x - TRAIN.length(), TRAIN.st.x, 2.05]];
        if (TRAFFIC.span()) trains.push([...TRAFFIC.span().slice(0, 2), -2.05]);
        for (const w of CROSSING.ways) {
          w.cars.forEach((q, i) => {
            const z = q.u.mesh.position.z,
              half = q.u.len / 2;
            for (const [a, b, tz] of trains)
              if (c.x > a - 3 && c.x < b + 3 && Math.abs(z - tz) < half + 1.6)
                bad.push(['under a train', +z.toFixed(1), q.v]);
            const g = w.gates.find(q => q.rails);
            if (q.v === 0 && q.s + half > g.at + 1 && q.s - half < g.out - 1)
              bad.push(['stands on the rails', +z.toFixed(1)]);
            if (c.shut > 0.5 && q.v === 0) waited++;
            if (was.get(q) !== undefined && Math.sign(was.get(q)) !== Math.sign(z) && Math.abs(z) < 8) over++;
            was.set(q, z);
            const p = w.cars[i - 1];
            if (p && p.s - p.u.len / 2 < q.s + half - 0.05) bad.push(['into another', +z.toFixed(1), q.v]);
          });
        }
        // (nor into what drives along the line)
        for (const q of CROSSING.cars())
          for (const e of COUNTRY.cars) {
            if (!e.on || e.off != null) continue;
            const m = q.u.mesh.position,
              n = e.u.mesh.position;
            if (Math.abs(m.x - n.x) < e.u.len / 2 + 0.8 && Math.abs(m.z - n.z) < q.u.len / 2 + 0.8)
              bad.push(['a crash', m.z, n.z, q.v]);
          }
      }
      return { bad: bad.slice(0, 6), n: bad.length, over, waited, most };
    }, TO[name]);
    expect(r.bad, r.n + '').toEqual([]);
    expect(r.over).toBeGreaterThan(3);
    expect(r.waited).toBeGreaterThan(20);
    expect(r.most).toBeLessThanOrEqual(12);
  });

test('no field lies over the bend of a road', async ({ wp }) => {
  await wp.boot({ query: 'hour=13&ts=1&from=Wichita,US&hemi=W' });
  const r = await wp.eval(to => {
    JOURNEY.go(WORLD.byName(...to).id);
    __t.sim(200);
    const im = new THREE.Matrix4(),
      box = new THREE.Box3(),
      p = new THREE.Vector3(),
      bend = INFRA.template('road-bend'),
      crops = ['wheat', 'maize', 'stubble', 'green', 'ploughed', 'hay', 'rape']
        .filter(c => INFRA.DEFS.field.variants.includes(c))
        .map(c => INFRA.template('field', c));
    let bends = 0,
      under = 0;
    for (let k = 0; k < 40; k++) {
      __t.sim(10);
      for (const s of COUNTRY.stretches.values()) {
        if (!s.made) continue;
        const at = [],
          l = m => [...Array(m.count).keys()].map(i => (m.getMatrixAt(i, im), im.clone()));
        for (const m of s.made.meshes)
          if (m.isInstancedMesh && m.userData.tpl === bend)
            for (const q of l(m)) at.push(p.setFromMatrixPosition(q).clone());
        bends += at.length;
        for (const m of s.made.meshes)
          if (m.isInstancedMesh && crops.includes(m.userData.tpl))
            for (const q of l(m)) {
              box.min.set(...m.userData.tpl.min);
              box.max.set(...m.userData.tpl.max);
              box.applyMatrix4(q);
              under += at.filter(v => v.x > box.min.x && v.x < box.max.x && v.z > box.min.z && v.z < box.max.z).length;
            }
      }
    }
    return { bends, under, crops: crops.length };
  }, TO.wichita);
  expect(r.crops).toBeGreaterThan(3);
  expect(r.bends).toBeGreaterThan(0);
  expect(r.under).toBe(0);
});

test('hours of trains and cars leave nothing behind', async ({ wp }) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'hour=13&ts=1&from=Tver,RU&train=soviet:express:4' });
  const r = await wp.eval(to => {
    const S = TRAFFIC.st;
    JOURNEY.go(WORLD.byName(...to).id);
    __t.sim(100);
    const go = n => {
        for (let i = 0; i < n; i++) {
          TRAFFIC.ask('meet');
          for (let k = 0; k < 400 && !S.on; k++) __t.sim(0.5);
          for (let k = 0; k < 400 && S.on; k++) __t.sim(0.5);
        }
        __t.render();
        return [scene.children.length, renderer.info.memory.geometries];
      },
      a = go(6),
      b = go(8);
    // (loops laid and let go)
    TRAFFIC.st.wait = 1e9;
    TRAIN.st.v = 0;
    const loops = () => {
      LOOP.plan(300);
      const n = LOOP.list.length;
      __t.sim(4);
      LOOP.reset();
      return n;
    };
    let laid = 0;
    for (let i = 0; i < 3; i++) laid += loops();
    const c = scene.children.length;
    for (let i = 0; i < 5; i++) laid += loops();
    return { a, b, off: !S.on, laid, loops: scene.children.length - c };
  }, TO.tver);
  expect(r.off).toBe(true);
  expect(r.laid).toBeGreaterThan(4);
  expect(r.loops).toBeLessThan(8);
  expect(r.b[0]).toBeLessThan(r.a[0] + 12);
  expect(r.b[1]).toBeLessThan(r.a[1] * 1.35 + 40);
});
