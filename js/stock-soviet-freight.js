'use strict';
/* Freight wagons of the Soviet / 1520 mm theme, and what they carry (see js/stock-soviet.js for the theme). */
(() => {
  const G = SOV.G;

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
  function log(K, x0, x1, y, z, r, n = 7) {
    K.ink(0x55402f).cyl([x0, y, z], [x1, y, z], r, r * 0.94, n, false);
    K.ink(0xc7a068);
    for (const [x, d, rr] of [
      [x0, -1, r],
      [x1, 1, r * 0.94],
    ]) {
      const pts = [];
      for (let i = 0; i < n; i++)
        pts.push([x, y + rr * Math.cos((i / n) * 6.2832), z + rr * Math.sin((i / n) * 6.2832)]);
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

  /* the brake's reservoir and cylinder under a wagon, about x */
  function brakes(K, x = 0) {
    K.ink(0x2a2a2a);
    PARTS.tank(K, x - 1.3, x - 0.2, 0.84, 0.55, 0.19);
    K.cyl([x + 0.2, 0.84, -0.5], [x + 0.9, 0.84, -0.5], 0.14, 0.14, 8, true);
  }
  const FREIGHT = {
    brown: { body: 0x7a3f2e, frame: 0x262525, stencil: 0xdcd6c8, roof: 0x6c6a66 },
    green: { body: 0x3f5d48, frame: 0x262525, stencil: 0xdcd6c8, roof: 0x6c6a66 },
    grey: { body: 0x858a8c, frame: 0x262525, stencil: 0xe6e6de, roof: 0x6c6f70 },
    blue: { body: 0x32557a, frame: 0x262525, stencil: 0xdcdcd2, roof: 0x6c6f70 },
  };

  /* ---------- the boxcar: a covered van, a wide sliding door in the middle of each side ---------- */
  STOCK.def('sov-boxcar', {
    theme: 'soviet',
    kind: 'freight',
    title: 'Boxcar',
    gauge: G,
    liveries: FREIGHT,
    build(K) {
      const X = 6.9,
        CP = 7.36,
        hw = 1.56,
        Y = { f: 1.2, sill: 1.34, cant: 3.95, top: 4.5 },
        ring = K.section({ hw, y0: Y.f, y1: Y.cant, y2: Y.top, ys: [Y.sill], n: 4, pow: 2 }),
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
            if (z === 'roof') K.ribs('roof', 0.92, RIB.x, 0.7);
            else if (z === 'floor' || z === 0) K.ink('frame');
            else K.ink('body');
          },
        }
      );
      for (const s of [-1, 1]) {
        K.capSym(
          ring.map(([y, z]) => [s * X, y, z]),
          [s, 0, 0],
          [0, 1],
          { cell: k => (K.ink(k === 0 ? 'frame' : k < 2 ? 'body*0.92' : 'roof'), true) }
        );
        // the end: three pressed ribs across, a ladder to the roof, the coupler
        K.end(s, X, () => {
          K.ink('body*0.85');
          for (const y of [1.9, 2.6, 3.3]) K.slab(-hw + 0.1, hw - 0.1, y, y + 0.11, 0, 0.07);
          K.ink(0x1e1e1e, KIND.metal);
          PARTS.ladder(K, 0.85, 1.25, 1.5, 4.0, 6, 0.09, 0.017);
        });
        K.ink('frame').slab(s * X - 0.1, s * X + 0.2, 0.9, 1.3, -1.45, 1.45);
        PARTS.couplerSA3(K, s, CP);
      }
      K.sym(s => {
        K.at([0, 0, hw], () => {
          // posts between the panels, the chord under the eaves
          K.ink('body*0.88');
          for (const x of [-6.84, -5.7, -4.55, -3.4, -2.25, 2.25, 3.4, 4.55, 5.7, 6.84])
            K.slab(x - 0.05, x + 0.05, Y.sill, Y.cant, 0, 0.06);
          K.slab(-X, X, Y.cant - 0.1, Y.cant + 0.02, 0, 0.07);
          // the door: the dark of the van behind it, the leaf on its rails
          K.ink(0x0c0c0d, KIND.dark).rect(-1.0, Y.sill, 1.0, 3.78, 0.008);
          K.ink('frame')
            .slab(-1.15, 3.2, 3.8, 3.88, 0.02, 0.12)
            .slab(-1.15, 3.2, Y.sill - 0.08, Y.sill, 0.02, 0.12);
          const b = K.bone('door', [0, 0, 0]);
          doors.push(b);
          K.rig(b, () => {
            K.ribs('body*0.95', 0.62, RIB.y, 0.6).slab(-1.06, 1.06, Y.sill, 3.8, 0.03, 0.09);
            K.ink('body*0.82');
            K.slab(-1.06, -0.98, Y.sill, 3.8, 0.09, 0.12).slab(0.98, 1.06, Y.sill, 3.8, 0.09, 0.12);
            K.ink(0x1e1e1e, KIND.metal);
            PARTS.grab(K, -0.8, 2.0, 2.5, 0.16);
          });
          // loading hatches under the eaves, their lids
          K.ink('body*0.84');
          for (const x of [-4.6, 4.6]) K.slab(x - 0.36, x + 0.36, 3.2, 3.62, 0, 0.05);
          K.ink('frame');
          for (const x of [-4.6, 4.6]) K.slab(x - 0.4, x + 0.4, 3.62, 3.67, 0, 0.07);
          K.ink('stencil');
          K.greek(-s * 3.5 - 0.55, 2.3, 1.1, 0.62, 4, 0.012);
          K.greek(s * 4.2 - 0.5, 1.6, 1.0, 0.3, 2, 0.012);
          // a step and a grab at the left-hand end
          K.ink('frame').slab(-s * 6.3 - 0.3, -s * 6.3 + 0.3, 0.6, 0.66, -0.4, 0.02);
          K.ink(0x1e1e1e, KIND.metal);
          PARTS.grab(K, -s * 6.55, 1.5, 2.3, 0.1);
        });
      });
      K.ink('frame').slab(-X, X, 0.92, Y.f, -0.2, 0.2);
      brakes(K);
      PARTS.bogieFreight(K, -5.0, G);
      PARTS.bogieFreight(K, 5.0, G);
      return {
        couplers: [-CP, CP],
        bogies: [-5.0, 5.0],
        pose(bones, st) {
          for (const b of doors) bones[b].x = st.doors * 2.0;
        },
      };
    },
  });

  /* ---------- the covered hopper: grain or cement in at the roof, out through three chutes below ---------- */
  STOCK.def('sov-hopper', {
    theme: 'soviet',
    kind: 'freight',
    title: 'Covered hopper',
    gauge: G,
    liveries: {
      grey: { body: 0x8d9194, frame: 0x262525, stencil: 0x2c2c2c, roof: 0x7b7f81 },
      yellow: { body: 0xc9a53a, frame: 0x262525, stencil: 0x2c2c2c, roof: 0x8f8a78 },
      green: { body: 0x47664f, frame: 0x262525, stencil: 0xdcd6c8, roof: 0x6c6f6c },
      brown: { body: 0x7a4634, frame: 0x262525, stencil: 0xdcd6c8, roof: 0x6c6a66 },
    },
    build(K) {
      const XB = 6.55,
        XS = 4.0,
        XD = 6.95,
        CP = 7.36,
        hw = 1.56,
        Y = { low: 1.36, high: 3.25, cant: 3.95, top: 4.42 },
        // the body's bottom: level over the chutes, rising to the ends
        bottom = x => (Math.abs(x) <= XS ? Y.low : Y.low + ((Math.abs(x) - XS) / (XB - XS)) * (Y.high - Y.low)),
        ring = x => K.section({ hw, y0: bottom(x), y1: Y.cant, y2: Y.top, n: 4, pow: 2.2 }),
        r0 = ring(0);
      K.loft(
        [-XB, -XS, XS, XB].map(x => ({ x, ring: ring(x) })),
        {
          crease: 30,
          caps: 'both',
          cell: (i, j) => (
            r0.zone(j) === 'roof' ? K.ink('roof') : K.ink(r0.zone(j) === 'floor' ? 'body*0.8' : 'body'),
            true
          ),
        }
      );
      K.sym(s => {
        K.at([0, 0, hw], () => {
          // ribs down the sides, as deep as the body is there; the chords above and below
          K.ink('body*0.88');
          for (let k = -6; k <= 6; k++) {
            const x = k * 1.06;
            K.slab(x - 0.045, x + 0.045, bottom(x) - 0.04, Y.cant, 0, 0.07);
          }
          K.slab(-XB, XB, Y.cant - 0.1, Y.cant + 0.03, 0, 0.08);
          K.slab(-XS, XS, Y.low - 0.06, Y.low + 0.08, 0, 0.08);
          K.ink('stencil');
          K.greek(-s * 2.6 - 0.6, 2.5, 1.2, 0.62, 4, 0.012);
          K.greek(s * 1.6 - 0.5, 1.75, 1.0, 0.3, 2, 0.012);
          // a ladder up each side at its left-hand end
          K.ink(0x1e1e1e, KIND.metal);
          PARTS.ladder(K, -s * 6.25 - 0.2, -s * 6.25 + 0.2, 1.4, 4.1, 7, 0.1, 0.017);
        });
        // the sill each side, the braces under the sloping ends
        K.ink('frame').slab(-XD, XD, 1.04, 1.3, 1.3, 1.46);
        K.ink(0x3a3836, KIND.metal);
        for (const e of [-1, 1])
          K.tube(
            [
              [e * 6.8, 1.3, 1.38],
              [e * 5.5, bottom(5.5) - 0.02, 1.3],
            ],
            0.05,
            5
          );
      });
      // three chutes: each a funnel to a gate, the gate's wheel on the side
      for (const cx of [-2.62, 0, 2.62]) {
        const top = [
            [cx - 1.25, Y.low, -1.3],
            [cx + 1.25, Y.low, -1.3],
            [cx + 1.25, Y.low, 1.3],
            [cx - 1.25, Y.low, 1.3],
          ],
          foot = [
            [cx - 0.36, 0.56, -0.42],
            [cx + 0.36, 0.56, -0.42],
            [cx + 0.36, 0.56, 0.42],
            [cx - 0.36, 0.56, 0.42],
          ];
        K.ink('body*0.78').surf([top, foot], { closed: true, crease: 1 });
        K.cap(foot, [0, -1, 0]);
        K.ink('frame').slab(cx - 0.45, cx + 0.45, 0.5, 0.6, -0.5, 0.5);
        K.sym(() => K.ink(0x33312f, KIND.metal).at([0, 0, 1.36], () => K.circ(cx, 0.98, 0.17, 0, 8)));
      }
      // the roof: four hatches along the middle, a walkway of grating beside them
      K.ink('roof*0.86');
      for (const x of [-4.4, -1.5, 1.5, 4.4]) K.cyl([x, Y.top - 0.04, 0], [x, Y.top + 0.1, 0], 0.4, 0.4, 10, true);
      K.ribs('frame', 0.12, RIB.x, 1).slab(-XB + 0.2, XB - 0.2, Y.top - 0.02, Y.top + 0.03, 0.55, 1.0);
      // the end decks, the end sills, the brake's wheel at one end
      for (const s of [-1, 1]) {
        K.ink('frame');
        K.slab(s * XD - 0.12, s * XD + 0.12, 0.9, 1.3, -1.46, 1.46);
        K.slab(s * 5.35 - 1.5, s * 5.35 + 1.5, 1.22, 1.3, -1.3, 1.3);
        PARTS.couplerSA3(K, s, CP);
      }
      K.ink(0x2a2a2a).at(K.frame(XD + 0.12, 0, 0, Math.PI / 2), () => K.circ(0.8, 1.9, 0.24, 0.02, 10));
      K.ink('frame').slab(-XD, XD, 0.92, 1.24, -0.2, 0.2);
      brakes(K, 5.2);
      PARTS.bogieFreight(K, -5.2, G);
      PARTS.bogieFreight(K, 5.2, G);
      return { couplers: [-CP, CP], bogies: [-5.2, 5.2] };
    },
  });

  /* ---------- the tank wagon: a barrel on a frame, a dome with its platform and ladders ---------- */
  STOCK.def('sov-tank', {
    theme: 'soviet',
    kind: 'freight',
    title: 'Tank wagon',
    gauge: G,
    liveries: {
      black: { body: 0x1f2022, band: 0xd8d4c6, frame: 0x262525, stencil: 0xdcd6c8 },
      grey: { body: 0x8f9498, band: 0xc9a53a, frame: 0x262525, stencil: 0x2c2c2c },
      yellow: { body: 0xc8a02c, band: 0x1f2022, frame: 0x262525, stencil: 0x2c2c2c },
      rust: { body: 0x6a3d2d, band: 0xd8d4c6, frame: 0x262525, stencil: 0xdcd6c8 },
    },
    build(K) {
      const CP = 6.01,
        XD = 5.6,
        R = 1.5,
        YC = 2.93,
        N = 20;
      // the barrel: dished ends; a band of another colour along each side at its middle
      K.at([0, YC, 0], () =>
        K.lathe(
          [
            [-5.3, 0],
            [-5.24, 0.75],
            [-5.08, 1.25],
            [-4.8, R],
            [4.8, R],
            [5.08, 1.25],
            [5.24, 0.75],
            [5.3, 0],
          ],
          N,
          { cell: (i, j) => (K.ink(i === 3 && (j === 4 || j === 5 || j === 14 || j === 15) ? 'band' : 'body'), true) }
        )
      );
      // the straps that hold it down, the saddles it lies in
      K.ink(0x1b1b1c, KIND.dark);
      for (const x of [-4.3, -2.2, 2.2, 4.3])
        K.cyl([x - 0.05, YC, 0], [x + 0.05, YC, 0], R + 0.012, R + 0.012, N, false);
      K.ink('frame');
      for (const x of [-3.9, 3.9]) K.slab(x - 0.3, x + 0.3, 1.3, 2.0, -1.12, 1.12, { t: [0, 0.25] });
      // the dome: its lid and valves, the platform round it, a ladder down each side
      K.ink('body').cyl([0, YC + R - 0.06, 0], [0, YC + R + 0.3, 0], 0.48, 0.48, 12, false);
      K.ink('body*0.85').cyl([0, YC + R + 0.3, 0], [0, YC + R + 0.37, 0], 0.54, 0.5, 12, true);
      K.ink(0x8a8d8f, KIND.metal);
      for (const x of [-0.95, 0.95]) K.cyl([x, YC + R - 0.02, 0], [x, YC + R + 0.22, 0], 0.07, 0.07, 6, true);
      K.ribs('frame', 0.1, RIB.x, 1);
      K.sym(() => K.slab(-1.3, 1.3, YC + R - 0.02, YC + R + 0.03, 0.55, 1.15));
      K.ink(0x2a2a2a, KIND.metal);
      K.sym(() => {
        K.tube(
          [
            [-1.3, YC + R + 0.03, 1.13],
            [-1.3, YC + R + 0.6, 1.13],
            [1.3, YC + R + 0.6, 1.13],
            [1.3, YC + R + 0.03, 1.13],
          ],
          0.02,
          4
        );
        // the ladder leans on the barrel
        for (const x of [-0.25, 0.25])
          K.tube(
            [
              [x, 1.32, 1.5],
              [x, 3.2, 1.56],
              [x, YC + R, 1.13],
            ],
            0.018,
            4
          );
        for (let i = 0; i < 6; i++)
          K.tube(
            [
              [-0.25, 1.6 + i * 0.32, 1.5 + i * 0.011],
              [0.25, 1.6 + i * 0.32, 1.5 + i * 0.011],
            ],
            0.016,
            4
          );
        // lettering on the barrel's side
        K.ink('stencil').at([0, 0, R + 0.014], () => K.greek(-3.5, YC - 0.2, 1.3, 0.42, 3, 0));
        K.ink(0x2a2a2a, KIND.metal);
      });
      // the frame: a centre sill, running boards, the end sills and their rails, the outlet under the middle
      K.ink('frame');
      K.slab(-XD, XD, 0.95, 1.32, -0.26, 0.26);
      K.sym(() => K.slab(-XD, XD, 1.24, 1.32, 1.3, 1.5));
      for (const x of [-4.9, -2.4, 2.4, 4.9]) K.slab(x - 0.06, x + 0.06, 1.1, 1.3, -1.4, 1.4);
      K.ink(0x2f2f30).cyl([0, 0.62, 0], [0, YC - R + 0.05, 0], 0.16, 0.2, 8, true);
      K.slab(-0.3, 0.3, 0.55, 0.7, -0.45, 0.45);
      for (const s of [-1, 1]) {
        K.ink('frame').slab(s * XD - 0.12, s * XD + 0.14, 0.9, 1.32, -1.46, 1.46);
        K.ink(0x2a2a2a, KIND.metal);
        K.tube(
          [
            [s * (XD - 0.05), 1.32, -1.4],
            [s * (XD - 0.05), 2.2, -1.4],
            [s * (XD - 0.05), 2.2, 1.4],
            [s * (XD - 0.05), 1.32, 1.4],
          ],
          0.02,
          4
        );
        PARTS.couplerSA3(K, s, CP);
      }
      brakes(K, 1.6);
      PARTS.bogieFreight(K, -3.9, G);
      PARTS.bogieFreight(K, 3.9, G);
      return { couplers: [-CP, CP], bogies: [-3.9, 3.9] };
    },
  });

  /* ---------- the timber wagon: a bare frame between two bulkheads, tall stakes, logs piled high ---------- */
  STOCK.def('sov-timber', {
    theme: 'soviet',
    kind: 'freight',
    title: 'Timber wagon',
    gauge: G,
    cargo: ['logs', 'none'],
    liveries: {
      brown: { body: 0x6a4a38, frame: 0x262525, stencil: 0xdcd6c8 },
      grey: { body: 0x7b7f80, frame: 0x262525, stencil: 0xe4e4dc },
      green: { body: 0x3f5d48, frame: 0x262525, stencil: 0xdcd6c8 },
    },
    build(K, o) {
      const X = 6.9,
        CP = 7.36,
        hw = 1.45,
        D = 1.3,
        H = 2.75,
        pieces = [];
      // the frame: sills, a centre sill, bearers the logs lie on
      K.ink('frame');
      K.sym(() => K.slab(-X, X, 0.98, D - 0.06, hw - 0.14, hw));
      K.plate(
        [
          [-X, D - 0.06],
          [-X, 0.98],
          [-3.4, 0.66],
          [3.4, 0.66],
          [X, 0.98],
          [X, D - 0.06],
        ],
        -0.19,
        0.19
      );
      K.ink('body');
      for (const x of [-5.9, -4.2, -2.5, -0.85, 0.85, 2.5, 4.2, 5.9]) {
        K.slab(x - 0.09, x + 0.09, D - 0.12, D, -hw, hw);
        // a stake each side, braced to its bearer
        K.sym(() => {
          K.slab(x - 0.06, x + 0.06, D - 0.3, D + H, hw - 0.02, hw + 0.1);
          K.slab(x - 0.05, x + 0.05, D, D + 0.5, hw - 0.3, hw - 0.02, { t: [0, 0.14] });
        });
      }
      // the bulkheads: a frame of posts and rails with a sheet behind
      for (const s of [-1, 1]) {
        K.ribs('body*0.9', 0.4, RIB.y, 0.5).slab(s * X - 0.04, s * X + 0.04, D, D + H, -hw, hw);
        K.ink('body*0.8');
        for (const z of [-hw + 0.06, -0.5, 0.5, hw - 0.06])
          K.slab(s * X - 0.1, s * X + 0.1, D - 0.2, D + H + 0.05, z - 0.06, z + 0.06);
        K.slab(s * X - 0.1, s * X + 0.1, D + H - 0.06, D + H + 0.08, -hw, hw);
        K.ink('frame').slab(s * X - 0.12, s * X + 0.18, 0.9, D - 0.06, -1.42, 1.42);
        PARTS.couplerSA3(K, s, CP);
      }
      K.sym(s => K.ink('stencil').at([0, 0, hw + 0.004], () => K.greek(-s * 3.35 - 0.6, 1.02, 1.2, 0.2, 2, 0)));
      if (o.cargo === 'logs')
        for (const [e, thr] of [
          [-1, 0],
          [1, 0.5],
        ]) {
          const b = K.bone('cargo', [0, D, 0]);
          pieces.push({ b, thr });
          K.rig(b, () => {
            for (let row = 0; row < 7; row++) {
              const n = 6 - (row % 2);
              for (let k = 0; k < n; k++) {
                const r = 0.2 * (0.86 + 0.24 * K.rnd()),
                  a = e * 0.15 + (K.rnd() - 0.5) * 0.2,
                  c = e * 6.7 + (K.rnd() - 0.5) * 0.2;
                log(K, Math.min(a, c), Math.max(a, c), D + 0.2 + row * 0.36, (k - (n - 1) / 2) * 0.42, r, 6);
              }
            }
          });
        }
      brakes(K);
      PARTS.bogieFreight(K, -5.0, G);
      PARTS.bogieFreight(K, 5.0, G);
      return {
        couplers: [-CP, CP],
        bogies: [-5.0, 5.0],
        pose: pieces.length
          ? (bones, st) => {
              for (const p of pieces) bones[p.b].sx = bones[p.b].sy = bones[p.b].sz = st.load > p.thr ? 1 : 0;
            }
          : null,
      };
    },
  });

  /* ---------- the car carrier: two decks of new cars behind louvred sides ---------- */
  const CARS = [0xb8b9b4, 0x9c2f28, 0x2d4f7c, 0xd9d6cc, 0x3a6b52, 0xc7a23a, 0x54585c, 0x7a2d3a];
  /* a small saloon car standing on y = 0 about x, its nose toward +x */
  function car(K, x, col) {
    K.ink(col).slab(x - 2.0, x + 2.0, 0.28, 0.82, -0.8, 0.8, { t: [0.06, 0.04] });
    K.glass(GLASS.dark, 0.82).slab(x - 1.15, x + 0.85, 0.82, 1.3, -0.72, 0.72, { t: [0.34, 0.08] });
    K.ink(col).slab(x - 0.75, x + 0.45, 1.3, 1.34, -0.64, 0.64);
    K.ink(0x151617, KIND.dark);
    for (const wx of [-1.25, 1.3]) K.sym(() => K.cyl([x + wx, 0.3, 0.6], [x + wx, 0.3, 0.83], 0.3, 0.3, 8, true));
  }
  STOCK.def('sov-carrier', {
    theme: 'soviet',
    kind: 'freight',
    title: 'Car carrier',
    gauge: G,
    cargo: ['cars', 'none'],
    liveries: FREIGHT,
    build(K, o) {
      const X = 10.2,
        CP = 10.66,
        hw = 1.56,
        Y = { f: 1.2, d1: 1.36, d2: 2.98, cant: 4.62, top: 4.86 },
        pieces = [];
      // floor, upper deck, roof
      K.ink('frame').slab(-X, X, Y.f, Y.d1, -hw, hw);
      K.ink('body*0.7').slab(-X, X, Y.d2 - 0.1, Y.d2, -hw + 0.04, hw - 0.04);
      const roof = K.section({ hw, y0: Y.cant - 0.08, y1: Y.cant, y2: Y.top, n: 4, pow: 2 });
      K.loft(
        [
          { x: -X, ring: roof },
          { x: X, ring: roof },
        ],
        { crease: 30, caps: 'both', cell: (i, j) => (K.ribs('roof', 1.0, RIB.x, 0.6), true) }
      );
      K.sym(s => {
        // posts, and between them louvred panels with a strip left open at each deck: the cars show through
        K.ink('body*0.85');
        for (let k = 0; k <= 12; k++) {
          const x = -X + (k / 12) * 2 * X;
          K.slab(x - 0.06, x + 0.06, Y.d1, Y.cant - 0.06, hw - 0.07, hw + 0.03);
        }
        K.ribs('body', 0.11, RIB.y, 0.9);
        for (const [a, b] of [
          [Y.d1, 1.82],
          [2.52, 3.45],
          [4.12, Y.cant - 0.06],
        ])
          K.slab(-X, X, a, b, hw - 0.05, hw);
        K.ink('stencil').at([0, 0, hw + 0.004], () => K.greek(-s * 6.0 - 0.6, 2.68, 1.2, 0.6, 4, 0));
        K.ink('frame').slab(-s * 9.5 - 0.3, -s * 9.5 + 0.3, 0.6, 0.66, hw - 0.4, hw + 0.02);
      });
      // the ends: two leaves of a door each, ribbed; the end sills
      for (const s of [-1, 1]) {
        K.ribs('body*0.92', 0.5, RIB.y, 0.5).slab(s * X - 0.04, s * X + 0.04, Y.d1, Y.cant - 0.06, -hw, hw);
        K.end(s, X + 0.04, () => {
          K.ink('body*0.8').rect(-0.03, Y.d1, 0.03, Y.cant - 0.1, 0.012);
          K.ink(0xb9bdbd, KIND.metal);
          for (const x of [-0.7, 0.7])
            K.tube(
              [
                [x, Y.d1 + 0.1, 0.04],
                [x, Y.cant - 0.2, 0.04],
              ],
              0.02,
              4
            );
        });
        K.ink('frame').slab(s * X - 0.1, s * X + 0.2, 0.9, Y.f, -1.45, 1.45);
        PARTS.couplerSA3(K, s, CP);
      }
      K.ink('frame').slab(-X, X, 0.92, Y.f, -0.2, 0.2);
      if (o.cargo === 'cars') {
        const first = Math.floor(K.rnd() * 40);
        let n = 0;
        for (const deck of [Y.d1, Y.d2])
          for (const half of [-1, 1]) {
            const b = K.bone('cargo', [0, deck, 0]);
            pieces.push({ b, thr: pieces.length / 4 });
            K.rig(b, () =>
              K.at([0, deck, 0], () => {
                for (const cx of [2.5, 7.4]) car(K, half * cx, CARS[(first + n++ * 3) % CARS.length]);
              })
            );
          }
      }
      brakes(K);
      PARTS.bogieFreight(K, -7.6, G);
      PARTS.bogieFreight(K, 7.6, G);
      return {
        couplers: [-CP, CP],
        bogies: [-7.6, 7.6],
        pose: pieces.length
          ? (bones, st) => {
              for (const p of pieces) bones[p.b].sx = bones[p.b].sy = bones[p.b].sz = st.load > p.thr ? 1 : 0;
            }
          : null,
      };
    },
  });
})();
