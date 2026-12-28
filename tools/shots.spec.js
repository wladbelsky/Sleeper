// The pictures the wallpaper is shown by: README.md's and the Workshop's screenshots (docs/*.jpg, 1600 × 900) and the
// animated thumbnail (preview.gif, 256 × 256, under 1 MB: Wallpaper Engine takes no more).
//   powershell -ExecutionPolicy Bypass -File tools/test.ps1 -c tools/shots.config.js --trace off -g "shot |ui "
//   … -g "film "   each film's frames → review/film-<name>.rgba and a strip of them to look at, review/film-<name>.jpg
//   … -g "cover"   the films joined → review/cover-<name>.gif (COVERS)
// All go to review/ (git-ignored); the ones chosen are copied to docs/ and preview.gif.
const fs = require('fs'),
  path = require('path');
const { test, expect } = require('../tests/support/harness');
const { gif } = require('./gif.js');
const OUT = path.resolve(__dirname, '..', 'review');
fs.mkdirSync(OUT, { recursive: true });

/* A scene: `utc` the moment by the clock (the sun and the clocks go by it: no ?hour=), `q` the rest of the address,
   `from` → `to`; then, in this order: `sea` — on to the middle of the first strait ('mid') or to so many metres past its
   shore; `border` — standing at the first of that country; `arrive` — so many seconds after the arrival; `skip` km
   ahead; `run` seconds; `wild` — till no town is in the frame; `country` — till a stretch of that kind is in its middle;
   `bolt` — till lightning strikes. */
const SCENES = {
  london: { utc: '2026-06-12T14:20', q: 'train=european:express:8', from: 'London,GB', to: 'Berlin,DE', run: 34 },
  moscow: { utc: '2026-06-12T15:20', q: 'train=soviet:express:9', from: 'Moscow,RU', to: 'Berlin,DE', run: 34 },
  winter: { utc: '2026-01-14T08:40', from: 'Tver,RU', to: 'Moscow,RU', run: 95 },
  'winter-dusk': { utc: '2026-01-14T13:36', from: 'Tver,RU', to: 'Moscow,RU', run: 95 },
  mesas: {
    utc: '2026-06-12T23:40',
    q: 'hemi=W&train=american:express:9',
    from: 'Albuquerque,US',
    to: 'Mesa,US',
    skip: 150,
    country: 'wild',
  },
  camp: {
    utc: '2026-06-12T12:00',
    q: 'train=soviet:express:9',
    from: 'Karagandy,KZ',
    to: 'Taldykorgan,KZ',
    skip: 160,
    country: 'camp',
  },
  terraces: { utc: '2026-10-12T09:00', from: 'Guilin,CN', to: 'Liuzhou,CN', country: 'terraces' },
  savanna: { utc: '2026-08-12T13:40', from: 'Dodoma,TZ', to: 'Tabora,TZ', skip: 90, country: 'wild' },
  ferry: { utc: '2026-06-12T19:50', q: 'train=european:express:8', from: 'Glasgow,GB', to: 'Belfast,GB', sea: 'mid' },
  bridge: { utc: '2026-03-12T10:20', q: 'train=asian:express:9', from: 'Haikou,CN', to: 'Zhanjiang,CN', sea: 700 },
  border: { utc: '2026-06-12T07:30', q: 'ts=20', from: 'Ulan Bator,MN', to: 'Beijing,CN', border: 'MN' },
  tokyo: { utc: '2026-08-12T10:05', q: 'train=asian:express:8&ts=240', from: 'Kyoto,JP', to: 'Tokyo,JP', arrive: 14 },
  'tokyo-out': { utc: '2026-08-12T10:00', q: 'train=asian:express:8', from: 'Tokyo,JP', to: 'Kyoto,JP', run: 36 },
  storm: {
    utc: '2026-06-12T14:30',
    q: 'weather=storm&train=soviet:express:9',
    from: 'Tver,RU',
    to: 'Saint Petersburg,RU',
    country: 'meadow',
    bolt: 1,
  },
  night: { utc: '2026-08-12T19:30', q: 'train=european:night:9', from: 'Paris,FR', to: 'Berlin,DE', run: 70 },
};

