'use strict';
/* Landmarks: North America — the United States and Canada. */
(() => {
  const B = BUILD,
    P = BUILD.P,
    TAU = Math.PI * 2,
    { wins, box, ring, mass, drum, dome, cone, curtain, glazed } = LMK;

  /* a portico before a wall at z = zf, d deep: a floor y0 high, n columns to y1, an entablature and a pediment
     (o.ph: how high; 0: none); gives the height of its top */
  function portico(K, cx, zf, w, d, y0, y1, n, r, col, o = {}) {
    const z1 = zf + d,
      eh = o.eh ?? (y1 - y0) * 0.17,
      ph = o.ph ?? w * 0.13;
    if (y0 > 0.3) K.ink(o.base ?? col).slab(cx - w / 2 - 1, cx + w / 2 + 1, 0, y0, zf, z1 + 1, { skip: '-y' });
    B.columns(
      K,
      Array.from({ length: n }, (_, i) => cx - w / 2 + r * 1.6 + ((w - r * 3.2) * i) / (n - 1)),
      z1 - r * 1.6,
      y0,
      y1,
      r,
      col,
      { n: 6 }
    );
    K.ink(o.ent ?? col).slab(cx - w / 2, cx + w / 2, y1, y1 + eh, zf, z1);
    if (ph)
      B.roof(K, [cx - w / 2, cx + w / 2, zf, z1], y1 + eh, P.gable(ph), o.roof ?? col, {
        gable: true,
        ridge: 'z',
        wall: o.ped ?? col,
        ov: 0.5,
        ovg: 0.3,
      });
    return y1 + eh + ph;
  }
  /* a fin that stands out from the upright through the origin toward +x: prof [[y, how far out, how thick], …] */
  const fin = (K, prof, col, r0 = 0) =>
    K.ink(col).loft(
      prof.map(([y, R, t]) => ({
        pts: [
          [r0, y, -t / 2],
          [R, y, -t / 2],
          [R, y, t / 2],
          [r0, y, t / 2],
        ],
      })),
      { caps: prof[0][0] < 0.01 ? 'front' : 'both', crease: 1 }
    );

  /* a ball of open ironwork about (cx, cy, cz), R its radius, cut off at the ground: the near half looks out, the
     far half is seen from inside, through the near one (o.n round, o.m up; the rest is K.lattice's) */
  function meshBall(K, cx, cy, cz, R, col, o = {}) {
    const n = o.n ?? 20,
      m = o.m ?? 10,
      a0 = Math.asin(Math.max(-1, -cy / R)),
      pt = (i, j) => {
        const a = a0 + ((Math.PI / 2 - a0) * i) / m,
          q = Math.max(0.05, R * Math.cos(a)),
          t = (j / n) * TAU;
        return [cx + q * Math.cos(t), cy + R * Math.sin(a), cz + q * Math.sin(t)];
      };
    K.lattice(col, o.pitch ?? 4, o.bar ?? 0.12, o.mode ?? LATTICE.x);
    for (let i = 0; i < m; i++)
      for (let j = 0; j < n; j++) {
        const a = pt(i, j),
          c = pt(i + 1, j + 1),
          s = j < n / 2 ? 1 : -1;
        K.quadO(a, pt(i, j + 1), c, pt(i + 1, j), [
          s * ((a[0] + c[0]) / 2 - cx),
          s * ((a[1] + c[1]) / 2 - cy),
          s * ((a[2] + c[2]) / 2 - cz),
        ]);
      }
  }

  /* panes on the sides of an n-sided drum (BUILD.turned with `facet`: a side faces every TAU / n from +x) about
     (cx, cz), R the radius of its corners: `cols` panes a side, each about fh high; the sides turned away from the
     camera get none */
  function sideGlaze(K, cx, cz, R, n, y0, y1, cols, fh, o = {}) {
    const d = R * Math.cos(Math.PI / n) + (o.off ?? 0.3),
      hw = R * Math.sin(Math.PI / n) - (o.in ?? 0.5),
      rows = Math.max(1, Math.round((y1 - y0) / fh)),
      H = (y1 - y0) / rows,
      g = o.gap ?? 0.2,
      cw = (2 * hw) / cols,
      pw = (cw * (o.pw ?? 0.72)) / 2;
    for (let k = 0; k < n; k++) {
      const a = (k * TAU) / n;
      if (Math.sin(a) < -0.3) continue;
      K.at([cx, 0, cz, -a + Math.PI / 2], () => {
        for (let r = 0; r < rows; r++)
          for (let c = 0; c < cols; c++) {
            const x = -hw + cw * (c + 0.5);
            K.glass(GLASS.room, 0, o.tint).rect(x - pw, y0 + H * (r + g / 2), x + pw, y0 + H * (r + 1 - g / 2), d);
          }
      });
    }
  }

  /* the United States Capitol, Washington: 229 m long, 107 m at its deepest, 88 m to the top of the statue on the
     dome; the dome 29 m across over a peristyle of 36 columns; the east front with its three porticoes */
  LMK.def('washington', {
    city: 'Washington|US',
    title: 'the United States Capitol',
    h: 88,
    w: 229,
    budget: 8000,
    build: K => {
      const W = 0xece9df,
        SH = 0xd3cec1,
        RF = 0xa3a8a4,
        DK = 0x4c4f4a;
      const c = box(0, 0, 107, 44);
      // the old building in the middle, the two wings and what joins them
      mass(K, c, 0, 21, W);
      B.band(K, c, 5.6, 0.7, SH, 0.3);
      B.band(K, c, 19.4, 1.6, SH, 0.6);
      B.band(K, c, 21, 1.3, W, 0.1);
      wins(K, c, 'f', 1.6, 5, 1, 21, 1.5, 2.6, {});
      wins(K, c, 'f', 8, 14, 1, 21, 1.6, 4.6, {});
      wins(K, c, 'f', 15, 19, 1, 21, 1.5, 2.6, {});
      for (const s of [-1, 1]) {
        const j = box(s * 62.5, 0, 18, 26),
          w = box(s * 92.4, 0, 43, 73);
        mass(K, j, 0, 19, W);
        B.band(K, j, 17.6, 1.4, SH, 0.4);
        wins(K, j, 'f', 8, 14, 1, 4, 1.6, 4.6, {});
        B.columns(
          K,
          [-6, -2, 2, 6].map(x => s * 62.5 + x),
          14.2,
          6,
          17.4,
          0.6,
          W,
          { n: 6 }
        );
        K.ink(SH).slab(s * 62.5 - 9, s * 62.5 + 9, 0, 6, 13, 15.4, { skip: '-y' });
        mass(K, w, 0, 21, W);
        B.band(K, w, 5.6, 0.7, SH, 0.3);
        B.band(K, w, 19.4, 1.6, SH, 0.6);
        B.band(K, w, 21, 1.3, W, 0.1);
        for (const [y0, y1, h] of [
          [1.6, 5, 2.6],
          [8, 14, 4.6],
          [15, 19, 2.6],
        ])
          wins(K, w, s < 0 ? 'fl' : 'fr', y0, y1, 1, 9, 1.5, h, { side: 15 });
        portico(K, s * 92.4, 36.5, 31, 9, 6, 18.4, 8, 0.75, W, { base: SH, ph: 4.4 });
        K.ribs(SH, 0.9, RIB.y, 0.5).prism(
          [
            [0, 46.5],
            [0, 58],
            [6, 46.5],
          ],
          s * 92.4 - 13,
          s * 92.4 + 13
        );
        // the low dome over the old wing
        drum(K, s * 31, 0, 22.3, 8.4, 2.2, 16, W);
        dome(K, s * 31, 0, 24.5, 8, 4.2, 16, RF, { m: 4 });
      }
      portico(K, 0, 22, 49, 15, 6, 18.6, 8, 1.05, W, { base: SH, ph: 6.4 });
      K.ribs(SH, 0.9, RIB.y, 0.5).prism(
        [
          [0, 38],
          [0, 52],
          [6, 38],
        ],
        -20,
        20
      );
      // the dome: a base, the peristyle, the attic, the shell, the lantern and the statue
      drum(K, 0, 0, 21, 20, 6.4, 24, W);
      drum(K, 0, 0, 27.4, 14.4, 12, 24, W);
      ring(36, 17.6, (x, z) => K.ink(W).cyl([x, 27.4, z], [x, 38.4, z], 0.62, 0.52, 5, false));
      B.turned(
        K,
        0,
        0,
        38.4,
        [
          [14.4, 0],
          [18.8, 0.2],
          [18.8, 2.2],
          [15, 2.4],
        ],
        24,
        W
      );
      drum(K, 0, 0, 40.6, 14.6, 9.6, 24, W);
      ring(
        18,
        14.6,
        (x, z, a) => {
          if (z > -6) K.at([x, 42, z, -a + Math.PI / 2], () => LMK.hole(K, 0, 0, 1.7, 5.6, 'round', 0.2, DK));
        },
        TAU / 36
      );
      B.turned(
        K,
        0,
        0,
        50.2,
        [
          [14.6, 0],
          [15.6, 0.3],
          [15.6, 1.4],
          [13.6, 1.6],
        ],
        24,
        SH
      );
      dome(K, 0, 0, 51.6, 13.5, 17.2, 24, W, { m: 7 });
      drum(K, 0, 0, 68.2, 4.9, 1.6, 12, SH);
      drum(K, 0, 0, 69.8, 2.7, 7.2, 12, W);
      ring(12, 3.9, (x, z) => K.ink(W).cyl([x, 69.8, z], [x, 76.6, z], 0.3, 0.3, 4, false));
      B.turned(
        K,
        0,
        0,
        76.6,
        [
          [2.7, 0],
          [4.5, 0.2],
          [4.5, 1],
          [3.6, 1.2],
        ],
        12,
        SH
      );
      dome(K, 0, 0, 77.6, 3.6, 3, 12, W, { m: 4 });
      drum(K, 0, 0, 80.4, 1.1, 1.7, 8, W);
      LMK.figure(K, 0, 82.1, 0, 5.9, 0x4f4d40);
    },
  });

  /* the Griffith Observatory, Los Angeles: a white building some 95 m long, a copper dome 23 m across over its
     middle and a small one at each end, on the south shoulder of Mount Hollywood 346 m above the sea — some 230 m
     over the city below it */
  LMK.def('los-angeles', {
    city: 'Los Angeles|US',
    title: 'the Griffith Observatory',
    // (its real height is 258: the observatory is drawn 2.2 times its size, to be seen)
    h: 289.2,
    w: 700,
    build: K => {
      const W = 0xf0ece0,
        SH = 0xd6d0c0,
        CU = 0x4b5a55,
        DK = 0x3c3a36,
        Y = 232;
      LMK.hill(
        K,
        0,
        0,
        330,
        290,
        [
          [1, 0],
          [0.86, 50],
          [0.66, 120],
          [0.5, 185],
          [0.4, 221],
          [0.35, 230],
          [0.345, 230.2],
        ],
        0x8c8a5c,
        { n: 16, rough: 0.08 }
      );
      LMK.hill(
        K,
        -150,
        60,
        190,
        170,
        [
          [1, 0],
          [0.7, 50],
          [0.4, 95],
          [0.15, 118],
        ],
        0x7f8052,
        { n: 10, rough: 0.14, seed: 3 }
      );
      LMK.hill(
        K,
        170,
        40,
        180,
        170,
        [
          [1, 0],
          [0.7, 40],
          [0.4, 80],
          [0.15, 98],
        ],
        0x858556,
        { n: 10, rough: 0.14, seed: 5 }
      );
      // the terrace on its walls, the wings, the hall under the great dome
      K.at([0, Y - Y * 2.2, 0, 0, 0, 0, 2.2], () => {
        K.ink(SH).slab(-54, 54, 224, Y, -24, 26);
        const wg = box(0, 0, 76, 15),
          m = box(0, 1, 33, 30);
        B.walls(K, wg, Y, Y + 9.5, W);
        B.band(K, wg, Y + 8.6, 0.9, SH, 0.3);
        wins(K, wg, 'f', Y + 2, Y + 8, 1, 14, 1.1, 5, { mode: GLASS.room });
        B.walls(K, m, Y, Y + 12.5, W);
        B.band(K, m, Y + 11.4, 1.1, SH, 0.3);
        B.face(K, m, 'f', () => {
          for (const x of [-8, 0, 8]) LMK.hole(K, x, Y + 0.4, 3.6, 8.6, null, 0.2, DK);
          for (const x of [-13.6, 13.6]) LMK.hole(K, x, Y + 3, 1.4, 6, null, 0.2, DK);
        });
        drum(K, 0, 1, Y + 12.5, 12.9, 3, 20, W);
        dome(K, 0, 1, Y + 15.5, 12.6, 9.6, 20, CU);
        K.ink(CU).cyl([0, Y + 25, 1], [0, Y + 26, 1], 0.5, 0.2, 5);
        for (const s of [-1, 1]) {
          drum(K, s * 41, 0, Y, 7, 10.4, 12, W);
          B.turned(
            K,
            s * 41,
            0,
            Y + 10.4,
            [
              [7, 0],
              [7.5, 0.2],
              [7.5, 0.9],
              [5.4, 1],
            ],
            12,
            SH
          );
          dome(K, s * 41, 0, Y + 11.4, 5.3, 5.2, 12, CU);
        }
      });
    },
  });

  /* the Willis Tower, Chicago: nine tubes 22.9 m square in a block of 68.6 m; two stop at the 50th floor (197 m),
     two at the 66th (262 m), three at the 90th (368 m), two go on to the roof at 442 m; 527 m with the antennas */
  LMK.def('chicago', {
    city: 'Chicago|US',
    title: 'the Willis Tower',
    h: 527,
    w: 69.6,
    budget: 6000,
    build: K => {
      const BK = 0x2c2e33,
        DK = 0x151618,
        TINT = 0x2b2622,
        T = 22.86;
      const HT = {
        '-1,-1': 197,
        '1,1': 197,
        '1,-1': 262,
        '-1,1': 262,
        '0,-1': 368,
        '1,0': 368,
        '0,1': 368,
        '-1,0': 442,
        '0,0': 442,
      };
      const BANDS = [
        [118, 130],
        [255, 262],
        [360, 368],
      ];
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const h = HT[i + ',' + j],
            b = box(i * T, j * T, T, T),
            bands = [...BANDS.filter(q => q[1] < h - 1), [h - 8, h]];
          mass(K, b, 0, h, BK);
          for (const [y0, y1] of bands) B.band(K, b, y0, y1 - y0, DK, 0.3);
          for (const [s, di, dj] of [
            ['f', 0, 1],
            ['l', -1, 0],
            ['r', 1, 0],
          ]) {
            let y = HT[i + di + ',' + (j + dj)] || 0;
            for (const [y0, y1] of bands) {
              if (y0 - y > 8) curtain(K, b, s, y + 1, y0 - 1, 5, 11.6, { tint: TINT, pw: 0.66, gap: 0.16, off: 0.5 });
              y = Math.max(y, y1);
            }
          }
        }
      for (const x of [-T - 3, 3]) {
        drum(K, x, 0, 442, 2.6, 14, 8, 0xdcdcd6);
        K.ink(0xe6e6e0).cyl([x, 456, 0], [x, 500, 0], 1.3, 0.9, 6, false);
        K.cyl([x, 500, 0], [x, 527, 0], 0.6, 0.2, 5);
      }
    },
  });

  /* the Space Needle, Seattle: 184 m; three pairs of steel legs drawn in to a waist at 114 m and opening again
     under the saucer — its halo 42 m across at 152 m, the observation deck at 158 m */
  LMK.def('seattle', {
    city: 'Seattle|US',
    title: 'the Space Needle',
    h: 184,
    w: 42,
    build: K => {
      const WH = 0xf1eee4,
        SH = 0xd9d5c8,
        YW = 113.7;
      const R = y => (y < YW ? 4.2 + 11.3 * ((YW - y) / YW) ** 1.7 : 4.2 + 11.5 * ((y - YW) / 36) ** 1.6),
        D = y => (y < YW ? 1.5 : 1.5 + 5 * ((y - YW) / 36) ** 1.4);
      for (let k = 0; k < 3; k++)
        K.at([0, 0, 0, Math.PI / 6 + (k * TAU) / 3], () => {
          for (const s of [-1, 1])
            LMK.sweep(
              K,
              LMK.path(16, u => {
                const y = 0.5 + 149 * u;
                return [R(y), y, s * D(y)];
              }),
              1.05,
              WH,
              4,
              { facet: true, turn: Math.PI / 4 }
            );
          K.ink(SH).slab(12, 19, 0, 0.9, -4, 4, { skip: '-y' });
          for (const y of [30, 60, 88]) K.ink(WH).slab(2, R(y), y - 0.5, y + 0.5, -0.5, 0.5);
        });
      drum(K, 0, 0, 0, 3.2, 142, 6, WH);
      drum(K, 0, 0, 28, 11, 2.6, 18, SH);
      drum(K, 0, 0, YW - 1, 6.2, 2, 12, SH);
      // the saucer: its underside and halo, the restaurant, the deck, the roof and the spire
      B.turned(
        K,
        0,
        0,
        141,
        [
          [4.6, 0],
          [8, 4.4],
          [16, 8.8],
          [20.6, 10.2],
          [21, 10.8],
          [21, 11.6],
          [17, 11.8],
        ],
        24,
        WH
      );
      drum(K, 0, 0, 152.6, 17, 3.8, 24, 0x3c4348);
      glazed(K, 0, 0, 152.9, 156.1, 17, 17, 36, 3.2, { off: 0.2, gap: 0.08, pw: 0.84 });
      B.turned(
        K,
        0,
        0,
        156.4,
        [
          [17, 0],
          [19.8, 0.3],
          [19.8, 1.5],
          [15.6, 1.7],
        ],
        24,
        WH
      );
      drum(K, 0, 0, 158, 15.6, 3.2, 24, 0x3c4348);
      glazed(K, 0, 0, 158.2, 161, 15.6, 15.6, 36, 2.8, { off: 0.2, gap: 0.08, pw: 0.84 });
      B.turned(
        K,
        0,
        0,
        161.2,
        [
          [15.6, 0],
          [18.2, 0.2],
          [18.4, 1],
          [10, 4.2],
          [5, 6],
          [3, 7.4],
          [2.2, 11],
        ],
        24,
        WH
      );
      K.ink(0xd8d8d2, KIND.metal).cyl([0, 172, 0], [0, 184, 0], 1.1, 0.15, 6);
    },
  });

  /* the Stratosphere Tower, Las Vegas: 350 m; three concrete legs that meet the shaft at 80 m, a pod of twelve
     storeys from 235 to 281 m some 37 m across, a mast above it */
  LMK.def('las-vegas', {
    city: 'Las Vegas|US',
    title: 'the Stratosphere Tower',
    h: 350,
    w: 58.4,
    build: K => {
      const C = 0xd9d5c9,
        SH = 0xbfbbaf,
        WH = 0xeeece6,
        GL = 0x39434c;
      drum(K, 0, 0, 0, 5.6, 232, 12, C);
      for (let k = 0; k < 3; k++)
        K.at([0, 0, 0, Math.PI / 6 + (k * TAU) / 3], () => {
          LMK.sweep(
            K,
            LMK.path(8, u => [26 - 19.6 * (1 - (1 - u) ** 1.6), 1.2 + 86 * u, 0]),
            u => 3.6 - 1 * u,
            C,
            4,
            { facet: true, turn: Math.PI / 4 }
          );
          K.ink(SH).slab(21, 31, 0, 1.6, -5, 5, { skip: '-y' });
          fin(
            K,
            [
              [84, 8.6, 4.4],
              [226, 7.6, 3.6],
            ],
            C,
            4
          );
        });
      B.turned(
        K,
        0,
        0,
        226,
        [
          [6.6, 0],
          [10, 6],
          [16.6, 13],
          [18.6, 15],
        ],
        24,
        WH
      );
      // the pod: bands of glass between white ones, the open deck, the top
      for (const [y0, y1, r, g] of [
        [241, 247, 18.4, 1],
        [247, 250.4, 18.8, 0],
        [250.4, 256.4, 18.4, 1],
        [256.4, 259.6, 18.8, 0],
        [259.6, 264.6, 18.2, 1],
        [264.6, 266.4, 19.4, 0],
        [266.4, 273, 15.4, 1],
      ]) {
        drum(K, 0, 0, y0, r, y1 - y0, 24, g ? GL : WH);
        if (g) glazed(K, 0, 0, y0 + 0.3, y1 - 0.3, r, r, 36, y1 - y0, { off: 0.3, gap: 0.04, pw: 0.84 });
      }
      B.turned(
        K,
        0,
        0,
        273,
        [
          [15.4, 0],
          [16.2, 0.3],
          [16.2, 1.6],
          [9, 4.6],
          [6, 8],
        ],
        24,
        WH
      );
      // the mast with its ride, the needle
      LMK.frame(
        K,
        [281, 332].map(y => [
          [-2.6, y, -2.6],
          [2.6, y, -2.6],
          [2.6, y, 2.6],
          [-2.6, y, 2.6],
        ]),
        WH,
        { pitch: 5.2, bar: 0.14, chord: 0.45 }
      );
      drum(K, 0, 0, 281, 1.6, 51, 6, 0xc94a3c);
      drum(K, 0, 0, 300, 4.4, 2.4, 8, 0x4a4e54);
      K.ink(WH).cyl([0, 332, 0], [0, 350, 0], 1, 0.15, 6);
    },
  });

  /* City Hall, Philadelphia: 148 by 143 m about a court, 167 m to the hat of the statue on its tower; the tower
     27 m square at the foot, its clocks 7.9 m across at 110 m, the statue 11.3 m */
  LMK.def('philadelphia', {
    city: 'Philadelphia|US',
    title: 'Philadelphia City Hall',
    h: 167,
    w: 149,
    budget: 8000,
    build: K => {
      const ST = 0xd2cec3,
        SH = 0xb7b3a7,
        RF = 0x596066,
        IR = 0xb4b7b3,
        BZ = 0x4e4b40;
      const b = box(0, 0, 144, 139);
      mass(K, b, 0, 30, ST);
      B.band(K, b, 8.4, 0.8, SH, 0.3);
      B.band(K, b, 30, 1.6, SH, 0.7);
      B.roof(K, b, 31.6, P.mansard(9.4, 2), RF, { ov: -0.6 });
      for (const [y, h] of [
        [2, 4.4],
        [10.4, 5],
        [17.4, 5],
        [24.4, 3.6],
      ])
        wins(K, b, 'flr', y, y + 6, 1, 26, 2, h, { in: 10 });
      // the pavilions: at the corners, and in the middle of every side
      for (const x of [-64, 64])
        for (const z of [-61.5, 61.5]) {
          const t = box(x, z, 19, 19);
          mass(K, t, 0, 36, ST);
          B.band(K, t, 36, 1.4, SH, 0.6);
          B.roof(
            K,
            t,
            37.4,
            [
              [0, 0],
              [0.3, 8.4],
              [0.62, 11.4],
              [1, 12.4],
            ],
            RF,
            { ov: -0.4 }
          );
          if (z > 0) wins(K, t, 'flr', 10, 34, 3, 3, 2.2, 5.4, {});
        }
      for (const [t, s] of [
        [box(0, 64, 44, 15), 'f'],
        [box(-66.5, 0, 15, 40), 'l'],
        [box(66.5, 0, 15, 40), 'r'],
      ]) {
        mass(K, t, 0, 44, ST);
        B.band(K, t, 44, 1.6, SH, 0.6);
        B.roof(
          K,
          t,
          45.6,
          [
            [0, 0],
            [0.34, 10],
            [0.7, 13.6],
            [1, 14.6],
          ],
          RF,
          { ov: -0.4 }
        );
        wins(K, t, s, 10, 42, 4, 5, 2.2, 5.4, {});
        B.face(K, t, s, () => LMK.hole(K, 0, 0.3, 6, 8, 'round', 0.2, 0x45423c));
      }
      // the tower: stone to the balcony, iron above it — the clocks, the dome, William Penn
      const t = box(0, 60, 27, 27),
        u = box(0, 60, 22.6, 22.6);
      mass(K, t, 0, 80, ST);
      wins(K, t, 'flr', 48, 78, 3, 3, 2.6, 6.6, { arch: 'round' });
      B.band(K, t, 80, 1.8, SH, 0.9);
      mass(K, u, 81.8, 102, ST);
      wins(K, u, 'flr', 84.5, 100, 1, 3, 3.2, 13.6, { arch: 'round' });
      for (const x of [-11.3, 11.3])
        for (const z of [48.7, 71.3]) K.ink(SH).cyl([x, 81.8, z], [x, 106, z], 1.7, 1.5, 6, true);
      B.band(K, u, 102, 2, SH, 1.6);
      B.turned(
        K,
        0,
        60,
        104,
        [
          [12.4, 0],
          [12.4, 15],
          [13.2, 15.2],
          [13.2, 16.6],
          [10.4, 16.8],
        ],
        8,
        IR,
        { facet: true }
      );
      for (const s of 'flr') B.face(K, box(0, 60, 22.9, 22.9), s, () => B.clock(K, 0, 112, 3.95, 0.3));
      drum(K, 0, 60, 120.8, 9.6, 9.4, 16, IR);
      ring(
        16,
        9.6,
        (x, z, a) => {
          if (z > -3)
            K.at([x, 122, 60 + z, -a + Math.PI / 2], () => LMK.hole(K, 0, 0, 1.6, 6.6, 'round', 0.2, 0x4a4c4c));
        },
        TAU / 32
      );
      B.turned(
        K,
        0,
        60,
        130.2,
        [
          [9.6, 0],
          [10.3, 0.3],
          [10.3, 1.3],
          [9.4, 1.6],
          [8.8, 6],
          [7.2, 11.6],
          [5, 16.6],
          [3.5, 20],
          [3.5, 21.4],
          [2.6, 21.6],
        ],
        16,
        IR
      );
      drum(K, 0, 60, 151.6, 2.6, 4.1, 8, IR);
      LMK.figure(K, 0, 155.7, 60, 10.6, BZ, {
        arms: [
          [0.5, -0.5, 0.7],
          [-0.3, -1, 0.1],
        ],
      });
      K.ink(BZ).cyl([0, 165.9, 60], [0, 167, 60], 1.3, 0.7, 8);
    },
  });

  /* the Leonard P. Zakim Bunker Hill Bridge, Boston: cable-stayed, 436 m long, the main span 227 m, the deck 56 m
     wide and 12 m up; two towers like a Y turned over, 82 m, their heads obelisks; the main span's stays go to the
     deck's edges, the back spans' to its middle. Turned a little toward the camera: it is known by its towers. */
  LMK.def('boston', {
    city: 'Boston|US',
    title: 'the Zakim Bridge',
    h: 82,
    w: 408,
    build: K => {
      const C = 0xdad6ca,
        WH = 0xf4f3ee,
        DKC = 0x8d9195,
        DY = 12;
      K.at([0, 0, 0, 0.5], () => {
        for (const s of [-1, 1]) {
          const x = s * 113.5;
          for (const q of [-1, 1])
            LMK.sweep(
              K,
              [
                [x, 1.3, q * 16.4],
                [x, DY, q * 20.5],
                [x, 30, q * 12.6],
                [x, 51, q * 2.2],
              ],
              2.5,
              C,
              4,
              { facet: true, turn: Math.PI / 4 }
            );
          K.ink(C).slab(x - 1.8, x + 1.8, DY - 4.4, DY - 1.8, -20, 20);
          for (const q of [-1, 1]) K.slab(x - 4, x + 4, 0, 1.8, q * 16.4 - 4, q * 16.4 + 4, { skip: '-y' });
          K.ink(C).loft(
            [
              [2.9, 2.5, 48],
              [2.4, 2.1, 75],
              [0.05, 0.05, 82],
            ].map(([a, b, y]) => ({
              pts: [
                [x - a, y, -b],
                [x + a, y, -b],
                [x + a, y, b],
                [x - a, y, b],
              ],
            })),
            { caps: 'both', crease: 1 }
          );
          // the stays: two fans to the edges of the main span, one to the middle of the back span
          for (let i = 0; i < 11; i++) {
            const yt = 53 + i * 2,
              xm = x - s * (14 + i * 9.4),
              xb = x + s * (12 + i * 8.6);
            for (const q of [-1, 1]) K.ink(WH).cyl([x, yt, q * 1.4], [xm, DY + 0.4, q * 18.6], 0.5, 0.5, 4, false);
            K.cyl([x, yt, 0], [xb, DY + 0.4, 0], 0.5, 0.5, 4, false);
          }
          for (const xp of [s * 166, s * 216]) K.ink(C).slab(xp - 1.6, xp + 1.6, 0, DY - 1.8, -17, 17, { skip: '-y' });
        }
        K.ink(DKC).slab(-218, 218, DY - 1.8, DY, -21, 21);
        K.ink(0x9da1a5).slab(-218, 218, DY - 1.2, DY, 21, 31);
        K.ink(0x55585c).slab(-218, 218, DY, DY + 0.3, -19, 30);
      });
    },
  });

  /* the San Jacinto Monument, near Houston: 172.9 m; an eight-sided shaft 14.6 m across at its foot and 9.1 m at
     the top, on a base 38 m square, under a star of 10.4 m (the width of the terrace is a guess: 76 m) */
  LMK.def('houston', {
    city: 'Houston|US',
    title: 'the San Jacinto Monument',
    h: 172.9,
    w: 76,
    build: K => {
      const ST = 0xdccfae,
        SH = 0xc6b996,
        k = 1 / Math.cos(Math.PI / 8);
      mass(K, box(0, 0, 76, 76), 0, 4.6, SH);
      K.ribs(SH, 0.5, RIB.y, 0.5).prism(
        [
          [0, 38],
          [0, 46],
          [4.6, 38],
        ],
        -9,
        9
      );
      mass(K, box(0, 0, 38, 38), 4.6, 15.6, ST, { t: [1, 1] });
      B.face(K, box(0, 0, 38, 38), 'f', () => LMK.hole(K, 0, 5, 3.4, 7, null, 0.4, 0x5c4a34));
      mass(K, box(0, 0, 22, 22), 15.6, 19.6, ST, { t: [1.2, 1.2] });
      B.turned(
        K,
        0,
        0,
        19.6,
        [
          [7.3 * k, 0],
          [4.6 * k, 129.4],
        ],
        8,
        ST,
        { facet: true }
      );
      for (const [w, y0, y1] of [
        [10.4, 149, 152.6],
        [8.2, 152.6, 156.6],
        [5.6, 156.6, 160.4],
        [2.6, 160.4, 162.8],
      ])
        mass(K, box(0, 0, w, w), y0, y1, y0 === 149 ? SH : ST);
      wins(K, box(0, 0, 10.4, 10.4), 'flr', 149.8, 152, 1, 3, 1.2, 1.6, {});
      // the star: three planes of it, so that it is a star from every side
      const star = Array.from({ length: 10 }, (_, i) => {
        const a = Math.PI / 2 + (i * TAU) / 10,
          r = i % 2 ? 2.4 : 5.75;
        return [r * Math.cos(a), 167.15 + r * Math.sin(a)];
      });
      for (const ry of [0, TAU / 6, -TAU / 6]) K.at([0, 0, 0, ry], () => K.ink(ST).plate(star, -0.7, 0.7));
    },
  });

  /* Reunion Tower, Dallas: 171 m; a geodesic ball of struts 36 m across, three floors in it, on four concrete shafts */
  LMK.def('dallas', {
    city: 'Dallas|US',
    title: 'Reunion Tower',
    h: 171,
    w: 36.4,
    build: K => {
      const C = 0xcfcbc0,
        GL = 0x34404a;
      drum(K, 0, 0, 0, 3.4, 146, 10, C);
      ring(3, 8.6, (x, z) => drum(K, x, z, 0, 2.3, 143, 8, C), Math.PI / 2);
      B.turned(
        K,
        0,
        0,
        139,
        [
          [9, 0],
          [13.6, 5],
          [13.6, 6],
        ],
        20,
        C
      );
      drum(K, 0, 0, 145, 13.2, 13.4, 20, GL);
      glazed(K, 0, 0, 145.4, 158, 13.2, 13.2, 30, 4.2, { off: 0.2, gap: 0.2, pw: 0.84 });
      for (const y of [145, 149.3, 153.6, 157.8]) drum(K, 0, 0, y, 13.9, 0.7, 20, C);
      dome(K, 0, 0, 158.5, 13.4, 5.2, 20, C, { m: 3 });
      meshBall(K, 0, 153, 0, 18, 0xc6cacd, { pitch: 3.6, bar: 0.1, n: 20, m: 12 });
    },
  });

  /* the Freedom Tower, Miami: 78 m; a tower after the Giralda, 15 m square, on a base of three storeys, its head
     a belfry in stages under a small dome */
  LMK.def('miami', {
    city: 'Miami|US',
    title: 'the Freedom Tower',
    h: 78,
    w: 58,
    build: K => {
      const Y = 0xecdcae,
        WH = 0xf4efe0,
        RD = 0xb5613f,
        DK = 0x4a4136;
      const b = box(0, 0, 56, 30),
        t = box(0, 0, 15, 15),
        u = box(0, 0, 12, 12);
      mass(K, b, 0, 13.4, Y);
      B.band(K, b, 13.4, 1, WH, 0.5);
      B.roof(K, b, 14.4, P.gable(3.2), RD, { ov: 0.5 });
      wins(K, b, 'flr', 1.2, 7, 1, 11, 2.4, 4.6, { arch: 'round', frame: WH, fw: 0.3, side: 5 });
      wins(K, b, 'flr', 8.4, 12.6, 1, 11, 1.8, 2.8, { side: 5 });
      B.face(K, b, 'f', () => {
        K.ink(WH).slab(-5.6, 5.6, 0, 16.8, 0, 1.2, { skip: '-y' });
        LMK.hole(K, 0, 0.3, 4.4, 9.6, 'round', 1.4, DK);
      });
      mass(K, t, 0, 51, Y);
      wins(K, t, 'flr', 18, 50, 9, 3, 1.5, 2.3, {});
      B.band(K, t, 51, 1.2, WH, 1);
      mass(K, u, 52.2, 58.6, Y);
      for (const s of 'flr')
        B.face(K, u, s, () => {
          for (const x of [-3.4, 0, 3.4]) LMK.hole(K, x, 53, 1.8, 4.4, 'round', 0.2, DK);
        });
      B.band(K, u, 58.6, 0.9, WH, 0.6);
      for (const x of [-6.6, 6.6])
        for (const z of [-6.6, 6.6]) {
          drum(K, x, z, 52.2, 0.8, 3, 6, WH);
          cone(K, x, z, 55.2, 1, 2.6, 6, WH);
        }
      B.turned(
        K,
        0,
        0,
        59.5,
        [
          [5.4, 0],
          [5.4, 5.4],
          [6, 5.6],
          [6, 6.4],
          [4.4, 6.5],
        ],
        8,
        Y,
        { facet: true }
      );
      ring(8, 5, (x, z, a) => {
        if (z > -1) K.at([x, 60.2, z, -a + Math.PI / 2], () => LMK.hole(K, 0, 0, 1.5, 3.8, 'round', 0.2, DK));
      });
      B.turned(
        K,
        0,
        0,
        66,
        [
          [3.8, 0],
          [3.8, 3.6],
          [4.3, 3.8],
          [4.3, 4.4],
        ],
        8,
        WH,
        { facet: true }
      );
      dome(K, 0, 0, 70.4, 3.9, 3.4, 12, Y, { m: 4 });
      drum(K, 0, 0, 73.6, 0.9, 1.6, 6, WH);
      K.ink(0x8a7a4a, KIND.metal).cyl([0, 75.2, 0], [0, 78, 0], 0.5, 0.06, 5);
    },
  });

  /* Bank of America Plaza, Atlanta: 312 m, 55 storeys of red granite some 47 m square with notched corners; the
     roof at 228 m, over it an open pyramid of gilded bars and a spire */
  LMK.def('atlanta', {
    city: 'Atlanta|US',
    title: 'Bank of America Plaza',
    h: 312,
    w: 47,
    budget: 5000,
    build: K => {
      const GR = 0x9b6b5a,
        GR2 = 0x86594a,
        TINT = 0x2c2a2e,
        GOLD = 0xd9a53c;
      mass(K, box(0, 0, 46.2, 34), 0, 226, GR);
      mass(K, box(0, 0, 34, 46.2), 0, 226, GR);
      mass(K, box(0, 0, 41.6, 41.6), 0, 221, GR2);
      for (const [b, s] of [
        [box(0, 0, 34, 46.2), 'f'],
        [box(0, 0, 46.2, 34), 'lr'],
      ])
        curtain(K, b, s, 8, 222, 8, 13.4, { tint: TINT, pw: 0.56, gap: 0.14, off: 0.4 });
      // the top steps in, the pyramid of bars stands on it
      mass(K, box(0, 0, 40, 40), 226, 234, GR);
      mass(K, box(0, 0, 33, 33), 234, 241, GR2);
      curtain(K, box(0, 0, 40, 40), 'flr', 227, 233, 9, 6, { tint: TINT, pw: 0.56, off: 0.4 });
      const T = [
        [241, 15.4],
        [247.5, 13.3],
        [254, 11.2],
        [260.5, 9.1],
        [267, 7],
        [273.5, 4.9],
        [280, 2.8],
        [285, 1.4],
      ];
      LMK.frame(
        K,
        T.map(([y, hw]) => [
          [-hw, y, -hw],
          [hw, y, -hw],
          [hw, y, hw],
          [-hw, y, hw],
        ]),
        GOLD,
        { pitch: 3.25, bar: 0.2, mode: LATTICE.grid, chord: 0.6 }
      );
      K.ink(GOLD, KIND.metal);
      K.cyl([0, 285, 0], [0, 312, 0], 1.5, 0.12, 4, true);
    },
  });

  /* St. Louis Cathedral, New Orleans: a front some 31 m wide of two storeys with coupled columns, three slate
     spires — the middle one 40 m, the two at the corners 30 m —, the nave 60 m long behind it */
  LMK.def('new-orleans', {
    city: 'New Orleans|US',
    title: 'St. Louis Cathedral',
    h: 40,
    w: 32,
    build: K => {
      const W = 0xebe6d6,
        SH = 0xcfc9b8,
        SL = 0x4b5159,
        DK = 0x4a463e;
      const f = box(0, 0, 17, 6),
        nv = box(0, -31, 23, 58);
      mass(K, nv, 0, 13, W);
      B.roof(K, nv, 13, P.gable(6.4), SL, { gable: true, ridge: 'z', wall: W, ov: 0.4 });
      wins(K, nv, 'lr', 3, 11, 1, 7, 1.6, 6, { arch: 'round' });
      // the front between the towers: two storeys, a gable, the middle tower on it
      mass(K, f, 0, 17.4, W);
      B.band(K, f, 8.6, 0.9, SH, 0.5);
      B.band(K, f, 16.6, 0.9, SH, 0.5);
      B.face(K, f, 'f', () => {
        LMK.hole(K, 0, 0.2, 2.8, 6.2, 'round', 0.2, DK);
        for (const x of [-5.6, 5.6]) LMK.hole(K, x, 0.2, 1.8, 4.6, 'round', 0.2, DK);
        LMK.hole(K, 0, 10.4, 2, 4.6, 'round', 0.2, DK);
      });
      B.columns(K, [-7.6, -6.6, -3.6, -2.6, 2.6, 3.6, 6.6, 7.6], 3.7, 0, 8.6, 0.36, W, { n: 6 });
      B.columns(K, [-7.6, -6.6, -3.6, -2.6, 2.6, 3.6, 6.6, 7.6], 3.7, 9.5, 16.6, 0.32, W, { n: 6 });
      LMK.pediment(K, -5, 5, 17.5, 2.6, 3.16, SH);
      const c = box(0, 0.2, 6.6, 5.4);
      mass(K, c, 17.4, 23.6, W);
      B.band(K, c, 23.6, 0.6, SH, 0.4);
      B.face(K, c, 'f', () => B.clock(K, 0, 21, 1.3, 0.16));
      B.turned(
        K,
        0,
        0.2,
        24.2,
        [
          [3, 0],
          [3, 3.8],
          [3.4, 4],
          [3.4, 4.5],
        ],
        8,
        W,
        { facet: true }
      );
      ring(8, 2.78, (x, z, a) => {
        if (z > -1) K.at([x, 24.7, 0.2 + z, -a + Math.PI / 2], () => LMK.hole(K, 0, 0, 1, 2.6, 'round', 0.16, DK));
      });
      B.turned(
        K,
        0,
        0.2,
        28.7,
        [
          [3.3, 0],
          [1.5, 3],
          [0.08, 9.6],
        ],
        8,
        SL,
        { facet: true }
      );
      K.ink(0x2e2e2e).slab(-0.12, 0.12, 38, 40, 0.08, 0.32);
      K.slab(-0.7, 0.7, 39, 39.24, 0.08, 0.32);
      // the corner towers: six-sided belfries under slender spires
      for (const s of [-1, 1]) {
        const t = box(s * 12, 0, 7.4, 7.4);
        mass(K, t, 0, 17.4, W);
        B.band(K, t, 8.6, 0.9, SH, 0.4);
        B.band(K, t, 16.6, 0.9, SH, 0.4);
        B.face(K, t, 'f', () => {
          LMK.hole(K, 0, 2, 1.5, 4, 'round', 0.2, DK);
          LMK.hole(K, 0, 10.4, 1.5, 4, 'round', 0.2, DK);
        });
        B.turned(
          K,
          s * 12,
          0,
          17.5,
          [
            [3.5, 0],
            [3.5, 3.4],
            [3.9, 3.6],
            [3.9, 4],
          ],
          6,
          W,
          { facet: true }
        );
        ring(6, 3.03, (x, z, a) => {
          if (z > -1) K.at([s * 12 + x, 18, z, -a + Math.PI / 2], () => LMK.hole(K, 0, 0, 1.2, 2.4, 'round', 0.16, DK));
        });
        B.turned(
          K,
          s * 12,
          0,
          21.5,
          [
            [3.8, 0],
            [1.1, 2.6],
            [0.06, 8.5],
          ],
          6,
          SL,
          { facet: true }
        );
      }
    },
  });

  /* the Colorado State Capitol, Denver: 117 by 95 m, a Greek cross of grey granite; 83 m to the top of the gilded
     dome on its tall drum; a portico of six columns on the west front */
  LMK.def('denver', {
    city: 'Denver|US',
    title: 'the Colorado State Capitol',
    h: 83,
    w: 118,
    budget: 6000,
    build: K => {
      const G = 0xbdbab2,
        SH = 0xa5a29a,
        RF = 0x7d837f,
        GOLD = 0xdcab3a,
        DK = 0x45474a;
      const b = box(0, 0, 116, 40),
        c = box(0, 0, 46, 94);
      mass(K, b, 0, 24, G);
      mass(K, c, 0, 24, G);
      for (const q of [b, c]) {
        B.band(K, q, 6.4, 0.7, SH, 0.3);
        B.band(K, q, 22, 2, SH, 0.5);
        B.roof(K, q, 24, P.gable(3.6), RF, { ov: -1 });
      }
      for (const [y, h] of [
        [1.6, 3.4],
        [8.4, 5.6],
        [15.6, 4.4],
      ]) {
        wins(K, b, 'flr', y, y + 6, 1, 23, 1.7, h, { side: 7, in: 3 });
        wins(K, c, 'lr', y, y + 6, 1, 5, 1.7, h, { in: 3 });
      }
      // the ends stand out a little under gables, the middle of the front is the portico on its stair
      for (const s of [-1, 1]) {
        const e = box(s * 50, 0, 17, 46);
        mass(K, e, 0, 24, G);
        B.band(K, e, 22, 2, SH, 0.5);
        B.roof(K, e, 24, P.gable(4.6), RF, { gable: true, ridge: 'z', wall: G, ov: 0.3 });
        wins(K, e, 'f', 8.4, 14, 1, 3, 1.7, 5.6, {});
        wins(K, e, 'f', 15.6, 21, 1, 3, 1.7, 4.4, {});
      }
      portico(K, 0, 47, 30, 8, 6.4, 20.6, 6, 0.95, G, { base: SH, ph: 5.4, roof: RF });
      K.ribs(SH, 0.9, RIB.y, 0.5).prism(
        [
          [0, 56],
          [0, 68],
          [6.4, 56],
        ],
        -13,
        13
      );
      B.face(K, c, 'f', () => {
        for (const x of [-9, 0, 9]) LMK.hole(K, x, 6.6, 2.6, 7, 'round', 0.2, DK);
      });
      // the dome: a square foot, the drum with its columns, the upper drum, the gilded shell and lantern
      mass(K, box(0, 0, 30, 30), 24, 31, G);
      B.band(K, box(0, 0, 30, 30), 31, 1, SH, 0.5);
      drum(K, 0, 0, 32, 10.6, 14.6, 16, G);
      ring(16, 12.3, (x, z) => K.ink(G).cyl([x, 32, z], [x, 45.4, z], 0.75, 0.65, 6, false));
      ring(
        16,
        10.6,
        (x, z, a) => {
          if (z > -4) K.at([x, 34, z, -a + Math.PI / 2], () => B.win(K, 0, 0, 1.9, 8.6, { arch: 'round', off: 0.2 }));
        },
        TAU / 32
      );
      B.turned(
        K,
        0,
        0,
        45.4,
        [
          [10.6, 0],
          [13.4, 0.2],
          [13.4, 2],
          [10.2, 2.2],
        ],
        16,
        SH
      );
      drum(K, 0, 0, 47.6, 9.9, 8.2, 16, G);
      ring(
        16,
        9.9,
        (x, z, a) => {
          if (z > -4) K.at([x, 49, z, -a + Math.PI / 2], () => B.win(K, 0, 0, 1.6, 4.6, { arch: 'round', off: 0.2 }));
        },
        TAU / 32
      );
      B.turned(
        K,
        0,
        0,
        55.8,
        [
          [9.9, 0],
          [10.7, 0.2],
          [10.7, 1],
          [9.7, 1.2],
        ],
        16,
        SH
      );
      K.ink(GOLD, KIND.metal);
      B.turned(K, 0, 0, 57, P.dome(9.7, 13.4, 6), 20, null);
      B.turned(
        K,
        0,
        0,
        70,
        [
          [3.2, 0],
          [2.5, 0.5],
          [2.5, 6.4],
          [3, 6.6],
          [3, 7.2],
        ],
        10,
        null
      );
      B.turned(K, 0, 0, 77.2, P.dome(2.8, 3, 3), 10, null);
      K.cyl([0, 80, 0], [0, 81.6, 0], 0.3, 0.3, 5, false);
      LMK.ball(K, 0, 82.2, 0, 0.8, 0xe8e2c8, 8, 5);
    },
  });

  /* the Salt Lake Temple, Salt Lake City: 36 m wide and 57 long, of pale granite; three towers at each end — the
     east ones 64 and 61 m, the west ones 2 m lower —, the angel on the east middle spire 68 m up */
  LMK.def('salt-lake-city', {
    city: 'Salt Lake City|US',
    title: 'the Salt Lake Temple',
    h: 68,
    w: 36.6,
    budget: 6000,
    build: K => {
      const G = 0xdad7cf,
        SH = 0xc2bfb6,
        SP = 0xe6e3dc;
      const b = box(0, 0, 30, 50);
      mass(K, b, 0, 30.5, G);
      B.band(K, b, 4, 0.6, SH, 0.3);
      B.band(K, b, 29.3, 1.2, SH, 0.5);
      B.merlons(K, b, 30.5, G, { w: 1.2, h: 1.4 });
      // the sides: two tiers of tall windows, a round one over each; buttresses between them
      for (const s of 'lr')
        B.face(K, b, s, W => {
          B.row(-W / 2 + 6, W / 2 - 6, 7, x => {
            for (const y of [5.4, 17.6]) {
              B.win(K, x, y, 2, 7.2, { arch: 'round', off: 0.2 });
              K.glass(GLASS.room, y + 8.6).circ(x, y + 9.6, 0.95, 0.2, 8);
            }
          });
          for (let i = 0; i <= 7; i++) {
            const x = -W / 2 + 6 + ((W - 12) * i) / 7;
            K.ink(G).slab(x - 0.6, x + 0.6, 0, 32.4, 0, 1.3, { skip: '-y' });
            K.ink(SP).slab(x - 0.6, x + 0.6, 32.4, 35, 0, 1.3, { t: [0.55, 0.6] });
          }
        });
      // the towers: east (toward the camera) and west
      for (const [z, dy] of [
        [24, 0],
        [-24, -1.8],
      ])
        for (const [x, w, top, sp] of [
          [0, 10.4, 45.4, 64 - 3.9],
          [-13.6, 9, 43.4, 61],
          [13.6, 9, 43.4, 61],
        ]) {
          const t = box(x, z, w, w),
            ht = top + dy,
            hs = sp + dy;
          mass(K, t, 0, ht, G);
          for (const y of [16, 30.5, ht - 1]) B.band(K, t, y, 1, SH, 0.4);
          if (z > 0)
            for (const s of x ? (x < 0 ? 'fl' : 'fr') : 'f')
              B.face(K, t, s, () => {
                for (const y of [5.4, 18, 32.2])
                  B.win(K, 0, y, w * 0.24, y > 30 ? ht - 36 : 8.6, { arch: 'round', off: 0.2 });
                if (!x) LMK.hole(K, 0, 0.2, 3, 4.6, 'round', 0.22, 0x6a5a44);
              });
          for (const cx of [-1, 1])
            for (const cz of [-1, 1]) {
              const px = x + cx * (w / 2 - 0.5),
                pz = z + cz * (w / 2 - 0.5);
              K.ink(G).slab(px - 1, px + 1, 0, ht + 2.4, pz - 1, pz + 1, { skip: '-y' });
              LMK.pyramid(K, px, pz, ht + 2.4, 2, 5.4, SP);
            }
          mass(K, box(x, z, w - 3, w - 3), ht, ht + 4, G);
          LMK.pyramid(K, x, z, ht + 4, w - 2.4, hs - ht - 4, SP);
        }
      K.ink(0xd9ac3c, KIND.metal).cyl([0, 60, 24], [0, 60.6, 24], 0.5, 0.5, 6);
      LMK.figure(K, 0, 60.6, 24, 3.6, 0xd9ac3c, { arms: [[0.2, 0.3, 1]] });
      K.ink(0xd9ac3c, KIND.metal).cyl([0.36, 63.9, 24.4], [0.5, 64.3, 26.4], 0.07, 0.2, 5);
      // (the angel's 3.8 m stand on a ball and a rod: the last metres)
      K.cyl([0, 64.2, 24], [0, 68, 24], 0.1, 0.02, 4);
    },
  });

  /* the Renaissance Center, Detroit: a round hotel tower of 73 storeys, 221.5 m and some 37 m across, among four
     eight-sided office towers of 39 storeys, 159 m, on a podium; dark glass */
  LMK.def('detroit', {
    city: 'Detroit|US',
    title: 'the Renaissance Center',
    h: 221.5,
    w: 190,
    budget: 6000,
    build: K => {
      const DK = 0x2b323a,
        CON = 0xa9a79f,
        TINT = 0x1d2a36,
        LT = 0x6a737c;
      mass(K, box(0, 0, 190, 170), 0, 14, CON);
      wins(K, box(0, 0, 190, 170), 'flr', 3, 13, 2, 26, 4.6, 3.2, { tint: TINT, side: 22 });
      drum(K, 0, 0, 14, 18.5, 194, 24, DK);
      glazed(K, 0, 0, 18, 206, 18.5, 18.5, 20, 9.4, {
        tint: TINT,
        off: 0.35,
        a0: -0.5,
        a1: Math.PI + 0.5,
        gap: 0.14,
        pw: 0.8,
      });
      drum(K, 0, 0, 208, 19.2, 3, 24, LT);
      drum(K, 0, 0, 211, 15, 8, 24, DK);
      glazed(K, 0, 0, 211.6, 218.4, 15, 15, 16, 7, { tint: TINT, off: 0.35, a0: -0.5, a1: Math.PI + 0.5 });
      drum(K, 0, 0, 219, 15.6, 2.5, 24, LT);
      for (const x of [-64, 64])
        for (const z of [-58, 58]) {
          B.turned(
            K,
            x,
            z,
            14,
            [
              [21.5, 0],
              [21.5, 139],
            ],
            8,
            DK,
            { facet: true, caps: 'none' }
          );
          sideGlaze(K, x, z, 21.5, 8, 20, 146, 3, 9.6, { tint: TINT, off: 0.35, gap: 0.14, pw: 0.8 });
          B.turned(
            K,
            x,
            z,
            14,
            [
              [22, 0],
              [22, 4],
            ],
            8,
            LT,
            { facet: true, caps: 'none' }
          );
          B.turned(
            K,
            x,
            z,
            147.5,
            [
              [22, 0],
              [22, 5.5],
              [0.02, 5.6],
            ],
            8,
            LT,
            { facet: true, caps: 'none' }
          );
          mass(K, box(x, z, 20, 20), 153, 159, DK);
        }
    },
  });

  /* One PPG Place, Pittsburgh: a tower of dark mirror glass 194 m high, some 46 m square, its head a crown of glass
     spires — the four at the corners the tallest —, with the lower blocks of the same glass and spires beside it */
  LMK.def('pittsburgh', {
    city: 'Pittsburgh|US',
    title: 'PPG Place',
    h: 194,
    w: 150,
    budget: 6000,
    build: K => {
      const DK = 0x46515b,
        GLS = 0x66747f,
        TINT = 0x26323c;
      /* a block of the glass with spires along its top: at the corners (cw wide, to ch) and n between them (to sh) */
      const block = (b, h, n, m, cw, ch, sh, fh) => {
        const [x0, x1, z0, z1] = b;
        mass(K, b, 0, h, DK);
        curtain(K, b, 'flr', 3, h - 2, Math.round((x1 - x0) / 4.4), fh, {
          tint: TINT,
          off: 0.3,
          pw: 0.7,
          gap: 0.14,
          side: Math.round((z1 - z0) / 4.4),
        });
        for (const x of [x0, x1])
          for (const z of [z0, z1]) {
            const t = box(x, z, cw, cw);
            mass(K, t, 0, h + 3, DK);
            K.ink(GLS, KIND.metal);
            B.turned(K, x, z, h + 3, P.cone(cw / Math.SQRT2, ch - h - 3), 4, null, { facet: true });
          }
        const sp = (x, z) => {
          mass(K, box(x, z, 2.6, 2.6), 0, h + 1.5, DK);
          K.ink(GLS, KIND.metal);
          B.turned(K, x, z, h + 1.5, P.cone(2.2, sh - h - 1.5), 4, null, { facet: true });
        };
        B.row(x0 + cw / 2, x1 - cw / 2, n, x => {
          sp(x, z1 + 0.5);
          sp(x, z0 - 0.5);
        });
        B.row(z0 + cw / 2, z1 - cw / 2, m, z => {
          sp(x0 - 0.5, z);
          sp(x1 + 0.5, z);
        });
      };
      block(box(0, 0, 38, 38), 166, 4, 4, 8, 194, 177, 12);
      mass(K, box(0, 0, 26, 26), 166, 174, DK);
      LMK.pyramid(K, 0, 0, 174, 26, 5, 0x49525a);
      block(box(-52, 8, 38, 26), 58, 5, 3, 4, 70, 64, 8.2);
      block(box(50, 14, 42, 24), 26, 6, 3, 3.4, 35, 31, 7.4);
    },
  });

  /* the Pyramid, Memphis: 98 m high on a square of 180 m, clad in stainless steel; a glazed lookout under its tip */
  LMK.def('memphis', {
    city: 'Memphis|US',
    title: 'the Memphis Pyramid',
    h: 98,
    w: 180,
    build: K => {
      const R = 90 * Math.SQRT2,
        st = () => K.ink(0xaeb4b9, KIND.metal);
      st();
      B.turned(
        K,
        0,
        0,
        0,
        [
          [R, 0],
          [R * 0.09, 89.2],
        ],
        4,
        null,
        { facet: true }
      );
      K.glass(GLASS.bright, 89.2, 0x243038);
      B.turned(
        K,
        0,
        0,
        89.2,
        [
          [R * 0.09, 0],
          [R * 0.045, 4.4],
        ],
        4,
        null,
        { facet: true, caps: 'none' }
      );
      st();
      B.turned(
        K,
        0,
        0,
        93.6,
        [
          [R * 0.05, 0],
          [0, 4.4],
        ],
        4,
        null,
        { facet: true }
      );
      // the balconies of the lookout, the seams of the cladding, the way in
      K.ink(0x6a7076).slab(-9.6, 9.6, 88.4, 89.2, -9.6, 9.6);
      for (const q of [0.25, 0.5, 0.75]) {
        const y = 89.2 * q,
          hw = 90 - (90 - 8.1) * q + 0.2;
        K.ink(0x8b9197);
        for (const s of [-1, 1]) {
          K.slab(-hw, hw, y - 0.4, y + 0.4, s * hw - 0.3, s * hw + 0.3);
          K.slab(s * hw - 0.3, s * hw + 0.3, y - 0.4, y + 0.4, -hw, hw);
        }
      }
      mass(K, box(0, 92, 46, 16), 0, 9, 0x7a6248);
      wins(K, box(0, 92, 46, 16), 'f', 1.5, 8, 1, 7, 3.6, 5, { tint: 0x243038 });
      K.ink(0x5c4a38).prism(
        [
          [9, 84],
          [9, 100.6],
          [13, 92],
        ],
        -23.4,
        23.4
      );
    },
  });

  /* St. Johns Bridge, Portland: a suspension bridge of green steel, the main span 368 m, the side spans 131 m, the
     deck 62 m up; two Gothic towers 124 m high — pointed arches between their legs, a spire on each. Turned a
     little toward the camera, to show the arches. */
  LMK.def('portland', {
    city: 'Portland|US',
    title: 'St. Johns Bridge',
    h: 124,
    w: 606,
    build: K => {
      const GN = 0x6f9f8d,
        CON = 0xbcb8ab,
        DY = 62;
      K.at([0, 0, 0, 0.35], () => {
        for (const s of [-1, 1]) {
          const x = s * 184;
          K.ink(CON).slab(x - 8, x + 8, 0, 20, -14, 14, { skip: '-y', t: [2, 2.5] });
          for (const z of [-8, 8]) {
            K.ink(GN).slab(x - 3, x + 3, 20, 111, z - 2.4, z + 2.4, { t: [1.5, 0.9] });
            LMK.pyramid(K, x, z, 111, 3.6, 13, GN);
          }
          // the pointed arches between the legs: one under the deck, two over it
          K.at([x, 0, 0, Math.PI / 2], () => {
            for (const [ys, ya, yt] of [
              [30, 49, 55],
              [66, 82, 87],
              [89, 101, 107],
            ])
              LMK.archway(K, -7, 7, -1.5, 1.5, ys, ya, yt, GN, { pointed: true, n: 8 });
          });
          for (const z of [-8, 8]) LMK.cable(K, [x, 110, z], [s * 315, DY + 1, z], 9, GN, { n: 8, r: 0.5, deck: DY });
          for (const [xp, w] of [
            [s * 250, 4],
            [s * 313, 8],
          ])
            K.ink(CON).slab(xp - w / 2, xp + w / 2, 0, DY - 5, -8, 8, { skip: '-y', t: [0.6, 1.4] });
        }
        for (const z of [-8, 8]) LMK.cable(K, [-184, 110, z], [184, 110, z], 44, GN, { n: 20, r: 0.5, deck: DY });
        // the deck on its stiffening truss
        for (const z of [-7.4, 7.4])
          LMK.web(K, [-317, DY - 5, z], [317, DY - 5, z], [317, DY - 0.8, z], [-317, DY - 0.8, z], [0, 0, 1], GN, {
            pitch: 4.2,
            bar: 0.16,
            mode: LATTICE.panel,
          });
        K.ink(GN).slab(-317, 317, DY - 0.8, DY, -7.6, 7.6);
        K.slab(-317, 317, DY - 5.4, DY - 5, -7.6, 7.6);
        K.ink(0x55585c).slab(-317, 317, DY, DY + 0.3, -6.4, 6.4);
      });
    },
  });

  /* the John A. Roebling Suspension Bridge, Cincinnati: the main span 322 m, the side spans 86 m, the deck some
     30 m up; two towers of buff stone 73 m high, 25 by 16 m at the foot, an arch for the road through each and
     two turrets on top; the truss and the cables blue. Turned toward the camera, to show the towers' arches. */
  LMK.def('cincinnati', {
    city: 'Cincinnati|US',
    title: 'the Roebling Suspension Bridge',
    h: 73,
    w: 472,
    build: K => {
      const ST = [0xc4ae88, 2.4, RIB.y, 0.2],
        SH = 0xab9670,
        BL = 0x44719f,
        DY = 30;
      K.at([0, 0, 0, 0.45], () => {
        for (const s of [-1, 1]) {
          const x = s * 161;
          K.at([x, 0, 0, Math.PI / 2], () => {
            for (const q of [-1, 1]) {
              K.ribs(...ST).slab(Math.min(q * 5, q * 12.5), Math.max(q * 5, q * 12.5), 0, 46, -7, 7, { skip: '-y' });
              K.slab(q * 12.5 - 1.5, q * 12.5 + 1.5, 0, 30, -8, 8, { skip: '-y', t: [1, 1] });
            }
            LMK.archway(K, -5, 5, -7, 7, 46, 51, 57, ST, { n: 8 });
            for (const q of [-1, 1])
              K.ribs(...ST).slab(Math.min(q * 5, q * 12.5), Math.max(q * 5, q * 12.5), 46, 57, -7, 7);
            K.ink(SH).slab(-13.4, 13.4, 57, 59, -7.9, 7.9);
            for (const q of [-1, 1]) {
              mass(K, box(q * 8, 0, 6.4, 6.4), 59, 65, ST);
              B.band(K, box(q * 8, 0, 6.4, 6.4), 65, 0.6, SH, 0.5);
              LMK.dome(K, q * 8, 0, 65.6, 3, 3.4, 8, 0x7f8a8c, { m: 3 });
              K.ink(0xc9a544, KIND.metal).cyl([q * 8, 68.8, 0], [q * 8, 73, 0], 0.3, 0.05, 4);
              LMK.ball(K, q * 8, 70.6, 0, 0.6, null, 6, 4);
            }
          });
          for (const z of [-8, 8]) {
            LMK.cable(K, [x, 59, z], [s * 250, DY + 1, z], 4, BL, { n: 6, r: 0.4, deck: DY + 4 });
            for (let i = 1; i <= 4; i++) {
              K.cyl([x, 58, z], [x - s * i * 22, DY + 4, z], 0.16, 0.16, 3, false);
              if (i < 4) K.cyl([x, 58, z], [x + s * i * 20, DY + 4, z], 0.16, 0.16, 3, false);
            }
          }
          K.ribs(...ST).slab(s * 250 - 7, s * 250 + 7, 0, DY + 2, -11, 11, { skip: '-y' });
        }
        for (const z of [-8, 8]) {
          LMK.cable(K, [-161, 59, z], [161, 59, z], 26, BL, { n: 18, r: 0.4, deck: DY + 4 });
          LMK.web(K, [-250, DY, z], [250, DY, z], [250, DY + 4, z], [-250, DY + 4, z], [0, 0, 1], BL, {
            pitch: 4,
            bar: 0.16,
            mode: LATTICE.panel,
          });
          K.ink(BL).slab(-250, 250, DY + 4, DY + 4.4, z - 0.3, z + 0.3);
        }
        K.ink(0x35557a).slab(-250, 250, DY - 1.6, DY, -8.6, 8.6);
      });
    },
  });

  /* the CN Tower, Toronto: 553.3 m; a six-sided concrete core with three wings that reach 33 m out at the foot and
     draw in to the main pod at 335–358 m (a white ring of radomes under glazed floors, 36 m across); the SkyPod at
     447 m, the concrete ends at 457 m, a steel mast above it */
  LMK.def('toronto', {
    city: 'Toronto|CA',
    title: 'the CN Tower',
    h: 553.3,
    w: 61,
    build: K => {
      const C = 0xc5c1b6,
        WH = 0xefede7,
        GL = 0x39434c;
      drum(K, 0, 0, 0, 5.6, 336, 6, C, { r1: 4.8 });
      drum(K, 0, 0, 356, 4.8, 90, 6, C, { r1: 3.6 });
      for (let k = 0; k < 3; k++)
        K.at([0, 0, 0, Math.PI / 6 + (k * TAU) / 3], () => {
          fin(
            K,
            [
              [0, 33, 7],
              [40, 25.6, 6.2],
              [90, 19.6, 5.4],
              [160, 14.4, 4.6],
              [240, 11, 4],
              [336, 8.6, 3.6],
            ],
            C
          );
          fin(
            K,
            [
              [356, 6.6, 3],
              [444, 4.4, 2.4],
            ],
            C
          );
        });
      // the main pod: the ring of radomes, the glazed floors, the roof
      B.turned(
        K,
        0,
        0,
        330,
        [
          [7, 0],
          [13, 2],
          [17.4, 5.6],
          [18.2, 9],
          [17.2, 12],
        ],
        24,
        WH
      );
      drum(K, 0, 0, 342, 16.4, 7, 24, GL);
      glazed(K, 0, 0, 342.4, 348.6, 16.4, 16.4, 36, 3.1, { off: 0.3, gap: 0.12, pw: 0.84 });
      B.turned(
        K,
        0,
        0,
        349,
        [
          [16.4, 0],
          [17, 0.3],
          [17, 1.5],
          [14.6, 1.7],
          [14.6, 5],
          [11, 7.2],
          [6, 9],
        ],
        24,
        C
      );
      // the SkyPod, the mast
      B.turned(
        K,
        0,
        0,
        441,
        [
          [3.8, 0],
          [6.3, 2.6],
          [6.3, 4.6],
        ],
        12,
        C
      );
      drum(K, 0, 0, 445.6, 6.1, 2.6, 12, GL);
      B.turned(
        K,
        0,
        0,
        448.2,
        [
          [6.3, 0],
          [6.3, 1.8],
          [3.2, 8.8],
        ],
        12,
        C
      );
      drum(K, 0, 0, 457, 2.6, 46, 8, WH, { r1: 1.7 });
      K.ink(WH).cyl([0, 503, 0], [0, 553.3, 0], 1.4, 0.3, 6);
    },
  });

  /* the Biosphere, Montreal: a geodesic ball of steel tubes 76 m across and 62 m high, open, with the museum's
     platforms standing inside it */
  LMK.def('montreal', {
    city: 'Montréal|CA',
    title: 'the Biosphere',
    h: 62,
    w: 76,
    build: K => {
      const WH = 0xdedcd4,
        GY = 0xa9aaa6;
      for (const [w, d, y0, y1, x] of [
        [40, 26, 0, 9, 0],
        [26, 20, 9, 18, -4],
        [34, 14, 18, 22, 3],
        [16, 14, 22, 31, -6],
        [22, 12, 31, 35, 2],
      ]) {
        const b = box(x, -2, w, d);
        mass(K, b, y0, y1, y1 - y0 < 5 ? GY : WH);
        if (y1 - y0 > 5) wins(K, b, 'flr', y0 + 2, y1, 1, Math.round(w / 4), 2.6, y1 - y0 - 4, { side: 3 });
      }
      K.ink(GY).cyl([0, 35, -2], [0, 44, -2], 1.6, 1.6, 8);
      meshBall(K, 0, 24, 0, 38, 0xc9ccce, { pitch: 3.8, bar: 0.1, n: 24, m: 12 });
    },
  });

  /* the Château Frontenac, Québec: a hotel of orange brick under steep copper roofs — a central tower 80 m high
     and some 27 m square, wings of six storeys about it, round towers with pointed caps at their corners; the
     river front some 120 m long */
  LMK.def('quebec', {
    city: 'Québec|CA',
    title: 'the Château Frontenac',
    h: 80,
    w: 122,
    budget: 6000,
    build: K => {
      const BR = 0xab6540,
        ST = 0xbcb4a2,
        CU = 0x6fa38e,
        CD = 0x5d8f7b;
      /* a wing: walls with a stone foot, rows of windows on the sides named, a steep roof with dormers */
      const wing = (b, h, rh, sides, rows, cols, o = {}) => {
        mass(K, b, 0, h, BR);
        B.band(K, b, 0, 4.6, ST, 0.2);
        B.band(K, b, h - 0.8, 0.8, ST, 0.4);
        B.roof(
          K,
          b,
          h,
          [
            [0, 0],
            [0.55, rh * 0.62],
            [1, rh],
          ],
          CU,
          { ov: 0.5, ...o }
        );
        wins(K, b, sides, 5.6, h - 0.6, rows, cols, 1.5, 2.3, { side: o.side ?? 3 });
      };
      /* a round tower under a cone */
      const round = (x, z, r, h, ch, n = 12) => {
        drum(K, x, z, 0, r, h, n, BR);
        B.turned(
          K,
          x,
          z,
          h,
          [
            [r, 0],
            [r + 0.7, 0.3],
            [r + 0.7, 1.2],
          ],
          n,
          ST
        );
        cone(K, x, z, h + 1.2, r + 0.9, ch, n, CD, { facet: false });
        K.ink(0x4a5a54).cyl([x, h + ch, z], [x, h + ch + 2.4, z], 0.18, 0.04, 4);
      };
      wing(box(0, 24, 104, 15), 24, 11, 'f', 5, 24);
      wing(box(-45, -12, 15, 58), 26, 11, 'l', 5, 14, { ridge: 'z', side: 14 });
      wing(box(45, -12, 15, 58), 26, 11, 'r', 5, 14, { ridge: 'z', side: 14 });
      wing(box(0, -42, 78, 14), 22, 10, '', 1, 1);
      // dormers along the river front's roof, a pavilion in its middle
      B.row(-50, 50, 12, x => {
        if (Math.abs(x) > 13) {
          mass(K, box(x, 29.6, 2.6, 4), 24, 27.6, BR);
          B.roof(K, box(x, 29.6, 2.6, 4), 27.6, P.gable(2.6), CD, { gable: true, ridge: 'z', wall: BR, ov: 0.3 });
        }
      });
      const pv = box(0, 28, 22, 18);
      mass(K, pv, 0, 31, BR);
      B.band(K, pv, 0, 4.6, ST, 0.2);
      B.band(K, pv, 30, 1, ST, 0.5);
      wins(K, pv, 'flr', 5.6, 30, 6, 6, 1.5, 2.4, { side: 4 });
      B.roof(
        K,
        pv,
        31,
        [
          [0, 0],
          [0.5, 9],
          [1, 14],
        ],
        CU,
        { ov: 0.6 }
      );
      round(-52, 24, 8, 29, 17);
      round(52, 24, 8, 29, 17);
      round(-45, -42, 7, 31, 16, 8);
      round(45, -42, 7, 31, 16, 8);
      round(-11, 37, 3.2, 33, 8, 8);
      round(11, 37, 3.2, 33, 8, 8);
      // the great tower: its head stands out on corbels, turrets at its corners, a tall hipped roof with dormers
      const t = box(0, -12, 27, 25),
        th = box(0, -12, 29, 27);
      mass(K, t, 0, 52, BR);
      wins(K, t, 'flr', 27, 51, 6, 7, 1.6, 2.5, { side: 6 });
      B.band(K, t, 51, 1.2, ST, 1);
      mass(K, th, 52.2, 58.6, BR);
      wins(K, th, 'flr', 53, 58, 1, 8, 1.6, 3.2, { side: 7 });
      B.band(K, th, 58.6, 0.8, ST, 0.4);
      B.roof(
        K,
        th,
        59.4,
        [
          [0, 0],
          [0.42, 10.6],
          [0.8, 17.4],
          [1, 18.6],
        ],
        CU,
        { ov: 0.6 }
      );
      for (const x of [-14.5, 14.5])
        for (const z of [-25.5, 1.5]) {
          drum(K, x, z, 44, 2.7, 16, 8, BR);
          B.turned(
            K,
            x,
            z,
            43.9,
            [
              [0.3, -3.4],
              [2.7, 0],
            ],
            8,
            ST,
            { caps: 'none' }
          );
          cone(K, x, z, 60, 3.3, 9, 8, CD, { facet: false });
        }
      for (const x of [-7, 0, 7]) {
        mass(K, box(x, 1.2, 3, 4), 59.4, 64, BR);
        B.roof(K, box(x, 1.2, 3, 4), 64, P.gable(3), CD, { gable: true, ridge: 'z', wall: BR, ov: 0.3 });
      }
      K.ink(0x4a5a54).cyl([0, 78, -12], [0, 80, -12], 0.3, 0.05, 4);
    },
  });

  /* Parliament's Centre Block and the Peace Tower, Ottawa: 144 m long, of buff sandstone under copper roofs; the
     tower 92.2 m, its clocks 4.8 m across some 68 m up; the round library with its pointed roof behind */
  LMK.def('ottawa', {
    city: 'Ottawa|CA',
    title: 'Parliament and the Peace Tower',
    h: 92.2,
    w: 145,
    budget: 7000,
    build: K => {
      const ST = 0xc4b693,
        SH = 0xa99b78,
        CU = 0x6ea590,
        CD = 0x5b917c,
        DK = 0x45423a;
      const b = box(0, 0, 128, 40);
      mass(K, b, 0, 21, ST);
      B.band(K, b, 6.6, 0.6, SH, 0.3);
      B.band(K, b, 20.2, 0.8, SH, 0.4);
      B.roof(
        K,
        b,
        21,
        [
          [0, 0],
          [0.34, 7.4],
          [1, 9.4],
        ],
        CU,
        { ov: 0.3 }
      );
      wins(K, b, 'f', 1.6, 6, 1, 30, 1.5, 3, { in: 2 });
      wins(K, b, 'f', 8, 13, 1, 30, 1.5, 4.2, { arch: 'pointed', in: 2 });
      wins(K, b, 'f', 14.4, 19, 1, 30, 1.5, 3.4, { in: 2 });
      // the end pavilions under their tall roofs, a small tower either side of the middle
      for (const s of [-1, 1]) {
        const e = box(s * 62, 3, 18, 50),
          m = box(s * 24, 19, 8, 8);
        mass(K, e, 0, 25, ST);
        B.band(K, e, 24, 1, SH, 0.4);
        B.roof(
          K,
          e,
          25,
          [
            [0, 0],
            [0.45, 10],
            [1, 13],
          ],
          CU,
          { ov: 0.3, ridge: 'z' }
        );
        wins(K, e, s < 0 ? 'fl' : 'fr', 2, 23, 4, 4, 1.5, 3.4, { arch: 'pointed', side: 12 });
        for (const cx of [-8, 8]) {
          drum(K, s * 62 + cx, 28, 0, 1.8, 27, 6, ST);
          cone(K, s * 62 + cx, 28, 27, 2.1, 6, 6, CD);
        }
        mass(K, m, 0, 30, ST);
        B.band(K, m, 29, 1, SH, 0.4);
        wins(K, m, 'f', 8, 28, 3, 1, 1.6, 4.4, { arch: 'pointed' });
        LMK.pyramid(K, s * 24, 19, 30, 8.6, 11, CU);
      }
      // the Peace Tower: the arch of the way in, the belfry's long openings, the clocks, the copper roof
      const t = box(0, 25, 11.6, 11.6),
        u = box(0, 25, 12.6, 12.6);
      mass(K, t, 0, 61, ST);
      for (const y of [14, 30, 44]) B.band(K, t, y, 0.8, SH, 0.4);
      B.face(K, t, 'f', () => LMK.hole(K, 0, 0.3, 5, 9.6, 'pointed', 0.2, DK));
      for (const s of 'flr')
        B.face(K, t, s, () => {
          for (const x of [-2.6, 2.6]) {
            LMK.hole(K, x, 45.6, 2.2, 13.6, 'pointed', 0.2, DK);
            B.win(K, x, 16, 1.4, 5, { arch: 'pointed', off: 0.2 });
            B.win(K, x, 32, 1.4, 6, { arch: 'pointed', off: 0.2 });
          }
        });
      mass(K, u, 61, 73, ST);
      B.band(K, u, 61, 1, SH, 0.5);
      B.band(K, u, 72.2, 0.8, SH, 0.5);
      for (const s of 'flr') B.face(K, u, s, () => B.clock(K, 0, 67, 2.4, 0.2));
      for (const x of [-6.3, 6.3])
        for (const z of [18.7, 31.3]) {
          drum(K, x, z, 56, 1.5, 19, 6, ST);
          cone(K, x, z, 75, 1.8, 6.4, 6, CD);
        }
      B.turned(
        K,
        0,
        25,
        73,
        [
          [8.2, 0],
          [5.2, 6.6],
          [1.5, 14.6],
          [0.5, 15.6],
        ],
        4,
        CU,
        { facet: true }
      );
      K.ink(0x7a6a44, KIND.metal).cyl([0, 88.4, 25], [0, 92.2, 25], 0.22, 0.06, 4);
      // the library
      drum(K, 0, -48, 0, 16.4, 16, 16, ST);
      B.turned(
        K,
        0,
        -48,
        16,
        [
          [17, 0],
          [11, 5.6],
        ],
        16,
        CU,
        { caps: 'none' }
      );
      drum(K, 0, -48, 21, 10.8, 9.4, 16, ST);
      B.turned(
        K,
        0,
        -48,
        30.4,
        [
          [11.6, 0],
          [3.2, 13.6],
          [1.9, 14.2],
        ],
        16,
        CU,
        { caps: 'none' }
      );
      drum(K, 0, -48, 44.4, 1.9, 3.4, 8, ST);
      cone(K, 0, -48, 47.8, 2.4, 5.2, 8, CD);
    },
  });

  /* Lions Gate Bridge, Vancouver: a suspension bridge of green steel, the main span 473 m, the side spans 187 m,
     the towers 111 m, the deck 61 m over the water; turned a little toward the camera */
  LMK.def('vancouver', {
    city: 'Vancouver|CA',
    title: 'Lions Gate Bridge',
    h: 111,
    w: 821,
    build: K => {
      const GN = 0x5f9170,
        CON = 0xbdb9ac,
        DY = 64;
      K.at([0, 0, 0, 0.3], () => {
        for (const s of [-1, 1]) {
          const x = s * 236.5;
          K.ink(CON).slab(x - 6, x + 6, 0, 12, -11, 11, { skip: '-y', t: [1, 2] });
          for (const z of [-6.6, 6.6]) K.ink(GN).slab(x - 2.3, x + 2.3, 12, 111, z - 1.7, z + 1.7, { t: [0.9, 0.5] });
          // the crosses between the legs, drawn as ironwork on both of their faces; the struts
          for (const [y0, y1] of [
            [14, 54],
            [70, 104],
          ])
            for (const q of [-1, 1])
              LMK.web(
                K,
                [x + q * 0.4, y0, -5.4],
                [x + q * 0.4, y0, 5.4],
                [x + q * 0.4, y1, 5.4],
                [x + q * 0.4, y1, -5.4],
                [q, 0, 0],
                GN,
                { pitch: 10.8, bar: 0.1, mode: LATTICE.x }
              );
          for (const y of [14, 54, 70, 87, 104]) K.ink(GN).slab(x - 1.2, x + 1.2, y - 1.2, y + 1.2, -6.6, 6.6);
          K.slab(x - 1.6, x + 1.6, 107, 110.4, -6.8, 6.8);
          for (const z of [-6.6, 6.6])
            LMK.cable(K, [x, 110.6, z], [s * 423, DY + 1, z], 12, GN, { n: 9, r: 0.45, deck: DY });
          for (const [xp, w] of [
            [s * 300, 3],
            [s * 362, 3],
            [s * 424, 7],
          ])
            K.ink(CON).slab(xp - w / 2, xp + w / 2, 0, DY - 2.6, -7, 7, { skip: '-y', t: [0.4, 1.2] });
        }
        for (const z of [-6.6, 6.6]) {
          LMK.cable(K, [-236.5, 110.6, z], [236.5, 110.6, z], 44, GN, { n: 22, r: 0.45, deck: DY });
          LMK.web(
            K,
            [-427, DY - 2.6, z + 0.6],
            [427, DY - 2.6, z + 0.6],
            [427, DY - 0.5, z + 0.6],
            [-427, DY - 0.5, z + 0.6],
            [0, 0, 1],
            GN,
            { pitch: 2.1, bar: 0.16, mode: LATTICE.panel }
          );
        }
        K.ink(GN).slab(-427, 427, DY - 0.5, DY, -7.4, 7.4);
        K.slab(-427, 427, DY - 3, DY - 2.6, -7.4, 7.4);
        K.ink(0x55585c).slab(-427, 427, DY, DY + 0.3, -5.6, 5.6);
      });
    },
  });

  /* the Calgary Tower: 190.8 m; a concrete shaft 12 m across, a pod that opens out to 28 m under a band of glass
     and a red crown, a spire */
  LMK.def('calgary', {
    city: 'Calgary|CA',
    title: 'the Calgary Tower',
    h: 190.8,
    w: 46,
    build: K => {
      const C = 0xc9c4b8,
        SH = 0xaeaa9e,
        RD = 0xb4453a,
        GL = 0x39434c;
      mass(K, box(0, 0, 46, 34), 0, 9, SH);
      wins(K, box(0, 0, 46, 34), 'flr', 1.5, 8, 1, 9, 3.4, 5, { side: 6 });
      drum(K, 0, 0, 0, 6, 148, 12, C, { r1: 5.4 });
      B.turned(
        K,
        0,
        0,
        146,
        [
          [5.4, 0],
          [7.6, 3.4],
          [13.4, 10.6],
          [14, 11.6],
        ],
        24,
        C
      );
      drum(K, 0, 0, 157.6, 13.6, 4.2, 24, GL);
      glazed(K, 0, 0, 157.9, 161.5, 13.6, 13.6, 36, 3.6, { off: 0.2, gap: 0.08, pw: 0.84 });
      B.turned(
        K,
        0,
        0,
        161.8,
        [
          [13.6, 0],
          [14.4, 0.3],
          [14.4, 4.4],
          [12.6, 4.8],
        ],
        24,
        RD
      );
      drum(K, 0, 0, 166.6, 11, 3.6, 24, 0xe4e0d6);
      B.turned(
        K,
        0,
        0,
        170.2,
        [
          [11.4, 0],
          [11.4, 0.8],
          [6, 3],
          [2.6, 3.6],
        ],
        24,
        RD
      );
      drum(K, 0, 0, 173.8, 2.3, 6, 8, C);
      K.ink(0xd8d8d2, KIND.metal).cyl([0, 179.8, 0], [0, 190.8, 0], 0.9, 0.12, 6);
    },
  });

  /* the Canadian Museum for Human Rights, Winnipeg (Antoine Predock): the "mountain" of pale Tyndall limestone in
     great angular blocks on four roots; before it the "cloud" — sheets of curved glass that overlap like a dove's
     folded wings, some 50 m high —, and the Tower of Hope, a tapering spire of glass in white ribs, its top cut on
     a slant, rising out of it to 100 m. Some 130 m across; the blocks and the wings are placed from photographs */
  LMK.def('winnipeg', {
    city: 'Winnipeg|CA',
    title: 'the Canadian Museum for Human Rights',
    h: 100,
    w: 132,
    build: K => {
      const TY = [0xddd2b6, 2.2, RIB.y, 0.12],
        TS = [0xc9bc9c, 2.2, RIB.y, 0.12],
        WH = 0xeef0ee,
        IN = 0xa9b6bd,
        CX = -10,
        CZ = 6,
        RX = 40,
        RZ = 30,
        D = Math.PI / 180;
      const blk = (x, z, ry, w, d, h, col, t) => K.at([x, 0, z, ry], () => mass(K, box(0, 0, w, d), 0, h, col, { t }));
      // the roots, low and long, and the mountain's blocks behind and beside the cloud
      blk(-42, 40, 0.5, 46, 12, 8, TS, [3, 3]);
      blk(26, 44, -0.32, 52, 12, 9, TS, [3, 3]);
      blk(48, -34, -0.7, 32, 14, 10, TS, [3, 3]);
      blk(-50, -26, 0.9, 30, 12, 8, TS, [3, 3]);
      blk(-4, -30, 0.12, 66, 40, 46, TY, [7, 8]);
      blk(30, -20, -0.36, 38, 44, 40, TS, [5, 6]);
      blk(50, -6, 0.26, 22, 28, 24, TY, [4, 5]);
      blk(-44, -26, 0.4, 36, 34, 31, TS, [5, 5]);
      blk(-2, -12, -0.2, 30, 26, 60, TS, [4, 4]);
      // what the cloud is wrapped about
      K.ink(0xc4baa2).loft(
        [
          [0.74, 0],
          [0.74, 30],
          [0.5, 44],
          [0.3, 50],
        ].map(([k, y]) => ({
          pts: Array.from({ length: 14 }, (_, j) => [
            CX + RX * k * Math.cos((j / 14) * TAU),
            y,
            CZ + RZ * k * Math.sin((j / 14) * TAU),
          ]),
        })),
        { caps: 'front', crease: 30 }
      );
      /* a wing of the cloud: a sheet of glass 1.8 m thick round (CX, CZ) from the angle a0 to a1 (degrees; the
         front is 90), its foot at y0 … y1 and its upper edge at t0 … t1 (it rises and falls along the wing), k
         its share of the cloud's radius; it swells out by `sw` half-way up and its head leans by `lean`. By night the
         cloud glows: four panes in five are always lit */
      const wing = (a0, a1, y0, y1, t0, t1, k, tint, sw = 0.14, lean = 0) => {
        const N = 10,
          M = 5,
          TH = 1.8,
          p = (v, u, th) => {
            const a = (a0 + (a1 - a0) * v) * D,
              yb = y0 + (y1 - y0) * v,
              yt = t0 + (t1 - t0) * v + 3 * Math.sin(Math.PI * v),
              r = k * (1 + sw * Math.sin(Math.PI * (0.08 + 0.8 * u)) + lean * u);
            return [CX + (RX * r - th) * Math.cos(a), yb + (yt - yb) * u, CZ + (RZ * r - th) * Math.sin(a)];
          },
          st = Array.from({ length: N + 1 }, (_, i) => ({
            pts: [
              ...Array.from({ length: M + 1 }, (_, j) => p(i / N, j / M, 0)),
              ...Array.from({ length: M + 1 }, (_, j) => p(i / N, 1 - j / M, TH)),
            ],
          }));
        K.loft(st, {
          crease: 24,
          cell: (i, j) => {
            if (j < M) K.glass((i * 2 + j) % 5 ? GLASS.bright : GLASS.room, st[i].pts[j][1], tint);
            else K.ink(j === M || j === 2 * M + 1 ? WH : IN);
          },
        });
        K.ink(WH);
        for (const [s, e] of [
          [st[0].pts, -1],
          [st[N].pts, 1],
        ])
          for (let j = 0; j < M; j++)
            K.quadO(s[j], s[j + 1], s[2 * M - j], s[2 * M + 1 - j], [
              -e * Math.sin((e < 0 ? a0 : a1) * D),
              0,
              e * Math.cos((e < 0 ? a0 : a1) * D),
            ]);
        // its mullions: a white grid drawn 0.35 m before the glass
        K.lattice(WH, 5, 0.08, LATTICE.grid);
        for (let i = 0; i < N; i++)
          for (let j = 0; j < M; j++) {
            const a = (a0 + ((a1 - a0) * (i + 0.5)) / N) * D;
            K.quadO(
              p(i / N, j / M, -0.35),
              p((i + 1) / N, j / M, -0.35),
              p((i + 1) / N, (j + 1) / M, -0.35),
              p(i / N, (j + 1) / M, -0.35),
              [Math.cos(a), 0, Math.sin(a)]
            );
          }
      };
      wing(40, 140, 26, 24, 57, 52, 0.8, 0x4d6a7e, 0.1, -0.16);
      wing(80, 172, 0, 0, 49, 36, 1, 0x587688);
      wing(4, 100, 0, 0, 34, 46, 1.1, 0x3f5c70, 0.16);
      wing(150, 232, 0, 0, 30, 20, 1.11, 0x44627a, 0.12);
      wing(-42, 26, 0, 0, 20, 29, 1.34, 0x587688, 0.08);
      // the Tower of Hope: six sides of glass that taper, a lattice of white ribs on them, the top cut on a slant
      const TX = -6,
        TZ = -2,
        hex = (r, y) =>
          Array.from({ length: 6 }, (_, j) => {
            const a = (j / 6) * TAU + Math.PI / 6;
            return [TX + r * Math.cos(a), typeof y === 'function' ? y(a) : y, TZ + r * Math.sin(a)];
          }),
        cut = a => 93.4 - 6.6 * Math.cos(a - 0.6),
        R = y => 8 - (y - 44) * 0.07,
        YS = [44, 53, 62, 71, 80];
      K.loft(
        [
          ...YS.map(y => ({ pts: hex(R(y), y) })),
          { pts: hex(4.9, cut) },
          { pts: hex(0.3, a => 93.4 - 0.4 * Math.cos(a - 0.6)) },
        ],
        {
          crease: 1,
          cell: (i, j) => {
            if (i < 5) K.glass((i + j) % 2 ? GLASS.bright : GLASS.room, YS[i], 0x3f5b70);
            else K.ink(WH);
          },
        }
      );
      LMK.frame(K, [...YS.map(y => hex(R(y) + 0.4, y)), hex(5.3, cut)], WH, {
        pitch: 5.2,
        bar: 0.07,
        mode: LATTICE.rails,
        chord: 0.3,
      });
    },
  });
})();
