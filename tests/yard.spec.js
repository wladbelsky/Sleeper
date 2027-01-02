// The marshalling yards at work (js/yard.js): the ways through one, the hump — every wagon that goes over it comes to
// stand on a track, none in another —, and what a yard does to one's own goods train (js/train.js `exchange`)
const { test, expect } = require('./support/harness');

test('the ways through a yard: no gap, no kink, on the tracks where they are drawn', async ({ wp }) => {
  await wp.boot();
  const r = await wp.eval(() => {
    const bad = [];
    for (const size of ['city', 'big', 'metropolis'])
      for (let s = 1; s < 40; s++)
        for (const must of [true, false]) {
          const units = TERMINAL.yard(size, seeded(s), 9000, must);
          if (!units) continue;
          let x = 0;
          const row = {
            units: units.map(q => {
              const len = TERMINAL.lenOf(q.name, q.variant),
                u = { ...q, len, x: x + len / 2 };
              x += len;
              return u;
            }),
          };
          const w = YARD.waysOf(row),
            id = [size, s, must].join(' ');
          if (must && w.n >= 8 && !w.hump) bad.push('no hump ' + id);
          for (const [k, j] of [
            [0, w.n - 1],
            [w.n - 1, 0],
            [1, 2],
          ]) {
            const to = w.hump ? w.bowl[1] : w.west[1];
            let z = w.z(w.sw(k), k, j),
              y = w.y(w.sw(k)),
              turn = null;
            for (let p = w.sw(k) + 0.5; p < to; p += 0.5) {
              const z1 = w.z(p, k, j),
                y1 = w.y(p);
              if (Math.abs(z1 - z) > 0.3) bad.push(`jump ${id} at ${p.toFixed(1)}: ${(z1 - z).toFixed(2)}`);
              if (turn !== null && Math.abs(z1 - z - turn) > 0.06) bad.push(`kink ${id} at ${p.toFixed(1)}`);
              if (Math.abs(y1 - y) > 0.075) bad.push(`step ${id} at ${p.toFixed(1)}`);
              turn = z1 - z;
              z = z1;
              y = y1;
            }
            if (Math.abs(z - PLACE.YZ(w.hump ? j : k)) > 0.01) bad.push('ends beside its track ' + id);
          }
        }
    return bad;
  });
  expect(r.slice(0, 12)).toEqual([]);
});

// on to `b`, whatever the train is
const there = ([a, b, run]) => {
  const c = WORLD.byName(...b.split(',')).id;
  JOURNEY.go(c);
  const to = JOURNEY.route.length - 4;
  for (let i = 0; i < 9000 && JOURNEY.st.km < to; i++)
    skip(Math.max(1, Math.min(600, ((to + 0.01 - JOURNEY.st.km) / JOURNEY.speed()) * 3600)));
  for (let i = 0; i < 4000 && !(LINE.places.some(p => p.city === c && p.came) && LINE.standing()); i++) __t.sim(0.25);
  if (run) __t.sim(run);
};

