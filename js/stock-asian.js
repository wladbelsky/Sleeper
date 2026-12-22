'use strict';
/* Rolling stock of the East Asian theme: sleek and precise — white trains with one band of colour and a long nose,
   steel commuter sets with a door every few metres, green coaches with a yellow band, small containers in a row on a
   low wagon. Original designs after the families that run there — no class, works or railway is copied. Two gauges:
   1435 mm (the high-speed lines, the mainland) and 1067 mm (the islands' narrow gauge); envelope 3.4 × 4.8 m.
   This file: what the theme shares, and its locomotives. */
const ASIA = { G: 1.435, GN: 1.067, CPL: 0.45 };
(() => {
  /* an end: the sill whose face is at s · X, and the coupler. A vehicle's coupling face: X + ASIA.CPL. */
  ASIA.end = (K, s, X, col = 'frame', y0 = 0.74, y1 = 1.1, hw = 1.4, lever = 1.25) => {
    K.ink(col).slab(s * X - (s > 0 ? 0.14 : 0), s * X + (s > 0 ? 0 : 0.14), y0, y1, -hw, hw);
    PARTS.couplerKnuckle(K, s, X + ASIA.CPL, 0.88, lever);
  };
  /* the lamps of a front (in an `end` frame): at each side a white and a red one in one housing */
  ASIA.lamps = (K, white, red, y, z) => {
    for (const s of [-1, 1]) {
      K.ink(0x1b1d20, KIND.dark).rrect(s * z - 0.27, y - 0.12, s * z + 0.27, y + 0.12, 0.05, 0.012);
      K.lampInk(0xfff1cf, white, 1.2).circ(s * (z + 0.11), y, 0.085, 0.022, 10);
      K.lampInk(0xff2a1a, red, 1).circ(s * (z - 0.13), y, 0.065, 0.022, 10);
    }
  };
  /* a gangway on a flat end (in an `end` frame): the door in its rubber frame, a red lamp each side */
  ASIA.gangway = (K, red, y0, y1, z = 1.15) => {
    K.ink(0x121416, KIND.dark).rect(-0.42, y0, 0.42, y1, 0.01);
    K.ink(0x1c1c1d, KIND.dark);
    K.slab(-0.64, -0.44, y0 - 0.08, y1 + 0.1, 0, 0.28)
      .slab(0.44, 0.64, y0 - 0.08, y1 + 0.1, 0, 0.28)
      .slab(-0.64, 0.64, y1 - 0.04, y1 + 0.16, 0, 0.28);
    K.lamp(-z, y0 + 0.5, 0.07, 0xff2a1a, red, 1);
    K.lamp(z, y0 + 0.5, 0.07, 0xff2a1a, red, 1);
  };
  /* a cab's door and side window on a side wall (the door behind the window; x0 the door's rear edge) */
  ASIA.cabSide = (K, x0, yd, y0, y1) => {
    const d1 = x0 + 0.6,
      w0 = d1 + 0.2;
    K.ink('body*0.95').rect(x0, yd, d1, y1 + 0.1, 0.012);
    K.pane(x0 + 0.1, y0 + 0.05, d1 - 0.1, y1 - 0.05, {
      mode: GLASS.cab,
      r: 0.05,
      frame: 0x1c1d1f,
      fw: 0.025,
      off: 0.014,
    });
    K.pane(w0, y0, w0 + 0.85, y1, { mode: GLASS.cab, r: 0.07, frame: 0x1c1d1f, fw: 0.03 });
    K.ink('trim', KIND.metal);
    PARTS.grab(K, x0 - 0.09, yd + 0.15, yd + 1.3);
    PARTS.grab(K, d1 + 0.09, yd + 0.15, yd + 1.3);
    K.ink('frame');
    for (const y of [0.5, 0.84]) K.slab(x0 - 0.03, d1 + 0.03, y, y + 0.05, -0.22, 0.06);
  };
  const paint = K => z => {
    if (z === 'roof') K.ink('roof');
    else if (z === 'floor' || z === 0) K.ink('frame');
    else if (z === 2) K.ink('band');
    else K.ink('body');
  };
  /* a plough under a front beam at +X (in the frame on top) */
  const plough = (K, X, hw) =>
    K.ink('frame').plate(
      [
        [X - 0.2, 0.9],
        [X - 0.24, 0.3],
        [X + 0.16, 0.22],
        [X, 0.9],
      ],
      -hw,
      hw
    );

  /* ---------- the mainland's electric: six axles, a square body with a cab at each end, two pantographs — it takes
     the long coal trains and the green expresses alike ---------- */
  STOCK.def('asia-electric', {
    theme: 'asian',
    kind: 'loco',
    power: 'electric',
    title: 'Heavy electric (Co-Co)',
    gauge: ASIA.G,
    liveries: {
      blue: { body: 0x2a5f9e, band: 0xe8e8e2, roof: 0x6a6e72, frame: 0x26282a, trim: 0xd8d8d2, panto: 0x8a8e91 },
      orange: { body: 0xd96a1c, band: 0xece4c8, roof: 0x6a6e72, frame: 0x26282a, trim: 0xd8d8d2, panto: 0x8a8e91 },
      green: { body: 0x2d5a41, band: 0xe2b72c, roof: 0x6a6e72, frame: 0x26282a, trim: 0xd8d8d2, panto: 0x8a8e91 },
      red: { body: 0xb02a24, band: 0xe8e8e2, roof: 0x5a5e62, frame: 0x26282a, trim: 0xd8d8d2, panto: 0x8a8e91 },
    },
    build(K) {
      const G = ASIA.G,
        hw = 1.55,
        Y = { f: 1.2, sole: 1.5, b0: 1.95, b1: 2.3, w1: 3.2, cant: 3.76, top: 4.1 },
        ring = K.section({ hw, y0: Y.f, y1: Y.cant, y2: Y.top, ys: [Y.sole, Y.b0, Y.b1, Y.w1], n: 4, pow: 2.6 }),
        NOSE = { ring, hw, XF: 9.5, R: 0.5, nk: 5, wy: Y.b1, rake: 13, bulge: 0.14, chin: 0.12, chinY: Y.sole },
        XN = PARTS.body(K, { ...NOSE, screen: 3, both: true, wrap: 4, cols: [0, 0.05, 0.95, 1], paint: paint(K) }),
        XB = XN + 0.08,
        CP = XB + ASIA.CPL,
        lean = PARTS.lean(NOSE);
      for (const s of [-1, 1]) {
        const white = s > 0 ? LAMP.fw : LAMP.rw,
          red = s > 0 ? LAMP.fr : LAMP.rr;
        K.end(s, XN, () => {
          ASIA.lamps(K, white, red, 1.74, 0.68);
          K.ink('band').greek(-0.3, 2.0, 0.6, 0.2, 1, 0.014);
        });
        // the headlight over the windscreen, where the front leans back
        K.at(K.frame(s * (XN + 0.01 - lean(3.42)), 3.42, 0, (s * Math.PI) / 2), () => PARTS.twin(K, 0, 0, white, 0.07));
        ASIA.end(K, s, XB, 'frame', 0.78, Y.f, 1.4, 0);
        K.at(K.frame(0, 0, 0, s > 0 ? 0 : Math.PI), () => {
          plough(K, XB, 1.36);
          for (const z of [-1, 1]) K.side(z, hw, () => ASIA.cabSide(K, 7.75, Y.sole + 0.02, 2.44, 3.14));
        });
      }
      for (const s of [-1, 1])
        K.side(s, hw, () => {
          // the machine room: four small windows, a long grille under the eaves, the number
          for (const x of [-4.8, -1.6, 1.6, 4.8])
            K.pane(x - 0.42, 2.52, x + 0.42, 3.06, { mode: GLASS.dark, r: 0.1, frame: 0x1c1d1f, fw: 0.03 });
          K.ribs('body*0.7', 0.07, RIB.y, 1).rect(-6.9, 3.34, 6.9, 3.66, 0.012);
          K.ink('trim').greek(-0.8, 1.56, 1.6, 0.3, 1, 0.012);
        });
      /* the roof: a pantograph toward each end, the bar between them on its insulators, two low hoods */
      const pA = PARTS.pantoArm(K, -6.2, Y.top - 0.03, -1),
        pB = PARTS.pantoArm(K, 6.2, Y.top - 0.03, 1);
      K.ribs(0xb9b4a6, 0.06, RIB.y, 1);
      for (const x of [-4.2, 0, 4.2]) K.cyl([x, Y.top - 0.03, 0.42], [x, Y.top + 0.3, 0.42], 0.07, 0.05, 7, true);
      K.ink(0x9a6a48, KIND.metal).tube(
        [
          [-5.6, Y.top + 0.3, 0.42],
          [-4.2, Y.top + 0.32, 0.42],
          [4.2, Y.top + 0.32, 0.42],
          [5.6, Y.top + 0.3, 0.42],
        ],
        0.022,
        4
      );
      K.ribs('roof*0.88', 0.09, RIB.x, 1);
      for (const x of [-2.1, 2.1]) K.slab(x - 1.5, x + 1.5, Y.top - 0.08, Y.top + 0.2, -0.75, 0.3, { t: [0.05, 0.08] });
      // the transformer between the bogies, a tank each side of it
      K.ink('frame').slab(-1.9, 1.9, 0.34, Y.f, -1.2, 1.2);
      K.ribs(0x33363a, 0.16, RIB.x, 1);
      K.sym(() => K.slab(-1.6, 1.6, 0.44, 1.08, 1.2, 1.3));
      PARTS.bogieLoco(K, -5.3, G, { wb: 2.1, leaf: false });
      PARTS.bogieLoco(K, 5.3, G, { wb: 2.1, leaf: false });
      return {
        couplers: [-CP, CP],
        bogies: [-5.3, 5.3],
        pose(b, st) {
          pA.set(b, st.pantograph);
          pB.set(b, 0);
        },
      };
    },
  });

  /* ---------- the mainland's diesel: the same six axles under a lower, longer body, a slanting face with one wide
     windscreen, a window for every cylinder, the radiators' fans at one end — where the wires have not come ---------- */
  STOCK.def('asia-diesel', {
    theme: 'asian',
    kind: 'loco',
    power: 'diesel',
    title: 'Diesel (Co-Co)',
    gauge: ASIA.G,
    liveries: {
      green: { body: 0x2f6a45, band: 0xe6d9a0, roof: 0x5a6064, frame: 0x26282a, trim: 0xd8d8d2 },
      blue: { body: 0x2c4f86, band: 0xe8e8e2, roof: 0x62666a, frame: 0x26282a, trim: 0xd8d8d2 },
      orange: { body: 0xd2571c, band: 0xf0e2b0, roof: 0x62666a, frame: 0x26282a, trim: 0xd8d8d2 },
    },
    build(K) {
      const G = ASIA.G,
        hw = 1.52,
        Y = { f: 1.2, sole: 1.5, b0: 1.72, b1: 2.12, w1: 3.0, cant: 3.52, top: 3.92 },
        ring = K.section({ hw, y0: Y.f, y1: Y.cant, y2: Y.top, ys: [Y.sole, Y.b0, Y.b1, Y.w1], n: 5, pow: 2.3 }),
        NOSE = { ring, hw, XF: 9.7, R: 0.7, nk: 5, wy: Y.b1, rake: 20, bulge: 0.2, chin: 0.14, chinY: Y.sole },
        XN = PARTS.body(K, { ...NOSE, screen: 3, both: true, wrap: 4, cols: [0, 0.05, 0.95, 1], paint: paint(K) }),
        XB = XN + 0.08,
        CP = XB + ASIA.CPL,
        lean = PARTS.lean(NOSE);
      for (const s of [-1, 1]) {
        const white = s > 0 ? LAMP.fw : LAMP.rw,
          red = s > 0 ? LAMP.fr : LAMP.rr;
        K.end(s, XN, () => {
          ASIA.lamps(K, white, red, 1.6, 0.78);
          K.ink('band').greek(-0.3, 1.82, 0.6, 0.2, 1, 0.014);
        });
        K.at(K.frame(s * (XN + 0.01 - lean(3.3)), 3.3, 0, (s * Math.PI) / 2), () => PARTS.twin(K, 0, 0, white, 0.08));
        ASIA.end(K, s, XB, 'frame', 0.78, Y.f, 1.4, 0);
        K.at(K.frame(0, 0, 0, s > 0 ? 0 : Math.PI), () => {
          plough(K, XB, 1.34);
          for (const z of [-1, 1]) K.side(z, hw, () => ASIA.cabSide(K, 7.6, Y.sole + 0.02, 2.24, 2.94));
        });
      }
      for (const s of [-1, 1])
        K.side(s, hw, () => {
          // the engine room's windows, the filters over them; the radiators' shutters; the name
          for (let i = 0; i < 6; i++)
            K.pane(-1.9 + i * 1.5, 2.3, -1.2 + i * 1.5, 2.86, { mode: GLASS.dark, r: 0.12, frame: 0x1c1d1f, fw: 0.03 });
          K.ribs('body*0.7', 0.08, RIB.y, 1).rect(-1.9, 3.06, 6.3, 3.4, 0.012);
          K.ribs(0x1d1f21, 0.11, RIB.y, 1).rect(-6.9, 2.24, -2.7, 3.36, 0.012);
          K.ink('body*0.85');
          for (const x of [-6.94, -5.54, -4.14, -2.7]) K.slab(x - 0.035, x + 0.035, 2.2, 3.4, 0.012, 0.045);
          K.ink('trim').greek(1.2, 1.8, 1.8, 0.26, 1, 0.012);
        });
      /* the roof: three fans over the radiators, the exhaust and its silencer, two hatches */
      for (const x of [-6.2, -4.8, -3.4]) {
        K.ink(0x1a1b1c, KIND.dark).cyl([x, Y.top - 0.04, 0], [x, Y.top + 0.04, 0], 0.54, 0.54, 12, true);
        K.ink('roof*0.8').cyl([x, Y.top - 0.22, 0], [x, Y.top + 0.1, 0], 0.62, 0.6, 12, false);
      }
      K.ink(0x3a3c3e).slab(-0.7, 1.5, Y.top - 0.1, Y.top + 0.26, -0.48, 0.48, { t: [0.12, 0.1] });
      K.ink(0x0c0c0c, KIND.dark).slab(0.9, 1.3, Y.top + 0.26, Y.top + 0.27, -0.2, 0.2);
      K.ink('roof*0.9');
      for (const x of [3.2, 5.4]) K.slab(x - 0.75, x + 0.75, Y.top - 0.1, Y.top + 0.06, -0.55, 0.55);
      // the fuel tank between the bogies
      K.ink('frame');
      PARTS.tank(K, -2.7, 2.7, 0.76, 0, 0.55, 12);
      K.sym(() => K.slab(-2.2, 2.2, 0.62, Y.f, 0.7, 1.28));
      PARTS.bogieLoco(K, -5.7, G, { wb: 1.95, leaf: false });
      PARTS.bogieLoco(K, 5.7, G, { wb: 1.95, leaf: false });
      return { couplers: [-CP, CP], bogies: [-5.7, 5.7], smoke: [1.1, Y.top + 0.3, 0] };
    },
  });

  /* ---------- the narrow gauge's express electric: three two-axle bogies under one body, a cab at each end with a
     band of cream across its face, two diamond pantographs — it takes the night train ---------- */
  STOCK.def('asia-express', {
    theme: 'asian',
    kind: 'loco',
    power: 'electric',
    title: 'Express electric (Bo-Bo-Bo)',
    gauge: ASIA.GN,
    liveries: {
      blue: { body: 0x1f3f8a, band: 0xe6d9a8, roof: 0x55595c, frame: 0x26282a, trim: 0xd8d8d2, panto: 0x8a8e91 },
      red: { body: 0xb9404a, band: 0xe8e8e2, roof: 0x55595c, frame: 0x26282a, trim: 0xd8d8d2, panto: 0x8a8e91 },
      green: { body: 0x1f4a3a, band: 0xe2c23c, roof: 0x55595c, frame: 0x26282a, trim: 0xd8d8d2, panto: 0x8a8e91 },
      brown: { body: 0x5a3326, band: 0xd9b54a, roof: 0x55595c, frame: 0x26282a, trim: 0xd8d8d2, panto: 0x8a8e91 },
    },
    build(K) {
      const G = ASIA.GN,
        hw = 1.42,
        Y = { f: 1.1, sole: 1.36, b0: 1.5, b1: 2.14, w1: 2.96, cant: 3.42, top: 3.8 },
        ring = K.section({ hw, y0: Y.f, y1: Y.cant, y2: Y.top, ys: [Y.sole, Y.b0, Y.b1, Y.w1], n: 4, pow: 2.4 }),
        NOSE = { ring, hw, XF: 8.2, R: 0.5, nk: 5, wy: Y.b1, rake: 9, bulge: 0.14, chin: 0.1, chinY: Y.sole },
        // (the band of cream is the face's alone: along the sides it is the body's colour)
        XN = PARTS.body(K, {
          ...NOSE,
          screen: 3,
          both: true,
          wrap: 4,
          paint: (z, where) => (z === 2 && where !== 'nose' ? K.ink('body') : paint(K)(z)),
        }),
        XB = XN + 0.06,
        CP = XB + ASIA.CPL,
        lean = PARTS.lean(NOSE);
      for (const s of [-1, 1]) {
        const white = s > 0 ? LAMP.fw : LAMP.rw,
          red = s > 0 ? LAMP.fr : LAMP.rr;
        K.end(s, XN, () => {
          // the lamps, and between them the plate that carries the train's name
          ASIA.lamps(K, white, red, 1.82, 0.56);
          K.ink('trim', KIND.metal).circ(0, 1.82, 0.26, 0.014, 14);
          K.ink('body').circ(0, 1.82, 0.22, 0.02, 14);
          K.ink('band').greek(-0.13, 1.74, 0.26, 0.16, 2, 0.026);
        });
        K.at(K.frame(s * (XN + 0.01 - lean(3.2)), 3.2, 0, (s * Math.PI) / 2), () => PARTS.twin(K, 0, 0, white, 0.065));
        ASIA.end(K, s, XB, 'frame', 0.76, Y.f, 1.3, 0);
        K.at(K.frame(0, 0, 0, s > 0 ? 0 : Math.PI), () => {
          plough(K, XB, 1.2);
          for (const z of [-1, 1]) K.side(z, hw, () => ASIA.cabSide(K, 6.45, Y.sole + 0.02, 2.24, 2.92));
        });
      }
      for (const s of [-1, 1])
        K.side(s, hw, () => {
          // the machine room: a row of louvres with a small window over each, the number
          for (let k = 0; k < 6; k++) {
            const x = -5.0 + k * 2.0;
            K.ribs('body*0.72', 0.07, RIB.y, 1).rect(x - 0.7, 2.0, x + 0.7, 2.5, 0.012);
            K.pane(x - 0.4, 2.62, x + 0.4, 3.0, { mode: GLASS.dark, r: 0.06, frame: 0x1c1d1f, fw: 0.025 });
          }
          K.ink('trim').greek(-0.6, 1.62, 1.2, 0.22, 1, 0.012);
        });
      /* the roof: a diamond pantograph toward each end, the bar between them, a long box of resistors */
      const pA = PARTS.pantoDiamond(K, -5.4, Y.top - 0.03),
        pB = PARTS.pantoDiamond(K, 5.4, Y.top - 0.03);
      K.ribs(0x6a3a2c, 0.06, RIB.y, 1);
      for (const x of [-3.2, 0, 3.2]) K.cyl([x, Y.top - 0.03, 0.5], [x, Y.top + 0.28, 0.5], 0.07, 0.05, 7, true);
      K.ink(0x9a6a48, KIND.metal).tube(
        [
          [-4.8, Y.top + 0.3, 0.5],
          [4.8, Y.top + 0.3, 0.5],
        ],
        0.022,
        4
      );
      K.ribs('roof*0.86', 0.12, RIB.x, 1).slab(-3.6, 3.6, Y.top - 0.08, Y.top + 0.2, -0.7, 0.3, { t: [0.06, 0.08] });
      // three bogies, the middle one under the machine room; an air tank across between them
      K.ink(0x3a3c3e);
      for (const x of [-2.9, 2.9]) K.cyl([x, 0.8, -0.56], [x, 0.8, 0.56], 0.2, 0.2, 8, true);
      for (const x of [-5.8, 0, 5.8]) PARTS.bogieLoco(K, x, G, { axles: 2, wb: 2.6, r: 0.56, leaf: false });
      return {
        couplers: [-CP, CP],
        bogies: [-5.8, 0, 5.8],
        pose(b, st) {
          pA.set(b, st.pantograph);
          pB.set(b, 0);
        },
      };
    },
  });

  /* ---------- the narrow gauge's freight electric: two short units that never part, a cab at each outer end, eight
     axles to climb with a container train; this is one of the two ---------- */
  STOCK.def('asia-twin', {
    theme: 'asian',
    kind: 'loco',
    power: 'electric',
    title: 'Twin-unit freight electric (2 × Bo-Bo)',
    gauge: ASIA.GN,
    unit: [{}, { flip: true }],
    liveries: {
      red: { body: 0xb9302a, band: 0xe8e8e2, roof: 0x55595c, frame: 0x26282a, trim: 0xd8d8d2, panto: 0x8a8e91 },
      blue: { body: 0x23508f, band: 0xe8e8e2, roof: 0x55595c, frame: 0x26282a, trim: 0xd8d8d2, panto: 0x8a8e91 },
      green: { body: 0x2f6b4f, band: 0xe6d9a8, roof: 0x55595c, frame: 0x26282a, trim: 0xd8d8d2, panto: 0x8a8e91 },
    },
    build(K) {
      const G = ASIA.GN,
        hw = 1.4,
        XR = 6.0,
        CP = 6.25,
        Y = { f: 1.1, sole: 1.38, b0: 1.86, b1: 2.14, w1: 2.98, cant: 3.52, top: 3.88 },
        ring = K.section({ hw, y0: Y.f, y1: Y.cant, y2: Y.top, ys: [Y.sole, Y.b0, Y.b1, Y.w1], n: 4, pow: 2.4 }),
        NOSE = { ring, hw, XF: 5.5, XR, R: 0.42, nk: 5, wy: Y.b1, rake: 11, bulge: 0.12, chin: 0.1, chinY: Y.sole },
        XN = PARTS.body(K, {
          ...NOSE,
          screen: 3,
          wrap: 4,
          paint: (z, where) => (where === 'end' && z !== 'roof' && z !== 0 ? K.ink('body*0.9') : paint(K)(z)),
        }),
        lean = PARTS.lean(NOSE);
      K.end(1, XN, () => ASIA.lamps(K, LAMP.fw, LAMP.fr, 1.64, 0.62));
      K.at(K.frame(XN + 0.01 - lean(3.2), 3.2, 0, Math.PI / 2), () => PARTS.twin(K, 0, 0, LAMP.fw, 0.065));
      K.ink('frame').slab(XN - 0.1, XN + 0.06, 0.76, Y.f, -1.3, 1.3);
      PARTS.couplerKnuckle(K, 1, CP, 0.88, 0);
      plough(K, XN + 0.06, 1.2);
      // the inner end: the way through to the other unit, the bar that ties the two
      K.end(-1, XR, () => {
        K.ink(0x121416, KIND.dark).rect(-0.36, 1.36, 0.36, 3.1, 0.01);
        K.ink(0x1c1c1d, KIND.dark);
        K.slab(-0.56, -0.38, 1.3, 3.2, 0, 0.23)
          .slab(0.38, 0.56, 1.3, 3.2, 0, 0.23)
          .slab(-0.56, 0.56, 3.06, 3.24, 0, 0.23);
        K.lamp(-1.05, 1.7, 0.06, 0xff2a1a, LAMP.rr, 1);
        K.lamp(1.05, 1.7, 0.06, 0xff2a1a, LAMP.rr, 1);
      });
      K.ink(0x2b2928).slab(-CP, -XR + 0.4, 0.78, 0.98, -0.1, 0.1);
      for (const s of [-1, 1])
        K.side(s, hw, () => {
          ASIA.cabSide(K, 3.82, Y.sole + 0.02, 2.26, 2.94);
          // the machine room: a grille, two windows, the number on the band
          K.ribs('body*0.7', 0.07, RIB.y, 1).rect(-5.4, 2.36, -2.6, 3.3, 0.012);
          for (const x of [-1.3, 1.5])
            K.pane(x - 0.4, 2.42, x + 0.4, 2.94, { mode: GLASS.dark, r: 0.08, frame: 0x1c1d1f, fw: 0.03 });
          K.ink('body').greek(-0.6, 1.9, 1.3, 0.2, 1, 0.012);
        });
      /* the roof: the pantograph by the inner end, its bar forward, the coolers' fans */
      const p = PARTS.pantoArm(K, -3.6, Y.top - 0.03, 1);
      K.ribs(0xb9b4a6, 0.06, RIB.y, 1);
      for (const x of [-1.6, 1.4]) K.cyl([x, Y.top - 0.03, 0.4], [x, Y.top + 0.28, 0.4], 0.07, 0.05, 7, true);
      K.ink(0x9a6a48, KIND.metal).tube(
        [
          [-3.2, Y.top + 0.28, 0.4],
          [-1.6, Y.top + 0.3, 0.4],
          [1.4, Y.top + 0.3, 0.4],
        ],
        0.022,
        4
      );
      for (const x of [0.0, 2.6]) {
        K.ink(0x1a1b1c, KIND.dark).cyl([x, Y.top - 0.04, -0.3], [x, Y.top + 0.03, -0.3], 0.5, 0.5, 12, true);
        K.ink('roof*0.8').cyl([x, Y.top - 0.14, -0.3], [x, Y.top + 0.08, -0.3], 0.56, 0.54, 12, false);
      }
      K.ink('frame').slab(-0.9, 0.9, 0.36, Y.f, -1.05, 1.05);
      PARTS.bogieLoco(K, -3.3, G, { axles: 2, wb: 2.5, r: 0.56, leaf: false });
      PARTS.bogieLoco(K, 3.3, G, { axles: 2, wb: 2.5, r: 0.56, leaf: false });
      return { couplers: [-CP, CP], bogies: [-3.3, 3.3], pose: (b, st) => p.set(b, st.pantograph) };
    },
  });
})();
