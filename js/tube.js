'use strict';
/* The tunnel under a sea (the user, 2026-12-23: "a tunnel under the Channel, as the exception to the ferries"): a
   strait of the kind `tunnel` (js/strait.js lays its two shores). The scene is cut open along the line: the portal in
   a hillside, behind it the tunnel as the camera sees it (`tunnel-lining`, js/infra-tunnel.js), over it and under it
   the rock in section — chalk with its rows of flint, marl under it —, then the cliff, the sea's bed, the water and
   what sails on it.
   - The train stays where it is and the land comes up over it: the beds of the rock lean as the line goes down, the
     sea's surface comes to lie `SURFACE` over the rails.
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
    SHIP = 800; // m of water to a ship
  let scene,
    U = null,
    walls = null,
    caps = [],
    dark = 0,
    shown = false;
  const pool = [];

  /* ---------- the ground over it ---------- */
  /* how high the land stands over the tunnel, v metres from the nearer portal */
  const over = v => 10.4 + 46 * smoothstep(4, 380, v);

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
        cliff = ss(CLIFF, CLIFF + 17, v.add(w3.mul(1.6))),
        bed = float(BED).add(w1.mul(7)).add(w2.mul(0.7)).add(w3.mul(0.4)),
        top = mix(ss(4, 380, v).mul(46).add(10.4), bed, cliff).toVar(),
        wave = sin(u.mul(0.21).add(KIT.U.time.mul(0.9)))
          .mul(0.16)
          .add(sin(u.mul(0.083).sub(KIT.U.time.mul(0.6))).mul(0.2)),
        under = float(SURFACE).add(wave).sub(y).toVar(),
        sea = v.greaterThan(CLIFF - 20);
      Discard(y.greaterThan(top).and(sea.not().or(under.lessThan(0))));
      // --- the rock: its beds lean with the line's way down
      const lean = ss(0, CLIFF, v).mul(SURFACE + 9),
        s = y.sub(lean).add(w1.mul(7)).add(w2.mul(0.7)).add(w3.mul(0.35)).toVar(),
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
          .mul(chalk),
        // (each bed of a tone of its own; cracks across it, a few metres from one to the next; grain)
        tone = nod(0, 0.45).sub(0.5),
        block = u
          .add(n(0.004, 0.05, 12).mul(7))
          .add(k.mul(5.3))
          .div(nod(0, 0.8).mul(9).add(5)),
        crack = fall(0.012, 0.03, abs(fract(block).sub(0.5))).mul(ss(0.35, 0.6, nod(0.009, 0.6))),
        grain = n(0.043, 0.071, 13)
          .sub(0.5)
          .add(n(0.11, 0.17, 14).sub(0.5).mul(0.6)),
        c = mix(vec3(0.125, 0.135, 0.145), vec3(0.3, 0.285, 0.25), chalk).toVar();
      c.mulAssign(band.mul(0.34).add(rough.mul(0.22)).add(1));
      c.mulAssign(grain.mul(0.5).add(tone.mul(0.42)).add(1));
      c.mulAssign(max(ss(0.93, 0.99, joint).mul(0.4), crack.mul(0.35)).oneMinus());
      c.assign(mix(c, vec3(0.07, 0.07, 0.08), flint.mul(0.85)));
      // (the deeper the darker; what is cut lies in the frame's own light, not in the tunnel's)
      c.mulAssign(mix(0.42, 1, ss(-26, 34, y)));
      // the soil and the turf on it, or the sand of the bed
      const d = top.sub(y),
        soil = fall(1.1, 1.5, d.add(rough)),
        turf = mix(vec3(0.27, 0.36, 0.13), vec3(0.86, 0.9, 0.95), KIT.U.snow);
      c.assign(
        mix(
          c,
          mix(mix(vec3(0.3, 0.23, 0.16), turf, fall(0.35, 0.5, d)), vec3(0.55, 0.49, 0.37), cliff),
          soil.mul(ss(2, 6, y))
        )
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
    if (v <= 0) return h;
    if (z > PIT - 1) return v < CAP ? h : Math.min(h, LOW + 6);
    // (behind the walls: the hill they are cut through, gone where the sea is)
    if (z > -300) {
      const top = over(v) - 0.6 - 0.05 * Math.max(0, -z - 20);
      if (v < CLIFF - 30)
        return z > -8 ? Math.min(h, 0) : Math.max(h, top * smoothstep(-8, -14, z) * smoothstep(300, 90, -z));
    }
    return h;
  }

  /* ---------- the step ---------- */
  const PARTS = ['tunnel-portal|concrete', 'tunnel-lining|concrete'];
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
    for (let m = a; m <= b; m++) {
      if (L.spans.has(m)) continue;
      let u = pool.pop();
      if (!u) {
        u = INFRA.make('tunnel-lining', { variant: 'concrete' });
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
      const x = e ? a1 + 0.9 : a0 - 0.9;
      let u = L.ends[e];
      if (!u && Math.abs(x - cx) < 1500) {
        u = L.ends[e] = INFRA.make('tunnel-portal', { variant: 'concrete' });
        u.mesh.rotation.y = e ? Math.PI : 0;
        scene.add(u.mesh);
        SKY.fresh();
      } else if (u && Math.abs(x - cx) > 2000) {
        lose(u);
        u = L.ends[e] = null;
      }
      if (u) u.mesh.position.x = x - ORIGIN.x;
    }
    sail(L, cx);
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
  /* each step, whether there is one or not: L — the one the camera is at, or null */
  function step(L, cx, side) {
    const v = L ? Math.min(cx + side - x0(L), x1(L) - cx + side) : -1;
    shown = v > 0;
    dark = L ? smoothstep(-30, 110, Math.min(cx - x0(L), x1(L) - cx)) : 0;
    walls.visible = shown;
    caps.forEach(c => (c.visible = shown));
    if (!shown) return;
    const a = Math.max(x0(L), cx - REACH),
      b = Math.min(x1(L), cx + REACH);
    walls.position.x = a - ORIGIN.x;
    walls.scale.x = Math.max(0.1, b - a);
    caps[0].position.x = x0(L) + CAP - ORIGIN.x;
    caps[1].position.x = (x1(L) === Infinity ? cx + 5000 : x1(L) - CAP) - ORIGIN.x;
    const day = SKY.state.day;
    U.at.value = ORIGIN.x - x0(L);
    U.far.value = x1(L) === Infinity ? 1e6 : x1(L) - x0(L);
    U.day.value = lerp(0.2, 0.95, day);
    U.deep.value.setRGB(0.03, 0.14, 0.2);
  }
  /* the light of its lamps on what runs through it at world x (as GAUGE.lit) */
  const lit = x =>
    STRAIT.list.reduce(
      (s, L) => (L.kind === 'tunnel' ? Math.max(s, 1.2 * smoothstep(0, 30, Math.min(x - x0(L), x1(L) - x))) : s),
      0
    );
  return {
    PARTS,
    FRONT,
    init,
    cut,
    lay,
    shut,
    step,
    lit,
    get dark() {
      return dark;
    },
    /* is any of it in the frame */
    get shown() {
      return shown;
    },
    inside: x => STRAIT.list.some(L => L.kind === 'tunnel' && x > x0(L) - 4 && x < x1(L) + 4),
  };
})();
