'use strict';
/* The log (stage 8): what the train has seen since it first set out — one for both halves of the world. PURE but for
   STORE: no THREE, no DOM; the time comes in from the journey, which also tells it of time made up (a wallpaper that
   was closed: its cities have the hour the train was there at, not the hour it was opened).
   - `run(route, a, b, dt, ms)`: km a to b of a route were run in dt s: the kilometres (by night, at sea, by country),
     lines and cities passed, borders, breaks of gauge, crossings, rivers, how far north, south and high;
   - `stop(city, last, km, ms)`: the train stands in a city, `last`: its trip is over there, km long;
   - `cities`: a city stopped at → { n: how often, t: ms of the first time (0: not known), l: of the last, no: the
     how-manieth city it was, at: km run till then, tr: its train then (the head, a car, another), w, h: the weather and
     the hour the scene showed, where a setting made them others than the real ones } — all a postcard is drawn from
     (js/card.js);
   - `line(edge)`, `passed(city)`: is it known to the train.
   Kept as 'log' (the numbers) and 'log.cities'. A city is known by its name and country, `name|cc` (one of several of
   a name: `~2` …), so that it is found again when the data is baked anew; lines and passed cities are bits, good as
   long as the graph is the same (`STAMP`). Whatever is read is checked: a broken log is an empty one, never NaN. */
