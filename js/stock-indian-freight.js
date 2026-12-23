'use strict';
/* Freight wagons of the Indian theme (see js/stock-indian.js for the theme): short, heavy and oxide red — the open
   wagon, the covered van, the tank wagon, the low container flat — and the brake van that closes a goods train. All
   on the centre coupler. */
(() => {
  const G = IND.G,
    IRON = 0x1e1e1e;
  const meta = (X, bogies, pose) => ({ couplers: [-X - IND.CPL, X + IND.CPL], bogies, pose });
  const OXIDE = {
    red: { body: 0x7a3a2c, frame: 0x26282a, stencil: 0xe6e2d6, roof: 0x6a4a40 },
    brown: { body: 0x5a3a2c, frame: 0x26282a, stencil: 0xe6e2d6, roof: 0x55504c },
    grey: { body: 0x8a8e91, frame: 0x26282a, stencil: 0x2a2a2a, roof: 0x7a7e82 },
    green: { body: 0x3f6b52, frame: 0x26282a, stencil: 0xe6e2d6, roof: 0x55595c },
  };
  /* a ladder at the left end of each side (at half-width hw) */
  function ladders(K, X, hw, y0, y1, n) {
    K.sym(s =>
      K.ink(IRON, KIND.metal).at([0, 0, hw], () =>
        PARTS.ladder(K, -s * (X - 0.34) - 0.19, -s * (X - 0.34) + 0.19, y0, y1, n, 0.06, 0.016)
      )
    );
  }
  /* a brake wheel on an end wall (in the frame on top; s the end) */
  function wheel(K, s, X, y) {
    K.end(s, X, () => {
      K.ink(0x2a2a2a).slab(0.5, 0.8, y - 0.2, y + 0.2, 0, 0.1);
      K.ink(IRON, KIND.metal).cyl([0.65, y, 0.1], [0.65, y, 0.16], 0.24, 0.24, 12, true);
    });
  }

  /* ---------- the open wagon: short and deep, close ribs down its sides, two flap doors in each ---------- */
  STOCK.def('ind-open', {
    theme: 'indian',
    kind: 'freight',
    title: 'Open wagon',
    gauge: G,
    cargo: ['coal', 'ore', 'gravel', 'sand', 'none'],
    liveries: OXIDE,
    build(K, o) {
      const X = 4.9,
        hw = 1.6,
        Y0 = 1.26,
        Y1 = 3.2,
        FLOOR = 1.4;
      K.sym(s => {
        K.ribs('body', 0.46, RIB.x, 0.6).slab(-X, X, Y0, Y1, hw - 0.05, hw, { skip: '-z' });
        K.ink(0x3f342e).quad([-X, Y0, hw - 0.05], [-X, Y1, hw - 0.05], [X, Y1, hw - 0.05], [X, Y0, hw - 0.05]);
        K.at([0, 0, hw], () => {
          K.ink('body*0.86')
            .slab(-X, X, Y1 - 0.14, Y1 + 0.04, -0.03, 0.09)
            .slab(-X, X, Y0, Y0 + 0.12, 0, 0.06);
          // the doors: a flap each side of the middle, its hinges along the top
          for (const x of [-2.2, 2.2]) {
            K.ink('body*0.93').slab(x - 1.05, x + 1.05, Y0 + 0.14, 2.5, 0, 0.045);
            K.ink(IRON, KIND.metal);
            for (const d of [-0.7, 0, 0.7]) K.slab(x + d - 0.05, x + d + 0.05, 2.36, 2.62, 0.045, 0.07);
          }
          K.ink('stencil');
          K.greek(-0.5, 2.74, 1.0, 0.3, 2, 0.012);
          K.greek(s * 2.2 - 0.45, 1.7, 0.9, 0.44, 3, 0.052);
        });
        K.ink('frame').slab(-X, X, 1.04, Y0, hw - 0.16, hw - 0.02);
      });
      for (const s of [-1, 1]) {
        K.ribs('body', 0.46, RIB.z, 0.6).slab(s * X - 0.03, s * X + 0.03, Y0, Y1, -hw, hw);
        K.ink('body*0.86').slab(s * X - 0.04, s * X + 0.09, Y1 - 0.14, Y1 + 0.04, -hw - 0.09, hw + 0.09);
        IND.cbc(K, s, X);
      }
      K.ink(0x3f342e).slab(-X, X, Y0, FLOOR, -hw + 0.05, hw - 0.05);
      K.ink('frame').slab(-X, X, 0.98, Y0, -0.2, 0.2);
      ladders(K, X, hw + 0.02, 1.4, 3.1, 6);
      wheel(K, -1, X + 0.03, 2.2);
      CARGO.brakes(K);
      let pose = null;
      if (o.cargo !== 'none') {
        const b = K.bone('load', [0, FLOOR - 0.04, 0]);
        K.rig(b, () =>
          CARGO.heap(K, -X + 0.04, X - 0.04, -hw + 0.06, hw - 0.06, Y1 - 0.26, CARGO.HEAP[o.cargo], {
            mounds: 2,
            nx: 13,
          })
        );
        pose = (bones, st) => (bones[b].sy = Math.max(0.0001, st.load));
      }
      PARTS.bogieFreight(K, -3.26, G);
      PARTS.bogieFreight(K, 3.26, G);
      return meta(X, [-3.26, 3.26], pose);
    },
  });

  /* ---------- the covered van: pressed sides under a round roof, two doors a side ---------- */
  STOCK.def('ind-van', {
    theme: 'indian',
    kind: 'freight',
    title: 'Covered van',
    gauge: G,
    liveries: OXIDE,
    build(K) {
      const X = 7.0,
        hw = 1.58,
        Y = { f: 1.2, sill: 1.4, cant: 3.5, top: 4.2 },
        ring = K.section({ hw, y0: Y.f, y1: Y.cant, y2: Y.top, ys: [Y.sill], n: 5, pow: 2 }),
        doors = [];
      PARTS.hood(K, ring, -X, X, (z, end) => {
        if (z === 'roof') K.ribs('roof', 0.9, RIB.x, 0.5);
        else if (z === 'floor' || z === 0) K.ink('frame');
        else if (end) K.ribs('body', 0.4, RIB.y, 0.7);
        else K.ribs('body', 0.44, RIB.x, 0.5);
      });
      K.sym(s => {
        K.at([0, 0, hw], () => {
          K.ink('body*0.86')
            .slab(-X, X, Y.cant - 0.1, Y.cant + 0.02, 0, 0.06)
            .slab(-X, X, Y.sill, Y.sill + 0.1, 0, 0.05);
          // two doorways, each with its leaf on a rail: they slide away from the middle
          for (const d of [-1, 1]) {
            const x = d * 3.3,
              b = K.bone('door', [0, 0, 0]);
            doors.push({ b, dx: d * 1.7 });
            K.ink(0x0c0c0d, KIND.dark).rect(x - 0.8, Y.sill, x + 0.8, 3.3, 0.008);
            CARGO.stacks(K, x - 0.75, x + 0.75, Y.sill, 3.2);
            K.ink('frame').slab(x - 0.9 + (d > 0 ? 0 : -1.7), x + 0.9 + (d > 0 ? 1.7 : 0), 3.32, 3.4, 0.02, 0.11);
            K.rig(b, () => {
              K.ribs('body*0.95', 0.4, RIB.y, 0.5).slab(x - 0.85, x + 0.85, Y.sill, 3.32, 0.03, 0.08);
              K.ink(IRON, KIND.metal);
              PARTS.grab(K, x - d * 0.6, 2.0, 2.5, 0.14);
            });
          }
          K.ink('stencil');
          K.greek(-0.6, 2.5, 1.2, 0.6, 3, 0.012);
          K.greek(-0.5, 1.7, 1.0, 0.3, 2, 0.012);
        });
      });
      for (const s of [-1, 1]) IND.cbc(K, s, X);
      ladders(K, X, hw, 1.5, 3.4, 6);
      wheel(K, -1, X, 2.4);
      K.ink('frame').slab(-X, X, 0.98, Y.f, -0.2, 0.2);
      CARGO.brakes(K);
      PARTS.bogieFreight(K, -4.9, G);
      PARTS.bogieFreight(K, 4.9, G);
      return meta(X, [-4.9, 4.9], (bones, st) => {
        for (const d of doors) bones[d.b].x = d.dx * st.doors;
      });
    },
  });

  /* ---------- the tank wagon: a barrel on a full frame, a band round its middle ---------- */
  STOCK.def('ind-tank', {
    theme: 'indian',
    kind: 'freight',
    title: 'Tank wagon',
    gauge: G,
    liveries: {
      grey: { body: 0x9a9da0, band: 0xb9302a, frame: 0x26282a, stencil: 0x2a2a2a },
      black: { body: 0x26282a, band: 0xe6c84a, frame: 0x26282a, stencil: 0xe6e2d6 },
      yellow: { body: 0xd3a21f, band: 0x26282a, frame: 0x26282a, stencil: 0x2a2a2a },
      white: { body: 0xdcdedd, band: 0x2f4f8f, frame: 0x26282a, stencil: 0x2a2a2a },
    },
    build(K) {
      const X = 5.9,
        R = 1.4,
        YC = 2.8,
        TOP = YC + R;
      K.at([0, YC, 0], () =>
        K.lathe(
          [
            [-5.5, 0],
            [-5.43, 0.75],
            [-5.25, 1.2],
            [-4.95, R],
            [-0.6, R],
            [0.6, R],
            [4.95, R],
            [5.25, 1.2],
            [5.43, 0.75],
            [5.5, 0],
          ],
          18,
          { cell: i => (K.ink(i === 4 ? 'band' : 'body'), true) }
        )
      );
      // the frame: side beams from end to end, saddles under the barrel; the manway and its rail
      K.ink('frame').slab(-X, X, 1.04, 1.3, -1.4, 1.4);
      for (const x of [-3.6, 0, 3.6]) K.slab(x - 0.2, x + 0.2, 1.3, 1.9, -1.0, 1.0, { t: [0, 0.3] });
      K.ink('body*0.88').cyl([0, TOP - 0.05, 0], [0, TOP + 0.26, 0], 0.42, 0.42, 12, true);
      K.ribs('frame', 0.1, RIB.x, 1).slab(-1.6, 1.6, TOP - 0.02, TOP + 0.03, -0.34, 0.34);
      K.ink(IRON, KIND.metal);
      K.sym(s => {
        K.tube(
          [
            [-1.6, TOP + 0.03, 0.34],
            [-1.6, TOP + 0.46, 0.34],
            [1.6, TOP + 0.46, 0.34],
            [1.6, TOP + 0.03, 0.34],
          ],
          0.018,
          4
        );
        const xl = -s * 1.2;
        for (const x of [xl - 0.2, xl + 0.2])
          K.tube(
            [
              [x, 1.3, 1.4],
              [x, 2.9, 1.46],
              [x, 3.6, 1.24],
              [x, 3.95, 0.95],
              [x, TOP, 0.38],
            ],
            0.018,
            4
          );
        for (let i = 0; i < 5; i++)
          K.tube(
            [
              [xl - 0.2, 1.6 + i * 0.3, 1.41 + i * 0.011],
              [xl + 0.2, 1.6 + i * 0.3, 1.41 + i * 0.011],
            ],
            0.016,
            4
          );
        K.ink('stencil').at([0, 0, R + 0.014], () => K.greek(s * 2.8 - 0.7, YC - 0.2, 1.4, 0.46, 3, 0));
        K.ink(IRON, KIND.metal);
      });
      for (const s of [-1, 1]) {
        K.tube(
          [
            [s * (X - 0.05), 1.3, -1.3],
            [s * (X - 0.05), 2.2, -1.3],
            [s * (X - 0.05), 2.2, 1.3],
            [s * (X - 0.05), 1.3, 1.3],
          ],
          0.02,
          4
        );
        IND.cbc(K, s, X, 'frame', 0.9, 1.3);
      }
      K.ink(0x2f2f30).cyl([0, 0.8, 0], [0, 1.1, 0], 0.15, 0.2, 8, true);
      CARGO.brakes(K, 2.0);
      PARTS.bogieFreight(K, -3.9, G);
      PARTS.bogieFreight(K, 3.9, G);
      return meta(X, [-3.9, 3.9]);
    },
  });

  /* ---------- the container flat: a low frame for one long container or two short ones ---------- */
  STOCK.def('ind-flat', {
    theme: 'indian',
    kind: 'freight',
    title: 'Container flat',
    gauge: G,
    cargo: ['c40', 'c20x2', 'none'],
    liveries: {
      blue: { body: 0x3f6a9c, frame: 0x26282a, stencil: 0xe6e6de },
      red: { body: 0x7a3a2c, frame: 0x26282a, stencil: 0xe6e2d6 },
      grey: { body: 0x6c7073, frame: 0x26282a, stencil: 0xe6e6de },
    },
    build(K, o) {
      const X = 6.6,
        D = 1.12,
        L = CARGO.loader(K, D);
      K.sym(s => {
        K.ink('body').slab(-X, X, 0.9, D, 1.08, 1.28);
        K.ink('stencil').at([0, 0, 1.28], () => K.greek(-s * 2.6 - 0.6, 0.94, 1.2, 0.13, 1, 0.006));
      });
      K.ink('body').plate(
        [
          [-X, D - 0.04],
          [-X, 0.92],
          [-2.6, 0.62],
          [2.6, 0.62],
          [X, 0.92],
          [X, D - 0.04],
        ],
        -0.19,
        0.19
      );
      for (let k = 0; k <= 4; k++) {
        const x = -6.1 + k * 3.05;
        K.ink('body').slab(x - 0.1, x + 0.1, 0.94, D - 0.02, -1.1, 1.1);
        K.ink('frame');
        K.sym(() => K.slab(x - 0.08, x + 0.08, D, D + 0.07, 1.1, 1.26));
      }
      for (const s of [-1, 1]) IND.cbc(K, s, X, 'body', 0.9, D, 1.28);
      K.ink(IRON, KIND.metal).cyl([-X + 0.14, D, 0.9], [-X + 0.14, D + 1.0, 0.9], 0.025, 0.025, 5, true);
      K.cyl([-X + 0.14, D + 1.0, 0.9], [-X + 0.14, D + 1.04, 0.9], 0.2, 0.2, 10, true);
      CARGO.brakes(K);
      if (o.cargo === 'c40') L.piece(0, () => CARGO.container(K, -6.1, 6.09, L.pick(CARGO.BOXES)));
      else if (o.cargo === 'c20x2') {
        L.piece(0, () => CARGO.container(K, -6.1, -0.04, L.pick(CARGO.BOXES)));
        L.piece(0.5, () => CARGO.container(K, 0.04, 6.1, L.pick(CARGO.BOXES)));
      }
      PARTS.bogieFreight(K, -4.5, G);
      PARTS.bogieFreight(K, 4.5, G);
      return meta(X, [-4.5, 4.5], L.pieces.length ? L.pose : null);
    },
  });

  /* ---------- the brake van: the guard's cabin on four wheels at the tail of a goods train, a verandah at each
     end, a lookout each side ---------- */
  STOCK.def('ind-brake', {
    theme: 'indian',
    kind: 'freight',
    title: 'Brake van',
    gauge: G,
    liveries: {
      red: { body: 0x7a3a2c, band: 0xe6c84a, roof: 0x6a4a40, frame: 0x26282a, trim: 0xe6c84a, stencil: 0xe6c84a },
      brown: { body: 0x5a3a2c, band: 0xe6e2d6, roof: 0x55504c, frame: 0x26282a, trim: 0xe6e2d6, stencil: 0xe6e2d6 },
      grey: { body: 0x8a8e91, band: 0xb9302a, roof: 0x7a7e82, frame: 0x26282a, trim: 0xe6e2d6, stencil: 0xe6e2d6 },
    },
    build(K) {
      const XP = 4.4,
        XB = 2.9,
        hw = 1.52,
        Y = { f: 1.3, sill: 1.5, cant: 3.3, top: 3.74 },
        ring = K.section({ hw, y0: Y.f, y1: Y.cant, y2: Y.top, ys: [Y.sill], n: 4, pow: 2.1 }),
        GL = { mode: GLASS.saloon, r: 0.04, frame: 0x2a2520, fw: 0.04 };
      PARTS.hood(K, ring, -XB, XB, (z, end) => {
        if (z === 'roof') K.ink('roof');
        else if (z === 'floor' || z === 0) K.ink('frame');
        else K.ribs(end ? 'body*0.94' : 'body', 0.3, RIB.x, 0.35);
      });
      // the roof runs out over both verandahs: a thin shell over the cabin's own
      const shell = K.section({ hw: hw + 0.03, y0: Y.cant - 0.07, y1: Y.cant, y2: Y.top + 0.025, n: 4, pow: 2.1 });
      K.ink('roof').loft(
        [-XP + 0.1, XP - 0.1].map(x => ({ x, ring: shell })),
        { crease: 40, caps: 'both' }
      );
      for (const s of [-1, 1]) {
        K.side(s, hw, () => {
          K.pane(-1.9, 2.4, -1.2, 3.0, GL);
          K.pane(1.2, 2.4, 1.9, 3.0, GL);
          // the lookout: a box out of the wall with a pane fore and aft
          K.ink('body').slab(-0.5, 0.5, 2.2, 3.2, 0, 0.14);
          K.pane(-0.4, 2.5, 0.4, 3.0, { ...GL, off: 0.15 });
          K.ink('band').rect(-XB, 1.9, -0.5, 2.0, 0.008).rect(0.5, 1.9, XB, 2.0, 0.008);
          K.ink('stencil').greek(-2.2, 1.6, 1.0, 0.2, 1, 0.012);
        });
        // the end wall: the door, a window, the tail lamp; the verandah: its floor, rails, steps
        K.end(s, XB, () => {
          K.ink('body*0.86').rect(-0.36, Y.sill, 0.36, 3.1, 0.012);
          K.pane(-0.22, 2.42, 0.22, 2.96, { ...GL, off: 0.014 });
          K.pane(0.6, 2.42, 1.1, 2.96, GL);
          K.lamp(-1.0, 2.7, 0.08, 0xff2a1a, s > 0 ? LAMP.fr : LAMP.rr, 1);
        });
        const [a, b] = s > 0 ? [XB, XP] : [-XP, -XB];
        K.ribs('frame', 0.14, RIB.x, 0.6).slab(a, b, 1.14, Y.f, -hw, hw);
        K.at(K.frame(0, 0, 0, s > 0 ? 0 : Math.PI), () => {
          K.sym(() => {
            K.ink('frame');
            for (const y of [0.56, 0.86]) K.slab(XB + 0.25, XP - 0.25, y, y + 0.05, 1.1, hw + 0.04);
            K.ink('trim', KIND.metal).tube(
              [
                [XP - 0.06, Y.f, hw - 0.04],
                [XP - 0.06, Y.f + 1.0, hw - 0.04],
                [XP - 0.06, Y.f + 1.0, 0.42],
                [XP - 0.06, Y.f, 0.42],
              ],
              0.02,
              4
            );
            K.tube(
              [
                [XP - 0.06, Y.f + 1.0, hw - 0.04],
                [XP - 0.06, Y.cant - 0.02, hw - 0.08],
              ],
              0.018,
              4
            );
          });
          // the brake's wheel on its column
          K.ink(IRON, KIND.metal).cyl([XP - 0.3, Y.f, -0.85], [XP - 0.3, Y.f + 1.1, -0.85], 0.025, 0.025, 5, true);
          K.cyl([XP - 0.3, Y.f + 1.1, -0.85], [XP - 0.3, Y.f + 1.14, -0.85], 0.2, 0.2, 10, true);
        });
        IND.cbc(K, s, XP, 'frame', 0.9, 1.14);
      }
      K.ink(0x242424).cyl([1.6, Y.top - 0.2, 0.6], [1.6, Y.top + 0.4, 0.6], 0.07, 0.07, 7, true);
      K.ink('frame').slab(-XP, XP, 0.98, 1.14, -0.2, 0.2);
      K.sym(() => K.slab(-XP, XP, 1.0, 1.14, 1.08, 1.3));
      CARGO.brakes(K, 0.2);
      PARTS.axle(K, -2.3, G, 0.5);
      PARTS.axle(K, 2.3, G, 0.5);
      return meta(XP, [-2.3, 2.3]);
    },
  });
})();
