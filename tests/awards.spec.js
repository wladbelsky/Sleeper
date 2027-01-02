// Awards (js/awards.js), what they give the train (js/flair.js), the save code (js/save.js)
const { test, expect } = require('./support/harness');

test('the list: ids are one of a kind, every paint and every ornament is opened by one award, none is there at first', async ({
  wp,
}) => {
  await wp.boot();
  const r = await wp.eval(() => {
    const L = AWARDS.LIST,
      gifts = L.flatMap(a => [a.paint, a.extra, a.car].filter(Boolean));
    __t.sim(3);
    return {
      ids: L.map(a => a.id),
      twice: L.length - new Set(L.map(a => a.id)).size,
      gifts: gifts.slice().sort(),
      // (but for a paint marked `soon`)
      all: [...AWARDS.told(), ...Object.keys(AWARDS.EXTRAS), ...Object.keys(AWARDS.CARS)].sort(),
      bad: L.filter(a => !(a.of > 0) || !AWARDS.gift(a) || typeof a.get(LOG.S) !== 'number').map(a => a.id),
      got: L.filter(a => AWARDS.has(a.id)).map(a => a.id),
      open: [AWARDS.paints(), AWARDS.extras(), AWARDS.cars()],
      feasts: [
        [12, 24],
        [12, 25],
        [1, 7],
        [1, 8],
        [10, 31],
        [2, 14],
        [2, 17],
        [7, 1],
      ].map(d => AWARDS.feast(...d)),
    };
  });
  expect(r.twice).toBe(0);
  expect(r.gifts).toEqual(r.all);
  expect(r.bad).toEqual([]);
  expect(r.got).toEqual([]);
  expect(r.open).toEqual([[], [], []]);
  expect(r.feasts).toEqual(['', 'newyear', 'newyear', '', 'halloween', 'valentine', '', '']);
  // (an id is in people's logs: these are for ever)
  expect(r.ids).toEqual(expect.arrayContaining(['trip1', 'road40', 'whole1', 'equator1', 'newyear1']));
});

test('kilometres are those really run: the same at 1× and at 60×; made up while closed as far as it would have run', async ({
  wp,
}) => {
  await wp.boot({ query: 'ts=60&from=Vienna,AT' });
  const r = await wp.eval(() => {
    const out = {};
    JOURNEY.go(WORLD.byName('Moscow', 'RU').id);
    __t.sim(90);
    let x = TRAIN.st.x,
      a = LOG.S.road,
      km = JOURNEY.st.km;
    __t.sim(60);
    out.fast = [LOG.S.road - a, (TRAIN.st.x - x) / 1000, JOURNEY.st.km - km];
    a = LOG.S.road;
    km = JOURNEY.st.km;
    JOURNEY.advance(600);
    out.away = [LOG.S.road - a, LINE.metres(JOURNEY.st.km - km) / 1000];
    return out;
  });
  expect(Math.abs(r.fast[0] - r.fast[1])).toBeLessThan(0.05);
  expect(r.fast[2]).toBeGreaterThan(r.fast[0] * 10);
  expect(Math.abs(r.away[0] - r.away[1])).toBeLessThan(0.05);
  expect(r.away[0]).toBeLessThan(21);
});

