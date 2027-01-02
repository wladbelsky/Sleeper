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
  expect(s.hud).toBe('Choose a city on the map');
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
    __t.props({ autonext: true });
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

test('a destination chosen by itself shows as soon as the train has arrived; it leaves after five minutes', async ({
  wp,
}) => {
  await wp.boot({ query: 'from=Tver,RU&hour=12&ts=1' });
  const r = await wp.eval(() => {
    __t.props({ autonext: true });
    const tver = WORLD.byName('Tver', 'RU').id,
      js = JOURNEY.st;
    // (it stands at a journey's end from the first)
    __t.sim(6);
    HUD.update(true);
    const at = { phase: js.phase, from: js.from === tver, on: js.to !== tver, km: js.km, wait: js.wait },
      to = WORLD.cities[js.to].name,
      said = HUD.said().left;
    __t.sim(240);
    const late = { phase: js.phase, km: js.km, doors: TRAIN.st.doors };
    __t.sim(75);
    return { at, to, said, late, gone: { phase: js.phase, moves: js.km > 0, to: WORLD.cities[js.to].name } };
  });
  expect(r.at).toMatchObject({ phase: 'dwell', from: true, on: true, km: 0 });
  expect(r.at.wait).toBeGreaterThan(285);
  expect(r.said).toContain(r.to);
  expect(r.late).toEqual({ phase: 'dwell', km: 0, doors: 1 });
  expect(r.gone).toEqual({ phase: 'run', moves: true, to: r.to });
});

