// The land's nature (stage 5): the baked profiles, biomes and seasons, the land laid along the line and laid anew
const { test, expect } = require('./support/harness');

test('the land is the place’s own: its biome, its mountains, its season', async ({ wp }) => {
  await wp.boot({ query: 'hour=12' });
  const r = await wp.eval(() => {
    const out = { bad: [], places: {}, trees: [], season: {} };
    // every edge has its profile, every sample a class
    for (const e of WORLD.edges) {
      const s = DATA_LAND.e[e.id];
      if (!s || s.length < 8 || s.length % 4) out.bad.push(['length', e.id]);
      for (let i = 0; i < s.length; i += 4) {
        const c = s.charCodeAt(i),
          k = c - (c > 92 ? 36 : 35);
        if (!(k >= 1 && k <= 30)) out.bad.push(['class', e.id, i, k]);
      }
    }
    for (const [name, cc] of [
      ['Almaty', 'KZ'],
      ['Astana', 'KZ'],
      ['Moscow', 'RU'],
      ['Yakutsk', 'RU'],
      ['Amsterdam', 'NL'],
      ['Dubai', 'AE'],
      ['Nairobi', 'KE'],
      ['Singapore', 'SG'],
      ['Lhasa', 'CN'],
      ['Naples', 'IT'],
    ]) {
      const c = WORLD.byName(name, cc).id,
        s = BIOME.at(WORLD.route(c, c), 0);
      out.places[name] = [s.a, s.far];
    }
    // what a row names is there
    for (const k in BIOME.ROWS) {
      const R = BIOME.ROWS[k];
      for (const t of [...R.trees, ...R.west, ...(R.town || [])]) if (!INFRA.DEFS['tree-' + t]) out.trees.push([k, t]);
      for (const c of (R.crops || '').split(' ').filter(Boolean))
        if (!INFRA.DEFS.field.variants.includes(c)) out.trees.push([k, c]);
      for (const h of R.herd || []) if (!INFRA.DEFS['animal-' + h]) out.trees.push([k, h]);
    }
    const K = n => BIOME.KOPPEN.indexOf(n),
      of = (n, lat, day) => BIOME.season(K(n), lat, day).name;
    out.season = {
      moscow: [15, 110, 200, 280].map(d => of('Dfb', 55, d)),
      paris: [15, 200].map(d => of('Cfb', 48, d)),
      sydney: [15, 200].map(d => of('Cfa', -34, d)),
      dubai: [15, 200].map(d => of('BWh', 25, d)),
      savanna: [15, 200].map(d => BIOME.season(K('Aw'), -15, d).dry > 0.5),
    };
    return out;
  });
  expect(r.bad).toEqual([]);
  expect(r.trees).toEqual([]);
  expect(Object.fromEntries(Object.entries(r.places).map(([k, v]) => [k, v[0]]))).toEqual({
    Almaty: 'prairie',
    Astana: 'steppe',
    Moscow: 'mixed',
    Yakutsk: 'taiga',
    Amsterdam: 'broadleaf',
    Dubai: 'desert',
    Nairobi: 'savanna',
    Singapore: 'rainforest',
    Lhasa: 'puna',
    Naples: 'mediterranean',
  });
  expect(r.places.Almaty[1]).toBeGreaterThan(2000);
  expect(r.places.Amsterdam[1]).toBeLessThan(100);
  expect(r.season).toEqual({
    moscow: ['winter', 'spring', 'summer', 'autumn'],
    paris: ['leafless', 'summer'],
    sydney: ['summer', 'leafless'],
    dubai: ['summer', 'summer'],
    savanna: [false, true],
  });
});

