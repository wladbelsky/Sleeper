// What lives beside the line, what flies over it, the night sky and the wonders (js/herd.js, aloft.js, wonder.js)
const { test, expect } = require('./support/harness');

test('who lives wild where: by the land and the continent', async ({ wp }) => {
  await wp.boot({ query: 'hour=12' });
  const r = await wp.eval(() => {
    const at = (a, lat, lon) => HERD.wild({ a, lat, lon });
    const kinds = Object.keys(HERD.GAIT),
      all = [];
    for (const a in BIOME.ROWS)
      for (let lat = -50; lat <= 75; lat += 12) for (let lon = -170; lon < 180; lon += 20) all.push(...at(a, lat, lon));
    return {
      perth: at('mediterranean', -32, 116),
      kenya: at('savanna', -2, 38),
      lapland: at('taiga', 68, 27),
      texas: at('steppe', 33, -101),
      sahara: at('desert', 24, 5),
      nevada: at('desert', 38, -117),
      tver: at('mixed', 57, 36),
      // (a gallop is some two turns of the legs a second, not six; a walk goes by its steps)
      gaits: kinds.filter(k => {
        const G = HERD.GAIT[k],
          w = HERD.cadence(G, G.walk),
          g = HERD.cadence(G, G.run || G.walk);
        return !(w > 0.35 && w < 1.6 && g < 2.9 && g >= w);
      }),
      // (every one of them can be made, and has a gait)
      odd: [...new Set(all)].filter(k => !kinds.includes(k) || !INFRA.DEFS['animal-' + k]),
    };
  });
  expect(r).toEqual({
    gaits: [],
    perth: ['kangaroo'],
    kenya: ['elephant', 'deer'],
    lapland: ['reindeer'],
    texas: ['horse', 'deer'],
    sahara: ['camel'],
    nevada: [],
    tver: ['deer'],
    odd: [],
  });
});

test('a herd runs beside the train and is let go; deer start away from it; nothing is compiled or left behind', async ({
  wp,
}) => {
  test.setTimeout(300000);
  await wp.boot({ query: 'hour=17&ts=1&from=Oral,KZ&train=soviet:express:6' });
  const r = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Aktobe', 'KZ').id);
    TRAFFIC.st.wait = 1e9;
    __t.sim(170);
    __t.render();
    const p0 = renderer.info.memory.programs,
      out = {};
    for (const [kind, how] of [
      ['horse', 'run'],
      ['deer', 'start'],
      ['cow', 'walk'],
    ]) {
      HERD.ask(kind, how);
      let t = 0,
        lane = true,
        top = 0,
        seen = 0,
        legs = 0,
        head = [9, -9],
        z0 = 0,
        z1 = 0;
      while (!HERD.herd && t++ < 1500) __t.sim(0.2);
      const h = HERD.herd;
      z0 = Math.min(...h.beasts.map(b => b.z));
      for (t = 0; HERD.herd === h && t < 1500; t++) {
        __t.sim(0.1);
        const cx = CAM.view.position.x + ORIGIN.x;
        for (const b of h.beasts) {
          if (how !== 'start' && (b.z > -10 || b.z < -17)) lane = false;
          if (b.z > -9) lane = false;
          top = Math.max(top, b.v);
          if (Math.abs(b.x - cx) < 45) seen++;
          const B = b.u.mesh.userData.bones;
          legs = Math.max(legs, ...B.map(q => Math.abs(q.rz)));
          head = [Math.min(head[0], b.graze), Math.max(head[1], b.graze)];
          // (its feet on the ground, but for a leap)
          const up = b.u.mesh.position.y - LAND.height(b.x, b.z);
          if (up < -0.1 || up > 1.2) lane = false;
        }
        z1 = Math.min(z1, ...h.beasts.map(b => b.z));
        if (t % 40 === 0) __t.render();
      }
      out[kind] = {
        n: h.beasts.length,
        lane,
        top: Math.round(top),
        seen: seen > 30,
        legs: legs > 0.3,
        away: z0 - z1 > 15,
        head: head.map(v => Math.round(v)),
        left: h.units.some(u => u.mesh.parent),
        gone: HERD.herd !== h,
      };
    }
    return { out, compiled: renderer.info.memory.programs - p0 };
  });
  expect(r.out.horse).toMatchObject({ lane: true, seen: true, legs: true, left: false, gone: true });
  expect(r.out.horse.top).toBeGreaterThan(10);
  expect(r.out.deer).toMatchObject({ lane: true, seen: true, legs: true, away: true, left: false, gone: true });
  expect(r.out.cow).toMatchObject({ lane: true, seen: true, left: false, gone: true });
  expect(r.out.cow.top).toBeLessThan(2);
  // (deer graze till the train comes)
  expect(r.out.deer.head).toEqual([0, 1]);
  expect(r.compiled).toBe(0);
});

