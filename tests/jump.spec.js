// The train is at once somewhere else, or on another way — a gap made up, another destination, the other half of the
// world —: nothing of what was round it goes over into what is, and it stands where it is said to stand
const { test, expect } = require('./support/harness');

/* does the train stand at its mark, its doors open */
const STANDS = () => ({
  phase: JOURNEY.st.phase,
  at: LINE.standing(),
  off: LINE.stopX() === null ? null : Math.round(LINE.stopX() - TRAIN.st.x),
  doors: TRAIN.st.doors,
});

test('a gap made up that ends in a city, under way at full speed: the train stands at the mark, its doors open', async ({
  wp,
}) => {
  for (const ts of [1, 20]) {
    await wp.boot({ query: 'from=Moscow,RU&ts=' + ts });
    await wp.eval(() => {
      STORE.set('journey.E', null);
      JOURNEY.go(WORLD.byName('Ryazan', 'RU').id);
      __t.sim(150);
    });
    expect(await wp.eval(() => TRAIN.st.v)).toBeGreaterThan(10);
    await wp.eval(() => (skip(8 * 3600), __t.sim(20)));
    expect(await wp.eval(STANDS)).toEqual({ phase: 'arrived', at: true, off: 0, doors: 1 });
    // (a gap while it stands there lays nothing anew)
    expect(
      await wp.eval(() => {
        const p = LINE.places.find(p => p.city === JOURNEY.st.to);
        skip(3600);
        return LINE.places.includes(p);
      })
    ).toBe(true);
    await wp.eval(() => (localStorage.clear(), (STORE.shut = true)));
  }
});

test('another destination chosen at a stop: what was laid for the last way goes, its sea as well', async ({ wp }) => {
  test.setTimeout(400000);
  await wp.boot({ query: 'from=Tarragona,ES&ts=5' });
  const o = await wp.eval(() => {
    const id = (n, c) => WORLD.byName(n, c).id,
      out = {};
    JOURNEY.go(id('Palma', 'ES'));
    for (let i = 0; i < 4000 && !(JOURNEY.stands() === id('Barcelona', 'ES') && LINE.standing()); i++) {
      if (!JOURNEY.calls(id('Barcelona', 'ES'))) JOURNEY.halt(id('Barcelona', 'ES'));
      __t.sim(1);
    }
    out.stood = JOURNEY.stands() === id('Barcelona', 'ES') && LINE.standing();
    out.sea = STRAIT.list.length;
    JOURNEY.go(id('Madrid', 'ES'));
    const r = JOURNEY.route;
    __t.sim(1);
    out.left = [STRAIT.list.length, LINE.places.filter(p => p.of !== r && p.x > TRAIN.st.x + 5).length];
    out.wet = 0;
    const x0 = TRAIN.st.x;
    for (let i = 0; i < 400; i++) {
      __t.sim(1);
      if (STRAIT.sea(TRAIN.st.x - 50, TRAIN.st.x)) out.wet++;
    }
    out.far = TRAIN.st.x - x0;
    return out;
  });
  expect(o.stood).toBe(true);
  expect(o.sea).toBe(1);
  expect(o.left).toEqual([0, 0]);
  expect(o.wet).toBe(0);
  expect(o.far).toBeGreaterThan(500);
});

