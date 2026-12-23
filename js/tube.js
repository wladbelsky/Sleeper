'use strict';
/* The tunnels. Under a sea (the user, 2026-12-23: "a tunnel under the Channel, as the exception to the ferries"): a
   strait of the kind `tunnel` (js/strait.js lays its two shores). Through a hill: `hills`, planned here ahead of the
   train as js/water.js plans its streams, where the land stands high by the line. The scene is cut open along the line: the portal in
   a hillside, behind it the tunnel as the camera sees it (`tunnel-lining`, js/infra-tunnel.js), over it and under it
   the rock in section — chalk with its rows of flint, marl under it —, then the cliff, the sea's bed, the water and
   what sails on it.
   - The train stays where it is and the land comes up over it: the beds of the rock lean as the line goes down, the
     sea's surface comes to lie `SURFACE` over the rails.
   - **A hill** (`kind` hill): its height `h` reached `d` metres from either portal, its rock and turf the land's
     there, its beds tilted and folded; the portal and the lining are of the country's railway.
   - One material for all that is cut (`rock`), by the metres from the portal (`u`) and over the rails (y): what is
     neither rock nor water is not drawn, the sky is seen there. The two walls are moved on with the camera.
   - `dark` 0 … 1: how much of the frame is under ground: there is little of the sun (js/sky.js), no rain
     (js/weather.js); `lit(x)`: the tunnel's lamps on what runs through it. */
