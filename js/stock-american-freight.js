'use strict';
/* Freight cars of the North American theme (see js/stock-american.js for the theme): long and high — containers two
   deep in a well, cars behind the screens of a three-deck rack, sawn timber either side of a centre beam — on the
   three-piece bogie, a ladder and a stirrup at every corner, a brake wheel on one end; and the caboose. */
(() => {
  const G = AMER.G;
  const FREIGHT = {
    red: { body: 0x7a3526, frame: 0x2a2c2e, stencil: 0xe6e2d6, roof: 0x9a9d9c, band: 0xe6e2d6 },
    blue: { body: 0x1f4e8c, frame: 0x2a2c2e, stencil: 0xe6e6de, roof: 0x9a9d9c, band: 0xdcab1f },
    yellow: { body: 0xd3a21f, frame: 0x2a2c2e, stencil: 0x2a2a2a, roof: 0x9a9d9c, band: 0x2a2a2a },
    green: { body: 0x2f5d43, frame: 0x2a2c2e, stencil: 0xe6e2d6, roof: 0x9a9d9c, band: 0xe0c040 },
    grey: { body: 0x8a8e91, frame: 0x2a2c2e, stencil: 0x2a2a2a, roof: 0x9a9d9c, band: 0xb9261f },
  };
  const meta = (X, bogies, pose) => ({ couplers: [-X - AMER.CPL, X + AMER.CPL], bogies, pose });
  const IRON = 0x1e1e1e;
  /* at every corner of a car (on its sides, at half-width hw): a ladder y0…y1 of n rungs (0: none) and a stirrup
     under it */
  function corners(K, X, hw, y0, y1, n = 5) {
    K.sym(() =>
      K.at([0, 0, hw], () => {
        K.ink(IRON, KIND.metal);
        for (const e of [-1, 1]) {
          const x = e * (X - 0.36);
          if (n) PARTS.ladder(K, x - 0.21, x + 0.21, y0, y1, n, 0.06, 0.016);
          K.tube(
            [
              [x - 0.2, y0 - 0.02, 0.02],
              [x - 0.2, 0.5, 0.02],
              [x + 0.2, 0.5, 0.02],
              [x + 0.2, y0 - 0.02, 0.02],
            ],
            0.018,
            4
          );
        }
      })
    );
  }
  /* on an end (s): the brake wheel on its housing, a ladder beside it */
  function brakeEnd(K, s, X, y, y0 = 1.3) {
    K.end(s, X, () => {
      K.ink(0x2a2a2a).slab(0.45, 0.75, y - 0.2, y + 0.2, 0, 0.1);
      K.ink(IRON, KIND.metal).cyl([0.6, y, 0.1], [0.6, y, 0.15], 0.05, 0.05, 6, true);
      K.cyl([0.6, y, 0.15], [0.6, y, 0.18], 0.25, 0.25, 12, true);
      PARTS.ladder(K, -1.05, -0.65, y0, y + 0.4, 5, 0.06, 0.016);
    });
  }
  /* a ring of handrail on stanchions round a rectangle on a roof or a platform */
  function fence(K, x0, x1, z0, z1, y, h) {
    K.tube(
      [
        [x0, y + h, z0],
        [x1, y + h, z0],
        [x1, y + h, z1],
        [x0, y + h, z1],
        [x0, y + h, z0],
      ],
      0.018,
      4
    );
    for (const [x, z] of [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ])
      K.tube(
        [
          [x, y, z],
          [x, y + h, z],
        ],
        0.018,
        4
      );
  }

  /* ---------- the boxcar: fifty feet, high, a wide plug door in the middle of each side ---------- */
  STOCK.def('am-boxcar', {
    theme: 'american',
    kind: 'freight',
    title: 'Boxcar',
    gauge: G,
    liveries: FREIGHT,
    build(K) {
      const X = 7.8,
        hw = 1.5,
        Y = { f: 1.08, sill: 1.28, cant: 4.5, top: 4.74 },
        ring = K.section({ hw, y0: Y.f, y1: Y.cant, y2: Y.top, ys: [Y.sill], n: 3, pow: 2.6 }),
        doors = [];
      PARTS.hood(K, ring, -X, X, (z, end) => {
        if (z === 'roof') K.ribs('roof', 0.95, RIB.x, 0.6);
        else if (z === 'floor' || z === 0) K.ink('frame');
        else if (end) K.ribs('body', 0.36, RIB.y, 0.8);
        else K.ink('body');
      });
      K.sym(s => {
        K.at([0, 0, hw], () => {
          // posts between the panels, the chord under the eaves
          K.ink('body*0.9');
          for (const x of [-7.74, -6.5, -5.3, -4.1, -2.9, 2.9, 4.1, 5.3, 6.5, 7.74])
            K.slab(x - 0.045, x + 0.045, Y.sill, Y.cant, 0, 0.05);
          K.slab(-X, X, Y.cant - 0.1, Y.cant + 0.02, 0, 0.06);
          // the door: the dark of the car behind it, the leaf hung on its rails, its bars and their handles
          K.ink(0x0c0c0d, KIND.dark).rect(-1.5, Y.sill, 1.5, 4.3, 0.008);
          CARGO.stacks(K, -1.4, 1.4, Y.sill, 4.1);
          K.ink('frame')
            .slab(-1.7, 4.8, 4.32, 4.4, 0.02, 0.11)
            .slab(-1.7, 4.8, Y.sill - 0.08, Y.sill, 0.02, 0.11);
          const b = K.bone('door', [0, 0, 0]);
          doors.push(b);
          K.rig(b, () => {
            K.ribs('body*0.96', 1.0, RIB.y, 0.5).slab(-1.56, 1.56, Y.sill, 4.32, 0.03, 0.08);
            K.ink(0xb9bdbd, KIND.metal);
            for (const x of [-0.75, 0.75])
              K.tube(
                [
                  [x, Y.sill + 0.04, 0.1],
                  [x, 4.28, 0.1],
                ],
                0.022,
                4
              );
            K.ink(IRON, KIND.metal).slab(-0.75, 0.2, 2.2, 2.26, 0.08, 0.13);
          });
          // the road's sign, the car's figures
          K.ink('stencil');
          K.greek(-s * 5.2 - 1.0, 2.9, 2.0, 1.0, 3, 0.012);
          K.greek(s * 4.9 - 0.7, 1.7, 1.4, 0.5, 3, 0.012);
          K.ink('band').rect(-s * 5.2 - 1.0, 2.62, -s * 5.2 + 1.0, 2.72, 0.012);
        });
      });
      for (const s of [-1, 1]) AMER.end(K, s, X);
      corners(K, X, hw, 1.4, 2.9, 5);
      brakeEnd(K, -1, X, 3.3);
      K.ink('frame').slab(-X, X, 0.86, Y.f, -0.2, 0.2);
      CARGO.brakes(K);
      PARTS.bogieFreight(K, -5.9, G);
      PARTS.bogieFreight(K, 5.9, G);
      return meta(X, [-5.9, 5.9], (bones, st) => {
        for (const b of doors) bones[b].x = st.doors * 3.1;
      });
    },
  });

  /* ---------- the covered hopper: three bays, posts down its sides, the slope sheets open to see at the ends ---------- */
  STOCK.def('am-hopper', {
    theme: 'american',
    kind: 'freight',
    title: 'Covered hopper',
    gauge: G,
    liveries: {
      grey: { body: 0xa9adaf, frame: 0x2a2c2e, stencil: 0x2a2a2a },
      red: { body: 0x7a3526, frame: 0x2a2c2e, stencil: 0xe6e2d6 },
      blue: { body: 0x1f4e8c, frame: 0x2a2c2e, stencil: 0xe6e6de },
      yellow: { body: 0xd3a21f, frame: 0x2a2c2e, stencil: 0x2a2a2a },
      green: { body: 0x2f5d43, frame: 0x2a2c2e, stencil: 0xe6e2d6 },
    },
    build(K) {
      const X = 8.5,
        XB = 7.9,
        XS = 5.3,
        hw = 1.5,
        Y = { low: 1.5, high: 3.3, cant: 4.26, top: 4.6 },
        bottom = x => (Math.abs(x) <= XS ? Y.low : Y.low + ((Math.abs(x) - XS) / (XB - XS)) * (Y.high - Y.low)),
        ring = x => K.section({ hw, y0: bottom(x), y1: Y.cant, y2: Y.top, n: 3, pow: 3 });
      K.ink('body').loft(
        [-XB, -XS, 0, XS, XB].map(x => ({ x, ring: ring(x) })),
        { crease: 30, caps: 'both' }
      );
      K.sym(s => {
        // posts, the side sill from end to end, the chord along the eaves
        K.ink('body*0.9');
        for (let k = 0; k < 13; k++) {
          const x = -7.5 + k * 1.25;
          K.slab(x - 0.04, x + 0.04, bottom(x) + 0.01, Y.cant, hw, hw + 0.06);
        }
        K.slab(-XB, XB, Y.cant - 0.08, Y.cant + 0.04, hw, hw + 0.07);
        K.ink('body').slab(-X, X, 1.14, Y.low, hw - 0.14, hw + 0.02);
        K.at([0, 0, hw], () => {
          K.ink('stencil');
          K.greek(-s * 3.1 - 1.0, 3.0, 2.0, 0.9, 3, 0.012);
          K.greek(s * 2.5 - 0.6, 1.9, 1.2, 0.5, 3, 0.012);
        });
        // each end: a post at the corner, a brace up to the slope sheet, the platform's rail
        for (const e of [-1, 1]) {
          K.ink('body').slab(e * (X - 0.1) - 0.05, e * (X - 0.1) + 0.05, Y.low, Y.cant, hw - 0.1, hw);
          K.ink('body*0.9').tube(
            [
              [e * (X - 0.1), Y.low + 0.1, hw - 0.05],
              [e * (XB - 0.9), bottom(XB - 0.9) + 0.05, hw - 0.05],
            ],
            0.04,
            4
          );
          K.tube(
            [
              [e * (X - 0.1), Y.cant - 0.04, hw - 0.05],
              [e * (XB - 0.05), Y.cant - 0.04, hw - 0.05],
            ],
            0.04,
            4
          );
        }
      });
      // along the roof: the trough the grain goes in by under its lids, a walkway each side
      K.ink('body*0.88').slab(-6.9, 6.9, Y.top - 0.04, Y.top + 0.14, -0.28, 0.28);
      K.ink('body*0.8');
      for (let k = 0; k < 6; k++)
        K.slab(-6.6 + k * 2.64 - 0.04, -6.6 + k * 2.64 + 0.04, Y.top + 0.14, Y.top + 0.17, -0.3, 0.3);
      K.ribs('frame', 0.1, RIB.x, 1);
      K.sym(() => K.slab(-7.8, 7.8, Y.top + 0.03, Y.top + 0.07, 0.5, 1.0));
      // three bays and their gates
      for (const cx of [-3.4, 0, 3.4]) {
        const top = [
            [cx - 1.68, Y.low + 0.02, -1.1],
            [cx + 1.68, Y.low + 0.02, -1.1],
            [cx + 1.68, Y.low + 0.02, 1.1],
            [cx - 1.68, Y.low + 0.02, 1.1],
          ],
          foot = [
            [cx - 0.4, 0.56, -0.45],
            [cx + 0.4, 0.56, -0.45],
            [cx + 0.4, 0.56, 0.45],
            [cx - 0.4, 0.56, 0.45],
          ];
        K.ink('body*0.82').surf([top, foot], { closed: true, crease: 1 });
        K.cap(foot, [0, -1, 0]);
        K.ink('frame').slab(cx - 0.5, cx + 0.5, 0.48, 0.58, -0.6, 0.6);
      }
      for (const s of [-1, 1]) {
        // the end platform, the air reservoir across it, the cross beam under the roof's end
        K.ribs('frame', 0.1, RIB.x, 1).slab(s * 7.95 - 0.5, s * 7.95 + 0.5, 1.44, Y.low, -1.4, 1.4);
        K.ink(0x2f3133).cyl([s * 7.8, 1.86, -0.7], [s * 7.8, 1.86, 0.5], 0.2, 0.2, 8, true);
        K.ink('body').slab(s * (X - 0.1) - 0.05, s * (X - 0.1) + 0.05, Y.cant - 0.12, Y.cant, -hw + 0.1, hw - 0.1);
        AMER.end(K, s, X);
      }
      corners(K, X, hw, 1.6, 4.2, 8);
      brakeEnd(K, -1, X - 0.05, 2.6, 1.6);
      K.ink('frame').slab(-X, X, 0.9, 1.2, -0.18, 0.18);
      PARTS.bogieFreight(K, -6.8, G);
      PARTS.bogieFreight(K, 6.8, G);
      return meta(X, [-6.8, 6.8]);
    },
  });

  /* ---------- the coal gondola: a long tub of bare metal, one end in the road's colour ---------- */
  STOCK.def('am-gondola', {
    theme: 'american',
    kind: 'freight',
    title: 'Coal gondola',
    gauge: G,
    cargo: ['coal', 'ore', 'gravel', 'scrap', 'none'],
    liveries: {
      silver: { body: 0xa4a8ab, band: 0xd3a21f, frame: 0x2a2c2e, stencil: 0x2a2a2a },
      black: { body: 0x2c2e30, band: 0xd8d8d0, frame: 0x2a2c2e, stencil: 0xe6e2d6 },
      red: { body: 0x7a3526, band: 0xe0c040, frame: 0x2a2c2e, stencil: 0xe6e2d6 },
      green: { body: 0x2f5d43, band: 0xe0c040, frame: 0x2a2c2e, stencil: 0xe6e2d6 },
    },
    build(K, o) {
      const X = 7.7,
        hw = 1.5,
        Y0 = 1.15,
        Y1 = 3.85,
        FLOOR = 1.3;
      K.sym(s => {
        K.ink('body').slab(-X, X, Y0, Y1, hw - 0.05, hw, { skip: '-z' });
        K.ink(0x55585a).quad([-X, Y0, hw - 0.05], [-X, Y1, hw - 0.05], [X, Y1, hw - 0.05], [X, Y0, hw - 0.05]);
        K.at([0, 0, hw], () => {
          K.ink('band').rect(6.42, Y0 + 0.02, X, Y1 - 0.12, 0.008);
          K.ink('body*0.88');
          for (let k = 0; k <= 12; k++) {
            const x = -7.64 + k * (15.28 / 12);
            K.slab(x - 0.05, x + 0.05, Y0, Y1, 0, 0.07);
          }
          K.slab(-X, X, Y1 - 0.12, Y1 + 0.04, -0.03, 0.09);
          K.ink('stencil');
          K.greek(-s * 3.9 - 0.5, 2.5, 1.0, 0.7, 3, 0.012);
          K.greek(s * 1.3 - 0.5, 1.6, 1.0, 0.36, 2, 0.012);
        });
        K.ink('frame').slab(-X, X, 0.94, Y0, hw - 0.16, hw - 0.02);
      });
      for (const s of [-1, 1]) {
        K.ribs(s > 0 ? 'band' : 'body', 0.6, RIB.y, 0.4).slab(s * X - 0.03, s * X + 0.03, Y0, Y1, -hw, hw);
        K.ink('body*0.88').slab(s * X - 0.04, s * X + 0.09, Y1 - 0.12, Y1 + 0.04, -hw - 0.09, hw + 0.09);
        AMER.end(K, s, X);
      }
      K.ink(0x4a4c4e).slab(-X, X, Y0, FLOOR, -hw + 0.05, hw - 0.05);
      K.ink('frame').slab(-X, X, 0.88, Y0, -0.2, 0.2);
      corners(K, X, hw + 0.05, 1.4, 3.7, 7);
      brakeEnd(K, -1, X, 2.7, 1.4);
      CARGO.brakes(K);
      let pose = null;
      if (o.cargo !== 'none') {
        const b = K.bone('load', [0, FLOOR - 0.04, 0]),
          scrap = o.cargo === 'scrap';
        K.rig(b, () =>
          CARGO.heap(K, -X + 0.04, X - 0.04, -hw + 0.06, hw - 0.06, Y1 - 0.3, CARGO.HEAP[o.cargo], {
            rough: scrap ? 0.5 : 0.07,
            crease: scrap ? 12 : 55,
            h: scrap ? 0.2 : 0.4,
            nx: scrap ? 27 : 19,
            mounds: 5,
          })
        );
        pose = (bones, st) => (bones[b].sy = Math.max(0.0001, st.load));
      }
      PARTS.bogieFreight(K, -5.7, G);
      PARTS.bogieFreight(K, 5.7, G);
      return meta(X, [-5.7, 5.7], pose);
    },
  });

  /* ---------- the tank car: a barrel on two stub sills, a railed platform round its manway, a ladder to it each side ---------- */
  STOCK.def('am-tank', {
    theme: 'american',
    kind: 'freight',
    title: 'Tank car',
    gauge: G,
    liveries: {
      black: { body: 0x26282a, band: 0xd3a21f, frame: 0x2a2c2e, stencil: 0xe6e2d6 },
      white: { body: 0xdcdedd, band: 0xb9261f, frame: 0x2a2c2e, stencil: 0x2a2a2a },
      grey: { body: 0x8f9497, band: 0x1f4e8c, frame: 0x2a2c2e, stencil: 0x2a2a2a },
      green: { body: 0x2f5d43, band: 0xe6e2d6, frame: 0x2a2c2e, stencil: 0xe6e2d6 },
    },
    build(K) {
      const X = 8.6,
        R = 1.42,
        YC = 2.7,
        TOP = YC + R,
        N = 18;
      K.at([0, YC, 0], () =>
        K.lathe(
          [
            [-7.95, 0],
            [-7.88, 0.75],
            [-7.7, 1.2],
            [-7.4, R],
            [-0.7, R],
            [0.7, R],
            [7.4, R],
            [7.7, 1.2],
            [7.88, 0.75],
            [7.95, 0],
          ],
          N,
          { cell: i => (K.ink(i === 4 ? 'band' : 'body'), true) }
        )
      );
      // the manway and its valves under a bonnet, the platform round them and its rail
      K.ink('body*0.88').cyl([0, TOP - 0.04, 0], [0, TOP + 0.3, 0], 0.42, 0.42, 12, true);
      K.cyl([0.75, TOP - 0.04, 0], [0.75, TOP + 0.4, 0], 0.2, 0.2, 8, true);
      K.ribs('frame', 0.1, RIB.x, 1).slab(-1.5, 1.5, TOP + 0.0, TOP + 0.05, -0.95, 0.95);
      K.ink(IRON, KIND.metal);
      fence(K, -1.46, 1.46, -0.91, 0.91, TOP + 0.05, 0.9);
      K.sym(s => {
        // a ladder up each side to the platform
        for (const x of [-0.24, 0.24])
          K.tube(
            [
              [x, 1.2, 1.46],
              [x, 2.9, 1.5],
              [x, TOP + 0.05, 0.95],
            ],
            0.018,
            4
          );
        for (let i = 0; i < 6; i++)
          K.tube(
            [
              [-0.24, 1.4 + i * 0.3, 1.465 + i * 0.007],
              [0.24, 1.4 + i * 0.3, 1.465 + i * 0.007],
            ],
            0.016,
            4
          );
        K.ink('stencil').at([0, 0, R + 0.014], () => {
          K.greek(-s * 3.6 - 0.8, YC - 0.1, 1.6, 0.5, 3, 0);
          K.greek(s * 4.4 - 0.5, YC - 0.3, 1.0, 0.36, 2, 0);
        });
        K.ink(IRON, KIND.metal);
      });
      // a stub sill and a saddle at each end, the platform across the end and its rail; the outlet under the middle
      for (const s of [-1, 1]) {
        K.ink('frame').slab(s * 6.9 - 1.7, s * 6.9 + 1.7, 0.92, 1.22, -0.4, 0.4);
        K.slab(s * 6.6 - 1.3, s * 6.6 + 1.3, 1.02, 1.22, -1.36, 1.36);
        K.slab(s * 6.4 - 0.3, s * 6.4 + 0.3, 1.22, 1.9, -1.0, 1.0, { t: [0, 0.3] });
        K.ribs('frame', 0.1, RIB.x, 1).slab(s * 8.2 - 0.36, s * 8.2 + 0.36, 1.22, 1.27, -1.36, 1.36);
        K.ink(IRON, KIND.metal).tube(
          [
            [s * (X - 0.05), 1.24, -1.3],
            [s * (X - 0.05), 2.2, -1.3],
            [s * (X - 0.05), 2.2, 1.3],
            [s * (X - 0.05), 1.24, 1.3],
          ],
          0.02,
          4
        );
        AMER.end(K, s, X, 'frame', 0.74, 1.22, 1.36);
      }
      brakeEnd(K, -1, X, 1.95, 1.3);
      K.ink(0x2f2f30).cyl([0, 0.72, 0], [0, YC - R + 0.05, 0], 0.15, 0.2, 8, true);
      K.sym(() => K.cyl([0, 0.86, 0], [0, 0.86, 0.9], 0.06, 0.06, 6, true));
      CARGO.brakes(K, 4.2);
      PARTS.bogieFreight(K, -6.6, G);
      PARTS.bogieFreight(K, 6.6, G);
      return meta(X, [-6.6, 6.6]);
    },
  });

  /* ---------- the well car: containers ride low between the bogies, a second one on top of the first ---------- */
  STOCK.def('am-well', {
    theme: 'american',
    kind: 'freight',
    title: 'Double-stack well car',
    gauge: G,
    cargo: ['c40c53', 'c53x2', 'c40x2', 'c20x2c40', 'c40', 'none'],
    liveries: {
      red: { body: 0x8f2f24, frame: 0x2a2c2e, stencil: 0xe6e2d6 },
      blue: { body: 0x1f4e8c, frame: 0x2a2c2e, stencil: 0xe6e6de },
      yellow: { body: 0xd3a21f, frame: 0x2a2c2e, stencil: 0x2a2a2a },
      grey: { body: 0x6c7073, frame: 0x2a2c2e, stencil: 0xe6e6de },
    },
    build(K, o) {
      const X = 10.85,
        XW = 8.2,
        hw = 1.56,
        ZI = 1.34,
        FLOOR = 0.36,
        TOP = 1.16,
        L = CARGO.loader(K, FLOOR);
      // the well: a deep girder each side, bearers across under the containers
      K.sym(s => {
        K.ink('body').plate(
          [
            [-XW - 0.5, TOP],
            [-XW - 0.5, 0.9],
            [-XW + 0.2, 0.28],
            [XW - 0.2, 0.28],
            [XW + 0.5, 0.9],
            [XW + 0.5, TOP],
          ],
          ZI,
          hw
        );
        K.ink('body*0.86').slab(-XW - 0.5, XW + 0.5, TOP, TOP + 0.1, ZI - 0.02, hw + 0.03);
        for (let k = 0; k <= 8; k++) {
          const x = -7.6 + k * 1.9;
          K.slab(x - 0.04, x + 0.04, 0.34, TOP, hw, hw + 0.04);
        }
        K.ink('stencil').at([0, 0, hw], () => {
          K.greek(-s * 3.6 - 0.7, 0.62, 1.4, 0.36, 2, 0.01);
          K.greek(s * 4.4 - 0.5, 0.7, 1.0, 0.2, 1, 0.01);
        });
      });
      K.ink('body*0.8');
      for (let k = 0; k <= 6; k++) {
        const x = -7.5 + k * 2.5;
        K.slab(x - 0.12, x + 0.12, 0.26, FLOOR, -ZI, ZI);
      }
      for (const s of [-1, 1]) {
        // over each bogie: a platform, the posts that guide a container into the well, a rail at the end
        const [a, b] = s > 0 ? [XW + 0.5, X] : [-X, -XW - 0.5];
        K.ink('body').slab(a, b, 0.9, TOP, -1.45, 1.45);
        K.ink('body*0.86');
        for (const z of [-1.4, 1.4])
          K.slab(s * (XW + 0.2) - 0.06, s * (XW + 0.2) + 0.06, TOP, 1.75, z - 0.08, z + 0.08);
        K.ink(IRON, KIND.metal).tube(
          [
            [s * (X - 0.1), TOP, -1.35],
            [s * (X - 0.1), TOP + 0.95, -1.35],
            [s * (X - 0.1), TOP + 0.95, 1.35],
            [s * (X - 0.1), TOP, 1.35],
          ],
          0.02,
          4
        );
        AMER.end(K, s, X, 'body', 0.74, TOP);
      }
      // the brake wheel on its stand at one end, the reservoir on the other platform
      K.ink(IRON, KIND.metal).cyl([-X + 0.25, TOP, 0.7], [-X + 0.25, TOP + 0.9, 0.7], 0.03, 0.03, 5, true);
      K.cyl([-X + 0.2, TOP + 0.75, 0.7], [-X + 0.16, TOP + 0.75, 0.7], 0.25, 0.25, 12, true);
      K.ink(0x2f3133).cyl([X - 1.2, TOP + 0.22, -0.6], [X - 1.2, TOP + 0.22, 0.6], 0.2, 0.2, 8, true);
      const box = (y, x0, x1, opt) => K.at([0, y, 0], () => CARGO.container(K, x0, x1, L.pick(CARGO.BOXES), opt)),
        HI = { h: 2.9 },
        WIDE = { h: 2.9, w: 1.3 };
      if (o.cargo === 'c40c53') {
        // (the long one in the well, the short one on it — the user, 2026-12-23; the other way about is common too, but
        // looks like a mistake)
        L.piece(0, () => box(0, -8.07, 8.07, WIDE));
        L.piece(0.5, () => box(2.9, -6.1, 6.1, HI));
      } else if (o.cargo === 'c53x2') {
        L.piece(0, () => box(0, -8.07, 8.07, WIDE));
        L.piece(0.5, () => box(2.9, -8.07, 8.07, WIDE));
      } else if (o.cargo === 'c40x2') {
        L.piece(0, () => box(0, -6.1, 6.1, {}));
        L.piece(0.5, () => box(2.59, -6.1, 6.1, HI));
      } else if (o.cargo === 'c20x2c40') {
        L.piece(0, () => box(0, -6.1, -0.04, {}));
        L.piece(0.34, () => box(0, 0.04, 6.1, {}));
        L.piece(0.67, () => box(2.59, -6.1, 6.1, HI));
      } else if (o.cargo === 'c40') L.piece(0, () => box(0, -6.1, 6.1, HI));
      PARTS.bogieFreight(K, -9.45, G);
      PARTS.bogieFreight(K, 9.45, G);
      return meta(X, [-9.45, 9.45], L.pieces.length ? L.pose : null);
    },
  });

  /* ---------- the car rack: three decks of cars behind screens, on a long low flat car ---------- */
  STOCK.def('am-autorack', {
    theme: 'american',
    kind: 'freight',
    title: 'Enclosed car rack',
    gauge: G,
    liveries: {
      yellow: { body: 0xd3a21f, wall: 0xb4b8ba, frame: 0x2a2c2e, stencil: 0x2a2a2a, roof: 0xa9adaf },
      red: { body: 0x7a3526, wall: 0xb4b8ba, frame: 0x2a2c2e, stencil: 0x7a3526, roof: 0xa9adaf },
      blue: { body: 0x1f4e8c, wall: 0xb4b8ba, frame: 0x2a2c2e, stencil: 0x1f4e8c, roof: 0xa9adaf },
      green: { body: 0x2f5d43, wall: 0xc2c5c4, frame: 0x2a2c2e, stencil: 0x2f5d43, roof: 0xa9adaf },
    },
    build(K) {
      const X = 13.3,
        hw = 1.55,
        D = 1.0,
        Y = { sill: 1.32, cant: 5.5, top: 5.78 },
        ring = K.section({ hw, y0: D, y1: Y.cant, y2: Y.top, ys: [Y.sill], n: 3, pow: 3 });
      PARTS.hood(K, ring, -X, X, (z, end) => {
        if (z === 'roof') K.ribs('roof', 0.33, RIB.x, 0.6);
        else if (z === 'floor' || z === 0) K.ink('body');
        else if (end) K.ink('wall*0.9');
        else K.ribs('wall', 0.11, RIB.y, 0.45);
      });
      K.sym(s => {
        K.at([0, 0, hw], () => {
          // the rack's posts and the rails at each deck: screens between them
          K.ink('body');
          for (let k = 0; k <= 20; k++) {
            const x = -13.24 + k * 1.324;
            K.slab(x - 0.05, x + 0.05, Y.sill, Y.cant, 0, 0.05);
          }
          for (const y of [2.72, 4.1, Y.cant - 0.06]) K.slab(-X, X, y - 0.06, y + 0.06, 0, 0.04);
          // the owner's board, the car's figures on the sill
          K.ink('wall*1.06').rect(-s * 6.62 - 1.2, 2.95, -s * 6.62 + 1.2, 3.9, 0.02);
          K.ink('stencil').greek(-s * 6.62 - 0.9, 3.1, 1.8, 0.66, 2, 0.028);
          K.ink('stencil').greek(s * 7.9 - 0.7, D + 0.06, 1.4, 0.2, 1, 0.012);
        });
      });
      for (const s of [-1, 1]) {
        // the end's doors, folded shut
        K.end(s, X, () => {
          K.ink('wall*0.78');
          for (const x of [-0.74, 0, 0.74]) K.slab(x - 0.02, x + 0.02, Y.sill + 0.04, 5.36, 0, 0.03);
          K.ink('body');
          for (const y of [2.72, 4.1]) K.slab(-1.5, 1.5, y - 0.04, y + 0.04, 0, 0.035);
        });
        AMER.end(K, s, X, 'body', 0.72, D);
      }
      corners(K, X, hw, 1.4, 2.6, 4);
      brakeEnd(K, -1, X, 1.9, 1.3);
      K.ink('body').plate(
        [
          [-9.0, D],
          [-6.4, 0.56],
          [6.4, 0.56],
          [9.0, D],
        ],
        -0.2,
        0.2
      );
      CARGO.brakes(K);
      PARTS.bogieFreight(K, -10.7, G);
      PARTS.bogieFreight(K, 10.7, G);
      return meta(X, [-10.7, 10.7]);
    },
  });

  /* ---------- the centre-beam flat: a truss along its middle, packs of sawn timber stacked against it ---------- */
  STOCK.def('am-centerbeam', {
    theme: 'american',
    kind: 'freight',
    title: 'Centre-beam lumber car',
    gauge: G,
    cargo: ['lumber', 'none'],
    liveries: {
      yellow: { body: 0xd3a21f, frame: 0x2a2c2e, stencil: 0x2a2a2a },
      red: { body: 0x8f2f24, frame: 0x2a2c2e, stencil: 0xe6e2d6 },
      green: { body: 0x2f5d43, frame: 0x2a2c2e, stencil: 0xe6e2d6 },
      blue: { body: 0x1f4e8c, frame: 0x2a2c2e, stencil: 0xe6e6de },
    },
    build(K, o) {
      const X = 11.5,
        XB = 10.9,
        D = 1.12,
        hw = 1.45,
        TOP = 4.56,
        L = CARGO.loader(K, D);
      K.ink('body').slab(-X, X, 0.9, D, -hw, hw);
      K.plate(
        [
          [-8.0, 0.9],
          [-6.0, 0.58],
          [6.0, 0.58],
          [8.0, 0.9],
        ],
        -0.2,
        0.2
      );
      K.sym(s => K.ink('stencil').at([0, 0, hw], () => K.greek(-s * 4.0 - 0.7, 0.94, 1.4, 0.14, 1, 0.008)));
      // the beam: a chord along the top, posts down to the deck, a brace across every bay
      K.ink('body').slab(-XB, XB, TOP - 0.26, TOP, -0.14, 0.14);
      const NB = 12,
        bay = (2 * XB - 0.4) / NB;
      for (let k = 0; k <= NB; k++) {
        const x = -XB + 0.2 + k * bay;
        K.ink('body').slab(x - 0.07, x + 0.07, D, TOP - 0.26, -0.08, 0.08);
        if (k < NB)
          K.ink('body*0.9').tube(
            [
              [x + (k % 2 ? bay : 0), D + 0.05, 0],
              [x + (k % 2 ? 0 : bay), TOP - 0.3, 0],
            ],
            0.055,
            4
          );
      }
      for (const s of [-1, 1]) {
        // the bulkhead at each end
        K.ribs('body', 0.4, RIB.y, 0.5).slab(s * XB - 0.08, s * XB + 0.08, D, TOP, -hw, hw);
        K.ink('body*0.88').slab(s * XB - 0.1, s * XB + 0.1, TOP - 0.1, TOP + 0.04, -hw - 0.03, hw + 0.03);
        AMER.end(K, s, X, 'body', 0.74, D);
      }
      corners(K, X, hw, D, D, 0);
      brakeEnd(K, -1, XB + 0.08, 2.6, 1.3);
      CARGO.brakes(K);
      if (o.cargo === 'lumber') {
        // packs in their wrapping, the boards' ends showing; three high, four along, each side of the beam
        const WRAP = [0xd9d6cc, 0xc9d3d9, 0xd6cfae, 0xcfd6c4],
          H = 1.1,
          LEN = 4.9;
        for (let layer = 0; layer < 3; layer++)
          for (const half of [-1, 1])
            L.piece((layer * 2 + (half > 0 ? 1 : 0)) / 6, () => {
              for (const q of [0, 1]) {
                const x0 = half > 0 ? 0.05 + q * (LEN + 0.1) : -0.05 - (q + 1) * LEN - q * 0.1,
                  y = layer * H,
                  col = L.pick(WRAP);
                K.sym(s => {
                  K.ribs(0xcfae78, 0.06, RIB.y, 0.9).slab(x0, x0 + LEN, y + 0.05, y + H - 0.06, 0.2, 1.36);
                  K.ink(col).slab(x0 + 0.05, x0 + LEN - 0.05, y + 0.02, y + H - 0.03, 0.17, 1.39);
                  K.ink(0x2c5d8a).at([0, 0, 1.39], () => K.greek(x0 + 1.6 + s * 0.5, y + 0.36, 1.5, 0.4, 2, 0.006));
                });
              }
            });
      }
      PARTS.bogieFreight(K, -9.3, G);
      PARTS.bogieFreight(K, 9.3, G);
      return meta(X, [-9.3, 9.3], L.pieces.length ? L.pose : null);
    },
  });

  /* ---------- the log car: a bulkhead at each end, bunks of logs between pairs of stakes ---------- */
  STOCK.def('am-logs', {
    theme: 'american',
    kind: 'freight',
    title: 'Log car',
    gauge: G,
    cargo: ['logs', 'none'],
    liveries: {
      red: { body: 0x8f2f24, frame: 0x2a2c2e, stencil: 0xe6e2d6 },
      yellow: { body: 0xd3a21f, frame: 0x2a2c2e, stencil: 0x2a2a2a },
      green: { body: 0x2f5d43, frame: 0x2a2c2e, stencil: 0xe6e2d6 },
    },
    build(K, o) {
      const X = 9.6,
        D = 1.14,
        hw = 1.45,
        H = 2.5,
        L = CARGO.loader(K, D);
      K.ink('body').slab(-X, X, 0.94, D, -0.5, 0.5);
      K.plate(
        [
          [-6.6, 0.94],
          [-5.0, 0.6],
          [5.0, 0.6],
          [6.6, 0.94],
        ],
        -0.2,
        0.2
      );
      K.sym(s => {
        K.ink('body').slab(-X, X, 0.94, D, hw - 0.16, hw);
        K.ink('stencil').at([0, 0, hw], () => K.greek(-s * 3.4 - 0.7, 0.97, 1.4, 0.14, 1, 0.008));
      });
      // three bunks: a bearer across, a stake at each of its ends
      for (let q = 0; q < 3; q++)
        for (const dx of [-1.9, 1.9]) {
          const x = (q - 1) * 5.9 + dx;
          K.ink('body').slab(x - 0.1, x + 0.1, D - 0.2, D + 0.12, -hw, hw);
          K.sym(() => K.slab(x - 0.07, x + 0.07, D - 0.2, D + H, hw - 0.04, hw + 0.08));
        }
      for (const s of [-1, 1]) {
        K.ribs('body*0.92', 0.36, RIB.y, 0.5).slab(s * 9.3 - 0.06, s * 9.3 + 0.06, D, D + 2.3, -hw, hw);
        K.ink('body').slab(s * 9.45 - 0.15, s * 9.45 + 0.15, 0.94, D, -hw, hw);
        AMER.end(K, s, X, 'body', 0.74, D);
      }
      brakeEnd(K, -1, 9.36, 2.4, 1.3);
      CARGO.brakes(K);
      if (o.cargo === 'logs')
        for (let q = 0; q < 3; q++)
          L.piece(q / 3, () => {
            const xc = (q - 1) * 5.9;
            for (let row = 0; row < 6; row++) {
              const n = 6 - (row % 2);
              for (let k = 0; k < n; k++) {
                const r = 0.2 * (0.86 + 0.24 * K.rnd()),
                  a = xc - 2.75 + (K.rnd() - 0.5) * 0.24,
                  c = xc + 2.75 + (K.rnd() - 0.5) * 0.24;
                CARGO.log(K, a, c, 0.32 + row * 0.36, (k - (n - 1) / 2) * 0.42, r, 5);
              }
            }
          });
      PARTS.bogieFreight(K, -7.6, G);
      PARTS.bogieFreight(K, 7.6, G);
      return meta(X, [-7.6, 7.6], L.pieces.length ? L.pose : null);
    },
  });

  /* ---------- the caboose: the crew's car at the tail of a freight — a cupola to watch the train from, a platform
     at each end ---------- */
  STOCK.def('am-caboose', {
    theme: 'american',
    kind: 'freight',
    title: 'Caboose',
    gauge: G,
    liveries: {
      red: { body: 0x9c2a25, band: 0xe0c040, roof: 0x4a3230, frame: 0x2a2c2e, trim: 0xe0c040 },
      yellow: { body: 0xd3a21f, band: 0xb9261f, roof: 0x6b6f71, frame: 0x2a2c2e, trim: 0xe8e8e0 },
      blue: { body: 0x1f4e8c, band: 0xe8e8e0, roof: 0x55595c, frame: 0x2a2c2e, trim: 0xe8e8e0 },
      green: { body: 0x2f5d43, band: 0xe0c040, roof: 0x3c4043, frame: 0x2a2c2e, trim: 0xe0c040 },
    },
    build(K) {
      const XP = 5.6,
        XB = 4.5,
        hw = 1.45,
        Y = { f: 1.15, sill: 1.34, b0: 2.0, b1: 2.2, cant: 3.5, top: 3.9 },
        ring = K.section({ hw, y0: Y.f, y1: Y.cant, y2: Y.top, ys: [Y.sill, Y.b0, Y.b1], n: 4, pow: 2.2 }),
        cup = K.section({ hw: 1.15, y0: 3.7, y1: 4.46, y2: 4.68, n: 3, pow: 2.4 }),
        ink = (z, end) => {
          if (z === 'roof') K.ink('roof');
          else if (z === 'floor' || z === 0) K.ink('frame');
          else if (z === 2 && !end) K.ink('band');
          else K.ink(end ? 'body*0.94' : 'body');
        },
        GL = { mode: GLASS.saloon, r: 0.05, frame: 0x2a2520, fw: 0.04 };
      PARTS.hood(K, ring, -XB, XB, ink);
      PARTS.hood(K, cup, -1.0, 1.0, (z, end) => K.ink(z === 'roof' ? 'roof' : end ? 'body*0.94' : 'body'));
      for (const s of [-1, 1]) {
        K.side(s, hw, () => {
          for (const x of [-3.3, -2.0, 2.2, 3.4]) K.pane(x - 0.36, 2.44, x + 0.36, 3.2, GL);
          K.ink('trim').greek(-0.9, 2.5, 1.8, 0.5, 2, 0.012);
        });
        K.side(s, 1.15, () => {
          for (const x of [-0.5, 0.5]) K.pane(x - 0.34, 3.98, x + 0.34, 4.38, GL);
        });
        // the cupola's end windows; the cabin's end: its door, a window, the marker lamps high at the corners
        K.at(K.frame(s * 1.0, 0, 0, (s * Math.PI) / 2), () => {
          for (const z of [-0.55, 0.55]) K.pane(z - 0.36, 3.98, z + 0.36, 4.38, GL);
        });
        K.end(s, XB, () => {
          K.ink('body*0.86').rect(-0.36, Y.sill, 0.36, 3.3, 0.012);
          K.pane(-0.22, 2.5, 0.22, 3.12, { ...GL, off: 0.014 });
          K.pane(0.6, 2.5, 1.1, 3.12, GL);
          for (const z of [-1.22, 1.22]) K.lamp(z, 3.28, 0.075, 0xff2a1a, s > 0 ? LAMP.fr : LAMP.rr, 1);
          K.ink(IRON, KIND.metal);
          PARTS.ladder(K, -1.15, -0.75, Y.sill, 3.75, 7, 0.07, 0.016);
        });
        // the platform: its floor, steps at the corners, a rail round it, the roof over it
        const [a, b] = s > 0 ? [XB, XP] : [-XP, -XB];
        K.ribs('frame', 0.12, RIB.x, 0.6).slab(a, b, 1.0, Y.f, -hw, hw);
        K.ink('roof').slab(a + (s > 0 ? 0 : 0.2), b - (s > 0 ? 0.2 : 0), Y.cant - 0.04, Y.cant + 0.04, -1.38, 1.38);
        K.at(K.frame(0, 0, 0, s > 0 ? 0 : Math.PI), () => {
          K.sym(() => {
            K.ink('frame');
            for (const y of [0.46, 0.74]) K.slab(XB + 0.2, XP - 0.25, y, y + 0.05, 1.05, hw + 0.04);
            K.ink('trim', KIND.metal).tube(
              [
                [XP - 0.06, Y.f, hw - 0.04],
                [XP - 0.06, Y.f + 1.0, hw - 0.04],
                [XP - 0.06, Y.f + 1.0, 0.4],
                [XP - 0.06, Y.f, 0.4],
              ],
              0.02,
              4
            );
            K.tube(
              [
                [XP - 0.06, Y.f + 1.0, hw - 0.04],
                [XP - 0.06, Y.cant - 0.04, hw - 0.1],
              ],
              0.018,
              4
            );
          });
          // the brake wheel on its staff
          K.ink(IRON, KIND.metal).cyl([XP - 0.1, Y.f, -0.8], [XP - 0.1, Y.f + 1.25, -0.8], 0.025, 0.025, 5, true);
          K.cyl([XP - 0.1, Y.f + 1.25, -0.8], [XP - 0.1, Y.f + 1.29, -0.8], 0.22, 0.22, 10, true);
        });
        AMER.end(K, s, XP, 'frame', 0.74, 1.0);
      }
      // on the roof: the walk either side of the cupola, the stove's pipe
      K.ribs('frame', 0.12, RIB.x, 0.6);
      for (const [a, b] of [
        [-XB, -1.1],
        [1.1, XB],
      ])
        K.slab(a, b, Y.top + 0.02, Y.top + 0.06, -0.3, 0.3);
      K.ink(0x242424).cyl([-2.9, Y.top - 0.2, 0.75], [-2.9, Y.top + 0.5, 0.75], 0.08, 0.08, 7, false);
      K.cyl([-2.9, Y.top + 0.5, 0.75], [-2.9, Y.top + 0.62, 0.75], 0.14, 0.05, 7, true);
      // under the floor: a tool box, the brake's gear
      K.ink('frame').slab(-1.6, 1.6, 0.86, Y.f, -0.2, 0.2);
      K.sym(() => K.slab(-1.2, 0.4, 0.6, Y.f, 0.8, 1.36));
      CARGO.brakes(K, 0.9);
      PARTS.bogieFreight(K, -3.3, G);
      PARTS.bogieFreight(K, 3.3, G);
      return meta(XP, [-3.3, 3.3]);
    },
  });
})();
