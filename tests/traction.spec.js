const { test, expect } = require('./support/harness');

test('what a train weighs and what pulls it: every locomotive has its figures, a load its weight, the wire its electrics', async ({
  wp,
}) => {
  await wp.boot();
  const r = await wp.eval(() => {
    const D = STOCK.DEFS,
      out = {
        without: Object.keys(D).filter(n => D[n].kind === 'loco' && !TRACTION.LOCO[n]),
        gone: [],
        odd: [],
        slow: [],
      };
    out.gone = Object.keys(TRACTION.LOCO).filter(n => !D[n]);
    for (const n of Object.keys(D)) {
      const m = TRACTION.mass({ name: n });
      if (!(m > 15 && m < 200)) out.odd.push([n, m]);
      // (a wagon: a load that is seen weighs something, none does not)
      if (D[n].cargo && D[n].cargo.includes('none')) {
        const full = TRACTION.mass({ name: n, cargo: D[n].cargo[0] }),
          none = TRACTION.mass({ name: n, cargo: 'none' }),
          half = TRACTION.mass({ name: n, cargo: D[n].cargo[0], load: 0.5 });
        if (!(none < half && half < full)) out.odd.push([n, none, half, full]);
      }
    }
    // s to 110 km/h, for every train there is
    const time = q => {
      let v = 0,
        t = 0;
      while (v < 110 / 3.6 && t < 1000) {
        v += TRACTION.pull(q, v) * 0.1;
        t += 0.1;
      }
      return Math.round(t);
    };
    const run = (list, live) => {
      const c = STOCK.consist(list, {}),
        q = TRACTION.of(
          c.vehicles.map(v => ((v.electric = v.def.power === 'electric'), v)),
          () => live
        );
      c.dispose();
      return q;
    };
    out.times = {};
    for (const theme of Object.keys(CONSIST.THEMES))
      for (const preset of CONSIST.PRESETS)
        for (const cars of [3, 12, 30]) {
          const t = time(run(CONSIST.list({ theme, preset, cars }, 5), true));
          out.times[theme + ':' + preset + ':' + cars] = t;
          if (t > 175 || t < 40) out.slow.push([theme, preset, cars, t]);
        }
    const coal = CONSIST.list({ theme: 'soviet', preset: 'bulk', cars: 20 }, 5),
      empty = coal.map(q => (q.cargo ? { ...q, cargo: 'none' } : q)),
      el = [{ name: 'sov-electric' }, ...Array.from({ length: 8 }, () => ({ name: 'sov-sleeper' }))];
    out.coal = [time(run(coal, true)), time(run(empty, true))];
    out.dead = [run(el, true), run(el, false)];
    // (with a diesel behind the dead electric)
    out.both = run([el[0], { name: 'sov-freight-diesel' }, ...el.slice(1)], false);
    out.brake = [TRACTION.brake(run(coal, true)), TRACTION.brake(run(empty, true))];
    // how hard it works: at a stand, setting off, at speed, braking
    const q = run(coal, true);
    out.work = [
      TRACTION.work(q, 0, 0),
      TRACTION.work(q, 1, TRACTION.pull(q, 1)),
      TRACTION.work(q, 30, 0),
      TRACTION.work(q, 20, -0.4),
    ];
    return out;
  });
  console.log(JSON.stringify(r.times), JSON.stringify([r.coal, r.brake, r.work]));
  expect(r.without).toEqual([]);
  expect(r.gone).toEqual([]);
  expect(r.odd).toEqual([]);
  expect(r.slow).toEqual([]);
  // a train of coal takes its time (the floor helps it), the same one empty is away sooner
  expect(r.coal[0]).toBeGreaterThan(1.2 * r.coal[1]);
  expect(r.dead[0].kN).toBeGreaterThan(300);
  expect(r.dead[1].kN).toBe(0);
  expect(r.dead[1].t).toBe(r.dead[0].t);
  expect(r.both.kN).toBeGreaterThan(500);
  expect(r.brake[0]).toBeLessThan(r.brake[1]);
  expect(r.brake[0]).toBeGreaterThan(0.35);
  expect(r.work[0]).toBe(0);
  expect(r.work[1]).toBeGreaterThan(0.8);
  expect(r.work[2]).toBeLessThan(0.6);
  expect(r.work[3]).toBe(0);
});

test('on the line: a light train is away sooner than a heavy one', async ({ wp }) => {
  test.setTimeout(240000);
  const out = {};
  for (const [k, train] of [
    ['light', 'soviet:express:3'],
    ['heavy', 'soviet:bulk:28'],
  ]) {
    await wp.boot({ query: `ts=2&hour=12&month=7&from=Tver,RU&train=${train}` });
    out[k] = await wp.eval(() => {
      HERD.rest();
      ALOFT.rest();
      TRAFFIC.st.wait = 1e9;
      JOURNEY.go(WORLD.byName('Saint Petersburg', 'RU').id);
      for (let i = 0; i < 8000 && TRAIN.st.v < 0.05; i++) __t.sim(0.25);
      let t = 0,
        back = 0,
        v = 0;
      for (; t < 400 && TRAIN.st.v < 30; t += 0.25) {
        __t.sim(0.25);
        if (TRAIN.st.v < v - 0.5) back++;
        v = TRAIN.st.v;
      }
      const q = TRAIN.traction();
      return { t, back, mass: Math.round(q.t), kN: q.kN };
    });
  }
  console.log(JSON.stringify(out));
  expect(out.light.back + out.heavy.back).toBe(0);
  expect(out.heavy.mass).toBeGreaterThan(3 * out.light.mass);
  expect(out.heavy.t).toBeGreaterThan(1.4 * out.light.t);
  expect(out.heavy.t).toBeLessThan(180);
});
