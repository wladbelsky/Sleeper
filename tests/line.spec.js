// The line (stage 4): a city of the route is given its metres ahead of the train — its town in stretches, its
// station, the land level under it; the train stands with its nose where the station says; what is behind is let go
const { test, expect } = require('./support/harness');

test('a town round the station the train starts at; it runs to the next, brakes to its platform and stands; the first is let go', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=12&ts=240' });
  const r = await wp.eval(() => {
    const out = {},
      snap = () => ({
        ...LINE.stats(),
        cities: LINE.places.map(p => WORLD.cities[p.city].name),
        // (the towns' own: the country's farmland and villages have theirs — js/country.js)
        zones: LINE.places.filter(p => LAND.zones.includes(p.zone)).length,
      });
    __t.sim(1);
    const p0 = LINE.places[0];
    out.start = {
      ...snap(),
      size: p0.size,
      style: p0.style,
      // the train stands at its platform: the station's middle half a train behind the nose
      nose: TRAIN.st.x - p0.x,
      len: TRAIN.length(),
      flat: [LAND.height(p0.x, -200), LAND.height(p0.x + 300, -500), LAND.height(p0.x - 300, -60)],
      hills: Math.abs(LAND.height(p0.x + p0.half + 3000, -500)) + Math.abs(LAND.height(p0.x - p0.half - 4000, -300)),
      cam: CAM.mode,
      v: TRAIN.st.v,
    };
    JOURNEY.go(WORLD.byName('Saint Petersburg', 'RU').id);
    __t.sim(30);
    out.away = { v: TRAIN.st.v, cam: CAM.mode, stop: LINE.stopX() };
    // on the way: never more built than the camera can come to
    let most = 0;
    for (let k = 0; k < 400 && !(JOURNEY.st.phase === 'arrived' && TRAIN.st.v === 0); k++) {
      __t.sim(2);
      most = Math.max(most, LINE.stats().chunks);
      out.passed = out.passed || LINE.places.some(p => !p.stops);
    }
    __t.sim(8);
    __t.render();
    const px = LINE.places.find(p => WORLD.cities[p.city].name === 'Saint Petersburg');
    out.end = {
      ...snap(),
      most,
      phase: JOURNEY.st.phase,
      v: TRAIN.st.v,
      off: px ? TRAIN.st.x - LINE.stopX() : null,
      inPlatform: px ? Math.abs(TRAIN.st.x - TRAIN.length() / 2 - px.x) : null,
      size: px && px.size,
      cam: CAM.mode,
      units: px && px.units ? px.units.map(u => u.name) : [],
      doors: TRAIN.st.doors,
    };
    out.styles = [
      LINE.styleOf('RU', 'Europe'),
      LINE.styleOf('DE', 'Europe'),
      LINE.styleOf('IT', 'Europe'),
      LINE.styleOf('US', 'North America'),
      LINE.styleOf('PE', 'South America'),
      LINE.styleOf('CN', 'Asia'),
      LINE.styleOf('JP', 'Asia'),
      LINE.styleOf('IN', 'Asia'),
      LINE.styleOf('EG', 'Africa'),
      LINE.styleOf('KE', 'Africa'),
      LINE.styleOf('KZ', 'Asia'),
      LINE.styleOf('AZ', 'Asia'),
      LINE.styleOf('VN', 'Asia'),
      LINE.styleOf('BR', 'South America'),
      LINE.styleOf('MX', 'North America'),
      LINE.styleOf('IE', 'Europe'),
    ];
    // (which side a road keeps to is the country's, where a style is of both)
    out.left = ['VN', 'TH', 'PH', 'SG', 'JP', 'KR', 'CN', 'GB', 'AU', 'US', 'KE', 'DE'].filter(c =>
      ROADS.left(LINE.styleOf(c, 'Asia'), c)
    );
    out.sizes = [2e5, 5e5, 2e6, 9e6].map(LINE.sizeOf);
    return out;
  });
  // at the start: Moscow, a metropolis in the Russian style, its station built, the land level under it
  expect(r.start.cities).toEqual(['Moscow']);
  expect(r.start.size).toBe('metropolis');
  expect(r.start.style).toBe('russian');
  expect(r.start.units).toBeGreaterThan(5);
  expect(r.start.chunks).toBeGreaterThan(2);
  expect(r.start.zones).toBe(1);
  for (const h of r.start.flat) expect(Math.abs(h)).toBeLessThan(0.01);
  expect(r.start.hills).toBeGreaterThan(0.5);
  expect(r.start.cam).toBe('view'); // (Moscow has a landmark to look at)
  expect(r.start.v).toBe(0);
  expect(Math.abs(r.start.nose - Math.min(r.start.len, 400) / 2)).toBeLessThan(1);
  // under way
  expect(r.away.v).toBeGreaterThan(5);
  // at the other end: stopped with its nose on the mark, the camera up, the doors open; Moscow let go
  expect(r.end.phase).toBe('arrived');
  expect(r.end.doors).toBe(1);
  expect(r.end.v).toBe(0);
  expect(Math.abs(r.end.off)).toBeLessThan(0.5);
  expect(r.end.inPlatform).toBeLessThan(1);
  expect(r.end.size).toBe('metropolis');
  expect(r.end.cam).toBe('view');
  expect(r.end.units).toContain('station-hub');
  expect(r.end.cities).not.toContain('Moscow');
  expect(r.end.zones).toBe(r.end.places);
  expect(r.end.most).toBeLessThan(16);
  expect(r.styles).toEqual([
    'russian',
    'northern',
    'mediterranean',
    'american',
    'latin',
    'chinese',
    'japanese',
    'indian',
    'arabian',
    'african',
    'turan',
    'russian',
    'tropical',
    'brazilian',
    'latin',
    'british',
  ]);
  expect(r.left).toEqual(['TH', 'SG', 'JP', 'GB', 'AU', 'KE']);
  expect(r.sizes).toEqual(['town', 'city', 'big', 'metropolis']);
});

