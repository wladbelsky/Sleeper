'use strict';
/* Freight wagons of the East Asian theme (see js/stock-asian.js for the theme). The narrow gauge's: the low container
   wagon with its row of small containers, the tank wagon. The mainland's: the flat wagon, the coal gondola, the
   boxcar, the covered hopper, the enclosed two-deck car carrier. */
(() => {
  const G = ASIA.G,
    GN = ASIA.GN,
    IRON = 0x1e1e1e;
  const meta = (X, bogies, pose) => ({ couplers: [-X - ASIA.CPL, X + ASIA.CPL], bogies, pose });
  const DARK = {
    black: { body: 0x2a2c2e, frame: 0x222325, stencil: 0xe6e2d6, roof: 0x3a3c3e },
    brown: { body: 0x6a3a2c, frame: 0x222325, stencil: 0xe6e2d6, roof: 0x55504c },
    blue: { body: 0x244a7c, frame: 0x222325, stencil: 0xe6e6de, roof: 0x55595c },
    green: { body: 0x2d5a41, frame: 0x222325, stencil: 0xe6e2d6, roof: 0x55595c },
  };
  /* a brake wheel on its staff at a wagon's end, a rail beside it (in the frame on top; s the end) */
  function handbrake(K, s, X, y, z = 0.8) {
    K.ink(IRON, KIND.metal).cyl([s * (X - 0.12), y, z], [s * (X - 0.12), y + 1.05, z], 0.025, 0.025, 5, true);
    K.cyl([s * (X - 0.12), y + 1.05, z], [s * (X - 0.12), y + 1.09, z], 0.2, 0.2, 10, true);
    K.tube(
      [
        [s * (X - 0.06), y, -1.2],
        [s * (X - 0.06), y + 0.9, -1.2],
        [s * (X - 0.06), y + 0.9, 0.4],
        [s * (X - 0.06), y, 0.4],
      ],
      0.018,
      4
    );
  }
  /* a ladder at the left end of each side (at half-width hw) */
  function ladders(K, X, hw, y0, y1, n) {
    K.sym(s =>
      K.ink(IRON, KIND.metal).at([0, 0, hw], () =>
        PARTS.ladder(K, -s * (X - 0.36) - 0.2, -s * (X - 0.36) + 0.2, y0, y1, n, 0.06, 0.016)
      )
    );
  }

  /* ---------- the container wagon (narrow gauge): a low frame for five small containers in a row ---------- */
  STOCK.def('asia-container', {
    theme: 'asian',
    kind: 'freight',
    title: 'Container wagon',
    gauge: GN,
    cargo: ['c12x5', 'c12x3', 'c31x2', 'c20x3', 'none'],
    liveries: {
      blue: { body: 0x5b88b5, frame: 0x26282a, stencil: 0xe6e6de },
      grey: { body: 0x7c8082, frame: 0x26282a, stencil: 0xe6e6de },
      red: { body: 0x9c3a34, frame: 0x26282a, stencil: 0xe6e6de },
    },
    build(K, o) {
      const X = 9.75,
        D = 1.0,
        L = CARGO.loader(K, D),
        SMALL = [0x8f2f45, 0x8f2f45, 0x3a7a4c, 0x8f2f45, 0x2c5d8a, 0x8f2f45, 0xb9b6ad];
      // two side beams, the centre sill deep between the bogies, bearers across with the locks on their ends
      K.sym(s => {
        K.ink('body').slab(-X, X, 0.8, D, 1.02, 1.2);
        K.ink('stencil').at([0, 0, 1.2], () => K.greek(-s * 2.8 - 0.6, 0.84, 1.2, 0.12, 1, 0.006));
      });
      K.ink('body').plate(
        [
          [-X, D - 0.04],
          [-X, 0.8],
          [-5.4, 0.52],
          [5.4, 0.52],
          [X, 0.8],
          [X, D - 0.04],
        ],
        -0.17,
        0.17
      );
      for (let k = 0; k <= 10; k++) {
        const x = -9.5 + k * 1.9;
        K.ink('body').slab(x - 0.08, x + 0.08, 0.84, D - 0.02, -1.06, 1.06);
        K.ink('frame');
        K.sym(() => K.slab(x - 0.07, x + 0.07, D, D + 0.06, 1.04, 1.18));
      }
      for (const s of [-1, 1]) ASIA.end(K, s, X, 'body', 0.72, D, 1.2);
      // the shunter's step and the brake wheel at one end
      handbrake(K, -1, X, D);
      K.ink('frame');
      K.sym(() => K.slab(-X + 0.1, -X + 0.6, 0.42, 0.47, 1.0, 1.3));
      CARGO.brakes(K);
      const small = (k, col) =>
        CARGO.container(K, -9.4 + k * 3.8, -9.4 + k * 3.8 + 3.6, col ?? L.pick(SMALL), { h: 2.5 });
      if (o.cargo === 'c12x5') for (let k = 0; k < 5; k++) L.piece(k / 5, () => small(k));
      else if (o.cargo === 'c12x3') for (const [i, k] of [0, 2, 3].entries()) L.piece(i / 3, () => small(k));
      else if (o.cargo === 'c31x2') {
        L.piece(0, () => CARGO.container(K, -9.3, -0.1, 0xd9dbda, { h: 2.6, w: 1.24 }));
        L.piece(0.5, () => CARGO.container(K, 0.1, 9.3, L.pick([0x2c5d8a, 0x3a7a4c, 0xb9b6ad]), { h: 2.6, w: 1.24 }));
      } else if (o.cargo === 'c20x3')
        for (let k = 0; k < 3; k++)
          L.piece(k / 3, () => CARGO.container(K, -9.2 + k * 6.16, -9.2 + k * 6.16 + 6.06, L.pick(CARGO.BOXES)));
      PARTS.bogieY25(K, -7.1, GN);
      PARTS.bogieY25(K, 7.1, GN);
      return meta(X, [-7.1, 7.1], L.pieces.length ? L.pose : null);
    },
  });

  /* ---------- the tank wagon (narrow gauge): a short fat barrel that carries itself, grey at its ends ---------- */
  STOCK.def('asia-tank', {
    theme: 'asian',
    kind: 'freight',
    title: 'Tank wagon',
    gauge: GN,
    liveries: {
      green: { body: 0x2f6b4f, band: 0x8f9497, frame: 0x26282a, stencil: 0xe6e2d6 },
      black: { body: 0x26282a, band: 0xd3a21f, frame: 0x26282a, stencil: 0xe6e2d6 },
      blue: { body: 0x2a5f9e, band: 0x8f9497, frame: 0x26282a, stencil: 0xe6e6de },
      silver: { body: 0xb4b9bd, band: 0x8f9497, frame: 0x26282a, stencil: 0x2a2a2a },
    },
    build(K) {
      const X = 6.35,
        R = 1.3,
        YC = 2.32,
        TOP = YC + R;
      K.at([0, YC, 0], () =>
        K.lathe(
          [
            [-5.75, 0],
            [-5.68, 0.7],
            [-5.5, 1.1],
            [-5.2, R],
            [-4.4, R],
            [4.4, R],
            [5.2, R],
            [5.5, 1.1],
            [5.68, 0.7],
            [5.75, 0],
          ],
          18,
          { cell: i => (K.ink(i === 4 ? 'body' : 'band'), true) }
        )
      );
      // the manway under its bonnet, a walkway along the top, the rail round it
      K.ink('band').cyl([0, TOP - 0.05, 0], [0, TOP + 0.32, 0], 0.5, 0.46, 12, true);
      K.ribs('frame', 0.1, RIB.x, 1).slab(-2.6, 2.6, TOP - 0.02, TOP + 0.03, -0.36, 0.36);
      K.ink(IRON, KIND.metal);
      K.sym(s => {
        K.tube(
          [
            [-2.6, TOP + 0.03, 0.36],
            [-2.6, TOP + 0.5, 0.36],
            [2.6, TOP + 0.5, 0.36],
            [2.6, TOP + 0.03, 0.36],
          ],
          0.018,
          4
        );
        // a ladder at one end of each side, up to the walkway
        const xl = -s * 2.3;
        for (const x of [xl - 0.2, xl + 0.2])
          K.tube(
            [
              [x, 1.1, 1.26],
              [x, 2.4, 1.34],
              [x, 2.9, 1.25],
              [x, 3.35, 0.95],
              [x, TOP, 0.4],
            ],
            0.018,
            4
          );
        for (let i = 0; i < 5; i++)
          K.tube(
            [
              [xl - 0.2, 1.3 + i * 0.28, 1.27 + i * 0.012],
              [xl + 0.2, 1.3 + i * 0.28, 1.27 + i * 0.012],
            ],
            0.016,
            4
          );
        K.ink('stencil').at([0, 0, R + 0.014], () => K.greek(s * 1.4 - 0.7, YC - 0.2, 1.4, 0.44, 3, 0));
        // the side beam the barrel is held to
        K.ink('frame').slab(-X, X, 0.9, 1.06, 1.08, 1.24);
        K.ink(IRON, KIND.metal);
      });
      for (const s of [-1, 1]) {
        K.ink('frame').slab(s * 5.3 - 1.05, s * 5.3 + 1.05, 0.86, 1.06, -1.1, 1.1);
        K.slab(s * 4.6 - 0.25, s * 4.6 + 0.25, 1.06, 1.6, -0.9, 0.9, { t: [0, 0.3] });
        ASIA.end(K, s, X, 'frame', 0.72, 1.06, 1.24);
      }
      handbrake(K, -1, X, 1.06, 0.7);
      K.ink(0x2f2f30).cyl([0, 0.6, 0], [0, YC - R + 0.05, 0], 0.14, 0.18, 8, true);
      CARGO.brakes(K, 2.2);
      PARTS.bogieY25(K, -4.3, GN);
      PARTS.bogieY25(K, 4.3, GN);
      return meta(X, [-4.3, 4.3]);
    },
  });

  /* ---------- the flat wagon: a steel deck with pockets for stakes and locks for containers ---------- */
  STOCK.def('asia-flat', {
    theme: 'asian',
    kind: 'freight',
    title: 'Flat wagon',
    gauge: G,
    cargo: ['c20x2', 'c40', 'logs', 'tractors', 'coils', 'none'],
    liveries: {
      black: { body: 0x2a2c2e, frame: 0x222325, deck: 0x5f5a52, stencil: 0xe6e2d6 },
      brown: { body: 0x6a3a2c, frame: 0x222325, deck: 0x5f5a52, stencil: 0xe6e2d6 },
      blue: { body: 0x244a7c, frame: 0x222325, deck: 0x5f5a52, stencil: 0xe6e6de },
    },
    build(K, o) {
      const X = 7.75,
        hw = 1.48,
        D = 1.2,
        L = CARGO.loader(K, D);
      K.ribs('deck', 0.2, RIB.x, 0.5).slab(-X, X, D - 0.06, D, -hw, hw);
      K.sym(s => {
        K.ink('body').slab(-X, X, 0.92, D - 0.06, hw - 0.14, hw);
        // stake pockets along the side
        K.ink('frame');
        for (let k = 0; k < 10; k++)
          K.slab(-6.9 + k * 1.533 - 0.07, -6.9 + k * 1.533 + 0.07, 0.96, D - 0.02, hw, hw + 0.06);
        K.ink('stencil').at([0, 0, hw], () => K.greek(-s * 3.4 - 0.6, 0.96, 1.2, 0.14, 1, 0.008));
      });
      K.ink('frame').plate(
        [
          [-X, D - 0.06],
          [-X, 0.92],
          [-3.6, 0.6],
          [3.6, 0.6],
          [X, 0.92],
          [X, D - 0.06],
        ],
        -0.19,
        0.19
      );
      for (const s of [-1, 1]) ASIA.end(K, s, X, 'body', 0.74, D - 0.06);
      handbrake(K, -1, X, D);
      CARGO.brakes(K);
      if (o.cargo === 'c20x2') {
        L.piece(0, () => CARGO.container(K, -6.1, -0.04, L.pick(CARGO.BOXES)));
        L.piece(0.5, () => CARGO.container(K, 0.04, 6.1, L.pick(CARGO.BOXES)));
      } else if (o.cargo === 'c40') L.piece(0, () => CARGO.container(K, -6.1, 6.09, L.pick(CARGO.BOXES)));
      else if (o.cargo === 'logs') {
        for (const [e, thr] of [
          [-1, 0],
          [1, 0.5],
        ])
          L.piece(thr, () => {
            for (let r = 0; r < 5; r++) {
              const n = 6 - (r % 2);
              for (let k = 0; k < n; k++) {
                const a = e * 0.25 + (K.rnd() - 0.5) * 0.3,
                  b = e * 7.2 + (K.rnd() - 0.5) * 0.3;
                CARGO.log(
                  K,
                  Math.min(a, b),
                  Math.max(a, b),
                  0.22 + r * 0.36,
                  (k - (n - 1) / 2) * 0.42,
                  0.2 * (0.86 + 0.24 * K.rnd()),
                  5
                );
              }
            }
          });
        K.ink('frame');
        for (const x of [-6.9, -3.83, -0.77, 0.77, 3.83, 6.9])
          K.sym(() => K.slab(x - 0.05, x + 0.05, D - 0.24, D + 2.1, hw, hw + 0.08));
      } else if (o.cargo === 'tractors')
        for (let k = 0; k < 3; k++)
          L.piece(k / 3, () => {
            K.at([(k - 1) * 4.9 - 0.2, 0, 0], () => CARGO.tractor(K, L.pick(CARGO.TRACTORS)));
            K.ink(0x8a6f48);
            for (const x of [-1.75, 1.85])
              K.slab((k - 1) * 4.9 + x - 0.12, (k - 1) * 4.9 + x + 0.12, 0, 0.16, -1.0, 1.0);
          });
      else if (o.cargo === 'coils') for (let k = 0; k < 5; k++) L.piece(k / 5, () => CARGO.coil(K, (k - 2) * 2.9));
      PARTS.bogieFreight(K, -5.6, G);
      PARTS.bogieFreight(K, 5.6, G);
      return meta(X, [-5.6, 5.6], L.pieces.length ? L.pose : null);
    },
  });

  /* ---------- the coal gondola: short and high, small doors along the foot of each side ---------- */
  STOCK.def('asia-gondola', {
    theme: 'asian',
    kind: 'freight',
    title: 'Coal wagon',
    gauge: G,
    cargo: ['coal', 'ore', 'gravel', 'sand', 'none'],
    liveries: DARK,
    build(K, o) {
      const X = 6.5,
        hw = 1.55,
        Y0 = 1.12,
        Y1 = 3.16,
        FLOOR = 1.26;
      K.sym(s => {
        K.ink('body').slab(-X, X, Y0, Y1, hw - 0.05, hw, { skip: '-z' });
        K.ink(0x3a3632).quad([-X, Y0, hw - 0.05], [-X, Y1, hw - 0.05], [X, Y1, hw - 0.05], [X, Y0, hw - 0.05]);
        K.at([0, 0, hw], () => {
          K.ink('body*0.84');
          for (let k = 0; k <= 8; k++) {
            const x = -6.44 + k * 1.61;
            K.slab(x - 0.05, x + 0.05, Y0, Y1, 0, 0.07);
          }
          K.slab(-X, X, Y1 - 0.12, Y1 + 0.04, -0.03, 0.09).slab(-X, X, 1.92, 2.0, 0, 0.05);
          // the low doors: one in every panel but the middle two, where the big door is
          for (let k = 0; k < 8; k++) {
            const x = -6.44 + (k + 0.5) * 1.61;
            if (k === 3 || k === 4) continue;
            K.ink('body*0.92').slab(x - 0.62, x + 0.62, Y0 + 0.04, 1.86, 0, 0.035);
            K.ink(IRON, KIND.metal).slab(x - 0.5, x + 0.5, 1.78, 1.83, 0.035, 0.06);
          }
          K.ink('body*0.92').slab(-1.5, 1.5, Y0 + 0.04, Y1 - 0.16, 0, 0.035);
          K.ink('frame').slab(-0.03, 0.03, Y0, Y1 - 0.14, 0.035, 0.075);
          K.ink('stencil');
          K.greek(-s * 4.0 - 0.5, 2.3, 1.0, 0.6, 3, 0.012);
          K.greek(s * 4.0 - 0.5, 2.4, 1.0, 0.3, 2, 0.012);
        });
        K.ink('frame').slab(-X, X, 0.92, Y0, hw - 0.16, hw - 0.02);
      });
      for (const s of [-1, 1]) {
        K.ribs('body', 0.5, RIB.y, 0.4).slab(s * X - 0.03, s * X + 0.03, Y0, Y1, -hw, hw);
        K.ink('body*0.84').slab(s * X - 0.04, s * X + 0.09, Y1 - 0.12, Y1 + 0.04, -hw - 0.09, hw + 0.09);
        ASIA.end(K, s, X);
      }
      K.ink(0x3a3632).slab(-X, X, Y0, FLOOR, -hw + 0.05, hw - 0.05);
      K.ink('frame').slab(-X, X, 0.88, Y0, -0.2, 0.2);
      ladders(K, X, hw + 0.03, 1.3, 3.0, 6);
      CARGO.brakes(K);
      let pose = null;
      if (o.cargo !== 'none') {
        const b = K.bone('load', [0, FLOOR - 0.04, 0]);
        K.rig(b, () =>
          CARGO.heap(K, -X + 0.04, X - 0.04, -hw + 0.06, hw - 0.06, Y1 - 0.26, CARGO.HEAP[o.cargo], { mounds: 3 })
        );
        pose = (bones, st) => (bones[b].sy = Math.max(0.0001, st.load));
      }
      PARTS.bogieFreight(K, -4.6, G);
      PARTS.bogieFreight(K, 4.6, G);
      return meta(X, [-4.6, 4.6], pose);
    },
  });

  /* ---------- the boxcar: long, pressed panels, two leaves of door that part in the middle of each side ---------- */
  STOCK.def('asia-boxcar', {
    theme: 'asian',
    kind: 'freight',
    title: 'Covered wagon',
    gauge: G,
    liveries: DARK,
    build(K) {
      const X = 8.0,
        hw = 1.52,
        Y = { f: 1.1, sill: 1.3, cant: 4.2, top: 4.72 },
        ring = K.section({ hw, y0: Y.f, y1: Y.cant, y2: Y.top, ys: [Y.sill], n: 4, pow: 2.2 }),
        doors = [];
      PARTS.hood(K, ring, -X, X, (z, end) => {
        if (z === 'roof') K.ribs('roof', 0.8, RIB.x, 0.6);
        else if (z === 'floor' || z === 0) K.ink('frame');
        else if (end) K.ribs('body', 0.4, RIB.y, 0.7);
        else K.ribs('body', 1.0, RIB.x, 0.35);
      });
      K.sym(s => {
        K.at([0, 0, hw], () => {
          K.ink('body*0.86')
            .slab(-X, X, Y.cant - 0.1, Y.cant + 0.02, 0, 0.06)
            .slab(-X, X, Y.sill, Y.sill + 0.1, 0, 0.05);
          // the door: the dark behind it, two leaves on their rails, each on a bone
          K.ink(0x0c0c0d, KIND.dark).rect(-1.45, Y.sill, 1.45, 3.7, 0.008);
          CARGO.stacks(K, -1.35, 1.35, Y.sill, 3.6);
          K.ink('frame')
            .slab(-3.1, 3.1, 3.72, 3.8, 0.02, 0.11)
            .slab(-3.1, 3.1, Y.sill - 0.08, Y.sill, 0.02, 0.11);
          for (const d of [-1, 1]) {
            const b = K.bone('door', [0, 0, 0]);
            doors.push({ b, dx: d * 1.5 });
            K.rig(b, () => {
              K.ribs('body*0.95', 0.5, RIB.y, 0.5).slab(
                d < 0 ? -1.5 : 0.01,
                d < 0 ? -0.01 : 1.5,
                Y.sill,
                3.72,
                0.03,
                0.08
              );
              K.ink(IRON, KIND.metal);
              PARTS.grab(K, d * 0.25, 2.0, 2.5, 0.14);
            });
          }
          // shuttered vents under the eaves
          for (const x of [-6.2, -4.0, 4.0, 6.2]) {
            K.ribs(0x1d1f21, 0.06, RIB.y, 1).rect(x - 0.4, 3.5, x + 0.4, 3.9, 0.012);
            K.ink('body*0.8').slab(x - 0.44, x + 0.44, 3.9, 3.95, 0, 0.06);
          }
          K.ink('stencil');
          K.greek(-s * 5.0 - 0.6, 2.4, 1.2, 0.7, 3, 0.012);
          K.greek(s * 4.9 - 0.5, 1.7, 1.0, 0.36, 2, 0.012);
        });
      });
      for (const s of [-1, 1]) ASIA.end(K, s, X);
      ladders(K, X, hw, 1.4, 4.1, 8);
      K.end(-1, X, () => {
        K.ink(0x2a2a2a).slab(0.5, 0.8, 2.3, 2.7, 0, 0.1);
        K.ink(IRON, KIND.metal).cyl([0.65, 2.5, 0.1], [0.65, 2.5, 0.16], 0.24, 0.24, 12, true);
      });
      K.ink('frame').slab(-X, X, 0.88, Y.f, -0.2, 0.2);
      CARGO.brakes(K);
      PARTS.bogieFreight(K, -5.9, G);
      PARTS.bogieFreight(K, 5.9, G);
      return meta(X, [-5.9, 5.9], (bones, st) => {
        for (const d of doors) bones[d.b].x = d.dx * st.doors;
      });
    },
  });

  /* ---------- the covered hopper: a body that draws in toward its foot, four round hatches along the roof ---------- */
  STOCK.def('asia-hopper', {
    theme: 'asian',
    kind: 'freight',
    title: 'Covered hopper',
    gauge: G,
    liveries: {
      grey: { body: 0xa9a59a, frame: 0x222325, stencil: 0x2a2a2a },
      green: { body: 0x4f7a5e, frame: 0x222325, stencil: 0xe6e2d6 },
      blue: { body: 0x3f6a9c, frame: 0x222325, stencil: 0xe6e6de },
      brown: { body: 0x6a3a2c, frame: 0x222325, stencil: 0xe6e2d6 },
    },
    build(K) {
      const X = 7.6,
        XB = 7.0,
        XS = 4.6,
        hw = 1.55,
        Y = { low: 1.5, high: 2.8, mid: 2.9, cant: 3.9, top: 4.5 },
        bottom = x => (Math.abs(x) <= XS ? Y.low : Y.low + ((Math.abs(x) - XS) / (XB - XS)) * (Y.high - Y.low)),
        // (the side: upright above `mid`, drawn in below it — one plane from end to end, whatever the bottom's height)
        ring = x =>
          K.section({
            hw,
            y0: bottom(x),
            y1: Y.cant,
            y2: Y.top,
            ys: [Y.mid],
            n: 4,
            pow: 2.2,
            tumble: (0.4 * (Y.mid - bottom(x))) / (Y.mid - Y.low),
            tumbleY: Y.mid,
          });
      K.ribs('body', 1.15, RIB.x, 0.3).loft(
        [-XB, -XS, 0, XS, XB].map(x => ({ x, ring: ring(x) })),
        { crease: 36, caps: 'both' }
      );
      // the hatches and the walkway between them; hoops are the theme of Europe — here a rail along the eaves
      K.ink('body*0.86');
      for (const x of [-5.1, -1.7, 1.7, 5.1]) K.cyl([x, Y.top - 0.06, 0], [x, Y.top + 0.14, 0], 0.42, 0.42, 12, true);
      K.ribs('frame', 0.1, RIB.x, 1);
      for (const x of [-3.4, 0, 3.4]) K.slab(x - 1.2, x + 1.2, Y.top - 0.02, Y.top + 0.03, -0.3, 0.3);
      K.sym(s => {
        K.ink('body*0.86').slab(-XB, XB, Y.cant - 0.06, Y.cant + 0.06, hw - 0.02, hw + 0.05);
        K.ink('frame').slab(-X, X, 1.0, 1.24, 1.0, 1.16);
        K.ink(IRON, KIND.metal);
        for (const e of [-1, 1])
          K.tube(
            [
              [e * 7.4, 1.24, 1.08],
              [e * 6.0, bottom(6.0) + 0.1, 1.1],
            ],
            0.05,
            5
          );
        K.at([0, 0, hw], () => {
          K.ink('stencil');
          K.greek(-s * 2.9 - 0.6, 3.2, 1.2, 0.5, 3, 0.012);
          K.greek(s * 2.2 - 0.5, 3.3, 1.0, 0.3, 2, 0.012);
          K.ink(IRON, KIND.metal);
          PARTS.ladder(K, -s * 6.5 - 0.2, -s * 6.5 + 0.2, 2.95, 3.9, 4, 0.06, 0.016);
        });
      });
      for (const cx of [-2.4, 2.4]) {
        const top = [
            [cx - 1.9, Y.low + 0.02, -1.0],
            [cx + 1.9, Y.low + 0.02, -1.0],
            [cx + 1.9, Y.low + 0.02, 1.0],
            [cx - 1.9, Y.low + 0.02, 1.0],
          ],
          foot = [
            [cx - 0.4, 0.56, -0.4],
            [cx + 0.4, 0.56, -0.4],
            [cx + 0.4, 0.56, 0.4],
            [cx - 0.4, 0.56, 0.4],
          ];
        K.ink('body*0.8').surf([top, foot], { closed: true, crease: 1 });
        K.cap(foot, [0, -1, 0]);
        K.ink('frame').slab(cx - 0.5, cx + 0.5, 0.48, 0.58, -0.52, 0.52);
      }
      for (const s of [-1, 1]) {
        K.ink('frame').slab(s * 6.4 - 1.2, s * 6.4 + 1.2, 1.16, 1.24, -1.16, 1.16);
        ASIA.end(K, s, X, 'frame', 0.74, 1.1, 1.16);
      }
      handbrake(K, -1, X, 1.24, 0.6);
      K.ink('frame').slab(-X, X, 0.9, 1.2, -0.18, 0.18);
      CARGO.brakes(K, 6.0);
      PARTS.bogieFreight(K, -5.6, G);
      PARTS.bogieFreight(K, 5.6, G);
      return meta(X, [-5.6, 5.6]);
    },
  });

  /* ---------- the car carrier: two decks of cars shut in a long box, a row of small openings to each deck ---------- */
  STOCK.def('asia-carrier', {
    theme: 'asian',
    kind: 'freight',
    title: 'Enclosed car carrier',
    gauge: G,
    liveries: {
      blue: { body: 0x2a5f9e, band: 0xe8e8e2, frame: 0x222325, stencil: 0x2a5f9e, roof: 0xb4b8ba },
      white: { body: 0xdfe1e0, band: 0x2a5f9e, frame: 0x222325, stencil: 0xe8e8e2, roof: 0xb4b8ba },
      green: { body: 0x2f6b4f, band: 0xe8e8e2, frame: 0x222325, stencil: 0x2f6b4f, roof: 0xb4b8ba },
    },
    build(K) {
      const X = 12.6,
        hw = 1.55,
        Y = { f: 1.02, sill: 1.3, b0: 2.76, b1: 3.0, cant: 4.4, top: 4.7 },
        ring = K.section({ hw, y0: Y.f, y1: Y.cant, y2: Y.top, ys: [Y.sill, Y.b0, Y.b1], n: 3, pow: 3 });
      PARTS.hood(K, ring, -X, X, (z, end) => {
        if (z === 'roof') K.ribs('roof', 0.5, RIB.x, 0.5);
        else if (z === 'floor' || z === 0) K.ink('frame');
        else if (end) K.ink('body*0.9');
        else if (z === 2) K.ink('band');
        else K.ink('body');
      });
      K.sym(s => {
        K.at([0, 0, hw], () => {
          // the openings: a row to each deck, louvred
          for (const y of [1.9, 3.6])
            for (let k = 0; k < 16; k++) {
              const x = -11.4 + k * 1.52;
              K.ink('body*0.8').rrect(x - 0.4, y - 0.2, x + 0.4, y + 0.2, 0.08, 0.01);
              K.ribs(0x15171a, 0.05, RIB.y, 1).rrect(x - 0.34, y - 0.15, x + 0.34, y + 0.15, 0.06, 0.018);
            }
          K.ink('body*0.88');
          for (let k = 0; k <= 8; k++)
            K.slab(-12.54 + k * 3.135 - 0.04, -12.54 + k * 3.135 + 0.04, Y.sill, Y.cant, 0, 0.035);
          K.ink('stencil').greek(-s * 4.7 - 1.2, 2.78, 2.4, 0.2, 1, 0.012);
        });
      });
      for (const s of [-1, 1]) {
        // the end's doors: two leaves and the bars that lock them
        K.end(s, X, () => {
          K.ink('body*0.78').slab(-0.02, 0.02, Y.sill, 4.3, 0, 0.03);
          K.ink(0xb9bdbd, KIND.metal);
          for (const x of [-0.7, 0.7])
            K.tube(
              [
                [x, Y.sill + 0.05, 0.04],
                [x, 4.25, 0.04],
              ],
              0.02,
              4
            );
        });
        ASIA.end(K, s, X, 'frame', 0.74, Y.f);
      }
      ladders(K, X, hw, 1.4, 2.6, 4);
      K.ink('frame').plate(
        [
          [-8.6, Y.f],
          [-6.2, 0.58],
          [6.2, 0.58],
          [8.6, Y.f],
        ],
        -0.2,
        0.2
      );
      CARGO.brakes(K);
      PARTS.bogieFreight(K, -9.9, G);
      PARTS.bogieFreight(K, 9.9, G);
      return meta(X, [-9.9, 9.9]);
    },
  });
})();
