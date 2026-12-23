/* The tunnels through the hills (js/tube.js): where there are any, what is over them and in them. */
const { test, expect } = require('./support/harness');

test('tunnels only where the land stands high, clear of towns, rivers and each other, the same each time', async ({
  wp,
}) => {
  test.setTimeout(400000);
  await wp.boot({ query: 'ts=1&hour=12&from=Innsbruck,AT' });
  const o = await wp.eval(() => {
    const out = { hills: {}, bad: [], often: [] };
    for (const near of [50, 200, 500, 1000]) out.often.push(TUBE.often({ near }));
    const run = (a, b, sec) => {
      JOURNEY.load(WORLD.byName(...a).id);
      CLIME.reset();
      anew(true);
      JOURNEY.go(WORLD.byName(...b).id);
      const seen = [],
        x0 = TRAIN.st.x;
      for (let i = 0; i < sec; i++) {
        __t.sim(1);
        for (const L of TUBE.hills) {
          const k = Math.round(L.x0 - x0) + '+' + Math.round(L.L);
          if (!seen.includes(k)) seen.push(k);
          if (i % 20) continue;
          for (const p of LINE.places)
            if (p.x + p.half > L.x0 - 40 && p.x - p.half < L.x1 + 40) out.bad.push('town ' + k);
          for (const r of WATER.rivers) if (r.x1 > L.x0 && r.x0 < L.x1) out.bad.push('river ' + k);
          for (const l of LOOP.list) if (l.x1 > L.x0 && l.x0 < L.x1) out.bad.push('loop ' + k);
          for (const q of TUBE.hills) if (q !== L && q.x1 > L.x0 - 500 && q.x0 < L.x1 + 500) out.bad.push('hill ' + k);
        }
      }
      return seen;
    };
    out.hills.alps = run(['Innsbruck', 'AT'], ['Bolzano', 'IT'], 900);
    out.hills.plain = run(['Amsterdam', 'NL'], ['Hannover', 'DE'], 900);
    return out;
  });
  expect(o.often[0]).toBe(0);
  expect(o.often[3]).toBeGreaterThan(o.often[2]);
  expect(o.hills.alps.length).toBeGreaterThan(0);
  expect(o.hills.plain).toEqual([]);
  expect(o.bad).toEqual([]);
});

test('through a hill: lined under the train, the hill over it lies in the frame, no masts, nothing compiled, nothing left', async ({
  wp,
}) => {
  test.setTimeout(400000);
  await wp.boot({ query: 'ts=1&hour=12&from=Innsbruck,AT' });
  const o = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Bolzano', 'IT').id);
    const x = () => TRAIN.st.x,
      out = { bare: 0, pit: 0, masts: 0, low: 0, dark: 0, modes: new Set(), texts: new Set(), sun: [], trees: 0 };
    let L = null;
    for (let i = 0; i < 6000 && !L; i++) {
      __t.sim(1);
      L = TUBE.hills.find(h => h.x0 > x() + 300);
    }
    __t.render();
    const p0 = renderer.info.memory.programs,
      [a, b] = [L.x0 + TUBE.FRONT, L.x1 - TUBE.FRONT];
    for (let i = 0; i < 4000 && x() - TRAIN.length() < b + 60; i++) {
      __t.sim(0.25);
      for (const q of [x() + 30, x(), x() - TRAIN.length()])
        if (q > a && q < b) {
          if (![...L.spans.values()].some(u => Math.abs(u.x - q) <= 25.01)) out.bare++;
          if (q > a + 10 && q < b - 10) {
            if (LAND.height(q, 12) > -20 || LAND.height(q, 0) > 0.01) out.pit++;
            // (over the vault, and its back seen: the frame ends some 45 m up)
            const h = LAND.height(q, -20);
            if (h < 8.5 || h > 40) out.low++;
          }
        }
      for (const w of WIRES.list()) if (w.x > a + 60 && w.x < b - 60 && !w.k.endsWith('|w')) out.masts++;
      if (x() > a + 150 && x() < b - 150) {
        out.dark = Math.max(out.dark, TUBE.dark);
        out.modes.add(CAM.mode);
        out.texts.add(STRAIT.text());
        out.sun.push(TUBE.deep);
      }
      if (i % 60 === 0) __t.render();
    }
    __t.render();
    out.prog = renderer.info.memory.programs - p0;
    for (let i = 0; i < 400; i++) __t.sim(1);
    out.gone = !TUBE.hills.includes(L);
    out.spans = L.spans.size;
    anew(true);
    out.reset = TUBE.hills.length;
    return { ...out, modes: [...out.modes], texts: [...out.texts], sun: Math.max(...out.sun) };
  });
  expect(o).toMatchObject({ bare: 0, pit: 0, masts: 0, low: 0, sun: 0, prog: 0, gone: true, spans: 0, reset: 0 });
  expect(o.dark).toBeGreaterThan(0.95);
  expect(o.modes).toEqual(['under']);
  expect(o.texts).toEqual(['In a tunnel']);
});