test('a goods train stops at the terminal of its cargo, and the cargo changes there by itself; a yard ends in buffer stops', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=12&ts=240&train=soviet:bulk:12&from=Tver,RU' });
  const r = await wp.eval(() => {
    const out = {};
    JOURNEY.go(WORLD.byName('Saint Petersburg', 'RU').id);
    __t.sim(1);
    // (the train stood at Tver when the wallpaper began: nothing happens to its load there)
    out.start = { job: !!LINE.places[0].job, cargo: TRAIN.vehicles().map(v => v.cargo) };
    for (let k = 0; k < 600 && !(JOURNEY.st.phase === 'arrived' && TRAIN.st.v === 0); k++) __t.sim(2);
    const p = LINE.places.find(q => WORLD.cities[q.city].name === 'Saint Petersburg');
    __t.sim(1);
    const wag = TRAIN.vehicles().filter(v => v.def.kind === 'freight'),
      mid = TRAIN.st.x - p.x - (wag[0].mesh.position.x + wag[wag.length - 1].mesh.position.x) / -2;
    out.at = {
      term: p.lay.term,
      rows: p.lay.rows.map(r => [
        r.kind,
        Math.round(r.x0),
        Math.round(r.x1),
        r.units.map(u => u.name + ':' + u.variant),
      ]),
      job: !!p.job,
      doors: TRAIN.st.doors,
      board: BOARD.text(),
      ops: p.job ? p.job.ops.length : 0,
      loads: wag.map(v => v.load),
      // the middle of the wagons against the middle of the terminal
      off: p.lay.term
        ? Math.abs(
            TRAIN.st.x -
              p.x +
              (wag[0].mesh.position.x + wag[wag.length - 1].mesh.position.x) / 2 -
              (p.lay.term.x0 + p.lay.term.x1) / 2
          )
        : null,
      clear: p.o.clear.length,
      buffers: (p.units || []).filter(u => u.name === 'track-buffer').length,
      people: (p.units || []).filter(u => u.name === 'station-people').length,
    };
    __t.sim(25);
    out.mid = { loads: wag.map(v => v.load ?? 1), work: p.units.find(u => u.row === 'terminal').st.work };
    __t.sim(30);
    __t.render();
    out.end = {
      job: !!p.job,
      loads: wag.map(v => v.load ?? 1),
      list: TRAIN.list().map(v => v.cargo),
      kept: ((STORE.get('train') || {}).custom || []).map(v => v.cargo),
      err: __t.glError ? __t.glError() : 0,
    };
    // every place's yard: what ends there ends in a buffer stop, and nothing of a row lies over another
    out.overlap = LINE.places.some(q =>
      q.lay.rows.some((a, i) => q.lay.rows.some((b, j) => j > i && a.x0 < b.x1 - 1 && b.x0 < a.x1 - 1))
    );
    return out;
  });
  expect(r.start.job).toBe(false);
  expect(new Set(r.start.cargo.filter(Boolean)).size).toBe(1);
  // a bulk loader where the wagons stand, a unit for every 100 m of them
  expect(r.at.term.kind).toBe('bulk');
  expect(r.at.term.cargo).toBe(r.start.cargo.find(Boolean));
  expect(r.at.off).toBeLessThan(2);
  expect(r.at.job).toBe(true);
  expect(r.at.doors, 'coal is not loaded through doors').toBe(0);
  // (a goods train is not on the passengers' board)
  expect(r.at.board.join()).not.toMatch(/ARR/);
  expect(r.at.ops).toBe(12);
  // (a throat clears in steps)
  expect(r.at.clear).toBeGreaterThanOrEqual(r.at.rows.length);
  expect(r.overlap).toBe(false);
  // half-way: the first wagons are empty, the last still full, the terminal at work
  expect(r.mid.loads[0]).toBeLessThan(0.05);
  expect(r.mid.loads[11]).toBe(1);
  expect(r.mid.work).toBeGreaterThan(1);
  // done: every wagon empty, and so the train is kept
  expect(r.end.job).toBe(false);
  for (const l of r.end.loads) expect(l).toBe(0);
  expect(r.end.list.filter(c => c === 'none').length).toBe(12);
  expect(r.end.kept).toEqual(r.end.list);
  console.log(JSON.stringify(r.at.rows));
});

