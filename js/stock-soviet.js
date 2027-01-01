'use strict';
/* Rolling stock of the Soviet / 1520 mm theme: heavy and long, green, ribbed, red pantographs. Original designs after
   the families that ran there — no class, works or operator is copied. Gauge 1520 mm, envelope 3.4 × 5.3 m. */
const SOV = { G: 1.52 };
(() => {
  const G = SOV.G;
  // what a passenger train's locomotive wears
  const PASS = {
    green: {
      body: 0x245a3e,
      band: 0xe6d9a4,
      roof: 0x7f8386,
      frame: 0x242627,
      ends: 0xb12c23,
      trim: 0xcfd2d2,
      panto: 0x9d2f25,
    },
    blue: {
      body: 0x234f86,
      band: 0xe9e4d2,
      roof: 0x7b8085,
      frame: 0x242627,
      ends: 0xb12c23,
      trim: 0xcfd2d2,
      panto: 0x9d2f25,
    },
    red: {
      body: 0x8f2a25,
      band: 0xe8d28a,
      roof: 0x6f7477,
      frame: 0x242627,
      ends: 0x2a2c2e,
      trim: 0xd6d2c4,
      panto: 0x9d2f25,
    },
    grey: {
      body: 0xa4a9ac,
      band: 0xc23a2a,
      roof: 0x5f6468,
      frame: 0x242627,
      ends: 0xc23a2a,
      trim: 0xe2e4e4,
      panto: 0x7c8084,
    },
  };

  /* ---------- the passenger electric: one body on two three-axle bogies, a rounded cab at each end ---------- */
  STOCK.def('sov-electric', {
    theme: 'soviet',
    kind: 'loco',
    power: 'electric',
    title: 'Passenger electric (Co-Co)',
    gauge: G,
    liveries: PASS,
    build(K) {
      const hw = 1.5,
        XF = 7.9,
        R = 0.7,
        XN = XF + R,
        CP = 9.3,
        NK = 5,
        Y = { f: 1.2, sole: 1.5, b0: 2.0, b1: 2.26, w0: 2.62, w1: 3.5, cant: 3.78, top: 4.28 },
        RAKE = Math.tan((12 * Math.PI) / 180),
        ring = K.section({ hw, y0: Y.f, y1: Y.cant, y2: Y.top, ys: [Y.sole, Y.b0, Y.b1, Y.w0, Y.w1], n: 5, pow: 2.2 });
      /* the body: the nose turns in over a quarter circle in plan, and above the waist leans back as it turns */
      const nose = (s, k) => {
        const th = ((k / NK) * Math.PI) / 2,
          zs = (hw - R * (1 - Math.cos(th))) / hw;
        return ring.map(([y, z]) => [
          s * (XF + R * Math.sin(th) - Math.max(0, y - Y.w0) * RAKE * Math.sin(th)),
          y,
          z * zs,
        ]);
      };
      const st = [];
      for (let k = NK; k >= 0; k--) st.push({ pts: nose(-1, k) });
      for (let k = 0; k <= NK; k++) st.push({ pts: nose(1, k) });
      const zoneInk = z => {
        if (z === 'roof') K.ink('roof');
        else if (z === 'floor' || z === 0) K.ink('frame');
        else if (z === 2) K.ink('band');
        else K.ink('body');
      };
      K.loft(st, {
        crease: 32,
        cell(i, j) {
          const z = ring.zone(j);
          // the windscreen runs round the corners
          if (z === 4 && (i <= 2 || i >= 2 * NK - 2)) K.glass(GLASS.cab, Y.w0);
          else zoneInk(z);
        },
      });
      for (const s of [-1, 1])
        K.capSym(nose(s, NK), [s, 0, 0], [0, 0.05, 0.47, 0.53, 0.95, 1], {
          cell(k, c) {
            const z = k < ring.length / 2 - 1 && k < 6 ? ring.zone(k) : 'roof';
            if (z === 4 && (c === 1 || c === 3)) K.glass(GLASS.cab, Y.w0);
            else zoneInk(z);
          },
        });

      /* each end, written once and turned round */
      for (const s of [-1, 1])
        K.at(K.frame(0, 0, 0, s > 0 ? 0 : Math.PI), () => {
          const white = s > 0 ? LAMP.fw : LAMP.rw,
            red = s > 0 ? LAMP.fr : LAMP.rr;
          // the headlight in its housing on the brow
          K.at([XN - 0.36, 3.97, 0], () => {
            K.ink('body').lathe(
              [
                [-0.3, 0],
                [-0.3, 0.2],
                [0.0, 0.27],
                [0.3, 0.27],
                [0.32, 0.22],
              ],
              12
            );
            K.at(K.frame(0.3, 0, 0, Math.PI / 2), () => {
              K.ink(0x1b1d20, KIND.dark).circ(0, 0, 0.25, 0, 12);
              K.lampInk(0xfff1cf, white, 1.6).circ(0, 0, 0.2, 0.012, 12);
            });
          });
          K.end(1, XN, () => {
            // marker lights, the wings on the nose, the number's plate
            for (const z of [-1, 1]) {
              K.lamp(z * 0.5, 1.78, 0.085, 0xfff1cf, white, 0.8, 0.02);
              K.lamp(z * 0.27, 1.78, 0.07, 0xff2a1a, red, 1, 0.02);
            }
            K.ink('band');
            K.poly(
              [
                [-0.8, 2.0],
                [0, 1.5],
                [0, 1.64],
                [-0.62, 2.0],
              ],
              0.012
            );
            K.poly(
              [
                [0.8, 2.0],
                [0.62, 2.0],
                [0, 1.64],
                [0, 1.5],
              ],
              0.012
            );
            K.ink(0xe9e7de).rect(-0.3, 2.34, 0.3, 2.52, 0.012);
            K.ink(0x2a2a2a).greek(-0.24, 2.38, 0.48, 0.1, 1, 0.02);
          });
          // the buffer beam, buffers, coupler, the plough under it
          K.ink('ends').slab(XN - 0.25, XN + 0.18, 0.92, 1.36, -1.42, 1.42);
          for (const z of [-0.89, 0.89]) PARTS.buffer(K, 1, XN + 0.18, z, 1.06, 0.47);
          K.ink('ends*0.7').plate(
            [
              [XN - 0.2, 0.92],
              [XN - 0.2, 0.26],
              [XN + 0.32, 0.2],
              [XN + 0.16, 0.92],
            ],
            -1.32,
            1.32
          );
          // horns on the roof behind the brow
          K.ink(0xb9bbb8, KIND.metal);
          for (const z of [-0.55, 0.55]) K.cyl([XF - 0.5, 4.2, z], [XF - 0.05, 4.24, z], 0.03, 0.06, 6, true);
        });
      PARTS.couplerSA3(K, 1, CP);
      PARTS.couplerSA3(K, -1, CP);

      /* the sides: the machine room's windows and louvres, the cab's door and window at each end */
      for (const s of [-1, 1])
        K.side(s, hw, () => {
          for (const x of [-4.3, -1.45, 1.45, 4.3])
            K.pane(x - 0.42, 2.72, x + 0.42, 3.32, { mode: GLASS.dark, r: 0.12, frame: 'trim', fw: 0.035 });
          K.ribs('body*0.72', 0.075, RIB.y, 1);
          for (const [a, b] of [
            [-5.7, -3.4],
            [-2.9, -0.25],
            [0.25, 2.9],
            [3.4, 5.7],
          ])
            K.rect(a, 3.5, b, 3.72, 0.012);
          // a moulding under the band, a plate with the number
          K.ink('trim').rect(-XF, 1.97, XF, 2.0, 0.012);
          for (const e of [-1, 1]) {
            const d0 = e > 0 ? 6.15 : -6.8,
              d1 = d0 + 0.65,
              w0 = e > 0 ? 6.98 : -7.72,
              w1 = w0 + 0.74;
            K.ink('body*0.93').rect(d0, 1.52, d1, 3.46, 0.012);
            K.ink('frame')
              .rect(d0 - 0.02, 1.5, d0, 3.48, 0.014)
              .rect(d1, 1.5, d1 + 0.02, 3.48, 0.014);
            K.pane(d0 + 0.13, 2.74, d1 - 0.13, 3.3, { mode: GLASS.cab, r: 0.08, frame: 'trim', fw: 0.03, off: 0.014 });
            K.pane(w0, 2.72, w1, 3.42, { mode: GLASS.cab, r: 0.1, frame: 'trim', fw: 0.035 });
            K.ink('trim', KIND.metal);
            PARTS.grab(K, d0 - 0.1, 1.7, 3.0);
            PARTS.grab(K, d1 + 0.1, 1.7, 3.0);
            // the steps down from the door
            K.ink('frame');
            for (const y of [0.52, 0.86, 1.2]) K.slab(d0 - 0.04, d1 + 0.04, y, y + 0.05, -0.2, 0.07);
            K.ink(0xe9e7de).rect(w0 + 0.08, 2.32, w1 - 0.08, 2.5, 0.012);
            K.ink(0x2a2a2a).greek(w0 + 0.14, 2.36, 0.46, 0.1, 1, 0.02);
          }
        });

      /* the roof: the resistors' hood with its fans, the pantographs and what joins them */
      K.ribs('roof*0.92', 0.1, RIB.x, 1).slab(-2.7, 2.7, 4.18, 4.6, -0.78, 0.78, { t: [0.06, 0.1] });
      K.ink(0x1a1b1c, KIND.dark);
      for (const x of [-1.8, 0, 1.8]) K.cyl([x, 4.6, 0], [x, 4.63, 0], 0.46, 0.46, 12, true);
      K.ink('roof*0.8');
      for (const x of [-1.8, 0, 1.8]) K.cyl([x, 4.58, 0], [x, 4.66, 0], 0.5, 0.5, 12, false);
      const pA = PARTS.pantoDiamond(K, -4.75, 4.27),
        pB = PARTS.pantoDiamond(K, 4.75, 4.27);
      for (const s of [-1, 1]) {
        K.ribs(0x6a3a2c, 0.07, RIB.y, 1).cyl([s * 3.3, 4.26, 0.5], [s * 3.3, 4.56, 0.5], 0.07, 0.05, 7, true);
        K.ink(0x9a6a48, KIND.metal).tube(
          [
            [s * 4.3, 4.58, 0.52],
            [s * 3.3, 4.58, 0.5],
            [s * 2.68, 4.5, 0.5],
          ],
          0.025,
          4
        );
      }
      /* under the floor between the bogies: the battery boxes and two air tanks */
      K.ink('frame').slab(-1.12, 1.12, 0.36, 1.22, -1.2, 1.2);
      K.ink(0x2f3133);
      PARTS.tank(K, -1.05, 1.05, 0.6, 1.3, 0.2);
      PARTS.tank(K, -1.05, 1.05, 0.6, -1.3, 0.2);
      PARTS.bogieLoco(K, -4.6, G, { spokes: 10 });
      PARTS.bogieLoco(K, 4.6, G, { spokes: 10 });
      return {
        couplers: [-CP, CP],
        bogies: [-4.6, 4.6],
        /* under way the rear pantograph is the one at the wire */
        pose(b, st) {
          pA.set(b, st.pantograph);
          pB.set(b, 0);
        },
      };
    },
  });

  /* ---------- what the theme's locomotives share ---------- */
  SOV.headlight = PARTS.headlight;
  /* what a freight locomotive carries below its nose at +XN (in the frame on top): the beam with its lamps, the
     plough, a step each side */
  SOV.frontGear = (K, XN, white, red) => {
    K.ink('ends').slab(XN - 0.3, XN + 0.14, 0.94, 1.4, -1.45, 1.45);
    K.end(1, XN + 0.14, () => {
      for (const z of [-1, 1]) {
        K.lamp(z * 1.05, 1.18, 0.09, 0xfff1cf, white, 0.8, 0.012);
        K.lamp(z * 0.8, 1.18, 0.07, 0xff2a1a, red, 1, 0.012);
      }
    });
    K.ink('ends*0.7').plate(
      [
        [XN - 0.25, 0.94],
        [XN - 0.25, 0.26],
        [XN + 0.3, 0.2],
        [XN + 0.12, 0.94],
      ],
      -1.34,
      1.34
    );
  };
  /* a gangway's rubber frame and door on a flat end (in an `end` frame), two red lamps */
  SOV.gangway = (K, red, top = 3.3) => {
    K.ink(0x15181a, KIND.dark).rect(-0.4, 1.5, 0.4, top - 0.05, 0.01);
    K.ink(0x1c1c1d, KIND.dark);
    K.slab(-0.6, -0.42, 1.4, top + 0.1, 0, 0.26)
      .slab(0.42, 0.6, 1.4, top + 0.1, 0, 0.26)
      .slab(-0.6, 0.6, top - 0.06, top + 0.12, 0, 0.26);
    K.lamp(-1.15, 1.9, 0.07, 0xff2a1a, red, 1);
    K.lamp(1.15, 1.9, 0.07, 0xff2a1a, red, 1);
  };
  const LOCO = {
    green: {
      body: 0x2c5f45,
      band: 0xe2cf7a,
      roof: 0x6b6f71,
      frame: 0x242627,
      ends: 0xb12c23,
      trim: 0xcfd2d2,
      panto: 0x9d2f25,
    },
    blue: {
      body: 0x2a5a8f,
      band: 0xe9e4d2,
      roof: 0x6b6f71,
      frame: 0x242627,
      ends: 0xb12c23,
      trim: 0xcfd2d2,
      panto: 0x9d2f25,
    },
    red: {
      body: 0x8a2e28,
      band: 0xe8d28a,
      roof: 0x5f6468,
      frame: 0x242627,
      ends: 0x2a2c2e,
      trim: 0xd6d2c4,
      panto: 0x9d2f25,
    },
    grey: {
      body: 0x9da2a5,
      band: 0xc23a2a,
      roof: 0x5f6468,
      frame: 0x242627,
      ends: 0xc23a2a,
      trim: 0xe2e4e4,
      panto: 0x7c8084,
    },
  };
  /* a cab's door and side window on a side wall, the door behind the window (x0: the door's rear edge) */
  function cabSide(K, x0, yd, y0, y1) {
    const d1 = x0 + 0.62,
      w0 = d1 + 0.2,
      w1 = w0 + 0.76;
    K.ink('body*0.93').rect(x0, yd, d1, y1 + 0.06, 0.012);
    K.ink('frame')
      .rect(x0 - 0.02, yd - 0.02, x0, y1 + 0.08, 0.014)
      .rect(d1, yd - 0.02, d1 + 0.02, y1 + 0.08, 0.014);
    K.pane(x0 + 0.12, y0 + 0.02, d1 - 0.12, y1 - 0.1, {
      mode: GLASS.cab,
      r: 0.08,
      frame: 'trim',
      fw: 0.03,
      off: 0.014,
    });
    K.pane(w0, y0, w1, y1, { mode: GLASS.cab, r: 0.1, frame: 'trim', fw: 0.035 });
    K.ink('trim', KIND.metal);
    PARTS.grab(K, x0 - 0.1, yd + 0.2, yd + 1.5);
    PARTS.grab(K, d1 + 0.1, yd + 0.2, yd + 1.5);
    K.ink('frame');
    for (const y of [0.52, 0.86, 1.2]) K.slab(x0 - 0.04, d1 + 0.04, y, y + 0.05, -0.2, 0.07);
    K.ink(0xe9e7de).rect(w0 + 0.1, y0 - 0.42, w1 - 0.1, y0 - 0.24, 0.012);
    K.ink(0x2a2a2a).greek(w0 + 0.16, y0 - 0.38, 0.44, 0.1, 1, 0.02);
  }

  /* ---------- the passenger diesel: one long body on two three-axle bogies, higher than the electric and smooth; the
     windscreen in a black mask, the radiators behind the rear cab under two big fans ---------- */
  STOCK.def('sov-diesel', {
    theme: 'soviet',
    kind: 'loco',
    power: 'diesel',
    title: 'Passenger diesel (Co-Co)',
    gauge: G,
    liveries: PASS,
    build(K) {
      const hw = 1.53,
        XF = 9.4,
        CP = 10.62,
        Y = { f: 1.22, sole: 1.5, b0: 2.24, b1: 2.58, w1: 3.5, cant: 3.94, top: 4.48 },
        ring = K.section({ hw, y0: Y.f, y1: Y.cant, y2: Y.top, ys: [Y.sole, Y.b0, Y.b1, Y.w1], n: 5, pow: 2.3 }),
        XN = PARTS.body(K, {
          ring,
          hw,
          XF,
          R: 0.6,
          wy: Y.b1,
          rake: 17,
          bulge: 0.12,
          chin: 0.1,
          chinY: Y.sole,
          screen: 3,
          both: true,
          paint(z, where) {
            if (z === 'roof') K.ink('roof');
            else if (z === 'floor' || z === 0) K.ink('frame');
            else if (z === 2) K.ink('band');
            else if (z === 3 && where === 'nose') K.ink(0x15181a, KIND.dark);
            else K.ink('body');
          },
        });
      /* each end, written once and turned round */
      for (const e of [1, -1])
        K.at(K.frame(0, 0, 0, e > 0 ? 0 : Math.PI), () => {
          const white = e > 0 ? LAMP.fw : LAMP.rw,
            red = e > 0 ? LAMP.fr : LAMP.rr;
          SOV.headlight(K, XN - 0.76, 4.18, white);
          K.end(1, XN, () => {
            // the lamps in a dark bezel each side, a line under the band, the number's plate
            for (const z of [-1, 1]) {
              K.ink(0x15181a, KIND.dark).rect(z * 0.74 - 0.3, 1.72, z * 0.74 + 0.3, 1.98, 0.012);
              K.lamp(z * 0.88, 1.85, 0.09, 0xfff1cf, white, 0.8, 0.024);
              K.lamp(z * 0.62, 1.85, 0.07, 0xff2a1a, red, 1, 0.024);
            }
            K.ink('trim').rect(-0.9, 2.14, 0.9, 2.18, 0.012);
            K.ink(0xe9e7de).rect(-0.3, 1.76, 0.3, 1.94, 0.012);
            K.ink(0x2a2a2a).greek(-0.24, 1.8, 0.48, 0.1, 1, 0.022);
          });
          // the beam, buffers, the plough, horns behind the brow
          K.ink('ends').slab(XN - 0.25, XN + 0.14, 0.92, 1.36, -1.42, 1.42);
          for (const z of [-0.89, 0.89]) PARTS.buffer(K, 1, XN + 0.14, z, 1.06, 0.46);
          K.ink('ends*0.7').plate(
            [
              [XN - 0.2, 0.92],
              [XN - 0.2, 0.26],
              [XN + 0.3, 0.2],
              [XN + 0.14, 0.92],
            ],
            -1.32,
            1.32
          );
          K.ink(0xb9bbb8, KIND.metal);
          for (const z of [-0.5, 0.5])
            K.cyl([XF - 1.3, Y.top + 0.08, z], [XF - 0.85, Y.top + 0.12, z], 0.03, 0.06, 6, true);
          for (const s of [-1, 1]) K.side(s, hw, () => cabSide(K, 7.62, Y.sole + 0.02, 2.74, 3.44));
        });
      PARTS.couplerSA3(K, 1, CP);
      PARTS.couplerSA3(K, -1, CP);

      for (const s of [-1, 1])
        K.side(s, hw, () => {
          // the engine room's windows, the filters' louvres under the roof and before the front cab
          for (const x of [-2.1, -0.2, 1.7, 3.6])
            K.pane(x - 0.46, 2.78, x + 0.46, 3.34, { mode: GLASS.dark, r: 0.2, frame: 'trim', fw: 0.035 });
          K.ribs('body*0.72', 0.075, RIB.y, 1).rect(-2.7, 3.56, 7.0, 3.82, 0.012).rect(4.7, 2.72, 7.0, 3.42, 0.012);
          // the radiators' shutters, in three leaves
          K.ribs(0x1d1f21, 0.11, RIB.y, 1).rect(-7.1, 2.72, -3.3, 3.84, 0.012);
          K.ink('body*0.85');
          for (const x of [-7.14, -5.84, -4.56, -3.26]) K.slab(x - 0.04, x + 0.04, 2.68, 3.88, 0.012, 0.05);
          // a line under the band, doors to the batteries in the smooth side below it
          K.ink('trim');
          for (const [a, b] of [
            [-XF, -8.28],
            [-7.58, 7.58],
            [8.28, XF],
          ])
            K.rect(a, 2.14, b, 2.18, 0.012);
          K.ink('body*0.93');
          for (const x of [-5.9, -4.6, 4.9, 6.2]) K.rect(x - 0.55, 1.58, x + 0.55, 2.06, 0.012);
        });

      /* the roof: the two fans, hatches over the engine and the exhaust between them, the brake's resistors in a hood */
      for (const x of [-6.2, -4.3]) {
        K.ink(0x1a1b1c, KIND.dark).cyl([x, Y.top - 0.02, 0], [x, Y.top + 0.07, 0], 0.84, 0.84, 16, true);
        K.ink('roof*0.8').cyl([x, Y.top - 0.06, 0], [x, Y.top + 0.14, 0], 0.93, 0.9, 16, false);
      }
      K.ink('roof*0.9');
      for (const x of [-2.2, -0.7, 2.6]) K.slab(x - 0.6, x + 0.6, Y.top - 0.05, Y.top + 0.07, -0.6, 0.6);
      K.ink(0x242424).slab(0.35, 1.45, Y.top - 0.1, Y.top + 0.36, -0.34, 0.34, { t: [0.08, 0.06] });
      K.ink(0x0c0c0c, KIND.dark).slab(0.5, 1.3, Y.top + 0.36, Y.top + 0.37, -0.22, 0.22);
      K.ribs('roof*0.92', 0.1, RIB.x, 1).slab(3.9, 6.7, Y.top - 0.1, Y.top + 0.26, -0.72, 0.72, { t: [0.08, 0.1] });

      /* under the floor: the fuel tank, an air tank each side above it */
      K.ink('frame').slab(-2.2, 2.2, 0.38, 1.24, -1.3, 1.3, { t: [0.1, 0] });
      K.ink(0x2f3133);
      K.sym(() => K.slab(-1.9, 1.9, 0.5, 1.12, 1.3, 1.4));
      K.sym(() => K.ink(0x8d8f90, KIND.metal).at([0, 0, 1.4], () => K.circ(1.5, 0.98, 0.07, 0.004, 8)));
      PARTS.bogieLoco(K, -5.6, G, { wb: 2.05, r: 0.61, leaf: false });
      PARTS.bogieLoco(K, 5.6, G, { wb: 2.05, r: 0.61, leaf: false });
      return { couplers: [-CP, CP], bogies: [-5.6, 5.6], smoke: [0.9, Y.top + 0.4, 0] };
    },
  });

  /* ---------- the freight electric: two sections back to back, each a cab, two bogies, ribbed sides ---------- */
  STOCK.def('sov-freight-electric', {
    theme: 'soviet',
    kind: 'loco',
    power: 'electric',
    title: 'Freight electric (2 × Bo-Bo)',
    gauge: G,
    unit: [{}, { flip: true }],
    liveries: LOCO,
    build(K) {
      const hw = 1.55,
        XF = 7.0,
        XR = 7.75,
        CP = 8.21,
        Y = { f: 1.25, sole: 1.5, r1: 2.42, b1: 2.52, w1: 3.4, cant: 3.78, top: 4.26 },
        ring = K.section({ hw, y0: Y.f, y1: Y.cant, y2: Y.top, ys: [Y.sole, Y.r1, Y.b1, Y.w1], n: 5, pow: 2.2 }),
        XN = PARTS.body(K, {
          ring,
          hw,
          XF,
          XR,
          R: 0.5,
          wy: Y.b1,
          rake: 9,
          screen: 3,
          paint(z, where) {
            if (z === 'roof') K.ink('roof');
            else if (z === 'floor' || z === 0) K.ink('frame');
            else if (z === 2) K.ink('band');
            else if (z === 1 && where === 'side') K.ribs('body', 0.155, RIB.y, 0.85);
            else K.ink(where === 'end' ? 'body*0.9' : 'body');
          },
        });
      SOV.headlight(K, XN - 0.42, 3.95, LAMP.fw);
      SOV.frontGear(K, XN, LAMP.fw, LAMP.fr);
      K.end(1, XN, () => {
        // the wings on the nose, the number's plate
        K.ink('band');
        K.poly(
          [
            [-1.0, 2.42],
            [0, 1.72],
            [0, 1.9],
            [-0.78, 2.42],
          ],
          0.012
        );
        K.poly(
          [
            [1.0, 2.42],
            [0.78, 2.42],
            [0, 1.9],
            [0, 1.72],
          ],
          0.012
        );
        K.ink(0xe9e7de).rect(-0.3, 2.06, 0.3, 2.24, 0.02);
        K.ink(0x2a2a2a).greek(-0.24, 2.1, 0.48, 0.1, 1, 0.03);
      });
      K.end(-1, XR, () => SOV.gangway(K, LAMP.rr));
      K.ink('ends').slab(-XR - 0.12, -XR + 0.2, 0.94, 1.3, -1.42, 1.42);
      PARTS.couplerSA3(K, 1, CP);
      PARTS.couplerSA3(K, -1, CP);
      for (const s of [-1, 1])
        K.side(s, hw, () => {
          // the machine room: small windows between louvred grilles
          for (const x of [-5.6, -2.6, 0.4])
            K.pane(x - 0.33, 2.76, x + 0.33, 3.3, { mode: GLASS.dark, r: 0.1, frame: 'trim', fw: 0.035 });
          K.ribs('body*0.7', 0.075, RIB.y, 1);
          for (const [a, b] of [
            [-7.2, -6.2],
            [-4.9, -3.3],
            [-1.9, -0.3],
            [1.1, 3.9],
          ])
            K.rect(a, 2.66, b, 3.36, 0.012);
          K.rect(-7.2, 3.48, 3.9, 3.7, 0.012);
          cabSide(K, 4.45, Y.sole + 0.02, 2.66, 3.34);
        });
      /* the roof: the pantograph over the cab's end, its breaker and bus on insulators, two air tanks, a hood of
         louvres over the resistors */
      const p = PARTS.pantoDiamond(K, 3.6, Y.top - 0.01);
      K.ribs(0x6a3a2c, 0.07, RIB.y, 1);
      for (const x of [1.6, 0.6, -0.6]) K.cyl([x, Y.top - 0.02, 0.45], [x, Y.top + 0.32, 0.45], 0.07, 0.05, 7, true);
      K.ink(0x9a6a48, KIND.metal).tube(
        [
          [3.1, Y.top + 0.33, 0.52],
          [1.6, Y.top + 0.34, 0.45],
          [-0.6, Y.top + 0.34, 0.45],
        ],
        0.025,
        4
      );
      K.ink(0x8b8f92, KIND.metal).cyl([0.1, Y.top + 0.34, 0.45], [0.1, Y.top + 0.7, 0.2], 0.05, 0.05, 6, true);
      K.ribs('roof*0.9', 0.1, RIB.x, 1).slab(-6.9, -3.2, Y.top - 0.1, Y.top + 0.3, -0.8, 0.8, { t: [0.06, 0.1] });
      K.ink('roof*0.82');
      K.sym(() => PARTS.tank(K, -2.9, -0.9, Y.top + 0.02, 0.62, 0.21));
      // under the floor between the bogies
      K.ink('frame').slab(-1.5, 1.5, 0.4, 1.25, -1.25, 1.25);
      K.ink(0x2f3133);
      K.sym(() => PARTS.tank(K, -1.4, 1.4, 0.62, 1.34, 0.19));
      PARTS.bogieLoco(K, -4.25, G, { axles: 2, wb: 3.0 });
      PARTS.bogieLoco(K, 4.25, G, { axles: 2, wb: 3.0 });
      return {
        couplers: [-CP, CP],
        bogies: [-4.25, 4.25],
        pose: (b, st) => p.set(b, st.pantograph),
      };
    },
  });

  /* ---------- the freight diesel: two sections back to back; a cab, the engine, the radiators at the rear ---------- */
  STOCK.def('sov-freight-diesel', {
    theme: 'soviet',
    kind: 'loco',
    power: 'diesel',
    title: 'Freight diesel (2 × Co-Co)',
    gauge: G,
    unit: [{}, { flip: true }],
    liveries: LOCO,
    build(K) {
      const hw = 1.55,
        XF = 8.05,
        XR = 8.7,
        CP = 9.12,
        Y = { f: 1.3, sole: 1.55, r1: 2.56, b1: 2.68, w1: 3.56, cant: 4.02, top: 4.42 },
        ring = K.section({ hw, y0: Y.f, y1: Y.cant, y2: Y.top, ys: [Y.sole, Y.r1, Y.b1, Y.w1], n: 4, pow: 2.6 }),
        XN = PARTS.body(K, {
          ring,
          hw,
          XF,
          XR,
          R: 0.42,
          wy: Y.b1,
          rake: 11,
          screen: 3,
          paint(z, where) {
            if (z === 'roof') K.ink('roof');
            else if (z === 'floor' || z === 0) K.ink('frame');
            else if (z === 2) K.ink('band');
            else if (z === 1 && where === 'side') K.ribs('body', 0.17, RIB.y, 0.8);
            else K.ink(where === 'end' ? 'body*0.9' : 'body');
          },
        });
      SOV.headlight(K, XN - 0.48, 4.12, LAMP.fw);
      SOV.frontGear(K, XN, LAMP.fw, LAMP.fr);
      K.end(1, XN, () => {
        K.ink('band').rect(-1.1, 1.75, 1.1, 1.95, 0.012);
        K.ink(0xe9e7de).rect(-0.3, 2.12, 0.3, 2.3, 0.02);
        K.ink(0x2a2a2a).greek(-0.24, 2.16, 0.48, 0.1, 1, 0.03);
      });
      K.end(-1, XR, () => SOV.gangway(K, LAMP.rr, 3.4));
      K.ink('ends').slab(-XR - 0.12, -XR + 0.2, 0.94, 1.35, -1.42, 1.42);
      PARTS.couplerSA3(K, 1, CP);
      PARTS.couplerSA3(K, -1, CP);
      for (const s of [-1, 1])
        K.side(s, hw, () => {
          // the engine room: doors and small windows; the radiators' shutters fill the rear third
          for (const x of [-2.9, -0.6, 1.7, 4.0]) {
            K.ink('body*0.94').rect(x - 0.42, Y.b1 + 0.03, x + 0.42, 3.5, 0.012);
            K.pane(x - 0.24, 2.9, x + 0.24, 3.36, { mode: GLASS.dark, r: 0.08, frame: 'trim', fw: 0.03, off: 0.014 });
          }
          K.ribs(0x1d1f21, 0.11, RIB.y, 1).rect(-8.3, 2.78, -4.2, 3.92, 0.012);
          K.ink('body*0.85');
          for (const x of [-8.34, -6.95, -5.6, -4.24]) K.slab(x - 0.04, x + 0.04, 2.74, 3.96, 0.012, 0.05);
          K.ribs('body*0.72', 0.075, RIB.y, 1).rect(-3.6, 3.66, 4.6, 3.9, 0.012);
          cabSide(K, 5.45, Y.sole + 0.02, 2.8, 3.5);
        });
      /* the roof: two fans over the radiators, the exhaust, hatches over the engine */
      for (const x of [-7.3, -5.4]) {
        K.ink(0x1a1b1c, KIND.dark).cyl([x, Y.top - 0.02, 0], [x, Y.top + 0.05, 0], 0.78, 0.78, 14, true);
        K.ink('roof*0.8').cyl([x, Y.top - 0.04, 0], [x, Y.top + 0.1, 0], 0.86, 0.84, 14, false);
      }
      K.ink(0x242424).slab(0.6, 1.5, Y.top - 0.1, Y.top + 0.42, -0.3, 0.3, { t: [0.06, 0.05] });
      K.ink(0x0c0c0c, KIND.dark).slab(0.72, 1.38, Y.top + 0.42, Y.top + 0.43, -0.2, 0.2);
      K.ink('roof*0.9');
      for (const x of [-2.6, -0.9, 3.0]) K.slab(x - 0.6, x + 0.6, Y.top - 0.04, Y.top + 0.06, -0.55, 0.55);
      K.ink(0xb9bbb8, KIND.metal);
      for (const z of [-0.5, 0.5]) K.cyl([XF - 1.2, Y.top + 0.1, z], [XF - 0.75, Y.top + 0.14, z], 0.03, 0.06, 6, true);
      // the fuel tank between the bogies, the batteries beside it
      K.ink('frame').slab(-1.85, 1.85, 0.42, 1.3, -1.3, 1.3, { t: [0, 0] });
      K.ink(0x2f3133);
      K.sym(() => K.slab(-1.7, 1.7, 0.5, 1.2, 1.3, 1.42));
      K.sym(() => K.ink(0x8d8f90, KIND.metal).at([0, 0, 1.42], () => K.circ(1.2, 1.05, 0.07, 0.004, 8)));
      PARTS.bogieLoco(K, -4.95, G, { wb: 1.85, r: 0.525 });
      PARTS.bogieLoco(K, 4.95, G, { wb: 1.85, r: 0.525 });
      return { couplers: [-CP, CP], bogies: [-4.95, 4.95], smoke: [1.05, Y.top + 0.45, 0] };
    },
  });

  /* ---------- the shunter: a long and a short hood either side of a tall cab, a walkway all round ---------- */
  STOCK.def('sov-shunter', {
    theme: 'soviet',
    kind: 'loco',
    power: 'diesel',
    title: 'Shunter (Co-Co)',
    gauge: G,
    liveries: {
      green: { body: 0x2f6247, band: 0xe0c040, roof: 0x6b6f71, frame: 0x2a2c2d, ends: 0xb12c23, trim: 0xd8d8d0 },
      blue: { body: 0x2b5a94, band: 0xe0c040, roof: 0x6b6f71, frame: 0x2a2c2d, ends: 0xb12c23, trim: 0xd8d8d0 },
      orange: { body: 0xc8641e, band: 0x2a2c2d, roof: 0x5f6468, frame: 0x2a2c2d, ends: 0xb12c23, trim: 0xe4e4dc },
    },
    build(K) {
      const XD = 8.15,
        CP = 8.62,
        hw = 1.55,
        D = 1.52,
        HW = 0.98,
        zone = (ring, extra) => (i, j) => {
          const z = ring.zone(j);
          if (z === 'roof') K.ink('roof');
          else if (z === 'floor') K.ink('frame');
          else if (z === 1) K.ink('band');
          else if (extra && extra(z)) return true;
          else K.ink('body');
          return true;
        },
        endInk = ring => ({
          cell: k => (K.ink(k < ring.sides ? (ring.zone(k) === 1 ? 'band' : 'body*0.94') : 'roof'), true),
        });
      // the frame: a deck from end to end
      K.ink('frame').slab(-XD, XD, 1.28, D, -hw, hw);
      /* the long hood over the engine, the short one over the batteries, the cab between them */
      const long = K.section({ hw: HW, y0: D, y1: 3.2, y2: 3.46, ys: [2.3, 2.42], n: 3, pow: 2.4 }),
        short = K.section({ hw: HW, y0: D, y1: 2.95, y2: 3.18, ys: [2.3, 2.42], n: 3, pow: 2.4 }),
        cab = K.section({ hw, y0: D, y1: 4.1, y2: 4.42, ys: [2.3, 2.42], n: 4, pow: 2.2 }),
        hood = (ring, x0, x1) => {
          K.loft(
            [
              { x: x0, ring },
              { x: x1, ring },
            ],
            { crease: 30, cell: zone(ring) }
          );
          for (const [x, d] of [
            [x0, -1],
            [x1, 1],
          ])
            K.capSym(
              ring.map(([y, z]) => [x, y, z]),
              [d, 0, 0],
              [0, 1],
              endInk(ring)
            );
        };
      hood(long, -1.5, 7.25);
      hood(short, -7.25, -4.3);
      hood(cab, -4.3, -1.5);
      K.sym(() => {
        // the long hood's doors, the radiator's grille at its front end; the short hood's doors
        K.at([0, 0, HW], () => {
          K.ink('body*0.93');
          for (let k = 0; k < 5; k++)
            K.rect(-1.2 + k * 1.3, D + 0.1, -0.1 + k * 1.3, 2.27, 0.012).rect(
              -1.2 + k * 1.3,
              2.45,
              -0.1 + k * 1.3,
              3.12,
              0.012
            );
          K.ribs(0x1d1f21, 0.09, RIB.y, 1).rect(5.55, 2.5, 7.1, 3.14, 0.012);
          K.ink('body*0.93');
          for (let k = 0; k < 2; k++)
            K.rect(-7.0 + k * 1.3, D + 0.1, -5.9 + k * 1.3, 2.27, 0.012).rect(
              -7.0 + k * 1.3,
              2.45,
              -5.9 + k * 1.3,
              2.86,
              0.012
            );
          K.ink('trim', KIND.metal);
          for (let k = 0; k < 5; k++) PARTS.grab(K, -0.25 + k * 1.3, 2.0, 2.24, 0.05, 0.014);
        });
        // the cab: two windows a side, the number's plate under them
        K.at([0, 0, hw], () => {
          K.pane(-4.05, 2.92, -3.02, 3.84, { mode: GLASS.cab, r: 0.08, frame: 'trim', fw: 0.035 });
          K.pane(-2.82, 2.92, -1.75, 3.84, { mode: GLASS.cab, r: 0.08, frame: 'trim', fw: 0.035 });
          K.ink(0xe9e7de).rect(-3.3, 2.52, -2.5, 2.72, 0.012);
          K.ink(0x2a2a2a).greek(-3.22, 2.57, 0.64, 0.1, 1, 0.02);
        });
      });
      // the cab's end walls: a window each side of the hood and one over it
      for (const [x, d, top] of [
        [-1.5, 1, 3.46],
        [-4.3, -1, 3.18],
      ])
        K.at(K.frame(x, 0, 0, (d * Math.PI) / 2), () => {
          for (const s of [-1, 1])
            K.pane(s * 1.23 - 0.2, 2.92, s * 1.23 + 0.2, 3.84, { mode: GLASS.cab, r: 0.06, frame: 'trim', fw: 0.03 });
          K.pane(-0.9, top + 0.1, 0.9, 3.86, { mode: GLASS.cab, r: 0.06, frame: 'trim', fw: 0.03 });
          // the door out onto the walkway
          K.ink('body*0.9').rect(1.02, D + 0.04, 1.46, 2.9, 0.012);
        });
      /* on the hoods: the radiator's fan, the exhaust, hatches; a headlight and markers at each end */
      K.ink(0x1a1b1c, KIND.dark).cyl([6.3, 3.44, 0], [6.3, 3.5, 0], 0.62, 0.62, 12, true);
      K.ink('roof*0.8').cyl([6.3, 3.42, 0], [6.3, 3.54, 0], 0.7, 0.68, 12, false);
      K.ink(0x242424).cyl([2.4, 3.4, 0], [2.4, 3.95, 0], 0.17, 0.2, 8, false);
      K.ink(0x0c0c0c, KIND.dark).cyl([2.4, 3.94, 0], [2.4, 3.95, 0], 0.16, 0.16, 8, true);
      K.ink('roof*0.9');
      for (const x of [0.2, 4.2]) K.slab(x - 0.5, x + 0.5, 3.42, 3.52, -0.45, 0.45);
      K.ink(0xb9bbb8, KIND.metal).cyl([-2.2, 4.44, 0.4], [-1.75, 4.48, 0.4], 0.03, 0.06, 6, true);
      for (const s of [-1, 1])
        K.at(K.frame(0, 0, 0, s > 0 ? 0 : Math.PI), () => {
          const white = s > 0 ? LAMP.fw : LAMP.rw,
            red = s > 0 ? LAMP.fr : LAMP.rr,
            top = s > 0 ? 3.2 : 2.95;
          K.end(1, 7.25, () => {
            K.lamp(0, top - 0.22, 0.17, 0xfff1cf, white, 1.5, 0.02);
            K.ink(0xe9e7de).rect(-0.3, 1.9, 0.3, 2.08, 0.012);
            K.ink(0x2a2a2a).greek(-0.24, 1.94, 0.48, 0.1, 1, 0.02);
          });
          // the end: the beam in warning stripes, its lamps, buffers, steps at the corners, a rail across
          K.ink('ends').slab(XD - 0.12, XD + 0.14, 0.92, D, -1.5, 1.5);
          K.end(1, XD + 0.14, () => {
            for (const z of [-1, 1]) {
              K.lamp(z * 1.1, 1.3, 0.085, 0xfff1cf, white, 0.8, 0.012);
              K.lamp(z * 0.86, 1.3, 0.07, 0xff2a1a, red, 1, 0.012);
            }
          });
          for (const z of [-0.89, 0.89]) PARTS.buffer(K, 1, XD + 0.14, z, 1.06, 0.4);
          K.sym(() => {
            K.ink('frame');
            for (const y of [0.5, 0.9]) K.slab(XD - 0.75, XD - 0.2, y, y + 0.05, 1.2, 1.56);
          });
          K.ink('trim', KIND.metal).tube(
            [
              [XD - 0.05, D, -1.5],
              [XD - 0.05, D + 1.0, -1.5],
              [XD - 0.05, D + 1.0, 1.5],
              [XD - 0.05, D, 1.5],
            ],
            0.02,
            4
          );
        });
      // the handrails along both walkways: stanchions and a rail
      K.ink('trim', KIND.metal);
      K.sym(() => {
        for (const [a, b] of [
          [-7.4, -4.45],
          [-1.35, 7.4],
        ]) {
          K.tube(
            [
              [a, D + 1.0, hw - 0.04],
              [b, D + 1.0, hw - 0.04],
            ],
            0.02,
            4
          );
          for (let x = a; x <= b + 0.01; x += (b - a) / Math.round((b - a) / 1.5))
            K.tube(
              [
                [x, D, hw - 0.04],
                [x, D + 1.0, hw - 0.04],
              ],
              0.018,
              4
            );
        }
      });
      PARTS.couplerSA3(K, 1, CP);
      PARTS.couplerSA3(K, -1, CP);
      // the fuel tank under the middle, an air tank each side of it
      K.ink('frame').slab(-1.7, 1.7, 0.45, 1.28, -1.1, 1.1);
      K.ink(0x2f3133);
      K.sym(() => PARTS.tank(K, -1.6, 1.6, 0.95, 1.3, 0.2));
      PARTS.bogieLoco(K, -4.9, G, { wb: 2.0, r: 0.525 });
      PARTS.bogieLoco(K, 4.9, G, { wb: 2.0, r: 0.525 });
      return { couplers: [-CP, CP], bogies: [-4.9, 4.9], smoke: [2.4, 4.0, 0] };
    },
  });
})();