test('the hump: all its cuts go over, no wagon in another, none lost', async ({ wp }) => {
  test.setTimeout(400000);
  await wp.boot({ query: 'ts=1&from=Odintsovo,RU&train=soviet:mixed:16' });
  await wp.eval(there, ['', 'Moscow,RU', 0]);
  const r = await wp.eval(() => {
    const p = LINE.places.find(q => q.yard),
      Y = p.yard,
      bad = new Set(),
      jobs = new Set(),
      count = () => Y.types.reduce((s, t) => s + t.at.length, 0) + Y.cut.length + Y.moving.length,
      n0 = count(),
      cuts = Y.cuts.length,
      stand = () => {
        // what stands, track by track
        const by = {};
        for (const t of Y.types)
          for (const m of t.at) {
            const e = m.elements;
            if (!(Math.abs(e[12]) < 1e5)) bad.add('nan');
            (by[Math.round(e[14] * 10) + (e[12] > Y.w.hump.XC ? 'b' : 'a')] ??= []).push([e[12] + t.mid, t.len]);
          }
        for (const k in by) {
          const l = by[k].sort((a, b) => a[0] - b[0]);
          for (let i = 1; i < l.length; i++)
            if (l[i][0] - l[i - 1][0] < (l[i][1] + l[i - 1][1]) / 2) bad.add('over each other on ' + k);
        }
      };
    let over = 0,
      was = Y.moving.length,
      fast = 0;
    for (let i = 0; i < 3000 && Y.job !== 'rest'; i++) {
      // (the autopilot is not to take the train away)
      JOURNEY.st.wait = 60;
      __t.sim(1);
      if (p.yard !== Y) return { gone: i };
      jobs.add(Y.job);
      if (count() !== n0) bad.add('lost');
      if (Y.moving.length > was) over += Y.moving.length - was;
      was = Y.moving.length;
      const l = Y.moving;
      for (const m of l) {
        fast = Math.max(fast, m.vx);
        for (const o of l)
          if (o !== m && o.x > m.x && o.x - m.x < (o.len + m.len) / 2 && (m.j === o.j || o.x < Y.w.hump.XF))
            bad.add('runs into another');
      }
      if (i % 20 === 0) stand();
    }
    __t.sim(120);
    stand();
    __t.render();
    return {
      bad: [...bad],
      jobs: [...jobs].sort(),
      over,
      cuts,
      fast,
      job: Y.job,
      moving: Y.moving.length,
      full: Y.types.every(t => !t.mesh || t.at.length <= t.cap),
    };
  });
  expect(r.bad).toEqual([]);
  expect(r.full).toBe(true);
  expect(r.job).toBe('rest');
  expect(r.moving).toBe(0);
  expect(r.over).toBeGreaterThan(20);
  expect(r.fast).toBeLessThan(9);
  expect(r.jobs).toEqual(expect.arrayContaining(['back', 'fetch', 'push', 'rest', 'wait']));
});

test('a goods train beside a yard: its last wagons are left, others put on, the rest stands where it stood', async ({
  wp,
}) => {
  test.setTimeout(300000);
  await wp.boot({ query: 'ts=1&from=Odintsovo,RU&train=soviet:mixed:16' });
  await wp.eval(there, ['', 'Moscow,RU', 0]);
  const r = await wp.eval(() => {
    const p = LINE.places.find(q => q.yard),
      was = TRAIN.list(),
      x0 = TRAIN.st.x,
      heads = () => TRAIN.vehicles().map(v => v.mesh.position.x),
      h0 = heads(),
      stages = [],
      held = [];
    // (what is counted below is ours: no other train meanwhile)
    TRAFFIC.reset();
    TRAFFIC.st.wait = 1e9;
    HERD.rest();
    ALOFT.rest();
    __t.sim(0.5);
    const from = TRAIN.exchanging && TRAIN.exchanging.from,
      kids = scene.children.length;
    let still = 0,
      ahead = 0;
    for (let i = 0; i < 1200 && TRAIN.exchanging; i++) {
      const s = TRAIN.exchanging.stage;
      if (stages[stages.length - 1] !== s) stages.push(s);
      __t.sim(0.25);
      held.push(JOURNEY.st.wait > 0 || JOURNEY.st.phase === 'arrived');
      const h = heads();
      for (let k = 0; k < from; k++) still = Math.max(still, Math.abs(h[k] - h0[k]));
      ahead = Math.max(ahead, TRAIN.exchanging ? TRAIN.exchanging.off : 0);
    }
    const now = TRAIN.list();
    return {
      shunt: !!p.lay.shunt,
      terminal: !!p.lay.term,
      from,
      stages,
      still,
      ahead,
      x: TRAIN.st.x - x0,
      n: [was.length, now.length],
      // (vehicles and entries differ by the locomotive's second section)
      kept: was.findIndex((v, i) => JSON.stringify(v) !== JSON.stringify(now[i])),
      held: held.every(Boolean),
      gone: kids - scene.children.length,
      made: !!CFG.train.made,
      loco: STOCK.DEFS[now[0].name].kind,
    };
  });
  expect(r.shunt).toBe(true);
  expect(r.terminal).toBe(false);
  expect(r.stages).toEqual(['come', 'tie', 'off', 'gap', 'on', 'untie', 'leave']);
  expect(r.n[1]).toBe(r.n[0]);
  expect(r.kept).toBeGreaterThan(8);
  expect(r.still).toBeLessThan(1e-6);
  expect(r.ahead).toBeLessThanOrEqual(0);
  expect(r.x).toBe(0);
  expect(r.held).toBe(true);
  expect(r.gone).toBe(1);
  expect(r.made).toBe(false);
  expect(r.loco).toBe('loco');
});

