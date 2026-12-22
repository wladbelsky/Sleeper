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
