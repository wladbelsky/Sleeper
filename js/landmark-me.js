'use strict';
/* Landmarks: the Middle East — Turkey, the Levant, Iraq, Iran, Arabia. */
(() => {
  const B = BUILD,
    P = BUILD.P,
    TAU = Math.PI * 2,
    { wins, box, ring } = LMK,
    GOLD = 0xd9ae45,
    LEAD = 0x8d9698;

  /* what is written by fn stands on a round wall of radius r about (x, z), at the angle a: x along the wall, y up
     from y, z out of it */
  const out = (K, x, z, y, r, a, fn) => K.at([x + r * Math.cos(a), y, z + r * Math.sin(a), Math.PI / 2 - a], fn);
  /* n windows round a drum of radius r, their sills at y — those the camera may see (o.back: how far behind the
     middle they still go) */
  const drumWins = (K, x, z, y, r, n, w, h, o = {}) =>
    ring(
      n,
      r,
      (dx, dz, a) => {
        if (dz >= (o.back ?? -r * 0.3) && (!o.keep || o.keep(x + dx, z + dz)))
          out(K, x, z, y, r, a, () => B.win(K, 0, 0, w, h, { arch: 'round', off: 0.15, ...o }));
      },
      o.a0 ?? Math.PI / n
    );
  /* an Ottoman minaret H high from y0: a foot, a thin shaft of radius r with o.nb balconies, a cone of lead and
     its finial */
  function pencil(K, x, z, y0, H, r, col, o = {}) {
    const nb = o.nb ?? 3,
      n = o.n ?? 8,
      at = o.at ?? (nb === 3 ? [0.44, 0.59, 0.73] : nb === 2 ? [0.5, 0.68] : [0.64]),
      yc = y0 + H * 0.8;
    B.turned(
      K,
      x,
      z,
      y0,
      [
        [r * 1.55, 0],
        [r * 1.55, H * 0.13],
        [r, H * 0.17],
        [r * 0.8, H * 0.8],
      ],
      n,
      col,
      { caps: 'none' }
    );
    for (const f of at)
      B.turned(
        K,
        x,
        z,
        y0 + H * f,
        [
          [r * 0.85, 0],
          [r * 1.7, r * 0.5],
          [r * 1.7, r * 1.1],
          [r * 0.85, r * 1.15],
        ],
        n,
        o.gal ?? col,
        { caps: 'none' }
      );
    B.turned(K, x, z, yc, P.cone(r * 1.05, H * 0.165), n, o.cap ?? LEAD);
    K.ink(GOLD, KIND.metal).cyl([x, yc + H * 0.16, z], [x, y0 + H, z], r * 0.09, r * 0.03, 4, false);
  }

  /* Hagia Sophia, Istanbul: 82 × 73 m, the dome 31 m across, its crown 55.6 m up, between two half domes; four
     minarets of 60 m, one of them of red brick; the great buttresses of the long sides */
  LMK.def('istanbul', {
    city: 'Istanbul|TR',
    title: 'Hagia Sophia',
    h: 60,
    w: 92,
    build: K => {
      const W = 0xc88f76,
        W2 = 0xd6a583,
        L = 0xe2cfb0,
        MIN = 0xd8d0be,
        BR = 0xa9604a;
      const b = box(0, 0, 76, 68),
        q = box(0, 0, 36, 36);
      B.walls(K, b, 0, 21, W);
      B.band(K, b, 21, 0.8, L, 0.4);
      wins(K, b, 'flr', 3, 20, 2, 10, 2.2, 4.6, { arch: 'round', side: 8, in: 3 });
      B.walls(K, box(-41.5, 0, 7, 60), 0, 13, W2);
      // the square under the dome; the great arch of its long side walled up and windowed
      B.walls(K, q, 21, 40.4, W);
      B.face(K, q, 'f', () => {
        K.ink(W2).poly(B.outline(0, 22, 26, 16, 'round'), 0.15);
        B.row(-10.5, 10.5, 7, x => B.win(K, x, 23.2, 1.7, 3.8, { arch: 'round', off: 0.3 }));
        B.row(-7.5, 7.5, 5, x => B.win(K, x, 29, 1.7, 3.8, { arch: 'round', off: 0.3 }));
      });
      // the great buttresses either side of it
      for (const x of [-18, 18])
        K.ink(W2).prism(
          [
            [0, 17.5],
            [0, 37],
            [25, 37],
            [37.5, 17.5],
          ],
          x - 4,
          x + 4
        );
      LMK.drum(K, 0, 0, 40.4, 16.8, 3.2, 20, W2);
      drumWins(K, 0, 0, 40.8, 16.8, 20, 1.5, 2.2);
      LMK.dome(K, 0, 0, 43.6, 16.6, 11.4, 20, LEAD, { m: 6 });
      K.ink(GOLD, KIND.metal).cyl([0, 54.8, 0], [0, 57.6, 0], 0.35, 0.08, 5);
      // the half domes east and west, a small one at each of their shoulders
      for (const s of [-1, 1]) {
        LMK.drum(K, s * 18, 0, 21, 15.6, 6, 16, W);
        drumWins(K, s * 18, 0, 22.4, 15.6, 16, 1.6, 3, { keep: x => Math.abs(x) > 19 });
        LMK.dome(K, s * 18, 0, 27, 15.6, 11.6, 16, LEAD);
        for (const z of [-13, 13]) {
          LMK.drum(K, s * 31, z, 21, 6.4, 3, 10, W);
          LMK.dome(K, s * 31, z, 24, 6.4, 5, 10, LEAD, { m: 3 });
        }
      }
      // the minarets on their heavy feet: the south-eastern one of brick
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          const x = sx * 42,
            z = sz * 31,
            c = sx > 0 && sz > 0 ? BR : MIN;
          LMK.mass(K, box(x, z, 7.4, 7.4), 0, 16, c === BR ? BR : W2);
          pencil(K, x, z, 16, 44, 2.5, c, { nb: 1 });
        }
    },
  });

  /* Anıtkabir, Ankara: the Hall of Honour 41.65 × 57.35 m and 17 m high — eight square pillars of 14.4 m before
     it, fourteen down each side —, 42 steps up to it from the ceremonial ground (129 × 84 m) with its low
     porticoes and towers; on Anıttepe, a rise of some 22 m over the streets about it */
  LMK.def('ankara', {
    city: 'Ankara|TR',
    title: 'Anıtkabir',
    h: 45.9,
    w: 250,
    build: K => {
      const T = 0xdccfae,
        T2 = 0xc9b990,
        IN = 0xa8946c,
        RF = 0xb9ad92,
        Y = 22,
        YP = Y + 0.6,
        YH = YP + 6.3;
      LMK.hill(
        K,
        0,
        -14,
        124,
        100,
        [
          [1, 0],
          [0.92, 6],
          [0.8, 15],
          [0.72, Y],
        ],
        0x66804c,
        { n: 18, rough: 0.05 }
      );
      // the ceremonial ground, the porticoes along its sides, a tower at each corner
      LMK.mass(K, [-71, 71, -16, 52], Y - 9, YP, 0xd6ccb4, { t: [1.5, 1.5] });
      for (const s of [-1, 1]) {
        LMK.mass(K, box(s * 66, 17, 7, 60), YP, YP + 6, T2);
        B.face(K, box(s * 66, 17, 7, 60), s > 0 ? 'l' : 'r', W =>
          B.row(-W / 2 + 4, W / 2 - 4, 12, x => LMK.hole(K, x, YP + 0.3, 2.6, 4.6, null, 0.15, 0x6f6450))
        );
        for (const z of [-11, 46]) {
          LMK.mass(K, box(s * 66, z, 10, 10), YP, YP + 8, T);
          LMK.pyramid(K, s * 66, z, YP + 8, 11, 2.6, RF);
        }
      }
      // the stairs and the terrace of the hall
      LMK.mass(K, [-27, 27, -78, -14], YP, YH, T2);
      K.ribs(T, 0.9, RIB.y, 0.5).prism(
        [
          [YP, -14.2],
          [YH, -14.2],
          [YP, -1.4],
        ],
        -20,
        20
      );
      // the hall: a plain block inside a colonnade of square pillars under a heavy attic
      const hl = box(0, -45, 41.65, 57.35);
      LMK.mass(K, box(0, -45, 33, 48.6), YH, YH + 14.4, IN);
      B.face(K, box(0, -45, 33, 48.6), 'f', () => LMK.hole(K, 0, YH, 5, 9.5, null, 0.15, 0x4a4234));
      K.ink(T);
      for (let i = 0; i < 8; i++) {
        const x = -19.6 + (39.2 * i) / 7;
        K.slab(x - 1.1, x + 1.1, YH, YH + 14.4, hl[3] - 2.2, hl[3], { skip: '-y+y' });
      }
      for (const s of [-1, 1])
        for (let i = 1; i < 14; i++) {
          const z = hl[3] - 1.1 - (55.1 * i) / 13;
          K.slab(s * 19.6 - 1.1, s * 19.6 + 1.1, YH, YH + 14.4, z - 1.1, z + 1.1, { skip: '-y+y' });
        }
      LMK.mass(K, hl, YH + 14.4, YH + 17, T);
      B.band(K, hl, YH + 16.2, 0.8, 0xe6dcc0, 0.5);
    },
  });

  /* the Selimiye Mosque, Edirne: the prayer hall 45 × 36 m under a dome 31.3 m across whose crown is 43.3 m up,
     carried by eight piers that end in turrets; four minarets of 70.9 m with three balconies each at the hall's
     corners; the arcaded court before it */
  LMK.def('edirne', {
    city: 'Edirne|TR',
    title: 'the Selimiye Mosque',
    h: 71,
    w: 52,
    build: K => {
      const S = 0xd9c7a0,
        S2 = 0xc8b48c,
        L = 0xe8dcbe,
        b = box(0, -4, 45, 37),
        c = box(0, 34.5, 45, 40),
        CZ = -4;
      B.walls(K, b, 0, 20, S);
      B.band(K, b, 20, 0.8, L, 0.4);
      wins(K, b, 'flr', 2.5, 19.5, 2, 9, 1.8, 5.4, { arch: 'round', side: 7, in: 3 });
      // the court: its arcades painted, a row of small domes over each side
      B.walls(K, c, 0, 9.5, S2);
      B.band(K, c, 9.5, 0.6, L, 0.3);
      B.face(K, c, 'f', W =>
        B.row(-W / 2 + 1, W / 2 - 1, 9, x => LMK.hole(K, x, 1, 3, 6.4, 'pointed', 0.15, 0x7d7058))
      );
      for (const s of 'lr')
        B.face(K, c, s, W =>
          B.row(-W / 2 + 1, W / 2 - 1, 8, x => LMK.hole(K, x, 1, 3, 6.4, 'pointed', 0.15, 0x7d7058))
        );
      B.row(-22.5, 22.5, 7, x => LMK.dome(K, x, 51, 10.1, 2.7, 2.2, 8, LEAD, { m: 3 }));
      for (const s of [-1, 1]) B.row(17, 48, 5, z => LMK.dome(K, s * 19.2, z, 10.1, 2.7, 2.2, 8, LEAD, { m: 3 }));
      // the octagon of the piers, a half dome in each corner of the hall, the turrets
      B.turned(
        K,
        0,
        CZ,
        20,
        [
          [20.4, 0],
          [20.4, 9.6],
        ],
        8,
        S,
        { facet: true, caps: 'none' }
      );
      ring(8, 20.4 * Math.cos(Math.PI / 8), (x, z, a) => {
        if (z > -8)
          out(K, 0, CZ, 21.5, 20.4 * Math.cos(Math.PI / 8), a, () => {
            for (const u of [-4.4, 0, 4.4]) B.win(K, u, 0, 2, 5.4, { arch: 'round', off: 0.15 });
          });
      });
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          LMK.drum(K, sx * 15.6, CZ + sz * 12.6, 20, 6.4, 2.4, 10, S);
          LMK.dome(K, sx * 15.6, CZ + sz * 12.6, 22.4, 6.4, 5, 10, LEAD, { m: 3 });
        }
      ring(
        8,
        20,
        (x, z) => {
          B.turned(
            K,
            x,
            CZ + z,
            20,
            [
              [2.1, 0],
              [2.1, 15],
            ],
            8,
            S,
            { facet: true, caps: 'none' }
          );
          B.turned(K, x, CZ + z, 35, P.cone(2.4, 4.6), 8, LEAD, { facet: true });
        },
        Math.PI / 8
      );
      LMK.drum(K, 0, CZ, 29.6, 16.6, 3.6, 24, S);
      drumWins(K, 0, CZ, 30.1, 16.6, 24, 1.4, 2.6);
      LMK.dome(K, 0, CZ, 33.2, 16.4, 10.1, 24, LEAD, { m: 6 });
      K.ink(GOLD, KIND.metal).cyl([0, 43.1, CZ], [0, 46, CZ], 0.3, 0.06, 5, false);
      for (const sx of [-1, 1]) for (const z of [b[2], b[3]]) pencil(K, sx * 22.75, z, 0, 71, 2.05, L, { nb: 3 });
    },
  });

  /* the Dome of the Rock, Jerusalem: an octagon of sides 20.6 m and walls 12 m high — marble below, blue tiles
     above —, a drum 20.2 m across, the gilded dome's finial 35.3 m up; on the upper platform of the Haram (3 m
     here), an arcade at the head of its stairs */
  LMK.def('jerusalem', {
    city: 'Jerusalem|IL',
    title: 'the Dome of the Rock',
    h: 38.3,
    w: 110,
    build: K => {
      const ST = 0xcfc6ae,
        MAR = 0xe4dfd2,
        BL = 0x2c6aa2,
        BL2 = 0x3c84b2,
        DB = 0x1f4478,
        R = 26.9,
        AP = R * Math.cos(Math.PI / 8),
        Y = 3;
      LMK.mass(K, box(0, 0, 110, 92), 0, Y, ST);
      K.ribs(ST, 0.6, RIB.y, 0.5).prism(
        [
          [0, 45.8],
          [Y, 45.8],
          [0, 53],
        ],
        -11,
        11
      );
      B.arcade(K, -11, 11, 45, Y, Y + 8.4, 4, 0xdcd4be, { pw: 1.1, ya: Y + 6.6, th: 1.2, arch: 'pointed' });
      // the octagon
      B.turned(
        K,
        0,
        0,
        Y,
        [
          [R, 0],
          [R, 5.4],
        ],
        8,
        MAR,
        { facet: true, caps: 'none' }
      );
      B.turned(
        K,
        0,
        0,
        Y + 5.4,
        [
          [R, 0],
          [R, 6.7],
        ],
        8,
        BL,
        { facet: true, caps: 'none' }
      );
      B.turned(
        K,
        0,
        0,
        Y + 12.1,
        [
          [R, 0],
          [R - 0.7, 0.01],
          [10.2, 2.5],
        ],
        8,
        0x9c9a90,
        { facet: true, caps: 'none' }
      );
      ring(8, AP, (x, z, a, i) => {
        if (z < -1) return;
        out(K, 0, 0, Y, AP, a, () => {
          K.ink(DB).rect(-10.3, 11, 10.3, 12, 0.15);
          K.ink(0xbfb8a6).rect(-10.3, 5.1, 10.3, 5.5, 0.15);
          for (let j = 0; j < 7; j++) {
            const u = -8.55 + j * 2.85;
            if (j % 6) B.win(K, u, 6.2, 1.5, 4.2, { arch: 'round', frame: 0xd9c27a, fw: 0.22, off: 0.15 });
            else K.ink(BL2).poly(B.outline(u, 6.2, 1.5, 4.2, 'round'), 0.15);
            K.ink(0xcbc4b2).rect(u - 0.9, 0.9, u + 0.9, 4.5, 0.15);
          }
          // a door and its porch on the four sides that look at the winds
          if (i % 2 === 0) {
            K.ink(MAR).slab(-3.4, 3.4, 0, 5.6, 0, 2.6, { skip: '-y' });
            LMK.hole(K, 0, 0, 2.8, 4.4, 'round', 2.75, 0x4a4030);
          }
        });
      });
      // the drum, tiled, sixteen windows round it; the dome
      B.turned(
        K,
        0,
        0,
        Y + 14.4,
        [
          [10.2, 0],
          [10.2, 7.8],
        ],
        16,
        BL2,
        { caps: 'none' }
      );
      B.turned(
        K,
        0,
        0,
        Y + 14.4,
        [
          [10.4, 0],
          [10.4, 1.3],
        ],
        16,
        DB,
        { caps: 'none' }
      );
      B.turned(
        K,
        0,
        0,
        Y + 21,
        [
          [10.4, 0],
          [10.4, 1.2],
        ],
        16,
        0xd9c27a,
        { caps: 'none' }
      );
      drumWins(K, 0, 0, Y + 16.4, 10.2, 16, 1.3, 3.6, { frame: 0xd9c27a, fw: 0.2 });
      K.ink(0xe2b23c, KIND.metal);
      B.turned(
        K,
        0,
        0,
        Y + 22.2,
        [
          [10.3, 0],
          [10.7, 1.6],
          [10.5, 4],
          [9.4, 6.6],
          [7.4, 8.9],
          [4.6, 10.6],
          [2, 11.4],
          [0, 11.7],
        ],
        20,
        null,
        { caps: 'none' }
      );
      K.cyl([0, Y + 33.8, 0], [0, Y + 35.3, 0], 0.3, 0.06, 5, false);
    },
  });

  /* the Mohammad Al-Amin Mosque, Beirut: of yellow stone, its blue dome 48 m high between four half domes, four
     minarets of 65 m at its corners */
  LMK.def('beirut', {
    city: 'Beirut|LB',
    title: 'the Mohammad Al-Amin Mosque',
    h: 65,
    w: 60,
    build: K => {
      const S = 0xdcbd86,
        S2 = 0xcfae76,
        L = 0xecdab2,
        BLU = 0x6c9cc6,
        b = box(0, 0, 50, 50),
        q = box(0, 0, 31, 31);
      B.walls(K, b, 0, 23, S);
      B.band(K, b, 23, 0.9, L, 0.45);
      B.band(K, b, 11.5, 0.5, L, 0.25);
      wins(K, b, 'flr', 2.5, 22, 3, 8, 2, 4, { arch: 'round', in: 4 });
      // the portal
      B.face(K, b, 'f', () => {
        K.ink(L).slab(-6.5, 6.5, 0, 17, 0, 2.2, { skip: '-y' });
        LMK.hole(K, 0, 0, 6.5, 13.5, 'pointed', 2.35, 0x5a4a34);
      });
      B.walls(K, q, 23.9, 34, S);
      B.band(K, q, 34, 0.7, L, 0.4);
      for (const [x, z] of [
        [0, 15.5],
        [0, -15.5],
        [15.5, 0],
        [-15.5, 0],
      ]) {
        LMK.drum(K, x, z, 23.9, 10.4, 3.4, 16, S2);
        drumWins(K, x, z, 24.4, 10.4, 16, 1.3, 2.4, { keep: (X, Z) => Math.abs(X) > 16.5 || Z > 16.5 });
        LMK.dome(K, x, z, 27.3, 10.4, 7.6, 16, BLU);
      }
      for (const x of [-19.5, 19.5])
        for (const z of [-19.5, 19.5]) {
          LMK.drum(K, x, z, 23.9, 5, 2.6, 10, S2);
          LMK.dome(K, x, z, 26.5, 5, 4.4, 10, BLU, { m: 3 });
        }
      LMK.drum(K, 0, 0, 34.7, 12.8, 3.8, 24, S2);
      drumWins(K, 0, 0, 35.3, 12.8, 24, 1.3, 2.6);
      LMK.dome(K, 0, 0, 38.5, 12.6, 9.6, 24, BLU, { m: 6 });
      K.ink(GOLD, KIND.metal).cyl([0, 47.9, 0], [0, 51, 0], 0.3, 0.06, 5, false);
      for (const x of [-27, 27]) for (const z of [-27, 27]) pencil(K, x, z, 0, 65, 1.9, L, { nb: 3, cap: BLU });
    },
  });

  /* the Umayyad Mosque, Damascus: 157 × 100 m; the prayer hall, 136 × 37 m, along the south side under three long
     roofs, cut by a transept whose gabled front of gold mosaic looks on the court, the Dome of the Eagle (36 m)
     over it; the Minaret of Jesus (77 m) at the south-east corner, the Minaret of Qaitbay at the south-west. Seen
     from the north, the court's north range left out so that the front is seen */
  LMK.def('damascus', {
    city: 'Damascus|SY',
    title: 'the Umayyad Mosque',
    h: 77,
    w: 157,
    build: K => {
      const S = 0xd8ccb2,
        S2 = 0xc8ba9c,
        L = 0xe6dcc6,
        RF = 0x8f9698,
        GD = 0xc9a548,
        SH = 0x6a5f4c;
      const hall = [-68, 68, -50, -13],
        tr = [-10.5, 10.5, -51, -12];
      LMK.mass(K, [-78.5, 78.5, -50, 50], 0, 0.6, 0xe4e0d4);
      B.walls(K, hall, 0, 15, S);
      for (let i = 0; i < 3; i++)
        B.roof(K, [-68, 68, -50 + i * 12.33, -50 + (i + 1) * 12.33], 15, P.gable(4), RF, {
          gable: true,
          wall: S,
          ov: 0.1,
          ovg: 0.1,
          ridge: 'x',
        });
      // the hall's front on the court: great arches below, pairs of small windows over them
      B.face(K, hall, 'f', () => {
        for (const s of [-1, 1])
          B.row(s * 12, s * 66, 11, x => {
            LMK.hole(K, x, 0.8, 3.4, 8, 'round', 0.15, SH);
            for (const u of [-1.1, 1.1]) B.win(K, x + u, 10.6, 1.3, 2.8, { arch: 'round', off: 0.15 });
          });
      });
      // the transept: three arches, three windows, the mosaic in gold and green, the gable
      B.walls(K, tr, 0, 24, S);
      B.roof(K, tr, 24, P.gable(5.4), RF, { gable: true, wall: S, ov: 0.3, ovg: 0.2, ridge: 'z' });
      B.face(K, tr, 'f', () => {
        K.ink(GD).rect(-9.6, 11, 9.6, 23.6, 0.15);
        K.ink(0x4f7a52).rect(-9.6, 10.2, 9.6, 11, 0.15);
        LMK.hole(K, 0, 0.8, 5.4, 8.6, 'round', 0.15, SH);
        for (const x of [-6.6, 6.6]) LMK.hole(K, x, 0.8, 4, 8.6, 'round', 0.15, SH);
        B.win(K, 0, 13, 3, 6.4, { arch: 'round', frame: L, fw: 0.4, off: 0.3 });
        for (const x of [-5, 5]) B.win(K, x, 13, 2.4, 5.2, { arch: 'round', frame: L, fw: 0.4, off: 0.3 });
        K.ink(GD).poly(
          [
            [-9.4, 24.3],
            [9.4, 24.3],
            [0, 28.6],
          ],
          0.4
        );
        K.ink(0x4f7a52).poly(
          [
            [-1.6, 24.9],
            [1.6, 24.9],
            [0, 27.2],
          ],
          0.55
        );
      });
      B.turned(
        K,
        0,
        -31.5,
        24,
        [
          [7.7, 0],
          [7.7, 7.4],
        ],
        8,
        S,
        { facet: true, caps: 'none' }
      );
      drumWins(K, 0, -31.5, 27.6, 7.7 * Math.cos(Math.PI / 8), 8, 1.5, 2.8, { a0: 0 });
      LMK.dome(K, 0, -31.5, 31.4, 7.6, 4.6, 16, RF);
      K.ink(GOLD, KIND.metal).cyl([0, 35.8, -31.5], [0, 37.6, -31.5], 0.2, 0.05, 4, false);
      // the court's arcades east and west, two storeys of them
      for (const s of [-1, 1]) {
        const a = s < 0 ? [-78.5, -68, -50, 50] : [68, 78.5, -50, 50];
        B.walls(K, a, 0, 14, S2);
        B.band(K, a, 14, 0.6, L, 0.3);
        B.face(K, [a[0], a[1], -13, 50], s < 0 ? 'r' : 'l', W =>
          B.row(-W / 2 + 1, W / 2 - 1, 9, x => {
            LMK.hole(K, x, 0.8, 4, 7.2, 'round', 0.15, SH);
            for (const u of [-1.4, 1.4]) LMK.hole(K, x + u, 9.6, 1.6, 2.8, 'round', 0.15, SH);
          })
        );
      }
      // the Dome of the Treasury on its eight columns
      ring(
        8,
        3.4,
        (x, z) => K.ink(L).cyl([40 + x, 0.6, 18 + z], [40 + x, 5.2, 18 + z], 0.4, 0.4, 5, false),
        Math.PI / 8
      );
      B.turned(
        K,
        40,
        18,
        5.2,
        [
          [4.3, 0],
          [4.3, 3.4],
        ],
        8,
        0xb9a36a,
        { facet: true, caps: 'back' }
      );
      LMK.dome(K, 40, 18, 8.6, 4.2, 2.6, 8, RF, { m: 3 });
      // the Minaret of Jesus: a square shaft, a slim octagon with two galleries, a spire
      {
        const x = -73,
          z = -45;
        LMK.mass(K, box(x, z, 7.4, 7.4), 0, 38, S);
        B.band(K, box(x, z, 7.4, 7.4), 26, 0.7, L, 0.3);
        wins(K, box(x, z, 7.4, 7.4), 'fr', 28, 37, 1, 2, 1.2, 4, { arch: 'round' });
        B.turned(
          K,
          x,
          z,
          38,
          [
            [3.2, 0],
            [4.6, 0.9],
            [4.6, 2.2],
            [2.5, 2.3],
            [2.3, 17],
            [3.6, 17.8],
            [3.6, 19],
            [1.9, 19.1],
            [1.8, 27],
          ],
          8,
          L,
          { facet: true, caps: 'none' }
        );
        B.turned(K, x, z, 65, P.cone(2.2, 10), 8, RF, { facet: true });
        K.ink(GOLD, KIND.metal).cyl([x, 74.8, z], [x, 77, z], 0.18, 0.04, 4, false);
      }
      // the Minaret of Qaitbay: octagons one over another, three galleries, a bulb
      {
        const x = 73,
          z = -45;
        LMK.mass(K, box(x, z, 7.4, 7.4), 0, 20, S);
        B.turned(
          K,
          x,
          z,
          20,
          [
            [3.4, 0],
            [3.3, 14],
            [4.5, 14.8],
            [4.5, 16],
            [2.8, 16.1],
            [2.7, 27],
            [3.8, 27.7],
            [3.8, 28.8],
            [2.1, 28.9],
            [2, 36],
            [3, 36.6],
            [3, 37.6],
            [1.5, 37.7],
            [1.5, 40],
          ],
          8,
          L,
          { facet: true, caps: 'none' }
        );
        LMK.onion(K, x, z, 60, 2.3, 4.6, 8, S2);
        K.ink(GOLD, KIND.metal).cyl([x, 64.4, z], [x, 66.4, z], 0.16, 0.04, 4, false);
      }
    },
  });

  /* the Martyr's Monument (al-Shaheed), Baghdad: a pointed dome 40 m high clad in turquoise tiles, split in two
     halves that stand apart and out of line, on a round platform 190 m across */
  LMK.def('baghdad', {
    city: 'Baghdad|IQ',
    title: "the Martyr's Monument",
    h: 43.4,
    w: 190,
    build: K => {
      const TQ = 0x2aa3b4,
        IN = 0xcfe3e4,
        Y = 3.4,
        N = 12,
        KI = 0.9;
      LMK.drum(K, 0, 0, 0, 95, 2, 40, 0xcdc6b4);
      LMK.drum(K, 0, 0, 2, 56, Y - 2, 32, 0xe0dacb);
      const prof = [
        [19.5, 0],
        [21, 5],
        [20.8, 11],
        [19, 18],
        [15.4, 25],
        [10.4, 31.5],
        [5, 37],
        [0.02, 40],
      ];
      /* half of the dome about (cx, cz); its cut looks the way ry turns +z */
      const half = (cx, cz, ry) =>
        K.at([cx, Y, cz, ry], () => {
          const g = k =>
            prof.map(([r, y]) =>
              Array.from({ length: N + 1 }, (_, j) => {
                const a = Math.PI + (j / N) * Math.PI;
                return [k * r * Math.cos(a), y * (k < 1 ? 0.96 : 1), k * r * Math.sin(a)];
              })
            );
          const o = g(1),
            n = g(KI);
          K.ink(TQ).surf(o, { out: [0, 0.2, -1] });
          K.ink(IN).surf(n, { out: [0, -0.2, 1] });
          // the rim of the shell, in the plane of the cut
          K.ink(0x1f8d9e);
          for (let i = 0; i < prof.length - 1; i++)
            for (const j of [0, N]) K.quadO(o[i][j], o[i + 1][j], n[i + 1][j], n[i][j], [0, 0, 1]);
        });
      half(-9.2, 1.5, Math.PI - 0.44);
      half(9.2, -1.5, -0.44);
      K.ink(0xb9392f).slab(-0.7, 0.7, Y, Y + 5, -0.4, 0.4, { skip: '-y' });
    },
  });

  /* the Citadel of Erbil: a mound 430 × 340 m and some 30 m high over the city, the fronts of its houses one
     wall of ochre brick round the rim; the gate on the south side and the ramp up to it */
  LMK.def('erbil', {
    city: 'Erbil|IQ',
    title: 'the Citadel of Erbil',
    h: 40,
    w: 430,
    build: K => {
      const E = 0xb99c6e,
        E2 = 0xa98f66,
        BR = [0xcaa672, 0xbd9560, 0xd4b482, 0xb58c58],
        RX = 215,
        RZ = 170,
        KR = 0.86,
        Y = 29,
        N = 48;
      LMK.hill(
        K,
        0,
        0,
        RX,
        RZ,
        [
          [1, 0],
          [0.935, 12],
          [0.88, 24],
          [KR + 0.004, Y],
        ],
        E,
        { n: 24, rough: 0 }
      );
      // the houses inside, their roofs
      LMK.hill(
        K,
        0,
        0,
        RX * KR - 9,
        RZ * KR - 9,
        [
          [1, Y - 1],
          [1, Y + 4.6],
        ],
        E2,
        { n: 24, rough: 0 }
      );
      for (let i = 0; i < 16; i++)
        LMK.mass(
          K,
          box(150 * Math.sin(i * 2.4), 96 * Math.cos(i * 1.7), 16 + (i % 4) * 5, 14 + (i % 3) * 6),
          Y + 4,
          Y + 6 + (i % 4),
          BR[i % 4]
        );
      const pt = i => {
        const a = (i / N) * TAU;
        return [RX * KR * Math.cos(a), RZ * KR * Math.sin(a)];
      };
      for (let i = 0; i < N; i++) {
        const a = pt(i),
          b = pt(i + 1),
          L = Math.hypot(b[0] - a[0], b[1] - a[1]),
          h = 7 + ((i * 7) % 5),
          front = a[1] + b[1] > -60;
        K.at([(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], a[0] - b[0])], () => {
          K.ribs(BR[(i * 3) % 4], 0.8, RIB.y, 0.4).slab(-L / 2 - 0.3, L / 2 + 0.3, Y - 4, Y + h, -11, 0);
          if (front)
            for (let r = 0; r < (h > 8 ? 2 : 1); r++)
              B.row(-L / 2 + 1, L / 2 - 1, 4, x =>
                K.glass(GLASS.room, Y + 1.6 + r * 3.6).rect(
                  x - 0.8,
                  Y + 1.6 + r * 3.6,
                  x + 0.8,
                  Y + 3.8 + r * 3.6,
                  0.15
                )
              );
        });
      }
      // the south gate and the ramp
      const g = box(0, RZ * KR + 1, 26, 12);
      LMK.mass(K, g, Y - 9, Y + 9.6, BR[2]);
      B.merlons(K, g, Y + 9.6, BR[2], { w: 1.2, h: 1.4 });
      B.face(K, g, 'f', () => LMK.hole(K, 0, Y - 5.5, 7, 10, 'pointed', 0.15, 0x4a3c2c));
      const p = [-96, 0.3, 180],
        q = [-13, Y - 5.5, 153.5];
      K.ink(0xcbb38c).quadO(p, q, [q[0], q[1], q[2] - 9], [p[0], p[1], p[2] - 9], [0, 1, 0]);
      K.ink(E2).quadO([p[0], 0, p[2]], [q[0], 0, q[2]], q, p, [0, 0, 1]);
      K.quadO([q[0], 0, q[2]], [q[0], 0, q[2] - 9], [q[0], q[1], q[2] - 9], q, [1, 0, 0]);
    },
  });

  /* the minaret of al-Hadba — "the hunchback" —, Mosul: 45 m of brick: a base 8.8 m square and 15 m high, a round
     shaft with seven bands of patterned brickwork that leans 2.4 m out of true, a small white cap */
  LMK.def('mosul', {
    city: 'Mosul|IQ',
    title: 'the al-Hadba minaret',
    h: 45,
    w: 9.4,
    build: K => {
      const BK = 0xb98a5e,
        B2 = 0xa87a50,
        LT = 0xcfa778,
        b = box(0, 0, 8.8, 8.8);
      LMK.mass(K, b, 0, 15, [BK, 0.5, RIB.y, 0.5]);
      B.band(K, b, 0, 1.2, B2, 0.2);
      B.band(K, b, 14.2, 0.8, LT, 0.25);
      B.face(K, b, 'f', () => K.ink(B2).rect(-2.6, 5, 2.6, 12, 0.15));
      const ax = y => [2.4 * ((y - 15) / 30) ** 1.7, y, 0],
        rr = y => 3.3 - 0.8 * ((y - 15) / 24.4);
      for (let k = 0; k < 7; k++) {
        const y0 = 15 + k * 3.4,
          y1 = y0 + 3.4;
        if (k % 2) K.ribs(B2, 0.9, RIB.x, 0.7);
        else K.ribs(BK, 0.45, RIB.y, 0.6);
        K.cyl(ax(y0), ax(y1), rr(y0), rr(y1), 12, false);
        K.ink(LT).cyl(ax(y1 - 0.25), ax(y1 + 0.25), rr(y1) + 0.18, rr(y1) + 0.18, 12, true);
      }
      // the gallery's stump, the lantern and its plastered cap
      const t = ax(38.8)[0],
        u = ax(43)[0];
      K.ink(BK).cyl([t, 38.8, 0], [t + 0.05, 39.8, 0], 3, 3, 12, true);
      K.ribs(BK, 0.45, RIB.y, 0.6).cyl([t, 39.8, 0], [u, 43, 0], 1.75, 1.7, 10, false);
      LMK.dome(K, u, 0, 43, 1.9, 2, 10, 0xe8e2d2, { m: 3 });
    },
  });

  /* the Malwiya, Samarra: the spiral minaret of the Great Mosque — 52 m of brick on a base 33 m square and 3 m
     high; a ramp 2.3 m wide winds five times round it, counter-clockwise, up to a round pavilion 6 m high */
  LMK.def('samarra', {
    city: 'Sāmarrā’|IQ',
    title: 'the Malwiya minaret',
    h: 52,
    w: 33,
    build: K => {
      const S = 0xcfae7c,
        S2 = 0xc09e6c,
        RP = 0xe0c698,
        Y0 = 3,
        Y1 = 46,
        T = 5,
        M = 20,
        R0 = 15.2,
        R1 = 4.3,
        RT = 3;
      const rad = t => (t > T + 1e-6 ? RT : R0 + ((R1 - R0) * t) / T),
        yy = t => Y0 + ((Y1 - Y0) * t) / T;
      const pos = (t, r, y) => {
        const a = Math.PI / 2 - TAU * t;
        return [r * Math.cos(a), y, r * Math.sin(a)];
      };
      LMK.mass(K, box(0, 0, 33, 33), 0, Y0, [S2, 1, RIB.y, 0.4]);
      for (let j = 0; j < T * M; j++) {
        const t0 = j / M,
          t1 = (j + 1) / M,
          m = pos((t0 + t1) / 2, 1, 0);
        K.ribs(S, 1.1, RIB.y, 0.35).quadO(
          pos(t0, rad(t0), Math.max(Y0, yy(t0 - 1))),
          pos(t1, rad(t1), Math.max(Y0, yy(t1 - 1))),
          pos(t1, rad(t1), yy(t1)),
          pos(t0, rad(t0), yy(t0)),
          m
        );
        K.ink(RP).quadO(
          pos(t0, rad(t0), yy(t0)),
          pos(t1, rad(t1), yy(t1)),
          pos(t1, rad(t1 + 1), yy(t1)),
          pos(t0, rad(t0 + 1), yy(t0)),
          [0, 1, 0]
        );
      }
      // where the ramp ends, and the pavilion with its niches
      K.ink(S).quadO(pos(T, RT, yy(T - 1)), pos(T, R1, yy(T - 1)), pos(T, R1, Y1), pos(T, RT, Y1), [-1, 0, 0]);
      B.turned(
        K,
        0,
        0,
        yy(T - 1),
        [
          [RT, 0],
          [RT, 52 - yy(T - 1)],
        ],
        12,
        S,
        { caps: 'front' }
      );
      ring(
        8,
        RT,
        (x, z, a) => {
          if (z > -1) out(K, 0, 0, Y1 + 0.6, RT, a, () => LMK.hole(K, 0, 0, 1.1, 3.4, 'pointed', 0.15, 0x7d6748));
        },
        Math.PI / 8
      );
    },
  });

  /* the Azadi Tower, Tehran: 45 m of white marble; four legs sweep out to 62 × 42 m on the ground and join over a
     great pointed arch 21 m high, its vault lined in turquoise; windows up the shaft above it */
  LMK.def('tehran', {
    city: 'Tehran|IR',
    title: 'the Azadi Tower',
    h: 45,
    w: 62,
    build: K => {
      const WH = 0xe9e6dc,
        SHD = 0xcfcbbf,
        TQ = 0x6fb0b8,
        YF = 27,
        YA = 21,
        YS = 17;
      const xo = y => 10.5 + 20.5 * (1 - y / YF) ** 2.3,
        zf = y => 9 + 12 * (1 - y / YF) ** 2.3;
      const xi = y => (y < YA ? 13.5 * (1 - (y / YA) ** 1.8) : 0),
        zi = y => (y < YS ? 6.5 * (1 - (y / YS) ** 1.8) : 0);
      const ys = [0, 3, 6, 9, 12, 15, 17, 19, 21, 24, YF];
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          K.loft(
            ys.map(y => ({
              pts: [
                [xi(y), zi(y)],
                [xo(y), zi(y)],
                [xo(y), zf(y)],
                [xi(y), zf(y)],
              ].map(([x, z]) => [sx * x, y, sz * z]),
            })),
            {
              crease: 30,
              cell: (i, j) => {
                if (j === 3 && ys[i] >= YA) return false;
                if (j === 0 && ys[i] >= YS) return false;
                K.ink(j === 3 ? TQ : j === 0 ? SHD : WH);
              },
            }
          );
      // the shaft and its head
      const b = box(0, 0, 21, 18);
      LMK.mass(K, b, YF, 40, [WH, 1.5, RIB.x, 0.35]);
      LMK.mass(K, box(0, 0, 22.2, 19.2), 40, 45, WH);
      B.band(K, box(0, 0, 22.2, 19.2), 39.4, 0.6, SHD, 0.2);
      B.face(K, [-10.5, 10.5, -9, 9], 'f', () => {
        K.ink(SHD).poly(B.outline(0, 22.6, 9, 15.6, 'pointed', 0.6), 0.6);
        for (let r = 0; r < 4; r++)
          for (let c = 0; c < 4; c++) {
            const w = r < 3 ? 1.5 : 1.1,
              x = (c - 1.5) * (r < 3 ? 2.1 : 1.5);
            K.glass(GLASS.room, 23).rect(x - w / 2, 23.4 + r * 3.4, x + w / 2, 26 + r * 3.4, 0.78);
          }
        B.row(-9.6, 9.6, 6, x => K.glass(GLASS.room, 41).rect(x - 0.9, 41.2, x + 0.9, 43.4, 0.75));
      });
    },
  });

  /* a minaret of the Gulf's great mosques, H high from y0: a square foot, an octagon, a round shaft thinner at
     every one of its three galleries, a lantern under a bulb and its finial (o.w: the foot's side) */
  function minar(K, x, z, y0, H, col, o = {}) {
    const w = o.w ?? H * 0.066,
      r = w * 0.45,
      q = box(x, z, w, w),
      y1 = y0 + H * 0.26;
    LMK.mass(K, q, y0, y1, col);
    B.band(K, q, y1 - 1, 1, o.trim ?? col, 0.3);
    B.turned(
      K,
      x,
      z,
      y1,
      [
        [r, 0],
        [r, H * 0.2],
        [r * 1.5, H * 0.212],
        [r * 1.5, H * 0.232],
        [r * 0.82, H * 0.234],
        [r * 0.8, H * 0.4],
        [r * 1.3, H * 0.41],
        [r * 1.3, H * 0.428],
        [r * 0.64, H * 0.43],
        [r * 0.62, H * 0.54],
        [r * 1.05, H * 0.548],
        [r * 1.05, H * 0.564],
        [r * 0.5, H * 0.566],
        [r * 0.5, H * 0.622],
      ],
      8,
      col,
      { facet: true, caps: 'none' }
    );
    LMK.onion(K, x, z, y0 + H * 0.88, r * 0.82, H * 0.075, 8, o.cap ?? col);
    K.ink(GOLD, KIND.metal).cyl([x, y0 + H * 0.95, z], [x, y0 + H, z], r * 0.12, r * 0.03, 4, false);
  }
  /* a dome that swells a little over its drum: [radius, dy] */
  const bulb = (r, h) =>
    [
      [0.9, 0],
      [1, 0.14],
      [0.98, 0.3],
      [0.86, 0.48],
      [0.62, 0.66],
      [0.3, 0.82],
      [0.08, 0.94],
      [0, 1],
    ].map(([a, b]) => [a * r, b * h]);
  /* panes of glass on a wall that curves: pt(u, y) a point of it, `cols` panes between u0 and u1, rows about fh
     high between y0 and y1, each o.off out of the wall, toward `out` roughly; o.keep(u, ya, yb): is a pane there */
  function panes(K, pt, u0, u1, cols, y0, y1, fh, out, o = {}) {
    const rows = Math.max(1, Math.round((y1 - y0) / fh)),
      H = (y1 - y0) / rows,
      g = o.gap ?? 0.25,
      pw = o.pw ?? 0.8,
      off = o.off ?? 0.3,
      du = (u1 - u0) / cols;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const ua = u0 + du * (c + (1 - pw) / 2),
          ub = u0 + du * (c + (1 + pw) / 2),
          ya = y0 + H * (r + g / 2),
          yb = y0 + H * (r + 1 - g / 2);
        if (o.keep && !o.keep((ua + ub) / 2, ya, yb)) continue;
        const q = [pt(ua, ya), pt(ub, ya), pt(ub, yb), pt(ua, yb)],
          e = [q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]],
          f = [q[3][0] - q[0][0], q[3][1] - q[0][1], q[3][2] - q[0][2]],
          n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
          s =
            ((n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? -1 : 1) * off) / (Math.hypot(n[0], n[1], n[2]) || 1);
        K.glass(o.mode ?? GLASS.room, 0, o.tint).quadO(
          ...q.map(p => [p[0] + n[0] * s, p[1] + n[1] * s, p[2] + n[2] * s]),
          out
        );
      }
  }

  /* the Azrieli Towers, Tel Aviv: a round tower of 187 m (44 m across), a three-sided one of 169 m (sides of
     50 m) and a square one of 154 m, white grids of square windows, on the mall that joins them */
  LMK.def('tel-aviv', {
    city: 'Tel Aviv|IL',
    title: 'the Azrieli Towers',
    h: 187,
    w: 170.6,
    build: K => {
      const WH = 0xe8e8e4,
        TINT = 0x2b4b62,
        pod = [-85, 85, -40, 40],
        G = { tint: TINT, pw: 0.78, gap: 0.2, off: 0.3 },
        R3 = 50 / Math.sqrt(3);
      LMK.mass(K, pod, 0, 18, 0xcfcbc0);
      LMK.curtain(K, pod, 'flr', 3, 16, 22, 6.5, { ...G, side: 10 });
      LMK.drum(K, 0, -8, 18, 22, 169, 24, WH);
      LMK.glazed(K, 0, -8, 21, 184, 22, 22, 17, 10.2, { ...G, a0: -0.35, a1: Math.PI + 0.35 });
      B.turned(
        K,
        -56,
        4,
        18,
        [
          [R3, 0],
          [R3, 151],
        ],
        3,
        WH,
        { facet: true, turn: Math.PI / 2, caps: 'front' }
      );
      for (const a of [Math.PI / 6, (5 * Math.PI) / 6])
        out(K, -56, 4, 0, R3 / 2, a, () => LMK.curtain(K, [-25, 25, -1, 0], 'f', 21, 166, 8, 10.2, { ...G, in: 1.2 }));
      const sq = box(58, 6, 42, 42);
      LMK.mass(K, sq, 18, 154, WH);
      LMK.curtain(K, sq, 'flr', 21, 151, 7, 10.2, { ...G, in: 1.2 });
    },
  });

  /* the Shrine of the Báb and the terraces of the Bahá'í Gardens, Haifa: the shrine, 40 m to the finial of its
     gilded dome — an arcade, an octagon, a drum of eighteen windows —, on the middle terrace of nineteen that
     climb Mount Carmel; here the slope 86 m high, five terraces under the shrine and five over it */
  LMK.def('haifa', {
    city: 'Haifa|IL',
    title: "the Shrine of the Báb and the Bahá'í Gardens",
    h: 86,
    w: 427,
    build: K => {
      const GR = 0x4f7f45,
        GR2 = 0x62984f,
        ST = 0xe9e0c8,
        CYP = 0x2c5634,
        YT = 31.5,
        CZ = -150;
      LMK.hill(
        K,
        0,
        CZ,
        212,
        310,
        [
          [1, 0],
          [0.86, 9],
          [0.72, 19],
          [0.6, 27],
          [0.5, 31],
          [0.42, 40],
          [0.27, 62],
          [0.12, 80],
          [0.03, 86],
        ],
        GR,
        { n: 16, rough: 0.03 }
      );
      /* a terrace: a rounded shelf whose front is at zf, its lawn inside a pale balustrade */
      const terrace = (zf, y, rx, rz, d) => {
        LMK.hill(
          K,
          0,
          zf - rz,
          rx,
          rz,
          [
            [1, Math.max(0, y - d)],
            [1, y],
          ],
          ST,
          { n: 16, rough: 0 }
        );
        LMK.hill(
          K,
          0,
          zf - rz,
          rx - 1.6,
          rz - 1.6,
          [
            [1, y - 0.1],
            [1, y + 0.3],
          ],
          GR2,
          { n: 16, rough: 0 }
        );
      };
      for (let i = 1; i <= 5; i++) {
        const y = i * 5,
          zf = 169 - 4.635 * y;
        terrace(zf, y, 30 + i * 3, 24, 8);
        for (const s of [-1, 1]) LMK.cone(K, s * 8.5, zf - 3, y, 1.5, 8.5, 5, CYP);
      }
      terrace(26, YT, 64, 30, 12);
      [
        [40, -20],
        [48, -37],
        [56, -54],
        [64, -71],
        [72, -91],
      ].forEach(([y, zs], i) => {
        terrace(zs + 10, y, 44 - i * 4, 22, 9);
        for (const s of [-1, 1]) LMK.cone(K, s * 8.5, zs + 7, y, 1.5, 8.5, 5, CYP);
      });
      // the stairs up the middle, below the shrine and above it
      K.ribs(ST, 1.2, RIB.y, 0.5).prism(
        [
          [0, 170],
          [0, 26],
          [YT + 0.4, 26],
        ],
        -3.5,
        3.5
      );
      K.prism(
        [
          [YT, -6],
          [35.4, -6],
          [77.4, -92],
          [72, -92],
        ],
        -3.5,
        3.5
      );
      // the shrine
      const b = box(0, 2, 28, 28);
      LMK.mass(K, b, YT, YT + 9, ST);
      B.band(K, b, YT + 9, 1, 0xf4eeda, 0.5);
      for (const s of 'flr')
        B.face(K, b, s, W =>
          B.row(-W / 2 + 1.5, W / 2 - 1.5, 6, x => LMK.hole(K, x, YT + 1, 2.8, 6.4, 'pointed', 0.15, 0x8a6f5c))
        );
      B.turned(
        K,
        0,
        2,
        YT + 10,
        [
          [10, 0],
          [10, 5.2],
          [10.5, 5.4],
          [10.5, 6],
        ],
        8,
        ST,
        { facet: true, caps: 'front' }
      );
      drumWins(K, 0, 2, YT + 11, 10 * Math.cos(Math.PI / 8), 8, 1.6, 3.2, { a0: 0 });
      LMK.drum(K, 0, 2, YT + 16, 7.4, 10.4, 18, 0xf2ecd8);
      drumWins(K, 0, 2, YT + 17.4, 7.4, 18, 1.1, 6.6);
      K.ink(0xd9a83a, KIND.metal);
      B.turned(
        K,
        0,
        2,
        YT + 26.4,
        [
          [7.4, 0],
          [7.9, 1.4],
          [7.6, 4.2],
          [6, 7.2],
          [3.4, 9.3],
          [0.9, 10.3],
          [0, 10.6],
        ],
        18,
        null,
        { caps: 'none' }
      );
      K.cyl([0, YT + 36.8, 2], [0, YT + 40, 2], 0.3, 0.06, 5, false);
    },
  });

  /* the Kingdom Centre, Riyadh: 302 m; a tower of glass whose plan is a lens some 84 m long, the top third cut
     open in an inverted arch and closed across the top by a bridge 300 m up; the mall at its foot */
  LMK.def('riyadh', {
    city: 'Riyadh|SA',
    title: 'the Kingdom Centre',
    h: 302,
    w: 150.6,
    budget: 5000,
    build: K => {
      const ST = 0xa9bccb,
        TINT = 0x34556e,
        A = 42,
        BZ = 20,
        YO = 182,
        YT = 302,
        pod = [-75, 75, -32, 30];
      const zc = x => BZ * (1 - (x / A) ** 2),
        xo = y => (A - 5) * Math.sqrt(Math.max(0, y - YO) / (YT - YO));
      /* the lens between x0 and x1 at the height y, the cut closing it */
      const lens = (x0, x1, y, n) => {
        const f = Array.from({ length: n + 1 }, (_, i) => x0 + ((x1 - x0) * i) / n);
        return { pts: [...f.map(x => [x, y, zc(x)]), ...f.reverse().map(x => [x, y, -zc(x)])] };
      };
      LMK.mass(K, pod, 0, 15, 0xc9c4b8);
      LMK.curtain(K, pod, 'flr', 2, 13, 18, 5.5, { tint: TINT, side: 8, off: 0.3 });
      K.ink(ST).loft([lens(-A, A, 0, 10), lens(-A, A, YO, 10)], { crease: 30 });
      const ys = Array.from({ length: 11 }, (_, i) => YO + ((YT - YO) * i) / 10);
      for (const s of [-1, 1])
        K.ink(ST).loft(
          ys.map(y => lens(s * xo(y), s * A, y, 5)),
          { crease: 30, caps: 'front' }
        );
      // the bridge across the top
      K.ink(0x8fa2b2, KIND.metal).slab(-37.6, 37.6, 293, 300, -3.4, 3.4);
      const pt = (u, y) => {
        const x = -A + 2 * A * u;
        return [x, y, zc(x)];
      };
      panes(K, pt, 0.03, 0.97, 12, 17, YO, 13.8, [0, 0, 1], { tint: TINT, pw: 0.84, gap: 0.16 });
      panes(K, pt, 0.03, 0.97, 12, YO, 292, 13.8, [0, 0, 1], {
        tint: TINT,
        pw: 0.84,
        gap: 0.16,
        keep: (u, ya, yb) => Math.abs(-A + 2 * A * u) - 3.4 > xo(yb),
      });
    },
  });

  /* the Abraj Al-Bait, Makkah: the clock tower 601 m to the tip of its crescent — clock faces 43 m across some
     425 m up, a spire over them —, six towers of 240 to 279 m about it, on a podium of fifteen storeys */
  LMK.def('makkah', {
    city: 'Makkah|SA',
    title: 'the Abraj Al-Bait',
    h: 601,
    w: 301,
    budget: 6000,
    build: K => {
      const S = 0xcdbb9c,
        S2 = 0xb9a686,
        DK = 0x2f3a34,
        TINT = 0x3a352c,
        GD = 0xcfa84a,
        YP = 70,
        pod = [-150, 150, -70, 75],
        G = { tint: TINT, off: 0.5, pw: 0.62, gap: 0.3 };
      LMK.mass(K, pod, 0, YP, S2);
      LMK.curtain(K, pod, 'flr', 6, YP - 4, 26, 12, { ...G, side: 12 });
      /* one of the six: its shaft, an attic set back, a low roof */
      const tower = (x, z, w, h) => {
        const b = box(x, z, w, w);
        LMK.mass(K, b, YP, h - 16, S);
        LMK.curtain(K, b, x < 0 ? 'fl' : 'fr', YP + 6, h - 22, 4, 14, G);
        B.band(K, b, h - 17, 2, S2, 1);
        LMK.mass(K, box(x, z, w - 8, w - 8), h - 16, h - 6, S2);
        LMK.pyramid(K, x, z, h - 6, w - 4, 6, 0x8a7d66);
      };
      for (const s of [-1, 1]) {
        tower(s * 66, -30, 50, 279);
        tower(s * 122, 38, 50, 240);
        tower(s * 72, 42, 46, 260);
      }
      // the clock tower
      const t = box(0, -5, 62, 62),
        c = box(0, -5, 67, 67);
      LMK.mass(K, t, YP, 392, S);
      LMK.curtain(K, t, 'flr', YP + 8, 384, 5, 15, G);
      B.band(K, t, 388, 6, S2, 5);
      LMK.mass(K, c, 394, 456, S);
      for (const s of 'flr')
        B.face(K, c, s, () => {
          K.ink(DK).circ(0, 425, 24.5, 0.5, 24);
          K.lampInk(0xf4f6ee, LAMP.night, 1.2).circ(0, 425, 21.5, 1, 24);
          K.ink(0x1c2420);
          K.at([0, 425, 1.5, 0, 0.9], () => K.rect(-1, -2, 1, 13, 0));
          K.at([0, 425, 1.5, 0, -1.9], () => K.rect(-0.8, -2, 0.8, 18, 0));
          K.lampInk(0x4fd08a, LAMP.night, 1).rect(-22, 450.5, 22, 454.5, 0.5);
        });
      LMK.mass(K, box(0, -5, 56, 56), 456, 470, S2);
      LMK.mass(K, box(0, -5, 42, 42), 470, 486, S, { t: [5, 5] });
      LMK.mass(K, box(0, -5, 24, 24), 486, 562, GD, { t: [9, 9] });
      K.ink(GD, KIND.metal).cyl([0, 562, -5], [0, 583, -5], 2, 1.2, 6, false);
      // the crescent, its horns up
      const CY = 592.8;
      K.loft(
        Array.from({ length: 17 }, (_, i) => {
          const a = ((132.1 + (275.8 * i) / 16) * Math.PI) / 180,
            e = ((144.95 + (250.1 * i) / 16) * Math.PI) / 180;
          const o = [11 * Math.cos(a), CY + 11 * Math.sin(a)],
            n = [9 * Math.cos(e), CY + 3 + 9 * Math.sin(e)];
          return {
            pts: [
              [o[0], o[1], -4],
              [o[0], o[1], -6],
              [n[0], n[1], -6],
              [n[0], n[1], -4],
            ],
          };
        }),
        { crease: 30 }
      );
    },
  });

  /* the Prophet's Mosque, Madinah: a vast hall some 13 m high under sliding domes, ten minarets — the six of the
     newest part 105 m —, the old mosque in the middle of its south side with the Green Dome over the Prophet's
     tomb; the great umbrellas of the court either side */
  LMK.def('madinah', {
    city: 'Madinah|SA',
    title: "the Prophet's Mosque",
    h: 105,
    w: 394,
    budget: 7000,
    build: K => {
      const S = 0xe4d8c0,
        S2 = 0xcdbd9f,
        OLD = 0xcfae8a,
        DK = 0x5e4f3c,
        GRN = 0x3d9160,
        b = [-140, 140, -110, 60],
        o = [-50, 50, 56, 76];
      LMK.mass(K, b, 0, 13, S);
      B.band(K, b, 13, 1.4, S2, 0.4);
      B.band(K, b, 0, 1.6, 0x9d9488, 0.2);
      B.face(K, b, 'f', W =>
        B.row(-W / 2 + 5, W / 2 - 5, 30, x => {
          if (Math.abs(x) > 52) LMK.hole(K, x, 2, 4.6, 8.4, 'pointed', 0.15, DK);
        })
      );
      for (const s of 'lr')
        B.face(K, b, s, W => B.row(-W / 2 + 5, W / 2 - 5, 18, x => LMK.hole(K, x, 2, 4.6, 8.4, 'pointed', 0.15, DK)));
      // the sliding domes on their square feet
      for (const x of [-112, -78, 78, 112])
        for (const z of [-50, -10, 30]) {
          LMK.mass(K, box(x, z, 18, 18), 14.4, 16.4, S2);
          LMK.dome(K, x, z, 16.4, 7.4, 5, 8, 0xc9d3d0, { m: 3 });
        }
      // the old mosque: darker stone, rows of small domes, the Green Dome and the silver one beside it
      LMK.mass(K, o, 0, 11.5, OLD);
      B.band(K, o, 11.5, 0.9, S, 0.3);
      B.face(K, o, 'f', W => B.row(-W / 2 + 3, W / 2 - 3, 11, x => LMK.hole(K, x, 1.5, 3.4, 6.6, 'pointed', 0.15, DK)));
      B.row(-46, 22, 9, x => LMK.dome(K, x, 66, 12.4, 2.8, 2.2, 6, 0x9aa29e, { m: 3 }));
      LMK.mass(K, box(34, 64, 16, 16), 11.5, 18, OLD);
      LMK.drum(K, 34, 64, 18, 6.8, 2.6, 12, 0xd8d2c0);
      B.turned(
        K,
        34,
        64,
        20.6,
        [
          [6.8, 0],
          [6.9, 2],
          [6.2, 4.6],
          [4.6, 6.8],
          [2.2, 8.4],
          [0, 9],
        ],
        12,
        GRN,
        { caps: 'none' }
      );
      K.ink(GOLD, KIND.metal).cyl([34, 29.4, 64], [34, 32.5, 64], 0.3, 0.06, 4, false);
      LMK.drum(K, 14, 68, 12.4, 4, 2, 10, 0xd8d2c0);
      LMK.dome(K, 14, 68, 14.4, 4, 4.4, 10, 0xb9c0c0, { m: 4 });
      // the minarets: the new part's six, the first enlargement's two, the old mosque's two
      for (const s of [-1, 1]) {
        minar(K, s * 136.5, 56.5, 0, 105, S, { trim: S2 });
        minar(K, s * 136.5, -106.5, 0, 105, S, { trim: S2 });
        minar(K, s * 22, -106.5, 0, 105, S, { trim: S2 });
        minar(K, s * 60, -34, 0, 72, S, { trim: S2 });
      }
      minar(K, 47, 73, 0, 68, 0xe8dfcc, { trim: OLD, w: 5.4 });
      minar(K, -47, 73, 0, 60, 0xe8dfcc, { trim: OLD, w: 5.2 });
      // the umbrellas of the court: a canopy 25 m square on a post
      for (const s of [-1, 1])
        for (const x of [159, 184])
          for (const z of [-68, -36, -4, 28]) {
            K.ink(0xe6e0d0).cyl([s * x, 0, z], [s * x, 15, z], 0.9, 0.7, 6, false);
            B.turned(
              K,
              s * x,
              z,
              14,
              [
                [1.2, 0],
                [12.4 * Math.SQRT2, 7],
              ],
              4,
              0xf2eee2,
              { facet: true, caps: 'front' }
            );
          }
    },
  });

  /* the Sheikh Zayed Grand Mosque, Abu Dhabi: white marble, 290 m wide on a plinth of 9 m; the great dome 32.8 m
     across, its finial 85 m up, between two lesser ones over the prayer hall; the court's arcades under rows of
     small domes; a minaret of 107 m at each corner of the court */
  LMK.def('abu-dhabi', {
    city: 'Abu Dhabi|AE',
    title: 'the Sheikh Zayed Grand Mosque',
    h: 107,
    w: 300,
    budget: 7000,
    build: K => {
      const WH = 0xf3f0e8,
        SH = 0xdedacd,
        DKS = 0x8d897e,
        Y = 9;
      const small = (x, z, y, r) =>
        B.turned(
          K,
          x,
          z,
          y,
          [
            [r * 0.8, 0],
            [r * 0.8, r * 0.4],
            [r, r * 0.85],
            [r * 0.7, r * 1.5],
            [0, r * 2],
          ],
          6,
          WH,
          { caps: 'none' }
        );
      const great = (x, z, y, r, hd, hh) => {
        LMK.drum(K, x, z, y, r, hd, 20, WH);
        drumWins(K, x, z, y + hd * 0.25, r, 20, r * 0.14, hd * 0.55);
        B.turned(K, x, z, y + hd, bulb(r * 1.06, hh), 20, WH);
        K.ink(GOLD, KIND.metal).cyl([x, y + hd + hh - 0.5, z], [x, y + hd + hh * 1.2, z], r * 0.05, r * 0.01, 5, false);
      };
      LMK.mass(K, [-150, 150, -78, 180], 0, Y, SH, { t: [5, 5] });
      // the court's arcades and the domes over them
      const fr = [-136, 136, 150, 170];
      LMK.mass(K, fr, Y, Y + 15, WH);
      B.band(K, fr, Y + 15, 1, SH, 0.4);
      B.face(K, fr, 'f', W =>
        B.row(-W / 2 + 4, W / 2 - 4, 24, (x, i) => {
          if (i < 11 || i > 12) LMK.hole(K, x, Y + 1, 6.4, 11.4, 'pointed', 0.15, DKS);
        })
      );
      B.row(-132, 132, 16, (x, i) => {
        if (i < 7 || i > 8) small(x, 160, Y + 16, 4.2);
      });
      for (const s of [-1, 1]) {
        const a = s < 0 ? [-136, -116, 0, 150] : [116, 136, 0, 150];
        LMK.mass(K, a, Y, Y + 15, WH);
        B.band(K, a, Y + 15, 1, SH, 0.4);
        for (const f of 'lr')
          B.face(K, a, f, W =>
            B.row(-W / 2 + 3, W / 2 - 3, 13, x => LMK.hole(K, x, Y + 1, 6.4, 11.4, 'pointed', 0.15, DKS))
          );
        B.row(6, 144, 9, z => small(s * 126, z, Y + 16, 4.2));
      }
      // the gate in the middle of the front, three domes on it
      const g = box(0, 162, 40, 26);
      LMK.mass(K, g, Y, Y + 24, WH);
      B.band(K, g, Y + 24, 1, SH, 0.4);
      B.face(K, g, 'f', () => LMK.hole(K, 0, Y + 1, 12, 19, 'pointed', 0.15, DKS));
      great(0, 162, Y + 25, 7.4, 3, 10);
      for (const s of [-1, 1]) small(s * 14, 162, Y + 25, 4.4);
      // the prayer hall and its wings, the three great domes
      const hall = [-136, 136, -66, 0],
        mid = [-62, 62, -62, 4];
      LMK.mass(K, hall, Y, Y + 20, WH);
      B.band(K, hall, Y + 20, 1, SH, 0.4);
      LMK.mass(K, mid, Y, Y + 30, WH);
      B.band(K, mid, Y + 30, 1.2, SH, 0.5);
      B.face(K, hall, 'f', W =>
        B.row(-W / 2 + 4, W / 2 - 4, 24, x => {
          if (Math.abs(x) > 64) LMK.hole(K, x, Y + 1, 6.4, 13, 'pointed', 0.15, DKS);
        })
      );
      B.face(K, mid, 'f', W =>
        B.row(-W / 2 + 4, W / 2 - 4, 7, x => LMK.hole(K, x, Y + 1, 9, 21, 'pointed', 0.15, DKS))
      );
      great(0, -30, Y + 31, 16.4, 13, 26.4);
      for (const s of [-1, 1]) {
        great(s * 42, -30, Y + 31, 10.6, 8, 16.6);
        great(s * 100, -33, Y + 21, 8, 4, 12);
        small(s * 76, -10, Y + 21, 4.4);
        small(s * 124, -10, Y + 21, 4.4);
      }
      for (const s of [-1, 1]) for (const z of [163, -3]) minar(K, s * 143, z, 0, 107, WH, { cap: 0xe2c46a });
    },
  });

  /* the Museum of Islamic Art, Doha (I. M. Pei): cream limestone on a terrace, 49 m to the top of its tower. A
     body some 70 m a side, its corners stepped in, a bastion at each; over it an eight-sided storey, a square one,
     a square one turned 45° and the tower, 20 m a side, set straight again — its faces carry two narrow windows
     under an arched lid, the "eyes"; a tall arched porch, the causeway to it between two rows of palms; to the
     east the lower wing behind the arcade of its court. The storeys' sizes are judged from photographs */
  LMK.def('doha', {
    city: 'Doha|QA',
    title: 'the Museum of Islamic Art',
    h: 49,
    w: 146,
    build: K => {
      const C = 0xeee4cc,
        C2 = 0xdfd2b4,
        C3 = 0xcfc1a2,
        SH = 0x8f846d,
        DK = 0x4b4439,
        GR = 0x4f7d3e,
        TR = 0x8c7659,
        A8 = Math.cos(Math.PI / 8),
        t = box(0, 0, 20, 20);
      // (the museum's middle stands 24 m west of the model's: the wing reaches out to the east)
      K.at([-24, 0, 0], () => {
        // the terrace, the causeway and its palms
        LMK.mass(K, [-49, 49, -45, 45], 0, 3, C3);
        LMK.mass(K, [-12, 12, 45, 113], 0, 2.6, C3);
        for (const s of [-1, 1])
          B.row(51, 112, 8, z => {
            K.ink(TR).cyl([s * 10, 2.6, z], [s * 10, 11.4, z], 0.5, 0.32, 5, false);
            B.turned(
              K,
              s * 10,
              z,
              10.2,
              [
                [3.7, 0],
                [2.9, 1.5],
                [0.02, 2.8],
              ],
              6,
              GR,
              { facet: true }
            );
          });
        // the body: a square with its corners stepped in, a bastion at each corner, low blocks before the front
        LMK.mass(K, [-42, 42, -27, 27], 0, 12, C);
        LMK.mass(K, [-27, 27, -42, 42], 0, 13.5, C);
        LMK.mass(K, box(0, 0, 70, 70), 0, 16, C);
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) LMK.mass(K, box(sx * 31, sz * 31, 14, 14), 0, 20.5, C2);
          LMK.mass(K, box(sx * 17.5, 40, 11, 8), 0, 17, C2);
          LMK.mass(K, box(sx * 38, 0, 12, 22), 0, 15, C2);
        }
        // the storeys over it, each turned against the one under it
        B.turned(
          K,
          0,
          0,
          16,
          [
            [30 / A8, 0],
            [30 / A8, 7],
          ],
          8,
          C,
          { facet: true, caps: 'front' }
        );
        LMK.mass(K, box(0, 0, 42, 42), 23, 30, C);
        B.turned(
          K,
          0,
          0,
          30,
          [
            [20.5, 0],
            [20.5, 7],
          ],
          4,
          C2,
          { facet: true, turn: 0, caps: 'front' }
        );
        LMK.mass(K, t, 37, 49, C);
        // the eyes: a lid's arch of shade, two narrow windows under it and the pier between them
        for (const s of 'flr')
          B.face(K, t, s, () => {
            K.ink(SH).poly(
              [
                [-8.3, 42],
                [8.3, 42],
                ...Array.from({ length: 9 }, (_, i) => [
                  8.3 * Math.cos(((i + 1) * Math.PI) / 10),
                  42 + 5.2 * Math.sin(((i + 1) * Math.PI) / 10),
                ]),
              ],
              0.15
            );
            for (const u of [-1, 1]) K.glass(GLASS.room, 42).rect(u * 4 - 2.8, 42.5, u * 4 + 2.8, 44.3, 0.3);
          });
        // the porch: two piers, an arch between them, the shade and the door behind it
        for (const s of [-1, 1]) K.ink(C).slab(s * 7.8 - 2.4, s * 7.8 + 2.4, 0, 22, 42, 48, { skip: '-y' });
        LMK.archway(K, -5.4, 5.4, 42, 48, 13.5, 18.9, 22, C);
        K.ink(DK).quadO([-5.4, 2.6, 42.2], [5.4, 2.6, 42.2], [5.4, 18.9, 42.2], [-5.4, 18.9, 42.2], [0, 0, 1]);
        K.glass(GLASS.room, 3).quadO([-3, 2.6, 42.5], [3, 2.6, 42.5], [3, 9.6, 42.5], [-3, 9.6, 42.5], [0, 0, 1]);
        // the wing east of it: its terrace, the block, the arcade before its court
        const ar = [47, 94, 26, 32];
        LMK.mass(K, [47, 97, -40, 36], 0, 3, C3);
        LMK.mass(K, [56, 94, -36, 14], 0, 13, C);
        LMK.mass(K, [63, 89, -30, 8], 13, 17.5, C2);
        LMK.mass(K, ar, 0, 12, C);
        B.face(K, ar, 'f', W =>
          B.row(-W / 2 + 2.5, W / 2 - 2.5, 7, x => LMK.hole(K, x, 3.3, 4.2, 7, 'round', 0.15, DK))
        );
        K.ink(C2).slab(90, 94, 0, 12, 14, 26, { skip: '-y' });
      });
    },
  });

  /* the Kuwait Towers, Kuwait City: three slim cones of white concrete — the main tower 187 m with two spheres
     (the greater some 82 m up, the lesser at 123 m), the water tower 147 m with one, a bare needle of 113 m —,
     the spheres clad in discs of blue, green and grey enamel */
  LMK.def('hawalli', {
    city: 'Ḩawallī|KW',
    title: 'the Kuwait Towers',
    h: 187,
    w: 125,
    build: K => {
      const CO = 0xe9e6dc,
        BL = [0x3f86b4, 0x57aab8, 0x2f6a9a];
      const ball = (x, y, z, r, n, m) =>
        K.loft(
          Array.from({ length: m + 1 }, (_, i) => {
            const a = -Math.PI / 2 + (i / m) * Math.PI,
              q = Math.max(0.02, r * Math.cos(a));
            return {
              pts: Array.from({ length: n }, (_, j) => [
                x + q * Math.cos((j / n) * TAU),
                y + r * Math.sin(a),
                z + q * Math.sin((j / n) * TAU),
              ]),
            };
          }),
          { crease: 40, cell: (i, j) => void K.ink(BL[(i * 2 + j) % 3]) }
        );
      B.turned(
        K,
        10,
        -10,
        0,
        [
          [9.5, 0],
          [7.6, 40],
          [6, 82],
          [4.6, 123],
          [2.6, 160],
          [0.02, 187],
        ],
        14,
        CO,
        { caps: 'none' }
      );
      ball(10, 84, -10, 16, 20, 10);
      ball(10, 122, -10, 9.6, 16, 8);
      B.turned(
        K,
        -46,
        16,
        0,
        [
          [8, 0],
          [6.2, 40],
          [4.6, 80],
          [2.4, 120],
          [0.02, 147],
        ],
        12,
        CO,
        { caps: 'none' }
      );
      ball(-46, 72, 16, 15.5, 20, 10);
      B.turned(
        K,
        58,
        18,
        0,
        [
          [4.5, 0],
          [3, 50],
          [1.6, 90],
          [0.02, 113],
        ],
        10,
        CO,
        { caps: 'none' }
      );
      B.turned(
        K,
        58,
        18,
        26,
        [
          [3.9, 0],
          [5.6, 0.8],
          [5.6, 2.6],
          [3.7, 3.2],
        ],
        10,
        0xcfccc2,
        { caps: 'none' }
      );
    },
  });

  /* the Bahrain World Trade Center, Manama: two towers of 240 m shaped like sails, set at an angle to funnel the
     sea wind between them, and three bridges that each carry a wind turbine 29 m across */
  LMK.def('al-muharraq', {
    city: 'Al Muharraq|BH',
    title: 'the Bahrain World Trade Center',
    h: 240,
    w: 132.6,
    budget: 5000,
    build: K => {
      const ST = 0xdfe5e6,
        TINT = 0x2c6170,
        WHT = 0xf0f1ee,
        H = 240,
        G = 16,
        AN = 0.44;
      const len = y => 46 * (1 - (y / H) ** 2.1) + 0.5,
        half = (x, y) => {
          const l = len(y);
          return 0.62 * l * (x / l) * (1 - x / l) + 0.02;
        };
      const ys = Array.from({ length: 11 }, (_, i) => (H * i) / 10);
      LMK.mass(K, [-66, 66, -24, 36], 0, 12, WHT);
      LMK.curtain(K, [-66, 66, -24, 36], 'flr', 1.5, 10.5, 20, 4.5, { tint: TINT, side: 8, off: 0.3 });
      for (const s of [-1, 1])
        K.at(new THREE.Matrix4().makeScale(s, 1, 1), () =>
          K.at([G, 0, 0, -AN], () => {
            K.ink(ST).loft(
              ys.map(y => {
                const f = Array.from({ length: 7 }, (_, i) => (len(y) * i) / 6);
                return { pts: [...f.map(x => [x, y, half(x, y)]), ...f.reverse().map(x => [x, y, -half(x, y)])] };
              }),
              { crease: 35 }
            );
            panes(K, (u, y) => [len(y) * u, y, half(len(y) * u, y)], 0.05, 0.95, 5, 14, 226, 11.8, [0, 0, 1], {
              tint: TINT,
              pw: 0.9,
              gap: 0.32,
              keep: (u, ya, yb) => len(yb) > 9,
            });
          })
        );
      // the bridges and their turbines
      [60, 98, 136].forEach((y, k) => {
        K.ink(WHT).slab(-G - 1.5, G + 1.5, y - 2.4, y + 1.2, -2.2, 2.2);
        K.ink(0xd8dcdc).cyl([0, y + 1.5, -1], [0, y + 1.5, 4.6], 1.5, 1, 8);
        for (let i = 0; i < 3; i++) {
          const a = Math.PI / 2 + k * 0.7 + (i * TAU) / 3;
          K.ink(WHT).cyl([0, y + 1.5, 4], [14.5 * Math.cos(a), y + 1.5 + 14.5 * Math.sin(a), 4], 0.9, 0.22, 4, true);
        }
      });
    },
  });

  /* the Sultan Qaboos Grand Mosque, Muscat: of pale sandstone; the square prayer hall, 74.4 m a side, under a
     dome of gilded fretwork 50 m high; the main minaret 91.5 m, four of 45.5 m at the corners of the arcaded
     walks round it */
  LMK.def('muscat', {
    city: 'Muscat|OM',
    title: 'the Sultan Qaboos Grand Mosque',
    h: 91.5,
    w: 240,
    budget: 6000,
    build: K => {
      const S = 0xdfcba8,
        S2 = 0xcdb892,
        L = 0xecdfc4,
        DK = 0x7d6c54,
        Y = 3,
        hall = box(0, -14, 74.4, 74.4),
        q = box(0, -14, 31, 31);
      LMK.mass(K, [-120, 120, -80, 80], 0, Y, S2);
      // the walks round the court: arcades in front and down the sides, a gate in the middle
      const fr = [-116, 116, 62, 76];
      LMK.mass(K, fr, Y, Y + 11, S);
      B.band(K, fr, Y + 11, 0.8, L, 0.3);
      B.face(K, fr, 'f', W =>
        B.row(-W / 2 + 4, W / 2 - 4, 28, (x, i) => {
          if (i < 13 || i > 14) LMK.hole(K, x, Y + 1, 4.4, 7.6, 'pointed', 0.15, DK);
        })
      );
      for (const s of [-1, 1]) {
        const a = s < 0 ? [-116, -104, -76, 62] : [104, 116, -76, 62];
        LMK.mass(K, a, Y, Y + 11, S);
        B.band(K, a, Y + 11, 0.8, L, 0.3);
        B.face(K, a, s < 0 ? 'l' : 'r', W =>
          B.row(-W / 2 + 4, W / 2 - 4, 16, x => LMK.hole(K, x, Y + 1, 4.4, 7.6, 'pointed', 0.15, DK))
        );
      }
      const g = box(0, 70, 24, 18);
      LMK.mass(K, g, Y, Y + 18, S);
      B.band(K, g, Y + 18, 1, L, 0.4);
      B.merlons(K, g, Y + 19, L, { w: 1, h: 1.3, point: true });
      B.face(K, g, 'f', () => LMK.hole(K, 0, Y, 9, 14, 'pointed', 0.15, DK));
      // the prayer hall: tall niches with a window in each, a parapet of merlons
      LMK.mass(K, hall, Y, Y + 19, S);
      B.band(K, hall, Y + 19, 1, L, 0.4);
      B.merlons(K, hall, Y + 20, L, { w: 1.2, h: 1.5, point: true });
      for (const s of 'flr')
        B.face(K, hall, s, W =>
          B.row(-W / 2 + 3, W / 2 - 3, 7, x => {
            K.ink(S2).poly(B.outline(x, Y + 1.5, 6.4, 15, 'pointed'), 0.15);
            B.win(K, x, Y + 4, 2.6, 9, { arch: 'pointed', off: 0.3 });
          })
        );
      // the square lantern and the dome
      LMK.mass(K, q, Y + 19, Y + 30, S);
      B.band(K, q, Y + 30, 1, L, 0.4);
      wins(K, q, 'flr', Y + 21.5, Y + 29, 1, 5, 2.4, 6.4, { arch: 'pointed' });
      for (const x of [-15.5, 15.5])
        for (const z of [-15.5, 15.5]) {
          LMK.drum(K, x, -14 + z, Y + 30, 1.5, 4, 6, S);
          LMK.dome(K, x, -14 + z, Y + 34, 1.8, 2, 6, L, { m: 3 });
        }
      B.turned(
        K,
        0,
        -14,
        Y + 31,
        [
          [12.6, 0],
          [12.9, 2.6],
          [12, 7],
          [9.8, 11],
          [6.4, 14],
          [2.8, 15.8],
          [0, 16.4],
        ],
        20,
        [0xc79d48, 1.5, RIB.y, 0.7],
        { caps: 'none' }
      );
      K.ink(GOLD, KIND.metal).cyl([0, Y + 47.2, -14], [0, Y + 50.5, -14], 0.3, 0.06, 5, false);
      // the minarets
      minar(K, -58, 69, Y, 88.5, S, { trim: L, cap: L });
      for (const x of [-110, 110]) for (const z of [69, -70]) minar(K, x, z, Y, 42.5, S, { trim: L, cap: L });
    },
  });

  /* the tower houses of the Old City of Sana'a: five to eight storeys, 20 to 33 m, of dark stone below and burnt
     brick above, a white frieze of gypsum at every floor, white round-headed windows, white parapets; the brick
     minaret of a mosque among them */
  LMK.def('sanaa', {
    city: 'Sanaa|YE',
    title: "the tower houses of Old Sana'a",
    h: 38,
    w: 112,
    budget: 6500,
    build: K => {
      const BR = [0x9c6a48, 0x8a5c3e, 0xa87652, 0x93603f],
        WHT = 0xf1ede2,
        STN = 0x82786a,
        FH = 3.5,
        Y0 = 4.5;
      /* a house w × d of n storeys over its stone foot; `from`: the lowest storey that gets windows */
      const house = (x, z, w, d, n, i, from, cols) => {
        const b = box(x, z, w, d),
          top = Y0 + n * FH;
        LMK.mass(K, b, 0, Y0, STN);
        LMK.mass(K, b, Y0, top, [BR[i % 4], 0.4, RIB.y, 0.3]);
        for (let f = Math.max(1, from); f < n; f++) B.band(K, b, Y0 + f * FH - 0.3, 0.55, WHT, 0.16);
        B.band(K, b, top, 1.1, WHT, 0.12);
        B.merlons(K, b, top + 1.1, WHT, { w: 0.7, h: 0.8 });
        B.face(K, b, 'f', W => {
          for (let f = from; f < n; f++)
            B.row(-W / 2 + 0.7, W / 2 - 0.7, cols, u =>
              B.win(
                K,
                u,
                Y0 + f * FH + 0.75,
                1.15,
                2.1,
                f >= n - 2 ? { arch: 'round', frame: WHT, fw: 0.32, off: 0.15 } : { frame: WHT, fw: 0.24, off: 0.15 }
              )
            );
          if (!from) LMK.hole(K, 0, 0, 1.8, 3.2, 'round', 0.15, 0x4a3a2c);
        });
        B.face(K, b, 'r', W => {
          for (let f = Math.max(from, n - 3); f < n; f++)
            B.row(-W / 2 + 1, W / 2 - 1, 2, u =>
              B.win(K, u, Y0 + f * FH + 0.75, 1, 1.9, { frame: WHT, fw: 0.22, off: 0.15 })
            );
        });
      };
      [
        [-49.6, 12.4, 5],
        [-36.2, 11.6, 6],
        [-22.8, 12.6, 4],
        [-9.2, 11.8, 6],
        [4.2, 12.4, 5],
        [17.8, 11.6, 7],
        [31.2, 12.6, 5],
        [44.8, 11.6, 6],
        [50, 0, 0],
      ].forEach(([x, w, n], i) => {
        if (n) house(x, 6 + (i % 2) * 1.6, w, 11, n, i, 0, 3);
      });
      [
        [-43, 12.6, 8],
        [-29.6, 12, 7],
        [-15.8, 12.8, 8],
        [-2.4, 11.6, 7],
        [11, 12.4, 8],
        [38, 12.6, 8],
        [50.4, 11.2, 7],
      ].forEach(([x, w, n], i) => house(x, -8 - (i % 2) * 1.4, w, 11, n, i + 1, n - 3, 3));
      // the minaret: a square foot, a round shaft of patterned brick banded in white, a white cap
      LMK.mass(K, box(24.5, -10, 5.6, 5.6), 0, 13, [0xa9825e, 0.4, RIB.y, 0.3]);
      B.turned(
        K,
        24.5,
        -10,
        13,
        [
          [2.4, 0],
          [2.2, 15],
          [3.1, 15.6],
          [3.1, 16.8],
          [1.7, 16.9],
          [1.6, 21],
        ],
        10,
        [0xb08a66, 0.8, RIB.x, 0.6],
        { caps: 'none' }
      );
      for (const y of [17, 21, 25])
        B.turned(
          K,
          24.5,
          -10,
          y,
          [
            [2.5, 0],
            [2.5, 0.7],
          ],
          10,
          WHT,
          { caps: 'none' }
        );
      LMK.dome(K, 24.5, -10, 34, 1.8, 2.6, 10, WHT, { m: 4 });
      K.ink(GOLD, KIND.metal).cyl([24.5, 36.5, -10], [24.5, 38, -10], 0.1, 0.03, 4, false);
    },
  });
})();
