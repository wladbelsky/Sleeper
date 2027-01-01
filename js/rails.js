'use strict';
/* What the railways of the world are like, and what pulls a train over them (stage 6, part 2) — PURE but for reading
   the registers (`WORLD`, `CONSIST`, `STOCK.DEFS`).

   **Wires.** A country has a share of its lines under an overhead line (`WIRED`, %: as they are today, roughly):
   whole main lines from its biggest cities on (`build`), the same on every trip. `along(route)` is the route as a list of marks
   [{ km, ev, wire, theme }]: from that km on there are wires or not, and the railways are of that theme. A mark is
   always at a city, at a border post or at the hall where the gauge changes — somewhere a train can stand —, and a stretch shorter than `MIN` is as its
   neighbours are.

   **What pulls.** `dress(list, state)`: the train as it was put together → as it runs there. An electric locomotive
   gives nothing without wires: a diesel anywhere in the train pulls on alone, and the electric runs along with its
   pantograph down (the user, 2026-12-22); with none a diesel of its theme stands in. Of a suburban electric only the car at its head
   is changed, for one with an engine (`CONSIST.TWIN`); any other set that drives itself is towed
   — or the one chosen for it in the depot (`second`; the user, 2026-12-24), while the train is one's own.
   A train that is to be the country's (`CFG.train.auto`) is pulled by the locomotives of the country it is in; its
   coaches go through to the end of the trip — the next trip begins with a train of that country (js/train.js). */
