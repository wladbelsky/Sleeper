// The journey and the map in the page (stage 0): it boots, the map is drawn, a click sends the train, it runs, stops,
// arrives, and makes up the time it was closed (capped)
const { test, expect } = require('./support/harness');

test('boots onto the map: Moscow, waiting for a destination', async ({ wp }) => {
  await wp.boot();
  const s = await wp.eval(() => ({
    at: WORLD.cities[JOURNEY.st.to].name,
    phase: JOURNEY.st.phase,
    hud: document.getElementById('left').textContent,
  }));
  expect(s.at).toBe('Moscow');
  expect(s.hud).toBe('Click a city on the map');
  // the map is drawn: the canvas is not one colour
  const spread = await wp.eval(() => {
    MAP.draw();
    const c = document.getElementById('map'),
      g = c.getContext('2d'),
      d = g.getImageData(0, 0, c.width, c.height).data,
      seen = new Set();
    for (let i = 0; i < d.length; i += 4 * 97) seen.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]);
    return seen.size;
  });
  expect(spread).toBeGreaterThan(3);
});

test('the mini map opens the full map; a click on a city asks, and Go sends the train there', async ({ wp }) => {
  await wp.boot();
  expect(await wp.eval(() => document.body.dataset.map)).toBe('mini');
  await wp.page.locator('#map').click();
  expect(await wp.eval(() => document.body.dataset.map)).toBe('full');
  const [x, y] = await wp.eval(() => MAP.cityScreen(WORLD.byName('Saint Petersburg', 'RU').id));
  await wp.page.mouse.click(x, y);
  await expect(wp.page.locator('#ask')).toBeVisible();
  await expect(wp.page.locator('#ask .t')).toContainText('Saint Petersburg');
  await wp.page.locator('#ask [data-act=go]').click();
  const r = await wp.eval(() => ({ to: WORLD.cities[JOURNEY.route.to].name, phase: JOURNEY.st.phase }));
  expect(r).toEqual({ to: 'Saint Petersburg', phase: 'run' });
  // and the map goes back to its corner
  expect(await wp.eval(() => document.body.dataset.map)).toBe('mini');
});

test('the train runs at the time scale, stops on the way, arrives, and the autopilot picks the next city', async ({
  wp,
}) => {
  await wp.boot({ query: 'ts=240' });
  const out = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Novosibirsk', 'RU').id);
    const r = JOURNEY.route,
      phases = new Set();
    let km0 = JOURNEY.st.km;
    __t.sim(60);
    const per = JOURNEY.st.km - km0; // a minute at 240×: about 4 hours of travel
    for (let i = 0; i < 400 && JOURNEY.st.phase !== 'arrived'; i++) {
      __t.sim(30);
      phases.add(JOURNEY.st.phase);
    }
    const arrived = JOURNEY.st.phase,
      at = WORLD.cities[JOURNEY.st.to].name,
      stops = JOURNEY.st.stops.length;
    // (its minute at the end begins when the train has come to its stand)
    for (let i = 0; i < 40 && JOURNEY.route.to === r.to; i++) __t.sim(10);
    return { per, arrived, at, phases: [...phases], stops, next: JOURNEY.route.to !== r.to, len: r.length };
  });
  // (the first minute may end at a stop)
  expect(out.per).toBeGreaterThan(140);
  expect(out.per).toBeLessThanOrEqual(281);
  expect(out.arrived).toBe('arrived');
  expect(out.at).toBe('Novosibirsk');
  if (out.stops > 1) expect(out.phases).toContain('dwell');
  expect(out.next).toBe(true);
});

test('a closed wallpaper is caught up on its return, no more than the cap', async ({ wp }) => {
  await wp.boot();
  await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Vladivostok', 'RU').id);
    JOURNEY.save();
    JOURNEY.save = () => {}; // (the reload's pagehide would save again, at the moved clock)
  });
  // two hours away (cap 8 h): about 140 km on
  await wp.eval(() => __t.clock(2 * 3600e3));
  await wp.page.reload();
  await wp.page.waitForFunction(() => typeof shadersReady !== 'undefined' && shadersReady, null, { timeout: 120000 });
  const km2 = await wp.eval(() => JOURNEY.st.km);
  expect(km2).toBeGreaterThan(100);
  expect(km2).toBeLessThan(160);
  // three days away: only the 8 hours count
  await wp.eval(() => {
    JOURNEY.save();
    JOURNEY.save = () => {};
    __t.clock(72 * 3600e3);
  });
  await wp.page.reload();
  await wp.page.waitForFunction(() => typeof shadersReady !== 'undefined' && shadersReady, null, { timeout: 120000 });
  const km3 = await wp.eval(() => JOURNEY.st.km);
  expect(km3 - km2).toBeGreaterThan(8 * 50);
  expect(km3 - km2).toBeLessThan(8 * 75);
});

test('the hemisphere switch keeps a journey for each', async ({ wp }) => {
  await wp.boot();
  const r = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Kazan', 'RU').id);
    __t.props({ hemisphere: 'W' });
    const w = WORLD.cities[JOURNEY.st.to].name;
    __t.props({ hemisphere: 'E' });
    return { w, e: WORLD.cities[JOURNEY.route.to].name };
  });
  expect(r).toEqual({ w: 'Chicago', e: 'Kazan' });
});

test('the bar: what comes next, when, how far, the hour, the degrees; its flaps turn and come to rest', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=12&ts=20&from=Moscow,RU&weather=clear' });
  const r = await wp.eval(() => {
    const out = {};
    HUD.update(true);
    out.idle = [HUD.rows(), document.getElementById('b-when').hidden];
    JOURNEY.go(WORLD.byName('Berlin', 'DE').id);
    __t.sim(30);
    HUD.update();
    out.turning = HUD.turning();
    for (let i = 0; i < 100; i++) HUD.flip(i * 0.05);
    out.still = HUD.turning();
    out.said = HUD.said();
    out.rows = HUD.rows();
    __t.props({ degrees: 'F' });
    out.f = HUD.said().temp;
    __t.props({ degrees: 'C' });
    out.c = HUD.said().temp;
    // (it is all in the bar, the bar in the frame, nothing under the mini map)
    const box = id => document.getElementById(id).getBoundingClientRect(),
      h = box('hud');
    out.fits = ['b-next', 'b-when', 'strip', 'b-clock', 'b-sky'].every(k => box(k).right <= h.right + 1);
    out.wide = h.right <= innerWidth && h.bottom < box('map').top;
    return out;
  });
  expect(r.idle).toEqual([expect.objectContaining({ next: 'MOSCOW', clock: '15:00' }), true]);
  expect(r.turning).toBeGreaterThan(0);
  expect(r.still).toBe(0);
  expect(r.said.phase).toBe('Under way · Russia');
  expect(r.said.in).toMatch(/^in \d+ km$/);
  expect(r.rows.when).toMatch(/^\d\d:\d\d$/);
  expect(r.rows.eta).toMatch(/^\d/);
  expect(r.rows.temp.trim()).toBe(r.said.temp);
  const [c, f] = [r.c, r.f].map(t => +t.replace('−', '-').replace('°', ''));
  expect(Math.abs((c * 9) / 5 + 32 - f)).toBeLessThanOrEqual(1);
  expect(c).toBeGreaterThan(12);
  expect(c).toBeLessThan(35);
  expect([r.fits, r.wide]).toEqual([true, true]);
});