test('empty wagons are loaded at their terminal; a train changed on the way has the station ahead laid anew', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=12&ts=240&train=soviet:express:9&from=Tver,RU' });
  const r = await wp.eval(() => {
    const out = {};
    JOURNEY.go(WORLD.byName('Saint Petersburg', 'RU').id);
    __t.sim(20);
    for (let k = 0; k < 600 && !LINE.places.some(q => WORLD.cities[q.city].name === 'Saint Petersburg'); k++)
      __t.sim(2);
    const p = LINE.places.find(q => WORLD.cities[q.city].name === 'Saint Petersburg');
    out.before = { term: p.lay.term, sig: p.lay.sig };
    // on the way: a goods train of empty flats and gondolas
    TRAIN.set({
      custom: [
        { name: 'sov-freight-diesel' },
        ...Array.from({ length: 8 }, (_, i) => ({ name: i < 6 ? 'sov-flat' : 'sov-gondola', cargo: 'none' })),
      ],
    });
    out.after = {
      term: p.lay.term && p.lay.term.kind,
      changed: p.lay.sig !== out.before.sig,
      geo: __t.geometries ? 0 : 0,
    };
    for (let k = 0; k < 600 && !(JOURNEY.st.phase === 'arrived' && TRAIN.st.v === 0); k++) __t.sim(2);
    __t.sim(56);
    __t.render();
    out.end = {
      cargo: TRAIN.vehicles()
        .filter(v => v.def.kind === 'freight')
        .map(v => v.cargo),
      loads: TRAIN.vehicles().map(v => v.load ?? 1),
      off: Math.abs(TRAIN.st.x - LINE.stopX()),
    };
    return out;
  });
  expect(r.before.term).toBe(null);
  expect(r.after.term).toBe('container');
  expect(r.after.changed).toBe(true);
  expect(r.end.off).toBeLessThan(0.5);
  // the six flats carry containers now (or what else a container terminal deals in), the gondolas are as they were
  for (const c of r.end.cargo.slice(0, 6)) expect(c).toMatch(/^c\d/);
  expect(r.end.cargo.slice(6)).toEqual(['none', 'none']);
  for (const l of r.end.loads) expect(l).toBe(1);
});