test('what is left and what is put on: one kind stays one kind, by hand the same kinds, the caboose stays last', async ({
  wp,
}) => {
  await wp.boot();
  const r = await wp.eval(() => {
    const bad = [];
    for (const theme in CONSIST.THEMES)
      for (const preset of ['mixed', 'bulk', 'tank', 'box'])
        for (const cars of [3, 6, 16, 30])
          for (const made of [false, true]) {
            const l = CONSIST.list({ theme, preset, cars }, 7),
              q = TERMINAL.swap(l, seeded(5), made),
              id = [theme, preset, cars, made].join(' ');
            if (!q) {
              if (cars > 4) bad.push('none ' + id);
              continue;
            }
            const out = l.length - q.from;
            if (q.list.length !== l.length || out < 2 || out > 6) bad.push('count ' + id);
            if (JSON.stringify(q.list.slice(0, q.from)) !== JSON.stringify(l.slice(0, q.from))) bad.push('front ' + id);
            if (!CONSIST.custom(q.list).ok || q.list.some(v => !STOCK.DEFS[v.name])) bad.push('unknown ' + id);
            if (q.list.some(v => v.cargo && !STOCK.DEFS[v.name].cargo.includes(v.cargo))) bad.push('cargo ' + id);
            if ((made || preset === 'bulk' || preset === 'tank') && q.list.some((v, i) => v.name !== l[i].name))
              bad.push('kind ' + id);
            const T = CONSIST.THEMES[theme].tail;
            if (T && q.list[l.length - 1].name !== T) bad.push('tail ' + id);
          }
    if (TERMINAL.swap(CONSIST.list({ theme: 'soviet', preset: 'express', cars: 9 }, 7), seeded(5))) bad.push('coaches');
    return bad;
  });
  expect(r).toEqual([]);
});

test('sent on in the middle of it: the train is whole, nothing is left behind', async ({ wp }) => {
  test.setTimeout(300000);
  await wp.boot({ query: 'ts=1&from=Odintsovo,RU&train=soviet:mixed:16' });
  await wp.eval(there, ['', 'Moscow,RU', 0]);
  const r = await wp.eval(() => {
    const n = TRAIN.vehicles().length;
    for (let i = 0; i < 1000 && !(TRAIN.exchanging && TRAIN.exchanging.stage === 'off'); i++) __t.sim(0.25);
    __t.sim(6);
    const off = TRAIN.exchanging.off;
    JOURNEY.go(WORLD.byName('Odintsovo', 'RU').id);
    __t.sim(30);
    const v = TRAIN.vehicles();
    let gap = 0;
    for (let i = 1; i < v.length; i++)
      gap = Math.max(
        gap,
        Math.abs(v[i - 1].mesh.position.x - v[i].mesh.position.x - (v[i - 1].length + v[i].length) / 2)
      );
    return { off, on: !!TRAIN.exchanging, n: [n, v.length], gap, phase: JOURNEY.st.phase, runs: TRAIN.st.v };
  });
  expect(r.off).toBeLessThan(-3);
  expect(r.on).toBe(false);
  expect(r.n[1]).toBe(r.n[0]);
  expect(r.gap).toBeLessThan(1);
  expect(r.phase).toBe('run');
  expect(r.runs).toBeGreaterThan(1);
});
