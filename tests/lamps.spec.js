// The light of lamps (js/lamps.js): what is read off the models, the field and its grid, the halos, the hour eased
const { test, expect } = require('./support/harness');

test('lamps are read off the models: each its sort, its way, its colour', async ({ wp }) => {
  await wp.boot();
  const r = await wp.eval(() => {
    const of = (n, v) => LAMPS.of(INFRA.template(n, v)),
      kinds = l => [...new Set(l.map(q => q.k))].sort(),
      car = of('car-sedan', ''),
      mast = of('yard-mast', 'pole'),
      sig = of('sig-three', ''),
      bad = [];
    let templates = 0;
    for (const n in INFRA.DEFS) {
      const d = INFRA.DEFS[n];
      if (d.group.startsWith('landmark')) continue;
      const l = of(n, d.variants ? d.variants[0] : '');
      if (l.length) templates++;
      for (const q of l)
        if (
          ![q.p.x, q.p.y, q.p.z, q.d.x, q.d.y, q.d.z, q.I, q.R].every(Number.isFinite) ||
          Math.abs(q.d.length() - 1) > 1e-3 ||
          q.col.some(c => c < 0 || c > 1)
        )
          bad.push(n + ' ' + q.k);
    }
    const eng = TRAIN.vehicles().find(v => v.eng),
      heads = LAMPS.of(eng.mesh.userData.tpl).filter(q => q.k === 'head');
    return {
      bad,
      templates,
      car: car.map(q => [q.k, Math.sign(q.d.x), q.p.y < 1.5]),
      mast: [kinds(mast), mast.every(q => q.d.y < -0.5 && q.R > 40)],
      sig: [kinds(sig), sig.length],
      heads: heads.map(q => [q.ch, Math.sign(q.d.x)]),
    };
  });
  expect(r.bad).toEqual([]);
  expect(r.templates).toBeGreaterThan(40);
  // a car: one beam ahead, one red glow behind
  expect(r.car.filter(q => q[0] === 'car')).toEqual([['car', 1, true]]);
  expect(r.car.filter(q => q[0] === 'low')).toEqual([['low', -1, true]]);
  expect(r.mast).toEqual([['mast'], true]);
  expect(r.sig).toEqual([['signal'], 3]);
  // a locomotive: white ahead at its front end, behind at its rear
  expect(r.heads.length).toBeGreaterThan(0);
  for (const [ch, d] of r.heads) expect(d).toBe(ch === 1 ? 1 : -1);
});

// (the user, 2026-12-23: the light of a headlight hung a metre under it)
test('a headlight shines from where its lens is', async ({ wp }) => {
  await wp.boot();
  const r = await wp.eval(() =>
    STOCK.names()
      .filter(n => STOCK.DEFS[n].kind === 'loco' || STOCK.DEFS[n].cab)
      .flatMap(n =>
        LAMPS.of(STOCK.template(n, STOCK.DEFS[n].cargo ? STOCK.DEFS[n].cargo[0] : ''))
          .filter(l => l.k === 'head')
          .map(l => ({
            n,
            eyes: l.eyes.length,
            off: Math.min(...l.eyes.map(e => Math.abs(e.p.y - l.p.y))),
            k: Math.max(...l.eyes.map(e => e.k)),
          }))
      )
  );
  expect(new Set(r.map(q => q.n)).size).toBeGreaterThan(15);
  expect(r.filter(q => q.off > 0.15 || !q.eyes || q.k > 1.01)).toEqual([]);
});

