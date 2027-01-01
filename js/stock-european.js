'use strict';
/* Rolling stock of the European / 1435 mm theme: short, clean and **round** — a roof that starts right over the
   windows and comes over in one curve, fronts that turn in over a wide radius; bands of colour along smooth sides,
   buffers and a screw coupling at every end, single-arm pantographs. Original designs after the families that run there — no class, works
   or operator is copied. Gauge 1435 mm, envelope 3.15 × 4.7 m. This file: what the theme shares, and its locomotives. */
const EUR = { G: 1.435, BUF: 0.62 };
(() => {
  const G = EUR.G;

  /* an end: the buffer beam whose face is at s · X, its two buffers, the hook and screw link. A vehicle's coupling
     face is its buffers' faces: X + EUR.BUF. */
  EUR.end = (K, s, X, col = 'frame', y0 = 0.86, y1 = 1.24) => {
    K.ink(col).slab(s * X - (s > 0 ? 0.16 : 0), s * X + (s > 0 ? 0 : 0.16), y0, y1, -1.36, 1.36);
    for (const z of [-0.875, 0.875]) PARTS.buffer(K, s, X, z, 1.04, EUR.BUF, true);
    PARTS.couplerScrew(K, s, X);
  };
  /* the lamps of a front (in an `end` frame): white and red low at each side, a third white one at (0, top) */
  EUR.lamps = (K, white, red, y, top, z = 1.02) => {
    for (const s of [-1, 1]) {
      K.lamp(s * z, y, 0.085, 0xfff1cf, white, 0.9, 0.014);
      K.lamp(s * (z - 0.22), y, 0.065, 0xff2a1a, red, 1, 0.014);
    }
    if (top) K.lamp(0, top, 0.08, 0xfff1cf, white, 0.9, 0.014);
  };
  /* the lamps of a rounded front: white and red low at each corner, each on a facet of the nose that PARTS.body
     turned (N: { XF, R, hw, nk }; kw, kr: which facets, counted from the side) */
  EUR.cornerLamps = (K, s, N, white, red, y, kw, kr) => {
    const d = Math.PI / 2 / N.nk,
      rr = N.R * Math.cos(d / 2);
    for (const zs of [-1, 1])
      for (const [k, r, col, ch, gain] of [
        [kw, 0.085, 0xfff1cf, white, 0.9],
        [kr, 0.065, 0xff2a1a, red, 1],
      ]) {
        const th = (k + 0.5) * d;
        K.at(
          K.frame(
            s * (N.XF + rr * Math.sin(th)),
            y,
            zs * (N.hw - N.R + rr * Math.cos(th)),
            Math.atan2(s * Math.sin(th), zs * Math.cos(th))
          ),
          () => K.lamp(0, 0, r, col, ch, gain, 0.014)
        );
      }
  };
  /* a cab's door and side window on a side wall (the door behind the window; x0 the door's rear edge) */
  EUR.cabSide = (K, x0, yd, y0, y1) => {
    const d1 = x0 + 0.6,
      w0 = d1 + 0.18,
      w1 = w0 + 0.8;
    K.ink('body*0.95').rect(x0, yd, d1, y1 + 0.1, 0.012);
    K.ink('frame')
      .rect(x0 - 0.015, yd, x0, y1 + 0.1, 0.014)
      .rect(d1, yd, d1 + 0.015, y1 + 0.1, 0.014);
    K.pane(x0 + 0.1, y0 + 0.05, d1 - 0.1, y1 - 0.05, {
      mode: GLASS.cab,
      r: 0.06,
      frame: 0x1c1d1f,
      fw: 0.025,
      off: 0.014,
    });
    K.pane(w0, y0, w1, y1, { mode: GLASS.cab, r: 0.08, frame: 0x1c1d1f, fw: 0.03 });
    K.ink('trim', KIND.metal);
    PARTS.grab(K, x0 - 0.09, yd + 0.15, yd + 1.3);
    PARTS.grab(K, d1 + 0.09, yd + 0.15, yd + 1.3);
    K.ink('frame');
    for (const y of [0.5, 0.84]) K.slab(x0 - 0.03, d1 + 0.03, y, y + 0.05, -0.22, 0.06);
  };
  const LOCO = {
    red: { body: 0xb9261f, band: 0xe4e4de, roof: 0x55595c, frame: 0x2a2c2e, trim: 0xd0d2d2, panto: 0x8a8e91 },
    blue: { body: 0x1f4e8c, band: 0xf0c020, roof: 0x55595c, frame: 0x2a2c2e, trim: 0xd0d2d2, panto: 0x8a8e91 },
    white: { body: 0xe2e4e3, band: 0xb9261f, roof: 0x6a6e71, frame: 0x2a2c2e, trim: 0xb0b3b4, panto: 0x8a8e91 },
    green: { body: 0x1f5b3f, band: 0xe0c040, roof: 0x55595c, frame: 0x2a2c2e, trim: 0xd0d2d2, panto: 0x8a8e91 },
    silver: { body: 0x9ea3a6, band: 0x2a2c2e, roof: 0x4c5053, frame: 0x2a2c2e, trim: 0xd8dada, panto: 0x8a8e91 },
  };
  const paint = (K, ribs) => (z, where) => {
    if (z === 'roof') K.ink('roof');
    else if (z === 'floor' || z === 0) K.ink('frame');
    else if (z === 2) K.ink('band');
    else if (ribs && z === 4 && where === 'side') K.ribs('body', 0.11, RIB.y, 0.7);
    else K.ink('body');
  };

  /* ---------- the universal electric: four axles, a round sloping cab at each end, two pantographs ---------- */
  STOCK.def('eur-electric', {
    theme: 'european',
    kind: 'loco',
    power: 'electric',
    title: 'Mixed-traffic electric (Bo-Bo)',
    gauge: G,
    liveries: LOCO,
    build(K) {
      const hw = 1.5,
        Y = { f: 1.15, sole: 1.45, b0: 2.0, b1: 2.15, w1: 3.2, cant: 3.36, top: 4.06 },
        ring = K.section({ hw, y0: Y.f, y1: Y.cant, y2: Y.top, ys: [Y.sole, Y.b0, Y.b1, Y.w1], n: 6, pow: 2 }),
        // (a round face: the front turns in over almost the whole half-width, leans back and curves on into the roof)
        NOSE = { ring, hw, XF: 7.35, R: 1.25, nk: 8, wy: Y.b1, rake: 16, bulge: 0.5, chin: 0.2, chinY: Y.sole },
        XN = PARTS.body(K, {
          ...NOSE,
          screen: 3,
          both: true,
          wrap: 4,
          cols: [0, 0.06, 0.94, 1],
          paint: paint(K),
        }),
        XB = XN + 0.1;
      for (const s of [-1, 1]) {
        const white = s > 0 ? LAMP.fw : LAMP.rw,
          red = s > 0 ? LAMP.fr : LAMP.rr;
        EUR.cornerLamps(K, s, NOSE, white, red, 1.72, 4, 6);
        // the third lamp over the windscreen, where the front leans back
        K.at(K.frame(s * (XN + 0.01 - PARTS.lean(NOSE)(3.44)), 3.44, 0, (s * Math.PI) / 2), () =>
          K.lamp(0, 0, 0.08, 0xfff1cf, white, 0.9, 0.03)
        );
        EUR.end(K, s, XB);
        // the frame under the cab that carries the beam (it hung in the air: the user, 2026-12-23)
        K.at(K.frame(0, 0, 0, s > 0 ? 0 : Math.PI), () =>
          K.ink('frame').plate(
            [
              [7.55, Y.f + 0.04],
              [7.55, 0.74],
              [7.9, 0.5],
              [XB - 0.1, 0.5],
              [XB - 0.1, Y.f + 0.04],
            ],
            -1.24,
            1.24
          )
        );
        // a small plough under the beam
        K.at(K.frame(0, 0, 0, s > 0 ? 0 : Math.PI), () =>
          K.ink('frame').plate(
            [
              [XB - 0.16, 0.86],
              [XB - 0.16, 0.3],
              [XB + 0.12, 0.24],
              [XB, 0.86],
            ],
            -1.3,
            1.3
          )
        );
      }
      for (const s of [-1, 1])
        K.side(s, hw, () => {
          // grilles under the eaves, the number, a cab's door and window at each end
          K.ribs('body*0.72', 0.06, RIB.y, 1);
          for (const x of [-4.55, -1.5, 1.5, 4.55]) K.rect(x - 1.0, 2.86, x + 1.0, 3.3, 0.012);
          K.ink('band').greek(-0.9, 2.4, 1.8, 0.34, 2, 0.012);
          EUR.cabSide(K, 5.7, Y.sole + 0.02, 2.36, 3.14);
        });
      // (the rear cab's door and window: the same, turned round — on each side)
      K.at(K.frame(0, 0, 0, Math.PI), () => {
        for (const s of [-1, 1]) K.side(s, hw, () => EUR.cabSide(K, 5.7, Y.sole + 0.02, 2.36, 3.14));
      });
      /* the roof: a pantograph toward each end, the knees to the middle; three hoods, the breaker on its insulator,
         a cooler over each cab */
      const pA = PARTS.pantoArm(K, -5.2, Y.top - 0.04, -1),
        pB = PARTS.pantoArm(K, 5.2, Y.top - 0.04, 1);
      K.ribs('roof*0.88', 0.09, RIB.x, 1);
      for (const x of [-2.5, 0, 2.5])
        K.slab(x - 1.1, x + 1.1, Y.top - 0.2, Y.top + 0.22, -0.8, 0.8, { t: [0.05, 0.14] });
      K.ribs(0xb9b4a6, 0.06, RIB.y, 1);
      for (const x of [-3.95, 3.95]) K.cyl([x, Y.top - 0.05, 0.4], [x, Y.top + 0.3, 0.4], 0.07, 0.05, 7, true);
      K.ink(0x9a6a48, KIND.metal).tube(
        [
          [-4.8, Y.top + 0.3, 0.4],
          [-3.95, Y.top + 0.32, 0.4],
          [3.95, Y.top + 0.32, 0.4],
          [4.8, Y.top + 0.3, 0.4],
        ],
        0.022,
        4
      );
      K.ink('roof*0.8');
      for (const x of [-6.5, 6.5]) K.slab(x - 0.5, x + 0.5, Y.top - 0.2, Y.top + 0.08, -0.66, 0.66, { t: [0.06, 0.1] });
      // the transformer between the bogies
      K.ink('frame').slab(-2.3, 2.3, 0.32, Y.f, -1.2, 1.2);
      K.ribs(0x33363a, 0.16, RIB.x, 1);
      K.sym(() => K.slab(-2.0, 2.0, 0.42, 1.05, 1.2, 1.3));
      PARTS.bogieLoco(K, -5.2, G, { axles: 2, wb: 3.0, leaf: false });
      PARTS.bogieLoco(K, 5.2, G, { axles: 2, wb: 3.0, leaf: false });
      const CP = XB + EUR.BUF;
      return {
        couplers: [-CP, CP],
        bogies: [-5.2, 5.2],
        pose(b, st) {
          pA.set(b, st.pantograph);
          pB.set(b, 0);
        },
      };
    },
  });

  /* ---------- the freight diesel: a long narrow body on two three-axle bogies, a round cab at each end ---------- */
  STOCK.def('eur-diesel', {
    theme: 'european',
    kind: 'loco',
    power: 'diesel',
    title: 'Freight diesel (Co-Co)',
    gauge: G,
    liveries: LOCO,
    build(K) {
      const hw = 1.38,
        Y = { f: 1.25, sole: 1.5, b0: 2.2, b1: 2.34, w1: 3.14, cant: 3.4, top: 3.96 },
        ring = K.section({ hw, y0: Y.f, y1: Y.cant, y2: Y.top, ys: [Y.sole, Y.b0, Y.b1, Y.w1], n: 6, pow: 2 }),
        NOSE = { ring, hw, XF: 9.07, R: 1.0, nk: 7, wy: Y.b1, rake: 8, bulge: 0.36, chin: 0.16, chinY: Y.sole },
        XN = PARTS.body(K, {
          ...NOSE,
          screen: 3,
          both: true,
          wrap: 4,
          cols: [0, 0.04, 0.46, 0.54, 0.96, 1],
          paint: paint(K, true),
        }),
        XB = XN + 0.12;
      for (const s of [-1, 1]) {
        const white = s > 0 ? LAMP.fw : LAMP.rw,
          red = s > 0 ? LAMP.fr : LAMP.rr;
        EUR.cornerLamps(K, s, NOSE, white, red, 1.75, 4, 6);
        K.end(s, XN, () => {
          K.ink('band').rect(-0.32, 1.66, 0.32, 1.84, 0.014);
          K.ink(0x2a2a2a).greek(-0.26, 1.7, 0.52, 0.1, 1, 0.022);
        });
        K.at(K.frame(s * (XN + 0.01 - PARTS.lean(NOSE)(3.36)), 3.36, 0, (s * Math.PI) / 2), () =>
          K.lamp(0, 0, 0.1, 0xfff1cf, white, 1.2, 0.03)
        );
        EUR.end(K, s, XB);
        K.at(K.frame(0, 0, 0, s > 0 ? 0 : Math.PI), () => {
          // the frame under the cab that carries the beam (as the electric's: it hung in the air)
          K.ink('frame').plate(
            [
              [7.4, Y.f + 0.04],
              [7.4, 1.08],
              [9.0, 1.08],
              [9.04, 0.55],
              [XB - 0.1, 0.5],
              [XB - 0.1, Y.f + 0.04],
            ],
            -1.2,
            1.2
          );
          K.ink('frame').plate(
            [
              [XB - 0.16, 0.86],
              [XB - 0.16, 0.3],
              [XB + 0.12, 0.24],
              [XB, 0.86],
            ],
            -1.25,
            1.25
          );
          // the cab's door and window, on each side
          for (const z of [-1, 1]) K.side(z, hw, () => EUR.cabSide(K, 7.45, Y.sole + 0.02, 2.44, 3.08));
        });
      }
      for (const s of [-1, 1])
        K.side(s, hw, () => {
          // the engine room's doors; the radiators' grilles at the rear; a row of small grilles along the top
          K.ink('body*0.95');
          for (const x of [-1.6, 0.4, 2.4, 4.4, 6.2]) K.rect(x - 0.42, Y.b1 + 0.04, x + 0.42, 3.1, 0.012);
          K.ribs(0x1d1f21, 0.1, RIB.y, 1).rect(-7.3, 2.42, -2.9, 3.3, 0.012);
          K.ink('body*0.85');
          for (const x of [-7.34, -5.86, -4.38, -2.9]) K.slab(x - 0.035, x + 0.035, 2.38, 3.34, 0.012, 0.045);
          K.ink('band').greek(2.2, 1.72, 1.7, 0.3, 2, 0.012);
        });
      /* the roof: two fans over the radiators, the silencer, hatches */
      for (const x of [-6.2, -4.1]) {
        K.ink(0x1a1b1c, KIND.dark).cyl([x, Y.top - 0.02, 0], [x, Y.top + 0.04, 0], 0.74, 0.74, 14, true);
        K.ink('roof*0.8').cyl([x, Y.top - 0.22, 0], [x, Y.top + 0.09, 0], 0.82, 0.8, 14, false);
      }
      K.ink(0x3a3c3e).slab(-0.9, 1.9, Y.top - 0.1, Y.top + 0.3, -0.5, 0.5, { t: [0.12, 0.1] });
      K.ink(0x0c0c0c, KIND.dark).slab(1.2, 1.6, Y.top + 0.3, Y.top + 0.31, -0.2, 0.2);
      K.ink('roof*0.9');
      for (const x of [3.6, 5.6]) K.slab(x - 0.7, x + 0.7, Y.top - 0.08, Y.top + 0.06, -0.55, 0.55);
      // the fuel tank between the bogies, the battery boxes beside it
      K.ink('frame');
      PARTS.tank(K, -2.9, 2.9, 0.78, 0, 0.56, 12);
      K.sym(() => K.slab(-2.4, -0.6, 0.6, Y.f, 0.75, 1.3).slab(0.6, 2.4, 0.6, Y.f, 0.75, 1.3));
      PARTS.bogieLoco(K, -6.4, G, { wb: 2.05, r: 0.535, leaf: false });
      PARTS.bogieLoco(K, 6.4, G, { wb: 2.05, r: 0.535, leaf: false });
      const CP = XB + EUR.BUF;
      return { couplers: [-CP, CP], bogies: [-6.4, 6.4], smoke: [1.4, Y.top + 0.34, 0] };
    },
  });

  /* ---------- the passenger diesel: four axles, shorter than the freight one and as wide as the electric; a broad band
     round it under the windows that comes to a point on each nose, a windscreen of two panes, one great fan ---------- */
  STOCK.def('eur-pass-diesel', {
    theme: 'european',
    kind: 'loco',
    power: 'diesel',
    title: 'Passenger diesel (B-B)',
    gauge: G,
    liveries: LOCO,
    build(K) {
      const hw = 1.47,
        Y = { f: 1.18, sole: 1.45, b0: 1.96, b1: 2.3, w1: 3.16, cant: 3.38, top: 4.04 },
        ring = K.section({ hw, y0: Y.f, y1: Y.cant, y2: Y.top, ys: [Y.sole, Y.b0, Y.b1, Y.w1], n: 6, pow: 2 }),
        NOSE = { ring, hw, XF: 7.2, R: 1.15, nk: 8, wy: Y.b1, rake: 12, bulge: 0.42, chin: 0.18, chinY: Y.sole },
        lean = PARTS.lean(NOSE),
        XN = PARTS.body(K, {
          ...NOSE,
          screen: 3,
          both: true,
          wrap: 4,
          cols: [0, 0.04, 0.47, 0.53, 0.96, 1],
          paint: paint(K),
        }),
        XB = XN + 0.1;
      for (const e of [1, -1])
        K.at(K.frame(0, 0, 0, e > 0 ? 0 : Math.PI), () => {
          const white = e > 0 ? LAMP.fw : LAMP.rw,
            red = e > 0 ? LAMP.fr : LAMP.rr;
          EUR.cornerLamps(K, 1, NOSE, white, red, 1.68, 4, 6);
          // the third lamp over the windscreen, a visor under it; the band comes to a point, the number on it
          K.at(K.frame(XN + 0.01 - lean(3.5), 3.5, 0, Math.PI / 2), () =>
            K.lamp(0, 0, 0.1, 0xfff1cf, white, 1.1, 0.03)
          );
          K.end(1, XN, () => {
            K.ink('band').poly(
              [
                [-0.62, Y.b0 + 0.01],
                [0, 1.56],
                [0.62, Y.b0 + 0.01],
              ],
              0.012
            );
            K.ink('body').greek(-0.3, 2.06, 0.6, 0.15, 1, 0.014);
          });
          EUR.end(K, 1, XB);
          // the frame under the cab that carries the beam, a small plough
          K.ink('frame').plate(
            [
              [7.2, Y.f + 0.04],
              [7.2, 0.76],
              [7.6, 0.5],
              [XB - 0.1, 0.5],
              [XB - 0.1, Y.f + 0.04],
            ],
            -1.22,
            1.22
          );
          K.plate(
            [
              [XB - 0.16, 0.86],
              [XB - 0.16, 0.3],
              [XB + 0.12, 0.24],
              [XB, 0.86],
            ],
            -1.28,
            1.28
          );
          for (const z of [-1, 1]) K.side(z, hw, () => EUR.cabSide(K, 5.6, Y.sole + 0.02, 2.46, 3.1));
        });
      for (const s of [-1, 1])
        K.side(s, hw, () => {
          // the engine room's windows, louvres under the eaves, the radiator's shutters behind; lines along the band
          for (const x of [0.1, 1.75, 3.4])
            K.pane(x - 0.5, 2.56, x + 0.5, 3.0, { mode: GLASS.dark, r: 0.12, frame: 'trim', fw: 0.03 });
          K.ribs('body*0.72', 0.06, RIB.y, 1).rect(-0.7, 3.1, 4.9, 3.3, 0.012);
          K.ribs(0x1d1f21, 0.09, RIB.y, 1).rect(-4.7, 2.5, -1.4, 3.3, 0.012);
          K.ink('body*0.85');
          for (const x of [-4.74, -3.05, -1.36]) K.slab(x - 0.035, x + 0.035, 2.46, 3.34, 0.012, 0.045);
          K.ink('trim');
          for (const [a, b] of [
            [-7.2, -6.24],
            [-5.56, 5.56],
            [6.24, 7.2],
          ])
            K.rect(a, Y.b1 + 0.02, b, Y.b1 + 0.05, 0.011).rect(a, Y.b0 - 0.05, b, Y.b0 - 0.02, 0.011);
        });
      /* the roof: the great fan, the silencer with its two pipes, a hatch over the engine, a cooler over each cab */
      K.ink(0x1a1b1c, KIND.dark).cyl([-3.05, Y.top - 0.02, 0], [-3.05, Y.top + 0.07, 0], 0.98, 0.98, 18, true);
      K.ink('roof*0.8').cyl([-3.05, Y.top - 0.26, 0], [-3.05, Y.top + 0.13, 0], 1.07, 1.04, 18, false);
      K.ink(0x3a3c3e).slab(-0.9, 1.3, Y.top - 0.1, Y.top + 0.2, -0.56, 0.56, { t: [0.12, 0.1] });
      K.ink(0x222324, KIND.metal);
      for (const z of [-0.2, 0.2]) K.cyl([0.9, Y.top + 0.15, z], [0.9, Y.top + 0.42, z], 0.13, 0.12, 9, true);
      K.ribs('roof*0.88', 0.09, RIB.x, 1).slab(2.1, 4.3, Y.top - 0.2, Y.top + 0.12, -0.72, 0.72, { t: [0.05, 0.14] });
      K.ink('roof*0.8');
      for (const x of [-6.2, 6.2]) K.slab(x - 0.45, x + 0.45, Y.top - 0.2, Y.top + 0.08, -0.6, 0.6, { t: [0.06, 0.1] });
      // the fuel tank between the bogies, batteries beside it
      K.ink('frame').slab(-2.0, 2.0, 0.42, Y.f, -1.16, 1.16, { t: [0.12, 0.04] });
      K.ink(0x33363a);
      K.sym(() => K.slab(-1.7, -0.1, 0.52, 1.08, 1.16, 1.28).slab(0.1, 1.7, 0.52, 1.08, 1.16, 1.28));
      PARTS.bogieLoco(K, -4.6, G, { axles: 2, wb: 2.8, r: 0.5, leaf: false });
      PARTS.bogieLoco(K, 4.6, G, { axles: 2, wb: 2.8, r: 0.5, leaf: false });
      const CP = XB + EUR.BUF;
      return { couplers: [-CP, CP], bogies: [-4.6, 4.6], smoke: [0.9, Y.top + 0.45, 0] };
    },
  });

  /* ---------- the shunter: four axles, a cab set between a long hood and a short one, walkways round them ---------- */
  STOCK.def('eur-shunter', {
    theme: 'european',
    kind: 'loco',
    power: 'diesel',
    title: 'Shunter (B-B)',
    gauge: G,
    liveries: {
      red: { body: 0xb9261f, band: 0xe4e4de, roof: 0x55595c, frame: 0x2a2c2e, trim: 0xe0e0d8 },
      blue: { body: 0x1f4e8c, band: 0xf0c020, roof: 0x55595c, frame: 0x2a2c2e, trim: 0xe0e0d8 },
      green: { body: 0x1f5b3f, band: 0xe0c040, roof: 0x55595c, frame: 0x2a2c2e, trim: 0xe0e0d8 },
      orange: { body: 0xd0701c, band: 0x2a2c2e, roof: 0x55595c, frame: 0x2a2c2e, trim: 0xe0e0d8 },
    },
    build(K) {
      const XD = 6.55,
        hw = 1.5,
        D = 1.42,
        HW = 0.95,
        ink = (z, end) => {
          if (z === 'roof') K.ink('roof');
          else if (z === 'floor') K.ink('frame');
          else if (z === 1) K.ink('band');
          else K.ink(end ? 'body*0.95' : 'body');
        },
        long = K.section({ hw: HW, y0: D, y1: 2.68, y2: 3.05, ys: [2.2, 2.3], n: 5, pow: 2 }),
        short = K.section({ hw: HW, y0: D, y1: 2.52, y2: 2.88, ys: [2.2, 2.3], n: 5, pow: 2 }),
        cab = K.section({ hw, y0: D, y1: 3.6, y2: 4.1, ys: [2.2, 2.3], n: 6, pow: 2 });
      K.ink('frame').slab(-XD, XD, 1.2, D, -hw, hw);
      PARTS.hood(K, long, -0.3, 5.6, ink);
      PARTS.hood(K, short, -5.6, -2.5, ink);
      PARTS.hood(K, cab, -2.5, -0.3, ink);
      K.sym(() => {
        K.at([0, 0, HW], () => {
          // the hoods' doors and grilles
          K.ink('body*0.94');
          for (let k = 0; k < 4; k++)
            K.rect(0.0 + k * 1.05, 2.34, 0.95 + k * 1.05, 2.64, 0.012).rect(
              0.0 + k * 1.05,
              D + 0.08,
              0.95 + k * 1.05,
              2.16,
              0.012
            );
          K.ribs(0x1d1f21, 0.08, RIB.y, 1).rect(4.3, 2.34, 5.5, 2.64, 0.012);
          K.ink('body*0.94');
          for (let k = 0; k < 2; k++) K.rect(-5.4 + k * 1.4, D + 0.08, -4.1 + k * 1.4, 2.16, 0.012);
          K.ribs(0x1d1f21, 0.08, RIB.y, 1).rect(-5.5, 2.34, -4.5, 2.5, 0.012);
        });
        K.at([0, 0, hw], () => {
          // the cab: its door, a window, the number
          K.ink('body*0.95').rect(-2.42, D + 0.04, -1.86, 3.5, 0.012);
          K.pane(-2.34, 2.56, -1.94, 3.42, { mode: GLASS.cab, r: 0.06, frame: 0x1c1d1f, fw: 0.025, off: 0.014 });
          K.pane(-1.7, 2.56, -0.42, 3.42, { mode: GLASS.cab, r: 0.08, frame: 0x1c1d1f, fw: 0.03 });
          K.ink('band').greek(-1.6, 1.72, 1.1, 0.3, 2, 0.012);
          K.ink('trim', KIND.metal);
          PARTS.grab(K, -2.5, D + 0.2, D + 1.4);
        });
      });
      // the cab's end walls: a window each side of the hood and one over it
      for (const [x, d, top] of [
        [-0.3, 1, 3.05],
        [-2.5, -1, 2.88],
      ])
        K.at(K.frame(x, 0, 0, (d * Math.PI) / 2), () => {
          for (const s of [-1, 1])
            K.pane(s * 1.2 - 0.2, 2.56, s * 1.2 + 0.2, 3.5, { mode: GLASS.cab, r: 0.05, frame: 0x1c1d1f, fw: 0.025 });
          K.pane(-0.85, top + 0.08, 0.85, 3.52, { mode: GLASS.cab, r: 0.05, frame: 0x1c1d1f, fw: 0.025 });
        });
      /* on the hoods: a fan, the exhaust, hatches; at each end a lamp cluster on the hood, the beam, steps, a rail */
      K.ink(0x1a1b1c, KIND.dark).cyl([4.8, 3.03, 0], [4.8, 3.08, 0], 0.55, 0.55, 12, true);
      K.ink('roof*0.8').cyl([4.8, 3.01, 0], [4.8, 3.12, 0], 0.62, 0.6, 12, false);
      K.ink(0x242424).cyl([1.2, 3.0, 0.3], [1.2, 3.5, 0.3], 0.13, 0.15, 8, false);
      K.ink(0x0c0c0c, KIND.dark).cyl([1.2, 3.49, 0.3], [1.2, 3.5, 0.3], 0.12, 0.12, 8, true);
      K.ink('roof*0.9').slab(2.2, 3.4, 3.02, 3.1, -0.45, 0.45);
      K.ink(0xb9bbb8, KIND.metal).cyl([-1.6, 4.1, 0.4], [-1.2, 4.14, 0.4], 0.03, 0.06, 6, true);
      for (const s of [-1, 1]) {
        const white = s > 0 ? LAMP.fw : LAMP.rw,
          red = s > 0 ? LAMP.fr : LAMP.rr,
          top = s > 0 ? 2.78 : 2.62;
        K.end(s, 5.6, () => {
          for (const z of [-1, 1]) {
            K.lamp(z * 0.68, top - 0.25, 0.085, 0xfff1cf, white, 0.9, 0.014);
            K.lamp(z * 0.46, top - 0.25, 0.065, 0xff2a1a, red, 1, 0.014);
          }
          K.lamp(0, top - 0.08, 0.08, 0xfff1cf, white, 0.9, 0.014);
        });
        EUR.end(K, s, XD, 'band', 0.86, D);
        K.at(K.frame(0, 0, 0, s > 0 ? 0 : Math.PI), () => {
          K.sym(() => {
            K.ink('frame');
            for (const y of [0.46, 0.84]) K.slab(XD - 0.7, XD - 0.15, y, y + 0.05, 1.15, 1.52);
          });
          K.ink('trim', KIND.metal).tube(
            [
              [XD - 0.05, D, -1.45],
              [XD - 0.05, D + 1.0, -1.45],
              [XD - 0.05, D + 1.0, 1.45],
              [XD - 0.05, D, 1.45],
            ],
            0.02,
            4
          );
        });
      }
      K.ink('trim', KIND.metal);
      K.sym(() => {
        PARTS.handrail(K, -6.4, -2.65, D, hw - 0.04);
        PARTS.handrail(K, -0.15, 6.4, D, hw - 0.04);
      });
      // the fuel tank under the middle, an air tank each side
      K.ink('frame').slab(-1.5, 1.5, 0.42, 1.2, -1.05, 1.05);
      K.ink(0x2f3133);
      K.sym(() => PARTS.tank(K, -1.4, 1.4, 0.9, 1.24, 0.18));
      PARTS.bogieLoco(K, -3.9, G, { axles: 2, wb: 2.4, r: 0.5, leaf: false });
      PARTS.bogieLoco(K, 3.9, G, { axles: 2, wb: 2.4, r: 0.5, leaf: false });
      const CP = XD + EUR.BUF;
      return { couplers: [-CP, CP], bogies: [-3.9, 3.9], smoke: [1.2, 3.55, 0.3] };
    },
  });
})();
