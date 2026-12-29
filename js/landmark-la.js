'use strict';
/* Landmarks: Latin America — Mexico, Central America, the Caribbean, South America. (Mexico City's and Rio's are in
   js/landmark-first.js.) A mountain named beside a landmark of a city (Monterrey's, Arequipa's) stands behind it as
   it is seen from the city: drawn small and near, not at its own size 10–20 km away. */
(() => {
  const B = BUILD,
    P = BUILD.P,
    TAU = Math.PI * 2,
    { wins, box, ring, mass, hole, drum, dome, cone, hill, sweep, path } = LMK,
    ink = (K, c) => (Array.isArray(c) ? K.ribs(...c) : K.ink(c));

  /* a mountain's ridge seen from its side: sections at the xs of `prof` [[x, height], …]; its crest at z, the foot
     `df` + `k` × height before it and `db` behind; `top`: the colour of its upper half */
  const ridge = (K, prof, z, df, k, db, col, top) => {
    K.loft(
      prof.map(([x, h]) => ({
        pts: [
          [x, 0, z + df + k * h],
          [x, h * 0.5, z + (df + k * h) * 0.36],
          [x, h, z],
          [x, 0, z - db],
        ],
      })),
      { caps: 'both', crease: 30, cell: (i, j) => void ink(K, j === 1 ? (top ?? col) : col) }
    );
  };
  /* openings painted on the sides of a box: n across each, w × h standing on y */
  const holes = (K, b, sides, y, n, w, h, arch = 'round', col) => {
    for (const s of sides) B.face(K, b, s, W => B.row(-W / 2, W / 2, n, x => hole(K, x, y, w, h, arch, 0.16, col)));
  };
  /* a cross on a top: its foot at (x, y, z), h high */
  const cross = (K, x, y, z, h, col = 0x4a4640) => {
    K.ink(col).slab(x - h * 0.05, x + h * 0.05, y, y + h, z - h * 0.05, z + h * 0.05);
    K.slab(x - h * 0.28, x + h * 0.28, y + h * 0.62, y + h * 0.72, z - h * 0.05, z + h * 0.05);
  };

  /* a block on any outline [[x, z], …] (star-shaped about its middle) from y0 to y1, its top drawn in by `inset`
     and of its own colour if `top` is given */
  const pmass = (K, pts, y0, y1, col, inset = 0, top) => {
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length,
      cz = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    const rg = (y, d) =>
      pts.map(([x, z]) => {
        const l = Math.hypot(x - cx, z - cz) || 1;
        return [x - ((x - cx) / l) * d, y, z - ((z - cz) / l) * d];
      });
    ink(K, col);
    K.loft([{ pts: rg(y0, 0) }, { pts: rg(y1, inset) }], { crease: 1 });
    ink(K, top ?? col);
    K.cap(rg(y1, inset), [0, 1, 0]);
  };
  /* a flat deck w wide and th thick along a path of points (their y its top) */
  const ribbon = (K, pts, w, th, col) => {
    ink(K, col);
    K.loft(
      pts.map((p, i) => {
        const a = pts[Math.max(0, i - 1)],
          b = pts[Math.min(pts.length - 1, i + 1)],
          l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1,
          nx = ((-(b[2] - a[2]) / l) * w) / 2,
          nz = (((b[0] - a[0]) / l) * w) / 2;
        return {
          pts: [
            [p[0] - nx, p[1] - th, p[2] - nz],
            [p[0] + nx, p[1] - th, p[2] + nz],
            [p[0] + nx, p[1], p[2] + nz],
            [p[0] - nx, p[1], p[2] - nz],
          ],
        };
      }),
      { caps: 'both', crease: 30 }
    );
  };

  /* Guadalajara Cathedral: 77.8 × 72.75 m, the two towers with their
     spires of yellow tiles 65.9 m, a dome over the choir */
  LMK.def('zapopan', {
    city: 'Guadalajara|MX',
    title: 'Guadalajara Cathedral',
    h: 65.9,
    w: 73,
    build: K => {
      const ST = [0xb9ac94, 1.2, RIB.y, 0.2],
        LT = 0xd6ccb8,
        YE = [0xe3b838, 1.1, RIB.y, 0.35],
        BLU = 0x3f64a0,
        DK = 0x4a4038;
      const body = box(0, -6, 72, 64),
        nave = box(0, -6, 38, 64);
      mass(K, body, 0, 14, ST);
      B.band(K, body, 14, 0.8, LT, 0.4);
      mass(K, nave, 14.8, 25, ST);
      B.band(K, nave, 25, 0.8, LT, 0.4);
      wins(K, body, 'lr', 5, 12, 1, 6, 2, 4.6, { arch: 'round', frame: LT, fw: 0.4 });
      wins(K, nave, 'lr', 17, 24, 1, 6, 2.2, 4.6, { arch: 'round', frame: LT, fw: 0.4 });
      wins(K, body, 'f', 4, 12, 1, 2, 2.4, 5, { arch: 'round', frame: LT, fw: 0.4, in: 2 });
      // the front between the towers: a portal under a pediment
      const fr = box(0, 28, 22, 6);
      mass(K, fr, 0, 25, ST);
      B.band(K, fr, 25, 0.9, LT, 0.5);
      B.face(K, fr, 'f', () => {
        K.ink(LT).rect(-7, 0, 7, 22, 0.25);
        hole(K, 0, 0, 5, 10.5, 'round', 0.45, DK);
        for (const x of [-5.4, -3.6, 3.6, 5.4]) K.ink(0xc4b9a2).slab(x - 0.5, x + 0.5, 0, 21, 0.25, 1.1);
        B.win(K, 0, 14, 3, 5, { arch: 'round', off: 0.45 });
        K.ink(LT).poly(
          [
            [-11.5, 25.9],
            [11.5, 25.9],
            [0, 31.5],
          ],
          -1.5
        );
      });
      K.ink(ST[0]).slab(-11.5, 11.5, 25.9, 26.2, 26, 29.4);
      // the towers: a square foot, a belfry, an eight-sided stage and the spire with its bands of blue
      for (const s of [-1, 1]) {
        const x = s * 17,
          z = 28.5,
          t = box(x, z, 13, 13),
          bf = box(x, z, 11.4, 11.4);
        mass(K, t, 0, 27, ST);
        B.band(K, t, 27, 1, LT, 0.5);
        holes(K, t, 'f', 15, 1, 2, 5, 'round', DK);
        mass(K, bf, 28, 37.5, ST);
        B.band(K, bf, 37.5, 0.9, LT, 0.5);
        holes(K, bf, 'flr', 29.5, 2, 2.4, 6.4, 'round', DK);
        for (const a of [-1, 1]) for (const c of [-1, 1]) cone(K, x + a * 5, z + c * 5, 38.4, 1.1, 6.5, 6, YE[0]);
        drum(K, x, z, 38.4, 4.9, 4.4, 8, ST);
        B.turned(
          K,
          x,
          z,
          42.8,
          [
            [5.3, 0],
            [5.3, 0.7],
          ],
          8,
          LT,
          { facet: true, caps: 'both' }
        );
        cone(K, x, z, 43.5, 4.9, 20.4, 8, YE);
        for (const f of [0.22, 0.5])
          B.turned(
            K,
            x,
            z,
            43.5 + 20.4 * f,
            [
              [4.9 * (1 - f) + 0.2, 0],
              [4.9 * (1 - f - 0.07) + 0.2, 20.4 * 0.07],
            ],
            8,
            BLU,
            { facet: true, caps: 'none' }
          );
        cross(K, x, 63.7, z, 2.2);
      }
      // the dome behind
      drum(K, 0, -24, 25.8, 8.6, 6, 12, ST);
      dome(K, 0, -24, 31.8, 8.8, 8.6, 12, YE[0]);
      drum(K, 0, -24, 40.2, 1.6, 2.6, 8, LT);
      dome(K, 0, -24, 42.8, 1.8, 1.6, 8, YE[0]);
    },
  });

  /* the Faro del Comercio, Monterrey: a slab 69.8 m high, 12.33 m wide and 1.83 m thick, orange; behind it the
     Cerro de la Silla (1820 m, 1280 m over the city, 9 km off: the saddle between its north and south peaks) as it
     is seen from the square — half as high again as the slab */
  LMK.def('monterrey', {
    city: 'Monterrey|MX',
    title: 'the Faro del Comercio and the Cerro de la Silla',
    h: 105,
    w: 420,
    build: K => {
      ridge(
        K,
        [
          [-210, 2],
          [-172, 26],
          [-125, 56],
          [-88, 66],
          [-62, 84],
          [-40, 105],
          [-22, 93],
          [2, 70],
          [28, 78],
          [50, 96],
          [68, 99],
          [86, 90],
          [102, 93],
          [120, 78],
          [150, 42],
          [182, 16],
          [210, 2],
        ],
        -170,
        40,
        0.9,
        50,
        0x60786a,
        0x7f8a82
      );
      K.ink(0x9c988e).slab(-16, 16, 0, 0.6, -7, 7, { skip: '-y' });
      K.ink(0xd4532a).slab(-6.165, 6.165, 0.6, 69.8, -0.915, 0.915);
      K.ink(0xb8b2a4).slab(8, 14, 0.6, 5, -2.4, 2.4);
    },
  });

  /* Puebla Cathedral: 97.7 × 51 m, the towers 70 m — grey stone, the front's reliefs of white marble, the domes of
     glazed tiles */
  LMK.def('puebla', {
    city: 'Puebla|MX',
    title: 'Puebla Cathedral',
    h: 70,
    w: 52,
    build: K => {
      const ST = [0x7f7b74, 1.3, RIB.y, 0.2],
        LT = 0xb9b5ab,
        WH = 0xe2ded2,
        TILE = 0xd9a43a,
        DK = 0x2e2a28;
      const body = box(0, -6, 51, 84),
        nave = box(0, -6, 22, 84);
      mass(K, body, 0, 17, ST);
      B.band(K, body, 17, 0.8, LT, 0.4);
      mass(K, nave, 17.8, 27, ST);
      B.band(K, nave, 27, 0.8, LT, 0.4);
      mass(K, box(0, -14, 51, 20), 17.8, 27, ST);
      B.band(K, box(0, -14, 51, 20), 27, 0.8, LT, 0.4);
      wins(K, body, 'lr', 6, 15, 1, 7, 2.2, 5.4, { arch: 'round', frame: LT, fw: 0.4 });
      wins(K, nave, 'lr', 19.5, 26, 1, 7, 2, 4, { arch: 'round', frame: LT, fw: 0.3 });
      // the front between the towers: three storeys, white panels, a round gable
      const fr = box(0, 37.5, 23, 9);
      mass(K, fr, 0, 30, ST);
      B.band(K, fr, 12, 0.7, LT, 0.4);
      B.band(K, fr, 22, 0.7, LT, 0.4);
      B.band(K, fr, 30, 0.9, LT, 0.5);
      B.face(K, fr, 'f', () => {
        hole(K, 0, 0, 5, 10, 'round', 0.3, DK);
        for (const x of [-7.6, 7.6]) {
          hole(K, x, 0, 3, 6.4, 'round', 0.3, DK);
          K.ink(WH).rect(x - 1.6, 14, x + 1.6, 20.4, 0.3);
          K.rect(x - 1.4, 24, x + 1.4, 28.6, 0.3);
        }
        K.ink(WH).rect(-2.6, 13.6, 2.6, 21, 0.3);
        B.win(K, 0, 23.6, 3.4, 5, { arch: 'round', off: 0.3, frame: WH, fw: 0.5 });
        for (const x of [-4.4, 4.4]) K.ink(LT).slab(x - 0.5, x + 0.5, 0, 30, 0.2, 1);
        K.ink(ST[0]).poly(
          Array.from({ length: 9 }, (_, i) => [
            6.5 * Math.cos((i / 8) * Math.PI),
            30.9 + 4.6 * Math.sin((i / 8) * Math.PI),
          ]),
          -1
        );
      });
      K.ink(ST[0]).slab(-6.5, 6.5, 30.9, 31.2, 38, 41);
      for (const s of [-1, 1]) {
        const x = s * 18.5,
          z = 36,
          b1 = box(x, z, 12.6, 12.6),
          b2 = box(x, z, 10.4, 10.4);
        mass(K, box(x, z, 14, 14), 0, 33, ST);
        B.band(K, box(x, z, 14, 14), 33, 1, LT, 0.5);
        holes(K, box(x, z, 14, 14), 'f', 20, 1, 1.8, 4.4, 'round', DK);
        mass(K, b1, 34, 48, ST);
        B.band(K, b1, 48, 0.9, LT, 0.5);
        holes(K, b1, 'flr', 36, 2, 2.9, 9.4, 'round', DK);
        mass(K, b2, 48.9, 57.4, ST);
        B.band(K, b2, 57.4, 0.8, LT, 0.5);
        holes(K, b2, 'flr', 50.2, 2, 2.2, 5.6, 'round', DK);
        drum(K, x, z, 58.2, 3.9, 3, 8, ST);
        dome(K, x, z, 61.2, 4.2, 4.6, 8, TILE);
        drum(K, x, z, 65.6, 0.9, 1.6, 6, LT);
        cross(K, x, 67.2, z, 2.8);
      }
      // the dome over the crossing and the small one over the chapel behind
      drum(K, 0, -14, 27.8, 9, 6, 8, ST);
      B.turned(
        K,
        0,
        -14,
        33.8,
        [
          [9.5, 0],
          [9.5, 0.8],
        ],
        8,
        LT,
        { facet: true, caps: 'both' }
      );
      dome(K, 0, -14, 34.6, 9, 9.4, 16, TILE);
      drum(K, 0, -14, 43.8, 1.7, 3, 8, LT);
      dome(K, 0, -14, 46.8, 1.9, 1.8, 8, TILE);
      drum(K, 0, -40, 27.8, 5, 3, 8, ST);
      dome(K, 0, -40, 30.8, 5, 5, 10, TILE);
    },
  });

  /* the Millennial Arch (the Monumental Clock), Tijuana: a steel arch 60 m high over the avenue, a clock hung in
     it by cables */
  LMK.def('tijuana', {
    city: 'Tijuana|MX',
    title: 'the Millennial Arch',
    h: 60,
    w: 54,
    build: K => {
      const H = 57.8,
        hw = 25,
        at = u => {
          const x = -hw + 2 * hw * u;
          return [x, 1.2 + H * (1 - (x / hw) ** 2), 0];
        };
      for (const s of [-1, 1])
        K.ink(0x9a968c).slab(s * hw - 2, s * hw + 2, 0, 2.4, -2.4, 2.4, { skip: '-y', t: [0.5, 0.5] });
      K.ink(0xc6cbd0, KIND.metal);
      sweep(K, path(28, at), 1.3, null, 8);
      // the clock and what holds it
      K.ink(0x34383c).slab(-5, 5, 19, 26, -0.8, 0.8);
      K.glass(GLASS.bright, 19).rect(-4.4, 19.6, 4.4, 25.4, 0.96);
      K.ink(0xb9bec4, KIND.metal);
      for (let i = 2; i <= 26; i += 2) {
        const p = at(i / 28);
        K.cyl(p, [i < 14 ? -5 : i > 14 ? 5 : 0, 26, 0], 0.32, 0.32, 4, false);
      }
      for (const s of [-1, 1]) K.cyl([s * 5, 19, 0], [s * 21, 6, 0], 0.32, 0.32, 4, false);
    },
  });

  /* the Torre del Reformador, Guatemala City: a tower of steel lattice 71.85 m high astride a crossing of two
     streets, a bell in it, a beacon on top */
  LMK.def('guatemala-city', {
    city: 'Guatemala City|GT',
    title: 'the Torre del Reformador',
    h: 71.85,
    w: 23,
    build: K => {
      const WH = 0xd4d8d8,
        DK = 0xaab0b2;
      // [height, the outer edge's half-width, a leg's width]: four legs up to the first platform, then the shaft
      const LEG = [
          [0, 10.6, 3.6],
          [5, 9.3, 3.3],
          [10, 8.2, 3],
          [14.2, 7.4, 2.8],
        ],
        SHAFT = [
          [14.2, 7.4],
          [24, 5.6],
          [34, 4.4],
          [44, 3.5],
          [54, 2.8],
          [63, 2.3],
        ];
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
            WH,
            { pitch: i => LEG[i][2] * 0.5, bar: 0.16, chord: 0.28 }
          );
      LMK.frame(
        K,
        SHAFT.map(([y, r]) => [
          [-r, y, -r],
          [r, y, -r],
          [r, y, r],
          [-r, y, r],
        ]),
        WH,
        { pitch: i => SHAFT[i][1] * 0.62, bar: 0.15, chord: 0.26 }
      );
      K.ink(DK).slab(-8.2, 8.2, 14.2, 15.6, -8.2, 8.2);
      K.slab(-3.6, 3.6, 43.4, 44.4, -3.6, 3.6);
      K.slab(-2.9, 2.9, 62.6, 63.6, -2.9, 2.9);
      for (const q of [0, 1, 2, 3])
        K.at([0, 0, 0, (q * Math.PI) / 2], () =>
          sweep(
            K,
            path(8, u => [-7.4 * Math.cos(Math.PI * u), 4 + 9.6 * Math.sin(Math.PI * u), 8.2]),
            0.3,
            WH,
            4
          )
        );
      K.ink(0x8a6a34, KIND.metal).cyl([0, 15.8, 0], [0, 18, 0], 1.1, 0.5, 8);
      drum(K, 0, 0, 63.6, 1.5, 3.6, 8, WH);
      cone(K, 0, 0, 67.2, 1.7, 2.4, 8, DK);
      K.ink(0x9a9ea0, KIND.metal).cyl([0, 69.4, 0], [0, 71.85, 0], 0.16, 0.05, 4);
    },
  });

  /* the F&F Tower, Panama City: 242.9 m, 52 floors; over a square foot of car decks the office floors, 28 m
     square, each turned 9° on the one below — a screw of green glass — and a pointed crown */
  LMK.def('panama-city', {
    city: 'Panama City|PA',
    title: 'the F&F Tower',
    h: 242.9,
    w: 42,
    build: K => {
      const CON = [0xb9bcb8, 3.4, RIB.y, 0.4],
        WH = 0xdfe3e0,
        TINT = 0x1f5f58,
        R = 19.6,
        y0 = 44,
        fh = 4.6,
        N = 36;
      const cn = (r, a, k) => [
        r * Math.cos(a + Math.PI / 4 + (k * Math.PI) / 2),
        r * Math.sin(a + Math.PI / 4 + (k * Math.PI) / 2),
      ];
      /* a floor's square turned by a, each side in m pieces */
      const sq = (r, y, a, cx = 0, cz = 0, m = 1) => ({
        pts: Array.from({ length: 4 * m }, (_, i) => {
          const p = cn(r, a, Math.floor(i / m)),
            q = cn(r, a, Math.floor(i / m) + 1),
            u = (i % m) / m;
          return [cx + p[0] + (q[0] - p[0]) * u, y, cz + p[1] + (q[1] - p[1]) * u];
        }),
      });
      const pod = box(0, 0, 34, 34);
      mass(K, pod, 0, y0, CON);
      B.band(K, pod, y0 - 1, 1.4, WH, 0.5);
      LMK.curtain(K, pod, 'flr', 1, 9, 5, 8, { tint: TINT, off: 0.3, gap: 0.15 });
      const tw = 0.157;
      K.loft(
        Array.from({ length: N + 1 }, (_, i) => sq(R, y0 + 0.4 + i * fh, i * tw, 0, 0, 3)),
        { crease: 30, cell: () => void K.glass(GLASS.room, 0, TINT) }
      );
      for (let i = 0; i <= N; i++)
        K.ink(WH).loft([sq(R + 0.7, y0 + i * fh, i * tw), sq(R + 0.7, y0 + 0.8 + i * fh, i * tw)], {
          caps: 'both',
          crease: 1,
        });
      // the crown: the screw drawn to a point over one corner
      const yt = y0 + 0.8 + N * fh,
        a = N * tw;
      K.ink(0xc4ccca).loft(
        [
          sq(R - 0.6, yt, a),
          sq(R * 0.72, yt + 9, a + 0.2, 2, 1.5),
          sq(R * 0.36, yt + 20, a + 0.4, 5, 4),
          sq(0.5, 242.9, a + 0.6, 8, 6.5),
        ],
        { caps: 'front', crease: 30 }
      );
    },
  });
  /* El Capitolio, Havana: 207 m long, 91.73 m to the top of its lantern; a portico of twelve columns over a stair
     36 m wide, loggias along the wings, a half-round chamber at each end, the dome 32 m across on a drum of columns */
  LMK.def('havana', {
    city: 'Havana|CU',
    title: 'El Capitolio',
    h: 91.73,
    w: 208,
    budget: 6000,
    build: K => {
      const ST = 0xd9d1bd,
        SH = 0xc3baa4,
        RU = [0xc8bfa8, 1.4, RIB.y, 0.3],
        DM = 0xc2b188,
        GOLD = 0xd9a93a,
        DK = 0x4a443c;
      for (const s of [-1, 1]) {
        const wg = box(s * 59, 0, 58, 38);
        mass(K, wg, 0, 7, RU);
        mass(K, wg, 7, 21, ST);
        B.band(K, wg, 7, 0.6, SH, 0.3);
        B.band(K, wg, 21, 1.2, SH, 0.7);
        mass(K, box(s * 59, 0, 56, 34), 22.2, 24.6, ST);
        wins(K, wg, 'f', 1.8, 7, 1, 10, 1.8, 3.4, { off: 0.2 });
        // the loggia: a row of columns before a wall in shade
        B.face(K, wg, 'f', W => {
          K.ink(DK).rect(-W / 2 + 3, 8.2, W / 2 - 3, 19.4, 0.2);
          B.row(-W / 2 + 3, W / 2 - 3, 9, x => K.glass(GLASS.room, 9).rect(x - 1, 9, x + 1, 15, 0.35));
          B.row(-W / 2 + 2, W / 2 - 2, 11, x => K.ink(ST).cyl([x, 7.6, 1.3], [x, 19.8, 1.3], 0.95, 0.82, 6, false));
          K.ink(ST).slab(-W / 2, W / 2, 19.6, 21, 0, 2.4);
        });
        // the half-round chamber at the end
        drum(K, s * 88, 0, 0, 15.5, 7, 16, RU);
        B.turned(
          K,
          s * 88,
          0,
          7,
          [
            [15.5, 0],
            [15.5, 14],
            [16.2, 14.2],
            [16.2, 15.2],
            [14.6, 15.4],
            [14.6, 17.6],
          ],
          16,
          ST,
          { caps: 'both' }
        );
        LMK.glazed(K, s * 88, 0, 9, 19, 15.5, 15.5, 9, 10, {
          a0: s > 0 ? -Math.PI / 2 : Math.PI / 2,
          a1: s > 0 ? Math.PI / 2 : 1.5 * Math.PI,
          off: 0.2,
          pw: 0.34,
          gap: 0.2,
        });
      }
      // the middle: the stair, the portico of twelve, the attic
      const m = box(0, 5, 62, 52);
      mass(K, m, 0, 25.5, ST);
      B.band(K, m, 25.5, 1.3, SH, 0.7);
      mass(K, box(0, 5, 56, 46), 26.8, 30, ST);
      wins(K, m, 'lr', 9, 21, 2, 4, 2, 4, { off: 0.2 });
      K.ink(RU[0]).slab(-24, 24, 0, 8, 31, 39, { skip: '-y' });
      K.ribs(0xbdb5a2, 0.8, RIB.y, 0.5).prism(
        [
          [0, 39],
          [8, 39],
          [0, 57],
        ],
        -18,
        18
      );
      for (const s of [-1, 1]) {
        mass(K, box(s * 21, 44, 6, 10), 0, 9.6, RU);
        K.ink(0x6f6a4c, KIND.metal).cyl([s * 21, 9.6, 44], [s * 21, 15.6, 44], 1.3, 0.7, 6);
      }
      B.face(K, m, 'f', () => {
        K.ink(DK).rect(-21, 8.2, 21, 21.6, 0.2);
        B.row(-18, 18, 3, x => hole(K, x, 8.2, 5, 10.5, 'round', 0.35, 0x2c2824));
      });
      B.row(-22, 22, 12, x => K.ink(ST).cyl([x, 8, 37], [x, 22, 37], 1.05, 0.9, 8, false));
      K.ink(ST).slab(-23, 23, 22, 25.5, 31, 38.4);
      K.ink(SH).slab(-23.6, 23.6, 25.5, 26.8, 31, 39);
      // the dome: a square foot, the drum in its ring of columns, the dome, the gilded lantern
      mass(K, box(0, 0, 38, 38), 30, 35, ST);
      B.band(K, box(0, 0, 38, 38), 35, 0.9, SH, 0.5);
      drum(K, 0, 0, 35.9, 17.4, 2, 24, SH);
      drum(K, 0, 0, 37.9, 13.6, 13, 24, ST);
      ring(24, 15.8, (x, z) => K.ink(ST).cyl([x, 37.9, z], [x, 50.4, z], 0.85, 0.75, 6, false));
      B.turned(
        K,
        0,
        0,
        50.4,
        [
          [13.6, 0],
          [17.2, 0.2],
          [17.2, 2.2],
          [14.4, 2.4],
          [14.4, 8.4],
          [15.2, 8.6],
          [15.2, 9.6],
        ],
        24,
        ST,
        { caps: 'both' }
      );
      LMK.glazed(K, 0, 0, 53.6, 58.2, 14.4, 14.4, 16, 6, { off: 0.2, pw: 0.4, gap: 0.1, a0: -0.2, a1: Math.PI + 0.2 });
      dome(K, 0, 0, 60, 14.8, 18, 24, DM, { m: 6 });
      drum(K, 0, 0, 77.6, 3.6, 1, 10, SH);
      drum(K, 0, 0, 78.6, 2.8, 6.6, 10, ST);
      K.ink(GOLD, KIND.metal);
      dome(K, 0, 0, 85.2, 3.1, 3.4, 10, null);
      K.cyl([0, 88.4, 0], [0, 91.73, 0], 0.5, 0.12, 5);
    },
  });

  /* the Castillo del Morro (San Pedro de la Roca), Santiago de Cuba: a fortress in terraces down a headland 60 m
     over the mouth of the bay, the lighthouse beside it */
  LMK.def('santiago-de-cuba', {
    city: 'Santiago de Cuba|CU',
    title: 'the Castillo del Morro',
    h: 78,
    w: 216,
    build: K => {
      const ST = [0xc9b68c, 1.6, RIB.y, 0.3],
        RK = 0x857a66,
        GR = 0x66803f,
        TP = 0xb09e7c;
      const PR = [
        [1, 0],
        [0.95, 16],
        [0.86, 36],
        [0.74, 52],
        [0.66, 59],
        [0.63, 60],
        [0.625, 60.2],
      ];
      hill(K, 0, -10, 104, 76, PR.slice(0, 3), RK, { n: 16, rough: 0.07 });
      hill(K, 0, -10, 104, 76, PR.slice(2), GR, { n: 16, rough: 0.07, seed: 2.6 });
      // the terraces, from the water battery up to the keep
      for (const [b, y0, y1] of [
        [[-18, 26, 48, 72], 4, 24],
        [[-42, 30, 42, 65], 22, 40],
        [[-30, 54, 32, 57], 38, 54],
        [[-44, 56, -30, 47], 50, 68],
      ]) {
        mass(K, b, y0, y1, ST, { t: [1.6, 1.6] });
        K.ink(TP).slab(b[0] + 3, b[1] - 3, y1, y1 + 0.3, b[2] + 3, b[3] - 3);
        B.merlons(K, [b[0] + 1.6, b[1] - 1.6, b[2] + 1.6, b[3] - 1.6], y1, ST[0], { w: 1.6, h: 1.4 });
      }
      mass(K, box(22, -12, 30, 22), 68, 75, ST, { t: [0.8, 0.8] });
      B.merlons(K, box(22, -12, 28.4, 20.4), 75, ST[0], { w: 1.4, h: 1.2 });
      K.ink(0x5a5248).cyl([22, 75, -12], [22, 78, -12], 0.12, 0.12, 4);
      for (const [x, z, y] of [
        [-40, 63, 40],
        [52, 55, 54],
        [-42, 45, 68],
        [54, 45, 68],
        [24, 70, 24],
      ]) {
        drum(K, x, z, y, 1.7, 3.2, 8, ST[0]);
        dome(K, x, z, y + 3.2, 1.9, 1.8, 8, 0xa8966f);
      }
      // the lighthouse
      drum(K, -55, 8, 59, 2.6, 12, 10, 0xe9e6dc, { r1: 2 });
      drum(K, -55, 8, 71, 2.8, 0.6, 10, 0x55585a);
      K.glass(GLASS.bright, 71);
      B.turned(
        K,
        -55,
        8,
        71.6,
        [
          [1.7, 0],
          [1.7, 2.4],
        ],
        8,
        null,
        { caps: 'none' }
      );
      cone(K, -55, 8, 74, 2.1, 1.8, 8, 0x8a3a30);
    },
  });

  /* the Columbus Lighthouse (Faro a Colón), Santo Domingo: a cross lying on the ground, 210 m long and 59 m across
     its arms, 31 m high — concrete in tiers with leaning sides */
  LMK.def('santo-domingo', {
    city: 'Santo Domingo|DO',
    title: 'the Columbus Lighthouse',
    h: 31,
    w: 210,
    build: K => {
      const CO = [0xb4b0a4, 6, RIB.x, 0.45],
        CZ = [0xb4b0a4, 6, RIB.z, 0.45],
        cx = 38;
      // the long arm steps down toward its foot; the arms across step down toward their ends
      for (const [x0, x1, hz, y0, y1, tx, tz] of [
        [-105, 105, 12, 0, 7, 3, 2.2],
        [-96, 100, 9.6, 7, 13, 3, 1.9],
        [-80, 96, 7.5, 13, 18.5, 3, 1.7],
        [-58, 92, 5.6, 18.5, 23.5, 3, 1.5],
        [-30, 86, 4, 23.5, 27.5, 3, 1.1],
        [8, 68, 2.8, 27.5, 31, 2.5, 0.8],
      ])
        mass(K, [x0, x1, -hz, hz], y0, y1, CO, { t: [tx, tz] });
      for (const [hx, hz, y0, y1, tx, tz] of [
        [12, 29.5, 0, 7, 2.2, 3],
        [9.6, 26, 7, 13, 1.9, 3],
        [7.5, 22, 13, 18.5, 1.7, 3],
        [5.6, 17, 18.5, 23.5, 1.5, 3],
        [4, 11, 23.5, 27.5, 1.1, 3],
      ])
        mass(K, [cx - hx, cx + hx, -hz, hz], y0, y1, CZ, { t: [tx, tz] });
      // the doors in the arms' ends, the slot of light along the top, the plaza and its row of flag poles
      K.ink(0x3a3632).quadO(
        [cx - 2, 0.3, 29.7],
        [cx + 2, 0.3, 29.7],
        [cx + 2, 6, 27.3],
        [cx - 2, 6, 27.3],
        [0, 0.4, 1]
      );
      K.quadO([105.2, 0.3, -2.4], [105.2, 0.3, 2.4], [102.6, 6, 2.4], [102.6, 6, -2.4], [1, 0.4, 0]);
      K.glass(GLASS.bright, 31).quadO([10, 31.2, -0.8], [66, 31.2, -0.8], [66, 31.2, 0.8], [10, 31.2, 0.8], [0, 1, 0]);
      K.ink(0x9c988c).slab(-105, 105, 0, 0.5, 12, 34, { skip: '-y' });
      B.row(-100, 20, 12, x => K.ink(0xd8d8d4).cyl([x, 0.5, 32], [x, 13, 32], 0.2, 0.12, 4));
    },
  });

  /* the Castillo San Felipe del Morro, San Juan: six levels of walls rising 44 m from the sea on the point of the
     headland, the lighthouse on top (its light 55 m up) */
  LMK.def('san-juan', {
    city: 'San Juan|PR',
    title: 'the Castillo San Felipe del Morro',
    h: 59.5,
    w: 255,
    build: K => {
      const ST = [0xc9a678, 1.5, RIB.y, 0.25],
        RK = 0x6c6458,
        GR = 0x74904c,
        TP = 0xb9a888,
        DK = 0x3a332c;
      hill(
        K,
        0,
        5,
        125,
        88,
        [
          [1, 0],
          [0.92, 5],
          [0.86, 8],
          [0.85, 8.1],
        ],
        RK,
        { n: 16, rough: 0.07 }
      );
      pmass(
        K,
        [
          [-96, -42],
          [96, -42],
          [100, 8],
          [56, 48],
          [0, 70],
          [-56, 48],
          [-100, 8],
        ],
        6,
        19,
        ST,
        3,
        TP
      );
      pmass(
        K,
        [
          [-82, -42],
          [82, -42],
          [84, 4],
          [42, 34],
          [0, 50],
          [-42, 34],
          [-84, 4],
        ],
        19,
        34,
        ST,
        2.5,
        TP
      );
      pmass(
        K,
        [
          [-80, -42],
          [80, -42],
          [80, -10],
          [34, 8],
          [0, 20],
          [-34, 8],
          [-80, -10],
        ],
        34,
        44,
        ST,
        2,
        GR
      );
      // the gun ports of the main battery, the sentry boxes on the salients
      for (const sx of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const u = (i + 0.5) / 4,
            nx = (sx * 16) / 44.9,
            nz = 42 / 44.9,
            x = sx * 42 * (1 - u) + nx * 0.2,
            z = 34 + 16 * u + nz * 0.2,
            tx = -nz * 2.2,
            tz = nx * 2.2;
          K.ink(DK).quadO(
            [x - tx, 23, z - tz],
            [x + tx, 23, z + tz],
            [x + tx - nx * 0.5, 26, z + tz - nz * 0.5],
            [x - tx - nx * 0.5, 26, z - tz - nz * 0.5],
            [nx, 0, nz]
          );
        }
      for (const [x, z, y] of [
        [0, 68, 19],
        [98, 8, 19],
        [-98, 8, 19],
        [0, 48.5, 34],
        [82.5, 4, 34],
        [-82.5, 4, 34],
        [79, -11, 44],
        [-79, -11, 44],
      ]) {
        drum(K, x, z, y - 2, 1.8, 5.4, 8, ST[0]);
        dome(K, x, z, y + 3.4, 2, 2, 8, 0xb08a60);
      }
      // the lighthouse: a square tower of grey brick with white trim
      const t = box(18, -16, 6, 6);
      mass(K, box(18, -16, 12, 10), 44, 47, 0x7b7f84);
      mass(K, t, 47, 54.5, 0x7b7f84);
      B.corners(K, t, 47, 54.5, 0xe6e4dc, 0.7, 0.2);
      B.band(K, t, 54.5, 0.6, 0xe6e4dc, 0.5);
      drum(K, 18, -16, 55.1, 1.9, 0.4, 8, 0x3c4044);
      K.glass(GLASS.bright, 55.5);
      B.turned(
        K,
        18,
        -16,
        55.5,
        [
          [1.5, 0],
          [1.5, 2.4],
        ],
        8,
        null,
        { caps: 'none' }
      );
      dome(K, 18, -16, 57.9, 1.7, 1.2, 8, 0x3c4044);
      K.ink(0x3c4044).cyl([18, 59, -16], [18, 59.5, -16], 0.15, 0.05, 4);
    },
  });

  /* the Royal Towers of the Atlantis hotel, Nassau (Paradise Island): two towers of 23 floors, coral pink under
     green-blue roofs, stepping down outward, joined high up by a bridge of rooms over an open arch; about 94 m to
     the tips of the spires, 232 m long */
  LMK.def('nassau', {
    city: 'Nassau|BS',
    title: 'the Atlantis hotel',
    h: 94,
    w: 236,
    build: K => {
      const PK = 0xe6b59c,
        WH = 0xf2e8da,
        TL = 0x3d8f8a,
        TINT = 0x22384a,
        G = { tint: TINT, off: 0.2, gap: 0.5, pw: 0.55 };
      const spire = (x, z, y, yt) => {
        cone(K, x, z, y, 1.6, yt - y, 6, TL);
      };
      for (const s of [-1, 1]) {
        const seg = (xa, xb, hz, y1, rh, cols) => {
          const b = [Math.min(s * xa, s * xb), Math.max(s * xa, s * xb), -hz, hz];
          mass(K, b, 0, y1, PK);
          B.band(K, b, y1, 1.2, WH, 0.7);
          B.band(K, b, 9, 0.8, WH, 0.4);
          const t = B.roof(K, b, y1 + 1.2, P.bell(rh, 0.25), TL, { ov: 1.4 });
          LMK.curtain(K, b, 'f', 11, y1 - 2, cols, 3.4, G);
          LMK.curtain(K, b, s > 0 ? 'r' : 'l', 11, y1 - 2, 4, 3.4, { ...G, side: 4 });
          wins(K, b, 'f', 2, 8, 1, cols, 2.2, 5, { arch: 'round', off: 0.2, tint: TINT });
          return t;
        };
        seg(84, 116, 11, 38, 7, 8);
        seg(50, 84, 12.5, 54, 8, 9);
        seg(16, 50, 14, 66, 5, 9);
        // the tower's head: a smaller block under a steep roof and a spire
        const hd = box(s * 33, 0, 20, 18);
        mass(K, hd, 66, 76, PK);
        B.band(K, hd, 76, 1, WH, 0.6);
        wins(K, hd, 'flr', 68.5, 75, 1, 3, 2.4, 4.6, { arch: 'round', off: 0.2, tint: TINT });
        B.roof(
          K,
          hd,
          77,
          [
            [0, 0],
            [0.3, 2],
            [0.75, 7.5],
            [1, 9],
          ],
          TL,
          { ov: 1.2 }
        );
        spire(s * 33, 0, 85, 94);
        for (const [x, z] of [
          [s * 17.5, 12.5],
          [s * 48.5, 12.5],
        ]) {
          drum(K, x, z, 66, 2.6, 5, 8, PK);
          cone(K, x, z, 71, 3, 7, 8, TL);
        }
      }
      // the bridge over the arch between the towers, the hall under it
      LMK.archway(K, -16, 16, -9, 9, 40, 51, 65, PK, { n: 10 });
      B.band(K, [-16, 16, -9, 9], 65, 1.2, WH, 0.6);
      LMK.curtain(K, [-16, 16, -9, 9], 'f', 52.5, 64, 7, 3.6, { ...G, off: 0.2 });
      B.roof(K, [-16, 16, -9, 9], 66.2, P.bell(8, 0.25), TL, { ov: 1.2 });
      spire(0, 0, 73.6, 82);
      mass(K, box(0, 6, 34, 34), 0, 13, PK);
      B.band(K, box(0, 6, 34, 34), 13, 1, WH, 0.6);
      wins(K, box(0, 6, 34, 34), 'f', 2, 11, 1, 5, 3.4, 8, { arch: 'round', off: 0.2, tint: TINT });
      dome(K, 0, 6, 14, 11, 8, 14, TL);
      K.ink(TL).cyl([0, 21.8, 6], [0, 26, 6], 0.5, 0.1, 5);
    },
  });

  /* the Octávio Frias de Oliveira Bridge, São Paulo: a mast in the shape of an X, 138 m high (76 m across its feet,
     35.4 m across its heads), carrying two curved decks at 12 and 24 m that cross under it, on 144 yellow stays */
  LMK.def('sao-paulo', {
    city: 'São Paulo|BR',
    title: 'the Octávio Frias de Oliveira Bridge',
    h: 138,
    w: 280,
    build: K => {
      const CON = 0xc9c6bc,
        YE = 0xe9c52c,
        RD = 0x8f8c84,
        n = 18,
        L = 150;
      /* a deck's middle line: a curve of 70° through the mast's middle, s from −L (behind) to L */
      const deck = (sx, y) => {
        const f = [[0, y, 0]],
          b = [];
        let x = 0,
          z = 0;
        for (let i = 0; i < n; i++) {
          const a = ((35 + (35 * (i + 0.5)) / n) * Math.PI) / 180;
          x += (Math.sin(a) * L) / n;
          z += (Math.cos(a) * L) / n;
          f.push([sx * x, y, z]);
        }
        x = z = 0;
        for (let i = 0; i < n; i++) {
          const a = ((35 - (35 * (i + 0.5)) / n) * Math.PI) / 180;
          x -= (Math.sin(a) * L) / n;
          z -= (Math.cos(a) * L) / n;
          b.unshift([sx * x, y, z]);
        }
        return [...b, ...f];
      };
      // the mast: two legs that cross
      for (const s of [-1, 1])
        K.ink(CON).loft(
          [
            {
              pts: [
                [-s * 38 - 4.5, 0, -3.6],
                [-s * 38 + 4.5, 0, -3.6],
                [-s * 38 + 4.5, 0, 3.6],
                [-s * 38 - 4.5, 0, 3.6],
              ],
            },
            {
              pts: [
                [s * 17.7 - 2.4, 138, -2.2],
                [s * 17.7 + 2.4, 138, -2.2],
                [s * 17.7 + 2.4, 138, 2.2],
                [s * 17.7 - 2.4, 138, 2.2],
              ],
            },
          ],
          { caps: 'both', crease: 1 }
        );
      K.ink(CON).slab(-7, 7, 86, 102, -3.2, 3.2);
      K.slab(-35, 35, 4, 8, -2.6, 2.6);
      for (const [sx, y] of [
        [1, 12],
        [-1, 24],
      ]) {
        const d = deck(sx, y);
        ribbon(K, d, 16, 2.6, CON);
        ribbon(
          K,
          d.map(p => [p[0], p[1] + 0.3, p[2]]),
          12,
          0.3,
          RD
        );
        for (const i of [0, 5, 10, 26, 31, 36])
          K.ink(CON).cyl([d[i][0], 0, d[i][2]], [d[i][0], y - 2.6, d[i][2]], 1.6, 1.6, 6, false);
        K.ink(YE);
        for (let k = 2; k <= n; k++)
          for (const dir of [1, -1]) {
            const q = d[n + dir * k],
              m = dir * sx,
              ym = 100 + (36 * (k - 2)) / (n - 2);
            K.cyl([m * (-38 + (55.7 * ym) / 138), ym, 0], [q[0], y, q[2]], 0.28, 0.28, 3, false);
          }
      }
    },
  });
  /* the National Congress, Brasília: twin towers of 28 floors, 100 m, joined in the middle of their height (an H),
     their ends blind and white, their long sides glazed; before them a slab 200 m long with the Senate's dome
     (left) and the Chamber's bowl (right) on its roof */
  LMK.def('brasilia', {
    city: 'Brasília|BR',
    title: 'the National Congress',
    h: 100,
    w: 201,
    build: K => {
      const WH = 0xecebe4,
        SH = 0xd6d4ca,
        TINT = 0x2c5a50,
        DK = 0x394440;
      const pl = box(0, 18, 196, 66);
      mass(K, pl, 0, 7, DK);
      K.ink(WH).slab(-100, 100, 7, 9, -17, 53);
      LMK.curtain(K, pl, 'flr', 0.8, 6.6, 36, 6, { tint: TINT, off: 0.2, gap: 0.08, pw: 0.86, side: 12 });
      // the ramp up to the roof
      K.ink(WH).prism(
        [
          [0, 53],
          [0, 96],
          [1.2, 96],
          [9, 53],
        ],
        12,
        24
      );
      dome(K, -40, 20, 9, 19, 10.5, 20, WH, { m: 5 });
      B.turned(
        K,
        44,
        18,
        9,
        [
          [9, 0],
          [17, 2.4],
          [24.5, 5.6],
          [30, 9.4],
          [31, 11],
        ],
        24,
        WH,
        { caps: 'front' }
      );
      K.ink(SH).cyl([44, 20.02, 18], [44, 20.1, 18], 29, 29, 24);
      // the towers
      for (const s of [-1, 1]) {
        const t = box(s * 11.5, -38, 11.5, 44);
        mass(K, t, 0, 100, WH);
        LMK.curtain(K, t, s > 0 ? 'r' : 'l', 10, 98, 1, 3.4, { tint: TINT, off: 0.3, gap: 0.3, pw: 0.6, side: 9 });
        B.face(K, t, 'f', () => K.ink(SH).rect(-0.5, 9.5, 0.5, 99, 0.3));
      }
      mass(K, box(0, -38, 12, 24), 43, 54, SH);
      K.glass(GLASS.room, 43, TINT).rect(-5.4, 44, 5.4, 53, -25.7);
    },
  });

  /* the Lacerda Elevator, Salvador: a tower of 72 m at the foot of the cliff, a bridge 71 m long from its head to
     the upper town, a second tower in the cliff's side; seen from the side, the cliff with it */
  LMK.def('salvador', {
    city: 'Salvador|BR',
    title: 'the Lacerda Elevator',
    h: 72,
    w: 126,
    build: K => {
      const WH = [0xe9e3d0, 2.1, RIB.x, 0.4],
        SH = 0xcfc8b4,
        TINT = 0x26343c,
        GR = 0x5a7842;
      pmass(
        K,
        [
          [-80, -44],
          [-10, -44],
          [0, -10],
          [-6, 26],
          [-40, 34],
          [-80, 30],
        ],
        0,
        57,
        GR,
        10,
        0xa8a294
      );
      pmass(
        K,
        [
          [-80.5, -44.5],
          [-9, -45],
          [1.4, -10],
          [-5, 27.4],
          [-40, 35.4],
          [-80.5, 31],
        ],
        0,
        17,
        [0x9c9584, 1.6, RIB.y, 0.3],
        1.6,
        0x8f8a7a
      );
      // the upper town on the cliff's edge
      for (const [x, z, w, d, h, c, r] of [
        [-58, 2, 22, 16, 11, 0xe6dcc0, 0xa8553c],
        [-34, -14, 16, 14, 8, 0xd9c7a0, 0xa8553c],
        [-34, 8, 12, 10, 7, 0xe2e2d6, 0xa8553c],
      ]) {
        const b = box(x, z, w, d);
        mass(K, b, 57, 57 + h, c);
        wins(K, b, 'f', 58.5, 57 + h, Math.round(h / 4), Math.round(w / 3.4), 1.2, 2.2, { off: 0.15 });
        B.roof(K, b, 57 + h, P.gable(3), r, { ov: 0.5 });
      }
      drum(K, -58, 2, 68, 3.4, 2.4, 10, 0xe6dcc0);
      dome(K, -58, 2, 70.4, 3.4, 1.4, 10, 0x8f9a94);
      // the towers and the bridge
      const t = box(38, 0, 13, 15),
        t2 = box(-9, 0, 10, 12),
        hd = box(38, 0, 11, 13),
        br = [-30, 32, -4.2, 4.2];
      mass(K, t, 0, 62, WH);
      B.band(K, t, 62, 1, SH, 0.5);
      mass(K, hd, 63, 70, WH);
      B.band(K, hd, 70, 0.8, SH, 0.4);
      mass(K, box(38, 0, 7, 9), 70.8, 72, SH);
      B.face(K, t, 'f', () => {
        for (const x of [-3.4, 0, 3.4]) K.glass(GLASS.room, 6, TINT).rect(x - 0.9, 6, x + 0.9, 50, 0.3);
      });
      B.face(K, t, 'r', () => {
        for (const x of [-4, 0, 4]) K.glass(GLASS.room, 6, TINT).rect(x - 0.9, 6, x + 0.9, 50, 0.3);
      });
      wins(K, hd, 'flr', 64.5, 69.5, 1, 3, 1.8, 3.4, { off: 0.2, tint: TINT });
      mass(K, t2, 0, 61, WH);
      B.band(K, t2, 61, 0.8, SH, 0.4);
      B.face(K, t2, 'f', () => K.glass(GLASS.room, 6, TINT).rect(-1, 20, 1, 50, 0.3));
      mass(K, br, 52, 59, WH[0]);
      B.band(K, br, 59, 0.6, SH, 0.4);
      LMK.curtain(K, br, 'f', 54, 58, 18, 4, { tint: TINT, off: 0.2, gap: 0.1, pw: 0.6 });
    },
  });

  /* the Obelisk, Buenos Aires: 67.5 m; 6.8 m square at the foot, 3.5 m at the foot of its point (63 m up), a
     window in each side under it */
  LMK.def('buenos-aires', {
    city: 'Buenos Aires|AR',
    title: 'the Obelisk',
    h: 67.5,
    w: 6.8,
    build: K => {
      const WH = [0xeceae0, 2.4, RIB.y, 0.12];
      mass(K, box(0, 0, 6.8, 6.8), 0, 63, WH, { t: [1.65, 1.65] });
      LMK.pyramid(K, 0, 0, 63, 3.5, 4.5, WH[0]);
      for (const q of [0, 1, 2, 3])
        K.at([0, 0, 0, (q * Math.PI) / 2], () => {
          K.ink(0x3a3a38).rect(-0.35, 59.4, 0.35, 60.6, 2.06);
          if (!q) K.rect(-0.7, 0, 0.7, 2.4, 3.56);
        });
    },
  });

  /* the National Flag Memorial, Rosario: a tower of 70 m at the prow of a ship of travertine, the long civic
     court's steps behind it and the Propylaeum, a temple of columns, at the stern; seen from its side, 172 m */
  LMK.def('rosario', {
    city: 'Rosario|AR',
    title: 'the National Flag Memorial',
    h: 70,
    w: 175,
    build: K => {
      const TR = [0xe6dcc6, 1.2, RIB.y, 0.2],
        T0 = 0xe6dcc6,
        SH = 0xcdc2aa,
        BZ = 0x6a6648,
        DK = 0x4a443a;
      // the prow and the tower
      pmass(
        K,
        [
          [42, -15],
          [70, -15],
          [88, 0],
          [70, 15],
          [42, 15],
        ],
        0,
        8,
        TR,
        2.4
      );
      mass(K, box(60, 0, 20, 20), 8, 14, TR, { t: [2, 2] });
      const t = box(60, 0, 9.4, 9.4);
      mass(K, t, 14, 61, T0);
      mass(K, box(60, 0, 10.6, 10.6), 61, 68, T0);
      B.band(K, box(60, 0, 10.6, 10.6), 68, 0.7, SH, 0.4);
      mass(K, box(60, 0, 6, 6), 68.7, 70, SH);
      for (const sd of 'flr')
        B.face(K, t, sd, () => {
          for (const x of [-3.5, 3.5]) K.ink(T0).slab(x - 1.2, x + 1.2, 14, 64, 0, 0.9);
          K.ink(DK).rect(-1.1, 16, 1.1, 60, 0.2);
        });
      B.face(K, box(60, 0, 10.6, 10.6), 'f', () => K.glass(GLASS.room, 62, 0x2a3238).rect(-3.6, 63, 3.6, 66.4, 0.2));
      for (const [x, z] of [
        [76, 0],
        [56, 13],
        [66, 12],
        [56, -13],
      ]) {
        K.ink(BZ, KIND.metal).cyl([x, 8, z], [x, 13.4, z], 1.1, 0.6, 6);
        LMK.ball(K, x, 14, z, 0.7, null, 6, 4);
      }
      // the court: a flight of steps up, the long terrace
      K.ink(TR[0]).slab(-62, 42, 0, 4, -15, 15, { skip: '-y' });
      K.ribs(SH, 0.7, RIB.y, 0.5).prism(
        [
          [0, 15],
          [4, 15],
          [0, 23],
        ],
        -50,
        30
      );
      // the Propylaeum: columns round an open court, the flame's urn in it
      mass(K, [-86, -62, -27, 27], 0, 6, TR);
      K.ribs(SH, 0.7, RIB.y, 0.5).prism(
        [
          [0, 27],
          [6, 27],
          [0, 36],
        ],
        -84,
        -64
      );
      const cols = (xs, zs) => {
        for (const x of xs)
          for (const z of zs) K.ink(T0).slab(x - 0.9, x + 0.9, 6, 18, z - 0.9, z + 0.9, { skip: '-y+y' });
      };
      cols(
        [-84.4, -63.6],
        Array.from({ length: 10 }, (_, i) => -25.4 + (50.8 * i) / 9)
      );
      cols([-77.5, -70.5], [-25.4, 25.4]);
      for (const [b, c] of [
        [[-86, -62, -27, -21], T0],
        [[-86, -62, 21, 27], T0],
        [[-86, -82.6, -21, 21], T0],
        [[-65.4, -62, -21, 21], T0],
      ])
        mass(K, b, 18, 21.4, c);
      B.band(K, [-86, -62, -27, 27], 21.4, 0.7, SH, 0.5);
      K.ink(BZ, KIND.metal).cyl([-74, 6, 0], [-74, 8.4, 0], 1.5, 1, 8);
    },
  });

  /* Palacio Salvo, Montevideo: 95 m, 27 floors; a block of ten floors and on its corner a tower with four round
     bays ending in cupolas, a set-back head and a dome with a lantern */
  LMK.def('montevideo', {
    city: 'Montevideo|UY',
    title: 'Palacio Salvo',
    h: 95,
    w: 48,
    build: K => {
      const ST = 0xb7b0a2,
        LT = 0xcbc5b6,
        DK = 0x6c6a66,
        TINT = 0x242c30,
        W = { off: 0.18, tint: TINT, frame: LT, fw: 0.25 };
      const bl = box(0, -14, 46, 38),
        t = box(0, 10, 21, 21),
        hd = box(0, 10, 15, 15);
      mass(K, bl, 0, 38, ST);
      B.band(K, bl, 6.5, 0.7, LT, 0.4);
      B.band(K, bl, 38, 1.2, LT, 0.7);
      B.roof(K, bl, 39.2, P.mansard(4, 1.4), DK, { ov: 0 });
      wins(K, bl, 'f', 8, 37, 9, 12, 1.5, 2.1, W);
      wins(K, bl, 'lr', 8, 37, 9, 9, 1.5, 2.1, W);
      wins(K, bl, 'flr', 1.2, 6, 1, 9, 2.6, 4.2, { arch: 'round', off: 0.18, tint: TINT });
      // the tower
      mass(K, t, 0, 70, ST);
      B.band(K, t, 38, 1, LT, 0.5);
      B.band(K, t, 70, 1.4, LT, 0.9);
      wins(K, t, 'flr', 8, 37, 9, 3, 1.6, 2.1, W);
      wins(K, t, 'flr', 41, 69, 8, 3, 1.6, 2.3, W);
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          const x = sx * 10.5,
            z = 10 + sz * 10.5;
          drum(K, x, z, 40, 3.5, 32, 10, ST);
          B.turned(
            K,
            x,
            z,
            72,
            [
              [3.9, 0],
              [3.9, 1],
              [3.3, 1.2],
              [3.3, 3.4],
            ],
            10,
            LT,
            { caps: 'both' }
          );
          LMK.onion(K, x, z, 75.4, 3.9, 5.6, 10, DK);
          K.ink(DK).cyl([x, 80.6, z], [x, 83, z], 0.25, 0.06, 4);
          if (sz > 0)
            LMK.glazed(K, x, z, 42, 71, 3.5, 3.5, 6, 3.6, {
              tint: TINT,
              off: 0.18,
              gap: 0.4,
              pw: 0.5,
              a0: sx > 0 ? -Math.PI / 2 : 0,
              a1: sx > 0 ? Math.PI : 1.5 * Math.PI,
            });
        }
      mass(K, hd, 71.4, 81, ST);
      B.band(K, hd, 81, 1, LT, 0.6);
      wins(K, hd, 'flr', 73, 80, 1, 3, 2.2, 5.4, { arch: 'round', off: 0.18, tint: TINT, frame: LT, fw: 0.3 });
      B.turned(
        K,
        0,
        10,
        82,
        [
          [7.2, 0],
          [7.2, 3],
          [7.8, 3.2],
          [7.8, 4],
        ],
        8,
        ST,
        { facet: true, caps: 'both' }
      );
      dome(K, 0, 10, 86, 7.2, 5.4, 16, DK);
      drum(K, 0, 10, 91.2, 1.4, 2, 8, LT);
      dome(K, 0, 10, 93.2, 1.6, 1.2, 8, DK);
      K.ink(DK).cyl([0, 94.3, 10], [0, 95, 10], 0.2, 0.06, 4);
    },
  });

  /* the Gran Torre Costanera, Santiago: 300 m, 62 floors of glass — square with cut corners, 46 m at the foot,
     drawing in a little upward, its four faces rising past the roof as a crown open at the corners; beside it the
     shopping centre and a lower tower */
  LMK.def('santiago', {
    city: 'Santiago|CL',
    title: 'the Gran Torre Costanera',
    h: 300,
    w: 125,
    build: K => {
      const TINT = 0x27506e,
        FR = 0xb9c4cc,
        CON = 0xc9c5bb,
        X0 = 34,
        N = 22,
        H = 264;
      const hw = y => 23 - 5.5 * (y / 300) ** 1.5;
      /* a floor's outline: a square of half-width a with its corners cut by c, each face in three */
      const oct = (y, a, c) => {
        const p = [];
        for (let k = 0; k < 4; k++) {
          const co = Math.cos((k * Math.PI) / 2),
            si = Math.sin((k * Math.PI) / 2);
          for (const u of [-1, -1 / 3, 1 / 3, 1]) {
            const lx = a,
              lz = u * (a - c);
            p.push([X0 + lx * co - lz * si, y, lx * si + lz * co]);
          }
        }
        return { pts: p };
      };
      K.loft(
        Array.from({ length: N + 1 }, (_, i) => {
          const y = (H * i) / N;
          return oct(y, hw(y), 3.2);
        }),
        { crease: 30, cell: (i, j) => void (j % 4 === 3 ? K.ink(FR, KIND.metal) : K.glass(GLASS.room, 0, TINT)) }
      );
      K.ink(0x55606a).loft([oct(H, hw(H) - 1.5, 3.2), oct(286, hw(286) - 3, 3.2)], { caps: 'front', crease: 30 });
      // the crown: each face goes on up as a screen of glass
      for (let k = 0; k < 4; k++)
        K.at([X0, 0, 0, (k * Math.PI) / 2], () => {
          const a = hw(H),
            b = hw(300);
          K.ink(0x8fb0c8).loft(
            [
              {
                pts: [
                  [-a + 3.2, H, a - 0.8],
                  [a - 3.2, H, a - 0.8],
                  [a - 3.2, H, a],
                  [-a + 3.2, H, a],
                ],
              },
              {
                pts: [
                  [-b + 4.4, 300, b - 0.8],
                  [b - 4.4, 300, b - 0.8],
                  [b - 4.4, 300, b],
                  [-b + 4.4, 300, b],
                ],
              },
            ],
            { caps: 'front', crease: 1 }
          );
        });
      // the shopping centre and the lower tower
      const pod = [-62, 62, -34, 30];
      mass(K, pod, 0, 30, CON);
      B.band(K, pod, 30, 1, 0xa9a69c, 0.4);
      LMK.curtain(K, pod, 'f', 2, 9, 20, 7, { tint: 0x2a3a44, off: 0.3, gap: 0.1, pw: 0.8 });
      const t2 = box(-36, -4, 30, 26);
      mass(K, t2, 31, 108, FR);
      LMK.curtain(K, t2, 'flr', 33, 106, 6, 7.3, { tint: TINT, off: 0.3, gap: 0.12, pw: 0.88, side: 5 });
    },
  });

  /* Cristo de la Concordia, Cochabamba: the statue 34.2 m on a pedestal of 6.24 m, on the hill of San Pedro,
     265 m over the city */
  LMK.def('cochabamba', {
    city: 'Cochabamba|BO',
    title: 'Cristo de la Concordia',
    // (its real height is 305: the statue is drawn three times its 34 m, to be seen)
    h: 389.4,
    w: 945,
    build: K => {
      hill(
        K,
        0,
        0,
        432,
        300,
        [
          [1, 0],
          [0.86, 50],
          [0.68, 120],
          [0.46, 190],
          [0.26, 236],
          [0.13, 260],
          [0.075, 265],
          [0.07, 265.2],
        ],
        0x8a8a5a,
        { n: 18, rough: 0.09 }
      );
      hill(
        K,
        -150,
        60,
        190,
        150,
        [
          [1, 0],
          [0.7, 60],
          [0.35, 110],
          [0.1, 128],
        ],
        0x7f8456,
        { n: 12, rough: 0.1, seed: 4 }
      );
      mass(K, box(0, 0, 24, 20), 262, 284.4, 0xb9b5a8);
      mass(K, box(0, 0, 44, 34), 262, 268, 0xa9a598);
      LMK.figure(K, 0, 284.4, 0, 105, 0xecebe4, {
        arms: [
          [1, -0.06, 0.05],
          [-1, -0.06, 0.05],
        ],
      });
    },
  });

  /* Lima Cathedral on the Plaza Mayor: the front 46 m wide between two towers of about 42 m with slate cupolas,
     the stone portal between them; the chapel of the Sagrario and the Archbishop's Palace with its carved wooden
     balconies beside it */
  LMK.def('lima', {
    city: 'Lima|PE',
    title: 'Lima Cathedral',
    h: 42,
    w: 101,
    build: K => {
      const CR = 0xe3d3a2,
        LT = 0xf0e6c4,
        ST = 0xa9a08e,
        SL = 0x5a6660,
        DK = 0x2e2a26,
        WD = 0x4a3324,
        X = 27;
      const body = box(X, -30, 46, 84),
        fr = box(X, 14, 24, 6);
      mass(K, body, 0, 18, CR);
      B.band(K, body, 18, 0.8, LT, 0.4);
      B.parapet(K, body, 18.8, 1.2, LT);
      wins(K, body, 'r', 8, 16, 1, 8, 2, 4.4, { arch: 'round', off: 0.16, side: 8 });
      for (const z of [-20, -46]) {
        drum(K, X, z, 18.8, 5, 3, 8, CR);
        dome(K, X, z, 21.8, 5.2, 4, 10, SL);
      }
      // the front: the stone portal, a door either side
      mass(K, fr, 0, 21, CR);
      B.band(K, fr, 21, 0.8, LT, 0.4);
      B.face(K, fr, 'f', () => {
        K.ink(ST).slab(-6, 6, 0, 23, 0, 1.2);
        K.poly(
          Array.from({ length: 9 }, (_, i) => [6 * Math.cos((i / 8) * Math.PI), 23 + 3 * Math.sin((i / 8) * Math.PI)]),
          0.6
        );
        hole(K, 0, 0, 4.6, 9.4, 'round', 1.4, DK);
        hole(K, 0, 13, 2.6, 5, 'round', 1.4, 0x6a6458);
        for (const x of [-4.4, 4.4]) K.ink(0xbdb4a2).slab(x - 0.6, x + 0.6, 0, 22, 1.2, 1.9);
        for (const x of [-9.2, 9.2]) {
          hole(K, x, 0, 3, 6.4, 'round', 0.16, DK);
          B.win(K, x, 11, 2, 4, { arch: 'round', off: 0.16, frame: LT, fw: 0.3 });
        }
      });
      for (const s of [-1, 1]) {
        const x = X + s * 17.5,
          z = 12,
          t = box(x, z, 11, 11),
          bf = box(x, z, 9.6, 9.6);
        mass(K, t, 0, 19, CR);
        B.corners(K, t, 0, 19, LT, 1, 0.2);
        B.band(K, t, 19, 0.9, LT, 0.5);
        holes(K, t, 'f', 9, 1, 1.8, 4, 'round', DK);
        mass(K, bf, 19.9, 28.5, CR);
        B.band(K, bf, 28.5, 0.8, LT, 0.5);
        holes(K, bf, 'flr', 21, 1, 3.6, 6, 'round', DK);
        B.corners(K, bf, 19.9, 28.5, LT, 1.1, 0.2);
        drum(K, x, z, 29.3, 3.9, 4.6, 8, CR);
        B.turned(
          K,
          x,
          z,
          33.9,
          [
            [4.3, 0],
            [4.3, 0.6],
          ],
          8,
          LT,
          { facet: true, caps: 'both' }
        );
        dome(K, x, z, 34.5, 4, 4, 8, SL);
        drum(K, x, z, 38.3, 0.9, 1.6, 6, LT);
        cross(K, x, 39.9, z, 2.1);
      }
      // the Sagrario and the Archbishop's Palace
      const sg = box(-1.5, 8, 11, 14),
        pa = box(-28.5, 6, 43, 30);
      mass(K, sg, 0, 15, CR);
      B.band(K, sg, 15, 0.7, LT, 0.4);
      B.face(K, sg, 'f', () => {
        K.ink(ST).slab(-3, 3, 0, 14, 0, 0.6);
        hole(K, 0, 0, 3, 6.4, 'round', 0.8, DK);
      });
      K.ink(LT).slab(-4, 1, 15.7, 20, 13.4, 14.4);
      holes(K, [-4, 1, 13.4, 14.4], 'f', 16.4, 2, 1.2, 2.4, 'round', DK);
      mass(K, pa, 0, 17, CR);
      B.band(K, pa, 8.4, 0.5, LT, 0.3);
      B.band(K, pa, 17, 0.8, LT, 0.5);
      B.parapet(K, pa, 17.8, 1.2, LT);
      B.face(K, pa, 'f', () => {
        K.ink(ST).slab(-4, 4, 0, 19.5, 0, 0.8);
        hole(K, 0, 0, 4, 7, 'round', 1, DK);
        B.win(K, 0, 10.4, 2.4, 4.4, { arch: 'round', off: 1 });
        for (const x of [-12.5, 12.5]) {
          K.ink(WD).slab(x - 6, x + 6, 9.4, 15, 0, 1.8);
          for (let i = 0; i < 5; i++)
            K.glass(GLASS.room, 11, 0x2a2018).rect(x - 5.2 + i * 2.2, 11.4, x - 3.6 + i * 2.2, 14.2, 1.96);
        }
        B.row(-20, 20, 6, x => {
          if (Math.abs(x) > 5) B.win(K, x, 2, 1.8, 4, { off: 0.16 });
        });
      });
      wins(K, pa, 'l', 2, 16, 2, 6, 1.8, 3.6, { off: 0.16, side: 6 });
    },
  });

  /* Arequipa Cathedral: the whole side of the square, 108 m of white sillar in two storeys of columns, an arch at
     each end, two towers of 43 m; behind it the cone of Misti (5822 m, 3500 m over the city, 17 km off) as it is
     seen from the square */
  LMK.def('arequipa', {
    city: 'Arequipa|PE',
    title: 'Arequipa Cathedral and Misti',
    h: 80,
    w: 284,
    build: K => {
      const WH = 0xece8dc,
        SH = 0xd3cebf,
        DK = 0x38342e,
        RF = 0xb9b3a4;
      // the volcano, its top under snow, a lower shoulder beside it
      const PR = [
        [1, 0],
        [0.74, 13],
        [0.5, 30],
        [0.3, 50],
        [0.17, 64],
        [0.1, 73],
        [0.06, 78],
        [0.045, 80],
      ];
      hill(K, 30, -210, 124, 90, PR.slice(0, 6), 0x70747c, { n: 18, rough: 0.035 });
      hill(K, 30, -210, 124, 90, PR.slice(5), 0xe6eaee, { n: 18, rough: 0.035, seed: 6.5 });
      hill(
        K,
        -72,
        -190,
        48,
        46,
        [
          [1, 0],
          [0.6, 16],
          [0.25, 29],
          [0.08, 34],
        ],
        0x777b80,
        { n: 12, rough: 0.1, seed: 2 }
      );
      // the long front
      const b = box(0, 0, 80, 30),
        md = box(0, 14.5, 20, 3);
      mass(K, b, 0, 21, WH);
      B.band(K, b, 10.4, 0.6, SH, 0.4);
      B.band(K, b, 21, 1, SH, 0.6);
      B.roof(K, [-40, 40, -15, 13], 22, P.gable(4), RF, { ov: 0 });
      B.face(K, b, 'f', () => {
        B.row(-40, 40, 20, (x, i) => {
          const mid = i === 9 || i === 10;
          K.ink(WH).slab(x - 2.45, x - 1.55, 0, 21, 0, 0.8);
          if (i === 19) K.slab(x + 1.55, x + 2.45, 0, 21, 0, 0.8);
          if (i === 2 || i === 17) hole(K, x, 0, 2.6, 6.6, 'round', 0.2, DK);
          else if (!mid) B.win(K, x, 3, 1.5, 4, { arch: 'round', off: 0.16 });
          if (!mid) B.win(K, x, 13, 1.5, 4.6, { arch: 'round', off: 0.16 });
        });
      });
      mass(K, md, 0, 23.5, WH);
      B.face(K, md, 'f', () => {
        hole(K, 0, 0, 4.4, 9, 'round', 0.2, DK);
        B.win(K, 0, 13, 2.6, 5, { arch: 'round', off: 0.2, frame: SH, fw: 0.3 });
        for (const x of [-8.6, -5, 5, 8.6]) K.ink(WH).slab(x - 0.6, x + 0.6, 0, 23.5, 0, 0.8);
        K.ink(WH).poly(
          [
            [-10.6, 23.5],
            [10.6, 23.5],
            [0, 28.6],
          ],
          -0.2
        );
      });
      K.ink(SH).slab(-10.6, 10.6, 23.5, 24, 12, 16.4);
      for (const s of [-1, 1]) {
        // an arch at the end, one sees through
        for (const x of [s * 41.7, s * 52.3]) mass(K, box(x, 9, 3.4, 12), 0, 15, WH);
        LMK.archway(K, s * 47 - 3.6, s * 47 + 3.6, 3, 15, 7, 10.6, 15, WH);
        B.band(K, [s > 0 ? 40 : -54, s > 0 ? 54 : -40, 3, 15], 15, 0.8, SH, 0.5);
        K.ink(WH).poly(
          [
            [s * 47 - 5, 15.8],
            [s * 47 + 5, 15.8],
            [s * 47, 19],
          ],
          14.6
        );
        // a tower: three stages and a spire
        const x = s * 31,
          z = 9;
        for (const [w, y0, y1] of [
          [8.4, 22, 29],
          [6.8, 29.6, 35.4],
          [5.2, 36, 39.2],
        ]) {
          const t = box(x, z, w, w);
          mass(K, t, y0, y1, WH);
          B.band(K, t, y1, 0.6, SH, 0.4);
          holes(K, t, 'flr', y0 + 0.8, w > 6 ? 2 : 1, w > 6 ? 1.5 : 1.8, (y1 - y0) * 0.72, 'round', DK);
        }
        cone(K, x, z, 39.8, 2.5, 3.2, 8, WH);
      }
    },
  });

  /* the Basílica del Voto Nacional, Quito: neo-Gothic in grey stone, 140 m long and 35 m wide, the nave 30 m high,
     the two front towers 115 m, the spire over the crossing 74 m */
  LMK.def('quito', {
    city: 'Quito|EC',
    title: 'the Basílica del Voto Nacional',
    h: 115,
    w: 44,
    build: K => {
      const ST = [0x9d9a92, 1.5, RIB.y, 0.2],
        S0 = 0x9d9a92,
        LT = 0xbcb9ae,
        RF = 0x6f7a76,
        DK = 0x2c2a2a,
        TINT = 0x2a3046;
      const ais = box(0, -18, 35, 124),
        nv = box(0, -18, 15, 124),
        tr = box(0, -52, 42, 16);
      mass(K, ais, 0, 15, ST);
      B.roof(
        K,
        ais,
        15,
        [
          [0, 0],
          [0.55, 4],
          [0.56, 4],
        ],
        RF,
        { ov: 0.4, ridge: 'z' }
      );
      mass(K, nv, 15, 30, ST);
      B.roof(K, nv, 30, P.gable(8), RF, { ov: 0.5, gable: true, ridge: 'z', wall: S0 });
      wins(K, ais, 'lr', 3, 13, 1, 12, 1.8, 7.5, { arch: 'pointed', off: 0.16, tint: TINT, side: 12 });
      wins(K, nv, 'lr', 19, 29, 1, 12, 1.8, 7.5, { arch: 'pointed', off: 0.16, tint: TINT, side: 12 });
      for (const s of [-1, 1])
        B.row(-78, 42, 12, z =>
          K.ink(S0).slab(s * 17.5 - 1, s * 17.5 + 1, 0, 19, z + 4.2, z + 5.8, { t: [0.6, 0], skip: '-y' })
        );
      mass(K, tr, 0, 30, ST);
      B.roof(K, tr, 30, P.gable(8), RF, { ov: 0.5, gable: true, ridge: 'x', wall: S0 });
      wins(K, tr, 'lr', 8, 27, 1, 1, 5, 16, { arch: 'pointed', off: 0.16, tint: TINT, side: 1 });
      // the spire over the crossing
      drum(K, 0, -52, 36, 3.6, 10, 8, S0);
      ring(8, 3.6, (x, z) => cone(K, x, -52 + z, 46, 0.7, 5, 4, S0), Math.PI / 8);
      cone(K, 0, -52, 46, 3.4, 26.5, 8, RF);
      cross(K, 0, 72.2, -52, 1.8);
      // the front: the door, the rose window, the gable between the towers
      const fr = box(0, 46, 13, 6);
      mass(K, fr, 0, 36, ST);
      B.face(K, fr, 'f', () => {
        hole(K, 0, 0, 5, 11, 'pointed', 0.2, DK);
        K.ink(LT).circ(0, 24, 5.2, 0.2, 14);
        K.glass(GLASS.room, 24, TINT).circ(0, 24, 4.4, 0.36, 14);
        B.row(-6, 6, 5, x => hole(K, x, 13.4, 1.2, 4, 'pointed', 0.2, DK));
        K.ink(S0).poly(
          [
            [-6.5, 36],
            [6.5, 36],
            [0, 46],
          ],
          -0.6
        );
      });
      K.ink(S0).slab(-6.5, 6.5, 36, 36.4, 43, 48.4);
      cross(K, 0, 46, 48, 2.4, S0);
      for (const s of [-1, 1]) {
        const x = s * 12.5,
          z = 45,
          t = box(x, z, 12, 12),
          t2 = box(x, z, 10.6, 10.6);
        mass(K, t, 0, 46, ST);
        B.band(K, t, 15, 0.7, LT, 0.4);
        B.band(K, t, 30, 0.7, LT, 0.4);
        B.band(K, t, 46, 1, LT, 0.6);
        B.face(K, t, 'f', () => {
          hole(K, 0, 0, 3.6, 8, 'pointed', 0.2, DK);
          B.win(K, 0, 17.5, 3, 10, { arch: 'pointed', off: 0.2, tint: TINT, frame: LT, fw: 0.35 });
          for (const dx of [-2.2, 2.2]) hole(K, dx, 32.5, 2, 11, 'pointed', 0.2, DK);
        });
        B.face(K, t, s > 0 ? 'r' : 'l', () => {
          B.win(K, 0, 17.5, 3, 10, { arch: 'pointed', off: 0.2, tint: TINT });
          for (const dx of [-2.2, 2.2]) hole(K, dx, 32.5, 2, 11, 'pointed', 0.2, DK);
        });
        for (const a of [-1, 1])
          for (const c of [-1, 1])
            K.ink(S0).slab(x + a * 6 - 1.1, x + a * 6 + 1.1, 0, 50, z + c * 6 - 1.1, z + c * 6 + 1.1, {
              t: [0.5, 0.5],
              skip: '-y',
            });
        mass(K, t2, 47, 70, ST);
        B.band(K, t2, 70, 1, LT, 0.6);
        for (const sd of 'flr')
          B.face(K, t2, sd, () => {
            for (const dx of [-2.4, 2.4]) hole(K, dx, 49, 2.2, 12, 'pointed', 0.2, DK);
            B.clock(K, 0, 65.4, 2.1, 0.2, { face: 0xe8e4d4, rim: DK, gap: 0.16 });
          });
        for (const a of [-1, 1])
          for (const c of [-1, 1]) {
            K.ink(S0).slab(x + a * 5.3 - 1, x + a * 5.3 + 1, 46, 76, z + c * 5.3 - 1, z + c * 5.3 + 1);
            cone(K, x + a * 5.3, z + c * 5.3, 76, 1.4, 9, 4, S0);
          }
        drum(K, x, z, 71, 4.6, 9, 8, S0);
        B.turned(
          K,
          x,
          z,
          80,
          [
            [5, 0],
            [5, 0.8],
          ],
          8,
          LT,
          { facet: true, caps: 'both' }
        );
        cone(K, x, z, 80.8, 4.5, 32.4, 8, [RF, 2, RIB.y, 0.3]);
        cross(K, x, 112.8, z, 2.2);
      }
    },
  });

  /* the lighthouse on Cerro Santa Ana, Guayaquil: a hill of about 60 m covered with painted houses, 444 steps up
     it, on top the lighthouse (18.75 m, white and blue) and a chapel */
  LMK.def('guayaquil', {
    city: 'Guayaquil|EC',
    title: 'the lighthouse on Cerro Santa Ana',
    h: 80,
    w: 330,
    build: K => {
      const PR = [
          [1, 0],
          [0.86, 12],
          [0.66, 28],
          [0.45, 44],
          [0.26, 55],
          [0.14, 59.6],
          [0.12, 60],
        ],
        RX = 160,
        RZ = 110,
        CZ = -20;
      const PAL = [0xe2c14a, 0xd9773a, 0x5f9ac8, 0xe6e0cc, 0xc9544a, 0x6fb08a, 0xe89a9a, 0xf0ecdc, 0x4f7fb0, 0xd8a85a],
        RFS = [0xa8553c, 0x8f8a84, 0xb9623f];
      hill(K, 0, CZ, RX, RZ, PR, 0x6c7f4a, { n: 18, rough: 0.03 });
      /* the hill's height where it is k of its radius out */
      const yk = k => {
        for (let i = 1; i < PR.length; i++)
          if (k >= PR[i][0])
            return PR[i - 1][1] + ((PR[i][1] - PR[i - 1][1]) * (PR[i - 1][0] - k)) / (PR[i - 1][0] - PR[i][0]);
        return 60;
      };
      // rows of houses round the front of the hill
      let n = 0;
      for (const [k, m] of [
        [0.94, 15],
        [0.8, 14],
        [0.66, 12],
        [0.53, 10],
        [0.4, 8],
        [0.28, 6],
      ])
        for (let i = 0; i < m; i++, n++) {
          const a = -0.12 + ((i + 0.5 + 0.3 * Math.sin(n * 1.7)) / m) * (Math.PI + 0.24),
            x = RX * k * Math.cos(a),
            z = CZ + RZ * k * Math.sin(a),
            y = yk(k),
            w = 7 + 2.5 * Math.sin(n * 2.3),
            h = 5.5 + 2 * Math.sin(n * 1.1 + 1);
          if (Math.abs(a - Math.PI / 2) < 0.07) continue;
          const b = box(x, z, w, 7);
          mass(K, b, Math.max(0, y - 4), y + h, PAL[n % PAL.length]);
          K.ink(RFS[n % 3]).slab(b[0] - 0.4, b[1] + 0.4, y + h, y + h + 0.5, b[2] - 0.4, b[3] + 0.4);
          B.face(K, b, 'f', () =>
            B.row(-w / 2, w / 2, 2, wx =>
              K.glass(GLASS.room, y + 1.4, 0x2a2a2a).rect(wx - 0.6, y + h - 3, wx + 0.6, y + h - 1.4, 0.16)
            )
          );
        }
      // the steps up the front
      ribbon(
        K,
        path(14, u => {
          const k = 1 - 0.87 * u;
          return [8 * Math.sin(u * 9), yk(k) + 1, CZ + RZ * k * 1.01 + 0.6];
        }),
        3.4,
        0.7,
        0xd8d2c2
      );
      // the lighthouse and the chapel
      K.ink(0xb9b3a4).cyl([0, 59.6, CZ], [0, 61, CZ], 13, 13, 14);
      for (let i = 0; i < 5; i++)
        drum(K, -6, CZ + 2, 61 + i * 2.6, 2.6 - i * 0.16, 2.6, 10, i % 2 ? 0x2f5fa8 : 0xf0efe8, {
          r1: 2.6 - (i + 1) * 0.16,
        });
      drum(K, -6, CZ + 2, 74, 2.7, 0.5, 10, 0x2f5fa8);
      K.glass(GLASS.bright, 74.5);
      B.turned(
        K,
        -6,
        CZ + 2,
        74.5,
        [
          [1.5, 0],
          [1.5, 2.6],
        ],
        8,
        null,
        { caps: 'none' }
      );
      cone(K, -6, CZ + 2, 77.1, 1.9, 1.9, 8, 0x2f5fa8);
      K.ink(0x55585a).cyl([-6, 79, CZ + 2], [-6, 79.75, CZ + 2], 0.1, 0.04, 4);
      const ch = box(6, CZ - 2, 6, 11);
      mass(K, ch, 61, 67, 0xf0ece0);
      B.roof(K, ch, 67, P.gable(2.6), 0xa8553c, { ov: 0.3, gable: true, ridge: 'z', wall: 0xf0ece0 });
      B.face(K, ch, 'f', () => hole(K, 0, 61, 1.8, 3.6, 'round', 0.16, 0x4a3324));
      mass(K, box(6, CZ + 2.4, 2.6, 2.6), 67, 72.4, 0xf0ece0);
      LMK.pyramid(K, 6, CZ + 2.4, 72.4, 3, 2.4, 0xa8553c);
    },
  });

  /* the New Cathedral (Catedral de la Inmaculada Concepción), Cuenca: brick, 105 m long and 43.5 m wide, the two
     front towers left unfinished at about 42 m, three domes of sky-blue tiles in a row over the nave, 53 m; seen
     from its side, the front to the right */
  LMK.def('cuenca', {
    city: 'Cuenca|EC',
    title: 'the New Cathedral',
    h: 53,
    w: 107,
    build: K => {
      const BR = [0xa9603c, 1.2, RIB.y, 0.3],
        B0 = 0xa9603c,
        MB = 0xd9b9a2,
        BLU = 0x74a9d6,
        WHT = 0xe9eef0,
        DK = 0x2e2826,
        TINT = 0x2a3046;
      const ais = box(-6, 0, 93, 43.5),
        nv = box(-6, 0, 93, 20);
      mass(K, ais, 0, 18, BR);
      B.band(K, ais, 18, 0.7, MB, 0.4);
      mass(K, nv, 18.7, 29, BR);
      B.band(K, nv, 29, 0.8, MB, 0.4);
      wins(K, ais, 'f', 5, 16, 1, 9, 2.6, 8, { arch: 'round', off: 0.16, tint: TINT, frame: MB, fw: 0.4 });
      wins(K, nv, 'f', 21, 28, 1, 9, 2.6, 5, { arch: 'round', off: 0.16, tint: TINT });
      for (let i = 0; i <= 9; i++)
        K.ink(B0).slab(-52.5 + i * 10.33 - 0.9, -52.5 + i * 10.33 + 0.9, 0, 20, 21.75, 23.4, {
          t: [0, 0.8],
          skip: '-y',
        });
      // the three domes: a drum with windows, the dome in tiles of blue with white ribs, a lantern
      for (const [x, r, top] of [
        [-38, 8.6, 50.5],
        [-15, 9.4, 53],
        [9, 8.6, 50.5],
      ]) {
        const yd = top - 5 - r * 1.25;
        drum(K, x, 0, 29.8, r, yd - 29.8, 12, B0);
        B.turned(
          K,
          x,
          0,
          yd,
          [
            [r + 0.6, 0],
            [r + 0.6, 0.8],
          ],
          12,
          MB,
          { caps: 'both' }
        );
        ring(12, r, (dx, dz, a) => {
          if (dz > -2)
            K.at([x + dx * 0.97, 0, dz * 0.97, -a + Math.PI / 2], () =>
              B.win(K, 0, 31.5, 1.7, yd - 33.5, { arch: 'round', off: 0.3, tint: TINT })
            );
        });
        dome(K, x, 0, yd + 0.8, r, r * 1.25 - 0.8, 12, BLU, { m: 5 });
        ring(
          8,
          1,
          (dx, dz) =>
            sweep(
              K,
              path(5, u => {
                const t = (u * Math.PI) / 2;
                return [
                  x + dx * (r + 0.15) * Math.cos(t),
                  yd + 0.8 + (r * 1.25 - 0.7) * Math.sin(t),
                  dz * (r + 0.15) * Math.cos(t),
                ];
              }),
              0.3,
              WHT,
              3
            ),
          Math.PI / 8
        );
        drum(K, x, 0, top - 5.2, 1.5, 3, 8, WHT);
        dome(K, x, 0, top - 2.2, 1.7, 1.6, 8, BLU);
        K.ink(0x55585a).cyl([x, top - 0.7, 0], [x, top, 0], 0.12, 0.04, 4);
        for (const sz of [-1, 1]) {
          drum(K, x + 10.5, sz * 9, 29.8, 1.6, 4.4, 8, B0);
          dome(K, x + 10.5, sz * 9, 34.2, 1.8, 2, 8, BLU);
        }
      }
      // the front: the towers cut short, the gable with its rose window, the door
      const fr = box(46.5, 0, 12, 43.5);
      for (const sz of [-1, 1]) {
        const t = box(46.5, sz * 15.4, 12.6, 12.6);
        mass(K, t, 0, 37, BR);
        for (const y of [13, 25, 37]) B.band(K, t, y, 0.8, MB, 0.5);
        for (const sd of sz > 0 ? 'fr' : 'r')
          B.face(K, t, sd, () => {
            hole(K, 0, 0, 3.4, 8, 'round', 0.2, DK);
            B.win(K, 0, 15, 2.4, 7, { arch: 'round', off: 0.2, tint: TINT, frame: MB, fw: 0.4 });
            for (const dx of [-2.4, 2.4]) hole(K, dx, 27, 2, 8, 'round', 0.2, DK);
          });
        drum(K, 46.5, sz * 15.4, 37.8, 4.6, 2.4, 8, B0);
        dome(K, 46.5, sz * 15.4, 40.2, 4.4, 1.8, 8, MB);
      }
      mass(K, fr, 0, 30, BR);
      B.face(K, fr, 'r', () => {
        K.ink(MB).slab(-8.4, 8.4, 0, 12.5, 0, 0.8);
        hole(K, 0, 0, 5.4, 11, 'round', 1, DK);
        K.ink(MB).circ(0, 21, 5, 0.2, 14);
        K.glass(GLASS.room, 21, TINT).circ(0, 21, 4.2, 0.36, 14);
        K.ink(B0).poly(
          [
            [-9.2, 30],
            [9.2, 30],
            [0, 36.5],
          ],
          -0.4
        );
      });
      K.ink(B0).slab(51.2, 52.4, 30, 30.4, -9.2, 9.2);
    },
  });

  /* the church on Monserrate, Bogotá: the mountain's top 3152 m, 512 m over the city; on it the white sanctuary
     with its tower and the upper station of the cable car */
  LMK.def('bogota', {
    city: 'Bogotá|CO',
    title: 'the church on Monserrate',
    // (its real height is 542: what stands on the top is drawn 2.6 times its size, to be seen)
    h: 588,
    w: 1660,
    build: K => {
      const GRN = 0x4a6844,
        G2 = 0x56744a,
        WH = 0xf2f0e8,
        RD = 0xa8553c,
        X = 60;
      hill(
        K,
        X,
        0,
        640,
        460,
        [
          [1, 0],
          [0.86, 80],
          [0.68, 200],
          [0.48, 320],
          [0.3, 410],
          [0.21, 478],
          [0.16, 506],
          [0.145, 512],
          [0.14, 512.2],
        ],
        GRN,
        { n: 18, rough: 0.1 }
      );
      hill(
        K,
        -420,
        -60,
        360,
        300,
        [
          [1, 0],
          [0.8, 90],
          [0.5, 230],
          [0.22, 330],
          [0.06, 372],
        ],
        G2,
        { n: 14, rough: 0.12, seed: 3 }
      );
      hill(
        K,
        520,
        -40,
        280,
        260,
        [
          [1, 0],
          [0.75, 80],
          [0.4, 200],
          [0.1, 270],
        ],
        G2,
        { n: 12, rough: 0.12, seed: 5 }
      );
      // the terrace, the church along it (its tower at the left end), the station
      K.at([X - X * 2.6, 512.8 - 512.8 * 2.6, 0, 0, 0, 0, 2.6], () => {
        mass(K, box(X, 0, 66, 30), 506, 512.8, 0xb9b3a4, { t: [2, 2] });
        const nv = box(X + 4, -2, 36, 14),
          t = box(X - 18, -2, 8, 8);
        mass(K, nv, 512.8, 524, WH);
        B.roof(K, nv, 524, P.gable(5), RD, { ov: 0.6, gable: true, ridge: 'x', wall: WH });
        wins(K, nv, 'f', 515, 523, 1, 6, 1.6, 5, { arch: 'round', off: 0.3 });
        mass(K, t, 512.8, 531, WH);
        B.band(K, t, 531, 0.6, 0xd6d2c6, 0.4);
        holes(K, t, 'flr', 525, 1, 2.4, 4.6, 'round', 0x3a342e);
        LMK.pyramid(K, X - 18, -2, 531.6, 8.4, 8.6, RD);
        cross(K, X - 18, 540, -2, 2, 0x55504a);
        mass(K, box(X + 26, 6, 10, 9), 512.8, 518, 0xe6e2d6);
        K.ink(RD).slab(X + 20.4, X + 31.6, 518, 518.6, 0.9, 11.1);
      });
    },
  });

  /* La Ermita, Cali: a small neo-Gothic church in white and pale blue, about 40 m to the top of its middle spire,
     a slim turret either side of the front, pinnacles along the walls */
  LMK.def('cali', {
    city: 'Cali|CO',
    title: 'La Ermita',
    h: 40,
    w: 20,
    build: K => {
      const WH = 0xeceee8,
        TR = 0xb4c6d0,
        RF = 0x7b8c96,
        DK = 0x2c2a2a,
        TINT = 0x2a3046;
      const nv = box(0, -6, 17, 34),
        t = box(0, 12.5, 7, 7);
      mass(K, nv, 0, 12, WH);
      B.band(K, nv, 12, 0.5, TR, 0.3);
      B.roof(K, nv, 12.5, P.gable(8), RF, { ov: 0.3, gable: true, ridge: 'z', wall: WH });
      wins(K, nv, 'lr', 3, 11, 1, 6, 1.4, 6, { arch: 'pointed', off: 0.16, tint: TINT, frame: TR, fw: 0.3, side: 6 });
      wins(K, nv, 'f', 3, 11, 1, 2, 1.4, 6, { arch: 'pointed', off: 0.16, tint: TINT, frame: TR, fw: 0.3, in: 1.2 });
      for (const s of [-1, 1])
        for (let i = 0; i < 7; i++) {
          const z = -22.4 + i * 5.5;
          K.ink(WH).slab(s * 8.5 - 0.7, s * 8.5 + 0.7, 0, 13.4, z - 0.5, z + 0.5, { skip: '-y' });
          cone(K, s * 8.5, z, 13.4, 0.8, 3.6, 4, TR);
        }
      // the front: the tower and its spire, a turret either side
      mass(K, t, 0, 22, WH);
      for (const y of [9, 16, 22]) B.band(K, t, y, 0.5, TR, 0.3);
      B.face(K, t, 'f', () => {
        K.ink(TR).poly(B.outline(0, 0.5, 3.4, 6.9, 'pointed', 0.5), 0.16);
        hole(K, 0, 0, 3, 6.6, 'pointed', 0.3, 0x4a3a2c);
        K.ink(TR).circ(0, 12.6, 1.9, 0.16, 12);
        K.glass(GLASS.room, 12.6, TINT).circ(0, 12.6, 1.5, 0.3, 12);
      });
      holes(K, t, 'flr', 17, 2, 1.2, 4, 'pointed', DK);
      for (const a of [-1, 1]) for (const c of [-1, 1]) cone(K, a * 3, 12.5 + c * 3, 22.5, 0.8, 5.4, 4, TR);
      drum(K, 0, 12.5, 22.5, 2.9, 5, 8, WH);
      B.turned(
        K,
        0,
        12.5,
        27.5,
        [
          [3.2, 0],
          [3.2, 0.5],
        ],
        8,
        TR,
        { facet: true, caps: 'both' }
      );
      cone(K, 0, 12.5, 28, 2.9, 10.6, 8, RF);
      cross(K, 0, 38.6, 12.5, 1.4, 0x55585a);
      for (const s of [-1, 1]) {
        const tt = box(s * 7.3, 11.4, 3.6, 3.6);
        mass(K, tt, 0, 17, WH);
        B.band(K, tt, 17, 0.5, TR, 0.3);
        holes(K, tt, 'f', 11, 1, 1, 4, 'pointed', DK);
        LMK.pyramid(K, s * 7.3, 11.4, 17.5, 3.6, 9, RF);
      }
    },
  });

  /* the Parque Central towers, Caracas: twin towers of 59 floors, 225 m, of dark glass between piers of concrete,
     and beside them the long blocks of flats of the same complex, 127 m */
  LMK.def('caracas', {
    city: 'Caracas|VE',
    title: 'the Parque Central towers',
    h: 225,
    w: 297,
    build: K => {
      const CON = 0xcfcabc,
        ST = 0x59626a,
        TINT = 0x1f3040,
        FL = [0xd6cfbe, 3.1, RIB.y, 0.45];
      for (const s of [-1, 1]) {
        const x = s * 42,
          t = box(x, 0, 38, 38);
        mass(K, box(x, 6, 62, 58), 0, 11, CON);
        mass(K, t, 11, 216, ST);
        LMK.curtain(K, t, 'flr', 16, 214, 6, 11, { tint: TINT, off: 0.4, gap: 0.12, pw: 0.84, side: 6 });
        for (const a of [-1, 1])
          for (const c of [-1, 1])
            K.ink(CON).slab(x + a * 19 - 2.4, x + a * 19 + 2.4, 11, 219, c * 19 - 2.4, c * 19 + 2.4);
        for (const y of [80, 148]) B.band(K, t, y, 4.4, CON, 0.7);
        mass(K, box(x, 0, 41, 41), 216, 221, CON);
        mass(K, box(x, 0, 24, 24), 221, 225, 0xb9b4a6);
        // a block of flats beside it
        const b = box(s * 118, -34, 58, 20);
        mass(K, b, 0, 124, FL);
        mass(K, box(s * 118, -34, 20, 12), 124, 127, CON);
        LMK.curtain(K, b, 'f', 6, 122, 10, 7.2, { tint: 0x2a3440, off: 0.3, gap: 0.45, pw: 0.6 });
      }
    },
  });

  /* the General Rafael Urdaneta Bridge over Lake Maracaibo: 8.7 km of concrete; its middle — six towers of 92.5 m,
     each an A astride the deck with one pair of stays either way and struts in a V under it, five spans of 235 m,
     the deck 50 m over the water — and the approaches going down either side */
  LMK.def('maracaibo', {
    city: 'Maracaibo|VE',
    title: 'the General Rafael Urdaneta Bridge',
    h: 92.5,
    w: 1900,
    build: K => {
      const CO = 0xcbc8bd,
        C2 = 0xb4b1a6,
        RD = 0x5a5c5e,
        DY = 50;
      const dy = x => DY - Math.max(0, Math.abs(x) - 700) * 0.1;
      /* a leaning leg of concrete between two level rectangles */
      const leg = (x0, y0, x1, y1, z, w0, w1, d = 2.2) =>
        K.ink(CO).loft(
          [
            {
              pts: [
                [x0 - w0, y0, z - d],
                [x0 + w0, y0, z - d],
                [x0 + w0, y0, z + d],
                [x0 - w0, y0, z + d],
              ],
            },
            {
              pts: [
                [x1 - w1, y1, z - d * 0.8],
                [x1 + w1, y1, z - d * 0.8],
                [x1 + w1, y1, z + d * 0.8],
                [x1 - w1, y1, z + d * 0.8],
              ],
            },
          ],
          { caps: 'both', crease: 1 }
        );
      const line = [-950, -700, 700, 950].map(x => [x, dy(x), 0]);
      ribbon(K, line, 17.4, 4.6, CO);
      ribbon(
        K,
        line.map(p => [p[0], p[1] + 0.3, p[2]]),
        14,
        0.3,
        RD
      );
      for (let i = 0; i < 6; i++) {
        const x = -587.5 + 235 * i;
        K.ink(C2).slab(x - 24, x + 24, 0, 3, -12, 12, { skip: '-y' });
        for (const z of [-7.4, 7.4])
          for (const s of [-1, 1]) {
            leg(x + s * 17, 3, x + s * 1.6, 92.5, z, 2, 1.5);
            leg(x + s * 5, 3, x + s * 37, DY - 4.6, z, 1.8, 1.6, 1.8);
            K.ink(C2).cyl([x, 90.5, z], [x + s * 78, DY - 0.6, z], 0.75, 0.75, 4, false);
          }
        K.ink(CO).slab(x - 2.6, x + 2.6, 86, 92.5, -9.2, 9.2);
        K.slab(x - 14, x + 14, 38, 41, -9, 9);
      }
      // the approaches' piers: two legs and a beam across
      for (const s of [-1, 1])
        for (const a of [690, 775, 860, 940]) {
          const x = s * a,
            y = dy(x) - 4.6;
          for (const z of [-6, 6]) K.ink(CO).slab(x - 1.4, x + 1.4, 0, y, z - 1.6, z + 1.6, { skip: '-y' });
          K.ink(CO).slab(x - 1.8, x + 1.8, y - 3, y, -8.6, 8.6);
        }
    },
  });

  /* St George's Cathedral, Georgetown: built of timber and painted white, 43.5 m to the top of its spire — a
     nave with aisles and transepts, pointed windows, a tower over the west door */
  LMK.def('georgetown', {
    city: 'Georgetown|GY',
    title: "St George's Cathedral",
    h: 43.5,
    w: 31.6,
    build: K => {
      const WH = [0xf1f0e8, 0.5, RIB.y, 0.18],
        W0 = 0xf1f0e8,
        TR = 0xcfd0c8,
        RF = 0x8b9294,
        SP = 0xdadbd4,
        DK = 0x2c2a2a,
        TINT = 0x2a3046,
        G = { arch: 'pointed', off: 0.16, tint: TINT };
      const ais = box(0, -8, 22, 44),
        nv = box(0, -8, 11, 44),
        tr = box(0, -14, 30, 11),
        t = box(0, 17.5, 8, 8);
      mass(K, ais, 0, 6.5, WH);
      B.roof(
        K,
        ais,
        6.5,
        [
          [0, 0],
          [0.52, 3],
          [0.53, 3],
        ],
        RF,
        { ov: 0.4, ridge: 'z' }
      );
      mass(K, nv, 6.5, 15, WH);
      B.roof(K, nv, 15, P.gable(5.5), RF, { ov: 0.4, gable: true, ridge: 'z', wall: W0 });
      wins(K, ais, 'lr', 1.5, 6, 1, 8, 1.1, 3.6, { ...G, side: 8 });
      wins(K, nv, 'lr', 10.6, 14.6, 1, 8, 1.2, 3.4, { ...G, side: 8 });
      wins(K, ais, 'f', 1.5, 6, 1, 2, 1.3, 3.8, { ...G, in: 1.5 });
      mass(K, tr, 0, 15, WH);
      B.roof(K, tr, 15, P.gable(5.5), RF, { ov: 0.4, gable: true, ridge: 'x', wall: W0 });
      wins(K, tr, 'lr', 3, 14, 1, 1, 3, 9, { ...G, side: 1, frame: TR, fw: 0.3 });
      drum(K, 0, -14, 19, 2.2, 4, 8, W0);
      cone(K, 0, -14, 23, 2.5, 5.5, 8, SP);
      // the tower over the west door
      mass(K, t, 0, 20, WH);
      for (const y of [7, 13.5, 20]) B.band(K, t, y, 0.5, TR, 0.3);
      B.face(K, t, 'f', () => hole(K, 0, 0, 2.8, 5.4, 'pointed', 0.16, 0x4a3a2c));
      for (const sd of 'flr')
        B.face(K, t, sd, () => {
          B.win(K, 0, 8.2, 1.7, 4.2, G);
          for (const dx of [-1.6, 1.6]) hole(K, dx, 14.4, 1.2, 4.6, 'pointed', 0.16, DK);
        });
      for (const a of [-1, 1])
        for (const c of [-1, 1]) {
          K.ink(W0).slab(a * 3.5 - 0.6, a * 3.5 + 0.6, 20.5, 23.4, 17.5 + c * 3.5 - 0.6, 17.5 + c * 3.5 + 0.6);
          cone(K, a * 3.5, 17.5 + c * 3.5, 23.4, 0.9, 3.4, 4, SP);
        }
      drum(K, 0, 17.5, 20.5, 3.2, 5.6, 8, W0);
      B.turned(
        K,
        0,
        17.5,
        26.1,
        [
          [3.5, 0],
          [3.5, 0.5],
        ],
        8,
        TR,
        { facet: true, caps: 'both' }
      );
      ring(
        4,
        3.25,
        (x, z, a) => K.at([x, 0, 17.5 + z, -a + Math.PI / 2], () => hole(K, 0, 21.4, 1.1, 3.6, 'pointed', 0.16, DK)),
        Math.PI / 2 - Math.PI / 4 - Math.PI / 4
      );
      cone(K, 0, 17.5, 26.6, 3.1, 15.4, 8, SP);
      cross(K, 0, 42, 17.5, 1.5, 0x55585a);
    },
  });

  /* the Cathedral-Basilica of Saints Peter and Paul, Paramaribo: of timber, painted yellow with grey-blue trim,
     59 m long and 16.5 m wide, its two towers 44 m */
  LMK.def('paramaribo', {
    city: 'Paramaribo|SR',
    title: 'the Cathedral of Saints Peter and Paul',
    h: 44,
    w: 21.4,
    build: K => {
      const YE = [0xe3c56c, 0.45, RIB.y, 0.2],
        Y0 = 0xe3c56c,
        GB = 0x6d8196,
        DK = 0x2c2a2a,
        TINT = 0x2a3046;
      const nv = box(0, -10, 16.5, 50),
        fr = box(0, 16, 9, 3);
      mass(K, nv, 0, 13, YE);
      B.band(K, nv, 13, 0.5, GB, 0.3);
      B.roof(K, nv, 13.5, P.gable(7), GB, { ov: 0.4, gable: true, ridge: 'z', wall: Y0 });
      wins(K, nv, 'lr', 3.5, 12, 1, 9, 1.3, 6, { arch: 'round', off: 0.16, tint: TINT, frame: GB, fw: 0.3, side: 9 });
      // the front between the towers: the door, the rose window, the gable
      mass(K, fr, 0, 17.5, YE);
      B.face(K, fr, 'f', () => {
        K.ink(GB).poly(B.outline(0, 0.5, 3.4, 6.3, 'round', 0.5), 0.16);
        hole(K, 0, 0, 3, 6.2, 'round', 0.3, 0x3f4c5a);
        K.ink(GB).circ(0, 12, 2.6, 0.16, 12);
        K.glass(GLASS.room, 12, TINT).circ(0, 12, 2.1, 0.3, 12);
        K.ink(Y0).poly(
          [
            [-4.5, 17.5],
            [4.5, 17.5],
            [0, 23.5],
          ],
          -0.5
        );
      });
      K.ink(GB).slab(-4.5, 4.5, 17.5, 17.9, 15, 17.6);
      for (const s of [-1, 1]) {
        const x = s * 7.4,
          z = 17,
          t = box(x, z, 6, 6),
          bf = box(x, z, 5.2, 5.2);
        mass(K, t, 0, 25, YE);
        B.corners(K, t, 0, 25, GB, 0.5, 0.2);
        for (const y of [8, 16.5, 25]) B.band(K, t, y, 0.6, GB, 0.35);
        B.face(K, t, 'f', () => hole(K, 0, 0, 1.8, 4.2, 'round', 0.16, 0x3f4c5a));
        for (const sd of s > 0 ? 'fr' : 'fl')
          B.face(K, t, sd, () => {
            B.win(K, 0, 9.6, 1.3, 4.4, { arch: 'round', off: 0.16, tint: TINT, frame: GB, fw: 0.25 });
            B.win(K, 0, 18, 1.3, 4.6, { arch: 'round', off: 0.16, tint: TINT, frame: GB, fw: 0.25 });
          });
        mass(K, bf, 25.6, 30, YE);
        B.band(K, bf, 30, 0.6, GB, 0.35);
        holes(K, bf, 'flr', 26.2, 1, 2.2, 3.2, 'round', DK);
        for (const a of [-1, 1]) for (const c of [-1, 1]) cone(K, x + a * 2.3, z + c * 2.3, 30.6, 0.8, 4.4, 4, GB);
        cone(K, x, z, 30.6, 2.7, 12, 8, GB);
        cross(K, x, 42.4, z, 1.6, 0x55585a);
      }
    },
  });
})();