test('by night lamps light what is about them, by day nothing: a town, the way before the train', async ({ wp }) => {
  test.setTimeout(240000);
  const at = async hour => {
    await wp.boot({ query: `hour=${hour}&from=Tver,RU&ts=1` });
    return wp.eval(() => {
      __t.sim(4);
      const s = __t.stats(),
        f = LAMPS.picked,
        t0 = performance.now();
      for (let i = 0; i < 200; i++) LAMPS.update(CAM.view);
      return {
        lamps: LAMPS.stats.lamps,
        halos: LAMPS.stats.halos,
        on: LAMPS.U.on.value,
        kinds: [...new Set(f.map(q => q.L.k))],
        head: f.filter(q => q.L.k === 'head').map(q => [q.p.x - (TRAIN.st.x - ORIGIN.x), q.d.x]),
        ms: (performance.now() - t0) / 200,
        bot: s.bot,
      };
    });
  };
  const night = await at(23),
    day = await at(12);
  console.log(JSON.stringify([night, day]));
  expect(night.on).toBe(1);
  expect(night.lamps).toBeGreaterThan(20);
  expect(night.lamps).toBeLessThanOrEqual(255);
  expect(night.kinds).toContain('street');
  expect(night.head.some(([x, d]) => Math.abs(x) < 2 && d > 0.9)).toBe(true);
  expect(day.on).toBe(0);
  expect(day.lamps).toBe(0);
});

test('a red lamp burns on the last wagon of every train, whichever way it is turned', async ({ wp }) => {
  await wp.boot();
  const r = await wp.eval(() => {
    const bad = [],
      hung = [];
    for (const n of STOCK.names())
      for (const flip of [false, true]) {
        const d = STOCK.DEFS[n];
        if (d.part || d.kind === 'loco') continue;
        const c = STOCK.consist([{ name: 'sov-electric' }, { name: n, flip }]),
          v = c.vehicles[c.vehicles.length - 1],
          L = v.mesh.userData.kitL,
          own = LAMPS.of(v.mesh.userData.tpl).some(l => l.ch && L.getComponent(l.ch - 1) > 0);
        c.group.updateMatrixWorld(true);
        if (own === !!c.lamp) bad.push(n);
        if (c.lamp) {
          hung.push(n);
          // (behind the last wagon's body, before its coupler's end)
          const x = new THREE.Vector3().setFromMatrixPosition(c.lamp.matrixWorld).x;
          if (x > -c.length + 0.6 || x < -c.length) bad.push(n + ' ' + x);
        }
        c.dispose();
        if (v.mesh.children.length) bad.push(n + ' keeps its lamp');
      }
    return { bad, hung: new Set(hung).size };
  });
  expect(r.bad).toEqual([]);
  expect(r.hung).toBeGreaterThan(20);
});

test('a parked car is dark, one that drives has its lamps on', async ({ wp }) => {
  await wp.boot({ query: 'hour=23&from=Tver,RU&ts=1' });
  const r = await wp.eval(() => {
    __t.sim(4);
    const n = { dark: 0, lit: 0 },
      bad = [];
    scene.traverse(o => {
      if (!o.isMesh || !o.userData.tpl || !LAMPS.of(o.userData.tpl).some(l => l.k === 'car')) return;
      const dark = o.userData.kitA.y < -0.5,
        drives = o.layers.isEnabled(SKY.SHADOW.MOVE);
      n[dark ? 'dark' : 'lit']++;
      if (dark === drives) bad.push(o.name || o.uuid);
    });
    return { n, bad: bad.length };
  });
  expect(r.n.dark).toBeGreaterThan(0);
  expect(r.n.lit).toBeGreaterThan(0);
  expect(r.bad).toBe(0);
});

test('the sun does not jump: another hour is gone over to in a minute', async ({ wp }) => {
  await wp.boot({ query: 'hour=12&from=Tver,RU' });
  const r = await wp.eval(() => {
    __t.sim(2);
    const lon = JOURNEY.where().lon,
      ms = Date.now(),
      h = (dh = 0) => (EASE.hour(ms + dh * 3600e3, lon) - ms) / 3600e3,
      out = [];
    EASE.reset();
    T = 1000;
    out.push(h());
    out.push(h(5));
    T += 30;
    out.push(h(5));
    T += 31;
    out.push(h(5));
    // (over midnight: the shorter way)
    out.push(h(5 + 22));
    EASE.reset();
    out.push(h(1));
    return out;
  });
  const near = (a, b) => expect(Math.abs(a - b)).toBeLessThan(0.02);
  near(r[0], 0);
  near(r[1], 0);
  near(r[2], 2.5);
  near(r[3], 5);
  near(r[4] - 24, 5);
  near(r[5], 1);
});