test('a city of its own landmark: it stands behind the town, only what is low before it, parks and low houses by turns down the middle; let go behind the train', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=12&ts=240&from=Paris,FR' });
  const r = await wp.eval(() => {
    CFG.autoNext = true;
    const p = LINE.places[0],
      s = p.sight,
      eye = { x: s.x, y: 19.7, z: 132 },
      out = {
        lost: Object.keys(LANDMARKS.BY).filter(k => !WORLD.cities.some(c => c.name + '|' + c.cc === k)),
        name: p.landmark,
        there: p.mark && [p.mark.mesh.position.x - s.x, p.mark.mesh.position.z + s.d],
        cam: CAM.mode,
        d: s.d,
        h: s.h,
        parks: 0,
        homes: 0,
        over: [],
        inPark: [],
      };
    for (let i = Math.floor((s.x - 300) / 100); i <= Math.floor((s.x + 300) / 100); i++) {
      const q = CITY.plan(p.o, i);
      if (!q) continue;
      const all = [
        ...q.items.map(t => ({
          n: 'town-' + p.o.style,
          v: t.kind,
          x0: (t.x0 + t.x1) / 2 + i * 100,
          z: t.front,
          s: 1,
        })),
        ...q.dress.map(t => ({ n: t.name, v: t.variant, x0: t.x, z: t.z, s: t.s })),
      ];
      for (const t of all) {
        if (t.n === 'town-park') out.parks++;
        if (t.v === 'lane' || t.v === 'track' || t.z > s.d - s.front) continue;
        // the ray from the camera, level with the landmark, over this thing's top: how high it meets the landmark
        const top = CITY.topOf(t.n, t.v) * t.s,
          k = (eye.z + t.z) / (eye.z + s.d),
          at = eye.y + (top - eye.y) / k;
        if (Math.abs(t.x0 - s.x) < (s.w / 2) * k && at > s.h * 0.3) out.over.push([t.n, t.v, Math.round(at)]);
      }
      // a house in the park's way stands in no park
      for (const t of all)
        if (Math.abs(t.x0 - s.x) < 15 && /^town-(far|[a-z]+)$/.test(t.n) && !/park|cross|fence|garden/.test(t.n)) {
          if (t.v === 'lane' || t.v === 'track') continue;
          out.homes++;
          if (all.some(q => q.n === 'town-park' && Math.abs(q.x0 - s.x) < 30 && q.z + 8 > t.z && q.z - 8 < t.z + 6))
            out.inPark.push([t.n, t.v, Math.round(t.z)]);
        }
    }
    JOURNEY.go(WORLD.byName('Reims', 'FR').id);
    for (let k = 0; k < 600 && LINE.places.includes(p); k++) __t.sim(1);
    __t.render();
    out.gone = !LINE.places.includes(p) && !p.mark && !LAND.zones.includes(p.open);
    return out;
  });
  expect(r.lost).toEqual([]);
  expect(r.name).toBe('landmark-eiffel');
  expect(r.there).toEqual([0, 0]);
  expect(r.cam).toBe('view');
  expect(r.d).toBeGreaterThan(r.h * 8);
  expect(r.parks).toBeGreaterThan(5);
  expect(r.homes).toBeGreaterThan(2);
  expect(r.over).toEqual([]);
  expect(r.inPark).toEqual([]);
  expect(r.gone).toBe(true);
});

