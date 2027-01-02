'use strict';
/* What the train is made of (stage 3): the five themes, what each has to pull and to be pulled, and the presets a
   consist is put together by — PURE but for reading the register (`STOCK.DEFS`: which names exist, their cargoes
   and liveries). No THREE, no DOM; randomness from a seed.

   A consist is a list for `STOCK.consist`: [{ name, cargo?, livery?, flip? }, …], the head of the train first.
   `CONSIST.list({ theme, preset, cars }, seed)` makes one: `cars` vehicles behind whatever pulls them (a set that
   drives itself — a high-speed train — counts its own cars). Presets are the same nine keys in every theme; a theme that has no such train gives its nearest:
     express  a long-distance day train          mixed  whatever the yard had, in twos and threes
     night    a sleeper train                    bulk   one cargo in open wagons: coal, ore
     fast     the theme's fastest: a high-speed  tank   a train of tank wagons
              set, a streamliner                 box    containers, or covered vans
     local    a suburban one: a set of doors and benches, a push-pull
     railcar  a diesel set for the lines without wires (`T.railcar`; a theme without one gives its `local`)
   `CONSIST.custom(list)` checks a list made by hand in the depot panel (stage 3, part 2). */
const CONSIST = (() => {
  const PRESETS = ['express', 'night', 'fast', 'local', 'mixed', 'bulk', 'tank', 'box', 'railcar'],
    TITLES = {
      express: 'Express',
      night: 'Night train',
      fast: 'Fast train',
      local: 'Suburban train',
      mixed: 'Mixed freight',
      bulk: 'Coal and ore',
      tank: 'Tanker train',
      box: 'Container train',
      railcar: 'Diesel railcars',
    },
    MIN = 2,
    MAX = 30;
  /* a theme: what pulls a passenger train and a freight (several names: one is drawn; `diesel`: what does where there
     are no wires, if none of those can, by the kind of train; `heads`: how many of them, the second turned round), its coaches by role, its wagons by role, what closes a freight */
  // (no key of an object's own is a theme, a vehicle or a paint: a list may come from outside, js/save.js)
  const bare = o => Object.setPrototypeOf(o, null);
  const THEMES = bare({
    soviet: {
      title: 'Soviet',
      prefix: 'sov-',
      pass: ['sov-electric'],
      freight: ['sov-freight-electric', 'sov-freight-diesel'],
      diesel: { pass: ['sov-diesel'], freight: ['sov-freight-diesel'] },
      coach: {
        seat: 'sov-compartment',
        sleep: 'sov-sleeper',
        first: 'sov-first',
        diner: 'sov-diner',
        van: 'sov-baggage',
      },
      wagon: { open: 'sov-gondola', tank: 'sov-tank', box: 'sov-flat', boxCargo: ['c20x2', 'c40'] },
      // the suburban electric: every other car a motor car, from the first behind the cab on
      local: n => [
        { name: 'sov-emu-end' },
        ...Array.from({ length: Math.max(1, n - 2) }, (_, i) => ({ name: i % 2 ? 'sov-emu-car' : 'sov-emu-motor' })),
        { name: 'sov-emu-end', flip: true },
      ],
      // the suburban electric's cars between two that have engines
      railcar: n => [
        { name: 'sov-dmu-end' },
        ...Array.from({ length: n - 2 }, () => ({ name: 'sov-emu-car' })),
        { name: 'sov-dmu-end', flip: true },
      ],
    },
    european: {
      title: 'European',
      prefix: 'eur-',
      pass: ['eur-electric'],
      freight: ['eur-electric', 'eur-diesel'],
      diesel: { pass: ['eur-pass-diesel'], freight: ['eur-diesel'] },
      coach: { seat: 'eur-coach', sleep: 'eur-couchette', first: 'eur-coach', diner: 'eur-bistro' },
      wagon: { open: 'eur-open', tank: 'eur-tank', box: 'eur-flat', boxCargo: ['c20x3', 'c40c20', 'swap'] },
      // the high-speed set: a pantograph over one car in four, a bistro in the middle of a long one
      fast: n => {
        const m = Math.max(2, n - 2);
        return [
          { name: 'eur-hs-end' },
          ...Array.from({ length: m }, (_, i) => ({
            name: i % 4 === 1 ? 'eur-hs-panto' : m > 4 && i === m >> 1 ? 'eur-hs-bistro' : 'eur-hs-car',
          })),
          { name: 'eur-hs-end', flip: true },
        ];
      },
      // a push-pull: the locomotive pushes double-deck coaches, a driving trailer leads the other way
      local: n => [
        { name: 'eur-electric' },
        ...Array.from({ length: Math.max(1, n - 1) }, () => ({ name: 'eur-double' })),
        { name: 'eur-control', flip: true },
      ],
      // two cars back to back are a train, and several of those coupled
      railcar: n => Array.from({ length: n + (n % 2) }, (_, i) => ({ name: 'eur-dmu-end', flip: i % 2 > 0 })),
    },
    american: {
      title: 'North American',
      prefix: 'am-',
      pass: ['am-streamliner'],
      freight: ['am-road'],
      heads: 2,
      coach: { seat: 'am-coach', sleep: 'am-sleeper', first: 'am-lounge', diner: 'am-diner', van: 'am-baggage' },
      wagon: { open: 'am-hopper', tank: 'am-tank', box: 'am-well', boxCargo: ['c40c53', 'c53x2', 'c40x2'] },
      tail: 'am-caboose',
      local: n => [{ name: 'am-streamliner' }, ...Array.from({ length: n }, () => ({ name: 'am-coach' }))],
    },
    asian: {
      title: 'East Asian',
      prefix: 'asia-',
      pass: ['asia-express'],
      freight: ['asia-electric', 'asia-twin'],
      diesel: { pass: ['asia-diesel'], freight: ['asia-diesel'] },
      coach: { seat: 'asia-coach', sleep: 'asia-sleeper', first: 'asia-sleeper', diner: 'asia-diner', van: 'asia-van' },
      wagon: { open: 'asia-gondola', tank: 'asia-tank', box: 'asia-container', boxCargo: ['c12x5', 'c31x2', 'c20x3'] },
      // the high-speed set: an end car, cars — one in four with a pantograph —, an end car turned round
      fast: n => {
        const m = Math.max(2, n - 2);
        return [
          { name: 'asia-hs-end' },
          ...Array.from({ length: m }, (_, i) => ({ name: i % 4 === 1 ? 'asia-hs-panto' : 'asia-hs-car' })),
          { name: 'asia-hs-end', flip: true },
        ];
      },
      local: n => [
        { name: 'asia-commuter-end' },
        ...Array.from({ length: Math.max(1, n - 2) }, () => ({ name: 'asia-commuter-car' })),
        { name: 'asia-commuter-end', flip: true },
      ],
      // (each has a cab at both its ends)
      railcar: n => Array.from({ length: n }, () => ({ name: 'asia-dmu' })),
    },
    indian: {
      title: 'Indian',
      prefix: 'ind-',
      pass: ['ind-electric', 'ind-diesel'],
      freight: ['ind-electric', 'ind-diesel'],
      coach: { seat: 'ind-general', sleep: 'ind-sleeper', first: 'ind-ac', diner: 'ind-pantry', van: 'ind-guard' },
      wagon: { open: 'ind-open', tank: 'ind-tank', box: 'ind-flat', boxCargo: ['c40', 'c20x2'] },
      tail: 'ind-brake',
      guard: true,
      local: (n, rnd) => [
        { name: rnd() < 0.5 ? 'ind-electric' : 'ind-diesel' },
        ...Array.from({ length: n }, () => ({ name: 'ind-general' })),
      ],
    },
  });
  /* what takes the place of the car at the head of a suburban electric where there are no wires: one with an engine,
     of the same body and in the same paint; the cars behind it stay, the motor cars with their pantographs down (the
     user, 2027-01-01) */
  const TWIN = bare({ 'sov-emu-end': 'sov-dmu-end', 'asia-commuter-end': 'asia-dmu' });
  const D = () => STOCK.DEFS,
    has = n => !!D()[n],
    pick = (list, rnd) => list[Math.floor(rnd() * list.length)],
    clampCars = n => Math.max(MIN, Math.min(MAX, Math.round(+n || 0)));
  /* a wagon of a kind with one of its cargoes (not empty) */
  const loaded = (name, rnd, only) => {
    const c = (D()[name].cargo || []).filter(k => k !== 'none' && (!only || only.includes(k)));
    return c.length ? { name, cargo: pick(c, rnd) } : { name };
  };
  /* what pulls: one locomotive, or (heads: 2) two of them back to back */
  const head = (T, names, rnd) => {
    const name = pick(names, rnd);
    return T.heads === 2 && !D()[name].unit ? [{ name }, { name, flip: true }] : [{ name }];
  };

  /* what can pull a train of `kind` in a theme, with wires over the line or without them */
  function engines(T, kind, wire) {
    const names = T[kind],
      l = names.filter(n => has(n) && (D()[n].power === 'electric') === wire);
    return l.length ? l : wire || !T.diesel ? names : T.diesel[kind];
  }
  /* locomotives that run where there are no wires, those of a theme first (a shunter is left in its yard) */
  const free = theme =>
    STOCK.names()
      .filter(n => D()[n].kind === 'loco' && D()[n].power !== 'electric' && !D()[n].set && !/shunter|switcher/.test(n))
      .sort((a, b) => (themeBy(b) === theme) - (themeBy(a) === theme));
  /* one of them at the head of a train, as its railways would have it (heads: 2) */
  const alone = name => head(THEMES[themeBy(name)] || THEMES.soviet, [name], () => 0);
  const headOf = (theme, kind, wire, rnd) => {
      const T = THEMES[theme] || THEMES.soviet;
      return head(T, engines(T, kind, wire), rnd);
    },
    /* does a theme have an electric for it */
    powered = (theme, kind) => (THEMES[theme] || THEMES.soviet)[kind].some(n => has(n) && D()[n].power === 'electric'),
    /* the theme a vehicle is of */
    themeBy = name => Object.keys(THEMES).find(k => name.startsWith(THEMES[k].prefix)) || 'soviet';

  function passenger(T, n, rnd, night) {
    const C = T.coach,
      out = head(T, T.pass, rnd),
      body = [];
    // a van behind the locomotive (India: a guard's van at each end), the diner in the middle, the best coaches last
    const vans = C.van ? (T.guard && n >= 5 ? 2 : n >= 4 ? 1 : 0) : 0,
      diner = C.diner && n - vans >= 4 ? 1 : 0,
      rest = n - vans - diner,
      first = Math.min(Math.round(rest * (night ? 0.2 : 0.3)), rest - 1);
    for (let i = 0; i < rest; i++)
      body.push({ name: i >= rest - first ? C.first : night || i % 3 === 2 ? C.sleep : C.seat });
    if (diner) body.splice(Math.ceil(rest / 2), 0, { name: C.diner });
    if (vans) body.unshift({ name: C.van });
    if (vans === 2) body.push({ name: C.van, flip: true });
    return [...out, ...body];
  }
  function freight(T, n, rnd, what) {
    const W = T.wagon,
      out = head(T, T.freight, rnd),
      m = T.tail ? n - 1 : n,
      all = Object.keys(D()).filter(k => k.startsWith(T.prefix) && D()[k].kind === 'freight' && k !== T.tail);
    if (what === 'bulk') {
      // one cargo from end to end
      const cargo = pick(
        ['coal', 'ore', 'gravel'].filter(c => (D()[W.open].cargo || []).includes(c)),
        rnd
      );
      for (let i = 0; i < m; i++) out.push({ name: W.open, cargo });
    } else if (what === 'tank') {
      const lv = Object.keys(D()[W.tank].liveries),
        a = pick(lv, rnd);
      // (blocks of a colour: a train from one refinery, a few wagons of another's)
      for (let i = 0; i < m; i++) out.push({ name: W.tank, livery: i % 7 === 5 ? pick(lv, rnd) : a });
    } else if (what === 'box') {
      for (let i = 0; i < m; i++) out.push(loaded(W.box, rnd, W.boxCargo));
    } else {
      // whatever the yard had: wagons of a kind in twos and threes
      for (let w = 0; w < m && all.length;) {
        const v = loaded(pick(all, rnd), rnd);
        v.livery = pick(Object.keys(D()[v.name].liveries), rnd);
        for (let k = rnd() < 0.45 ? 2 : 1; k > 0 && w < m; k--, w++) out.push({ ...v });
      }
    }
    if (T.tail) out.push({ name: T.tail });
    return out;
  }

  /* the consist of a state { theme, preset, cars } → the list; seeded: the same train every time */
  function list(state, seed = 1) {
    const T = THEMES[state.theme] || THEMES.soviet,
      preset = PRESETS.includes(state.preset) ? state.preset : 'express',
      n = clampCars(state.cars ?? 9),
      rnd = seeded((seed >>> 0) * 131 + PRESETS.indexOf(preset) * 17 + n);
    let out;
    if (T[preset]) out = T[preset](n, rnd);
    else if (preset === 'express' || preset === 'night' || preset === 'fast')
      out = passenger(T, n, rnd, preset === 'night');
    else if (preset === 'railcar') out = T.local(n, rnd);
    else out = freight(T, n, rnd, preset);
    return out.filter(v => has(v.name));
  }
  /* a list made by hand: only what exists, something that drives at its head, no longer than a train may be →
     { list, ok, why } */
  /* … and every entry of it only what its vehicle can have: a cargo nobody knows (a code from a newer version) is the
     vehicle's usual one, a livery likewise */
  function entry(v) {
    const d = D()[v.name],
      no = {
        cargo: v.cargo !== undefined && !(d.cargo || []).includes(v.cargo),
        livery: v.livery !== undefined && !(typeof v.livery === 'string' && Object.hasOwn(d.liveries, v.livery)),
        paint: v.paint !== undefined && typeof v.paint !== 'string',
      };
    if (!no.cargo && !no.livery && !no.paint) return v;
    const out = { ...v };
    for (const k in no) if (no[k]) delete out[k];
    return out;
  }
  function custom(items) {
    const out = (Array.isArray(items) ? items : [])
        .filter(v => v && typeof v.name === 'string' && has(v.name) && !D()[v.name].front)
        .slice(0, MAX + 3)
        .map(entry),
      first = out[0] && D()[out[0].name];
    if (!out.length) return { list: [], ok: false, why: 'empty' };
    if (first.kind !== 'loco' && !first.cab) return { list: out, ok: false, why: 'nothing pulls it' };
    return { list: out, ok: true, why: '' };
  }
  /* what is kept of a train (`TRAIN.keep`) as it may be: from the storage, from a code; null: nothing of it is any good */
  function kept(o) {
    const plain = q => !!q && typeof q === 'object' && !Array.isArray(q),
      text = s => (typeof s === 'string' ? s.slice(0, 40) : undefined);
    if (!plain(o)) return null;
    const c = custom(o.custom);
    return {
      theme: THEMES[o.theme] ? o.theme : undefined,
      preset: PRESETS.includes(o.preset) ? o.preset : undefined,
      cars: Number.isFinite(o.cars) ? clampCars(o.cars) : undefined,
      custom: c.ok ? c.list : null,
      auto: typeof o.auto === 'boolean' ? o.auto : undefined,
      made: typeof o.made === 'boolean' ? o.made : undefined,
      second: text(o.second),
      paint: text(o.paint),
      deco: plain(o.deco) ? o.deco : undefined,
    };
  }
  /* what a theme can be built from, for the depot panel: { locos, pass, freight } — names */
  function stock(theme) {
    const T = THEMES[theme] || THEMES.soviet,
      names = Object.keys(D()).filter(k => k.startsWith(T.prefix) && !D()[k].part);
    return {
      locos: names.filter(k => D()[k].kind === 'loco' || D()[k].cab),
      pass: names.filter(k => D()[k].kind === 'pass' && !D()[k].cab),
      freight: names.filter(k => D()[k].kind === 'freight'),
    };
  }
  /* the theme of a country's railways (ISO code, continent): what one meets on the line there */
  const BY_ISO = {
    soviet: 'RU BY UA KZ UZ TM KG TJ AZ AM GE MD LT LV EE MN',
    asian: 'CN JP KR KP TW VN TH MY ID PH SG LA KH MM HK',
    indian: 'IN PK BD LK NP MU MV RE',
    american: 'US CA MX AU NZ',
  };
  function themeOf(iso, cont) {
    for (const k in BY_ISO) if (BY_ISO[k].split(' ').includes(iso)) return k;
    return (
      {
        Europe: 'european',
        Asia: 'european',
        Africa: 'indian',
        'South America': 'indian',
        'North America': 'american',
        Oceania: 'american',
      }[cont] || 'european'
    );
  }
  /* is it a passenger train (doors open at a station, lit windows) or a freight */
  const kindOf = l => (l.some(v => has(v.name) && D()[v.name].kind === 'pass') ? 'pass' : 'freight');

  return {
    THEMES,
    PRESETS,
    TITLES,
    TWIN,
    MIN,
    MAX,
    list,
    custom,
    kept,
    stock,
    head: headOf,
    free,
    alone,
    powered,
    themeBy,
    kindOf,
    clampCars,
    themeOf,
  };
})();
