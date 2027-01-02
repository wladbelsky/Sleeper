// The log (js/log.js), its postcards (js/card.js) and its panel (js/book.js)
const { test, expect } = require('./support/harness');

test('a trip is in the log: its kilometres, cities, lines, borders; and it is there after a restart', async ({
  wp,
}) => {
  await wp.boot({ query: 'ts=240&from=Vienna,AT' });
  const r = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Bucharest', 'RO').id);
    const route = JOURNEY.route,
      n = LOG.S.trips;
    // (half of it by day, half by night: the harness's clock says noon in June)
    let dark = false;
    for (let i = 0; i < 4000 && JOURNEY.route === route && JOURNEY.st.phase !== 'arrived'; i++) {
      JOURNEY.advance(10);
      if (!dark && JOURNEY.st.km > route.length / 2) dark = !!__t.clock(12 * 3600e3);
    }
    LOG.flush();
    const S = LOG.S;
    return {
      n,
      trips: S.trips,
      km: S.km,
      length: route.length,
      by: Object.values(S.countries).reduce((a, q) => a + q[1], 0),
      lands: Object.keys(S.countries),
      borders: S.borders,
      want: route.events.filter(e => e.kind === 'border').length,
      rivers: Object.values(S.rivers).reduce((a, q) => a + q, 0),
      over: route.rivers.length,
      lines: route.legs.every(l => LOG.line(l.e.id)),
      others: WORLD.edges.filter(e => LOG.line(e.id)).length - route.legs.length,
      passed: route.cities.every(c => LOG.passed(c)),
      stops: JOURNEY.st.stops.every(c => LOG.cities.has(c)),
      cities: LOG.cities.size,
      longest: S.trip,
      people: S.people,
      night: S.night,
      last: LOG.cities.get(route.to),
      kept: (JOURNEY.save(), JSON.stringify([LOG.write(), LOG.writeCities()])),
    };
  });
  expect(r.n).toBe(0);
  expect(r.trips).toBe(1);
  expect(Math.abs(r.km - r.length)).toBeLessThan(0.01);
  expect(Math.abs(r.by - r.length)).toBeLessThan(0.1);
  expect(r.lands).toEqual(expect.arrayContaining(['AT', 'HU', 'RO']));
  expect(r.borders).toBe(r.want);
  expect(r.rivers).toBe(r.over);
  expect(r.lines && r.passed && r.stops).toBe(true);
  expect(r.others).toBe(0);
  expect(r.longest[1]).toBe('Vienna – Bucharest');
  expect(r.people).toBeGreaterThan(100);
  expect(r.night / r.length).toBeGreaterThan(0.3);
  expect(r.night / r.length).toBeLessThan(0.55);
  expect(r.last.tr).toContain(',');
  await wp.boot({ query: 'ts=240' });
  // (the journey was saved at the same moment: nothing is counted twice)
  expect(await wp.eval(() => JSON.stringify([LOG.write(), LOG.writeCities()]))).toBe(r.kept);
});

test('time made up while the wallpaper was closed: a city has the hour the train was there', async ({ wp }) => {
  await wp.boot({ query: 'ts=60&from=Vienna,AT' });
  const r = await wp.eval(() => {
    const t0 = Date.now();
    JOURNEY.go(WORLD.byName('Budapest', 'HU').id);
    const want = JOURNEY.eta(),
      id = JOURNEY.st.to;
    __t.clock(3 * 3600e3);
    JOURNEY.advance(3 * 3600);
    return { got: (LOG.cities.get(id).t - t0) / 3600e3, want, shown: BOOK.state().shown };
  });
  expect(Math.abs(r.got - r.want)).toBeLessThan(0.05);
  expect(r.shown).toBe(false);
});

