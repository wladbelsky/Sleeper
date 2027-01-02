'use strict';
/* The real world: cities, the rail graph between them, routes. PURE: no THREE, DOM, Date or Math.random — randomness
   comes in as a stream (see seeded() in core.js). Reads the baked data of tools/build_world.py (js/data/*.js). */

const WORLD = (() => {
  const R = 6371;
  const RAD = Math.PI / 180;
  const C = DATA_CITIES;
  const N = C.name.length;
  const cities = [];
  // (`key`: the baked name, by which the log, the landmarks and the awards know it; `name`: what it is called on
  // screen, js/names.js)
  for (let i = 0; i < N; i++) {
    const q = NAMES.of(C.name[i], C.cc[i], C.lat[i] / 1e4, C.nat[i]);
    cities.push({
      id: i,
      key: C.name[i],
      name: q.name,
      nat: q.nat === q.name ? '' : q.nat,
      cc: C.cc[i],
      country: C.country[i],
      lat: C.lat[i] / 1e4,
      lon: C.lon[i] / 1e4,
      pop: C.pop[i],
      cap: !!C.cap[i],
      hemi: C.hemi[i],
      tz: C.tzs[C.tz[i]],
    });
  }

  /* an edge's polyline: delta-coded hundredths of a degree, [lat, lon, lat, lon, …] */
  function decode(p) {
    const out = [];
    let la = 0,
      lo = 0;
    for (let i = 0; i < p.length; i += 2) {
      la += p[i];
      lo += p[i + 1];
      out.push([la / 100, lo / 100]);
    }
    return out;
  }
  const edges = DATA_GRAPH.map((e, i) => ({ ...e, id: i, pts: decode(e.p) }));
  /* The borders an edge crosses, `bx` [[km, from, to], …], come from a grid of 10 km: a city by a border may lie in the
     neighbour's cell, and the border it stands at is missing (75 edges: Hungary – Ukraine by Uzhhorod had none). So
     the row is made to begin in the one city's country and to end in the other's: what is missing is a few km from the
     city that is more often in the wrong cell. (Where the grid draws a border that the cities' own countries do not
     know — Crimea, Somaliland — the cities' countries are taken) */
  {
    const at = iso => DATA_COUNTRIES.findIndex(c => c.iso === iso),
      [UA, RU, SO, SOL] = ['UA', 'RU', 'SO', 'SOL'].map(at),
      land = i => cities[i].country,
      wrong = new Map(),
      off = e => [
        (e.bx.length ? e.bx[0][1] : land(e.b)) !== land(e.a),
        (e.bx.length ? e.bx[e.bx.length - 1][2] : land(e.a)) !== land(e.b),
      ];
    for (const e of edges) {
      e.bx = e.bx
        .map(([k, p, q]) => [k, p === SOL ? SO : p, q === SOL ? SO : q])
        .filter(([, p, q]) => p !== q)
        .sort((p, q) => p[0] - q[0]);
      const is = ([, p, q], x, y) => p === x && q === y;
      if (e.bx.length && land(e.a) === UA && is(e.bx[0], RU, UA)) e.bx.shift();
      if (e.bx.length && land(e.b) === UA && is(e.bx[e.bx.length - 1], UA, RU)) e.bx.pop();
      off(e).forEach((w, i) => w && wrong.set(i ? e.b : e.a, (wrong.get(i ? e.b : e.a) || 0) + 1));
    }
    for (const e of edges) {
      const [a, b] = off(e),
        near = Math.min(8, e.km * 0.4),
        [wa, wb] = [e.a, e.b].map(i => wrong.get(i) || 0);
      if (!e.bx.length) {
        if (a) e.bx.push([wa === wb ? e.km / 2 : wa > wb ? near : e.km - near, land(e.a), land(e.b)]);
        continue;
      }
      if (a) e.bx.unshift([Math.min(near, e.bx[0][0] / 2), land(e.a), e.bx[0][1]]);
      const l = e.bx[e.bx.length - 1];
      if (b) e.bx.push([Math.max(e.km - near, (l[0] + e.km) / 2), l[2], land(e.b)]);
    }
  }
  const adj = cities.map(() => []);
  for (const e of edges) {
    adj[e.a].push(e);
    adj[e.b].push(e);
  }

  function gcKm(la1, lo1, la2, lo2) {
    const a = la1 * RAD,
      b = la2 * RAD,
      h = Math.sin((b - a) / 2) ** 2 + Math.cos(a) * Math.cos(b) * Math.sin(((lo2 - lo1) * RAD) / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  /* hours an edge takes (stage 0: one speed everywhere; the themes bring their own in stage 5) */
  const SPEED = { land: 70, bridge: 60, tunnel: 70, ferry: 28 }; // km/h
  const FERRY_LOAD = 3; // h: shunting onto the ferry and off it
  const BORDER = 6; // h at a border post (customs; routes keep to one country where they reasonably can)
  const hours = e => e.km / SPEED[e.kind] + (e.kind === 'ferry' ? FERRY_LOAD : 0) + e.bx.length * BORDER;

  function nearest(lat, lon, hemi) {
    let best = -1,
      bd = Infinity;
    for (const c of cities) {
      if (hemi && c.hemi !== hemi) continue;
      const d = gcKm(lat, lon, c.lat, c.lon);
      if (d < bd) {
        bd = d;
        best = c.id;
      }
    }
    return best;
  }

  /* Dijkstra on hours; null if b cannot be reached from a */
  function path(a, b) {
    const dist = new Float64Array(N).fill(Infinity),
      via = new Array(N).fill(null),
      done = new Uint8Array(N),
      heap = [[0, a]];
    dist[a] = 0;
    const push = x => {
      heap.push(x);
      let i = heap.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heap[p][0] <= heap[i][0]) break;
        [heap[p], heap[i]] = [heap[i], heap[p]];
        i = p;
      }
    };
    const pop = () => {
      const top = heap[0],
        last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let i = 0;
        for (;;) {
          const l = 2 * i + 1,
            r = l + 1;
          let m = i;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]];
          i = m;
        }
      }
      return top;
    };
    while (heap.length) {
      const [d, u] = pop();
      if (done[u]) continue;
      done[u] = 1;
      if (u === b) break;
      for (const e of adj[u]) {
        const v = e.a === u ? e.b : e.a,
          nd = d + hours(e);
        if (nd < dist[v]) {
          dist[v] = nd;
          via[v] = e;
          push([nd, v]);
        }
      }
    }
    if (!done[b]) return null;
    const legs = [];
    for (let u = b; u !== a;) {
      const e = via[u];
      const from = e.a === u ? e.b : e.a;
      legs.push({ e, from, to: u });
      u = from;
    }
    return legs.reverse();
  }

  /* What a border between two countries (indices into `countries`) is: `open` — nobody stops there (Schengen, the
     common travel areas) —, `light` — a formality: customs unions, neighbours whose people cross with a card —, `gate`
     — closely guarded —, `post`: the train is looked at */
  const OPEN = [
      'AT BE BG HR CZ DK EE FI FR DE GR HU IS IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE CH MC SM VA',
      'GB IE',
      'BY RU',
      'IN NP',
      'IN BT',
    ].map(s => new Set(s.split(' '))),
    // (each a set of countries that are easy with one another: the Eurasian union, Mercosur, the East African Community,
    // the Gulf states, the Central American Four, the southern African customs union, the Andean and the ASEAN pairs…)
    LIGHT = [
      'RU BY KZ KG AM',
      'AR BR UY PY',
      'KE UG TZ RW',
      'TZ BI',
      'SA AE QA KW BH OM',
      'GT SV HN NI',
      'ZA NA BW SZ LS',
      'CO EC PE',
      'US CA',
      'MY SG BN',
      'MY TH',
      'TH LA',
      'LA VN',
      'KH LA',
      'KH VN',
      'RS ME MK AL BA',
      'GE AZ',
      'GE TR',
      'GE AM',
      'UA MD',
      'FR AD',
      'ES AD',
      'ES GI',
      'CI GH TG BJ',
      'SN GM',
    ].map(s => new Set(s.split(' '))),
    GATE = new Set(
      (
        'IN-PK AM-AZ AM-TR DZ-MA EH-MA RU-UA BY-UA EE-RU LV-RU LT-RU FI-RU NO-RU PL-RU BY-PL BY-LT BY-LV GE-RU ' +
        'SA-YE IQ-IR IQ-KW AF-IR AF-PK AF-TJ AF-UZ ER-ET SD-SS RS-XK MX-US CU-US'
      ).split(' ')
    );
  function borderKind(a, b) {
    const x = (DATA_COUNTRIES[a] || {}).iso,
      y = (DATA_COUNTRIES[b] || {}).iso;
    if (OPEN.some(s => s.has(x) && s.has(y))) return 'open';
    if ([x, y].some(c => c === 'KP' || c === 'IL') || GATE.has([x, y].sort().join('-'))) return 'gate';
    return LIGHT.some(s => s.has(x) && s.has(y)) ? 'light' : 'post';
  }

  /* The gauge of a country's railways, mm: what most of its lines are of. (1520 and Finland's 1524, 1668 and 1676 run
     into each other nowhere a train would notice) */
  const GAUGES = {
      1520: 'RU BY UA KZ UZ KG TJ TM AZ AM GE MD LT LV EE MN FI AF',
      1668: 'ES PT',
      1600: 'IE',
      1676: 'IN PK BD LK NP BT AR CL PY',
      1067: 'JP TW ID TL PH NZ ZA NA BW ZW ZM MZ MW LS SZ AO CD CG GH NG SD SS EC CR HN NI',
      1000: 'TH LA VN KH MM MY SG KE UG TZ RW BI MG CM TD CF CI BF ML SN NE BJ TG GN GW TN ER BR BO GY SR',
    },
    GAUGE_OF = {};
  for (const g in GAUGES) for (const c of GAUGES[g].split(' ')) GAUGE_OF[c] = +g;
  const gauge = c => GAUGE_OF[(DATA_COUNTRIES[c] || {}).iso] || 1435;
  /* Where the gauge changes on a route: the events of the kind 'gauge' { km, from, to (countries), g: [before, after]
     mm, of: km of the border, jacks: the train is lifted off its bogies — or, at an open border, run through a
     changer }. A few km after the border (the post there is a place of its own); after a crossing of the sea by the
     first city on the other side, and none if the route ends there. A country the line only cuts a corner of has the
     rails its neighbours have. */
  const CORNER = 60; // km
  function breaks(r) {
    const bs = r.events.filter(e => e.kind === 'border'),
      out = [];
    let now = r.gauge;
    bs.forEach((b, i) => {
      const g = gauge(b.to);
      if (g === now) return;
      const back = bs.slice(i + 1).find(q => gauge(q.to) !== g);
      if (back && back.km - b.km < CORNER) return;
      let at = b,
        jacks = b.check;
      if (!b.land) {
        at = r.events.find(e => e.kind === 'city' && e.km > b.km);
        jacks = true;
      }
      const next = at && r.events.find(e => e.km > at.km + 1e-6);
      if (!next) return void (now = g);
      out.push({
        km: at.km + Math.min(b.land ? 4 : 12, (next.km - at.km) / 2),
        kind: 'gauge',
        from: b.from,
        to: b.to,
        g: [now, g],
        of: b.km,
        jacks,
      });
      now = g;
    });
    return out;
  }
  /* the gauge the line is of at km of a route */
  function gaugeAt(r, k) {
    let g = r.gauge;
    for (const ev of r.events) {
      if (ev.km > k + 1e-6) break;
      if (ev.kind === 'gauge') g = ev.g[1];
    }
    return g;
  }

  /* A route: the cities in order, one polyline with the km at every point, and the events along it (cities, borders,
     breaks of gauge, bridges and ferries) by km. `via`: by way of these cities (the train was sent elsewhere under
     way: js/journey.js) */
  function route(a, b, via = []) {
    const legs = [];
    let at = a;
    for (const c of [...via, b]) {
      const l = c === at ? [] : path(at, c);
      if (!l) return null;
      legs.push(...l);
      at = c;
    }
    const pts = [[cities[a].lat, cities[a].lon]],
      km = [0],
      events = [{ km: 0, kind: 'city', city: a }],
      seas = [], // the straits: { km0, km1 (from shore to shore), kind: bridge | tunnel | ferry, edge }
      rivers = []; // what the line crosses: { km, river (a number in DATA_WATER) }
    let hoursTotal = 0;
    for (const l of legs) {
      const p = l.e.a === l.from ? l.e.pts : [...l.e.pts].reverse(),
        k0 = km[km.length - 1];
      let k = k0;
      for (let i = 1; i < p.length; i++) {
        k += gcKm(p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]);
        pts.push(p[i]);
        km.push(k);
      }
      // the drawn polyline is simplified: scale it to the edge's true length, so km are honest
      const s = (l.e.km || k - k0) / Math.max(1e-6, k - k0);
      for (let i = km.length - p.length + 1; i < km.length; i++) km[i] = k0 + (km[i] - k0) * s;
      const end = km[km.length - 1],
        span = end - k0;
      const fwd = l.e.a === l.from;
      if (l.e.kind !== 'land') {
        const w = DATA_WATER.sea[l.e.id],
          at = q => k0 + ((fwd ? q : l.e.km - q) / l.e.km) * span,
          here = [];
        for (let i = 0; i < w.length; i += 2) {
          const [km0, km1] = [at(w[i]), at(w[i + 1])].sort((x, y) => x - y);
          here.push({ km0, km1, kind: l.e.kind, edge: l.e.id });
        }
        here.sort((x, y) => x.km0 - y.km0);
        seas.push(...here);
        events.push({
          km: (here[0].km0 + here[here.length - 1].km1) / 2,
          kind: l.e.kind,
          water: l.e.water,
          edge: l.e.id,
        });
        // (its two shores: js/strait.js; a ferry's are ports, where the train stops)
        for (const sea of here)
          for (const [way, km] of [
            ['on', sea.km0],
            ['off', sea.km1],
          ])
            events.push({ km, kind: 'shore', way, sea, port: l.e.kind === 'ferry' });
      }
      for (const [bk, ca, cb] of l.e.bx) {
        const at = fwd ? bk : l.e.km - bk,
          // (a border in a tunnel: the train is looked at where it comes out of it)
          out = l.e.kind === 'tunnel' ? seas[seas.length - 1].km1 : 0;
        events.push({
          km: out ? out + Math.min(4, (end - out) / 2) : k0 + (at / Math.max(1e-6, l.e.km)) * span,
          kind: 'border',
          from: fwd ? ca : cb,
          to: fwd ? cb : ca,
          // (the train stops there — at sea there is nothing to stop at)
          check: (l.e.kind === 'land' || !!out) && borderKind(ca, cb) !== 'open',
          land: l.e.kind === 'land' || !!out,
        });
      }
      // (a ferry over a border: the train is looked at on the quays, on its way out and on its way in — js/strait.js)
      if (l.e.kind === 'ferry')
        // (this time over it: a way may go there and come back)
        for (const s of seas.filter(s => s.edge === l.e.id && s.km0 > k0 - 1e-6)) {
          const over = (fwd ? l.e.bx : [...l.e.bx].reverse()).filter(b => b[1] !== b[2]);
          if (!over.length) continue;
          const [a, b] = [over[0], over[over.length - 1]],
            from = fwd ? a[1] : a[2],
            to = fwd ? b[2] : b[1];
          if (from !== to && borderKind(from, to) !== 'open') s.cross = { from, to };
        }
      const rv = DATA_WATER.r[l.e.id] || [];
      for (let i = 0; i < rv.length; i += 2) {
        const at = k0 + ((fwd ? rv[i] : l.e.km - rv[i]) / Math.max(1e-6, l.e.km)) * span;
        // (its mouth lies in the sea)
        if (!seas.some(s => at > s.km0 - 1 && at < s.km1 + 1)) rivers.push({ km: at, river: rv[i + 1] });
      }
      events.push({ km: end, kind: 'city', city: l.to });
      hoursTotal += hours(l.e);
    }
    const byKm = (x, y) => x.km - y.km;
    events.sort(byKm);
    rivers.sort(byKm);
    const g0 = gauge(cities[a].country);
    events.push(...breaks({ events, gauge: g0 }));
    events.sort(byKm);
    // (whose shore it is)
    for (const ev of events) if (ev.kind === 'shore') ev.from = ev.to = countryAt({ from: a, events }, ev.km);
    return {
      gauge: g0,
      from: a,
      to: b,
      cities: [a, ...legs.map(l => l.to)],
      legs,
      pts,
      km,
      events,
      seas,
      rivers,
      length: km[km.length - 1],
      hours: hoursTotal,
    };
  }

  /* which cities on a route the train stops at: always the destination; the others by chance, likelier the bigger the
     city (150k ≈ 10 %, 5M and more ≈ 70 %), never within STOP_GAP km of the last stop */
  const STOP_GAP = 150;
  function pickStops(r, rnd, from = 0) {
    const stops = new Set([r.to]);
    let last = from;
    for (const ev of r.events) {
      if (ev.kind !== 'city' || ev.km === 0 || ev.city === r.to || ev.km <= from) continue;
      const pop = cities[ev.city].pop,
        p = 0.1 + 0.6 * Math.min(1, Math.max(0, Math.log10(pop / 150000) / Math.log10(5e6 / 150000)));
      if (ev.km - last >= STOP_GAP && r.length - ev.km >= STOP_GAP && rnd() < p) {
        stops.add(ev.city);
        last = ev.km;
      }
    }
    return stops;
  }

  /* where the train is, km along a route: position, heading (degrees, 0 = north; null: the route goes nowhere) and
     the leg */
  function along(r, k) {
    const km = r.km,
      pts = r.pts;
    if (pts.length < 2) return { lat: pts[0][0], lon: pts[0][1], heading: null, i: 0 };
    let lo = 0,
      hi = km.length - 1;
    k = Math.min(km[hi], Math.max(0, k));
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (km[m] <= k) lo = m;
      else hi = m;
    }
    const t = (k - km[lo]) / Math.max(1e-9, km[hi] - km[lo]),
      a = pts[lo],
      b = pts[hi];
    const heading = (Math.atan2((b[1] - a[1]) * Math.cos(a[0] * RAD), b[0] - a[0]) / RAD + 360) % 360;
    return { lat: a[0] + (b[0] - a[0]) * t, lon: a[1] + (b[1] - a[1]) * t, heading, i: lo };
  }

  /* the country under a point of a route: the last border passed, or the start city's */
  function countryAt(r, k) {
    let c = cities[r.from].country;
    for (const ev of r.events) {
      if (ev.km > k) break;
      if (ev.kind === 'border') c = ev.to;
      if (ev.kind === 'city') c = cities[ev.city].country;
    }
    return c;
  }

  /* the strait the line is over at km k of a route, or null */
  const seaAt = (r, k) => r.seas.find(s => k >= s.km0 - 1e-6 && k < s.km1 - 1e-6) || null;

  /* the last city passed at km k of a route (or the start) */
  function lastCity(r, k) {
    let c = r.from;
    for (const ev of r.events) {
      if (ev.km > k) break;
      if (ev.kind === 'city') c = ev.city;
    }
    return c;
  }

  /* A city is known to what is kept (the log, a journey) by its name and country, `name|cc` (one of several of a name:
     `~2` …), not by its number: the data may be baked anew. `STAMP`: this data's; numbers are good as long as it is the
     same */
  const KEY = [],
    BY = new Map();
  for (const c of cities) {
    const k = c.key + '|' + c.cc;
    let q = k;
    for (let i = 2; BY.has(q); i++) q = k + '~' + i;
    BY.set(q, c.id);
    KEY.push(q);
  }
  const STAMP = (() => {
    let h = N;
    for (const e of edges) h = (Math.imul(h, 31) + e.a * 7 + e.b) | 0;
    return `${edges.length}.${N}.${(h >>> 0).toString(36)}`;
  })();

  const byName = (name, cc) =>
    cities.find(c => c.key === name && (!cc || c.cc === cc)) ||
    cities.find(c => c.name === name && (!cc || c.cc === cc));

  return {
    cities,
    edges,
    adj,
    countries: DATA_COUNTRIES,
    gcKm,
    borderKind,
    gauge,
    gaugeAt,
    nearest,
    path,
    route,
    pickStops,
    along,
    countryAt,
    seaAt,
    lastCity,
    byName,
    STAMP,
    keyOf: id => KEY[id],
    BYKEY: BY,
    /* its number, or undefined */
    byKey: k => BY.get(k),
    hours,
    STOP_GAP,
  };
})();