test('an award is given once, tells of itself, and opens what it says; it stays after a restart', async ({ wp }) => {
  await wp.boot({ query: 'from=Vienna,AT' });
  const page = wp.page;
  const r = await wp.eval(() => {
    const out = {};
    FLAIR.colour('meridian');
    out.unearned = FLAIR.paint();
    LOG.S.road = 40001;
    LOG.S.trips = 1;
    LOG.S.equator = 1;
    __t.sim(1);
    out.got = AWARDS.LIST.filter(a => AWARDS.has(a.id)).map(a => a.id);
    out.again = AWARDS.check(1).length;
    __t.sim(1);
    out.pin = document.getElementById('medal').classList.contains('on');
    JOURNEY.save();
    return out;
  });
  expect(r.unearned).toBe('');
  expect(r.got).toEqual(['trip1', 'road1', 'road10', 'road40', 'equator1']);
  expect(r.again).toBe(0);
  expect(r.pin).toBe(true);
  await page.waitForTimeout(1000);
  await page.click('#medal');
  expect(await wp.eval(() => BOOK.state().tab)).toBe('awards');
  expect(await page.locator('#book .m.won').count()).toBe(4);
  await page.click('#book button[data-act="close"]');
  // chosen in the depot
  await page.click('#trainbtn');
  await page.click('#depot button[data-arg="paints"]');
  await page.click('#depot .paints button[data-arg="tropics"]');
  await page.click('#depot button[data-arg="wear"]');
  await page.click('#depot button[data-arg="plate"]');
  await page.click('#depot button[data-act="win"][data-arg="name"]');
  await page.click('#depot button[data-arg="Early Bird"]');
  const w = () =>
    wp.eval(() => ({
      paint: FLAIR.paint(),
      worn: FLAIR.worn().length,
      name: FLAIR.said().includes(FLAIR.name()) && FLAIR.name(),
      road: LOG.S.road > 40000,
      body: TRAIN.vehicles().every(v => STOCK.DEFS[v.name] && FLAIR.livery(v.name).body === AWARDS.PAINTS.tropics.body),
    }));
  // (the plate, and a picture a vehicle)
  const n = 1 + (await wp.eval(() => TRAIN.vehicles().length));
  expect(await w()).toEqual({ paint: 'tropics', worn: n, name: 'Early Bird', road: true, body: true });
  await wp.eval(() => JOURNEY.save());
  await wp.boot();
  expect(await w()).toEqual({ paint: 'tropics', worn: n, name: 'Early Bird', road: true, body: true });
});

test('ornaments find their place on every locomotive, either way round; nothing is compiled for them, nothing is left behind', async ({
  wp,
}) => {
  test.setTimeout(400000);
  await wp.boot({ query: 'hour=12&from=Tver,RU' });
  const r = await wp.eval(() => {
    for (const a of AWARDS.LIST) LOG.S.awards[a.id] = 1;
    for (const c of WORLD.cities)
      if (WORLD.countries[c.country].iso === 'JP') LOG.stop(c.id, false, 1, Date.now() - 1e9, []);
    const out = { bad: [], n: 0, places: [] },
      on = ['plate', 'boards', 'wreath', 'bunting', 'flag', 'buoy', 'garland'],
      coach = { sov: 'sov-sleeper', eur: 'eur-coach', am: 'am-coach', asia: 'asia-coach', ind: 'ind-sleeper' };
    CFG.train.deco = {};
    __t.render();
    const p0 = renderer.info.memory.programs,
      heads = STOCK.names().filter(n => STOCK.DEFS[n].kind === 'loco' && !STOCK.DEFS[n].part);
    CFG.train.deco = { on };
    for (const name of heads)
      for (const flip of [false, true]) {
        CFG.train.paint = flip ? 'stars' : 'primer';
        TRAIN.set({ custom: [{ name, flip }, { name: coach[name.split('-')[0]] }], made: true, auto: false });
        const v = TRAIN.vehicles()[0],
          m = FLAIR.worn(),
          q = FLAIR.shape(v);
        out.n++;
        // (each on a wall that is flat and whole: no door, no window, not beside the cab)
        for (const k of ['plate', 'flag', 'wreath', 'buoy']) {
          const p = q.places[k];
          if (!p || p.hard > 0.12 || p.bad > 2.4) out.bad.push([name, flip, k, p && p.hard, p && p.bad].join());
          else out.places.push(p.bad);
        }
        for (const o of m) {
          o.updateWorldMatrix(true, false);
          const b = new THREE.Box3().setFromObject(o),
            z = Math.max(b.max.z - LAND.TRACKS.ours, LAND.TRACKS.ours - b.min.z);
          if (![b.max.x, b.max.y, z].every(Number.isFinite)) out.bad.push([name, flip, 'NaN']);
          if (b.max.y > 6.75 || b.min.y < 1.5 || z > 1.95) out.bad.push([name, flip, b.min.y, b.max.y, z].join());
        }
        // (its own: things, writing, marks, lamps, flags; the coach's: marks, lamps, flags, the board)
        if (m.length < 9) out.bad.push([name, flip, 'worn', m.length]);
      }
    __t.render();
    __t.render();
    out.compiled = renderer.info.memory.programs - p0;
    out.kept = FLAIR.TPL.size;
    const geo = renderer.info.memory.geometries;
    for (let i = 0; i < 6; i++) {
      FLAIR.wear('wreath');
      __t.render();
    }
    out.leak = renderer.info.memory.geometries - geo;
    // (one string of lamps at a time)
    FLAIR.wear('spooky');
    out.lamps = CFG.train.deco.on.filter(k => ['garland', 'spooky', 'rosy'].includes(k));
    CFG.train.deco = {};
    CFG.train.paint = '';
    TRAIN.set();
    out.off = FLAIR.worn().length;
    return out;
  });
  expect(r.bad).toEqual([]);
  expect(r.n).toBeGreaterThan(30);
  expect(r.compiled).toBe(0);
  expect(r.kept).toBeLessThanOrEqual(26);
  expect(r.leak).toBeLessThan(5);
  expect(r.lamps).toEqual(['spooky']);
  expect(r.off).toBe(0);
});

