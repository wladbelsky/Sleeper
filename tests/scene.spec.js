// The scene (stage 1): it draws sky over land, the corridor streams ahead of the train and lets go behind it from a
// fixed pool, the floating origin keeps the numbers small, nothing compiles after the warm-up, the camera rises at a
// stop, the sun stands where it really is
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const { test, expect } = require('./support/harness');

test('the scene draws: a sky over the land, not one flat colour', async ({ wp }) => {
  await wp.boot({ query: 'hour=12&cam=cruise' });
  const s = await wp.eval(() => __t.stats());
  expect(s.spread).toBeGreaterThan(40);
  // the top third is sky (bluer and brighter than the land at the bottom)
  expect(s.top[2]).toBeGreaterThan(s.bottom[2]);
});

test('the corridor streams: built ahead, let go behind, from a fixed pool; the origin follows the train', async ({
  wp,
}) => {
  await wp.boot({ query: 'hour=12&ts=240' });
  const out = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Novosibirsk', 'RU').id);
    __t.sim(60);
    __t.render();
    const g0 = renderer.info.memory.geometries,
      p0 = renderer.info.memory.programs,
      b0 = LAND.STATS.built,
      slots = LAND.slots.length;
    __t.sim(600);
    __t.render();
    // every near segment the camera can see is built
    const near = LAND.slots.filter(s => s.band.key === 'near' && s.seg !== null).map(s => s.seg),
      cx = (CAM.view.position.x + ORIGIN.x) / 100;
    return {
      run: TRAIN.st.x,
      built: LAND.STATS.built - b0,
      geo: renderer.info.memory.geometries - g0,
      prog: renderer.info.memory.programs - p0,
      slots: LAND.slots.length - slots,
      covers: near.includes(Math.floor(cx)) && near.includes(Math.floor(cx) + 1) && near.includes(Math.floor(cx) - 1),
      camX: CAM.view.position.x,
      origin: ORIGIN.x,
    };
  });
  expect(out.run).toBeGreaterThan(6000); // ten minutes at up to 120 km/h, less the stops it stands at
  expect(out.built).toBeGreaterThan(80);
  expect(out.slots).toBe(0);
  // (the land's pool is fixed; a town's templates are made once a kind and kept, its own ground let go with it)
  expect(out.geo).toBeLessThan(400);
  expect(out.prog).toBe(0);
  expect(out.covers).toBe(true);
  expect(Math.abs(out.camX)).toBeLessThan(2 * 2000 + 500);
  expect(out.origin).toBeGreaterThan(4000);
});

test('the camera rises while the train stands, and comes down under way', async ({ wp }) => {
  // (a town with no landmark of its own: by one it stands otherwise — `view`, tests/line.spec.js)
  await wp.boot({ query: 'hour=12&from=Tver,RU' });
  const r = await wp.eval(() => {
    __t.sim(3);
    const standing = [CAM.mode, CAM.cur.pitch];
    JOURNEY.go(WORLD.byName('Saint Petersburg', 'RU').id);
    __t.sim(4);
    return { standing, moving: [CAM.mode, CAM.cur.pitch], v: TRAIN.st.v };
  });
  expect(r.standing[0]).toBe('high');
  // (a station is looked at from a little higher and further off: its building and its roofs in the frame, not
  // their tops alone)
  expect(r.standing[1]).toBeGreaterThan(8);
  expect(r.moving[0]).toBe('cruise');
  expect(r.moving[1]).toBeLessThan(7);
  expect(r.v).toBeGreaterThan(1);
});

test('the sun stands where it really is (pure)', () => {
  const SRC = fs.readFileSync(path.resolve(__dirname, '..', 'js', 'sun.js'), 'utf8');
  expect(SRC.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/\bDate\b|Math\.random|\bwindow\b|\bdocument\b/);
  const ctx = vm.createContext({ Math });
  vm.runInContext(SRC + '\nthis.SUN = SUN;', ctx);
  const at = (iso, lat, lon) => ctx.SUN.at(Date.parse(iso), lat, lon);
  // midsummer noon at Greenwich: about 62° up, due south
  const g = at('2026-06-21T12:02:00Z', 51.48, 0);
  expect(g.el).toBeGreaterThan(61);
  expect(g.el).toBeLessThan(63);
  expect(Math.abs(g.az - 180)).toBeLessThan(2);
  // the same moment it is night in Vladivostok (22:00 there), and morning in New York
  expect(at('2026-06-21T12:00:00Z', 43.12, 131.89).el).toBeLessThan(0);
  const ny = at('2026-06-21T12:00:00Z', 40.71, -74.0);
  expect(ny.el).toBeGreaterThan(20);
  expect(ny.az).toBeLessThan(180);
  // the scene's direction: heading east at noon in the north, the sun is on the right-hand side (the camera's)
  expect(ctx.SUN.dir({ el: 30, az: 180 }, 90)[2]).toBeGreaterThan(0.8);
});

test('a train comes the other way now and then, on the far track, and is gone again', async ({ wp }) => {
  await wp.boot({ query: 'hour=12&ts=60' });
  const r = await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Saint Petersburg', 'RU').id);
    const seen = [];
    let was = false,
      x0 = 0;
    for (let i = 0; i < 600; i++) {
      __t.sim(1);
      if (ONCOMING.st.on && !was) x0 = ONCOMING.st.x;
      if (!ONCOMING.st.on && was) seen.push(x0 - ONCOMING.st.x);
      was = ONCOMING.st.on;
    }
    return { passed: seen.length, z: ONCOMING.st.on ? null : LAND.TRACKS.other, ours: LAND.TRACKS.ours };
  });
  // ten minutes: at least two trains went by (one every 70–220 s)
  expect(r.passed).toBeGreaterThanOrEqual(2);
  expect(r.ours).toBeGreaterThan(0);
});

test('the time of day: where the train is, or the PC clock’s hour; the clock in the city’s own zone', async ({
  wp,
}) => {
  // (the tests' clock: 21 June 2026, 12:00 UTC; the browser's zone is UTC)
  await wp.boot();
  const r = await wp.eval(() => {
    const vla = WORLD.byName('Vladivostok', 'RU'),
      el = () => SUN.at(skyMs(vla.lon), vla.lat, vla.lon).el;
    HUD.update(true);
    const o = { local: el(), clock: document.getElementById('clock').textContent };
    __t.props({ timemode: 'pc' });
    HUD.update(true);
    Object.assign(o, { pc: el(), pcClock: document.getElementById('clock').textContent });
    return o;
  });
  // 22:00 in Vladivostok: night there; by the PC's noon, day
  expect(r.local).toBeLessThan(0);
  expect(r.pc).toBeGreaterThan(40);
  // Moscow is UTC+3
  expect(r.clock).toBe('15:00 local time · clear');
  expect(r.pcClock).toBe('12:00 your time · clear');
});
