'use strict';
/* The suburban electric train of the Soviet / 1520 mm theme (stage 11, part 2; see js/stock-soviet.js for the theme): a
   set that drives itself, after the family every suburb there knows — a round face with two big panes and one lamp on
   its brow, ribbed sides, two wide doors a side with steps under them for low platforms, wooden benches behind rows
   of windows. Three cars: `sov-emu-end` with the cab, `sov-emu-motor` with the pantograph and the boxes of its motors,
   `sov-emu-car` between them. Where there are no wires a diesel car takes the place of the one at its head
   (`CONSIST.TWIN`, js/rails.js): `sov-dmu-end`, a cab with a broad face, the engine behind it, a small saloon, in the
   paints of the same works. Original designs: no class, works or operator is copied. */
(() => {
  const G = SOV.G,
    X = 9.72,
    CP = 10.06,
    hw = 1.6,
    Y = { f: 1.1, sole: 1.32, r0: 1.46, r1: 2.12, b0: 2.18, b1: 2.34, w1: 3.36, cant: 3.7, top: 4.3 },
    DOORS = [-6.25, 6.25], // the middles of its doorways
    DW = 0.62, // half a doorway
    GASKET = 0x1b1c1d;
  const LIVERIES = {
    green: { body: 0x2f5f45, band: 0xe3c24a, roof: 0x85898b, frame: 0x26282a, trim: 0xc4c8c8, face: 0x2f5f45, panto: 0x9d2f25 },
    red: { body: 0xb0342a, band: 0xeee6cf, roof: 0x7c8083, frame: 0x26282a, trim: 0xd6d6d0, face: 0xeee6cf, panto: 0x9d2f25 },
    blue: { body: 0x2a5c96, band: 0xe9e6da, roof: 0x868a8d, frame: 0x26282a, trim: 0xd0d4d6, face: 0xe9e6da, panto: 0x7c8084 },
    grey: { body: 0xaab0b3, band: 0xc23a2a, roof: 0x6a6f72, frame: 0x26282a, trim: 0xe2e4e4, face: 0xc23a2a, panto: 0x7c8084 },
  }; // prettier-ignore

  // the leaves of its doors: out a little, then aside
  const slide = (b, st, leaves) => {
    for (const d of leaves) {
      b[d.b].z = d.dz * Math.min(1, st.doors * 4);
      b[d.b].x = d.dx * Math.max(0, (st.doors - 0.15) / 0.85);
    }
  };
  /* a doorway round x on a side wall, its two leaves on their bones; the steps, the grabs */
  function doorway(K, x, back, fore) {
    K.glass(GLASS.doorway, Y.sole).rect(x - DW, Y.sole + 0.02, x + DW, 3.42, 0.008);
    for (const [b, a, c] of [
      [back, x - DW, x],
      [fore, x, x + DW],
    ])
      K.rig(b, () => {
        K.ink('body*0.94').rect(a, Y.sole + 0.02, c, 3.42, 0.02);
        K.ink('band').rect(a, Y.b0, c, Y.b1, 0.022);
        K.pane(a + 0.13, 2.46, c - 0.13, 3.3, {
          mode: GLASS.vestibule,
          r: 0.06,
          frame: GASKET,
          fw: 0.025,
          off: 0.022,
        });
      });
    // the rail over it, its steps down to a low platform, the grabs
    K.ink('frame').slab(x - 2 * DW, x + 2 * DW, 3.44, 3.5, 0.008, 0.05);
    K.slab(x - DW, x + DW, 0.98, 1.04, -0.34, 0.03).slab(x - DW + 0.04, x + DW - 0.04, 0.62, 0.68, -0.3, 0.05);
    K.ink('trim', KIND.metal);
    PARTS.grab(K, x - DW - 0.1, 1.6, 2.9);
    PARTS.grab(K, x + DW + 0.1, 1.6, 2.9);
  }
  /* the end between two cars: the gangway in its rubber, the lamps of a train's end */
  function between(K, s) {
    K.end(s, X, () => {
      K.ink(0x15181a, KIND.dark).rect(-0.4, 1.32, 0.4, 3.24, 0.01);
      K.ink(0x1c1c1d, KIND.dark);
      K.slab(-0.6, -0.42, 1.24, 3.4, 0, 0.3).slab(0.42, 0.6, 1.24, 3.4, 0, 0.3).slab(-0.6, 0.6, 3.26, 3.42, 0, 0.3);
      for (const z of [-1.3, 1.3]) K.lamp(z, 3.4, 0.07, 0xff2a1a, s > 0 ? LAMP.fr : LAMP.rr, 1);
    });
    K.ink('frame').slab(s * X - 0.1, s * X + 0.06, 0.86, 1.12, -1.35, 1.35);
  }
  function car(K, kind) {
    const cab = kind === 'end',
      motor = kind === 'motor',
      ring = K.section({
        hw,
        y0: Y.f,
        y1: Y.cant,
        y2: Y.top,
        ys: [Y.sole, Y.r0, Y.r1, Y.b0, Y.b1, Y.w1],
        n: 6,
        pow: 2.3,
      }),
      ink = (z, where) => {
        if (z === 'roof') K.ribs('roof', 0.24, RIB.z, 0.5);
        else if (z === 'floor' || z === 0) K.ink('frame');
        else if (z === 2 && where === 'side') K.ribs('body', 0.13, RIB.y, 0.8);
        else if (z === 4) K.ink('band');
        else if (where === 'nose') K.ink('face');
        else K.ink(where === 'end' ? 'body*0.9' : 'body');
      },
      NOSE = { ring, hw, XF: X - 1.32, XR: X, R: 1.32, nk: 7, wy: Y.b1, rake: 9, bulge: 0.3, chin: 0.1, chinY: Y.r0 },
      leaves = [];
    if (cab) {
      const XN = PARTS.body(K, { ...NOSE, screen: 5, wrap: 3, cols: [0, 0.05, 0.475, 0.525, 0.95, 1], paint: ink }),
        lean = PARTS.lean(NOSE);
      // the one great lamp on its brow, in a housing of its own
      K.at([XN - lean(3.86) - 0.12, 3.86, 0], () => {
        K.ink('face').lathe(
          [
            [-0.5, 0],
            [-0.5, 0.2],
            [0, 0.27],
            [0.24, 0.27],
            [0.26, 0.23],
          ],
          14
        );
        K.at(K.frame(0.24, 0, 0, Math.PI / 2), () => {
          K.ink(GASKET, KIND.dark).circ(0, 0, 0.245, 0, 14);
          K.lampInk(0xfff1cf, LAMP.fw, 1.7).circ(0, 0, 0.2, 0.012, 14);
        });
      });
      K.end(1, XN, () => {
        // lamps low on the face, white over red; the whiskers from the band down to its middle
        for (const z of [-1, 1]) {
          K.lamp(z * 0.62, 1.98, 0.095, 0xfff1cf, LAMP.fw, 0.7, 0.03);
          K.lamp(z * 0.62, 1.72, 0.075, 0xff2a1a, LAMP.fr, 1, 0.03);
        }
        K.ink('band');
        for (const z of [-1, 1])
          K.poly(
            z < 0
              ? [
                  [-0.42, Y.b0],
                  [0, 1.74],
                  [0, 1.92],
                  [-0.2, Y.b0],
                ]
              : [
                  [0.42, Y.b0],
                  [0.2, Y.b0],
                  [0, 1.92],
                  [0, 1.74],
                ],
            0.014
          );
      });
      // where it goes, lit, over the right-hand pane
      K.at(K.frame(XN + 0.012 - lean(3.28), 0, 0, Math.PI / 2), () => {
        K.lampInk(0xf3e2b0, LAMP.night, 0.45).rect(-0.42, 3.4, 0.42, 3.54, 0);
        K.ink(0x1a1a1a).greek(-0.34, 3.43, 0.68, 0.08, 1, 0.008);
      });
      K.ink('frame').slab(X - 0.5, X - 0.24, 0.62, Y.f, -1.2, 1.2);
    } else PARTS.hood(K, ring, -X, X, (z, end) => ink(z, end ? 'end' : 'side'));

    for (const s of [-1, 1])
      K.side(s, hw, () => {
        const back = K.bone('doors back', [0, 0, 0]),
          fore = K.bone('doors fore', [0, 0, 0]);
        leaves.push({ b: back, dx: -DW + 0.05, dz: s * 0.02 }, { b: fore, dx: DW - 0.05, dz: s * 0.02 });
        for (const x of DOORS) doorway(K, x, back, fore);
        // the saloon's windows between the doors, the top of each second one opens; one beyond each door
        const pane = (x, w, o = {}) => {
          K.pane(x - w / 2, 2.46, x + w / 2, 3.32, { r: 0.09, frame: 'trim', fw: 0.032, ...o });
          if (o.bar) K.ink('trim').rect(x - w / 2, 3.04, x + w / 2, 3.07, 0.026);
        };
        for (let k = 0; k < 7; k++) pane((k - 3) * 1.5, 1.14, { bar: k % 2 === 0 });
        pane(-8.35, 1.1, { bar: true });
        if (!cab) pane(8.35, 1.1, { bar: true });
        else {
          // the driver's own door and window
          K.ink('body*0.94').rect(7.32, Y.sole + 0.02, 7.92, 3.4, 0.014);
          K.pane(7.43, 2.5, 7.81, 3.24, { mode: GLASS.cab, r: 0.06, frame: GASKET, fw: 0.025, off: 0.016 });
        }
        K.ink('roof*0.85').slab(-X, cab ? NOSE.XF : X, Y.cant - 0.02, Y.cant + 0.03, -0.02, 0.04);
      });

    for (const s of cab ? [-1] : [-1, 1]) between(K, s);
    for (const s of [-1, 1]) PARTS.couplerSA3(K, s, CP);

    // the roof: scoops for the air in two rows; over the motor car the pantograph, its resistors, the cable
    const y = Y.top - 0.05;
    K.ink('roof*0.88');
    for (const x of motor ? [-7.6, -4.6, -1.6, 1.4] : [-8.4, -5.4, -2.4, 0.6, 3.6, 6.2])
      for (const z of [-0.66, 0.66])
        K.slab(x - 0.42, x + 0.42, y - 0.18, y + 0.14, z - 0.2, z + 0.2, { t: [0.16, 0.08] });
    let p = null;
    if (motor) {
      p = PARTS.pantoDiamond(K, 6.6, Y.top + 0.04);
      K.ribs(0xb9b4a6, 0.06, RIB.y, 1);
      for (const x of [4.2, 8.7]) K.cyl([x, y, 0.5], [x, y + 0.28, 0.5], 0.07, 0.05, 7, true);
      K.ink(0x9a6a48, KIND.metal).tube(
        [
          [6.6, y + 0.3, 0.5],
          [4.2, y + 0.3, 0.5],
          [3.0, y + 0.12, 0.5],
        ],
        0.03,
        4
      );
    }
    // under the floor: the motor car is full of boxes, the others have air tanks and a compressor
    K.ink('frame');
    if (motor)
      K.sym(() =>
        K.slab(-4.4, -2.1, 0.42, Y.f, 0.62, 1.5)
          .slab(-1.8, 1.0, 0.46, Y.f, 0.62, 1.5)
          .slab(1.3, 4.4, 0.42, Y.f, 0.62, 1.5)
      );
    else {
      K.sym(() => K.slab(-3.9, -1.9, 0.5, Y.f, 0.66, 1.46).slab(1.4, 3.0, 0.54, Y.f, 0.66, 1.46));
      K.ink(0x2c2e30);
      PARTS.tank(K, -1.4, 0.9, 0.78, -0.95, 0.22);
      PARTS.tank(K, -1.2, 0.2, 0.8, 0.95, 0.18);
    }
    PARTS.bogiePass(K, -6.65, G);
    PARTS.bogiePass(K, 6.65, G);
    return {
      couplers: [-CP, CP],
      bogies: [-6.65, 6.65],
      pose(b, st) {
        slide(b, st, leaves);
        if (p) p.set(b, st.pantograph);
      },
    };
  }
  /* ---------- the diesel car at its head: the same body, the same doors and windows behind; ahead of them the engine
     room with its radiator, a cab with a broad face under one band ---------- */
  function power(K) {
    const XF = X - 0.85,
      BW = 1.86, // where the band on its face begins
      ring = K.section({
        hw,
        y0: Y.f,
        y1: Y.cant,
        y2: Y.top,
        ys: [Y.sole, Y.r0, BW, Y.r1, Y.b0, Y.b1, Y.w1],
        n: 6,
        pow: 2.3,
      }),
      NOSE = { ring, hw, XF, XR: X, R: 0.85, nk: 6, wy: Y.b1, rake: 14, bulge: 0.14, chin: 0.08, chinY: Y.r0 },
      lean = PARTS.lean(NOSE),
      leaves = [],
      XN = PARTS.body(K, {
        ...NOSE,
        screen: 6,
        wrap: 3,
        cols: [0, 0.03, 0.475, 0.525, 0.97, 1],
        paint(z, where) {
          const nose = where === 'nose';
          if (z === 'roof') K.ribs('roof', 0.24, RIB.z, nose ? 0 : 0.5);
          else if (z === 'floor' || z === 0) K.ink('frame');
          else if (z === 5 || (nose && (z === 3 || z === 4))) K.ink('band');
          else if (z === 6 && nose) K.ink(0x15181a, KIND.dark);
          else if ((z === 2 || z === 3) && where === 'side') K.ribs('body', 0.13, RIB.y, 0.8);
          else K.ink(where === 'end' ? 'body*0.9' : 'body');
        },
      });
    // two lamps side by side on its brow, in one housing
    K.at([XN - lean(3.84) - 0.1, 3.86, 0], () => {
      K.ink('body').slab(-0.6, 0.2, -0.17, 0.17, -0.42, 0.42, { t: [0, 0.04] });
      K.at(K.frame(0.2, 0, 0, Math.PI / 2), () => {
        K.ink(GASKET, KIND.dark).rect(-0.38, -0.14, 0.38, 0.14, 0.006);
        for (const z of [-0.19, 0.19]) K.lampInk(0xfff1cf, LAMP.fw, 1.2).circ(z, 0, 0.12, 0.014, 12);
      });
    });
    K.end(1, XN, () => {
      for (const z of [-1, 1]) {
        K.ink(GASKET, KIND.dark).rect(z * 0.78 - 0.28, 1.53, z * 0.78 + 0.28, 1.77, 0.012);
        K.lamp(z * 0.91, 1.65, 0.09, 0xfff1cf, LAMP.fw, 0.8, 0.024);
        K.lamp(z * 0.65, 1.65, 0.075, 0xff2a1a, LAMP.fr, 1, 0.024);
      }
      K.ink(0xe9e7de).rect(-0.3, 1.56, 0.3, 1.74, 0.012);
      K.ink(0x2a2a2a).greek(-0.24, 1.6, 0.48, 0.1, 1, 0.022);
    });
    // where it goes, lit, over the right-hand pane
    K.at(K.frame(XN + 0.014 - lean(3.4), 0, 0, Math.PI / 2), () => {
      K.lampInk(0xf3e2b0, LAMP.night, 0.45).rect(-0.42, 3.42, 0.42, 3.56, 0);
      K.ink(0x1a1a1a).greek(-0.34, 3.45, 0.68, 0.08, 1, 0.008);
    });
    // the beam and the plough under it
    K.ink('frame').slab(X - 0.5, X - 0.1, 0.9, Y.f + 0.04, -1.34, 1.34);
    K.plate(
      [
        [X - 0.44, 0.92],
        [X - 0.44, 0.3],
        [X + 0.06, 0.24],
        [X - 0.1, 0.92],
      ],
      -1.28,
      1.28
    );
    for (const s of [-1, 1])
      K.side(s, hw, () => {
        const back = K.bone('doors back', [0, 0, 0]),
          fore = K.bone('doors fore', [0, 0, 0]);
        leaves.push({ b: back, dx: -DW + 0.05, dz: s * 0.02 }, { b: fore, dx: DW - 0.05, dz: s * 0.02 });
        for (const x of [DOORS[0], 0.55]) doorway(K, x, back, fore);
        // the saloon's windows
        [-8.35, -4.35, -2.85, -1.35].forEach((x, k) => {
          const w = k ? 1.14 : 1.1;
          K.pane(x - w / 2, 2.46, x + w / 2, 3.32, { r: 0.09, frame: 'trim', fw: 0.032 });
          if (k % 2 === 0) K.ink('trim').rect(x - w / 2, 3.04, x + w / 2, 3.07, 0.026);
        });
        // the engine room: two small windows, louvres under the roof, the radiator's shutters, its doors below
        for (const x of [2.35, 3.55])
          K.pane(x - 0.36, 2.62, x + 0.36, 3.2, { mode: GLASS.dark, r: 0.16, frame: 'trim', fw: 0.032 });
        K.ribs('body*0.72', 0.07, RIB.y, 1).rect(1.9, 3.42, 4.1, 3.64, 0.012);
        K.ribs(0x1d1f21, 0.1, RIB.y, 1).rect(4.5, 2.44, 6.9, 3.62, 0.012);
        K.ink('body*0.85');
        for (const x of [4.47, 5.7, 6.93]) K.slab(x - 0.035, x + 0.035, 2.4, 3.66, 0.012, 0.045);
        K.ribs('body*0.78', 0.07, RIB.y, 1).rect(2.0, 1.52, 3.1, 2.06, 0.03).rect(3.3, 1.52, 4.4, 2.06, 0.03);
        // the driver's door and window, the band of the face run out behind them
        K.ink('body*0.94').rect(7.22, Y.sole + 0.02, 7.82, 3.4, 0.014);
        K.pane(7.33, 2.5, 7.71, 3.24, { mode: GLASS.cab, r: 0.06, frame: GASKET, fw: 0.025, off: 0.016 });
        K.pane(8.02, 2.5, 8.7, 3.28, { mode: GLASS.cab, r: 0.09, frame: GASKET, fw: 0.03 });
        K.ink('band').poly(
          [
            [7.96, Y.b0],
            [8.3, BW],
            [XF + 0.03, BW],
            [XF + 0.03, Y.b1],
            [7.96, Y.b1],
          ],
          0.013
        );
        K.ink('trim', KIND.metal);
        PARTS.grab(K, 7.12, 1.6, 2.9);
        PARTS.grab(K, 7.92, 1.6, 2.9);
        K.ink('frame');
        for (const y of [0.56, 0.88]) K.slab(7.2, 7.84, y, y + 0.05, -0.24, 0.05);
        K.ink('roof*0.85').slab(-X, XF, Y.cant - 0.02, Y.cant + 0.03, -0.02, 0.04);
      });
    between(K, -1);
    for (const s of [-1, 1]) PARTS.couplerSA3(K, s, CP);

    // the roof: the saloon's scoops, a hatch over the engine, the exhaust, the radiator's fan
    const y = Y.top - 0.05;
    K.ink('roof*0.88');
    for (const x of [-8.4, -5.4, -2.4, 0.6])
      for (const z of [-0.66, 0.66])
        K.slab(x - 0.42, x + 0.42, y - 0.18, y + 0.14, z - 0.2, z + 0.2, { t: [0.16, 0.08] });
    K.slab(1.7, 2.7, y - 0.06, y + 0.12, -0.6, 0.6);
    K.ink(0x242424).slab(3.2, 4.0, y - 0.1, y + 0.36, -0.26, 0.26, { t: [0.08, 0.05] });
    K.ink(0x0c0c0c, KIND.dark).slab(3.34, 3.86, y + 0.36, y + 0.37, -0.15, 0.15);
    K.ink(0x1a1b1c, KIND.dark).cyl([5.7, y, 0], [5.7, y + 0.12, 0], 0.78, 0.78, 16, true);
    K.ink('roof*0.8').cyl([5.7, y - 0.04, 0], [5.7, y + 0.18, 0], 0.87, 0.84, 16, false);
    K.ink(0xb9bbb8, KIND.metal);
    for (const z of [-0.6, 0.6]) K.cyl([7.5, y + 0.06, z], [7.95, y + 0.1, z], 0.03, 0.06, 6, true);
    // under the floor: the fuel tank, batteries, air
    K.ink('frame');
    K.sym(() => K.slab(-3.9, -2.1, 0.5, Y.f, 0.66, 1.46).slab(0.9, 4.2, 0.42, Y.f, 0.6, 1.48));
    K.ink(0x2c2e30);
    PARTS.tank(K, -1.5, 0.5, 0.78, -0.95, 0.2);
    PARTS.tank(K, -1.5, 0.5, 0.78, 0.95, 0.2);
    PARTS.bogiePass(K, -6.65, G);
    PARTS.bogiePass(K, 6.65, G);
    return {
      couplers: [-CP, CP],
      bogies: [-6.65, 6.65],
      smoke: [3.6, y + 0.42, 0],
      pose: (b, st) => slide(b, st, leaves),
    };
  }
  STOCK.def('sov-emu-end', {
    theme: 'soviet',
    kind: 'loco',
    power: 'electric',
    set: true, // (it drives itself: nothing is uncoupled from it)
    title: 'Suburban end car',
    gauge: G,
    liveries: LIVERIES,
    build: K => car(K, 'end'),
  });
  STOCK.def('sov-emu-motor', {
    theme: 'soviet',
    kind: 'pass',
    title: 'Suburban motor car',
    gauge: G,
    liveries: LIVERIES,
    build: K => car(K, 'motor'),
  });
  STOCK.def('sov-emu-car', {
    theme: 'soviet',
    kind: 'pass',
    title: 'Suburban car',
    gauge: G,
    liveries: LIVERIES,
    build: K => car(K, 'car'),
  });
  STOCK.def('sov-dmu-end', {
    theme: 'soviet',
    kind: 'loco',
    power: 'diesel',
    set: true,
    title: 'Suburban diesel car',
    gauge: G,
    liveries: LIVERIES,
    build: power,
  });
})();