async function boot(wp, s, w, h) {
  await wp.page.setViewportSize({ width: w, height: h });
  // (the harness's clock, moved before the page is made)
  await wp.page.addInitScript(
    ms => {
      if (!sessionStorage.getItem('__t_clock')) sessionStorage.setItem('__t_clock', String(ms));
    },
    Date.parse(s.utc + 'Z')
  );
  const q = s.q || '';
  await wp.boot({
    query: [/ts=/.test(q) ? '' : 'ts=1', /weather=/.test(q) ? '' : 'weather=fair', q, 'from=' + s.from]
      .filter(Boolean)
      .join('&'),
  });
  // (the red number on the log's button: nothing of a wallpaper that has just begun)
  await wp.page.addStyleTag({ content: '#bookbtn .n { display: none }' });
}
/* on to the scene's moment */
function reach(wp, s) {
  return wp.eval(s => {
    __t.props({ postcards: false });
    JOURNEY.go(WORLD.byName(...s.to.split(',')).id);
    const mid = () => CAM.view.position.x + ORIGIN.x,
      iso = i => WORLD.countries[i].iso,
      on = (sec, step, is) => {
        for (let k = 0; k < sec / step; k++) {
          if (is()) return true;
          __t.sim(step);
        }
        return false;
      },
      // (by short jumps: the train runs in to what it is to see)
      ride = km => {
        for (let i = 0; i < 40000 && JOURNEY.st.km < km; i++)
          skip(Math.max(1, Math.min(600, ((km + 0.01 - JOURNEY.st.km) / JOURNEY.speed()) * 3600)));
      };
    let ok = true;
    if (s.sea) {
      const e = JOURNEY.route.seas[0],
        L = () => STRAIT.list.find(q => q.sea === e);
      ride(s.sea === 'mid' ? (e.km0 + e.km1) / 2 : e.km0 - 1.5);
      if (s.sea === 'mid') __t.sim(60);
      else ok = on(2000, 0.25, () => L() && TRAIN.st.x > L().x0 + s.sea);
    }
    if (s.border) {
      ride(JOURNEY.route.events.find(e => e.kind === 'border' && iso(e.from) === s.border).km - 1.6);
      ok = on(900, 0.25, () => TRAIN.st.v < 0.01 && JOURNEY.st.phase === 'dwell');
      __t.sim(20);
    }
    if (s.arrive) {
      ok = on(3000, 1, () => JOURNEY.st.phase === 'arrived' && TRAIN.st.v === 0);
      __t.sim(s.arrive);
    }
    TRAFFIC.st.wait = 1e9;
    if (s.skip) {
      JOURNEY.advance((s.skip / JOURNEY.speed()) * 3600);
      __t.sim(60);
    }
    if (s.run) __t.sim(s.run);
    if (s.country)
      ok = on(3000, 0.5, () => {
        const cx = mid(),
          q = COUNTRY.stretches.get(Math.floor(cx / COUNTRY.LEN));
        return (
          q &&
          q.made &&
          q.kind === s.country &&
          !TRAFFIC.st.on &&
          !LINE.places.some(p => Math.abs(p.x - cx) < p.half + 260) &&
          Math.abs(cx - q.x0 - 215) < 14
        );
      });
    if (s.bolt) ok = on(300, 0.05, () => WEATHER.flash > 0.7);
    return ok;
  }, s);
}
const draw = wp =>
  wp.eval(() => {
    HUD.update(true);
    MAP.draw();
    STRIP.draw(true);
    __t.render();
  });
const shoot = (wp, name) => wp.page.screenshot({ path: path.join(OUT, `shot-${name}.jpg`), type: 'jpeg', quality: 88 });

for (const [name, s] of Object.entries(SCENES))
  test('shot ' + name, async ({ wp }) => {
    await boot(wp, s, 1600, 900);
    expect(await reach(wp, s), 'the moment came').toBe(true);
    await draw(wp);
    await shoot(wp, name);
  });

