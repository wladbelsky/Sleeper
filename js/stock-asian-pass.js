'use strict';
/* Passenger trains of the East Asian theme (see js/stock-asian.js for the theme): the high-speed set (an end car with
   its long nose, a car, a car with the pantograph — a train is end car, cars, end car turned round), the narrow-gauge
   commuter set (end car, car), and the narrow gauge's night train: sleeper, seating car, dining car, van. */
(() => {
  const GASKET = 0x1c1d1f;
  const row = (n, pitch, w, { x = 0, ...o } = {}) =>
    Array.from({ length: n }, (_, k) => ({ x: x + (k - (n - 1) / 2) * pitch, w, ...o }));
  const panes = (K, list, y0, y1, r = 0.09) => {
    for (const w of list)
      K.pane(w.x - w.w / 2, w.y0 ?? y0, w.x + w.w / 2, w.y1 ?? y1, {
        mode: w.mode,
        r,
        frame: GASKET,
        fw: 0.028,
        off: 0.013,
      });
  };
  /* a plug door on a side wall: the doorway, then the leaf on a bone that steps out and slides by dx */
  function door(K, s, x0, x1, y0, y1, dx, list, wy) {
    const b = K.bone('door', [0, 0, 0]);
    list.push({ b, dx, dz: s * 0.06 });
    K.glass(GLASS.doorway, y0).rect(x0, y0, x1, y1, 0.008);
    K.rig(b, () => {
      K.ink('body*0.97').rect(x0, y0, x1, y1, 0.02);
      K.pane(x0 + 0.16, wy ?? y1 - 0.95, x1 - 0.16, y1 - 0.2, {
        mode: GLASS.vestibule,
        r: 0.07,
        frame: GASKET,
        fw: 0.025,
        off: 0.022,
      });
      K.ink(GASKET)
        .rect(x0 - 0.02, y0, x0, y1, 0.022)
        .rect(x1, y0, x1 + 0.02, y1, 0.022);
    });
  }
  const slide = doors => (b, st) => {
    for (const d of doors) {
      b[d.b].z = d.dz * Math.min(1, st.doors * 4);
      b[d.b].x = d.dx * Math.max(0, (st.doors - 0.2) / 0.8);
    }
  };

  /* ================= the high-speed set ================= */
  const HS = {
    G: ASIA.G,
    hw: 1.66,
    GAP: 0.22,
    Y: { f: 1.0, sole: 1.3, b0: 1.72, b1: 1.86, w1: 2.72, cant: 3.02, top: 3.68 },
    LIVERIES: {
      white: { body: 0xe9ebea, band: 0x1f4fa0, roof: 0xc9cccd, frame: 0x8f9396, trim: 0xd0d2d2, panto: 0x8a8e91 },
      red: { body: 0xe9ebea, band: 0xc0282a, roof: 0xc9cccd, frame: 0x8f9396, trim: 0xd0d2d2, panto: 0x8a8e91 },
      green: { body: 0xe9ebea, band: 0x2f8a5a, roof: 0xc9cccd, frame: 0x8f9396, trim: 0xd0d2d2, panto: 0x8a8e91 },
      silver: { body: 0xb4b9bd, band: 0xd98a1c, roof: 0x9a9ea1, frame: 0x6c7073, trim: 0xd0d2d2, panto: 0x8a8e91 },
      yellow: { body: 0xe8c21c, band: 0x1f4fa0, roof: 0xd9d6cc, frame: 0x8f9396, trim: 0xd0d2d2, panto: 0x8a8e91 },
    },
  };
  const hsRing = K =>
    K.section({
      hw: HS.hw,
      y0: HS.Y.f,
      y1: HS.Y.cant,
      y2: HS.Y.top,
      ys: [HS.Y.sole, HS.Y.b0, HS.Y.b1, HS.Y.w1],
      n: 5,
      pow: 2.3,
      tumble: 0.09,
      tumbleY: HS.Y.sole,
    });
  const hsInk = K => z => {
    if (z === 'roof') K.ink('roof');
    else if (z === 'floor' || z === 0) K.ink('frame');
    else if (z === 2) K.ink('band');
    else K.ink('body');
  };
  /* the bellows between two cars, round the whole of an end */
  const bellows = (K, s, X, hw = 1.36, y0 = 1.08, y1 = 3.46) => {
    K.ribs(0x1a1b1d, 0.07, RIB.x, 1).slab(
      s > 0 ? X : -X - HS.GAP + 0.03,
      s > 0 ? X + HS.GAP - 0.03 : -X,
      y0,
      y1,
      -hw,
      hw
    );
    PARTS.couplerKnuckle(K, s, X + HS.GAP, 0.86, 0);
  };
  /* under a car between its bogies: the equipment behind one long fairing */
  const fairing = (K, x0, x1) => K.ink('frame').slab(x0, x1, 0.36, HS.Y.f, -1.5, 1.5);
  const hsWindows = (K, n, x) => panes(K, row(n, 1.12, 0.78, { x }), 2.02, 2.62, 0.1);
  /* a low housing on the roof */
  const hump = (K, x0, x1) =>
    K.ink('roof*0.94').slab(x0, x1, HS.Y.top - 0.12, HS.Y.top + 0.1, -0.74, 0.74, { t: [0.3, 0.16] });

  function hsCar(K, panto) {
    const X = 12.35,
      ring = hsRing(K),
      ink = hsInk(K),
      doors = [];
    PARTS.hood(K, ring, -X, X, (z, end) => (end && z !== 'roof' ? K.ink('body*0.9') : ink(z)));
    for (const s of [-1, 1]) {
      K.side(s, HS.hw, () => {
        hsWindows(K, 17, 0);
        for (const e of [-1, 1])
          door(K, s, e > 0 ? 10.5 : -11.4, e > 0 ? 11.4 : -10.5, HS.Y.sole + 0.04, 3.0, e > 0 ? -0.94 : 0.94, doors);
        K.ink('band').greek(-9.9, 2.86, 0.5, 0.1, 1, 0.012);
      });
      bellows(K, s, X);
    }
    fairing(K, -6.9, 6.9);
    K.sym(() => K.ink('frame').slab(-12.3, -10.7, 0.5, HS.Y.f, 0.5, 1.5).slab(10.7, 12.3, 0.5, HS.Y.f, 0.5, 1.5));
    hump(K, -8.5, -4.5);
    let p = null;
    if (panto) {
      // the pantograph between two screens, its cable along the roof on insulators
      p = PARTS.pantoArm(K, 4.2, HS.Y.top - 0.04, 1);
      K.ink('roof*0.92');
      K.sym(() => K.slab(2.4, 6.0, HS.Y.top - 0.4, HS.Y.top + 0.42, 1.06, 1.14, { t: [0.5, 0] }));
      K.ribs(0xb9b4a6, 0.06, RIB.y, 1);
      for (const x of [6.8, 9.2, 11.6]) K.cyl([x, HS.Y.top - 0.03, 0], [x, HS.Y.top + 0.22, 0], 0.07, 0.05, 7, true);
      K.ink(0x9a6a48, KIND.metal).tube(
        [
          [4.6, HS.Y.top + 0.26, 0],
          [6.8, HS.Y.top + 0.24, 0],
          [11.6, HS.Y.top + 0.24, 0],
          [12.3, HS.Y.top + 0.1, 0],
        ],
        0.03,
        4
      );
    } else hump(K, 4.5, 8.5);
    PARTS.bogieCoach(K, -8.75, HS.G, { r: 0.43 });
    PARTS.bogieCoach(K, 8.75, HS.G, { r: 0.43 });
    const CP = X + HS.GAP,
      move = slide(doors);
    return {
      couplers: [-CP, CP],
      bogies: [-8.75, 8.75],
      pose(b, st) {
        move(b, st);
        if (p) p.set(b, st.pantograph);
      },
    };
  }
  STOCK.def('asia-hs-car', {
    theme: 'asian',
    kind: 'pass',
    title: 'High-speed car',
    gauge: HS.G,
    liveries: HS.LIVERIES,
    build: K => hsCar(K, false),
  });
  STOCK.def('asia-hs-panto', {
    theme: 'asian',
    kind: 'pass',
    title: 'High-speed car with pantograph',
    gauge: HS.G,
    liveries: HS.LIVERIES,
    build: K => hsCar(K, true),
  });

  /* ---------- the end car: the body drawn out into a nose seven and a half metres long ---------- */
  STOCK.def('asia-hs-end', {
    theme: 'asian',
    kind: 'loco',
    power: 'electric',
    set: true, // (it drives itself: nothing is uncoupled from it)
    title: 'High-speed end car',
    gauge: HS.G,
    liveries: HS.LIVERIES,
    build(K) {
      const XR = 12.6,
        X0 = 5.1,
        LN = 7.6,
        Y = HS.Y,
        ring = hsRing(K),
        NS = ring.sides,
        NR = ring.length - 1 - 2 * NS,
        ink = hsInk(K),
        doors = [],
        /* the nose, ring by ring (u: 0 where it leaves the body … 1 its tip): its top comes down in one long curve
           and its width holds and then closes round; everything from the sole up follows `base`, a line that sinks
           gently to the tip, so the band runs out along the nose without a kink; only the skirt's lower edge steps —
           level over the bogie, which stands well forward, then down to an apron ahead of it */
        top = u => 1.3 + (Y.top - 1.3) * Math.pow(Math.cos((u * Math.PI) / 2), 1.3),
        base = u => Y.f - 0.42 * smoothstep(0.1, 0.95, u),
        up = (u, y) => base(u) + ((y - Y.f) / (Y.top - Y.f)) * (top(u) - base(u)),
        low = u => lerp(Math.min(Y.f, up(u, Y.sole) - 0.06), 0.5 + 0.06 * u * u * u, smoothstep(0.64, 0.72, u)),
        wide = u => Math.pow(Math.cos((u * Math.PI) / 2), 0.5),
        at = u => ring.map(([y, z]) => [X0 + LN * u, y <= Y.f ? low(u) : up(u, y), z * wide(u)]),
        US = [0, 0.1, 0.22, 0.34, 0.46, 0.56, 0.64, 0.72, 0.83, 0.875, 0.905, 0.95, 0.985],
        st = [{ pts: ring.map(([y, z]) => [-XR, y, z]) }, ...US.map(u => ({ pts: at(u) }))];
      K.loft(st, {
        crease: 36,
        cell(i, j) {
          const z = ring.zone(j),
            e = z === 'roof' ? Math.min(j - NS, NR - 1 - (j - NS)) : -1;
          // (i: 0 the body; then the nose's strips — the windscreen is the top of the third and fourth, a window the
          // side of the second, the lamps the side by the tip: white, and red ahead of it)
          if ((i === 3 || i === 4) && e >= 1) K.glass(GLASS.cab, Y.cant);
          else if (i === 2 && z === 3) K.glass(GLASS.cab, Y.b1);
          else if (i === 9 && z === 3) K.lampInk(0xfff1cf, LAMP.fw, 1.3);
          else if (i === 10 && z === 3) K.lampInk(0xff2a1a, LAMP.fr, 1);
          else ink(z);
        },
      });
      K.capSym(st[st.length - 1].pts, [1, 0, 0], [0, 1], { cell: k => (K.ink(k === 0 ? 'frame' : 'body'), true) });
      K.capSym(st[0].pts, [-1, 0, 0], [0, 1], { cell: k => (K.ink(k < NS ? 'body*0.9' : 'roof'), true) });
      // the windscreen's centre post
      K.ink('body').tube(
        [
          [X0 + LN * 0.22, top(0.22) + 0.005, 0],
          [X0 + LN * 0.34, top(0.34) + 0.005, 0],
          [X0 + LN * 0.46, top(0.46) + 0.005, 0],
        ],
        0.035,
        4
      );
      for (const s of [-1, 1])
        K.side(s, HS.hw, () => {
          hsWindows(K, 12, -3.9);
          door(K, s, -11.6, -10.7, Y.sole + 0.04, 3.0, 0.94, doors);
          door(K, s, 3.5, 4.4, Y.sole + 0.04, 3.0, -0.94, doors);
          K.ink('band').greek(-9.9, 2.86, 0.5, 0.1, 1, 0.012);
        });
      bellows(K, -1, XR);
      fairing(K, -7.0, 6.3);
      K.sym(() => K.ink('frame').slab(-12.5, -10.8, 0.5, Y.f, 0.5, 1.5));
      hump(K, -8.5, -4.5);
      hump(K, -1.5, 2.5);
      PARTS.bogieCoach(K, -8.9, HS.G, { r: 0.43 });
      PARTS.bogieCoach(K, 8.2, HS.G, { r: 0.43 });
      const CP = XR + HS.GAP;
      return { couplers: [-CP, CP], bogies: [-8.9, 8.2], pose: slide(doors) };
    },
  });

  /* ================= the commuter set (narrow gauge) ================= */
  const CM = {
    G: ASIA.GN,
    hw: 1.46,
    X: 9.75,
    GAP: 0.25,
    Y: { f: 1.05, sole: 1.2, s1: 2.04, b1: 2.2, w1: 3.06, cant: 3.3, top: 3.62 },
    LIVERIES: {
      green: {
        body: 0xb8bcbe,
        band: 0x7fbf3f,
        roof: 0x9a9ea1,
        frame: 0x55595c,
        mask: 0x17191b,
        trim: 0xd0d2d2,
        panto: 0x8a8e91,
      },
      orange: {
        body: 0xb8bcbe,
        band: 0xe2701c,
        roof: 0x9a9ea1,
        frame: 0x55595c,
        mask: 0x17191b,
        trim: 0xd0d2d2,
        panto: 0x8a8e91,
      },
      blue: {
        body: 0xb8bcbe,
        band: 0x2a7fc0,
        roof: 0x9a9ea1,
        frame: 0x55595c,
        mask: 0x17191b,
        trim: 0xd0d2d2,
        panto: 0x8a8e91,
      },
      yellow: {
        body: 0xb8bcbe,
        band: 0xe6c21c,
        roof: 0x9a9ea1,
        frame: 0x55595c,
        mask: 0x17191b,
        trim: 0xd0d2d2,
        panto: 0x8a8e91,
      },
      red: {
        body: 0xb8bcbe,
        band: 0xc0282a,
        roof: 0x9a9ea1,
        frame: 0x55595c,
        mask: 0x17191b,
        trim: 0xd0d2d2,
        panto: 0x8a8e91,
      },
    },
  };
  /* a doorway round x on a side wall, its two leaves on their bones */
  function doorway(K, x, back, fore) {
    const { Y } = CM;
    K.glass(GLASS.doorway, Y.sole).rect(x - 0.65, Y.sole + 0.02, x + 0.65, 3.04, 0.008);
    for (const [b, a, c] of [
      [back, x - 0.65, x],
      [fore, x, x + 0.65],
    ])
      K.rig(b, () => {
        K.ink('body*0.97').rect(a, Y.sole + 0.02, c, 3.04, 0.02);
        K.ink('band').rect(a, Y.s1, c, Y.b1, 0.022);
        K.pane(a + 0.12, 2.34, c - 0.12, 2.94, {
          mode: GLASS.vestibule,
          r: 0.05,
          frame: GASKET,
          fw: 0.022,
          off: 0.022,
        });
      });
  }
  function commuter(K, cab) {
    const { X, hw, Y } = CM,
      ring = K.section({ hw, y0: Y.f, y1: Y.cant, y2: Y.top, ys: [Y.sole, Y.s1, Y.b1, Y.w1], n: 4, pow: 3 }),
      ink = (z, where) => {
        if (z === 'roof') K.ribs('roof', 0.2, RIB.z, 0.4);
        else if (z === 'floor' || z === 0) K.ink('frame');
        else if (z === 2) K.ink('band');
        else if (where === 'nose' && z >= 3) K.ink('mask');
        else if (z === 1 && where !== 'end') K.ribs('body', 0.14, RIB.y, 0.45);
        else K.ink(where === 'end' ? 'body*0.92' : 'body');
      },
      NOSE = {
        ring,
        hw,
        XF: X - 0.4,
        XR: X,
        R: 0.35,
        nk: 4,
        wy: Y.b1,
        rake: 5,
        bulge: 0.08,
        chin: 0.06,
        chinY: Y.sole,
      },
      leaves = [],
      DX = cab ? [-7.2, -2.4, 2.4, 6.5] : [-7.2, -2.4, 2.4, 7.2];
    if (cab) {
      const XN = PARTS.body(K, { ...NOSE, screen: 3, wrap: 9, cols: [0, 0.05, 0.95, 1], paint: ink }),
        lean = PARTS.lean(NOSE);
      K.end(1, XN, () => {
        ASIA.lamps(K, LAMP.fw, LAMP.fr, 1.72, 0.78);
        K.ink('band').greek(-0.3, 1.62, 0.6, 0.2, 1, 0.014);
      });
      // where the train is going, lit, over the windscreen
      K.at(K.frame(XN + 0.012 - lean(3.18), 0, 0, Math.PI / 2), () => {
        K.lampInk(0xf0e6c8, LAMP.night, 0.45).rect(-0.55, 3.1, 0.55, 3.26, 0);
        K.ink(0x1a1a1a).greek(-0.45, 3.13, 0.9, 0.1, 1, 0.008);
      });
    } else PARTS.hood(K, ring, -X, X, (z, end) => ink(z, end ? 'end' : 'side'));
    for (const s of [-1, 1])
      K.side(s, hw, () => {
        // two bones a side: the leaves that slide toward the rear, and those that slide toward the front
        const back = K.bone('doors back', [0, 0, 0]),
          fore = K.bone('doors fore', [0, 0, 0]);
        leaves.push({ b: back, dx: -0.62, dz: s * 0.02 }, { b: fore, dx: 0.62, dz: s * 0.02 });
        for (const x of DX) doorway(K, x, back, fore);
        // a wide window between every two doors, a small one at each end (not by a cab)
        for (let k = 0; k < DX.length - 1; k++) {
          const m = (DX[k] + DX[k + 1]) / 2,
            w = (DX[k + 1] - DX[k]) / 2 - 0.95;
          panes(
            K,
            [
              { x: m - w / 2 - 0.03, w },
              { x: m + w / 2 + 0.03, w },
            ],
            2.3,
            3.0,
            0.06
          );
        }
        panes(
          K,
          cab
            ? [
                { x: -8.85, w: 0.9 },
                { x: 8.0, w: 0.9, mode: GLASS.cab },
              ]
            : [
                { x: -8.85, w: 0.9 },
                { x: 8.85, w: 0.9 },
              ],
          2.3,
          3.0,
          0.06
        );
      });
    for (const s of cab ? [-1] : [-1, 1]) {
      K.end(s, X, () => ASIA.gangway(K, s > 0 ? LAMP.fr : LAMP.rr, 1.24, 3.06, 1.05));
      K.ribs(0x1a1b1d, 0.07, RIB.x, 1).slab(s > 0 ? X : -X - 0.2, s > 0 ? X + 0.2 : -X, 1.14, 3.24, -0.62, 0.62);
    }
    for (const s of [-1, 1]) PARTS.couplerKnuckle(K, s, X + CM.GAP, 0.86, 0);
    if (cab) K.ink('frame').slab(X - 0.12, X + 0.02, 0.5, Y.f, -1.3, 1.3);
    /* the roof: the cooler in the middle, a line of vents; under the floor: boxes of equipment */
    K.ribs('roof*0.86', 0.1, RIB.x, 1).slab(-2.1, 2.1, Y.top - 0.1, Y.top + 0.3, -0.92, 0.92, { t: [0.12, 0.2] });
    K.ink('roof*0.82');
    for (const x of [-6.6, -4.4, 4.4, 6.6]) K.slab(x - 0.4, x + 0.4, Y.top - 0.04, Y.top + 0.07, -0.3, 0.3);
    let p = null;
    if (!cab) {
      p = PARTS.pantoArm(K, 7.6, Y.top - 0.03, 1);
      K.ribs(0xb9b4a6, 0.06, RIB.y, 1);
      for (const x of [5.6, 9.0]) K.cyl([x, Y.top - 0.03, 0.5], [x, Y.top + 0.2, 0.5], 0.06, 0.045, 7, true);
    }
    K.ink('frame');
    K.sym(() =>
      K.slab(-4.6, -1.3, 0.42, Y.f, 0.6, 1.3).slab(-0.7, 1.6, 0.5, Y.f, 0.6, 1.3).slab(2.3, 4.5, 0.42, Y.f, 0.6, 1.3)
    );
    PARTS.bogieCoach(K, -6.9, CM.G, { wb: 2.1, r: 0.43 });
    PARTS.bogieCoach(K, 6.9, CM.G, { wb: 2.1, r: 0.43 });
    const CP = X + CM.GAP,
      move = slide(leaves);
    return {
      couplers: [-CP, CP],
      bogies: [-6.9, 6.9],
      pose(b, st) {
        move(b, st);
        if (p) p.set(b, st.pantograph);
      },
    };
  }
  /* ---------- the railcar of the lines without wires: a cab at each end with a door through it, so that it runs
     alone, in pairs, or ahead of the commuter cars, whose body it has; its engine hangs under the floor ---------- */
  const RC = {
    ...CM.LIVERIES,
    cream: { body: 0xe6dab4, band: 0xb23327, roof: 0x85898b, frame: 0x45484a, mask: 0xb23327, trim: 0xd0d2d2 },
    vermilion: { body: 0xcf4f2b, band: 0xcf4f2b, roof: 0x85898b, frame: 0x45484a, mask: 0xcf4f2b, trim: 0xd0d2d2 },
    white: { body: 0xe8eae6, band: 0x2f7d4f, roof: 0x8f9396, frame: 0x45484a, mask: 0x2f7d4f, trim: 0xd0d2d2 },
  };
  function railcar(K) {
    const { X, hw, Y } = CM,
      ring = K.section({ hw, y0: Y.f, y1: Y.cant, y2: Y.top, ys: [Y.sole, Y.s1, Y.b1, Y.w1], n: 4, pow: 3 }),
      NOSE = { ring, hw, XF: X - 0.3, R: 0.25, nk: 4, wy: Y.b1, rake: 3, bulge: 0.05, chin: 0.05, chinY: Y.sole },
      lean = PARTS.lean(NOSE),
      leaves = [],
      XN = PARTS.body(K, {
        ...NOSE,
        both: true,
        screen: 3,
        wrap: 9,
        // (a pane each side of the door)
        cols: [0, 0.07, 0.33, 0.67, 0.93, 1],
        paint(z, where) {
          if (z === 'roof') K.ribs('roof', 0.2, RIB.z, 0.4);
          else if (z === 'floor' || z === 0) K.ink('frame');
          else if (z === 2) K.ink('band');
          else if (where === 'nose' && z >= 3) K.ink('mask');
          else if (z === 1 && where === 'side') K.ribs('body', 0.14, RIB.y, 0.45);
          else K.ink('body');
        },
      });
    for (const e of [1, -1])
      K.at(K.frame(0, 0, 0, e > 0 ? 0 : Math.PI), () => {
        const white = e > 0 ? LAMP.fw : LAMP.rw,
          red = e > 0 ? LAMP.fr : LAMP.rr;
        K.end(1, XN, () => {
          // the door from train to train in its rubber frame, a window in it; the lamps, the number
          K.ink(GASKET, KIND.dark);
          K.slab(-0.46, -0.38, 1.16, 3.02, -0.1, 0.07).slab(0.38, 0.46, 1.16, 3.02, -0.1, 0.07);
          K.slab(-0.46, 0.46, 2.98, 3.06, -0.1, 0.07).slab(-0.46, 0.46, 1.1, 1.18, -0.1, 0.12);
          K.ink('body*0.94').rect(-0.38, 1.18, 0.38, 2.98, 0.01);
          K.pane(-0.24, 2.24, 0.24, 2.86, { mode: GLASS.cab, r: 0.05, frame: GASKET, fw: 0.025, off: 0.014 });
          ASIA.lamps(K, white, red, 1.66, 0.86);
          K.ink('trim', KIND.metal);
          for (const z of [-0.56, 0.56]) PARTS.grab(K, z, 1.4, 2.1);
        });
        // two lamps on its brow over the door, where it goes beside them
        K.at(K.frame(XN + 0.02 - lean(3.2), 0, 0, Math.PI / 2), () => {
          K.ink(GASKET, KIND.dark).rrect(-0.32, 3.1, 0.32, 3.3, 0.05, 0);
          for (const z of [-0.16, 0.16]) K.lampInk(0xfff1cf, white, 1.3).circ(z, 3.2, 0.078, 0.012, 10);
          K.lampInk(0xf0e6c8, LAMP.night, 0.45).rect(0.44, 3.12, 1.04, 3.26, 0);
          K.ink(0x1a1a1a).greek(0.5, 3.15, 0.48, 0.08, 1, 0.008);
        });
        K.ink('frame').slab(X - 0.2, X - 0.06, 0.5, Y.f, -1.25, 1.25);
      });
    for (const s of [-1, 1])
      K.side(s, hw, () => {
        const back = K.bone('doors back', [0, 0, 0]),
          fore = K.bone('doors fore', [0, 0, 0]);
        leaves.push({ b: back, dx: -0.62, dz: s * 0.02 }, { b: fore, dx: 0.62, dz: s * 0.02 });
        for (const x of [-7.1, 7.1]) doorway(K, x, back, fore);
        panes(
          K,
          Array.from({ length: 7 }, (_, k) => ({ x: (k - 3) * 1.62, w: 1.36 })),
          2.3,
          3.0,
          0.06
        );
        panes(
          K,
          [-8.72, 8.72].map(x => ({ x, w: 0.8, mode: GLASS.cab })),
          2.3,
          3.0,
          0.06
        );
      });
    for (const s of [-1, 1]) PARTS.couplerKnuckle(K, s, X + CM.GAP, 0.86, 0);
    /* the roof: two coolers, vents, the exhaust's pipe up through it; the engine, its radiator and the tank below */
    K.ribs('roof*0.86', 0.1, RIB.x, 1);
    for (const x of [-4.0, 3.4]) K.slab(x - 1.1, x + 1.1, Y.top - 0.1, Y.top + 0.28, -0.85, 0.85, { t: [0.12, 0.2] });
    K.ink('roof*0.82');
    for (const x of [-7.4, -6.2, 5.8, 7.4]) K.slab(x - 0.3, x + 0.3, Y.top - 0.04, Y.top + 0.1, -0.3, 0.3);
    K.ink(0x2a2b2c).slab(-0.6, 0.1, Y.top - 0.06, Y.top + 0.16, -0.34, 0.34, { t: [0.08, 0.08] });
    K.ink(0x4a4c4d, KIND.metal).cyl([-0.25, Y.top, 0], [-0.25, Y.top + 0.34, 0], 0.12, 0.11, 9, true);
    K.ink('frame');
    K.sym(() => K.slab(-4.9, -2.9, 0.44, Y.f, 0.6, 1.3).slab(2.6, 4.9, 0.5, Y.f, 0.6, 1.3));
    K.ink(0x2a2b2c).slab(-2.3, 0.6, 0.36, Y.f, -1.16, 1.16, { t: [0.1, 0.06] });
    K.ribs(0x1d1f21, 0.08, RIB.y, 1);
    K.sym(() => K.slab(0.9, 2.2, 0.46, Y.f, 1.0, 1.28));
    PARTS.bogieCoach(K, -6.9, CM.G, { wb: 2.1, r: 0.43 });
    PARTS.bogieCoach(K, 6.9, CM.G, { wb: 2.1, r: 0.43 });
    const CP = X + CM.GAP;
    return {
      couplers: [-CP, CP],
      bogies: [-6.9, 6.9],
      smoke: [-0.25, Y.top + 0.38, 0],
      pose: slide(leaves),
    };
  }
  STOCK.def('asia-dmu', {
    theme: 'asian',
    kind: 'loco',
    power: 'diesel',
    set: true, // (it drives itself: nothing is uncoupled from it)
    title: 'Local diesel railcar',
    gauge: CM.G,
    liveries: RC,
    build: railcar,
  });
  STOCK.def('asia-commuter-end', {
    theme: 'asian',
    kind: 'loco',
    power: 'electric',
    set: true, // (it drives itself: nothing is uncoupled from it)
    title: 'Commuter end car',
    gauge: CM.G,
    liveries: CM.LIVERIES,
    build: K => commuter(K, true),
  });
  STOCK.def('asia-commuter-car', {
    theme: 'asian',
    kind: 'pass',
    title: 'Commuter car',
    gauge: CM.G,
    liveries: CM.LIVERIES,
    build: K => commuter(K, false),
  });

  /* ================= the night train (narrow gauge) ================= */
  /* Deep blue with two thin lines of gold, a low flat roof with a cooler sunk into each end, wide windows; behind an
     express electric: van (the train's power and its luggage, the lit name on its end), sleepers, a dining car, a
     seating car. */
  const N = {
    G: ASIA.GN,
    X: 10.4,
    GAP: 0.25,
    hw: 1.45,
    Y: { f: 1.05, sole: 1.22, b0: 1.9, b1: 1.96, w1: 3.02, cant: 3.26, top: 3.72 },
    LIVERIES: {
      blue: { body: 0x1c3a78, band: 0xd9b54a, roof: 0x8f9396, frame: 0x26282a, trim: 0xc8cacb },
      green: { body: 0x1f4a3a, band: 0xe2c23c, roof: 0x8f9396, frame: 0x26282a, trim: 0xc8cacb },
      cream: { body: 0xe6dcc0, band: 0xb9302a, roof: 0x8f9396, frame: 0x26282a, trim: 0xc8cacb },
      silver: { body: 0xb4b9bd, band: 0x2a5f9e, roof: 0x9a9ea1, frame: 0x26282a, trim: 0xc8cacb },
      brown: { body: 0x5a3326, band: 0xd9b54a, roof: 0x8f9396, frame: 0x26282a, trim: 0xc8cacb },
    },
  };
  /* o: win(s) → the windows; ends: which ends have doors; side(K, s, doors): more on a side; tail: the train's last
     end at −X (the lit name, the lamps); roof(K); under(K) */
  function night(K, o) {
    const { X, hw, Y } = N,
      ring = K.section({ hw, y0: Y.f, y1: Y.cant, y2: Y.top, ys: [Y.sole, Y.b0, Y.b1, Y.w1], n: 4, pow: 3.2 }),
      doors = [];
    PARTS.hood(K, ring, -X, X, (z, end) => {
      if (z === 'roof') K.ink('roof');
      else if (z === 'floor' || z === 0) K.ink('frame');
      else if (end) K.ink('body*0.9');
      else if (z === 2) K.ink('band');
      else K.ink('body');
    });
    for (const s of [-1, 1])
      K.side(s, hw, () => {
        // the second line of gold, over the windows
        K.ink('band').rect(-X, 3.1, X, 3.15, 0.008);
        panes(K, o.win(s), 2.14, 2.92, 0.12);
        for (const e of o.ends || [-1])
          door(K, s, e > 0 ? 9.2 : -10.0, e > 0 ? 10.0 : -9.2, Y.sole + 0.04, 3.04, e > 0 ? -0.84 : 0.84, doors, 2.3);
        if (o.side) o.side(K, s, doors);
        K.ink('band').greek(-0.6, 1.5, 1.2, 0.16, 1, 0.012);
      });
    for (const s of [-1, 1]) {
      if (s < 0 && o.tail)
        K.end(-1, X, () => {
          // the train's end: its door, the name in lights, a red lamp each side
          K.ink('body*0.84').rect(-0.36, Y.sole + 0.1, 0.36, 3.0, 0.012);
          K.pane(-0.24, 2.3, 0.24, 2.86, { mode: GLASS.vestibule, r: 0.05, frame: GASKET, fw: 0.025, off: 0.014 });
          K.ink(GASKET).rrect(-0.46, 1.42, 0.46, 1.98, 0.06, 0.02);
          K.lampInk(0xe9f0ff, LAMP.night, 0.5).rrect(-0.4, 1.48, 0.4, 1.92, 0.04, 0.03);
          K.ink('body').greek(-0.26, 1.58, 0.52, 0.24, 2, 0.038);
          for (const z of [-0.98, 0.98]) K.lamp(z, 1.7, 0.085, 0xff2a1a, LAMP.rr, 1);
        });
      else {
        K.end(s, X, () => ASIA.gangway(K, s > 0 ? LAMP.fr : LAMP.rr, 1.26, 3.04, 1.05));
        K.ribs(0x1a1b1d, 0.07, RIB.x, 1).slab(s > 0 ? X : -X - 0.2, s > 0 ? X + 0.2 : -X, 1.16, 3.22, -0.62, 0.62);
      }
      PARTS.couplerKnuckle(K, s, X + N.GAP, 0.86, 0);
    }
    // a cooler sunk into each end of the roof; what the car's kind adds
    K.ribs('roof*0.84', 0.1, RIB.x, 1);
    for (const x of [-8.3, 8.3]) K.slab(x - 1.3, x + 1.3, Y.top - 0.16, Y.top + 0.2, -0.86, 0.86, { t: [0.12, 0.18] });
    if (o.roof) o.roof(K);
    // under the floor: boxes of equipment, the water tanks
    K.ink('frame');
    K.sym(() => K.slab(-4.4, -1.6, 0.42, Y.f, 0.6, 1.3).slab(1.8, 4.2, 0.5, Y.f, 0.6, 1.3));
    K.ink(0x9a9ea1, KIND.metal);
    PARTS.tank(K, -1.2, 1.3, 0.72, 0, 0.3);
    if (o.under) o.under(K);
    PARTS.bogieCoach(K, -7.05, N.G, { wb: 2.1, r: 0.43 });
    PARTS.bogieCoach(K, 7.05, N.G, { wb: 2.1, r: 0.43 });
    const CP = X + N.GAP;
    return { couplers: [-CP, CP], bogies: [-7.05, 7.05], pose: slide(doors) };
  }
  const lav = x => ({ x, w: 0.46, y0: 2.5, mode: GLASS.frosted });

  STOCK.def('asia-sleeper', {
    theme: 'asian',
    kind: 'pass',
    title: 'Night train sleeper',
    gauge: N.G,
    liveries: N.LIVERIES,
    build: K =>
      night(K, {
        // the corridor's wide windows along one side, the berths' along the other
        win: s => [...(s > 0 ? row(8, 2.1, 1.6, { x: 0.9 }) : row(8, 2.1, 1.1, { x: 0.9 })), lav(9.5)],
      }),
  });
  STOCK.def('asia-coach', {
    theme: 'asian',
    kind: 'pass',
    title: 'Night train seated coach',
    gauge: N.G,
    liveries: N.LIVERIES,
    build: K =>
      night(K, {
        ends: [-1, 1],
        win: () => row(10, 1.66, 1.3),
      }),
  });
  STOCK.def('asia-diner', {
    theme: 'asian',
    kind: 'pass',
    title: 'Night train dining car',
    gauge: N.G,
    liveries: N.LIVERIES,
    build: K =>
      night(K, {
        ends: [],
        win: s => [
          ...row(5, 1.9, 1.5, { x: 4.6, mode: GLASS.bright }),
          ...(s > 0 ? row(3, 1.7, 0.6, { x: -6.0, y0: 2.5, mode: GLASS.frosted }) : row(3, 2.1, 1.1, { x: -5.6 })),
        ],
        // the kitchen's own door for its stores
        side(K, s, doors) {
          if (s > 0) door(K, s, -9.6, -8.8, N.Y.sole + 0.04, 3.04, 0.84, doors, 2.3);
        },
        roof(K) {
          K.ink('roof*0.8');
          for (const x of [-5.6, -4.0]) K.cyl([x, N.Y.top - 0.05, 0.3], [x, N.Y.top + 0.18, 0.3], 0.18, 0.18, 8, true);
        },
      }),
  });
  STOCK.def('asia-van', {
    theme: 'asian',
    kind: 'pass',
    title: 'Night train power and luggage van',
    gauge: N.G,
    liveries: N.LIVERIES,
    build: K =>
      night(K, {
        ends: [],
        tail: true,
        win: () => [
          { x: -8.6, w: 0.8 },
          { x: 8.4, w: 0.8 },
        ],
        side(K, s, doors) {
          // the engine room's louvres, the luggage room's wide door
          K.ribs(0x15171a, 0.07, RIB.y, 1).rect(-6.6, 2.0, -3.6, 2.94, 0.012).rect(-2.9, 2.0, -0.6, 2.94, 0.012);
          K.ink('body*0.86');
          for (const x of [-6.64, -3.58, -2.94, -0.58]) K.slab(x - 0.03, x + 0.03, 1.96, 2.98, 0.012, 0.04);
          door(K, s, 3.2, 5.0, N.Y.sole + 0.04, 3.04, -1.84, doors, 2.3);
        },
        roof(K) {
          // the generators' exhausts and their fans
          K.ink(0x242424);
          for (const x of [-5.6, -2.2]) K.cyl([x, N.Y.top - 0.05, 0.4], [x, N.Y.top + 0.3, 0.4], 0.11, 0.13, 8, true);
          for (const x of [-4.0, -0.8]) {
            K.ink(0x1a1b1c, KIND.dark).cyl([x, N.Y.top - 0.04, -0.2], [x, N.Y.top + 0.03, -0.2], 0.45, 0.45, 12, true);
            K.ink('roof*0.8').cyl([x, N.Y.top - 0.14, -0.2], [x, N.Y.top + 0.08, -0.2], 0.5, 0.48, 12, false);
          }
        },
        under: K => K.sym(() => K.ink('frame').slab(-6.2, -4.6, 0.42, N.Y.f, 0.6, 1.3)),
      }),
  });
})();
