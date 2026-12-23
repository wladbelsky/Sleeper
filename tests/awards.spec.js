// Awards (js/awards.js), what they give the train (js/flair.js), the save code (js/save.js)
const { test, expect } = require('./support/harness');

test('the list: ids are one of a kind, every paint and every ornament is opened by one award, none is there at first', async ({
  wp,
}) => {
  await wp.boot();
  const r = await wp.eval(() => {
    const L = AWARDS.LIST,
      gifts = L.map(a => a.paint || a.extra);
    __t.sim(3);
    return {
      ids: L.map(a => a.id),
      twice: L.length - new Set(L.map(a => a.id)).size,
      gifts: gifts.slice().sort(),
      all: [...Object.keys(AWARDS.PAINTS), ...Object.keys(AWARDS.EXTRAS)].sort(),
      bad: L.filter(a => !(a.of > 0) || !AWARDS.gift(a) || typeof a.get(LOG.S) !== 'number').map(a => a.id),
      got: L.filter(a => AWARDS.has(a.id)).map(a => a.id),
      open: [AWARDS.paints(), AWARDS.extras()],
    };
  });
  expect(r.twice).toBe(0);
  expect(r.gifts).toEqual(r.all);
  expect(r.bad).toEqual([]);
  expect(r.got).toEqual([]);
  expect(r.open).toEqual([[], []]);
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
  expect(r.got).toEqual(['road1', 'road10', 'road40', 'equator1']);
  expect(r.again).toBe(0);
  expect(r.pin).toBe(true);
  await page.waitForTimeout(1000);
  await page.click('#medal');
  expect(await wp.eval(() => BOOK.state().tab)).toBe('awards');
  expect(await page.locator('#book .m.won').count()).toBe(3);
  await page.click('#book button[data-act="close"]');
  // chosen in the depot
  await page.click('#trainbtn');
  await page.click('#depot button[data-arg="flair"]');
  await page.click('#depot button[data-arg="tropics"]');
  await page.click('#depot button[data-arg="plate"]');
  await page.click('#depot button[data-act="rename"]');
  const w = () =>
    wp.eval(() => ({
      paint: FLAIR.paint(),
      worn: FLAIR.worn().length,
      name: FLAIR.said().includes(FLAIR.name()) && FLAIR.name(),
      road: LOG.S.road > 40000,
      body: TRAIN.vehicles().every(v => STOCK.DEFS[v.name] && FLAIR.livery(v.name).body === AWARDS.PAINTS.tropics.body),
    }));
  expect(await w()).toEqual({ paint: 'tropics', worn: 1, name: 'Meridian', road: true, body: true });
  await wp.eval(() => JOURNEY.save());
  await wp.boot();
  expect(await w()).toEqual({ paint: 'tropics', worn: 1, name: 'Meridian', road: true, body: true });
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
    const out = { bad: [], tris: 0, n: 0 },
      on = Object.keys(AWARDS.EXTRAS),
      coach = { sov: 'sov-sleeper', eur: 'eur-coach', am: 'am-coach', asia: 'asia-coach', ind: 'ind-sleeper' };
    CFG.train.deco = {};
    __t.render();
    const p0 = renderer.info.memory.programs,
      heads = STOCK.names().filter(n => STOCK.DEFS[n].kind === 'loco' && !STOCK.DEFS[n].part);
    CFG.train.deco = { on };
    for (const name of heads)
      for (const flip of [false, true]) {
        TRAIN.set({ custom: [{ name, flip }, { name: coach[name.split('-')[0]] }], made: true, auto: false });
        const v = TRAIN.vehicles()[0],
          m = FLAIR.worn(),
          kit = m.find(q => q.parent === v.mesh && q.userData.tpl);
        out.n++;
        if (!kit) {
          out.bad.push([name, flip, 'none']);
          continue;
        }
        kit.updateWorldMatrix(true, false);
        const b = new THREE.Box3().setFromObject(kit),
          nose = TRAIN.head(),
          t = kit.userData.tpl;
        out.tris = Math.max(out.tris, t.tris);
        if (!t.attr.position.array.every(Number.isFinite)) out.bad.push([name, flip, 'NaN']);
        // (ahead: the plough and the flags, a metre or so before the nose; not far aside; under the wire, which hangs at 6.8)
        if (!(b.max.x > nose - 1.6 && b.max.x < nose + 1.2)) out.bad.push([name, flip, 'nose', b.max.x - nose]);
        if (b.max.y > 6.75 || b.min.y < 0 || b.max.z - LAND.TRACKS.ours > 2.2)
          out.bad.push([name, flip, 'box', b.max.y, b.max.z]);
        // (none is left out for want of a place)
        if (t.lost) out.bad.push([name, flip, t.lost]);
        if (m.filter(q => q.parent !== v.mesh).length < 2) out.bad.push([name, flip, 'coach', m.length]);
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
    // (another locomotive at its head wears them too)
    const last = FLAIR.worn().length;
    CFG.train.deco = {};
    FLAIR.dress({ vehicles: TRAIN.vehicles() });
    out.off = [last > 2, FLAIR.worn().length];
    return out;
  });
  expect(r.bad).toEqual([]);
  expect(r.n).toBeGreaterThan(30);
  expect(r.tris).toBeLessThan(6000);
  expect(r.compiled).toBe(0);
  expect(r.kept).toBeLessThanOrEqual(14);
  expect(r.leak).toBeLessThan(5);
  expect(r.off).toEqual([true, 0]);
});

test('what is seen on the way is noted: landmarks, a meteor, the turn of the year', async ({ wp }) => {
  await wp.boot({ query: 'hour=23&from=Paris,FR&ts=1&weather=clear' });
  const r = await wp.eval(() => {
    const out = {};
    __t.sim(5);
    out.sights = [...LOG.S.sights];
    WONDER.ask('meteor');
    __t.sim(10);
    out.met = LOG.S.met.meteor >= 1;
    out.year = LOG.S.met.newyear || 0;
    JOURNEY.go(WORLD.byName('Lyon', 'FR').id);
    __t.sim(5);
    // (to the last seconds of the year by the sun there)
    const p = JOURNEY.where();
    __t.clock(Date.UTC(2027, 0, 1) - p.lon * 240e3 - 3000 - Date.now());
    __t.sim(1);
    const a = LOG.S.met.newyear || 0;
    __t.clock(6000);
    __t.sim(1);
    __t.clock(6000);
    __t.sim(1);
    out.turn = [a, LOG.S.met.newyear];
    LOG.flush();
    const o = LOG.write();
    LOG.read(JSON.parse(JSON.stringify(o)), LOG.writeCities());
    out.kept = [[...LOG.S.sights], LOG.S.met.newyear, Object.keys(LOG.S.awards)];
    return out;
  });
  expect(r.sights.length).toBe(1);
  expect(r.met).toBe(true);
  expect(r.year).toBe(0);
  expect(r.turn).toEqual([0, 1]);
  expect(r.kept[0]).toEqual(r.sights);
  expect(r.kept[1]).toBe(1);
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
    FLAIR.wear('plate');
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
  await page.evaluate(() => (window.same = 1));
  await give(r.code);
  await page.waitForTimeout(700);
  expect(await page.evaluate(() => window.same)).toBe(1);
});