test('mountains stand behind Almaty, a plain behind Amsterdam; the land does not change where it is laid, and is laid anew after a jump', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=12&ts=1&from=Almaty,KZ' });
  const top = () =>
    wp.eval(() => {
      let m = 0;
      const x = TRAIN.st.x;
      for (let i = -30; i <= 30; i++)
        for (let z = -9000; z >= -15000; z -= 250) m = Math.max(m, LAND.height(x + i * 100, z));
      return m;
    });
  expect(await top()).toBeGreaterThan(600);
  const r = await wp.eval(() => {
    const out = { mode: CAM.mode };
    JOURNEY.go(WORLD.byName('Bishkek', 'KG').id);
    const x = TRAIN.st.x + 3000,
      h = [];
    for (let k = 0; k < 6; k++) {
      h.push(LAND.height(x, -12000));
      __t.sim(20);
    }
    out.same = h.every(v => v === h[0]);
    // two neighbouring segments meet
    const slots = LAND.slots.filter(s => s.band.key === 'far' && s.seg !== null).sort((a, b) => a.seg - b.seg),
      [a, b] = slots,
      pa = a.ground.geometry.attributes.position,
      pb = b.ground.geometry.attributes.position;
    out.gap = 0;
    for (let j = 0; j < a.nz; j++)
      out.gap = Math.max(out.gap, Math.abs(pa.getY(j * a.nx + a.nx - 1) - pb.getY(j * b.nx)));
    // a long gap is made up: the train is far away, the land is that place's
    const n = CLIME.nodes.size;
    JOURNEY.go(WORLD.byName('Moscow', 'RU').id);
    JOURNEY.advance(3600 * 40);
    __t.sim(3);
    const p = JOURNEY.where(),
      q = CLIME.here;
    out.n = n;
    out.off = WORLD.gcKm(p.lat, p.lon, q.lat, q.lon ?? p.lon);
    __t.sim(4);
    out.stale = LAND.slots.filter(s => s.seg !== null && s.stale).length;
    out.nodes = CLIME.nodes.size;
    return out;
  });
  expect(r.mode).toBe('view');
  expect(r.same).toBe(true);
  expect(r.gap).toBeLessThan(0.01);
  expect(r.off).toBeLessThan(80);
  expect(r.stale).toBe(0);
  expect(r.nodes).toBeLessThan(80);
});

test('winter in Tver: snow on the land and on what stands, bare trees; nothing thrown away grows', async ({ wp }) => {
  await wp.boot({ query: 'hour=12&ts=1&from=Tver,RU&month=1' });
  const r = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Moscow', 'RU').id);
    __t.sim(200);
    __t.render();
    const g0 = renderer.info.memory.geometries;
    __t.sim(300);
    __t.render();
    const s = LAND.slots.find(q => q.band.key === 'mid' && q.seg !== null),
      c = s.ground.geometry.attributes.snow;
    let m = 0;
    for (let i = 0; i < c.count; i++) m += c.getX(i) / c.count;
    const p = LINE.places[0];
    return { snow: KIT.U.snow.value, season: p && p.o.season, lies: m, grew: renderer.info.memory.geometries - g0 };
  });
  expect(r.snow).toBeGreaterThan(0.8);
  expect(['winter', null, undefined]).toContain(r.season);
  expect(r.lies).toBeGreaterThan(0.4);
  expect(r.grew).toBeLessThan(120);
});

test('the scene is never laid anew before one’s eyes: at 20× with a heavy train, after 240× was tried', async ({
  wp,
}) => {
  for (const plan of [
    [[20, 420]],
    [
      [20, 60],
      [240, 120],
      [20, 480],
    ],
    [
      [60, 200],
      [1, 450],
    ],
  ]) {
    await wp.boot({ query: `hour=12&ts=${plan[0][0]}&from=Regensburg,DE&train=european:box:10` });
    const r = await wp.eval(
      ([plan]) => {
        JOURNEY.go(WORLD.byName('Cape Town', 'ZA').id);
        const out = { anew: 0, jump: 0, stood: 0 },
          was = LAND.renew;
        LAND.renew = () => (out.anew++, was());
        let stood = 0;
        for (const [ts, sec] of plan) {
          __t.props({ timescale: ts });
          for (let i = 0; i < sec * 10; i++) {
            const x = TRAIN.st.x;
            step(0.1);
            out.jump = Math.max(out.jump, Math.abs(TRAIN.st.x - x - TRAIN.st.v * 0.1));
            // (nor does it wait in a station for the journey to get there)
            stood = JOURNEY.st.phase === 'run' && TRAIN.st.v < 0.01 ? stood + 0.1 : 0;
            out.stood = Math.max(out.stood, stood);
          }
        }
        return out;
      },
      [plan]
    );
    expect(r.anew, JSON.stringify(plan)).toBe(0);
    expect(r.jump).toBeLessThan(0.5);
    expect(r.stood).toBeLessThan(60);
  }
});