for (const c of ['Moscow,RU', 'Tver,RU', 'Lyon,FR', 'Samara,RU'])
  test(
    'a station’s own tracks run back into the line at one end at the least; elsewhere every one ends in a buffer stop: ' +
      c,
    async ({ wp }) => {
      await wp.boot({ query: 'hour=12&from=' + c });
      const g = await wp.eval(() => {
        const p = LINE.places[0],
          s = p.lay.rows.find(r => r.kind === 'station'),
          pairs = INFRA.DEFS[s.units[0].name].pairs || 0,
          own = pairs ? STATION.lines(pairs) : [],
          th = p.lay.rows.filter(r => r.kind === 'throat'),
          stops = p.units.filter(u => u.name === 'track-buffer').map(u => [u.mesh.position.x, u.mesh.position.z]),
          at = x => own.filter(z => stops.some(q => Math.abs(q[0] - x) < 5 && Math.abs(q[1] - z) < 0.05)).length;
        return {
          city: WORLD.cities[p.city].name,
          pairs,
          west: th.some(r => Math.abs(r.x1 - s.x0) < 0.01) ? 'throat' : at(s.x0),
          east: th.some(r => Math.abs(r.x0 - s.x1) < 0.01) ? 'throat' : at(s.x1),
        };
      });
      console.log(JSON.stringify(g));
      expect(g.city).toBe(c.split(',')[0]);
      expect(g.pairs).toBeGreaterThan(0);
      expect([g.west, g.east]).toContain('throat');
      for (const e of [g.west, g.east]) if (e !== 'throat') expect(e).toBe(2 * g.pairs);
    }
  );

test('the doors: open while the train stands at a station, shut before it moves; a van’s while it is loaded', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=12&ts=60&from=Vienna,AT&train=european:express:7' });
  const r = await wp.eval(() => {
    const out = { ajar: 0 };
    __t.sim(4);
    out.start = TRAIN.st.doors;
    JOURNEY.go(WORLD.byName('Budapest', 'HU').id);
    for (let i = 0; i < 400; i++) {
      __t.sim(0.1);
      if (TRAIN.st.v > 0) out.ajar = Math.max(out.ajar, TRAIN.st.doors);
    }
    out.away = [TRAIN.st.v > 1, TRAIN.st.doors];
    return out;
  });
  expect(r).toEqual({ start: 1, ajar: 0, away: [true, 0] });
  await wp.boot({ query: 'hour=12&ts=240&from=Vienna,AT&train=european:box:10' });
  const g = await wp.eval(() => {
    TRAIN.set({ custom: ['eur-electric', ...Array(9).fill('eur-van')].map(name => ({ name })) });
    const out = { most: 0, kind: null, start: (__t.sim(4), TRAIN.st.doors) };
    JOURNEY.go(WORLD.byName('Budapest', 'HU').id);
    for (let i = 0; i < 3000 && !(JOURNEY.st.phase === 'arrived' && LINE.standing()); i++) __t.sim(0.25);
    for (let i = 0; i < 40; i++) {
      __t.sim(0.25);
      out.kind = LINE.job() || out.kind;
      out.most = Math.max(out.most, TRAIN.st.doors);
    }
    return out;
  });
  expect(g).toEqual({ start: 0, kind: 'goods', most: 1 });
});

test('nothing of a town is laid anew before one’s eyes: from Tula by Podolsk and Moscow at 20×', async ({ wp }) => {
  test.setTimeout(420000);
  await wp.boot({ query: 'from=Tula,RU&ts=20&train=soviet:express:9' });
  const r = await wp.eval(() => {
    const moscow = WORLD.byName('Moscow', 'RU').id,
      out = { gone: [], changed: [], stood: false, passed: false };
    JOURNEY.go(WORLD.byName('Saint Petersburg', 'RU').id);
    for (const c of [WORLD.byName('Podolsk', 'RU').id, moscow]) if (!JOURNEY.calls(c)) JOURNEY.halt(c);
    out.calls = JOURNEY.calls(moscow);
    out.way = JOURNEY.route.events
      .filter(e => e.kind === 'city')
      .map(e => WORLD.cities[e.city].name)
      .slice(0, 9);
    let was = new Map(),
      sig = new Map();
    for (let i = 0; i < 20 * 60 * 20 && !out.passed; i++) {
      __t.sim(0.05);
      const cx = CAM.view.position.x + ORIGIN.x,
        now = new Map();
      for (const p of LINE.places) {
        if (p.border) continue;
        // (400 m a stretch: those the camera has before it)
        for (const [k, c] of p.chunks)
          if (p.x + (k + 1) * 400 > cx - 500 && p.x + k * 400 < cx + 900) now.set(p.id + ':' + k, c);
        if (Math.abs(p.x - cx) < 1500 && p.units) {
          if (sig.has(p.id) && sig.get(p.id) !== p.lay.sig) out.changed.push([p.id, i]);
          sig.set(p.id, p.lay.sig);
        }
        if (p.id === moscow && TRAIN.st.v < 0.01 && Math.abs(TRAIN.st.x - p.x) < 300) out.stood = true;
        if (p.id === moscow && out.stood && TRAIN.st.x - p.x > 1500) out.passed = true;
      }
      for (const k of was.keys()) {
        const [id, n] = k.split(':').map(Number),
          p = LINE.places.find(q => q.id === id);
        if (p && !p.chunks.has(n) && p.x + (n + 1) * 400 > cx - 500 && p.x + n * 400 < cx + 900) out.gone.push([k, i]);
      }
      was = now;
    }
    return out;
  });
  expect(r.way).toContain('Podolsk');
  expect(r.calls).toBe(true);
  expect(r.stood).toBe(true);
  expect(r.gone).toEqual([]);
  expect(r.changed).toEqual([]);
});