test('the pictures of a paint lie on every vehicle: on its walls, no window under them; a door takes its part along; nothing is compiled', async ({
  wp,
}) => {
  test.setTimeout(400000);
  await wp.boot({ query: 'hour=12&from=Tver,RU' });
  const r = await wp.eval(() => {
    // (a paint no award opens yet gets one of its own here)
    for (const k in AWARDS.PAINTS)
      if (AWARDS.PAINTS[k].soon) AWARDS.LIST.push({ id: 'soon-' + k, name: k, of: 1, get: () => 1, paint: k });
    for (const a of AWARDS.LIST) LOG.S.awards[a.id] = 1;
    const out = { bad: [], n: 0, sets: Object.keys(ART.SETS), unknown: [] };
    out.unknown = out.sets.filter(k => !AWARDS.PAINTS[k]);
    CFG.train.deco = {};
    __t.render();
    const p0 = renderer.info.memory.programs,
      names = STOCK.names().filter(
        n => (['loco', 'pass'].includes(STOCK.DEFS[n].kind) || FLAIR.SHUT.test(n)) && !STOCK.DEFS[n].part
      );
    // (paint by paint: its canvas is drawn once)
    for (const [j, k] of out.sets.entries())
      for (const [i, name] of names.entries()) {
        CFG.train.paint = k;
        TRAIN.set({ custom: [{ name, flip: (i + j) % 2 > 0 }, { name: 'eur-diesel' }], made: true, auto: false });
        const v = TRAIN.vehicles()[0],
          m = FLAIR.worn().find(q => q.parent === v.mesh);
        if (!m) {
          // (a commuter car has no wall free for lettering)
          if (k !== 'express') out.bad.push([name, k, 'none']);
          continue;
        }
        out.n++;
        const g = m.geometry,
          p = g.attributes.position.array,
          u = g.attributes.uv.array,
          t = v.mesh.userData.tpl;
        if (![...p, ...u].every(Number.isFinite)) out.bad.push([name, k, 'NaN']);
        if (u.some(x => x < 0 || x > 1)) out.bad.push([name, k, 'uv']);
        for (let a = 0; a < 3; a++)
          for (let q = a; q < p.length; q += 3)
            if (p[q] > t.max[a] + 0.02 || p[q] < t.min[a] - 0.02) {
              out.bad.push([name, k, 'out', a, p[q]]);
              break;
            }
        if (m.userData.kitB !== v.mesh.userData.kitB) out.bad.push([name, k, 'bones']);
        if (g.index.count > 60000) out.bad.push([name, k, g.index.count]);
      }
    __t.render();
    __t.render();
    out.compiled = renderer.info.memory.programs - p0;
    // (once round for what is kept; then nothing more)
    let geo = 0;
    for (let i = 0; i < 12; i++) {
      FLAIR.colour(i % 2 ? 'moon' : 'breeze');
      __t.render();
      if (i === 3) geo = renderer.info.memory.geometries;
    }
    out.leak = renderer.info.memory.geometries - geo;
    FLAIR.colour('gold');
    out.off = FLAIR.worn().length;
    // (a paint for one vehicle alone, none for another; three sheets for three paints, and let go again)
    CFG.train.paint = 'moon';
    TRAIN.set({
      custom: [
        { name: 'eur-electric' },
        { name: 'eur-coach', paint: 'tropics' },
        { name: 'eur-coach', paint: '' },
        { name: 'sov-boxcar', paint: 'mail' },
        { name: 'sov-gondola', paint: 'mail' },
      ],
      made: true,
      auto: false,
    });
    out.coats = TRAIN.vehicles().map(v => v.coat);
    out.sheets = [...ART.SHEETS.keys()].sort();
    out.arts = TRAIN.vehicles().map(v => FLAIR.worn().filter(m => m.parent === v.mesh).length);
    __t.render();
    __t.render();
    out.later = renderer.info.memory.programs - p0;
    FLAIR.colour('');
    out.left = [...ART.SHEETS.keys()].sort();
    return out;
  });
  expect(r.coats).toEqual(['moon', 'tropics', '', 'mail', 'mail']);
  expect(r.sheets).toEqual(['mail', 'moon', 'tropics']);
  expect(r.arts).toEqual([1, 1, 0, 1, 0]);
  expect(r.later).toBe(0);
  expect(r.left).toEqual(['mail', 'tropics']);
  expect(r.bad).toEqual([]);
  expect(r.unknown).toEqual([]);
  expect(r.n).toBeGreaterThan(400);
  expect(r.compiled).toBe(0);
  expect(r.leak).toBeLessThan(2);
  expect(r.off).toBe(0);
});