test('a closed wallpaper is caught up on its return, no more than the cap', async ({ wp }) => {
  await wp.boot();
  await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Vladivostok', 'RU').id);
    __t.sim(1);
  });
  // (nobody saw it for that long before it was shut: `pagehide` saves at the moved clock, as of when it last ran)
  // two hours away (cap 8 h): about 140 km on
  await wp.eval(() => __t.clock(2 * 3600e3));
  await wp.page.reload();
  await wp.page.waitForFunction(() => typeof shadersReady !== 'undefined' && shadersReady, null, { timeout: 120000 });
  const km2 = await wp.eval(() => JOURNEY.st.km);
  expect(km2).toBeGreaterThan(100);
  expect(km2).toBeLessThan(160);
  // three days away: only the 8 hours count
  await wp.eval(() => {
    __t.sim(1);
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

test('the full map: nearer about a point, moved by dragging, to the train by a button; a drag is no click; a city’s card says what is there', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=12&ts=20&from=Moscow,RU' });
  const page = wp.page,
    at = n => wp.eval(([a, c]) => MAP.cityScreen(WORLD.byName(a, c).id), n.split(',')),
    rest = () =>
      wp.eval(() => {
        for (let i = 0; i < 60; i++) MAP.draw();
        MAP.settle();
        MAP.draw();
        return MAP.view;
      });
  await page.click('#map');
  // by the wheel: what is under the cursor stays there
  const p0 = await at('Warsaw,PL');
  await page.mouse.move(...p0);
  await page.mouse.wheel(0, -200);
  await page.mouse.wheel(0, -200);
  const v1 = await rest();
  const p1 = await at('Warsaw,PL');
  expect(v1.z).toBeGreaterThan(2.5);
  expect(Math.hypot(p1[0] - p0[0], p1[1] - p0[1])).toBeLessThan(4);
  // dragged: it moves along, nothing is asked
  await page.mouse.down();
  await page.mouse.move(p1[0] + 40, p1[1] + 30, { steps: 4 });
  await page.mouse.move(p1[0] + 120, p1[1] + 60, { steps: 4 });
  await page.mouse.up();
  await rest();
  const p2 = await at('Warsaw,PL');
  expect(Math.hypot(p2[0] - p1[0] - 120, p2[1] - p1[1] - 60)).toBeLessThan(3);
  await expect(page.locator('#ask')).toBeHidden();
  // to the train, and never past the edge of the world
  await page.click('#pad [data-pad=train]');
  await rest();
  const m = await at('Moscow,RU'),
    size = page.viewportSize();
  expect(Math.abs(m[0] - size.width / 2)).toBeLessThan(6);
  expect(Math.abs(m[1] - size.height / 2)).toBeLessThan(30);
  for (let i = 0; i < 9; i++) await page.click('#pad [data-pad=out]');
  expect((await rest()).z).toBe(1);
  // the card
  await page.mouse.click(...(await at('Warsaw,PL')));
  await expect(page.locator('#ask .t')).toContainText('Warsaw');
  await expect(page.locator('#ask .s')).toContainText(/^Poland · [\d.]+M people · [+−]?\d+°, \w+/);
  await expect(page.locator('#ask .w')).toContainText(/^[\d,]+ km · \d borders · (\d+|no) stops?$/);
  await expect(page.locator('#ask .h')).toContainText(/at 20× · .* in real time$/);
  await page.click('#ask [data-act=no]');
  await expect(page.locator('#ask')).toBeHidden();
  // the other half of the world: a journey of its own; and back to the first
  await page.click('#halves [data-pad=W]');
  const w = await wp.eval(() => [CFG.hemi, WORLD.cities[JOURNEY.st.from].hemi, document.body.dataset.map]);
  expect(w).toEqual(['W', 'W', 'full']);
  await page.click('#halves [data-pad=E]');
  expect(await wp.eval(() => [CFG.hemi, WORLD.cities[JOURNEY.st.from].name])).toEqual(['E', 'Moscow']);
});

test('the half of the world chosen on the map outlives a restart, until the property is changed', async ({ wp }) => {
  await wp.boot();
  const r = await wp.eval(() => {
    const out = [];
    CFG.we = true;
    window.wallpaperPropertyListener.applyUserProperties({ hemisphere: { value: 'E' } });
    chooseHemi('W');
    out.push(CFG.hemi);
    // (handed over again, as at every start)
    window.wallpaperPropertyListener.applyUserProperties({ hemisphere: { value: 'E' } });
    out.push(CFG.hemi, hemiOf('E'));
    window.wallpaperPropertyListener.applyUserProperties({ hemisphere: { value: 'W' } });
    out.push(CFG.hemi);
    window.wallpaperPropertyListener.applyUserProperties({ hemisphere: { value: 'E' } });
    out.push(CFG.hemi);
    return out;
  });
  expect(r).toEqual(['W', 'W', 'W', 'W', 'E']);
});

test('a new destination under way changes the route at once: the way to the next city as it was, no stop there that was not one; the train runs on, what is seen stays; kept over a restart', async ({
  wp,
}) => {
  test.setTimeout(300000);
  await wp.boot({ query: 'hour=12&ts=20&from=Moscow,RU&train=soviet:express:8' });
  const r = await wp.eval(() => {
    const out = {},
      id = (n, c) => WORLD.byName(n, c).id;
    JOURNEY.go(id('Saint Petersburg', 'RU'));
    __t.sim(90);
    const r0 = JOURNEY.route,
      km = JOURNEY.st.km,
      near = LINE.places.filter(p => Math.abs(p.x - TRAIN.st.x) < 1200).map(p => p.id),
      v = TRAIN.st.v,
      // (what has been laid before the join is the same afterwards)
      x = LINE.joint(),
      ev0 = r0.events.filter(e => e.km <= x.km).map(e => e.kind + e.km.toFixed(4));
    JOURNEY.go(id('Kazan', 'RU'));
    const r1 = JOURNEY.route;
    out.changed = r1 !== r0 && WORLD.cities[r1.to].name;
    out.same =
      JSON.stringify(r1.events.filter(e => e.km <= x.km).map(e => e.kind + e.km.toFixed(4))) === JSON.stringify(ev0);
    out.km = JOURNEY.st.km === km;
    out.via = [...JOURNEY.st.via];
    out.joint = x.city;
    out.phase = JOURNEY.st.phase;
    out.near = near.every(q => LINE.places.some(p => p.id === q));
    HUD.update(true);
    out.said = HUD.said().left;
    let least = 99;
    for (let i = 0; i < 40; i++) (__t.sim(0.25), (least = Math.min(least, TRAIN.st.v)));
    out.fast = least > v * 0.6;
    // (and once more, back to where it came from)
    __t.sim(30);
    JOURNEY.go(id('Moscow', 'RU'));
    out.home = [WORLD.cities[JOURNEY.route.to].name, JOURNEY.route.legs.length > 0, JOURNEY.st.via.length];
    HUD.update(true);
    out.saidHome = HUD.said().left;
    const left = JOURNEY.route.length - JOURNEY.st.km;
    JOURNEY.save();
    const was = [JOURNEY.route.length, JOURNEY.st.km];
    JOURNEY.load(0);
    out.kept = [JOURNEY.route.length === was[0], Math.abs(JOURNEY.st.km - was[1]) < 1e-6];
    // … and there it arrives, by itself it goes nowhere
    for (let i = 0; i < 4000 && JOURNEY.st.phase !== 'arrived'; i++) JOURNEY.advance(10);
    out.end = [JOURNEY.st.phase, WORLD.cities[JOURNEY.st.to].name];
    JOURNEY.advance(600);
    out.stays = JOURNEY.st.phase;
    out.trip = LOG.S.trip ? LOG.S.trip[0] < left + 1 : true;
    return out;
  });
  expect(r.changed).toBe('Kazan');
  expect(r).toMatchObject({ same: true, km: true, phase: 'run', near: true, fast: true, stays: 'arrived', trip: true });
  expect(r.via).toEqual([r.joint]);
  expect(r.said).toMatch(/ km to Kazan$/);
  expect(r.home[0]).toBe('Moscow');
  expect(r.home[1]).toBe(true);
  expect(r.saidHome).toMatch(/ km to Moscow$/);
  expect(r.kept).toEqual([true, true]);
  expect(r.end).toEqual(['arrived', 'Moscow']);
});

test('sent from place to place all the way, at any speed: the places stand in the order of the route, none in another', async ({
  wp,
}) => {
  test.setTimeout(400000);
  await wp.boot({ query: 'hour=12&ts=60&from=Vienna,AT&train=european:express:8' });
  const r = await wp.eval(() => {
    const out = { bad: [], joined: 0, late: 0 },
      cities = [
        'Berlin,DE',
        'Istanbul,TR',
        'Warsaw,PL',
        'Rome,IT',
        'Copenhagen,DK',
        'London,GB',
        'Kyiv,UA',
        'Paris,FR',
      ];
    for (const [i, q] of cities.entries()) {
      CFG.timeScale = [20, 60, 240][i % 3];
      const to = WORLD.byName(...q.split(',')).id,
        run = JOURNEY.st.phase === 'run',
        was = JOURNEY.route;
      JOURNEY.go(to);
      if (run) JOURNEY.route !== was ? out.joined++ : out.late++;
      if (JOURNEY.st.to !== to && JOURNEY.st.pendingTo !== to) out.bad.push('not sent to ' + q);
      // (where its locomotive is changed first the clock waits for that, whatever it is told meanwhile: it is to run)
      for (let k = 0; k < 300 && JOURNEY.st.phase === 'dwell'; k++) __t.sim(1);
      if (JOURNEY.st.phase === 'dwell') out.bad.push('never left for ' + q);
      for (let k = 0; k < 60; k++) {
        __t.sim(1);
        const P = LINE.places.filter(p => p.of === JOURNEY.route && p.x > TRAIN.st.x).sort((a, b) => a.x - b.x);
        for (let j = 1; j < P.length; j++) {
          if (P[j].km < P[j - 1].km - 1e-6) out.bad.push([q, k, 'order'].join());
          if (P[j].x - P[j].half < P[j - 1].x + P[j - 1].half - 160)
            out.bad.push([q, k, 'over', P[j - 1].id, P[j].id].join());
        }
        if (!(JOURNEY.st.km <= JOURNEY.route.length + 1e-6)) out.bad.push([q, k, 'km'].join());
      }
    }
    return out;
  });
  expect(r.bad).toEqual([]);
  expect(r.joined).toBeGreaterThan(2);
});

for (const [name, width, height] of [
  ['upright', 390, 844],
  ['on its side', 844, 390],
])
  test(`a phone ${name}: everything within the screen, large enough for a finger; the train in the picture`, async ({
    wp,
  }) => {
    await wp.page.setViewportSize({ width, height });
    await wp.boot({ query: 'hour=12&ts=20&from=Moscow,RU&train=soviet:express:6' });
    const r = await wp.eval(() => {
      const out = { bad: [] },
        box = q => document.querySelector(q).getBoundingClientRect(),
        look = (at, l) => {
          for (const q of l) {
            const b = box(q);
            if (!(b.width > 0) || b.left < -1 || b.top < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1)
              out.bad.push([at, q, b.left, b.top, b.right, b.bottom].map(v => (v.toFixed ? Math.round(v) : v)).join());
          }
        },
        press = q => document.querySelector(q).click();
      JOURNEY.go(WORLD.byName('Berlin', 'DE').id);
      __t.sim(30);
      HUD.update(true);
      STRIP.draw(true);
      look('scene', ['#hud', '#strip', '#f-next', '#f-clock', '#mapbtn', '#trainbtn', '#bookbtn', '#gear']);
      out.finger = ['#mapbtn', '#trainbtn', '#bookbtn', '#gear'].map(q => Math.min(box(q).width, box(q).height));
      // (the locomotive from end to end, over the buttons)
      const v = TRAIN.vehicles()[0],
        at = d => new THREE.Vector3(TRAIN.head() + d, LAND.RAIL_Y, LAND.TRACKS.ours).project(CAM.view);
      out.train = [at(-v.length).x, at(0).x, (1 - at(0).y) / 2];
      press('#mapbtn');
      MAP.ask(WORLD.byName('Kyiv', 'UA').id);
      look('map', ['#ask', '#pad [data-pad=in]', '#halves', '#mapbtn']);
      press('#ask [data-act=no]');
      press('#mapbtn');
      press('#trainbtn');
      press('#depot .car');
      look('depot', ['#depot .tabs', '#depot .row', '#depot .tabs button:last-child']);
      out.wide = document.querySelector('#depot .book').scrollWidth <= innerWidth + 1;
      press('#depot [data-act=close]');
      press('#bookbtn');
      look('log', ['#book', '#book .h button:last-child']);
      return out;
    });
    expect(r.bad).toEqual([]);
    expect(Math.min(...r.finger)).toBeGreaterThanOrEqual(44);
    expect(r.train[0]).toBeGreaterThan(-1);
    expect(r.train[1]).toBeLessThan(0.8);
    expect(r.train[2]).toBeLessThan((height - 60) / height);
    expect(r.wide).toBe(true);
  });

test('a long name is on the flaps whole: on narrower ones, or a part after another', async ({ wp }) => {
  await wp.boot({ query: 'hour=12&from=Moscow,RU&weather=clear' });
  const r = await wp.eval(() => {
    const out = {},
      width = () => document.getElementById('b-next').getBoundingClientRect().width,
      names = [...WORLD.cities, ...Object.values(WORLD.countries)].map(c => c.name);
    // (nothing of a name is lost, no part is wider than the flaps)
    out.lost = names.filter(n => HUD.leaves(n).join('').replace(/ /g, '') !== n.replace(/ /g, ''));
    out.wide = names.filter(n => HUD.leaves(n).some(p => p.length > 18 || !p));
    const show = name => {
      const c = WORLD.cities[JOURNEY.origin()],
        was = c.name;
      c.name = name;
      HUD.flip(100);
      HUD.update(true);
      const seen = [HUD.rows().next];
      for (let t = 100; t < 112; t += 0.05) {
        HUD.flip(t);
        HUD.update();
        if (!HUD.turning() && HUD.rows().next !== seen.at(-1)) seen.push(HUD.rows().next);
      }
      c.name = was;
      return [seen, Math.round(width())];
    };
    out.short = show('Kazan');
    out.mid = show('Saint Petersburg');
    out.long = show('Santiago de los Caballeros');
    return out;
  });
  expect(r.lost).toEqual([]);
  expect(r.wide).toEqual([]);
  expect(r.short[0]).toEqual(['KAZAN']);
  expect(r.mid[0]).toEqual(['SAINT PETERSBURG']);
  expect(r.long[0].slice(0, 3)).toEqual(['SANTIAGO DE LOS', 'CABALLEROS', 'SANTIAGO DE LOS']);
  // (the bar stays as wide as it is)
  expect(Math.abs(r.mid[1] - r.short[1])).toBeLessThan(3);
  expect(Math.abs(r.long[1] - r.short[1])).toBeLessThan(3);
});

test('the loading screen names the journey, and its window leaves nothing of itself in a picture of any shape', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=12&from=Moscow,RU' });
  const r = await wp.eval(() => {
    const n = document.getElementById('splash');
    return { off: n.classList.contains('off'), said: n.querySelector('.s').textContent };
  });
  expect(r).toEqual({ off: true, said: 'Moscow' });
  for (const [width, height] of [
    [1280, 720],
    [1920, 1200],
    [2560, 1080],
    [2560, 720],
    [1080, 1920],
    [390, 844],
    [844, 390],
  ]) {
    await wp.page.setViewportSize({ width, height });
    const out = await wp.eval(() => {
      const n = document.getElementById('splash'),
        w = n.querySelector('.win'),
        box = e => e.getBoundingClientRect();
      n.hidden = false;
      n.style.cssText = 'display:flex';
      w.style.transition = 'none';
      // (all of it is in the picture before)
      n.classList.remove('off');
      const a = box(w),
        t = box(n.querySelector('.words')),
        whole = a.left > 0 && a.top > 0 && a.right < innerWidth && t.bottom < innerHeight;
      n.classList.add('off');
      // (the hole: the window less its frame's shadow and its corners)
      const b = box(w),
        c = b.height * 0.05;
      return [whole, b.left + c < 0 && b.top + c < 0 && b.right - c > innerWidth && b.bottom - c > innerHeight];
    });
    expect([width, height, ...out]).toEqual([width, height, true, true]);
  }
});