test('a click on a city of the line strip: the train is to stop there, another click: not any more', async ({ wp }) => {
  test.setTimeout(300000);
  await wp.page.setViewportSize({ width: 1600, height: 900 });
  await wp.boot({ query: 'from=Moscow,RU&ts=60' });
  const first = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Novosibirsk', 'RU').id);
    __t.sim(40);
    HUD.update(true);
    STRIP.draw(true);
    // the third city ahead that is no stop yet
    const n = STRIP.nodes().filter(q => q.ev.kind === 'city' && q.km > JOURNEY.st.km + 1 && !q.stop)[1],
      cv = document.getElementById('strip').getBoundingClientRect(),
      step = Math.max(92, Math.min(150, cv.width / 9));
    return {
      city: n.ev.city,
      x: cv.left + Math.round(cv.width * 0.2) + (n.x - STRIP.unit(JOURNEY.st.km)) * step,
      y: cv.top + 25,
      stops: JOURNEY.st.stops.length,
      eta: JOURNEY.eta(),
    };
  });
  await wp.page.mouse.click(first.x, first.y);
  const on = await wp.eval(
    c => ({ calls: JOURNEY.calls(c), n: JOURNEY.st.stops.length, eta: JOURNEY.eta() }),
    first.city
  );
  expect(on.calls).toBe(true);
  expect(on.n).toBe(first.stops + 1);
  expect(on.eta).toBeGreaterThan(first.eta);
  // (kept over a restart)
  expect(await wp.eval(c => STORE.get('journey.E').stops.includes(c), first.city)).toBe(true);
  await wp.page.mouse.click(first.x, first.y);
  expect(await wp.eval(c => JOURNEY.calls(c), first.city)).toBe(false);
  // … and it does stop there
  await wp.page.mouse.click(first.x, first.y);
  const got = await wp.eval(c => {
    for (let i = 0; i < 400; i++) {
      __t.sim(5);
      if (JOURNEY.st.phase === 'dwell' && LOG.cities.has(c)) {
        const p = LINE.places.find(q => q.city === c);
        for (let k = 0; k < 60 && TRAIN.st.v > 0.01; k++) __t.sim(2);
        return { stood: TRAIN.st.v < 0.01, near: Math.abs(TRAIN.st.x - p.x) < 260, late: JOURNEY.halt(c) };
      }
    }
    return null;
  }, first.city);
  expect(got).toEqual({ stood: true, near: true, late: '' });
});

test('at the end of the journey the doors stay open while no city is asked for', async ({ wp }) => {
  await wp.boot({ query: 'from=Tver,RU&hour=12' });
  const least = await wp.eval(() => {
    __t.props({ autonext: false });
    __t.sim(4);
    let d = TRAIN.st.doors;
    for (let i = 0; i < 260; i++) {
      __t.sim(0.5);
      d = Math.min(d, TRAIN.st.doors);
    }
    return { d, phase: JOURNEY.st.phase };
  });
  expect(least).toEqual({ d: 1, phase: 'arrived' });
});
