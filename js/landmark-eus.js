'use strict';
/* Landmarks: the south of Europe — Italy, Spain, Portugal (Rome's Colosseum is in js/landmark-first.js). */
(() => {
  const B = BUILD,
    P = BUILD.P,
    TAU = Math.PI * 2,
    { wins, box, ring, mass, drum, dome, cone, hole } = LMK,
    ink = (K, c) => (Array.isArray(c) ? K.ribs(...c) : K.ink(c));

  /* a pinnacle: a square shaft w wide and hs high under a spire of hc */
  const pin = (K, x, z, y, w, hs, hc, col) =>
    B.turned(
      K,
      x,
      z,
      y,
      [
        [w * 0.7071, 0],
        [w * 0.7071, hs],
        [0, hs + hc],
      ],
      4,
      col,
      { facet: true, caps: 'none' }
    );
  /* an outline [[x, y], …] drawn out along z from z0 to z1: inkOf(j) sets the ink of side j (false: left out) */
  const alongZ = (K, out, z0, z1, inkOf) =>
    K.loft(
      [z0, z1].map(z => ({ pts: out.map(([x, y]) => [x, y, z]) })),
      { crease: 1, cell: (i, j) => inkOf(j) }
    );
  /* an outline [[z, y], …] drawn out along x from x0 to x1 */
  const alongX = (K, out, x0, x1, inkOf) =>
    K.loft(
      [x0, x1].map(x => ({ pts: out.map(([z, y]) => [x, y, z]) })),
      { crease: 1, cell: (i, j) => inkOf(j) }
    );
  /* a wall's frame at (x, z) that looks the way of the angle a (0: +x, π / 2: +z) */
  const facing = (K, x, y, z, a, fn) => K.at([x, y, z, -a + Math.PI / 2], fn);

  /* Milan Cathedral: 158 m long, 92 m across the transept, the front 67.9 m wide and 56.5 m high, the nave 45 m,
     the great spire with the gilded Madonnina 108.5 m; white marble, a forest of pinnacles */
  LMK.def('milan', {
    city: 'Milan|IT',
    title: 'Milan Cathedral',
    h: 108.5,
    w: 92,
    budget: 7000,
    build: K => {
      const M = 0xe4dcd1,
        SH = 0xcdc3b6,
        RF = 0xc9c2b8,
        DK = 0x4a433c,
        GOLD = 0xdcae3c,
        ZF = 76;
      // the body: five aisles stepping up to the nave
      const prof = [
        [-30, 0],
        [30, 0],
        [30, 24],
        [19.5, 28],
        [19.5, 33],
        [9.5, 37],
        [9.5, 45],
        [0, 48.5],
        [-9.5, 45],
        [-9.5, 37],
        [-19.5, 33],
        [-19.5, 28],
        [-30, 24],
      ];
      alongZ(K, prof, -58, ZF, j => (j === 0 ? false : K.ink([2, 4, 6, 7, 9, 11].includes(j) ? RF : M)));
      wins(K, [-30, 30, -58, ZF], 'lr', 5, 22, 1, 13, 2.6, 14, { arch: 'pointed', frame: SH, fw: 0.5 });
      for (const s of [-1, 1])
        for (let i = 0; i < 14; i++) {
          const z = -55 + i * 10;
          K.ink(M).slab(Math.min(s * 30, s * 32.4), Math.max(s * 30, s * 32.4), 0, 27, z - 1.1, z + 1.1, {
            skip: '-y',
          });
          pin(K, s * 31.2, z, 27, 2.2, 5, 9, M);
          pin(K, s * 19.5, z + 5, 32.5, 1.7, 3.5, 8, M);
          pin(K, s * 9.5, z, 44.5, 1.7, 3.5, 8, M);
        }
      // the transept and the apse
      K.ink(M).prism(
        [
          [0, -50],
          [0, -28],
          [28, -28],
          [33, -33.5],
          [45, -33.5],
          [48.5, -39],
          [45, -44.5],
          [33, -44.5],
          [28, -50],
        ],
        -45,
        45
      );
      for (const s of [-1, 1]) {
        facing(K, s * 45, 0, -39, s > 0 ? 0 : Math.PI, () => {
          B.win(K, 0, 8, 5, 20, { arch: 'pointed', frame: SH, fw: 0.6, off: 0.2 });
        });
        for (const z of [-50, -28]) {
          K.ink(M).slab(s * 45 - 1.3, s * 45 + 1.3, 0, 30, z - 1.3, z + 1.3, { skip: '-y' });
          pin(K, s * 45, z, 30, 2.6, 5, 11, M);
        }
        for (const x of [14, 24, 34]) {
          pin(K, s * x, -33.5, 44.5, 1.7, 3.5, 8, M);
          pin(K, s * x, -44.5, 44.5, 1.7, 3.5, 8, M);
          pin(K, s * (x + 3), -28, 27.5, 2, 4, 9, M);
        }
      }
      drum(K, 0, -58, 0, 21, 27, 8, M);
      cone(K, 0, -58, 27, 21, 9, 8, RF);
      ring(
        8,
        21,
        (x, z) => {
          if (z < 2) pin(K, x, z - 58, 26, 2.2, 5, 9, M);
        },
        Math.PI / 8
      );
      // the lantern over the crossing, its eight pinnacles and the great spire
      drum(K, 0, -39, 44, 10.5, 20, 8, M);
      cone(K, 0, -39, 64, 10.5, 5, 8, RF);
      ring(8, 9.7, (x, z, a) =>
        facing(K, x, 47, z - 39, a, () => B.win(K, 0, 0, 3, 13, { arch: 'pointed', off: 0.2 }))
      );
      ring(8, 10.5, (x, z) => pin(K, x, z - 39, 62, 1.8, 5, 12, M), Math.PI / 8);
      B.turned(
        K,
        0,
        -39,
        66,
        [
          [3.4, 0],
          [3.1, 16],
          [2.2, 17],
          [0, 38.3],
        ],
        8,
        M,
        { facet: true, caps: 'none' }
      );
      K.ink(GOLD, KIND.metal).cyl([0, 104.2, -39], [0, 108.5, -39], 0.75, 0.25, 6);
      // the front: a wide gable between six buttresses that end in spires
      const top = x => 31 + (34 - Math.abs(x)) * 0.75;
      K.ink(M).plate(
        [
          [-34, 0],
          [34, 0],
          [34, 31],
          [0, 56.5],
          [-34, 31],
        ],
        ZF,
        79
      );
      K.at([0, 0, 79], () => {
        for (const x of [-32.5, -20.5, -8, 8, 20.5, 32.5]) {
          K.ink(M).slab(x - 1.5, x + 1.5, 0, top(x) + 2, 0, 2.2, { skip: '-y' });
          pin(K, x, 1.1, top(x) + 2, 3, 4, 12, M);
        }
        for (let i = 0; i < 8; i++)
          for (const s of [-1, 1]) {
            const x = s * (2.6 + i * 4.2);
            if (![8, 20.5, 32.5].some(b => Math.abs(Math.abs(x) - b) < 2.2))
              pin(K, x, -1.5, top(x) - 1.5, 1.2, 2, 5, M);
          }
        for (const [x, w, h] of [
          [0, 6, 11],
          [-14, 4.4, 8.5],
          [14, 4.4, 8.5],
          [-26.5, 4, 7.5],
          [26.5, 4, 7.5],
        ]) {
          hole(K, x, 0.4, w, h, null, 0.2, DK);
          K.ink(SH).poly(
            [
              [x - w / 2 - 1, h + 0.8],
              [x + w / 2 + 1, h + 0.8],
              [x, h + 3.6],
            ],
            0.2
          );
          B.win(K, x, h + 6, w * 0.6, 6, { frame: SH, fw: 0.5, off: 0.2 });
        }
        B.win(K, 0, 29, 5, 14, { arch: 'pointed', frame: SH, fw: 0.6, off: 0.2 });
        for (const x of [-14, 14]) B.win(K, x, 25, 4, 10, { arch: 'pointed', frame: SH, fw: 0.6, off: 0.2 });
      });
    },
  });

  /* Florence Cathedral (Santa Maria del Fiore) from the south: 153 m long, 38 m across the nave, 90 m across the
     tribunes; the eight-sided dome 54.8 m across begins 55 m up, its lantern's cross at 114.5 m; the bell tower
     84.7 m on a square of 14.45 m. White marble lined with green, red tiles */
  LMK.def('florence', {
    city: 'Florence|IT',
    title: 'Florence Cathedral',
    h: 114.5,
    w: 153,
    budget: 7000,
    build: K => {
      const W = 0xe8e3d6,
        GR = 0x5e7766,
        PK = 0xcfa091,
        TILE = [0xb5553a, 1.4, RIB.y, 0.5],
        DK = 0x40382f,
        OX = 32;
      // the nave and its aisles
      alongX(
        K,
        [
          [-19, 0],
          [19, 0],
          [19, 24],
          [9.5, 27],
          [9.5, 41],
          [0, 44.5],
          [-9.5, 41],
          [-9.5, 27],
          [-19, 24],
        ],
        -76.5,
        8,
        j => (j === 0 ? false : ink(K, [2, 4, 5, 7].includes(j) ? TILE : W))
      );
      K.ink(W).cap(
        [
          [-19, 0],
          [19, 0],
          [19, 24],
          [9.5, 27],
          [9.5, 41],
          [0, 44.5],
          [-9.5, 41],
          [-9.5, 27],
          [-19, 24],
        ].map(([z, y]) => [-76.5, y, z]),
        [-1, 0, 0]
      );
      B.face(K, [-76.5, 8, -19, 19], 'f', w => {
        for (const y of [7.5, 15.5, 22.6]) K.ink(GR).rect(-w / 2, y, w / 2, y + 0.7, 0.15);
        B.row(-w / 2, w / 2, 9, x => K.ink(GR).rect(x - w / 18 - 0.4, 0, x - w / 18 + 0.4, 23, 0.2));
        B.row(-w / 2 + 9.4, w / 2, 4, x => B.win(K, x, 6, 2.6, 13, { arch: 'pointed', frame: PK, fw: 0.6, off: 0.25 }));
      });
      B.face(K, [-76.5, 8, -9.5, 9.5], 'f', w => {
        K.ink(GR).rect(-w / 2, 39.6, w / 2, 40.4, 0.15);
        B.row(-w / 2, w / 2 - 6, 4, x => {
          K.ink(GR).circ(x, 34, 3.1, 0.15, 12);
          K.glass(GLASS.room, 31).circ(x, 34, 2.4, 0.3, 12);
        });
      });
      // the octagon, its three tribunes, the drum with its round windows
      drum(K, OX, 0, 0, 27.4, 40, 8, W);
      for (const [x, z, a] of [
        [OX + 29, 0, 0],
        [OX, 29, Math.PI / 2],
        [OX, -29, -Math.PI / 2],
      ]) {
        drum(K, x, z, 0, 15.5, 30, 8, W);
        B.turned(
          K,
          x,
          z,
          30,
          [
            [16, 0],
            [16, 1.2],
            [14.6, 1.3],
          ],
          8,
          GR,
          { facet: true, caps: 'none' }
        );
        dome(K, x, z, 31.2, 14.6, 9, 8, TILE, { facet: true, m: 4 });
        if (z >= 0)
          ring(8, 14.4, (dx, dz, t) => {
            if (Math.cos(t - a) > 0.3)
              facing(K, x + dx, 0, z + dz, t, () => {
                B.win(K, 0, 8, 2.4, 14, { arch: 'pointed', frame: PK, fw: 0.6, off: 0.2 });
                K.ink(GR).rect(-5.6, 22.5, 5.6, 23.2, 0.2);
              });
          });
      }
      drum(K, OX, 0, 40, 26.6, 14.4, 8, W);
      ring(8, 26.6 * Math.cos(Math.PI / 8), (x, z, a) => {
        if (z > -5)
          facing(K, OX + x, 0, z, a, () => {
            K.ink(GR).rect(-10.5, 41, 10.5, 41.8, 0.3);
            K.ink(GR).circ(0, 48, 3.9, 0.3, 12);
            K.glass(GLASS.room, 45).circ(0, 48, 3, 0.5, 12);
          });
      });
      B.turned(
        K,
        OX,
        0,
        54.2,
        [
          [26.6, 0],
          [28, 0.3],
          [28, 1.4],
          [26.4, 1.5],
        ],
        8,
        W,
        { facet: true, caps: 'none' }
      );
      // the dome: a pointed fifth, eight white ribs, the lantern
      const R = 26.4,
        A = 1.1,
        dp = i => {
          const t = (i / 7) * A;
          return [R * (-0.6 + 1.6 * Math.cos(t)), (34.5 * Math.sin(t)) / Math.sin(A)];
        };
      B.turned(
        K,
        OX,
        0,
        55.6,
        Array.from({ length: 8 }, (_, i) => dp(i)),
        8,
        TILE,
        { facet: true }
      );
      ring(
        8,
        1,
        (c, s) =>
          LMK.sweep(
            K,
            LMK.path(7, u => {
              const [r, y] = dp(u * 7);
              return [OX + (r + 0.35) * c, 55.7 + y, (r + 0.35) * s];
            }),
            0.95,
            W,
            4
          ),
        Math.PI / 8
      );
      drum(K, OX, 0, 90, 5.2, 1.2, 8, W);
      drum(K, OX, 0, 91.2, 3.3, 11, 8, W);
      ring(8, 3.4, (x, z, a) => {
        if (z > -1) facing(K, OX + x * 0.93, 92.5, z * 0.93, a, () => hole(K, 0, 0, 1.2, 7, 'round', 0.2, DK));
      });
      ring(
        8,
        4.3,
        (x, z) => K.ink(W).cyl([OX + x, 91.2, z], [OX + x * 0.8, 100, z * 0.8], 0.5, 0.4, 4, false),
        Math.PI / 8
      );
      cone(K, OX, 0, 102.2, 3.8, 6.4, 8, W);
      K.ink(0xd8ae40, KIND.metal);
      LMK.ball(K, OX, 109.7, 0, 1.25, null, 8, 5);
      K.cyl([OX, 110.8, 0], [OX, 114.5, 0], 0.22, 0.14, 4);
      K.slab(OX - 1.1, OX + 1.1, 112.6, 113, -0.15, 0.15);
      // Giotto's bell tower by the front
      const cx = -67.7,
        cz = 30,
        t = box(cx, cz, 14.45, 14.45),
        st = [0, 14, 27, 41, 55, 78];
      mass(K, t, 0, 78, W);
      for (const [x, z] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ])
        K.ink(W).cyl([cx + x * 7.2, 0, cz + z * 7.2], [cx + x * 7.2, 78, cz + z * 7.2], 1.5, 1.5, 8, false);
      st.forEach((y, i) => {
        if (i) B.band(K, t, y - 0.9, 0.9, i % 2 ? GR : PK, 0.5);
      });
      for (const s of 'flr')
        B.face(K, t, s, () => {
          for (const y of [4, 9, 18, 23]) K.ink(y > 10 ? PK : GR).rect(-5.4, y, 5.4, y + 0.6, 0.2);
          for (const y of [29, 43])
            for (const x of [-2.7, 2.7]) {
              K.ink(PK).poly(B.outline(x, y, 2.6, 9.5, 'pointed', 0.5), 0.2);
              hole(K, x, y, 2.6, 9.5, 'pointed', 0.35, DK);
            }
          K.ink(PK).poly(B.outline(0, 58, 6.4, 16.5, 'pointed', 0.6), 0.2);
          hole(K, 0, 58, 6.4, 16.5, 'pointed', 0.35, DK);
        });
      mass(K, box(cx, cz, 17.4, 17.4), 78, 81, W);
      B.band(K, box(cx, cz, 16.4, 16.4), 81, 3.7, W, 0);
    },
  });

  /* Venice (the city's key is Mestre): St Mark's Campanile — 98.6 m on a square of 12 m, a brick shaft, a white
     belfry, a green spire, a gilded angel — and before it St Mark's Basilica: the front 51.8 m wide, five portals
     under five round gables, five domes of lead, the middle one 43 m */
  LMK.def('mestre', {
    city: 'Mestre|IT',
    title: "St Mark's Campanile and Basilica, Venice",
    h: 98.6,
    w: 74.5,
    budget: 7000,
    build: K => {
      const BR = [0xa9573c, 2.4, RIB.x, 0.35],
        BR2 = 0xa9573c,
        ST = 0xe6dfcf,
        MB = 0xd3c4aa,
        GOLD = 0xcda247,
        LEAD = 0x8b959b,
        GRN = 0x6b9a88,
        DK = 0x39312a;
      const bx = -11,
        cx = 30.6,
        cz = 44,
        b = [bx - 26, bx + 26, -52, 8];
      mass(K, b, 0, 20, MB);
      wins(K, b, 'r', 3, 18, 2, 6, 2.4, 5, { arch: 'round', frame: ST, fw: 0.4 });
      B.face(K, b, 'f', () => {
        const xs = [-20.6, -10.4, 0, 10.4, 20.6];
        for (const x of [-25.4, -15.5, -5.6, 5.6, 15.5, 25.4]) {
          K.ink(ST).slab(x - 0.9, x + 0.9, 0, 12, 0, 0.9, { skip: '-y' });
          pin(K, x, -0.4, 13.2, 1.7, 9.2, 6, ST);
        }
        K.ink(ST).slab(-26.6, 26.6, 12, 13.2, -1, 1.4);
        xs.forEach((x, i) => {
          const w = i === 2 ? 9 : 7.4,
            h = i === 2 ? 11.4 : 10,
            uh = i === 2 ? 13 : 9.2,
            arc = (r, y, n = 10) =>
              Array.from({ length: n + 1 }, (_, k) => [
                x + r * Math.cos((k / n) * Math.PI),
                y + r * Math.sin((k / n) * Math.PI),
              ]);
          hole(K, x, 0, w, h, 'round', 0.2, DK);
          K.ink(GOLD).poly(arc(w / 2 - 0.5, h - w / 2 + 0.3), 0.4);
          // the round gable over it: a gold mosaic (a great window in the middle one), a point and its statue
          K.ink(ST).plate(B.outline(x, 13.2, w + 1.4, uh, 'round'), -1.6, 0.3);
          if (i === 2) B.win(K, x, 14.4, w - 1.4, uh - 2.2, { arch: 'round', off: 0.5 });
          else K.ink(GOLD).poly(B.outline(x, 14.4, w - 0.6, uh - 2, 'round'), 0.5);
          pin(K, x, -0.6, 13.2 + uh - 0.3, 1, 0.4, i === 2 ? 4.5 : 3.6, ST);
        });
      });
      // the five domes: lead, swelling over their drums, a small onion on each
      for (const [dx, dz, s] of [
        [0, -6, 0.92],
        [0, -24, 1],
        [0, -42, 0.9],
        [-18, -24, 0.86],
        [18, -24, 0.86],
      ]) {
        const x = bx + dx;
        drum(K, x, dz, 20, 6.4 * s, 4.6, 12, MB);
        B.turned(
          K,
          x,
          dz,
          24.6,
          [
            [6.6 * s, 0],
            [7.3 * s, 1.6 * s],
            [7.2 * s, 3.4 * s],
            [6.2 * s, 6 * s],
            [4.2 * s, 8.2 * s],
            [1.6 * s, 9.6 * s],
            [0, 9.9 * s],
          ],
          12,
          LEAD
        );
        drum(K, x, dz, 24.6 + 9.7 * s, 1.1 * s, 2 * s, 8, LEAD);
        LMK.onion(K, x, dz, 24.6 + 11.7 * s, 1.7 * s, 3 * s, 8, LEAD);
        K.ink(GOLD, KIND.metal).cyl([x, 24.6 + 14.5 * s, dz], [x, 24.6 + 18.4 * s, dz], 0.2, 0.08, 4, false);
      }
      // the campanile
      const t = box(cx, cz, 12, 12);
      mass(K, t, 0, 49.4, BR);
      for (const s of 'lr')
        B.face(K, t, s, () => {
          for (const x of [-3, 0, 3]) K.ink(0x96492f).rect(x - 0.5, 3, x + 0.5, 47, 0.15);
        });
      B.band(K, t, 49.4, 1.2, ST, 0.5);
      mass(K, box(cx, cz, 11.4, 11.4), 50.6, 59.6, ST);
      for (const s of 'flr')
        B.face(K, box(cx, cz, 11.4, 11.4), s, () => {
          for (const x of [-3.9, -1.3, 1.3, 3.9]) hole(K, x, 51.6, 1.7, 6.6, 'round', 0.2, DK);
        });
      B.band(K, t, 59.6, 1.3, ST, 0.6);
      mass(K, box(cx, cz, 11.2, 11.2), 60.9, 68.8, BR2);
      B.band(K, box(cx, cz, 11.2, 11.2), 68.8, 0.9, ST, 0.5);
      LMK.pyramid(K, cx, cz, 69.7, 10.6, 25.3, GRN);
      K.ink(0xdcae3c, KIND.metal).cyl([cx, 94.4, cz], [cx, 98.6, cz], 0.55, 0.12, 5);
      LMK.ball(K, cx, 95, cz, 0.8, null, 6, 4);
    },
  });

  /* the Mole Antonelliana, Turin: 167.5 m; a square base of 50 m with a portico of six columns about 30 m high, the
     four-sided dome from about 40 to 80 m, the two-storeyed "little temple" over it, the round lantern to 113 m, the
     spire with its terraces and the star */
  LMK.def('turin', {
    city: 'Turin|IT',
    title: 'the Mole Antonelliana',
    h: 167.5,
    w: 50,
    budget: 6000,
    build: K => {
      const ST = 0xcfc5b2,
        SH = 0xb4a995,
        DM = [0x8f8e88, 1.7, RIB.y, 0.45],
        MET = 0xa4a6a6,
        DK = 0x4a4640;
      const b0 = box(0, 0, 50, 46),
        b1 = box(0, 0, 45, 45),
        b2 = box(0, 0, 41, 41);
      mass(K, b0, 0, 9, SH);
      B.band(K, b0, 9, 0.8, ST, 0.2);
      mass(K, b1, 9.8, 31, ST);
      B.band(K, b1, 31, 1.6, SH, 0.8);
      wins(K, b1, 'flr', 12, 30.5, 2, 9, 2.1, 6.2, { arch: 'round', frame: SH, fw: 0.45 });
      wins(K, b0, 'flr', 2.5, 8, 1, 9, 2.1, 4, {});
      mass(K, b2, 32.6, 40.6, ST);
      B.band(K, b2, 40.6, 1.4, SH, 0.7);
      wins(K, b2, 'flr', 34, 40, 1, 11, 1.7, 4.4, { arch: 'round' });
      // the portico before it
      B.steps(K, -15, 15, 31.4, 0, 2.5, SH);
      K.ink(SH).slab(-15, 15, 0, 2.5, 22.5, 31.4, { skip: '-y' });
      B.columns(K, [-11.5, -6.9, -2.3, 2.3, 6.9, 11.5], 29.6, 2.5, 24, 1.15, ST, { n: 8 });
      K.ink(ST).slab(-13.4, 13.4, 24, 27, 22.5, 31.2);
      B.roof(K, [-13.4, 13.4, 22.5, 31.2], 27, P.gable(5), SH, {
        gable: true,
        ridge: 'z',
        wall: ST,
        ov: 0.5,
        ovg: 0.3,
      });
      // the dome: four swelling sides, ribbed
      K.ribs(...DM).loft(
        Array.from({ length: 10 }, (_, i) => {
          const a = (i / 9) * (Math.PI / 2),
            w = 6.6 + 13.4 * Math.cos(a),
            y = 42 + 40 * Math.sin(a);
          return {
            pts: [
              [-w, y, -w],
              [w, y, -w],
              [w, y, w],
              [-w, y, w],
            ],
          };
        }),
        { caps: 'front', crease: 40 }
      );
      for (let q = 0; q < 4; q++)
        K.at([0, 0, 0, (q * Math.PI) / 2], () => {
          if (q !== 2)
            for (const [y, n] of [
              [47, 7],
              [55, 6],
              [63, 5],
            ]) {
              const w = 6.6 + 13.4 * Math.cos(Math.asin((y - 42) / 40));
              B.row(-w + 2, w - 2, n, x => K.ink(DK).rect(x - 0.6, y, x + 0.6, y + 1.8, w + 0.75));
            }
        });
      // the little temple: two storeys of columns
      for (const [y0, y1, hw, core] of [
        [82, 88.6, 6.9, 4.6],
        [89.6, 94.2, 5.8, 3.8],
      ]) {
        K.ink(SH).slab(-hw - 0.6, hw + 0.6, y0, y0 + 1, -hw - 0.6, hw + 0.6);
        mass(K, box(0, 0, core * 2, core * 2), y0 + 1, y1, DK);
        for (let q = 0; q < 4; q++)
          K.at([0, 0, 0, (q * Math.PI) / 2], () =>
            B.row(-hw, hw, 5, x => K.ink(ST).cyl([x, y0 + 1, hw - 0.5], [x, y1, hw - 0.5], 0.5, 0.45, 5, false))
          );
      }
      K.ink(SH).slab(-6.6, 6.6, 94.2, 95.4, -6.6, 6.6);
      // the lantern and the spire
      drum(K, 0, 0, 95.4, 7.5, 0.8, 12, SH);
      drum(K, 0, 0, 96.2, 4.2, 7, 12, DK);
      ring(12, 6.3, (x, z) => K.ink(ST).cyl([x, 96.2, z], [x, 103.2, z], 0.42, 0.38, 5, false));
      drum(K, 0, 0, 103.2, 6.9, 0.9, 12, SH);
      drum(K, 0, 0, 104.1, 3.7, 8, 10, ST);
      drum(K, 0, 0, 112.1, 5, 0.9, 12, SH);
      B.turned(
        K,
        0,
        0,
        113,
        [
          [3.3, 0],
          [2.6, 14],
          [1.9, 28],
          [1.2, 40],
          [0.45, 52.2],
        ],
        8,
        ST,
        { facet: true }
      );
      for (const [y, r] of [
        [120, 4.6],
        [127, 4.1],
        [134, 3.5],
        [141, 3],
        [148, 2.4],
        [155, 1.8],
      ])
        drum(K, 0, 0, y, r, 0.55, 10, MET);
      K.ink(0xc9cbc8, KIND.metal);
      LMK.ball(K, 0, 166.3, 0, 1.2, null, 8, 5);
    },
  });

  /* Castel Nuovo, Naples: an uneven four-sided castle about 90 m by 65 m, five round towers of dark piperno (one of
     yellow tufa) some 35 m high, the white marble arch of triumph between the two at the right of its front; behind
     it Vesuvius — drawn small, as far as it is seen from the city (12 km away it stands 6° high): the higher cone at
     the right, the ridge of Somma at the left */
  LMK.def('naples', {
    city: 'Naples|IT',
    title: 'Castel Nuovo and Vesuvius',
    h: 64,
    w: 346,
    build: K => {
      const PIP = [0x74706c, 1.3, RIB.y, 0.4],
        TUF = [0xb89c6e, 1.3, RIB.y, 0.4],
        WALL = [0xab8d66, 1.5, RIB.y, 0.3],
        MAR = 0xe9e3d5,
        DK = 0x39332d,
        CAP = 0x5d5955;
      const VS = [
        [-172, 0.6],
        [-150, 3.5],
        [-124, 9],
        [-100, 19],
        [-80, 34],
        [-64, 50],
        [-52, 55],
        [-40, 53],
        [-22, 46],
        [-4, 43],
        [12, 47],
        [26, 57],
        [35, 64],
        [47, 64],
        [56, 57],
        [72, 40],
        [92, 24],
        [118, 11],
        [146, 3.5],
        [172, 0.6],
      ];
      K.ink(0x74848a).loft(
        VS.map(([x, h]) => {
          const r = 12 + 0.55 * h,
            z = -250;
          return {
            pts: [
              [x, 0, z + r],
              [x, 0.72 * h, z + 0.42 * r],
              [x, h, z + 0.08 * r],
              [x, h, z - 0.08 * r],
              [x, 0.72 * h, z - 0.42 * r],
              [x, 0, z - r],
            ],
          };
        }),
        { caps: 'both', crease: 50 }
      );
      // the castle: its walls, the hall rising over them
      const c = [-38, 36, -35, 30];
      mass(K, c, 0, 25, WALL);
      B.merlons(K, c, 25, 0xab8d66, { w: 1.3, h: 1.6 });
      mass(K, box(6, -18, 34, 30), 25, 33, WALL);
      wins(K, box(6, -18, 34, 30), 'f', 26.5, 32, 1, 3, 2, 3.6, { arch: 'pointed' });
      B.face(K, [-30.6, 4.6, -35, 30], 'f', w =>
        B.row(-w / 2, w / 2, 4, x => B.win(K, x, 13, 1.8, 3.4, { arch: 'round', off: 0.2 }))
      );
      const tower = (x, z, col) => {
        B.turned(
          K,
          x,
          z,
          0,
          [
            [10.2, 0],
            [7.7, 9],
            [7.4, 28],
            [8.7, 29.6],
            [8.7, 32],
            [0, 32.01],
          ],
          14,
          col,
          { caps: 'none' }
        );
        ring(10, 8.2, (dx, dz, a) =>
          facing(K, x + dx, 32, z + dz, a, () => K.ink(CAP).slab(-0.9, 0.9, 0, 1.7, -0.6, 0.45, { skip: '-y' }))
        );
        drum(K, x, z, 32, 4.8, 4.4, 10, col);
        ring(6, 4.4, (dx, dz, a) =>
          facing(K, x + dx, 36.4, z + dz, a, () => K.ink(CAP).slab(-0.7, 0.7, 0, 1.3, -0.5, 0.4, { skip: '-y' }))
        );
      };
      tower(-38, 30, PIP);
      tower(12, 30, PIP);
      tower(36, 30, PIP);
      tower(-38, -35, PIP);
      tower(36, -35, TUF);
      // the arch of triumph: two arches one over the other, a gable on top
      K.ink(MAR).slab(18.6, 29.4, 0, 33, 28, 33.6, { skip: '-y' });
      K.at([24, 0, 33.6], () => {
        hole(K, 0, 0, 4.6, 11.5, 'round', 0.2, DK);
        hole(K, 0, 17.5, 4.6, 8.5, 'round', 0.2, DK);
        K.ink(0xcfc8b8).rect(-5.4, 13, 5.4, 16.5, 0.2);
        K.rect(-5.4, 27.4, 5.4, 30.6, 0.2);
      });
      K.ink(MAR).plate(
        [
          [20.4, 33],
          [27.6, 33],
          [24, 36.6],
        ],
        29,
        33.4
      );
    },
  });

  /* the Two Towers, Bologna: Asinelli 97.2 m — 2.2 m out of plumb, a square of about 9 m at its foot in an arcaded
     guard house, a gallery at 70 m — and Garisenda, 48 m and 3.2 m out of plumb; brick, they lean across one
     another */
  LMK.def('bologna', {
    city: 'Bologna|IT',
    title: 'the Two Towers',
    h: 97.2,
    w: 29.4,
    build: K => {
      const BRK = [0x9f6146, 1.1, RIB.y, 0.3],
        BR2 = 0x8b533b,
        SEL = 0xbfb7a6,
        DK = 0x2c2622,
        ax = 6.2,
        gx = -10.6;
      const sq = (x, z, y, w) => [
        [x - w / 2, y, z - w / 2],
        [x + w / 2, y, z - w / 2],
        [x + w / 2, y, z + w / 2],
        [x - w / 2, y, z + w / 2],
      ];
      const shaft = (x, st, col) =>
        ink(K, col).loft(
          st.map(([y, w, l]) => ({ pts: sq(x + l, 0, y, w) })),
          { caps: 'front', crease: 1 }
        );
      // Asinelli: the guard house round its foot, the shaft, the gallery, the thinner top and its turret
      const g = box(ax, 0, 16.4, 16.4);
      mass(K, g, 0, 8.6, BRK);
      B.merlons(K, g, 8.6, 0x9f6146, { w: 0.9, h: 1.2 });
      for (const s of 'flr')
        B.face(K, g, s, w => B.row(-w / 2, w / 2, 4, x => hole(K, x, 0.3, 2.6, 5.4, 'round', 0.15, DK)));
      shaft(
        ax,
        [
          [0, 8.8, 0],
          [70, 7.5, -1.58],
        ],
        BRK
      );
      mass(K, box(ax - 1.6, 0, 9.8, 9.8), 69, 70.4, BR2);
      B.merlons(K, box(ax - 1.6, 0, 9.8, 9.8), 70.4, BR2, { w: 0.8, h: 1.3 });
      shaft(
        ax,
        [
          [70, 6.5, -1.6],
          [89, 6.2, -2.05],
        ],
        BRK
      );
      mass(K, box(ax - 2.05, 0, 7.8, 7.8), 88.4, 89.8, BR2);
      B.merlons(K, box(ax - 2.05, 0, 7.8, 7.8), 89.8, BR2, { w: 0.8, h: 1.3 });
      mass(K, box(ax - 2.1, 0, 3.3, 3.3), 89.8, 94.2, BRK);
      LMK.pyramid(K, ax - 2.1, 0, 94.2, 3.9, 3, 0x6c4a3a);
      for (const y of [18, 31, 44, 57, 76, 84])
        K.ink(DK).rect(
          ax - (2.2 * y) / 97 - 0.4,
          y,
          ax - (2.2 * y) / 97 + 0.4,
          y + 2.2,
          (y < 70 ? 4.4 - (0.65 * y) / 70 : 3.25) + 0.15
        );
      // Garisenda: a foot dressed in stone, cut short
      shaft(
        gx,
        [
          [0, 8, 0],
          [5.4, 7.95, 0.36],
        ],
        SEL
      );
      shaft(
        gx,
        [
          [5, 7.4, 0.34],
          [47, 7, 3.14],
        ],
        BRK
      );
      mass(K, box(gx + 3.2, 0, 7.5, 7.5), 46.6, 48, BR2);
    },
  });

  /* the Leaning Tower of Pisa: 55.9 m on its low side and 56.7 m on its high one, 15.5 m across at the foot, 4°
     out of plumb (3.9 m at the top); a blind arcade of fifteen arches, six galleries of thirty columns, the belfry */
  LMK.def('pisa', {
    city: 'Pisa|IT',
    title: 'the Leaning Tower of Pisa',
    h: 56.7,
    w: 20.2,
    build: K => {
      const M = 0xece8dd,
        SH = 0xbbb4a6,
        CORE = 0xcfc9bc,
        DK = 0x39332d,
        TILT = -0.0693,
        X0 = -0.45;
      drum(K, X0, 0, 0, 9.6, 0.58, 20, 0xb9b3a5);
      K.at([X0, 0.56, 0, 0, TILT], () => {
        B.turned(
          K,
          0,
          0,
          0,
          [
            [7.74, 0],
            [7.74, 10.2],
            [7.98, 10.3],
            [7.98, 10.8],
            [5.9, 10.8],
          ],
          30,
          M,
          { caps: 'none' }
        );
        ring(15, 7.7, (x, z, a) =>
          facing(K, x, 0, z, a, () => K.ink(SH).poly(B.outline(0, 0.7, 2.1, 8.4, 'round'), 0.18))
        );
        ring(15, 7.82, (x, z) => K.ink(M).cyl([x, 0, z], [x, 9.6, z], 0.42, 0.38, 4, false), Math.PI / 15);
        B.turned(
          K,
          0,
          0,
          10.8,
          [
            [5.9, 0],
            [5.9, 36],
          ],
          24,
          CORE,
          { caps: 'none' }
        );
        for (let i = 0; i < 6; i++) {
          const y = 10.8 + i * 6;
          ring(30, 7.3, (x, z) => K.ink(M).cyl([x, y, z], [x, y + 4.3, z], 0.3, 0.27, 3, false));
          B.turned(
            K,
            0,
            0,
            y + 4.3,
            [
              [5.9, 0],
              [7.62, 0],
              [7.8, 1.7],
              [5.9, 1.7],
            ],
            24,
            M,
            { caps: 'none' }
          );
        }
        // the belfry, narrower
        B.turned(
          K,
          0,
          0,
          46.8,
          [
            [6.3, 0],
            [6.3, 8.4],
            [6.65, 8.5],
            [6.65, 9],
            [0, 9.01],
          ],
          24,
          M,
          { caps: 'none' }
        );
        ring(6, 6.3 * Math.cos(Math.PI / 24), (x, z, a) =>
          facing(K, x, 48.2, z, a, () => hole(K, 0, 0, 1.9, 5, 'round', 0.18, DK))
        );
        ring(
          6,
          6.3 * Math.cos(Math.PI / 24),
          (x, z, a) => facing(K, x, 48.6, z, a, () => hole(K, 0, 0, 1, 3, 'round', 0.18, SH)),
          Math.PI / 6
        );
      });
    },
  });

  /* the Verona Arena: 138.8 m by 109.5 m as it stands — two storeys of 72 arches, about 20 m —, and the "wing":
     four bays of the lost outer ring (152 m by 123 m), three storeys and 30.8 m high; pink and white stone */
  LMK.def('verona', {
    city: 'Verona|IT',
    title: 'the Verona Arena',
    h: 30.8,
    w: 140,
    budget: 6000,
    build: K => {
      const T = 0xdcbea8,
        T2 = 0xcfab93,
        L = 0xeadac8,
        D = 0x43362c,
        N = 72;
      const pt = (i, k, y) => {
        const a = (i / N) * TAU;
        return [69.4 * k * Math.cos(a), y, 54.75 * k * Math.sin(a)];
      };
      /* a bay of the wall: n storeys each sh high; its arches and string courses only where they are seen */
      const bay = (i, k, n, sh, seen) => {
        const a = pt(i, k, 0),
          b = pt(i + 1, k, 0),
          W = Math.hypot(b[0] - a[0], b[2] - a[2]),
          ry = Math.atan2(-(a[2] - b[2]), a[0] - b[0]);
        K.at([(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2, ry], () => {
          K.ink(i % 5 ? T : T2).slab(-W / 2 - 0.1, W / 2 + 0.1, 0, n * sh + 0.9, -4.6, 0, { skip: '-y' });
          if (seen)
            for (let s = 0; s < n; s++) {
              K.ink(D, KIND.dark).poly(B.outline(0, s * sh + 0.7, W * 0.6, sh * 0.76, 'round'), 0.15);
              K.ink(L).slab(-W / 2, W / 2, s * sh + sh - 0.9, s * sh + sh, 0, 0.55, { skip: '-z' });
            }
        });
      };
      for (let i = 0; i < N; i++) bay(i, 1, 2, 9.75, Math.sin(((i + 0.5) / N) * TAU) > -0.3);
      for (let i = 22; i < 26; i++) bay(i, 1.1, 3, 9.97, true);
      // the seats inside
      for (let r = 0; r < 4; r++)
        for (let i = 0; i < N; i += 2) {
          const k0 = 0.935 - r * 0.12,
            k1 = k0 - 0.12,
            y0 = 19.6 - r * 4.6,
            y1 = y0 - 4.6;
          K.ink(r % 2 ? 0xc2a48e : 0xb3957f).quadO(
            pt(i, k0, y0),
            pt(i + 2, k0, y0),
            pt(i + 2, k1, y1),
            pt(i, k1, y1),
            [0, 1, 0]
          );
        }
    },
  });

  /* the Lanterna, Genoa's lighthouse: a tower of 77 m in two square stages, a terrace on corbels at the head of
     each, on a rock of 40 m — its light 117 m over the sea; the city's arms (a red cross on white) painted on the
     lower stage */
  LMK.def('genoa', {
    city: 'Genoa|IT',
    title: 'the Lanterna',
    h: 117,
    w: 98.6,
    build: K => {
      const ST = [0xbbb29f, 1.6, RIB.y, 0.3],
        S2 = 0xa49b88,
        WALL = [0xab9d86, 1.4, RIB.y, 0.3],
        DK = 0x38342e,
        Q = Math.SQRT1_2;
      LMK.hill(
        K,
        0,
        0,
        50,
        36,
        [
          [1, 0],
          [0.9, 8],
          [0.76, 19],
          [0.63, 29],
          [0.6, 31],
          [0.58, 31.2],
        ],
        0x7c7a66,
        { n: 14, rough: 0.07 }
      );
      mass(K, box(0, 0, 38, 28), 25, 38, WALL, { t: [2, 2] });
      mass(K, box(0, 0, 20, 18), 38, 40, WALL);
      // the two stages, each flaring into its terrace
      mass(K, box(0, 0, 9.4, 9.4), 40, 76, ST);
      B.turned(
        K,
        0,
        0,
        72.8,
        [
          [9.4 * Q, 0],
          [12.8 * Q, 2.4],
          [12.8 * Q, 4],
          [0, 4.01],
        ],
        4,
        S2,
        { facet: true, caps: 'none' }
      );
      mass(K, box(0, 0, 7.2, 7.2), 76.8, 104, ST);
      B.turned(
        K,
        0,
        0,
        101.4,
        [
          [7.2 * Q, 0],
          [10 * Q, 2],
          [10 * Q, 3.4],
          [0, 3.41],
        ],
        4,
        S2,
        { facet: true, caps: 'none' }
      );
      B.face(K, box(0, 0, 9.4, 9.4), 'f', () => {
        K.ink(0xf1ede2).rect(-2.7, 57, 2.7, 63.6, 0.2);
        K.ink(0xc2372f).rect(-0.55, 57, 0.55, 63.6, 0.4);
        K.rect(-2.7, 59.9, 2.7, 61, 0.4);
        for (const y of [45, 52, 68]) K.ink(DK).rect(-0.5, y, 0.5, y + 1.8, 0.2);
      });
      B.face(K, box(0, 0, 7.2, 7.2), 'f', () => {
        for (const y of [80, 88, 96]) K.ink(DK).rect(-0.45, y, 0.45, y + 1.6, 0.2);
      });
      // the lantern: its glass burns by night
      drum(K, 0, 0, 104.8, 2.7, 2.6, 10, 0xe6e2d6);
      drum(K, 0, 0, 107.4, 2.3, 4.2, 10, DK);
      LMK.glazed(K, 0, 0, 107.6, 111.4, 2.3, 2.3, 10, 4, { mode: GLASS.bright, off: 0.15, pw: 0.86, gap: 0.06 });
      dome(K, 0, 0, 111.6, 2.9, 3, 10, 0x4f5558, { m: 4 });
      K.ink(0x8a8d8e, KIND.metal).cyl([0, 114.4, 0], [0, 117, 0], 0.22, 0.06, 4);
    },
  });

  /* Palermo Cathedral from the square at its south: about 110 m long, four slender corner towers, the portico of
     three pointed arches, a row of small tiled domes over the aisle, the great dome of the 18th century, and across
     the street the bell tower joined to it by two pointed arches. (Its heights are read off photographs: walls
     17 and 26 m, towers about 52 m, the dome 55 m, the bell tower 58 m.) */
  LMK.def('palermo', {
    city: 'Palermo|IT',
    title: 'Palermo Cathedral',
    h: 58,
    w: 138,
    budget: 6000,
    build: K =>
      K.at([10.75, 0, 0], () => {
        const S = 0xd7bd90,
          S2 = 0xc3a87a,
          L = 0xe5d2aa,
          DK = 0x3b3128,
          LEAD = 0x8d8f8c,
          MAJ = [0x4d8f74, 0xd9b545];
        const a = [-50, 50, -20, 20],
          n = [-50, 50, -9, 9];
        mass(K, a, 0, 17, S);
        B.merlons(K, a, 17, L, { w: 1.4, h: 1.5 });
        mass(K, n, 17, 26, S);
        B.merlons(K, n, 26, L, { w: 1.4, h: 1.5 });
        wins(K, [-46, 46, -20, 20], 'f', 6.5, 15, 1, 13, 1.7, 5.6, { arch: 'pointed', frame: L, fw: 0.35 });
        wins(K, [-46, 20, -9, 9], 'f', 18.6, 25, 1, 9, 1.6, 4.4, { arch: 'pointed', frame: L, fw: 0.3 });
        K.ink(DK).slab(-50, 50, 13.6, 14.3, 20, 20.2);
        K.slab(-50, 50, 23.4, 24, 9, 9.2);
        // the portico: three pointed arches under a gable, a turret either side
        B.arcade(K, -25, 1, 27.5, 0, 14, 3, S, { pw: 2.2, ya: 12, th: 1.2, arch: 'pointed' });
        for (const x of [-25, -0.2]) K.ink(S).slab(x, x + 1.2, 0, 14, 20, 26.4, { skip: '-y' });
        K.ink(L).slab(-25.4, 1.4, 14, 15.2, 20, 27.9);
        B.roof(K, [-25, 1, 20, 27.6], 15.2, P.gable(6.2), S2, { gable: true, ridge: 'z', wall: L, ov: 0.3, ovg: 0.2 });
        for (const x of [-27, 3]) {
          mass(K, box(x, 25.6, 3.6, 3.6), 0, 24, S);
          pin(K, x, 25.6, 24, 3, 2, 5, L);
        }
        // small domes of coloured tiles over the aisle, the great dome over the crossing
        [-43, -35, 9, 17, 39].forEach((x, i) => {
          drum(K, x, 14, 17, 2.5, 1.7, 8, L);
          dome(K, x, 14, 18.7, 2.7, 2.9, 8, MAJ[i % 2], { m: 4 });
          K.ink(L).cyl([x, 21.4, 14], [x, 23.4, 14], 0.45, 0.2, 5);
        });
        drum(K, 28, 0, 26, 8.2, 11, 16, S);
        B.turned(
          K,
          28,
          0,
          37,
          [
            [8.2, 0],
            [9, 0.3],
            [9, 1.2],
            [8.4, 1.3],
          ],
          16,
          L,
          { caps: 'none' }
        );
        ring(16, 8.2 * Math.cos(Math.PI / 16), (x, z, t) => {
          if (z > -2)
            facing(K, 28 + x, 28, z, t, () =>
              B.win(K, 0, 0, 1.5, 6.5, { arch: 'round', frame: L, fw: 0.3, off: 0.15 })
            );
        });
        dome(K, 28, 0, 38.3, 8.5, 9.4, 16, LEAD, { m: 5 });
        drum(K, 28, 0, 47.5, 1.9, 3.8, 8, L);
        dome(K, 28, 0, 51.3, 2.1, 2, 8, LEAD, { m: 3 });
        K.ink(0xb9a15a, KIND.metal).cyl([28, 53.2, 0], [28, 55, 0], 0.16, 0.06, 4);
        // the four corner towers: square, thinner stage by stage
        for (const x of [-50, 50])
          for (const z of [-17, 17]) {
            mass(K, box(x, z, 6, 6), 0, 30, S);
            B.band(K, box(x, z, 6, 6), 30, 0.7, L, 0.35);
            mass(K, box(x, z, 5, 5), 30.7, 38.5, S);
            B.band(K, box(x, z, 5, 5), 38.5, 0.6, L, 0.3);
            mass(K, box(x, z, 4, 4), 39.1, 45, S);
            pin(K, x, z, 45, 3.2, 1.6, 5.4, L);
            if (z > 0) {
              for (const s of 'flr') {
                B.face(K, box(x, z, 5, 5), s, () => hole(K, 0, 32, 1.5, 5, 'pointed', 0.15, DK));
                B.face(K, box(x, z, 4, 4), s, () => hole(K, 0, 40, 1.2, 3.8, 'pointed', 0.15, DK));
              }
            }
          }
        drum(K, 50, 0, 0, 8, 22, 10, S);
        cone(K, 50, 0, 22, 8, 3, 10, S2);
        for (const z of [-13.5, 13.5]) drum(K, 50, z, 0, 4.6, 16, 8, S);
        // the bell tower across the street and the two arches to it
        const t = box(-73, 0, 13, 16),
          u = box(-73, 0, 10, 11);
        mass(K, t, 0, 30, S);
        B.band(K, t, 30, 0.9, L, 0.4);
        wins(K, t, 'fl', 8, 27, 2, 2, 1.6, 5, { arch: 'pointed', frame: L, fw: 0.3 });
        mass(K, u, 30.9, 41, S);
        B.band(K, u, 41, 0.7, L, 0.35);
        for (const s of 'flr')
          B.face(K, u, s, w => B.row(-w / 2, w / 2, 2, x => hole(K, x, 32.5, 1.8, 6.4, 'pointed', 0.15, DK)));
        for (const x of [-4, 4])
          for (const z of [-4.4, 4.4]) {
            mass(K, box(-73 + x, z, 2.4, 2.4), 41.7, 46, S);
            pin(K, -73 + x, z, 46, 2.2, 1, 4.4, L);
          }
        mass(K, box(-73, 0, 5, 5), 41.7, 49, S);
        pin(K, -73, 0, 49, 4.4, 1.6, 7.4, L);
        for (const z of [-11.5, 9.5]) LMK.archway(K, -66.5, -53, z, z + 2, 9, 16.5, 20.5, S, { pointed: true });
      }),
  });

  /* the Sagrada Família, Barcelona, from its Nativity front: 90 m long, 60 m across the transept, the nave 45 m;
     four bell towers on each front (98.4 and 107 m on the Nativity, 107.5 and 112 m on the Passion), four towers of
     the Evangelists 135 m, the Virgin's 138 m with its star, the tower of Jesus 172.5 m with its cross */
  LMK.def('barcelona', {
    city: 'Barcelona|ES',
    title: 'the Sagrada Família',
    h: 172.5,
    w: 94,
    budget: 7500,
    build: K => {
      const ST = 0xd0c5af,
        RF = 0xb9ae99,
        OLD = 0xa69677,
        PAS = 0xbfb299,
        DK = 0x2e2a26,
        YE = 0xdcb63e,
        RD = 0xb3452f,
        WH = 0xf3f1ea,
        CX = 13;
      const PR = [
        [1, 0],
        [0.96, 0.4],
        [0.84, 0.6],
        [0.6, 0.8],
        [0.36, 0.92],
        [0.24, 0.96],
      ];
      /* a tower like a spindle from y up to `top`, r0 at its foot, louvres up its middle (the side toward +z) */
      const spindle = (x, z, y, r0, top, col, n = 10) => {
        const h = (top - y) / 0.96;
        B.turned(
          K,
          x,
          z,
          y,
          PR.map(([k, t]) => [r0 * k, h * t]),
          n,
          col,
          { caps: 'none' }
        );
        for (const a of [1, 2])
          LMK.glazed(K, x, z, y + h * PR[a][1], y + h * PR[a + 1][1], r0 * PR[a][0], r0 * PR[a + 1][0], n / 2, 4.6, {
            mode: GLASS.dark,
            tint: DK,
            a1: Math.PI,
            off: 0.3,
            pw: 0.36,
            gap: 0.3,
          });
        return 0.24 * r0;
      };
      /* a bell tower's tip: a bulb of bright mosaic */
      const tip = (x, z, y, r, h) => {
        B.turned(
          K,
          x,
          z,
          y,
          [
            [r, 0],
            [r * 0.55, h * 0.42],
            [r * 1.25, h * 0.6],
            [r * 1.25, h * 0.76],
            [0, h],
          ],
          6,
          YE,
          { facet: true, caps: 'none' }
        );
        drum(K, x, z, y + h * 0.3, r * 0.95, h * 0.1, 6, RD);
      };
      // the nave with its aisles, the transept, the apse
      const np = [
        [-22.5, 0],
        [22.5, 0],
        [22.5, 30],
        [7.5, 34],
        [7.5, 45],
        [0, 49],
        [-7.5, 45],
        [-7.5, 34],
        [-22.5, 30],
      ];
      alongX(K, np, -47, CX + 12, j => (j === 0 ? false : K.ink([2, 4, 5, 7].includes(j) ? RF : ST)));
      K.ink(ST).cap(
        np.map(([z, y]) => [-47, y, z]),
        [-1, 0, 0]
      );
      const tp = [
        [CX - 15, 0],
        [CX + 15, 0],
        [CX + 15, 45],
        [CX, 49],
        [CX - 15, 45],
      ];
      alongZ(K, tp, -30, 30, j => (j === 0 ? false : K.ink(j === 2 || j === 3 ? RF : ST)));
      K.ink(OLD).cap(
        tp.map(([x, y]) => [x, y, 30]),
        [0, 0, 1]
      );
      K.ink(PAS).cap(
        tp.map(([x, y]) => [x, y, -30]),
        [0, 0, -1]
      );
      drum(K, 25, 0, 0, 22, 30, 12, ST);
      drum(K, 25, 0, 30, 10, 15, 12, ST);
      cone(K, 25, 0, 45, 10, 5, 12, RF);
      ring(
        12,
        22,
        (x, z) => {
          if (x > 4 && z > -4) pin(K, 25 + x * 0.96, z * 0.96, 30, 2.2, 6, 7, ST);
        },
        Math.PI / 12
      );
      wins(K, [-47, CX - 15, -22.5, 22.5], 'f', 4, 29, 2, 6, 3, 9.5, {
        arch: 'pointed',
        frame: RF,
        fw: 0.5,
        tint: 0x2a2440,
      });
      wins(K, [-47, CX - 15, -7.5, 7.5], 'f', 35.5, 44, 1, 6, 3, 7, { arch: 'pointed', tint: 0x2a2440 });
      for (let i = 0; i < 7; i++) {
        pin(K, -45 + i * 7.5, 22.3, 29.6, 1.8, 4, 5, ST);
        pin(K, -45 + i * 7.5, 7.3, 44.6, 1.6, 3, 5, ST);
      }
      // the Nativity front: three steep gables over the doors, a cypress on the middle one, four bell towers
      for (const [x, w, h1, h2, dw, dh] of [
        [CX, 9, 30, 46, 6, 14],
        [CX - 15.5, 6, 20, 33, 4.4, 10],
        [CX + 15.5, 6, 20, 33, 4.4, 10],
      ]) {
        K.ink(OLD).plate(
          [
            [x - w, 0],
            [x + w, 0],
            [x + w * 0.55, h1],
            [x, h2],
            [x - w * 0.55, h1],
          ],
          30,
          37.5
        );
        K.at([x, 0, 37.5], () => hole(K, 0, 0, dw, dh, 'pointed', 0.2, DK));
      }
      cone(K, CX, 34, 44, 2.5, 9.5, 6, 0x4f7a4a);
      [-19.5, -6.5, 6.5, 19.5].forEach((dx, i) => {
        const in2 = i === 1 || i === 2;
        tip(CX + dx, 33, (in2 ? 107 : 98.4) - 9, spindle(CX + dx, 33, 0, 4.7, (in2 ? 107 : 98.4) - 9, OLD), 9);
        tip(CX + dx, -33, (in2 ? 112 : 107.5) - 9, spindle(CX + dx, -33, 0, 4.7, (in2 ? 112 : 107.5) - 9, PAS), 9);
      });
      // the middle: the four Evangelists, the Virgin with her star, Jesus with the cross
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          const r = spindle(CX + sx * 11.5, sz * 11.5, 40, 6.4, 127.5, ST);
          tip(CX + sx * 11.5, sz * 11.5, 127.5, r, 7.5);
        }
      const rm = spindle(CX + 25, 0, 40, 7.6, 127, ST);
      drum(K, CX + 25, 0, 127, rm, 4.6, 8, WH);
      K.glass(GLASS.bright, 0, 0xf6f1d8);
      LMK.ball(K, CX + 25, 134.2, 0, 2.3, null, 8, 5);
      for (const d of [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 1, 0],
        [0, -1, 0],
        [0, 0, 1],
        [0, 0, -1],
      ])
        K.cyl(
          [CX + 25 + d[0] * 1.6, 134.2 + d[1] * 1.6, d[2] * 1.6],
          [CX + 25 + d[0] * 3.8, 134.2 + d[1] * 3.8, d[2] * 3.8],
          1,
          0.05,
          5,
          false
        );
      const rj = spindle(CX, 0, 40, 10.5, 155.5, ST, 12);
      K.ink(WH).slab(CX - 1.25, CX + 1.25, 155.5, 172.5, -1.25, 1.25, { skip: '-y' });
      K.slab(CX - 6.75, CX + 6.75, 163, 165.5, -1.25, 1.25);
      K.slab(CX - 1.25, CX + 1.25, 163, 165.5, -6.75, 6.75);
      drum(K, CX, 0, 153.5, rj + 0.6, 2, 8, WH);
    },
  });

  /* Madrid from the west: the Royal Palace — a square of 131 m, 33 m to its balustrade, a grey base under three
     storeys in a giant order of white stone — and south of it, across the Plaza de la Armería, the Almudena
     Cathedral: 102 m long, its two towers 60 m toward the palace, its slate dome 73 m to the cross */
  LMK.def('madrid', {
    city: 'Madrid|ES',
    title: 'the Royal Palace and the Almudena Cathedral',
    h: 73,
    w: 355.4,
    budget: 7000,
    build: K => {
      const W = 0xdedad0,
        W2 = 0xebe8de,
        G = 0xb5b1a6,
        SL = 0x4e5661,
        CW = 0xd3cfc3,
        DK = 0x38342f;
      // the palace: its west front of 21 bays, the pavilions at the corners and in the middle
      const p = [-177, -46, -65, 62];
      mass(K, p, 0, 9, G);
      mass(K, p, 9, 28.5, W);
      B.band(K, p, 28.5, 1.5, W2, 0.9);
      mass(K, [-176, -47, -64, 61], 30, 32.6, W2);
      for (const [x, w, d, top] of [
        [-164.5, 25, 3, 33.4],
        [-58.5, 25, 3, 33.4],
        [-111.5, 30, 2, 37],
      ]) {
        const q = [x - w / 2, x + w / 2, 30, 62 + d];
        mass(K, q, 0, 9, G);
        mass(K, q, 9, 28.5, W);
        B.band(K, q, 28.5, 1.5, W2, 0.9);
        mass(K, [q[0] + 0.5, q[1] - 0.5, 30, 62 + d - 0.5], 30, top, W2);
      }
      for (const [b, n, s] of [
        [[-152, -126.5, -65, 62], 4, 'f'],
        [[-96.5, -71, -65, 62], 4, 'f'],
        [[-177, -152, -65, 65], 4, 'f'],
        [[-71, -46, -65, 65], 4, 'f'],
        [[-126.5, -96.5, -65, 64], 5, 'f'],
        [[-177, -46, -65, 62], 19, 'r'],
      ])
        B.face(K, b, s, w => {
          B.row(-w / 2, w / 2, n, x => {
            B.win(K, x, 2.6, 2, 4.6, { off: 0.15 });
            B.win(K, x, 11, 2.1, 6, { frame: W2, fw: 0.4, off: 0.15 });
            B.win(K, x, 19.4, 2, 3, { off: 0.15 });
            B.win(K, x, 24, 2, 3, { off: 0.15 });
            K.ink(W2).rect(x - w / n / 2 - 0.5, 9, x - w / n / 2 + 0.5, 28.5, 0.2);
          });
          K.ink(W2).rect(w / 2 - 0.5, 9, w / 2, 28.5, 0.2);
        });
      // the wings either side of the Plaza de la Armería
      for (const z of [-62, 44]) {
        const q = [-46, 52, z, z + 18];
        mass(K, q, 0, 13, W);
        B.band(K, q, 13, 1, W2, 0.5);
        if (z > 0) wins(K, q, 'fr', 2.5, 11, 1, 13, 3, 7, { arch: 'round', frame: W2, fw: 0.4, side: 2 });
      }
      // the cathedral: nave and aisles under slate, the transept, the towers of its front toward the palace
      alongX(
        K,
        [
          [-19, 0],
          [19, 0],
          [19, 18],
          [9, 21],
          [9, 30],
          [0, 35],
          [-9, 30],
          [-9, 21],
          [-19, 18],
        ],
        80,
        159,
        j => (j === 0 ? false : K.ink([2, 4, 5, 7].includes(j) ? SL : CW))
      );
      wins(K, [90, 128, -19, 19], 'f', 5, 16, 1, 4, 2.4, 8, { arch: 'round', frame: W2, fw: 0.4 });
      wins(K, [90, 128, -9, 9], 'f', 22.5, 29, 1, 4, 2.2, 4.6, { arch: 'round' });
      const tp = [
        [128, 0],
        [146, 0],
        [146, 30],
        [137, 35],
        [128, 30],
      ];
      alongZ(K, tp, -34, 34, j => (j === 0 ? false : K.ink(j === 2 || j === 3 ? SL : CW)));
      K.ink(CW).cap(
        tp.map(([x, y]) => [x, y, 34]),
        [0, 0, 1]
      );
      K.at([137, 0, 34], () => {
        B.win(K, 0, 9, 5, 14, { arch: 'round', frame: W2, fw: 0.6, off: 0.2 });
        hole(K, 0, 0, 3.4, 6, 'round', 0.2, DK);
      });
      drum(K, 159, 0, 0, 19, 18, 12, CW);
      cone(K, 159, 0, 18, 19, 4, 12, SL);
      drum(K, 159, 0, 18, 9, 12, 12, CW);
      cone(K, 159, 0, 30, 9, 5, 12, SL);
      ring(12, 19, (x, z, a) => {
        if (z > 2 && x > -6)
          facing(K, 159 + x * 0.966, 5, z * 0.966, a, () => B.win(K, 0, 0, 2.2, 8, { arch: 'round', off: 0.2 }));
      });
      for (const z of [-14.5, 14.5]) {
        const t = box(82, z, 11, 11),
          u = box(82, z, 9.6, 9.6);
        mass(K, t, 0, 41, CW);
        B.band(K, t, 41, 1.2, W2, 0.5);
        mass(K, u, 42.2, 51.5, CW);
        B.band(K, u, 51.5, 0.9, W2, 0.4);
        for (const s of 'flr') {
          B.face(K, u, s, () => hole(K, 0, 43.4, 3, 6.6, 'round', 0.15, DK));
          B.face(K, t, s, w => {
            for (const y of [8, 19, 30]) B.win(K, 0, y, 2, 5, { arch: 'round', off: 0.15 });
          });
        }
        dome(K, 82, z, 52.4, 5.2, 4.6, 8, SL, { m: 4 });
        drum(K, 82, z, 56.8, 1.1, 1.6, 6, CW);
        K.ink(0xb9a15a, KIND.metal).cyl([82, 58.4, z], [82, 60, z], 0.2, 0.06, 4);
      }
      mass(K, [76, 88, -9, 9], 0, 34, CW);
      // the dome over the crossing: an eight-sided drum, slate, a lantern
      mass(K, box(137, 0, 21, 21), 30, 36, CW);
      drum(K, 137, 0, 36, 10.8, 12.5, 8, CW);
      B.turned(
        K,
        137,
        0,
        48.5,
        [
          [10.8, 0],
          [11.6, 0.3],
          [11.6, 1.2],
          [10.9, 1.3],
        ],
        8,
        W2,
        { facet: true, caps: 'none' }
      );
      ring(8, 10.8 * Math.cos(Math.PI / 8), (x, z, a) => {
        if (z > -2)
          facing(K, 137 + x, 38, z, a, () => B.win(K, 0, 0, 3, 8.5, { arch: 'round', frame: W2, fw: 0.4, off: 0.2 }));
      });
      ring(8, 11, (x, z) => pin(K, 137 + x, z, 48.6, 1, 1.2, 2.6, W2), Math.PI / 8);
      dome(K, 137, 0, 49.8, 10.9, 12.4, 8, SL, { facet: true, m: 5 });
      drum(K, 137, 0, 62, 2.4, 5.4, 8, CW);
      dome(K, 137, 0, 67.4, 2.6, 2.6, 8, SL, { m: 3 });
      K.ink(0xb9a15a, KIND.metal).cyl([137, 69.8, 0], [137, 73, 0], 0.25, 0.08, 4);
      K.slab(136.1, 137.9, 71.4, 71.75, -0.1, 0.1);
    },
  });

  /* the Giralda, Seville: 104.1 m to the head of its weathervane, 13.6 m square; the Almohad minaret of brick to
     51 m — panels of woven brickwork, windows with balconies up the middle —, then the belfry of 1568 in stages
     drawing in, the bronze Giraldillo on top; at its foot the east end of the cathedral */
  LMK.def('sevilla', {
    city: 'Sevilla|ES',
    title: 'the Giralda',
    h: 104.1,
    w: 67.4,
    budget: 5000,
    build: K =>
      K.at([26.2, 0, 0], () => {
        const BR = [0xd5b088, 1, RIB.y, 0.25],
          PAN = [0xbf9870, 0.9, RIB.x, 0.75],
          ST = 0xe8dec8,
          CS = 0xcdba9a,
          CS2 = 0xbba887,
          DK = 0x3a3028,
          BZ = 0x6a6748;
        const t = box(0, 0, 13.6, 13.6),
          bl = box(0, 0, 13, 13);
        mass(K, t, 0, 51, BR);
        for (const s of 'flr')
          B.face(K, t, s, () => {
            for (const [y0, y1] of [
              [25.5, 36.5],
              [39, 49.5],
            ])
              for (const x of [-4.3, 4.3]) K.ribs(...PAN).rect(x - 1.9, y0, x + 1.9, y1, 0.15);
            for (const y of [6, 14.5, 23, 31.5, 40.5]) {
              K.ink(ST).rect(-1.6, y - 0.7, 1.6, y + 5.2, 0.15);
              hole(K, 0, y, 1.5, 3.8, 'pointed', 0.3, DK);
              K.ink(ST).slab(-1.9, 1.9, y - 0.9, y - 0.4, 0, 0.9);
            }
          });
        B.band(K, t, 51, 1, ST, 0.5);
        mass(K, bl, 52, 63.5, ST);
        for (const s of 'flr')
          B.face(K, bl, s, () => {
            hole(K, 0, 53, 2.6, 8.6, 'round', 0.15, DK);
            for (const x of [-4.6, -2.5, 2.5, 4.6]) hole(K, x, 53, 1.3, 5.6, 'round', 0.15, DK);
          });
        B.band(K, bl, 63.5, 1.1, ST, 0.6);
        for (const x of [-5.8, 5.8])
          for (const z of [-5.8, 5.8]) {
            K.ink(BZ).cyl([x, 64.6, z], [x, 66.4, z], 0.7, 0.45, 6, false);
            cone(K, x, z, 66.4, 0.9, 2.2, 6, 0xd9cfb6);
          }
        mass(K, box(0, 0, 8.4, 8.4), 64.6, 73.5, ST);
        B.band(K, box(0, 0, 8.4, 8.4), 73.5, 0.8, ST, 0.5);
        for (const s of 'flr') B.face(K, box(0, 0, 8.4, 8.4), s, () => hole(K, 0, 65.6, 2.6, 6, 'round', 0.15, DK));
        mass(K, box(0, 0, 6.2, 6.2), 74.3, 80.5, ST);
        B.band(K, box(0, 0, 6.2, 6.2), 80.5, 0.6, ST, 0.4);
        for (const s of 'flr') B.face(K, box(0, 0, 6.2, 6.2), s, () => hole(K, 0, 75.2, 1.8, 4.2, 'round', 0.15, DK));
        drum(K, 0, 0, 81.1, 2.5, 6.4, 10, ST);
        B.turned(
          K,
          0,
          0,
          86.9,
          [
            [2.5, 0],
            [3, 0.2],
            [3, 0.7],
            [2.6, 0.8],
          ],
          10,
          ST,
          { caps: 'none' }
        );
        dome(K, 0, 0, 87.6, 2.7, 3.6, 10, ST, { m: 4 });
        // the Giraldillo: a figure of bronze on a ball, a shield in one hand, a palm in the other
        K.ink(BZ, KIND.metal);
        LMK.ball(K, 0, 92.2, 0, 1.3, null, 8, 5);
        K.cyl([0, 93.3, 0], [0, 96.5, 0], 0.5, 0.35, 6, false);
        LMK.figure(K, 0, 96.5, 0, 5.4, BZ, {
          arms: [
            [1, 0.3, 0],
            [-1, 0.5, 0],
          ],
        });
        K.ink(BZ).cyl([1.5, 97.6, 0], [1.5, 104.1, 0], 0.12, 0.08, 4);
        K.slab(1.5, 3.7, 99.4, 102.6, -0.08, 0.08);
        K.cyl([-1.7, 98.6, 0], [-2.3, 102.4, 0], 0.14, 0.05, 4);
        // the cathedral beside it: its east end, the Royal Chapel's round apse and dome
        const c = [-59.4, -6.8, -30, 3],
          c2 = [-59.4, -12, -30, -6];
        mass(K, c, 0, 26, CS);
        B.band(K, c, 25, 1, CS2, 0.3);
        mass(K, c2, 26, 37, CS);
        B.band(K, c2, 36, 1, CS2, 0.3);
        wins(K, [-59.4, -46, -30, 3], 'f', 5, 23, 1, 2, 2.4, 12, { arch: 'pointed', frame: CS2, fw: 0.4 });
        wins(K, [-20, -6.8, -30, 3], 'f', 5, 23, 1, 2, 2.4, 12, { arch: 'pointed', frame: CS2, fw: 0.4 });
        wins(K, c2, 'f', 28, 35, 1, 6, 2.2, 5.6, { arch: 'pointed' });
        for (let i = 0; i < 8; i++) {
          pin(K, -58.4 + i * 7.1, 2, 26, 1.5, 2.5, 5, CS);
          pin(K, -58.4 + i * 6.4, -7, 37, 1.5, 2.5, 5, CS);
        }
        drum(K, -33, 3, 0, 11, 29, 10, CS);
        ring(10, 11 * Math.cos(Math.PI / 10), (x, z, a) => {
          if (z > 1)
            facing(K, -33 + x, 9, 3 + z, a, () =>
              B.win(K, 0, 0, 2, 9, { arch: 'round', frame: CS2, fw: 0.4, off: 0.15 })
            );
        });
        B.turned(
          K,
          -33,
          3,
          29,
          [
            [11, 0],
            [11.6, 0.2],
            [11.6, 1.2],
            [9, 1.3],
          ],
          10,
          CS2,
          { caps: 'none' }
        );
        dome(K, -33, 3, 30.2, 9, 6.6, 10, CS, { m: 4 });
        drum(K, -33, 3, 36.6, 1.8, 3, 8, CS);
        dome(K, -33, 3, 39.6, 2, 1.8, 8, CS, { m: 3 });
      }),
  });

  /* the City of Arts and Sciences, Valencia, along the old river bed: the opera house (Palau de les Arts: 230 m
     long, 75 m high, a white helmet under a plume that springs from one end and arches over the whole of it), the
     Hemisfèric (an eye 100 m long and 26 m high: a white lid over glazed sides, the ball of its dome in the middle)
     and the science museum (41 m high; really 220 m long: 140 m of it here), a row of white ribs leaning over a
     glass front, their points over the roof. The three stand in shallow pools — here closer together than they
     really do (their true row is 750 m long), so that each can be told */
  LMK.def('valencia', {
    city: 'Valencia|ES',
    title: 'the City of Arts and Sciences',
    h: 75,
    w: 430,
    build: K => {
      const WH = 0xf4f3ee,
        SH = 0xdcdad2,
        GL = 0x2a4763,
        GM = 0x3f6080,
        PO = 0x6fb3c0,
        OX = -208,
        OL = 226,
        OZ = -8,
        HX = 62,
        HZ = 46,
        MX = 72,
        MZ = -20,
        BAYS = 14;
      const AD = [0, 6, 11, 16, 21, 26, 32, 40, 50, 62, 76, 90, 108, 130, 155, 180],
        A = AD.map(d => (d * Math.PI) / 180),
        NA = A.length - 1;
      /* a shell's ring at x: from its edge toward the camera over the top to the far edge (y0: its foot, out: that much proud of it) */
      const arc = (x, z0, hw, h, y0 = 0, out = 0) =>
        A.map(a => [
          x,
          y0 + (h + out - y0) * Math.sin(a) ** 0.85,
          z0 + (hw + out) * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.85,
        ]);
      /* a white shell through stations [[x, half-width, height, foot], …]; glazed(i, j): that cell is glass */
      const shell = (st, z0, glazed) =>
        K.loft(
          st.map(([x, hw, h, y0]) => ({ pts: arc(x, z0, hw, h, y0) })),
          {
            caps: 'both',
            crease: 40,
            cell: (i, j) =>
              j === NA
                ? st[i][3] + st[i + 1][3] > 0
                  ? K.ink(WH)
                  : false
                : glazed(i, j)
                  ? K.glass(GLASS.room, 0, GL)
                  : K.ink(WH),
          }
        );
      // the paving and the pools
      K.ink(SH).slab(-215, 215, 0, 0.5, -64, 86, { skip: '-y' });
      K.ink(PO).slab(-200, -28, 0.5, 1, 44, 82, { skip: '-y' });
      K.slab(-6, 132, 0.5, 1, 16, 84, { skip: '-y' });
      K.slab(132, 212, 0.5, 1, 18, 52, { skip: '-y' });
      // the opera house: its terraces, the helmet with an eye of glass down its side, its beak in the air, the plume
      const fy = s => 5.2 + 66.6 * Math.sin(Math.PI * 0.9 * s ** 0.75);
      const S = [
        0.02, 0.05, 0.09, 0.14, 0.2, 0.26, 0.32, 0.38, 0.44, 0.5, 0.56, 0.62, 0.68, 0.74, 0.79, 0.84, 0.89, 0.93, 0.965,
        0.99,
      ];
      const os = S.map(s => [
        OX + OL * s,
        43 * Math.sin(Math.PI * s) ** 0.6,
        fy(s) - 2 - 7 * Math.sin(Math.PI * s),
        Math.max(0, (s - 0.78) * 95),
      ]);
      /* a terrace's white edge across the glass: along the shell at ring point ja, from s0 to s1 of its length */
      const deck = (ja, s0, s1) =>
        LMK.sweep(
          K,
          os.filter((_, i) => S[i] >= s0 && S[i] <= s1).map(([x, hw, h, y0]) => arc(x, OZ, hw, h, y0, 0.3)[ja]),
          0.8,
          WH,
          3
        );
      mass(K, [OX - 4, OX + OL * 0.8, OZ - 48, OZ + 48], 0, 5, SH);
      shell(
        os,
        OZ,
        (i, j) => ((S[i] + S[i + 1]) / 2 - 0.45) ** 2 / 0.09 + ((AD[j] + AD[j + 1]) / 2 - 19) ** 2 / 169 < 1
      );
      deck(3, 0.14, 0.76);
      deck(5, 0.2, 0.7);
      K.ink(WH);
      LMK.sweep(
        K,
        LMK.path(24, u => [OX + OL * u, fy(u), OZ]),
        u => 5 - 3.8 * u,
        null,
        4
      );
      K.ink(WH).slab(OX + OL * 0.45 - 1.6, OX + OL * 0.45 + 1.6, fy(0.45) - 9.5, fy(0.45) - 1, OZ - 1.6, OZ + 1.6);
      // the Hemisfèric: the lid white, its sides glass between ribs, the ball looking out under it
      const hs = [-50, -44, -34, -22, -10, 0, 10, 22, 34, 44, 50].map(x => {
        const k = 1 - (x / 50) ** 2;
        return [HX + x, 1 + 24 * k ** 0.8, 1.2 + 24.8 * k ** 0.7, 0];
      });
      shell(hs, HZ, (i, j) => j < 6 && i > 0 && i < 9);
      for (const [x, hw, h] of hs.slice(1, -1))
        LMK.sweep(
          K,
          arc(x, HZ, hw, h, 0, 0.4)
            .slice(0, 8)
            .map(p => [p[0], Math.max(p[1], 0.8), p[2]]),
          0.6,
          WH,
          3
        );
      dome(K, HX, HZ + 14, 0, 15, 15, 12, WH);
      // the science museum: bay by bay a glass front under a white roof, and before every bay's edge a white rib that leans back from the ground to a point over the roof
      const mp = [
        [-30, 0],
        [8, 0],
        [4, 15],
        [0, 30],
        [-30, 34],
      ];
      for (let i = 0; i < BAYS; i++)
        alongX(
          K,
          mp.map(([z, y]) => [MZ + z, y]),
          MX + i * 10,
          MX + 10 + i * 10,
          j => (j === 0 ? false : j === 1 || j === 2 ? K.glass(GLASS.room, 0, GM) : K.ink(j === 3 ? WH : SH))
        );
      for (const s of [0, 1])
        K.ink(WH).cap(
          mp.map(([z, y]) => [MX + s * BAYS * 10, y, MZ + z]),
          [s * 2 - 1, 0, 0]
        );
      for (let i = 0; i <= BAYS; i++) {
        const x = MX + i * 10;
        K.ink(WH).loft(
          [
            {
              pts: [
                [x - 2.5, 0.2, MZ + 34],
                [x + 2.5, 0.2, MZ + 34],
                [x + 2.5, 0.2, MZ + 28],
                [x - 2.5, 0.2, MZ + 28],
              ],
            },
            {
              pts: [
                [x - 0.6, 41, MZ - 3],
                [x + 0.6, 41, MZ - 3],
                [x + 0.6, 33, MZ - 5],
                [x - 0.6, 33, MZ - 5],
              ],
            },
          ],
          { caps: 'both', crease: 1 }
        );
      }
    },
  });

  /* the Guggenheim Museum, Bilbao, from the river: about 226 m from its tower beyond the bridge to its west end;
     the atrium's "flower" of titanium 55 m over the water round a wall of glass, the long gallery (130 m, a fish's
     body) running east under the road bridge (its deck 23 m up, a red portal over it) to the tower, a bow of
     titanium toward the river, blocks of pale limestone at the west */
  LMK.def('bilbao', {
    city: 'Bilbao|ES',
    title: 'the Guggenheim Museum',
    h: 55,
    w: 226,
    build: K => {
      const TI = 0xe3ddcd,
        TD = 0xd0c9b7,
        LS = 0xe3d3ae,
        FR = 0xe2e5e3,
        GL = 0x2b3d4a,
        GN = 0x7c9a86,
        RED = 0xb8352a;
      /* a ring a by b about (x, z) at y, turned by `rot`, its +a end `tilt` higher than its middle; pw 0.6: a rounded square, 1: an ellipse, 1.4: pointed at its ends (a bow) */
      const ringOf = ([y, x, z, a, b, rot, tilt = 0], pw, n) =>
        Array.from({ length: n }, (_, j) => {
          const t = (j / n) * TAU,
            c = Math.cos(t),
            s = Math.sin(t),
            u = Math.sign(c) * Math.abs(c) ** pw,
            ex = a * u,
            ez = b * Math.sign(s) * Math.abs(s) ** pw;
          return [
            x + ex * Math.cos(rot) - ez * Math.sin(rot),
            y + tilt * u,
            z + ex * Math.sin(rot) + ez * Math.cos(rot),
          ];
        });
      /* a volume of titanium standing up, leaning and turning as it rises: st [[y, x, z, a, b, turn, tilt], …]; its top a sheared ridge, not a point */
      /* the stations between: every span halved, smoothly (Catmull-Rom on each number) */
      const fine = st =>
        st.flatMap((r, i) =>
          i === st.length - 1
            ? [r]
            : [
                r,
                Array.from({ length: 7 }, (_, k) => {
                  const v = j => st[Math.max(0, Math.min(st.length - 1, j))][k] ?? 0;
                  return 0.5 * (v(i) + v(i + 1)) + 0.0625 * (v(i) + v(i + 1) - v(i - 1) - v(i + 2));
                }),
              ]
        );
      const leaf = (st, col = TI, pw = 0.6, n = 12) =>
        K.ink(col).loft(
          fine(st).map(r => ({ pts: ringOf(r, pw, n) })),
          { caps: 'front', crease: 50 }
        );
      /* a hull of titanium lying along the river: st [[x, z, half-width, height, lean, foot], …] */
      const hull = (st, col = TI) =>
        K.ink(col).loft(
          fine(st).map(([x, z, w, h, l = 0, y0 = 0]) => ({
            pts: [
              [0, -1],
              [0, 1],
              [0.5, 1.06],
              [0.88, 0.76],
              [1, 0.15],
              [0.94, -0.5],
              [0.6, -1],
            ].map(([v, u]) => [x, y0 + v * h, z + u * w + l * v]),
          })),
          { caps: 'both', crease: 50 }
        );
      // the long gallery: a fish's body along the river, a second back behind the first
      hull([
        [-104, 4, 3, 8],
        [-99, 4, 9, 15],
        [-90, 4, 11, 16, 1],
        [-78, 4, 12, 17, 1],
        [-66, 4, 13, 20, 1],
        [-54, 4, 14, 22, 1],
        [-42, 4, 14.5, 23, 1],
        [-30, 4, 15, 25, 1],
        [-18, 4, 15, 27, 1],
        [-8, 4, 13, 26, 0],
        [-2, 4, 8, 20],
      ]);
      hull(
        [
          [-66, -8, 5, 16],
          [-56, -8, 11, 26, -2],
          [-42, -8, 12, 29, -2],
          [-28, -8, 12, 31, -2],
          [-14, -8, 10, 31, 0],
          [-6, -8, 5, 22],
        ],
        TD
      );
      // the road bridge over it and the red portal at its end
      K.ink(GN).slab(-100, -80, 21.5, 24, -40, 32);
      mass(K, box(-90, -34, 14, 3), 0, 21.5, 0xb9b6ad);
      mass(K, box(-101.2, 29.5, 2.4, 3), 0, 40, RED);
      mass(K, box(-78.8, 29.5, 2.4, 3), 0, 40, RED);
      LMK.archway(K, -100, -80, 28, 31, 28, 35.5, 40, RED);
      // the tower beyond the bridge: two slabs of stone, a leaf of titanium between them
      mass(K, box(-111, 0, 5, 10), 0, 46, LS, { t: [0.6, 1] });
      mass(K, box(-106, 3, 3.6, 8), 0, 40, LS);
      leaf(
        [
          [8, -108.6, 2, 3, 3, 0.2],
          [24, -108.3, 2, 3.2, 3, 0.5],
          [40, -108, 2, 2.2, 2, 0.9],
          [48, -107.8, 2, 0.8, 0.7, 1],
        ],
        TI,
        0.6,
        6
      );
      // the atrium: a crystal of glass between piers of stone
      const gs = [
          [0, 9, 15, 9, 7, 0],
          [13, 9.5, 15.5, 9, 7, 0.08],
          [26, 10, 15, 8.5, 6.5, 0.16],
          [39, 10, 14, 7.5, 5.5, 0.24],
        ],
        bars = gs.map(([y, x, z, a, b, rot]) =>
          ringOf([Math.max(y, 0.4), x, z, a + 0.2, b + 0.2, rot], 0.7, 10).slice(0, 6)
        );
      K.loft(
        gs.map(r => ({ pts: ringOf(r, 0.7, 10) })),
        { caps: 'front', crease: 1, cell: (i, j) => (j < 5 ? K.glass(GLASS.room, 0, GL) : K.ink(FR)) }
      );
      for (let j = 0; j < 6; j++)
        LMK.sweep(
          K,
          bars.map(r => r[j]),
          0.3,
          FR,
          3
        );
      for (const r of bars.slice(1)) LMK.sweep(K, r, 0.3, FR, 3);
      mass(K, [-4, 1, 4, 19], 0, 36, LS);
      mass(K, [18, 22, 6, 18], 0, 28, LS);
      // the flower: volumes of titanium rising and turning round and over it, their tops sheared
      leaf([
        [0, 8, -6, 14, 11, 0.2],
        [20, 9, -6, 15, 11, 0.3],
        [38, 11, -5, 13, 8, 0.5],
        [48, 13, -4, 11, 4, 0.7, 4],
        [51, 14, -3.5, 10, 1.2, 0.8, 4],
      ]);
      leaf([
        [0, -12, 9, 9, 8, 0.3],
        [14, -13, 10, 10, 8, 0.5],
        [28, -16, 11, 9, 5.5, 0.8],
        [37, -19, 12, 8, 2.5, 1, 3],
        [40, -20, 12.3, 7.5, 1, 1.05, 3.5],
      ]);
      leaf([
        [0, 28, 9, 10, 9, -0.2],
        [14, 29, 10, 11, 9, -0.4],
        [28, 31, 12, 10, 6, -0.65],
        [39, 33, 14, 9, 3, -0.9, -3],
        [43, 34, 14.5, 8.5, 1, -0.95, -3.5],
      ]);
      leaf(
        [
          [28, 7, 5, 9, 7, 0],
          [38, 6, 8, 9, 6, -0.3],
          [46, 4, 10, 8, 3.5, -0.6, -2],
          [49, 3, 11, 7.5, 1, -0.7, -2.5],
        ],
        TD
      );
      leaf(
        [
          [0, -6, -12, 10, 8, 0.1],
          [20, -8, -12, 11, 9, 0.3],
          [36, -11, -11, 11, 8, 0.55],
          [45, -13, -10, 10, 7, 0.75, 3],
        ],
        TD
      );
      leaf(
        [
          [0, 26, -10, 10, 8, -0.1],
          [18, 28, -10, 11, 9, -0.3],
          [32, 31, -9, 11, 8, -0.5],
          [41, 33, -8, 10, 6.5, -0.7, -3],
        ],
        TD
      );
      leaf(
        [
          [0, -22, 16, 8, 6, 0.4],
          [10, -23, 17, 9, 6.5, 0.55],
          [20, -25, 18, 8.5, 4, 0.75, 2],
          [27, -27, 18.5, 8, 1, 0.9, 3],
        ],
        TD
      );
      // the bow toward the river: its ridge rises and hangs out over the water
      leaf(
        [
          [0, 47, 16, 15, 8, 1.57],
          [12, 47, 19, 16, 8.5, 1.57],
          [24, 47.5, 24, 15, 7, 1.6],
          [32, 48, 28, 14, 4, 1.62, 3],
          [36, 48, 30, 13.5, 1, 1.62, 4],
        ],
        TI,
        1.4
      );
      // the west: blocks of limestone, titanium over, behind and before them
      K.at([74, 0, -6, 0.1], () => {
        const b = box(0, 0, 44, 28);
        mass(K, b, 0, 22, LS);
        wins(K, b, 'f', 9, 18, 1, 3, 3.2, 4.5, {});
      });
      K.at([99, 0, 8, -0.08], () => {
        const b = box(0, 0, 24, 24);
        mass(K, b, 0, 15, LS);
        wins(K, b, 'fr', 6, 12, 1, 2, 3, 3.6, {});
      });
      leaf(
        [
          [18, 72, -8, 14, 9, 0.15],
          [28, 71, -8, 14, 8, 0.3],
          [35, 69, -7, 12, 4, 0.5, 2],
          [38, 68, -7, 11, 1, 0.55, 2.5],
        ],
        TD
      );
      leaf([
        [0, 90, -22, 12, 8, 0.2],
        [16, 88, -22, 13, 8, 0.4],
        [28, 85, -21, 11, 5, 0.6, 2],
        [33, 84, -21, 10, 1, 0.65, 3],
      ]);
      hull([
        [50, 24, 3, 6],
        [58, 25, 7, 11, 1],
        [72, 26, 8, 13, 2],
        [86, 25, 7, 11, 1],
        [96, 23, 3, 6],
      ]);
    },
  });

  /* the Mosque-Cathedral of Córdoba from the river at its south: a walled rectangle of 130 m by 180 m, walls of
     some 10 m with buttress towers and merlons, nineteen tiled roofs side by side over the prayer hall, the
     cathedral's crossing risen through its middle, the bell tower of 54 m at the far wall of the court */
  LMK.def('cordoba', {
    city: 'Córdoba|ES',
    title: 'the Mosque-Cathedral of Córdoba',
    h: 54,
    w: 133.4,
    budget: 5000,
    build: K => {
      const S = [0xd4bc8e, 0.9, RIB.y, 0.2],
        S1 = 0xd4bc8e,
        L = 0xe3d4b0,
        TX = [0xb7643f, 0.9, RIB.x, 0.5],
        TZ = [0xb7643f, 0.9, RIB.z, 0.5],
        DK = 0x3a3028,
        RW = [0xb5493a, 0.5, RIB.x, 1];
      // the hall under its row of roofs, the court's walls behind
      const hall = [-65, 65, -25, 90],
        bw = 126 / 19;
      mass(K, hall, 0, 10.6, S);
      B.merlons(K, hall, 10.6, S1, { w: 1, h: 1.3 });
      for (const [x0, x1, z0, z1] of [
        [-65, -63, -90, -25],
        [63, 65, -90, -25],
        [-65, 65, -90, -88],
      ])
        mass(K, [x0, x1, z0, z1], 0, 10.6, S);
      const zz = [
        [-63, 10.5],
        [63, 10.5],
        [63, 11],
      ];
      for (let b = 18; b >= 0; b--) zz.push([-63 + (b + 0.5) * bw, 13.6], [-63 + b * bw, 11]);
      alongZ(K, zz, -24, 88, j => (j === 0 ? false : ink(K, TX)));
      for (let b = 0; b < 19; b++)
        K.ink(L).poly(
          [
            [-63 + b * bw, 11],
            [-63 + (b + 1) * bw, 11],
            [-63 + (b + 0.5) * bw, 13.6],
          ],
          88
        );
      for (let i = 0; i < 10; i++)
        K.ink(S1).slab(-63 + i * 14 - 2, -63 + i * 14 + 2, 0, 13.4, 89, 91.6, { skip: '-y' });
      for (let i = 0; i < 11; i++)
        for (const s of [-1, 1])
          K.ink(S1).slab(
            Math.min(s * 64, s * 66.6),
            Math.max(s * 64, s * 66.6),
            0,
            13.4,
            -84 + i * 16.8 - 2,
            -84 + i * 16.8 + 2,
            { skip: '-y' }
          );
      // its doors: horseshoe arches under red and white stones
      B.face(K, hall, 'r', w =>
        B.row(-w / 2 + 12, w / 2 - 9, 5, x => {
          K.ink(L).rect(x - 3.2, 0, x + 3.2, 9.4, 0.15);
          K.ribs(...RW).poly(B.outline(x, 0.9, 3.6, 6.4, 'round', 0.9), 0.3);
          hole(K, x, 0, 3.6, 7.3, 'round', 0.45, DK);
        })
      );
      B.face(K, hall, 'f', w => {
        for (const x of [-49, -21, 7, 35]) {
          K.ink(L).rect(x - 2.2, 3, x + 2.2, 9.4, 0.15);
          hole(K, x, 4.5, 1.6, 3.2, 'round', 0.3, DK);
        }
      });
      // the cathedral in the middle of it: nave and transept, the crossing's lantern
      const nv = [-28, 28, 22, 38],
        tr = [-8, 8, 4, 56];
      B.walls(K, nv, 10.5, 27, L);
      B.roof(K, nv, 27, P.gable(5), TZ, { gable: true, ridge: 'x', wall: L, ov: 0.4 });
      B.walls(K, tr, 10.5, 27, L);
      B.roof(K, tr, 27, P.gable(5), TX, { gable: true, ridge: 'z', wall: L, ov: 0.4 });
      wins(K, nv, 'f', 16, 26, 1, 8, 1.8, 6.5, { arch: 'pointed', frame: S1, fw: 0.3 });
      B.face(K, tr, 'f', () => B.win(K, 0, 15, 3.4, 9, { arch: 'pointed', frame: S1, fw: 0.4, off: 0.15 }));
      for (const x of [-28, -18, -8, 8, 18, 28]) {
        K.ink(L).slab(x - 0.9, x + 0.9, 10.5, 28, 38, 40.5);
        pin(K, x, 39.3, 28, 1.6, 1.5, 4, L);
      }
      mass(K, box(0, 30, 15, 15), 27, 35.4, L);
      LMK.pyramid(K, 0, 30, 35.4, 16.4, 4.6, TX);
      drum(K, 0, 30, 39, 1.6, 2.6, 8, L);
      cone(K, 0, 30, 41.6, 1.9, 2.4, 8, 0xb7643f);
      // the bell tower: the old minaret cased in stone, a belfry in stages, the archangel on top
      const tx = -22,
        tz = -88,
        t1 = box(tx, tz, 12, 12),
        t2 = box(tx, tz, 10.2, 10.2),
        t3 = box(tx, tz, 7.6, 7.6);
      mass(K, t1, 0, 22, S);
      B.band(K, t1, 22, 0.9, L, 0.5);
      mass(K, t2, 22.9, 33.6, S1);
      B.band(K, t2, 33.6, 0.9, L, 0.5);
      mass(K, t3, 34.5, 41.6, S1);
      B.band(K, t3, 41.6, 0.8, L, 0.45);
      for (const s of 'flr') {
        B.face(K, t2, s, () => {
          for (const x of [-3, 0, 3]) hole(K, x, 24.4, 1.7, x ? 5.4 : 7, 'round', 0.15, DK);
        });
        B.face(K, t3, s, () => hole(K, 0, 35.4, 2.2, 4.6, 'round', 0.15, DK));
        B.face(K, t1, s, () => {
          for (const y of [7, 14]) hole(K, 0, y, 1.2, 2.6, 'round', 0.15, DK);
        });
      }
      drum(K, tx, tz, 42.4, 3, 5.4, 8, L);
      dome(K, tx, tz, 47.8, 3.3, 3, 8, L, { m: 4 });
      K.ink(0xd0a440, KIND.metal).cyl([tx, 50.6, tz], [tx, 54, tz], 0.5, 0.12, 5);
    },
  });

  /* the Basilica of Our Lady of the Pillar, Zaragoza: 130 m by 67 m of brick; four corner towers of 98 m, eleven
     domes — the great one in the middle (about 80 m to its cross), two on the long axis, eight small ones — tiled
     in green, yellow, blue and white */
  LMK.def('zaragoza', {
    city: 'Zaragoza|ES',
    title: 'the Basilica of Our Lady of the Pillar',
    h: 98,
    w: 131.6,
    budget: 7000,
    build: K => {
      const BR = [0xc79e70, 0.8, RIB.y, 0.2],
        B1 = 0xc79e70,
        ST = 0xe2d5b6,
        TILE = [0xb9683f, 0.8, RIB.z, 0.4],
        SLATE = 0x59606a,
        DK = 0x3a3028,
        T4 = [0x2f7d6a, 0xe2c044, 0x2c5fa0, 0xf0ece0];
      /* a dome of glazed tiles laid in bands that wind round it */
      const tiled = (x, z, y, r, h, n, m) =>
        K.loft(
          Array.from({ length: m + 1 }, (_, i) => {
            const t = ((i / m) * Math.PI) / 2,
              q = Math.max(0.04, r * Math.cos(t));
            return {
              pts: Array.from({ length: n }, (_, j) => [
                x + q * Math.cos((j / n) * TAU),
                y + h * Math.sin(t),
                z + q * Math.sin((j / n) * TAU),
              ]),
            };
          }),
          { crease: 40, cell: (i, j) => K.ink(T4[(i + j) % 4]) }
        );
      const lantern = (x, z, y, r) => {
        drum(K, x, z, y, r, r * 2.6, 8, ST);
        dome(K, x, z, y + r * 2.6, r * 1.15, r * 1.3, 8, T4[0], { m: 3 });
        K.ink(0xd0a440, KIND.metal).cyl([x, y + r * 3.8, z], [x, y + r * 5.6, z], 0.14, 0.05, 4, false);
      };
      const a = [-65, 65, -33.5, 33.5],
        n = [-60, 60, -22, 22];
      mass(K, a, 0, 21, BR);
      B.band(K, a, 21, 1.2, ST, 0.5);
      mass(K, n, 22.2, 30, BR);
      B.band(K, n, 30, 1, ST, 0.4);
      B.roof(
        K,
        n,
        31,
        [
          [0, 0],
          [1, 4],
        ],
        TILE,
        { ov: 0 }
      );
      wins(K, [-52, 52, -33.5, 33.5], 'f', 4.5, 20, 2, 12, 2.2, 5, { arch: 'round', frame: ST, fw: 0.4 });
      wins(K, [-52, 52, -22, 22], 'f', 23.6, 29.4, 1, 12, 2, 3.6, { arch: 'round' });
      B.face(K, [-52, 52, -33.5, 33.5], 'f', w => {
        B.row(-w / 2, w / 2, 12, x => K.ink(ST).rect(x - w / 24 - 0.45, 0, x - w / 24 + 0.45, 21, 0.2));
        for (const x of [-26, 26]) {
          K.ink(ST).rect(x - 4, 0, x + 4, 15, 0.3);
          K.poly(
            [
              [x - 4.6, 15],
              [x + 4.6, 15],
              [x, 18.4],
            ],
            0.3
          );
          hole(K, x, 0, 3.6, 9, 'round', 0.45, DK);
        }
      });
      // the domes
      for (const x of [-45, -15, 15, 45])
        for (const z of [-14, 14]) {
          drum(K, x, z, 31, 4.7, 3.4, 8, BR);
          tiled(x, z, 34.4, 5.1, 5.4, 8, 4);
          lantern(x, z, 39.6, 0.9);
        }
      for (const x of [-30, 30]) {
        drum(K, x, 0, 31, 7, 6.6, 12, BR);
        tiled(x, 0, 37.6, 7.5, 8, 12, 5);
        lantern(x, 0, 45.4, 1.2);
      }
      drum(K, 0, 0, 31, 12, 17, 16, BR);
      B.turned(
        K,
        0,
        0,
        48,
        [
          [12, 0],
          [12.9, 0.3],
          [12.9, 1.2],
          [12.2, 1.3],
        ],
        16,
        ST,
        { caps: 'none' }
      );
      ring(16, 12 * Math.cos(Math.PI / 16), (x, z, t) => {
        if (z > -2)
          facing(K, x, 37, z, t, () => B.win(K, 0, 0, 2, 8, { arch: 'round', frame: ST, fw: 0.35, off: 0.15 }));
      });
      tiled(0, 0, 49.3, 12.2, 15, 16, 6);
      lantern(0, 0, 64, 2.4);
      K.ink(0xd0a440, KIND.metal).cyl([0, 76, 0], [0, 80, 0], 0.18, 0.08, 4, false);
      // the four towers: a square shaft of brick, two eight-sided stages, a slate cupola
      for (const x of [-59.5, 59.5])
        for (const z of [-28, 28]) {
          const t = box(x, z, 11, 11);
          mass(K, t, 0, 56, BR);
          B.band(K, t, 56, 1.2, ST, 0.6);
          B.corners(K, t, 0, 56, ST, 0.8, 0.2);
          drum(K, x, z, 57.2, 5, 12, 8, B1);
          B.turned(
            K,
            x,
            z,
            69.2,
            [
              [5, 0],
              [5.6, 0.2],
              [5.6, 1],
              [4, 1.1],
            ],
            8,
            ST,
            { caps: 'none' }
          );
          drum(K, x, z, 70.2, 3.8, 9, 8, B1);
          B.turned(
            K,
            x,
            z,
            79.2,
            [
              [3.8, 0],
              [4.4, 0.2],
              [4.4, 0.9],
              [3.9, 1],
            ],
            8,
            ST,
            { caps: 'none' }
          );
          B.turned(
            K,
            x,
            z,
            80.1,
            [
              [4, 0],
              [3.6, 2.2],
              [2.2, 5],
              [1.4, 6],
              [1.4, 9],
              [1.9, 9.6],
              [0.9, 12],
              [0.15, 15.4],
            ],
            8,
            SLATE
          );
          K.ink(0xd0a440, KIND.metal).cyl([x, 95.4, z], [x, 98, z], 0.14, 0.05, 4, false);
          if (z > 0) {
            for (const s of 'flr')
              B.face(K, t, s, () => {
                for (const y of [28, 40, 49]) hole(K, 0, y, 1.6, 3.6, 'round', 0.15, DK);
              });
            ring(8, 5 * Math.cos(Math.PI / 8), (dx, dz, q) => {
              if (dz > -1) {
                facing(K, x + dx, 59, z + dz, q, () => hole(K, 0, 0, 1.6, 7.5, 'round', 0.15, DK));
                facing(K, x + dx * 0.76, 71.4, z + dz * 0.76, q, () => hole(K, 0, 0, 1.3, 5.6, 'round', 0.15, DK));
              }
            });
          }
        }
    },
  });

  /* Palma Cathedral (La Seu) from the sea at its south: 121 m long and 55 m wide, the nave 44 m inside; a wall of
     tall buttresses and pinnacles, the Mirador door between two of them, the great rose of 13 m over the lower
     royal chapel at the east, two slim spired turrets on the west front (about 62 m: read off photographs), the
     square bell tower of 48 m at the far side */
  LMK.def('palma', {
    city: 'Palma|ES',
    title: 'Palma Cathedral (La Seu)',
    h: 62,
    w: 121.4,
    budget: 6000,
    build: K => {
      const S = 0xdcc393,
        S2 = 0xc6ab7b,
        RF = 0xcdb586,
        DK = 0x3a3028,
        np = [
          [-27.5, 0],
          [27.5, 0],
          [27.5, 20],
          [21, 22],
          [21, 30],
          [10, 33],
          [10, 45],
          [0, 48],
          [-10, 45],
          [-10, 33],
          [-21, 30],
          [-21, 22],
          [-27.5, 20],
        ];
      alongX(K, np, -57, 48, j => (j === 0 ? false : K.ink([2, 4, 6, 7, 9, 11].includes(j) ? RF : S)));
      K.ink(S).cap(
        np.map(([z, y]) => [48, y, z]),
        [1, 0, 0]
      );
      facing(K, 48, 0, 0, 0, () => {
        K.ink(S2).circ(0, 38.5, 6.6, 0.15, 16);
        K.glass(GLASS.room, 32, 0x3a2a48).circ(0, 38.5, 5.7, 0.3, 16);
      });
      // the buttresses: great fins with a pinnacle at each end, lesser ones between them
      for (let i = 0; i < 10; i++) {
        const x = -51.5 + i * 11;
        K.ink(S).slab(x - 1.5, x + 1.5, 0, 34, 9, 29.6, { skip: '-y' });
        pin(K, x, 28, 34, 2.6, 3, 6.5, S);
        pin(K, x, 11, 45, 2.2, 2.5, 5.5, S);
        if (i < 9 && i !== 3) {
          K.ink(S).slab(x + 4.6, x + 6.4, 0, 24.5, 25, 29.2, { skip: '-y' });
          pin(K, x + 5.5, 28.2, 24.5, 1.7, 2, 4.5, S);
        }
        if (i < 9) {
          K.at([x + 5.5, 0, 21], () =>
            B.win(K, -2.6, 23, 1.2, 5.6, { arch: 'pointed', off: 0.15 }).poly(
              B.outline(2.6, 23, 1.2, 5.6, 'pointed'),
              0.16
            )
          );
          K.at([x + 5.5, 0, 10], () => {
            K.ink(S2).circ(0, 39.5, 2.3, 0.15, 10);
            K.glass(GLASS.room, 37, 0x3a2a48).circ(0, 39.5, 1.8, 0.3, 10);
          });
          if (i !== 3) K.at([x + 2.7, 0, 27.5], () => B.win(K, 0, 6, 1.3, 8, { arch: 'pointed', off: 0.15 }));
        }
      }
      // the Mirador door
      K.at([-13, 0, 29.6], () => {
        K.ink(S2).plate(B.outline(0, 0, 8.4, 17.5, 'pointed'), -2.1, 0);
        hole(K, 0, 0, 5.4, 13, 'pointed', 0.2, DK);
      });
      // the east end: the royal chapel and the two lesser apses
      const rc = [48, 60.5, -9, 9];
      mass(K, rc, 0, 34, S);
      mass(K, [48, 59.5, -8, 8], 34, 36, RF, { t: [3, 3] });
      wins(K, rc, 'fr', 8, 30, 1, 2, 1.5, 16, { arch: 'pointed', side: 3 });
      for (const z of [-9, 9]) {
        K.ink(S).slab(58.4, 60.7, 0, 35, z - 1.1, z + 1.1, { skip: '-y' });
        pin(K, 59.5, z, 35, 2, 2, 5, S);
      }
      for (const s of [-1, 1]) {
        const q = [48, 55, Math.min(s * 9, s * 21), Math.max(s * 9, s * 21)];
        mass(K, q, 0, 24, S);
        if (s > 0) wins(K, q, 'fr', 6, 22, 1, 1, 1.4, 11, { arch: 'pointed' });
      }
      // the west front and its turrets, the bell tower behind
      mass(K, [-60.5, -57, -27.5, 27.5], 0, 40, S);
      mass(K, [-60.5, -57, -10, 10], 40, 50, S, { t: [0, 7] });
      for (const z of [-12, 12]) {
        drum(K, -57.9, z, 0, 2.7, 50, 8, S);
        cone(K, -57.9, z, 50, 2.9, 12, 8, S2);
      }
      for (const z of [-26, 26]) {
        drum(K, -58.2, z, 0, 2.2, 35, 8, S);
        cone(K, -58.2, z, 35, 2.4, 8, 8, S2);
      }
      const bt = box(-22, -33, 11, 11);
      mass(K, bt, 0, 46.4, S);
      B.merlons(K, bt, 46.4, S2, { w: 0.9, h: 1.4 });
      for (const y of [16, 27, 38]) B.band(K, bt, y, 0.6, S2, 0.3);
    },
  });

  /* Belém Tower, Lisbon, seen along its bank: the tower 30 m high on a square of 12 m, before it the six-sided
     bastion 40 m long over all with its gun ports; shield-shaped merlons, round look-outs under ribbed domes at
     every corner, a loggia toward the river; white stone */
  LMK.def('lisbon', {
    city: 'Lisbon|PT',
    title: 'Belém Tower',
    h: 30,
    w: 42.8,
    build: K =>
      K.at([-7.1, 0, 0], () => {
        const S = 0xe9e3d3,
          S2 = 0xd2cab7,
          DK = 0x38322c;
        /* a look-out: a round turret on its corbel under a ribbed dome, its floor at y */
        const bart = (x, z, y, r = 1.2) => {
          B.turned(
            K,
            x,
            z,
            y - 1.8,
            [
              [0.3, 0],
              [r, 1.7],
              [r, 4.4],
              [r * 1.15, 4.5],
              [r * 1.15, 4.8],
            ],
            8,
            S,
            { caps: 'none' }
          );
          dome(K, x, z, y + 3, r * 1.15, 1.7, 8, S2, { facet: true, m: 3 });
          K.ink(S2).cyl([x, y + 4.6, z], [x, y + 5.3, z], 0.12, 0.04, 4, false);
        };
        // the bastion: its wall, the merlons and the gun ports along what is seen of it
        const hex = [
          [-0.5, -10.5],
          [17, -10.5],
          [27, 0],
          [17, 10.5],
          [-0.5, 10.5],
        ];
        K.ink(S).loft(
          [0, 7.4].map(y => ({ pts: hex.map(([x, z]) => [x, y, z]) })),
          { caps: 'front', crease: 1 }
        );
        for (const [a, b] of [
          [hex[4], hex[3]],
          [hex[3], hex[2]],
          [hex[2], hex[1]],
        ]) {
          const L = Math.hypot(b[0] - a[0], b[1] - a[1]),
            n = Math.round(L / 2.3),
            t = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2;
          for (let k = 0; k < n; k++) {
            const u = (k + 0.5) / n;
            facing(K, a[0] + (b[0] - a[0]) * u, 0, a[1] + (b[1] - a[1]) * u, t, () => {
              K.ink(S).slab(-0.6, 0.6, 7.4, 8.9, -0.5, 0, { t: [0.2, 0] });
              if (k % 2) hole(K, 0, 2.2, 1.3, 1.5, 'round', 0.15, DK);
              K.ink(S2).rect(-L / n / 2, 5.6, L / n / 2, 6, 0.15);
            });
          }
        }
        for (const [x, z] of [
          [17, 10.5],
          [27, 0],
          [17, -10.5],
          [6, 10.5],
          [6, -10.5],
        ])
          bart(x, z, 7.4);
        // the tower: four storeys, the gallery round its head, a smaller storey on top
        const t = box(-6.5, 0, 12, 12),
          g = box(-6.5, 0, 13.6, 13.6),
          u = box(-6.5, 0, 8.8, 8.8);
        mass(K, t, 0, 20.4, S);
        B.turned(
          K,
          -6.5,
          0,
          19,
          [
            [6 * Math.SQRT2, 0],
            [6.8 * Math.SQRT2, 1.4],
          ],
          4,
          S2,
          { facet: true, caps: 'none' }
        );
        mass(K, g, 20.4, 22.4, S);
        B.merlons(K, g, 22.4, S, { w: 0.8, h: 1.1 });
        mass(K, u, 22.4, 27.2, S);
        B.merlons(K, u, 27.2, S, { w: 0.7, h: 1 });
        for (const sx of [-1, 1])
          for (const sz of [-1, 1]) {
            bart(-6.5 + sx * 6.4, sz * 6.4, 21.4);
            pin(K, -6.5 + sx * 4, sz * 4, 27.2, 1, 1, 1.8, S2);
          }
        for (const s of 'flr')
          B.face(K, t, s, () => {
            if (s === 'r') {
              // the loggia: seven arches on a balcony
              K.ink(S).slab(-4.8, 4.8, 10.6, 11.3, 0, 1.5);
              K.ink(DK).rect(-4.2, 11.4, 4.2, 14.4, 0.15);
              B.arcade(K, -4.5, 4.5, 1.4, 11.3, 14.8, 7, S, { pw: 0.25, th: 0.3, ya: 14.2 });
              K.ink(S2).slab(-4.8, 4.8, 14.8, 15.2, 0, 1.6);
            } else {
              K.ink(S).slab(-1.5, 1.5, 9.4, 9.9, 0, 1);
              hole(K, 0, 10, 1.7, 3, 'round', 0.15, DK);
              K.ink(S2).slab(-1.5, 1.5, 13.4, 13.8, 0, 1.1, { t: [0, 0.4] });
            }
            for (const x of [-1, 1]) hole(K, x, 16, 1, 2.2, 'round', 0.15, DK);
            hole(K, 0, 23.6, 1, 2, 'round', 0.15 - 1.6, DK);
            K.ink(S2).rect(-5.6, 6.4, 5.6, 6.8, 0.15);
          });
      }),
  });
})();
