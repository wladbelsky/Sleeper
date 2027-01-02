'use strict';
/* Rolling stock: the register of what can run (`STOCK.def`), the parts every theme builds from (`PARTS`: wheelsets,
   bogies, couplers, pantographs, what hangs under a floor), and what the train is made of (`STOCK.make` a vehicle,
   `STOCK.consist` a row of them coupled).

   A definition: { theme, kind: 'loco' | 'pass' | 'freight' | 'special' (js/stock-special.js), title, gauge, liveries: { key: { slot: colour } },
   cargo?: [keys], build(K, o) → meta }. `build` writes the vehicle into the kit's writer (+X the front, the origin at
   its centre on the rail top) and returns { couplers: [rear x, front x], bogies: [x…], pose?(bones, st) }. A vehicle
   is built once per (name, cargo) — a template — and every one made after shares it; a livery is a colour buffer.

   A vehicle made: { name, def, mesh, length, couplers, bogies, wheels, rail(i, g, …), set(st), tick(dt, st) } — one mesh, one draw call; what
   moves on it is bones and numbers the shader reads. `st`: { v m/s, doors 0–1, pantograph 0–1, load 0–1,
   lights: { fw, fr, rw, rr, cab } }. */

const PARTS = {
  WHEEL: 0x6b5e51,
  IRON: 0x59534c,
  /* a wheelset at x: wheels of radius r on a gauge g, their faces turning in the shader */
  wheelset(K, x, r, g, spokes = 0) {
    K.sym(() => {
      K.wheelInk(PARTS.WHEEL, x, r, r, spokes);
      K.cyl([x, r, g / 2 - 0.03], [x, r, g / 2 + 0.1], r, r, 14, true);
    });
    K.ink(0x453f3b, KIND.metal);
    return K.cyl([x, r, -g / 2 + 0.03], [x, r, g / 2 - 0.03], 0.085, 0.085, 6, false);
  },
  /* a freight bogie of three pieces (two cast side frames on a bolster with its springs), 1.85 m between axles */
  bogieFreight(K, x, g) {
    const r = 0.475,
      wb = 0.925,
      z0 = g / 2 + 0.16,
      z1 = z0 + 0.15;
    K.at([x, 0, 0], () => {
      PARTS.wheelset(K, -wb, r, g);
      PARTS.wheelset(K, wb, r, g);
      K.sym(() => {
        K.ink(PARTS.IRON);
        K.plate(
          [
            [-1.2, 0.47],
            [-0.78, 0.47],
            [-0.42, 0.2],
            [0.42, 0.2],
            [0.78, 0.47],
            [1.2, 0.47],
            [1.2, 0.7],
            [0.62, 0.8],
            [-0.62, 0.8],
            [-1.2, 0.7],
          ],
          z0,
          z1
        );
        // the axleboxes in their jaws, the spring nest in its window, the bolster's end over it
        for (const ax of [-wb, wb]) {
          K.ink(0x49443f).slab(ax - 0.15, ax + 0.15, 0.33, 0.62, z1, z1 + 0.05);
          K.ink(0x4a4541, KIND.metal).at([0, 0, z1 + 0.05], () => K.circ(ax, r, 0.09, 0.004, 8));
        }
        K.ink(0x0e0e0f, KIND.dark).at([0, 0, z1], () => K.rect(-0.34, 0.27, 0.34, 0.63, 0.006));
        K.ink(0x4d4843, KIND.metal);
        for (const sx of [-0.2, 0, 0.2]) K.cyl([sx, 0.28, z1 - 0.03], [sx, 0.6, z1 - 0.03], 0.075, 0.075, 7, false);
        K.ink(PARTS.IRON).slab(-0.27, 0.27, 0.58, 0.74, z1 - 0.06, z1 + 0.07);
        // brake shoes by the wheels
        K.ink(0x323131);
        for (const bx of [-wb + 0.53, wb - 0.53]) K.slab(bx - 0.06, bx + 0.06, 0.3, 0.62, g / 2 - 0.04, g / 2 + 0.1);
      });
      K.ink(PARTS.IRON).slab(-0.22, 0.22, 0.52, 0.8, -z0, z0);
      K.ink(0x323131).slab(-0.5, -0.4, 0.38, 0.5, -z0, z0);
      K.slab(0.4, 0.5, 0.38, 0.5, -z0, z0);
    });
    return K;
  },
  /* a passenger bogie: a welded frame, wing springs by every axlebox, a cradle on coil springs with its dampers;
     2.4 m between axles */
  bogiePass(K, x, g) {
    const r = 0.475,
      wb = 1.2,
      z0 = g / 2 + 0.19,
      z1 = z0 + 0.13;
    K.at([x, 0, 0], () => {
      PARTS.wheelset(K, -wb, r, g);
      PARTS.wheelset(K, wb, r, g);
      K.sym(() => {
        K.ink(PARTS.IRON);
        K.plate(
          [
            [-1.78, 0.6],
            [-0.78, 0.6],
            [-0.58, 0.5],
            [0.58, 0.5],
            [0.78, 0.6],
            [1.78, 0.6],
            [1.78, 0.82],
            [-1.78, 0.82],
          ],
          z0,
          z1
        );
        for (const ax of [-wb, wb]) {
          // the axlebox, its cover, a spring on each of its wings
          K.ink(0x443f3c).slab(ax - 0.17, ax + 0.17, 0.32, 0.63, z1 - 0.02, z1 + 0.1);
          K.ink(0x57514b, KIND.metal).at([0, 0, z1 + 0.1], () => K.circ(ax, r, 0.11, 0.004, 9));
          K.ink(0x443f3c).slab(ax - 0.4, ax + 0.4, 0.36, 0.43, z1 - 0.01, z1 + 0.09);
          K.ink(0x57514b, KIND.metal);
          for (const sx of [-0.31, 0.31])
            K.cyl([ax + sx, 0.43, z1 + 0.04], [ax + sx, 0.62, z1 + 0.04], 0.07, 0.07, 7, false);
        }
        // the cradle: a beam hung low, two coil springs on it, the bolster's end above, a damper leaning beside them
        K.ink(PARTS.IRON).slab(-0.62, 0.62, 0.2, 0.31, z0 - 0.05, z1 + 0.2);
        K.ink(0x5b554e, KIND.metal);
        for (const sx of [-0.24, 0.24]) K.cyl([sx, 0.31, z1 + 0.08], [sx, 0.6, z1 + 0.08], 0.115, 0.115, 8, false);
        K.ink(PARTS.IRON).slab(-0.42, 0.42, 0.6, 0.76, z0, z1 + 0.2);
        K.ink(0x8a7a3a, KIND.metal).cyl([0.52, 0.3, z1 + 0.16], [0.86, 0.8, z1 + 0.05], 0.04, 0.04, 6, true);
        K.ink(0x323131);
        for (const bx of [-wb + 0.55, wb - 0.55]) K.slab(bx - 0.06, bx + 0.06, 0.28, 0.62, g / 2 - 0.04, g / 2 + 0.1);
      });
      K.ink(PARTS.IRON).slab(-0.26, 0.26, 0.56, 0.8, -z0, z0);
      K.slab(-1.74, -1.6, 0.62, 0.8, -z0, z0);
      K.slab(1.6, 1.74, 0.62, 0.8, -z0, z0);
    });
    return K;
  },
  /* a locomotive's bogie of two or three axles (o.axles): a heavy outside frame, axleboxes in horn guides under leaf
     springs, sandboxes at its corners, the motors' bulk between the wheels. `wb`: between neighbouring axles; r: the
     wheels' radius; o.motors === false: a bogie that only carries */
  bogieLoco(K, x, g, o = {}) {
    const r = o.r ?? 0.625,
      wb = o.wb ?? 2.25,
      AX = (o.axles ?? 3) === 2 ? [-wb / 2, wb / 2] : [-wb, 0, wb],
      MID = AX.slice(1).map((a, i) => (a + AX[i]) / 2),
      z0 = g / 2 + 0.18,
      z1 = z0 + 0.16,
      e = AX[AX.length - 1] + 1.05;
    K.at([x, 0, 0], () => {
      for (const ax of AX) PARTS.wheelset(K, ax, r, g, o.spokes || 0);
      K.sym(() => {
        K.ink(PARTS.IRON);
        K.plate(
          [
            [-e, 0.74],
            [-e + 0.45, 0.64],
            [e - 0.45, 0.64],
            [e, 0.74],
            [e, 1.04],
            [-e, 1.04],
          ],
          z0,
          z1
        );
        for (const ax of AX) {
          K.ink(PARTS.IRON);
          K.slab(ax - 0.3, ax - 0.2, 0.3, 0.66, z0, z1);
          K.slab(ax + 0.2, ax + 0.3, 0.3, 0.66, z0, z1);
          K.ink(0x494541).slab(ax - 0.19, ax + 0.19, r - 0.18, r + 0.2, z1 - 0.04, z1 + 0.08);
          K.ink(0x5a544e, KIND.metal).at([0, 0, z1 + 0.08], () => K.circ(ax, r, 0.12, 0.004, 9));
          // the leaf spring over the box (o.leaf === false: a coil spring each side of it and a damper instead)
          if (o.leaf !== false) {
            K.ink(0x58524e, KIND.metal).slab(ax - 0.62, ax + 0.62, 0.9, 0.97, z1, z1 + 0.09);
            K.slab(ax - 0.42, ax + 0.42, 0.83, 0.9, z1, z1 + 0.09);
          } else {
            K.ink(0x5b554e, KIND.metal);
            for (const sx of [-0.36, 0.36])
              K.cyl([ax + sx, 0.5, z1 + 0.04], [ax + sx, 0.74, z1 + 0.04], 0.085, 0.085, 7, false);
            K.ink(0x8a7a3a, KIND.metal).cyl(
              [ax + 0.5, 0.42, z1 + 0.1],
              [ax + 0.62, 0.98, z1 + 0.04],
              0.035,
              0.035,
              5,
              true
            );
          }
        }
        // coil springs between the axles, brake cylinders, sandboxes and their pipes
        K.ink(0x5b554e, KIND.metal);
        for (const sx of MID) K.cyl([sx, 0.66, z1 + 0.03], [sx, 0.92, z1 + 0.03], 0.1, 0.1, 8, false);
        K.ink(0x3c3a38);
        for (const sx of MID) K.cyl([sx - 0.3, 1.12, z1 - 0.02], [sx + 0.3, 1.12, z1 - 0.02], 0.12, 0.12, 8);
        for (const s of [-1, 1]) {
          K.ink(0x423f3c).slab(s * e - 0.2, s * e + 0.2, 0.82, 1.22, z0 - 0.1, z1 + 0.06, { t: [0.04, 0.02] });
          K.ink(0x544e49, KIND.metal).tube(
            [
              [s * e, 0.82, z0 - 0.02],
              [s * (e - 0.33), 0.3, g / 2 + 0.05],
              [s * (e - 0.43), 0.12, g / 2 + 0.05],
            ],
            0.025,
            4
          );
        }
        K.ink(0x323131);
        for (const ax of AX)
          K.slab(ax + r - 0.02, ax + r + 0.1, 0.34, 0.8, g / 2 - 0.04, g / 2 + 0.1).slab(
            ax - r - 0.1,
            ax - r + 0.02,
            0.34,
            0.8,
            g / 2 - 0.04,
            g / 2 + 0.1
          );
      });
      // the motors, the frame's cross beams
      K.ink(0x2c2b2b);
      if (o.motors !== false) for (const ax of AX) K.slab(ax - 0.1, ax + 1.0, 0.24, 0.98, -g / 2 + 0.16, g / 2 - 0.16);
      K.ink(PARTS.IRON).slab(-e, -e + 0.2, 0.72, 1.02, -z0, z0);
      K.slab(e - 0.2, e, 0.72, 1.02, -z0, z0);
    });
    return K;
  },
  /* how far back a nose's front stands at height y (o: `body`'s): above `wy` it leans by o.rake degrees and, with
     o.bulge (m), curves on back into the roof; below o.chinY it tucks under by o.chin (m) at the bottom */
  lean(o) {
    const ys = o.ring.map(p => p[0]),
      y0 = Math.min(...ys),
      y1 = Math.max(...ys),
      rake = Math.tan(((o.rake ?? 12) * Math.PI) / 180),
      cy = o.chinY ?? y0;
    return y =>
      y > o.wy
        ? (y - o.wy) * rake + (o.bulge || 0) * ((y - o.wy) / (y1 - o.wy)) ** 2
        : y < cy
          ? (o.chin || 0) * ((cy - y) / (cy - y0)) ** 2
          : 0;
  },
  /* A body with a cab at its front (and at its rear, o.both): the nose turns in over a quarter circle of radius R in
     plan from x = XF, and above `wy` leans back as it turns (o.rake degrees). `ring` from K.section; `screen` the
     ring's band that is the windscreen; paint(zone, where) sets the ink of a band ('side' | 'nose' | 'end'). The rear
     without a cab is a flat wall at −XR. o.cols: where the front is cut across (the windscreen's panes are the odd
     strips); o.nk: how many facets the corner is turned in (5); o.bulge, o.chin: a round face (see `lean`). Returns
     the nose's reach. */
  body(K, o) {
    const { ring, hw, XF, R, wy, screen, paint } = o,
      NK = o.nk ?? 5,
      XR = o.XR ?? XF,
      lean = PARTS.lean(o),
      cols = o.cols || [0, 0.05, 0.47, 0.53, 0.95, 1],
      nose = (s, k) => {
        const th = ((k / NK) * Math.PI) / 2,
          zs = (hw - R * (1 - Math.cos(th))) / hw;
        return ring.map(([y, z]) => [s * (XF + (R - lean(y)) * Math.sin(th)), y, z * zs]);
      },
      flat = ring.map(([y, z]) => [-XR, y, z]),
      st = [],
      half = ring.length / 2 - 1;
    if (o.both) for (let k = NK; k >= 0; k--) st.push({ pts: nose(-1, k) });
    else st.push({ pts: flat });
    for (let k = 0; k <= NK; k++) st.push({ pts: nose(1, k) });
    const first = st.length - NK - 1;
    K.loft(st, {
      crease: 32,
      cell(i, j) {
        const z = ring.zone(j),
          // how far round a nose this cell is (the windscreen runs round the corner's outer three fifths)
          c = i >= first ? i - first : o.both ? NK - 1 - i : -1;
        if (z === screen && c >= (o.wrap ?? 2)) K.glass(GLASS.cab, wy);
        else paint(z, c >= 0 ? 'nose' : 'side');
      },
    });
    const front = s =>
      K.capSym(nose(s, NK), [s, 0, 0], cols, {
        cell(k, c) {
          const z = k < half && k < ring.sides ? ring.zone(k) : 'roof';
          if (z === screen && c % 2 === 1) K.glass(GLASS.cab, wy);
          else paint(z, 'nose');
        },
      });
    front(1);
    if (o.both) front(-1);
    else
      K.capSym(flat, [-1, 0, 0], [0, 1], { cell: k => (paint(k < ring.sides ? ring.zone(k) : 'roof', 'end'), true) });
    return XF + R;
  },
  /* a hood, a cab, a van's body: a ring drawn out from x0 to x1 and closed at both ends; ink(zone, end) sets the ink
     of a band (end: true on the end walls) */
  hood(K, ring, x0, x1, ink) {
    K.loft(
      [
        { x: x0, ring },
        { x: x1, ring },
      ],
      { crease: 30, cell: (i, j) => (ink(ring.zone(j), false), true) }
    );
    for (const [x, d] of [
      [x0, -1],
      [x1, 1],
    ])
      K.capSym(
        ring.map(([y, z]) => [x, y, z]),
        [d, 0, 0],
        [0, 1],
        { cell: k => (ink(k < ring.sides ? ring.zone(k) : 'roof', true), true) }
      );
    return K;
  },
  /* a handrail along a walkway: a rail h above (y, z) from x = a to b, a stanchion every metre and a half */
  handrail(K, a, b, y, z, h = 1.0) {
    K.tube(
      [
        [a, y + h, z],
        [b, y + h, z],
      ],
      0.02,
      4
    );
    const n = Math.max(1, Math.round((b - a) / 1.5));
    for (let i = 0; i <= n; i++) {
      const x = a + ((b - a) * i) / n;
      K.tube(
        [
          [x, y, z],
          [x, y + h, z],
        ],
        0.018,
        4
      );
    }
    return K;
  },
  /* the European freight bogie: a welded frame, two pairs of coil springs outside each axlebox; 1.8 m between axles */
  bogieY25(K, x, g) {
    const r = 0.46,
      wb = 0.9,
      z0 = g / 2 + 0.19,
      z1 = z0 + 0.13;
    K.at([x, 0, 0], () => {
      PARTS.wheelset(K, -wb, r, g);
      PARTS.wheelset(K, wb, r, g);
      K.sym(() => {
        K.ink(PARTS.IRON);
        K.plate(
          [
            [-1.5, 0.56],
            [-0.5, 0.56],
            [-0.34, 0.38],
            [0.34, 0.38],
            [0.5, 0.56],
            [1.5, 0.56],
            [1.5, 0.74],
            [-1.5, 0.74],
          ],
          z0,
          z1
        );
        for (const ax of [-wb, wb]) {
          K.ink(0x49443f).slab(ax - 0.14, ax + 0.14, 0.3, 0.58, z1 - 0.02, z1 + 0.09);
          K.ink(0x5a544e, KIND.metal).at([0, 0, z1 + 0.09], () => K.circ(ax, r, 0.09, 0.004, 8));
          K.ink(0x49443f).slab(ax - 0.36, ax + 0.36, 0.28, 0.34, z1 - 0.01, z1 + 0.08);
          K.ink(0x5b554e, KIND.metal);
          for (const sx of [-0.27, 0.27])
            K.cyl([ax + sx, 0.34, z1 + 0.035], [ax + sx, 0.56, z1 + 0.035], 0.065, 0.065, 7, false);
        }
        K.ink(0x323131);
        for (const bx of [-wb + 0.52, wb - 0.52]) K.slab(bx - 0.06, bx + 0.06, 0.3, 0.6, g / 2 - 0.04, g / 2 + 0.1);
      });
      K.ink(PARTS.IRON).slab(-0.24, 0.24, 0.5, 0.76, -z0, z0);
      K.slab(-1.46, -1.34, 0.58, 0.74, -z0, z0);
      K.slab(1.34, 1.46, 0.58, 0.74, -z0, z0);
    });
    return K;
  },
  /* a modern coach's bogie: a low frame, an air spring each side, a long damper out to the body, the track brake's
     bar between the wheels; o.wb between axles (2.5), o.r the wheels' radius */
  bogieCoach(K, x, g, o = {}) {
    const r = o.r ?? 0.46,
      wb = (o.wb ?? 2.5) / 2,
      z0 = g / 2 + 0.2,
      z1 = z0 + 0.13;
    K.at([x, 0, 0], () => {
      PARTS.wheelset(K, -wb, r, g);
      PARTS.wheelset(K, wb, r, g);
      K.sym(() => {
        K.ink(PARTS.IRON);
        K.plate(
          [
            [-wb - 0.5, 0.52],
            [-0.62, 0.52],
            [-0.46, 0.36],
            [0.46, 0.36],
            [0.62, 0.52],
            [wb + 0.5, 0.52],
            [wb + 0.5, 0.68],
            [-wb - 0.5, 0.68],
          ],
          z0,
          z1
        );
        for (const ax of [-wb, wb]) {
          K.ink(0x49443f).slab(ax - 0.16, ax + 0.16, 0.3, 0.6, z1 - 0.02, z1 + 0.1);
          K.ink(0x6a645d, KIND.metal).at([0, 0, z1 + 0.1], () => K.circ(ax, r, 0.1, 0.004, 9));
          K.ink(0x5b554e, KIND.metal).cyl([ax, 0.6, z1 + 0.04], [ax, 0.8, z1 + 0.04], 0.085, 0.085, 7, false);
          K.ink(0x8a7a3a, KIND.metal).cyl(
            [ax + 0.26, 0.42, z1 + 0.1],
            [ax + 0.3, 0.78, z1 + 0.06],
            0.03,
            0.03,
            5,
            true
          );
        }
        // the air spring, the yaw damper, the track brake
        K.ink(0x1a1a1b, KIND.dark).cyl([0, 0.68, z1 - 0.02], [0, 0.94, z1 - 0.02], 0.25, 0.22, 10, false);
        K.ink(0x9a9da0, KIND.metal).cyl([-0.2, 0.8, z1 + 0.2], [1.35, 0.86, z1 + 0.2], 0.04, 0.04, 6, true);
        K.ink(0x5a2a24).slab(-wb + r + 0.08, wb - r - 0.08, 0.1, 0.22, g / 2 - 0.02, g / 2 + 0.12);
      });
      K.ink(PARTS.IRON).slab(-0.2, 0.2, 0.46, 0.7, -z0, z0);
    });
    return K;
  },
  /* a single axle under a wagon: its guards, the axlebox, a leaf spring on its hangers */
  axle(K, x, g, r = 0.46) {
    const z0 = g / 2 + 0.19,
      z1 = z0 + 0.05;
    PARTS.wheelset(K, x, r, g);
    K.sym(() => {
      K.ink(PARTS.IRON).plate(
        [
          [x - 0.42, 1.0],
          [x - 0.14, 0.28],
          [x + 0.14, 0.28],
          [x + 0.42, 1.0],
        ],
        z0,
        z1
      );
      K.ink(0x49443f).slab(x - 0.15, x + 0.15, 0.3, 0.6, z1, z1 + 0.1);
      K.ink(0x5a544e, KIND.metal).at([0, 0, z1 + 0.1], () => K.circ(x, r, 0.09, 0.004, 8));
      K.ink(0x58524e, KIND.metal);
      K.slab(x - 0.72, x + 0.72, 0.64, 0.7, z1, z1 + 0.09).slab(x - 0.5, x + 0.5, 0.7, 0.76, z1, z1 + 0.09);
      K.ink(PARTS.IRON);
      for (const sx of [-0.74, 0.74]) K.slab(x + sx - 0.04, x + sx + 0.04, 0.6, 1.0, z1, z1 + 0.08);
    });
    return K;
  },
  /* the European coupling at an end: the hook on the beam at s · X with its screw link hanging, the brake hoses */
  couplerScrew(K, s, X, y = 1.04) {
    K.at(K.frame(s * X, y, 0, s > 0 ? 0 : Math.PI), () => {
      K.ink(0x2b2928).slab(-0.05, 0.26, -0.09, 0.08, -0.05, 0.05);
      K.slab(0.18, 0.26, -0.16, -0.05, -0.05, 0.05);
      K.ink(0x3a3735, KIND.metal).tube(
        [
          [0.14, 0.0, 0.075],
          [0.26, -0.3, 0.075],
          [0.4, -0.36, 0],
          [0.26, -0.3, -0.075],
          [0.14, 0.0, -0.075],
        ],
        0.024,
        4
      );
      K.ink(0x161616, KIND.dark);
      for (const z of [-0.42, 0.42])
        K.tube(
          [
            [0, -0.05, z],
            [0.16, -0.42, z],
            [0.34, -0.36, z * 0.9],
          ],
          0.026,
          4
        );
    });
    return K;
  },
  /* a single-arm pantograph on its insulators at (x, y): a lower arm hinged on the base, an upper arm hinged on its
     end, the head. d = 1: the knee toward −x. Written risen; set(bones, q) folds it: 0 down … 1 at the wire. Written
     in a frame that is not turned. */
  pantoArm(K, x, y, d = 1, col = 'panto') {
    const L1 = 1.45,
      L2 = 1.6,
      C = 0.15,
      yp = 0.3,
      deg = Math.PI / 180,
      A_REF = 28 * deg,
      A_MIN = 3 * deg,
      beta = a => Math.acos((C + L1 * Math.cos(a)) / L2),
      top = a => yp + L1 * Math.sin(a) + L2 * Math.sin(beta(a)),
      A_MAX = PARTS.risen(a => y + top(a) + 0.09),
      kx = -d * L1 * Math.cos(A_REF),
      ky = yp + L1 * Math.sin(A_REF),
      hx = d * C,
      hy = top(A_REF),
      B = {};
    K.at([x, y, 0], () => {
      K.ribs(0xb9b4a6, 0.06, RIB.y, 1);
      for (const ix of [-0.35, 0.35])
        for (const iz of [-0.42, 0.42]) K.cyl([ix, 0, iz], [ix, yp - 0.07, iz], 0.07, 0.05, 7, true);
      K.ink(col);
      K.sym(() => K.slab(-0.48, 0.48, yp - 0.08, yp - 0.02, 0.38, 0.46));
      for (const ix of [-0.35, 0.35]) K.slab(ix - 0.03, ix + 0.03, yp - 0.08, yp - 0.02, -0.42, 0.42);
      B.lower = K.bone('panto lower', [0, yp, 0]);
      B.upper = K.bone('panto upper', [kx, ky, 0], B.lower);
      B.head = K.bone('panto head', [hx, hy, 0]);
      K.rig(B.lower, () => {
        K.ink(col).tube(
          [
            [0, yp, 0],
            [kx, ky, 0],
          ],
          0.05,
          6
        );
        K.tube(
          [
            [d * 0.3, yp - 0.04, 0.14],
            [kx + d * 0.25, ky - 0.12, 0.14],
          ],
          0.02,
          4
        );
        K.tube(
          [
            [kx, ky, -0.16],
            [kx, ky, 0.16],
          ],
          0.04,
          5
        );
      });
      K.rig(B.upper, () => {
        K.ink(col);
        K.sym(() =>
          K.tube(
            [
              [kx, ky, 0.12],
              [hx, hy, 0.3],
            ],
            0.03,
            5
          )
        );
      });
      K.rig(B.head, () => {
        K.ink(col).tube(
          [
            [hx, hy, -0.32],
            [hx, hy, 0.32],
          ],
          0.03,
          5
        );
        K.sym(() => {
          for (const sx of [-0.15, 0.15]) {
            K.ink(0x1c1c1d, KIND.dark).slab(hx + sx - 0.03, hx + sx + 0.03, hy + 0.04, hy + 0.09, 0, 0.6);
            K.ink(col).tube(
              [
                [hx + sx, hy + 0.06, 0.6],
                [hx + sx, hy + 0.0, 0.76],
                [hx + sx, hy - 0.16, 0.9],
              ],
              0.02,
              4
            );
          }
          K.ink(col).slab(hx - 0.18, hx + 0.18, hy, hy + 0.04, 0.26, 0.3);
        });
      });
    });
    return {
      bones: B,
      set(bones, q) {
        const a = A_MIN + (A_MAX - A_MIN) * clamp(q, 0, 1),
          da = a - A_REF,
          db = beta(a) - beta(A_REF);
        bones[B.lower].rz = d > 0 ? -da : da;
        bones[B.upper].rz = d > 0 ? db + da : -db - da;
        bones[B.head].y = top(a) - top(A_REF);
      },
    };
  },
  /* the Russian automatic coupler at an end (s = 1 the front): its pulling face at x = s · X, the big tooth reaching
     past it into the neighbour's jaw; the air hoses beside it */
  couplerSA3(K, s, X, y = 1.06) {
    K.at(K.frame(s * X, y, 0, s > 0 ? 0 : Math.PI), () => {
      K.ink(0x3e3b3a);
      K.slab(-0.95, -0.3, -0.09, 0.09, -0.08, 0.08);
      K.slab(-0.36, 0, -0.17, 0.17, -0.18, 0.18, { t: [0, 0] });
      K.ink(0x4c4845);
      K.slab(0, 0.15, -0.16, 0.16, -0.18, -0.04);
      K.slab(0, 0.07, -0.13, 0.13, 0.08, 0.18);
      // the hoses: brake pipe and its cock
      K.ink(0x161616, KIND.dark).tube(
        [
          [-0.5, -0.02, 0.36],
          [-0.3, -0.42, 0.38],
          [-0.02, -0.32, 0.4],
        ],
        0.028,
        4
      );
      K.ink(0x9c2a22).slab(-0.56, -0.46, -0.06, 0.06, 0.32, 0.4);
    });
    return K;
  },
  /* a headlight in its housing, looking along +x from (x, y) in the frame on top */
  headlight(K, x, y, channel, col = 'body', r = 0.2) {
    return K.at([x, y, 0], () => {
      K.ink(col).lathe(
        [
          [-0.3, 0],
          [-0.3, r],
          [0.0, r * 1.35],
          [0.3, r * 1.35],
          [0.32, r * 1.1],
        ],
        12
      );
      K.at(K.frame(0.3, 0, 0, Math.PI / 2), () => {
        K.ink(0x1b1d20, KIND.dark).circ(0, 0, r * 1.25, 0, 12);
        K.lampInk(0xfff1cf, channel, 1.6).circ(0, 0, r, 0.012, 12);
      });
    });
  },
  /* a pair of sealed-beam headlights side by side on a wall (in a wall's frame), about (x, y) */
  twin(K, x, y, channel, r = 0.085) {
    K.ink(0x1b1d20, KIND.dark).rrect(x - 2.5 * r, y - 1.45 * r, x + 2.5 * r, y + 1.45 * r, 0.04, 0.014);
    K.lampInk(0xfff1cf, channel, 1.5);
    for (const d of [-1, 1]) K.circ(x + d * 1.15 * r, y, r, 0.024, 10);
    return K;
  },
  /* the American knuckle coupler at an end (s = 1 the front): its pulling face at x = s · X, the knuckle hooked round
     from one side, the guard arm at the other; the air hose beside it, the cut lever out to the corner (`lever`: how
     far out; 0: none) */
  couplerKnuckle(K, s, X, y = 0.88, lever = 1.3) {
    K.at(K.frame(s * X, y, 0, s > 0 ? 0 : Math.PI), () => {
      K.ink(0x3e3b3a);
      K.slab(-0.95, -0.36, -0.1, 0.1, -0.09, 0.09);
      K.slab(-0.42, -0.02, -0.16, 0.16, -0.2, 0.2);
      K.ink(0x4c4845);
      K.slab(-0.02, 0.04, -0.15, 0.15, -0.21, -0.1);
      K.slab(-0.02, 0.12, -0.13, 0.13, 0.02, 0.19);
      K.ink(0x161616, KIND.dark).tube(
        [
          [-0.5, -0.05, 0.36],
          [-0.3, -0.42, 0.38],
          [-0.02, -0.34, 0.4],
        ],
        0.028,
        4
      );
      K.ink(0x9c2a22).slab(-0.56, -0.46, -0.08, 0.04, 0.32, 0.4);
      if (lever)
        K.ink(0x2a2a2a, KIND.metal).tube(
          [
            [-0.2, 0.2, 0.1],
            [-0.32, 0.2, lever - 0.2],
            [-0.32, 0.2, lever],
            [-0.32, -0.06, lever],
          ],
          0.016,
          4
        );
    });
    return K;
  },
  /* a sprung side buffer at an end: its face at x = s · (X0 + len); `wide`: an oblong head */
  buffer(K, s, X0, z, y = 1.06, len = 0.47, wide = false) {
    K.at(K.frame(s * X0, y, z, s > 0 ? 0 : Math.PI), () => {
      K.ink(0x3e3b3a).cyl([0, 0, 0], [len - 0.2, 0, 0], 0.11, 0.09, 8, false);
      K.ink(0x544f4c, KIND.metal).cyl([len - 0.2, 0, 0], [len - 0.05, 0, 0], 0.075, 0.075, 6, false);
      // (a wide head: the modern European buffer, an oblong plate)
      if (wide) K.ink(0x4b4744).slab(len - 0.05, len, -0.17, 0.17, -0.31, 0.31);
      else K.ink(0x4b4744).cyl([len - 0.05, 0, 0], [len, 0, 0], 0.22, 0.22, 10, true);
    });
    return K;
  },
  /* a tank along x under a floor or on a roof: dished ends */
  tank(K, x0, x1, y, z, r, n = 10) {
    return K.at([0, y, z], () =>
      K.lathe(
        [
          [x0, 0],
          [x0 + r * 0.12, r * 0.62],
          [x0 + r * 0.45, r],
          [x1 - r * 0.45, r],
          [x1 - r * 0.12, r * 0.62],
          [x1, 0],
        ],
        n
      )
    );
  },
  /* a ladder of rungs between two rails on a wall (in a `side` / `end` frame): x0…x1 wide, y0…y1 */
  ladder(K, x0, x1, y0, y1, n, off = 0.07, r = 0.016) {
    K.tube(
      [
        [x0, y0, off],
        [x0, y1, off],
      ],
      r,
      4
    );
    K.tube(
      [
        [x1, y0, off],
        [x1, y1, off],
      ],
      r,
      4
    );
    for (let i = 0; i < n; i++) {
      const y = y0 + ((i + 0.5) / n) * (y1 - y0);
      K.tube(
        [
          [x0, y, off],
          [x1, y, off],
        ],
        r,
        4
      );
    }
    return K;
  },
  /* a grab rail standing off a wall (in a wall's frame): from (x, y0) up to (x, y1) */
  grab(K, x, y0, y1, off = 0.07, r = 0.017) {
    return K.tube(
      [
        [x, y0, 0],
        [x, y0, off],
        [x, y1, off],
        [x, y1, 0],
      ],
      r,
      4
    );
  },
  /* the angle of a pantograph's lower arm at which its strips are at the wire: `h(a)` their height over the rails */
  WIRE: 5.88,
  risen(h) {
    let a = 0.05,
      b = 1.05;
    for (let i = 0; i < 24; i++) h((a + b) / 2) < PARTS.WIRE ? (a = (a + b) / 2) : (b = (a + b) / 2);
    return (a + b) / 2;
  },
  /* A diamond pantograph on its insulators at (x, y) on a roof: a base, two lower frames hinged on it, two upper
     frames hinged on those, the head with its two strips. Written risen (the pose it works in); its five bones fold
     it. Returns set(bones, q): q = 0 folded … 1 up to the wire. Written in a frame that is not turned (the bones
     turn about the model's z). */
  pantoDiamond(K, x, y, col = 'panto') {
    const b = 0.45,
      L1 = 1.3,
      L2 = 1.8,
      yp = 0.34,
      deg = Math.PI / 180,
      A_REF = 30 * deg,
      A_MIN = 3 * deg,
      beta = a => Math.acos((b + L1 * Math.cos(a)) / L2),
      top = a => yp + L1 * Math.sin(a) + L2 * Math.sin(beta(a)),
      A_MAX = PARTS.risen(a => y + top(a) + 0.11),
      kx = b + L1 * Math.cos(A_REF),
      ky = yp + L1 * Math.sin(A_REF),
      hy = top(A_REF),
      B = {};
    K.at([x, y, 0], () => {
      // the base on four ribbed insulators
      K.ribs(0x6a3a2c, 0.07, RIB.y, 1);
      for (const ix of [-b, b])
        for (const iz of [-0.52, 0.52]) K.cyl([ix, 0, iz], [ix, yp - 0.06, iz], 0.075, 0.055, 7, true);
      K.ink(col);
      K.sym(() => K.slab(-b - 0.12, b + 0.12, yp - 0.07, yp - 0.01, 0.48, 0.56));
      for (const ix of [-b, b]) K.slab(ix - 0.03, ix + 0.03, yp - 0.07, yp - 0.01, -0.5, 0.5);
      for (const s of [-1, 1]) {
        const n = s < 0 ? 'A' : 'B',
          lower = (B['l' + n] = K.bone('panto lower ' + n, [s * b, yp, 0])),
          upper = (B['u' + n] = K.bone('panto upper ' + n, [s * kx, ky, 0], lower));
        K.rig(lower, () => {
          K.ink(col);
          K.sym(() =>
            K.tube(
              [
                [s * b, yp, 0.5],
                [s * kx, ky, 0.44],
              ],
              0.032,
              5
            )
          );
          K.tube(
            [
              [s * kx, ky, -0.46],
              [s * kx, ky, 0.46],
            ],
            0.03,
            5
          );
        });
        K.rig(upper, () => {
          K.ink(col);
          K.sym(() =>
            K.tube(
              [
                [s * kx, ky, 0.44],
                [s * 0.06, hy, 0.3],
              ],
              0.026,
              5
            )
          );
          K.tube(
            [
              [s * kx, ky, -0.42],
              [s * 0.06, hy, 0.28],
            ],
            0.016,
            4
          );
        });
      }
      B.head = K.bone('panto head', [0, hy, 0]);
      K.rig(B.head, () => {
        K.ink(col);
        K.tube(
          [
            [0, hy, -0.3],
            [0, hy, 0.3],
          ],
          0.03,
          5
        );
        K.sym(() => {
          K.ink(col).slab(-0.22, 0.22, hy + 0.02, hy + 0.06, 0.26, 0.3);
          for (const sx of [-0.2, 0.2]) {
            // a strip of carbon on its carrier, its horn bent down at the end
            K.ink(0x1c1c1d, KIND.dark).slab(sx - 0.03, sx + 0.03, hy + 0.06, hy + 0.11, 0, 0.62);
            K.ink(col).tube(
              [
                [sx, hy + 0.08, 0.62],
                [sx, hy + 0.02, 0.82],
                [sx, hy - 0.16, 0.98],
              ],
              0.02,
              4
            );
          }
        });
      });
    });
    return {
      bones: B,
      set(bones, q) {
        const a = A_MIN + (A_MAX - A_MIN) * clamp(q, 0, 1),
          da = a - A_REF,
          db = beta(a) - beta(A_REF);
        bones[B.lA].rz = -da;
        bones[B.uA].rz = db + da;
        bones[B.lB].rz = da;
        bones[B.uB].rz = -db - da;
        bones[B.head].y = top(a) - top(A_REF);
      },
    };
  },
};

