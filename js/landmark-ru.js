'use strict';
/* Landmarks: Russia, Eastern Europe and the Caucasus, Central Asia. */
(() => {
  const B = BUILD,
    P = BUILD.P,
    TAU = Math.PI * 2,
    { wins, box, ring } = LMK,
    GOLD = 0xd9a93a;

  /* a wall's own frame between two points of a plan, a = [x, z] its left end as one looks at it: fn(length) writes
     with x along it from −L / 2, y up, z out of it */
  const seg = (K, a, b, fn) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return K.at([(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0])], () => fn(L));
  };
  /* a round thing whose cells take their ink from fn(i, j): pts [[radius, dy], …] */
  const spun = (K, x, z, y, pts, n, fn, o = {}) =>
    K.loft(
      pts.map(([r, dy]) => ({
        pts: Array.from({ length: n }, (_, j) => {
          const a = (j / n) * TAU + (o.turn ?? Math.PI / n);
          return [x + r * Math.cos(a), y + dy, z + r * Math.sin(a)];
        }),
      })),
      { caps: o.caps ?? 'back', crease: o.crease ?? 40, cell: fn }
    );
  /* an onion dome in two colours: 'swirl', 'check', 'stripe' or 'hoop' */
  const bulb = (K, x, z, y, r, h, n, cols, mode) =>
    spun(K, x, z, y, P.onion(r, h), n, (i, j) => {
      const k =
        mode === 'swirl' ? ((i + j) >> 1) % 2 : mode === 'check' ? (i + j) % 2 : mode === 'hoop' ? i % 2 : j % 2;
      K.ink(cols[k]);
    });
  /* a cross on a spike, h high from y */
  const cross = (K, x, y, z, h, col = GOLD) => {
    K.ink(col, KIND.metal).slab(x - h * 0.035, x + h * 0.035, y, y + h, z - h * 0.035, z + h * 0.035);
    K.slab(x - h * 0.22, x + h * 0.22, y + h * 0.66, y + h * 0.74, z - h * 0.03, z + h * 0.03);
  };
  /* windows round a drum of n sides (their faces' middles): every `step`-th side, from side i0 */
  const drumWins = (K, x, z, y, r, n, w, h, o = {}) =>
    ring(n, r * Math.cos(Math.PI / n), (dx, dz, a, i) => {
      if (i % (o.step ?? 1) === 0 && (o.all || dz > -r * 0.3))
        K.at([x + dx, y, z + dz, -a + Math.PI / 2], () => B.win(K, 0, 0, w, h, { arch: 'round', off: 0.15, ...o }));
    });

  /* St Basil's Cathedral, Moscow: 65 m to the cross of the tent in the middle; nine churches on one basement about
     45 m across — the tented one, four big octagons on the axes (some 45 m), four small ones on the diagonals
     (30 m) —, the bell tower at the south-east corner, tented porches */
  LMK.def('moscow', {
    city: 'Moscow|RU',
    title: "St Basil's Cathedral",
    h: 65,
    w: 51.6,
    budget: 6000,
    build: K =>
      K.at([-3.25, 0, 0], () => {
        const BR = [0xa9483a, 0.7, RIB.y, 0.35],
          WH = 0xe9e2d2,
          GR = 0x3f7d4a,
          b = box(0, 0, 44, 40);
        LMK.mass(K, b, 0, 7, BR);
        B.band(K, b, 6.4, 0.8, WH, 0.3);
        wins(K, b, 'flr', 1.5, 6, 1, 9, 1.6, 3.4, { arch: 'round', frame: WH, fw: 0.35, mode: GLASS.dark });
        // the tented church in the middle
        LMK.drum(K, 0, 0, 7, 6.6, 24, 8, BR, { facet: true });
        for (const y of [17, 24]) LMK.drum(K, 0, 0, y, 6.9, 0.8, 8, WH, { facet: true });
        spun(
          K,
          0,
          0,
          31,
          [
            [6.6, 0],
            [7.6, 1.2],
            [6.2, 3.4],
          ],
          16,
          (i, j) => void K.ink((i + j) % 2 ? WH : 0xa9483a),
          { crease: 1 }
        );
        spun(
          K,
          0,
          0,
          34.4,
          [
            [6.2, 0],
            [4.2, 7.5],
            [2.4, 15],
            [1.5, 20.6],
          ],
          16,
          (i, j) => void K.ink(j % 2 ? 0xa9483a : i % 2 ? 0xd9c36a : GR),
          { crease: 1 }
        );
        LMK.drum(K, 0, 0, 55, 1.7, 3, 8, WH);
        LMK.onion(K, 0, 0, 58, 2.3, 4, 10, GOLD);
        cross(K, 0, 61.6, 0, 3.4);
        // the four big churches on the axes
        [
          [0, 13.5, [GR, 0xd9c23a], 'swirl'],
          [13.5, 0, [0xb8372f, 0xece6d8], 'swirl'],
          [-13.5, 0, [0x2f5ea8, 0xece6d8], 'stripe'],
          [0, -13.5, [0x3f7d4a, 0xb8372f], 'check'],
        ].forEach(([x, z, cols, mode]) => {
          LMK.drum(K, x, z, 7, 4.3, 23, 8, BR, { facet: true });
          for (const y of [14, 22, 29.2]) LMK.drum(K, x, z, y, 4.6, 0.8, 8, WH, { facet: true });
          drumWins(K, x, z, 23.5, 4.3, 8, 0.9, 4.4, { mode: GLASS.dark, frame: WH, fw: 0.25, step: 1 });
          LMK.drum(K, x, z, 30, 3.3, 3.4, 8, BR, { facet: true });
          bulb(K, x, z, 33.4, 4.9, 9, 12, cols, mode);
          cross(K, x, 42, z, 3);
        });
        // the four small ones between them
        [
          [9.6, 9.6, [0x3f7d4a, 0xd9c23a], 'check'],
          [-9.6, 9.6, [0xb8372f, 0x3f7d4a], 'stripe'],
          [9.6, -9.6, [0x2f5ea8, 0xd9c23a], 'swirl'],
          [-9.6, -9.6, [0xb8372f, 0xece6d8], 'check'],
        ].forEach(([x, z, cols, mode]) => {
          LMK.drum(K, x, z, 7, 2.7, 12, 8, BR, { facet: true });
          LMK.drum(K, x, z, 18.6, 2.95, 0.7, 8, WH, { facet: true });
          LMK.drum(K, x, z, 19.3, 2, 2.4, 8, WH, { facet: true });
          bulb(K, x, z, 21.7, 3.3, 6, 12, cols, mode);
          cross(K, x, 27.4, z, 2.4);
        });
        // the bell tower and the porches
        LMK.mass(K, box(25, -6, 7, 7), 0, 19, BR);
        B.band(K, box(25, -6, 7, 7), 18.4, 0.7, WH, 0.25);
        wins(K, box(25, -6, 7, 7), 'fr', 12, 18, 1, 1, 2, 4.6, { arch: 'round', mode: GLASS.dark, frame: WH, fw: 0.3 });
        LMK.drum(K, 25, -6, 19, 3.4, 3.4, 8, BR, { facet: true });
        spun(
          K,
          25,
          -6,
          22.4,
          [
            [3.6, 0],
            [0.9, 10],
          ],
          8,
          (i, j) => void K.ink(j % 2 ? GR : 0xa9483a),
          { crease: 1 }
        );
        LMK.onion(K, 25, -6, 32.2, 1.3, 2.4, 8, GOLD);
        cross(K, 25, 34.2, -6, 2);
        for (const x of [-19, 19]) {
          LMK.mass(K, box(x, 20.5, 6, 6), 0, 9.5, BR);
          B.band(K, box(x, 20.5, 6, 6), 9, 0.6, WH, 0.25);
          B.face(K, box(x, 20.5, 6, 6), 'f', () => LMK.hole(K, 0, 0.3, 2.6, 6, 'round'));
          LMK.pyramid(K, x, 20.5, 9.6, 6.6, 7.4, GR);
        }
      }),
  });

  /* The Motherland Calls, Volgograd: 85 m — the figure 52 m to her raised hand, the sword 33 m — on a slab 2 m
     high on top of Mamayev Kurgan, taken as 60 m over the city along the river */
  LMK.def('volgograd', {
    city: 'Volgograd|RU',
    title: 'The Motherland Calls',
    h: 147,
    w: 350,
    build: K => {
      const C = 0xb9b5aa,
        y0 = 62;
      LMK.hill(
        K,
        0,
        0,
        170,
        130,
        [
          [1, 0],
          [0.82, 12],
          [0.55, 32],
          [0.3, 47],
          [0.14, 56],
          [0.085, 60],
          [0.08, 60.2],
        ],
        0x5f7d48,
        { n: 16, rough: 0.08 }
      );
      LMK.mass(K, box(0, 0, 18, 16), 58, y0, 0x9a968c);
      // the dress and the body, leaning into her stride
      const body = [
        [0, 5.2, 4.6, -1.6],
        [8, 4.6, 4, -0.8],
        [16, 3.6, 3, 0.4],
        [21, 2.7, 2.2, 1.2],
        [26, 3.4, 2.5, 2],
        [30.5, 4.3, 2.2, 2.4],
        [32.2, 1.3, 1.3, 2.7],
      ];
      K.ink(C).loft(
        body.map(([y, rx, rz, cz]) => ({
          pts: Array.from({ length: 10 }, (_, j) => [
            rx * Math.cos((j / 10) * TAU),
            y0 + y,
            cz + rz * Math.sin((j / 10) * TAU),
          ]),
        })),
        { caps: 'front', crease: 50 }
      );
      K.cyl([1.8, y0 + 18, 1.6], [2.4, y0 + 0.6, 7], 2.3, 1.3, 7);
      K.cyl([0.2, y0 + 32, 2.7], [0.8, y0 + 34, 3], 1.1, 1.1, 6, false);
      LMK.ball(K, 1, y0 + 36.2, 3.1, 2.4, C, 8, 5);
      // the left arm calls those behind her, the scarf flies back
      K.ink(C).cyl([3.6, y0 + 30, 2.3], [11, y0 + 31.5, -0.5], 1.5, 1.2, 6, false);
      K.cyl([11, y0 + 31.5, -0.5], [18, y0 + 32.5, -4], 1.2, 0.8, 6);
      LMK.sweep(
        K,
        [
          [-1, y0 + 30.5, 0.8],
          [3, y0 + 29.5, -4],
          [8, y0 + 27.5, -9],
          [13, y0 + 27, -14],
        ],
        u => 2 - 1.5 * u,
        C,
        4
      );
      // the right arm and the sword
      K.ink(C).cyl([-3.6, y0 + 30, 2.3], [-6.4, y0 + 39, 2], 1.5, 1.25, 6, false);
      K.cyl([-6.4, y0 + 39, 2], [-7.4, y0 + 48, 1.2], 1.25, 1, 6);
      K.ink(0xc6cace, KIND.metal).cyl([-7.2, y0 + 46, 1.2], [-9.4, y0 + 85, -0.6], 1.2, 0.3, 4);
      K.cyl([-9.2, y0 + 50.4, 1.1], [-5.4, y0 + 50, 1.1], 0.5, 0.5, 4);
    },
  });

  /* the Church on the Blood, Yekaterinburg: 60 m; five gilded domes over a white upper church on a base of dark
     red granite (the lower church), about 50 m across */
  LMK.def('yekaterinburg', {
    city: 'Yekaterinburg|RU',
    title: 'the Church on the Blood',
    h: 60,
    w: 51,
    build: K => {
      const GR = 0x7c3f3c,
        WH = 0xefeade,
        SH = 0xd8d2c2,
        b = box(0, 0, 50, 44),
        m = box(0, 0, 34, 34);
      LMK.mass(K, b, 0, 9, [GR, 1.5, RIB.y, 0.3]);
      B.band(K, b, 9, 0.8, SH, 0.4);
      wins(K, b, 'flr', 2, 8, 1, 9, 1.8, 4.4, { arch: 'round', frame: SH, fw: 0.3, side: 8 });
      LMK.mass(K, m, 9.8, 30, WH);
      B.band(K, m, 20, 0.6, SH, 0.3);
      // three bays a side under round gables
      for (const s of 'flr')
        B.face(K, m, s, W =>
          B.row(-W / 2, W / 2, 3, (x, i) => {
            const r = i === 1 ? 6.2 : 4.9;
            K.ink(WH).plate(
              Array.from({ length: 9 }, (_, k) => [
                x + r * Math.cos((k / 8) * Math.PI),
                30 + r * Math.sin((k / 8) * Math.PI),
              ]),
              -1.6,
              0
            );
            B.win(K, x, 12, i === 1 ? 4 : 3, i === 1 ? 15 : 13, { arch: 'round', frame: SH, fw: 0.5, off: 0.15 });
            K.ink(GOLD, KIND.metal).circ(x, 31.4 + r * 0.3, r * 0.26, 0.15, 8);
          })
        );
      // the porch
      LMK.mass(K, box(0, 25, 16, 8), 0, 15, WH);
      B.band(K, box(0, 25, 16, 8), 15, 0.6, SH, 0.3);
      B.face(K, box(0, 25, 16, 8), 'f', () => LMK.hole(K, 0, 0.4, 6, 11, 'round', 0.2, 0x4a3b34));
      LMK.drum(K, 0, 25, 15.6, 2.2, 3, 8, WH);
      LMK.turned(
        K,
        0,
        25,
        18.6,
        [
          [2.5, 0],
          [2.3, 1.2],
          [1.2, 2.6],
          [0.1, 3.8],
        ],
        8,
        null
      );
      cross(K, 0, 22.2, 25, 2.2);
      // the drums and the helmets
      const helm = (x, z, y, r, n) => {
        K.ink(GOLD, KIND.metal);
        LMK.turned(
          K,
          x,
          z,
          y,
          [
            [r * 1.04, 0],
            [r, r * 0.3],
            [r * 0.82, r * 0.68],
            [r * 0.5, r * 0.98],
            [r * 0.2, r * 1.2],
            [0.05, r * 1.42],
          ],
          n,
          null
        );
      };
      LMK.drum(K, 0, 0, 30, 8.6, 13, 16, WH);
      LMK.drum(K, 0, 0, 42.2, 9, 0.9, 16, SH);
      drumWins(K, 0, 0, 32.5, 8.6, 16, 1.5, 8, { frame: SH, fw: 0.3 });
      helm(0, 0, 43.1, 8.8, 16);
      cross(K, 0, 55.4, 0, 4.6);
      for (const x of [-12.5, 12.5])
        for (const z of [-12.5, 12.5]) {
          LMK.drum(K, x, z, 30, 3.3, 8.4, 10, WH);
          drumWins(K, x, z, 32, 3.3, 10, 0.9, 4.6, { step: 2 });
          helm(x, z, 38.4, 3.5, 10);
          cross(K, x, 43.3, z, 2.6);
        }
    },
  });

  /* the Opera and Ballet Theatre, Novosibirsk: the dome 60 m across and 35 m high over the round auditorium, a
     portico of twelve columns before it, the stage's block behind (taken as 40 m), 117 m from front to back */
  LMK.def('novosibirsk', {
    city: 'Novosibirsk|RU',
    title: 'the Opera and Ballet Theatre',
    h: 40,
    w: 81,
    build: K => {
      const W = 0xe0d3ae,
        WH = 0xf0ebdc,
        DM = 0xa7adb0,
        f = box(0, 14, 60, 24);
      // the front block and its portico
      LMK.mass(K, f, 0, 22, W);
      B.band(K, f, 22, 1.4, WH, 0.6);
      LMK.mass(K, box(0, 14, 50, 20), 23.4, 26, W);
      wins(K, f, 'f', 5, 20, 1, 2, 3, 11, { arch: 'round', frame: WH, fw: 0.4, in: 2 });
      wins(K, f, 'lr', 3, 20, 2, 4, 2.4, 5.5, { frame: WH, fw: 0.3 });
      K.ink(0xbdb7a6).slab(-25, 25, 0, 2.4, 26, 36, { skip: '-y' });
      B.steps(K, -22, 22, 36, 0, 2.4, 0xbdb7a6);
      B.face(K, f, 'f', () =>
        B.row(-21, 21, 5, x => B.win(K, x, 3.4, 4.6, 13, { arch: 'round', frame: WH, fw: 0.4, off: 0.15 }))
      );
      B.columns(
        K,
        Array.from({ length: 12 }, (_, i) => -22.5 + (45 * i) / 11),
        33.6,
        2.4,
        19.4,
        1.05,
        WH,
        { n: 8 }
      );
      K.ink(WH).slab(-24.5, 24.5, 19.4, 23.4, 26, 35.4);
      K.ink(W).slab(-22, 22, 23.4, 26.6, 26, 34.4, { t: [3, 1] });
      // the round hall under the scaled dome
      LMK.drum(K, 0, -20, 0, 32, 19, 32, W);
      LMK.drum(K, 0, -20, 19, 32.7, 1.4, 32, WH);
      LMK.glazed(K, 0, -20, 3, 17, 32, 32, 20, 7, { a0: -0.3, a1: Math.PI + 0.3, pw: 0.45, off: 0.2 });
      spun(
        K,
        0,
        -20,
        20.4,
        [
          [30.5, 0],
          [29, 4.6],
          [24.6, 8.8],
          [17.5, 12.2],
          [9, 14.1],
          [0.1, 14.8],
        ],
        32,
        (i, j) => void K.ink((i + j) % 2 ? DM : 0xb4babc, KIND.metal)
      );
      // the stage's block and its wings
      LMK.mass(K, box(0, -68, 80, 30), 0, 20, W);
      B.band(K, box(0, -68, 80, 30), 20, 1, WH, 0.4);
      wins(K, box(0, -68, 80, 30), 'flr', 3, 19, 2, 3, 2.4, 5, { in: 1, frame: WH, fw: 0.3, side: 5 });
      LMK.mass(K, box(0, -66, 44, 34), 0, 39, W);
      B.band(K, box(0, -66, 44, 34), 39, 1, WH, 0.5);
      B.band(K, box(0, -66, 44, 34), 28, 0.8, WH, 0.3);
    },
  });

  /* the Russky Bridge, Vladivostok: cable-stayed, the main span 1104 m, 1885.5 m in all (60 + 72 + 3 × 84 either
     side), two A-shaped pylons 321 m high, the deck 70 m up and 29.5 m wide, the stays sheathed white, blue and red */
  LMK.def('vladivostok', {
    city: 'Vladivostok|RU',
    title: 'the Russky Bridge',
    h: 321,
    w: 1886,
    build: K => {
      const CON = 0xb4b2aa,
        DK = 70,
        ST = [0xe9e9e6, 0x3a5fa8, 0xc23a34];
      for (const s of [-1, 1]) {
        const x = s * 552;
        K.ink(CON).slab(x - 16, x + 16, 0, 8, -34, 34, { skip: '-y' });
        // the pylon: two legs that meet at 200 m, a head from there up
        for (const q of [-1, 1])
          K.ink(0xc4c2ba).loft(
            [
              [8, 27, 6.5, 4.5],
              [66, 20, 5.6, 4],
              [140, 10.5, 4.8, 3.6],
              [204, 3, 4.2, 3.2],
            ].map(([y, z, hx, hz]) => ({
              pts: [
                [x - hx, y, q * z - hz],
                [x + hx, y, q * z - hz],
                [x + hx, y, q * z + hz],
                [x - hx, y, q * z + hz],
              ],
            })),
            { crease: 1 }
          );
        K.ink(0xc4c2ba).slab(x - 4.2, x + 4.2, 200, 321, -6.2, 6.2, { t: [1, 2.4] });
        K.slab(x - 4, x + 4, 56, 63, -21, 21);
        // the stays: to the main span and to the side spans
        for (const q of [-1, 1]) {
          for (let i = 0; i < 16; i++) {
            K.ink(ST[Math.floor(i / 5.4)]).cyl(
              [x - s * 2, 312 - i * 6.8, q * 3],
              [x - s * (60 + i * 32), DK, q * 12],
              0.55,
              0.55,
              3,
              false
            );
          }
          for (let i = 0; i < 12; i++) {
            K.ink(ST[Math.floor(i / 4)]).cyl(
              [x + s * 2, 312 - i * 9, q * 3],
              [x + s * (50 + i * 30), DK, q * 12],
              0.55,
              0.55,
              3,
              false
            );
          }
        }
        for (const d of [84, 168, 252, 324, 384])
          K.ink(CON).slab(x + s * d - 3, x + s * d + 3, 0, DK - 3.2, -9, 9, { skip: '-y', t: [0.6, 2] });
      }
      K.ink(0xd4d6d6).slab(-943, 943, DK - 3.2, DK, -13, 13, { skip: '' });
      K.ink(0x55585c).slab(-943, 943, DK, DK + 0.4, -11, 11);
    },
  });

  /* Königsberg Cathedral, Kaliningrad: brick Gothic, 88.5 m long and about 30 m across the west front, the south
     tower's spire 50.75 m; drawn as it is best known, the west front toward the camera and the nave going off to
     the right */
  LMK.def('kaliningrad', {
    city: 'Kaliningrad|RU',
    title: 'Königsberg Cathedral',
    h: 50.75,
    w: 64.4,
    build: K =>
      K.at([3.05, 0, 0, Math.PI / 3], () => {
        const BR = [0xa4513c, 0.8, RIB.y, 0.3],
          TL = [0xa64a36, 0.9, RIB.x, 0.4],
          WH = 0xe6dfd0,
          CU = 0x4f7a6a;
        // the nave, the choir
        const nv = box(-1, 0, 62, 27),
          ch = box(37, 0, 14, 15);
        LMK.mass(K, nv, 0, 15, BR);
        B.roof(K, nv, 15, P.gable(16), TL, { gable: true, wall: 0xa4513c, ridge: 'x', ov: 0.5, ovg: 0 });
        wins(K, nv, 'f', 3.5, 14, 1, 9, 2, 9, { arch: 'pointed', frame: WH, fw: 0.3, in: 2 });
        B.face(K, nv, 'f', W =>
          B.row(-W / 2, W / 2, 10, x =>
            K.ink(0x96483a).slab(x - 0.6, x + 0.6, 0, 13.5, 0, 1.6, { skip: '-y', t: [0, 0.7] })
          )
        );
        LMK.mass(K, ch, 0, 15, BR);
        B.roof(K, ch, 15, P.gable(12), TL, { ridge: 'x', ov: 0.4 });
        wins(K, ch, 'fr', 3.5, 14, 1, 3, 1.8, 9, { arch: 'pointed', frame: WH, fw: 0.3, side: 3 });
        // the west front: the north half under a gable, the south tower with the clock and the spire
        const nt = box(-38, -7.5, 12, 15),
          st = box(-38, 7.5, 12, 15);
        LMK.mass(K, nt, 0, 29, BR);
        B.roof(K, nt, 29, P.gable(9), TL, { gable: true, wall: 0xa4513c, ridge: 'z', ov: 0.2, ovg: 0 });
        LMK.mass(K, st, 0, 31, BR);
        B.band(K, st, 31, 0.8, WH, 0.3);
        for (const [bx, n] of [
          [nt, 3],
          [st, 3],
        ])
          B.face(K, bx, 'l', W => {
            for (const y of [3, 13, 21])
              B.row(-W / 2 + 1, W / 2 - 1, n, x =>
                LMK.hole(K, x, y, 2.2, y === 3 ? 7.4 : 6.4, 'pointed', 0.16, 0xd9cdb8)
              );
            B.row(-W / 2 + 1, W / 2 - 1, n, x => LMK.hole(K, x, 14, 1.2, 5, 'pointed', 0.3, 0x3a302c));
          });
        B.face(K, st, 'f', W => {
          for (const y of [13, 21])
            B.row(-W / 2 + 1, W / 2 - 1, 2, x => LMK.hole(K, x, y, 2.4, 6.4, 'pointed', 0.16, 0xd9cdb8));
        });
        B.face(K, box(-38, 0, 12, 30), 'l', () => LMK.hole(K, 0, 0.3, 4, 8, 'pointed', 0.3, 0x3a302c));
        // (the clock's storey: four small gables, the spire between them)
        LMK.mass(K, box(-38, 7.5, 10.4, 10.4), 31.8, 36, BR);
        for (const s of 'flrb')
          B.face(K, box(-38, 7.5, 10.4, 10.4), s, () => {
            K.ink(0xa4513c).plate(
              [
                [-5.2, 36],
                [5.2, 36],
                [0, 41],
              ],
              -1,
              0
            );
            if (s === 'l' || s === 'f') B.clock(K, 0, 35.4, 1.9, 0.15);
          });
        LMK.cone(K, -38, 7.5, 36, 5, 12.6, 8, CU);
        cross(K, -38, 48.4, 7.5, 2.35);
      }),
  });

  /* the Motherland Monument, Kyiv: 102 m — a figure of stainless steel 62 m to the tip of her sword on the
     museum's cone 40 m high; the sword 16 m, the shield 13 m by 8 */
  LMK.def('kyiv', {
    city: 'Kyiv|UA',
    title: 'the Motherland Monument',
    h: 102,
    w: 62,
    build: K => {
      const SS = 0xc3c7cb,
        y0 = 40;
      LMK.turned(
        K,
        0,
        0,
        0,
        [
          [31, 0],
          [30, 5],
          [19, 9],
          [13, 17],
          [9.4, 28],
          [7.6, 40],
          [0.1, 40.1],
        ],
        20,
        [0xaaa79c, 3, RIB.y, 0.25]
      );
      LMK.glazed(K, 0, 0, 0.8, 4.4, 31, 30.2, 20, 4, { a0: 0.2, a1: Math.PI - 0.2, pw: 0.6, off: 0.2 });
      K.ink(SS, KIND.metal);
      const body = [
        [0, 4.4, 3.8],
        [10, 3.9, 3.3],
        [21, 2.8, 2.3],
        [27, 3.5, 2.5],
        [32.5, 4.6, 2.3],
        [34.4, 1.4, 1.4],
      ];
      K.loft(
        body.map(([y, rx, rz]) => ({
          pts: Array.from({ length: 10 }, (_, j) => [
            rx * Math.cos((j / 10) * TAU),
            y0 + y,
            rz * Math.sin((j / 10) * TAU),
          ]),
        })),
        { caps: 'front', crease: 50 }
      );
      K.cyl([0, y0 + 34, 0], [0, y0 + 36.4, 0], 1.2, 1.2, 6, false);
      LMK.ball(K, 0, y0 + 38.8, 0, 2.6, null, 8, 5);
      // the sword in her right hand, the shield in her left
      K.cyl([-3.8, y0 + 32, 0], [-6.6, y0 + 41, 0.6], 1.5, 1.2, 6, false);
      K.cyl([-6.6, y0 + 41, 0.6], [-7, y0 + 48.4, 1], 1.2, 1, 6);
      K.slab(-7.9, -6.1, y0 + 46, y0 + 62, 0.7, 1.3, { t: [0.75, 0.2] });
      K.slab(-9.6, -4.4, y0 + 48.6, y0 + 49.6, 0.5, 1.5);
      K.cyl([3.8, y0 + 32, 0], [7, y0 + 40, 0.8], 1.5, 1.2, 6, false);
      K.cyl([7, y0 + 40, 0.8], [8.4, y0 + 47, 1.2], 1.2, 1, 6);
      K.slab(5, 13, y0 + 46, y0 + 59, 1.4, 2.2, { t: [1, 0] });
      K.ink(0xaeb3b8, KIND.metal).slab(7.4, 10.6, y0 + 49.5, y0 + 55.5, 2.2, 2.5, { t: [0.5, 0] });
    },
  });

  /* the Opera and Ballet Theatre, Odesa: the round front of the auditorium in two storeys of arches (about 50 m
     across), a portico two storeys high before it with a group of figures on top, a low dome over the hall and the
     stage's block behind; taken as 34 m high */
  LMK.def('odesa', {
    city: 'Odesa|UA',
    title: 'the Opera and Ballet Theatre',
    h: 34,
    w: 53,
    build: K => {
      const ST = 0xd8cab0,
        WH = 0xefe7d6,
        RF = 0x76837f,
        n = 28,
        c = Math.cos(Math.PI / n);
      LMK.drum(K, 0, 0, 0, 25, 18, n, ST);
      LMK.drum(K, 0, 0, 8.2, 25.5, 0.9, n, WH);
      LMK.drum(K, 0, 0, 18, 25.8, 1.6, n, WH);
      ring(n, 25 * c, (x, z, a) => {
        if (z > 1)
          K.at([x, 0, z, -a + Math.PI / 2], () => {
            B.win(K, 0, 1.2, 3, 6, { arch: 'round', frame: WH, fw: 0.4, off: 0.15 });
            B.win(K, 0, 10, 2.8, 6.6, { arch: 'round', frame: WH, fw: 0.4, off: 0.15 });
            K.ink(WH).cyl([2.8, 9.2, 0.5], [2.8, 18, 0.5], 0.42, 0.36, 5, false);
          });
      });
      LMK.drum(K, 0, 0, 19.6, 20.5, 4.6, n, ST);
      LMK.drum(K, 0, 0, 24.2, 21, 0.9, n, WH);
      ring(n, 20.5 * c, (x, z, a) => {
        if (z > 1) K.at([x, 20.6, z, -a + Math.PI / 2], () => B.win(K, 0, 0, 1.8, 2.6, { arch: 'round', off: 0.15 }));
      });
      LMK.turned(
        K,
        0,
        0,
        25.1,
        [
          [20.6, 0],
          [19, 2.6],
          [14, 5],
          [6.5, 6.4],
          [0.1, 6.9],
        ],
        n,
        [RF, 1.6, RIB.y, 0.3]
      );
      K.ink(WH).cyl([0, 31.8, 0], [0, 33, 0], 1.6, 0.4, 8);
      // the portico: an arch below, a loggia above, the figures on its attic
      const p = box(0, 27, 19, 9);
      LMK.mass(K, p, 0, 19.6, ST);
      B.band(K, p, 8.2, 0.9, WH, 0.4);
      B.band(K, p, 19.6, 1.4, WH, 0.6);
      LMK.mass(K, box(0, 27, 15, 7), 21, 24, ST, { t: [2, 1.5] });
      B.face(K, p, 'f', () => {
        LMK.hole(K, 0, 0.4, 5, 7, 'round', 0.2, 0x3d352e);
        for (const x of [-6.2, 6.2]) LMK.hole(K, x, 0.4, 2.6, 6, 'round', 0.2, 0x3d352e);
        B.win(K, 0, 10, 4.6, 8, { arch: 'round', frame: WH, fw: 0.5, off: 0.15 });
        for (const x of [-6.2, 6.2]) B.win(K, x, 10, 2.2, 6.4, { arch: 'round', frame: WH, fw: 0.4, off: 0.15 });
      });
      B.columns(K, [-9, -3.6, 3.6, 9], 32.2, 9.2, 19.6, 0.5, WH, { n: 6 });
      K.ink(WH).slab(-10, 10, 8.2, 9.2, 31.4, 33);
      K.slab(-10, 10, 0, 8.2, 31.6, 32.8, { skip: '-y' });
      B.face(K, box(0, 27.2, 19, 9), 'f', () => LMK.hole(K, 0, 0.4, 5, 7, 'round', 1.25, 0x3d352e));
      K.ink(0x8d8470).slab(-3.4, 3.4, 24, 26.6, 25.5, 28.5, { t: [1.6, 0.8] });
      LMK.ball(K, 0, 27.4, 27, 1, 0x8d8470, 6, 4);
      // the stage's block
      const s = box(0, -27, 52, 34);
      LMK.mass(K, s, 0, 20, ST);
      B.band(K, s, 8.2, 0.9, WH, 0.3);
      B.band(K, s, 20, 1.2, WH, 0.5);
      wins(K, s, 'lr', 1.2, 8, 1, 6, 2.4, 5, { arch: 'round', frame: WH, fw: 0.35 });
      wins(K, s, 'lr', 10, 19, 1, 6, 2.4, 6, { arch: 'round', frame: WH, fw: 0.35 });
      B.face(K, s, 'f', () => {
        for (const x of [-23.2, 23.2]) {
          B.win(K, x, 1.2, 1.8, 5, { arch: 'round', frame: WH, fw: 0.3, off: 0.15 });
          B.win(K, x, 10, 1.8, 6, { arch: 'round', frame: WH, fw: 0.3, off: 0.15 });
        }
      });
      LMK.mass(K, box(0, -29, 36, 24), 21.2, 28.6, ST);
      B.band(K, box(0, -29, 36, 24), 28.6, 0.9, WH, 0.4);
      B.roof(K, box(0, -29, 36, 24), 29.5, P.gable(4.5), [RF, 1.6, RIB.x, 0.3], { ov: 0.3 });
    },
  });

  /* Derzhprom, Kharkiv: three groups of concrete towers 6 to 13 storeys high (63 m), joined by bridges over two
     streets, set on an arc round the square — some 250 m from end to end */
  LMK.def('kharkiv', {
    city: 'Kharkiv|UA',
    title: 'Derzhprom',
    h: 63,
    w: 251,
    budget: 6000,
    build: K => {
      const C = 0xb9b5aa,
        C2 = 0xa9a59a,
        R = 170,
        FL = 4.5;
      const on = (t, fn) => K.at([R * Math.sin(t), 0, R * (1 - Math.cos(t)) - 14, -t], fn);
      const tower = (b, h, sides, cols, side) => {
        LMK.mass(K, b, 0, h, C);
        B.band(K, b, h - 1.3, 0.9, C2, 0.25);
        wins(
          K,
          b,
          sides,
          2.2,
          2.2 + Math.floor((h - 4) / FL) * FL,
          Math.floor((h - 4) / FL),
          cols,
          (b[1] - b[0]) / cols - 1.3,
          2.9,
          { side, in: 0.5 }
        );
      };
      [
        [-0.52, 40, 50, 28, 36],
        [0, 56, 63, 34, 48],
        [0.52, 50, 40, 28, 36],
      ].forEach(([t, hl, hr, hc, hb]) =>
        on(t, () => {
          tower(box(-21, 8, 16, 22), hl, 'flr', 4, 5);
          tower(box(21, 8, 16, 22), hr, 'flr', 4, 5);
          tower(box(-21, -16, 13, 26), hl - 14, 'lr', 3, 6);
          tower(box(21, -16, 13, 26), hr - 14, 'lr', 3, 6);
          tower(box(0, 2, 26, 12), hc, 'f', 7, 3);
          tower(box(0, -16, 15, 16), hb, 'f', 4, 3);
          // the stairs' glazed strips
          for (const x of [-21, 21]) K.glass(GLASS.room, 0).rect(x - 0.9, 3, x + 0.9, (x < 0 ? hl : hr) - 3, 19.3);
        })
      );
      // the bridges over the streets
      for (const t of [-0.26, 0.26])
        on(t, () => {
          for (const [z, y, h] of [
            [12, 18.5, 4],
            [12, 31.5, 4],
            [-12, 23, 4.5],
          ]) {
            const b = box(0, z, 36, 5);
            K.ink(C).slab(b[0], b[1], y, y + h, b[2], b[3]);
            B.face(K, b, 'f', W =>
              B.row(-W / 2 + 4, W / 2 - 4, 8, x =>
                K.glass(GLASS.room, y).rect(x - 1.3, y + 1, x + 1.3, y + h - 0.8, 0.15)
              )
            );
          }
        });
    },
  });

  /* the National Library of Belarus, Minsk: a rhombicuboctahedron of glass (taken as 55 m high, its edge 22.8 m)
     on a neck over a round podium of three storeys; 73.6 m in all */
  LMK.def('minsk', {
    city: 'Minsk|BY',
    title: 'the National Library of Belarus',
    h: 73.6,
    w: 124,
    build: K => {
      const ST = 0xc9ccd0,
        FR = 0x5d7f9c,
        TINT = 0x245478,
        a = 22.8,
        h = a / 2,
        H = (a * (1 + Math.SQRT2)) / 2,
        yc = 18 + H;
      LMK.drum(K, 0, 0, 0, 62, 11, 36, ST);
      LMK.glazed(K, 0, 0, 1.5, 10, 62, 62, 36, 4.2, { a0: -0.2, a1: Math.PI + 0.2, pw: 0.8, off: 0.2 });
      LMK.drum(K, 0, 0, 11, 44, 4, 36, 0xb9bdc2);
      LMK.glazed(K, 0, 0, 11.6, 14.4, 44, 44, 30, 3, { a0: -0.2, a1: Math.PI + 0.2, pw: 0.8, off: 0.2 });
      // the way in: a tall glazed front like an open book
      K.ink(ST).slab(-15, 15, 0, 15, 50, 64, { skip: '-y' });
      for (const s of [-1, 1])
        K.at([s * 7.4, 0, 64.2, s * 0.2], () => K.glass(GLASS.room, 0, TINT).rect(-6.6, 1, 6.6, 13.6, 1.6));
      LMK.drum(K, 0, 0, 15, 12, 4, 8, 0x8e99a4);
      // the polyhedron: a square below, two rings of eight, a square on top
      const oct = [
          [H, -h],
          [H, h],
          [h, H],
          [-h, H],
          [-H, h],
          [-H, -h],
          [-h, -H],
          [h, -H],
        ],
        sq = [
          [h, -h],
          [h, h],
          [h, h],
          [-h, h],
          [-h, h],
          [-h, -h],
          [-h, -h],
          [h, -h],
        ];
      const R = [
        sq.map(([x, z]) => [x, yc - H, z]),
        oct.map(([x, z]) => [x, yc - h, z]),
        oct.map(([x, z]) => [x, yc + h, z]),
        sq.map(([x, z]) => [x, yc + H, z]),
      ];
      const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
      const face = (p, q, r, s, n) => {
        const mid = mix(mix(p, q, 0.5), mix(s, r, 0.5), 0.5),
          out = [mid[0], mid[1] - yc, mid[2]],
          l = Math.hypot(...out),
          o = out.map(v => (v / l) * 0.35);
        K.ink(FR).quadO(p, q, r, s, out);
        const at = (u, v) => {
          const g = mix(mix(p, q, u), mix(s, r, u), v);
          return [g[0] + o[0], g[1] + o[1], g[2] + o[2]];
        };
        if (
          Math.hypot(s[0] - p[0], s[1] - p[1], s[2] - p[2]) < 0.01 ||
          Math.hypot(r[0] - q[0], r[1] - q[1], r[2] - q[2]) < 0.01
        )
          return void K.glass(GLASS.room, 0, TINT).quadO(
            at(0.1, 0.12),
            at(0.9, 0.12),
            at(0.5, 0.88),
            at(0.5, 0.88),
            out
          );
        for (let i = 0; i < n; i++)
          for (let j = 0; j < n; j++)
            K.glass(GLASS.room, 0, TINT).quadO(
              at((i + 0.08) / n, (j + 0.08) / n),
              at((i + 0.92) / n, (j + 0.08) / n),
              at((i + 0.92) / n, (j + 0.92) / n),
              at((i + 0.08) / n, (j + 0.92) / n),
              out
            );
      };
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 8; j++) {
          // (a triangle: the ring's two points are one — its apex up or down)
          if (i === 0 && j % 2) face(R[1][j], R[1][(j + 1) % 8], R[0][j], R[0][j], 1);
          else face(R[i][j], R[i][(j + 1) % 8], R[i + 1][(j + 1) % 8], R[i + 1][j], 4);
        }
      face(R[3][0], R[3][2], R[3][4], R[3][6], 4);
      face(R[0][0], R[0][2], R[0][4], R[0][6], 1);
      K.ink(ST).slab(-5, 5, yc + H, yc + H + 0.6, -5, 5);
    },
  });

  /* the Brest Fortress memorial: the bayonet obelisk 100 m high, titanium over steel, and beside it "Courage" — a
     soldier's head in a rock of concrete 33.5 m high and some 54 m long */
  LMK.def('brest', {
    city: 'Brest|BY',
    title: 'the Brest Fortress memorial',
    h: 100,
    w: 99,
    build: K => {
      const CON = 0x9d9b93,
        DK = 0x5e5c57;
      // the bayonet: four edges, drawn to a point
      K.ink(0xb9bdc1, KIND.metal).loft(
        [
          [0, 3.6],
          [6, 3.3],
          [10, 2.5],
          [60, 1.5],
          [94, 0.6],
          [100, 0.2],
        ].map(([y, r]) => ({
          pts: Array.from({ length: 8 }, (_, j) => {
            const q = j % 2 ? r * 0.42 : r,
              t = (j / 8) * TAU;
            return [-45.4 + q * Math.cos(t), y, q * Math.sin(t)];
          }),
        })),
        { crease: 1 }
      );
      K.ink(0x8c8a84).slab(-49.5, 49.5, 0, 0.8, -16, 20, { skip: '-y' });
      // the rock, its top rising like a banner; the head comes out of its face
      K.at([20, 0, 0], () => {
        K.ink(CON).plate(
          [
            [-29, 0.8],
            [29, 0.8],
            [28.5, 15],
            [23, 27],
            [13, 33.5],
            [3, 31],
            [-7, 25],
            [-17, 21.5],
            [-26, 13],
          ],
          -12,
          2
        );
        K.ink(0x928f87).plate(
          [
            [-27, 0.8],
            [26, 0.8],
            [22, 12],
            [-22, 10],
          ],
          2,
          5
        );
        const head = [
          [3, 5.4, 4.2, 3],
          [7, 7.6, 6.4, 3.6],
          [13, 8.6, 7.2, 3.6],
          [17.5, 8.8, 7.6, 4],
          [22, 8.4, 6.8, 3],
          [27, 6.4, 4.6, 1.4],
          [29.6, 3, 2, 0.6],
        ];
        K.ink(0xa7a59d).loft(
          head.map(([y, rx, rz, cz]) => ({
            pts: Array.from({ length: 10 }, (_, j) => [
              -2 + rx * Math.cos((j / 10) * TAU + 0.314),
              y,
              cz + rz * Math.sin((j / 10) * TAU + 0.314),
            ]),
          })),
          { caps: 'front', crease: 28 }
        );
        // the brow's shade, the nose, the mouth
        K.ink(DK).slab(-8, -3.2, 15.2, 17, 9.6, 11.2, { t: [0, 0.6] });
        K.slab(-0.8, 4, 15.2, 17, 9.6, 11.2, { t: [0, 0.6] });
        K.ink(0xa7a59d).slab(-3.4, -0.6, 10.6, 17.6, 9.6, 12.4, { t: [0.5, 1.1] });
        K.ink(DK).slab(-5, 1, 7.6, 8.4, 8.6, 9.9);
      });
    },
  });

  /* the Holy Trinity Cathedral (Sameba), Tbilisi: 86.1 m to the top of its cross (7.5 m), 70.4 m by 64.7; a cross
     of tall gabled arms stepping up to a drum under a cone, of yellow stone under gilded roofs */
  LMK.def('tbilisi', {
    city: 'Tbilisi|GE',
    title: 'the Holy Trinity Cathedral',
    h: 86.1,
    w: 65.4,
    build: K => {
      const ST = [0xd8be88, 1.2, RIB.y, 0.2],
        S2 = 0xd8be88,
        L = 0xe6d3a4,
        RF = 0xc79f45,
        DK = 0x4b3f30;
      const arm = (b, y0, y1, rise, ridge) => {
        LMK.mass(K, b, y0, y1, ST);
        B.roof(K, b, y1, P.gable(rise), RF, { gable: true, wall: S2, ridge, ov: 0.6, ovg: 0.1 });
      };
      LMK.mass(K, box(0, 0, 65, 70), 0, 3, 0xc4b08a);
      // the corners, the porch, the arms of the cross
      for (const x of [-20, 20]) for (const z of [-20, 20]) arm(box(x, z, 19, 22), 3, 21, 5, 'z');
      for (const x of [-20, 20])
        B.face(K, box(x, 20, 19, 22), 'f', () => {
          B.win(K, 0, 7, 1.6, 10, { arch: 'round', frame: L, fw: 0.5, off: 0.15 });
          LMK.hole(K, 0, 22, 1.2, 2.4, 'round', 0.15, DK);
        });
      wins(K, box(0, 0, 59, 62), 'lr', 7, 19, 1, 4, 1.5, 9, { arch: 'round', frame: L, fw: 0.4 });
      arm(box(0, 0, 62, 21), 3, 35, 8, 'x');
      arm(box(0, 0, 21, 66), 3, 35, 8, 'z');
      arm(box(0, 31, 27, 8), 3, 19, 6, 'z');
      B.face(K, box(0, 31, 27, 8), 'f', () => {
        LMK.hole(K, 0, 3.2, 5, 9.5, 'round', 0.2, DK);
        for (const x of [-9, 9]) B.win(K, x, 6, 1.4, 8, { arch: 'round', frame: L, fw: 0.4, off: 0.15 });
      });
      B.face(K, box(0, 0, 21, 66), 'f', () => {
        K.ink(L).poly(B.outline(0, 20, 9, 17, 'round'), 0.15);
        B.win(K, 0, 26, 2.2, 12, { arch: 'round', off: 0.3 });
        for (const x of [-3.2, 3.2]) B.win(K, x, 26, 1.2, 8, { arch: 'round', off: 0.3 });
      });
      for (const s of 'lr')
        B.face(K, box(0, 0, 62, 21), s, () => {
          K.ink(L).poly(B.outline(0, 9, 9, 28, 'round'), 0.15);
          B.win(K, 0, 12, 2.2, 20, { arch: 'round', off: 0.3 });
          for (const x of [-3.2, 3.2]) B.win(K, x, 12, 1.2, 14, { arch: 'round', off: 0.3 });
        });
      // the square under the drum, gabled each way
      LMK.mass(K, box(0, 0, 24, 24), 35, 49, ST);
      B.roof(K, box(0, 0, 24, 15), 49, P.gable(5), RF, { gable: true, wall: S2, ridge: 'x', ov: 0.5, ovg: 0.1 });
      B.roof(K, box(0, 0, 15, 24), 49, P.gable(5), RF, { gable: true, wall: S2, ridge: 'z', ov: 0.5, ovg: 0.1 });
      for (const s of 'flr')
        B.face(K, box(0, 0, 24, 24), s, () => B.win(K, 0, 44, 1.6, 7, { arch: 'round', frame: L, fw: 0.4, off: 0.15 }));
      // the drum and its cone
      LMK.drum(K, 0, 0, 49, 8.4, 20, 16, ST);
      LMK.drum(K, 0, 0, 68, 8.8, 1.2, 16, L);
      drumWins(K, 0, 0, 54.5, 8.4, 16, 1.2, 11.5, { frame: L, fw: 0.35 });
      LMK.cone(K, 0, 0, 69.2, 9.6, 9.6, 16, RF);
      cross(K, 0, 78.6, 0, 7.5);
    },
  });

  /* the Alphabet Tower, Batumi: 130 m; a cage of steel tube about a core, two bands wound round it like a double
     helix that carry the 33 letters of the alphabet (plain plates here), a glazed ball at the top */
  LMK.def('batumi', {
    city: 'Batumi|GE',
    title: 'the Alphabet Tower',
    h: 130,
    w: 26,
    build: K => {
      const SL = 0xb9c0c6,
        R = 9.5,
        helix = (u, a0, r = R) => [r * Math.cos(a0 + u * TAU * 2.5), 3 + 94 * u, r * Math.sin(a0 + u * TAU * 2.5)];
      LMK.drum(K, 0, 0, 0, 12.4, 2.4, 16, 0x9a9c9e);
      LMK.drum(K, 0, 0, 2.4, 3.2, 98, 8, 0x8f989f);
      LMK.frame(
        K,
        [2.4, 99].map(y =>
          Array.from({ length: 10 }, (_, j) => [R * Math.cos((j / 10) * TAU), y, R * Math.sin((j / 10) * TAU)])
        ),
        SL,
        { pitch: 5.87, bar: 0.08, mode: LATTICE.x, chord: 0.28 }
      );
      for (const a0 of [0, Math.PI]) {
        LMK.sweep(
          K,
          LMK.path(48, u => helix(u, a0, R + 0.6)),
          1,
          0xd9dde0,
          4
        );
        for (let i = 0; i < 17; i++) {
          const u = (i + 0.5) / 17,
            p = helix(u, a0, R + 1.2),
            a = a0 + u * TAU * 2.5;
          K.at([p[0], p[1], p[2], -a + Math.PI / 2], () => K.ink(0xf2ead0).rect(-1.3, 1.2, 1.3, 4.6, 0.6));
        }
      }
      // the ball: glass between hoops of steel
      LMK.turned(
        K,
        0,
        0,
        97,
        [
          [3.4, 0],
          [6, 2],
          [9, 5],
        ],
        12,
        SL
      );
      spun(
        K,
        0,
        0,
        112,
        Array.from({ length: 11 }, (_, i) => {
          const a = -Math.PI / 2 + (i / 10) * Math.PI;
          return [Math.max(0.05, 13 * Math.cos(a)), 13 * Math.sin(a)];
        }),
        16,
        (i, j) => void (i === 4 || i === 5 ? K.ink(0xdfe3e6) : K.glass(GLASS.room, 0, 0x4f6f86)),
        { caps: 'none' }
      );
      K.ink(SL, KIND.metal).cyl([0, 124.6, 0], [0, 130, 0], 0.5, 0.12, 5);
    },
  });

  /* the Cascade, Yerevan: a stairway of pale stone 50 m wide that climbs 118 m up the hillside over 302 m, in five
     great terraces; on the plateau behind it the stele of 50 m with its gilded top */
  LMK.def('yerevan', {
    city: 'Yerevan|AM',
    title: 'the Cascade',
    h: 162,
    w: 420,
    build: K => {
      const ST = 0xe3d8c0,
        S2 = 0xd2c6ab,
        DK = 0x5c5346,
        rise = 118 / 5,
        run = 302 / 5;
      LMK.hill(
        K,
        0,
        -278,
        205,
        413,
        [
          [1, 0],
          [0.25, 112],
          [0.24, 112.2],
        ],
        0x7f8a5e,
        { n: 20, rough: 0.03 }
      );
      // the stairs as one slope, the terraces across its middle
      K.ribs(S2, 2.4, RIB.y, 0.5).prism(
        [
          [0, 150],
          [118, -152],
          [118, -170],
          [0, -170],
        ],
        -25,
        25
      );
      for (let i = 0; i < 5; i++) {
        const y = rise * i,
          z = 150 - run * i,
          top = y + 17,
          zb = 150 - (302 * top) / 118;
        K.ink(ST).slab(-15, 15, y, top, zb, z - 12, { skip: '-y' });
        K.ink(S2).slab(-16, 16, top, top + 1.2, zb, z - 11.4);
        K.at([0, 0, z - 12], () => {
          K.ink(S2).rect(-9, y + 2.5, 9, top - 2.5, 0.2);
          LMK.hole(K, 0, y + 3.5, 5, 10, 'round', 0.4, DK);
          for (const x of [-11.8, 11.8]) LMK.hole(K, x, y + 2, 2.4, 6, 'round', 0.2, DK);
        });
        // (the balustrades either side of the stairs)
        for (const s of [-1, 1])
          K.ink(ST).prism(
            [
              [y + 1, z + 2],
              [y + rise + 3.4, z - run],
              [y + rise, z - run],
              [Math.max(0, y - 2.4), z + 2],
            ],
            s * 25 - 1.2,
            s * 25 + 1.2
          );
      }
      K.ink(ST).slab(-25, 25, 112, 119.5, -172, -152);
      // the stele
      K.ink(0xcfc4ac).slab(-2.6, 2.6, 112, 155, -232, -227, { t: [0.8, 0.8] });
      K.ink(GOLD, KIND.metal).slab(-1.8, 1.8, 155, 162, -231.3, -227.7, { t: [0.9, 0.9] });
    },
  });

  /* the Flame Towers, Baku: three towers of blue glass in the shape of flames, 182, 165 and 161 m, on one podium */
  LMK.def('baku', {
    city: 'Baku|AZ',
    title: 'the Flame Towers',
    h: 182,
    w: 206,
    budget: 5000,
    build: K => {
      const TINT = 0x2f5f8c,
        FR = 0x8fb2cf,
        R = 31;
      const flame = (cx, cz, H, back) => {
        const ys = [];
        for (let y = 12; y < H - 12; y += 11.2) ys.push(y, y + 9.4);
        ys.push(H - 5, H);
        K.loft(
          ys.map(y => {
            const t = y / H,
              s =
                t < 0.3
                  ? 0.8 + 0.2 * Math.sin((Math.PI / 2) * (t / 0.3))
                  : Math.max(0.012, Math.cos((Math.PI / 2) * ((t - 0.3) / 0.7)) ** 0.85),
              d = (1 - s) * R * (t < 0.3 ? -0.4 : 0.55);
            return {
              pts: Array.from({ length: 12 }, (_, j) => {
                const a = back + (j / 12) * TAU,
                  r = R * s * (0.76 + 0.24 * Math.cos(3 * (a - back)));
                return [cx + d * Math.cos(back) + r * Math.cos(a), y, cz + d * Math.sin(back) + r * Math.sin(a)];
              }),
            };
          }),
          { crease: 35, cell: i => void (i % 2 ? K.ink(FR) : K.glass(GLASS.room, 0, TINT)) }
        );
      };
      const pod = box(0, 0, 196, 120);
      LMK.mass(K, pod, 0, 13, 0xc8c2b4);
      LMK.curtain(K, pod, 'flr', 1.5, 12, 30, 5.2, { pw: 0.8, side: 18, tint: TINT, off: 0.3 });
      flame(0, -22, 182, Math.PI / 2);
      flame(-66, 22, 165, 0.25);
      flame(66, 22, 161, Math.PI - 0.25);
    },
  });

  /* Bayterek, Astana: 105 m — a white trunk of steel ribs and hoops that opens into branches at 97 m, a ball of
     gilded glass 22 m across in them */
  LMK.def('astana', {
    city: 'Astana|KZ',
    title: 'Bayterek',
    h: 105,
    w: 42,
    build: K => {
      const WH = 0xf0f0ec,
        prof = [
          [2, 13.5],
          [9, 9.2],
          [20, 6.8],
          [40, 6.2],
          [58, 6.6],
          [70, 8],
          [79, 10.2],
          [87, 12],
          [94, 12.7],
          [98, 12.4],
        ];
      LMK.drum(K, 0, 0, 0, 21, 2.2, 24, 0xdad8d0);
      LMK.drum(K, 0, 0, 2.2, 16.5, 2.2, 24, 0xe6e4dc);
      LMK.drum(K, 0, 0, 4.4, 5.2, 79, 12, 0xcfd6da);
      LMK.glazed(K, 0, 0, 6, 82, 5.2, 5.2, 12, 9, { tint: 0x3a5f78, pw: 0.7, off: 0.2 });
      LMK.frame(
        K,
        prof.map(([y, r]) =>
          Array.from({ length: 16 }, (_, j) => [r * Math.cos((j / 16) * TAU), y, r * Math.sin((j / 16) * TAU)])
        ),
        WH,
        { pitch: 4.5, bar: 0.1, mode: LATTICE.grid, chord: 0.6 }
      );
      spun(
        K,
        0,
        0,
        94,
        Array.from({ length: 11 }, (_, i) => {
          const a = -Math.PI / 2 + (i / 10) * Math.PI;
          return [Math.max(0.05, 11 * Math.cos(a)), 11 * Math.sin(a)];
        }),
        16,
        (i, j) => void ((i + j) % 2 ? K.ink(0xdcab3c, KIND.metal) : K.glass(GLASS.room, 0, 0xb88a2c)),
        { caps: 'none' }
      );
    },
  });

  /* the Hotel Kazakhstan, Almaty: 102 m with its gilded crown, 26 storeys, a slab of pale ribs 46 m long with
     pointed ends — at its real size, the subject. Behind it Kok-Tobe (250 m over the middle of the city) with the
     television tower (371.5 m) as a backdrop at 0.4 of their size, about as they stand over the hotel seen from the
     city: at real size the hotel was lost at the hill's foot (the user, 2026-12-22) */
  LMK.def('almaty', {
    city: 'Almaty|KZ',
    title: 'the Hotel Kazakhstan and Kok-Tobe',
    h: 248.6,
    w: 384,
    build: K => {
      const RB = 0xdccfb2,
        hx = -95,
        hz = 150,
        S = 0.4,
        plan = [
          [-23, 0],
          [-16, 6.6],
          [-6, 9.6],
          [6, 9.6],
          [16, 6.6],
          [23, 0],
          [16, -6.6],
          [6, -9.6],
          [-6, -9.6],
          [-16, -6.6],
        ];
      LMK.hill(
        K,
        0,
        -45,
        470 * S,
        340 * S,
        [
          [1, 0],
          [0.8, 70],
          [0.56, 150],
          [0.32, 212],
          [0.14, 243],
          [0.065, 250],
          [0.06, 250.2],
        ].map(([k, y]) => [k, y * S]),
        0x4e6f44,
        { n: 18, rough: 0.09 }
      );
      // the tower: a steel shaft, two pods, the mast
      const T = (y0, y1, r0, r1, col, n = 12) =>
        LMK.drum(K, 0, -45, (250 + y0) * S, r0 * S, (y1 - y0) * S, n, col, { r1: r1 * S });
      T(0, 8, 16, 16, 0x9fa3a6);
      T(8, 146, 9, 6.6, 0xc6cacd);
      T(146, 162, 10.5, 10.5, 0xaeb4b9);
      T(162, 240, 6.2, 4.6, 0xc6cacd);
      T(240, 252, 8, 8, 0xaeb4b9);
      LMK.glazed(K, 0, -45, 398 * S, 410 * S, 10.5 * S, 10.5 * S, 12, 5 * S, { a0: 0, a1: Math.PI, off: 0.3 });
      [
        [252, 285, 0xc23a34],
        [285, 315, 0xeeeeea],
        [315, 345, 0xc23a34],
        [345, 371.5, 0xeeeeea],
      ].forEach(([a, b, c], i) => T(a, b, 2.8 - i * 0.6, 2.2 - i * 0.6, c, 6));
      // the hotel before the hill
      K.at([hx, 0, hz], () => {
        LMK.mass(K, box(0, 3, 76, 36), 0, 7, 0xcfc6b2);
        wins(K, box(0, 3, 76, 36), 'flr', 1.6, 6.4, 1, 14, 3.6, 3.6, { side: 7 });
        K.ink(RB).loft(
          [7, 90].map(y => ({ pts: plan.map(([x, z]) => [x, y, z]) })),
          { caps: 'front', crease: 1 }
        );
        for (let i = 0; i < 5; i++)
          seg(K, plan[i], plan[i + 1], L =>
            B.row(-L / 2, L / 2, Math.round(L / 2.4), x => {
              for (let r = 0; r < 8; r++)
                K.glass(GLASS.room, 0, 0x2a3440).rect(x - 0.72, 9.5 + r * 9.8, x + 0.72, 17.6 + r * 9.8, 0.3);
            })
          );
        // the crown
        K.ink(GOLD, KIND.metal).loft(
          [
            [90, 1.03],
            [93.4, 1.08],
          ].map(([y, k]) => ({ pts: plan.map(([x, z]) => [x * k, y, z * k]) })),
          { caps: 'both', crease: 1 }
        );
        for (let i = 0; i < 10; i++) {
          const a = plan[i],
            b = plan[(i + 1) % 10],
            n = i % 5 === 0 || i % 5 === 4 ? 3 : 4;
          for (let k = 0; k < n; k++) {
            const u = (k + 0.5) / n;
            LMK.turned(
              K,
              (a[0] + (b[0] - a[0]) * u) * 1.03,
              (a[1] + (b[1] - a[1]) * u) * 1.03,
              93.4,
              P.cone(1.5, 8.6),
              4,
              null,
              { facet: true }
            );
          }
        }
      });
    },
  });

  /* the Tashkent television tower: 375 m; a trunk of steel lattice braced by three leaning legs up to the pods at
     about 100 m, a slimmer shaft with rings above, the mast in red and white */
  LMK.def('tashkent', {
    city: 'Tashkent|UZ',
    title: 'the Tashkent Tower',
    h: 375,
    w: 100,
    build: K => {
      const SL = 0xc3c7ca,
        DKS = 0x8f969c,
        T = (y0, y1, r0, r1, col, n = 12) => LMK.drum(K, 0, 0, y0, r0, y1 - y0, n, col, { r1 });
      const sq = (x, y, z, r) => [
          [x - r, y, z - r],
          [x + r, y, z - r],
          [x + r, y, z + r],
          [x - r, y, z + r],
        ],
        round = (y, r, n = 8) =>
          Array.from({ length: n }, (_, j) => [r * Math.cos((j / n) * TAU), y, r * Math.sin((j / n) * TAU)]);
      T(0, 6, 15, 15, 0xa7a59d, 16);
      T(6, 95, 3.6, 3.6, DKS, 8);
      LMK.frame(K, [round(6, 9.4), round(50, 8.2), round(95, 7.2)], SL, {
        pitch: 6.4,
        bar: 0.12,
        mode: LATTICE.x,
        chord: 0.7,
      });
      ring(
        3,
        1,
        (x, z) => {
          LMK.frame(K, [sq(x * 46, 0, z * 46, 3.4), sq(x * 30, 38, z * 30, 2.8), sq(x * 7, 92, z * 7, 2)], SL, {
            pitch: i => 5.6 - i * 1.4,
            bar: 0.14,
            mode: LATTICE.x,
            chord: 0.55,
          });
          LMK.web(
            K,
            [x * 30, 36, z * 30],
            [x * 8, 38, z * 8],
            [x * 8, 42, z * 8],
            [x * 30, 40, z * 30],
            [-z, 0, x],
            SL,
            { pitch: 4, bar: 0.16 }
          );
          LMK.web(
            K,
            [x * 30, 36, z * 30],
            [x * 8, 38, z * 8],
            [x * 8, 42, z * 8],
            [x * 30, 40, z * 30],
            [z, 0, -x],
            SL,
            { pitch: 4, bar: 0.16 }
          );
          K.ink(0xa7a59d).slab(x * 46 - 6, x * 46 + 6, 0, 2.4, z * 46 - 6, z * 46 + 6, { skip: '-y' });
        },
        Math.PI / 2
      );
      // the pods
      T(95, 100, 8, 12, DKS, 16);
      T(100, 113, 13.5, 13.5, 0xc9b98f, 16);
      LMK.glazed(K, 0, 0, 101, 112, 13.5, 13.5, 16, 3.6, { off: 0.3, pw: 0.8, a0: -0.2, a1: Math.PI + 0.2 });
      T(113, 119, 11, 9, DKS, 16);
      LMK.cone(K, 0, 0, 119, 9, 5, 16, DKS);
      T(120, 220, 1.8, 1.4, DKS, 6);
      LMK.frame(K, [round(120, 5), round(170, 4.1), round(220, 3.3)], SL, {
        pitch: 4.2,
        bar: 0.12,
        mode: LATTICE.x,
        chord: 0.4,
      });
      for (const y of [150, 185, 218]) T(y, y + 2.4, 6.4, 6.4, DKS);
      [
        [220, 262, 0xeeeeea],
        [262, 300, 0xc23a34],
        [300, 330, 0xeeeeea],
        [330, 355, 0xc23a34],
        [355, 375, 0xeeeeea],
      ].forEach(([a, b, c], i) =>
        LMK.frame(K, [sq(0, a, 0, 2.5 - i * 0.45), sq(0, b, 0, 2.05 - i * 0.45)], c, {
          pitch: 2.6 - i * 0.4,
          bar: 0.18,
          mode: LATTICE.x,
          chord: 0.24,
        })
      );
    },
  });

  /* a minaret: a tapering shaft h high, a band half-way, a corbelled gallery and a cap */
  const minaret = (K, x, z, h, r, col, trim, y0 = 0) => {
    LMK.drum(K, x, z, y0, r, h - 3.2, 10, col, { r1: r * 0.78 });
    LMK.drum(K, x, z, y0 + (h - 3.2) * 0.5, r * 0.89 + 0.2, 1.5, 10, trim);
    LMK.turned(
      K,
      x,
      z,
      y0 + h - 3.2,
      [
        [r * 0.78, 0],
        [r * 1.12, 0.9],
        [r * 1.12, 2],
        [r * 0.6, 2.1],
        [0.1, 3.2],
      ],
      10,
      trim
    );
  };

  /* the Registan, Samarkand: three madrasahs round a square some 75 m across — Ulugh Beg's on the left (56 m by
     81, its portal 34.7 m, minarets 33 m), Tilya-Kori at the back (its front 108 m, the blue dome to the left of
     its portal), Sher-Dor on the right (two ribbed domes beside its portal). The two at the sides are turned 25°
     toward the camera, as the square is always seen from its open end */
  LMK.def('samarkand', {
    city: 'Samarkand|UZ',
    title: 'the Registan',
    h: 34.7,
    w: 243.4,
    budget: 6000,
    build: K => {
      const TAN = [0xc9ac82, 0.9, RIB.y, 0.2],
        T2 = 0xc9ac82,
        BL = 0x2f79a8,
        TQ = 0x38a8a0,
        DK = 0x4d4236;
      /* a madrasah, its front on z = 0: W wide, D deep; o.pw, o.ph its portal, o.sides the walls that are seen */
      const madrasah = (W, D, o) => {
        const b = [-W / 2, W / 2, -D, 0],
          p = [-o.pw / 2, o.pw / 2, -9, 1.5];
        LMK.mass(K, b, 0, 14, TAN);
        B.band(K, b, 12.9, 0.8, BL, 0.2);
        for (const s of o.sides)
          B.face(K, b, s, w => {
            for (const y of [1, 7.4])
              B.row(-w / 2 + 3, w / 2 - 3, Math.round((w - 6) / 7.6), x => {
                if (s !== 'f' || Math.abs(x) > o.pw / 2 + 1.6) LMK.hole(K, x, y, 3.8, 5, 'pointed', 0.15, DK);
              });
          });
        LMK.mass(K, p, 0, o.ph, TAN);
        B.face(K, p, 'f', () => {
          K.ink(BL).rect(-o.pw / 2 + 0.8, 0.5, o.pw / 2 - 0.8, o.ph - 0.8, 0.15);
          K.ink(T2).rect(-o.pw / 2 + 2.8, 0.5, o.pw / 2 - 2.8, o.ph - 2.8, 0.3);
          LMK.hole(K, 0, 0.5, o.pw * 0.56, o.ph * 0.76, 'pointed', 0.45, 0x2b5a7c);
          LMK.hole(K, 0, 0.5, o.pw * 0.2, o.ph * 0.3, 'pointed', 0.6, DK);
          K.ink(0xd9b65e).rect(-o.pw * 0.28, o.ph * 0.76 + 1.2, o.pw * 0.28, o.ph - 3.6, 0.45);
        });
        for (const [x, z, h, r] of o.min) minaret(K, x, z, h, r, TAN, BL);
        for (const [x, z, r] of o.domes || []) {
          LMK.drum(K, x, z, 13, r * 0.86, 7, 12, BL);
          spun(
            K,
            x,
            z,
            20,
            [
              [r * 0.9, 0],
              [r, r * 0.3],
              [r * 0.9, r * 0.7],
              [r * 0.6, r * 1.05],
              [r * 0.25, r * 1.3],
              [0.05, r * 1.42],
            ],
            12,
            (i, j) => void K.ink(j % 2 ? TQ : 0x2f968f)
          );
        }
      };
      K.at([4.95, 0, 0], () => {
        K.at([0, 0, -38], () =>
          madrasah(108, 60, {
            pw: 28,
            ph: 30,
            sides: 'f',
            min: [
              [-52.5, -1.5, 22, 2.6],
              [52.5, -1.5, 22, 2.6],
            ],
            domes: [[-31, -24, 9.5]],
          })
        );
        K.at([-40, 0, 12, Math.PI / 2 - 0.44], () =>
          madrasah(56, 81, {
            pw: 30,
            ph: 34.7,
            sides: 'fl',
            min: [
              [-27, -1, 33, 2.3],
              [27, -1, 33, 2.3],
              [-27, -80, 26, 2.3],
            ],
          })
        );
        K.at([40, 0, 12, -Math.PI / 2 + 0.44], () =>
          madrasah(56, 70, {
            pw: 30,
            ph: 33,
            sides: 'fr',
            min: [
              [-27, -1, 31, 2.3],
              [27, -1, 31, 2.3],
              [27, -69, 26, 2.3],
            ],
            domes: [
              [-21, -11, 6.2],
              [21, -11, 6.2],
            ],
          })
        );
      });
    },
  });

  /* the Monument of Neutrality, Ashgabat: 95 m; three broad white legs that lean together under a shaft with
     viewing decks, a gilded figure of 12 m with a banner behind it on top */
  LMK.def('ashgabat', {
    city: 'Ashgabat|TM',
    title: 'the Monument of Neutrality',
    h: 95,
    w: 70,
    build: K => {
      const WH = 0xf1eee6,
        GD = 0xd9a93a,
        TINT = 0x2f5a78;
      for (let k = 0; k < 3; k++)
        K.at([0, 0, 0, -Math.PI / 2 + (k * TAU) / 3], () => {
          const L = [
            [0, 30, 9, 11],
            [10, 24, 7.6, 9.6],
            [22, 17.5, 6.4, 8.4],
            [34, 11.6, 5.6, 7.4],
            [44, 7.5, 5, 6.6],
            [51, 4.6, 4.6, 6],
          ];
          K.ink(WH).loft(
            L.map(([y, x, t, w]) => ({
              pts: [
                [x - t / 2, y, -w / 2],
                [x + t / 2, y, -w / 2],
                [x + t / 2, y, w / 2],
                [x - t / 2, y, w / 2],
              ],
            })),
            { caps: 'front', crease: 1 }
          );
          K.ink(GD, KIND.metal).loft(
            L.map(([y, x, t]) => ({
              pts: [
                [x + t / 2 - 0.4, y, -1.2],
                [x + t / 2 + 0.35, y, -1.2],
                [x + t / 2 + 0.35, y, 1.2],
                [x + t / 2 - 0.4, y, 1.2],
              ],
            })),
            { caps: 'front', crease: 1 }
          );
        });
      LMK.drum(K, 0, 0, 0, 3, 46, 10, 0x9fb4c2);
      LMK.glazed(K, 0, 0, 2, 45, 3, 3, 10, 6, { tint: TINT, off: 0.2 });
      // the decks where the legs meet, the shaft, the upper deck
      LMK.turned(
        K,
        0,
        0,
        46,
        [
          [6, 0],
          [10.5, 2.4],
          [10.5, 6.4],
          [7, 6.6],
          [0.1, 6.7],
        ],
        20,
        WH
      );
      LMK.glazed(K, 0, 0, 49, 52, 10.5, 10.5, 20, 3, { tint: TINT, off: 0.2, pw: 0.8 });
      LMK.drum(K, 0, 0, 52.6, 5, 22, 12, WH, { r1: 4 });
      ring(6, 1, (x, z) =>
        K.ink(GD, KIND.metal).cyl([x * 5.1, 52.6, z * 5.1], [x * 4.1, 74.6, z * 4.1], 0.35, 0.35, 4, false)
      );
      LMK.turned(
        K,
        0,
        0,
        62,
        [
          [4.6, 0],
          [7.6, 1],
          [7.6, 4.2],
          [4.4, 4.4],
        ],
        16,
        WH,
        { caps: 'none' }
      );
      LMK.glazed(K, 0, 0, 63.2, 66, 7.6, 7.6, 16, 3, { tint: TINT, off: 0.2, pw: 0.8 });
      LMK.turned(
        K,
        0,
        0,
        74.6,
        [
          [4, 0],
          [6.2, 2],
          [6.2, 3.4],
          [0.1, 3.5],
        ],
        12,
        WH
      );
      K.ink(GD, KIND.metal);
      LMK.turned(
        K,
        0,
        0,
        78,
        [
          [4.2, 0],
          [3.4, 1.6],
          [1.8, 3],
          [0.1, 3.1],
        ],
        12,
        null
      );
      // the figure, its arms raised, and the banner
      LMK.figure(K, 0, 81, 0.4, 12, GD, {
        arms: [
          [0.7, 1, 0.1],
          [-0.7, 1, 0.1],
        ],
      });
      K.ink(GD, KIND.metal).loft(
        [
          [81, 2.6],
          [88, 3.6],
          [93, 2.6],
          [95, 0.6],
        ].map(([y, w]) => ({
          pts: [
            [-w, y, -2.2],
            [w, y, -2.2],
            [w * 0.8, y, -1.5],
            [-w * 0.8, y, -1.5],
          ],
        })),
        { caps: 'front', crease: 1 }
      );
    },
  });

  /* the State History Museum on Ala-Too Square, Bishkek: a cube of white marble about 72 m across and 30 m high,
     its upper storeys a box of tall fins over a glazed ground floor; before it the rider of the square's monument
     (17.5 m with its pedestal) and the state flag on its mast of 45 m */
  LMK.def('bishkek', {
    city: 'Bishkek|KG',
    title: 'the State History Museum on Ala-Too Square',
    h: 45,
    w: 84,
    build: K => {
      const WH = 0xeeeae0,
        GRA = 0xb3aea4,
        TINT = 0x2a3a48,
        BZ = 0x6a5238,
        u = box(0, -8, 72, 62);
      LMK.mass(K, box(0, -8, 84, 76), 0, 3.2, GRA);
      B.steps(K, -24, 24, 30, 0, 3.2, GRA);
      LMK.mass(K, box(0, -8, 60, 52), 3.2, 9.4, 0x8f959a);
      LMK.curtain(K, box(0, -8, 60, 52), 'flr', 3.6, 9, 12, 5.4, { pw: 0.86, gap: 0.1, tint: TINT, off: 0.15 });
      LMK.mass(K, u, 9, 28, WH);
      B.band(K, u, 25.6, 2.4, 0xf6f3ea, 2.6);
      LMK.mass(K, box(0, -8, 56, 46), 28, 30, 0xdcd7cc);
      for (const s of 'flr')
        B.face(K, u, s, W => {
          const n = Math.round(W / 5.6),
            bay = W / n;
          for (let i = 0; i <= n; i++)
            K.ink(WH).slab(-W / 2 + i * bay - 0.55, -W / 2 + i * bay + 0.55, 9, 25.6, 0, 2.5);
          B.row(-W / 2, W / 2, n, x => {
            for (const y of [10.4, 18])
              K.glass(GLASS.room, y, TINT).rect(x - bay / 2 + 0.9, y, x + bay / 2 - 0.9, y + 6.6, 0.2);
          });
        });
      // the rider on his pedestal
      K.at([0, 0, 50], () => {
        K.ink(0x8a5c4c).slab(-2.6, 2.6, 0, 10.6, -1.6, 1.6, { skip: '-y', t: [0.5, 0.3] });
        K.ink(GRA).slab(-5, 5, 0, 1.2, -4, 4, { skip: '-y' });
        K.ink(BZ, KIND.metal).cyl([-2, 13.3, 0], [1.6, 13.5, 0], 1, 0.95, 7);
        for (const [x, z, dx] of [
          [-1.7, 0.5, -0.4],
          [-1.7, -0.5, 0.2],
          [1.3, 0.5, 0.5],
          [1.3, -0.5, -0.1],
        ])
          K.cyl([x, 13, z], [x + dx, 10.6, z], 0.32, 0.22, 5, false);
        K.cyl([1.4, 13.8, 0], [2.7, 15.7, 0], 0.62, 0.42, 6, false);
        K.cyl([2.5, 15.8, 0], [3.5, 15.1, 0], 0.42, 0.28, 6);
        K.cyl([-2, 13.6, 0], [-3, 12.4, 0], 0.2, 0.08, 4);
        K.cyl([-0.2, 14, 0], [0, 16.4, 0], 0.62, 0.5, 6);
        LMK.ball(K, 0.05, 16.95, 0, 0.45, null, 6, 4);
        K.cyl([0.1, 16, 0.5], [1.5, 17.4, 0.9], 0.2, 0.14, 4);
      });
      // the flag: red, a sun in its middle
      K.ink(0xc9cccf, KIND.metal).cyl([-32, 0, 46], [-32, 45, 46], 0.5, 0.22, 8);
      K.ink(GRA).slab(-34, -30, 0, 1.6, 44, 48, { skip: '-y' });
      K.ink(0xd2232e).slab(-31.7, -21.7, 37.6, 44, 45.85, 46.15);
      for (const q of [0, Math.PI]) K.at([-26.7, 40.8, 46, q], () => K.ink(0xf2cf2f).circ(0, 0, 1.5, 0.3, 10));
    },
  });

  /* the flagpole of Dushanbe: 165 m, its flag 60 m by 30 — red, white (wider) and green, a gilded crown in the
     middle; behind it the Palace of the Nation, white under gilded domes (taken as 150 m long, the great dome
     about 58 m) */
  LMK.def('dushanbe', {
    city: 'Dushanbe|TJ',
    title: 'the Dushanbe Flagpole and the Palace of the Nation',
    h: 165,
    w: 179.6,
    build: K =>
      K.at([-6.9, 0, 0], () => {
        const WH = 0xf2efe6,
          SH = 0xdcd6c8,
          px = -75,
          pz = 40;
        LMK.drum(K, px, pz, 0, 8, 3.6, 12, 0xbcb7ac);
        K.ink(0xd5d8da, KIND.metal).cyl([px, 3.6, pz], [px, 165, pz], 1.75, 0.6, 10);
        const zf = i => pz + 2.6 * Math.sin(i * 1.15);
        for (let i = 0; i < 6; i++) {
          const x0 = px + 0.6 + i * 10,
            dz = zf(i + 1) - zf(i),
            L = Math.hypot(10, dz);
          K.at([x0 + 5, 0, (zf(i) + zf(i + 1)) / 2, Math.atan2(-dz, 10)], () => {
            [
              [154.4, 163, 0xc8202c],
              [141.6, 154.4, 0xf4f4f0],
              [133, 141.6, 0x1f7a3a],
            ].forEach(([y0, y1, c]) =>
              K.ink(c).slab(-L / 2 - 0.1, L / 2 + 0.1, y0, y1, -0.2, 0.2, { skip: i < 5 ? '-x+x' : '-x' })
            );
            if (i === 2)
              for (const q of [0, Math.PI]) K.at([0, 0, 0, q], () => K.ink(GOLD).rect(-3.2, 144.6, 3.2, 151.4, 0.36));
          });
        }
        // the palace: wings either side of a portico under the great dome, a pavilion with a dome at each end
        const wg = box(20, -34, 150, 40),
          mid = box(20, -30, 48, 54);
        LMK.mass(K, wg, 0, 20, WH);
        B.band(K, wg, 20, 1.2, SH, 0.5);
        wins(K, wg, 'f', 2, 19.4, 3, 30, 2.2, 3.8, { frame: SH, fw: 0.3, in: 2 });
        wins(K, wg, 'lr', 2, 19.4, 3, 7, 2.2, 3.8, { frame: SH, fw: 0.3 });
        LMK.mass(K, mid, 0, 27, WH);
        B.band(K, mid, 27, 1.4, SH, 0.6);
        B.face(K, mid, 'f', () => {
          for (const x of [-18, -12, -6, 0, 6, 12, 18])
            B.win(K, x, 5, 2.6, 17, { arch: 'round', frame: SH, fw: 0.3, off: 0.15 });
        });
        K.ink(SH).slab(-6, 46, 0, 3, -3, 6, { skip: '-y' });
        B.columns(K, [-3, 3.6, 10.2, 16.8, 23.2, 29.8, 36.4, 43], 3.6, 3, 24, 1.1, WH, { n: 8 });
        K.ink(WH).slab(-5.4, 45.4, 24, 28.4, -3, 5.4);
        K.ink(WH).plate(
          [
            [-5.4, 28.4],
            [45.4, 28.4],
            [20, 34],
          ],
          -2,
          5.2
        );
        LMK.drum(K, 20, -30, 28.4, 14, 10, 20, WH);
        drumWins(K, 20, -30, 30, 14, 20, 1.6, 6.4, { frame: SH, fw: 0.3 });
        LMK.drum(K, 20, -30, 38.4, 14.6, 1, 20, SH);
        K.ink(GOLD, KIND.metal);
        LMK.dome(K, 20, -30, 39.4, 14.2, 15, 20, null);
        K.cyl([20, 54, -30], [20, 60, -30], 0.5, 0.12, 5);
        for (const x of [-48, 88]) {
          LMK.mass(K, box(x, -32, 16, 48), 0, 23, WH);
          B.band(K, box(x, -32, 16, 48), 23, 1, SH, 0.5);
          wins(K, box(x, -32, 16, 48), 'f', 4, 21, 1, 3, 2.4, 13, { arch: 'round', frame: SH, fw: 0.3 });
          LMK.drum(K, x, -28, 24, 6, 4, 12, WH);
          K.ink(GOLD, KIND.metal);
          LMK.dome(K, x, -28, 28, 6.2, 6.6, 12, null);
          K.cyl([x, 34.4, -28], [x, 37, -28], 0.25, 0.08, 4);
        }
      }),
  });

  /* the temple of Migjid Janraisig in Gandan monastery, Ulan Bator: a white block with a dark red frieze, some
     30 m square, a second storey and a timber one over it under green tiled roofs that sweep up; taken as 39 m */
  LMK.def('ulan-bator', {
    city: 'Ulan Bator|MN',
    title: 'the temple of Migjid Janraisig',
    h: 39,
    w: 36,
    build: K => {
      const WH = 0xf2efe8,
        MR = 0x6e2a26,
        GN = 0x4d7560,
        RD = 0x94392c,
        FR = 0x2a2422;
      const skirt = (y, X, x1, rise) =>
        K.ribs(GN, 0.8, RIB.x, 0.5).loft(
          [
            [0, 0.4],
            [0.25, 0],
            [0.6, rise * 0.35],
            [1, rise],
          ].map(([t, dy]) => {
            const a = X + (x1 - X) * t;
            return {
              pts: [
                [-a, y + dy, -a],
                [a, y + dy, -a],
                [a, y + dy, a],
                [-a, y + dy, a],
              ],
            };
          }),
          { crease: 25, caps: 'back' }
        );
      LMK.mass(K, box(0, 0, 36, 36), 0, 1.5, 0xb9b4aa);
      LMK.mass(K, box(0, 0, 30, 30), 1.5, 19, WH, { t: [0.6, 0.6] });
      B.band(K, box(0, 0, 28.8, 28.8), 16.2, 2.8, MR, 0.2);
      B.band(K, box(0, 0, 28.8, 28.8), 18.5, 0.4, GOLD, 0.45);
      for (const [y, k] of [
        [4.6, 0.12],
        [10.4, 0.34],
      ])
        for (const s of 'flr')
          B.face(K, box(0, 0, 30 - 2 * k, 30 - 2 * k), s, W =>
            B.row(-W / 2 + 1.5, W / 2 - 1.5, 5, (x, i) => {
              if (s !== 'f' || y > 6 || i !== 2) B.win(K, x, y, 1.5, 2.8, { frame: FR, fw: 0.4, off: 0.15 });
            })
          );
      // the porch
      B.columns(K, [-4, -1.4, 1.4, 4], 18.4, 1.5, 7, 0.32, RD, { n: 6 });
      K.ink(RD).slab(-4.8, 4.8, 7, 8, 15, 19);
      K.ribs(GN, 0.8, RIB.x, 0.5).slab(-5.6, 5.6, 8, 9.6, 15, 19.8, { t: [1.2, 2] });
      B.face(K, box(0, 0, 30, 30), 'f', () => LMK.hole(K, 0, 1.5, 3.4, 5, '', 0.15, 0x5a2a22));
      // the second storey, the timber storey, their roofs
      LMK.mass(K, box(0, 0, 21, 21), 19, 26, WH);
      B.band(K, box(0, 0, 21, 21), 23.6, 2.4, MR, 0.2);
      wins(K, box(0, 0, 21, 21), 'flr', 20, 23.4, 1, 4, 1.4, 2.4, { frame: FR, fw: 0.35, in: 1 });
      skirt(26, 13.4, 7.2, 3.2);
      LMK.mass(K, box(0, 0, 14, 14), 27.6, 32.4, RD);
      wins(K, box(0, 0, 14, 14), 'flr', 29.4, 32, 1, 3, 2.4, 2, { frame: GOLD, fw: 0.25, in: 0.6 });
      skirt(32.4, 9.6, 1.2, 4.4);
      K.ink(GOLD, KIND.metal);
      LMK.turned(
        K,
        0,
        0,
        36.6,
        [
          [1.3, 0],
          [0.9, 0.6],
          [1.1, 1.2],
          [0.5, 1.8],
          [0.05, 2.4],
        ],
        8,
        null
      );
    },
  });

  /* the Shah-Do Shamshira Mosque, Kabul: two storeys of yellow stucco with white dressings in an Italian manner,
     taken as 38 m long and 13 m to its parapet; curved gables over its three bays, turrets with small domes on the
     roof, two minarets */
  LMK.def('kabul', {
    city: 'Kabul|AF',
    title: 'the Shah-Do Shamshira Mosque',
    h: 25,
    w: 39.4,
    build: K => {
      const YL = 0xe3c14c,
        WH = 0xf4f0e4,
        b = box(0, 0, 38, 13);
      LMK.mass(K, b, 0, 13, YL);
      B.band(K, b, 0, 0.9, WH, 0.25);
      B.band(K, b, 6.3, 0.6, WH, 0.3);
      B.band(K, b, 12.4, 0.9, WH, 0.5);
      wins(K, b, 'lr', 1.6, 12, 2, 3, 1.5, 3.4, { arch: 'round', frame: WH, fw: 0.3 });
      // three bays that stand forward, a curved gable on each
      for (const [x, w] of [
        [-14.5, 7.4],
        [0, 9.4],
        [14.5, 7.4],
      ]) {
        const p = box(x, 7, w, 1.6);
        LMK.mass(K, p, 0, 13.6, YL);
        B.band(K, p, 6.3, 0.6, WH, 0.3);
        B.band(K, p, 13, 0.8, WH, 0.4);
        B.face(K, p, 'f', () => {
          for (const s of [-1, 1]) K.ink(WH).slab(s * (w / 2 - 0.5) - 0.4, s * (w / 2 - 0.5) + 0.4, 0.9, 13, 0, 0.3);
          B.win(K, 0, 1.4, x ? 2 : 2.6, 4.2, {
            arch: 'round',
            frame: WH,
            fw: 0.35,
            off: 0.15,
            mode: x ? GLASS.room : GLASS.dark,
          });
          B.win(K, 0, 7.6, x ? 2 : 2.6, 4.2, { arch: 'round', frame: WH, fw: 0.35, off: 0.15 });
          K.ink(WH).plate(
            Array.from({ length: 9 }, (_, i) => [
              (w / 2) * Math.cos((i / 8) * Math.PI),
              13.8 + (x ? 2.4 : 3.2) * Math.sin((i / 8) * Math.PI),
            ]),
            -1.2,
            0
          );
          K.ink(YL).circ(0, 14.9, x ? 0.8 : 1.1, 0.15, 8);
        });
      }
      B.face(K, b, 'f', () => {
        for (const x of [-9, -6.4, 6.4, 9])
          for (const y of [1.6, 7.6]) B.win(K, x, y, 1.4, 3.6, { arch: 'round', frame: WH, fw: 0.3, off: 0.15 });
      });
      // the turrets at the corners, the two minarets
      for (const x of [-17.8, 17.8])
        for (const z of [-5.3, 5.3]) {
          LMK.drum(K, x, z, 13.3, 1, 2.6, 8, WH);
          LMK.onion(K, x, z, 15.9, 1.35, 2.2, 8, 0x6f9a8a);
        }
      for (const x of [-7.6, 7.6]) {
        LMK.drum(K, x, 4, 13.3, 1.5, 4, 8, YL);
        LMK.drum(K, x, 4, 17.3, 2, 0.5, 8, WH);
        LMK.drum(K, x, 4, 17.8, 1.15, 3.4, 8, YL);
        LMK.drum(K, x, 4, 21.2, 1.5, 0.4, 8, WH);
        LMK.onion(K, x, 4, 21.6, 1.4, 2.6, 8, 0x6f9a8a);
        K.ink(GOLD, KIND.metal).cyl([x, 24, 4], [x, 25, 4], 0.1, 0.03, 4, false);
      }
    },
  });

  /* the Blue Mosque (the shrine of Hazrat Ali), Mazar-e-Sharif: all in blue tile on a white court; taken as 70 m
     by 44, a portal of 26 m in the middle of its front, two turquoise domes side by side (about 34 m), four
     minarets of 30 m */
  LMK.def('mazar-e-sharif', {
    city: 'Mazār-e Sharīf|AF',
    title: 'the Blue Mosque',
    h: 36,
    w: 98,
    build: K => {
      const BL = [0x3f82bd, 1.2, RIB.y, 0.15],
        B2 = 0x3f82bd,
        DB = 0x1f4f86,
        TQ = 0x35b0a6,
        YL = 0xd8b24c,
        b = box(0, 0, 70, 44);
      LMK.mass(K, box(0, 2, 98, 66), 0, 1, 0xece8de);
      LMK.mass(K, b, 1, 15, BL);
      B.band(K, b, 13.7, 1, TQ, 0.25);
      B.band(K, b, 7.6, 0.5, YL, 0.2);
      for (const s of 'flr')
        B.face(K, b, s, w => {
          for (const y of [1.8, 8.6])
            B.row(-w / 2 + 3, w / 2 - 3, Math.round((w - 6) / 5.4), x => {
              if (s !== 'f' || (Math.abs(x) > 12.5 && Math.abs(Math.abs(x) - 24) > 7))
                LMK.hole(K, x, y, 2.8, 4.6, 'pointed', 0.15, DB);
            });
        });
      // the portal and the two lesser ones
      for (const [x, w, h] of [
        [0, 22, 26],
        [-24, 12, 19],
        [24, 12, 19],
      ]) {
        const p = box(x, 21, w, 7);
        LMK.mass(K, p, 1, h, BL);
        B.face(K, p, 'f', () => {
          K.ink(TQ).rect(-w / 2 + 0.6, 1.4, w / 2 - 0.6, h - 0.6, 0.15);
          K.ink(B2).rect(-w / 2 + 1.8, 1.4, w / 2 - 1.8, h - 1.8, 0.3);
          LMK.hole(K, 0, 1.4, w * 0.58, h * 0.74, 'pointed', 0.45, DB);
          K.ink(YL).rect(-w * 0.3, h * 0.74 + 2.2, w * 0.3, h - 2.6, 0.45);
          LMK.hole(K, 0, 1.4, w * 0.2, h * 0.3, 'pointed', 0.6, 0x3d3a34);
        });
      }
      for (const x of [-12.5, 12.5]) {
        LMK.drum(K, x, -4, 15, 8.4, 7.4, 16, B2);
        LMK.drum(K, x, -4, 21.4, 8.8, 1, 16, YL);
        drumWins(K, x, -4, 16.4, 8.4, 16, 1.2, 3.6, { mode: GLASS.dark, step: 2 });
        LMK.turned(
          K,
          x,
          -4,
          22.4,
          [
            [8.8, 0],
            [9.2, 2.6],
            [8.5, 5.6],
            [6.4, 8.4],
            [3.2, 10.4],
            [0.1, 11.6],
          ],
          16,
          TQ
        );
        K.ink(GOLD, KIND.metal).cyl([x, 33.8, -4], [x, 36, -4], 0.22, 0.05, 4, false);
      }
      for (const x of [-35, 35]) for (const z of [-22, 22]) minaret(K, x, z, 29, 1.7, B2, TQ, 1);
    },
  });
})();