test('the books by night are of one light, a little darker than by day: on a phone and on a desk', async ({ wp }) => {
  await wp.boot({ query: 'hour=23&from=Moscow,RU' });
  for (const [width, height] of [
    [390, 844],
    [1280, 720],
  ]) {
    await wp.page.setViewportSize({ width, height });
    const r = await wp.eval(() => {
      __t.sim(2);
      HUD.update(true);
      BOOK.open(true, null, 'atlas');
      const c = getComputedStyle(document.getElementById('book'), '::after');
      return [c.backgroundImage, c.backgroundColor, +c.opacity > 0.9];
    });
    expect(r).toEqual(['none', 'rgb(204, 198, 188)', true]);
  }
});

test('the taskbar’s room: in Wallpaper Engine all that is read or pressed ends above it, the picture does not', async ({
  wp,
}) => {
  await wp.boot({ we: true, query: 'from=Moscow,RU' });
  const r = await wp.eval(() => {
    __t.props({ taskbar: 48 });
    const foot = q => innerHeight - document.querySelector(q).getBoundingClientRect().bottom,
      out = { scene: foot('#c') };
    HUD.mapView('full');
    out.map = foot('#map');
    out.pad = foot('#pad .arrows') >= 48;
    HUD.mapView('back');
    BOOK.open(true, null, 'atlas');
    out.book = foot('#book') >= 48;
    BOOK.open(false);
    DEPOT.open(true);
    // (its paper goes on under the taskbar, what is on the paper does not)
    out.paper = foot('#depot .book');
    out.pages = foot('#depot .two') >= 48;
    DEPOT.open(false);
    __t.props({ taskbar: 0 });
    HUD.mapView('full');
    out.none = foot('#map');
    return out;
  });
  expect(r).toEqual({ scene: 0, map: 48, pad: true, book: true, paper: 0, pages: true, none: 0 });
});