test('two straits close together: a ship for each of them', async ({ wp }) => {
  test.setTimeout(500000);
  await wp.boot({ query: 'from=Zamboanga,PH&ts=60' });
  const o = await wp.eval(() => {
    const list = WORLD.cities.filter(c => c.cc === 'MY' && /Lahad/.test(c.name));
    JOURNEY.go(list[0].id);
    const out = { seas: JOURNEY.route.seas.map(s => s.kind), afloat: 0, dry: 0, rode: new Set(), two: 0 };
    for (let i = 0; i < 9000 && JOURNEY.st.phase !== 'arrived'; i++) {
      __t.sim(0.5);
      out.two = Math.max(out.two, STRAIT.moored.length);
      if (STRAIT.aboard()) out.rode.add(STRAIT.ship.sea.edge + '|' + STRAIT.ship.sea.km0);
      // (its nose over the water: on a ship, or not at all)
      const x = TRAIN.st.x;
      if (!STRAIT.ferry(x - 2)) continue;
      const on = [STRAIT.ship, ...STRAIT.moored].some(s => s && x > s.x - 62 && x < s.x + s.len + 62);
      if (on) out.afloat++;
      else out.dry++;
    }
    out.rode = out.rode.size;
    out.phase = JOURNEY.st.phase;
    __t.sim(400);
    return out;
  });
  expect(o.seas.filter(k => k === 'ferry').length).toBeGreaterThan(1);
  expect(o.rode).toBe(o.seas.filter(k => k === 'ferry').length);
  expect(o.afloat).toBeGreaterThan(50);
  expect(o.dry).toBe(0);
  expect(o.phase).toBe('arrived');
});

test('the other half of the world: its own sun, snow and train from the first frame on, the train at its mark', async ({
  wp,
}) => {
  await wp.boot({ query: 'from=default&month=1&ts=1' });
  const o = await wp.eval(() => {
    const out = {};
    JOURNEY.go(WORLD.byName('Kazan', 'RU').id);
    __t.sim(200);
    out.snow = [KIT.U.snow.value];
    // (the other journey stands in a warm city)
    const c = WORLD.byName('Manaus', 'BR').id;
    const j = { v: 1, stamp: WORLD.STAMP, from: c, to: c, km: 0, stops: [], visited: [c], phase: 'arrived' };
    STORE.set('journey.W', { ...j, savedAt: Date.now() });
    setHemi('W');
    __t.sim(0.1);
    out.snow.push(KIT.U.snow.value);
    out.stood = LINE.standing();
    const el = [SKY.state.el];
    for (let i = 0; i < 90; i++) {
      __t.sim(1);
      el.push(SKY.state.el);
    }
    out.sun = Math.max(...el) - Math.min(...el);
    out.theme = [CFG.train.theme, RAILS.at(JOURNEY.route, 0).theme];
    return out;
  });
  expect(o.snow[0]).toBeGreaterThan(0.5);
  expect(o.snow[1]).toBe(0);
  expect(o.stood).toBe(true);
  expect(o.sun).toBeLessThan(1);
  expect(o.theme[0]).toBe(o.theme[1]);
});

test('the country’s own train: in the log’s first record, and for a trip that began while nobody looked', async ({
  wp,
}) => {
  await wp.boot({ query: 'from=Tokyo,JP&ts=20' });
  const o = await wp.eval(() => {
    const out = { first: LOG.cities.get(WORLD.byName('Tokyo', 'JP').id).tr.split(',') };
    out.there = TRAIN.list().map(v => v.name);
    // trips one after another while it is hidden: a train begins each of them as the country has it
    CFG.autoNext = true;
    out.bad = [];
    for (let k = 0; k < 6; k++) {
      let begun = null;
      for (let i = 0; i < 40 && (!begun || JOURNEY.route === begun); i++) {
        begun ??= JOURNEY.route;
        skip(3600);
      }
      // (past the stop the trip begins with)
      for (let i = 0; i < 30 && JOURNEY.st.km < 1; i++) skip(120);
      const want = RAILS.at(JOURNEY.route, 0).theme,
        cars = TRAIN.vehicles().filter(v => !v.eng);
      if (CFG.train.theme !== want || cars.some(v => CONSIST.themeBy(v.name) !== want))
        out.bad.push([want, CFG.train.theme, cars.map(v => v.name).join()]);
    }
    return out;
  });
  expect(o.first.every(n => o.there.includes(n))).toBe(true);
  expect(o.first[0]).toMatch(/^asia-/);
  expect(o.bad).toEqual([]);
});