const RAILS = (() => {
  const WIRED = {},
    MIN = 150; // km
  for (const s of (
    'CH100 LI100 LU97 BE87 NL77 SE75 AT75 BG74 IT72 NO68 PT65 ES64 PL62 DE61 FR59 FI55 SI50 SK44 HU41 GB38 HR37 RO37 ' +
    'DK35 CZ34 MK34 GR33 RS33 BA56 ME88 TR48 EE14 LV14 LT8 IE3 UA47 BY25 RU51 GE96 AM90 AZ60 KZ26 UZ50 ' +
    'CN74 JP67 KR78 KP80 TW80 HK100 SG100 IN94 LA100 MY42 TH5 ID8 PH3 IR3 IL15 SA10 ' +
    'MA60 ZA45 ET100 DJ100 DZ11 CD15 ZW8 TZ12 TN4 EG2 CL17 CR5 CU4 BR3 AR1 US1 AU8 NZ12'
  ).split(' '))
    WIRED[s.slice(0, 2)] = +s.slice(2);
  const iso = c => (WORLD.countries[c] || {}).iso || '',
    D = () => STOCK.DEFS;

  /* an edge by the countries it lies in, from its `a` end: [{ k0, k1, c }] */
  function pieces(e) {
    const out = [];
    let c = WORLD.cities[e.a].country,
      k = 0;
    for (const [bk, , cb] of [...e.bx].sort((p, q) => p[0] - q[0])) {
      out.push({ k0: k, k1: bk, c });
      k = bk;
      c = cb;
    }
    out.push({ k0: k, k1: e.km, c });
    return out;
  }
  /* The lines of a country under wires: grown from its biggest city — to the next biggest the shortest way there is to
     what is wired already, and so on till the country's share of all its lines is used up: whole main lines, no
     patches. A city too far for what is left waits, a nearer one gets its line; what is left at the end goes to
     lines between cities that have wires, and to the ways over a border to a country that has them. */
  const TRIES = 40; // cities in a row that are too far: then it is enough
  let net = null;
  function build() {
    net = new Set();
    const by = new Map(),
      of = c => by.get(c) || (by.set(c, { cities: [], edges: [], stubs: [], all: 0 }), by.get(c));
    for (const c of WORLD.cities) of(c.country).cities.push(c);
    for (const e of WORLD.edges) {
      if (e.kind === 'ferry') continue;
      const p = pieces(e);
      for (const q of p) of(q.c).all += q.k1 - q.k0;
      if (p.length === 1) of(p[0].c).edges.push(e);
      else {
        of(p[0].c).stubs.push({ e, city: e.a, other: p[1].c, km: p[0].k1 });
        const l = p[p.length - 1];
        of(l.c).stubs.push({ e, city: e.b, other: p[p.length - 2].c, km: l.k1 - l.k0 });
      }
    }
    for (const [c, N] of by) {
      let left = ((WIRED[iso(c)] || 0) / 100) * N.all;
      // (a country the lines only cross has no city here)
      if (!left || !N.cities.length) continue;
      const adj = new Map();
      for (const e of N.edges)
        for (const [p, q] of [
          [e.a, e.b],
          [e.b, e.a],
        ]) {
          if (!adj.has(p)) adj.set(p, []);
          adj.get(p).push([e, q]);
        }
      const list = N.cities.sort((p, q) => q.pop - p.pop || p.id - q.id),
        on = new Set([list[0].id]),
        add = (e, km) => {
          net.add(e.id + '|' + c);
          left -= km;
        };
      let far = 0;
      for (const city of list) {
        if (left <= 0 || far > TRIES) break;
        if (on.has(city.id)) continue;
        const w = reach(city.id, adj, on, left);
        if (!w) {
          far++;
          continue;
        }
        far = 0;
        for (const e of w) {
          add(e, e.km);
          on.add(e.a).add(e.b);
        }
      }
      for (const q of N.stubs.sort((p, q) => p.km - q.km))
        if (left > q.km && on.has(q.city) && WIRED[iso(q.other)] >= 20) add(q.e, q.km);
      const pop = e => WORLD.cities[e.a].pop * WORLD.cities[e.b].pop;
      for (const e of N.edges.sort((p, q) => pop(q) - pop(p) || p.id - q.id))
        if (left > e.km && !net.has(e.id + '|' + c) && on.has(e.a) && on.has(e.b)) add(e, e.km);
    }
  }
  /* the edges of the shortest way from city v to one of the set `on`, no longer than `max` km; or null */
  function reach(v, adj, on, max) {
    const d = new Map([[v, 0]]),
      via = new Map(),
      done = new Set();
    for (;;) {
      let u = -1,
        best = max;
      for (const [k, x] of d) if (!done.has(k) && x <= best) ((best = x), (u = k));
      if (u < 0) return null;
      if (on.has(u)) {
        const out = [];
        for (let k = u; k !== v;) {
          const [e, p] = via.get(k);
          out.push(e);
          k = p;
        }
        return out;
      }
      done.add(u);
      for (const [e, q] of adj.get(u) || [])
        if (best + e.km < (d.get(q) ?? Infinity)) {
          d.set(q, best + e.km);
          via.set(q, [e, u]);
        }
    }
  }
  /* is the edge e under wires where it lies in country c */
  const wired = (e, c) => {
    // (no smoke under the sea)
    if (e.kind === 'tunnel') return true;
    if (!net) build();
    return net.has(e.id + '|' + c);
  };
  const themeOf = c => {
    const n = WORLD.countries[c];
    return n ? CONSIST.themeOf(n.iso, n.cont) : 'soviet';
  };

  /* what is shorter than MIN becomes as what is before it (the first: as what is after it) — but the wires in a
     tunnel under the sea stay */
  function even(runs, key) {
    for (let again = true; again;) {
      again = false;
      for (let i = 0; i < runs.length && !again;) {
        let j = i;
        while (j + 1 < runs.length && runs[j + 1][key] === runs[i][key]) j++;
        const kept = key === 'wire' && runs.slice(i, j + 1).some(q => q.under);
        if (!kept && runs[j].k1 - runs[i].k0 < MIN && (i > 0 || j + 1 < runs.length)) {
          const v = i > 0 ? runs[i - 1][key] : runs[j + 1][key];
          for (let q = i; q <= j; q++) runs[q][key] = v;
          again = true;
        }
        i = j + 1;
      }
    }
  }
  const SEEN = new WeakMap();
  function along(r) {
    let out = SEEN.get(r);
    if (out) return out;
    const runs = [];
    let k = 0;
    for (const l of r.legs) {
      const p = pieces(l.e);
      for (const q of l.e.a === l.from ? p : p.reverse().map(q => ({ k0: l.e.km - q.k1, k1: l.e.km - q.k0, c: q.c })))
        runs.push({
          k0: k + q.k0,
          k1: k + q.k1,
          wire: l.e.kind === 'ferry' ? null : wired(l.e, q.c),
          theme: themeOf(q.c),
          under: l.e.kind === 'tunnel',
        });
      k += l.e.km;
    }
    if (!runs.length) {
      // (it stands in a city: as the lines out of it are)
      const c = WORLD.cities[r.to];
      out = [{ km: 0, ev: null, wire: WORLD.adj[r.to].some(e => wired(e, c.country)), theme: themeOf(c.country) }];
      SEEN.set(r, out);
      return out;
    }
    // (on a ferry: as before it)
    const first = runs.find(q => q.wire !== null);
    runs.forEach((q, i) => {
      if (q.wire === null) q.wire = i ? runs[i - 1].wire : !!first && first.wire;
    });
    even(runs, 'wire');
    even(runs, 'theme');
    out = [{ km: 0, ev: null, wire: runs[0].wire, theme: runs[0].theme }];
    for (let i = 1; i < runs.length; i++) {
      const last = out[out.length - 1];
      if (runs[i].wire === runs[i - 1].wire && runs[i].theme === runs[i - 1].theme) continue;
      // where a train can stand: the post at that border, or the next city
      const at = runs[i].k0,
        // (the hall where the bogies are changed, a little after the border: the locomotive is changed there anyway)
        ev =
          r.events.find(e => e.kind === 'gauge' && e.jacks && Math.abs(e.of - at) < 0.05) ||
          r.events.find(e => Math.abs(e.km - at) < 0.05 && (e.kind === 'city' || (e.kind === 'border' && e.check))) ||
          r.events.find(e => e.kind === 'city' && e.km > at - 0.05);
      if (!ev || ev.km > r.length - 1e-6) continue;
      if (last.ev === ev) Object.assign(last, { wire: runs[i].wire, theme: runs[i].theme });
      else out.push({ km: ev.km, ev, wire: runs[i].wire, theme: runs[i].theme });
    }
    out = out.filter((m, i) => !i || m.wire !== out[i - 1].wire || m.theme !== out[i - 1].theme);
    SEEN.set(r, out);
    return out;
  }
  /* the railway at km of a route: its mark */
  function at(r, km) {
    let m = null;
    for (const q of along(r)) if (!m || q.km <= km + 1e-6) m = q;
    return m;
  }
  /* what changes at an event of a route: { before, after } (marks), or null */
  function change(r, ev) {
    const l = along(r),
      i = l.findIndex(m => m.ev === ev);
    return i > 0 ? { before: l[i - 1], after: l[i] } : null;
  }

  /* ---------- what pulls ---------- */
  const electric = q => D()[q.name].power === 'electric',
    diesel = q => D()[q.name].power === 'diesel',
    engine = q => D()[q.name].kind === 'loco' && !D()[q.name].set;
  /* a list as the consist has it → the same train as it runs in a state { wire, theme }; o = { auto: pulled by the
     country's own, made: put together by hand (its locomotives are left alone where they can run), second: the one
     wanted where there are no wires, seed } → its entries, each with `item` (its number in the list given) and `eng` (a locomotive at the head, or the car there that is changed) */
  function dress(list, state, o = {}) {
    if (!list.length) return [];
    let n = 0;
    while (n < list.length && engine(list[n])) n++;
    const own = CONSIST.themeBy(list[0].name),
      T = o.auto ? state.theme : own,
      kind = CONSIST.kindOf(list),
      rnd = seeded((o.seed || 1) * 389 + (state.wire ? 1 : 0) + T.length * 7),
      asked = !o.auto && CONSIST.free(own).includes(o.second),
      second = asked && !state.wire,
      // (the one chosen in the depot pulls the whole set)
      twin = !n && !asked && !list.some(diesel) && CONSIST.TWIN[list[0].name],
      other = () =>
        (second ? CONSIST.alone(o.second) : CONSIST.head(T, kind, state.wire, rnd)).map(q => ({
          ...q,
          item: n ? 0 : -1,
          eng: true,
          // (it wears what the one it stands in for was given)
          ...(n && list[0].paint !== undefined ? { paint: list[0].paint } : {}),
        })),
      eng = list.slice(0, n),
      rest = list.slice(n).map((q, i) => ({ ...q, item: n + i }));
    if (twin) return [{ ...rest[0], name: state.wire ? list[0].name : twin, eng: true }, ...rest.slice(1)];
    let head = eng.map((q, i) => ({ ...q, item: i, eng: true }));
    if (!n) {
      if (!state.wire && list.some(electric) && !list.some(diesel)) head = other();
    } else if (
      T !== own ||
      (!state.wire && !list.some(diesel)) ||
      (state.wire && !o.made && !eng.every(electric) && CONSIST.powered(T, kind))
    )
      head = other();
    return [...head, ...rest];
  }
  /* what is at the head of a list made by `dress` */
  const headKey = l =>
    l
      .filter(q => q.eng)
      .map(q => q.name + (q.flip ? '~' : ''))
      .join('+');

  return { WIRED, wired, along, at, change, dress, headKey, themeOf };
})();
