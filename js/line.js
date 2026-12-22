'use strict';
/* The line as the train sees it (stage 4): the towns of the route laid along the visible track, each round its
   station — and where the train stands still.

   Two clocks: the journey counts kilometres (js/journey.js, × the time scale), the train on the screen runs at a
   believable speed over metres of its own (`TRAIN.st.x`). A city of the route is a **place**: when the journey
   says it is near enough in time, it is given its metres — `x`, the middle of its station — so that the train, at
   the speed it shows, comes to it when the journey does. From then on the place is fixed: its town
   (`CITY.make`, in stretches of 400 m built ahead of the camera and let go behind it), its station (a row of the
   style's units by the city's size), the land levelled and cleared under it (`LAND.zone`). A city the train stops
   at gives `LINE.stop`: where its nose comes to a stand — the train brakes to that point, not to the journey's
   word; one it does not stop at is run through.
   What a city is: its **size** by its people (town < 300k ≤ city < 1M ≤ big < 5M ≤ metropolis), its **style** by its
   country (`styleOf`). */
const LINE = (() => {
  const SEG = 100,
    CHUNK = 4, // segments a stretch
    AHEAD = 1300, // metres of town kept built before the camera
    BEHIND = 900,
    MARGIN = 1500; // a place is given its metres this far before its edge comes into sight
  const places = [];
  let scene,
    stop = null;

  const sizeOf = pop => (pop >= 5e6 ? 'metropolis' : pop >= 1e6 ? 'big' : pop >= 3e5 ? 'city' : 'town');
  /* the style of a country's towns (ISO code, continent) */
  const STYLE_OF = {
    russian: 'RU BY UA KZ UZ TM KG TJ AZ AM GE MD MN',
    northern: 'GB IE FR BE NL LU DE CH AT DK NO SE FI IS PL CZ SK HU LT LV EE SI',
    mediterranean: 'ES PT IT GR MT CY HR BA RS ME AL MK BG RO TR',
    american: 'US CA AU NZ',
    chinese: 'CN TW HK MO VN LA KH TH MM MY SG ID PH',
    japanese: 'JP KR KP',
    indian: 'IN PK BD LK NP BT',
    arabian: 'SA AE QA KW BH OM YE IQ SY JO LB IL PS IR AF EG LY TN DZ MA SD',
  };
  function styleOf(iso, cont) {
    for (const k in STYLE_OF) if (STYLE_OF[k].split(' ').includes(iso)) return k;
    return (
      {
        Europe: 'northern',
        Asia: 'arabian',
        Africa: 'african',
        'South America': 'latin',
        'North America': 'latin',
        Oceania: 'american',
      }[cont] || 'northern'
    );
  }

  /* the station of a place: a row of units of its style, by its size, long enough for the train */
  function stationRow(size, trainLen) {
    const n = k => Math.max(2, Math.min(k, Math.ceil((trainLen + 30) / 50)));
    if (size === 'town')
      return [...Array(n(7)).fill('station-platform'), 'station-small', ...Array(n(7)).fill('station-platform')];
    if (size === 'city')
      return [...Array(n(7)).fill('station-wide'), 'station-city', ...Array(n(7)).fill('station-wide')];
    const a = size === 'big' ? 'station-big' : 'station-hub';
    return [...Array(n(6)).fill(a + '-hall'), a, ...Array(n(6)).fill(a + '-hall')];
  }
  function buildStation(p) {
    const row = stationRow(p.size, TRAIN.length()),
      units = row.map((name, i) => INFRA.make(name, { variant: p.style, seed: (p.city % 97) * 0.01 + i * 0.37 })),
      total = units.reduce((a, u) => a + u.len, 0);
    let x = -total / 2;
    units.forEach((u, i) => {
      u.mesh.position.set(x + u.len / 2, 0, 0);
      x += u.len;
      u.st = { end: (i === 0 ? 'w' : '') + (i === units.length - 1 ? 'e' : ''), crowd: 1, canopy: 1 };
      u.set(u.st);
      p.group.add(u.mesh);
    });
    p.units = units;
    p.platform = total;
    if (typeof SKY.fresh === 'function') SKY.fresh();
  }
  /* a city's own landmark (the user, 2026-12-22: "they stand far off: of middling detail, but known at a glance"):
     one mesh behind the town, level with the station's middle, the further the taller it is — a hundred metres are
     read from 650 m, a tower of 470 m from four kilometres (the helper's trial) —, on the land as it lies there */
  function buildLandmark(p) {
    const u = INFRA.make(p.landmark, {}),
      t = u.mesh.userData.tpl,
      d = Math.max(650, Math.min(4500, t.max[1] * 7)) + Math.max(0, t.max[2]);
    u.mesh.position.set(0, LAND.height(p.x, -d), -d);
    u.mesh.frustumCulled = false;
    LENS.sharp(u.mesh);
    p.group.add(u.mesh);
    p.mark = u;
    if (typeof SKY.fresh === 'function') SKY.fresh();
  }
  function dropLandmark(p) {
    if (!p.mark) return;
    p.group.remove(p.mark.mesh);
    forget(p.mark.mesh);
    p.mark = null;
  }
  function dropStation(p) {
    for (const u of p.units || []) {
      p.group.remove(u.mesh);
      forget(u.mesh);
    }
    p.units = null;
  }

  /* a place for the city of a route's event, its station's middle at world x */
  function add(city, x, stops, half) {
    const c = WORLD.cities[city],
      cn = WORLD.countries[c.country] || {},
      size = sizeOf(c.pop),
      p = {
        city,
        x,
        size,
        style: styleOf(c.cc, cn.cont),
        stops,
        half,
        group: new THREE.Group(),
        chunks: new Map(),
        units: null,
        platform: 0,
      };
    p.o = { style: p.style, size, half, seed: 1 + (((city * 2654435761) >>> 0) % 100000) };
    // the city's own landmark, if one is modelled (js/landmark-*.js: `LANDMARKS.of(city)` → a thing's name): it
    // stands far off, behind the town (`buildLandmark`) — the style's generic one stays among the houses
    const lm = typeof LANDMARKS !== 'undefined' ? LANDMARKS.of(c) : null;
    p.landmark = lm && INFRA.DEFS[lm] ? lm : null;
    // the land under it: level and bare as deep as the town reaches
    p.zone = LAND.zone({ x0: x - p.half - 100, x1: x + p.half + 100, depth: 900 });
    p.group.position.x = x - ORIGIN.x;
    scene.add(p.group);
    places.push(p);
    return p;
  }
  function drop(p) {
    for (const c of p.chunks.values()) dropChunk(p, c);
    dropStation(p);
    dropLandmark(p);
    scene.remove(p.group);
    LAND.unzone(p.zone);
    places.splice(places.indexOf(p), 1);
  }
  function dropChunk(p, c) {
    if (!c) return;
    p.group.remove(c.group);
    for (const m of c.meshes) forget(m);
    c.dispose();
  }

  /* the cities of the route that are near enough are given their metres */
  function plan() {
    const r = JOURNEY.route,
      js = JOURNEY.st;
    if (!r) return;
    const kmh = JOURNEY.speed(),
      w = Math.min(TRAIN.VMAX, kmh / 3.6),
      target = JOURNEY.nextStop ? JOURNEY.nextStop.city : js.to,
      half = Math.min(TRAIN.length(), 400) / 2;
    for (const ev of r.events) {
      if (ev.kind !== 'city') continue;
      const dk = ev.km - js.km;
      if (dk < -1e-6) continue;
      const here = dk < 1e-6 && js.phase !== 'run',
        stops = here || ev.city === target;
      if (!here && !(kmh > 0)) break;
      // the metres to it: at the speed shown, for as long as the journey takes; a stop: less what braking saves
      let d = here ? 0 : (w * dk * 3600) / kmh;
      if (!here && stops) d = Math.max(0, d - (w * w) / (2 * TRAIN.brake()));
      const size = sizeOf(WORLD.cities[ev.city].pop);
      if (d > CITY.HALF[size] + MARGIN) break;
      // (the nose stands half a train ahead of the station's middle)
      const x = TRAIN.st.x + d - (stops ? half : 0);
      let p = places.find(q => q.city === ev.city && Math.abs(q.x - x) < q.half + 4000);
      if (!p) {
        /* how long it may be: its size's length — but at a high time scale the metres between two cities are few
           (the stretch between them is compressed), and a town takes at most 45 % of the way to its neighbour;
           one that is already laid gives way too. A town left with no room and no stop is run past unseen */
        let h = CITY.HALF[size];
        for (const q of places) h = Math.min(h, Math.abs(x - q.x) * 0.45);
        if (h < 250 && !stops) continue;
        // (where the train stops there is a town to stop in: 600 m each way at the least)
        h = Math.max(h, stops ? 600 : 250);
        for (const q of places) {
          const room = Math.max(250, Math.abs(x - q.x) - h - 50);
          if (q.half > room) {
            q.half = q.o.half = room;
            Object.assign(q.zone, { x0: q.x - room - 100, x1: q.x + room + 100 });
          }
        }
        p = add(ev.city, x, stops, h);
      }
      if (stops && (!stop || stop.city !== ev.city)) stop = { city: ev.city, x: p.x + half };
    }
    // under way to another city: the stop behind is no stop any more
    if (stop && js.phase === 'run' && stop.city !== target) stop = null;
  }

  /* dt seconds on: plan, build what the camera comes to (at most `budget` stretches a call), let go what is behind */
  function update(dt, cam, budget = 1) {
    plan();
    const cx = cam.position.x + ORIGIN.x;
    for (const p of [...places]) {
      p.group.position.x = p.x - ORIGIN.x;
      if (cx - p.x > p.half + BEHIND + 600) {
        drop(p);
        continue;
      }
      // the station
      const near = Math.abs(cx - p.x) < 1700;
      if (near && !p.units) buildStation(p);
      else if (!near && p.units && Math.abs(cx - p.x) > 2300) dropStation(p);
      if (p.units) for (const u of p.units) u.tick(dt, { ...u.st, t: T });
      // its landmark: seen from far off, built as soon as the place is in reach
      if (p.landmark && !p.mark && Math.abs(cx - p.x) < 6000) buildLandmark(p);
      // the town, in stretches
      const lim = Math.ceil(p.half / (SEG * CHUNK)),
        a = Math.max(-lim, Math.floor((cx - BEHIND - p.x) / (SEG * CHUNK))),
        b = Math.min(lim - 1, Math.floor((cx + AHEAD - p.x) / (SEG * CHUNK)));
      for (const [k, c] of p.chunks)
        if (k < a || k > b) {
          dropChunk(p, c);
          p.chunks.delete(k);
        }
      for (let k = a; k <= b && budget > 0; k++) {
        if (p.chunks.has(k)) continue;
        const c = CITY.make(p.o, k * CHUNK, k * CHUNK + CHUNK - 1);
        p.chunks.set(k, c);
        p.group.add(c.group);
        if (typeof SKY.fresh === 'function') SKY.fresh();
        budget--;
      }
      // its traffic, where it can be seen
      for (const [k, c] of p.chunks) if (Math.abs((k + 0.5) * SEG * CHUNK + p.x - cx) < 900) c.tick(dt);
    }
  }

  function init(sc) {
    scene = sc;
    plan();
  }
  /* the hemisphere changed, a journey loaded anew: everything is let go and planned again */
  function reset() {
    for (const p of [...places]) drop(p);
    stop = null;
    plan();
  }

  return {
    init,
    update,
    reset,
    places,
    sizeOf,
    styleOf,
    /* where the nose is to stand (world x), or null: nothing to stop at */
    stopX: () => (stop ? stop.x : null),
    stats: () => ({
      places: places.length,
      chunks: places.reduce((a, p) => a + p.chunks.size, 0),
      units: places.reduce((a, p) => a + (p.units ? p.units.length : 0), 0),
    }),
  };
})();
