'use strict';
/* The journey: where the train is going, how far along it is, its stops. Geographic progress runs at the edge's speed
   × CFG.timeScale; stops (dwell) run in visible time, so they stay watchable at any scale. Saved every 10 s; a closed
   or hidden wallpaper's time is made up when it comes back, at most CFG.maxAway hours (the train "always runs"). */

const JOURNEY = (() => {
  /* `CFG.autoNext`: the next destination is chosen by itself, PICK s after the train has come to its stand — so that all
     show at once where it goes —, and the new trip begins with a stop of REST minutes at 1× (the user, 2026-12-30) */
  const PICK = 2,
    REST = 5;
  const DWELL = [
    [300000, 2],
    [1e6, 5],
    [5e6, 10],
    [Infinity, 20],
  ]; // population up to → minutes at 1×
  /* minutes at 1× a train stands at a border post, seconds at the least: by how strict it is (`WORLD.borderKind`) */
  const CHECK = { light: [2, 30], post: [5, 60], gate: [5, 60] };
  const SWAP = 8; // … where its locomotive is changed
  const PORT = 8; // … on to a ferry, and off it (js/strait.js)
  const BOGIES = 10; // … where it is lifted off its bogies (js/gauge.js)
  let pace = 1; // how fast its clock runs: slower while the train goes into a passing loop and waits there (js/loop.js)
  /* `via`: the cities at which the train was sent elsewhere under way — the route goes by way of them —, `at`: their km
     (the trip that ends at `to` began at the last of them) */
  const st = { from: -1, to: -1, km: 0, stops: [], visited: [], phase: 'idle', wait: 0, trip: 0, via: [], at: [] };
  let haste = 1; // … and faster: the scene ahead was laid at a higher time scale (js/line.js)
  let stood = 0; // s it has stood where it arrived
  let back = 0; // s: how long ago what is reckoned now was (a gap being made up)
  let lived = 0; // ms: up to when the journey has been reckoned (a page may be hidden for hours before it is shut)
  let route = null,
    stopSet = new Set(),
    nextStop = null;

  const dwellFor = (city, ts) => {
    const min = DWELL.find(d => WORLD.cities[city].pop <= d[0])[1];
    return Math.max(60, (min * 60) / Math.sqrt(Math.max(1, ts)));
  };

  const checkFor = (ts, kind = 'post') => Math.max(CHECK[kind][1], (CHECK[kind][0] * 60) / Math.sqrt(Math.max(1, ts)));
  const restFor = ts => Math.max(60, (REST * 60) / Math.sqrt(Math.max(1, ts)));
  /* … where its locomotive is changed: about 80 s of it are to be seen (js/train.js) */
  const swapFor = ts => Math.max(100, (SWAP * 60) / Math.sqrt(Math.max(1, ts)));
  /* … where its bogies are changed too: about 130 s */
  const gaugeFor = ts => Math.max(150, (BOGIES * 60) / Math.sqrt(Math.max(1, ts)));
  /* … at a port: the train rolls aboard, the ramps go up; or down, and it rolls ashore */
  const portFor = ts => Math.max(60, (PORT * 60) / Math.sqrt(Math.max(1, ts)));
  /* the events at which it is, for the train as it is (js/rails.js: the wires end, another country's railways) */
  let swaps = null;
  function swapsOf(r) {
    const all = new Set();
    for (const m of RAILS.along(r)) {
      const c = m.ev && RAILS.change(r, m.ev);
      if (c && TRAIN.headIn(c.before) !== TRAIN.headIn(c.after)) all.add(m.ev);
    }
    return all;
  }
  const swap = ev => (swaps ??= swapsOf(route)).has(ev);
  /* does the train stop at an event of its route: a city it was given as a stop, a border it is looked at, the
     hall where the gauge changes, a ferry's port, a place where its locomotive is changed */
  const haltsAt = (ev, stops, swaps) =>
      (ev.kind === 'city'
        ? stops.has(ev.city)
        : (ev.kind === 'border' && ev.check) ||
          (ev.kind === 'gauge' && ev.jacks) ||
          (ev.kind === 'shore' && ev.port)) || swaps.has(ev),
    waitOf = (ev, stops, swaps, ts) =>
      Math.max(
        ev.kind === 'gauge'
          ? gaugeFor(ts)
          : ev.kind === 'border'
            ? checkFor(ts, ev.check ? WORLD.borderKind(ev.from, ev.to) : 'post')
            : ev.kind === 'shore'
              ? portFor(ts)
              : stops.has(ev.city)
                ? dwellFor(ev.city, ts)
                : 0,
        swaps.has(ev) ? swapFor(ts) : 0
      ),
    halts = ev => haltsAt(ev, stopSet, (swaps ??= swapsOf(route))),
    waitAt = ev => waitOf(ev, stopSet, (swaps ??= swapsOf(route)), CFG.timeScale);

  function findNext() {
    nextStop = route.events.find(ev => ev.km > st.km + 1e-6 && halts(ev)) || null;
  }
  /* the border, the change of gauge or the port the train is held at, or null */
  const HOLDS = { border: 'check', gauge: 'jacks', shore: 'port' };
  const heldAt = () =>
      (st.phase === 'dwell' && route && route.events.find(e => e[HOLDS[e.kind]] && Math.abs(e.km - st.km) < 1e-6)) ||
      null,
    heldBy = kind => {
      const ev = heldAt();
      return ev && ev.kind === kind ? ev : null;
    };

  /* `rest`: s it stands before it sets off */
  function begin(from, to, keep, rest = 0) {
    if (!keep) Object.assign(st, { via: [], at: [] });
    const r = WORLD.route(from, to, st.via);
    if (!r) return false;
    route = r;
    swaps = null;
    st.from = from;
    st.to = to;
    if (!keep) {
      st.km = 0;
      st.trip++;
      st.stops = [...WORLD.pickStops(r, seeded(CFG.seed * 7919 + from * 104729 + to * 31 + st.trip))];
      st.phase = from === to ? 'arrived' : 'run';
      st.wait = 0;
      stood = 0;
      if (from !== to && rest) Object.assign(st, { phase: 'dwell', wait: rest });
      // (the way there is another railway than the way here was: first the locomotive is changed, or the train)
      if (from !== to && TRAIN.ready() && TRAIN.wrong()) {
        st.phase = 'dwell';
        st.wait = Math.max(rest, swapFor(CFG.timeScale));
      }
    }
    stopSet = new Set(st.stops);
    findNext();
    return true;
  }

  /* the next city, if it is chosen by itself: unvisited first, 800–6000 km away, bigger cities likelier */
  function pickNext() {
    const here = WORLD.cities[st.to],
      rnd = seeded(CFG.seed * 131 + st.trip * 977 + here.id),
      seen = new Set(st.visited),
      cand = [];
    let total = 0;
    for (const c of WORLD.cities) {
      if (c.hemi !== here.hemi || c.id === here.id || c.pop < 300000) continue;
      const d = WORLD.gcKm(here.lat, here.lon, c.lat, c.lon);
      if (d < 800 || d > 6000) continue;
      const w = Math.sqrt(c.pop / 1e6) * (seen.has(c.id) ? 0.15 : 1);
      cand.push([c.id, w]);
      total += w;
    }
    let x = rnd() * total;
    for (const [id, w] of cand) if ((x -= w) <= 0) return id;
    return cand.length ? cand[cand.length - 1][0] : -1;
  }

  const speed = () => {
    if (!route || !route.legs.length) return 0;
    const s = WORLD.seaAt(route, st.km);
    return KMH[s ? s.kind : 'land'] * CFG.timeScale;
  };

  /* the train has stopped in a city: into the log (js/log.js), with what the scene shows, where a setting makes that
     another hour or another weather than there really is */
  const now = () => Date.now() - back * 1000;
  function noted(city, last) {
    const c = WORLD.cities[city],
      kind = WEATHER.kind();
    LOG.stop(city, last, st.km, now(), TRAIN.list(), {
      w: kind === 'auto' ? '' : kind,
      h:
        CFG.timeMode === 'pc' || URLQ.has('hour')
          ? (((skyMs(c.lon) / 3600e3 + c.lon / 15 - back / 3600) % 24) + 24) % 24
          : -1,
    });
    // (its landmark is on the postcard, so it was seen — in a gap made up too: the user, 2026-12-31)
    if (LANDMARKS.of(c)) LOG.sight(LANDMARKS.of(c));
    if (last)
      LOG.trip(st.via.length ? st.via[st.via.length - 1] : route.from, city, st.km - (st.at[st.at.length - 1] || 0));
  }

  /* km of the route at which the trip ends: the route's own end, or — sent elsewhere where the way could not be changed
     at once — the city from which it goes on another way */
  function end() {
    if (route.to === st.to) return route.length;
    const ev = route.events.find(e => e.kind === 'city' && e.city === st.to && e.km >= st.km - 1e-6);
    return ev ? ev.km : route.length;
  }

  /* dt seconds of visible time */
  function step(dt) {
    if (!route) return;
    run(dt);
    // sent elsewhere under way: it has come to the city it was heading for, and goes on (in a gap made up as well)
    if (st.pendingTo !== undefined && st.phase === 'arrived') {
      const to = st.pendingTo;
      st.pendingTo = undefined;
      begin(st.to, to);
    }
    if (!back) lived = Date.now();
  }
  function run(dt) {
    if (st.phase === 'arrived') {
      // (the train stands where it has arrived till it is sent on — the user, 2026-12-23. It may roll its last metres
      // still; a gap being made up has no train to wait for)
      stood = !back && TRAIN.st.v > 0.01 ? 0 : stood + dt;
      if (!CFG.autoNext || stood < PICK) return;
      const nx = pickNext();
      if (nx >= 0) begin(st.to, nx, false, restFor(CFG.timeScale));
      return;
    }
    if (st.phase === 'dwell') {
      st.wait -= dt;
      if (st.wait > 0) return;
      st.phase = 'run';
    }
    if (st.phase !== 'run') return;
    const target = nextStop ? nextStop.km : route.length;
    const km0 = st.km;
    st.km = Math.min(target, st.km + (speed() * pace * haste * dt) / 3600);
    LOG.run(route, km0, st.km, dt, now());
    if (back) {
      // (made up: as far as the train would have run in that time; what it runs before one's eyes: js/main.js)
      const p = WORLD.along(route, st.km);
      LOG.road(LINE.metres(st.km - km0) / 1000, SUN.at(now(), p.lat, p.lon).el < -4);
    }
    if (st.km >= target - 1e-9 && nextStop && nextStop.kind !== 'city') {
      st.phase = 'dwell';
      st.wait = waitAt(nextStop);
      findNext();
    } else if (st.km >= target - 1e-9) {
      const city = nextStop ? nextStop.city : st.to;
      if (!st.visited.includes(city)) st.visited.push(city);
      // (a city it only ran on to before it goes another way is no trip's end)
      noted(city, city === st.to && st.pendingTo === undefined);
      if (city === st.to) {
        st.phase = 'arrived';
        st.wait = stood = 0;
      } else {
        st.phase = 'dwell';
        st.wait = waitAt(nextStop);
      }
      findNext();
    }
  }

  /* make up a long gap (closed, hidden, asleep) in coarse steps */
  function advance(sec) {
    pace = haste = 1;
    for (let t = 0; t < sec; t += 10) {
      back = sec - t;
      step(Math.min(10, sec - t));
    }
    back = 0;
    lived = Date.now();
  }

  /* the city a new trip starts from: where the train stands, or mid-route the next city on its way */
  function origin() {
    if (!route) return st.to;
    if (st.phase === 'dwell') {
      const ev = route.events.find(e => e.kind === 'city' && Math.abs(e.km - st.km) < 1e-6);
      if (ev) return ev.city;
    }
    if (st.phase === 'run' || heldAt()) {
      const ev = route.events.find(e => e.kind === 'city' && e.km >= st.km);
      if (ev) return ev.city;
    }
    return st.to;
  }

  /* A new destination under way changes the route at once (the user, 2026-12-23: "it seems to happen only at stations"):
     the way to the next city stays as it is, from there the new one goes on, all in one route; the train runs through
     that city unless it is to stop there anyway. Nothing that stands along the line already may lie beyond that city
     (`LINE.joint` knows). */
  function join(to) {
    const x = LINE.joint();
    if (!x) return false;
    const n0 = st.at.filter(k => k < x.km - 1e-6).length,
      via = [...st.via.slice(0, n0), x.city],
      r = WORLD.route(st.from, to, via),
      n = route.legs.findIndex((l, i) => l.to === x.city && Math.abs(endOf(i) - x.km) < 1e-6) + 1,
      gauges = q =>
        q.events
          .filter(e => e.kind === 'gauge' && e.km < x.km)
          .map(e => e.km.toFixed(3) + e.g)
          .join();
    // (the way there must be the very same)
    if (!r || !n || route.legs.slice(0, n).some((l, i) => !r.legs[i] || r.legs[i].e !== l.e)) return false;
    if (gauges(r) !== gauges(route)) return false;
    const old = route,
      kept = old.events.filter(e => e.kind === 'city' && e.km < x.km - 1e-6 && st.stops.includes(e.city)),
      picks = WORLD.pickStops(r, seeded(CFG.seed * 7919 + x.city * 104729 + to * 31 + ++st.trip), x.km - 1e-6);
    route = r;
    swaps = null;
    Object.assign(st, { to, via, at: [...st.at.slice(0, n0), x.km], pendingTo: undefined });
    st.stops = [...new Set([...kept.map(e => e.city), ...(x.stops ? [x.city] : []), ...picks])];
    stopSet = new Set(st.stops);
    LINE.joined(old, r, x.km);
    WATER.joined(old, r, x);
    findNext();
    return true;
  }
  const endOf = i => {
    let k = 0;
    for (const ev of route.events) if (ev.kind === 'city' && ev.km > 0 && i-- === 0) k = ev.km;
    return k;
  };

  /* the city it stands in, or -1 */
  function stands() {
    if (st.phase === 'arrived') return st.to;
    const ev =
      st.phase === 'dwell' && route && route.events.find(e => e.kind === 'city' && Math.abs(e.km - st.km) < 1e-6);
    return ev ? ev.city : -1;
  }

  /* a new destination. Where the way ahead cannot be changed at once the train first runs on to the next city, and the new
     trip starts there */
  function go(to) {
    if (route && route.legs.length && to === st.to && st.phase !== 'arrived' && st.pendingTo === undefined) return true;
    const from = origin();
    if (route && st.phase === 'run' && route.legs.length && join(to)) return true;
    if (route && (st.phase === 'run' || heldAt())) {
      const ev = route.events.find(e => e.kind === 'city' && e.city === from && e.km >= st.km);
      if (ev && ev.km - st.km > 1e-6) {
        // finish the way to that city first: the new trip starts there
        if (!shorten(ev)) return false;
        st.pendingTo = from === to ? undefined : to;
        findNext();
        return true;
      }
    }
    st.pendingTo = undefined;
    if (from === to) return false;
    return begin(from, to);
  }
  /* a city on the way ahead becomes a stop, or is one no more (a click on the line strip; the user, 2026-12-24) →
     'on' | 'off' | 'late': too near for the train to brake | '': no such thing (it is behind, or the trip's end) */
  function halt(city) {
    const ev = route && route.events.find(e => e.kind === 'city' && e.city === city && e.km > st.km + 1e-6);
    if (!ev || city === st.to) return '';
    if (!LINE.canHalt(ev)) return 'late';
    const on = !stopSet.has(city);
    st.stops = on ? [...st.stops, city] : st.stops.filter(c => c !== city);
    stopSet = new Set(st.stops);
    findNext();
    save();
    return on ? 'on' : 'off';
  }
  /* the route ends at a city on it */
  function shorten(ev) {
    st.to = ev.city;
    st.stops = [ev.city];
    stopSet = new Set(st.stops);
    return true;
  }

  /* (kept as of when it last ran, not of now: a page hidden for five hours and then shut has those to make up) */
  function save() {
    if (!STORE.mine()) return;
    STORE.set('journey.' + CFG.hemi, { v: 1, ...st, savedAt: lived || Date.now() });
    LOG.save();
  }

  function load(defaultFrom) {
    const s = STORE.get('journey.' + CFG.hemi);
    lived = Date.now();
    if (s && s.v === 1 && WORLD.cities[s.from] && WORLD.cities[s.to] && WORLD.cities[s.from].hemi === CFG.hemi) {
      Object.assign(st, { via: [], at: [], pendingTo: undefined }, s);
      if (begin(s.from, s.to, true)) {
        const away = Math.min((Date.now() - (s.savedAt || Date.now())) / 1000, CFG.maxAway * 3600);
        if (away > 30) advance(away);
        return away;
      }
    }
    Object.assign(st, {
      km: 0,
      stops: [],
      visited: [],
      phase: 'idle',
      wait: 0,
      trip: 0,
      pendingTo: undefined,
      via: [],
      at: [],
    });
    begin(defaultFrom, defaultFrom);
    // (where it all begins: the first postcard)
    noted(defaultFrom, true);
    return 0;
  }

  /* hours of real time from km `a` of a route to km `b`: the way there, the straits at theirs, the stops between */
  const KMH = { land: 70, bridge: 60, tunnel: 70, ferry: 28 };
  function hours(r, a, b, stops, swaps, ts) {
    let h = Math.max(0, b - a) / (KMH.land * ts);
    for (const s of r.seas) {
      const over = Math.min(s.km1, b) - Math.max(s.km0, a);
      if (over > 0) h += (over / ts) * (1 / KMH[s.kind] - 1 / KMH.land);
    }
    for (const ev of r.events)
      if (haltsAt(ev, stops, swaps) && ev.km > a + 1e-6 && ev.km < b - 1e-6)
        h += (waitOf(ev, stops, swaps, ts) + (ev.kind === 'shore' && ev.sea.cross ? checkFor(ts) : 0)) / 3600;
    return h;
  }
  /* … till the train is at km `to` of its route (its trip's end), with what is left of the stop it stands at */
  const eta = (to, ts = CFG.timeScale) =>
    route
      ? (st.phase === 'dwell' ? Math.max(0, st.wait) / 3600 : 0) +
        hours(route, st.km, to ?? end(), stopSet, (swaps ??= swapsOf(route)), ts)
      : 0;

  /* a trip to a city as it would be if it were asked for now: { route: from the city where the way there leaves the one
     the train is on; from where it is: km, hours (as long as they last, and `real`: at 1×; by what the train will do, not
     by the costs the way is looked for with), stops and borders: how many on the way } */
  function plan(to) {
    const x = route && st.phase === 'run' && route.legs.length ? LINE.joint() : null,
      from = x ? x.city : origin(),
      at = x || (route && route.events.find(e => e.kind === 'city' && e.city === from && e.km >= st.km - 1e-6)),
      way = at ? Math.max(0, at.km - st.km) : 0,
      r = WORLD.route(from, to);
    if (!r) return null;
    const s = new Set(WORLD.pickStops(r, seeded(CFG.seed * 7919 + from * 104729 + to * 31 + st.trip + 1))),
      sw = r.legs.length ? swapsOf(r) : new Set(),
      before = way > 0 ? route.events.filter(e => e.km > st.km + 1e-6 && e.km < at.km - 1e-6) : [],
      long = ts => (way > 0 ? eta(at.km, ts) : 0) + hours(r, 0, r.length, s, sw, ts);
    return {
      route: r,
      km: way + r.length,
      hours: long(CFG.timeScale),
      real: long(1),
      stops:
        [...s].filter(c => c !== to && c !== from).length +
        before.filter(e => e.kind === 'city' && stopSet.has(e.city)).length +
        (x && x.stops && x.city !== to ? 1 : 0),
      borders: [...before, ...r.events].filter(e => e.kind === 'border').length,
    };
  }

  return {
    plan,
    /* s: how long a train is looked at at a border now */
    checkTime: () => checkFor(CFG.timeScale),
    st,
    get route() {
      return route;
    },
    get nextStop() {
      return nextStop;
    },
    /* km of the route where the trip ends */
    get end() {
      return route ? end() : 0;
    },
    get border() {
      return heldBy('border');
    },
    get gauge() {
      return heldBy('gauge');
    },
    get port() {
      return heldBy('shore');
    },
    get pace() {
      return pace;
    },
    get haste() {
      return haste;
    },
    set haste(k) {
      haste = k;
    },
    set pace(k) {
      pace = k;
    },
    KMH,
    /* s: how long the train will stand where it stands now (at a journey's end nobody knows: a minute) */
    stays: () => (st.phase === 'arrived' ? (CFG.autoNext ? restFor(CFG.timeScale) : 60) : Math.max(0, st.wait)),
    halts,
    /* is a city one of the stops of this trip */
    calls: city => stopSet.has(city),
    swap,
    /* the train is another: where it stops may be too */
    refresh() {
      swaps = null;
      if (route) findNext();
    },
    step,
    advance,
    go,
    halt,
    origin,
    stands,
    save,
    load,
    eta,
    speed,
    where: () => (route ? WORLD.along(route, st.km) : null),
  };
})();
