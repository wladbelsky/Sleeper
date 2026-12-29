'use strict';
/* Landmarks: the first — ten from the trial of the ways to draw them (two are spares: their cities took another)
   and seven that try what js/landmarks.js gives: a lattice, a hanging bridge, a hill, a tall glazed tower. */
(() => {
  const B = BUILD,
    P = BUILD.P,
    TAU = Math.PI * 2,
    { wins, box, ring } = LMK;

  /* St Isaac's Cathedral, Saint Petersburg: 101.5 m */
  LMK.def('isaac', {
    city: 'Saint Petersburg|RU',
    title: "St Isaac's Cathedral",
    h: 101.5,
    w: 104,
    budget: 8000,
    build: K => {
      const ST = 0xb9b4a8,
        COL = 0x8a5a4c,
        GOLD = 0xe0a93a,
        RF = 0x5e6a66;
      const b = box(0, 0, 74, 60);
      B.walls(K, b, 0, 30, ST);
      B.band(K, b, 30, 2.4, 0xcac5b8, 1.2);
      B.walls(K, box(0, 0, 68, 54), 32, 41, ST);
      B.band(K, box(0, 0, 68, 54), 41, 1.4, 0xcac5b8, 0.8);
      K.ink(RF).slab(-34, 34, 42, 43.5, -27, 27, { t: [6, 6] });
      wins(K, b, 'flr', 6, 26, 1, 6, 4, 13, { arch: 'round', frame: 0xd8d2c4, fw: 0.7, side: 4 });
      // the porticoes: the front one of eight columns, the ends' of eight too
      for (const [ry, off, w] of [
        [0, 30, 42],
        [Math.PI / 2, 37, 40],
        [-Math.PI / 2, 37, 40],
      ])
        K.at([0, 0, 0, ry], () => {
          K.ink(0x9c968a).slab(-w / 2 - 2, w / 2 + 2, 0, 3, off, off + 15, { skip: '-y' });
          B.columns(
            K,
            Array.from({ length: 8 }, (_, i) => -w / 2 + 2 + ((w - 4) * i) / 7),
            off + 12,
            3,
            21,
            1.25,
            COL,
            { cap: 0x9a7a4a, n: 8 }
          );
          K.ink(0xcac5b8).slab(-w / 2, w / 2, 21, 25, off, off + 14);
          K.ink(ST).prism(
            [
              [25, off - 6],
              [25, off + 14],
              [25.01, off + 14],
            ],
            -1,
            1
          );
          K.ink(0xc4beb0);
          K.poly(
            [
              [-w / 2 - 1, 25],
              [w / 2 + 1, 25],
              [0, 34],
            ],
            off + 14
          );
          K.ink(RF).quadO(
            [-w / 2 - 1, 25, off - 4],
            [-w / 2 - 1, 25, off + 14.4],
            [0, 34.4, off + 14.4],
            [0, 34.4, off - 4],
            [-1, 1, 0]
          );
          K.quadO(
            [w / 2 + 1, 25, off - 4],
            [w / 2 + 1, 25, off + 14.4],
            [0, 34.4, off + 14.4],
            [0, 34.4, off - 4],
            [1, 1, 0]
          );
        });
      // the four bell towers
      for (const x of [-27, 27])
        for (const z of [-19, 19]) {
          const t = box(x, z, 9, 9);
          B.walls(K, t, 43, 53, ST);
          wins(K, t, 'flr', 45, 52, 1, 1, 3, 6.5, { arch: 'round' });
          B.band(K, t, 53, 1, 0xcac5b8, 0.6);
          B.turned(K, x, z, 54, P.dome(4.6, 5.4, 4), 12, [GOLD, 0, 0, 0]);
          K.ink(GOLD, KIND.metal).cyl([x, 59, z], [x, 63.5, z], 0.35, 0.1, 5);
        }
      // the drum, its colonnade of 24, the dome and the lantern
      B.turned(
        K,
        0,
        0,
        43,
        [
          [17, 0],
          [17, 5],
        ],
        24,
        ST
      );
      B.turned(
        K,
        0,
        0,
        48,
        [
          [12.8, 0],
          [12.8, 14],
        ],
        24,
        ST
      );
      ring(24, 15.6, (x, z) => K.ink(COL).cyl([x, 48, z], [x, 59, z], 0.75, 0.65, 6, false));
      B.turned(
        K,
        0,
        0,
        59,
        [
          [13, 0],
          [17, 0.2],
          [17, 2.4],
          [13, 2.6],
        ],
        24,
        0xcac5b8
      );
      ring(12, 12.95, (x, z, a) =>
        K.at([x, 62, z, -a + Math.PI / 2], () => B.win(K, 0, 0.5, 2.6, 6, { arch: 'round', off: 0.05 }))
      );
      B.turned(
        K,
        0,
        0,
        61.6,
        [
          [12.9, 0],
          [12.9, 7.5],
          [13.6, 7.6],
          [13.4, 9],
        ],
        24,
        ST
      );
      K.ink(GOLD, KIND.metal);
      B.turned(K, 0, 0, 70.4, P.dome(13.1, 15, 6), 24, null);
      B.turned(
        K,
        0,
        0,
        84.8,
        [
          [3.4, 0],
          [3, 0.4],
          [3, 7],
          [3.4, 7.2],
        ],
        10,
        ST
      );
      K.ink(GOLD, KIND.metal);
      B.turned(K, 0, 0, 92, P.dome(3.2, 3.6, 3), 10, null);
      K.cyl([0, 95, 0], [0, 101.5, 0], 0.4, 0.12, 5);
    },
  });

  /* Tower Bridge, London: 244 m, the towers 65 m, 61 m between them */
  LMK.def('towerbridge', {
    city: [],
    title: 'Tower Bridge',
    h: 65,
    w: 242,
    budget: 8000,
    build: K => {
      const ST = 0xb3aa94,
        BL = 0x5f93ad,
        RF = 0x4e565c;
      for (const s of [-1, 1]) {
        const x = s * 40,
          t = box(x, 0, 17, 18);
        K.ink(0x8f8876).slab(x - 11, x + 11, 0, 8, -26, 26, { t: [1, 4] });
        B.walls(K, t, 8, 48, ST);
        wins(K, t, 'flr', 19, 47, 3, 3, 2.3, 5.6, { arch: 'pointed', frame: 0xd2cab6, fw: 0.5 });
        for (const y of [17, 26.5, 36, 47]) B.band(K, t, y, 0.9, 0xcfc7b4, 0.4);
        for (const X of [x - 8.5, x + 8.5])
          for (const z of [-9, 9]) {
            K.ink(ST).cyl([X, 8, z], [X, 52, z], 2.2, 2.1, 8, false);
            B.turned(K, X, z, 52, P.cone(2.6, 9), 8, RF, { facet: true });
          }
        B.roof(
          K,
          t,
          48,
          [
            [0, 0],
            [0.55, 9],
            [0.8, 14],
          ],
          RF,
          { ov: -1 }
        );
        K.ink(0xd0a94a, KIND.metal).cyl([x, 60, 0], [x, 65, 0], 0.5, 0.1, 5);
        B.face(K, t, 'f', () => B.win(K, 0, 8.4, 0.1, 0.1, {}));
        // the abutment's own small tower and the chains to it
        const a = box(s * 116, 0, 9, 16);
        B.walls(K, a, 0, 25, ST);
        B.band(K, a, 24, 1, 0xcfc7b4, 0.4);
        B.roof(K, a, 25, P.gable(6), RF, { ov: 0.2 });
        wins(K, a, 'f', 12, 22, 1, 1, 3, 7, { arch: 'pointed' });
        for (const z of [-7.5, 7.5]) {
          const ch = (u, up) => {
            const X = 49 + 63 * u,
              sag = 4 * u * (1 - u);
            return [s * X, 42 - 19 * u - sag * (up ? 9 : 15), z];
          };
          K.ink(BL);
          for (let i = 0; i < 10; i++) {
            K.cyl(ch(i / 10, 1), ch((i + 1) / 10, 1), 0.55, 0.55, 4, false);
            K.cyl(ch(i / 10, 0), ch((i + 1) / 10, 0), 0.55, 0.55, 4, false);
            K.cyl(ch(i / 10, i % 2), ch((i + 1) / 10, (i + 1) % 2), 0.28, 0.28, 3, false);
            if (i) {
              const q = ch(i / 10, 0);
              K.cyl(q, [q[0], 9, z], 0.18, 0.18, 3, false);
            }
          }
        }
        K.ink(0x6e8794).slab(Math.min(s * 48, s * 121), Math.max(s * 48, s * 121), 7.6, 9.4, -8, 8);
      }
      K.ink(BL).slab(-31, 31, 7.6, 9.2, -8, 8);
      for (const z of [-6, 6]) {
        K.ink(BL).slab(-32, 32, 40.5, 41.6, z - 2, z + 2);
        K.slab(-32, 32, 45.6, 46.6, z - 2, z + 2);
        for (let i = 0; i < 16; i++) {
          const x = -32 + i * 4;
          K.cyl([x, 41.6, z + 1.8], [x + 4, 45.6, z + 1.8], 0.22, 0.22, 3, false);
          K.cyl([x, 45.6, z + 1.8], [x + 4, 41.6, z + 1.8], 0.22, 0.22, 3, false);
        }
        K.glass(GLASS.room, 41.6).rect(-32, 41.6, 32, 45.6, z + 0.5);
      }
    },
  });

  /* the Colosseum, Rome: 189 × 156 m, 48 m; the outer wall stands on one side only */
  LMK.def('colosseum', {
    city: 'Rome|IT',
    title: 'the Colosseum',
    h: 48,
    w: 178,
    budget: 8000,
    build: K => {
      const T = 0xc6a987,
        T2 = 0xa98a68,
        D = 0x4a3c30,
        N = 80;
      const pt = (i, k, y) => {
        const a = (i / N) * TAU;
        return [94.5 * k * Math.cos(a), y, 78 * k * Math.sin(a)];
      };
      /* a ring of arches: from bay i0 to i1, storeys up to `n` */
      const wall = (i0, i1, k, n, top) => {
        for (let i = i0; i < i1; i++) {
          const a = pt(i, k, 0),
            b = pt(i + 1, k, 0),
            L = Math.hypot(b[0] - a[0], b[2] - a[2]),
            ry = Math.atan2(-(a[2] - b[2]), a[0] - b[0]);
          const h = top ? 48 : n * 11.4;
          K.at([(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2, ry], () => {
            K.ink(i % 7 ? T : T2).slab(-L / 2 - 0.1, L / 2 + 0.1, 0, h, -4, 0, { skip: '-y' });
            for (let s = 0; s < n; s++) {
              K.ink(D, KIND.dark).poly(
                BUILD.outline
                  ? BUILD.outline(0, s * 11.4 + 1, L * 0.62, 8, 'round')
                  : [
                      [-L * 0.31, s * 11.4 + 1],
                      [L * 0.31, s * 11.4 + 1],
                      [L * 0.31, s * 11.4 + 6],
                      [L * 0.2, s * 11.4 + 8],
                      [-L * 0.2, s * 11.4 + 8],
                      [-L * 0.31, s * 11.4 + 6],
                    ],
                0.12
              );
              K.ink(0xd8bd9b).slab(-L / 2, L / 2, s * 11.4 + 10.3, s * 11.4 + 11.2, 0, 0.7);
            }
            if (top) {
              K.ink(0xd8bd9b).slab(-L / 2, L / 2, 46.8, 48, 0, 0.9);
              if (i % 2) K.ink(D, KIND.dark).rect(-0.9, 39, 0.9, 41.5, 0.12);
            }
          });
        }
      };
      wall(18, 49, 1, 3, true); // the outer wall: the side to the left and behind … round to the front left
      // its broken ends go down in steps
      for (const [i, d] of [
        [17, -1],
        [49, 1],
      ])
        for (let j = 0; j < 3; j++) wall(i + d * j, i + d * j + 1, 0.985, 3 - j, false);
      wall(0, 80, 0.86, 2, false);
      // the inside: the seats' slope
      for (let r = 0; r < 4; r++)
        for (let i = 0; i < N; i += 2) {
          const k0 = 0.8 - r * 0.1,
            k1 = k0 - 0.1,
            y0 = 24 - r * 5.5,
            y1 = y0 - 5.5;
          K.ink(r % 2 ? 0xa58c70 : 0x937a60).quadO(
            pt(i, k0, y0),
            pt(i + 2, k0, y0),
            pt(i + 2, k1, y1),
            pt(i, k1, y1),
            [0, 1, 0]
          );
        }
    },
  });

  /* the Empire State Building, New York: 381 m, 443 with its mast */
  LMK.def('empire', {
    city: 'New York City|US',
    title: 'the Empire State Building',
    h: 443,
    w: 130,
    budget: 8000,
    build: K => {
      const LS = 0xb8b0a2,
        DK = 0x7d7a76;
      const tier = (w, d, y0, y1, n, m) => {
        const b = box(0, 0, w, d);
        B.walls(K, b, y0, y1, LS);
        B.band(K, b, y1 - 1.2, 1.2, 0xc9c2b4, 0.3);
        for (const s of 'flr')
          B.face(K, b, s, W =>
            B.row(-W / 2 + 1.5, W / 2 - 1.5, s === 'f' ? n : m, x => {
              K.ink(DK).rect(x - 1.15, y0 + 3, x + 1.15, y1 - 3, 0.1);
              const H = 11.4,
                c = Math.max(1, Math.floor((y1 - y0 - 6) / H));
              for (let j = 0; j < c; j++)
                K.glass(GLASS.room, 0).rect(x - 0.95, y0 + 3.6 + j * H, x + 0.95, y0 + 3.6 + j * H + H * 0.72, 0.2);
            })
          );
      };
      tier(129, 57, 0, 24, 26, 11);
      tier(104, 50, 24, 78, 21, 10);
      tier(82, 46, 78, 96, 17, 9);
      tier(66, 42, 96, 280, 14, 9);
      tier(58, 38, 280, 305, 12, 8);
      tier(48, 32, 305, 320, 10, 7);
      // the shaft's middle stands out
      const c = box(0, 0, 40, 45);
      B.walls(K, c, 96, 312, LS);
      B.face(K, c, 'f', W =>
        B.row(-W / 2, W / 2, 8, x => {
          for (let j = 0; j < 18; j++)
            K.glass(GLASS.room, 0).rect(x - 1, 100 + j * 11.4, x + 1, 108.4 + j * 11.4, 0.15);
        })
      );
      for (const [w, y0, y1] of [
        [30, 320, 328],
        [20, 328, 334],
        [13, 334, 366],
      ]) {
        const b = box(0, 0, w, w * 0.8);
        B.walls(K, b, y0, y1, 0xc4bfb4);
      }
      B.face(K, box(0, 0, 13, 10.4), 'f', () => K.glass(GLASS.bright, 0).rect(-3, 337, 3, 363, 0.1));
      for (const s of [-1, 1])
        K.ink(0xa8a8a4, KIND.metal).slab(s * 8 - 1.2, s * 8 + 1.2, 334, 358, -4, 4, { t: [0.8, 2] });
      K.ink(0xb0b0ac, KIND.metal);
      B.turned(
        K,
        0,
        0,
        366,
        [
          [6.4, 0],
          [6.4, 6],
          [4.6, 9],
          [2, 15],
        ],
        12,
        null
      );
      K.ink(0x8d9094, KIND.metal).cyl([0, 381, 0], [0, 420, 0], 1.6, 0.9, 6);
      K.cyl([0, 420, 0], [0, 443, 0], 0.7, 0.25, 5);
    },
  });

  /* the Palacio de Bellas Artes, Mexico City: 100 m wide, the dome 52 m */
  LMK.def('bellasartes', {
    city: 'Mexico City|MX',
    title: 'the Palacio de Bellas Artes',
    h: 55,
    w: 104,
    budget: 8000,
    build: K => {
      const W = 0xe4ddd0,
        OR = 0xd9822b,
        YE = 0xe8b84a,
        SH = 0xcfc7b8;
      const b = box(0, 0, 100, 60);
      B.walls(K, b, 0, 18, W);
      B.band(K, b, 18, 1.6, SH, 0.9);
      B.walls(K, box(0, 0, 97, 57), 19.6, 23, W);
      K.ink(0x9a9588).slab(-48, 48, 23, 23.6, -28, 28);
      B.face(K, b, 'f', () => {
        for (const x of [-44, -37, -30, 30, 37, 44]) {
          B.win(K, x, 2, 3, 6, { arch: 'round', frame: SH, fw: 0.4, off: 0.1 });
          B.win(K, x, 11, 3, 5.4, { frame: SH, fw: 0.4, off: 0.1 });
        }
      });
      wins(K, b, 'lr', 2, 18, 2, 6, 3, 5.6, { frame: SH, fw: 0.4 });
      for (const s of [-1, 1]) {
        const p = box(s * 45, 27, 12, 12);
        B.walls(K, p, 0, 25, W);
        B.band(K, p, 25, 1.2, SH, 0.6);
        B.columns(K, [s * 45 - 4, s * 45 + 4], 34, 9, 18, 0.7, W, { n: 6 });
      }
      // the middle: a portico of columns and a great arch over the doors
      const m = box(0, 14, 44, 44);
      B.walls(K, m, 0, 26, W);
      B.band(K, m, 26, 1.4, SH, 0.8);
      B.face(K, m, 'f', () => {
        B.win(K, 0, 2, 20, 23, { arch: 'round', frame: SH, fw: 1.2, off: 0.15 });
        for (const x of [-16.5, 16.5]) {
          B.win(K, x, 2, 4, 9, { arch: 'round', off: 0.1 });
          B.win(K, x, 14, 4, 8, { off: 0.1 });
        }
      });
      B.columns(K, [-11.5, -5.5, 5.5, 11.5], 38.5, 1, 14, 0.9, W, { n: 8 });
      K.ink(SH).slab(-14, 14, 14, 15.6, 36, 40);
      B.steps(K, -18, 18, 36, 0, 1, SH);
      K.ink(W).poly(
        Array.from({ length: 13 }, (_, i) => [
          15 * Math.cos((i / 12) * Math.PI),
          27.4 + 6 * Math.sin((i / 12) * Math.PI),
        ]),
        36
      );
      // the domes: a great one over three half domes
      B.turned(
        K,
        0,
        2,
        26,
        [
          [17, 0],
          [17, 6],
          [17.8, 6.2],
          [17.6, 7.4],
        ],
        24,
        W
      );
      for (const [x, z] of [
        [-17, 2],
        [17, 2],
        [0, 20],
      ]) {
        B.turned(
          K,
          x,
          z,
          24,
          [
            [9.5, 0],
            [9.5, 4],
          ],
          16,
          W
        );
        B.turned(K, x, z, 28, P.dome(9.4, 8, 5), 16, OR);
      }
      B.turned(K, 0, 2, 33.4, P.dome(16.8, 13, 4).slice(0, 3), 24, OR);
      const d = P.dome(16.8, 13, 4);
      B.turned(K, 0, 2, 33.4, d.slice(2), 24, YE);
      B.turned(
        K,
        0,
        2,
        45.6,
        [
          [3.4, 0],
          [3, 3],
          [3.4, 3.2],
        ],
        10,
        W
      );
      B.turned(K, 0, 2, 48.8, P.dome(3.2, 2.4, 3), 10, OR);
      K.ink(0x6a5a3c, KIND.metal).cyl([0, 51, 2], [0, 55, 2], 0.6, 0.2, 5);
    },
  });

  /* the Oriental Pearl Tower, Shanghai: 468 m */
  LMK.def('pearl', {
    city: 'Shanghai|CN',
    title: 'the Oriental Pearl Tower',
    h: 468,
    w: 94,
    budget: 8000,
    build: K => {
      const CO = 0xb5b3b0,
        RD = 0xb0485c,
        RS = 0x8e3a52;
      ring(
        3,
        14,
        (x, z) => {
          K.ink(CO).cyl([x, 0, z], [x, 285, z], 4.5, 4.5, 10, false);
        },
        Math.PI / 6
      );
      ring(3, 50, (x, z) => K.ink(CO).cyl([x, 1.5, z], [x * 0.22, 92, z * 0.22], 3.6, 3.4, 8, false), Math.PI / 6);
      B.turned(
        K,
        0,
        0,
        0,
        [
          [42, 0],
          [42, 8],
          [30, 13],
          [12, 15],
        ],
        24,
        0x9fa6aa
      );
      const ball = (y, r, n = 20) => {
        const g = Array.from({ length: 13 }, (_, i) => {
          const a = -Math.PI / 2 + (i / 12) * Math.PI;
          return [Math.max(0.01, r * Math.cos(a)), r * Math.sin(a)];
        });
        const rings = g.map(([q, dy]) => ({
          pts: Array.from({ length: n }, (_, j) => [q * Math.cos((j / n) * TAU), y + dy, q * Math.sin((j / n) * TAU)]),
        }));
        K.loft(rings, {
          crease: 40,
          cell: (i, j) => {
            if (i === 5 || i === 6) K.glass(GLASS.room, 0, 0x3a2a3a);
            else K.ink((i + j) % 2 ? RD : RS);
          },
        });
      };
      ball(93, 25, 24);
      ball(272, 22.5, 24);
      ball(343, 8, 16);
      ring(3, 14, (x, z) => {
        for (const y of [128, 152, 176, 200, 224]) K.at([x * 0, y, 0], () => {});
      });
      for (const y of [130, 154, 178, 202, 226]) {
        K.ink(RD).cyl([0, y - 5, 0], [0, y + 5, 0], 6.5, 6.5, 12);
        K.ink(CO).cyl([0, y - 1, 0], [0, y + 1, 0], 19, 19, 12);
      }
      K.ink(CO).cyl([0, 290, 0], [0, 338, 0], 5.2, 4.2, 12, false);
      K.cyl([0, 350, 0], [0, 392, 0], 3.2, 2.2, 10, false);
      K.ink(0xa8b0b6, KIND.metal).cyl([0, 392, 0], [0, 430, 0], 1.7, 1.1, 8, false);
      K.cyl([0, 430, 0], [0, 468, 0], 0.8, 0.25, 6);
    },
  });

  /* Osaka Castle's keep: 55 m with its stone base */
  LMK.def('osaka', {
    city: 'Osaka|JP',
    title: 'Osaka Castle',
    h: 57.4,
    w: 42,
    budget: 8000,
    build: K => {
      const WH = 0xeceade,
        GR = 0x5f9484,
        GD = 0xd6aa3c,
        ST = 0x8c857a,
        BK = 0x2c2a2a;
      K.ink(ST, KIND.paint, 1.6, RIB.y, 0.8).slab(-21, 21, 0, 14, -19, 19, { t: [4, 4] });
      let y = 14;
      const T = [
        [33, 29, 6.4],
        [30, 26, 5.4],
        [26, 22, 5],
        [20, 17, 4.6],
        [14, 12, 5],
      ];
      T.forEach(([w, d, h], i) => {
        const b = box(0, 0, w, d),
          top = i === 4;
        B.walls(K, b, y, y + h, top ? BK : WH);
        if (!top) wins(K, b, 'flr', y + h * 0.3, y + h, 1, [9, 8, 7, 5][i], 1.3, h * 0.42, {});
        else {
          B.band(K, b, y + 0.6, 0.5, GD, 0.9);
          wins(K, b, 'flr', y + 1.6, y + h, 1, 4, 2, 2.4, { frame: GD, fw: 0.15 });
        }
        y += h;
        if (!top) {
          const n = T[i + 1],
            k = [
              [0, 0.25],
              [0.25, 0],
              [0.6, 0.9],
              [1, 2.6],
            ],
            ov = 2.2,
            X = w / 2 + ov,
            Z = d / 2 + ov,
            x1 = n[0] / 2,
            z1 = n[1] / 2;
          K.ink(GR, KIND.paint, 0.8, RIB.x, 0.5).loft(
            k.map(([t, dy]) => {
              const a = X + (x1 - X) * t,
                c = Z + (z1 - Z) * t;
              return {
                pts: [
                  [-a, y + dy, -c],
                  [a, y + dy, -c],
                  [a, y + dy, c],
                  [-a, y + dy, c],
                ],
              };
            }),
            { crease: 25, caps: 'back' }
          );
          // gables standing on the roofs: front (tiers 0 and 2), ends (1)
          for (const [ry, off, on] of [
            [0, Z, i !== 1],
            [Math.PI / 2, X, i === 1 || i === 0],
            [-Math.PI / 2, X, i === 1 || i === 0],
          ])
            if (on)
              K.at([0, y, 0, ry], () => {
                const gw = (i === 0 ? 0.36 : 0.3) * w,
                  gh = gw * 0.85,
                  zf = off - 0.8,
                  zb = off - 7;
                K.ink(WH).poly(
                  [
                    [-gw, 0.3],
                    [gw, 0.3],
                    [0, gh],
                  ],
                  zf
                );
                K.ink(GD).poly(
                  [
                    [-gw * 0.16, gh * 0.55],
                    [gw * 0.16, gh * 0.55],
                    [0, gh * 0.82],
                  ],
                  zf + 0.08
                );
                K.ink(GR).quadO(
                  [-gw - 0.8, 0, zf + 0.6],
                  [0, gh + 0.5, zf + 0.6],
                  [0, gh + 0.5, zb],
                  [-gw - 0.8, 0, zb],
                  [-1, 1, 0]
                );
                K.quadO(
                  [gw + 0.8, 0, zf + 0.6],
                  [0, gh + 0.5, zf + 0.6],
                  [0, gh + 0.5, zb],
                  [gw + 0.8, 0, zb],
                  [1, 1, 0]
                );
              });
          y += 2.2;
        }
      });
      const t = B.roof(K, box(0, 0, 14, 12), y, P.sweep(6.4, 0.5), GR, { ov: 2, ridge: 'x' });
      K.ink(WH).poly(
        [
          [-3.4, y + 1.6],
          [3.4, y + 1.6],
          [0, y + 4.8],
        ],
        6.2
      );
      for (const s of [-1, 1])
        K.ink(GD, KIND.metal).slab(s * 1.6 - 0.35, s * 1.6 + 0.35, t - 0.2, t + 1.8, -0.4, 0.4, { t: [0.2, 0.2] });
    },
  });

  /* the Charminar, Hyderabad: 20 m square, minarets 48.7 m */
  LMK.def('charminar', {
    city: 'Hyderabad|IN',
    title: 'the Charminar',
    h: 50.5,
    w: 27,
    budget: 8000,
    build: K => {
      const C = 0xcdbb98,
        C2 = 0xb7a37f,
        L = 0xddcdae,
        h = 10;
      const b = box(0, 0, 20, 20);
      // four arches 11 m wide in walls 2.5 m thick
      for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2])
        K.at([0, 0, 0, ry], () => {
          B.arcade(K, -h, h, h, 0, 18, 1, C, { pw: 4.4, ya: 15, th: 2.5, arch: 'pointed' });
          K.ink(L).slab(-h, h, 18, 19, h - 1, h + 0.7);
          B.arcade(K, -h, h, h, 19, 23.5, 9, C, { pw: 0.7, ya: 22.8, th: 0.8, arch: 'pointed' });
          K.ink(L).slab(-h, h, 23.5, 24.4, h - 1, h + 0.6);
          B.row(-9, 9, 12, x => B.win(K, x, 25, 0.9, 1.6, { arch: 'pointed', off: 0.1, mode: GLASS.dark }));
        });
      K.ink(C2).slab(-9, 9, 18.2, 18.8, -9, 9);
      K.ink(C2).slab(-9.2, 9.2, 23, 27.6, -9.2, 9.2, { skip: '-y' });
      K.ink(C).slab(-h, h, 24.4, 27.4, -h, h, { skip: '-y' });
      B.merlons(K, b, 27.4, L, { w: 0.7, h: 1.2, point: true });
      for (const x of [-h, h])
        for (const z of [-h, h]) {
          B.turned(
            K,
            x,
            z,
            0,
            [
              [3, 0],
              [2.7, 18],
              [2.6, 28],
              [2.2, 44],
            ],
            10,
            C,
            { facet: true }
          );
          for (const [y, r] of [
            [13, 3.5],
            [19, 3.5],
            [27.5, 3.6],
            [34, 3.3],
            [40, 3.1],
          ]) {
            B.turned(
              K,
              x,
              z,
              y,
              [
                [2.5, 0],
                [r, 0.8],
                [r, 1.6],
                [2.5, 1.7],
              ],
              10,
              L,
              { facet: true }
            );
            ring(
              5,
              2.7,
              (a, c, t) => {
                if (y > 27)
                  K.at([x + a * 0.93, y + 2, z + c * 0.93, -t + Math.PI / 2], () =>
                    B.win(K, 0, 0, 1, 2.6, { arch: 'pointed', off: 0.1, mode: GLASS.dark })
                  );
              },
              Math.PI / 10
            );
          }
          B.turned(K, x, z, 44, P.onion(2.7, 4.4), 12, L);
          K.ink(0xc8a040, KIND.metal).cyl([x, 48, z], [x, 50.5, z], 0.14, 0.04, 4, false);
        }
    },
  });

  /* the Mosque of Muhammad Ali, Cairo: the dome 52 m, the minarets 84 m */
  LMK.def('muhammadali', {
    city: [],
    title: 'the Mosque of Muhammad Ali',
    h: 84,
    w: 98,
    budget: 8000,
    build: K => {
      const C = 0xcfc0a2,
        L = 0xdccfb4,
        D = 0xb9bcba;
      const b = box(0, 0, 46, 46);
      B.walls(K, b, 0, 21, C);
      B.band(K, b, 10.5, 0.7, L, 0.4);
      B.band(K, b, 21, 1, L, 0.6);
      wins(K, b, 'flr', 2, 20.5, 2, 9, 2, 5, { arch: 'round', frame: L, fw: 0.35 });
      const c = box(-48, 0, 50, 46);
      B.walls(K, c, 0, 11, C);
      B.band(K, c, 11, 0.8, L, 0.5);
      wins(K, c, 'fl', 2.5, 10, 1, 10, 2, 5.4, { arch: 'round', frame: L, fw: 0.35 });
      B.row(-72, -24, 9, x => B.turned(K, x, 19, 11.8, P.dome(2.3, 1.9, 3), 10, D));
      // the square under the great dome, four half domes, four small ones at the corners
      const q = box(0, 0, 30, 30);
      B.walls(K, q, 22, 32, C);
      B.band(K, q, 32, 0.8, L, 0.5);
      for (const ry of [0, Math.PI / 2, -Math.PI / 2])
        K.at([0, 0, 0, ry], () => {
          ring(
            5,
            9.4,
            (x, z, a) => {
              if (z > 0)
                K.at([x, 22.4, 13 + z, -a + Math.PI / 2], () => B.win(K, 0, 0, 1.6, 3, { arch: 'round', off: 0.3 }));
            },
            0.3
          );
        });
      for (const [x, z] of [
        [0, 13],
        [0, -13],
        [13, 0],
        [-13, 0],
      ]) {
        B.turned(
          K,
          x,
          z,
          22,
          [
            [9.6, 0],
            [9.6, 4],
          ],
          20,
          C
        );
        B.turned(K, x, z, 26, P.dome(9.6, 8.4, 5), 20, D);
      }
      for (const x of [-18, 18])
        for (const z of [-18, 18]) {
          B.turned(
            K,
            x,
            z,
            22,
            [
              [4.4, 0],
              [4.4, 3],
            ],
            12,
            C
          );
          B.turned(K, x, z, 25, P.dome(4.4, 4, 4), 12, D);
          B.turned(
            K,
            x * 0.86,
            z * 0.86,
            22,
            [
              [2.1, 0],
              [2.1, 13],
              [2.5, 13.2],
            ],
            8,
            C,
            { facet: true }
          );
          B.turned(K, x * 0.86, z * 0.86, 35.2, P.dome(2.3, 2.6, 3), 8, D);
        }
      B.turned(
        K,
        0,
        0,
        32.8,
        [
          [11.4, 0],
          [11.4, 5],
          [11.9, 5.2],
        ],
        24,
        C
      );
      ring(16, 11.4, (x, z, a) =>
        K.at([x, 33.4, z, -a + Math.PI / 2], () => B.win(K, 0, 0, 1.5, 3.6, { arch: 'round', off: 0.12 }))
      );
      B.turned(K, 0, 0, 38, P.dome(11.6, 12, 6), 24, D);
      K.ink(0xc8a040, KIND.metal).cyl([0, 49.6, 0], [0, 53.5, 0], 0.3, 0.08, 4);
      for (const z of [-20, 20]) {
        const x = -24.5;
        B.walls(K, box(x, z, 5.4, 5.4), 0, 24, C);
        B.turned(
          K,
          x,
          z,
          24,
          [
            [2.2, 0],
            [1.9, 24],
          ],
          12,
          L
        );
        B.turned(
          K,
          x,
          z,
          47,
          [
            [1.9, 0],
            [3, 1],
            [3, 2.2],
            [1.8, 2.3],
          ],
          12,
          L
        );
        B.turned(
          K,
          x,
          z,
          49,
          [
            [1.75, 0],
            [1.6, 17],
          ],
          12,
          L
        );
        B.turned(
          K,
          x,
          z,
          65.5,
          [
            [1.6, 0],
            [2.5, 0.8],
            [2.5, 1.8],
            [1.4, 1.9],
          ],
          12,
          L
        );
        K.ink(L).cyl([x, 67, z], [x, 71, z], 1.3, 1.3, 10, false);
        B.turned(K, x, z, 71, P.cone(1.8, 11), 12, D);
        K.ink(0xc8a040, KIND.metal).cyl([x, 82, z], [x, 84, z], 0.12, 0.04, 4, false);
      }
    },
  });

  /* the Kenyatta International Convention Centre, Nairobi: 105 m, the hall's cone beside it */
  LMK.def('kicc', {
    city: 'Nairobi|KE',
    title: 'the Kenyatta International Convention Centre',
    h: 112,
    w: 87,
    budget: 8000,
    build: K => {
      const T = 0xb08a6a,
        T2 = 0x8c6a50,
        D = 0x3a322c,
        R = 17;
      B.turned(
        K,
        0,
        0,
        0,
        [
          [R - 1.4, 0],
          [R - 1.4, 86],
        ],
        24,
        D
      );
      for (let i = 0; i < 27; i++) {
        const y = 3 + i * 3.1;
        K.ink(i % 2 ? T : T2);
        B.turned(
          K,
          0,
          0,
          y,
          [
            [R - 1.4, 0],
            [R, 0.2],
            [R, 1.3],
            [R - 1.4, 1.5],
          ],
          24,
          null,
          { caps: 'none', crease: 20 }
        );
        if (i % 2)
          ring(
            24,
            R - 1.3,
            (x, z, a) => {
              if (z > -4)
                K.at([x, y + 1.5, z, -a + Math.PI / 2], () => K.glass(GLASS.room, 0).rect(-1.7, 0.1, 1.7, 1.5, 0.1));
            },
            Math.PI / 24
          );
      }
      ring(12, R, (x, z) => K.ink(T).cyl([x, 0, z], [x, 87, z], 0.6, 0.6, 5, false));
      // the crown, wider than the shaft
      B.turned(
        K,
        0,
        0,
        86,
        [
          [R, 0],
          [R + 5.5, 6],
          [R + 5.5, 10],
          [R + 3.6, 10.2],
        ],
        24,
        T2,
        { crease: 20 }
      );
      ring(24, R + 4.2, (x, z, a) => K.at([x, 88.6, z, -a + Math.PI / 2], () => {}));
      B.turned(
        K,
        0,
        0,
        96,
        [
          [14, 0],
          [14, 4],
          [10, 4.2],
          [10, 7],
        ],
        24,
        T
      );
      K.ink(0x9a9a98, KIND.metal).cyl([0, 103, 0], [0, 112, 0], 0.4, 0.1, 5);
      // the podium and the hall like a hut's roof
      B.walls(K, box(18, 4, 84, 44), 0, 7, T);
      wins(K, box(18, 4, 84, 44), 'fr', 2, 6, 1, 14, 3.6, 3, { side: 7 });
      B.turned(
        K,
        44,
        2,
        7,
        [
          [19, 0],
          [19, 2],
          [2.6, 30],
          [0, 31.5],
        ],
        16,
        T2,
        { facet: true }
      );
      ring(
        16,
        19.1,
        (x, z) => K.ink(T).cyl([44 + x, 9, 2 + z], [44 + x * 0.14, 37, 2 + z * 0.14], 0.35, 0.25, 3, false),
        Math.PI / 16
      );
    },
  });

  /* the Eiffel Tower, Paris: 330 m with its aerials, 125 m square at the foot; four legs 25 m square leaning in on a
     curve, joined by the platforms at 57.6 m (65 m across) and 115.7 m (37 m), one shaft from there to the third at
     276 m; the great arches under the first platform, 74 m in span, their crown 39 m up */
  LMK.def('eiffel', {
    city: 'Paris|FR',
    title: 'the Eiffel Tower',
    h: 330,
    w: 127.4,
    build: K => {
      const IR = 0x73604a,
        DK = 0x64523f;
      // [height, the outer edge's half-width, a leg's width]: the legs, then the shaft
      const LEG = [
          [0, 62.5, 25],
          [14, 54.2, 22.5],
          [28, 46.8, 20],
          [43, 39.8, 17.5],
          [57.6, 33.5, 15.5],
          [76, 27.6, 13.3],
          [95, 22.6, 11.4],
          [115.7, 18.7, 9.8],
        ],
        SHAFT = [
          [115.7, 18.7],
          [135, 15.2],
          [160, 11.8],
          [190, 9],
          [220, 7.1],
          [250, 5.8],
          [276, 5],
        ];
      const R = y => {
        const i = Math.max(
            1,
            LEG.findIndex(p => p[0] >= y)
          ),
          [y0, r0] = LEG[i - 1],
          [y1, r1] = LEG[i];
        return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
      };
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          LMK.frame(
            K,
            LEG.map(([y, r, w]) => [
              [sx * (r - w), y, sz * (r - w)],
              [sx * r, y, sz * (r - w)],
              [sx * r, y, sz * r],
              [sx * (r - w), y, sz * r],
            ]),
            IR,
            { pitch: i => LEG[i][2] * 0.36, bar: 0.14, chord: i => (i < 4 ? 1.1 : 0.8) }
          );
      LMK.frame(
        K,
        SHAFT.map(([y, r]) => [
          [-r, y, -r],
          [r, y, -r],
          [r, y, r],
          [-r, y, r],
        ]),
        IR,
        { pitch: i => SHAFT[i][1] * 0.5, bar: 0.14, chord: 0.6 }
      );
      for (let q = 0; q < 4; q++)
        K.at([0, 0, 0, (q * Math.PI) / 2], () => {
          // the girder under the first platform, between the legs
          LMK.web(K, [-22, 49.5, 36], [22, 49.5, 36], [22, 55.5, 35], [-22, 55.5, 35], [0, 0, 1], IR, {
            pitch: 6,
            bar: 0.14,
            mode: LATTICE.panel,
          });
          // the great arch: a band of ironwork in the plane of the legs' faces, a solid rib along each of its edges
          const N = 14,
            pt = (u, k, off) => {
              const y = 6 + (33 + 4.5 * k) * Math.sin(Math.PI * u);
              return [-(37 + 4 * k) * Math.cos(Math.PI * u), y, R(6 + 33 * Math.sin(Math.PI * u)) - 1.2 + off];
            };
          for (let i = 0; i < N; i++) {
            const u0 = i / N,
              u1 = (i + 1) / N;
            LMK.web(K, pt(u0, 0, 0), pt(u1, 0, 0), pt(u1, 1, 0), pt(u0, 1, 0), [0, 0, 1], IR, {
              pitch: 4.2,
              bar: 0.15,
            });
            for (const [k0, k1] of [
              [0, 0.2],
              [0.8, 1],
            ])
              K.ink(IR).quadO(pt(u0, k0, 0.35), pt(u1, k0, 0.35), pt(u1, k1, 0.35), pt(u0, k1, 0.35), [0, 0, 1]);
          }
        });
      // the platforms' galleries
      K.ink(DK).slab(-35.5, 35.5, 56.4, 60.6, -35.5, 35.5);
      K.slab(-20.6, 20.6, 114.4, 118, -20.6, 20.6);
      K.slab(-8.4, 8.4, 275, 280.5, -8.4, 8.4);
      // the lantern and the aerials
      LMK.drum(K, 0, 0, 280.5, 4.4, 11.5, 8, IR, { r1: 3 });
      LMK.dome(K, 0, 0, 292, 3.2, 4, 8, DK);
      K.ink(0x8a8a88, KIND.metal).cyl([0, 295, 0], [0, 330, 0], 1.2, 0.3, 6);
    },
  });

  /* the Golden Gate Bridge, San Francisco: the main span 1280 m, the side spans 343 m, the towers 227 m, the deck 67 m up */
  LMK.def('goldengate', {
    city: 'San Francisco|US',
    title: 'the Golden Gate Bridge',
    h: 227,
    w: 1966,
    build: K => {
      const OR = 0xc0472c,
        CON = 0x9a968c,
        DK = 67;
      for (const s of [-1, 1]) {
        const x = s * 640,
          xe = s * 963;
        K.ink(CON).slab(x - 14, x + 14, 0, 14, -22, 22, { skip: '-y' });
        for (const z of [-13.5, 13.5]) K.ink(OR).slab(x - 5, x + 5, 14, 227, z - 3.6, z + 3.6, { t: [1.6, 1] });
        for (const y of [40, 100, 145, 185, 217])
          K.ink(OR).slab(x - 3.2, x + 3.2, y, y + (y > 80 ? 7 : 5), -10.5, 10.5);
        K.ink(OR).cyl([x, 16, -10.5], [x, 58, 10.5], 1.2, 1.2, 4, false);
        K.cyl([x, 16, 10.5], [x, 58, -10.5], 1.2, 1.2, 4, false);
        // the anchorage and the piers under the side span
        K.ink(CON).slab(xe - 20, xe + 20, 0, 74, -18, 18, { skip: '-y' });
        for (const xp of [s * 750, s * 850])
          K.ink(CON).slab(xp - 4, xp + 4, 0, DK - 7.6, -11, 11, { skip: '-y', t: [1, 2] });
        for (const z of [-13.5, 13.5]) LMK.cable(K, [x, 227, z], [s * 945, 72, z], 20, OR, { n: 8, r: 0.9, deck: DK });
      }
      for (const z of [-13.5, 13.5]) LMK.cable(K, [-640, 227, z], [640, 227, z], 152, OR, { n: 24, r: 0.9, deck: DK });
      K.ink(OR).slab(-983, 983, DK - 7.6, DK, -12.5, 12.5);
      K.ink(0x55585c).slab(-983, 983, DK, DK + 0.4, -11, 11);
    },
  });

  /* Christ the Redeemer, Rio de Janeiro: the statue 30 m on a pedestal of 8, on Corcovado, 704 m over the city */
  LMK.def('redeemer', {
    city: 'Rio de Janeiro|BR',
    title: 'Christ the Redeemer on Corcovado',
    // (its real height is 742: the statue is drawn 3.6 times its 30 m — at its own size one saw a bare rock)
    h: 834,
    w: 1330,
    build: K => {
      LMK.hill(
        K,
        0,
        0,
        600,
        480,
        [
          [1, 0],
          [0.86, 90],
          [0.66, 250],
          [0.44, 420],
          [0.3, 520],
        ],
        0x3d6a3e,
        { n: 18, rough: 0.1 }
      );
      LMK.hill(
        K,
        10,
        0,
        190,
        150,
        [
          [1, 470],
          [0.8, 570],
          [0.5, 650],
          [0.22, 695],
          [0.09, 704],
          [0.085, 704.2],
        ],
        0x7d7a70,
        { n: 12, rough: 0.14, seed: 2 }
      );
      LMK.mass(K, LMK.box(10, 0, 20, 18), 700, 726, 0xb9b5a8);
      LMK.figure(K, 10, 726, 0, 108, 0xe9e6da, {
        arms: [
          [1, 0.02, 0],
          [-1, 0.02, 0],
        ],
      });
    },
  });

  /* the Burj Khalifa, Dubai: 828 m; three wings about a core, each stepping back in turn, a spiral */
  LMK.def('burj', {
    city: 'Dubai|AE',
    title: 'the Burj Khalifa',
    h: 828,
    w: 134,
    budget: 5000,
    build: K => {
      const ST = 0xb4bec6,
        TINT = 0x33485a,
        tops = [150, 250, 345, 430, 505, 570],
        L = [58, 49, 41, 33, 25, 17];
      for (let k = 0; k < 3; k++)
        K.at([0, 0, 0, Math.PI / 2 + (k * TAU) / 3], () =>
          tops.forEach((top, i) => {
            const y0 = i ? tops[i - 1] + k * 28 : 0,
              y1 = top + k * 28,
              b = [0, L[i], -11, 11];
            B.walls(K, b, y0, y1, ST);
            LMK.drum(K, L[i], 0, y0, 11, y1 - y0, 10, ST);
            LMK.curtain(K, b, 'fb', y0 + 2, y1 - 2, Math.max(2, Math.round(L[i] / 10)), 15, {
              tint: TINT,
              pw: 0.8,
              gap: 0.3,
              off: 0.5,
            });
          })
        );
      for (const [r, y0, y1] of [
        [15, 0, 640],
        [11, 640, 700],
        [7.5, 700, 745],
        [4.6, 745, 782],
      ]) {
        LMK.drum(K, 0, 0, y0, r, y1 - y0, 6, ST);
        if (y0) LMK.glazed(K, 0, 0, y0 + 2, y1 - 2, r, r, 6, 14, { tint: TINT, off: 0.5, pw: 0.6 });
      }
      K.ink(0x9aa4ac, KIND.metal).cyl([0, 782, 0], [0, 828, 0], 3, 0.3, 6);
    },
  });

  /* the Taj Mahal, Agra: the plinth 95 m square, the tomb 57 m, the dome's finial 73 m up, the minarets 40 m */
  LMK.def('taj', {
    city: 'Agra|IN',
    title: 'the Taj Mahal',
    h: 73,
    w: 96,
    build: K => {
      const WH = 0xf0ece0,
        SH = 0xd9d3c4,
        DKH = 0x938c7d,
        pl = LMK.box(0, 0, 95, 95),
        b = LMK.box(0, 0, 57, 57);
      LMK.mass(K, pl, 0, 7, WH);
      B.band(K, pl, 6.2, 0.8, SH, 0.3);
      LMK.mass(K, b, 7, 40, WH);
      B.band(K, b, 39, 1.2, SH, 0.4);
      for (const s of 'flr')
        B.face(K, b, s, () => {
          // the great arch in its tall frame, two storeys of niches either side
          K.ink(WH).slab(-12.5, 12.5, 7, 43.5, 0, 1.5);
          LMK.hole(K, 0, 9.5, 17, 27, 'pointed', 1.7, 0x8a8375);
          for (const x of [-20, 20]) for (const y of [9.5, 24]) LMK.hole(K, x, y, 7, 11.5, 'pointed', 0.2, DKH);
        });
      LMK.drum(K, 0, 0, 40, 10.5, 8, 16, WH);
      LMK.onion(K, 0, 0, 48, 14, 22, 16, WH);
      K.ink(0xc9a44a, KIND.metal).cyl([0, 69.5, 0], [0, 73, 0], 0.5, 0.1, 5);
      for (const x of [-17.5, 17.5])
        for (const z of [-17.5, 17.5]) {
          LMK.drum(K, x, z, 40, 3.6, 4.6, 8, WH);
          LMK.dome(K, x, z, 44.6, 4.3, 4.2, 8, WH);
        }
      for (const x of [-43.5, 43.5])
        for (const z of [-43.5, 43.5]) {
          LMK.drum(K, x, z, 7, 2.9, 35, 10, WH, { r1: 2.1 });
          for (const y of [18, 29.5, 41]) LMK.drum(K, x, z, y, 3.4, 0.8, 10, SH);
          LMK.drum(K, x, z, 41.8, 2.2, 3, 8, WH);
          LMK.dome(K, x, z, 44.8, 2.7, 2.6, 8, WH);
        }
    },
  });

  /* the pyramids of Giza, by Cairo: Khufu 230 m square and 139 high, Khafre 215 and 136 on ground 10 m higher (its
     casing left at the top), Menkaure 105 and 65, three small ones before it */
  LMK.def('giza', {
    city: 'Cairo|EG',
    title: 'the pyramids of Giza',
    h: 146.6,
    w: 955,
    build: K => {
      const S1 = [0xd3b68c, 4, RIB.y, 0.45],
        S2 = [0xc9aa80, 4, RIB.y, 0.45];
      LMK.pyramid(K, 330, -250, 0, 230, 139, S1);
      LMK.mass(K, LMK.box(-40, -40, 300, 300), 0, 10, 0xc8ac84, { t: [30, 30] });
      LMK.pyramid(K, -40, -40, 10, 215, 136, S2);
      LMK.pyramid(K, -40, -40, 10 + 136 * 0.76, 215 * 0.24 + 1.2, 136 * 0.24 + 0.6, 0xe6d8bc);
      LMK.pyramid(K, -400, 150, 0, 105, 65, S1);
      for (let i = 0; i < 3; i++) LMK.pyramid(K, -480 + i * 48, 270, 0, 38, 24, S2);
    },
  });

  /* the Gateway Arch, St. Louis: 192 m high and as wide, a catenary of three-sided section, stainless */
  LMK.def('gatewayarch', {
    city: 'St. Louis|US',
    title: 'the Gateway Arch',
    h: 192,
    w: 193,
    build: K => {
      const c = 3,
        H = 188;
      K.ink(0xc9cdd2, KIND.metal);
      LMK.sweep(
        K,
        LMK.path(36, u => {
          const x = -91 + 182 * u;
          return [x, 1.6 + H * (1 - (Math.cosh((c * x) / 91) - 1) / (Math.cosh(c) - 1)), 0];
        }),
        u => 3.1 + 6.4 * Math.abs(2 * u - 1) ** 1.2,
        null,
        3,
        { facet: true }
      );
    },
  });
})();