test('a city on the way ahead asked for: the trip ends there — or, too near to brake, the train comes back to it', async ({
  wp,
}) => {
  test.setTimeout(400000);
  await wp.boot({ query: 'from=Moscow,RU&ts=20' });
  const o = await wp.eval(() => {
    const out = {},
      ahead = () => JOURNEY.route.events.filter(e => e.kind === 'city' && e.km > JOURNEY.st.km + 1e-6);
    JOURNEY.go(WORLD.byName('Yekaterinburg', 'RU').id);
    __t.sim(130);
    const near = ahead().find(e => LINE.canHalt(e)),
      km = near.km - JOURNEY.st.km,
      p = JOURNEY.plan(near.city);
    out.plan = [Math.abs(p.km - km) < 0.01, p.hours > 0, p.route.to === near.city];
    out.go = JOURNEY.go(near.city);
    out.end = Math.abs(JOURNEY.end - JOURNEY.st.km - km) < 0.01;
    for (let i = 0; i < 3000 && JOURNEY.st.phase !== 'arrived'; i++) __t.sim(1);
    __t.sim(60);
    out.there = [JOURNEY.stands() === near.city, LINE.standing(), TRAIN.st.doors];
    // and one it can no longer stop at
    JOURNEY.go(WORLD.byName('Yekaterinburg', 'RU').id);
    let late = null;
    for (let i = 0; i < 8000 && !late; i++) {
      __t.sim(0.5);
      const e = ahead()[0];
      if (JOURNEY.st.phase === 'run' && e && !JOURNEY.calls(e.city) && !LINE.canHalt(e) && TRAIN.st.v > 5) late = e;
    }
    out.late = !!late;
    const q = JOURNEY.plan(late.city),
      went = JOURNEY.go(late.city);
    out.same = went === !q.late;
    if (went) {
      for (let i = 0; i < 6000 && JOURNEY.st.phase !== 'arrived'; i++) __t.sim(1);
      __t.sim(60);
      out.back = [JOURNEY.stands() === late.city, LINE.standing(), TRAIN.st.doors];
    }
    return out;
  });
  expect(o.plan).toEqual([true, true, true]);
  expect(o.go).toBe(true);
  expect(o.end).toBe(true);
  expect(o.there).toEqual([true, true, 1]);
  expect(o.late).toBe(true);
  expect(o.same).toBe(true);
  if (o.back) expect(o.back).toEqual([true, true, 1]);
});

test('the time scale turned down: a town that is laid is passed once', async ({ wp }) => {
  test.setTimeout(400000);
  for (const ts of [1, 5]) {
    await wp.boot({ query: 'from=Moscow,RU&ts=60' });
    const twice = await wp.eval(ts => {
      JOURNEY.go(WORLD.byName('Yekaterinburg', 'RU').id);
      const at = new Map(),
        bad = [];
      let n = 0;
      // (as soon as one is laid some way ahead that is run through)
      for (let i = 0; i < 4000 && !n; i++) {
        __t.sim(0.5);
        if (LINE.places.some(p => p.city >= 0 && !p.stops && p.x - TRAIN.st.x > 900 && p.x - TRAIN.st.x < 2600)) n = 1;
      }
      CFG.timeScale = ts;
      for (let i = 0; i < 500; i++) {
        __t.sim(1);
        for (const p of LINE.places) {
          if (p.of !== JOURNEY.route) continue;
          const k = p.id + '@' + p.km.toFixed(2);
          if (at.has(k) && Math.abs(at.get(k) - p.x) > 1) bad.push(k);
          at.set(k, p.x);
        }
      }
      return { n, laid: at.size, bad: [...new Set(bad)] };
    }, ts);
    expect(twice.n).toBe(1);
    expect(twice.laid).toBeGreaterThan(0);
    expect(twice.bad).toEqual([]);
    await wp.eval(() => (localStorage.clear(), (STORE.shut = true)));
  }
});