test('a broken log is an empty one, or what is whole of it; an old wallpaper brings its cities', async ({ wp }) => {
  await wp.boot();
  const r = await wp.eval(() => {
    const out = [];
    for (const [o, c] of [
      [null, null],
      ['x', 5],
      [{ v: 99, km: 5 }, {}],
      [
        {
          v: 1,
          km: 'a lot',
          hours: NaN,
          trips: -3,
          high: ['x', 2],
          countries: { XX: [1, 1], FR: ['a', 7] },
          lines: '%%',
        },
        { 'Paris|FR': 'x' },
      ],
      [
        { v: 1, km: 12, trip: [5, '<b>'], stamp: LOG.STAMP, lines: 'AAAA'.repeat(99999) },
        { 'Paris|FR': [2, 5, 6, 1, 9], 'Nowhere|FR': [1, 2, 3, 4, 5] },
      ],
    ]) {
      LOG.read(o, c);
      const S = LOG.S;
      out.push([S.km, S.trips, S.hours, S.high, Object.keys(S.countries).join(), LOG.cities.size]);
      BOOK.open(true);
      BOOK.open(false);
    }
    // (kept from before there was a log)
    STORE.set('log', null);
    STORE.set('journey.E', { stamp: WORLD.STAMP, visited: [3, 5, 5, 1e9, 'x'] });
    STORE.set('journey.W', null);
    LOG.blank();
    LOG.load();
    out.push([...LOG.cities.keys()]);
    // (every city is found again by its name)
    out.push(LOG.BY.size === WORLD.cities.length && WORLD.cities.every(c => LOG.BY.get(LOG.KEY[c.id]) === c.id));
    return out;
  });
  expect(r[0]).toEqual([0, 0, 0, null, '', 0]);
  expect(r[1]).toEqual(r[0]);
  expect(r[2]).toEqual(r[0]);
  expect(r[3]).toEqual([0, 0, 0, null, 'FR', 0]);
  expect(r[4]).toEqual([12, 0, 0, null, '', 1]);
  expect(r[5]).toEqual([3, 5]);
  expect(r[6]).toBe(true);
});

test('a postcard slides in when the train stands, goes by itself; a click on it opens it in the log', async ({
  wp,
}) => {
  await wp.boot({ query: 'ts=60&from=Vienna,AT' });
  const page = wp.page,
    shown = () => wp.eval(() => BOOK.state().shown);
  // (the first is of the city it all begins in)
  expect(await wp.eval(() => LOG.cities.size)).toBe(1);
  const r = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Budapest', 'HU').id);
    let early = false;
    for (let i = 0; i < 4000 && !(JOURNEY.st.phase === 'arrived' && LINE.standing()); i++) {
      __t.sim(0.25);
      early = early || (BOOK.state().shown && +document.getElementById('card').dataset.city === JOURNEY.route.to);
    }
    __t.sim(3);
    return early;
  });
  expect(r).toBe(false);
  // (its cut-outs are fetched now: 5 MB, on a busy machine)
  await expect.poll(shown, { timeout: 60000 }).toBe(true);
  // (it is drawn: more than one colour)
  expect(
    await wp.eval(() => {
      const c = document.querySelector('#card canvas'),
        d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      return new Set(Array.from({ length: 400 }, (_, i) => d[Math.floor((i * d.length) / 1600) * 4])).size;
    })
  ).toBeGreaterThan(20);
  await wp.eval(() => __t.sim(17));
  expect(await shown()).toBe(false);
  // off by the property
  await wp.eval(() => {
    __t.props({ postcards: false });
    LOG.stop(WORLD.byName('Prague', 'CZ').id, true, 10, Date.now(), []);
    __t.sim(5);
  });
  expect(await shown()).toBe(false);
  await wp.eval(() => {
    __t.props({ postcards: true });
    LOG.stop(WORLD.byName('Berlin', 'DE').id, true, 10, Date.now(), []);
    __t.sim(3);
  });
  await expect.poll(shown).toBe(true);
  await page.waitForTimeout(1100);
  await page.click('#card');
  expect(await wp.eval(() => [BOOK.state().tab, WORLD.cities[BOOK.state().card].name])).toEqual(['cards', 'Berlin']);
  await page.click('#book button[data-act="close"]');
  expect(await wp.eval(() => BOOK.state().open)).toBe(false);
});

