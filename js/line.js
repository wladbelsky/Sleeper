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
   A **border** (js/border.js) is a place of the same row: where the train is looked at it stops as at a station.
   What a city is: its **size** by its people (town < 300k ≤ city < 1M ≤ big < 5M ≤ metropolis), its **style** by its
   country (`styleOf`). */
const LINE = (() => {
  const SEG = 100,
    CHUNK = 4, // segments a stretch
    AHEAD = 1300, // metres of town kept built before the camera
    BEHIND = 900,
    FAR_SIDE = 2000, // metres each way of the town far off
    MARGIN = 1500; // a place is given its metres this far before its edge comes into sight
  // how often a goods train stops beside the yard, where there is one
  const SHUNT = { town: 0, city: 0.35, big: 0.5, metropolis: 0.5 };
  const places = [];
  let scene,
    route = null, // the one it was last planned for
    gone = -1, // km of its last place that was let go behind the train: what lies before that is not laid again
    stop = null;

  const WARM = ['landmark-eiffel', 'landmark-isaac']; // kept, hidden, for the warm-up
  const sizeOf = pop => (pop >= 5e6 ? 'metropolis' : pop >= 1e6 ? 'big' : pop >= 3e5 ? 'city' : 'town');
  /* the style of a country's towns (ISO code, continent) */
  const STYLE_OF = {
    russian: 'RU BY UA AZ AM GE MD MN',
    northern: 'FR BE NL LU DE CH AT DK NO SE FI IS PL CZ SK HU LT LV EE SI',
    mediterranean: 'ES PT IT GR MT CY HR BA RS ME AL MK BG RO TR',
    american: 'US CA AU NZ',
    chinese: 'CN TW HK MO',
    japanese: 'JP KR KP',
    indian: 'IN PK BD LK NP BT',
    arabian: 'SA AE QA KW BH OM YE IQ SY JO LB IL PS IR AF EG LY TN DZ MA SD MV',
    turan: 'KZ UZ TM KG TJ',
    tropical: 'VN LA KH TH MM MY SG ID PH BN TL',
    brazilian: 'BR VE GY SR GF',
    british: 'GB IE',
    // (islands that are no part of a continent in the data, or of the wrong one)
    latin: 'MU RE',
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
  function stationRow(size, serve) {
    const n = k => Math.max(2, Math.min(k, Math.ceil((serve + 30) / 50)));
    if (size === 'town')
      return [...Array(n(7)).fill('station-platform'), 'station-small', ...Array(n(7)).fill('station-platform')];
    if (size === 'city')
      return [...Array(n(7)).fill('station-wide'), 'station-city', ...Array(n(7)).fill('station-wide')];
    const a = size === 'big' ? 'station-big' : 'station-hub';
    return [...Array(n(6)).fill(a + '-hall'), a, ...Array(n(6)).fill(a + '-hall')];
  }
  /* the train as it stands: from its nose back → [{ a, b (metres), kind, term, cargo }] */
  function standing() {
    const list = TRAIN.list();
    let off = 0;
    return TRAIN.vehicles().map(v => {
      const q = list[v.item] || v,
        o = {
          a: off,
          b: off + v.length,
          kind: v.def.kind,
          term: TERMINAL.of(q),
          cargo: q.cargo ?? v.cargo,
          item: v.eng ? -1 : v.item,
        };
      off += v.length;
      return o;
    });
  }
  /* its stop is this place: by the km of the route, too — it may come through a city twice */
  const isStop = p => !!stop && stop.id === p.id && Math.abs(stop.km - p.km) < 1e-6,
    stopPlace = () => (stop ? places.find(isStop) : undefined);
  const isHere = p => isStop(p) && TRAIN.st.v < 0.01 && Math.abs(TRAIN.st.x - stop.x) < 1.5;
  /* What stands along the line at a place, by its size, by chance — and, where the train stops, **by the train**
     (the user: "a station by the consist"): rows of units, x in metres from the place's middle.
     - the **station**: where the coaches come to stand (a train without any: out of the way of its terminal);
       its own tracks run back into the line through a throat (`station-throat`) at one end always, where there is
       room, at the other by chance; an end without one has buffer stops;
     - the **terminal** of the cargo most of the wagons carry, where those wagons come to stand, a unit for every
       100 m of them (three at most) — never over the platforms; a place run through may have one by chance;
     - a **yard** beyond them, as `TERMINAL.yard` draws it, if there is room for it in the town — or, by chance, a
       goods train stops **beside the yard** instead of at a terminal: some of its wagons are left there, others put
       on (`shunt`: where it is uncoupled); the station is out of the way then.
     → { rows: [{ kind, x0, x1, units: [{ name, variant, livery, x }] }], term, shunt, clear (for `CITY`), people, sig } */
  function layout(p) {
    const len = TRAIN.length(),
      nose = isHere(p) ? TRAIN.st.x - p.x : Math.min(len, 400) / 2,
      at = d => nose - d,
      sp = standing(),
      coach = p.stops ? sp.filter(v => v.kind === 'pass') : [],
      rnd = seeded(p.o.seed * 7 + 3),
      side = rnd() < 0.5 ? 1 : -1,
      W = u => u.reduce((a, q) => a + TERMINAL.lenOf(q.name, q.variant), 0),
      rows = [],
      put = (kind, units, x0) => {
        let x = x0;
        const r = {
          kind,
          x0,
          units: units.map(q => {
            const l = TERMINAL.lenOf(q.name, q.variant),
              u = { ...q, x: x + l / 2, len: l };
            x += l;
            return u;
          }),
        };
        r.x1 = x;
        rows.push(r);
        return r;
      };
    // the terminal the train is for: the one most of its wagons belong to
    let kind = null;
    if (p.stops) {
      const n = {};
      for (const v of sp) if (v.term) n[v.term] = (n[v.term] || 0) + 1;
      kind = Object.keys(n).sort((i, j) => n[j] - n[i])[0] || null;
    }
    const cs = coach.length ? [coach[0].a, coach[coach.length - 1].b] : null,
      sUnits = stationRow(p.size, cs ? cs[1] - cs[0] : kind ? 60 : Math.min(len, 300)).map(name => ({
        name,
        variant: p.style,
      })),
      sLen = W(sUnits);
    let sx = cs ? at((cs[0] + cs[1]) / 2) : 0,
      term = null,
      shunt = null;
    // beside the yard: its hump a little behind where the train is uncoupled
    const cut = kind && !cs ? TERMINAL.swap(TRAIN.list(), seeded(1)) : null;
    if (cut && seeded(p.o.seed * 7 + 9 + JOURNEY.route.from)() < SHUNT[p.size]) {
      const x = at(sp.find(v => v.item >= cut.from).a),
        far = p.half - 60,
        room = sLen + 60 + 360,
        yu = TERMINAL.yard(p.size, seeded(p.o.seed * 7 + 6), 2 * far - room, true);
      if (yu) {
        const l = W(yu),
          h = yu.findIndex(u => u.name === 'yard-hump'),
          to = h < 0 ? l / 2 : W(yu.slice(0, h)) + W([yu[h]]) * 0.42,
          x0 = Math.max(-far, Math.min(far - l, x - to));
        for (const d of [side, -side])
          if (!shunt && (d > 0 ? x0 + l + room < far : x0 - room > -far)) {
            put('yard', yu, x0);
            sx = d > 0 ? x0 + l + 60 + sLen / 2 : x0 - 60 - sLen / 2;
            shunt = { x };
            kind = null;
          }
      }
    }
    if (kind) {
      const m = sp.filter(v => v.term === kind),
        a = m[0].a,
        b = m[m.length - 1].b,
        heap = {};
      for (const v of m) if (v.cargo && v.cargo !== 'none') heap[v.cargo] = (heap[v.cargo] || 0) + 1;
      const tu = TERMINAL.units(
          kind,
          Math.max(1, Math.min(3, Math.round((b - a) / 100))),
          seeded(p.o.seed * 7 + 4),
          Object.keys(heap).sort((i, j) => heap[j] - heap[i])[0]
        ),
        tl = W(tu);
      let tc = at((a + b) / 2);
      // (never over the platforms: beyond their end, on the wagons' side; no coaches: the station out of the way)
      if (!cs) sx = tc - side * ((tl + sLen) / 2 + 60);
      else if (Math.abs(tc - sx) < (tl + sLen) / 2 + 20) tc = sx + (tc >= sx ? 1 : -1) * ((tl + sLen) / 2 + 20);
      const r = put('terminal', tu, tc - tl / 2);
      term = { kind, x0: r.x0, x1: r.x1, cargo: tu[0].livery };
    }
    const sRow = put('station', sUnits, sx - sLen / 2),
      edge = () => (side > 0 ? Math.max(...rows.map(r => r.x1)) : Math.min(...rows.map(r => r.x0))),
      lim = p.half - 60;
    // the station's throats: away from the yard's side always, on it by chance (seen from the train they are ahead
    // of it or behind it, whichever)
    const pairs = INFRA.DEFS[sUnits[0].name].pairs;
    if (pairs) {
      const r3 = seeded(p.o.seed * 7 + 8),
        room = (d, l) =>
          d > 0
            ? sRow.x1 + l < p.half && !rows.some(r => r !== sRow && r.x0 > sRow.x0 && r.x0 < sRow.x1 + l + 10)
            : sRow.x0 - l > -p.half && !rows.some(r => r !== sRow && r.x0 < sRow.x0 && r.x1 > sRow.x0 - l - 10),
        end = d => {
          const u = [{ name: 'station-throat', variant: (d > 0 ? 'out-' : 'in-') + pairs }],
            l = W(u);
          if (!room(d, l)) return false;
          put('throat', u, d > 0 ? sRow.x1 : sRow.x0 - l);
          return true;
        };
      const there = end(-side);
      if (r3() < 0.6 || !there) end(side);
    }
    // a terminal by chance, once a city
    if (!kind && !shunt && p.size !== 'town') {
      const r2 = seeded(p.o.seed * 7 + 5);
      if (r2() < 0.5) {
        const tu = TERMINAL.units(Object.keys(TERMINAL.KINDS)[Math.floor(r2() * 7)], 1, r2),
          tl = W(tu),
          x0 = side > 0 ? edge() + 60 : edge() - 60 - tl;
        if (x0 > -lim && x0 + tl < lim) put('terminal', tu, x0);
      }
    }
    // the yard
    const yu = shunt ? null : TERMINAL.yard(p.size, seeded(p.o.seed * 7 + 6), lim - Math.abs(edge()) - 50);
    if (yu) put('yard', yu, side > 0 ? edge() + 50 : edge() - 50 - W(yu));
    // people on the platforms: where the coaches stand (ten lots at most), a few at a station run through
    const people = [],
      [pa, pb] = cs ? [Math.max(sRow.x0, at(cs[1])), Math.min(sRow.x1, at(cs[0]))] : [sx - 37.5, sx + 37.5],
      np = Math.max(1, Math.min(10, Math.floor((pb - pa) / 25)));
    for (let i = 0; i < np; i++) people.push(pa + ((i + 0.5) * (pb - pa)) / np);
    // the departure board (js/board.js): ahead of where the nose stops, or at the platforms' far end
    const board = cs ? Math.max(sRow.x0 + 14, Math.min(sRow.x1 - 14, nose + 20)) : sRow.x1 - 16;
    return {
      rows,
      term,
      shunt,
      people,
      board,
      clear: rows.flatMap(r => {
        const depth = u => TERMINAL.depthOf(u.name, u.variant),
          deep = Math.max(...r.units.map(depth));
        // (a station unit by unit: its building reaches further back than its platforms)
        if (r.kind === 'station')
          return r.units.map(u => ({
            x0: u.x - u.len / 2 - 4,
            x1: u.x + u.len / 2 + 4,
            depth: Math.max(CITY.STATION[p.size].depth, depth(u) + 4),
          }));
        if (r.kind !== 'throat') return [{ x0: r.x0 - 8, x1: r.x1 + 8, depth: deep + 6 }];
        // (a throat narrows toward the line: the town comes nearer with it)
        const N = 6,
          l = (r.x1 - r.x0) / N;
        return Array.from({ length: N }, (_, i) => ({
          x0: r.x0 + i * l,
          x1: r.x0 + (i + 1) * l,
          depth: Math.min(deep, 8 + (deep * 1.15 * (r.x0 < sRow.x0 ? i + 1 : N - i)) / N) + 4,
        }));
      }),
      sig:
        JSON.stringify(rows.map(r => [Math.round(r.x0), ...r.units.map(u => u.name + u.variant + u.livery)])) +
        (shunt ? Math.round(shunt.x) : ''),
    };
  }
  function buildStation(p) {
    const units = [],
      joint = [],
      add = (u, x, z = 0) => {
        u.mesh.position.set(x, 0, z);
        u.st = u.st || {};
        u.set(u.st);
        p.group.add(u.mesh);
        units.push(u);
        return u;
      };
    p.lay.rows.forEach((r, k) =>
      r.units.forEach((q, i) => {
        const u = INFRA.make(q.name, {
          variant: q.variant,
          livery: q.livery,
          seed: (p.city % 97) * 0.01 + i * 0.37 + k,
        });
        u.row = r.kind;
        if (r.kind === 'station')
          u.st = { end: (i === 0 ? 'w' : '') + (i === r.units.length - 1 ? 'e' : ''), crowd: p.crowd, canopy: 1 };
        add(u, q.x);
        joint.push({
          def: u.def,
          variant: u.variant,
          x0: q.x - q.len / 2,
          x1: q.x + q.len / 2,
        });
      })
    );
    // (what stands end to end, of one kind — a station and its throat are two rows)
    joint.sort((a, b) => a.x0 - b.x0);
    joint.forEach((t, i) => {
      const like = o => !!o && !!t.def.join && o.def.join === t.def.join;
      t.joinPrev = like(joint[i - 1]) && Math.abs(joint[i - 1].x1 - t.x0) < 0.1;
      t.joinNext = like(joint[i + 1]) && Math.abs(joint[i + 1].x0 - t.x1) < 0.1;
    });
    // a track that has nothing to run on into ends in a buffer stop
    for (const e of INFRA.deadEnds(joint)) {
      const kind = INFRA.stopKind(e),
        b = INFRA.make('track-buffer', { variant: kind });
      b.mesh.rotation.y = e.d > 0 ? 0 : Math.PI;
      add(b, INFRA.stopAt(e, kind), e.z);
    }
    for (const x of p.lay.people) {
      const u = INFRA.make('station-people', { variant: p.style });
      u.row = 'people';
      u.st = { crowd: p.crowd };
      add(u, x);
    }
    p.units = units;
    YARD.build(p);
    if (typeof SKY.fresh === 'function') SKY.fresh();
  }
  /* a city's own landmark (the user, 2026-12-22: "they stand far off: of middling detail, but known at a glance"):
     one mesh behind the town. Where it stands: as far off as its top is still in the frame under way (nine times
     its height) and the whole of it across the frame (its width / 0.6), 650 m at the least; along the line where
     the frame's middle is when the train stands at its stop, a little further on (`view`, js/camera.js).
     **It is to be seen** (the user: "only small houses or parks before a landmark, so that it looks natural"):
     `CITY` keeps what it builds in the wedge between it and the camera low, and lays a park down its middle; the
     land is level there. One that would stand further off than `FAR` (a mountain, a tower of 800 m) would be lost in
     the haze: it stands there, smaller by as much (`k`) — the same in the frame.
     A bridge stands over water (the user: "it stands on the ground and leads nowhere"): `water(x, z, m)` — is there
     any within m metres of a point x along from its middle, z behind it? —, `deck`: the height of its ends.
     → { x (from the place's middle), d, k, w, h, front, back: as it stands, built, hill, water?, deck } */
  const FAR = 3600;
  function sightOf(p) {
    if (!p.landmark) return null;
    const t = INFRA.template(p.landmark),
      w0 = t.max[0] - t.min[0],
      // (what stands on a hill's top is all there is to know it by: lower in the frame, clear of the bar)
      d0 = Math.max(650, t.max[1] * (HILLS.has(p.landmark) ? 10.8 : 9), w0 / 0.6) + Math.max(0, t.max[2]),
      k = Math.min(1, FAR / d0),
      d = d0 * k,
      w = w0 * k,
      h = t.max[1] * k,
      term = p.lay.term,
      mid = term ? (term.x0 + term.x1) / 2 : Math.min(TRAIN.length(), 400) / 2 + 22,
      // (half of what the frame shows at that distance, on a 16:9 screen)
      half = 0.346 * (d + 196),
      x = mid + Math.max(0, Math.min(130, (half * 0.9 - w / 2) * 0.45));
    const s = { x: Math.round(x), d: Math.round(d), k, w, h, front: t.max[2] * k, back: -t.min[2] * k, built: [] };
    s.hill = HILLS.has(p.landmark);
    if (/Bridge/.test(INFRA.DEFS[p.landmark].title) && !/gorge/.test(INFRA.DEFS[p.landmark].title)) {
      const P = t.attr.position.array;
      let top = 0;
      for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) > w0 * 0.485) top = Math.max(top, P[i + 1]);
      s.deck = Math.max(4, Math.min(top * k, h * 0.5));
      // (the bay comes near enough to be seen over the houses: the camera looks along it)
      s.fore = Math.max(60, Math.min(420, w * 0.5), s.d - 1100);
      s.aft = Math.max(500, Math.min(1800, w * 1.4));
      // half as wide as it is at z behind the bridge: a bay closed toward the town, open and wider beyond
      s.shore = z =>
        z < 0
          ? s.w * 0.47 * Math.sqrt(Math.max(0, 1 - (z / s.fore) ** 2))
          : s.w * (0.47 + 0.9 * smoothstep(s.back + 20, s.aft, z));
      s.water = (px, z, m) => z > -s.fore - m && z < s.aft && Math.abs(px) < s.shore(Math.max(z, -s.fore)) + m;
    }
    /* what leads to it is no park a mile long (the user: "it looks strange, let there be houses now and then"): by
       chance quarters of low houses lie across it — `built`: [from, to] in metres behind the line; before the
       landmark itself, or its water, always a green */
    const rnd = seeded(p.o.seed + 0x51),
      end = s.d - Math.max(s.front, s.water ? s.fore : 0) - 110;
    for (let z = 0, houses = rnd() < 0.5; z < end; houses = !houses) {
      const l = houses ? 70 + rnd() * 160 : 60 + rnd() * 90;
      if (houses) s.built.push([z, Math.min(z + l, end)]);
      z += l;
    }
    return s;
  }
  /* (settled till the landmark is built: from then on it stands where it stands) */
  function sight(p) {
    if (p.mark) return;
    const s = sightOf(p);
    p.o.sight = p.sight = s;
    if (p.open) LAND.unzone(p.open);
    p.open = s
      ? LAND.zone({
          x0: p.x + s.x - s.w / 2 - 350,
          x1: p.x + s.x + s.w / 2 + 350,
          depth: s.d + s.back + (s.water ? s.aft : 100),
          poles: true,
        })
      : null;
  }
  /* what a bridge spans and what its ends run into: the bay, a headland as high as its deck on either shore */
  function bay(p) {
    const s = p.sight,
      K = KIT.open(p.o.seed);
    K.ink(0x6f9ab2);
    const N = 14,
      zs = [];
    for (let i = 0; i <= N; i++) zs.push(-s.fore + (i / N) * s.fore);
    for (let i = 1; i <= N; i++) zs.push((i / N) * s.aft);
    for (let i = 0; i + 1 < zs.length; i++) {
      const [a, b] = [s.shore(zs[i]), s.shore(zs[i + 1])];
      K.quadO([-a, 1.3, -zs[i]], [a, 1.3, -zs[i]], [b, 1.3, -zs[i + 1]], [-b, 1.3, -zs[i + 1]], [0, 1, 0]);
    }
    const H = s.deck,
      R = Math.max(H * 2.4, s.w * 0.1);
    for (const e of [-1, 1]) {
      const x = e * (s.w / 2 + R * 0.5);
      // (round-backed: the nearer in grass, a wooded one behind)
      for (const [col, cx, cz, r, h] of [
        [0x67854a, x, 0, R, H * 1.04],
        [0x4b6c38, x + e * R * 0.6, -R * 0.35, R * 0.95, H * 1.3],
      ]) {
        K.ink(col);
        for (let i = 0; i < 6; i++) {
          const u = q => [r * Math.cos((q / 6) * 1.45), h * Math.sin((q / 6) * 1.45)],
            [r0, y0] = u(i),
            [r1, y1] = u(i + 1);
          K.cyl([cx, y0, cz], [cx, y1, cz], r0, r1, 18, i === 5);
        }
      }
    }
    const m = KIT.mesh(KIT.close(), {}, 0);
    m.castShadow = false;
    m.frustumCulled = false;
    m.userData.kitA.z = 1;
    m.userData.own = true;
    return m;
  }
  function buildLandmark(p) {
    const u = INFRA.make(p.landmark, {}),
      s = p.sight;
    // (its foot on the lowest of the land under it)
    let y = Infinity;
    for (let i = -2; i <= 2; i++)
      for (let j = 0; j <= 2; j++)
        y = Math.min(y, LAND.height(p.x + s.x + (i * s.w) / 4, -s.d + s.front - (j * (s.front + s.back)) / 2));
    u.mesh.position.set(s.x, y, -s.d);
    u.mesh.scale.setScalar(s.k);
    u.mesh.frustumCulled = false;
    // (floodlit by night, but not the hill it may stand on: `LMK.hill`)
    u.mesh.userData.kitA.y = 2;
    u.mesh.castShadow = false;
    p.group.add(u.mesh);
    p.mark = u;
    u.trees = s.water ? [bay(p)] : s.hill ? [] : grove(p);
    if (s.water) u.trees[0].position.set(s.x, 0, -s.d);
    for (const m of u.trees) p.group.add(m);
    if (typeof SKY.fresh === 'function') SKY.fresh();
  }
  /* those that are mostly a hill (the helper's list): no trees at their foot */
  const HILLS = new Set(
    'cape-town bogota cochabamba redeemer seoul los-angeles antananarivo haifa yerevan guayaquil vilnius volgograd'
      .split(' ')
      .map(s => 'landmark-' + s)
  );
  /* trees along a landmark's foot, so that it stands in something: two draws */
  function grove(p) {
    const s = p.sight,
      G = CITY.greens(p.o),
      land = CLIME.at(p.x),
      rnd = seeded(p.o.seed * 7 + 11),
      M = new THREE.Matrix4(),
      Q = new THREE.Quaternion(),
      P = new THREE.Vector3(),
      S = new THREE.Vector3(),
      UP = new THREE.Vector3(0, 1, 0),
      n = Math.round(Math.max(10, Math.min(60, s.w / 7))),
      out = [];
    for (const [k, sp] of [G.street, G.garden[1] || G.garden[0]].entries()) {
      const name = 'tree-' + sp,
        d = INFRA.DEFS[name],
        w = FLORA.wear(sp, land, 0.1 + 0.33 * k, 0.2),
        t = INFRA.template(name, w.variant),
        // (a little larger the further off, never over a seventh of it)
        size = Math.min((s.h * 0.14) / t.max[1], Math.max(1, Math.min(2, Math.sqrt(s.d / 900)))),
        m = KIT.instances(t, d.liveries[w.livery], n, 0.3 + k * 0.4);
      for (let i = 0; i < n; i++) {
        let x = (rnd() - 0.5) * (s.w + 60);
        // (the way to it is open)
        if (Math.abs(x) < 9) x = (x < 0 ? -1 : 1) * (9 + rnd() * 12);
        const q = size * (0.7 + rnd() * 0.45);
        m.setMatrixAt(
          i,
          M.compose(
            P.set(s.x + x, 0, -s.d + s.front + 5 + rnd() * 16),
            Q.setFromAxisAngle(UP, rnd() * 6.283),
            S.set(q, q, q)
          )
        );
      }
      m.instanceMatrix.needsUpdate = true;
      m.userData.kitA.z = d.clean ?? 1;
      m.castShadow = false;
      m.frustumCulled = false;
      out.push(m);
    }
    return out;
  }
  /* how close to level with a landmark the camera at x is, 0 … 1 (js/lens.js) */
  function markNear(x) {
    let k = 0;
    for (const p of places)
      if (p.mark) k = Math.max(k, 1 - smoothstep(900, 2500, Math.abs(p.x + p.sight.x - ORIGIN.x - x)));
    return k;
  }
  function dropLandmark(p) {
    if (!p.mark) return;
    p.group.remove(p.mark.mesh);
    forget(p.mark.mesh);
    for (const m of p.mark.trees) {
      p.group.remove(m);
      forget(m);
      if (m.userData.own) m.geometry.dispose();
      else m.dispose();
    }
    p.mark.mesh.geometry.dispose();
    p.mark = null;
    // (a landmark is one city's: its template goes with it — there are 280)
    if (p.landmark !== WARM[0] && p.landmark !== WARM[1]) INFRA.release(p.landmark);
  }
  function dropStation(p) {
    YARD.drop(p);
    for (const u of p.units || []) {
      p.group.remove(u.mesh);
      forget(u.mesh);
    }
    p.units = null;
  }

  /* a place for the city of a route's event, its station's middle at world x: what it will be — nothing is laid yet */
  function draft(city, x, stops, half) {
    const c = WORLD.cities[city],
      cn = WORLD.countries[c.country] || {},
      size = sizeOf(c.pop),
      p = {
        id: city,
        city,
        x,
        size,
        style: styleOf(c.cc, cn.cont),
        stops,
        half,
        group: new THREE.Group(),
        chunks: new Map(),
        fars: new Map(), // the town far off (`CITY.far`)
        units: null,
        crowd: stops ? 1 : 0.34,
        job: null,
      };
    p.o = {
      style: p.style,
      left: ROADS.left(p.style, c.cc),
      size,
      half,
      seed: 1 + (((city * 2654435761) >>> 0) % 100000),
    };
    p.lay = layout(p);
    p.o.clear = p.lay.clear;
    const lm = typeof LANDMARKS !== 'undefined' ? LANDMARKS.of(c) : null;
    // the city's own landmark, if one is modelled (js/landmark-*.js: `LANDMARKS.of(city)` → a thing's name): it
    // stands far off, behind the town (`buildLandmark`) — the style's generic one stays among the houses
    p.landmark = lm && INFRA.DEFS[lm] ? lm : null;
    return p;
  }
  /* all it will ask for once it is built (run by `INFRA.staged`, a template a step) */
  function prepare(p) {
    for (const r of p.lay.rows) for (const u of r.units) INFRA.template(u.name, TERMINAL.variantOf(u.name, u.variant));
    for (const v of ['mound', 'frame']) INFRA.template('track-buffer', v);
    INFRA.template('station-people', p.style);
    for (const v of INFRA.DEFS['town-' + p.style].variants) INFRA.template('town-' + p.style, v);
    if (p.landmark) INFRA.template(p.landmark);
    // (its yard's wagons: null, there are more to be made)
    return YARD.prepare(p) ? p : null;
  }
  function add(city, x, stops, half) {
    const p = draft(city, x, stops, half);
    // (the season it stands in, and its grass)
    const land = CLIME.at(x);
    p.o.season = land.S.name;
    p.o.turf = CLIME.turf(land);
    p.o.trees = land.t < 0.5 ? land.A.town : land.B.town;
    // the land under it: level and bare as deep as the town reaches
    sight(p);
    JUNCTION.plan(p, JOURNEY.route);
    p.zone = LAND.zone({ x0: x - p.half - 100, x1: x + p.half + 100, depth: Math.max(900, CITY.depthOf(p.o) + 80) });
    p.group.position.x = x - ORIGIN.x;
    scene.add(p.group);
    places.push(p);
    return p;
  }
  /* a border's, the hall's where the gauge changes, a shore's: level land, nothing on it but that. `held`: the train
     stops there; `must`: it is laid wherever there is room for it */
  const kindOf = ev => (ev.kind === 'gauge' ? GAUGE : ev.kind === 'shore' ? STRAIT : BORDER),
    held = ev => (ev.kind === 'gauge' ? ev.jacks : ev.kind === 'shore' ? ev.port : ev.check),
    must = ev => held(ev) || ev.kind === 'shore';
  function addBorder(ev, x) {
    const p = kindOf(ev).draft(ev, x);
    p.zone = LAND.zone(
      p.sea
        ? STRAIT.zoneOf(p)
        : { x0: x - p.half, x1: x + p.half, depth: p.stops ? 70 : 24, poles: !p.stops && !p.gauge }
    );
    kindOf(ev).claim(p);
    p.group.position.x = x - ORIGIN.x;
    scene.add(p.group);
    places.push(p);
    return p;
  }
  function drop(p) {
    if (p.border) kindOf(p.border).leave(p);
    for (const c of [...p.chunks.values(), ...p.fars.values()]) dropChunk(p, c);
    dropStation(p);
    JUNCTION.drop(p);
    dropLandmark(p);
    scene.remove(p.group);
    LAND.unzone(p.zone);
    if (p.open) LAND.unzone(p.open);
    places.splice(places.indexOf(p), 1);
  }
  function dropChunk(p, c) {
    if (!c) return;
    p.group.remove(c.group);
    for (const m of c.meshes) forget(m);
    c.dispose();
  }

  /* the metres of the scene that `dk` km of the route take: at the speed shown, for as long as the journey takes */
  function metres(dk) {
    // (as many everywhere, over a strait too: `TRAIN.cap`)
    return dk * 1000 * Math.min(1, (TRAIN.VMAX * 3.6) / (JOURNEY.KMH.land * CFG.timeScale));
  }
  /* the km of the route at world x: between the train and the places laid ahead of it by where they stand (the train
     may be behind the journey: it brakes, gathers way, a place was moved on), beyond them at `k` km a metre */
  function kmAt(x, k) {
    let x0 = TRAIN.st.x,
      km0 = JOURNEY.st.km;
    if (x > x0)
      for (const p of places
        .filter(q => q.of === JOURNEY.route && q.x > x0 + 50 && q.km > km0)
        .sort((a, b) => a.x - b.x)) {
        if (p.km < km0) continue;
        if (x <= p.x) return km0 + ((p.km - km0) * (x - x0)) / (p.x - x0);
        x0 = p.x;
        km0 = p.km;
      }
    return km0 + (x - x0) * k;
  }
  /* the events of a route that are given a place, and what a place is known by */
  const isPlace = ev =>
      ev.kind === 'city' || ev.kind === 'gauge' || ev.kind === 'shore' || (ev.kind === 'border' && ev.land),
    idOf = ev => (ev.kind === 'city' ? ev.city : kindOf(ev).idOf(ev));
  /* the towns there are and will be within `m` metres ahead: [{ x, half }] (js/water.js keeps clear of them) */
  function towns(m) {
    // (and the passing loops: js/loop.js)
    const out = [
        ...places.map(p => ({ x: p.x, half: p.half, id: p.id })),
        ...LOOP.list.map(l => ({ x: (l.x0 + l.x1) / 2, half: (l.x1 - l.x0) / 2, id: 'loop', loop: true })),
      ],
      r = JOURNEY.route;
    if (!r) return out;
    for (const ev of r.events) {
      const dk = ev.km - JOURNEY.st.km;
      if (!isPlace(ev) || dk < 1e-6) continue;
      const x = TRAIN.st.x + metres(dk),
        id = idOf(ev);
      if (metres(dk) > m + CITY.HALF.metropolis) break;
      if (out.some(q => q.id === id)) continue;
      if (ev.kind !== 'city') {
        out.push({ x, half: kindOf(ev).halfOf(ev), id });
        continue;
      }
      let h = CITY.HALF[sizeOf(WORLD.cities[ev.city].pop)];
      for (const q of out) if (!q.loop) h = Math.min(h, Math.abs(x - q.x) * 0.45);
      out.push({ x, half: Math.max(h, 600), id });
    }
    return out;
  }
  /* a border near enough is given its metres: `d` ahead of the train — beyond whatever is already laid there (at a
     high time scale a kilometre is a few metres of the scene: it moves on till it has its own ground; the train is
     there a little later than the journey). An open one that has no room at its own place is passed unseen.
     → its place, or null: not yet (its model is still being made) */
  /* where the nose stands at a border post, from its middle: where the locomotive is changed it stands back, the
     other may be longer */
  const noseAt = (ev, p) =>
      ev.kind === 'border' ? BORDER.NOSE - (JOURNEY.swap(ev) ? 17 : 0) : kindOf(ev).noseAt(ev, p),
    snap = (ev, x) => (ev.kind === 'border' ? x : kindOf(ev).snap(ev, x));
  /* the rivers and the hills with a tunnel that are laid: { x, L } */
  // (a border's own river lies in the border's own ground)
  const inTheWay = () => [...WATER.rivers.filter(r => !r.own), ...TUBE.hills],
    clear = q => (q.kind === 'hill' ? TUBE : WATER).drop(q);
  function planBorder(ev, d, here) {
    const id = idOf(ev),
      h = kindOf(ev).halfOf(ev);
    let x = snap(ev, TRAIN.st.x + d - (held(ev) ? noseAt(ev) : 0));
    const own = places.find(q => q.id === id && q.of === JOURNEY.route && Math.abs(q.km - ev.km) < 1e-6),
      old = own || places.find(q => q.id === id && (here || q.x + 400 > TRAIN.st.x));
    if (old) return old;
    // (the train is past it already, a little before the journey)
    if (!here && !held(ev) && ev.km < gone + 1e-6) return undefined;
    for (let again = true, n = 0; again && n < 9; n++) {
      again = false;
      for (const q of places) {
        // (never before what the route comes to first: a stop may have been moved on)
        if (!here && q.of === JOURNEY.route && q.km < ev.km - 1e-6 && x < q.x) {
          if (!must(ev)) return undefined;
          x = snap(ev, q.x + q.half + h + 45);
          again = true;
        }
        // (a town gives way as far as it can: half its length, or what a station needs)
        if (Math.abs(x - q.x) < 0.5) x += 1;
        if (!q.border && x > q.x) {
          // (not what of it stands already)
          const room = Math.max(q.halt ? 600 : 250, x - q.x - h - 50, built(q));
          if (q.half > room) shrink(q, room);
        }
        if (Math.abs(x - q.x) < q.half + h + 40 && !here) {
          if (!must(ev)) return undefined;
          x = snap(ev, q.x + q.half + h + 45);
          again = true;
        }
      }
      for (const q of inTheWay()) {
        if (Math.abs(x - q.x) >= q.L / 2 + h + 30) continue;
        if (here) clear(q);
        else {
          if (!must(ev)) return undefined;
          x = snap(ev, q.x + q.L / 2 + h + 35);
          again = true;
        }
      }
    }
    // (null: not made yet; what is done gives nothing back)
    if (!here && x - TRAIN.st.x > 900 && INFRA.staged(() => kindOf(ev).prepare(kindOf(ev).draft(ev, x))) === null)
      return null;
    return Object.assign(addBorder(ev, x), { of: JOURNEY.route, km: ev.km });
  }
  /* does the camera see something of a stretch of a town, or will it in a moment */
  const eyed = (p, k) => {
    const x = p.x + k * SEG * CHUNK - CAM.view.position.x - ORIGIN.x;
    return x > -700 - SEG * CHUNK && x < 1000;
  };
  /* how long a town has to be for what is seen of it already, m each way (and a stretch more, for its streets to end in):
     it ends as far off on both sides, and one cut short for the sake of the next lost the houses on this side, which
     the train was running past */
  const built = q =>
    Math.max(0, ...[...q.chunks.keys()].filter(k => eyed(q, k)).map(k => (Math.max(-k, k + 1) + 1) * SEG * CHUNK));
  function shrink(q, room) {
    q.half = q.o.half = room;
    JUNCTION.trim(q);
    // (what of it stands already at its new end, or beyond that, is laid again: its streets are to end there)
    for (const [k, c] of q.chunks)
      if (Math.max(-k, k + 1) * SEG * CHUNK >= room && !eyed(q, k)) {
        dropChunk(q, c);
        q.chunks.delete(k);
      }
    Object.assign(q.zone, { x0: q.x - room - 100, x1: q.x + room + 100 });
  }
  /* the cities of the route that are near enough are given their metres */
  function plan(now = false) {
    const r = JOURNEY.route,
      js = JOURNEY.st;
    if (!r) return;
    // (a trip begins: another line leaves on the way out of the town it stands in)
    if (r !== route) {
      turned(r);
      route = r;
      const p = places.find(q => q.city === r.from && Math.abs(q.x - TRAIN.st.x) < q.half);
      if (p) fork(p, r);
    }
    const kmh = JOURNEY.speed(),
      w = Math.min(TRAIN.cap(), kmh / 3.6),
      target = JOURNEY.nextStop ? idOf(JOURNEY.nextStop) : js.to,
      goal = JOURNEY.nextStop ? JOURNEY.nextStop.km : JOURNEY.end,
      // (while the journey stands somewhere the train stops there — it may not have come to it yet)
      next = ev => js.phase === 'run' && idOf(ev) === target && Math.abs(ev.km - goal) < 1e-6,
      set = (ev, id, x) => {
        if (!stop || stop.id !== id || Math.abs(stop.km - ev.km) > 1e-6) stop = { id, km: ev.km, x };
      },
      half = Math.min(TRAIN.length(), 400) / 2,
      own = (ev, q) => q.of === r && Math.abs(q.km - ev.km) < 1e-6 && q.id === idOf(ev);
    for (const ev of r.events) {
      if (!isPlace(ev)) continue;
      const dk = ev.km - js.km,
        id = idOf(ev);
      // (a shore the journey came by before it could be laid is laid ahead of the train all the same)
      const late = STRAIT.pending(ev) && dk < 1e-6 && places.some(q => q.of === r && q.km < ev.km - 1e-6);
      if (dk < -1e-6 && !late) continue;
      const chg = RAILS.change(r, ev),
        at = Math.abs(dk) < 1e-6 && js.phase !== 'run',
        here = at && !late,
        stops = ev.kind !== 'city' ? held(ev) : here || next(ev),
        // (a stop, if not the next one yet: it is given the room of one)
        // (… and where the wires end or begin)
        halt = stops || JOURNEY.halts(ev) || !!chg,
        // (a city is laid for the train to stop in from the first, whatever stop comes before it: Moscow behind Podolsk
        // was laid as a city run through, and anew before one's eyes as the train left Podolsk — the user, 2026-12-24)
        will = stops || (ev.kind === 'city' && JOURNEY.calls(ev.city));
      if (!here && !(kmh > 0)) break;
      // (what there was no room for once is not squeezed in later, behind what has been laid since)
      if (!halt && places.some(q => q.of === r && q.km > ev.km + 1e-6) && !places.some(q => q.id === id)) continue;
      // the metres to it: at the speed shown, for as long as the journey takes; a stop: less what braking saves
      let d = here ? 0 : late ? 1500 : metres(dk);
      // (never nearer than the train can brake: a gap made up may end a kilometre before a border, at full speed, and
      // it ran past the barrier — the user, 2026-12-23. The journey's clock waits for it)
      if (!here && will) d = Math.max(TRAIN.needs() + 20, d - (w * w) / (2 * TRAIN.brake()));
      if (ev.kind !== 'city') {
        // (as far ahead as any town is laid: the places are laid in the order of the route)
        // (… but what is laid already — at a higher time scale — is known, however far off it is by this one)
        if (d > CITY.HALF.metropolis + MARGIN && !places.some(q => own(ev, q))) break;
        const p = planBorder(ev, d, here);
        if (p === null) break;
        const nose = noseAt(ev, p);
        if (p && chg) wire(p, r, chg, p.x + nose);
        if (p && held(ev) && (at || next(ev))) set(ev, id, p.x + nose);
        continue;
      }
      const size = sizeOf(WORLD.cities[ev.city].pop);
      if (d > CITY.HALF[size] + MARGIN && !places.some(q => own(ev, q))) break;
      // (the nose stands half a train ahead of the station's middle)
      let x = TRAIN.st.x + d - (will ? half : 0);
      // (its place, if it has one — not the one behind the train: a city come back to at a high time scale; however
      // far on it was moved, by a sea before it. One the train has run through already, a little before the journey —
      // the time scale was turned down —, is not laid a second time)
      let p = places.find(
        q =>
          q.city === ev.city &&
          (here || q.x + 250 > TRAIN.st.x || (!will && own(ev, q))) &&
          (own(ev, q) || (q.of !== r && Math.abs(q.x - x) < q.half + 4000))
      );
      if (!p && !here && !will && ev.km < gone + 1e-6) continue;
      if (!p) {
        // (never before what the route comes to first: a border that has moved on, a town by it)
        if (!here)
          for (const q of places)
            if (q.of === r && q.km < ev.km - 1e-6) {
              const least = q.x + (q.border ? q.half : q.halt ? 600 : 250) + (halt ? 650 : 300);
              if (x < least) x = halt ? least : NaN;
            }
        if (!(x === x)) continue;
        // (what it is made of comes first, a template a step: some thirty steps, the train goes on by a coach's length
        // or two — but not where it is all but there; `now`: the first picture, all of it at once)
        if (
          d > (now ? CITY.HALF[size] : 1500) &&
          !INFRA.staged(() => prepare(draft(ev.city, x, will, CITY.HALF[size])))
        )
          break;
        /* how long it may be: its size's length — but at a high time scale the metres between two cities are few
           (the stretch between them is compressed), and a town takes at most 45 % of the way to its neighbour;
           one that is already laid gives way too. A town left with no room and no stop is run past unseen */
        // (where the train stops there is a town to stop in: 600 m each way at the least)
        const least = halt ? 600 : 250;
        let h = CITY.HALF[size];
        // (what stands of the town before it is not taken away: this one stands further on, `hurry`)
        if (!here)
          for (const q of places)
            if (!q.border && q.x < x && q.chunks.size) {
              const end = q.x + Math.max(q.halt ? 600 : 250, built(q)) + 50;
              x = Math.max(x, end + least);
              h = Math.min(h, x - end);
            }
        for (const q of places) h = Math.min(h, q.border ? Math.abs(x - q.x) - q.half - 40 : Math.abs(x - q.x) * 0.45);
        if (h < 250 && !halt) continue;
        // (a river laid before it: the town ends at its bank — or, where it has no room, there is no river)
        for (const q of inTheWay()) {
          const gap = Math.abs(x - q.x) - q.L / 2 - 130;
          if (gap < least) clear(q);
          else h = Math.min(h, gap);
        }
        h = Math.max(h, least);
        for (const q of places) {
          const room = Math.max(q.halt ? 600 : 250, Math.abs(x - q.x) - h - 50, x > q.x && !here ? built(q) : 0);
          if (!q.border && q.half > room) shrink(q, room);
        }
        p = Object.assign(add(ev.city, x, will, h), { of: r, km: ev.km, halt });
      }
      // (laid as a city run through, and now the train is to stop there — by a click on the line strip: its station is
      // laid for the train, if it is out of sight yet)
      if (will && !p.stops) {
        p.stops = p.halt = true;
        p.crowd = 1;
        relay(p);
      }
      if (chg) wire(p, r, chg, p.x + half);
      // (a trip that begins on another line than the one it came by)
      else if (ev.km === 0 && p.trip !== r) {
        p.trip = r;
        const [before, after] = [WIRES.at(p.x), RAILS.at(r, 0).wire];
        p.wire = before !== after ? { of: r, before, after, x: WIRES.edge(p.x + half, half * 2, after) } : null;
      }
      // (they ended here on the way the train was on, and do not on this one)
      else if (p.wire && p.wire.of !== r) p.wire = null;
      if (here || next(ev)) set(ev, id, p.x + half);
    }
    // under way to another city: the stop behind is no stop any more
    if (stop && js.phase === 'run' && (stop.id !== target || Math.abs(stop.km - goal) > 1e-6)) stop = null;
  }

  /* A new trip begins in the city the train stands in (it may not have come to its mark yet): what was laid beyond that
     city stands on the way of the last one — a harbour, a border, a town inside which the new one's would be built —
     and goes. What the new trip comes to first, in the same order and as far off, may stay */
  function turned(r) {
    gone = -1;
    const from = places.find(p => p.city === r.from && p.x + p.half > TRAIN.st.x),
      x0 = from ? from.x : TRAIN.st.x,
      km0 = from && from.of ? from.km : 0,
      on = places.filter(p => p !== from && p.x > x0 && p.of && p.of !== r).sort((a, b) => a.x - b.x);
    let same = !!from;
    for (const p of on) {
      const ev =
        same && !p.sea && !p.gauge && r.events.find(e => idOf(e) === p.id && Math.abs(e.km - (p.km - km0)) < 0.01);
      if (!ev) same = false;
      if (!same) drop(p);
      else {
        Object.assign(p, { of: r, km: ev.km });
        if (p.border) p.border = ev;
      }
    }
    if (from) {
      if (isStop(from)) stop.km = 0;
      Object.assign(from, { of: r, km: 0 });
    }
    STRAIT.turned(r, x0);
    if (!stopPlace()) stop = null;
  }
  /* a branch where the town stands already, out of sight: its stretches there are laid anew */
  function fork(p, r) {
    const was = p.o.cuts || [];
    JUNCTION.plan(p, r, p.units ? CAM.target.x + ORIGIN.x : undefined);
    for (const q of p.o.cuts || [])
      if (!was.includes(q))
        for (const [k, c] of p.chunks)
          if ((k + 1) * SEG * CHUNK > q.x0 - 10 && k * SEG * CHUNK < q.x1 + 10) {
            dropChunk(p, c);
            p.chunks.delete(k);
          }
  }
  /* the wires end or begin at a place (js/wires.js): settled when it is laid */
  function wire(p, r, chg, nose) {
    if (p.wire && p.wire.of === r) return;
    const [before, after] = [chg.before.wire, chg.after.wire];
    // (at a hall where the bogies are changed they begin beyond it)
    const x = p.gap && after ? p.gap[1] : WIRES.edge(nose, TRAIN.length(), after);
    p.wire = before === after ? null : { of: r, before, after, x };
  }

  /* The time scale was turned down: the places laid ahead stand as near as the higher one had them, and the train would
     run through a town the journey is an hour from, or stand in its station till the clock gets there (the user,
     2026-12-23: 240×, then 20×). The journey hurries to the next of them, as fast as the train comes to it */
  const LATE = 15; // s it may be late
  function hurry() {
    const r = JOURNEY.route,
      js = JOURNEY.st;
    let next = null;
    if (r && js.phase === 'run')
      for (const p of places) if (p.of === r && p.km > js.km + 1e-6 && (!next || p.km < next.km)) next = p;
    if (!next) return 1;
    const x = isStop(next) ? stop.x : next.x,
      need = ((next.km - js.km) / JOURNEY.speed()) * 3600,
      // (as fast as it runs there, or the ship sails)
      v = Math.max(1, Math.min(TRAIN.cap(), JOURNEY.speed() / 3.6)),
      have = Math.max(0, x - TRAIN.st.x) / v + LATE;
    return need > 1.5 * have ? need / have : 1;
  }

  /* dt seconds on: plan, build what the camera comes to (at most `budget` stretches a call), let go what is behind */
  function update(dt, cam, budget = 1) {
    plan(budget === Infinity);
    JOURNEY.haste = hurry();
    // the stop's clock runs once the train stands: at a high time scale the journey is there before the train is
    if (stop && JOURNEY.st.phase !== 'run' && JOURNEY.st.wait > 0 && TRAIN.st.x < stop.x - 1.5) JOURNEY.st.wait += dt;
    const cx = cam.position.x + ORIGIN.x;
    for (const p of [...places]) {
      p.group.position.x = p.x - ORIGIN.x;
      if (cx - p.x > p.half + BEHIND + 600) {
        if (p.of === route) gone = Math.max(gone, p.km);
        drop(p);
        continue;
      }
      if (p.border) {
        const o = isStop(p);
        kindOf(p.border).update(p, dt, { coming: o, standing: isHere(p) });
        continue;
      }
      // the station
      // (from its rows' own ends on: a great city's yard begins two kilometres before its station)
      const ends = p.lay.rows,
        off = Math.max(
          Math.min(...ends.map(q => q.x0)) - (cx - p.x) - 1300,
          cx - p.x - Math.max(...ends.map(q => q.x1)) - 1300,
          -1e6
        ),
        near = off < 0 || Math.abs(cx - p.x) < 1700;
      if (near && !p.units) buildStation(p);
      else if (!near && p.units && off > 600 && Math.abs(cx - p.x) > 2300) dropStation(p);
      work(p, dt);
      YARD.update(p, dt);
      if (p.units)
        for (const u of p.units) {
          if (u.row === 'station' || u.row === 'people') u.st.crowd = p.crowd;
          else if (u.row === 'terminal') u.st.work = p.job ? p.job.t / 8 : undefined;
          u.tick(dt, { ...u.st, t: T });
        }
      JUNCTION.update(p, dt, cx);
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
        const old = p.chunks.get(k);
        if (old && !old.stale) continue;
        // (the models of a country not seen before are made one a step: all at once they are a hitch)
        const lay = () => CITY.make(p.o, k * CHUNK, k * CHUNK + CHUNK - 1),
          c = budget === Infinity ? lay() : INFRA.staged(lay);
        if (!c) {
          budget = 0;
          break;
        }
        if (old) dropChunk(p, old);
        p.chunks.set(k, c);
        p.group.add(c.group);
        if (typeof SKY.fresh === 'function') SKY.fresh();
        budget--;
      }
      // the town far off: wider, as the frame is there
      const L = CITY.FAR.LEN,
        fl = Math.ceil(p.half / L),
        fa = Math.max(-fl, Math.floor((cx - FAR_SIDE - p.x) / L)),
        fb = Math.min(fl - 1, Math.floor((cx + FAR_SIDE - p.x) / L));
      for (const [k, c] of p.fars)
        if (k < fa || k > fb) {
          dropChunk(p, c);
          p.fars.delete(k);
        }
      for (let k = fa; k <= fb && budget > 0; k++) {
        const old = p.fars.get(k);
        if (old && !old.stale) continue;
        const lay = () => CITY.far(p.o, k),
          c = budget === Infinity ? lay() : INFRA.staged(lay);
        if (!c) {
          budget = 0;
          break;
        }
        if (old) dropChunk(p, old);
        p.fars.set(k, c);
        p.group.add(c.group);
        budget--;
      }
      // its traffic, where it can be seen
      for (const [k, c] of p.chunks) if (Math.abs((k + 0.5) * SEG * CHUNK + p.x - cx) < 900) c.tick(dt);
    }
    // (what is left of the budget)
    return budget;
  }

  /* What happens while the train stands at a place it came to: the people on the platforms thin out as they board;
     at the terminal the cargo changes by itself (`TERMINAL.turn`) — the wagons one after another, from the head, for
     most of the stop, the terminal at work the while. The list is the train's from then on (kept as the depot's is).
     A train that was standing there when the wallpaper began is left as it is. */
  function work(p, dt) {
    const here = isHere(p);
    if (isStop(p) && TRAIN.st.v > 0.5 && TRAIN.st.x < stop.x) p.came = true;
    if (here) p.crowd = Math.max(0.34, p.crowd - dt / 30);
    const j = p.job;
    if (j) {
      const gone = !here || j.gen !== TRAIN.gen();
      j.t = gone ? j.dur : j.t + dt;
      if (j.gen === TRAIN.gen())
        for (const o of j.ops) {
          const u = Math.max(0, Math.min(1, (j.t - o.t0) / j.per));
          for (const v of TRAIN.vehicles())
            if (v.item === o.i) v.load = o.to === 'none' ? 1 - u : u < 1 ? u : undefined;
        }
      if (j.t >= j.dur) p.job = null;
      return;
    }
    if (!here || !p.came || p.done || !(p.lay.term || p.lay.shunt)) return;
    if (p.lay.shunt) {
      // (first the locomotive, if it is to be another)
      if (TRAIN.shunting || TRAIN.wrong()) return;
      p.done = true;
      // (the days fly by: no time for it)
      if (CFG.timeScale <= 60)
        TRAIN.exchange(TERMINAL.swap(TRAIN.list(), seeded(p.o.seed + TRAIN.gen() * 31), CFG.train.made));
      return;
    }
    p.done = true;
    const list = TRAIN.list(),
      ops = TERMINAL.turn(list, p.lay.term.kind, seeded(p.o.seed + list.length), p.lay.term.cargo),
      wait = JOURNEY.stays() || 55,
      dur = Math.max(20, Math.min(120, wait - 12)),
      per = Math.max(5, Math.min(14, (dur - 4) / Math.max(1, ops.length / 2)));
    p.job = { t: 0, dur, per, ops, gen: 0 };
    ops.forEach((o, k) => {
      o.t0 = 3 + (k * Math.max(0, dur - 4 - per)) / Math.max(1, ops.length - 1);
      list[o.i].cargo = o.to;
      if (o.to !== 'none') list[o.i].load = 0;
    });
    if (ops.length) {
      // (a wagon to be loaded is another model: the train is made anew where it stands, those wagons empty)
      if (ops.some(o => o.to !== 'none')) TRAIN.set({ custom: list, made: !!CFG.train.made });
      else CFG.train.custom = list;
      for (const q of list) delete q.load;
      TRAIN.keep();
    }
    p.job.gen = TRAIN.gen();
  }
  /* a place laid anew where it stands, if that changes what stands there */
  /* (nothing is laid anew before one's eyes: where the camera sees what would change, it stays as it is. `soft`: the
     station the train stands at, when the depot made it another train: its town stands till each new stretch is built) */
  function relay(p, soft = false) {
    const l = layout(p);
    if (l.sig === p.lay.sig) return;
    const cx = CAM.view.position.x + ORIGIN.x,
      seen = (a, b) => b > cx - BEHIND && a < cx + AHEAD,
      rows = [...l.rows, ...p.lay.rows];
    if (
      !soft &&
      (p.units || p.chunks.size) &&
      seen(p.x + Math.min(...rows.map(r => r.x0)), p.x + Math.max(...rows.map(r => r.x1)))
    )
      return;
    p.lay = l;
    p.o = { ...p.o, clear: l.clear };
    sight(p);
    JUNCTION.trim(p);
    JUNCTION.plan(p, JOURNEY.route, p.units ? CAM.target.x + ORIGIN.x : undefined);
    dropStation(p);
    for (const [k, c] of p.chunks)
      if (seen(p.x + k * SEG * CHUNK, p.x + (k + 1) * SEG * CHUNK)) c.stale = soft;
      else {
        dropChunk(p, c);
        p.chunks.delete(k);
      }
    // (the town far off stands till its new stretch is built)
    for (const c of p.fars.values()) c.stale = true;
  }
  /* the train is another (js/train.js): the stations ahead are laid for it anew — also the one it stands at
     (`ahead`: not that one, only its locomotive was changed) */
  function refit(ahead) {
    for (const p of places) if (!p.job && !p.border && !(ahead && isStop(p))) relay(p, !ahead && isHere(p));
    if (ahead) return;
    const p = stopPlace();
    if (p && !isHere(p) && (!p.border || p.gauge || p.sea))
      stop.x = p.x + (p.gauge || p.sea ? noseAt(p.border, p) : Math.min(TRAIN.length(), 400) / 2);
  }

  /* The city from which on the way may be another at once: the first ahead beyond which nothing is laid that can be seen,
     or is being built → { city, km, stops: its station is laid for a stop }, or null: none, or none that is near — a
     strait is laid, the train is at sea, stands or is held somewhere */
  const FAR_ON = 2600, // m from the frame's middle: what is laid further off is not in it, not a landmark's depth behind
    DETOUR = 400; // km further than the next city
  /* `to`: where it is to go — not that city itself: the train is too near to stop there (`canHalt`), it runs through,
     and comes back */
  function joint(to = -1) {
    const r = JOURNEY.route,
      js = JOURNEY.st;
    if (!r || js.phase !== 'run' || TRAIN.shunting || JOURNEY.border || JOURNEY.gauge) return null;
    if (WORLD.seaAt(r, js.km) || STRAIT.list.some(L => L.of === r && (L.x1 === Infinity || L.x1 > TRAIN.st.x)))
      return null;
    const cx = CAM.view.position.x + ORIGIN.x,
      laid = places.filter(p => p.of === r && p.km > js.km + 1e-6);
    let first = null;
    for (const ev of r.events) {
      if (ev.kind !== 'city' || ev.km <= js.km + 1e-6) continue;
      first ??= ev.km;
      if (ev.km - first > DETOUR) return null;
      if (ev.city === to) continue;
      const on = laid.filter(p => p.km > ev.km + 1e-6);
      if (on.some(p => p.sea || p.units || p.chunks.size || p.x - p.half < cx + FAR_ON)) continue;
      const own = laid.find(p => p.city === ev.city && Math.abs(p.km - ev.km) < 1e-6);
      return {
        city: ev.city,
        km: ev.km,
        x: own ? own.x : TRAIN.st.x + metres(ev.km - js.km),
        stops: !!own && own.stops && JOURNEY.calls(ev.city),
      };
    }
    return null;
  }
  /* can the train still be told to stop at a city of its route, or not to (js/journey.js `halt`): it has to have the
     metres to brake in, and nothing that comes after that city may lie along the line already */
  function canHalt(ev) {
    const r = JOURNEY.route,
      p = places.find(q => q.of === r && q.city === ev.city && Math.abs(q.km - ev.km) < 1e-6);
    if (p) return p.x + Math.min(TRAIN.length(), 400) / 2 - TRAIN.st.x > TRAIN.needs() + 200;
    return !places.some(q => q.of === r && q.km > ev.km + 1e-6) && metres(ev.km - JOURNEY.st.km) > TRAIN.needs() + 600;
  }
  /* the way is another from km `k` on (js/journey.js): what is laid before it stays, what is laid beyond it goes */
  function joined(old, r, k) {
    for (const p of [...places]) {
      if (p.of !== old) continue;
      if (p.km > k + 1e-6) {
        drop(p);
        continue;
      }
      p.of = r;
      if (p.trip === old) p.trip = r;
      if (p.wire && p.wire.of === old) p.wire.of = r;
    }
    route = r;
    if (!stopPlace()) stop = null;
  }

  function init(sc) {
    scene = sc;
    // (two landmarks for the warm-up, one of open ironwork: a city's own appears long after it — js/main.js `warm`)
    if (typeof LANDMARKS !== 'undefined')
      for (const n of WARM) {
        const m = INFRA.make(n, {}).mesh;
        m.position.set(0, 0, -3000);
        m.visible = false;
        scene.add(m);
      }
    plan();
  }
  /* the hemisphere changed, a journey loaded anew: everything is let go and planned again */
  function reset() {
    for (const p of [...places]) drop(p);
    stop = null;
    STRAIT.reset();
    plan();
  }

  return {
    init,
    update,
    reset,
    refit,
    canHalt,
    joint,
    joined,
    /* the train stands at its stop; its cars are being loaded there; its nose is `d` metres further on (another
       locomotive: its cars have not moved) */
    standing: () => !!stop && TRAIN.st.v < 0.01 && Math.abs(TRAIN.st.x - stop.x) < 1.5,
    /* does the train find the place where the journey stands now laid ahead of it, or is the journey under way */
    awaits: () =>
      JOURNEY.st.phase === 'run' ||
      places.some(
        p =>
          p.of === JOURNEY.route &&
          Math.abs(p.km - JOURNEY.st.km) < 1e-6 &&
          p.x + (p.border ? noseAt(p.border, p) : Math.min(TRAIN.length(), 400) / 2) - TRAIN.st.x > TRAIN.needs() - 1
      ),
    /* what kind of terminal is at work on the train that stands here, or null */
    job: () => {
      const p = places.find(q => q.job);
      return p ? p.lay.term.kind : null;
    },
    working: () => places.some(p => p.job) || !!TRAIN.exchanging,
    moved: d => void (stop && (stop.x += d)),
    metres,
    /* the landmarks before the camera at world x, built, and not hidden by a tunnel: their names */
    sights: cx =>
      TUBE.dark > 0.5
        ? []
        : places.filter(p => p.mark && Math.abs(p.x + p.mark.mesh.position.x - cx) < 300).map(p => p.landmark),
    kmAt,
    towns,
    places,
    sizeOf,
    styleOf,
    /* its place has another point for it to stand at now (a ferry's quay: js/strait.js) */
    restop(p) {
      if (isStop(p)) stop.x = p.x + noseAt(p.border, p);
    },
    /* where the nose is to stand (world x), or null: nothing to stop at */
    stopX: () => (stop ? stop.x : null),
    markNear,
    /* the place the train is at, or is coming to a stand at, has a landmark to look at */
    sight() {
      const p = stopPlace();
      return !!(p && p.landmark);
    },
    /* the border post (or the hall where the gauge changes) the train is at, or is coming to a stand at, or null */
    border() {
      const p = stopPlace();
      return p && p.border ? p : null;
    },
    /* what the frame is to be centred on at the stop ahead (world x), or null: the train as ever — the terminal a
       goods train is loaded at */
    frameX() {
      const p = stopPlace(),
        t = p && p.lay.term;
      if (p && p.border) return p.gauge ? GAUGE.frameX(p) : p.x + 6;
      if (p && p.lay.shunt) return p.x + p.lay.shunt.x;
      return t ? p.x + (t.x0 + t.x1) / 2 : null;
    },
    stats: () => ({
      places: places.length,
      chunks: places.reduce((a, p) => a + p.chunks.size, 0),
      units: places.reduce((a, p) => a + (p.units ? p.units.length : 0), 0),
    }),
  };
})();