/* a speed that is offered no more (240× went before the release): whoever has it kept runs at the fastest left */
test('a kept journey speed that is gone from the settings becomes the fastest there is', async ({ wp }) => {
  await wp.boot();
  const offered = await wp.eval(() => {
    STORE.set('settings', { timescale: '240' });
    return WE_PROPERTIES.timescale.options.map(o => +o.value);
  });
  expect(Math.max(...offered)).toBe(60);
  await wp.boot();
  expect(await wp.eval(() => CFG.timeScale)).toBe(60);
  await wp.page.click('#gear');
  expect(await wp.page.locator('#set-timescale').inputValue()).toBe('60');
});

test('a city’s card says as long as the bar does once the train is on its way there', async ({ wp }) => {
  await wp.boot({ query: 'ts=1&from=Warsaw,PL' });
  const r = await wp.eval(() => {
    const out = [];
    for (const [n, c] of [
      ['Rome', 'IT'],
      ['Istanbul', 'TR'],
      ['Moscow', 'RU'],
    ]) {
      const to = WORLD.byName(n, c).id,
        p = JOURNEY.plan(to);
      MAP.ask(to);
      const said = document.querySelector('#ask .w').textContent;
      JOURNEY.go(to);
      const rt = JOURNEY.route;
      out.push({
        n,
        plan: p.hours,
        bar: JOURNEY.eta(),
        borders: p.borders - rt.events.filter(e => e.kind === 'border').length,
        said: said.startsWith(fmtKm(rt.length)),
      });
      // (back where it was: asked for from Warsaw again)
      JOURNEY.st.phase = 'idle';
      JOURNEY.st.km = 0;
      STORE.set('journey.E', null);
      JOURNEY.load(WORLD.byName('Warsaw', 'PL').id);
    }
    return out;
  });
  for (const q of r) {
    expect(q, q.n).toMatchObject({ borders: 0, said: true });
    expect(Math.abs(q.plan - q.bar), `${q.n}: ${q.plan} ${q.bar}`).toBeLessThan(0.4);
  }
});

