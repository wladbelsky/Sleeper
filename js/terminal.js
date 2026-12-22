'use strict';
/* What a goods train is loaded at (stage 4, part 2): which freight terminal a wagon belongs to, what happens to its
   load there, and what a yard is made of. Reads the registers (`STOCK.DEFS`, `INFRA.DEFS`); randomness from a
   stream handed in.

   A wagon's **terminal** is one of `KINDS` — by what it carries, or (empty, or its load not to be seen: a tank, a
   van, a covered hopper) by what its kind is loaded with. A train that stops is given the terminal most of its
   wagons belong to (js/line.js lays it where they stand); there **the cargo changes by itself** (the user,
   2026-12-22: "loaded or unloaded there"): `turn` — if more of them are loaded than empty, the loaded ones are
   unloaded, else the empty ones are loaded with something of the terminal's. The depot panel's "Next cargo" stays
   for choosing by hand. */
const TERMINAL = (() => {
  const KINDS = {
    container: { def: 'freight-container', cargo: /^(c\d|swap|tanks)/ },
    bulk: { def: 'freight-coal', cargo: /^(coal|ore|gravel|sand)$/ },
    grain: { def: 'freight-grain' },
    oil: { def: 'freight-oil' },
    timber: { def: 'freight-timber', cargo: /^(logs|lumber)$/ },
    cars: { def: 'freight-cars', cargo: /^cars$/ },
    goods: { def: 'freight-goods', cargo: /^(scrap|pipes|coils|tractors|machinery)$/ },
  };
  // a wagon whose load is not seen: by its name
  const BY_NAME = [
    [/tank/, 'oil'],
    [/hopper/, 'grain'],
    [/box|van|coil/, 'goods'],
    [/autorack|carrier/, 'cars'],
    [/timber|logs|centerbeam/, 'timber'],
    [/well|container|flat/, 'container'],
  ];
  const byCargo = c => Object.keys(KINDS).find(k => KINDS[k].cargo && KINDS[k].cargo.test(c)) || null,
    pick = (list, rnd) => list[Math.floor(rnd() * list.length)];
  /* the terminal of a vehicle { name, cargo } — null: none (a locomotive, a coach, a brake van) */
  function of(v) {
    const d = STOCK.DEFS[v.name];
    if (!d || d.kind !== 'freight') return null;
    const c = v.cargo ?? (d.cargo ? d.cargo[0] : '');
    if (c && c !== 'none') return byCargo(c);
    for (const k of d.cargo || []) if (k !== 'none' && byCargo(k)) return byCargo(k);
    const m = BY_NAME.find(e => e[0].test(v.name));
    return m ? m[1] : null;
  }
  /* is its load seen (so that it can be seen to change) */
  const shows = v => !!(STOCK.DEFS[v.name] && STOCK.DEFS[v.name].cargo),
    loaded = v => (v.cargo ?? STOCK.DEFS[v.name].cargo[0]) !== 'none';
  /* the train `list` at a terminal of `kind`: → [{ i, from, to }] — the entries whose cargo changes (to 'none':
     unloaded). `prefer`: the cargo the terminal deals in (a bulk loader's heap) */
  function turn(list, kind, rnd, prefer) {
    const mine = list.map((v, i) => ({ v, i })).filter(e => shows(e.v) && of(e.v) === kind),
      full = mine.filter(e => loaded(e.v)),
      empty = mine.filter(e => !loaded(e.v));
    if (full.length >= empty.length)
      return full.map(e => ({ i: e.i, from: e.v.cargo ?? STOCK.DEFS[e.v.name].cargo[0], to: 'none' }));
    return empty
      .map(e => {
        const fits = STOCK.DEFS[e.v.name].cargo.filter(c => c !== 'none' && byCargo(c) === kind);
        return fits.length ? { i: e.i, from: 'none', to: fits.includes(prefer) ? prefer : pick(fits, rnd) } : null;
      })
      .filter(Boolean);
  }

  /* a thing's variant as `INFRA.make` would take it, its length, how far behind the line it reaches */
  const variantOf = (name, v) => {
      const d = INFRA.DEFS[name];
      return d.variants ? (d.variants.includes(v) ? v : d.variants[0]) : '';
    },
    lenOf = (name, v) => INFRA.template(name, variantOf(name, v)).meta.len ?? INFRA.DEFS[name].len,
    depthOf = (name, v) => -INFRA.template(name, variantOf(name, v)).min[2];

  /* the units of a terminal of `kind`, `n` of them: → [{ name, variant, livery }]; `cargo`: what a bulk loader's
     heaps are of */
  function units(kind, n, rnd, cargo) {
    const name = KINDS[kind].def,
      d = INFRA.DEFS[name],
      variant = d.variants ? pick(d.variants, rnd) : '',
      lv = Object.keys(d.liveries || {}),
      livery = lv.includes(cargo) ? cargo : lv.length ? pick(lv, rnd) : '';
    return Array.from({ length: n }, () => ({ name, variant, livery }));
  }

  /* A yard for a place of `size`, no longer than `room` metres: → [{ name, variant }] west to east, or null (a
     town may have none; no room). How many tracks and how long by the place's size and by chance (the user,
     2026-12-22: "its length, and whether there is a depot, differ from station to station"): the throat off the
     line, the tracks, perhaps a hump in the middle of a great one, and at its end the throat back into the line —
     or a locomotive depot, a fuelling point, or nothing: buffer stops (`INFRA.deadEnds`, set by whoever lays it) */
  const YARD = {
    town: { p: 0.45, n: [4], k: [2, 4] },
    city: { p: 0.8, n: [4, 8], k: [3, 6] },
    big: { p: 0.9, n: [8, 12], k: [4, 9] },
    metropolis: { p: 1, n: [12, 16], k: [6, 12] },
  };
  function yard(size, rnd, room, must) {
    const Y = YARD[size];
    if (!Y || (rnd() > Y.p && !must)) return null;
    const n = pick(Y.n, rnd),
      e = rnd(),
      shed = pick(INFRA.DEFS['depot-shed'].variants, rnd),
      fuel = rnd() < 0.5,
      hump = n >= 8 && (must || ((size === 'big' || size === 'metropolis') && rnd() < 0.5)),
      tr = { name: 'yard-tracks', variant: String(n) };
    let k = Y.k[0] + Math.floor(rnd() * (Y.k[1] - Y.k[0] + 1)),
      tail =
        e < 0.45
          ? [{ name: 'yard-throat', variant: 'out-' + n }]
          : e < 0.75 && n >= 8
            ? [{ name: 'depot-shed', variant: shed }, ...(fuel && shed !== 'round' ? [{ name: 'depot-fuel' }] : [])]
            : fuel
              ? [{ name: 'depot-fuel' }]
              : [];
    const make = (k, h) => [
        { name: 'yard-throat', variant: 'in-' + n },
        ...Array(h ? Math.ceil(k / 2) : k).fill(tr),
        ...(h
          ? [
              { name: 'yard-throat', variant: 'neck-' + n },
              { name: 'yard-hump', variant: String(n) },
              ...Array(Math.floor(k / 2) + 1).fill(tr),
            ]
          : []),
        ...tail,
      ],
      total = u => u.reduce((a, q) => a + lenOf(q.name, q.variant), 0);
    for (const h of hump ? [true, false] : [false])
      for (let j = k; j >= 2; j--) {
        const u = make(j, h);
        if (total(u) <= room) return u.map(q => ({ ...q }));
      }
    return null;
  }

  /* What a yard does to a goods train (js/train.js `exchange`): its last wagons — two to six, a third of them — are
     left there and as many others put on. A train of one kind of wagon stays one: they come back empty for loaded, or
     loaded for empty; a mixed one gets whatever the yard has — unless it was put together by hand (`made`): then the
     same kinds. What closes it (a caboose) comes back with them. →
     { from: the first entry that goes, list: the train afterwards }, or null: too few wagons at its end */
  function swap(list, rnd, made) {
    const D = STOCK.DEFS,
      freight = v => !!D[v.name] && D[v.name].kind === 'freight';
    let i = list.length;
    while (i > 0 && freight(list[i - 1])) i--;
    const m = list.length - i;
    if (m < 4) return null;
    const from = list.length - Math.max(2, Math.min(6, Math.round(m * 0.35))),
      T = CONSIST.THEMES[CONSIST.themeBy(list[from].name)],
      van = v => v.name === T.tail,
      cut = list.slice(from),
      body = list.slice(i).filter(v => !van(v)),
      same = made || body.every(v => v.name === body[0].name),
      own = Object.keys(D).filter(k => k.startsWith(T.prefix) && D[k].kind === 'freight' && k !== T.tail),
      was = cut.filter(v => shows(v)),
      full = was.filter(loaded).length * 2 >= was.length,
      paint = d => pick(Object.keys(d.liveries), rnd);
    let q = null,
      left = 0;
    const next = v => {
      if (van(v)) return { ...v };
      if (same) {
        const d = D[v.name],
          o = { name: v.name, livery: paint(d) };
        if (v.flip) o.flip = true;
        if (d.cargo) {
          const l = d.cargo.filter(c => c !== 'none');
          o.cargo = full && d.cargo.includes('none') ? 'none' : v.cargo && v.cargo !== 'none' ? v.cargo : pick(l, rnd);
        }
        return o;
      }
      if (!left--) {
        const name = pick(own, rnd),
          d = D[name];
        q = { name, livery: paint(d) };
        if (d.cargo) q.cargo = pick(d.cargo, rnd);
        left = Math.floor(rnd() * 3);
      }
      return { ...q };
    };
    return { from, list: [...list.slice(0, from).map(v => ({ ...v })), ...cut.map(next)] };
  }

  return { KINDS, of, shows, turn, swap, units, yard, variantOf, lenOf, depthOf };
})();