/* the panels: the map with a city's card, the depot, the log */
test('ui map', async ({ wp }) => {
  await boot(wp, { utc: '2026-06-12T14:20', from: 'Moscow,RU' }, 1600, 900);
  await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Berlin', 'DE').id);
    __t.sim(40);
    HUD.mapView('full');
    HUD.update(true);
    MAP.ask(WORLD.byName('Almaty', 'KZ').id);
  });
  await draw(wp);
  await shoot(wp, 'map');
});
test('ui depot', async ({ wp }) => {
  await boot(wp, { utc: '2026-06-12T14:20', q: 'train=european:express:9', from: 'Lyon,FR' }, 1600, 900);
  await wp.eval(() => {
    JOURNEY.go(WORLD.byName('Paris', 'FR').id);
    __t.sim(90);
  });
  await wp.page.click('#trainbtn');
  await wp.page.click('#depot .car[data-arg="2"]');
  await wp.page.waitForFunction(() => PHOTO.idle(), null, { timeout: 120000 });
  await wp.eval(() => __t.sim(6));
  await draw(wp);
  await wp.page.waitForTimeout(300);
  await shoot(wp, 'depot');
});
/* (the log of some journeys: the city, the train, the days since, the hour) */
const STOPS = [
  ['Lisbon,PT', 'european', 58, 11],
  ['Berlin,DE', 'european', 55, 15],
  ['Istanbul,TR', 'european', 51, 9],
  ['Almaty,KZ', 'soviet', 44, 13],
  ['Beijing,CN', 'asian', 37, 10],
  ['Bangkok,TH', 'asian', 32, 16],
  ['Sydney,AU', 'asian', 27, 10],
  ['Tokyo,JP', 'asian', 21, 20.5],
  ['Moscow,RU', 'soviet', 14, 12],
  ['Agra,IN', 'indian', 9, 7],
  ['Cairo,EG', 'european', 5, 17.5],
  ['Paris,FR', 'european', 1, 21.5],
];
test('ui log', async ({ wp }) => {
  await boot(wp, { utc: '2026-06-12T14:20', q: 'train=european:express:9', from: 'Lyon,FR' }, 1600, 900);
  await wp.eval(stops => {
    for (const [city, theme, ago, h] of stops)
      LOG.stop(
        WORLD.byName(...city.split(',')).id,
        true,
        2400,
        Date.now() - ago * 864e5,
        CONSIST.list({ ...CFG.train, theme, custom: null }, 1),
        { w: 'fair', h }
      );
    JOURNEY.go(WORLD.byName('Paris', 'FR').id);
    __t.sim(90);
    BOOK.open(true);
  }, STOPS);
  await wp.page.click('#book button[data-arg="cards"]');
  await draw(wp);
  await wp.page.waitForTimeout(1500);
  await shoot(wp, 'log');
});

/* the thumbnail: a few seconds of a scene, square, nothing but the picture. The locomotive stands two thirds in, as on a
   screen that is higher than wide (js/camera.js, `NOSE`): two pixels more are enough */
const W = 256,
  FRAMES = 14,
  DT = 0.1;
const FILMS = (process.env.SHOT || 'london,mesas,bridge,winter,winter-dusk').split(',');
for (const name of FILMS)
  test('film ' + name, async ({ wp }) => {
    const s = SCENES[name];
    await boot(wp, s, W * 2, W * 2 + 2);
    await wp.eval(() => (CFG.zoom = 84));
    expect(await reach(wp, s), 'the moment came').toBe(true);
    const frames = [];
    for (let k = 0; k < FRAMES; k++) {
      const b64 = await wp.eval(
        ([W, DT, k, last]) => {
          __t.sim(DT);
          __t.render();
          const c = Object.assign(document.createElement('canvas'), { width: W, height: W }),
            x = c.getContext('2d', { willReadFrequently: true });
          x.imageSmoothingQuality = 'high';
          x.drawImage(renderer.domElement, 0, 0, W * 2, W * 2, 0, 0, W, W);
          // (four of them side by side, to look at)
          const S = (window.__strip ||= Object.assign(document.createElement('canvas'), { width: W * 4, height: W })),
            n = [0, 1, 2, 3].findIndex(i => Math.round((i * last) / 3) === k);
          if (n >= 0) S.getContext('2d').drawImage(c, n * W, 0);
          const d = x.getImageData(0, 0, W, W).data;
          let t = '';
          for (let i = 0; i < d.length; i += 8192) t += String.fromCharCode(...d.subarray(i, i + 8192));
          return btoa(t);
        },
        [W, DT, k, FRAMES - 1]
      );
      frames.push(Buffer.from(b64, 'base64'));
    }
    fs.writeFileSync(path.join(OUT, `film-${name}.rgba`), Buffer.concat(frames));
    const strip = await wp.eval(() => window.__strip.toDataURL('image/jpeg', 0.9).split(',')[1]);
    fs.writeFileSync(path.join(OUT, `film-${name}.jpg`), Buffer.from(strip, 'base64'));
  });

/* the films joined, a cut between two: the train stays where it is, the world behind it is another */
const COVERS = {
  day: ['london', 'mesas', 'bridge', 'winter'],
  dusk: ['london', 'mesas', 'bridge', 'winter-dusk'],
};
for (const [name, films] of Object.entries(COVERS))
  test('cover ' + name, async () => {
    const size = W * W * 4,
      frames = films.flatMap(f => {
        const b = fs.readFileSync(path.join(OUT, `film-${f}.rgba`));
        return Array.from({ length: b.length / size }, (_, i) => b.subarray(i * size, (i + 1) * size));
      });
    for (const still of [12, 20]) {
      const out = gif(frames, W, W, Math.round(DT * 100), still);
      fs.writeFileSync(path.join(OUT, `cover-${name}-${still}.gif`), out);
      console.log(`cover-${name}-${still}.gif`, Math.round(out.length / 1024), 'KB');
    }
  });
