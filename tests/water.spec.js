// The water (stage 5, part 2): the rivers a line crosses, their bridges, the shores beside it
const { test, expect } = require('./support/harness');
const WATER_LEVEL = -9;

test('a route knows its rivers, both ways; the data are whole', async ({ wp }) => {
  await wp.boot({ query: 'hour=12' });
  const r = await wp.eval(() => {
    const id = (n, c) => WORLD.byName(n, c).id,
      there = WORLD.route(id('Balakovo', 'RU'), id('Syzran', 'RU')),
      back = WORLD.route(id('Syzran', 'RU'), id('Balakovo', 'RU')),
      name = q => DATA_WATER.names[q.river],
      bad = [];
    for (const e of WORLD.edges) {
      const w = DATA_WATER.w[e.id],
        rv = DATA_WATER.r[e.id] || [];
      if (w.length !== DATA_LAND.e[e.id].length / 4 || /[^.1-9a-i]/.test(w)) bad.push(['shore', e.id]);
      for (let i = 0; i < rv.length; i += 2)
        if (!(rv[i] >= 0 && rv[i] <= e.km + 0.1) || !DATA_WATER.names[rv[i + 1]] || !(DATA_WATER.width[rv[i + 1]] > 20))
          bad.push(['river', e.id, rv[i]]);
    }
    const at = (a, c, b, d, k) => BIOME.at(WORLD.route(id(a, c), id(b, d)), k);
    return {
      bad,
      there: there.rivers.map(name),
      sum: there.rivers[0].km + back.rivers[back.rivers.length - 1].km - there.length,
      coast: at('Nice', 'FR', 'Toulon', 'FR', 60).wet,
      steppe: at('Astana', 'KZ', 'Karagandy', 'KZ', 80).wet,
    };
  });
  expect(r.bad).toEqual([]);
  expect(r.there).toContain('Volga');
  expect(Math.abs(r.sum)).toBeLessThan(0.5);
  expect(r.coast).toBeGreaterThan(0.2);
  expect(r.steppe).toBe(0);
});

test('the Volga is crossed on a bridge: water under it, land at its ends, nothing standing in the river', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=12&from=Balakovo,RU&ts=1' });
  const r = await wp.eval(() => {
    const out = {};
    __t.sim(1);
    __t.render();
    const p0 = renderer.info.memory.programs;
    JOURNEY.go(WORLD.byName('Syzran', 'RU').id);
    __t.sim(5);
    const q = JOURNEY.route.rivers.find(q => DATA_WATER.names[q.river] === 'Volga');
    JOURNEY.advance(((q.km - 9 - JOURNEY.st.km) / JOURNEY.speed()) * 3600);
    let v = null;
    for (let k = 0; k < 900 && !WATER.crossing(); k++) {
      __t.sim(1);
      if (!v && (v = WATER.rivers.find(w => w.name === 'Volga'))) out.ahead = v.x - TRAIN.st.x;
    }
    HUD.update(true);
    out.hud = document.getElementById('phase').textContent;
    out.at = v && TRAIN.st.x - v.x0;
    out.built = v.built === v.n + 2;
    out.bed = LAND.height(v.x, 0);
    out.mid = LAND.height(v.x, -100);
    out.ends = [LAND.height(v.x0, 0), LAND.height(v.x1, 0)];
    // the row stands without a gap, abutment to abutment
    const b = v.units.map(u => [u.mesh.position.x - u.len / 2, u.mesh.position.x + u.len / 2]);
    out.gaps = b
      .slice(1)
      .map((p, i) => Math.abs(p[0] - b[i][1]))
      .filter(g => g > 0.01).length;
    out.wide = b[b.length - 1][1] - b[0][0] - (v.x1 - v.x0);
    // no field, tree or road in it; no road along the line over it
    out.wet = 0;
    const reeds = ['a', 'b'].map(v => INFRA.template('dress-reeds', v));
    const m = new THREE.Matrix4();
    for (const s of COUNTRY.stretches.values()) {
      if (s.x0 < v.x1 && s.x0 + COUNTRY.LEN > v.x0 && COUNTRY.roadAt(s.k)) out.wet++;
      if (!s.made) continue;
      for (const q of s.made.meshes)
        // (reeds grow in it)
        if (q.isInstancedMesh && !reeds.includes(q.userData.tpl))
          for (let i = 0; i < q.count; i++) {
            q.getMatrixAt(i, m);
            if (LAND.height(s.x0 + m.elements[12], m.elements[14]) < -4) out.wet++;
          }
    }
    __t.render();
    out.compiled = renderer.info.memory.programs - p0;
    // behind the train it is let go
    __t.sim(200);
    out.left = WATER.rivers.includes(v);
    return out;
  });
  expect(r.hud).toContain('Crossing the Volga');
  expect(r.ahead).toBeGreaterThan(1500);
  expect(r.at).toBeLessThan(80);
  expect(r.built).toBe(true);
  expect(r.bed).toBeLessThan(-9);
  expect(r.mid).toBeLessThan(-9);
  expect(r.ends.every(h => h === 0)).toBe(true);
  expect(r.gaps).toBe(0);
  expect(Math.abs(r.wide)).toBeLessThan(0.01);
  expect(r.wet).toBe(0);
  expect(r.left).toBe(false);
  expect(r.compiled).toBe(0); // the warm-up had it all
});