test('a country’s flag: for ten of its cities, or for all where there are fewer', async ({ wp }) => {
  await wp.boot({ query: 'from=Vienna,AT' });
  const r = await wp.eval(() => {
    const out = [],
      of = iso => WORLD.cities.filter(c => WORLD.countries[c.country].iso === iso).map(c => c.id),
      go = l => l.forEach(id => LOG.stop(id, false, 1, Date.now() - 1e9, [])),
      RU = of('RU'),
      LU = WORLD.countries.map(c => of(c.iso)).find(l => l.length > 1 && l.length < 6),
      small = WORLD.countries[WORLD.cities[LU[0]].country].iso;
    out.push(RU.length > 50, AWARDS.whole().includes('RU'));
    go(RU.slice(0, 9));
    go(LU.slice(1));
    out.push(AWARDS.whole().includes('RU'), AWARDS.whole().includes(small));
    go(RU.slice(9, 10));
    go(LU.slice(0, 1));
    out.push(AWARDS.whole().includes('RU'), AWARDS.whole().includes(small));
    return out;
  });
  expect(r).toEqual([true, false, false, false, true, true]);
});

test('the plate and the boards take the colours of what they hang on, and can be read; the postcard names the city the route begins in', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=12&from=Tver,RU' });
  const r = await wp.eval(() => {
    // (a paint no award opens yet gets one of its own here)
    for (const k in AWARDS.PAINTS)
      if (AWARDS.PAINTS[k].soon) AWARDS.LIST.push({ id: 'soon-' + k, name: k, of: 1, get: () => 1, paint: k });
    for (const a of AWARDS.LIST) LOG.S.awards[a.id] = 1;
    const light = c => {
        const [r, g, b] = c.match(/\d+/g).map(v => (v / 255) ** 2.2);
        return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
      },
      out = { dull: [], n: 0 },
      look = (l, name) => {
        const [a, b] = FLAIR.tint(l).map(light);
        out.n++;
        if (Math.max(a / b, b / a) < 2.2) out.dull.push(name);
      };
    for (const n of STOCK.names())
      if (['loco', 'pass'].includes(STOCK.DEFS[n].kind)) {
        for (const k in STOCK.DEFS[n].liveries) look(STOCK.DEFS[n].liveries[k], n + ' ' + k);
        for (const k in AWARDS.PAINTS) {
          CFG.train.paint = k;
          look(FLAIR.livery(n), n + ' ' + k);
        }
      }
    // (no colour is missing from a livery: what has none is drawn magenta)
    out.pink = [];
    for (const n of STOCK.names()) {
      const t = STOCK.make(n).mesh.userData.tpl;
      for (const k in STOCK.DEFS[n].liveries)
        for (const q of t.slots) if (q && !(q in STOCK.DEFS[n].liveries[k])) out.pink.push([n, k, q].join());
    }
    // (coaches of two colours: two boards)
    CFG.train.paint = '';
    CFG.train.deco = { on: ['plate', 'boards'] };
    TRAIN.set({
      custom: ['eur-electric', 'eur-coach', 'sov-sleeper'].map(name => ({ name })),
      made: true,
      auto: false,
    });
    __t.sim(2);
    out.said = JSON.parse(FLAIR.said().split('|').pop());
    FLAIR.colour('postcard');
    __t.sim(2);
    out.first = ART.says('postcard');
    JOURNEY.go(WORLD.byName('Moscow', 'RU').id);
    LOG.stop(WORLD.byName('Paris', 'FR').id, true, 100, Date.now() + 1e6, TRAIN.list());
    __t.sim(2);
    out.then = [ART.says('postcard'), JOURNEY.route.from === WORLD.byName('Tver', 'RU').id];
    return out;
  });
  expect(r.dull).toEqual([]);
  expect(r.pink).toEqual([]);
  expect(r.n).toBeGreaterThan(500);
  expect(r.said.boards.length).toBe(2);
  expect(r.said.plate).not.toEqual(r.said.boards[0]);
  expect(r.first).toBe('Tver');
  expect(r.then).toEqual(['Tver', true]);
});