const LOG = (() => {
  const V = 1,
    STEP = 8, // km between two looks at where it is (js/data/land.js has a sample every 8 km)
    LUMP = 0.5; // km, or
  const LUMP_T = 5; // s: the journey's steps are taken together
  const C = WORLD.cities;

  /* ---------- names and bits ---------- */
  const KEY = [],
    BY = new Map();
  for (const c of C) {
    const k = c.name + '|' + c.cc;
    let q = k;
    for (let i = 2; BY.has(q); i++) q = k + '~' + i;
    BY.set(q, c.id);
    KEY.push(q);
  }
  const STAMP = (() => {
    let h = C.length;
    for (const e of WORLD.edges) h = (Math.imul(h, 31) + e.a * 7 + e.b) | 0;
    return `${WORLD.edges.length}.${C.length}.${(h >>> 0).toString(36)}`;
  })();
  const bits = n => new Uint8Array(Math.ceil(n / 8)),
    get = (b, i) => !!(b[i >> 3] & (1 << (i & 7))),
    put = (b, i) => {
      const was = get(b, i);
      b[i >> 3] |= 1 << (i & 7);
      return !was;
    },
    pack = b => btoa(String.fromCharCode(...b)),
    unpack = (s, n) => {
      const b = bits(n);
      try {
        const t = atob(s);
        for (let i = 0; i < Math.min(b.length, t.length); i++) b[i] = t.charCodeAt(i);
      } catch (e) {
        /* not one of ours: none */
      }
      return b;
    };

  /* ---------- what is kept ---------- */
  const COUNT = [
      'km', // all of it
      'road', // … really run before one's eyes: at a high time scale the way between two cities is compressed
      'roadNight',
      'sea', // … aboard a ferry
      'night', // … by night
      'hours', // under way
      'trips',
      'stops',
      'borders',
      'gauges',
      'ferry', // how many of them
      'bridge',
      'tunnel',
      'equator',
      'people', // carried
      'tonnes',
    ],
    // [how much, where]: the longest of a kind, the outermost places
    MET = ['aurora', 'rocket', 'meteor', 'newyear'], // what was seen on the way, how often
    MOST = ['trip', 'ferryKm', 'bridgeKm', 'tunnelKm', 'north', 'south', 'high'];
  let S, cities, lines, seen;
  function blank() {
    S = { since: 0, countries: {}, rivers: {}, sights: new Set(), met: {}, awards: {} };
    for (const k of COUNT) S[k] = 0;
    for (const k of MOST) S[k] = null;
    cities = new Map();
    lines = bits(WORLD.edges.length);
    seen = bits(C.length);
    part = null;
  }
  const num = (x, max = 1e15) => (typeof x === 'number' && x >= 0 && x <= max ? x : 0),
    text = s => (typeof s === 'string' ? s.slice(0, 80) : '');
  function read(o, list) {
    blank();
    if (!o || typeof o !== 'object' || o.v !== V) return false;
    S.since = num(o.since);
    for (const k of COUNT) S[k] = num(o[k]);
    for (const k of MOST)
      if (Array.isArray(o[k]) && typeof o[k][0] === 'number' && isFinite(o[k][0])) S[k] = [o[k][0], text(o[k][1])];
    const iso = new Set(WORLD.countries.map(c => c.iso));
    for (const [k, q] of Object.entries(o.countries || {}))
      if (iso.has(k) && Array.isArray(q)) S.countries[k] = [num(q[0]), num(q[1])];
    for (const [k, q] of Object.entries(o.rivers || {})) if (num(q)) S.rivers[text(k)] = num(q);
    for (const k of Array.isArray(o.sights) ? o.sights.slice(0, 2000) : [])
      if (/^[\w-]{1,60}$/.test(k)) S.sights.add(k);
    for (const k of MET) if (o.met && num(o.met[k])) S.met[k] = num(o.met[k]);
    for (const [k, q] of Object.entries(o.awards || {})) if (/^\w{1,30}$/.test(k) && num(q)) S.awards[k] = num(q);
    if (o.stamp === STAMP) {
      lines = unpack(o.lines, WORLD.edges.length);
      seen = unpack(o.seen, C.length);
    }
    for (const [k, q] of Object.entries(list && typeof list === 'object' ? list : {})) {
      if (!BY.has(k) || !Array.isArray(q)) continue;
      cities.set(BY.get(k), {
        n: Math.max(1, num(q[0])),
        t: num(q[1]),
        l: num(q[2]),
        no: num(q[3]),
        at: num(q[4]),
        tr: text(q[5]),
        w: text(q[6]),
        h: typeof q[7] === 'number' && q[7] >= 0 && q[7] < 24 ? q[7] : -1,
      });
      put(seen, BY.get(k));
    }
    return true;
  }
  const r2 = x => Math.round(x * 100) / 100;
  function write() {
    const o = {
      v: V,
      since: S.since,
      countries: {},
      rivers: S.rivers,
      sights: [...S.sights],
      met: S.met,
      awards: S.awards,
      stamp: STAMP,
      lines: pack(lines),
      seen: pack(seen),
    };
    for (const k of COUNT) o[k] = r2(S[k]);
    for (const k of MOST) if (S[k]) o[k] = [r2(S[k][0]), S[k][1]];
    for (const k in S.countries) o.countries[k] = [S.countries[k][0], r2(S.countries[k][1])];
    return o;
  }
  const writeCities = () =>
    Object.fromEntries(
      [...cities].map(([id, q]) => [KEY[id], [q.n, q.t, q.l, q.no, Math.round(q.at), q.tr, q.w, q.h]])
    );

  /* ---------- on the way ---------- */
  let part = null, // what of the way is not yet in the book
    fresh = false; // a city was added
  const most = (k, x, where, less) => {
    if (!S[k] || (less ? x < S[k][0] : x > S[k][0])) S[k] = [x, where];
  };
  const isoOf = c => (WORLD.countries[c] || {}).iso;
  function country(c, km, ms) {
    const iso = isoOf(c);
    if (!iso) return;
    const q = S.countries[iso] || (S.countries[iso] = [ms, 0]);
    q[1] += km;
  }
  function run(r, a, b, dt, ms) {
    if (part && (part.r !== r || Math.abs(part.b - a) > 1e-6)) flush();
    if (!part) part = { r, a, b, dt: 0, ms };
    part.b = b;
    part.dt += dt;
    part.ms = ms;
    if (part.b - part.a > LUMP || part.dt > LUMP_T) flush();
  }
  function flush() {
    if (!part) return;
    const { r, a, b, dt, ms } = part;
    part = null;
    S.since = S.since || ms;
    S.km += b - a;
    S.hours += dt / 3600;
    if (!(b > a)) return;
    // where it was: a look every few kilometres
    const n = Math.max(1, Math.ceil((b - a) / STEP)),
      d = (b - a) / n;
    let was = WORLD.along(r, a);
    for (let i = 1; i <= n; i++) {
      const k = a + d * i,
        p = WORLD.along(r, k),
        sea = WORLD.seaAt(r, k - d / 2),
        t = ms - dt * 1000 * (1 - i / n),
        near = C[WORLD.lastCity(r, k)].name;
      if (SUN.at(t, p.lat, p.lon).el < -4) S.night += d;
      if (sea && sea.kind === 'ferry') S.sea += d;
      else country(WORLD.countryAt(r, k), d, t);
      if (was.lat < 0 !== p.lat < 0) S.equator++;
      most('north', p.lat, near);
      most('south', p.lat, near, true);
      if (!sea && r.legs.length) most('high', Math.round(BIOME.at(r, k).elev), near);
      was = p;
    }
    // what it came past
    const now = ev => ev.km > a + 1e-9 && ev.km <= b + 1e-9;
    for (const ev of r.events) {
      if (!now(ev)) continue;
      if (ev.kind === 'city') put(seen, ev.city);
      else if (ev.kind === 'border') S.borders++;
      else if (ev.kind === 'gauge') S.gauges++;
      else if (ev.kind === 'ferry' || ev.kind === 'bridge' || ev.kind === 'tunnel') {
        S[ev.kind]++;
        const own = r.seas.filter(s => s.edge === ev.edge),
          e = WORLD.edges[ev.edge];
        most(
          ev.kind + 'Km',
          own.reduce((m, s) => Math.max(m, s.km1 - s.km0), 0),
          `${C[e.a].name} – ${C[e.b].name}`
        );
      }
    }
    for (const q of r.rivers)
      if (now(q)) {
        const name = DATA_WATER.names[q.river];
        if (name) S.rivers[name] = (S.rivers[name] || 0) + 1;
      }
    let k = 0;
    for (const l of r.legs) {
      k += l.e.km;
      if (k > a + 1e-6 && k <= b + 1e-6) put(lines, l.e.id);
    }
  }
  /* what a train carries: { people, tonnes } of a list of vehicles (js/consist.js) */
  const SEATS = 42; // a coach's passengers, in the mean
  function load(list) {
    const o = { people: 0, tonnes: 0 };
    for (const v of list || []) {
      const d = STOCK.DEFS[v.name];
      if (!d) continue;
      if (TRACTION.isPass(v.name)) o.people += SEATS;
      else if (d.kind === 'freight') o.tonnes += TRACTION.mass(v) - TRACTION.mass({ ...v, load: 0 });
    }
    return o;
  }
  let told = null;
  /* the train in a few words, for its picture: what heads it, a car, another kind of car */
  function trainOf(list) {
    const out = [];
    for (const v of list || []) {
      const eng = (STOCK.DEFS[v.name] || {}).kind === 'loco';
      if (out.length < 3 && !out.includes(v.name) && (!eng || !out.length)) out.push(v.name);
    }
    return out.join(',').slice(0, 80);
  }
  function stop(id, last, km, ms, list, how = {}) {
    flush();
    const l = load(list),
      had = cities.get(id);
    S.since = S.since || ms;
    S.stops++;
    // (at a stop on the way a third of them get off, and others on; so with the freight)
    S.people += Math.round(l.people * (last ? 1 : 1 / 3));
    S.tonnes += l.tonnes * (last ? 1 : 1 / 3);
    if (last && km > 0) S.trips++;
    const c = had || {
      n: 0,
      t: ms,
      l: ms,
      no: cities.size + 1,
      at: S.km,
      tr: trainOf(list),
      w: how.w || '',
      h: how.h >= 0 ? Math.round(how.h * 100) / 100 : -1,
    };
    c.n++;
    c.l = ms;
    cities.set(id, c);
    put(seen, id);
    country(C[id].country, 0, ms);
    fresh = true;
    if (told) told(id, { first: !had, last, ms });
    return !had;
  }
  /* a trip's end: how long it was, from where */
  function trip(from, to, km) {
    if (km > 0) most('trip', km, `${C[from].name} – ${C[to].name}`);
  }

  /* km really run (by night or by day) */
  function road(km, night) {
    if (!(km > 0)) return;
    S.road += km;
    if (night) S.roadNight += km;
  }
  /* a landmark was in the picture; something rare was seen */
  const sight = name => void S.sights.add(name.replace(/^landmark-/, ''));
  const met = k => void (MET.includes(k) && (S.met[k] = (S.met[k] || 0) + 1));
  /* the year by the sun where the train is: does it turn while it is under way? */
  let year = 0;
  function clock(ms, lon, runs) {
    const y = new Date(ms + lon * 240e3).getUTCFullYear();
    if (year && y === year + 1 && runs) met('newyear');
    year = y;
  }

  function save() {
    flush();
    STORE.set('log', write());
    if (fresh) STORE.set('log.cities', writeCities());
    fresh = false;
  }
  /* the first time there is a log: the cities the journeys kept so far had been to — when, nobody knows */
  function load_() {
    if (read(STORE.get('log'), STORE.get('log.cities'))) return;
    for (const h of ['E', 'W']) {
      const j = STORE.get('journey.' + h);
      for (const id of (j && Array.isArray(j.visited) && j.visited) || []) {
        if (!C[id] || cities.has(id)) continue;
        cities.set(id, { n: 1, t: 0, l: 0, no: cities.size + 1, at: 0, tr: '', w: '', h: -1 });
        put(seen, id);
        country(C[id].country, 0, 0);
        fresh = true;
      }
    }
  }
  blank();

  return {
    run,
    stop,
    trip,
    road,
    sight,
    met,
    clock,
    flush,
    save,
    load: load_,
    read,
    write,
    writeCities,
    blank,
    KEY,
    BY,
    STAMP,
    get S() {
      return S;
    },
    get cities() {
      return cities;
    },
    line: id => get(lines, id),
    passed: id => get(seen, id),
    /* fn(city, { first, last, ms }): the train has stopped in a city */
    set onStop(fn) {
      told = fn;
    },
  };
})();