test('the card of the city it stands in and of one ahead; of one in the other half of the world', async ({ wp }) => {
  await wp.boot({ query: 'ts=20' });
  const r = await wp.eval(() => {
    const card = id => {
      MAP.ask(id);
      const el = document.getElementById('ask'),
        go = el.querySelector('[data-act="go"]');
      return { w: el.querySelector('.w').textContent, go: go.hidden ? '' : go.textContent };
    };
    const at = card(JOURNEY.st.to);
    JOURNEY.go(WORLD.byName('Novosibirsk', 'RU').id);
    for (let i = 0; i < 200 && !(JOURNEY.st.phase === 'run' && JOURNEY.st.km > 5); i++) __t.sim(1);
    const next = JOURNEY.route.events.find(e => e.kind === 'city' && e.km > JOURNEY.st.km + 1).city,
      ahead = card(next),
      far = card(WORLD.byName('Chicago', 'US').id);
    document.querySelector('#ask [data-act="go"]').click();
    const there = { hemi: CFG.hemi, map: document.body.dataset.map, shown: !document.getElementById('ask').hidden };
    return { at, ahead, far, there };
  });
  expect(r.at).toEqual({ w: 'The train is here', go: '' });
  expect(r.ahead.w).toMatch(/^\d+ km · /);
  expect(r.ahead.go).toBe('Go there');
  expect(r.far.w).toContain('other half');
  expect(r.far.go).toBe('Switch to the West');
  expect(r.there).toEqual({ hemi: 'W', map: 'full', shown: true });
});

