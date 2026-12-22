'use strict';
/* Rolling stock of the Indian theme: broad and bright — blue coaches with a paler band, bars across every open
   window, people standing in the doors; a cattle guard under every locomotive's nose; side buffers and a screw
   coupling on what carries people, the centre coupler on what carries goods, both on the locomotives. Original
   designs after the families that run there — no class, works or railway is copied. Gauge 1676 mm, envelope
   3.4 × 4.7 m. This file: what the theme shares, and its locomotives. */
const IND = { G: 1.676, BUF: 0.62, CPL: 0.45, CY: 1.1 };
(() => {
  const G = IND.G;
  /* a passenger end: the beam whose face is at s · X, its two buffers, the hook and screw link (`both`: the centre
     coupler as well — a locomotive's). The coupling face: X + IND.BUF. */
  IND.end = (K, s, X, col = 'frame', y0 = 0.9, y1 = 1.3, both = false) => {
    K.ink(col).slab(s * X - (s > 0 ? 0.16 : 0), s * X + (s > 0 ? 0 : 0.16), y0, y1, -1.4, 1.4);
    for (const z of [-0.98, 0.98]) PARTS.buffer(K, s, X, z, IND.CY, IND.BUF);
    if (both) PARTS.couplerKnuckle(K, s, X + IND.BUF, IND.CY, 0);
    else PARTS.couplerScrew(K, s, X, IND.CY);
  };
  /* a goods end: the sill and the centre coupler. The coupling face: X + IND.CPL. */
  IND.cbc = (K, s, X, col = 'frame', y0 = 0.9, y1 = 1.28, hw = 1.4) => {
    K.ink(col).slab(s * X - (s > 0 ? 0.14 : 0), s * X + (s > 0 ? 0 : 0.14), y0, y1, -hw, hw);
    PARTS.couplerKnuckle(K, s, X + IND.CPL, IND.CY, 1.25);
  };
  /* the cattle guard under a front beam at +X (in the frame on top): a raked grid of bars */
  IND.guard = (K, X, hw = 1.4, col = 'band') =>
    K.ribs(col, 0.2, RIB.z, 1).plate(
      [
        [X - 0.16, 0.9],
        [X - 0.2, 0.34],
        [X + 0.42, 0.2],
        [X + 0.02, 0.9],
      ],
      -hw,
      hw
    );
  /* the marker lamps of a front (in an `end` frame): white and red at each side */
  IND.lamps = (K, white, red, y, z) => {
    for (const s of [-1, 1]) {
      K.lamp(s * z, y, 0.08, 0xfff1cf, white, 0.9, 0.014);
      K.lamp(s * (z - 0.22), y, 0.065, 0xff2a1a, red, 1, 0.014);
    }
  };
  /* someone standing at (x, y) on a side wall, leaning out of it (in a `side` frame); `sit`: sitting on the step */
  IND.SHIRTS = [0xd9d6cc, 0xc0392b, 0x2a7fc0, 0xe2b72c, 0x3a7a4c, 0xd97a2c, 0x8f2f6a, 0x6fa3d8];
  IND.person = (K, x, y, col, sit = false) => {
    const z = sit ? 0.2 : 0.14;
    K.ink(0x2c2e36);
    if (sit)
      K.slab(x - 0.12, x + 0.12, y - 0.42, y + 0.02, z + 0.02, z + 0.2).slab(
        x - 0.12,
        x + 0.12,
        y,
        y + 0.14,
        z - 0.16,
        z + 0.2
      );
    else K.slab(x - 0.11, x + 0.11, y, y + 0.8, z - 0.1, z + 0.08);
    const t = sit ? y + 0.14 : y + 0.8;
    K.ink(col).slab(x - 0.17, x + 0.17, t, t + 0.56, z - 0.12, z + 0.1);
    K.ink(0x8a5a3a).cyl([x, t + 0.58, z], [x, t + 0.8, z], 0.1, 0.09, 6, true);
    K.ink(0x1c1a19).cyl([x, t + 0.74, z - 0.01], [x, t + 0.82, z - 0.01], 0.105, 0.08, 6, true);
  };
  const paint = K => z => {
    if (z === 'roof') K.ink('roof');
    else if (z === 'floor' || z === 0) K.ink('frame');
    else if (z === 2) K.ink('band');
    else K.ink('body');
  };
  const cabSide = (K, x0, yd, y0, y1) => {
    const d1 = x0 + 0.62,
      w0 = d1 + 0.2;
    K.ink('body*0.95').rect(x0, yd, d1, y1 + 0.1, 0.012);
    K.pane(x0 + 0.1, y0 + 0.05, d1 - 0.1, y1 - 0.05, {
      mode: GLASS.cab,
      r: 0.05,
      frame: 0x1c1d1f,
      fw: 0.025,
      off: 0.014,
    });
    K.pane(w0, y0, w0 + 0.9, y1, { mode: GLASS.cab, r: 0.07, frame: 0x1c1d1f, fw: 0.03 });
    K.ink('trim', KIND.metal);
    PARTS.grab(K, x0 - 0.09, yd + 0.15, yd + 1.3);
    PARTS.grab(K, d1 + 0.09, yd + 0.15, yd + 1.3);
    K.ink('frame');
    for (const y of [0.56, 0.92]) K.slab(x0 - 0.03, d1 + 0.03, y, y + 0.05, -0.22, 0.06);
  };

  /* ---------- the passenger electric: six axles on the broad gauge, a sloping cab at each end, a band of colour
     along the foot of a pale body ---------- */
  STOCK.def('ind-electric', {
    theme: 'indian',
    kind: 'loco',
    power: 'electric',
    title: 'Passenger electric (Co-Co)',
    gauge: G,
    liveries: {
      white: { body: 0xe6e4dc, band: 0xb9302a, roof: 0x6a6e72, frame: 0x26282a, trim: 0xd8d8d2, panto: 0x8a8e91 },
      red: { body: 0xb9302a, band: 0xe6dcc0, roof: 0x6a6e72, frame: 0x26282a, trim: 0xd8d8d2, panto: 0x8a8e91 },
      green: { body: 0x2f7a4a, band: 0xe6c84a, roof: 0x6a6e72, frame: 0x26282a, trim: 0xd8d8d2, panto: 0x8a8e91 },
      blue: { body: 0x2f4f8f, band: 0x9cc4e8, roof: 0x6a6e72, frame: 0x26282a, trim: 0xd8d8d2, panto: 0x8a8e91 },
    },
    build(K) {
      const hw = 1.56,
        Y = { f: 1.25, sole: 1.5, b0: 1.62, b1: 2.3, w1: 3.2, cant: 3.8, top: 4.2 },
        ring = K.section({ hw, y0: Y.f, y1: Y.cant, y2: Y.top, ys: [Y.sole, Y.b0, Y.b1, Y.w1], n: 5, pow: 2.3 }),
        NOSE = { ring, hw, XF: 9.1, R: 0.6, nk: 5, wy: Y.b1, rake: 13, bulge: 0.2, chin: 0.1, chinY: Y.sole },
        XN = PARTS.body(K, { ...NOSE, screen: 3, both: true, wrap: 4, paint: paint(K) }),
        XB = XN + 0.08,
        CP = XB + IND.BUF,
        lean = PARTS.lean(NOSE);
      for (const s of [-1, 1]) {
        const white = s > 0 ? LAMP.fw : LAMP.rw,
          red = s > 0 ? LAMP.fr : LAMP.rr;
        K.end(s, XN, () => {
          IND.lamps(K, white, red, 1.96, 0.72);
          K.ink('body').greek(-0.3, 1.86, 0.6, 0.2, 1, 0.014);
        });
        // the headlight in its box over the windscreen
        K.at(K.frame(s * (XN + 0.01 - lean(3.5)), 3.5, 0, (s * Math.PI) / 2), () => {
          K.ink('body*0.9').slab(-0.3, 0.3, -0.16, 0.16, -0.1, 0.02);
          PARTS.twin(K, 0, 0, white, 0.08);
        });
        IND.end(K, s, XB, 'frame', 0.9, Y.f, true);
        K.at(K.frame(0, 0, 0, s > 0 ? 0 : Math.PI), () => {
          IND.guard(K, XB, 1.4);
          for (const z of [-1, 1]) K.side(z, hw, () => cabSide(K, 7.2, Y.sole + 0.02, 2.46, 3.14));
        });
      }
      for (const s of [-1, 1])
        K.side(s, hw, () => {
          // the machine room: louvred panels under the eaves, small windows between them, the number
          for (let k = 0; k < 6; k++) {
            const x = -5.5 + k * 2.2;
            K.ribs('body*0.74', 0.07, RIB.y, 1).rect(x - 0.8, 3.22, x + 0.8, 3.7, 0.012);
            if (k % 2 === 0)
              K.pane(x + 0.7, 2.62, x + 1.5, 3.08, { mode: GLASS.dark, r: 0.08, frame: 0x1c1d1f, fw: 0.03 });
          }
          K.ink('band').greek(-0.9, 2.5, 1.8, 0.3, 1, 0.012);
        });
      /* the roof: a pantograph toward each end, the bar between them, two long hoods */
      const pA = PARTS.pantoArm(K, -6.0, Y.top - 0.03, -1),
        pB = PARTS.pantoArm(K, 6.0, Y.top - 0.03, 1);
      K.ribs(0xb9b4a6, 0.06, RIB.y, 1);
      for (const x of [-4.0, 0, 4.0]) K.cyl([x, Y.top - 0.03, 0.44], [x, Y.top + 0.3, 0.44], 0.07, 0.05, 7, true);
      K.ink(0x9a6a48, KIND.metal).tube(
        [
          [-5.4, Y.top + 0.3, 0.44],
          [-4.0, Y.top + 0.32, 0.44],
          [4.0, Y.top + 0.32, 0.44],
          [5.4, Y.top + 0.3, 0.44],
        ],
        0.022,
        4
      );
      K.ribs('roof*0.88', 0.09, RIB.x, 1);
      for (const x of [-2.0, 2.0]) K.slab(x - 1.5, x + 1.5, Y.top - 0.1, Y.top + 0.2, -0.76, 0.3, { t: [0.05, 0.08] });
      K.ink('frame').slab(-2.0, 2.0, 0.36, Y.f, -1.25, 1.25);
      K.ribs(0x33363a, 0.16, RIB.x, 1);
      K.sym(() => K.slab(-1.7, 1.7, 0.46, 1.1, 1.25, 1.35));
      PARTS.bogieLoco(K, -5.3, G, { wb: 2.05, leaf: false });
      PARTS.bogieLoco(K, 5.3, G, { wb: 2.05, leaf: false });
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

  /* ---------- the diesel: a long round-topped hood, the cab near one end with a short hood ahead of it, walkways
     and rails all round; six axles ---------- */
  STOCK.def('ind-diesel', {
    theme: 'indian',
    kind: 'loco',
    power: 'diesel',
    title: 'Long-hood diesel (Co-Co)',
    gauge: G,
    liveries: {
      orange: { body: 0xd9701c, band: 0xece4c8, roof: 0x55595c, frame: 0x26282a, trim: 0xe8e8e0 },
      blue: { body: 0x2a5f9e, band: 0xece4c8, roof: 0x55595c, frame: 0x26282a, trim: 0xe8e8e0 },
      maroon: { body: 0x6e2a22, band: 0xe6c84a, roof: 0x55595c, frame: 0x26282a, trim: 0xe8e8e0 },
      green: { body: 0x2f7a4a, band: 0xe6c84a, roof: 0x55595c, frame: 0x26282a, trim: 0xe8e8e0 },
    },
    build(K) {
      const XD = 8.1,
        CP = XD + IND.BUF,
        hw = 1.5,
        D = 1.62,
        HW = 0.98,
        CW = 1.48,
        XL = -7.6,
        XC0 = 3.3,
        XC1 = 5.4,
        XS = 7.5,
        ink = (z, end) => {
          if (z === 'roof') K.ink('roof');
          else if (z === 'floor') K.ink('frame');
          else if (z === 1) K.ink('band');
          else K.ink(end ? 'body*0.95' : 'body');
        },
        long = K.section({ hw: HW, y0: D, y1: 3.3, y2: 3.92, ys: [2.3, 2.56], n: 5, pow: 2 }),
        short = K.section({ hw: HW, y0: D, y1: 2.92, y2: 3.4, ys: [2.3, 2.56], n: 5, pow: 2 }),
        cab = K.section({ hw: CW, y0: D, y1: 3.76, y2: 4.2, ys: [2.3, 2.56], n: 5, pow: 2.1 });
      K.ink('frame').slab(-XD, XD, 1.32, D, -hw, hw);
      PARTS.hood(K, long, XL, XC0, ink);
      PARTS.hood(K, cab, XC0, XC1, ink);
      PARTS.hood(K, short, XC1, XS, ink);
      for (const s of [-1, 1]) {
        K.side(s, HW, () => {
          // the long hood: the radiator's shutters at its far end, a door to every cylinder, air filters by the cab
          K.ribs(0x1d1f21, 0.09, RIB.y, 1).rect(-7.4, 1.8, -5.6, 3.16, 0.012);
          K.ink('body*0.95');
          for (let k = 0; k < 8; k++) {
            const x = -5.3 + k * 0.84;
            K.rect(x, D + 0.1, x + 0.78, 2.26, 0.012).rect(x, 2.6, x + 0.78, 3.2, 0.012);
          }
          K.ribs(0x26282a, 0.07, RIB.y, 1).rect(1.6, 2.62, 3.1, 3.18, 0.012);
          // the short hood: two doors
          K.ink('body*0.95')
            .rect(5.6, D + 0.1, 6.4, 2.26, 0.012)
            .rect(6.5, D + 0.1, 7.3, 2.26, 0.012);
        });
        K.side(s, CW, () => {
          K.pane(3.6, 2.9, 4.4, 3.62, { mode: GLASS.cab, r: 0.05, frame: 0x1c1d1f, fw: 0.03 });
          K.pane(4.5, 2.9, 5.2, 3.62, { mode: GLASS.cab, r: 0.05, frame: 0x1c1d1f, fw: 0.03 });
          K.ink('trim').greek(3.8, 1.8, 1.2, 0.34, 1, 0.012);
        });
      }
      // the cab's ends: a window each side of the hood, and one over the short hood; its door beside the long one
      K.at(K.frame(XC1, 0, 0, Math.PI / 2), () => {
        for (const z of [-1, 1])
          K.pane(z * 1.2 - 0.2, 2.9, z * 1.2 + 0.2, 3.62, { mode: GLASS.cab, r: 0.04, frame: 0x1c1d1f, fw: 0.025 });
        K.pane(-0.8, 3.44, 0.8, 3.7, { mode: GLASS.cab, r: 0.04, frame: 0x1c1d1f, fw: 0.025 });
      });
      K.at(K.frame(XC0, 0, 0, -Math.PI / 2), () => {
        for (const z of [-1, 1]) {
          K.ink('body*0.93').rect(z * 1.22 - 0.24, D + 0.02, z * 1.22 + 0.24, 3.5, 0.012);
          K.pane(z * 1.22 - 0.16, 2.9, z * 1.22 + 0.16, 3.42, {
            mode: GLASS.cab,
            r: 0.04,
            frame: 0x1c1d1f,
            fw: 0.025,
            off: 0.014,
          });
        }
      });
      // a round headlight at the top of each hood's end, the marker lamps under it
      PARTS.headlight(K, XS - 0.22, 3.14, LAMP.fw, 'body', 0.17);
      K.at(K.frame(0, 0, 0, Math.PI), () => PARTS.headlight(K, -XL - 0.22, 3.62, LAMP.rw, 'body', 0.17));
      K.end(1, XS, () => IND.lamps(K, LAMP.fw, LAMP.fr, 2.42, 0.7));
      K.end(-1, -XL, () => IND.lamps(K, LAMP.rw, LAMP.rr, 2.42, 0.7));
      /* on the hoods: the radiator's fan, two stacks, hatches; a horn on the cab */
      K.ink(0x1a1b1c, KIND.dark).cyl([-6.5, 3.9, 0], [-6.5, 3.96, 0], 0.6, 0.6, 12, true);
      K.ink('roof*0.8').cyl([-6.5, 3.7, 0], [-6.5, 4.0, 0], 0.68, 0.66, 12, false);
      for (const x of [-1.6, 0.2]) {
        K.ink(0x242424).cyl([x, 3.86, 0], [x, 4.26, 0], 0.13, 0.15, 8, false);
        K.ink(0x0c0c0c, KIND.dark).cyl([x, 4.25, 0], [x, 4.26, 0], 0.12, 0.12, 8, true);
      }
      K.ink('roof*0.9');
      for (const x of [-4.2, -3.0]) K.slab(x - 0.45, x + 0.45, 3.84, 3.98, -0.4, 0.4);
      K.ink(0xc9cccd, KIND.metal);
      for (const z of [-0.25, 0.25]) K.cyl([4.7, 4.22, z], [5.1, 4.28, z], 0.03, 0.07, 6, true);
      for (const s of [-1, 1]) {
        IND.end(K, s, XD, 'band', 0.9, 1.32, true);
        K.at(K.frame(0, 0, 0, s > 0 ? 0 : Math.PI), () => {
          IND.guard(K, XD, 1.4, 'frame');
          K.sym(() => {
            K.ink('frame');
            for (const y of [0.5, 0.86, 1.22]) K.slab(XD - 0.8, XD - 0.3, y, y + 0.05, 1.16, 1.52);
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
        PARTS.handrail(K, -XD + 0.9, XC0 - 0.2, D, hw - 0.04);
        PARTS.handrail(K, XC1 + 0.2, XD - 0.9, D, hw - 0.04);
      });
      // the fuel tank between the bogies, the battery boxes over it
      K.ink('frame');
      PARTS.tank(K, -1.7, 1.7, 0.86, 0, 0.5, 12);
      K.sym(() => K.slab(-1.5, 1.5, 0.92, 1.32, 0.72, 1.3));
      PARTS.bogieLoco(K, -4.9, G, { wb: 1.9, r: 0.55 });
      PARTS.bogieLoco(K, 4.9, G, { wb: 1.9, r: 0.55 });
      return { couplers: [-CP, CP], bogies: [-4.9, 4.9], smoke: [-1.6, 4.3, 0] };
    },
  });
})();