const TUBE = (() => {
  const FRONT = 6, // m from the shore to the portal's back, where the tunnel begins
    SPAN = 50, // of the lining
    SURFACE = 36, // m over the rails: the sea
    BED = 20, // … and its bed
    CLIFF = 420, // m from the portal: where the land ends
    LOW = -60, // how far down the cut goes
    PIT = 5.7, // z of the wall under the rails: the land before it is taken away
    ROOF = 3.66, // z of the wall over the tunnel …
    CROWN = 7.7, // … and where it begins
    CAP = 4, // m of land left before the cut
    REACH = 700, // m of the walls each way from the camera
    SHIP = 800, // m of water to a ship
    AHEAD = 4200, // m ahead of the train a hill is laid …
    SEEN = 1900, // … and never nearer to the camera than this
    STEP = 500, // m: a tunnel or none begins in each, where there are mountains
    APART = 900, // m from one tunnel to the next
    CLEAR = 330; // … and to a town, a river
  let scene,
    U = null,
    walls = null,
    caps = [],
    shade = null,
    dark = 0,
    deep = 0,
    shown = false;
  const pool = [],
    hills = [];

  const CHALK = {
    rock: [0.3, 0.285, 0.25],
    low: [0.125, 0.135, 0.145],
    soil: [0.3, 0.23, 0.16],
    turf: [0.27, 0.36, 0.13],
  };

  /* ---------- the ground over it ---------- */
  /* how high the land stands over the tunnel L, v metres from the nearer portal, u from the first one */
  const SEA = { h: 46, d: 380, bump: 0, tilt: 0, fold: 7 },
    shape = L => L.shape || SEA,
    over = (L, v, u) => {
      const s = shape(L);
      return (
        10.4 +
        s.h * smoothstep(4, s.d, v) +
        s.bump * smoothstep(12, 90, v) * (1.7 * Math.sin(u * 0.031 + 1.3) + 0.8 * Math.sin(u * 0.073))
      );
    };

  /* ---------- the rock in section ---------- */
  function rock() {
    const T3 = THREE.TSL,
      { uniform, Fn, vec2, vec3, float, mix, min, max, positionWorld, texture, sin, fract, floor, abs, exp, Discard } =
        T3,
      ss = T3.smoothstep,
      // (1 up to a, 0 from b on)
      fall = (a, b, x) => ss(a, b, x).oneMinus();
    U = {
      at: uniform(0), // the metres from the portal at the scene's x = 0
      far: uniform(1e6), // … and to the other portal
      day: uniform(1),
      sea: uniform(1), // 1: under a sea, 0: through a hill
      hill: uniform(new THREE.Vector3(46, 380, 0)), // its height, how far in, how uneven its back is
      beds: uniform(new THREE.Vector2(0, 7)), // how the beds lean, how they are folded
      rock: uniform(new THREE.Color()),
      low: uniform(new THREE.Color()), // … deeper down
      soil: uniform(new THREE.Color()),
      turf: uniform(new THREE.Color()),
      deep: uniform(new THREE.Color()),
    };
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide });
    m.fog = false;
    m.colorNode = Fn(() => {
      const u = positionWorld.x.add(U.at),
        y = positionWorld.y,
        z = positionWorld.z,
        // (from either end the same, but not the same rock)
        v = min(u, U.far.sub(u)).toVar(),
        n = (a, b, k) => texture(KIT.noise, vec2(u.mul(a).add(k * 0.37), y.mul(b).add(k * 0.71))).r,
        rough = n(0.0021, 0.004, 1)
          .mul(0.6)
          .add(n(0.011, 0.017, 2).mul(0.4))
          .sub(0.5)
          .toVar(),
        // (along the line alone: the shapes of the ground and of the beds)
        w1 = sin(u.mul(0.0137))
          .add(sin(u.mul(0.0291).add(1.7)).mul(0.6))
          .add(sin(u.mul(0.0047).add(0.6)))
          .mul(0.24),
        w2 = sin(u.mul(0.083))
          .add(sin(u.mul(0.131).add(2.1)).mul(0.7))
          .mul(0.3),
        w3 = n(0.019, 0, 9).sub(0.5),
        // the land's top, the cliff — steps in its face —, the bed
        cliff = ss(CLIFF, CLIFF + 17, v.add(w3.mul(1.6))).mul(U.sea),
        bed = float(BED).add(w1.mul(7)).add(w2.mul(0.7)).add(w3.mul(0.4)),
        back = sin(u.mul(0.031).add(1.3))
          .mul(1.7)
          .add(sin(u.mul(0.073)).mul(0.8))
          .mul(ss(12, 90, v))
          .mul(U.hill.z),
        top = mix(ss(4, U.hill.y, v).mul(U.hill.x).add(10.4).add(back), bed, cliff).toVar(),
        wave = sin(u.mul(0.21).add(KIT.U.time.mul(0.9)))
          .mul(0.16)
          .add(sin(u.mul(0.083).sub(KIT.U.time.mul(0.6))).mul(0.2)),
        under = float(SURFACE).add(wave).sub(y).toVar(),
        sea = v.greaterThan(CLIFF - 20).and(U.sea.greaterThan(0.5));
      Discard(y.greaterThan(top).and(sea.not().or(under.lessThan(0))));
      // --- the rock: its beds lean with the line's way down
      const lean = mix(u.mul(U.beds.x), ss(0, CLIFF, v).mul(SURFACE + 9), U.sea),
        s = y.sub(lean).add(w1.mul(U.beds.y)).add(w2.mul(0.7)).add(w3.mul(0.35)).toVar(),
        chalk = ss(-46, -36, s.add(rough.mul(8))),
        band = n(0.0011, 0.034, 5)
          .sub(0.5)
          .mul(0.7)
          .add(n(0.004, 0.013, 10).sub(0.5).mul(0.3)),
        // 0 in the middle of a bed … 1 at the joint to the next one; flints lie along some of the joints
        bedNo = s.div(4.6),
        joint = abs(fract(bedNo).sub(0.5)).mul(2),
        k = floor(bedNo.add(0.5)), // (each joint has flints of its own)
        nod = (f, o) => texture(KIT.noise, vec2(u.mul(f).add(k.mul(0.377)).add(o), k.mul(0.613).add(o))).r,
        flint = ss(0.9, 0.95, joint.add(nod(0.05, 0.3).sub(0.5).mul(0.07)))
          .mul(ss(0.6, 0.66, nod(0.013, 0).mul(0.55).add(nod(0.061, 0.17).mul(0.45))))
          .mul(chalk)
          .mul(U.sea),
        // (each bed of a tone of its own; cracks across it, a few metres from one to the next; grain)
        tone = nod(0, 0.45).sub(0.5),
        block = u
          .add(n(0.004, 0.011, 12).mul(7))
          .add(k.mul(5.3))
          .div(nod(0, 0.8).mul(9).add(5)),
        crack = fall(0.012, 0.03, abs(fract(block).sub(0.5))).mul(ss(0.35, 0.6, nod(0.009, 0.6))),
        grain = n(0.043, 0.071, 13)
          .sub(0.5)
          .add(n(0.11, 0.17, 14).sub(0.5).mul(0.6)),
        c = mix(U.low, U.rock, mix(ss(-30, 20, y), chalk, U.sea)).toVar();
      c.mulAssign(band.mul(0.34).add(rough.mul(0.22)).add(1));
      c.mulAssign(grain.mul(0.5).add(tone.mul(0.42)).add(1));
      c.mulAssign(max(ss(0.93, 0.99, joint).mul(0.4), crack.mul(0.35)).oneMinus());
      c.assign(mix(c, vec3(0.07, 0.07, 0.08), flint.mul(0.85)));
      // (the deeper the darker; what is cut lies in the frame's own light, not in the tunnel's)
      c.mulAssign(mix(0.42, 1, ss(-26, 34, y)));
      // the soil and the turf on it, or the sand of the bed
      const d = top.sub(y),
        soil = fall(1.1, 1.5, d.add(rough)),
        turf = mix(U.turf, vec3(0.86, 0.9, 0.95), KIT.U.snow);
      c.assign(
        mix(c, mix(mix(U.soil, turf, fall(0.35, 0.5, d)), vec3(0.55, 0.49, 0.37), cliff), soil.mul(ss(2, 6, y)))
      );
      // --- the floor under the ballast
      c.assign(mix(c, vec3(0.2, 0.195, 0.185), fall(PIT - 0.04, PIT - 0.02, z).mul(fall(0.1, 0.2, abs(y)))));
      // --- the water: the light falls into it from above
      const rays = n(0.011, 0.004, 7)
          .add(n(0.027, 0.009, 8))
          .mul(
            sin(KIT.U.time.mul(0.23).add(u.mul(0.03)))
              .mul(0.15)
              .add(0.85)
          ),
        w = mix(U.deep, U.deep.mul(3.1).add(vec3(0, 0.03, 0.035)), exp(under.mul(-0.16)))
          .mul(
            rays
              .mul(0.5)
              .mul(exp(under.mul(-0.09)))
              .add(0.75)
          )
          .add(
            vec3(0.5, 0.6, 0.62)
              .mul(fall(0.12, 0.34, under))
              .mul(0.7)
          );
      return mix(c.mul(U.day), w.mul(U.day), y.greaterThan(top).select(1, 0));
    })();
    return m;
  }
  /* a wall of quads: [[x0, y0, z0], [x1, y1, z1], …] four corners each */
  function sheet(quads, mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(quads.flat(2), 3));
    g.setIndex(quads.flatMap((q, i) => [0, 1, 2, 0, 2, 3].map(k => i * 4 + k)));
    const m = new THREE.Mesh(g, mat);
    m.frustumCulled = false;
    m.visible = false;
    scene.add(m);
    return m;
  }
  function init(sc) {
    scene = sc;
    const mat = rock(),
      up = (y0, y1, z) => [
        [0, y0, z],
        [1, y0, z],
        [1, y1, z],
        [0, y1, z],
      ];
    walls = sheet(
      [
        up(CROWN, 120, ROOF),
        up(LOW, 0.05, PIT),
        [
          [0, 0.05, -5],
          [1, 0.05, -5],
          [1, 0.05, PIT],
          [0, 0.05, PIT],
        ],
      ],
      mat
    );
    // (what is cut away is not seen, but it keeps the sun out: over a hill it shines)
    shade = sheet([up(0, 11, PIT + 0.1)], new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    shade.material.side = THREE.DoubleSide;
    shade.castShadow = true;
    // (where the land before the line ends: seen from inside)
    for (let e = 0; e < 2; e++)
      caps.push(
        sheet(
          [
            [
              [0, LOW, PIT],
              [0, LOW, 160],
              [0, 0, 160],
              [0, 0, PIT],
            ],
          ],
          mat
        )
      );
  }

  /* ---------- the land's cut ---------- */
  const x0 = L => L.x0 + FRONT,
    x1 = L => L.x1 - FRONT;
  /* the land's height at x, z (js/strait.js `cut`): a pit before the tunnel, a hillside behind it */
  function cut(L, x, z, h) {
    const v = Math.min(x - x0(L), x1(L) - x);
    if (z > PIT - 1) return v < CAP ? h : Math.min(h, LOW + 6);
    // (behind the walls: the hill they are cut through, gone where the sea is; beside the portal its flank comes down)
    const f = -z,
      hill = L.kind === 'hill',
      deep = hill ? 700 : 300;
    if (f > deep || v > (hill ? Infinity : CLIFF - 30)) return h;
    if (f < 8) return v > 0 ? Math.min(h, 0) : h;
    const k = v > 0 ? 1 : smoothstep(-8 - 0.7 * Math.max(0, f - 16), 0, v) * smoothstep(16, 26, f);
    if (k <= 0) return h;
    const top = over(L, Math.max(v, 0), x - x0(L)) - 0.6 + (hill ? 0.1 : -0.05) * Math.max(0, f - 20);
    return Math.max(h, top * k * smoothstep(8, 14, f) * smoothstep(deep, hill ? 180 : 90, f));
  }

  /* ---------- the step ---------- */
  const PARTS = ['tunnel-portal|concrete', 'tunnel-lining|concrete'],
    // of a country's railway: [portal, lining]
    BUILT = {
      soviet: ['stone|stone', 'concrete|concrete', 'stone|concrete'],
      european: ['stone|stone', 'brick|stone', 'hood|concrete', 'stone|stone'],
      american: ['stone|stone', 'concrete|concrete'],
      asian: ['concrete|concrete', 'hood|concrete', 'concrete|concrete'],
    };
  // (m from a portal's middle to where the lining begins)
  const THICK = { stone: 1.1, brick: 1.1, concrete: 0.9, box: 0.9, hood: 6.6 };
  function lose(u) {
    u.mesh.removeFromParent();
    forget(u.mesh);
  }
  function lay(L, cx, side) {
    const a0 = x0(L),
      a1 = x1(L),
      a = Math.max(0, Math.floor((cx - side - a0) / SPAN)),
      b = Math.min(a1 === Infinity ? Infinity : Math.round((a1 - a0) / SPAN) - 1, Math.floor((cx + side - a0) / SPAN));
    for (const [m, u] of L.spans)
      if (m < a || m > b) {
        L.spans.delete(m);
        u.mesh.visible = false;
        pool.push(u);
      }
    const [portal, lining] = L.built || ['concrete', 'concrete'];
    for (let m = a; m <= b; m++) {
      if (L.spans.has(m)) continue;
      const i = pool.findIndex(q => q.variant === lining);
      let u = i < 0 ? null : pool.splice(i, 1)[0];
      if (!u) {
        u = INFRA.make('tunnel-lining', { variant: lining });
        scene.add(u.mesh);
      }
      u.mesh.visible = true;
      u.x = a0 + (m + 0.5) * SPAN;
      L.spans.set(m, u);
      SKY.fresh();
    }
    for (const u of L.spans.values()) u.mesh.position.x = u.x - ORIGIN.x;
    // the portals
    for (const e of [0, 1]) {
      let u = L.ends[e];
      const w = THICK[portal],
        x = e ? a1 + w : a0 - w;
      if (!u && Math.abs(x - cx) < 1500) {
        u = L.ends[e] = INFRA.make('tunnel-portal', { variant: portal });
        u.mesh.rotation.y = e ? Math.PI : 0;
        scene.add(u.mesh);
        SKY.fresh();
      } else if (u && Math.abs(x - cx) > 2000) {
        lose(u);
        u = L.ends[e] = null;
      }
      if (u) u.mesh.position.x = x - ORIGIN.x;
    }
    if (L.kind === 'tunnel') sail(L, cx);
  }
  /* what sails over it: one in every `SHIP` metres, by chance */
  const FLEET = [
    // name, variant, m/s, z: as near behind the wall as it has room, so that its hull is seen
    ['boat-ship', '', 3.2, -7],
    ['boat-fishing', '', 1.6, -0.5],
    ['boat-small', 'sail', 1.1, 1.4],
  ];
  function sail(L, cx) {
    const ships = (L.ships ||= new Map());
    for (const [k, s] of ships) {
      s.x += s.v * (T - s.t);
      s.t = T;
      s.u.mesh.position.set(s.x - ORIGIN.x, SURFACE + 0.12 * Math.sin(T * 0.8 + k), s.z);
      s.u.mesh.rotation.x = 0.015 * Math.sin(T * 0.7 + k);
      const v = Math.min(s.x - x0(L), x1(L) - s.x);
      if (Math.abs(s.x - cx) > 900 || v < CLIFF + 90) {
        lose(s.u);
        ships.delete(k);
      }
    }
    const k = Math.floor((cx + 420 - x0(L)) / SHIP);
    if (L.ship === k) return;
    L.ship = k;
    const rnd = seeded(Math.imul(k + 7, 7919) + Math.round(L.seed * 10)),
      x = x0(L) + k * SHIP + 380 + 40 * rnd(),
      [name, variant, v, z] = FLEET[Math.floor(rnd() * FLEET.length)];
    if (rnd() > 0.75 || Math.min(x - x0(L), x1(L) - x) < CLIFF + 150 || ships.has(k)) return;
    const lv = Object.keys(INFRA.DEFS[name].liveries || {}),
      dir = rnd() < 0.5 ? 1 : -1,
      u = INFRA.make(name, { variant, livery: lv[Math.floor(rnd() * lv.length)], seed: rnd() });
    u.mesh.castShadow = false;
    u.mesh.rotation.y = dir > 0 ? 0 : Math.PI;
    scene.add(u.mesh);
    ships.set(k, { u, x, z, v: v * dir, t: T });
  }
  function shut(L) {
    for (const u of L.spans.values()) ((u.mesh.visible = false), pool.push(u));
    for (const u of L.ends) if (u) lose(u);
    for (const s of (L.ships || new Map()).values()) lose(s.u);
    L.spans.clear();
    L.ends = [];
    L.ships = null;
  }

  /* ---------- through the hills ---------- */
  const hash = (a, b) => {
    let h = (Math.imul(a ^ 0x5bd1e995, 0x9e3779b1) ^ Math.imul(b + 0x2f1d, 0x85ebca6b)) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
    return (h ^ (h >>> 12)) >>> 0;
  };
  /* how many of the stretches of STEP metres have one, by how high the land stands by the line */
  const often = P => 0.13 * smoothstep(260, 900, P.near);
  let nextK = null,
    looked = -1;
  function plan(cx) {
    const js = JOURNEY.st;
    if (!JOURNEY.route || (looked >= 0 && T >= looked && T - looked < 0.5)) return;
    looked = T;
    const min = Math.max(cx, TRAIN.st.x) + SEEN,
      last = Math.floor((TRAIN.st.x + AHEAD) / STEP);
    if (nextK === null) nextK = Math.ceil(min / STEP);
    let towns = null;
    for (; nextK < last; nextK++) {
      const rnd = seeded(hash(nextK, (js.from * 31 + js.to * 7 + CFG.seed) | 0)),
        x = nextK * STEP + 20 * Math.floor(rnd() * 12),
        P = CLIME.at(x);
      if (rnd() > often(P) || x < min) continue;
      // (most of them short, a long one now and then; as long as there is room for)
      const q = rnd(),
        want = q < 0.55 ? 2 + Math.floor(rnd() * 3) : q < 0.88 ? 5 + Math.floor(rnd() * 5) : 11 + Math.floor(rnd() * 9);
      towns ||= LINE.towns(AHEAD + 4500);
      for (let n = want; n >= 2; n = n > 5 ? n - 3 : n - 1)
        if (room(x, x + n * 100, towns)) {
          dig(x, n * 100, P, rnd);
          break;
        }
    }
  }
  /* is there nothing between a and b that a hill must not lie on */
  function room(a, b, towns) {
    const hits = (p, q, m) => p < b + m && q > a - m;
    return !(
      towns.some(t => hits(t.x - t.half, t.x + t.half, CLEAR)) ||
      WATER.rivers.some(r => hits(r.x0, r.x1, CLEAR)) ||
      LOOP.list.some(l => hits(l.x0, l.x1, 150)) ||
      hills.some(h => hits(h.x0, h.x1, APART)) ||
      STRAIT.list.some(s => hits(s.x0, s.x1, 1500))
    );
  }
  function dig(a, len, P, rnd) {
    const c = BORDER.countryAt(a),
      kinds = BUILT[RAILS.themeOf(c)] || BUILT.european,
      d = Math.min(120 + 260 * rnd(), len / 2),
      dry = P.S.dry,
      L = {
        kind: 'hill',
        x0: a - FRONT,
        x1: a + len + FRONT,
        x: a + len / 2,
        L: len + 2 * FRONT,
        built: kinds[Math.floor(rnd() * kinds.length)].split('|'),
        shape: {
          // (its back stays in the frame, with what grows on it and the mountains beyond)
          h: Math.min(0.42 * d, 11 + 11 * rnd()),
          d,
          bump: 0.4 + 0.8 * rnd(),
          tilt: (rnd() < 0.5 ? -1 : 1) * (0.05 + 0.3 * rnd()),
          fold: 8 + 26 * rnd(),
        },
        look: {
          rock: P.rock.map(v => v * 1.05),
          low: P.rock.map(v => v * 0.5),
          soil: P.soil.map(v => v * 0.6),
          turf: P.grass.map((v, i) => lerp(v, P.dry[i], dry)),
        },
        spans: new Map(),
        ends: [],
        ready: false,
      };
    hills.push(L);
    LAND.relay(L.x0 - 500, L.x1 + 500);
    COUNTRY.relay(L.x0 - 10, L.x1 + 10);
    return L;
  }
  function drop(L) {
    shut(L);
    hills.splice(hills.indexOf(L), 1);
    LAND.relay(L.x0 - 500, L.x1 + 500);
  }
  function reset() {
    for (const L of [...hills]) (shut(L), hills.splice(hills.indexOf(L), 1));
    nextK = null;
    looked = -1;
  }
  function through(cx, side) {
    plan(cx);
    for (const L of [...hills]) {
      if (cx > L.x1 + 1300) {
        shut(L);
        hills.splice(hills.indexOf(L), 1);
        continue;
      }
      if (L.x0 - cx > 1700) continue;
      // (its two models first, one a step)
      if (!L.ready)
        L.ready =
          INFRA.staged(() => {
            INFRA.template('tunnel-portal', L.built[0]);
            INFRA.template('tunnel-lining', L.built[1]);
          }) !== null;
      if (L.ready) lay(L, cx, side);
    }
  }
  /* each step, whether there is one or not: sea — the one under a sea the camera is at, or null */
  function step(sea, cx, side) {
    through(cx, side);
    const near = q => Math.max(q.x0 - cx, cx - q.x1),
      L = hills.reduce((p, q) => (!p || near(q) < near(p) ? q : p), sea);
    const v = L ? Math.min(cx + side - x0(L), x1(L) - cx + side) : -1;
    shown = v > 0;
    dark = L ? smoothstep(-30, 110, Math.min(cx - x0(L), x1(L) - cx)) : 0;
    deep = L && L.kind === 'tunnel' ? dark : 0;
    if (walls.visible !== shown) SKY.fresh();
    walls.visible = shade.visible = shown;
    caps.forEach(c => (c.visible = shown));
    KIT.U.dry.value.set(shown ? x0(L) - ORIGIN.x : 1e9, shown ? Math.min(x1(L) - ORIGIN.x, 1e6) : 1e9);
    if (!shown) return;
    const a = Math.max(x0(L), cx - REACH),
      b = Math.min(x1(L), cx + REACH);
    walls.position.x = a - ORIGIN.x;
    walls.scale.x = Math.max(0.1, b - a);
    shade.position.x = walls.position.x;
    shade.scale.x = walls.scale.x;
    caps[0].position.x = x0(L) + CAP - ORIGIN.x;
    caps[1].position.x = (x1(L) === Infinity ? cx + 5000 : x1(L) - CAP) - ORIGIN.x;
    const day = SKY.state.day;
    U.at.value = ORIGIN.x - x0(L);
    U.far.value = x1(L) === Infinity ? 1e6 : x1(L) - x0(L);
    U.day.value = lerp(0.2, 0.95, day);
    U.deep.value.setRGB(0.03, 0.14, 0.2);
    const s = shape(L);
    U.sea.value = L.kind === 'tunnel' ? 1 : 0;
    U.hill.value.set(s.h, s.d, s.bump);
    U.beds.value.set(s.tilt, s.fold);
    for (const k of ['rock', 'low', 'soil', 'turf']) U[k].value.setRGB(...(L.look || CHALK)[k]);
  }
  const all = () => [...STRAIT.list.filter(L => L.kind === 'tunnel'), ...hills],
    /* the tunnel at world x, or null */
    at = x => all().find(L => x > x0(L) - 4 && x < x1(L) + 4) || null;
  /* the light of its lamps on what runs through it at world x (as GAUGE.lit) */
  const lit = x => {
    const L = at(x);
    return L ? 1.2 * smoothstep(0, 30, Math.min(x - x0(L), x1(L) - x)) : 0;
  };
  return {
    PARTS,
    FRONT,
    hills,
    init,
    cut,
    lay,
    shut,
    drop,
    reset,
    step,
    lit,
    often,
    get dark() {
      return dark;
    },
    /* … under a sea: there is no land over it that the sun shines on */
    get deep() {
      return deep;
    },
    /* is any of it in the frame */
    get shown() {
      return shown;
    },
    at,
    inside: x => !!at(x),
    /* a hill between xa and xb, or null */
    hill: (xa, xb) => hills.find(L => xa < L.x1 && xb > L.x0) || null,
    /* what the train is doing, in words, or '' */
    text() {
      const L = at(TRAIN.st.x);
      return !L ? '' : L.kind === 'hill' ? 'In a tunnel' : 'In the tunnel under the sea';
    },
  };
})();