test('sent elsewhere at a border: the trip ends at the next city, and goes on in time made up as well', async ({
  wp,
}) => {
  await wp.boot({ query: 'ts=20&from=Warsaw,PL' });
  const r = await wp.eval(() => {
    const id = (n, c) => WORLD.byName(n, c).id,
      js = JOURNEY.st;
    JOURNEY.go(id('Moscow', 'RU'));
    for (let i = 0; i < 4000 && !JOURNEY.border; i++) JOURNEY.advance(10);
    const next = JOURNEY.route.events.find(e => e.kind === 'city' && e.km > js.km);
    JOURNEY.go(id('Kyiv', 'UA'));
    HUD.update(true);
    STRIP.draw(true);
    const out = {
      pending: js.pendingTo === id('Kyiv', 'UA'),
      to: js.to === next.city,
      end: JOURNEY.end === next.km && next.km < JOURNEY.route.length,
      left: HUD.said().left,
      name: WORLD.cities[next.city].name,
      eta: JOURNEY.eta() < 24,
    };
    JOURNEY.advance(6 * 3600);
    out.on = { to: js.to === id('Kyiv', 'UA'), pending: js.pendingTo, from: js.from === next.city };
    return out;
  });
  expect(r).toMatchObject({ pending: true, to: true, end: true, eta: true });
  expect(r.left).toContain(`to ${r.name}, then Kyiv`);
  expect(r.on).toEqual({ to: true, pending: undefined, from: true });
});

test('a destination that waits is not taken over into the other half of the world', async ({ wp }) => {
  await wp.boot();
  const r = await wp.eval(() => {
    JOURNEY.save();
    STORE.set('journey.W', {
      ...STORE.get('journey.E'),
      from: WORLD.byName('Chicago', 'US').id,
      to: WORLD.byName('Denver', 'US').id,
      pendingTo: undefined,
    });
    JOURNEY.st.pendingTo = WORLD.byName('Paris', 'FR').id;
    setHemi('W');
    return [CFG.hemi, JOURNEY.st.pendingTo === undefined];
  });
  expect(r).toEqual(['W', true]);
});

test('two pages of one storage: one writes, the other looks on and reads anew when it has gone', async ({ wp }) => {
  await wp.boot();
  const r = await wp.eval(() => {
    let again = 0;
    STORE.again = () => again++;
    const km = v => {
        JOURNEY.st.km = v;
        JOURNEY.save();
        return STORE.get('journey.E').km;
      },
      out = { mine: km(1) };
    // another page came while this one was hidden, and writes
    STORE.set('owner', { id: 'other', t: Date.now() });
    out.guest = km(2);
    STORE.set('owner', { id: 'other', t: Date.now(), gone: 1 });
    out.gone = [km(3), again];
    // (one that has written nothing since this page read the log: this one takes over)
    STORE.was = STORE.mark();
    out.over = [km(4), again, STORE.get('owner').id === STORE.me];
    // (hidden: the next may write at once)
    STORE.leave();
    out.left = STORE.get('owner').gone;
    out.back = [km(5), STORE.get('owner').gone];
    return out;
  });
  expect(r).toEqual({ mine: 1, guest: 1, gone: [1, 1], over: [4, 1, true], left: 1, back: [5, undefined] });
});

