// What the scene makes of the music (js/audio.js), the sparks of pantographs (js/spark.js), fireworks (js/fireworks.js)
const { test, expect } = require('./support/harness');

test('Wallpaper Engine’s numbers: silence is nothing, a tune has beats, a quiet one as many as a loud one', async ({
  wp,
}) => {
  await wp.boot({ we: true });
  const r = await wp.eval(() => {
    // (30 words a second, a kick every 0.6 s, a hat between them; × the player's loudness)
    const play = (sec, k) => {
        const out = { beats: 0, strong: 0, ticks: 0, bass: 0, on: 0, gap: 99 };
        let at = -99;
        for (let i = 0; i < sec * 20; i++) {
          const f = (T % 0.6) / 0.6,
            h = ((T + 0.3) % 0.6) / 0.6;
          __audio(
            Array.from(
              { length: 128 },
              (_, j) =>
                k * ((j % 64 < 6 ? 0.9 * Math.exp(-f * 6) : 0) + (j % 64 > 32 ? 0.4 * Math.exp(-h * 14) : 0) + 0.05)
            )
          );
          step(0.05);
          if (AUDIO.beat) out.beats++;
          if (AUDIO.strong) {
            out.strong++;
            out.gap = Math.min(out.gap, T - at);
            at = T;
          }
          if (AUDIO.tick) out.ticks++;
          out.bass = Math.max(out.bass, AUDIO.bass);
          out.on = AUDIO.on;
        }
        return out;
      },
      hush = AUDIO.mix(0.5, 2, 1);
    __t.sim(5);
    const none = { on: AUDIO.on, beats: AUDIO.beats, hush };
    const loud = play(30, 1),
      quiet = (play(40, 0.08), play(30, 0.08)),
      two = AUDIO.mix(0.5, 2, 1);
    __t.sim(20);
    const after = { on: AUDIO.on, mix: AUDIO.mix(0.5, 2, 1) };
    __t.props({ reaction: false });
    const off = play(5, 1).on;
    return { none, loud, quiet, two, after, off };
  });
  expect(r.none).toEqual({ on: 0, beats: 0, hush: 1 });
  for (const k of ['loud', 'quiet']) {
    expect(r[k].beats, k).toBeGreaterThan(40);
    expect(r[k].beats, k).toBeLessThan(60);
    expect(r[k].strong, k).toBeGreaterThan(4);
    expect(r[k].gap, k).toBeGreaterThan(2);
    expect(r[k].ticks, k).toBeGreaterThan(30);
    expect(r[k].bass, k).toBeGreaterThan(0.8);
    expect(r[k].on, k).toBeGreaterThan(0.95);
  }
  expect(r.two).toBeGreaterThan(1.8);
  expect(r.after).toEqual({ on: 0, mix: 1 });
  expect(r.off).toBe(0);
});

test('the wind and the lightning go by the music, and by themselves without it; the windows heed no music', async ({
  wp,
}) => {
  test.setTimeout(240000);
  const run = async q => {
    await wp.boot({ query: 'hour=23&weather=storm' + q });
    return wp.eval(() => {
      const at = [],
        wind = [];
      let was = 0,
        beat = 0,
        on = 0;
      __t.sim(10);
      const turn = KIT.U.turn.value;
      for (let i = 0; i < 20 * 240; i++) {
        step(0.05);
        if (WEATHER.flash > was) {
          at.push(T);
          if (AUDIO.since() < 0.06) beat++;
        }
        was = WEATHER.flash;
        if (AUDIO.on > 0.9) on++;
        wind.push(WEATHER.wind / WEATHER.cur.wind);
      }
      return {
        flashes: at.length,
        gap: Math.min(...at.slice(1).map((t, i) => t - at[i])),
        beat,
        lo: Math.min(...wind),
        hi: Math.max(...wind),
        turn: (KIT.U.turn.value - turn + 1) % 1,
      };
    });
  };
  const still = await run(''),
    tune = await run('&music=demo');
  expect(still.flashes).toBeGreaterThan(8);
  expect(tune.flashes).toBeGreaterThan(7);
  for (const r of [still, tune]) {
    expect(r.gap).toBeGreaterThan(7.9);
    expect(r.turn).toBeGreaterThan(0.05);
  }
  expect(tune.turn).toBeCloseTo(still.turn, 6);
  expect([still.lo, still.hi]).toEqual([1, 1]);
  expect(tune.lo).toBeLessThan(0.97);
  expect(tune.hi).toBeGreaterThan(1.3);
  // (but those that fall into the tune's rests)
  expect(tune.beat).toBeGreaterThan(tune.flashes * 0.6);
});