test('special cars: the plough goes ahead of whatever pulls and throws snow where there is any; the crane is folded under way; no terminal, no yard touches them', async ({
  wp,
}) => {
  const run = (month, ts) =>
    wp.boot({ query: `hour=12&month=${month}&ts=${ts}&from=Tver,RU&train=soviet:bulk:8` }).then(() =>
      wp.eval(() => {
        for (const a of AWARDS.LIST) LOG.S.awards[a.id] = 1;
        TRAIN.set({ custom: [...TRAIN.list(), { name: 'spec-work' }, { name: 'spec-view' }], made: true });
        const plain = TRAIN.vehicles().length;
        FLAIR.wear('rotary');
        const out = { kind: TRAIN.kind(), more: TRAIN.vehicles().length - plain, first: TRAIN.vehicles()[0].name },
          work = () => TRAIN.vehicles().find(v => v.name === 'spec-work');
        // (a longer train moves up to its place first)
        for (let i = 0; i < 50 && !(work().crane > 0.99); i++) __t.sim(1);
        out.up = Math.round(work().crane);
        JOURNEY.go(WORLD.byName('Saint Petersburg', 'RU').id);
        __t.sim(45);
        out.v = TRAIN.st.v > 5;
        out.blow = !!TRAIN.vehicles()[0].blow;
        out.down = work().crane;
        __t.render();
        out.swap = TERMINAL.swap(TRAIN.list(), seeded(3));
        out.of = TERMINAL.of({ name: 'spec-work' });
        out.load = Number.isFinite(TRACTION.sum(TRAIN.list()).t);
        // (another locomotive at the head: the plough is still the first)
        CFG.train.auto = true;
        TRAIN.set();
        out.still = TRAIN.vehicles()[0].name;
        FLAIR.wear('rotary');
        out.gone = TRAIN.vehicles().some(v => v.name === 'spec-rotary');
        // (nor does the depot say that it pulls)
        FLAIR.wear('rotary');
        DEPOT.open(true);
        out.pulls = document.getElementById('depot').textContent.includes('by: Rotary');
        DEPOT.open(false);
        FLAIR.wear('rotary');
        return out;
      })
    );
  const w = await run(1, 20);
  // (a new wallpaper: not the train of the first run, under way)
  await wp.eval(() => {
    STORE.shut = true;
    localStorage.clear();
  });
  const s = await run(7, 20);
  for (const r of [w, s])
    expect(r).toMatchObject({
      kind: 'freight',
      more: 1,
      first: 'spec-rotary',
      up: 1,
      v: true,
      down: 0,
      swap: null,
      of: null,
      load: true,
      still: 'spec-rotary',
      gone: false,
      pulls: false,
    });
  expect(w.blow).toBe(true);
  expect(s.blow).toBe(false);
});