test('a great city’s yard is there before it comes into the picture', async ({ wp }) => {
  test.setTimeout(400000);
  await wp.boot({ query: 'from=Ghent,BE&ts=5' });
  const r = await wp.eval(() => {
    const id = WORLD.byName('Brussels', 'BE').id;
    JOURNEY.go(id);
    const half = () => Math.tan((CAM.view.fov * Math.PI) / 360) * CAM.view.aspect * (CAM.view.position.z + 60);
    for (let i = 0; i < 6000; i++) {
      __t.sim(0.5);
      const p = LINE.places.find(q => q.city === id);
      if (p && p.units) {
        const x0 = Math.min(...p.lay.rows.map(q => q.x0));
        return [Math.round(x0), p.x + x0 - (CAM.view.position.x + ORIGIN.x) - half() > 300];
      }
    }
    return null;
  });
  expect(r[0]).toBeLessThan(-1200);
  expect(r[1]).toBe(true);
});

test('the world baked anew: a journey finds its cities by their names, its place on a way that has changed; one that names none goes on from the log’s last city', async ({
  wp,
}) => {
  await wp.boot({ query: 'from=Moscow,RU&ts=20' });
  const r = await wp.eval(() => {
    const id = (n, c) => WORLD.byName(n, c).id,
      out = {};
    JOURNEY.go(id('Yekaterinburg', 'RU'));
    for (let i = 0; i < 4000 && WORLD.lastCity(JOURNEY.route, JOURNEY.st.km) === id('Moscow', 'RU'); i++) __t.sim(1);
    __t.sim(20);
    JOURNEY.save();
    const s = STORE.get('journey.E'),
      last = WORLD.lastCity(JOURNEY.route, JOURNEY.st.km),
      // (as another bake would have numbered them)
      old = { ...s, stamp: 'another', from: 1, to: 2, stops: [3], visited: [4] };
    out.same = JOURNEY.renumber(s) === s;
    STORE.set('journey.E', old);
    JOURNEY.load(id('Omsk', 'RU'));
    out.back = [JOURNEY.st.to === id('Yekaterinburg', 'RU'), Math.abs(JOURNEY.st.km - s.km) < 0.1];
    out.visited = JOURNEY.st.visited.join() === s.visited.join();
    // … and the way is another: on from the city it had come by last
    STORE.set('journey.E', { ...old, len: s.len + 300 });
    JOURNEY.load(id('Omsk', 'RU'));
    const ev = JOURNEY.route.events.find(e => e.kind === 'city' && e.city === last);
    out.on = [JOURNEY.st.to === id('Yekaterinburg', 'RU'), JOURNEY.st.km >= ev.km, JOURNEY.st.km < s.km];
    // from before it had names: nobody can tell where it was
    STORE.set('journey.E', { ...old, as: undefined });
    JOURNEY.load(id('Omsk', 'RU'));
    out.log = [JOURNEY.stands(), JOURNEY.st.phase];
    out.moscow = id('Moscow', 'RU');
    return out;
  });
  expect(r.same).toBe(true);
  expect(r.back).toEqual([true, true]);
  expect(r.visited).toBe(true);
  expect(r.on).toEqual([true, true, true]);
  expect(r.log[1]).toBe('arrived');
});

test('the time scale turned down aboard a ferry: the ship does not lie at the far quay till the clock has crossed the sea', async ({
  wp,
}) => {
  test.setTimeout(400000);
  await wp.boot({ query: 'from=Barcelona,ES&ts=60' });
  const r = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Palma', 'ES').id);
    // (till the far shore is laid)
    for (let i = 0; i < 8000 && !(STRAIT.aboard() && STRAIT.list[0].b); i++) __t.sim(0.25);
    const out = { sea: STRAIT.aboard() && !!STRAIT.list[0].b, still: 0, end: '' };
    CFG.timeScale = 5;
    let still = 0;
    for (let i = 0; i < 6000 && JOURNEY.st.phase !== 'arrived'; i++) {
      __t.sim(0.5);
      still = STRAIT.aboard() && JOURNEY.st.phase === 'run' && STRAIT.ship.v < 0.01 ? still + 0.5 : 0;
      out.still = Math.max(out.still, still);
    }
    out.end = JOURNEY.st.phase;
    return out;
  });
  expect(r.sea).toBe(true);
  expect(r.still).toBeLessThan(90);
  expect(r.end).toBe('arrived');
});