test('a pantograph sparks at its wire as the train runs, not as it stands: about once a minute in frost, else less', async ({
  wp,
}) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'hour=23&ts=1&from=Tver,RU&train=soviet:express:8' });
  const r = await wp.eval(() => {
    const bad = [];
    let n = 0;
    SPARKS.reset();
    __t.sim(20);
    const stood = SPARKS.count.arcs,
      here = WEATHER.here;
    __t.render();
    const p0 = renderer.info.memory.programs;
    JOURNEY.go(WORLD.byName('Saint Petersburg', 'RU').id);
    for (let k = 0; k < 600 && TRAIN.st.v < 15; k++) __t.sim(1);
    // (the same line in a thaw and in a hard frost)
    WEATHER.here = () => 5;
    SPARKS.reset();
    const a0 = SPARKS.count.arcs;
    __t.sim(360);
    const ran = SPARKS.count.arcs - a0;
    WEATHER.here = () => -20;
    SPARKS.reset();
    const a1 = SPARKS.count.arcs;
    __t.sim(360);
    const frost = SPARKS.count.arcs - a1;
    // (in frost with a tune, a high note every 0.6 s: somewhat more, far from one a note)
    const a2 = SPARKS.count.arcs;
    for (let i = 0; i < 240 * 20; i++) {
      const h = (T % 0.6) / 0.6;
      AUDIO.feed(Array.from({ length: 128 }, (_, j) => (j % 64 > 32 ? 0.4 * Math.exp(-h * 14) : 0) + 0.05));
      step(0.05);
    }
    const tune = SPARKS.count.arcs - a2;
    WEATHER.here = here;
    __t.render();
    // (where they are born: at the wire over the head of one of its pantographs)
    const A = SPARKS.mesh.geometry.attributes.spA;
    for (let i = 0; i < 400; i++) {
      const y = A.getY(i);
      if (y && Math.abs(y - LAND.RAIL_Y - 5.85) > 0.3) bad.push(y);
      if (y) n++;
    }
    return {
      stood,
      ran,
      frost,
      tune,
      n,
      bad: bad.slice(0, 5),
      prog: renderer.info.memory.programs - p0,
    };
  });
  expect(r.stood).toBe(0);
  // (in six minutes; the tune: in four)
  expect(r.ran).toBeGreaterThan(0);
  expect(r.ran).toBeLessThan(5);
  expect(r.frost).toBeGreaterThan(3);
  expect(r.frost).toBeLessThan(10);
  expect(r.tune).toBeGreaterThan(3);
  expect(r.tune).toBeLessThan(14);
  expect(r.n).toBeGreaterThan(3);
  expect(r.bad).toEqual([]);
  expect(r.prog).toBe(0);
});

test('fireworks: on New Year everywhere, on a country’s own day in it, by night; every country has one', async ({
  wp,
}) => {
  await wp.boot();
  const r = await wp.eval(() => {
    const at = (y, m, d, h) => Date.UTC(y, m - 1, d) + h * 3600e3,
      k = (iso, ...t) => FIREWORKS.kept(at(...t), iso),
      none = [...new Set(WORLD.cities.map(c => WORLD.countries[c.country].iso))].filter(i => !FIREWORKS.DAY[i]),
      wrong = Object.entries(FIREWORKS.DAY).filter(([, d]) => {
        const e = new Date(Date.UTC(2028, Math.floor(d / 100) - 1, d % 100));
        return e.getUTCMonth() + 1 !== Math.floor(d / 100) || e.getUTCDate() !== d % 100;
      });
    __t.sim(30);
    return {
      none,
      wrong,
      eve: k('KZ', 2026, 12, 31, 22),
      night: k('JP', 2027, 1, 1, 2),
      dawn: k('JP', 2027, 1, 1, 6),
      first: k('FR', 2027, 1, 1, 21),
      kz: k('KZ', 2026, 10, 25, 21),
      ru: k('RU', 2026, 10, 25, 21),
      after: k('KZ', 2026, 10, 26, 1),
      next: k('KZ', 2026, 10, 26, 21),
      quiet: FIREWORKS.count.shells,
    };
  });
  expect(r).toEqual({
    none: [],
    wrong: [],
    eve: 'newyear',
    night: 'newyear',
    dawn: '',
    first: 'newyear',
    kz: 'national',
    ru: '',
    after: 'national',
    next: '',
    quiet: 0,
  });
});

test('a show over a town: shells rise and burst in the sky of the frame, then all is dark; nothing is compiled for it', async ({
  wp,
}) => {
  test.setTimeout(240000);
  await wp.boot({ query: 'hour=23&feast=national&from=Almaty,KZ' });
  const r = await wp.eval(() => {
    const p0 = (__t.render(), renderer.info.memory.programs);
    let glow = 0;
    for (let k = 0; k < 60; k++) {
      __t.sim(1);
      glow = Math.max(glow, FIREWORKS.glow);
      if (k % 10 === 0) __t.render();
    }
    const c = { ...FIREWORKS.count },
      on = FIREWORKS.on,
      feast = FIREWORKS.feast,
      live = SPARKS.live,
      prog = renderer.info.memory.programs - p0,
      // (their stars: on the scene's far side, over the ground)
      A = SPARKS.mesh.geometry.attributes.spA,
      z = [],
      nan = [];
    for (let i = 0; i < live; i++) {
      z.push(A.getZ(i));
      if (![A.getX(i), A.getY(i), A.getZ(i), A.getW(i)].every(Number.isFinite)) nan.push(i);
    }
    // out of the town: no more of them
    JOURNEY.go(WORLD.byName('Shymkent', 'KZ').id);
    for (let k = 0; k < 900 && FIREWORKS.on; k++) __t.sim(1);
    __t.sim(8);
    return { c, on, feast, live, prog, far: Math.max(...z), nan, glow, end: FIREWORKS.on, dark: SPARKS.live };
  });
  expect(r.on).toBe(true);
  expect(r.feast).toBe('national');
  expect(r.c.shows).toBe(1);
  expect(r.c.bursts).toBeGreaterThan(15);
  expect(r.live).toBeGreaterThan(300);
  expect(r.nan).toEqual([]);
  expect(r.far).toBeLessThan(-900);
  expect(r.glow).toBeGreaterThan(0.3);
  expect(r.prog).toBe(0);
  expect(r.end).toBe(false);
  expect(r.dark).toBeLessThan(200);
});