test('towns and rivers keep clear of each other at any speed; nothing is left behind', async ({ wp }) => {
  await wp.boot({ query: 'hour=12&from=Volgograd,RU&ts=60' });
  const r = await wp.eval(() => {
    const bad = [];
    let seen = 0;
    JOURNEY.go(WORLD.byName('Kazan', 'RU').id);
    const known = new Set();
    for (let k = 0; k < 900; k++) {
      __t.sim(1);
      for (const w of WATER.rivers) {
        if (!known.has(w)) (known.add(w), seen++);
        for (const p of LINE.places)
          if (w.x1 > p.x - p.half && w.x0 < p.x + p.half) bad.push([p.city, Math.round(w.x - p.x), p.half]);
        for (const q of WATER.rivers) if (q !== w && q.x0 < w.x1 && q.x1 > w.x0) bad.push(['two', w.name, q.name]);
      }
    }
    return { bad: bad.slice(0, 5), seen, rivers: WATER.rivers.length, boats: WATER.boats.length };
  });
  expect(r.bad).toEqual([]);
  expect(r.seen).toBeGreaterThan(1);
  expect(r.rivers).toBeLessThan(12);
  expect(r.boats).toBeLessThan(20);
});

test('by the sea there is water to the horizon', async ({ wp }) => {
  await wp.boot({ query: 'hour=12&from=Nice,FR&ts=1' });
  const r = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Toulon', 'FR').id);
    // (to where most of the country is water)
    let best = 20;
    const r = JOURNEY.route;
    for (let k = 20; k < r.length - 20; k += 4) if (BIOME.at(r, k).wet > BIOME.at(r, best).wet) best = k;
    JOURNEY.advance(((best - 2) / JOURNEY.speed()) * 3600);
    __t.sim(80);
    const cx = CAM.view.position.x + ORIGIN.x,
      far = [];
    for (let i = -6; i <= 6; i++) far.push(LAND.height(cx + i * 400, -14000));
    __t.render();
    return {
      wet: CLIME.at(cx).wet,
      far: Math.max(...far),
      shore: Math.min(...[-3, -2, -1, 0, 1, 2, 3].map(i => WATER.shoreAt(cx + i * 600, CLIME.at(cx + i * 600)))),
    };
  });
  expect(r.wet).toBeGreaterThan(0.2);
  expect(r.far).toBeLessThan(WATER_LEVEL);
  expect(r.shore).toBeLessThan(1500);
});

test('Baikal is ice in February and open in July; the Riviera never freezes', async ({ wp }) => {
  await wp.boot({ query: 'hour=12' });
  const r = await wp.eval(() => {
    const id = (n, c) => WORLD.byName(n, c).id,
      frost = (a, c, b, d, km, day) =>
        BIOME.season(
          BIOME.at(WORLD.route(id(a, c), id(b, d)), km).k,
          BIOME.at(WORLD.route(id(a, c), id(b, d)), km).lat,
          day
        ).frost;
    return {
      baikal: [45, 200].map(d => frost('Irkutsk', 'RU', 'Ulan-Ude', 'RU', 120, d)),
      riviera: frost('Nice', 'FR', 'Toulon', 'FR', 60, 45),
    };
  });
  expect(r.baikal[0]).toBeGreaterThan(0.9);
  expect(r.baikal[1]).toBe(0);
  expect(r.riviera).toBe(0);
});
