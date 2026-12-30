// The world (stage 0): js/world.js on its own — pure — over the baked data: the graph joins every city of a
// hemisphere, the routes are believable, the stops are seeded
const fs = require('fs'),
  path = require('path'),
  vm = require('vm');
const { test, expect } = require('@playwright/test');
const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const SRC = read('js/names.js') + '\n' + read('js/world.js');
const DATA = ['countries', 'cities', 'graph', 'water', 'outlines'].map(n => read(`js/data/${n}.js`)).join('\n');

/* js/world.js alone, with nothing of a browser: no THREE, no DOM, no Date; Math.random throws */
function pureWorld() {
  const M = Object.create(null);
  for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k];
  M.random = () => {
    throw new Error('Math.random in a pure file');
  };
  const ctx = vm.createContext({
    Math: M,
    Map,
    Set,
    Number,
    Infinity,
    NaN,
    Object,
    Array,
    String,
    Error,
    Float64Array,
    Uint8Array,
  });
  vm.runInContext(DATA + '\n' + SRC + '\nthis.WORLD = Object.assign(WORLD, { NAMES });', ctx);
  return ctx.WORLD;
}
let W;
const city = (name, cc) => {
  const c = W.byName(name, cc);
  if (!c) throw new Error('no city ' + name);
  return c.id;
};
const iso = id => W.countries[id].iso;
/* the same stream as seeded() in js/core.js */
const stream = seed => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

test.beforeAll(() => {
  W = pureWorld();
});

test('world.js is pure: no THREE, DOM, Date or Math.random', () => {
  const code = SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  expect(code).not.toMatch(/\bTHREE\b|\bdocument\b|\bwindow\b|\bDate\b|Math\.random|performance|localStorage/);
});

test('the cities: thousands of them, both hemispheres, native names in their own script', () => {
  const E = W.cities.filter(c => c.hemi === 'E').length,
    Wn = W.cities.filter(c => c.hemi === 'W').length;
  expect(E).toBeGreaterThan(3000);
  expect(Wn).toBeGreaterThan(700);
  for (const c of W.cities) expect(c.pop).toBeGreaterThanOrEqual(100000);
  expect(W.cities[city('Moscow', 'RU')].nat).toBe('Москва');
  expect(W.cities[city('Tokyo', 'JP')].nat).toBe('東京');
  expect(W.cities[city('Beijing', 'CN')].nat).toBe('北京');
  expect(W.cities[city('Chennai', 'IN')].nat).toMatch(/^[஀-௿\s]+$/);
  expect(W.cities[city('Lucknow', 'IN')].nat).toMatch(/^[ऀ-ॿ\s]+$/);
  expect(W.cities[city('Berlin', 'DE')].nat).toBe('');
  // suburbs are merged into the big city whose radius they are in, not only the nearest one kept (Saitama)
  expect(W.byName('Kawaguchi', 'JP')).toBeUndefined();
});

test('the graph joins every city of a hemisphere, and never the two hemispheres', () => {
  for (const e of W.edges) expect(W.cities[e.a].hemi).toBe(W.cities[e.b].hemi);
  for (const h of ['E', 'W']) {
    const all = W.cities.filter(c => c.hemi === h),
      seen = new Set([all[0].id]),
      todo = [all[0].id];
    while (todo.length) {
      const u = todo.pop();
      for (const e of W.adj[u]) {
        const v = e.a === u ? e.b : e.a;
        if (!seen.has(v)) {
          seen.add(v);
          todo.push(v);
        }
      }
    }
    const lost = all.filter(c => !seen.has(c.id)).map(c => c.name);
    expect(lost, h + ': cities the graph does not reach').toEqual([]);
  }
});

test('believable routes: the Trans-Siberian, across Europe, America coast to coast', () => {
  const tsr = W.route(city('Moscow', 'RU'), city('Vladivostok', 'RU'));
  expect(tsr.length).toBeGreaterThan(8500);
  expect(tsr.length).toBeLessThan(11500);
  // … and keeps to Russia, round Baikal through Irkutsk (not across China by the nearest neighbours)
  expect(tsr.events.filter(e => e.kind === 'border')).toEqual([]);
  expect(tsr.cities).toContain(city('Irkutsk', 'RU'));
  const us = W.route(city('New York City', 'US'), city('Los Angeles', 'US'));
  expect(us.length).toBeGreaterThan(4000);
  expect(us.length).toBeLessThan(5600);
  // Berlin → Novosibirsk crosses Poland and Belarus and Russia's borders, in that order
  const r = W.route(city('Berlin', 'DE'), city('Novosibirsk', 'RU')),
    seq = r.events.filter(e => e.kind === 'border').map(e => iso(e.from) + '>' + iso(e.to));
  expect(seq[0]).toBe('DE>PL');
  expect(seq).toContain('PL>BY');
  expect(seq.join(' ')).toMatch(/BY>RU/);
  // km never go back, and the route ends where its cities are
  for (let i = 1; i < r.km.length; i++) expect(r.km[i]).toBeGreaterThanOrEqual(r.km[i - 1]);
  const end = W.along(r, r.length),
    to = W.cities[r.to];
  expect(W.gcKm(end.lat, end.lon, to.lat, to.lon)).toBeLessThan(2);
});