test('where to go is asked for in a browser; Wallpaper Engine’s train goes on by itself', async ({ wp }) => {
  await wp.page.setViewportSize({ width: 390, height: 844 });
  await wp.boot();
  const hint = wp.page.locator('#hint');
  await wp.sim(1);
  await wp.eval(() => HUD.update(true));
  await expect(hint).toBeVisible();
  await hint.click();
  expect(await wp.eval(() => document.body.dataset.map)).toBe('full');
  await expect(hint).toBeHidden();
  // one large screen at a time: the log would lie over the map
  const r = await wp.eval(() => {
    const open = id => !document.getElementById(id).hidden;
    BOOK.open(true);
    const a = [open('book'), document.body.dataset.map];
    document.getElementById('mapbtn').click();
    const b = [open('book'), document.body.dataset.map];
    document.getElementById('mapbtn').click();
    BOOK.open(true);
    document.getElementById('gear').click();
    return {
      a,
      b,
      c: [open('book'), open('settings')],
      about: document.querySelector('#settings .about').href,
      auto: CFG.autoNext,
    };
  });
  expect(r).toEqual({
    a: [true, 'mini'],
    b: [false, 'full'],
    c: [false, true],
    about: 'https://github.com/wladbelsky/Sleeper#credits',
    auto: false,
  });
});

test('in Wallpaper Engine the next destination is chosen by itself, and its frame limit outlives a reload', async ({
  wp,
}) => {
  await wp.boot({ we: true });
  await wp.eval(() => window.wallpaperPropertyListener.applyGeneralProperties({ fps: 25 }));
  await wp.page.reload();
  await wp.page.waitForFunction(() => typeof shadersReady !== 'undefined' && shadersReady, null, { timeout: 120000 });
  const r = await wp.eval(() => {
    __t.sim(4);
    return { fps: FRAME.fps, auto: CFG.autoNext, on: JOURNEY.st.to !== JOURNEY.st.from };
  });
  expect(r).toEqual({ fps: 25, auto: true, on: true });
});

test('where next? three offers on the full map while the train stands at a trip’s end: near, far, and one to see', async ({
  wp,
}) => {
  await wp.boot({ query: 'from=Vienna,AT' });
  const r = await wp.eval(() => {
    const id = (n, c) => WORLD.byName(n, c).id,
      box = document.getElementById('offers'),
      here = WORLD.cities[id('Vienna', 'AT')],
      far = q => WORLD.gcKm(here.lat, here.lon, WORLD.cities[q.id].lat, WORLD.cities[q.id].lon),
      a = OFFERS.list(),
      out = { hidden: box.hidden, kinds: a.map(q => q.kind), km: a.map(far), same: OFFERS.list() === a };
    out.sight = [!!LANDMARKS.of(WORLD.cities[a[2].id]), LANDMARKS.seen(WORLD.cities[a[2].id]), a[2].what];
    HUD.mapView('full');
    out.rows = [...box.querySelectorAll('[data-city] b')].map(b => b.textContent);
    out.names = a.map(q => WORLD.cities[q.id].name);
    // an award that is begun: its next city
    LOG.stop(id('Paris', 'FR'), false, 1, Date.now(), []);
    const b = OFFERS.list();
    out.award = [b[2].kind, b[2].what, ['Lyon', 'Marseille', 'Bordeaux'].includes(WORLD.cities[b[2].id].name)];
    // a click asks, as a click on the city would; the train on its way: no more offers
    HUD.update(true);
    // (its heading folds it up, for good; and down again)
    const rows = () => [...box.querySelectorAll('[data-city]')].filter(b => b.offsetParent).length;
    box.querySelector('.h').click();
    out.folded = [rows(), STORE.get('offers')];
    box.querySelector('.h').click();
    out.open = [rows(), STORE.get('offers')];
    box.querySelector('[data-city]').click();
    out.asked = document.querySelector('#ask .t').textContent.startsWith(WORLD.cities[b[0].id].name);
    document.querySelector('#ask [data-act="go"]').click();
    out.to = JOURNEY.st.to === b[0].id;
    HUD.mapView('full');
    HUD.update(true);
    out.under = box.hidden;
    return out;
  });
  expect(r.hidden).toBe(true);
  expect(r.kinds).toEqual(['near', 'far', 'see']);
  expect(r.same).toBe(true);
  expect(r.km[0]).toBeGreaterThan(150);
  expect(r.km[0]).toBeLessThan(700);
  expect(r.km[1]).toBeGreaterThan(2000);
  expect(r.sight.slice(0, 2)).toEqual([true, false]);
  expect(r.sight[2]).toMatch(/^[^a-z]/);
  expect(r.rows).toEqual(r.names);
  expect(r.award).toEqual(['award', 'The grand tour', true]);
  expect(r).toMatchObject({ folded: [0, 0], open: [3, 1], asked: true, to: true, under: true });
});