test('no street lamp shines for a moment where no street is: the towns behind are let go', async ({ wp }) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'hour=23&from=Tver,RU&ts=40' });
  const r = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Saint Petersburg', 'RU').id);
    TRAFFIC.st.wait = 1e9;
    // (a lamp by its place: the step it was first seen lit within the frame at, and the last)
    const seen = new Map();
    let towns = new Set();
    for (let i = 0; i < 20 * 900; i++) {
      __t.sim(0.05);
      LAMPS.update(CAM.view);
      const cx = CAM.view.position.x + ORIGIN.x;
      for (const p of LINE.places) towns.add(p.id);
      for (const q of LAMPS.picked) {
        const x = q.p.x + ORIGIN.x;
        if (q.L.k !== 'street' || Math.abs(x - cx) > 60) continue;
        const k = Math.round(x) + ',' + Math.round(q.p.z),
          o = seen.get(k);
        if (o) o[1] = i;
        else seen.set(k, [i, i]);
      }
    }
    return {
      towns: towns.size,
      lamps: seen.size,
      brief: [...seen].filter(([, o]) => o[1] - o[0] < 12 && o[1] < 17900),
    };
  });
  expect(r.towns).toBeGreaterThan(3);
  expect(r.lamps).toBeGreaterThan(300);
  expect(r.brief).toEqual([]);
});

test('where the line turns the sun goes round with it, it does not leap', async ({ wp }) => {
  await wp.boot({ query: 'ts=20&from=Bolu,TR' });
  const r = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Ankara', 'TR').id);
    const deg = (a, b) => (Math.acos(Math.min(1, a.dot(b))) * 180) / Math.PI,
      turn = (a, b) => Math.abs(((((a - b) % 360) + 540) % 360) - 180),
      out = { bend: 0, leap: 0, off: 0 };
    let sun = SKY.U.dir.value.clone(),
      h = JOURNEY.where().heading;
    for (let i = 0; i < 6000 && JOURNEY.st.phase === 'run'; i++) {
      step(0.05);
      const s = SKY.U.dir.value.clone(),
        p = JOURNEY.where().heading;
      out.bend = Math.max(out.bend, turn(p, h));
      out.leap = Math.max(out.leap, deg(s, sun));
      [sun, h] = [s, p];
    }
    // (and it gets there, from however far off)
    paused = true;
    for (let i = 0; i < 2000; i++) ((T += 0.05), EASE.heading(100));
    out.end = turn(EASE.h, 100);
    return out;
  });
  expect(r.bend).toBeGreaterThan(8);
  expect(r.leap).toBeLessThan(0.7);
  expect(r.end).toBeLessThan(0.1);
});

test('by night a locomotive is lit in the cab it is driven from, dim in its engine room, dark in the other cab', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=23&from=Tver,RU&train=soviet:express:4' });
  const r = await wp.eval(() => {
    const codes = flip => {
      const t = STOCK.consist([{ name: 'sov-electric', flip }, { name: 'sov-electric' }, { name: 'sov-sleeper' }], {
        seed: 1,
      });
      t.tick(0, { night: 1 });
      const a = t.vehicles.map(v => +v.mesh.userData.kitA.y.toFixed(2));
      t.dispose();
      return a;
    };
    return [codes(false), codes(true)];
  });
  // (the first: which end is driven from; the second only runs; a coach is no engine)
  expect(r).toEqual([
    [0.5, 0.2, 0],
    [0.8, 0.2, 0],
  ]);
});