test('no herd is set down in a town, on a road or in a river', async ({ wp }) => {
  await wp.boot({ query: 'hour=12&ts=1&from=Tver,RU' });
  const r = await wp.eval(() => {
    const p = LINE.places[0],
      town = HERD.room(p.x - 20, p.x + 20);
    JOURNEY.go(WORLD.byName('Moscow', 'RU').id);
    // (on till a road over the line is laid)
    for (let n = 0; n < 90 && ![...COUNTRY.stretches.values()].some(q => q.cross && q.x0 > 3400); n++) __t.sim(10);
    const s = [...COUNTRY.stretches.values()].filter(q => q.cross && !q.river && !q.sea);
    return {
      town,
      roads: s.length,
      road: s.some(q => HERD.room(q.x0 + q.cross - 20, q.x0 + q.cross + 20)),
      some: [...COUNTRY.stretches.values()].some(q => HERD.room(q.x0 + 20, q.x0 + 90)),
    };
  });
  expect(r.roads).toBeGreaterThan(0);
  expect(r).toMatchObject({ town: false, road: false, some: true });
});

test('what flies: each in its hour and its weather, seen in the sky, and let go', async ({ wp }) => {
  test.setTimeout(300000);
  await wp.boot({ query: 'hour=8&ts=1&from=Lyon,FR&train=european:express:5' });
  const r = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Paris', 'FR').id);
    __t.sim(130);
    // (one may have been already: no pause for once)
    ALOFT.due.airliner = 0;
    const out = { day: ALOFT.chances() },
      p = new THREE.Vector3();
    for (const kind of ALOFT.KINDS) {
      ALOFT.ask(kind);
      let t = 0,
        inside = 0,
        under = 0;
      while (!ALOFT.list.length && t++ < 600) __t.sim(0.2);
      const all = [...ALOFT.list];
      for (t = 0; ALOFT.list.length && t < 900; t++) {
        __t.sim(0.25);
        CAM.view.updateMatrixWorld();
        for (const b of ALOFT.list) {
          p.copy(b.u.mesh.position).project(CAM.view);
          if (Math.abs(p.x) < 1 && Math.abs(p.y) < 1) inside++;
          if (b.u.mesh.position.y < LAND.height(b.x, b.z) + 3) under++;
        }
      }
      out[kind] = { inside: inside > 12, under, left: all.some(b => b.u.mesh.parent), empty: !ALOFT.list.length };
    }
    SKY.state.el = -30;
    ALOFT.due.airliner = 0;
    out.night = ALOFT.chances();
    return out;
  });
  for (const k of ['birds', 'airliner', 'helicopter', 'balloon'])
    expect([k, r[k]]).toEqual([k, { inside: true, under: 0, left: false, empty: true }]);
  expect(r.day.birds).toBeGreaterThan(0);
  expect(r.day.airliner).toBeGreaterThan(0);
  expect(r.night.birds).toBe(0);
  expect(r.night.balloon).toBe(0);
  expect(r.night.airliner).toBeGreaterThan(0);
});

test('the stars turn as the sky does: the pole stands as high as the place lies north; none by day or under cloud', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=0&month=1&weather=clear&ts=1&from=Tver,RU' });
  const r = await wp.eval(() => {
    const out = {},
      at = (lat, heading) => {
        WONDER.sky(Date.UTC(2026, 0, 15, 21), lat, 36, heading);
        WONDER.update(0.05, CAM.view);
        const v = new THREE.Vector3(0, 0, 1).transformDirection(WONDER.parts.stars.matrix);
        return [v.x, v.y, v.z].map(q => +q.toFixed(3));
      };
    __t.sim(4);
    out.clear = WONDER.clear;
    // (running north: the pole ahead; running east: on the left, where the camera looks)
    out.north = at(30, 0);
    out.east = at(0.001, 90);
    out.high = at(90, 90);
    SKY.state.el = 20;
    WONDER.update(0.05, CAM.view);
    out.day = WONDER.parts.stars.visible;
    SKY.state.el = -30;
    WEATHER.cur.cover = 1;
    WONDER.update(0.05, CAM.view);
    out.cloud = WONDER.parts.stars.visible;
    return out;
  });
  expect(r.clear).toBeGreaterThan(0.9);
  expect(r.north).toEqual([0.866, 0.5, 0]);
  expect(r.east[2]).toBeCloseTo(-1, 2);
  expect(r.high[1]).toBeCloseTo(1, 3);
  expect(r.day).toBe(false);
  expect(r.cloud).toBe(false);
});

