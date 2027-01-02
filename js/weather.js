'use strict';
/* The weather (stage 5, part 3). What it is like comes from the climate the train is in (`climate`: how often it rains
   there at that time of the year, how much cloud there is, thunder, fog, dust) and from a few numbers that wander over
   the globe and through the hours (`wander`): the same place at the same time has the same weather, a front is some
   hundreds of kilometres wide and takes hours to pass, and it rains there as often as the climate says.
   `sky(k, lat, lon, ms, day, hour)` → that weather, pure; the rest shows it: `cur` goes after it slowly.
   - the sky: `paint` bends js/sky.js's palette (grey under cloud, sand under dust), `dome` lays a sheet of cloud on it,
     heaps of cloud (`heaps`: a few shapes, instanced) stand far off; the sun's light and the sight get less (`cur`);
   - rain and snow: one instanced mesh in a box round the train (`fall`), moved by the wind and by the train's speed;
   - what lies wet is darker (`KIT.U.wet`); trees and crops sway by the wind (`KIT.U.wind`);
   - thunder: the sky lights up, now and then a bolt far off — one in eight seconds at most.
   Property `weather`: auto, or always one kind; `?weather=`; a given ?hour= (review sheets, tests) means fair. */
const WEATHER = (() => {
  /* ---------- what it is like: pure ---------- */
  const step01 = (a, b, x) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    },
    mixN = (a, b, t) => a + (b - a) * t;
  /* a climate on a day → wet: how often something falls (0 … 1 of the time), cloud: how much of the sky is covered in
     the mean, storm: how often a rain is a thunderstorm, fog: how often a morning is foggy, dust, wind (1: a breeze) */
  function climate(k, lat, day) {
    const K = BIOME.KOPPEN[k] || 'Cfb',
      al = Math.abs(lat),
      // 1 at the height of summer, 0 in the depth of winter
      s = 0.5 + 0.5 * Math.cos((2 * Math.PI * (day - 200)) / 365) * (lat < 0 ? -1 : 1),
      hot = step01(0.45, 0.9, s),
      mk = (wet, cloud, storm, fog = 0.05, dust = 0, wind = 1) => ({ wet, cloud, storm, fog, dust, wind });
    if (K === 'Af') return mk(0.42, 0.62, 0.55, 0.2, 0, 0.6);
    if (K === 'Am') return mk(mixN(0.14, 0.55, hot), 0.6, 0.5, 0.15, 0, 0.8);
    if (K === 'Aw') return mk(mixN(0.02, 0.4, hot), mixN(0.18, 0.62, hot), 0.6, 0.04, 0.05 * (1 - hot), 0.9);
    if (K === 'BWh') return mk(0.012, 0.12, 0.3, 0.01, 0.16, 1.1);
    if (K === 'BWk') return mk(0.04, 0.28, 0.15, 0.03, 0.1, 1.4);
    if (K === 'BSh') return mk(mixN(0.03, 0.14, hot), 0.25, 0.5, 0.02, 0.1, 1.1);
    if (K === 'BSk') return mk(0.12, 0.38, 0.35 * hot, 0.05, 0.05 * hot, 1.5);
    if (K[0] === 'C' && K[1] === 's') return mk(mixN(0.32, 0.03, hot), mixN(0.6, 0.12, hot), 0.15, 0.08, 0, 1);
    if (K[0] === 'C' && K[1] === 'w') return mk(mixN(0.07, 0.42, hot), mixN(0.3, 0.68, hot), 0.4 * hot, 0.16, 0, 0.8);
    if (K === 'Cfa') return mk(0.27, 0.5, 0.45 * hot, 0.1, 0, 0.9);
    if (K === 'Cfb') return mk(mixN(0.36, 0.28, hot), mixN(0.72, 0.56, hot), 0.16 * hot, 0.16, 0, 1.2);
    if (K === 'Cfc') return mk(0.45, 0.76, 0.02, 0.12, 0, 1.7);
    if (K[0] === 'D' && K[1] === 'w') return mk(mixN(0.08, 0.36, hot), mixN(0.22, 0.6, hot), 0.3 * hot, 0.08, 0, 1);
    if (K[0] === 'D' && K[1] === 's') return mk(mixN(0.32, 0.07, hot), mixN(0.6, 0.25, hot), 0.15, 0.06, 0, 1);
    if (K[0] === 'D') return mk(mixN(0.36, 0.26, hot), mixN(0.7, 0.5, hot), 0.35 * hot, 0.12, 0, 1.1);
    return mk(0.28, 0.6, 0.02, al > 55 ? 0.16 : 0.05, 0, 1.6);
  }
  /* a number 0 … 1 that wanders: over the globe (a cell of `km`) and in time (`h` hours). Every value is as likely as
     any other: the lattice's numbers are normal ones, their mix is brought back to a normal one, then its share */
  function normal(a, b, c, d, n) {
    let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 1440662683) ^ Math.imul(d + n, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1103515245) >>> 0;
    h = Math.imul(h ^ (h >>> 16), 2246822519) >>> 0;
    const u = ((h ^ (h >>> 13)) >>> 0) / 4294967296,
      v = (Math.imul(h ^ (h >>> 11), 3266489917) >>> 0) / 4294967296;
    return Math.sqrt(-2 * Math.log(1 - u)) * Math.cos(2 * Math.PI * v);
  }
  const share = x => {
    // (the normal distribution's own: Zelen & Severo)
    const t = 1 / (1 + 0.2316419 * Math.abs(x)),
      p =
        0.3989423 *
        Math.exp((-x * x) / 2) *
        t *
        (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return x > 0 ? 1 - p : p;
  };
  function layer(p, n) {
    const i = p.map(Math.floor),
      f = p.map((v, q) => step01(0, 1, v - i[q]));
    let s = 0,
      w2 = 0;
    for (let c = 0; c < 16; c++) {
      let w = 1;
      for (let q = 0; q < 4; q++) w *= (c >> q) & 1 ? f[q] : 1 - f[q];
      if (w > 0) {
        s += w * normal(i[0] + (c & 1), i[1] + ((c >> 1) & 1), i[2] + ((c >> 2) & 1), i[3] + ((c >> 3) & 1), n);
        w2 += w * w;
      }
    }
    return s / Math.sqrt(w2);
  }
  function wander(lat, lon, ms, km, h, n) {
    const a = (lat * Math.PI) / 180,
      o = (lon * Math.PI) / 180,
      R = 6371 / km,
      p = [Math.cos(a) * Math.cos(o) * R, Math.cos(a) * Math.sin(o) * R, Math.sin(a) * R, ms / (h * 3600e3)];
    return share(
      (layer(p, n) +
        0.5 *
          layer(
            p.map(v => v * 2.3 + 7.7),
            n + 31
          )) /
        Math.sqrt(1.25)
    );
  }
  /* the weather there and then; `flakes` 0 … 1: what falls is snow; hour: the sun's own, 0 … 24 */
  function sky(k, lat, lon, ms, day, hour, flakes = 0) {
    const C = climate(k, lat, day),
      u = wander(lat, lon, ms, 700, 11, 1),
      // (thunder is an afternoon's; fog a morning's, on a quiet day)
      noon = step01(10, 14, hour) * (1 - step01(20, 23, hour)),
      dawn = step01(2, 5, hour) * (1 - step01(8.5, 11, hour)),
      over = u - (1 - C.wet),
      rain = over > 0 ? 0.12 + 0.88 * step01(0, 1, over / (C.wet * 0.9)) : 0,
      cover = Math.max(step01(0.62 - C.cloud, 1.38 - C.cloud, u), step01(-0.08, 0, over)),
      v = wander(lat, lon, ms, 400, 7, 2),
      storm = rain > 0.25 && flakes < 0.5 && v < C.storm * (0.35 + 0.65 * noon) ? step01(0.25, 0.6, rain) : 0,
      q = wander(lat, lon, ms, 350, 8, 3),
      fog = rain > 0 ? 0 : dawn * step01(1 - 2 * C.fog, 1 - C.fog, q),
      dust = rain > 0 ? 0 : step01(1 - C.dust, 1 - 0.3 * C.dust, wander(lat, lon, ms, 500, 14, 4));
    return {
      cover,
      rain,
      storm,
      fog: C.fog > 0 ? fog : 0,
      dust: C.dust > 0 ? dust : 0,
      wind: C.wind * (0.35 + 1.1 * wander(lat, lon, ms, 600, 9, 5)) * (1 + 0.7 * rain + 0.8 * storm + 0.6 * dust),
      flakes,
    };
  }
  /* How warm it is, °C (the user, 2026-12-23: "not a real report but what is likely there on that day and at that hour"):
     the year's mean by latitude and climate — the Gulf Stream's side of Europe is warmer, the east of Asia and of
     America colder —, how far summer and winter are from it, 4.5° less every 1,000 m, the hour (warmest at three, the
     drier and clearer the more), and some days warmer, some colder than they should be. It goes with what the scene
     shows: snow falls at zero or below, no rain in a frost. Pure. `snow`: how much of it lies */
  // prettier-ignore
  const MEAN = [[0, 26.5], [12, 27], [20, 25.5], [30, 20.5], [40, 14], [50, 7.5], [60, 0.5], [70, -10], [90, -24]],
    // a climate → [the mean is off by, half of what lies between summer and winter, half of what lies between day and night]
    YEAR = {
      Af: [0, 0.8, 3.5], Am: [0, 1.4, 3.5], Aw: [0, 2.6, 5], BWh: [2.5, 9, 7], BWk: [-0.5, 15, 7.5], BSh: [2, 6.5, 6.5],
      BSk: [0.5, 12.5, 6.5], Csa: [2, 8.5, 5], Csb: [1, 5.5, 4.5], Csc: [0, 5, 4], Cwa: [1, 7.5, 4.5], Cwb: [0, 3.5, 5.5],
      Cwc: [-1, 3.5, 6], Cfa: [-0.5, 9.5, 4.5], Cfb: [1.5, 6.5, 3.8], Cfc: [1, 5, 2.5], Dsa: [-1, 13, 6], Dsb: [-1, 12.5, 6],
      Dwa: [-3, 16.5, 4.5], Dwb: [-4.5, 17.5, 5], Dfa: [-0.5, 14, 5], Dfb: [-0.5, 13, 4.5], ET: [-2, 9, 3], EF: [-12, 14, 3],
    };
  /* deserts by a cold sea: [lat, lat, lon, lon, how much colder the year is there] — the Humboldt, the Benguela, the
     Canary and the California current */
  const CURRENT = [
    [-36, -3, -82, -69, -7],
    [-32, -10, 8, 17, -6],
    [10, 34, -26, -5, -3.5],
    [22, 37, -125, -112, -4],
  ];
  const COLD = { c: [-3.5, 18, 4.5], d: [-8, 27, 4.5] }; // (D climates with a short summer, with a terrible winter)
  function degrees(k, lat, lon, elev, ms, day, hour, w = NEUTRAL, snow = 0, wet = 0) {
    const K = BIOME.KOPPEN[k] || 'Cfb',
      al = Math.abs(lat),
      [off, half, daily] = YEAR[K] || (K[0] === 'D' && COLD[K[2]]) || [0, 10, 5],
      i = Math.max(
        1,
        MEAN.findIndex(q => q[0] >= al)
      ),
      [a, b] = [MEAN[i - 1], MEAN[i]],
      gulf = lat > 42 ? mixN(0, 9, step01(42, 68, lat)) * step01(-30, -8, lon) * (1 - step01(20, 62, lon)) : 0,
      east =
        lat > 28 && K[0] !== 'B'
          ? -3 *
            step01(28, 44, lat) *
            Math.max(step01(-108, -92, lon) * (1 - step01(-60, -50, lon)), step01(100, 118, lon))
          : 0,
      // (by the sea — `wet`, js/biome.js — a desert is no oven, and a winter of the far north no Siberia's: in the
      // climates that are named for the middle of a continent. Europe's is in `gulf` and `far` already)
      sea =
        K[0] === 'B' || K[0] === 'E' || (K[0] === 'D' && al > 50) ? step01(0, 0.3, wet) * (1 - step01(0, 2, gulf)) : 0,
      cool = CURRENT.find(q => K[0] === 'B' && lat > q[0] && lat < q[1] && lon > q[2] && lon < q[3]),
      mean =
        mixN(a[1], b[1], (al - a[0]) / (b[0] - a[0])) +
        off +
        gulf +
        east -
        0.0045 * Math.max(0, elev) +
        (cool ? cool[4] * sea : K[0] === 'D' ? 5 * sea : 0),
      // (the sea evens the year out in the west of Europe; the middle of Siberia knows neither sea nor measure)
      far =
        K[0] === 'D'
          ? 1 + 0.6 * step01(40, 95, lon) * step01(45, 62, lat)
          : lat > 30
            ? 1 - 0.3 * step01(-14, -8, lon) * (1 - step01(8, 25, lon))
            : 1,
      // (the sun is highest in June, the warmth a month later: day 200)
      year =
        Math.cos((2 * Math.PI * (day - 200)) / 365) * (lat < 0 ? -0.85 : 1) * half * mixN(far, cool ? 0.35 : 0.55, sea),
      clear = 1 - 0.7 * w.cover,
      sun =
        Math.cos((2 * Math.PI * (hour - 15)) / 24) *
        daily *
        (1 - 0.45 * sea) *
        (0.35 + 0.65 * clear) *
        (1 - 0.45 * (snow > 0.3)),
      odd =
        (2 * wander(lat, lon, ms, 900, 60, 6) - 1) *
        ({ A: 1.6, B: 4.5, C: 4, D: 5.5, E: 5 }[K[0]] || 4) *
        (1 - 0.5 * sea) *
        (year < 0 ? 1.25 : 0.9);
    let t = mean + year + sun + odd - (w.rain > 0 ? (year > 0 ? 3.5 : 0) * w.rain : 0) + 3 * w.dust;
    if (snow > 0.4) t = Math.min(t, 2);
    if (w.rain > 0.04) t = w.flakes > 0.5 ? Math.min(t, 0) : Math.max(t, 2);
    return t;
  }
  /* one kind of weather, always (the property, ?weather=) */
  const KINDS = {
    clear: { cover: 0.04 },
    fair: { cover: 0.34 },
    cloudy: { cover: 0.72, wind: 1.2 },
    rain: { cover: 1, rain: 0.6, wind: 1.3 },
    storm: { cover: 1, rain: 1, storm: 1, wind: 2.2 },
    fog: { cover: 0.7, fog: 0.85, wind: 0.2 },
    dust: { cover: 0.15, dust: 1, wind: 2 },
  };
  const NEUTRAL = { cover: 0, rain: 0, storm: 0, fog: 0, dust: 0, wind: 1, flakes: 0 },
    KEYS = Object.keys(NEUTRAL);
  /* in a word or two (the HUD) */
  function words(w) {
    if (w.storm > 0.3) return 'thunderstorm';
    if (w.rain > 0.04) {
      const how = w.rain < 0.35 ? 'light ' : w.rain > 0.75 ? 'heavy ' : '';
      return how + (w.flakes > 0.5 ? 'snow' : 'rain');
    }
    if (w.fog > 0.35) return 'fog';
    if (w.dust > 0.35) return 'blowing dust';
    return w.cover > 0.85 ? 'overcast' : w.cover > 0.55 ? 'cloudy' : w.cover > 0.2 ? 'fair' : 'clear';
  }

  /* ---------- how it is shown ---------- */
  const cur = { ...NEUTRAL, see: 1, sun: 1, wet: 0 };
  let U = null,
    want = { ...NEUTRAL },
    looked = -1,
    fresh = true,
    flash = 0,
    nextBolt = 6,
    gust = 1, // what the music makes of the wind (js/audio.js)
    rnd = seeded(4711);

  const kind = () => {
    const k = URLQ.get('weather') || (URLQ.has('hour') ? 'fair' : CFG.weather);
    return KINDS[k] ? k : 'auto';
  };
  function look() {
    const P = CLIME.here,
      k = kind(),
      flakes = P.S.flakes;
    if (k !== 'auto') return { ...NEUTRAL, ...KINDS[k], flakes };
    const ms = Date.now(),
      sun = skyMs(P.lon) / 3600e3 + P.lon / 15;
    return sky(P.k, P.lat, P.lon, ms, CLIME.day(), ((sun % 24) + 24) % 24, flakes);
  }

  /* the palette under this weather (js/sky.js: before it goes to the lights and the shaders) */
  const _g = new THREE.Color(),
    _w = new THREE.Color();
  const lum = c => 0.3 * c.r + 0.6 * c.g + 0.1 * c.b;
  function paint(P, state) {
    const c = smoothstep(0.45, 1, cur.cover),
      dark = 1 - (cur.flakes > 0.5 ? 0.05 : 0.3) * cur.rain - 0.25 * cur.storm,
      L = (0.42 * lum(P.zen) + 0.58 * lum(P.hor)) * lerp(1, lerp(1.7, 0.82 * dark, state.day), c);
    if (U) {
      // (heaps of cloud: lit by the sun, their shade by the sky)
      const d = state.day;
      U.lit.value
        .copy(P.sun)
        .multiplyScalar(0.62 * smoothstep(-5, 8, state.el))
        .add(_w.copy(P.hor).multiplyScalar(0.42));
      U.shade.value.copy(P.hor).multiplyScalar(0.62).add(_w.copy(P.zen).multiplyScalar(0.3));
      _g.setRGB(L * 0.97, L, L * 1.05);
      U.lit.value.lerp(_w.copy(_g).multiplyScalar(1.12), c);
      U.shade.value.lerp(_w.copy(_g).multiplyScalar(0.8), c);
      U.drop.value.copy(P.sky).multiplyScalar(lerp(0.14, 0.85, d));
      // (by night lighter than the snow that lies: flakes against it were dark dots)
      U.flake.value
        .copy(P.sky)
        .lerp(_w.setScalar(lum(P.sky)), 0.6 * (1 - d))
        .multiplyScalar(lerp(2, 1.5, d));
    }
    if (c > 0) {
      _g.setRGB(L * 0.97, L, L * 1.05);
      P.hor.lerp(_w.copy(_g).multiplyScalar(1.08), 0.94 * c);
      P.zen.lerp(_w.copy(_g).multiplyScalar(0.8), 0.94 * c);
      P.sun.lerp(_w.setScalar(lum(P.sun)), 0.7 * c);
      P.sky.lerp(_w.setRGB(lum(P.sky) * 0.98, lum(P.sky), lum(P.sky) * 1.03), 0.8 * c);
    }
    const f = Math.min(1, cur.fog * 1.1);
    if (f > 0) {
      const l = lum(P.hor) * 0.92 + 0.02 * state.day;
      _g.setRGB(l * 0.98, l, l * 1.02);
      P.hor.lerp(_g, 0.85 * f);
      P.zen.lerp(_g, 0.8 * f);
    }
    if (cur.dust > 0) {
      const l = lum(P.hor);
      _g.setRGB(l * 1.12, l * 0.86, l * 0.55);
      P.hor.lerp(_g, 0.9 * cur.dust);
      P.zen.lerp(_w.copy(_g).multiplyScalar(0.85), 0.7 * cur.dust);
      P.sun.lerp(_w.setRGB(1, 0.75, 0.45).multiplyScalar(lum(P.sun)), 0.6 * cur.dust);
    }
  }
  /* how much the sun and its disc come through */
  const shine = () => (1 - 0.93 * smoothstep(0.5, 0.98, cur.cover)) * (1 - 0.9 * cur.fog) * (1 - 0.55 * cur.dust);

  function uniforms() {
    if (U) return U;
    const { uniform } = THREE.TSL;
    U = {
      sheet: uniform(0), // the sheet of cloud on the dome
      drift: uniform(0),
      flash: uniform(0),
      lit: uniform(new THREE.Color()),
      shade: uniform(new THREE.Color()),
      drop: uniform(new THREE.Color()),
      flake: uniform(new THREE.Color()),
      off: uniform(new THREE.Vector2()), // where the box of rain has got to, in shares of it
      way: uniform(new THREE.Vector2(0, -1)), // which way it falls, seen from the camera
      snow: uniform(0),
      size: uniform(new THREE.Vector2(0.03, 1)), // of a drop: its width, its length
      veil: uniform(0), // how much of what is behind a drop hides
      far: uniform(16000),
      span: uniform(1), // how much larger that box is
      eye: uniform(130), // m from the camera to what it looks at
      pixel: uniform(0.06), // … and a pixel there
    };
    // (one copy for all: js/kit.js)
    for (const q in U) U[q].setGroup(THREE.TSL.renderGroup);
    return U;
  }
  /* what a cloud is lit by, and its shaded side (nodes: smoke is lit so too, js/smoke.js) */
  const light = () => uniforms() && { lit: U.lit, shade: U.shade };
  /* the dome's colour c along v (TSL): the sheet of cloud over it, and lightning in it */
  function dome(c, v) {
    uniforms();
    const { texture, vec2, float, smoothstep: ss, max } = THREE.TSL,
      p = v.xz.div(max(v.y, 0).add(0.1)),
      n = texture(KIT.noise, p.mul(0.021).add(vec2(U.drift, 0)))
        .r.mul(0.55)
        .add(texture(KIT.noise, p.mul(0.052).add(vec2(U.drift.mul(1.7), 0.4))).g.mul(0.3))
        .add(texture(KIT.noise, p.mul(0.13).add(vec2(U.drift.mul(2.6), 0.7))).b.mul(0.15)),
      k = n
        .sub(0.5)
        .mul(0.75)
        .mul(U.sheet)
        .mul(ss(0, 0.05, v.y));
    return c.mul(float(1).add(k)).add(U.flash.mul(ss(0.35, 0.75, n).mul(0.6).add(0.25)));
  }

  /* ----- heaps of cloud ----- */
  const CELL = 1300, // m along the line: one place for a cloud in each of the rows
    ROWS = [
      // how far off, how high its foot, how big
      { z: -8200, y: 330, s: 0.8 },
      { z: -11500, y: 590, s: 1.25 },
      { z: -16500, y: 700, s: 1.7 },
    ],
    SPAN = 9000, // m each way of the camera
    MAX = 60;
  const heaps = [];
  let blown = 0; // m the wind has carried them
  function puff(seed) {
    const r = seeded(seed),
      P = [],
      N = [],
      n = 7 + Math.floor(r() * 4),
      a = new THREE.Vector3(),
      b = new THREE.Vector3(),
      c = new THREE.Vector3(),
      m = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n - 0.5,
        big = (1 - 3 * u * u) * (0.7 + 0.5 * r()),
        R = 90 + 150 * big,
        x = u * 1150 + (r() - 0.5) * 90,
        y = 30 + 60 * r() * big,
        z = (r() - 0.5) * 220,
        g = new THREE.IcosahedronGeometry(R, 2),
        q = g.attributes.position;
      const put = (v, j) => {
        v.fromBufferAttribute(q, j);
        v.multiplyScalar(0.93 + 0.14 * Math.abs(Math.sin(v.x * 0.031 + v.y * 0.047 + v.z * 0.039 + i)));
        v.y = v.y * 0.86 + y;
        // (its foot is flat)
        if (v.y < 0) v.y *= 0.12;
        v.x += x;
        v.z += z;
      };
      for (let j = 0; j < q.count; j += 3) {
        put(a, j);
        put(b, j + 1);
        put(c, j + 2);
        m.copy(b).sub(a).cross(c.clone().sub(a)).normalize();
        for (const v of [a, b, c]) {
          P.push(v.x, v.y, v.z);
          // (between the facet's own and the heap's round shape)
          const w = v.clone();
          w.set(v.x - x * 0.8, (v.y - y) * 1.4, v.z - z).normalize();
          w.lerp(m, 0.45).normalize();
          N.push(w.x, w.y, w.z);
        }
      }
      g.dispose();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    return g;
  }
  function makeHeaps(scene) {
    const { normalWorld, positionWorld, cameraPosition, mix, max, dot, smoothstep: ss, length } = THREE.TSL,
      mat = new THREE.MeshBasicNodeMaterial({ fog: false });
    const l = dot(normalWorld, SKY.U.dir).mul(0.5).add(0.5),
      top = normalWorld.y.mul(0.5).add(0.5),
      c = mix(U.shade, U.lit, ss(0.25, 0.85, l.mul(0.65).add(top.mul(0.35)))),
      d = length(positionWorld.sub(cameraPosition));
    mat.colorNode = mix(c, SKY.U.hor, ss(0, 1, d.div(max(U.far, 1))).mul(0.92)).add(U.flash.mul(0.5));
    for (let i = 0; i < 3; i++) {
      const m = new THREE.InstancedMesh(puff(100 + i), mat, MAX);
      m.count = 0;
      m.frustumCulled = false;
      m.renderOrder = -5;
      scene.add(m);
      heaps.push(m);
    }
  }
  const _m = new THREE.Matrix4(),
    _p = new THREE.Vector3(),
    _q = new THREE.Quaternion(),
    _s = new THREE.Vector3(),
    UP = new THREE.Vector3(0, 1, 0);
  const chance = (i, j) => seeded(((i * 73856093) ^ (j * 19349663)) >>> 0);
  function heap(cx) {
    const n = [0, 0, 0],
      x0 = cx - blown;
    // (few under a clear sky, many under a fair one; under a closed one they melt into the sheet)
    const many = smoothstep(0.05, 0.62, cur.cover) * 0.85;
    if (many > 0)
      ROWS.forEach((R, j) => {
        for (let i = Math.floor((x0 - SPAN) / CELL); i <= Math.floor((x0 + SPAN) / CELL); i++) {
          const r = chance(i, j + 3),
            u = r(),
            k = smoothstep(u, u + 0.12, many);
          if (k <= 0) continue;
          const g = Math.floor(r() * 3);
          if (n[g] >= MAX) continue;
          const s = R.s * (0.55 + 0.75 * r()) * k;
          _m.compose(
            _p.set((i + 0.15 + 0.7 * r()) * CELL + blown - ORIGIN.x, R.y * (0.9 + 0.35 * r()), R.z - 1500 * r()),
            _q.setFromAxisAngle(UP, (r() < 0.5 ? Math.PI : 0) + (r() - 0.5) * 0.7),
            _s.set(s * (0.9 + 0.5 * r()), s * (0.7 + 0.5 * r()), s)
          );
          heaps[g].setMatrixAt(n[g]++, _m);
        }
      });
    heaps.forEach((m, i) => {
      m.count = n[i];
      m.visible = n[i] > 0;
      if (n[i]) m.instanceMatrix.needsUpdate = true;
    });
  }

  /* ----- rain, snow ----- */
  /* They are drawn by themselves and laid over the picture when the lens (js/lens.js) is through with it (`over`): a
     drop leaves no depth, so that before a far wall it was blurred with the wall and before a near one it was not — it
     went out and lit up again on its way (the user, 2026-12-30: "in snow it ripples a lot"). What stands before a drop
     hides it by the scene's own depth. Out of focus are those near the camera: wider, and one sees through them. */
  const DROPS = 7000,
    BOX = [120, 60, 150], // m, round the camera's target: along the line, up, toward the camera
    SEES = [70, 38]; // … for a camera that sees so many m to each side of it, up and down; one further off: × as much
  let fall = null,
    sheet = null,
    left = false; // something of them is left in their picture
  function makeFall() {
    const g = new THREE.InstancedBufferGeometry(),
      S = new Float32Array(DROPS * 4),
      r = seeded(99);
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    for (let i = 0; i < S.length; i++) S[i] = r();
    g.setAttribute('seed', new THREE.InstancedBufferAttribute(S, 4));
    g.instanceCount = 0;
    const {
        attribute,
        vec2,
        vec3,
        float,
        fract,
        sin,
        mix,
        length,
        positionGeometry,
        varying,
        smoothstep: ss,
      } = THREE.TSL,
      mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false }),
      s = attribute('seed', 'vec4'),
      q = positionGeometry.xy,
      // (flakes sway, each in its own time)
      sway = sin(KIT.U.time.mul(s.w.mul(1.2).add(0.7)).add(s.z.mul(40)))
        .mul(0.45)
        .mul(U.snow),
      at = vec3(
        fract(s.x.add(U.off.x)).sub(0.5).mul(U.span.mul(BOX[0])).add(sway),
        fract(s.y.add(U.off.y)).mul(BOX[1]).sub(5).mul(U.span),
        s.z.mul(BOX[2]).sub(50).mul(U.span)
      ),
      // (the camera looks along −z: how far off a drop is, and how much nearer than what is in focus)
      away = U.eye.sub(at.z).max(8),
      close = U.eye.div(away).sub(1).div(3).clamp(0, 1),
      // (one that would be smaller than a pixel and a half is as large as that, and the paler: it would twinkle)
      least = U.pixel.mul(away.div(U.eye)).mul(mix(1.05, 1.5, U.snow)),
      own = mix(
        U.size.y.mul(s.w.mul(0.7).add(0.6)),
        U.size.y.mul(s.w.mul(0.8).add(0.5)).mul(close.mul(0.9).add(1)),
        U.snow
      ),
      long = own.max(least),
      slim = mix(U.size.x.mul(close.mul(0.6).add(1)), long, U.snow),
      wide = slim.max(least),
      pale = mix(slim.div(wide), own.div(long).mul(own.div(long)), U.snow),
      side = vec2(U.way.y, U.way.x.negate()),
      flat = side.mul(q.x.mul(wide)).add(U.way.mul(q.y.mul(long)));
    mat.positionNode = at.add(vec3(flat, 0));
    const o = varying(q, 'vDrop'),
      thin = varying(float(1).sub(close.mul(0.5)).mul(pale), 'vThin');
    mat.colorNode = mix(U.drop, U.flake, U.snow);
    // (soft to its very edge: there is no multisampling here)
    mat.userData.veil = mix(float(1).sub(o.y.mul(o.y)).mul(float(1).sub(o.x.abs())), ss(1, 0.2, length(o)), U.snow)
      .mul(U.veil)
      .mul(thin);
    mat.opacityNode = mat.userData.veil;
    fall = new THREE.Mesh(g, mat);
    fall.frustumCulled = false;
    fall.visible = false;
    sheet = new THREE.Scene();
    sheet.add(fall);
  }
  /* the picture of what falls, to be laid over the scene's (`pass`): its pass; × its alpha already */
  function over(pass) {
    const { perspectiveDepthToViewZ, positionView, screenUV, smoothstep: ss } = THREE.TSL,
      d = perspectiveDepthToViewZ(pass.getTextureNode('depth').sample(screenUV).r, pass._cameraNear, pass._cameraFar),
      p = THREE.TSL.pass(sheet, pass.camera, { samples: 0, depthBuffer: false }),
      own = p.updateBefore;
    fall.material.opacityNode = fall.material.userData.veil.mul(ss(0, 0.5, positionView.z.sub(d)));
    // (nothing falls: nothing is drawn, once it is empty)
    p.updateBefore = function (frame) {
      if (!fall.visible && !left) return;
      left = fall.visible;
      this.camera = CAM.view;
      own.call(this, frame);
    };
    return p;
  }

  /* ----- a bolt: a ribbon with a branch, drawn anew each time ----- */
  const KNOTS = 15;
  let bolt = null;
  function makeBolt(scene) {
    const g = new THREE.BufferGeometry(),
      n = KNOTS * 2 * 2,
      ix = [];
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    for (let b = 0; b < 2; b++)
      for (let i = 0; i < KNOTS - 1; i++) {
        const k = (b * KNOTS + i) * 2;
        ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
      }
    g.setIndex(ix);
    const mat = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, fog: false, transparent: true });
    mat.colorNode = THREE.TSL.vec3(2.6, 2.7, 3.4);
    mat.opacityNode = THREE.TSL.clamp(U.flash.mul(3), 0, 1);
    bolt = new THREE.Mesh(g, mat);
    bolt.frustumCulled = false;
    bolt.visible = false;
    scene.add(bolt);
  }
  function strike(cam) {
    flash = 1;
    bolt.visible = rnd() < 0.6;
    if (!bolt.visible) return;
    const z = -5200 - 3500 * rnd(),
      half = Math.tan((cam.fov * Math.PI) / 360) * cam.aspect * -z,
      p = bolt.geometry.attributes.position;
    let x = cam.position.x + (rnd() * 1.5 - 0.75) * half,
      fork = null;
    bolt.position.set(0, 0, z);
    for (let b = 0; b < 2; b++) {
      let y = 900;
      if (b) [x, y] = fork;
      const end = b ? y * 0.35 : -20,
        dy = (y - end) / (KNOTS - 1);
      for (let i = 0; i < KNOTS; i++) {
        const w = (b ? 3 : 6) * (1 - (0.6 * i) / KNOTS),
          k = (b * KNOTS + i) * 2;
        p.setXYZ(k, x - w, y, 0);
        p.setXYZ(k + 1, x + w, y, 0);
        if (!b && i === 5) fork = [x, y];
        x += (rnd() - 0.5) * 120 + (b ? 34 : 0);
        y -= dy;
      }
    }
    p.needsUpdate = true;
  }

  /* ---------- the step ---------- */
  const HOLD = 4; // s: the longest a flash waits for a beat
  function init(scene) {
    uniforms();
    makeHeaps(scene);
    makeFall();
    makeBolt(scene);
  }
  function update(dt, cam, target) {
    if (looked < 0 || T - looked > 2 || T < looked) {
      looked = T;
      want = look();
    }
    // (at a high time scale the country changes in minutes: so does the weather)
    const k = fresh ? 1 : 1 - Math.exp(-dt / (CFG.timeScale > 5 ? 8 : 25));
    for (const n of KEYS) cur[n] = lerp(cur[n], want[n], k);
    if (fresh) cur.wet = cur.rain > 0 ? 1 : 0;
    fresh = false;
    const rain = cur.flakes < 0.5 ? cur.rain : 0,
      snow = cur.flakes < 0.5 ? 0 : cur.rain;
    // it gets wet in a minute and dries in ten
    cur.wet = clamp(cur.wet + (rain > 0.03 ? dt / 60 : -dt / 600) * (cur.flakes < 0.5 ? 1 : 3), 0, 1);
    cur.sun = shine();
    // how far one sees, as a share of what the land's own air lets through
    cur.see =
      (1 - 0.62 * smoothstep(0, 1, rain)) *
      (1 - 0.86 * Math.pow(snow, 0.6)) *
      Math.pow(0.028, cur.fog) *
      Math.pow(0.1, cur.dust);
    if (!U) return;
    gust = AUDIO.mix(0.6, 1.9, AUDIO.calm);
    KIT.U.wind.value = clamp(cur.wind * gust, 0.15, 3);
    KIT.U.wet.value = cur.wet;
    const wind = cur.wind * gust * 4.5; // m/s
    blown += wind * 1.6 * dt;
    U.drift.value = (U.drift.value + wind * dt * 0.00004) % 64;
    U.sheet.value = smoothstep(0.55, 1, cur.cover) * (1 - 0.6 * cur.fog);
    U.far.value = Math.min(46000, 42000 * Math.max(0.05, cur.see));
    heap(cam.position.x + ORIGIN.x);
    // what falls: against the train's way as it runs (less than it does: the eye goes with the train)
    const much = Math.max(rain, snow) * (1 - smoothstep(0.1, 0.6, TUBE.dark));
    fall.visible = much > 0.02;
    if (fall.visible) {
      const v = TRAIN.st.v,
        vx = snow ? wind * 0.3 - v * 0.14 : wind * 0.45 - v * 0.38,
        vy = snow ? -1.5 : -10.5,
        l = Math.hypot(vx, vy),
        high = Math.tan((cam.fov * Math.PI) / 360) * cam.position.distanceTo(target),
        span = Math.max(1, (high * cam.aspect) / SEES[0], high / SEES[1]),
        // (a pixel of the picture as it is drawn: on a weak card it is smaller than the window)
        px = (2 * high) / Math.max(1, Math.min(innerHeight, renderer.domElement.height));
      U.span.value = span;
      U.way.value.set(vx / l, vy / l);
      U.off.value.x = (((U.off.value.x + (vx * dt) / (BOX[0] * span)) % 1) + 1) % 1;
      U.off.value.y = (((U.off.value.y + (vy * dt) / (BOX[1] * span)) % 1) + 1) % 1;
      U.snow.value = snow ? 1 : 0;
      U.pixel.value = px;
      if (snow) U.size.value.set(0, 0.12);
      else U.size.value.set(0.032, 0.42 + 0.03 * l);
      U.eye.value = cam.position.z - target.z;
      U.veil.value = snow ? 0.92 : 0.42 + 0.2 * much;
      fall.geometry.instanceCount = Math.floor(DROPS * (snow ? 0.25 + 0.75 * much : 0.2 + 0.8 * much));
      fall.position.copy(target);
      fall.position.y = 0;
    }
    // thunder
    flash = flash > 0.01 ? flash * Math.exp(-dt * 6) : 0;
    if (flash < 0.2 && bolt.visible) bolt.visible = false;
    if (cur.storm > 0.3) {
      nextBolt -= dt;
      // (it is due; music that plays may hold it back for its next hard beat)
      if (nextBolt <= 0 && (AUDIO.on < 0.3 || AUDIO.strong || nextBolt < -HOLD)) {
        nextBolt = 8 + rnd() * 16;
        strike(cam);
      }
    }
    U.flash.value = flash * flash * (0.35 + 0.25 * SKY.state.day);
  }
  /* the train is somewhere else: its weather at once */
  function reset() {
    looked = -1;
    fresh = true;
  }
  return {
    KINDS,
    kind,
    climate,
    wander,
    sky,
    words,
    cur,
    init,
    update,
    over,
    reset,
    paint,
    dome,
    light,
    DROPS,
    get want() {
      return want;
    },
    /* the wind that blows (1: a breeze), with what the music makes of it */
    get wind() {
      return cur.wind * gust;
    },
    get flash() {
      return flash;
    },
    get fall() {
      return fall;
    },
    get heaps() {
      return heaps;
    },
    text: () => words(cur),
    degrees,
    /* … in a city, now: { text, deg } by its climate (whatever weather the scene is set to) */
    there(c) {
      const e = WORLD.adj[c.id][0],
        q = BIOME.at(WORLD.route(c.id, e ? (e.a === c.id ? e.b : e.a) : c.id), 0),
        S = BIOME.season(q.k, c.lat, CLIME.day()),
        ms = Date.now(),
        h = (((skyMs(c.lon) / 3600e3 + c.lon / 15) % 24) + 24) % 24,
        w = sky(q.k, c.lat, c.lon, ms, CLIME.day(), h, S.flakes);
      return { text: words(w), deg: degrees(q.k, c.lat, c.lon, q.elev, ms, CLIME.day(), h, w, S.snow, q.wet) };
    },
    /* … where the train is, now */
    here() {
      const P = CLIME.here,
        h = skyMs(P.lon) / 3600e3 + P.lon / 15;
      return degrees(P.k, P.lat, P.lon, P.elev, Date.now(), CLIME.day(), ((h % 24) + 24) % 24, cur, P.S.snow, P.wet);
    },
  };
})();
