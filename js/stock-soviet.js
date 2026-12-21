'use strict';
/* Rolling stock of the Soviet / 1520 mm theme: heavy and long, green, ribbed, red pantographs. Original designs after
   the families that ran there — no class, works or operator is copied. Gauge 1520 mm, envelope 3.4 × 5.3 m. */
(() => {
  const G = 1.52;

  /* ---------- the passenger electric: one body on two three-axle bogies, a rounded cab at each end ---------- */
  STOCK.def('sov-electric', {
    theme: 'soviet',
    kind: 'loco',
    power: 'electric',
    title: 'Passenger electric (Co-Co)',
    gauge: G,
    liveries: {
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
    },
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
      PARTS.bogieLoco3(K, -4.6, G, { spokes: 10 });
      PARTS.bogieLoco3(K, 4.6, G, { spokes: 10 });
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

  /* ---------- the open sleeper: 54 berths behind nine big windows, a vestibule and a lavatory at each end ---------- */
  STOCK.def('sov-sleeper', {
    theme: 'soviet',
    kind: 'pass',
    title: 'Open sleeper',
    gauge: G,
    liveries: {
      green: { body: 0x2e5a44, band: 0xd8c36a, roof: 0x8a8e90, frame: 0x27292a, trim: 0xbfc3c4 },
      blue: { body: 0x27507f, band: 0xe6e0c8, roof: 0x868b8f, frame: 0x27292a, trim: 0xc8cccd },
      maroon: { body: 0x7a2a2a, band: 0xe2c36b, roof: 0x7c7f80, frame: 0x27292a, trim: 0xc9c3b0 },
      grey: { body: 0xb4b8ba, band: 0xb3342b, roof: 0x6a6f73, frame: 0x27292a, trim: 0xe0e2e2 },
    },
    build(K) {
      const X = 11.8,
        CP = 12.27,
        hw = 1.55,
        Y = { f: 1.08, sole: 1.3, r0: 1.44, r1: 2.1, b0: 2.16, b1: 2.25, u0: 3.44, u1: 3.52, cant: 3.72, top: 4.3 },
        ring = K.section({
          hw,
          y0: Y.f,
          y1: Y.cant,
          y2: Y.top,
          ys: [Y.sole, Y.r0, Y.r1, Y.b0, Y.b1, Y.u0, Y.u1],
          n: 6,
          pow: 2.4,
        }),
        doors = [];
      K.loft(
        [
          { x: -X, ring },
          { x: X, ring },
        ],
        {
          crease: 30,
          cell(i, j) {
            const z = ring.zone(j);
            if (z === 'roof') K.ribs('roof', 0.21, RIB.z, 0.55);
            else if (z === 'floor' || z === 0) K.ink('frame');
            else if (z === 2) K.ribs('body', 0.132, RIB.y, 0.8);
            else if (z === 4 || z === 6) K.ink('band');
            else K.ink('body');
          },
        }
      );
      for (const s of [-1, 1])
        K.capSym(
          ring.map(([y, z]) => [s * X, y, z]),
          [s, 0, 0],
          [0, 1],
          { cell: k => (K.ink(k === 0 ? 'frame' : k < 8 ? 'body*0.9' : 'roof'), true) }
        );

      /* the sides: the bay side has nine windows, the corridor side ten */
      for (const s of [-1, 1])
        K.side(s, hw, () => {
          const n = s > 0 ? 9 : 10,
            pitch = s > 0 ? 1.9 : 1.75;
          for (let k = 0; k < n; k++) {
            const x = (k - (n - 1) / 2) * pitch;
            K.pane(x - 0.55, 2.42, x + 0.55, 3.32, { r: 0.1, frame: 'trim', fw: 0.035 });
            // the top of every other window opens: its bar
            if (k % 2 === 0) K.ink('trim').rect(x - 0.55, 3.04, x + 0.55, 3.07, 0.026);
          }
          for (const e of [-1, 1]) {
            // a lavatory's small frosted window, then the vestibule's door at the very end
            K.pane(e * 10.0 - 0.26, 2.84, e * 10.0 + 0.26, 3.32, { mode: GLASS.frosted, r: 0.06, frame: 'trim' });
            const x0 = e > 0 ? 10.72 : -11.44,
              x1 = x0 + 0.72,
              hinge = e > 0 ? x1 : x0,
              b = K.bone('door', [hinge, 0, 0]);
            doors.push({ b, turn: -e * s });
            K.glass(GLASS.doorway, 1.34).rect(x0, 1.34, x1, 3.3, 0.008);
            K.rig(b, () => {
              K.ink('body').rect(x0, 1.34, x1, 3.3, 0.02);
              K.pane(x0 + 0.16, 2.5, x1 - 0.16, 3.2, { mode: GLASS.vestibule, r: 0.06, frame: 'trim', off: 0.022 });
            });
            K.ink('trim', KIND.metal);
            PARTS.grab(K, x0 - 0.09, 1.55, 2.75);
            PARTS.grab(K, x1 + 0.09, 1.55, 2.75);
            K.ink('frame');
            K.slab(x0 - 0.02, x1 + 0.02, 0.6, 0.66, -0.3, 0.05).slab(x0 - 0.02, x1 + 0.02, 0.9, 0.96, -0.3, 0.03);
          }
          // the rain strip along the cantrail
          K.ink('roof*0.85').slab(-X, X, Y.cant - 0.02, Y.cant + 0.03, -0.02, 0.035);
        });

      /* the ends: the gangway in its rubber frame, three red lamps, rungs up to the roof, buffers, coupler */
      for (const s of [-1, 1]) {
        K.end(s, X, () => {
          K.ink(0x15181a, KIND.dark).rect(-0.42, 1.3, 0.42, 3.25, 0.01);
          K.ink(0x1c1c1d, KIND.dark);
          K.slab(-0.62, -0.44, 1.2, 3.42, 0, 0.3)
            .slab(0.44, 0.62, 1.2, 3.42, 0, 0.3)
            .slab(-0.62, 0.62, 3.26, 3.44, 0, 0.3);
          const red = s > 0 ? LAMP.fr : LAMP.rr;
          K.lamp(-1.22, 3.4, 0.075, 0xff2a1a, red, 1);
          K.lamp(1.22, 3.4, 0.075, 0xff2a1a, red, 1);
          K.lamp(1.22, 1.75, 0.075, 0xff2a1a, red, 1);
          K.ink('trim', KIND.metal);
          for (let i = 0; i < 6; i++)
            K.tube(
              [
                [-1.3, 1.5 + i * 0.4, 0.06],
                [-0.9, 1.5 + i * 0.4, 0.06],
              ],
              0.016,
              4
            );
        });
        K.ink('frame').slab(s * X - 0.1, s * X + 0.1, 0.86, 1.1, -1.35, 1.35);
        for (const z of [-0.87, 0.87]) PARTS.buffer(K, s, X + 0.1, z, 1.06, 0.34);
        PARTS.couplerSA3(K, s, CP);
      }

      /* the roof: a ventilator over every bay, the stove's chimney, two hatches */
      K.ink('roof*0.9');
      for (let k = 0; k < 9; k++) {
        const x = (k - 4) * 1.9,
          y = ring.roofY(0.62) - 0.02;
        K.cyl([x, y, -0.62], [x, y + 0.13, -0.62], 0.1, 0.1, 7, false);
        K.cyl([x, y + 0.13, -0.62], [x, y + 0.19, -0.62], 0.2, 0.17, 7, true);
      }
      for (const x of [-10.0, 10.0]) K.slab(x - 0.35, x + 0.35, Y.top - 0.05, Y.top + 0.05, -0.3, 0.3);
      K.ink(0x3a3a3a);
      K.cyl([-10.9, ring.roofY(0.8) - 0.03, 0.8], [-10.9, ring.roofY(0.8) + 0.42, 0.8], 0.07, 0.07, 6, false);
      K.cyl([-10.9, ring.roofY(0.8) + 0.42, 0.8], [-10.9, ring.roofY(0.8) + 0.52, 0.8], 0.12, 0.02, 6, true);

      /* under the floor: battery boxes, the generator and its shaft, air tanks, the brake cylinder, pipes */
      K.ink('frame');
      K.sym(() => K.slab(-3.3, -1.3, 0.46, 1.08, 0.72, 1.42));
      K.slab(0.3, 1.9, 0.5, 1.08, 0.8, 1.42);
      K.slab(4.3, 5.3, 0.55, 1.08, -1.4, -0.85);
      K.ink(0x2c2e30);
      PARTS.tank(K, 2.3, 4.1, 0.74, -0.95, 0.23);
      PARTS.tank(K, -0.9, 0.1, 0.78, -1.0, 0.17);
      K.cyl([-1.0, 0.72, 0.3], [-0.2, 0.72, 0.3], 0.17, 0.17, 8, true);
      K.slab(-5.9, -5.2, 0.5, 0.92, -0.35, 0.35);
      K.ink(0x33302e, KIND.metal).cyl([-6.9, 0.6, 0], [-5.9, 0.7, 0], 0.05, 0.05, 5, false);
      K.sym(() =>
        K.tube(
          [
            [-7.0, 1.02, 1.3],
            [7.0, 1.02, 1.3],
          ],
          0.03,
          4
        )
      );
      PARTS.bogiePass(K, -8.5, G);
      PARTS.bogiePass(K, 8.5, G);
      return {
        couplers: [-CP, CP],
        bogies: [-8.5, 8.5],
        /* the vestibules' doors swing in */
        pose(b, st) {
          for (const d of doors) b[d.b].ry = d.turn * st.doors * 1.45;
        },
      };
    },
  });

  /* ---------- the gondola: an open wagon of eight panels a side, hatches in its floor ---------- */
  const HEAP = { coal: 0x151517, ore: 0x6d3f2c, gravel: 0x8e8c85, sand: 0xb89d68 };
  STOCK.def('sov-gondola', {
    theme: 'soviet',
    kind: 'freight',
    title: 'Gondola',
    gauge: G,
    cargo: ['coal', 'ore', 'gravel', 'sand', 'none'],
    liveries: {
      green: { body: 0x3f5d48, frame: 0x262626, stencil: 0xd6d2c6 },
      brown: { body: 0x6e3b2c, frame: 0x262626, stencil: 0xdcd6c8 },
      black: { body: 0x2e3032, frame: 0x222222, stencil: 0xd8d8d0 },
      blue: { body: 0x32557a, frame: 0x262626, stencil: 0xdcdcd2 },
    },
    build(K, o) {
      const X = 6.36,
        CP = 6.96,
        hw = 1.56,
        Y0 = 1.25,
        Y1 = 3.5,
        FLOOR = 1.42,
        NP = 7;
      // the sides: sheet between posts, a chord along the top, the hatches' catches along the sill
      K.sym(s => {
        K.ribs('body', 0.75, RIB.y, 0.3).slab(-X, X, Y0, Y1, hw - 0.05, hw, { skip: '-z' });
        K.ink(0x4f3d31).quad([-X, Y0, hw - 0.05], [-X, Y1, hw - 0.05], [X, Y1, hw - 0.05], [X, Y0, hw - 0.05]);
        K.ink('body*0.9');
        for (let k = 0; k <= NP; k++) {
          const x = -X + (k / NP) * 2 * X;
          K.slab(x - 0.065, x + 0.065, Y0 - 0.1, Y1, hw, hw + 0.08);
        }
        K.slab(-X - 0.03, X + 0.03, Y1 - 0.08, Y1 + 0.07, hw - 0.08, hw + 0.1);
        K.ink('frame');
        K.slab(-X, X, 1.02, Y0, hw - 0.14, hw - 0.02);
        for (let k = 0; k < NP * 2; k++) {
          const x = -X + ((k + 0.5) / (NP * 2)) * 2 * X;
          K.slab(x - 0.09, x + 0.09, Y0 - 0.02, Y0 + 0.12, hw, hw + 0.05);
        }
        // a ladder and a step at the left-hand end of each side, the stencilled numbers by it
        const xl = -s * (X - 0.62);
        K.at([0, 0, hw + 0.08], () => {
          K.ink(0x1e1e1e, KIND.metal);
          PARTS.ladder(K, xl - 0.2, xl + 0.2, 1.55, 3.3, 5, 0.03, 0.017);
          K.ink('frame').slab(xl - 0.3, xl + 0.3, 0.6, 0.66, -0.4, 0.02);
          K.ink('stencil');
          K.greek(-s * 3.5 - 0.6, 2.35, 1.2, 0.62, 4, 0.006);
          K.greek(s * 1.95 - 0.5, 1.7, 1.0, 0.3, 2, 0.006);
        });
      });
      // the ends: ribbed across, the corner posts
      for (const s of [-1, 1]) {
        K.ink('body').slab(s * X - 0.025, s * X + 0.025, Y0, Y1, -hw, hw);
        K.ink('body*0.9');
        for (const y of [1.75, 2.35, 2.95]) K.slab(s * X - 0.01, s * X + 0.09, y, y + 0.11, -hw, hw);
        K.slab(s * X - 0.03, s * X + 0.1, Y1 - 0.08, Y1 + 0.07, -hw - 0.1, hw + 0.1);
        K.ink('frame').slab(s * X - 0.12, s * X + 0.2, 0.9, 1.3, -1.45, 1.45);
        PARTS.couplerSA3(K, s, CP);
      }
      // the floor, the centre sill, the brake's cylinder and reservoir
      K.ink(0x43372e).slab(-X, X, 1.3, FLOOR, -hw + 0.05, hw - 0.05);
      K.ink('frame').slab(-X, X, 0.92, 1.3, -0.2, 0.2);
      K.ink(0x2a2a2a);
      PARTS.tank(K, -1.5, -0.3, 0.86, 0.55, 0.2);
      K.cyl([0.2, 0.86, -0.5], [0.9, 0.86, -0.5], 0.15, 0.15, 8, true);
      /* the load: a heap as the chute left it, mound after mound; it sinks as the wagon empties */
      let pose = null;
      if (o.cargo !== 'none') {
        const b = K.bone('load', [0, FLOOR - 0.04, 0]),
          nx = 17,
          nz = 6,
          grid = [],
          x0 = -X + 0.03,
          z0 = -hw + 0.06;
        for (let i = 0; i < nx; i++) {
          grid.push([]);
          for (let j = 0; j < nz; j++) {
            const u = i / (nx - 1),
              w = j / (nz - 1),
              edge = Math.min(1, Math.min(u, 1 - u) * 9) * Math.sin(w * Math.PI),
              mound = 0.5 + 0.5 * Math.cos(u * 4 * 2 * Math.PI + Math.PI);
            grid[i].push([
              x0 + u * (2 * X - 0.06),
              Y1 - 0.22 + edge * (0.2 + 0.36 * mound) + (K.rnd() - 0.5) * 0.07 * edge,
              z0 + w * 2 * (hw - 0.06),
            ]);
          }
        }
        K.rig(b, () => K.ink(HEAP[o.cargo]).surf(grid, { out: [0, 1, 0], crease: 55 }));
        pose = (bones, st) => (bones[b].sy = Math.max(0.0001, st.load));
      }
      PARTS.bogieFreight(K, -4.33, G);
      PARTS.bogieFreight(K, 4.33, G);
      return { couplers: [-CP, CP], bogies: [-4.33, 4.33], pose };
    },
  });

  /* ---------- the flat wagon: a deck with drop sides, and what is lashed to it ---------- */
  const BOXES = [0x9c3b2e, 0x2c5d8a, 0x2f6b4f, 0xb9b6ad, 0xc8742c, 0x7a2d3a, 0xd8d4c6, 0x1f3f66, 0x3a7f8a];
  const TRACTORS = [0xb23b2a, 0x2d5f9e, 0xc9772a, 0x3d7a48, 0xc7a52a];
  /* a shipping container standing on y = 0, from x0 to x1 */
  function container(K, x0, x1, col) {
    const h = 2.59,
      w = 1.22;
    K.ribs(col, 0.27, RIB.x, 1).slab(x0 + 0.02, x1 - 0.02, 0.02, h - 0.02, -w + 0.02, w - 0.02);
    // its frame: posts at the corners, rails along the edges
    K.ink(KIT.shade(col, 0.82));
    for (const x of [x0 + 0.07, x1 - 0.07]) for (const z of [-w + 0.07, w - 0.07]) K.box(x, h / 2, z, 0.14, h, 0.14);
    for (const y of [0.07, h - 0.07]) K.sym(() => K.box((x0 + x1) / 2, y, w - 0.06, x1 - x0, 0.14, 0.12));
    for (const y of [0.07, h - 0.07]) for (const x of [x0 + 0.06, x1 - 0.06]) K.box(x, y, 0, 0.12, 0.14, 2 * w);
    // the doors at one end, their four bars
    K.at(K.frame(x1, 0, 0, Math.PI / 2), () => {
      K.ink(KIT.shade(col, 0.92))
        .rect(-1.08, 0.16, -0.01, h - 0.16, 0.012)
        .rect(0.01, 0.16, 1.08, h - 0.16, 0.012);
      K.ink(0xb9bdbd, KIND.metal);
      for (const x of [-0.82, -0.3, 0.3, 0.82])
        K.tube(
          [
            [x, 0.14, 0.04],
            [x, h - 0.14, 0.04],
          ],
          0.02,
          4
        );
    });
    // lettering too small to read
    K.sym(s => {
      K.ink(0xe8e6dc).at([0, 0, w], () => {
        K.greek(s > 0 ? x1 - 2.0 : x0 + 0.5, 1.6, 1.5, 0.62, 3, 0.012);
        K.greek(s > 0 ? x0 + 0.5 : x1 - 1.4, 0.4, 0.9, 0.4, 3, 0.012);
      });
    });
  }
  /* a log from x0 to x1: bark, the pale wood at its ends */
  function log(K, x0, x1, y, z, r) {
    K.ink(0x55402f).cyl([x0, y, z], [x1, y, z], r, r * 0.94, 7, false);
    K.ink(0xc7a068);
    for (const [x, d, rr] of [
      [x0, -1, r],
      [x1, 1, r * 0.94],
    ]) {
      const pts = [];
      for (let i = 0; i < 7; i++)
        pts.push([x, y + rr * Math.cos((i / 7) * 6.2832), z + rr * Math.sin((i / 7) * 6.2832)]);
      K.cap(pts, [d, 0, 0]);
    }
  }
  /* a farm tractor, its front toward +x, standing on y = 0 */
  function tractor(K, col) {
    const tyre = (x, r, z0, z1, hub) => {
      K.sym(() => {
        K.ink(0x17181a, KIND.dark).cyl([x, r, z0], [x, r, z1], r, r, 12, true);
        K.ink(hub).at([0, 0, z1], () => K.circ(x, r, r * 0.52, 0.006, 10));
      });
    };
    tyre(-0.8, 0.74, 0.56, 0.98, 0xd9c23c);
    tyre(1.22, 0.42, 0.56, 0.8, 0xd9c23c);
    K.ink(0x222324).slab(-0.9, 1.45, 0.42, 0.82, -0.24, 0.24);
    K.ink(col).slab(0.05, 1.72, 0.82, 1.42, -0.3, 0.3, { t: [0.05, 0.03] });
    K.ink(0x161718, KIND.dark).at(K.frame(1.72, 0, 0, Math.PI / 2), () => K.rect(-0.24, 0.86, 0.24, 1.36, 0.008));
    K.sym(() => K.ink(col).slab(-1.5, -0.1, 1.42, 1.5, 0.5, 1.02));
    // the cab: glass between four posts under a pale roof
    K.glass(GLASS.dark, 1.5).slab(-1.18, -0.02, 1.5, 2.36, -0.56, 0.56);
    K.ink(col);
    for (const x of [-1.2, 0]) for (const z of [-0.57, 0.57]) K.box(x, 1.93, z, 0.07, 0.9, 0.07);
    K.ink(0xdedcd2).slab(-1.3, 0.1, 2.36, 2.45, -0.64, 0.64);
    K.ink(0x1b1b1c, KIND.metal).cyl([1.0, 1.4, 0.2], [1.0, 2.2, 0.2], 0.04, 0.04, 5, true);
  }
  STOCK.def('sov-flat', {
    theme: 'soviet',
    kind: 'freight',
    title: 'Flat wagon',
    gauge: G,
    cargo: ['c20x2', 'c40', 'logs', 'lumber', 'pipes', 'coils', 'tractors', 'machinery', 'none'],
    liveries: {
      brown: { body: 0x6a4a38, frame: 0x262525, deck: 0x6f5e4b, stencil: 0xdcd6c8 },
      green: { body: 0x3f5d48, frame: 0x262525, deck: 0x6f5e4b, stencil: 0xdcd6c8 },
      grey: { body: 0x7b7f80, frame: 0x262525, deck: 0x6f5e4b, stencil: 0xe4e4dc },
    },
    build(K, o) {
      const X = 6.7,
        CP = 7.31,
        hw = 1.435,
        D = 1.31,
        cargo = o.cargo,
        up = cargo === 'none' || cargo === 'machinery',
        pieces = [];
      /* the deck of planks on its frame: side sills, a deep centre sill, bearers across */
      K.ribs('deck', 0.16, RIB.x, 0.6).slab(-X, X, D - 0.07, D, -hw, hw);
      K.ink('frame');
      K.sym(() => K.slab(-X, X, 0.98, D - 0.07, hw - 0.13, hw));
      K.plate(
        [
          [-X, D - 0.07],
          [-X, 0.98],
          [-3.4, 0.64],
          [3.4, 0.64],
          [X, 0.98],
          [X, D - 0.07],
        ],
        -0.19,
        0.19
      );
      for (const x of [-5.6, -3.4, -1.15, 1.15, 3.4, 5.6])
        K.slab(x - 0.06, x + 0.06, 0.92, D - 0.07, -hw + 0.13, hw - 0.13);
      K.ink(0x2a2a2a);
      PARTS.tank(K, -1.0, 0.1, 0.84, 0.6, 0.19);
      K.cyl([0.4, 0.84, -0.55], [1.05, 0.84, -0.55], 0.14, 0.14, 8, true);
      // the drop sides: eight boards a side, up or hanging; the end boards up or laid out over the buffers
      K.sym(s => {
        for (let k = 0; k < 8; k++) {
          const a = -X + (k / 8) * 2 * X + 0.03,
            b = -X + ((k + 1) / 8) * 2 * X - 0.03;
          K.ribs('body', 0.17, RIB.y, 0.5);
          if (up) K.slab(a, b, D, D + 0.5, hw - 0.05, hw + 0.01);
          else K.slab(a, b, D - 0.56, D - 0.06, hw + 0.03, hw + 0.09);
          K.ink('frame');
          for (const x of [a + 0.25, b - 0.25])
            if (up) K.slab(x - 0.04, x + 0.04, D - 0.2, D + 0.44, hw + 0.01, hw + 0.03);
            else K.slab(x - 0.04, x + 0.04, D - 0.5, D - 0.06, hw + 0.09, hw + 0.11);
          // a stake pocket between boards
          K.slab(b - 0.02, b + 0.08, D - 0.3, D - 0.04, hw, hw + 0.06 + (up ? 0 : 0.06));
        }
        K.ink('stencil').at([0, 0, hw + (up ? 0.012 : 0.092)], () =>
          K.greek(-s * 4.2 - 0.6, up ? D + 0.1 : D - 0.46, 1.2, 0.3, 2, 0.004)
        );
      });
      for (const s of [-1, 1]) {
        K.ribs('body', 0.17, RIB.y, 0.5);
        if (up) K.slab(s * X - 0.03, s * X + 0.03, D, D + 0.4, -hw + 0.02, hw - 0.02);
        else
          K.slab(
            s * X + (s > 0 ? 0.02 : -0.42),
            s * X + (s > 0 ? 0.42 : -0.02),
            D - 0.07,
            D - 0.01,
            -hw + 0.02,
            hw - 0.02
          );
        K.ink('frame').slab(s * X - 0.12, s * X + 0.16, 0.9, D - 0.07, -1.4, 1.4);
        PARTS.couplerSA3(K, s, CP);
      }
      /* the load: each piece a bone, put on as the wagon fills */
      const piece = (thr, fn) => {
        const b = K.bone('cargo', [0, D, 0]);
        pieces.push({ b, thr });
        K.rig(b, () => K.at([0, D, 0], fn));
      };
      // (colours in turn from a start of the wagon's own: two loads on one wagon never match)
      const first = Math.floor(K.rnd() * 60);
      let turn = 0;
      const pick = list => list[(first + turn++ * 2) % list.length];
      if (cargo === 'c20x2') {
        piece(0, () => container(K, -6.1, -0.04, pick(BOXES)));
        piece(0.5, () => container(K, 0.04, 6.1, pick(BOXES)));
      } else if (cargo === 'c40') {
        piece(0, () => container(K, -6.1, 6.09, pick(BOXES)));
      } else if (cargo === 'logs') {
        for (const [e, thr] of [
          [-1, 0],
          [1, 0.5],
        ]) {
          piece(thr, () => {
            for (let row = 0; row < 5; row++) {
              const n = 6 - (row % 2);
              for (let k = 0; k < n; k++) {
                const r = 0.2 * (0.86 + 0.24 * K.rnd()),
                  a = e * 0.2 + (K.rnd() - 0.5) * 0.3,
                  b = e * 6.45 + (K.rnd() - 0.5) * 0.3;
                log(K, Math.min(a, b), Math.max(a, b), 0.2 + row * 0.36, (k - (n - 1) / 2) * 0.42, r);
              }
            }
          });
        }
        // the stakes that hold the stacks, a chain across their tops
        K.ink('frame');
        for (const x of [-5.6, -3.3, -1.0, 1.0, 3.3, 5.6]) {
          K.sym(() => K.slab(x - 0.05, x + 0.05, D - 0.3, D + 2.05, hw - 0.02, hw + 0.08));
          K.ink(0x3a3a3a, KIND.metal).tube(
            [
              [x, D + 2.0, -hw],
              [x, D + 1.92, 0],
              [x, D + 2.0, hw],
            ],
            0.02,
            4
          );
          K.ink('frame');
        }
      } else if (cargo === 'lumber') {
        // packs of sawn boards, strapped, on bearers: two layers of three
        for (let k = 0; k < 6; k++) {
          const layer = Math.floor(k / 3),
            x = ((k % 3) - 1) * 4.25,
            y = 0.1 + layer * 1.02;
          piece(k / 6, () => {
            const l = 1.95 + 0.08 * K.rnd();
            K.sym(() => {
              K.ribs(0xcfae78, 0.05, RIB.y, 0.9).slab(x - l, x + l, y, y + 0.88, 0.03, 1.2);
              K.ink(0x1f1f20);
              for (const sx of [-1.3, 0, 1.3]) K.slab(x + sx - 0.02, x + sx + 0.02, y - 0.006, y + 0.886, 0.024, 1.206);
            });
            K.ink(0x8a6f48);
            for (const sx of [-1.5, 0, 1.5]) K.slab(x + sx - 0.05, x + sx + 0.05, y - 0.1, y, -1.2, 1.2);
          });
        }
      } else if (cargo === 'pipes') {
        const pipe = (y, z) => {
          const r = 0.51;
          K.ink(0x2e3134).cyl([-5.9, y, z], [5.9, y, z], r, r, 16, false);
          for (const s of [-1, 1])
            K.at(K.frame(s * 5.9, y, z, (s * Math.PI) / 2), () => {
              K.ink(0x8d9093, KIND.metal).circ(0, 0, r, 0, 16);
              K.ink(0x0b0b0c, KIND.dark).circ(0, 0, r * 0.94, 0.006, 16);
            });
        };
        piece(0, () => pipe(0.63, -0.56));
        piece(0.34, () => pipe(0.63, 0.56));
        piece(0.67, () => pipe(1.56, 0));
        // timber chocks and bearers under them
        K.ink(0x8a6f48);
        for (const x of [-4.4, -1.5, 1.5, 4.4]) K.slab(x - 0.08, x + 0.08, D, D + 0.12, -1.25, 1.25);
      } else if (cargo === 'coils') {
        for (let k = 0; k < 5; k++) {
          const x = (k - 2) * 2.55;
          piece(k / 5, () => {
            const r = 0.78,
              y = r + 0.16;
            K.ink(0x8d9398, KIND.metal).cyl([x, y, -0.6], [x, y, 0.6], r, r, 18, true);
            K.sym(() =>
              K.at([0, 0, 0.6], () => {
                K.ink(0x70767b, KIND.metal).circ(x, y, r * 0.96, 0.004, 18);
                K.ink(0x0c0c0d, KIND.dark).circ(x, y, r * 0.4, 0.008, 12);
              })
            );
            K.ink(0x1b1b1c, KIND.dark);
            for (const z of [-0.3, 0.3]) K.cyl([x, y, z - 0.03], [x, y, z + 0.03], r + 0.006, r + 0.006, 18, false);
            K.ink(0x8a6f48);
            for (const sx of [-0.55, 0.55]) K.slab(x + sx - 0.14, x + sx + 0.14, 0, 0.3, -0.75, 0.75, { t: [0.08, 0] });
          });
        }
      } else if (cargo === 'tractors') {
        for (let k = 0; k < 3; k++)
          piece(k / 3, () => {
            K.at([(k - 1) * 4.3 - 0.2, 0, 0], () => tractor(K, pick(TRACTORS)));
            K.ink(0x8a6f48);
            for (const x of [-1.75, 1.85])
              K.slab((k - 1) * 4.3 + x - 0.12, (k - 1) * 4.3 + x + 0.12, 0, 0.16, -1.0, 1.0);
          });
      } else if (cargo === 'machinery') {
        // a crate with battens, a machine under a tarpaulin, a cable drum
        piece(0, () => {
          K.ribs(0xb99a64, 0.17, RIB.y, 0.5).slab(-6.1, -2.4, 0.08, 2.5, -1.15, 1.15);
          K.ink(0xa2854f);
          for (const x of [-6.05, -4.25, -2.45]) K.sym(() => K.slab(x - 0.07, x + 0.07, 0.06, 2.52, 1.15, 1.2));
          K.sym(() => K.slab(-6.12, -2.38, 2.4, 2.52, 1.15, 1.2).slab(-6.12, -2.38, 0.06, 0.2, 1.15, 1.2));
          K.ink(0x7a6238).slab(-6.1, -2.4, 0, 0.08, -1.1, 1.1);
        });
        piece(0.34, () => {
          const nx = 8,
            nz = 6,
            g = [];
          for (let i = 0; i < nx; i++) {
            g.push([]);
            for (let j = 0; j < nz; j++) {
              const u = i / (nx - 1),
                w = j / (nz - 1),
                rim = Math.min(1, Math.min(u, 1 - u) * 3.2) * Math.min(1, Math.min(w, 1 - w) * 3.4);
              g[i].push([-1.9 + u * 3.9, 0.02 + rim * (1.5 + 0.9 * K.rnd() * (u > 0.3 ? 1 : 0.4)), -1.12 + w * 2.24]);
            }
          }
          K.ink(0x5b6a58).surf(g, { out: [0, 1, 0], crease: 50 });
          K.ink(0xbdb7a2, KIND.dark);
          for (const x of [-0.9, 0.9])
            K.tube(
              [
                [x, 0.05, -1.2],
                [x, 1.95, -0.6],
                [x, 2.3, 0],
                [x, 1.95, 0.6],
                [x, 0.05, 1.2],
              ],
              0.02,
              4
            );
        });
        piece(0.67, () => {
          K.ink(0xa88a58);
          K.sym(() => K.cyl([4.3, 1.15, 0.52], [4.3, 1.15, 0.6], 1.1, 1.1, 16, true));
          K.ribs(0x202124, 0.07, RIB.z, 1).cyl([4.3, 1.15, -0.52], [4.3, 1.15, 0.52], 0.85, 0.85, 14, false);
          K.ink(0x8a6f48);
          for (const x of [3.55, 5.05]) K.slab(x - 0.16, x + 0.16, 0, 0.2, -0.7, 0.7, { t: [0.1, 0] });
        });
      }
      PARTS.bogieFreight(K, -4.86, G);
      PARTS.bogieFreight(K, 4.86, G);
      return {
        couplers: [-CP, CP],
        bogies: [-4.86, 4.86],
        pose: pieces.length
          ? (bones, st) => {
              for (const p of pieces) bones[p.b].sx = bones[p.b].sy = bones[p.b].sz = st.load > p.thr ? 1 : 0;
            }
          : null,
      };
    },
  });
})();
