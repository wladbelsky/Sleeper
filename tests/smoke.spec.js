// Smoke (js/smoke.js) and wet ground (KIT.pools, js/weather.js)
const { test, expect } = require('./support/harness');

test('what smokes is read off the models: chimneys, stacks, funnels, exhausts', async ({ wp }) => {
  await wp.boot();
  const r = await wp.eval(() => {
    const of = (n, v = '') => (SMOKE.of(INFRA.template(n, v)) || []).map(q => q.kind),
      bad = [];
    for (const n of STOCK.names()) {
      const d = STOCK.DEFS[n],
        P = SMOKE.of(STOCK.template(n, d.cargo ? d.cargo[0] : '')) || [],
        out = P.some(q => q.kind === 'diesel');
      if ((d.power === 'diesel') !== out) bad.push(n);
      for (const q of P) if (!q.p.every(Number.isFinite) || q.p[1] < 2) bad.push(n + ' ' + q.kind);
    }
    return {
      bad,
      power: of('works-factory', 'power'),
      tower: of('works-cooling'),
      yurt: of('dress-yurt'),
      ship: of('ferry-bridge'),
      none: of('car-sedan'),
    };
  });
  expect(r.bad).toEqual([]);
  expect(r.power).toEqual(['stack', 'stack']);
  expect(r.tower).toEqual(['steam']);
  expect(r.yurt).toEqual([]);
  expect(r.ship).toEqual(['funnel', 'funnel']);
  expect(r.none).toEqual([]);
});

test('a diesel smokes, thick when it sets off; an electric does not; nothing is compiled for it', async ({ wp }) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'hour=13&ts=1&from=Wichita,US&hemi=W&train=american:mixed:12' });
  const r = await wp.eval(() => {
    const own = () => SMOKE.list.filter(s => s.unit && TRAIN.vehicles().includes(s.unit) && s.q.kind === 'diesel'),
      load = () => Math.max(...own().map(s => (SMOKE.states.get(s.key) || { load: 0 }).load));
    __t.sim(6);
    __t.render();
    const still = load(),
      p0 = renderer.info.memory.programs;
    JOURNEY.go(WORLD.byName('Chicago', 'US').id);
    for (let k = 0; k < 2000 && !(JOURNEY.st.phase === 'run' && TRAIN.st.v > 0.3); k++) __t.sim(0.25);
    __t.sim(4);
    __t.render();
    const off = load(),
      thick = SMOKE.stats.puffs;
    let most = 0;
    for (let k = 0; k < 90; k++) {
      __t.sim(2);
      most = Math.max(most, SMOKE.stats.puffs);
    }
    __t.render();
    const run = load(),
      prog = renderer.info.memory.programs - p0;
    return { diesels: own().length, still, off, run, thick, most, lost: SMOKE.stats.lost, prog };
  });
  console.log(JSON.stringify(r));
  expect(r.diesels).toBeGreaterThan(0);
  expect(r.still).toBeLessThan(0.12);
  expect(r.off).toBeGreaterThan(0.8);
  expect(r.run).toBeLessThan(r.off);
  expect(r.thick).toBeGreaterThan(20);
  expect(r.most).toBeLessThanOrEqual(1600);
  expect(r.lost).toBe(0);
  expect(r.prog).toBe(0);

  await wp.boot({ query: 'hour=13&ts=1&from=Tver,RU&train=soviet:mixed:12&month=7' });
  const e = await wp.eval(() => {
    __t.sim(4);
    return SMOKE.list.filter(s => s.unit && TRAIN.vehicles().includes(s.unit)).length;
  });
  expect(e).toBe(0);
});

test('the puffs keep their place when the origin moves and when their clock starts again', async ({ wp }) => {
  await wp.boot({ query: 'hour=13&ts=1&from=Wichita,US&hemi=W&train=american:mixed:12' });
  const r = await wp.eval(() => {
    __t.sim(6);
    const A = SMOKE.mesh.geometry.attributes.puffA,
      i = SMOKE.stats.puffs - 1,
      x = A.getX(i),
      age = () => SMOKE.clock - A.getW(i),
      a0 = age();
    SMOKE.rebase(2000);
    const moved = x - A.getX(i);
    SMOKE.rebase(-2000);
    const t = 4096 - SMOKE.clock + 0.01;
    // (as if it had run for an hour)
    SMOKE.shift(t);
    __t.sim(0.05);
    return { i, moved, a0, a1: age(), clock: SMOKE.clock };
  });
  expect(r.i).toBeGreaterThan(0);
  expect(r.moved).toBeCloseTo(2000, 2);
  expect(r.clock).toBeLessThan(2100);
  expect(Math.abs(r.a1 - r.a0 - 0.05)).toBeLessThan(0.01);
});

test('fires are lit in the cold', async ({ wp }) => {
  test.setTimeout(240000);
  const at = async month => {
    await wp.boot({ query: `hour=12&ts=1&from=Tver,RU&month=${month}` });
    return wp.eval(() => {
      JOURNEY.go(WORLD.byName('Moscow', 'RU').id);
      __t.sim(95);
      return SMOKE.list.filter(s => s.q.kind === 'hearth' && !s.out).length;
    });
  };
  const winter = await at(1),
    summer = await at(7);
  expect(winter).toBeGreaterThan(20);
  expect(summer).toBeLessThan(winter / 5);
});

test('puddles stand on level ground in the rain, none in the dry', async ({ wp }) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'hour=13&ts=1&weather=fair&from=Berlin,DE' });
  const r = await wp.eval(() => {
    const cv = document.createElement('canvas'),
      shot = wet => {
        KIT.U.wet.value = wet;
        __t.render();
        cv.width = 320;
        cv.height = 180;
        const c = cv.getContext('2d', { willReadFrequently: true });
        c.drawImage(renderer.domElement, 0, 0, 320, 180);
        return c.getImageData(0, 90, 320, 90).data;
      };
    __t.sim(20);
    const dry = shot(0),
      wet = shot(1),
      again = shot(0);
    const diff = (a, b) => a.reduce((n, v, i) => n + (Math.abs(v - b[i]) > 6 ? 1 : 0), 0) / a.length;
    return { wet: diff(dry, wet), same: diff(dry, again) };
  });
  expect(r.wet).toBeGreaterThan(0.08);
  expect(r.same).toBeLessThan(0.002);
});