test('what is seen on the way is noted: landmarks, a meteor, the days of a feast', async ({ wp }) => {
  await wp.boot({ query: 'hour=23&from=Paris,FR&ts=1&weather=clear' });
  const r = await wp.eval(() => {
    const out = {};
    __t.sim(5);
    out.sights = [...LOG.S.sights];
    WONDER.ask('meteor');
    __t.sim(10);
    out.met = LOG.S.met.meteor >= 1;
    JOURNEY.go(WORLD.byName('Lyon', 'FR').id);
    __t.sim(20);
    out.june = LOG.S.fest.newyear || 0;
    __t.clock(Date.UTC(2026, 11, 26, 12) - Date.now());
    __t.sim(300);
    out.half = [LOG.S.fest.newyear, AWARDS.has('newyear1')];
    LOG.S.fest.newyear += 310;
    // (every one of them is known again: those of a country, `land-ru`, were not)
    for (const q of AWARDS.LIST) LOG.S.awards[q.id] = 1;
    __t.sim(1);
    LOG.flush();
    const o = LOG.write();
    LOG.read(JSON.parse(JSON.stringify(o)), LOG.writeCities());
    out.kept = [[...LOG.S.sights], LOG.S.fest.newyear > 600, Object.keys(LOG.S.awards)];
    return out;
  });
  expect(r.sights.length).toBe(1);
  expect(r.met).toBe(true);
  expect(r.june).toBe(0);
  expect(r.half[0]).toBeGreaterThan(250);
  expect(r.half[1]).toBe(false);
  expect(r.kept[0]).toEqual(r.sights);
  expect(r.kept[1]).toBe(true);
  expect(r.kept[2].length).toBe(44);
  expect(r.kept[2]).toEqual(expect.arrayContaining(['meteor1', 'newyear1']));
});

test('the save code: what goes out comes in on another computer; what is no code changes nothing', async ({ wp }) => {
  await wp.boot({ query: 'from=Vienna,AT' });
  const page = wp.page;
  const r = await wp.eval(async () => {
    LOG.S.road = 12345;
    LOG.S.sights.add('eiffel');
    __t.sim(1);
    JOURNEY.go(WORLD.byName('Rome', 'IT').id);
    __t.sim(30);
    LOG.stop(WORLD.byName('Paris', 'FR').id, true, 100, Date.now(), TRAIN.list());
    LOG.S.trips = 1;
    __t.sim(1);
    FLAIR.wear('plate');
    // (a train of one's own, kept; and rubbish beside it)
    const list = CONSIST.list({ theme: 'soviet', preset: 'express', cars: 4 }, 1);
    STORE.set('stable', [{ list, paint: 'moon', deco: {} }, { list: 'x' }, 5]);
    const code = await SAVE.code();
    return { code, state: [LOG.write().road, LOG.cities.size, JOURNEY.st.to, Object.keys(LOG.S.awards).length] };
  });
  expect(r.code).toMatch(/^SLEEPER1-[\w-]+$/);
  // another computer: nothing there
  await wp.eval(() => {
    STORE.shut = true;
    localStorage.clear();
  });
  await wp.boot({ query: 'from=Madrid,ES' });
  const bad = await wp.eval(
    async ([code]) => {
      const out = [];
      for (const c of [
        '',
        'hello',
        'SLEEPER1-',
        'SLEEPER1-AAAA',
        code.slice(0, -40),
        'SLEEPER0-' + btoa('{"v":1}'),
        code.replace('1-', '0-'),
      ])
        out.push(await SAVE.load(c));
      return out;
    },
    [r.code]
  );
  expect(bad).toEqual(bad.map(() => false));
  expect(await wp.eval(() => LOG.S.road)).toBeLessThan(1);
  // Wallpaper Engine's property: loaded once, the page starts again by itself
  const give = c =>
    page.evaluate(c => window.wallpaperPropertyListener.applyUserProperties({ savecode: { value: c } }), c);
  const load = page.waitForEvent('load');
  await give('my code: ' + r.code.slice(0, 50) + '\n ' + r.code.slice(50));
  await load;
  await page.waitForFunction(() => typeof LOG !== 'undefined' && LOG.cities.size > 1);
  const now = await page.evaluate(() => [
    LOG.write().road,
    LOG.cities.size,
    JOURNEY.st.to,
    Object.keys(LOG.S.awards).length,
    CFG.train.deco.on,
    STORE.get('before') !== null,
  ]);
  expect(now.slice(0, 4)).toEqual(r.state);
  expect(now[4]).toEqual(['plate']);
  expect(now[5]).toBe(true);
  expect(await page.evaluate(() => STORE.get('stable').map(q => [q.list.length > 3, q.paint]))).toEqual([
    [true, 'moon'],
  ]);
  await page.evaluate(() => (window.same = 1));
  await give(r.code);
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => window.same)).toBe(1);
  // what is no code: said, once, and nothing changes
  await give('SLEEPER1-AAAA');
  await page.waitForFunction(() => !document.getElementById('word').hidden);
  expect(await page.evaluate(() => document.getElementById('word').textContent)).toContain('not a save code');
  expect(await page.evaluate(() => LOG.write().road)).toBe(r.state[0]);
  // and the way back from the code: what there was before it
  await page.evaluate(() => BOOK.open(true, null, 'journey'));
  const undone = page.waitForEvent('load');
  await page.click('#book [data-act="undo"]');
  await undone;
  await page.waitForFunction(() => typeof LOG !== 'undefined' && typeof shadersReady !== 'undefined' && shadersReady);
  expect(
    await page.evaluate(() => [
      LOG.S.road < 1,
      LOG.cities.size,
      STORE.get('stable'),
      SAVE.before(),
      STORE.get('before'),
    ])
  ).toEqual([true, 1, null, null, null]);
});