test('the northern lights: most nights by the Arctic Ocean, hardly ever in Moscow, never at the equator', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=0&month=1&weather=clear' });
  const r = await wp.eval(() => {
    const share = (lat, lon, heading) => {
      let n = 0;
      for (let k = 0; k < 800; k++)
        if (WONDER.lights(Date.UTC(2026, 0, 1) + k * 3 * 3600e3, lat, lon, heading) > 0.25) n++;
      return n / 800;
    };
    return {
      murmansk: share(68.97, 33.08, 90),
      moscow: share(55.75, 37.6, 90),
      nairobi: share(-1.3, 36.8, 90),
      // (from a little south of them one sees them to the north: not when the camera looks south)
      edge: [share(66, 33, 90), share(66, 33, 270)],
      pole: WONDER.magnetic(80.7, -72.7),
    };
  });
  expect(r.murmansk).toBeGreaterThan(0.55);
  expect(r.moscow).toBeLessThan(0.08);
  expect(r.nairobi).toBe(0);
  expect(r.edge[0]).toBeGreaterThan(r.edge[1] + 0.2);
  expect(r.pole).toBeCloseTo(90, 3);
});

test('the wonders come, are seen, and leave nothing: a meteor, a launch', async ({ wp }) => {
  test.setTimeout(300000);
  await wp.boot({ query: 'hour=1&month=1&weather=clear&ts=1&from=Tver,RU&train=soviet:night:6' });
  const r = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Saint Petersburg', 'RU').id);
    TRAFFIC.st.wait = 1e9;
    __t.sim(240);
    __t.render();
    const W = WONDER.parts,
      p0 = renderer.info.memory.programs,
      out = { stars: W.stars.visible };
    WONDER.ask('meteor');
    __t.sim(0.3);
    __t.render();
    out.meteor = W.streak.visible;
    __t.sim(3);
    out.meteorGone = !W.streak.visible;
    WONDER.ask('rocket');
    __t.sim(12);
    const y = W.flame.position.y;
    __t.render();
    out.text = WONDER.text();
    __t.sim(4);
    out.climbs = W.flame.position.y - y > 200;
    __t.sim(170);
    out.rocketGone = !W.trail.visible && !W.flame.visible;
    out.compiled = renderer.info.memory.programs - p0;
    return out;
  });
  expect(r).toMatchObject({
    stars: true,
    meteor: true,
    meteorGone: true,
    text: 'A rocket launch from Baikonur',
    climbs: true,
    rocketGone: true,
    compiled: 0,
  });
});

test('a launch is seen near a launch site only', async ({ wp }) => {
  await wp.boot({ query: 'hour=12' });
  const r = await wp.eval(() => [
    WONDER.site(44.85, 65.5)[0],
    WONDER.site(28.54, -81.38)[0],
    WONDER.site(48.85, 2.35),
    WONDER.SITES.every(s => Math.abs(s[1]) < 90 && Math.abs(s[2]) < 180),
  ]);
  expect(r).toEqual(['Baikonur', 'Cape Canaveral', null, true]);
});

/* (the user, 2026-12-30: "the fourth airliner in five minutes") */
test('by a great city at night airliners are minutes apart', async ({ wp }) => {
  await wp.boot({ query: 'hour=23&ts=1&from=Johannesburg,ZA' });
  const n = await wp.eval(() => {
    // (an hour of them alone, the sky's clock run by itself)
    const before = ALOFT.count.airliner || 0;
    for (let i = 0; i < 14400; i++) ALOFT.update(0.25, CAM.view);
    return (ALOFT.count.airliner || 0) - before;
  });
  expect(n).toBeGreaterThan(3);
  expect(n).toBeLessThan(11);
});