test('a city with a landmark wears a crown: golden once it was seen; its name on the city’s card', async ({ wp }) => {
  await wp.boot({ query: 'from=Vienna,AT' });
  const r = await wp.eval(() => {
    const c = WORLD.byName('Paris', 'FR'),
      drawn = [],
      crown = LANDMARKS.crown,
      count = () => {
        drawn.length = 0;
        LANDMARKS.crown = (g, x, y, k, col, edge) => (
          drawn.push([col, Math.round(x), Math.round(y)].join()),
          crown(g, x, y, k, col, edge)
        );
        MAP.rebuild();
        MAP.settle();
        MAP.draw();
        // (the map may be drawn more than once)
        return [new Set(drawn).size > 40, [...new Set(drawn)].filter(q => q.startsWith('#ffd257')).length];
      },
      card = () => {
        MAP.ask(c.id);
        const l = document.querySelector('#ask .l');
        return [l.textContent, l.classList.contains('seen')];
      };
    LOG.S.sights.clear();
    HUD.mapView('full');
    const out = { a: count(), b: card() };
    LOG.sight(LANDMARKS.of(c));
    out.c = count();
    out.d = card();
    MAP.ask(WORLD.byName('Lyon', 'FR').id);
    out.none = document.querySelector('#ask .l').textContent;
    LANDMARKS.crown = crown;
    // (every one has a name to be written)
    out.named = Object.values(LANDMARKS.BY).every(n => INFRA.DEFS[n].title);
    return out;
  });
  expect(r).toEqual({
    a: [true, 0],
    b: ['Eiffel Tower', false],
    c: [true, 1],
    d: ['Eiffel Tower', true],
    none: '',
    named: true,
  });
});

test('a stop in a landmark’s city counts as having seen it, in time made up too; no ring shows through a crown', async ({
  wp,
}) => {
  await wp.boot({ query: 'from=Vienna,AT' });
  const r = await wp.eval(() => {
    const c = WORLD.byName('Berlin', 'DE'),
      out = { start: LANDMARKS.seen(WORLD.byName('Vienna', 'AT')), before: LANDMARKS.seen(c) };
    HUD.mapView('full');
    MAP.ask(c.id);
    MAP.settle();
    // (whatever is drawn round that city's middle is a crown's path, never a whole circle)
    const g = document.getElementById('map').getContext('2d'),
      arc = g.arc,
      [px, py] = MAP.cityScreen(c.id);
    let rings = 0;
    g.arc = function (x, y, rad, a, b) {
      const k = this.canvas.width / this.canvas.clientWidth;
      if (Math.hypot(x / k - px, y / k - py) < 1 && Math.abs(b - a) > 6) rings++;
      return arc.apply(this, arguments);
    };
    MAP.draw();
    delete g.arc;
    out.rings = rings;
    JOURNEY.go(c.id);
    JOURNEY.advance(30 * 3600);
    out.at = JOURNEY.st.phase === 'arrived' && JOURNEY.st.to === c.id;
    out.after = LANDMARKS.seen(c);
    return out;
  });
  expect(r).toEqual({ start: true, before: false, rings: 0, at: true, after: true });
});

test('on a phone the map comes as near as on a desk: cities that stand close can be hit, one by one', async ({
  wp,
}) => {
  await wp.page.setViewportSize({ width: 390, height: 844 });
  await wp.boot({ query: 'from=Vienna,AT' });
  const r = await wp.eval(() => {
    HUD.mapView('full');
    const id = (n, c) => WORLD.byName(n, c).id,
      // (the Ruhr: the closest great cities there are)
      A = id('Essen', 'DE'),
      apart = () => {
        const [x, y] = MAP.cityScreen(A);
        return Math.min(
          ...WORLD.cities
            .filter(c => c.hemi === 'E' && c.id !== A)
            .map(c => MAP.cityScreen(c.id))
            .map(p => Math.hypot(p[0] - x, p[1] - y))
        );
      },
      far = apart();
    MAP.look(WORLD.cities[A].lat, WORLD.cities[A].lon);
    let n = 0;
    for (let z = 0; n < 20 && MAP.view.z > z; n++) {
      z = MAP.view.z;
      document.querySelector('#pad [data-pad="in"]').click();
      MAP.settle();
    }
    return { far, near: apart(), clicks: n };
  });
  expect(r.far).toBeLessThan(2);
  expect(r.near).toBeGreaterThan(20);
  expect(r.clicks).toBeLessThan(8);
});