test('the seas are crossed by bridges, train ferries and the tunnel under the Channel, never by land', () => {
  const kinds = r => new Set(r.events.map(e => e.kind));
  const jp = W.route(city('Beijing', 'CN'), city('Tokyo', 'JP'));
  expect([...kinds(jp)].some(k => k === 'ferry' || k === 'bridge')).toBe(true);
  const nz = W.route(city('Sydney', 'AU'), city('Auckland', 'NZ'));
  expect(kinds(nz).has('ferry')).toBe(true);
  const uk = W.route(city('London', 'GB'), city('Paris', 'FR'));
  // (the one tunnel there is)
  expect(kinds(uk).has('tunnel')).toBe(true);
  expect(W.edges.filter(e => e.kind === 'tunnel').length).toBe(1);
  const hi = W.route(city('Los Angeles', 'US'), city('Honolulu', 'US'));
  expect(kinds(hi).has('ferry')).toBe(true);
  // a ferry is a long crossing, a bridge a short one
  for (const e of W.edges) if (e.kind === 'bridge') expect(e.water).toBeLessThanOrEqual(60);
  for (const e of W.edges) if (e.kind === 'ferry') expect(e.water).toBeGreaterThan(60);
});

test('the nearest city keeps to the hemisphere asked', () => {
  const lon = W.cities[W.nearest(51.5, -0.1, 'W')];
  expect(lon.hemi).toBe('W');
  expect(W.cities[W.nearest(51.5, -0.1, 'E')].name).toBe('London');
});

test('stops: the destination always, the rest by chance, seeded, never two close together', () => {
  const r = W.route(city('Moscow', 'RU'), city('Vladivostok', 'RU')),
    a = [...W.pickStops(r, stream(5))],
    b = [...W.pickStops(r, stream(5))];
  expect(a).toEqual(b);
  expect(a).toContain(r.to);
  expect(a.length).toBeGreaterThan(3);
  const km = id => r.events.find(e => e.kind === 'city' && e.city === id).km,
    ks = a.map(km).sort((x, y) => x - y);
  for (let i = 1; i < ks.length; i++) expect(ks[i] - ks[i - 1]).toBeGreaterThanOrEqual(W.STOP_GAP - 1e-6);
});

test('names: every correction has its city, what is shown reads as a name, and fits a board', () => {
  const N = W.NAMES,
    bad = [],
    keys = new Set(W.cities.map(c => c.cc + '|' + c.key)),
    deg = new Set(W.cities.map(c => `${c.cc}|${c.key}@${Math.trunc(c.lat)}`));
  for (const [cc, f] of Object.entries(N.FIX))
    for (const k in f) if (!(k.includes('@') ? deg : keys).has(cc + '|' + k)) bad.push(cc + ' ' + k);
  expect(bad, 'corrections of no city').toEqual([]);
  // no words round a name, no scholars' marks where the script is not Latin
  const odd = W.cities.filter(
    c => /\b(County|Province|District|Poblacion)\b|-si$|-shi$|Thị|Huyện|[/()]/.test(c.name) || !c.name.trim()
  );
  expect(odd.map(c => c.name)).toEqual([]);
  const marks = W.cities.filter(
    c => 'IR IQ EG SA IN JP KP RU'.split(' ').includes(c.cc) && /[^\x20-\x7e]/.test(c.name)
  );
  expect(marks.map(c => c.name)).toEqual([]);
  // the baked names still find their cities, and so do the shown ones
  expect(W.byName('Köln', 'DE').name).toBe('Cologne');
  expect(W.byName('Cologne', 'DE').key).toBe('Köln');
  expect(W.byName('Changji', 'CN').nat).toBe('昌吉');
  for (const w of [11, 20])
    for (const c of W.cities) {
      const s = N.fit(c.name, w);
      if (s.length > w || s.length < Math.min(3, c.name.length) || /[ -](de|del|of|dos|am|i)$/i.test(s)) bad.push(s);
    }
  expect(bad, 'cut badly').toEqual([]);
  expect(
    ['Rio de Janeiro', 'San Francisco', 'Santo Domingo', 'Johannesburg', 'Mar del Plata'].map(s => N.fit(s, 11))
  ).toEqual(['Rio', 'S Francisco', 'Sto Domingo', 'Johannesbu.', 'M del Plata']);
  expect(['Αθήνα', 'Երևան', 'თბილისი'].map(s => N.upper(s, ''))).toEqual(['ΑΘΗΝΑ', 'ԵՐԵՎԱՆ', 'თბილისი']);
  expect(N.upper('Denizli', 'TR')).toBe('DENİZLİ');
});