test('a country’s great cities: all of them stopped at, a paint in its manner and a car of its own are open', async ({
  wp,
}) => {
  await wp.boot({ query: 'from=Tver,RU' });
  const r = await wp.eval(() => {
    const L = AWARDS.LIST.filter(a => a.id.startsWith('land-')),
      a = L.find(q => q.id === 'land-kz'),
      out = { n: L.length, start: L.map(q => AWARDS.got(q)) },
      stop = n => LOG.stop(WORLD.byName(n, 'KZ').id, false, 1, Date.now(), []);
    // (every city named is on the map)
    out.all = L.map(q => {
      const names = [...String(q.get).matchAll(/'([^']+)'/g)].map(m => m[1]),
        cc = names.shift();
      return names.length === q.of && names.every(n => WORLD.byName(n, cc));
    });
    for (const n of ['Almaty', 'Astana', 'Shymkent']) stop(n);
    out.three = [AWARDS.got(a), AWARDS.check(1).some(q => q.id === a.id), AWARDS.paint('ornament')];
    stop('Karagandy');
    out.four = [
      AWARDS.check(2).some(q => q.id === a.id),
      AWARDS.paint('ornament'),
      AWARDS.car('award-yurt'),
      AWARDS.gift(a),
    ];
    return out;
  });
  expect(r.n).toBe(9);
  expect(r.start).toEqual(Array(9).fill(0));
  expect(r.all).toEqual(Array(9).fill(true));
  expect(r.three).toEqual([3, false, false]);
  expect(r.four).toEqual([true, true, true, 'Livery “Steppe Ornament”, Yurt car']);
});

test('a save code with a train nobody knows — a theme, a cargo, a livery that are none — starts all the same', async ({
  wp,
  page,
}) => {
  await wp.boot();
  const r = await wp.eval(async () => {
    const out = {},
      plain = async train => {
        STORE.set('train', train);
        // (as another computer would have written it: whatever is in there goes into the code)
        const c = await SAVE.code();
        return (await SAVE.read(c)).train;
      };
    out.theme = await plain({
      theme: 'constructor',
      preset: 'toString',
      cars: 'many',
      custom: null,
      paint: 7,
      deco: 5,
    });
    out.cargo = await plain({
      theme: 'soviet',
      custom: [
        { name: 'sov-freight-electric' },
        { name: 'sov-gondola', cargo: 'salt' },
        { name: 'sov-gondola', cargo: 'ore', livery: 'constructor' },
        { name: 'constructor' },
        5,
      ],
      made: true,
      auto: false,
    });
    out.none = await plain('a train');
    return out;
  });
  expect(r.theme).toMatchObject({ custom: null });
  for (const k of ['theme', 'preset', 'cars', 'paint', 'deco']) expect(r.theme[k]).toBeUndefined();
  expect(r.cargo.custom).toEqual([
    { name: 'sov-freight-electric' },
    { name: 'sov-gondola' },
    { name: 'sov-gondola', cargo: 'ore' },
  ]);
  expect(r.none).toBe(null);
  // and where such a train is kept already (by a version that took it as it was) the wallpaper starts
  for (const train of [
    { theme: 'constructor', preset: 'valueOf', cars: 9, custom: null },
    {
      theme: 'soviet',
      custom: [{ name: 'sov-freight-electric' }, { name: 'sov-gondola', cargo: 'salt' }],
      auto: false,
    },
  ]) {
    await page.evaluate(t => (STORE.set('train', t), (STORE.shut = true)), train);
    await wp.boot();
    expect(await wp.eval(() => [ready, TRAIN.vehicles().length > 1])).toEqual([true, true]);
  }
});
