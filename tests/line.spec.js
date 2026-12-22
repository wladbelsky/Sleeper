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
        zones: LAND.zones.length,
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
      LINE.styleOf('BR', 'South America'),
      LINE.styleOf('CN', 'Asia'),
      LINE.styleOf('JP', 'Asia'),
      LINE.styleOf('IN', 'Asia'),
      LINE.styleOf('EG', 'Africa'),
      LINE.styleOf('KE', 'Africa'),
    ];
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
  expect(r.start.cam).toBe('high');
  expect(r.start.v).toBe(0);
  expect(Math.abs(r.start.nose - Math.min(r.start.len, 400) / 2)).toBeLessThan(1);
  // under way
  expect(r.away.v).toBeGreaterThan(5);
  // at the other end: stopped with its nose on the mark, the camera up, the doors open; Moscow let go
  expect(r.end.phase).toBe('arrived');
  expect(r.end.v).toBe(0);
  expect(Math.abs(r.end.off)).toBeLessThan(0.5);
  expect(r.end.inPlatform).toBeLessThan(1);
  expect(r.end.size).toBe('metropolis');
  expect(r.end.cam).toBe('high');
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
  ]);
  expect(r.sizes).toEqual(['town', 'city', 'big', 'metropolis']);
});
