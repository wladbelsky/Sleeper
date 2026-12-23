'use strict';
/* Landmarks: Africa south of the Sahara — West, Central, East and Southern. */
(() => {
  const B = BUILD,
    P = BUILD.P,
    TAU = Math.PI * 2,
    { wins, box, ring } = LMK;

  /* a limb of a statue: a bar through `pts` whose radius at each point is `radii`'s */
  const limb = (K, pts, radii, n = 7) => LMK.sweep(K, pts, u => radii[Math.round(u * (pts.length - 1))], null, n);
  /* a ring of n points about the upright: f(angle) → [radius, y] (a rim that rises and falls round a building) */
  const wave = (n, f, cx = 0, cz = 0) => ({
    pts: Array.from({ length: n }, (_, j) => {
      const a = (j / n) * TAU,
        [r, y] = f(a);
      return [cx + r * Math.cos(a), y, cz + r * Math.sin(a)];
    }),
  });
  /* a bay of a wall between two points on the ground: fn(L) writes with x along it, z out of it */
  const bay = (K, a, b, fn) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    K.at([(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0])], () => fn(L));
  };

  /* a hill like LMK.hill that gives back its rings of points, so that things can be set on its slopes */
  const mound = (K, cx, cz, rx, rz, prof, col, o = {}) => {
    const n = o.n ?? 14,
      rough = o.rough ?? 0.12,
      g = prof.map(([k, y], i) =>
        Array.from({ length: n }, (_, j) => {
          const a = (j / n) * TAU,
            u = 1 + rough * Math.sin(j * 2.4 + i * 1.3 + (o.seed ?? 0));
          return [cx + rx * k * u * Math.cos(a), y, cz + rz * k * u * Math.sin(a)];
        })
      );
    K.ink(col).loft(
      g.map(pts => ({ pts })),
      { caps: 'front', crease: o.crease ?? 40 }
    );
    return g;
  };
  /* the place on such a hill's cell (i, j), s across it and t up it */
  const onMound = (g, i, j, s, t) => {
    const n = g[0].length,
      a = g[i][j % n],
      b = g[i][(j + 1) % n],
      c = g[i + 1][j % n],
      d = g[i + 1][(j + 1) % n];
    return [0, 1, 2].map(k => (a[k] + (b[k] - a[k]) * s) * (1 - t) + (c[k] + (d[k] - c[k]) * s) * t);
  };

  /* the African Renaissance Monument, Dakar: a bronze group 49 m high — a man rising out of a rock, a child on his
     raised arm pointing ahead, a woman drawn after him — on a stepped base (its hill, 100 m, is not modelled) */
  LMK.def('dakar', {
    city: 'Dakar|SN',
    title: 'the African Renaissance Monument',
    h: 59,
    w: 56,
    build: K => {
      const BR = 0x6a4a34,
        ST = 0xb9b09e,
        Y = 10;
      LMK.mass(K, box(0, 0, 56, 44), 0, 3, ST);
      LMK.mass(K, box(0, -4, 40, 30), 3, Y, 0xa79e8c, { t: [3, 3] });
      K.ribs(0xc6beac, 0.9, RIB.y, 0.6).prism(
        [
          [3, 10],
          [3, 21.5],
          [Y, 8],
        ],
        -7,
        7
      );
      K.at([0, Y, 0], () => {
        // the rock they rise from, leaning the way they look
        K.ink(BR, KIND.metal).loft(
          [
            [0, 0, 10.5],
            [4, 0.6, 8.8],
            [8, 1.4, 6.8],
            [11.5, 2.2, 5],
          ].map(([y, dx, r]) => ({
            pts: Array.from({ length: 10 }, (_, j) => [
              dx + r * Math.cos((j / 10) * TAU),
              y,
              0.85 * r * Math.sin((j / 10) * TAU),
            ]),
          })),
          { caps: 'front' }
        );
        // the man: his thighs out of the rock, his body, shoulders, head and cap, the arm that carries the child, the
        // arm round the woman
        for (const z of [-2, 2])
          limb(
            K,
            [
              [5.6, 8, z * 1.3],
              [4.4, 13.5, z],
              [3.6, 18, z * 0.6],
            ],
            [2.3, 2.5, 2.6],
            7
          );
        limb(
          K,
          [
            [3.4, 16, 0],
            [4.6, 21, 0],
            [6.6, 26.5, 0],
            [8.2, 30.6, 0],
            [9.2, 33.2, 0],
          ],
          [3.7, 3.2, 4.1, 4.2, 1.5],
          8
        );
        K.cyl([8.2, 30.8, -4.4], [8.2, 30.8, 4.4], 2.1, 2.1, 7);
        LMK.ball(K, 10.6, 35.8, 0, 2.5, null, 10, 6);
        K.cyl([10.8, 37.2, 0], [11.2, 39.2, 0], 2.3, 2.05, 8);
        limb(
          K,
          [
            [8.6, 31, 4.4],
            [13, 32.8, 5],
            [15.4, 36.4, 3.6],
          ],
          [1.9, 1.6, 1.2]
        );
        limb(
          K,
          [
            [7.8, 30.6, -4.4],
            [2.8, 26.6, -4.6],
            [-2.2, 24.4, -2.6],
          ],
          [1.9, 1.6, 1.2]
        );
        // the child on his arm, pointing ahead
        limb(
          K,
          [
            [13.8, 35.4, 3],
            [14.8, 39.4, 2.8],
            [15.4, 42.6, 2.6],
          ],
          [1.7, 1.8, 1.2]
        );
        LMK.ball(K, 16.1, 44.8, 2.6, 1.65, null, 8, 5);
        limb(
          K,
          [
            [14, 36, 3.2],
            [16.8, 34.4, 4],
            [17.4, 31.4, 4.2],
          ],
          [1, 0.9, 0.6],
          6
        );
        limb(
          K,
          [
            [15.5, 42.4, 3],
            [19.4, 45.4, 3.2],
            [23, 48.6, 3.4],
          ],
          [0.75, 0.62, 0.4],
          6
        );
        // the woman behind him: her body, her head and the hair that streams back, her arm thrown back, her dress
        limb(
          K,
          [
            [-5.4, 7, 0],
            [-4.4, 15, 0],
            [-3, 21.5, 0],
            [-1.6, 26, 0],
            [-0.8, 27.8, 0],
          ],
          [3.2, 2.7, 2.3, 2.7, 1.1],
          8
        );
        LMK.ball(K, 0, 30.2, 0, 2, null, 10, 6);
        limb(
          K,
          [
            [-0.6, 31, 0],
            [-4.4, 32, 0],
            [-8.6, 31, 0],
          ],
          [1.7, 1.3, 0.35],
          6
        );
        limb(
          K,
          [
            [-2.4, 25.6, 2.6],
            [-8, 23.2, 3.2],
            [-13.4, 22.6, 3.4],
          ],
          [1.2, 0.95, 0.55],
          6
        );
        limb(
          K,
          [
            [-5.4, 14, 0],
            [-9.6, 10, 0],
            [-14, 4.6, 0],
          ],
          [2.4, 2.8, 1.4],
          7
        );
      });
    },
  });

  /* the Great Mosque of Touba: the central minaret (Lamp Fall) 87 m, the corner minarets 66 m — seven minarets in
     all —, three great domes; the body about 96 × 72 m, faced with pink marble */
  LMK.def('touba', {
    city: 'Touba|SN',
    title: 'the Great Mosque of Touba',
    h: 87,
    w: 101,
    budget: 6500,
    build: K => {
      const W = 0xe4cfc0,
        L = 0xf4ece2,
        G = 0x5fa393,
        GD = 0xc9a445,
        DK = 0x5a4a44;
      const b = box(0, 0, 96, 72),
        u = box(0, -2, 68, 48);
      LMK.mass(K, b, 0, 14, W);
      B.band(K, b, 14, 1.2, L, 0.5);
      wins(K, b, 'flr', 2, 13, 1, 15, 2.6, 8.4, { arch: 'pointed', frame: L, fw: 0.5, side: 11, in: 6 });
      LMK.mass(K, u, 15.2, 22, W);
      B.band(K, u, 22, 1, L, 0.4);
      wins(K, u, 'flr', 16.6, 21.5, 1, 12, 2, 3.8, { arch: 'round', side: 8 });
      // the three great domes and the small ones at the upper hall's corners
      for (const [x, z, r] of [
        [0, 20, 9.5],
        [-23, -4, 7.6],
        [23, -4, 7.6],
      ]) {
        LMK.drum(K, x, z, 22, r, 6, 16, L);
        LMK.dome(K, x, z, 28, r * 1.03, r * 1.2, 16, G);
        K.ink(GD, KIND.metal).cyl([x, 28 + r * 1.15, z], [x, 28 + r * 1.2 + 4, z], 0.4, 0.08, 5);
      }
      for (const x of [-30, 30])
        for (const z of [-22, 18]) {
          LMK.drum(K, x, z, 22, 3.2, 2.4, 10, L);
          LMK.dome(K, x, z, 24.4, 3.3, 3.4, 10, G);
        }
      /* a minaret of square stages, a balcony over each, a round lantern and its dome: st = [[top, width], …] */
      const minaret = (x, z, st, H) => {
        let y = 0;
        st.forEach(([y1, w], i) => {
          const t = box(x, z, w, w);
          LMK.mass(K, t, y, y1, i % 2 ? L : W);
          B.face(K, t, 'f', () => LMK.hole(K, 0, y1 - (y1 - y) * 0.3, w * 0.34, (y1 - y) * 0.22, 'pointed', 0.2, DK));
          B.face(K, t, 'r', () => LMK.hole(K, 0, y1 - (y1 - y) * 0.3, w * 0.34, (y1 - y) * 0.22, 'pointed', 0.2, DK));
          B.band(K, t, y1, 1, L, w * 0.14);
          y = y1 + 1;
        });
        const w = st[st.length - 1][1],
          r = w * 0.4,
          hl = (H - y) * 0.42;
        LMK.drum(K, x, z, y, r, hl, 8, L);
        LMK.dome(K, x, z, y + hl, r * 1.1, (H - y) * 0.3, 8, G);
        K.ink(GD, KIND.metal).cyl([x, y + hl + (H - y) * 0.28, z], [x, H, z], 0.3, 0.06, 5);
      };
      minaret(
        0,
        0,
        [
          [44, 9.6],
          [62, 7.4],
          [73, 5.6],
        ],
        87
      );
      for (const [x, z] of [
        [-45, -33],
        [45, -33],
        [-45, 33],
        [45, 33],
        [-18, 33.5],
        [18, 33.5],
      ])
        minaret(
          x,
          z,
          [
            [36, 5.6],
            [49, 4.4],
            [56, 3.3],
          ],
          66
        );
    },
  });

  /* St Paul's Cathedral, Abidjan: a tower 70 m high like a figure with its arms spread, leaning away from the
     church and held by seven stays to the high edge of its roof; the church a fan about 60 m long behind it. Turned
     so that the camera sees the cross and the fan of stays at once. */
  LMK.def('abidjan', {
    city: 'Abidjan|CI',
    title: "St Paul's Cathedral",
    h: 70,
    w: 118,
    build: K => {
      const WH = 0xece8dc,
        SH = 0xcfcabb,
        GL = 0x2c3f6a;
      K.at([4, 0, 6, 0.85], () => {
        K.ink(0xb9b3a2).slab(-40, -12, 0, 1.2, -14, 14, { skip: '-y' });
        // the tower's two blades, leaning away and meeting at the top
        for (const s of [-1, 1])
          K.ink(WH).loft(
            [
              [1.2, -27, -16, 3.4, 11.5],
              [34, -31, -25, 1.8, 6.4],
              [64, -35.4, -32.6, 0.3, 2.4],
            ].map(([y, u0, u1, v0, v1]) => ({
              pts: [
                [u0, y, s * v0],
                [u1, y, s * v0],
                [u1, y, s * v1],
                [u0, y, s * v1],
              ],
            })),
            { caps: 'both', crease: 1 }
          );
        K.ink(WH).slab(-35.6, -32.4, 26, 64, -2.4, 2.4);
        // its arms: wings swept down and back, like an elephant's ears
        for (const s of [-1, 1])
          K.ink(WH).loft(
            [
              [0, -35, -30, 40, 55],
              [12, -34, -29.4, 36, 51.5],
              [24, -32.4, -29.4, 31, 46.5],
            ].map(([v, u0, u1, y0, y1], i) => ({
              pts: [
                [u0, i < 2 ? y0 : y1 - 3, s * v],
                [u1, i < 2 ? y0 : y1 - 3, s * v],
                [u1, y1, s * v],
                [u0, y1, s * v],
              ],
            })),
            { caps: 'both', crease: 1 }
          );
        K.ink(WH).slab(-34.9, -33.1, 64, 70, -0.9, 0.9);
        K.slab(-34.7, -33.3, 66, 67.6, -3, 3);
        // the church: its high glazed front under the stays, the roof falling away to the back
        const X0 = 6,
          X1 = 62,
          Y0 = 27,
          Y1 = 7,
          V0 = 16,
          V1 = 36;
        K.ink(WH).quadO([X0, 0, -V0], [X0, 0, V0], [X0, Y0, V0], [X0, Y0, -V0], [-1, 0, 0]);
        K.quadO([X1, 0, -V1], [X1, 0, V1], [X1, Y1, V1], [X1, Y1, -V1], [1, 0, 0]);
        for (const s of [-1, 1])
          K.ink(SH).quadO([X0, 0, s * V0], [X1, 0, s * V1], [X1, Y1, s * V1], [X0, Y0, s * V0], [-0.3, 0, s]);
        K.ink(WH).quadO([X0, Y0, -V0], [X0, Y0, V0], [X1, Y1, V1], [X1, Y1, -V1], [0.3, 1, 0]);
        for (let k = -3; k <= 3; k++) {
          // a rib of the roof and the stay that holds its head
          K.ink(SH).cyl([X0, Y0 + 0.5, k * 5.2], [X1, Y1 + 0.5, k * 11.8], 0.7, 0.7, 4, false);
          K.ink(0xdedad0).cyl([-33.6, 61, 0], [X0, Y0 + 0.6, k * 5.2], 0.45, 0.45, 4, false);
          if (k < 3)
            K.glass(GLASS.room, 4, GL).quadO(
              [X0 - 0.2, 4, k * 5.2 + 0.5],
              [X0 - 0.2, 4, k * 5.2 + 4.7],
              [X0 - 0.2, 24, k * 5.2 + 4.7],
              [X0 - 0.2, 24, k * 5.2 + 0.5],
              [-1, 0, 0]
            );
        }
      });
    },
  });

  /* the Basilica of Our Lady of Peace, Yamoussoukro: 158 m to the top of the cross, the dome 90 m across; a round
     church in a ring of columns 30 m high, a portico, and before it a square held by two curved colonnades */
  LMK.def('yamoussoukro', {
    city: 'Yamoussoukro|CI',
    title: 'the Basilica of Our Lady of Peace',
    h: 158,
    w: 232,
    budget: 8000,
    build: K => {
      const ST = 0xe4ddcc,
        SH = 0xcdc6b4,
        DM = 0xa9b9c4,
        GD = 0xd8b048,
        GL = 0x3a2f5a;
      LMK.drum(K, 0, 0, 0, 78, 3, 40, 0xbdb6a6);
      LMK.drum(K, 0, 0, 3, 62, 31, 40, ST);
      LMK.glazed(K, 0, 0, 7, 32, 62, 62, 22, 25, { tint: GL, pw: 0.5, gap: 0.08, a0: -0.35, a1: Math.PI + 0.35 });
      ring(40, 69, (x, z) => K.ink(ST).cyl([x, 3, z], [x, 34, z], 1.7, 1.45, 6, false));
      LMK.drum(K, 0, 0, 34, 71.5, 5, 40, SH);
      LMK.drum(K, 0, 0, 39, 52, 8, 40, ST);
      // the drum of the dome in its own ring of columns
      LMK.drum(K, 0, 0, 47, 43.5, 28, 32, ST);
      LMK.glazed(K, 0, 0, 51, 72, 43.5, 43.5, 18, 21, { tint: GL, pw: 0.45, gap: 0.08, a0: -0.35, a1: Math.PI + 0.35 });
      ring(32, 47.5, (x, z) => K.ink(ST).cyl([x, 47, z], [x, 75, z], 1.3, 1.1, 6, false));
      LMK.drum(K, 0, 0, 75, 49.5, 4, 32, SH);
      LMK.dome(K, 0, 0, 79, 45, 47, 32, DM, { m: 7 });
      LMK.drum(K, 0, 0, 124.5, 7.5, 14, 12, ST);
      ring(12, 8.6, (x, z) => K.ink(ST).cyl([x, 125, z], [x, 138, z], 0.6, 0.6, 5, false));
      LMK.drum(K, 0, 0, 138.5, 9.4, 1.5, 12, SH);
      LMK.dome(K, 0, 0, 140, 7.6, 7, 12, DM);
      K.ink(GD, KIND.metal);
      LMK.ball(K, 0, 148.4, 0, 1.6, null, 8, 5);
      K.slab(-0.5, 0.5, 149.5, 158, -0.5, 0.5);
      K.slab(-2.6, 2.6, 153.6, 154.6, -0.5, 0.5);
      // the portico
      K.ink(0xbdb6a6).slab(-34, 34, 0, 3, 60, 106, { skip: '-y' });
      B.columns(
        K,
        Array.from({ length: 8 }, (_, i) => -28 + 8 * i),
        100,
        3,
        34,
        1.9,
        ST,
        { n: 8 }
      );
      for (const x of [-28, 28]) B.columns(K, [78, 89], 0, 3, 34, 1.9, ST, { n: 8 });
      K.ink(SH).slab(-31, 31, 34, 39, 60, 103);
      K.ink(ST).poly(
        [
          [-32, 39],
          [32, 39],
          [0, 50],
        ],
        103
      );
      K.ink(0xb5ae9d).quadO([-32, 39, 60], [-32, 39, 103.4], [0, 50.4, 103.4], [0, 50.4, 60], [-1, 1, 0]);
      K.quadO([32, 39, 60], [32, 39, 103.4], [0, 50.4, 103.4], [0, 50.4, 60], [1, 1, 0]);
      // the square's two colonnades
      const at = (s, t) => [s * 108 * Math.cos(t), 196 + 92 * Math.sin(t)],
        NB = 13,
        T0 = -1.0,
        T1 = 1.0;
      for (const s of [-1, 1])
        for (let i = 0; i < NB; i++) {
          const a = at(s, T0 + ((T1 - T0) * i) / NB),
            c = at(s, T0 + ((T1 - T0) * (i + 1)) / NB);
          bay(K, a, c, L => {
            K.ink(SH).slab(-L / 2 - 0.3, L / 2 + 0.3, 20, 24, -6, 6);
            for (const z of [-4.2, 4.2]) K.ink(ST).cyl([-L / 2, 0, z], [-L / 2, 20, z], 1.2, 1.05, 6, false);
            if (i === NB - 1) for (const z of [-4.2, 4.2]) K.cyl([L / 2, 0, z], [L / 2, 20, z], 1.2, 1.05, 6, false);
          });
        }
    },
  });

  /* the National Arts Theatre, Lagos: a round hall some 170 m across under a rim that rises like a peaked cap's —
     31 m at the front and the back, lower at the sides —, its wall leaning out in ribs over a glazed ground floor */
  LMK.def('lagos', {
    city: 'Lagos|NG',
    title: 'the National Arts Theatre',
    h: 31,
    w: 171,
    build: K => {
      const CO = 0xd8d2c2,
        SD = 0x9a9486,
        WH = 0xf0ede3,
        RF = 0x7d8279,
        N = 72;
      const rim = a => 20.5 + 10.5 * Math.sin(a) ** 2;
      const inks = [0x3b3f42, SD, null, SD, WH, WH, RF, RF];
      K.loft(
        [
          a => [70, 0],
          a => [70, 7],
          a => [77, 7],
          a => [84, rim(a) - 6],
          a => [85.5, rim(a) - 6],
          a => [85.5, rim(a)],
          a => [81, rim(a) - 0.6],
          a => [60, 19],
          a => [0.5, 20.5],
        ].map(f => wave(N, f)),
        { caps: 'front', cell: (i, j) => void K.ink(inks[i] ?? (j % 2 ? CO : SD)) }
      );
      LMK.glazed(K, 0, 0, 1, 6.4, 70, 70, 34, 5, { off: 0.15, a0: -0.25, a1: Math.PI + 0.25, gap: 0.1 });
      // the stage's drum on the roof, the arms over the entrance
      LMK.drum(K, 0, -6, 19.5, 26, 8.5, 24, CO);
      K.at([0, 26.2, 85.7], () => K.ink(0xc9a445, KIND.metal).circ(0, 0, 2.3, 0, 10));
      K.ink(WH).slab(-16, 16, 6.2, 7.4, 68, 92);
      for (const x of [-14, 14]) K.ink(CO).slab(x - 0.8, x + 0.8, 0, 6.2, 89, 90.6, { skip: '-y' });
    },
  });

  /* the Abuja National Mosque: the golden dome 36 m across, some 60 m high; four minarets of 120 m at the corners */
  LMK.def('abuja', {
    city: 'Abuja|NG',
    title: 'the Abuja National Mosque',
    h: 120,
    w: 109,
    budget: 5000,
    build: K => {
      const W = 0xe3d8c0,
        L = 0xf3ecdd,
        GD = 0xdcaa38,
        DK = 0x4a4238;
      const b = box(0, 0, 92, 84),
        c = box(0, 0, 52, 52),
        p = box(0, 45, 30, 8);
      LMK.mass(K, b, 0, 22, W);
      B.band(K, b, 22, 1.4, L, 0.6);
      wins(K, b, 'lr', 4, 20, 1, 7, 4.4, 13, { arch: 'pointed', frame: L, fw: 0.6 });
      B.face(K, b, 'f', () => {
        for (const x of [-38, -28, 28, 38]) B.win(K, x, 4, 4.4, 13, { arch: 'pointed', frame: L, fw: 0.6, off: 0.15 });
      });
      // the portal: a great pointed arch in a block of its own
      LMK.mass(K, p, 0, 27, W);
      B.band(K, p, 27, 1.2, L, 0.5);
      B.face(K, p, 'f', () => {
        K.ink(L).poly(B.outline(0, 1.2, 16, 22, 'pointed', 1.2), 0.15);
        LMK.hole(K, 0, 0.2, 16, 23, 'pointed', 0.3, DK);
      });
      LMK.mass(K, c, 23.4, 32, W);
      B.band(K, c, 32, 1, L, 0.5);
      wins(K, c, 'flr', 25, 31, 1, 7, 2.4, 4.6, { arch: 'pointed' });
      LMK.drum(K, 0, 0, 33, 18.6, 9, 24, L);
      LMK.glazed(K, 0, 0, 35, 41, 18.6, 18.6, 12, 6, { a0: -0.3, a1: Math.PI + 0.3, pw: 0.4, off: 0.15 });
      K.ink(GD, KIND.metal);
      LMK.dome(K, 0, 0, 42, 18.2, 16.5, 24, null);
      K.cyl([0, 58, 0], [0, 62, 0], 0.5, 0.1, 5);
      for (const x of [-35, 35])
        for (const z of [-31, 31]) {
          LMK.drum(K, x, z, 23.4, 6, 4, 12, L);
          K.ink(GD, KIND.metal);
          LMK.dome(K, x, z, 27.4, 6.1, 6.4, 12, null);
        }
      // the minarets: a square foot, a slim shaft in three lengths, a balcony over each, a golden point
      for (const x of [-50.5, 50.5])
        for (const z of [-46, 46]) {
          const t = box(x, z, 7, 7);
          LMK.mass(K, t, 0, 26, W);
          B.band(K, t, 26, 1, L, 0.5);
          LMK.drum(K, x, z, 27, 2.9, 30, 8, L, { r1: 2.6 });
          LMK.drum(K, x, z, 57, 4.2, 1.6, 8, W);
          LMK.drum(K, x, z, 58.6, 2.5, 30, 8, L, { r1: 2.2 });
          LMK.drum(K, x, z, 88.6, 3.8, 1.6, 8, W);
          LMK.drum(K, x, z, 90.2, 1.9, 12, 8, L);
          LMK.drum(K, x, z, 102.2, 3, 1.2, 8, W);
          K.ink(GD, KIND.metal);
          LMK.cone(K, x, z, 103.4, 2.3, 14.6, 8, null);
          K.cyl([x, 117, z], [x, 120, z], 0.2, 0.05, 4, false);
        }
    },
  });

  /* Cocoa House, Ibadan: a slab of 26 storeys, 105 m, on a low podium */
  LMK.def('ibadan', {
    city: 'Ibadan|NG',
    title: 'Cocoa House',
    h: 105,
    w: 67,
    build: K => {
      const C = 0xdacdb0,
        BR = 0x7d5238,
        TINT = 0x2a3238;
      const pod = box(0, 3, 66, 36),
        t = box(0, 0, 46, 19);
      LMK.mass(K, pod, 0, 11, C);
      B.band(K, pod, 11, 1, BR, 0.4);
      LMK.curtain(K, pod, 'flr', 1.5, 10.5, 16, 4.5, { side: 8, off: 0.15, tint: TINT });
      LMK.mass(K, t, 12, 99, C);
      LMK.curtain(K, t, 'f', 14, 94.5, 12, 3.35, { pw: 0.82, gap: 0.42, off: 0.2, tint: TINT });
      LMK.curtain(K, t, 'lr', 14, 94.5, 1, 3.35, { side: 2, pw: 0.45, gap: 0.42, off: 0.2, tint: TINT });
      // the piers at its corners, the dark band under the roof where its name stands, the plant room
      for (const x of [-23, 23]) K.ink(0xe8dec6).slab(x - 1.3, x + 1.3, 12, 99, 8.6, 10.1);
      B.band(K, t, 95, 4, BR, 0.35);
      LMK.mass(K, box(0, -1, 30, 13), 99, 105, C);
    },
  });

  /* the Limete Tower (Tour de l'Échangeur), Kinshasa: 210 m of concrete — four round columns tied together, fins
     flaring at the foot, two open cages near the top, a point */
  LMK.def('kinshasa', {
    city: 'Kinshasa|CD',
    title: 'the Limete Tower',
    h: 210,
    w: 60,
    build: K => {
      const C = 0xd2cdc0,
        SD = 0xa19c8f,
        DK = 0x4a4640;
      LMK.drum(K, 0, 0, 0, 30, 5, 24, SD);
      for (let q = 0; q < 4; q++)
        K.at([0, 0, 0, Math.PI / 4 + (q * Math.PI) / 2], () =>
          K.ink(C).loft(
            [
              [5, 26],
              [16, 15.5],
              [32, 10],
              [52, 7.4],
            ].map(([y, r]) => ({
              pts: [
                [4, y, -1.4],
                [r, y, -1.4],
                [r, y, 1.4],
                [4, y, 1.4],
              ],
            })),
            { caps: 'front', crease: 1 }
          )
        );
      ring(4, 4.7, (x, z) => K.ink(C).cyl([x, 5, z], [x, 153, z], 2.8, 2.3, 8, false), Math.PI / 4);
      K.ink(DK).cyl([0, 5, 0], [0, 153, 0], 3.2, 2.8, 4, false);
      for (let y = 52; y < 150; y += 14) LMK.drum(K, 0, 0, y, 7.8, 1.3, 8, SD);
      /* an open cage of fins: wide in the middle */
      const cage = (y, r, h, n) =>
        K.loft(
          [
            [6, y],
            [r, y + h * 0.22],
            [r, y + h * 0.8],
            [6, y + h],
          ].map(([q, yy]) => wave(n, () => [q, yy])),
          { caps: 'both', crease: 30, cell: (i, j) => void K.ink(i === 1 && j % 2 ? DK : C) }
        );
      cage(153, 13.5, 22, 20);
      ring(4, 3.2, (x, z) => K.ink(C).cyl([x, 175, z], [x, 189, z], 1.8, 1.6, 8, false), Math.PI / 4);
      cage(189, 8.6, 12, 16);
      K.ink(C).cyl([0, 201, 0], [0, 210, 0], 2.4, 0.3, 8);
    },
  });

  /* Holy Trinity Cathedral, Addis Ababa: a stone church some 55 m long, a copper dome over the crossing (about 40 m
     to its cross — a guess), two slim towers and a portico at the west front */
  LMK.def('addis-ababa', {
    city: 'Addis Ababa|ET',
    title: 'Holy Trinity Cathedral',
    h: 40,
    w: 40,
    build: K => {
      const ST = 0xb9b2a2,
        L = 0xd4cebe,
        RF = 0x6d7473,
        CU = 0x6f9086,
        GD = 0xcaa64a,
        DK = 0x3c342c;
      const nave = box(0, 0, 20, 54),
        tr = box(0, -7, 37, 16),
        fr = box(0, 14, 20, 26);
      K.ink(0x9c9688).slab(-20, 20, 0, 1.5, -29, 34, { skip: '-y' });
      LMK.mass(K, nave, 1.5, 16, ST);
      LMK.mass(K, tr, 1.5, 16, ST);
      B.band(K, nave, 16, 0.8, L, 0.4);
      B.band(K, tr, 16, 0.8, L, 0.4);
      B.roof(K, nave, 16.8, P.gable(4.2), RF, { ridge: 'z', gable: true, wall: ST, ov: 0.5 });
      B.roof(K, tr, 16.8, P.gable(4.2), RF, { ridge: 'x', gable: true, wall: ST, ov: 0.5 });
      wins(K, fr, 'lr', 5, 14, 1, 4, 1.8, 7.4, { arch: 'round', frame: L, fw: 0.35 });
      wins(K, tr, 'lr', 5, 14, 1, 2, 1.8, 7.4, { arch: 'round', frame: L, fw: 0.35 });
      B.face(K, tr, 'f', () => {
        for (const x of [-14.2, 14.2]) B.win(K, x, 5, 1.8, 7.4, { arch: 'round', frame: L, fw: 0.35, off: 0.15 });
      });
      // the west front: a portico of four columns under a pediment, a tower either side
      B.face(K, nave, 'f', () => {
        LMK.hole(K, 0, 1.5, 3.4, 7, 'round', 0.15, DK);
        K.glass(GLASS.room, 17).circ(0, 18.6, 1.3, 0.2, 10);
      });
      B.columns(K, [-6, -2.2, 2.2, 6], 32, 1.5, 11.5, 0.6, L, { n: 8 });
      K.ink(L).slab(-7.4, 7.4, 11.5, 13, 27, 33);
      K.ink(ST).poly(
        [
          [-8, 13],
          [8, 13],
          [0, 16.6],
        ],
        33
      );
      K.ink(RF).quadO([-8, 13, 27], [-8, 13, 33.2], [0, 16.8, 33.2], [0, 16.8, 27], [-1, 1, 0]);
      K.quadO([8, 13, 27], [8, 13, 33.2], [0, 16.8, 33.2], [0, 16.8, 27], [1, 1, 0]);
      for (const x of [-12.6, 12.6]) {
        const t = box(x, 24.6, 5.6, 5.6),
          u = box(x, 24.6, 4.4, 4.4);
        LMK.mass(K, t, 1.5, 23, ST);
        B.band(K, t, 23, 0.7, L, 0.35);
        LMK.mass(K, u, 23.7, 29, ST);
        B.band(K, u, 29, 0.6, L, 0.3);
        for (const f of 'flr') B.face(K, u, f, () => LMK.hole(K, 0, 24.4, 1.6, 3.8, 'round', 0.15, DK));
        B.face(K, t, 'f', () => B.win(K, 0, 9, 1.4, 5, { arch: 'round', frame: L, fw: 0.3, off: 0.15 }));
        LMK.dome(K, x, 24.6, 29.6, 2.5, 2.8, 10, CU);
        K.ink(GD, KIND.metal).cyl([x, 32.2, 24.6], [x, 35, 24.6], 0.16, 0.05, 4, false);
      }
      // the crossing: an eight-sided drum, the dome, its lantern and cross
      LMK.mass(K, box(0, -7, 15, 15), 16, 21.4, ST);
      B.band(K, box(0, -7, 15, 15), 21.4, 0.6, L, 0.3);
      LMK.drum(K, 0, -7, 22, 6.4, 6.4, 16, ST);
      LMK.glazed(K, 0, -7, 23, 27.6, 6.4, 6.4, 9, 5, { a0: -0.35, a1: Math.PI + 0.35, pw: 0.42, off: 0.15, gap: 0.1 });
      LMK.drum(K, 0, -7, 28.4, 7, 0.6, 16, L);
      LMK.dome(K, 0, -7, 29, 6.7, 6.6, 16, CU);
      LMK.drum(K, 0, -7, 35.2, 1.3, 2, 8, L);
      LMK.dome(K, 0, -7, 37.2, 1.5, 1.3, 8, CU);
      K.ink(GD, KIND.metal).slab(-0.14, 0.14, 38.3, 40, -7.14, -6.86);
      K.slab(-0.7, 0.7, 39.1, 39.4, -7.12, -6.88);
      for (const x of [-7, 7]) for (const z of [-14, 0]) K.ink(L).cyl([x, 22, z], [x, 25.4, z], 0.5, 0.12, 5, false);
    },
  });

  /* the Uganda National Mosque, Kampala: the minaret 50.5 m; a hall about 86 m long behind an arcade of pointed
     arches, a great copper dome and four lesser ones */
  LMK.def('kampala', {
    city: 'Kampala|UG',
    title: 'the Uganda National Mosque',
    h: 50.5,
    w: 112,
    build: K => {
      const W = 0xdccdb0,
        L = 0xf0e7d3,
        CU = 0x9a6038,
        DK = 0x4a4036,
        GD = 0xcaa64a,
        cx = 4,
        cz = -4;
      const b = box(cx, cz, 86, 58),
        mx = -49,
        mz = 30;
      K.ink(0xb9ae98).slab(-56, 56, 0, 3, -40, 40, { skip: '-y' });
      LMK.mass(K, b, 3, 21, W);
      B.band(K, b, 21, 1.2, L, 0.5);
      wins(K, b, 'lr', 6, 19, 1, 6, 3, 10, { arch: 'pointed', frame: L, fw: 0.5 });
      B.arcade(K, -39, 47, 32, 3, 19, 9, W, { pw: 2.2, ya: 16.5, th: 1.6, arch: 'pointed' });
      K.ink(L).slab(-39.4, 47.4, 19, 21, 25, 32.5);
      B.face(K, b, 'f', () => B.row(-43, 43, 9, x => LMK.hole(K, x, 3.2, 4, 9, 'pointed', 0.2, DK)));
      LMK.mass(K, box(cx, cz, 40, 40), 22.2, 27, W);
      LMK.drum(K, cx, cz, 27, 13.4, 5, 20, L);
      LMK.glazed(K, cx, cz, 27.8, 31.4, 13.4, 13.4, 10, 4, {
        a0: -0.3,
        a1: Math.PI + 0.3,
        pw: 0.4,
        off: 0.15,
        gap: 0.1,
      });
      K.ink(CU, KIND.metal);
      LMK.dome(K, cx, cz, 32, 13.6, 12.5, 20, null);
      K.ink(GD, KIND.metal).cyl([cx, 44, cz], [cx, 48, cz], 0.4, 0.08, 5);
      for (const x of [-26, 34])
        for (const z of [-24, 16]) {
          LMK.drum(K, x, z, 22.2, 5.2, 3, 12, L);
          K.ink(CU, KIND.metal);
          LMK.dome(K, x, z, 25.2, 5.3, 5.6, 12, null);
        }
      // the minaret, by the front corner
      LMK.mass(K, box(mx, mz, 8, 8), 3, 13, W);
      B.band(K, box(mx, mz, 8, 8), 13, 1, L, 0.4);
      LMK.drum(K, mx, mz, 14, 3.1, 14, 8, L, { r1: 2.8 });
      LMK.drum(K, mx, mz, 28, 4.3, 1.3, 8, W);
      LMK.drum(K, mx, mz, 29.3, 2.6, 10.7, 8, L, { r1: 2.4 });
      LMK.drum(K, mx, mz, 40, 3.9, 1.3, 8, W);
      LMK.drum(K, mx, mz, 41.3, 1.9, 4.2, 8, L);
      K.ink(CU, KIND.metal);
      LMK.dome(K, mx, mz, 45.5, 2.1, 2.6, 8, null);
      K.ink(GD, KIND.metal).cyl([mx, 47.8, mz], [mx, 50.5, mz], 0.2, 0.05, 4, false);
    },
  });

  /* the Kigali Convention Centre: a dome like a king's hut, 60 m across and 38 m high on a podium, a spiral wound
     round it that is lit in colours by night; behind it the curved hotel of six floors with its coloured fins */
  LMK.def('kigali', {
    city: 'Kigali|RW',
    title: 'the Kigali Convention Centre',
    h: 46,
    w: 156,
    build: K => {
      const SI = 0xd6d9db,
        CO = 0xcbc6ba,
        TINT = 0x24303a,
        N = 36,
        R = 80,
        A0 = 3.75,
        A1 = 5.675,
        NB = 12;
      const COLS = [0x2f7fd0, 0xe6c23a, 0x35a860],
        PAL = [0xd9772b, 0xe2b93b, 0x2f6fb5, 0x4a9a54, 0xb5402f, 0xf0ede4];
      LMK.drum(K, 0, 0, 0, 44, 8, 32, CO);
      LMK.glazed(K, 0, 0, 1.5, 7, 44, 44, 20, 5, { a0: -0.3, a1: Math.PI + 0.3, off: 0.15, tint: TINT });
      // (each ring turned on by a cell and a half: the cells lean, and every fourth column of them is a band of the spiral)
      K.loft(
        P.dome(30, 37, 8).map(([r, dy], i) => ({
          pts: Array.from({ length: N }, (_, j) => {
            const a = ((j + 1.5 * i) / N) * TAU,
              q = Math.max(r, 2);
            return [q * Math.cos(a), 8 + dy, q * Math.sin(a)];
          }),
        })),
        {
          caps: 'front',
          cell: (i, j) => {
            if (j % 4) K.ink(SI);
            else K.lampInk(COLS[(j / 4) % 3], LAMP.night, 0.3);
          },
        }
      );
      LMK.drum(K, 0, 0, 45, 2, 1, 10, SI);
      for (let i = 0; i < NB; i++) {
        const t0 = A0 + ((A1 - A0) * i) / NB,
          t1 = A0 + ((A1 - A0) * (i + 1)) / NB;
        bay(K, [R * Math.cos(t0), R * Math.sin(t0)], [R * Math.cos(t1), R * Math.sin(t1)], L => {
          K.ink(CO).slab(-L / 2 - 0.15, L / 2 + 0.15, 0, 27, -15, 0, { skip: '-y' });
          for (let c = 0; c < 4; c++) {
            const x0 = -L / 2 + (L * c) / 4,
              x1 = x0 + L / 4;
            if (c % 2)
              for (let f = 0; f < 6; f++)
                K.glass(GLASS.room, 0, TINT).rect(x0 + 0.3, 5 + f * 3.6, x1 - 0.3, 7.6 + f * 3.6, 0.15);
            else K.ink(PAL[(i * 2 + c / 2) % 6]).rect(x0, 4, x1, 26.6, 0.15);
          }
        });
      }
    },
  });

  /* the Maputo–Katembe Bridge: a suspension bridge, the main span 680 m, the side spans 260 and 285 m (drawn equal),
     the towers 141 m, the deck 60 m up */
  LMK.def('maputo', {
    city: 'Maputo|MZ',
    title: 'the Maputo–Katembe Bridge',
    h: 141,
    w: 1420,
    build: K => {
      const CON = 0xcfcbc0,
        CB = 0xe8e4d8,
        GR = 0x8f959a,
        DK = 60,
        X = 340,
        XE = 612;
      for (const s of [-1, 1]) {
        const x = s * X;
        K.ink(CON).slab(x - 12, x + 12, 0, 6, -24, 24, { skip: '-y' });
        // a tower: two legs leaning together, a beam under the deck and one at the top
        for (const z of [-1, 1]) {
          K.ink(CON).loft(
            [
              [6, 17],
              [DK, 14.6],
              [137, 11.5],
            ].map(([y, q]) => ({
              pts: [
                [x - 3.6, y, z * q - 2.7],
                [x + 3.6, y, z * q - 2.7],
                [x + 3.6, y, z * q + 2.7],
                [x - 3.6, y, z * q + 2.7],
              ],
            })),
            { caps: 'front', crease: 1 }
          );
          K.slab(x - 2.6, x + 2.6, 137, 141, z * 11.5 - 2, z * 11.5 + 2);
          LMK.cable(K, [x, 139.5, z * 11.5], [s * (XE - 8), 63, z * 11.5], 10, CB, { n: 6, r: 0.75 });
        }
        K.ink(CON).slab(x - 3, x + 3, 47, 53.5, -15, 15);
        K.slab(x - 3, x + 3, 128, 135, -12, 12);
        // the anchorage, the piers of the side span and of the viaduct beyond
        K.ink(CON).slab(s * XE - 20, s * XE + 20, 0, 66, -17, 17, { skip: '-y', t: [5, 2] });
        for (const xp of [430, 520, 668, 705])
          K.ink(CON).slab(s * xp - 2.2, s * xp + 2.2, 0, DK - 3.2, -9, 9, { skip: '-y', t: [0.4, 2] });
      }
      for (const z of [-11.5, 11.5]) LMK.cable(K, [-X, 139.5, z], [X, 139.5, z], 75, CB, { n: 22, r: 0.75, deck: DK });
      K.ink(GR).slab(-710, 710, DK - 3.2, DK, -12.6, 12.6);
      K.ink(0x55585c).slab(-710, 710, DK, DK + 0.4, -11, 11);
    },
  });

  /* the Mausoleum of Agostinho Neto, Luanda: a concrete spire 120 m high — "the rocket" — rising out of great fins
     whose flanks curve in, its top cut on the slant */
  LMK.def('luanda', {
    city: 'Luanda|AO',
    title: 'the Mausoleum of Agostinho Neto',
    h: 120,
    w: 96,
    build: K => {
      const C = 0xc4bfb3,
        SD = 0x9e998c,
        DK = 0x4a4640,
        RD = 0x8c5a48;
      K.ink(RD).slab(-48, 48, 0, 3, -30, 30, { skip: '-y' });
      K.ink(SD).slab(-40, 40, 3, 5, -22, 22, { skip: '-y' });
      // the blade seen from the front: wide fins at the foot, the flanks curving in to the shaft
      const F = [
        [5, 37, 11],
        [12, 26, 9.5],
        [22, 16.5, 8],
        [36, 10.5, 6.6],
        [56, 6.8, 5.2],
        [86, 4.6, 3.8],
        [110, 3.3, 2.8],
      ];
      K.ink(C).loft(
        [
          ...F.map(([y, hx, hz]) => ({
            pts: [
              [-hx, y, -hz],
              [hx, y, -hz],
              [hx, y, hz],
              [-hx, y, hz],
            ],
          })),
          {
            pts: [
              [-3, 120, -2.6],
              [3, 111.5, -2.6],
              [3, 111.5, 2.6],
              [-3, 120, 2.6],
            ],
          },
        ],
        { caps: 'front', crease: 20 }
      );
      // the lesser fins fore and aft, the dark slot up the shaft
      K.ink(SD).loft(
        [
          [5, 21],
          [11, 14.5],
          [20, 10],
          [34, 7],
        ].map(([y, hz]) => ({
          pts: [
            [-2.2, y, -hz],
            [2.2, y, -hz],
            [2.2, y, hz],
            [-2.2, y, hz],
          ],
        })),
        { caps: 'front', crease: 1 }
      );
      for (const [y0, y1, z0, z1] of [
        [36, 56, 6.6, 5.2],
        [56, 86, 5.2, 3.8],
        [86, 108, 3.8, 2.9],
      ])
        K.ink(DK, KIND.dark).quadO(
          [-0.9, y0, z0 + 0.3],
          [0.9, y0, z0 + 0.3],
          [0.8, y1, z1 + 0.3],
          [-0.8, y1, z1 + 0.3],
          [0, 0, 1]
        );
    },
  });

  /* the Hillbrow Tower, Johannesburg: 269 m — a concrete shaft, a pod of six floors about 180–205 m up, the aerials'
     decks and a red and white mast over it */
  LMK.def('johannesburg', {
    city: 'Johannesburg|ZA',
    title: 'the Hillbrow Tower',
    h: 269,
    w: 36,
    build: K => {
      const C = 0xbcb9b1,
        SD = 0x8f8c84,
        TINT = 0x1e2a36,
        BL = 0x3b5fa8;
      LMK.drum(K, 0, 0, 0, 18, 9, 20, SD);
      LMK.drum(K, 0, 0, 9, 8.6, 163, 16, C, { r1: 6.4 });
      LMK.turned(
        K,
        0,
        0,
        172,
        [
          [6.4, 0],
          [13.5, 7],
          [15.5, 9],
          [15.5, 30],
          [13.4, 30.4],
          [13.4, 34],
          [6, 35],
          [5, 35.02],
        ],
        20,
        C
      );
      LMK.glazed(K, 0, 0, 182, 201.6, 15.5, 15.5, 14, 3.3, {
        a0: -0.3,
        a1: Math.PI + 0.3,
        tint: TINT,
        off: 0.3,
        pw: 0.84,
        gap: 0.4,
      });
      LMK.drum(K, 0, 0, 202.8, 13.75, 2.8, 20, BL);
      LMK.drum(K, 0, 0, 207, 5.2, 26, 12, C, { r1: 4.2 });
      for (const y of [213, 220, 227]) LMK.drum(K, 0, 0, y, 7.6, 1.4, 12, SD);
      for (let i = 0; i < 6; i++)
        K.ink(i % 2 ? 0xe8e6e0 : 0xb5352c).cyl(
          [0, 233 + i * 5, 0],
          [0, 238 + i * 5, 0],
          2.2 - 0.2 * i,
          2 - 0.2 * i,
          8,
          true
        );
      K.ink(0x9a9a98, KIND.metal).cyl([0, 263, 0], [0, 269, 0], 0.5, 0.12, 5);
    },
  });

  /* Table Mountain over Cape Town: 1086 m, its level top 3 km long; Devil's Peak (1000 m) to the left of it and Lion's
     Head (669 m) to the right, as the city sees them; before it, small, the City Hall (its clock tower 60 m) */
  LMK.def('cape-town', {
    city: 'Cape Town|ZA',
    title: 'Table Mountain and the City Hall',
    h: 1086,
    w: 8020,
    build: K => {
      const GRN = 0x67714c,
        RK = 0x8f897a,
        ST = 0xd9c79c,
        RF = 0x7a5a48;
      LMK.hill(
        K,
        0,
        0,
        2550,
        1150,
        [
          [1, 0],
          [0.9, 150],
          [0.78, 380],
          [0.68, 600],
          [0.64, 700],
        ],
        GRN,
        { n: 22, rough: 0.05 }
      );
      LMK.hill(
        K,
        0,
        0,
        2550,
        1150,
        [
          [0.665, 560],
          [0.615, 760],
          [0.59, 960],
          [0.575, 1070],
          [0.56, 1086],
          [0.55, 1086.2],
        ],
        RK,
        { n: 22, rough: 0.035, seed: 1 }
      );
      LMK.hill(
        K,
        -2850,
        150,
        1150,
        900,
        [
          [1, 0],
          [0.8, 260],
          [0.56, 560],
          [0.3, 830],
          [0.1, 980],
          [0.03, 1000],
        ],
        GRN,
        { n: 14, rough: 0.1, seed: 3 }
      );
      LMK.hill(
        K,
        -2850,
        150,
        1150,
        900,
        [
          [0.36, 740],
          [0.2, 900],
          [0.09, 985],
          [0.03, 1000.5],
        ],
        RK,
        { n: 14, rough: 0.1, seed: 3 }
      );
      LMK.hill(
        K,
        3200,
        900,
        750,
        700,
        [
          [1, 0],
          [0.7, 200],
          [0.42, 430],
          [0.26, 520],
        ],
        GRN,
        { n: 14, rough: 0.08, seed: 5 }
      );
      LMK.hill(
        K,
        3200,
        900,
        750,
        700,
        [
          [0.3, 480],
          [0.22, 590],
          [0.1, 655],
          [0.03, 669],
        ],
        RK,
        { n: 12, rough: 0.1, seed: 5 }
      );
      // the City Hall: a long front of honey-coloured stone, a pavilion at each end, the clock tower behind its middle
      K.at([250, 0, 2300], () => {
        const b = box(0, 0, 78, 40),
          t = box(0, -6, 10, 10);
        LMK.mass(K, b, 0, 19, ST);
        B.band(K, b, 19, 1.5, 0xe6d8b4, 0.8);
        wins(K, b, 'f', 2, 18, 3, 13, 2.4, 3.6, { off: 0.5, arch: 'round' });
        for (const x of [-33, 0, 33]) {
          const p = box(x, 19, x ? 13 : 20, 6);
          LMK.mass(K, p, 0, 23, ST);
          B.roof(K, p, 23, P.gable(x ? 4 : 5), RF, { ov: 0.6 });
        }
        LMK.mass(K, t, 19, 44, ST);
        B.band(K, t, 44, 1.2, 0xe6d8b4, 0.8);
        LMK.mass(K, box(0, -6, 8.4, 8.4), 45.2, 51, ST);
        B.face(K, box(0, -6, 8.4, 8.4), 'f', () => B.clock(K, 0, 48.2, 2.1, 0.4, { gap: 0.15 }));
        LMK.drum(K, 0, -6, 51, 3.6, 4, 8, ST);
        LMK.dome(K, 0, -6, 55, 3.7, 3.6, 8, 0x7d9388);
        K.ink(0xcaa64a, KIND.metal).cyl([0, 58.4, -6], [0, 61, -6], 0.3, 0.06, 4, false);
      });
    },
  });

  /* Moses Mabhida Stadium, Durban: an oval bowl 320 × 280 m under a white roof hung from an arch 350 m long and
     106 m high, which parts into two legs at one end */
  LMK.def('durban', {
    city: 'Durban|ZA',
    title: 'Moses Mabhida Stadium',
    h: 106,
    w: 351,
    build: K => {
      const WH = 0xeeece6,
        SV = 0xc4c8ca,
        SD = 0x8e9498,
        ST = 0x6f8f9c,
        GRS = 0x4f7f3f,
        N = 48,
        A = 172,
        XF = -50;
      const inks = [null, null, WH, WH, SD, ST, GRS];
      K.loft(
        [
          [0.93, 0],
          [1, 26],
          [1, 45],
          [0.985, 47],
          [0.6, 60],
          [0.56, 30],
          [0.36, 2],
          [0.02, 2],
        ].map(([k, y]) => ({
          pts: Array.from({ length: N }, (_, j) => [
            160 * k * Math.cos((j / N) * TAU),
            y,
            140 * k * Math.sin((j / N) * TAU),
          ]),
        })),
        { caps: 'front', crease: 30, cell: (i, j) => void K.ink(inks[i] ?? (j % 2 ? SV : WH)) }
      );
      // the arch: one bar from the fork on, two legs before it
      const ay = x => 5 + 99 * (1 - (x / A) ** 2);
      LMK.sweep(
        K,
        LMK.path(22, u => {
          const x = XF + (A - XF) * u;
          return [x, ay(x), 0];
        }),
        3.1,
        WH,
        4,
        { facet: true, turn: Math.PI / 4 }
      );
      for (const s of [-1, 1])
        LMK.sweep(
          K,
          LMK.path(10, u => {
            const x = -A + (XF + A) * u;
            return [x, ay(x), s * 32 * (1 - u) ** 1.3];
          }),
          2.6,
          WH,
          4,
          { facet: true, turn: Math.PI / 4 }
        );
      K.ink(SD).slab(A - 6, A + 3.5, 0, 6, -6, 6, { skip: '-y' });
      for (const s of [-1, 1]) K.slab(-A - 3.5, -A + 6, 0, 6, s * 32 - 5, s * 32 + 5, { skip: '-y' });
      // the cables from the arch to the roof's inner edge
      for (let i = 1; i < 12; i++) {
        const x = -138 + i * 23,
          q = Math.sqrt(Math.max(0, 1 - (x / 96) ** 2));
        if (q > 0.2) for (const s of [-1, 1]) K.ink(SV).cyl([x, ay(x), 0], [x, 60, s * 84 * q], 0.4, 0.4, 3, false);
      }
    },
  });

  /* the Union Buildings, Pretoria: 285 m of sandstone under red tiles — a half-round colonnade between two domed
     towers 55 m high, a wing either side ending in a pavilion — on its terrace */
  LMK.def('pretoria', {
    city: 'Pretoria|ZA',
    title: 'the Union Buildings',
    h: 59,
    w: 290,
    budget: 6000,
    build: K => {
      const ST = 0xdccba6,
        L = 0xecdfc0,
        RD = 0xa5553a,
        DK = 0x4a4036,
        Y = 4,
        R = 44,
        CZ = 20,
        NB = 12;
      K.ink(0xb5a88a).slab(-145, 145, 0, Y, -36, 44, { skip: '-y' });
      for (const s of [-1, 1]) {
        const w = box(s * 92, -6, 82, 22),
          e = box(s * 134, 2, 20, 46);
        LMK.mass(K, w, Y, 22, ST);
        B.band(K, w, 22, 0.9, L, 0.6);
        B.roof(K, w, 22.9, P.gable(5), RD, { ov: 0.8 });
        wins(K, w, 'f', Y + 2, 21.5, 3, 16, 1.8, 3.6, { frame: L, fw: 0.3 });
        LMK.mass(K, e, Y, 24, ST);
        B.band(K, e, 24, 0.9, L, 0.6);
        B.roof(K, e, 24.9, P.gable(6), RD, { ov: 0.8 });
        wins(K, e, s > 0 ? 'r' : 'l', Y + 2, 23, 3, 9, 1.8, 4, { frame: L, fw: 0.3 });
        B.columns(
          K,
          [-6, -2, 2, 6].map(x => s * 134 + x),
          27.6,
          Y,
          20,
          0.8,
          L,
          { n: 6 }
        );
        K.ink(L).slab(s * 134 - 8, s * 134 + 8, 20, 23, 25, 28.6);
        B.face(K, e, 'f', () => {
          for (const x of [-4, 0, 4]) LMK.hole(K, x, Y + 2, 2.2, 12, 'round', 0.15, DK);
        });
        // a tower: its shaft, the open belvedere of columns, the dome
        const x = s * 47,
          z = 9,
          t = box(x, z, 9.4, 9.4);
        LMK.mass(K, t, Y, 39, ST);
        B.band(K, t, 39, 1, L, 0.7);
        for (const f of 'flr')
          B.face(K, t, f, () => {
            B.win(K, 0, 26, 1.6, 6, { arch: 'round', frame: L, fw: 0.3, off: 0.15 });
          });
        LMK.drum(K, x, z, 40, 2.9, 8, 10, 0xb9aa88);
        ring(8, 3.9, (a, c) => K.ink(L).cyl([x + a, 40, z + c], [x + a, 48, z + c], 0.5, 0.45, 5, false));
        LMK.drum(K, x, z, 48, 4.9, 1.2, 12, L);
        LMK.dome(K, x, z, 49.2, 4.5, 5.6, 12, 0xcdbf9e);
        K.ink(0xcaa64a, KIND.metal).cyl([x, 54.4, z], [x, 59, z], 0.25, 0.05, 4, false);
      }
      // the half-round colonnade between them, hollow toward the front
      for (let i = 0; i < NB; i++) {
        const t0 = Math.PI * (1 + i / NB),
          t1 = Math.PI * (1 + (i + 1) / NB);
        bay(K, [R * Math.cos(t0), CZ + R * Math.sin(t0)], [R * Math.cos(t1), CZ + R * Math.sin(t1)], Lb => {
          K.ink(ST).slab(-Lb / 2 - 0.4, Lb / 2 + 0.4, Y, 20, -13, -3, { skip: '-y' });
          K.ink(DK).rect(-Lb / 2, Y + 1, Lb / 2, 19, -2.8);
          for (const x of [-Lb / 4, Lb / 4]) K.ink(L).cyl([x, Y, 0], [x, 19, 0], 0.75, 0.65, 6, false);
          K.ink(L).slab(-Lb / 2 - 0.3, Lb / 2 + 0.3, 19, 21.5, -3, 1);
          K.ink(RD).slab(-Lb / 2 - 1.2, Lb / 2 + 1.2, 21.5, 25.5, -13.6, 1.4, { t: [0, 6.5] });
        });
      }
    },
  });

  /* the Orlando Towers, Soweto: two cooling towers 100 m high, one painted all over with murals, the other blue;
     a footbridge between their rims */
  LMK.def('soweto', {
    city: 'Soweto|ZA',
    title: 'the Orlando Towers',
    h: 100,
    w: 172,
    build: K => {
      const N = 28,
        PAL = [0xd9512c, 0xe8b93a, 0x3f8f5a, 0x2f6fb5, 0xf0ede4, 0x8c4a9a, 0xe07b2e, 0x3aa7b0, 0x2a2a2e];
      const prof = [
        [37, 0],
        [34.6, 9],
        [30, 24],
        [26, 40],
        [23, 56],
        [21.4, 72],
        [21.8, 86],
        [23, 98.6],
        [23, 100],
        [21.6, 100],
        [21.2, 96],
      ];
      const tower = (cx, paint) =>
        K.loft(
          prof.map(([r, y], i) => ({
            pts: Array.from({ length: N }, (_, j) => {
              const a = ((j + 0.5 * (i % 2)) / N) * TAU;
              return [cx + r * Math.cos(a), y, r * Math.sin(a)];
            }),
          })),
          { caps: 'front', crease: 40, cell: (i, j) => void K.ink(i > 7 ? 0x3a3a3c : i === 0 ? 0x8f8c84 : paint(i, j)) }
        );
      tower(-49, (i, j) => PAL[(i * 3 + j * 5 + ((i * j) >> 1) + (j >> 2) * 2) % PAL.length]);
      tower(49, (i, j) => (i === 7 ? 0xf0ede4 : i === 4 && j % 3 ? 0xe8b93a : (i + j) % 7 ? 0x1f8fb0 : 0x2aa3c4));
      // the footbridge: a deck, its sides open ironwork
      K.ink(0x7a7e82).slab(-27.5, 27.5, 95, 95.6, -1.2, 1.2);
      for (const s of [-1, 1])
        LMK.web(
          K,
          [-27.5, 95.6, s * 1.2],
          [27.5, 95.6, s * 1.2],
          [27.5, 98, s * 1.2],
          [-27.5, 98, s * 1.2],
          [0, 0, s],
          0x7a7e82,
          { pitch: 2.4, bar: 0.14 }
        );
    },
  });

  /* the Rova of Antananarivo: the Queen's Palace (Manjakamiadana) — 30 × 20 m, stone, a tower at each corner, 37 m to
     its steep roof's ridge — on Analamanga, the hill some 190 m over the plain, houses up its slopes */
  LMK.def('antananarivo', {
    city: 'Antananarivo|MG',
    title: 'the Rova of Antananarivo',
    h: 227,
    w: 1080,
    build: K => {
      const ST = 0xc9b79a,
        L = 0xddd0b6,
        RF = 0x6f6a66,
        DK = 0x3c342c,
        RD = 0xa85a40,
        Y = 190;
      const HS = [0xc47c58, 0xddc8a4, 0xb5694a, 0xe6dcc6, 0xcf9a6a];
      const g = mound(
        K,
        0,
        0,
        520,
        340,
        [
          [1, 0],
          [0.82, 45],
          [0.6, 100],
          [0.4, 150],
          [0.25, 182],
          [0.215, Y],
          [0.2, Y + 0.2],
        ],
        0x6d7a4c,
        { n: 16, rough: 0.07 }
      );
      // houses up the slopes that face the line
      for (let i = 0; i < 44; i++) {
        const r = ((i * 0.618) % 1) * 4,
          j = 1 + (i % 7),
          [x, y, z] = onMound(g, Math.floor(r), j, (i * 0.37) % 1, r % 1);
        K.ink(HS[i % 5]).slab(x - 6, x + 6, Math.max(0, y - 5), y + 9, z - 5, z + 5);
        K.ink(i % 3 ? RD : RF).slab(x - 6.6, x + 6.6, y + 9, y + 13, z - 5.6, z + 5.6, { t: [1, 5] });
      }
      K.at([0, Y, 0], () => {
        const b = box(0, 0, 30, 20);
        K.ink(0xa89a80).slab(-60, 70, 0, 2, -24, 26, { skip: '-y' });
        LMK.mass(K, b, 2, 22, ST);
        B.band(K, b, 22, 0.8, L, 0.5);
        for (const f of 'flr')
          B.face(K, b, f, W => {
            for (let r = 0; r < 3; r++)
              B.row(-W / 2 + 6, W / 2 - 6, f === 'f' ? 5 : 3, x =>
                LMK.hole(K, x, 3.4 + r * 6.4, 2.2, 4.8, 'round', 0.3, DK)
              );
          });
        B.roof(K, box(0, 0, 22, 14), 22.8, P.gable(14.2), RF, { ridge: 'x', gable: true, wall: ST, ov: 0.6 });
        for (const x of [-15, 15])
          for (const z of [-10, 10]) {
            const t = box(x, z, 6.4, 6.4);
            LMK.mass(K, t, 2, 27, ST);
            B.band(K, t, 27, 0.6, L, 0.4);
            LMK.pyramid(K, x, z, 27.6, 7, 4.4, RF);
            if (z > 0)
              B.face(K, t, 'f', () => {
                for (let r = 0; r < 3; r++) LMK.hole(K, 0, 5 + r * 7, 1.6, 4, 'round', 0.3, DK);
              });
          }
        // the royal chapel and two of the old wooden houses beside it
        const c = box(48, 4, 12, 22),
          ct = box(48, 17, 5.4, 5.4);
        LMK.mass(K, c, 2, 12, ST);
        B.roof(K, c, 12, P.gable(5), RF, { ridge: 'z', gable: true, wall: ST });
        LMK.mass(K, ct, 2, 20, ST);
        LMK.pyramid(K, 48, 17, 20, 6, 6, RF);
        for (const x of [-34, -48]) {
          const h = box(x, 6, 8, 12);
          LMK.mass(K, h, 2, 6.5, 0x6a4a36);
          B.roof(K, h, 6.5, P.gable(8), 0x4f3a2c, { ridge: 'z', gable: true, wall: 0x6a4a36, ov: 0.5 });
        }
      });
    },
  });
})();