test('a lamp goes with what carries it, and is kept while that stands; bones go to the card only when one has moved', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=23&from=Tver,RU' });
  const r = await wp.eval(() => {
    __t.sim(3);
    // a lamp of a town's, one of an instanced mesh: where the lamps said to be picked are, against the models
    const near = () => {
        let far = 0;
        for (const q of LAMPS.picked) {
          let best = Infinity;
          scene.traverseVisible(o => {
            const t = o.isMesh && o.userData.tpl;
            if (!t || !LAMPS.of(t).includes(q.L)) return;
            const n = o.isInstancedMesh ? o.count : 1,
              M = new THREE.Matrix4(),
              B = new THREE.Matrix4();
            for (let i = 0; i < n; i++) {
              M.copy(o.matrixWorld);
              if (o.isInstancedMesh) {
                o.getMatrixAt(i, B);
                M.multiply(B);
              }
              if (t.bones.length && q.L.bone) M.multiply(B.fromArray(o.userData.kitB, q.L.bone * 16));
              best = Math.min(best, q.L.p.clone().applyMatrix4(M).distanceTo(q.p));
            }
          });
          if (best < Infinity) far = Math.max(far, best);
        }
        return far;
      },
      again = () => (LAMPS.update(CAM.view), near()),
      out = { first: again(), n: LAMPS.stats.lamps };
    // (the train runs on, the town stands)
    JOURNEY.go(WORLD.byName('Moscow', 'RU').id);
    __t.sim(40);
    out.later = again();
    // … all but one thing of it, which is moved
    const L = LAMPS.picked.find(q => q.L.k !== 'head' && !q.L.ch).L;
    scene.traverseVisible(o => {
      if (o.isMesh && o.userData.tpl && LAMPS.of(o.userData.tpl).includes(L)) o.position.x += 2.5;
    });
    const was = LAMPS.picked.filter(q => q.L === L).map(q => q.p.x);
    out.moved = again();
    out.by = Math.max(...LAMPS.picked.filter(q => q.L === L).map(q => q.p.x)) - Math.max(...was);
    // the bones: what WebGL is given of a mesh's 16 matrices
    const gl = renderer.backend.gl,
      put = gl.bufferData;
    let sent = 0;
    gl.bufferData = function (a, d, ...o) {
      if (d instanceof Float32Array && d.v !== undefined) sent++;
      return put.call(this, a, d, ...o);
    };
    const drawn = f => {
      f();
      sent = 0;
      __t.render();
      return sent;
    };
    drawn(() => {});
    out.still = drawn(() => {});
    out.one = drawn(() => KIT.pose(TRAIN.vehicles()[0].mesh));
    out.calls = renderer.info.render.drawCalls;
    gl.bufferData = put;
    return out;
  });
  console.log(JSON.stringify(r));
  expect(r.n).toBeGreaterThan(20);
  expect(r.first).toBeLessThan(0.02);
  expect(r.later).toBeLessThan(0.02);
  expect(r.moved).toBeLessThan(0.02);
  expect(r.by).toBeGreaterThan(1);
  expect(r.still).toBe(0);
  // (the picture and its shadows)
  expect(r.one).toBeGreaterThan(0);
  expect(r.one).toBeLessThan(8);
  expect(r.calls).toBeGreaterThan(60);
});

test('a great station by night: every lantern of its platforms burns, in every style', async ({ wp }) => {
  await wp.boot({ query: 'hour=23' });
  const r = await wp.eval(() => {
    const out = [];
    for (const n of ['station-big', 'station-hub', 'station-city'])
      for (const v of INFRA.DEFS[n].variants) {
        // (the lanterns on the platform the train stands at: as many as are written on it, a lens each)
        const t = INFRA.template(n, v),
          kit = t.attr.kit.array,
          p = t.attr.position.array,
          at = [];
        for (let i = 0; i < p.length / 3; i++) {
          const [x, y, z] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
          if (kit[i * 4] % 16 !== KIND.lamp || z < 3 || y < 2.5) continue;
          if (!at.some(q => Math.hypot(q[0] - x, q[1] - y, q[2] - z) < 1.5)) at.push([x, y, z]);
        }
        const got = LAMPS.of(t),
          dark = at.filter(q => !got.some(l => Math.hypot(l.p.x - q[0], l.p.y - q[1], l.p.z - q[2]) < 2.5)).length;
        out.push([n, v, at.length, dark, got.filter(l => l.win).length]);
      }
    return out;
  });
  expect(r.some(q => q[2] > 5)).toBe(true);
  expect(r.filter(q => q[3] > 0)).toEqual([]);
  for (const q of r) expect(q[4]).toBeLessThanOrEqual(60);
});