/* every bogie (and every single axle) is on a bone of its own, 'bogie': where the gauge changes a vehicle is lifted
   off them, they roll away and others come (js/gauge.js) */
for (const k of ['bogieFreight', 'bogiePass', 'bogieLoco', 'bogieY25', 'bogieCoach', 'axle']) {
  const f = PARTS[k];
  PARTS[k] = (K, x, ...o) => K.rig(K.bone('bogie', [x, 0, 0]), () => f(K, x, ...o));
}

const STOCK = (() => {
  // (no prototype: a name out of a save code is a vehicle's, or nothing)
  const DEFS = Object.create(null),
    TPL = new Map();
  // what a locomotive's panes show by night (`kitA.y`, js/kit.js): its engine on, and which cab it is driven from
  const ENGINE = { on: 0.2, front: 0.5, rear: 0.8 };
  const ROLL = 2000 * Math.PI; // m: the metres run wrap here (a wheel's face jumps once in 6 km, for a frame)

  function def(name, d) {
    DEFS[name] = { name, ...d };
  }
  function seedOf(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  /* the template of a vehicle (with a cargo, if it carries one): built once (`fresh`: built again and not kept —
     the tests compare two builds) */
  function template(name, cargo = '', fresh = false) {
    const key = name + '|' + cargo;
    let t = TPL.get(key);
    if (t && !fresh) return t;
    const d = DEFS[name];
    if (!d) throw new Error('no such vehicle: ' + name);
    const K = KIT.open(seedOf(key)),
      meta = d.build(K, { cargo });
    t = KIT.close();
    t.meta = meta;
    if (!fresh) TPL.set(key, t);
    return t;
  }
  /* are the models of a list all made? One of those that are not is made, and it says no: a step for each, or a whole
     train of a country not seen before is a hitch of several frames */
  function ready(list) {
    for (const q of list) {
      for (const u of DEFS[q.name].unit || [{}]) {
        const name = u.name || q.name,
          D = DEFS[name],
          cargo = D.cargo ? (q.cargo ?? D.cargo[0]) : '';
        if (TPL.has(name + '|' + cargo)) continue;
        template(name, cargo);
        return false;
      }
    }
    return true;
  }
  /* a vehicle: o = { livery (a key of the definition's, or { slot: colour }), cargo, seed } */
  function make(name, o = {}) {
    const d = DEFS[name],
      cargo = d.cargo ? (o.cargo ?? d.cargo[0]) : '',
      t = template(name, cargo),
      lk = typeof o.livery === 'string' && d.liveries[o.livery] ? o.livery : Object.keys(d.liveries)[0],
      livery = typeof o.livery === 'object' && o.livery ? o.livery : d.liveries[lk],
      mesh = SKY.moving(KIT.mesh(t, livery, o.seed ?? 0)),
      meta = t.meta,
      last = { doors: -1, pantograph: -1, load: -1 },
      wheels = t.bones
        .map((b, i) => ({ x: b.pivot[0], bone: b.name === 'bogie' ? mesh.userData.bones[i] : null }))
        .filter(w => w.bone);
    let turned = false; // (a bogie is not as it was drawn last)
    const v = {
      name,
      def: d,
      engine: d.kind === 'loco' || !!d.cab,
      // does it run by the wire: an electric, or a car of a set with the set's pantograph on it
      electric: d.power === 'electric' || t.bones.some(b => b.name === 'panto head'),
      mesh,
      cargo,
      livery: lk,
      colours: livery,
      length: meta.couplers[1] - meta.couplers[0],
      couplers: meta.couplers,
      bogies: meta.bogies,
      tris: t.tris,
      wheels,
      /* its bogie number i: on rails g metres apart, dx along the vehicle, dy up and dz aside from its place under
         it, turned by ry (on its way through a pair of points) */
      rail(i, g, dx = 0, dy = 0, dz = 0, ry = 0) {
        const b = wheels[i].bone,
          sz = g / d.gauge;
        if (b.sz === sz && b.x === dx && b.y === dy && b.z === dz && b.ry === ry) return;
        b.sz = sz;
        b.x = dx;
        b.y = dy;
        b.z = dz;
        b.ry = ry;
        turned = true;
      },
      /* what it shows: doors, pantograph, load, lamps (a change of pose only when one of them changed) */
      set(st) {
        const L = st.lights || {},
          u = mesh.userData;
        u.kitL.set(L.fw || 0, L.fr || 0, L.rw || 0, L.rr || 0);
        // (over 1: lit from outside, in a hall)
        u.kitA.y = v.lit > 1 ? v.lit : !v.engine ? 0 : L.cab ? (v.flip ? ENGINE.rear : ENGINE.front) : ENGINE.on;
        const doors = st.doors || 0,
          panto = st.pantograph ?? 1,
          load = st.load ?? 1;
        if (meta.pose && (doors !== last.doors || panto !== last.pantograph || load !== last.load)) {
          Object.assign(last, { doors, pantograph: panto, load });
          meta.pose(u.bones, { doors, pantograph: panto, load });
          turned = true;
        }
        if (turned) KIT.pose(mesh);
        turned = false;
      },
      /* a step of time: the wheels roll by its speed (backwards if it is turned round in its train) */
      tick(dt, st) {
        const u = mesh.userData;
        u.kitA.x = (u.kitA.x + (st.v || 0) * dt * (v.flip ? -1 : 1) + ROLL) % ROLL;
        // (what moves by itself on it: js/stock-special.js)
        const own = meta.live && meta.live(u.bones, st, dt, v);
        if (meta.live) turned = true;
        v.set(st);
        if (own) u.kitL.x = Math.max(u.kitL.x, own.fw || 0);
      },
    };
    // (what is asked of a mesh in the scene: js/smoke.js)
    mesh.userData.unit = v;
    v.set({});
    return v;
  }

  /* A row of vehicles coupled: `list` of names or { name, livery, cargo, load, flip (turned end for end) }. The
     group's origin is the front coupler's face; the train runs toward +X and its vehicles trail toward −X.
     tick(dt, st): st as a vehicle's, `lights` worked out here — white ahead on the first, red behind on the last. */
  function consist(list, o = {}) {
    const group = new THREE.Group(),
      vehicles = [];
    let off = 0;
    /* a locomotive of several vehicles (two sections back to back) is one name in the list: its definition's `unit`
       says what stands for it — [{ name?, flip? }, …], front first */
    const all = [];
    for (const it of list) {
      const q = typeof it === 'string' ? { name: it } : it,
        u = DEFS[q.name].unit;
      if (!u) all.push(q);
      else
        for (const p of q.flip ? [...u].reverse() : u)
          all.push({ ...q, name: p.name || q.name, flip: !!p.flip !== !!q.flip, livery: q.livery });
    }
    all.forEach((q, i) => {
      const v = make(q.name, {
        livery: q.livery ?? o.livery,
        cargo: q.cargo,
        seed: (o.seed || 0) + (q.n ?? i) * 0.37 + 0.11,
      });
      v.flip = !!q.flip;
      v.load = q.load;
      v.item = q.item; // (which entry of the list it stands for, is it a locomotive at the head: js/train.js)
      v.eng = !!q.eng;
      v.coat = q.coat || ''; // (the paint of the awards' it wears: js/flair.js)
      // its front coupler (or, turned round, its rear one) at −off
      v.mesh.rotation.y = v.flip ? Math.PI : 0;
      v.mesh.position.x = -off - (v.flip ? -v.couplers[0] : v.couplers[1]);
      v.x = v.mesh.position.x;
      off += v.length;
      group.add(v.mesh);
      vehicles.push(v);
    });
    /* a red lamp hung on the last wagon, if it has none of its own at that end (goods wagons: a coach's are in its
       wall). It hangs on the wagon: where that goes it goes */
    const last = vehicles[vehicles.length - 1],
      end = last && last.flip ? LAMP.fr : LAMP.rr;
    let lamp = null;
    if (last && last.def.kind !== 'loco' && !LAMPS.of(last.mesh.userData.tpl).some(l => l.ch === end)) {
      const s = last.flip ? 1 : -1;
      lamp = INFRA.make('tail-lamp', {}).mesh;
      lamp.userData.kitL.set(0, 0, 0, 1);
      lamp.castShadow = false; // (a hand's breadth of shadow is not worth a draw)
      SKY.moving(lamp).position.set((s > 0 ? last.couplers[1] : last.couplers[0]) - s * 0.42, 1.24, 0);
      last.mesh.add(lamp);
    }
    const c = {
      group,
      vehicles,
      lamp,
      length: off,
      tick(dt, st = {}) {
        const n = vehicles.length,
          night = st.night || 0;
        vehicles.forEach((v, i) => {
          const head = i === 0 && (v.def.kind === 'loco' || v.def.cab) ? 1 : 0,
            tail = i === n - 1 ? 1 : 0,
            L = v.flip ? { rw: head, fr: tail } : { fw: head, rr: tail };
          L.cab = head;
          // (one that moves by itself, or has its own pantograph up or down)
          v.tick(dt, {
            ...st,
            v: v.run ?? st.v,
            pantograph: v.panto ?? st.pantograph,
            load: v.load ?? st.load,
            lights: st.lights || L,
          });
        });
      },
      dispose() {
        if (lamp) {
          lamp.removeFromParent();
          if (typeof forget === 'function') forget(lamp);
        }
        for (const v of vehicles) {
          group.remove(v.mesh);
          if (typeof forget === 'function') forget(v.mesh);
        }
      },
    };
    c.tick(0, {});
    return c;
  }

  return { def, make, consist, template, ready, DEFS, TPL, names: () => Object.keys(DEFS) };
})();
