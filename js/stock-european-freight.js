'use strict';
/* Freight wagons of the European / 1435 mm theme (see js/stock-european.js for the theme): buffers at every end, the
   welded bogie with its coil springs — and single axles under the short ones. */
(() => {
  const G = EUR.G;
  const FREIGHT = {
    brown: { body: 0x6e3d2e, wall: 0x7a4634, frame: 0x2a2c2e, stencil: 0xe6e2d6, roof: 0xa9acab },
    grey: { body: 0x7c8082, wall: 0xb4b8b9, frame: 0x2a2c2e, stencil: 0x2c2c2c, roof: 0xa9acab },
    blue: { body: 0x2a5a94, wall: 0x2f64a4, frame: 0x2a2c2e, stencil: 0xe6e6de, roof: 0xa9acab },
    green: { body: 0x2f5d43, wall: 0x3a6b50, frame: 0x2a2c2e, stencil: 0xe6e2d6, roof: 0xa9acab },
  };
  /* each piece of a load a bone, put on as the wagon fills */
  const loader = (K, y) => {
    const pieces = [],
      first = Math.floor(K.rnd() * 60);
    let turn = 0;
    return {
      pieces,
      pick: list => list[(first + turn++ * 2) % list.length],
      piece(thr, fn) {
        const b = K.bone('cargo', [0, y, 0]);
        pieces.push({ b, thr });
        K.rig(b, () => K.at([0, y, 0], fn));
      },
      pose: (bones, st) => {
        for (const p of pieces) bones[p.b].sx = bones[p.b].sy = bones[p.b].sz = st.load > p.thr ? 1 : 0;
      },
    };
  };
  const meta = (X, bogies, pose) => ({ couplers: [-X - EUR.BUF, X + EUR.BUF], bogies, pose });

  /* ---------- the sliding-wall van: two axles, each side two walls that slide one over the other ---------- */
  STOCK.def('eur-van', {
    theme: 'european',
    kind: 'freight',
    title: 'Sliding-wall van',
    gauge: G,
    liveries: FREIGHT,
    build(K) {
      const X = 7.15,
        hw = 1.42,
        Y = { f: 1.1, sill: 1.3, cant: 3.82, top: 4.18 },
        ring = K.section({ hw, y0: Y.f, y1: Y.cant, y2: Y.top, ys: [Y.sill], n: 4, pow: 2.4 }),
        walls = [];
      PARTS.hood(K, ring, -X, X, (z, end) => {
        if (z === 'roof') K.ribs('roof', 1.2, RIB.x, 0.4);
        else if (z === 'floor' || z === 0) K.ink('frame');
        else if (end) K.ribs('body', 0.42, RIB.y, 0.5);
        else K.ink(0x0c0c0d, KIND.dark);
      });
      K.sym(s => {
        K.at([0, 0, hw], () => {
          // the rails the walls hang from and run on; the corner posts
          K.ink('frame')
            .slab(-X, X, 3.74, Y.cant, 0, 0.1)
            .slab(-X, X, Y.sill - 0.04, Y.sill + 0.05, 0, 0.1);
          K.ink('body');
          for (const x of [-X + 0.06, X - 0.06]) K.slab(x - 0.06, x + 0.06, Y.sill, 3.76, 0, 0.09);
          // two walls: the one at this side's left slides over the other
          for (const half of [-1, 1]) {
            const a = half < 0 ? -X + 0.12 : 0.02,
              c = half < 0 ? -0.02 : X - 0.12,
              moves = half === -s,
              b = moves ? K.bone('wall', [0, 0, 0]) : 0,
              write = () => {
                K.ribs('wall', 0.6, RIB.y, 0.35).slab(a, c, Y.sill + 0.05, 3.74, 0.02, 0.06);
                K.ink('frame')
                  .slab(a, a + 0.05, Y.sill + 0.05, 3.74, 0.06, 0.08)
                  .slab(c - 0.05, c, Y.sill + 0.05, 3.74, 0.06, 0.08);
                K.ink(0x9a9da0, KIND.metal).at([0, 0, 0.06], () =>
                  K.circ((a + c) / 2 + half * 2.6, 2.1, 0.14, 0.006, 8)
                );
                K.ink('stencil').greek((a + c) / 2 - 1.6, 2.35, 1.4, 0.6, 4, 0.066);
                K.greek((a + c) / 2 + 0.6, 1.62, 1.0, 0.3, 2, 0.066);
              };
            if (moves) {
              walls.push({ b, dx: s * 6.6, dz: s * 0.09 });
              K.rig(b, write);
            } else write();
          }
        });
      });
      for (const s of [-1, 1]) EUR.end(K, s, X);
      K.ink('frame');
      K.sym(() => K.slab(-X, X, 0.96, Y.f, 1.18, 1.3));
      CARGO.brakes(K);
      PARTS.axle(K, -4.5, G);
      PARTS.axle(K, 4.5, G);
      return meta(X, [-4.5, 4.5], (b, st) => {
        for (const w of walls) {
          b[w.b].z = w.dz * Math.min(1, st.doors * 5);
          b[w.b].x = w.dx * Math.max(0, (st.doors - 0.2) / 0.8) * 0.85;
        }
      });
    },
  });

  /* ---------- the open wagon: high sides, a pair of doors in each ---------- */
  STOCK.def('eur-open', {
    theme: 'european',
    kind: 'freight',
    title: 'Open wagon',
    gauge: G,
    cargo: ['scrap', 'coal', 'gravel', 'sand', 'none'],
    liveries: FREIGHT,
    build(K, o) {
      const X = 6.4,
        hw = 1.45,
        Y0 = 1.22,
        Y1 = 3.28,
        FLOOR = 1.36;
      K.sym(s => {
        K.ribs('body', 0.7, RIB.y, 0.25).slab(-X, X, Y0, Y1, hw - 0.05, hw, { skip: '-z' });
        K.ink(0x4f3d31).quad([-X, Y0, hw - 0.05], [-X, Y1, hw - 0.05], [X, Y1, hw - 0.05], [X, Y0, hw - 0.05]);
        K.at([0, 0, hw], () => {
          K.ink('body*0.88');
          for (const x of [-6.34, -5.1, -3.85, -2.6, 2.6, 3.85, 5.1, 6.34]) K.slab(x - 0.05, x + 0.05, Y0, Y1, 0, 0.07);
          K.slab(-X, X, Y1 - 0.1, Y1 + 0.04, -0.03, 0.09);
          // the doors: two leaves, their bars and catches
          K.ink('body*0.94').slab(-1.25, 1.25, Y0 + 0.04, Y1 - 0.12, 0, 0.04);
          K.ink('frame');
          for (const x of [-1.25, 0, 1.25]) K.slab(x - 0.035, x + 0.035, Y0, Y1 - 0.1, 0.04, 0.08);
          for (const x of [-0.62, 0.62]) K.slab(x - 0.25, x + 0.25, 2.1, 2.2, 0.04, 0.07);
          K.ink('stencil');
          K.greek(-s * 4.4 - 0.55, 2.2, 1.1, 0.6, 4, 0.012);
          K.greek(s * 4.4 - 0.5, 1.5, 1.0, 0.3, 2, 0.012);
          K.ink(0x1e1e1e, KIND.metal);
          PARTS.grab(K, -s * 6.1, 1.5, 2.2, 0.1);
        });
        K.ink('frame').slab(-X, X, 0.98, Y0, hw - 0.14, hw - 0.02);
      });
      for (const s of [-1, 1]) {
        K.ribs('body', 0.5, RIB.y, 0.4).slab(s * X - 0.03, s * X + 0.03, Y0, Y1, -hw, hw);
        K.ink('body*0.88').slab(s * X - 0.04, s * X + 0.09, Y1 - 0.1, Y1 + 0.04, -hw - 0.09, hw + 0.09);
        EUR.end(K, s, X);
      }
      K.ink(0x43372e).slab(-X, X, Y0, FLOOR, -hw + 0.05, hw - 0.05);
      K.ink('frame').slab(-X, X, 0.9, Y0, -0.2, 0.2);
      CARGO.brakes(K);
      let pose = null;
      if (o.cargo !== 'none') {
        const b = K.bone('load', [0, FLOOR - 0.04, 0]),
          scrap = o.cargo === 'scrap';
        K.rig(b, () =>
          CARGO.heap(K, -X + 0.04, X - 0.04, -hw + 0.06, hw - 0.06, Y1 - 0.24, CARGO.HEAP[o.cargo], {
            rough: scrap ? 0.5 : 0.07,
            crease: scrap ? 12 : 55,
            h: scrap ? 0.2 : 0.36,
            nx: scrap ? 25 : 17,
          })
        );
        pose = (bones, st) => (bones[b].sy = Math.max(0.0001, st.load));
      }
      PARTS.bogieY25(K, -4.5, G);
      PARTS.bogieY25(K, 4.5, G);
      return meta(X, [-4.5, 4.5], pose);
    },
  });

  /* ---------- the covered hopper: a rounded body, filled along its top, emptied through two chutes ---------- */
  STOCK.def('eur-hopper', {
    theme: 'european',
    kind: 'freight',
    title: 'Covered hopper',
    gauge: G,
    liveries: {
      grey: { body: 0xa4a8aa, frame: 0x2a2c2e, stencil: 0x2c2c2c },
      white: { body: 0xd9dbda, frame: 0x2a2c2e, stencil: 0x2c2c2c },
      green: { body: 0x3f6b52, frame: 0x2a2c2e, stencil: 0xe6e2d6 },
      yellow: { body: 0xc9a53a, frame: 0x2a2c2e, stencil: 0x2c2c2c },
    },
    build(K) {
      const X = 7.6,
        XB = 7.0,
        XS = 4.4,
        hw = 1.45,
        Y = { low: 1.4, high: 3.0, cant: 3.5, top: 4.25 },
        bottom = x => (Math.abs(x) <= XS ? Y.low : Y.low + ((Math.abs(x) - XS) / (XB - XS)) * (Y.high - Y.low)),
        ring = x =>
          K.section({ hw, y0: bottom(x), y1: Y.cant, y2: Y.top, n: 5, pow: 2, tumble: 0.4, tumbleY: Y.cant - 0.2 });
      K.ink('body').loft(
        [-XB, -XS, -1.5, 1.5, XS, XB].map(x => ({ x, ring: ring(x) })),
        { crease: 42, caps: 'both' }
      );
      // hoops round it, the filling hatch along the top with its walkway
      K.ink('body*0.86');
      for (const x of [-4.4, -1.5, 1.5, 4.4])
        K.slab(x - 0.05, x + 0.05, Y.cant - 0.3, Y.cant + 0.1, -hw - 0.02, hw + 0.02);
      K.ink('body*0.9').slab(-5.8, 5.8, Y.top - 0.06, Y.top + 0.14, -0.3, 0.3);
      K.ribs('frame', 0.12, RIB.x, 1).slab(-6.2, 6.2, Y.top - 0.1, Y.top - 0.05, 0.45, 0.95);
      K.sym(s => {
        K.ink('frame').slab(-X, X, 1.02, 1.26, 1.24, 1.4);
        K.ink(0x3a3836, KIND.metal);
        for (const e of [-1, 1])
          K.tube(
            [
              [e * 7.4, 1.26, 1.3],
              [e * 5.9, bottom(5.9) + 0.1, 1.2],
            ],
            0.05,
            5
          );
        K.at([0, 0, hw - 0.2], () => {
          K.ink('stencil');
          K.greek(-s * 2.9 - 0.6, 2.5, 1.2, 0.6, 4, 0.02);
          K.greek(s * 1.6 - 0.5, 1.9, 1.0, 0.3, 2, 0.02);
        });
        K.ink(0x1e1e1e, KIND.metal).at([0, 0, hw - 0.15], () =>
          PARTS.ladder(K, -s * 6.6 - 0.2, -s * 6.6 + 0.2, 1.3, 4.1, 7, 0.02, 0.017)
        );
      });
      for (const cx of [-2.2, 2.2]) {
        const top = [
            [cx - 1.6, Y.low + 0.02, -1.02],
            [cx + 1.6, Y.low + 0.02, -1.02],
            [cx + 1.6, Y.low + 0.02, 1.02],
            [cx - 1.6, Y.low + 0.02, 1.02],
          ],
          foot = [
            [cx - 0.36, 0.56, -0.4],
            [cx + 0.36, 0.56, -0.4],
            [cx + 0.36, 0.56, 0.4],
            [cx - 0.36, 0.56, 0.4],
          ];
        K.ink('body*0.8').surf([top, foot], { closed: true, crease: 1 });
        K.cap(foot, [0, -1, 0]);
        K.ink('frame').slab(cx - 0.45, cx + 0.45, 0.5, 0.6, -0.5, 0.5);
      }
      for (const s of [-1, 1]) {
        K.ink('frame').slab(s * 6.3 - 1.3, s * 6.3 + 1.3, 1.18, 1.26, -1.25, 1.25);
        EUR.end(K, s, X);
      }
      K.ink('frame').slab(-X, X, 0.9, 1.2, -0.2, 0.2);
      CARGO.brakes(K, 6.0);
      PARTS.bogieY25(K, -5.6, G);
      PARTS.bogieY25(K, 5.6, G);
      return meta(X, [-5.6, 5.6]);
    },
  });

  /* ---------- the tank wagon: a long barrel that carries itself between two short frames ---------- */
  STOCK.def('eur-tank', {
    theme: 'european',
    kind: 'freight',
    title: 'Tank wagon',
    gauge: G,
    liveries: {
      grey: { body: 0x9a9fa3, band: 0xe07020, frame: 0x2a2c2e, stencil: 0x2c2c2c },
      white: { body: 0xdcdedd, band: 0x2a5a94, frame: 0x2a2c2e, stencil: 0x2c2c2c },
      black: { body: 0x26282a, band: 0xe07020, frame: 0x2a2c2e, stencil: 0xe6e2d6 },
      green: { body: 0x2f5d43, band: 0xe6e2d6, frame: 0x2a2c2e, stencil: 0xe6e2d6 },
    },
    build(K) {
      const X = 7.9,
        R = 1.45,
        YC = 2.72,
        N = 20;
      K.at([0, YC, 0], () =>
        K.lathe(
          [
            [-7.1, 0],
            [-7.04, 0.75],
            [-6.88, 1.22],
            [-6.6, R],
            [6.6, R],
            [6.88, 1.22],
            [7.04, 0.75],
            [7.1, 0],
          ],
          N,
          { cell: (i, j) => (K.ink(i === 3 && (j === 4 || j === 5 || j === 14 || j === 15) ? 'band' : 'body'), true) }
        )
      );
      // the walkway along the top, the manhole, a ladder at one end of each side
      K.ribs('frame', 0.1, RIB.x, 1).slab(-5.5, 5.5, YC + R - 0.02, YC + R + 0.03, -0.3, 0.3);
      K.ink('body*0.88').cyl([0, YC + R - 0.04, 0], [0, YC + R + 0.2, 0], 0.4, 0.4, 12, true);
      K.ink(0x2a2a2a, KIND.metal);
      K.sym(s => {
        K.tube(
          [
            [-5.5, YC + R + 0.03, 0.3],
            [-5.5, YC + R + 0.42, 0.3],
            [5.5, YC + R + 0.42, 0.3],
            [5.5, YC + R + 0.03, 0.3],
          ],
          0.018,
          4
        );
        const xl = -s * 6.2;
        for (const x of [xl - 0.22, xl + 0.22])
          K.tube(
            [
              [x, 1.3, 1.46],
              [x, 3.0, 1.5],
              [x, YC + R, 0.36],
            ],
            0.018,
            4
          );
        for (let i = 0; i < 5; i++)
          K.tube(
            [
              [xl - 0.22, 1.6 + i * 0.32, 1.46 + i * 0.008],
              [xl + 0.22, 1.6 + i * 0.32, 1.46 + i * 0.008],
            ],
            0.016,
            4
          );
        K.ink('stencil').at([0, 0, R + 0.014], () => K.greek(-s * 2.2 - 0.7, YC - 0.2, 1.4, 0.42, 3, 0));
        K.ink(0x2a2a2a, KIND.metal);
      });
      // a short frame and a saddle at each end; the outlet under the middle
      for (const s of [-1, 1]) {
        K.ink('frame').slab(s * 6.25 - 1.65, s * 6.25 + 1.65, 0.96, 1.24, -1.3, 1.3);
        K.slab(s * 5.9 - 0.3, s * 5.9 + 0.3, 1.24, 1.8, -1.05, 1.05, { t: [0, 0.3] });
        K.ink(0x2a2a2a, KIND.metal).tube(
          [
            [s * (X - 0.05), 1.24, -1.25],
            [s * (X - 0.05), 2.1, -1.25],
            [s * (X - 0.05), 2.1, 1.25],
            [s * (X - 0.05), 1.24, 1.25],
          ],
          0.02,
          4
        );
        EUR.end(K, s, X);
      }
      K.ink(0x2f2f30).cyl([0, 0.75, 0], [0, YC - R + 0.05, 0], 0.15, 0.19, 8, true);
      K.sym(() => K.cyl([0, 0.9, 0], [0, 0.9, 0.9], 0.06, 0.06, 6, true));
      CARGO.brakes(K, 6.0);
      PARTS.bogieY25(K, -5.9, G);
      PARTS.bogieY25(K, 5.9, G);
      return meta(X, [-5.9, 5.9]);
    },
  });

  /* ---------- the container wagon: a bare frame 60 feet long ---------- */
  STOCK.def('eur-flat', {
    theme: 'european',
    kind: 'freight',
    title: 'Container wagon',
    gauge: G,
    cargo: ['c20x3', 'c40c20', 'tanks', 'swap', 'none'],
    liveries: {
      blue: { body: 0x2a5a94, frame: 0x2a2c2e, stencil: 0xe6e6de },
      brown: { body: 0x6e3d2e, frame: 0x2a2c2e, stencil: 0xe6e2d6 },
      grey: { body: 0x6c7073, frame: 0x2a2c2e, stencil: 0xe6e6de },
      green: { body: 0x2f5d43, frame: 0x2a2c2e, stencil: 0xe6e2d6 },
    },
    build(K, o) {
      const X = 9.25,
        D = 1.17,
        L = loader(K, D);
      // two long beams, the centre sill deep between the bogies, bearers across with the spigots on their ends
      K.ink('body');
      K.sym(s => {
        K.slab(-X, X, 0.95, D, 1.04, 1.22);
        K.ink('stencil').at([0, 0, 1.22], () => K.greek(-s * 3.0 - 0.6, 0.99, 1.2, 0.14, 1, 0.006));
        K.ink('body');
      });
      K.plate(
        [
          [-X, D - 0.04],
          [-X, 0.95],
          [-5.6, 0.62],
          [5.6, 0.62],
          [X, 0.95],
          [X, D - 0.04],
        ],
        -0.18,
        0.18
      );
      for (let k = 0; k <= 6; k++) {
        const x = -9.1 + k * (18.2 / 6);
        K.ink('body').slab(x - 0.09, x + 0.09, 1.0, D - 0.02, -1.1, 1.1);
        K.ink('frame');
        K.sym(() => K.slab(x - 0.07, x + 0.07, D, D + 0.07, 1.06, 1.2));
      }
      for (const s of [-1, 1]) EUR.end(K, s, X, 'body');
      CARGO.brakes(K);
      if (o.cargo === 'c20x3') {
        L.piece(0, () => CARGO.container(K, -9.12, -3.06, L.pick(CARGO.BOXES)));
        L.piece(0.34, () => CARGO.container(K, -3.03, 3.03, L.pick(CARGO.BOXES)));
        L.piece(0.67, () => CARGO.container(K, 3.06, 9.12, L.pick(CARGO.BOXES)));
      } else if (o.cargo === 'c40c20') {
        L.piece(0, () => CARGO.container(K, -9.12, 3.07, L.pick(CARGO.BOXES)));
        L.piece(0.5, () => CARGO.container(K, 3.1, 9.12, L.pick(CARGO.BOXES)));
      } else if (o.cargo === 'tanks') {
        for (let k = 0; k < 3; k++)
          L.piece(k / 3, () =>
            CARGO.tankContainer(K, -9.12 + k * 6.09, -3.06 + k * 6.09, L.pick([0x2a5a94, 0xb9261f, 0x2f5d43, 0x55595c]))
          );
      } else if (o.cargo === 'swap') {
        L.piece(0, () => CARGO.swapBody(K, -8.3, -0.6, L.pick(CARGO.BOXES)));
        L.piece(0.5, () => CARGO.swapBody(K, 0.6, 8.3, L.pick(CARGO.BOXES)));
      }
      PARTS.bogieY25(K, -7.1, G);
      PARTS.bogieY25(K, 7.1, G);
      return meta(X, [-7.1, 7.1], L.pieces.length ? L.pose : null);
    },
  });

  /* ---------- the coil wagon: steel coils in their cradles under two hoods, one sliding over the other ---------- */
  STOCK.def('eur-coil', {
    theme: 'european',
    kind: 'freight',
    title: 'Coil wagon',
    gauge: G,
    liveries: FREIGHT,
    build(K) {
      const X = 5.4,
        D = 1.2,
        hood = (hw, top) => K.section({ hw, y0: D, y1: 2.5, y2: top, n: 5, pow: 2 });
      K.ink('frame').slab(-X, X, 0.95, D, -1.4, 1.4);
      // the end walls, taller than the hoods
      for (const s of [-1, 1]) {
        K.ink('body').slab(s * 5.18 - 0.08, s * 5.18 + 0.08, D, 3.6, -1.4, 1.4);
        K.slab(s * 5.18 - 0.08, s * 5.18 + 0.08, 3.6, 3.95, -1.05, 1.05, { t: [0, 0.3] });
        EUR.end(K, s, X);
      }
      for (let k = 0; k < 5; k++) K.at([0, D, 0], () => CARGO.coil(K, (k - 2) * 1.9, 0.72, 0.58));
      // the hoods: bows under a sheet; the wider one slides over the other
      const inner = hood(1.32, 3.72),
        outer = hood(1.4, 3.84),
        b = K.bone('hood', [0, 0, 0]);
      K.ribs('wall', 0.85, RIB.x, 0.6).loft(
        [
          { x: -0.1, ring: inner },
          { x: 5.1, ring: inner },
        ],
        { crease: 40, caps: 'both' }
      );
      K.rig(b, () => {
        K.ribs('wall', 0.85, RIB.x, 0.6).loft(
          [
            { x: -5.1, ring: outer },
            { x: 0.1, ring: outer },
          ],
          { crease: 40, caps: 'both' }
        );
        K.sym(s => K.ink('stencil').at([0, 0, 1.4], () => K.greek(-2.6 - s * 1.0, 1.6, 1.3, 0.5, 3, 0.012)));
      });
      CARGO.brakes(K);
      PARTS.bogieY25(K, -3.6, G);
      PARTS.bogieY25(K, 3.6, G);
      return meta(X, [-3.6, 3.6], (bones, st) => (bones[b].x = st.doors * 4.9));
    },
  });

  /* ---------- the timber wagon: a steel floor, eight pairs of stakes, logs between them ---------- */
  STOCK.def('eur-timber', {
    theme: 'european',
    kind: 'freight',
    title: 'Timber wagon',
    gauge: G,
    cargo: ['logs', 'none'],
    liveries: {
      blue: { body: 0x2a5a94, frame: 0x2a2c2e, stencil: 0xe6e6de },
      brown: { body: 0x6e3d2e, frame: 0x2a2c2e, stencil: 0xe6e2d6 },
      green: { body: 0x2f5d43, frame: 0x2a2c2e, stencil: 0xe6e2d6 },
    },
    build(K, o) {
      const X = 9.9,
        D = 1.25,
        hw = 1.42,
        H = 2.3,
        L = loader(K, D);
      K.ink('frame').slab(-X, X, 1.0, D, -hw, hw);
      K.plate(
        [
          [-X, 1.0],
          [-6.0, 0.64],
          [6.0, 0.64],
          [X, 1.0],
        ],
        -0.18,
        0.18
      );
      K.sym(s => K.ink('stencil').at([0, 0, hw], () => K.greek(-s * 3.6 - 0.6, 1.04, 1.2, 0.16, 1, 0.008)));
      for (let k = 0; k < 8; k++) {
        const x = -8.61 + k * 2.46;
        K.ink('body');
        K.sym(() => K.slab(x - 0.06, x + 0.06, D - 0.2, D + H, hw - 0.04, hw + 0.08));
        K.slab(x - 0.08, x + 0.08, D, D + 0.1, -hw, hw);
      }
      for (const s of [-1, 1]) {
        K.ribs('body*0.9', 0.3, RIB.y, 0.5).slab(s * 9.72 - 0.04, s * 9.72 + 0.04, D, D + 1.5, -hw, hw);
        EUR.end(K, s, X);
      }
      if (o.cargo === 'logs')
        for (let q = 0; q < 4; q++)
          L.piece(q / 4, () => {
            const xc = -7.38 + q * 4.92;
            for (let row = 0; row < 5; row++) {
              const n = 6 - (row % 2);
              for (let k = 0; k < n; k++) {
                const r = 0.2 * (0.86 + 0.24 * K.rnd()),
                  a = xc - 2.25 + (K.rnd() - 0.5) * 0.24,
                  c = xc + 2.25 + (K.rnd() - 0.5) * 0.24;
                CARGO.log(K, a, c, 0.3 + row * 0.36, (k - (n - 1) / 2) * 0.42, r, 5);
              }
            }
          });
      CARGO.brakes(K);
      PARTS.bogieY25(K, -7.5, G);
      PARTS.bogieY25(K, 7.5, G);
      return meta(X, [-7.5, 7.5], L.pieces.length ? L.pose : null);
    },
  });

  /* ---------- the car carrier: two short units close together, two open decks ---------- */
  STOCK.def('eur-carrier', {
    theme: 'european',
    kind: 'freight',
    title: 'Car carrier',
    gauge: G,
    cargo: ['cars', 'none'],
    liveries: {
      grey: { body: 0x55606a, frame: 0x2a2c2e, stencil: 0xe6e6de },
      red: { body: 0x9c2a25, frame: 0x2a2c2e, stencil: 0xe6e6de },
      yellow: { body: 0xc9a53a, frame: 0x2a2c2e, stencil: 0x2c2c2c },
    },
    build(K, o) {
      const X = 12.88,
        hw = 1.45,
        LOW = 1.08,
        UP = 2.9,
        L = loader(K, 0);
      for (const u of [-1, 1]) {
        const a = u < 0 ? -12.7 : 0.12,
          c = u < 0 ? -0.12 : 12.7;
        // each unit: the lower deck, the upper deck on its posts, the kerbs and rails
        K.ribs('body', 0.3, RIB.x, 0.4).slab(a, c, LOW - 0.12, LOW, -hw, hw);
        K.slab(a, c, UP - 0.1, UP, -hw, hw);
        K.sym(() => {
          K.ink('body*0.85');
          K.slab(a, c, LOW, LOW + 0.16, hw - 0.06, hw).slab(a, c, UP, UP + 0.14, hw - 0.06, hw);
          for (let k = 0; k <= 5; k++) {
            const x = a + 0.1 + ((c - a - 0.2) * k) / 5;
            K.slab(x - 0.05, x + 0.05, LOW, UP - 0.1, hw - 0.1, hw);
          }
          // a brace at each end of a unit
          for (const [p, q] of [
            [a + 0.1, a + 2.5],
            [c - 0.1, c - 2.5],
          ])
            K.ink('body*0.85').tube(
              [
                [p, UP - 0.12, hw - 0.05],
                [q, LOW + 0.1, hw - 0.05],
              ],
              0.045,
              4
            );
          K.ink(0xd8d8d0, KIND.metal);
          PARTS.handrail(K, a + 0.2, c - 0.2, UP + 0.14, hw - 0.04, 0.5);
        });
      }
      K.ink('frame').slab(-0.4, 0.4, 0.86, 1.0, -0.12, 0.12);
      K.sym(s => K.ink('stencil').at([0, 0, hw], () => K.greek(-s * 6.4 - 0.6, LOW + 0.02, 1.2, 0.12, 1, 0.008)));
      for (const s of [-1, 1]) EUR.end(K, s, X, 'frame', 0.8, 1.16);
      K.ink('frame');
      K.sym(() => K.slab(-X, X, 0.84, LOW - 0.12, 1.1, 1.3));
      if (o.cargo === 'cars') {
        let n = 0;
        for (const deck of [LOW, UP])
          for (const u of [-1, 1])
            L.piece(n++ / 4, () =>
              K.at([0, deck, 0], () => {
                for (const cx of [2.25, 6.4, 10.55]) CARGO.car(K, u * cx, L.pick(CARGO.CARS));
              })
            );
      }
      for (const x of [-11.2, -2.3, 2.3, 11.2]) PARTS.axle(K, x, G, 0.42);
      return meta(X, [-11.2, -2.3, 2.3, 11.2], L.pieces.length ? L.pose : null);
    },
  });
})();