test('the log is leafed through by clicks; from the atlas one may ask to go to a city', async ({ wp }) => {
  await wp.boot({ query: 'from=Vienna,AT' });
  const page = wp.page,
    click = s => page.click('#book ' + s),
    state = () => wp.eval(() => BOOK.state());
  await wp.eval(() => {
    for (let i = 0; i < 20; i++) LOG.stop(i * 3, true, 100, Date.now() + i, TRAIN.list());
  });
  // (how many cards were not looked at yet)
  expect(await page.textContent('#bookbtn .n')).toBe('21');
  await page.click('#bookbtn');
  await click('button[data-arg="map"]');
  expect(await wp.eval(() => document.querySelector('#book .world').width)).toBeGreaterThan(300);
  await click('button[data-arg="cards"]');
  expect(await page.locator('#book canvas[data-card]').count()).toBe(6);
  await click('button[data-act="next"]');
  expect((await state()).page).toBe(1);
  await page.locator('#book button[data-act="card"]').first().click();
  const a = (await state()).card;
  await click('button[data-act="older"]');
  expect((await state()).card).not.toBe(a);
  await click('button[data-act="all"]');
  expect((await state()).page).toBe(1);
  await click('button[data-arg="atlas"]');
  await click('button[data-arg="Europe"]');
  await page.locator('#book button[data-act="land"]', { hasText: 'Germany' }).click();
  await page.locator('#book button[data-act="go"]:not([disabled])', { hasText: 'Hamburg' }).first().click();
  await page.click('#ask button[data-act="go"]');
  expect(await wp.eval(() => [WORLD.cities[JOURNEY.st.to].name, BOOK.state().open])).toEqual(['Hamburg', false]);
  // one panel at a time
  await page.click('#trainbtn');
  await page.click('#depot button[data-arg="wear"]');
  await page.click('#depot button[data-act="awards"]');
  expect(await wp.eval(() => document.getElementById('depot').hidden)).toBe(true);
  await page.click('#book button[data-act="close"]');
  expect(await page.textContent('#bookbtn .n')).toMatch(/^1?$/);
});

test('a postcard whose pictures are still on their way shows that it waits', async ({ wp }) => {
  const page = wp.page;
  let go;
  const held = new Promise(r => (go = r));
  await page.route('**/js/data/cards.js*', async r => {
    await held;
    await r.continue();
  });
  await wp.boot({ query: 'from=Tver,RU' });
  await wp.eval(() => {
    for (const n of ['Moscow', 'Tver', 'Kazan']) LOG.stop(WORLD.byName(n, 'RU').id, false, 1, Date.now(), []);
    BOOK.open(true, null, 'cards');
  });
  expect(await page.locator('#book .wait').count()).toBe(3);
  expect(
    await page
      .locator('#book .wait')
      .first()
      .evaluate(e => getComputedStyle(e, '::after').animationName)
  ).toBe('postmark');
  go();
  await page.waitForFunction(() => !document.querySelector('#book .wait'), null, { timeout: 60000 });
  expect(await page.locator('#book canvas[data-card]').count()).toBe(3);
});

test('on a phone the postcard that slid in goes away whole', async ({ wp }) => {
  const page = wp.page;
  await page.setViewportSize({ width: 390, height: 844 });
  await wp.boot({ query: 'from=Tver,RU' });
  const card = page.locator('#card');
  await wp.eval(() => document.getElementById('card').classList.add('on'));
  await page.waitForTimeout(1200);
  await expect(card).toBeVisible();
  const on = await card.boundingBox();
  expect(on.y + on.height).toBeLessThan(844);
  await wp.eval(() => document.getElementById('card').classList.remove('on'));
  await page.waitForTimeout(1200);
  await expect(card).toBeHidden();
  const y = await card.evaluate(e => e.getBoundingClientRect().top);
  expect(y).toBeGreaterThanOrEqual(844);
});
