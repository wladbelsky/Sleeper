'use strict';
/* Landmarks: Germany, Austria, Switzerland; Central Europe and the Balkans. Churches whose towers stand side by
   side are turned a little about the upright, so that the camera sees the front and the long side at once. */
(() => {
  const B = BUILD,
    P = BUILD.P,
    TAU = Math.PI * 2,
    { wins, box, ring, mass, drum, cone, hole } = LMK,
    ink = (K, c) => (Array.isArray(c) ? K.ribs(...c) : K.ink(c));

  /* a pitched roof from the eaves at y, h high, its ridge along x: a gable (of `wall`) at each end, or the end
     hipped by ha (at x0) / hb (at x1) metres */
  function pitch(K, x0, x1, z0, z1, y, h, col, wall, ha = 0, hb = 0) {
    const zm = (z0 + z1) / 2;
    K.loft(
      [
        {
          pts: [
            [x0, y, z0],
            [x1, y, z0],
            [x1, y, z1],
            [x0, y, z1],
          ],
        },
        {
          pts: [
            [x0 + ha, y + h, zm],
            [x1 - hb, y + h, zm],
            [x1 - hb, y + h, zm],
            [x0 + ha, y + h, zm],
          ],
        },
      ],
      {
        caps: 'back',
        crease: 1,
        cell: (i, j) => void ink(K, (j === 1 && !hb) || (j === 3 && !ha) ? (wall ?? col) : col),
      }
    );
    return y + h;
  }
  /* the same, its ridge along z (ha at z0, hb at z1) */
  function pitchZ(K, x0, x1, z0, z1, y, h, col, wall, ha = 0, hb = 0) {
    const xm = (x0 + x1) / 2;
    K.loft(
      [
        {
          pts: [
            [x0, y, z0],
            [x1, y, z0],
            [x1, y, z1],
            [x0, y, z1],
          ],
        },
        {
          pts: [
            [xm, y + h, z0 + ha],
            [xm, y + h, z0 + ha],
            [xm, y + h, z1 - hb],
            [xm, y + h, z1 - hb],
          ],
        },
      ],
      {
        caps: 'back',
        crease: 1,
        cell: (i, j) => void ink(K, (j === 0 && !ha) || (j === 2 && !hb) ? (wall ?? col) : col),
      }
    );
    return y + h;
  }
  /* something on the side of a round or many-sided thing about (x, z): fn written in a frame at radius r, angle a
     (0: toward +x, π / 2: toward the camera), height y, looking outward */
  const out = (K, x, z, y, r, a, fn) => K.at([x + r * Math.cos(a), y, z + r * Math.sin(a), Math.PI / 2 - a], fn);
  /* a church whose front is at its −x end, turned by `a` so that the camera sees that front at the right and the
     long side beside it: mirrored (the front goes to +x), then turned toward the camera */
  const MIRROR = new THREE.Matrix4().makeScale(-1, 1, 1);
  const turnR = (K, x, z, a, fn) => K.at([x, 0, z, -a], () => K.at(MIRROR, fn));
  /* a crown of pinnacles round the top of box b (its front and both ends): n along x, m along z, each w square and
     h high */
  const crown = (K, b, y, n, m, w, h, col) => {
    const pin = (x, z) =>
      K.slab(x - w / 2, x + w / 2, y, y + h, z - w / 2, z + w / 2, { skip: '-y', t: [w * 0.4, w * 0.4] });
    ink(K, col);
    for (let i = 0; i < n; i++) pin(b[0] + w / 2 + ((b[1] - b[0] - w) * i) / (n - 1), b[3] - w / 2);
    for (let i = 1; i < m; i++)
      for (const x of [b[0] + w / 2, b[1] - w / 2]) pin(x, b[3] - w / 2 - ((b[3] - b[2] - w) * i) / (m - 1));
  };
  /* a cross on (x, y, z): h high, its arms across x */
  const cross = (K, x, y, z, h, col = 0xd9ae3c, t = 0.25) => {
    K.ink(col, KIND.metal).slab(x - t, x + t, y, y + h, z - t, z + t);
    K.slab(x - h * 0.3, x + h * 0.3, y + h * 0.62, y + h * 0.62 + 2 * t, z - t, z + t);
  };

  /* the Reichstag, Berlin: 137.4 × 93.9 m, the corner towers 40 m; the glass dome 38 m across and 23.5 m high, its
     top 47 m over the ground */
  LMK.def('berlin', {
    city: 'Berlin|DE',
    title: 'the Reichstag',
    h: 47,
    w: 138,
    budget: 6000,
    build: K => {
      const ST = 0xb5ac99,
        RU = [0xa49b88, 1.6, RIB.y, 0.5],
        LT = 0xc9c1af,
        DK = 0x8d8576,
        STEEL = 0xa9b1b6;
      const b = box(0, 0, 137.4, 93.9),
        zf = 46.95;
      B.walls(K, b, 0, 8, RU);
      B.walls(K, b, 8, 24, ST);
      B.band(K, b, 24, 1.6, LT, 0.3);
      B.walls(K, box(0, 0, 134, 90.5), 25.6, 27.6, ST);
      // the wings of the front: a rusticated ground floor, the tall windows of the main floor between half columns
      B.face(K, b, 'f', () => {
        for (const s of [-1, 1]) {
          B.row(s * 23.5, s * 48.5, 5, x => {
            B.win(K, x, 2, 2.4, 4.6, { arch: 'round', off: 0.15 });
            B.win(K, x, 10.5, 3, 10, { arch: 'round', frame: LT, fw: 0.6, off: 0.15 });
          });
          for (let i = 0; i < 6; i++)
            K.ink(LT).slab(s * (23.5 + 5 * i) - 0.55, s * (23.5 + 5 * i) + 0.55, 8, 24, 0, 0.7, { skip: '-y-z' });
        }
      });
      wins(K, b, 'lr', 10.5, 22, 1, 9, 3, 9, { arch: 'round', frame: LT, fw: 0.5, in: 22 });
      wins(K, b, 'lr', 2, 7, 1, 9, 2.4, 4.4, { arch: 'round', in: 22 });
      // the four corner towers
      for (const x of [-58.5, 58.5])
        for (const z of [-37, 37]) {
          const t = box(x, z, 20, 20),
            sd = (z > 0 ? 'f' : '') + (x < 0 ? 'l' : 'r');
          B.walls(K, t, 0, 8.2, RU);
          B.walls(K, t, 8.2, 34.6, ST);
          B.band(K, t, 24, 1.6, LT, 0.4);
          B.band(K, t, 34.6, 1.4, LT, 0.5);
          B.walls(K, box(x, z, 17.5, 17.5), 36, 39, ST);
          B.band(K, box(x, z, 17.5, 17.5), 39, 1, LT, 0.5);
          for (const dx of [-8.6, 8.6])
            for (const dz of [-8.6, 8.6])
              K.ink(LT).slab(x + dx - 1.2, x + dx + 1.2, 36, 39.6, z + dz - 1.2, z + dz + 1.2, { t: [0.7, 0.7] });
          wins(K, t, sd, 10.5, 22, 1, 2, 3, 9.5, { arch: 'round', frame: LT, fw: 0.5, in: 2 });
          wins(K, t, sd, 26.5, 34, 1, 3, 2.2, 5.6, { arch: 'round', in: 2 });
          wins(K, t, sd, 2, 7, 1, 2, 2.4, 4.4, { arch: 'round', in: 2 });
        }
      // the middle of the front: six columns under a pediment, the wide stairs up to them
      const m = box(0, 43, 46, 20),
        zp = 53;
      B.walls(K, m, 0, 8, RU);
      B.walls(K, m, 8, 28, ST);
      B.band(K, m, 28, 1.4, LT, 0.6);
      B.face(K, m, 'f', () => {
        for (const x of [-7, 0, 7]) hole(K, x, 8.4, 3.6, 12, 'round', 0.15, 0x4a443a);
        for (const x of [-18.5, 18.5]) B.win(K, x, 10.5, 3, 10, { arch: 'round', frame: LT, fw: 0.6, off: 0.15 });
      });
      K.ink(RU[0]).slab(-20.5, 20.5, 0, 8, zp, zp + 9.5, { skip: '-y' });
      K.ribs(DK, 1.4, RIB.z, 0.6).prism(
        [
          [0, zp + 9.5],
          [0, zp + 25],
          [8, zp + 9.5],
        ],
        -16,
        16
      );
      B.columns(K, [-17.5, -10.5, -3.5, 3.5, 10.5, 17.5], zp + 7.6, 8, 24, 1.15, LT, { n: 8 });
      K.ink(LT).slab(-20.5, 20.5, 24, 27, zp, zp + 9.2);
      K.ink(ST).poly(
        [
          [-21.5, 27],
          [21.5, 27],
          [0, 34.2],
        ],
        zp + 9.2
      );
      K.ink(DK).quadO([-21.5, 27, zp - 4], [-21.5, 27, zp + 9.5], [0, 34.5, zp + 9.5], [0, 34.5, zp - 4], [-1, 1, 0]);
      K.quadO([21.5, 27, zp - 4], [21.5, 27, zp + 9.5], [0, 34.5, zp + 9.5], [0, 34.5, zp - 4], [1, 1, 0]);
      K.ink(ST).poly(
        [
          [21.5, 27],
          [-21.5, 27],
          [0, 34.2],
        ].map(([x, y]) => [-x, y]),
        4 - zp
      );
      // the dome: bands of glass between steel hoops
      drum(K, 0, 0, 23.5, 20, 4.6, 24, STEEL);
      const prof = [];
      for (let i = 0; i <= 6; i++) {
        const a = (i / 6) * (Math.PI / 2) * 0.93;
        prof.push([19 * Math.cos(a), 22 * Math.sin(a)]);
        if (i < 6) {
          const c = ((i + 0.86) / 6) * (Math.PI / 2) * 0.93;
          prof.push([19 * Math.cos(c), 22 * Math.sin(c)]);
        }
      }
      K.loft(
        prof.map(([r, dy]) => ({
          pts: Array.from({ length: 24 }, (_, j) => [
            r * Math.cos((j / 24) * TAU),
            24.4 + dy,
            r * Math.sin((j / 24) * TAU),
          ]),
        })),
        { crease: 40, caps: 'front', cell: i => void (i % 2 ? K.ink(STEEL) : K.glass(GLASS.room, 24, 0x4f6a7e)) }
      );
      drum(K, 0, 0, 46, 3.4, 1, 12, STEEL);
    },
  });

  /* the Elbphilharmonie, Hamburg: a glass body with a roof of waves on the brick warehouse Kaispeicher A — the long
     south side 126 m, the east 85 m, the west tip 22 m; the warehouse 37 m, the roof 110 m at the tip and about 80
     at its lowest */
  LMK.def('hamburg', {
    city: 'Hamburg|DE',
    title: 'the Elbphilharmonie',
    h: 110,
    w: 126,
    build: K => {
      const BR = [0x8c4e3d, 2.2, RIB.y, 0.35],
        GL = 0xa4bccb,
        TINT = 0x4a687e,
        WH = 0xe6eaec;
      const SW = [-63, 28],
        SE = [63, 28],
        NE = [63, -57],
        NW = [-63, 6.4],
        NS = 20,
        NT = 8;
      const pl = (s, t) => {
        const ax = SW[0] + (SE[0] - SW[0]) * s,
          az = SW[1] + (SE[1] - SW[1]) * s,
          bx = NW[0] + (NE[0] - NW[0]) * s,
          bz = NW[1] + (NE[1] - NW[1]) * s;
        return [ax + (bx - ax) * t, az + (bz - az) * t];
      };
      /* a roof edge: peaks [[s, y], …] and the curve hanging between each two */
      const edge = (pk, s) => {
        let i = 0;
        while (i < pk.length - 2 && s > pk[i + 1][0]) i++;
        const u = (s - pk[i][0]) / (pk[i + 1][0] - pk[i][0]);
        return pk[i][1] + (pk[i + 1][1] - pk[i][1]) * u - 26 * (pk[i + 1][0] - pk[i][0]) * 4 * u * (1 - u);
      };
      const PS = [
          [0, 110],
          [0.25, 93],
          [0.55, 98],
          [0.8, 85],
          [1, 89],
        ],
        PN = [
          [0, 104],
          [0.35, 96],
          [0.7, 88],
          [1, 83],
        ];
      const Y = (s, t) => edge(PS, s) + (edge(PN, s) - edge(PS, s)) * t - 4 * Math.sin(Math.PI * t);
      const p3 = (s, t, y) => {
        const [x, z] = pl(s, t);
        return [x, y ?? Y(s, t), z];
      };
      // the warehouse and its small windows in rows
      ink(K, BR).loft(
        [0, 37].map(y => ({ pts: [SW, SE, NE, NW].map(([x, z]) => [x, y, z]) })),
        { caps: 'front', crease: 1 }
      );
      const grid = (n, w) => {
        for (let r = 0; r < 8; r++)
          for (let c = 0; c < n; c++) {
            const x = -w / 2 + (w * (c + 0.5)) / n,
              y = 4.5 + r * 4;
            K.glass(GLASS.room, y).rect(x - 0.7, y, x + 0.7, y + 1.7, 0.15);
          }
      };
      K.at([0, 0, 28], () => grid(22, 120));
      K.at([63, 0, -14.5, Math.PI / 2], () => grid(14, 80));
      K.at([-63, 0, 17.2, -Math.PI / 2], () => grid(4, 18));
      // the plaza between: a dark gap
      K.ink(0x3c4348).loft(
        [37, 41.2].map(y => ({
          pts: [
            [0.02, 0.03],
            [0.98, 0.03],
            [0.98, 0.97],
            [0.02, 0.9],
          ].map(([s, t]) => p3(s, t, y)),
        })),
        { crease: 1 }
      );
      // the glass body: walls whose tops follow the roof's waves, panes of two floors
      const wall = (n, at, o, panes) => {
        for (let i = 0; i < n; i++) {
          const a = at(i / n),
            c = at((i + 1) / n);
          K.ink(GL).quadO([a[0], 41, a[2]], [c[0], 41, c[2]], c, a, o);
          if (!panes) continue;
          const m = u => [a[0] + (c[0] - a[0]) * u + o[0] * 0.3, 0, a[2] + (c[2] - a[2]) * u + o[2] * 0.3],
            ya = a[1] + (c[1] - a[1]) * 0.08 - 0.9,
            yc = a[1] + (c[1] - a[1]) * 0.92 - 0.9,
            l = m(0.08),
            r = m(0.92);
          let y = 42;
          for (; y + 9 < Math.min(ya, yc); y += 6.6)
            K.glass(GLASS.room, y, TINT).quadO(
              [l[0], y, l[2]],
              [r[0], y, r[2]],
              [r[0], y + 5.8, r[2]],
              [l[0], y + 5.8, l[2]],
              o
            );
          K.glass(GLASS.room, y, TINT).quadO([l[0], y, l[2]], [r[0], y, r[2]], [r[0], yc, r[2]], [l[0], ya, l[2]], o);
        }
      };
      wall(NS, u => p3(u, 0), [0, 0, 1], true);
      wall(NT, u => p3(1, u), [1, 0, 0], true);
      wall(3, u => p3(0, u), [-1, 0, 0], true);
      wall(NS, u => p3(u, 1), [-0.4, 0, -1], false);
      K.ink(WH);
      for (let i = 0; i < NS; i++)
        for (let j = 0; j < NT; j++)
          K.quadO(
            p3(i / NS, j / NT),
            p3((i + 1) / NS, j / NT),
            p3((i + 1) / NS, (j + 1) / NT),
            p3(i / NS, (j + 1) / NT),
            [0, 1, 0]
          );
    },
  });

  /* the Frauenkirche, Munich: brick, 109 m long and 40 wide, the roof's ridge about 59 m; two towers of 98.6 m under
     green onion caps */
  LMK.def('munich', {
    city: 'Munich|DE',
    title: 'the Frauenkirche',
    h: 98.6,
    w: 96,
    build: K =>
      turnR(K, 2, 4, 0.9, () => {
        const BR = [0xa85c44, 1.5, RIB.y, 0.3],
          B2 = 0x8f4c38,
          RF = [0xb5563a, 1.6, RIB.y, 0.5],
          CU = 0x5f9a88,
          LT = 0xd9cfbd;
        const nv = [-42, 40, -20, 20];
        mass(K, nv, 0, 35, BR);
        pitch(K, -50, 40, -20.6, 20.6, 35, 24, RF, BR);
        drum(K, 40, 0, 0, 20, 35, 10, BR);
        cone(K, 40, 0, 35, 20.6, 24, 10, RF);
        wins(K, nv, 'f', 6, 33, 1, 10, 2.6, 24, { arch: 'pointed', frame: LT, fw: 0.4 });
        for (const a of [-0.4, -0.2, 0, 0.2, 0.4])
          out(K, 40, 0, 6, 19.1, a * Math.PI, () =>
            B.win(K, 0, 0, 2.6, 24, { arch: 'pointed', frame: LT, fw: 0.4, off: 0.15 })
          );
        // between the towers: the west door and window
        const c = [-53.5, -42, -6, 6];
        mass(K, c, 0, 51, BR);
        B.face(K, c, 'l', () => {
          hole(K, 0, 0, 4.4, 9, 'pointed', 0.15);
          B.win(K, 0, 16, 4, 20, { arch: 'pointed', frame: LT, fw: 0.4, off: 0.15 });
        });
        for (const s of [-1, 1]) {
          const x = -48,
            z = s * 12.9,
            t = box(x, z, 14, 14);
          mass(K, t, 0, 62, BR);
          for (const y of [19, 39, 59]) B.band(K, t, y, 1, B2, 0.3);
          for (const sd of s > 0 ? 'lf' : 'l')
            B.face(K, t, sd, () => {
              hole(K, 0, 25, 2.6, 9, 'pointed', 0.15);
              hole(K, 0, 42, 3, 10, 'pointed', 0.15);
              K.ink(0x2c3440).circ(0, 56.5, 2.5, 0.15, 12);
              K.ink(0xd8c27a).circ(0, 56.5, 2, 0.3, 12);
            });
          drum(K, x, z, 62, 7.2, 18, 8, BR, { facet: true });
          for (let i = 0; i < 8; i++) out(K, x, z, 66, 6.67, (i / 8) * TAU, () => hole(K, 0, 0, 2, 9, 'pointed', 0.15));

          LMK.turned(
            K,
            x,
            z,
            80,
            [
              [7.3, 0],
              [7.8, 1.6],
              [7.7, 4],
              [6.2, 8],
              [3.8, 11.2],
              [1.6, 12.6],
              [1.3, 13.6],
              [1.8, 14.6],
              [1.2, 16.2],
              [0, 18.6],
            ],
            12,
            CU
          );
        }
      }),
  });

  /* Cologne Cathedral: 144.6 m long, 86.3 m across the transept, the west front 61.5 m; the towers 157.2 m, the
     roof's ridge 61 m, the spirelet over the crossing 109 m */
  LMK.def('koln', {
    city: 'Köln|DE',
    title: 'Cologne Cathedral',
    h: 157.2,
    w: 131,
    budget: 8000,
    build: K =>
      turnR(K, -4, 6, 0.85, () => {
        const ST = [0x6f6a61, 2.4, RIB.y, 0.3],
          S2 = 0x8a857a,
          RF = 0x56605f,
          FR = 0x99948a,
          DKO = 0x2b2a28;
        const WN = { arch: 'pointed', frame: FR, fw: 0.45, off: 0.2 };
        // the high vessel from the towers to the apse, the aisles and the ambulatory round it
        mass(K, [-46, 56, -8, 8], 0, 44, ST);
        pitch(K, -72, 56, -8.6, 8.6, 44, 17, RF, ST);
        drum(K, 56, 0, 0, 8, 44, 10, ST);
        cone(K, 56, 0, 44, 8.6, 17, 10, RF);
        mass(K, [-46, 50, -22.5, 22.5], 0, 20, ST);
        K.ink(RF).slab(-46, 50, 20, 23.5, -22.5, 22.5, { t: [0, 11], skip: '-y' });
        drum(K, 50, 0, 0, 22.5, 20, 14, ST);
        LMK.turned(
          K,
          50,
          0,
          20,
          [
            [22.5, 0],
            [11.5, 3.5],
          ],
          14,
          RF,
          { caps: 'both' }
        );
        // the transept, its south front toward the camera
        const tr = [12, 32, -43, 43];
        mass(K, tr, 0, 44, ST);
        pitchZ(K, 11.4, 32.6, -43, 43, 44, 17, RF, ST);
        B.face(K, tr, 'f', () => {
          hole(K, 0, 0, 6, 11, 'pointed', 0.2, DKO);
          B.win(K, 0, 17, 9, 25, WN);
        });
        for (const x of [12, 32]) {
          mass(K, box(x, 43, 4.4, 4.4), 0, 52, ST);
          cone(K, x, 43, 52, 3, 14, 8, S2);
        }
        drum(K, 22, 0, 60, 2.8, 12, 8, RF);
        cone(K, 22, 0, 72, 3.4, 37, 8, RF);
        // windows, and the piers with their flying buttresses along the south side and round the apse
        wins(K, [-46, 12, -8, 8], 'f', 26.5, 43, 1, 7, 4.4, 15, WN);
        wins(K, [32, 56, -8, 8], 'f', 26.5, 43, 1, 3, 4.4, 15, WN);
        wins(K, [-46, 12, -22.5, 22.5], 'f', 4, 19, 1, 7, 4.2, 13, WN);
        wins(K, [32, 50, -22.5, 22.5], 'f', 4, 19, 1, 2, 4.2, 13, WN);
        const pier = () => {
          ink(K, ST).slab(-1.1, 1.1, 0, 34, -1.6, 2.4, { skip: '-y' });
          cone(K, 0, 0.4, 34, 1.8, 8, 4, S2);
          K.ink(S2).cyl([0, 31, -1], [0, 40.5, -16], 0.7, 0.7, 4, false);
        };
        for (let i = 0; i <= 7; i++) if (i < 7) K.at([-46 + (58 * i) / 7, 0, 23.6], pier);
        for (const x of [36, 44]) K.at([x, 0, 23.6], pier);
        for (const a of [-0.36, -0.18, 0, 0.18, 0.36]) out(K, 50, 0, 0, 23.6, a * Math.PI, pier);
        for (const a of [-0.3, -0.1, 0.1, 0.3]) out(K, 50, 0, 4, 22.1, a * Math.PI, () => B.win(K, 0, 0, 3.6, 13, WN));
        for (const a of [-0.4, -0.2, 0, 0.2, 0.4])
          out(K, 56, 0, 26.5, 7.65, a * Math.PI, () => B.win(K, 0, 0, 2.6, 15, WN));
        // the west front: the middle between the towers
        const c = [-72.4, -46, -4.7, 4.7];
        mass(K, c, 0, 46, ST);
        B.face(K, c, 'l', () => {
          hole(K, 0, 0, 5.4, 13, 'pointed', 0.2, DKO);
          B.win(K, 0, 20, 6.4, 22, WN);
        });
        for (const s of [-1, 1]) {
          const x = -60,
            z = s * 17.7,
            t1 = box(x, z, 26, 26),
            t2 = box(x, z, 23.6, 23.6),
            sides = s > 0 ? 'lf' : 'l';
          mass(K, t1, 0, 45, ST);
          B.corners(K, t1, 0, 45, S2, 2.6, 0.9);
          B.band(K, t1, 21, 1.2, S2, 0.5);
          B.band(K, t1, 44, 1.4, S2, 0.6);
          mass(K, t2, 45, 78, ST);
          B.corners(K, t2, 45, 78, S2, 2.4, 0.8);
          B.band(K, t2, 77, 1.2, S2, 0.6);
          for (const sd of sides)
            B.face(K, t1, sd, () => {
              hole(K, 0, 0, 7, 15, 'pointed', 0.25, DKO);
              K.ink(S2).poly(
                [
                  [-5.4, 15.5],
                  [5.4, 15.5],
                  [0, 23.5],
                ],
                0.2
              );
              for (const X of [-5, 5]) B.win(K, X, 25, 4.4, 17, WN);
            });
          for (const sd of sides)
            B.face(K, t2, sd, () => {
              for (const X of [-5, 5]) hole(K, X, 49, 4.4, 24, 'pointed', 0.25, DKO);
            });
          // the octagon among four pinnacles, the open-work spire
          drum(K, x, z, 78, 10.6, 28, 8, ST, { facet: true });
          for (let i = 0; i < 8; i++)
            out(K, x, z, 81, 9.8, (i / 8) * TAU, () => hole(K, 0, 0, 3.6, 21, 'pointed', 0.25, DKO));
          for (const dx of [-10, 10])
            for (const dz of [-10, 10]) {
              mass(K, box(x + dx, z + dz, 3.6, 3.6), 78, 94, ST);
              cone(K, x + dx, z + dz, 94, 2.5, 16, 4, S2);
            }
          B.band(K, box(x, z, 19.6, 19.6), 105.4, 1.2, S2, 0.3);
          LMK.turned(
            K,
            x,
            z,
            106,
            [
              [10.2, 0],
              [0.7, 49.2],
              [1.3, 49.8],
              [0, 51.2],
            ],
            8,
            [0x7b766c, 2.2, RIB.y, 0.4],
            { facet: true }
          );
        }
      }),
  });

  /* Frankfurt am Main: the Commerzbank Tower — three sides of 60 m about an atrium, 259 m, 300 with its mast, gardens
     four floors high winding up it — and the Messeturm behind: 41 m square, red granite, 256.5 m to its pyramid's tip */
  LMK.def('frankfurt-am-main', {
    city: 'Frankfurt am Main|DE',
    title: 'the Commerzbank Tower and the Messeturm',
    h: 300,
    w: 183,
    budget: 6000,
    build: K => {
      const WH = 0xd6dadb,
        CO = 0xbfc5c7,
        TINT = 0x3d566a,
        RG = 0x9b5045,
        RG2 = 0x86433a;
      K.at([-54, 0, 0, 0.26], () => {
        K.ink(CO).loft(
          [0, 236].map(y => ({
            pts: [30, 150, 270].map(d => [26 * Math.cos((d * Math.PI) / 180), y, 26 * Math.sin((d * Math.PI) / 180)]),
          })),
          { caps: 'front', crease: 1 }
        );
        for (let k = 0; k < 3; k++)
          K.at([0, 0, 0, (k * TAU) / 3], () => {
            const top = [241, 232, 250][k],
              core = [259, 250, 241][k],
              wb = [-21, 21, 6, 17.5];
            mass(K, wb, 0, top, WH);
            drum(K, 26.5, 15.3, 0, 9.6, core, 12, WH);
            for (const y of [60, 120, 180, 240]) if (y < core - 6) drum(K, 26.5, 15.3, y, 9.9, 3, 12, CO);
            if (!k) {
              K.ink(WH).cyl([26.5, 259, 15.3], [26.5, 281, 15.3], 1.8, 1.2, 6, false);
              K.ink(0xb9483c).cyl([26.5, 281, 15.3], [26.5, 300, 15.3], 0.9, 0.3, 6);
            }
            if (k === 2) return;
            // offices two floors a pane; a garden's glass wall, four floors high, every twelfth floor
            B.face(K, wb, 'f', () => {
              for (let r = 0, y = 6; y + 7.5 < top - 2; r++, y += 7.5) {
                const g = (r + 6 - 2 * k) % 6;
                if (g === 0) K.glass(GLASS.room, y, 0x1f2d36).rect(-19.5, y + 0.4, 19.5, y + 14.6, 0.3);
                else if (g > 1)
                  for (let c = 0; c < 7; c++)
                    K.glass(GLASS.room, y, TINT).rect(
                      -19.6 + c * 5.6 + 0.5,
                      y + 0.9,
                      -19.6 + c * 5.6 + 5.1,
                      y + 6.9,
                      0.3
                    );
              }
            });
          });
      });
      K.at([68, 0, -50], () => {
        const b = box(0, 0, 41, 41);
        mass(K, box(0, 0, 58, 58), 0, 16, RG2);
        mass(K, b, 16, 196, RG);
        for (const s of 'flr') B.face(K, b, s, () => K.ink(RG).slab(-11, 11, 16, 206, 0, 2.2, { skip: '-z' }));
        LMK.curtain(K, b, 'flr', 20, 192, 6, 10.5, { tint: TINT, pw: 0.5, gap: 0.16, off: 2.6, in: 2 });
        drum(K, 0, 0, 196, 17.5, 24, 20, 0x8fa3ae);
        LMK.glazed(K, 0, 0, 198, 218, 17.5, 17.5, 20, 10, {
          tint: TINT,
          off: 0.4,
          pw: 0.7,
          a0: -0.3,
          a1: Math.PI + 0.3,
        });
        mass(K, box(0, 0, 29, 29), 216, 223, RG);
        LMK.pyramid(K, 0, 0, 223, 27, 33.5, RG2);
      });
    },
  });

  /* the Frauenkirche, Dresden: sandstone, 41.96 × 50 m on the ground, the stone bell of the dome 26 m across, the
     lantern's cross 91.2 m up; four corner turrets */
  LMK.def('dresden', {
    city: 'Dresden|DE',
    title: 'the Frauenkirche',
    h: 91.2,
    w: 47,
    build: K => {
      const ST = [0xd2c19a, 3, RIB.y, 0.1],
        S2 = 0xbba882,
        CAP = 0x8c7c5e,
        DKO = 0x3a352e;
      const b = box(0, 0, 41.5, 41.5);
      mass(K, b, 0, 27, ST);
      B.band(K, b, 26, 1.4, S2, 0.6);
      // each front: its middle stands out under a curved pediment, tall round-headed windows
      for (const s of 'flr')
        B.face(K, b, s, () => {
          ink(K, ST).slab(-9, 9, 0, 27.4, 0, 1.3, { skip: '-y-z' });
          K.ink(S2).plate(
            Array.from({ length: 9 }, (_, i) => [
              9.8 * Math.cos((i / 8) * Math.PI),
              27.4 + 4.6 * Math.sin((i / 8) * Math.PI),
            ]),
            -2,
            1.5
          );
          hole(K, 0, 0, 3.2, 7, 'round', 1.45, DKO);
          B.win(K, 0, 10.5, 3.4, 13.5, { arch: 'round', frame: S2, fw: 0.5, off: 1.45 });
          for (const x of [-14.2, 14.2]) {
            B.win(K, x, 3, 2.4, 7, { arch: 'round', frame: S2, fw: 0.4, off: 0.15 });
            B.win(K, x, 14, 2.4, 9.5, { arch: 'round', frame: S2, fw: 0.4, off: 0.15 });
          }
        });
      // the corner turrets
      for (const x of [-18, 18])
        for (const z of [-18, 18]) {
          drum(K, x, z, 0, 5.3, 42, 8, ST);
          LMK.turned(
            K,
            x,
            z,
            42,
            [
              [5.8, 0],
              [5.8, 1],
              [4.3, 2.4],
              [3.4, 5],
              [3.7, 5.6],
              [3, 6.6],
              [1.6, 9],
              [0.8, 10.2],
              [0, 12.4],
            ],
            8,
            CAP
          );
          if (z > 0)
            for (const a of [0.25, 0.75])
              out(K, x, z, 31, 4.95, a * Math.PI + (x > 0 ? -0.125 : 0.125) * Math.PI, () =>
                hole(K, 0, 0, 2, 7, 'round', 0.15, DKO)
              );
        }
      // the neck and the stone bell
      LMK.turned(
        K,
        0,
        0,
        27,
        [
          [21.5, 0],
          [20, 2.5],
          [16.5, 6.5],
          [14.2, 10.5],
          [13.4, 14],
          [13.4, 18],
          [14, 18.6],
          [13.7, 20],
          [13.2, 24],
          [11.8, 29.5],
          [9.4, 34.5],
          [6.6, 38],
          [4.6, 39.6],
        ],
        20,
        ST
      );
      for (let i = 0; i < 8; i++)
        out(K, 0, 0, 42, 13.4, (i / 8) * TAU + TAU / 16, () => hole(K, 0, 0, 1.8, 3.4, 'round', 0.2, DKO));
      // the lantern
      drum(K, 0, 0, 66.4, 4.8, 1.4, 12, S2);
      drum(K, 0, 0, 67.8, 2.7, 8.4, 8, DKO);
      ring(8, 3.7, (x, z) => ink(K, ST).cyl([x, 67.8, z], [x, 76.2, z], 0.55, 0.5, 5, false));
      drum(K, 0, 0, 76.2, 4.6, 1, 12, S2);
      LMK.turned(
        K,
        0,
        0,
        77.2,
        [
          [4.3, 0],
          [4.5, 1],
          [3.4, 3],
          [2, 4.6],
          [1.4, 5.2],
          [1.9, 5.9],
          [1.2, 7],
          [0, 8.6],
        ],
        12,
        CAP
      );
      cross(K, 0, 85.6, 0, 5.6);
    },
  });
  /* the Fernsehturm, Stuttgart: 216.6 m; a concrete shaft 10.8 m across at its foot and 5 m under the basket of
     four floors, 15 m across, 136–153 m up; a lattice mast in red and white over it */
  LMK.def('stuttgart', {
    city: 'Stuttgart|DE',
    title: 'the Fernsehturm',
    h: 216.6,
    w: 19,
    build: K => {
      const CO = 0xbab8af,
        AL = 0xc9cdd0,
        TINT = 0x2f4252;
      drum(K, 0, 0, 0, 9.2, 4.2, 16, 0x9a9890);
      drum(K, 0, 0, 0, 5.4, 136, 16, CO, { r1: 2.55 });
      LMK.turned(
        K,
        0,
        0,
        134,
        [
          [2.6, 0],
          [7.2, 5.6],
          [7.55, 7],
          [7.55, 17],
          [6.4, 17.6],
          [6.4, 19.2],
          [2.4, 19.8],
        ],
        20,
        AL,
        { caps: 'both' }
      );
      LMK.glazed(K, 0, 0, 141.4, 150.8, 7.55, 7.55, 20, 3.1, { tint: TINT, off: 0.3, pw: 0.82, gap: 0.4 });
      drum(K, 0, 0, 153.6, 2.3, 7.4, 10, CO);
      const sq = (y, r) => [
        [-r, y, -r],
        [r, y, -r],
        [r, y, r],
        [-r, y, r],
      ];
      for (let i = 0; i < 6; i++)
        LMK.frame(
          K,
          [sq(161 + i * 7.5, 1.5 - i * 0.13), sq(168.5 + i * 7.5, 1.5 - (i + 1) * 0.13)],
          i % 2 ? 0xe8e8e4 : 0xc8463a,
          { pitch: 2.4, bar: 0.2, mode: LATTICE.x, chord: 0.16 }
        );
      K.ink(0xc8463a).cyl([0, 206, 0], [0, 216.6, 0], 0.5, 0.15, 5);
    },
  });

  /* the Rheinturm, Düsseldorf: 240.5 m; a concrete shaft, the pod like a cone on its point with the restaurant
     172.5 m up, a mast; down the shaft the lamps of its light clock */
  LMK.def('dusseldorf', {
    city: 'Düsseldorf|DE',
    title: 'the Rheinturm',
    h: 240.5,
    w: 33,
    build: K => {
      const CO = 0xb6b4ac,
        DKG = 0x596066,
        TINT = 0x2c4050;
      const SH = [
        [10.5, 0],
        [8.2, 12],
        [7.2, 45],
        [5.2, 160],
        [4.2, 178],
        [3.6, 195],
        [3.6, 196],
      ];
      LMK.turned(K, 0, 0, 0, SH, 16, CO, { caps: 'front' });
      LMK.turned(
        K,
        0,
        0,
        151.5,
        [
          [5.4, 0],
          [9.6, 2.6],
          [9.6, 4.4],
          [5.2, 4.8],
        ],
        16,
        DKG,
        { caps: 'both' }
      );
      LMK.turned(
        K,
        0,
        0,
        160,
        [
          [5.2, 0],
          [15.8, 10],
          [16.3, 13],
          [14.6, 13.6],
          [14.6, 14.8],
          [5, 15.6],
        ],
        24,
        DKG,
        { caps: 'both' }
      );
      LMK.glazed(K, 0, 0, 162.4, 169.6, 7.75, 15.4, 24, 3.6, { tint: TINT, off: 0.35, pw: 0.86, gap: 0.22 });
      for (const y of [181, 188.5]) drum(K, 0, 0, y, 6.4, 1.5, 12, DKG);
      for (let i = 0; i < 5; i++)
        K.ink(i % 2 ? 0xe8e8e4 : 0xc8463a).cyl(
          [0, 196 + i * 8, 0],
          [0, 204 + i * 8, 0],
          1.5 - i * 0.22,
          1.5 - (i + 1) * 0.22,
          6,
          false
        );
      K.ink(0xc8463a).cyl([0, 236, 0], [0, 240.5, 0], 0.4, 0.15, 5);
      // the light clock: thirty-nine lamps in groups
      for (let i = 0; i < 39; i++) {
        const y = 30 + i * 2.7 + Math.floor(i / 10) * 5,
          r = 7.2 - ((y - 45) * 2) / 115;
        out(K, 0, 0, y, r + 0.3, Math.PI / 2, () => K.lampInk(0xffe6a0, LAMP.night, 1.6).circ(0, 0, 0.6, 0, 6));
      }
    },
  });

  /* St Stephen's Cathedral, Vienna: 107 m long, the nave 34 m wide; the south tower 136.4 m, the north tower's
     stump 68.3 m under its cap, the two west towers 65.6 m; the roof 60 m at its ridge, its tiles laid in zigzags */
  LMK.def('vienna', {
    city: 'Vienna|AT',
    title: "St Stephen's Cathedral",
    h: 136.4,
    w: 112,
    budget: 6000,
    build: K =>
      K.at([0, 0, -6, 0.5], () => {
        const ST = [0x9d978a, 2.4, RIB.y, 0.25],
          S2 = 0xb9b3a5,
          DKO = 0x2e2c29,
          FR = 0xc6c0b2,
          CU = 0x5f9a88;
        const YE = 0xc4ae58,
          GRN = 0x2f5d46,
          WHT = 0xe9e4d2,
          BLK = 0x33302c;
        const WN = { arch: 'pointed', frame: FR, fw: 0.4, off: 0.2 };
        mass(K, [-40, 15, -17, 17], 0, 24, ST);
        pitch(K, -52, 15, -17.6, 17.6, 24, 36, YE, ST);
        mass(K, [15, 50, -17, 17], 0, 22, ST);
        pitch(K, 15, 50, -17.6, 17.6, 22, 28, YE, ST, 0, 12);
        /* bands of tiles in zigzags on the slope that looks toward +z: [from, to (shares of the slope), colour] */
        const tiles = (x0, x1, y0, h, n, bands) => {
          const hw = 17.6,
            L = Math.hypot(hw, h),
            ny = hw / L,
            nz = h / L,
            A = 0.07;
          const p = (u, v) => [x0 + (x1 - x0) * u, y0 + h * v + 0.25 * ny, hw * (1 - v) + 0.25 * nz];
          for (const [v0, v1, col] of bands) {
            K.ink(col);
            for (let i = 0; i < n; i++) {
              const a = i % 2 ? A : 0,
                c = i % 2 ? 0 : A;
              K.quadO(p(i / n, v0 + a), p((i + 1) / n, v0 + c), p((i + 1) / n, v1 + c), p(i / n, v1 + a), [0, ny, nz]);
            }
          }
        };
        tiles(-51.5, 14.5, 24, 36, 20, [
          [0.05, 0.15, GRN],
          [0.2, 0.29, WHT],
          [0.34, 0.48, BLK],
          [0.53, 0.62, GRN],
          [0.67, 0.76, WHT],
          [0.81, 0.9, BLK],
        ]);
        tiles(16, 37, 22, 28, 6, [
          [0.06, 0.18, BLK],
          [0.24, 0.34, WHT],
          [0.4, 0.52, GRN],
        ]);
        // the west front: the great door and window between the two old towers
        const wf = [-53, -40, -21, 21];
        mass(K, wf, 0, 30, ST);
        B.band(K, wf, 29, 1, S2, 0.4);
        B.face(K, wf, 'l', () => {
          hole(K, 0, 0, 5, 9, 'round', 0.2, DKO);
          B.win(K, 0, 13, 5, 15, WN);
          for (const X of [-14.5, 14.5]) B.win(K, X, 6, 3, 12, WN);
        });
        wins(K, wf, 'f', 6, 26, 1, 1, 3, 12, WN);
        for (const z of [-14.5, 14.5]) {
          drum(K, -46.5, z, 30, 5, 21, 8, ST, { facet: true });
          for (const y of [36, 43])
            for (let i = 0; i < 8; i++)
              out(K, -46.5, z, y, 4.62, (i / 8) * TAU, () => hole(K, 0, 0, 1.2, 4, 'round', 0.2, DKO));
          cone(K, -46.5, z, 51, 5.2, 14.6, 8, S2);
        }
        // the south side: windows between buttresses, a gable over each bay
        wins(K, [-40, 3.5, -17, 17], 'f', 5, 22, 1, 3, 4, 15, WN);
        wins(K, [20.5, 50, -17, 17], 'f', 5, 20.5, 1, 2, 4, 13.5, WN);
        for (const x of [-40, -25.5, -11, 35.2, 50]) {
          ink(K, ST).slab(x - 1.1, x + 1.1, 0, 26, 17, 19.6, { skip: '-y' });
          cone(K, x, 18.3, 26, 1.7, 7, 4, S2);
        }
        for (const x of [-32.75, -18.25, -3.75])
          K.ink(S2).plate(
            [
              [x - 6.6, 24],
              [x + 6.6, 24],
              [x, 39],
            ],
            13.5,
            17.4
          );
        // the south tower: two square stages under gables, the octagon among pinnacles, the spire
        const tx = 12,
          tz = 26,
          t1 = box(tx, tz, 17, 17),
          t2 = box(tx, tz, 14.4, 14.4);
        mass(K, t1, 0, 38, ST);
        B.corners(K, t1, 0, 38, S2, 2.4, 0.9);
        mass(K, t2, 38, 60, ST);
        B.corners(K, t2, 38, 60, S2, 2, 0.7);
        for (const s of 'flr') {
          B.face(K, t1, s, () => {
            if (s === 'f') hole(K, 0, 0, 4.6, 9, 'pointed', 0.2, DKO);
            B.win(K, 0, 15, 4.2, 19, WN);
            K.ink(S2).plate(
              [
                [-7.4, 38],
                [7.4, 38],
                [0, 52],
              ],
              -1.2,
              0.15
            );
          });
          B.face(K, t2, s, () => {
            for (const X of [-2.6, 2.6]) hole(K, X, 42, 2.6, 15, 'pointed', 0.2, DKO);
            K.ink(S2).plate(
              [
                [-6.4, 60],
                [6.4, 60],
                [0, 73],
              ],
              -1,
              0.15
            );
          });
        }
        drum(K, tx, tz, 60, 7, 26, 8, ST, { facet: true });
        for (let i = 0; i < 8; i++)
          out(K, tx, tz, 64, 6.47, (i / 8) * TAU, () => hole(K, 0, 0, 2.4, 17, 'pointed', 0.2, DKO));
        for (const dx of [-6.3, 6.3])
          for (const dz of [-6.3, 6.3]) {
            mass(K, box(tx + dx, tz + dz, 2.6, 2.6), 60, 73, ST);
            cone(K, tx + dx, tz + dz, 73, 1.9, 13, 4, S2);
          }
        LMK.turned(
          K,
          tx,
          tz,
          86,
          [
            [6.7, 0],
            [0.5, 49],
            [1, 49.5],
            [0, 50.4],
          ],
          8,
          [0xa9a395, 2.2, RIB.y, 0.4],
          { facet: true }
        );
        // the north tower, never finished
        mass(K, box(tx, -tz, 17, 17), 0, 50, ST);
        drum(K, tx, -tz, 50, 5, 10, 8, ST, { facet: true });
        LMK.turned(
          K,
          tx,
          -tz,
          60,
          [
            [5.4, 0],
            [5.6, 1.5],
            [4.2, 4.5],
            [2, 6.5],
            [1, 7.2],
            [0, 8.3],
          ],
          8,
          CU
        );
      }),
  });

  /* Hohensalzburg, Salzburg: the fortress, 250 m long and up to 150 m wide, on the Festungsberg 120 m over the old
     town; pale walls, grey roofs, the high block in its middle, round towers */
  LMK.def('salzburg', {
    city: 'Salzburg|AT',
    title: 'Hohensalzburg Fortress',
    h: 155,
    w: 406,
    build: K => {
      const WL = 0xdbd7ca,
        W2 = 0xc6c1b2,
        RF = 0x67645f,
        GR = 0x47683f,
        RK = 0x8f8b80;
      LMK.hill(
        K,
        0,
        0,
        200,
        110,
        [
          [1, 0],
          [0.9, 40],
          [0.72, 78],
          [0.62, 100],
          [0.57, 110],
          [0.55, 111],
        ],
        GR,
        { n: 16, rough: 0.08 }
      );
      LMK.hill(
        K,
        5,
        4,
        134,
        58,
        [
          [1, 62],
          [0.94, 92],
          [0.88, 111],
          [0.86, 111.2],
        ],
        RK,
        { n: 14, rough: 0.07, seed: 3 }
      );
      // the ring wall and its towers; a rampart lower down at the left
      mass(K, [-105, 108, 28, 37], 100, 122, WL, { t: [0, 1] });
      mass(K, [-105, 108, -34, -28], 100, 122, WL);
      mass(K, [-172, -92, 30, 40], 70, 97, W2, { t: [0, 1.5] });
      for (const [x, z, r, y1, rh] of [
        [-96, 34, 11, 128, 8],
        [58, 38, 9, 126, 6],
        [-150, 36, 8, 101, 6],
      ]) {
        drum(K, x, z, 72, r, y1 - 72, 12, WL);
        cone(K, x, z, y1, r + 0.8, rh, 12, RF, { facet: false });
      }
      mass(K, box(100, 20, 11, 11), 100, 133, WL);
      LMK.pyramid(K, 100, 20, 133, 12.4, 8, RF);
      // the inner ward, higher: the Hoher Stock and the ranges beside it
      mass(K, [-72, 82, -20, 24], 108, 122, W2);
      const blocks = [
        [[-4, 56, -13, 15], 143, 9],
        [[-62, -4, -9, 13], 136, 6],
        [[56, 80, -9, 11], 134, 5],
      ];
      for (const [b, y1, rh] of blocks) {
        mass(K, b, 122, y1, WL);
        pitch(K, b[0] - 0.6, b[1] + 0.6, b[2] - 0.6, b[3] + 0.6, y1, rh, RF, WL, 5, 5);
        wins(K, b, 'f', 125, y1 - 0.5, Math.round((y1 - 125) / 4.5), Math.round((b[1] - b[0]) / 6), 1.3, 2);
      }
      drum(K, -16, 15, 108, 6.6, 38, 12, WL);
      cone(K, -16, 15, 146, 7.2, 9, 12, RF, { facet: false });
      drum(K, 40, 18, 108, 4.4, 30, 10, WL);
      cone(K, 40, 18, 138, 5, 7, 10, RF, { facet: false });
    },
  });

  /* the Grossmünster, Zürich: Romanesque, about 58 m long; two towers of 64 m, square below, eight-sided above,
     under small domes */
  LMK.def('zurich', {
    city: 'Zürich|CH',
    title: 'the Grossmünster',
    h: 64,
    w: 60,
    build: K =>
      turnR(K, 4, 2, 0.9, () => {
        const ST = [0xbdb6a4, 2.4, RIB.y, 0.08],
          S2 = 0xd0c9b7,
          RF = [0x74544a, 1.2, RIB.y, 0.4],
          CAP = 0x7f958a,
          DKO = 0x34302b;
        const RW = { arch: 'round', frame: S2, fw: 0.3, off: 0.15 };
        mass(K, [-14, 30, -12.5, 12.5], 0, 13, ST);
        ink(K, RF).slab(-14, 30, 13, 16.5, -12.5, 12.5, { t: [0, 6], skip: '-y' });
        mass(K, [-14, 30, -6.5, 6.5], 0, 23, ST);
        pitch(K, -14, 30, -7, 7, 23, 7, RF, ST);
        mass(K, [30, 44, -6.5, 6.5], 0, 21, ST);
        pitch(K, 30, 44, -7, 7, 21, 6, RF, ST);
        wins(K, [-14, 30, -12.5, 12.5], 'f', 4.5, 12, 1, 5, 1.7, 5.4, RW);
        wins(K, [-14, 30, -6.5, 6.5], 'f', 17.6, 22.5, 1, 5, 1.5, 3.6, RW);
        wins(K, [30, 44, -6.5, 6.5], 'fr', 8, 20, 1, 2, 1.7, 9.5, { ...RW, side: 3 });
        const c = [-25.5, -14, -4, 4];
        mass(K, c, 0, 27, ST);
        B.face(K, c, 'l', () => {
          B.win(K, 0, 12, 3, 10, RW);
          hole(K, 0, 0, 2.4, 5, 'round', 0.15, DKO);
        });
        for (const s of [-1, 1]) {
          const x = -20,
            z = s * 8.7,
            t = box(x, z, 11, 11),
            t2 = box(x, z, 10.2, 10.2),
            sides = s > 0 ? 'lf' : 'l';
          mass(K, t, 0, 36, ST);
          for (const y of [12, 24, 35.2]) B.band(K, t, y, 0.8, S2, 0.3);
          mass(K, t2, 36, 47, ST);
          B.band(K, t2, 47, 1.2, S2, 0.5);
          for (const sd of sides)
            B.face(K, t, sd, () => {
              for (const y of [15.5, 27]) for (const X of [-2, 2]) hole(K, X, y, 1.3, 3.6, 'round', 0.15, DKO);
              for (const X of [-2.3, 2.3]) hole(K, X, 38, 2.4, 7.6, 'pointed', 0.55, DKO);
            });
          drum(K, x, z, 48.2, 4.7, 6.8, 8, ST, { facet: true });
          for (let i = 0; i < 8; i++)
            out(K, x, z, 49.2, 4.35, (i / 8) * TAU, () => hole(K, 0, 0, 1.5, 4.6, 'pointed', 0.15, DKO));
          LMK.turned(
            K,
            x,
            z,
            55,
            [
              [5, 0],
              [5.1, 0.8],
              [4.6, 2.6],
              [3.1, 4.6],
              [1.4, 5.6],
              [1.1, 6.4],
              [0.5, 7.4],
              [0, 9],
            ],
            8,
            CAP
          );
        }
      }),
  });

  /* the Jet d'Eau, Geneva: a jet of water 140 m high at the end of a stone jetty, its spray falling downwind */
  LMK.def('geneva', {
    city: 'Geneva|CH',
    title: "the Jet d'Eau",
    h: 140,
    w: 87,
    build: K => {
      const WA = 0xf4f7f9,
        W2 = 0xdfe8ee,
        ST = 0xa9a396;
      K.ink(ST).slab(-60, 7, 0, 2.4, -3.2, 3.2, { skip: '-y', t: [0.4, 0.6] });
      K.ink(0x8f897c).slab(-3, 3, 2.4, 3.6, -3, 3);
      const el = (cx, y, rx, rz, n = 10) => ({
        pts: Array.from({ length: n }, (_, j) => [cx + rx * Math.cos((j / n) * TAU), y, rz * Math.sin((j / n) * TAU)]),
      });
      K.ink(WA).loft(
        [
          [0, 3.4, 0.7],
          [0.2, 20, 1.3],
          [1, 50, 2.1],
          [2.4, 80, 3.2],
          [4.2, 105, 4.4],
          [6.2, 122, 5.6],
          [8, 132, 6.2],
          [9.6, 137.5, 5],
          [10.6, 140, 2],
        ].map(([x, y, r]) => el(x, y, r, r)),
        { caps: 'both', crease: 40 }
      );
      K.ink(W2).loft(
        LMK.path(9, u => {
          const y = 34 + 99 * u,
            k = 1 - u;
          return el(
            10.5 + 15 * k ** 1.4,
            y,
            0.5 + 3.2 * Math.sin(Math.PI * u ** 0.8),
            0.6 + 4 * Math.sin(Math.PI * u ** 0.8)
          );
        }),
        { caps: 'both', crease: 40 }
      );
    },
  });

  /* Bern: the Zytglogge — the clock tower, 11.2 × 10.8 m, 24 m to its eaves and 54.5 m to the tip of its steep
     roof — and the Minster behind it: 84 m long, its tower 100.6 m */
  LMK.def('bern', {
    city: 'Bern|CH',
    title: 'the Zytglogge and the Minster',
    h: 100.6,
    w: 121,
    budget: 6000,
    build: K => {
      const PL = 0xdbd4c0,
        RT = [0xa2563c, 1.2, RIB.y, 0.5],
        GOLD = 0xd9ae3c,
        DKO = 0x34302b;
      const zb = box(-26, 24, 11.2, 10.8);
      mass(K, zb, 0, 24, PL);
      B.band(K, zb, 23.2, 0.8, 0xbdb5a0, 0.5);
      for (const s of 'flr')
        B.face(K, zb, s, () => {
          if (s !== 'f') return void hole(K, 0, 12, 1.4, 2.4, '', 0.15, DKO);
          hole(K, 0, 0, 5, 7, 'round', 0.15, DKO);
          K.ink(0x3a5a8c).circ(0, 10.4, 1.9, 0.15, 12);
          K.ink(GOLD, KIND.metal).circ(0, 10.4, 1.1, 0.3, 10);
          K.ink(GOLD, KIND.metal).circ(0, 17.6, 3.4, 0.15, 16);
          K.ink(0x1d2230).circ(0, 17.6, 2.9, 0.3, 16);
          K.ink(GOLD, KIND.metal).circ(0, 17.6, 0.6, 0.45, 8);
        });
      LMK.turned(
        K,
        -26,
        24,
        24,
        [
          [8.5, 0],
          [6, 3.5],
          [3.7, 9],
          [2.3, 14.5],
          [2.1, 16],
        ],
        4,
        RT,
        { facet: true, caps: 'both' }
      );
      drum(K, -26, 24, 40, 1.9, 3.6, 8, DKO);
      B.band(K, box(-26, 24, 3.6, 3.6), 40, 0.5, PL, 0.3);
      cone(K, -26, 24, 43.6, 2.6, 9.4, 8, RT);
      K.ink(GOLD, KIND.metal).cyl([-26, 52.6, 24], [-26, 54.5, 24], 0.25, 0.05, 5);
      // the Minster: its tower at the left, the nave and the choir to the right
      const ST = [0x9c9d8c, 2, RIB.y, 0.2],
        S2 = 0xb7b8a7,
        RM = [0x8a4c38, 1.4, RIB.y, 0.5],
        FR = 0xc3c4b4,
        mz = -40;
      const WN = { arch: 'pointed', frame: FR, fw: 0.35, off: 0.2 };
      const t = box(12, mz, 20, 20);
      mass(K, t, 0, 46, ST);
      B.corners(K, t, 0, 46, S2, 2.2, 0.8);
      for (const y of [16, 31, 45]) B.band(K, t, y, 1, S2, 0.4);
      for (const s of 'fl')
        B.face(K, t, s, () => {
          if (s === 'l') hole(K, 0, 0, 5, 10, 'pointed', 0.2, DKO);
          B.win(K, 0, 18, 3.6, 11, WN);
          for (const X of [-3.4, 3.4]) hole(K, X, 33, 2.8, 10.5, 'pointed', 0.2, DKO);
        });
      drum(K, 12, mz, 46, 7.8, 20, 8, ST, { facet: true });
      for (let i = 0; i < 8; i++)
        out(K, 12, mz, 48.5, 7.2, (i / 8) * TAU, () => hole(K, 0, 0, 2.6, 14.5, 'pointed', 0.2, DKO));
      for (const dx of [-8.4, 8.4])
        for (const dz of [-8.4, 8.4]) {
          mass(K, box(12 + dx, mz + dz, 3, 3), 46, 56, ST);
          cone(K, 12 + dx, mz + dz, 56, 2.1, 10, 4, S2);
        }
      LMK.turned(
        K,
        12,
        mz,
        66,
        [
          [7.5, 0],
          [0.5, 33.4],
          [0, 34.6],
        ],
        8,
        [0xa9aa99, 2, RIB.y, 0.4],
        { facet: true }
      );
      mass(K, [22, 80, mz - 17, mz + 17], 0, 14, ST);
      ink(K, RM).slab(22, 80, 14, 17.5, mz - 17, mz + 17, { t: [0, 8.5], skip: '-y' });
      mass(K, [22, 80, mz - 8, mz + 8], 0, 27, ST);
      pitch(K, 22, 80, mz - 8.6, mz + 8.6, 27, 8.5, RM, ST);
      drum(K, 80, mz, 0, 8, 27, 10, ST);
      cone(K, 80, mz, 27, 8.6, 8.5, 10, RM);
      wins(K, [22, 80, mz - 17, mz + 17], 'f', 3.5, 13, 1, 7, 3, 8, WN);
      wins(K, [22, 80, mz - 8, mz + 8], 'f', 19, 26.5, 1, 7, 2.6, 6.4, WN);
      for (const a of [-0.2, 0, 0.2, 0.4]) out(K, 80, mz, 8, 7.65, a * Math.PI, () => B.win(K, 0, 0, 2.4, 16, WN));
      for (let i = 1; i < 7; i++) {
        const x = 22 + (58 * i) / 7;
        ink(K, ST).slab(x - 0.8, x + 0.8, 0, 17, mz + 17, mz + 19, { skip: '-y' });
        cone(K, x, mz + 18, 17, 1.3, 5, 4, S2);
      }
    },
  });
  /* the Palace of Culture and Science, Warsaw: 237 m with its spire (the tower's roof 188 m); a tower that steps
     back among four lower corner towers, low wings either side; every parapet a crown of pinnacles */
  LMK.def('warsaw', {
    city: 'Warsaw|PL',
    title: 'the Palace of Culture and Science',
    h: 237,
    w: 197,
    budget: 8000,
    build: K => {
      const ST = 0xcbbfa5,
        S2 = 0xb3a78d,
        TINT = 0x2e3a44,
        CW = { tint: TINT, pw: 0.45, gap: 0.3, off: 0.3 };
      const pod = box(0, 0, 124, 92);
      mass(K, pod, 0, 22, ST);
      B.band(K, pod, 21, 1.2, S2, 0.5);
      LMK.curtain(K, pod, 'flr', 3, 20, 22, 5.6, { ...CW, side: 14 });
      for (const s of [-1, 1]) {
        const wg = box(s * 80, 8, 36, 64);
        mass(K, wg, 0, 27, ST);
        B.band(K, wg, 26, 1, S2, 0.5);
        LMK.curtain(K, wg, 'f' + (s < 0 ? 'l' : 'r'), 4, 24, 7, 20, { ...CW, pw: 0.4, gap: 0.1, side: 12 });
        crown(K, wg, 27, 8, 13, 1.6, 3.4, S2);
      }
      for (const x of [-36, 36])
        for (const z of [-30, 30]) {
          const t = box(x, z, 24, 24),
            t2 = box(x, z, 13, 13),
            sd = (z > 0 ? 'f' : '') + (x < 0 ? 'l' : 'r');
          mass(K, t, 22, 76, ST);
          B.band(K, t, 75, 1, S2, 0.4);
          LMK.curtain(K, t, sd, 25, 73, 5, 8, CW);
          crown(K, t, 76, 6, 6, 1.8, 4.6, S2);
          mass(K, t2, 76, 87, ST);
          crown(K, t2, 87, 4, 4, 1.4, 3.2, S2);
        }
      const tiers = [
        [46, 22, 120, 9, 2, 5.6],
        [34, 120, 152, 7, 1.8, 4.6],
        [24, 152, 170, 4, 1.6, 4],
      ];
      for (const [w, y0, y1, cols, pw, ph] of tiers) {
        const b = box(0, 0, w, w);
        mass(K, b, y0, y1, ST);
        B.band(K, b, y1 - 1.2, 1.2, S2, 0.4);
        LMK.curtain(K, b, 'flr', y0 + 4, y1 - 4, cols, 8, CW);
        crown(K, b, y1, cols, cols, pw, ph, S2);
      }
      // the clock's stage, the lantern and the spire
      const c4 = box(0, 0, 16, 16);
      mass(K, c4, 170, 186, ST);
      crown(K, c4, 186, 4, 4, 1.3, 3, S2);
      for (const s of 'flr')
        B.face(K, c4, s, () => {
          K.ink(0x23262b).circ(0, 178, 3.5, 0.35, 16);
          K.ink(0xe9e3d0).circ(0, 178, 3, 0.7, 16);
        });
      drum(K, 0, 0, 186, 6.6, 7, 8, S2, { facet: true });
      LMK.turned(
        K,
        0,
        0,
        193,
        [
          [5.6, 0],
          [3.2, 9],
          [2.4, 11],
          [1.6, 30],
          [1.1, 31],
        ],
        8,
        ST,
        { facet: true, caps: 'both' }
      );
      K.ink(0xa9a9a4, KIND.metal).cyl([0, 224, 0], [0, 237, 0], 0.6, 0.15, 6);
    },
  });

  /* St Mary's Basilica, Kraków: brick; the watch tower 82 m under a Gothic helm of a spire among eight turrets with
     a gilded crown, the bell tower 69 m under a Renaissance helmet; towers about 10 m square */
  LMK.def('krakow', {
    city: 'Kraków|PL',
    title: "St Mary's Basilica",
    h: 82,
    w: 31,
    build: K => {
      const BR = [0x9c5640, 1.2, RIB.y, 0.3],
        LT = 0xd6ccb8,
        RF = 0x5b6a62,
        DKO = 0x2e2a27,
        HELM = 0x47554f,
        GOLD = 0xd9ae3c;
      const WN = { arch: 'pointed', frame: LT, fw: 0.3, off: 0.15 };
      mass(K, [-14, 14, -62, -4], 0, 15, BR);
      K.ink(RF).slab(-14, 14, 15, 18.5, -62, -4, { t: [7, 0], skip: '-y' });
      mass(K, [-7, 7, -62, -4], 0, 29, BR);
      pitchZ(K, -7.6, 7.6, -62, -4, 29, 10, RF, BR, 6, 0);
      wins(K, [-14, 14, -62, -4], 'lr', 3.5, 14, 1, 6, 2.2, 8, WN);
      wins(K, [-7, 7, -62, -4], 'lr', 19.5, 28, 1, 6, 2, 7, WN);
      // the front between the towers
      const c = [-4.7, 4.7, -6, 3.4];
      mass(K, c, 0, 30, BR);
      pitchZ(K, -4.7, 4.7, -6, 3.4, 30, 7, RF, BR);
      K.ink(LT).slab(-3.6, 3.6, 0, 7, 3.4, 6.6, { skip: '-y', t: [1.2, 0.6] });
      B.face(K, c, 'f', () => {
        hole(K, 0, 0, 2.4, 5, 'round', 3.35, DKO);
        B.win(K, 0, 10, 4.6, 17, WN);
      });
      const shaft = (x, y1) => {
        const t = box(x, 0, 10.4, 10.4);
        mass(K, t, 0, y1, BR);
        for (let y = 9; y < y1; y += 8.6) B.band(K, t, y, 0.5, LT, 0.25);
        for (const s of x < 0 ? 'fl' : 'fr')
          B.face(K, t, s, () => {
            for (const y of [12, 20.5, 29]) hole(K, 0, y, 1.5, 5, 'pointed', 0.15, DKO);
            for (const X of [-2, 2]) hole(K, X, 37.5, 1.5, 5.4, 'pointed', 0.15, DKO);
          });
      };
      // the watch tower: the octagon, the helm with its crown
      shaft(-9.8, 44);
      drum(K, -9.8, 0, 44, 5.3, 11, 8, BR, { facet: true });
      for (let i = 0; i < 8; i++)
        out(K, -9.8, 0, 46, 4.95, (i / 8) * TAU, () => hole(K, 0, 0, 1.6, 6.4, 'pointed', 0.15, DKO));
      ring(
        8,
        4.5,
        (x, z) => {
          drum(K, -9.8 + x, z, 55, 0.9, 3, 6, HELM);
          cone(K, -9.8 + x, z, 58, 1.15, 6, 6, HELM);
        },
        Math.PI / 8
      );
      LMK.turned(
        K,
        -9.8,
        0,
        55,
        [
          [4.4, 0],
          [3, 3],
          [2.2, 8],
          [0.4, 23],
          [0, 24],
        ],
        8,
        HELM,
        { facet: true }
      );
      K.ink(GOLD, KIND.metal);
      LMK.turned(
        K,
        -9.8,
        0,
        66.6,
        [
          [1.8, 0],
          [2.7, 0.6],
          [2.7, 1.5],
          [1.7, 1.6],
        ],
        8,
        null,
        { caps: 'both' }
      );
      LMK.ball(K, -9.8, 79.6, 0, 0.7, null, 8, 5);
      K.cyl([-9.8, 80, 0], [-9.8, 82, 0], 0.2, 0.05, 4);
      // the bell tower: lower, under its helmet with four small cupolas
      shaft(9.8, 42);
      mass(K, box(9.8, 0, 9.6, 9.6), 42, 47, BR);
      for (const dx of [-4.2, 4.2])
        for (const dz of [-4.2, 4.2]) {
          drum(K, 9.8 + dx, dz, 47, 1.2, 2.6, 6, HELM);
          LMK.dome(K, 9.8 + dx, dz, 49.6, 1.4, 2, 6, HELM);
        }
      LMK.turned(
        K,
        9.8,
        0,
        47,
        [
          [6, 0],
          [5.9, 2],
          [4.8, 6],
          [3, 8.6],
          [2.4, 9],
          [2.4, 13],
          [2.9, 13.4],
          [2.2, 15.5],
          [0.8, 17.5],
          [0.3, 19],
          [0, 22],
        ],
        8,
        HELM
      );
    },
  });

  /* Prague: St Vitus Cathedral — 124 m long, 60 m across the transept, the great south tower 102.8 m under its green
     cap, the west towers 82 m — over the long palaces of the Castle on its hill, 50 m above the town below */
  LMK.def('prague', {
    city: 'Prague|CZ',
    title: 'St Vitus Cathedral and Prague Castle',
    h: 152.8,
    w: 566,
    budget: 7000,
    build: K => {
      const GR = 0x4a6b41,
        CR = 0xe6dcc2,
        RT = [0xa4533d, 1.4, RIB.y, 0.4],
        ST = [0x8f887a, 2.2, RIB.y, 0.2],
        S2 = 0xa8a192,
        SL = 0x4e5458;
      const CU = 0x5f9a88,
        FR = 0xb9b3a4,
        DKO = 0x2e2c29,
        Y = 50,
        WN = { arch: 'pointed', frame: FR, fw: 0.35, off: 0.2 };
      LMK.hill(
        K,
        0,
        0,
        280,
        105,
        [
          [1, 0],
          [0.93, 18],
          [0.84, 36],
          [0.77, 48],
          [0.75, 50],
          [0.74, 50.2],
        ],
        GR,
        { n: 16, rough: 0.06 }
      );
      // the palaces along the south edge
      for (const [x0, x1, z0, z1, h, rh] of [
        [-196, -70, 48, 64, 22, 6],
        [-70, 30, 50, 68, 27, 7],
        [30, 120, 48, 62, 21, 6],
        [120, 196, 44, 58, 17, 5],
      ]) {
        const b = [x0, x1, z0, z1];
        mass(K, b, Y - 10, Y + h, CR);
        pitch(K, x0 - 0.5, x1 + 0.5, z0 - 0.5, z1 + 0.5, Y + h, rh, RT, CR, 5, 5);
        wins(K, b, 'f', Y + 2, Y + h - 0.5, Math.round(h / 5.5), Math.round((x1 - x0) / 6.5), 1.6, 2.6);
      }
      for (const dz of [-6, 6]) {
        mass(K, box(122, -18 + dz, 6.4, 6.4), Y - 2, Y + 30, 0xe9e4d6);
        cone(K, 122, -18 + dz, Y + 30, 3.8, 11, 8, 0xcfc9bb);
      }
      K.at([10, Y, 6], () => {
        mass(K, [-50, 46, -7, 7], 0, 33, ST);
        pitch(K, -56, 46, -7.6, 7.6, 33, 12, SL, ST);
        drum(K, 46, 0, 0, 7, 33, 10, ST);
        cone(K, 46, 0, 33, 7.6, 12, 10, SL);
        mass(K, [-50, 44, -18, 18], 0, 15, ST);
        K.ink(SL).slab(-50, 44, 15, 18, -18, 18, { t: [0, 9], skip: '-y' });
        drum(K, 44, 0, 0, 18, 15, 12, ST);
        LMK.turned(
          K,
          44,
          0,
          15,
          [
            [18, 0],
            [9.5, 3],
          ],
          12,
          SL,
          { caps: 'both' }
        );
        // the south transept with the Golden Gate, the great tower beside it
        const tr = [8, 24, 0, 28];
        mass(K, tr, 0, 33, ST);
        pitchZ(K, 7.4, 24.6, 0, 28, 33, 12, SL, ST);
        B.face(K, tr, 'f', () => {
          for (const x of [-4.6, 0, 4.6]) hole(K, x, 0, 3.4, 8, 'pointed', 0.2, DKO);
          B.win(K, 0, 13, 8, 18, WN);
        });
        wins(K, [-50, -10, -7, 7], 'f', 19, 32, 1, 5, 3, 11, WN);
        wins(K, [24, 46, -7, 7], 'f', 19, 32, 1, 3, 3, 11, WN);
        wins(K, [-50, -10, -18, 18], 'f', 3, 14, 1, 5, 3, 9, WN);
        wins(K, [24, 44, -18, 18], 'f', 3, 14, 1, 2, 3, 9, WN);
        const pier = () => {
          ink(K, ST).slab(-0.9, 0.9, 0, 24, -1.5, 2, { skip: '-y' });
          cone(K, 0, 0.3, 24, 1.5, 7, 4, S2);
          K.ink(S2).cyl([0, 22, -1], [0, 29, -11], 0.5, 0.5, 4, false);
        };
        for (const x of [-50, -42, -34, -26, -18, 34, 44]) K.at([x, 0, 19], pier);
        for (const a of [-0.3, -0.1, 0.1, 0.3]) out(K, 44, 0, 0, 19, a * Math.PI, pier);
        // the west front
        const c = [-62.5, -50, -4.6, 4.6];
        mass(K, c, 0, 40, ST);
        B.face(K, c, 'l', () => {
          hole(K, 0, 0, 4.4, 9, 'pointed', 0.2, DKO);
          K.ink(FR).circ(0, 24, 4.6, 0.2, 14);
          K.glass(GLASS.room, 20).circ(0, 24, 4, 0.35, 14);
        });
        for (const s of [-1, 1]) {
          const x = -56,
            z = s * 11.2,
            t = box(x, z, 13, 13);
          mass(K, t, 0, 52, ST);
          B.corners(K, t, 0, 52, S2, 1.6, 0.6);
          for (const y of [18, 35, 51]) B.band(K, t, y, 0.8, S2, 0.4);
          for (const sd of s > 0 ? 'lf' : 'l')
            B.face(K, t, sd, () => {
              B.win(K, 0, 20, 2.6, 12, WN);
              hole(K, 0, 37, 3, 12, 'pointed', 0.2, DKO);
            });
          drum(K, x, z, 52, 6, 8, 8, ST, { facet: true });
          for (const dx of [-5.6, 5.6]) for (const dz of [-5.6, 5.6]) cone(K, x + dx, z + dz, 52, 1.5, 12, 4, S2);
          cone(K, x, z, 60, 6.2, 22, 8, [0xa09a8c, 2, RIB.y, 0.35]);
        }
        const t = box(-2, 25, 16, 16);
        mass(K, t, 0, 58, ST);
        B.corners(K, t, 0, 58, S2, 2, 0.7);
        for (const y of [20, 40]) B.band(K, t, y, 0.9, S2, 0.4);
        B.band(K, t, 57, 2.6, S2, 1);
        for (const s of 'flr')
          B.face(K, t, s, () => {
            hole(K, 0, 23, 4, 14, 'pointed', 0.2, DKO);
            K.ink(0xd9ae3c, KIND.metal).circ(0, 48, 3.2, 0.2, 14);
            K.ink(0x23262b).circ(0, 48, 2.7, 0.35, 14);
          });
        for (const dx of [-7.2, 7.2]) for (const dz of [-7.2, 7.2]) cone(K, -2 + dx, 25 + dz, 59.6, 1.6, 9, 6, CU);
        LMK.turned(
          K,
          -2,
          25,
          59.6,
          [
            [7.6, 0],
            [8, 2.5],
            [7.2, 7],
            [5.2, 11.5],
            [3.8, 13],
            [3.6, 14],
            [3.6, 19.4],
            [4.4, 20],
            [4.2, 21.4],
            [2.6, 25.4],
            [1.4, 27.4],
            [1.8, 28.9],
            [1, 30.9],
            [0.3, 33.4],
            [0, 43.2],
          ],
          8,
          CU
        );
      });
    },
  });

  /* Bratislava Castle: a white block about 76 × 68 m of four storeys under red roofs, a tower at each corner — the
     Crown Tower 47 m — on its hill 82 m over the Danube */
  LMK.def('bratislava', {
    city: 'Bratislava|SK',
    title: 'Bratislava Castle',
    h: 129,
    w: 376,
    build: K => {
      const WH = 0xf1eee5,
        W2 = 0xcfc8b8,
        RT = [0xa8543c, 1.4, RIB.y, 0.4],
        GR = 0x4a6b41,
        Y = 82;
      LMK.hill(
        K,
        0,
        0,
        185,
        110,
        [
          [1, 0],
          [0.86, 28],
          [0.66, 56],
          [0.5, 74],
          [0.44, 80],
          [0.43, 80.2],
        ],
        GR,
        { n: 16, rough: 0.08 }
      );
      mass(K, box(0, 2, 124, 96), 64, Y, W2, { t: [2, 2] });
      const b = box(0, 0, 76, 68);
      mass(K, b, Y, Y + 23, WH);
      B.band(K, b, Y + 22, 1, W2, 0.4);
      pitch(K, -38.6, 38.6, -34.6, 34.6, Y + 23, 8, RT, WH, 14, 14);
      wins(K, b, 'flr', Y + 3, Y + 22, 4, 13, 1.5, 2.6, { side: 11, in: 8 });
      for (const [x, z, w, h1, rh] of [
        [-36, 32, 14, 37, 10],
        [36, 32, 11, 31, 8],
        [-36, -32, 11, 31, 8],
        [36, -32, 11, 31, 8],
      ]) {
        const t = box(x, z, w, w);
        mass(K, t, Y, Y + h1, WH);
        B.band(K, t, Y + h1 - 1, 1, W2, 0.4);
        LMK.pyramid(K, x, z, Y + h1, w + 1.2, rh, RT);
        wins(K, t, (z > 0 ? 'f' : '') + (x < 0 ? 'l' : 'r'), Y + 3, Y + h1 - 2, Math.round((h1 - 5) / 5), 2, 1.5, 2.6, {
          in: 1,
        });
      }
    },
  });

  /* the Hungarian Parliament, Budapest: 268 m along the Danube, 123 m deep, the dome 96 m; pale limestone, red-brown
     roofs, two towers of 73 m before the dome, turrets all along */
  LMK.def('budapest', {
    city: 'Budapest|HU',
    title: 'the Hungarian Parliament',
    h: 96,
    w: 268,
    budget: 8000,
    build: K => {
      const ST = 0xdcd2ba,
        S2 = 0xc4b9a0,
        RF = 0x7a4640,
        DKO = 0x3a342e;
      const main = [-131, 131, -20, 18];
      mass(K, main, 0, 24, ST);
      B.band(K, main, 23, 1, S2, 0.4);
      pitch(K, -131, 131, -20.5, 18.5, 24, 11, RF, ST, 10, 10);
      // the river front: an arcade below, tall pointed windows above, a turret between every few bays
      B.face(K, main, 'f', () => {
        for (const s of [-1, 1])
          B.row(s * 31, s * 96, 13, x => {
            B.win(K, x, 2.5, 2.4, 6, { arch: 'round', off: 0.15 });
            B.win(K, x, 12, 2.2, 9, { arch: 'pointed', off: 0.15 });
          });
      });
      for (const s of [-1, 1])
        for (const x of [33.5, 48.5, 63.5, 78.5, 93.5]) {
          drum(K, s * x, 18.8, 0, 1.5, 30, 6, S2);
          cone(K, s * x, 18.8, 30, 1.9, 12, 6, RF);
        }
      for (const s of [-1, 1]) {
        const p = box(s * 114, 2, 34, 62),
          sd = 'f' + (s < 0 ? 'l' : 'r');
        mass(K, p, 0, 27, ST);
        B.band(K, p, 26, 1, S2, 0.4);
        pitchZ(K, p[0] - 0.5, p[1] + 0.5, p[2] - 0.5, p[3] + 0.5, 27, 13, RF, ST, 13, 13);
        wins(K, p, sd, 2.5, 9, 1, 6, 2.4, 6, { arch: 'round', side: 11, in: 3 });
        wins(K, p, sd, 12, 22, 1, 6, 2.2, 9, { arch: 'pointed', side: 11, in: 3 });
        for (const cx of [p[0], p[1]])
          for (const cz of [p[2], p[3]]) {
            drum(K, cx, cz, 0, 2.6, 34, 8, S2);
            cone(K, cx, cz, 34, 3.1, 16, 8, RF);
          }
      }
      // the middle: the dome's hall standing out toward the river between two towers
      const c = box(0, 6, 58, 56);
      mass(K, c, 0, 30, ST);
      B.band(K, c, 29, 1, S2, 0.4);
      pitchZ(K, c[0] - 0.5, c[1] + 0.5, c[2] - 0.5, c[3] + 0.5, 30, 9, RF, ST, 16, 16);
      B.face(K, c, 'f', () =>
        B.row(-19, 19, 7, x => {
          B.win(K, x, 2.5, 3, 8, { arch: 'pointed', off: 0.15 });
          B.win(K, x, 14, 3, 12, { arch: 'pointed', frame: S2, fw: 0.4, off: 0.15 });
        })
      );
      wins(K, c, 'lr', 12, 26, 1, 3, 2.4, 10, { arch: 'pointed', in: 20 });
      for (const s of [-1, 1]) {
        const x = s * 24.5,
          z = 30,
          t = box(x, z, 8.4, 8.4);
        mass(K, t, 0, 52, ST);
        for (const y of [30, 42, 51]) B.band(K, t, y, 0.8, S2, 0.4);
        B.face(K, t, 'f', () => {
          for (const y of [8, 20, 33]) hole(K, 0, y, 1.8, 7, 'pointed', 0.15, DKO);
          hole(K, 0, 44, 2.4, 6, 'pointed', 0.15, DKO);
        });
        drum(K, x, z, 52, 3.7, 6, 8, ST, { facet: true });
        cone(K, x, z, 58, 4.3, 15, 8, RF);
      }
      drum(K, 0, 4, 30, 15, 22, 16, ST);
      for (let i = -2; i <= 10; i++)
        out(K, 0, 4, 34.5, 14.72, (i / 16) * TAU, () =>
          B.win(K, 0, 0, 2.4, 13, { arch: 'pointed', frame: S2, fw: 0.3, off: 0.15 })
        );
      ring(
        16,
        15.7,
        (x, z) => {
          K.ink(S2).cyl([x, 30, 4 + z], [x, 54, 4 + z], 0.9, 0.7, 5, false);
          cone(K, x, 4 + z, 54, 1.2, 7, 5, RF);
        },
        Math.PI / 16
      );
      LMK.turned(
        K,
        0,
        4,
        52,
        [
          [15.2, 0],
          [14.6, 4],
          [12.6, 10],
          [9.4, 16],
          [6, 21],
          [3.4, 24.5],
          [2.6, 25.5],
        ],
        16,
        RF,
        { facet: true }
      );
      drum(K, 0, 4, 77.5, 2.7, 5, 8, S2);
      cone(K, 0, 4, 82.5, 3.1, 13.5, 8, RF);
    },
  });

  /* the Palace of the Parliament, Bucharest: 270 m along its front and 240 m deep, 84 m high; pale stone, tier upon
     tier, a row of round-headed windows under every cornice */
  LMK.def('bucharest', {
    city: 'Bucharest|RO',
    title: 'the Palace of the Parliament',
    h: 84,
    w: 270,
    budget: 8000,
    build: K => {
      const ST = 0xe3ddcc,
        S2 = 0xcfc8b5,
        FR = 0xf0ebdd;
      const tiers = [
        [268.4, 150, -10, 0, 30, 34],
        [206, 120, -14, 30, 50, 26],
        [124, 96, -16, 50, 68, 16],
        [76, 60, -20, 68, 82, 9],
      ];
      for (const [w, d, cz, y0, y1, cols] of tiers) {
        const b = box(0, cz, w, d),
          side = Math.round((cols * d) / w),
          rows = Math.round((y1 - y0 - 12) / 5);
        mass(K, b, y0, y1, ST);
        B.band(K, b, y1 - 1.6, 1.6, S2, 0.6);
        if (rows > 0) wins(K, b, 'flr', y0 + 2.2, y1 - 9.6, rows, cols, 2.4, 3, { side, in: 4 });
        wins(K, b, 'flr', y1 - 9.4, y1 - 2, 1, cols, 2.6, 6.4, { arch: 'round', frame: FR, fw: 0.4, side, in: 4 });
      }
      mass(K, box(0, -20, 62, 46), 82, 84, S2);
      // the middle of the front stands out behind columns; a pavilion at each end
      const m = box(0, 67, 66, 8);
      mass(K, m, 0, 31.5, ST);
      B.band(K, m, 30, 1.6, S2, 0.6);
      B.columns(
        K,
        Array.from({ length: 10 }, (_, i) => -29.7 + i * 6.6),
        73,
        7,
        29,
        1.2,
        FR,
        { n: 6 }
      );
      K.ink(S2).slab(-33, 33, 0, 7, 71, 76, { skip: '-y' });
      B.face(K, m, 'f', () =>
        B.row(-29.7, 29.7, 9, x => {
          LMK.hole(K, x, 8, 3, 6, 'round', 0.15, 0x4a443a);
          B.win(K, x, 18, 2.6, 7, { arch: 'round', off: 0.15 });
        })
      );
      for (const s of [-1, 1]) {
        const p = box(s * 117, 62, 34, 20);
        mass(K, p, 0, 34, ST);
        B.band(K, p, 32.4, 1.6, S2, 0.6);
        wins(K, p, 'f' + (s < 0 ? 'l' : 'r'), 2.2, 22, 4, 5, 2.4, 3, { side: 3, in: 2 });
        wins(K, p, 'f' + (s < 0 ? 'l' : 'r'), 23, 30.5, 1, 5, 2.6, 6.4, {
          arch: 'round',
          frame: FR,
          fw: 0.4,
          side: 3,
          in: 2,
        });
      }
    },
  });

  /* the Alexander Nevsky Cathedral, Sofia: 72 m long, 42 m wide; the gilded dome 45 m, the bell tower 53 m at the
     west; pale stone, green half domes stepping down round the middle */
  LMK.def('sofia', {
    city: 'Sofia|BG',
    title: 'the Alexander Nevsky Cathedral',
    h: 53,
    w: 75,
    budget: 6000,
    build: K =>
      turnR(K, -3, 0, 0.5, () => {
        const ST = [0xe6dfcc, 1.6, RIB.y, 0.15],
          S2 = 0xcfc7b2,
          CU = 0x6fa08c,
          DKO = 0x34302b,
          GOLD = 0xe0a93a;
        const RW = { arch: 'round', frame: S2, fw: 0.3, off: 0.15 };
        const gold = (x, z, y, r, h, n) => {
          K.ink(GOLD, KIND.metal);
          LMK.turned(K, x, z, y, P.dome(r, h, 5), n, null);
        };
        const b = [-22, 28, -21, 21];
        mass(K, b, 0, 16, ST);
        B.band(K, b, 15.2, 0.8, S2, 0.4);
        K.ink(CU).slab(-22, 28, 16, 18, -21, 21, { t: [4, 4], skip: '-y' });
        wins(K, b, 'f', 3, 14, 2, 8, 1.6, 4, RW);
        const c = box(3, 0, 34, 34);
        mass(K, c, 0, 26, ST);
        B.band(K, c, 25.2, 0.8, S2, 0.4);
        for (const [x, z] of [
          [3, 17],
          [3, -17],
          [20, 0],
          [-14, 0],
        ]) {
          drum(K, x, z, 16, 9.4, 6, 14, ST);
          LMK.dome(K, x, z, 22, 9.6, 6.5, 14, CU);
        }
        for (const a of [0.25, 0.5, 0.75]) out(K, 3, 17, 17.2, 9.3, a * Math.PI, () => B.win(K, 0, 0, 1.4, 4, RW));
        for (const x of [-10, 16])
          for (const z of [-13, 13]) {
            drum(K, x, z, 26, 4, 4.5, 10, ST);
            LMK.dome(K, x, z, 30.5, 4.3, 4, 10, CU);
          }
        drum(K, 3, 0, 26, 9.6, 10.5, 16, ST);
        for (let i = 0; i < 16; i++) out(K, 3, 0, 28, 9.45, (i / 16) * TAU, () => B.win(K, 0, 0, 1.5, 6.6, RW));
        gold(3, 0, 36.5, 10, 8.5, 16);
        cross(K, 3, 44.8, 0, 4.2);
        drum(K, 28, 0, 0, 8.5, 14, 12, ST);
        LMK.dome(K, 28, 0, 14, 8.7, 6, 12, CU);
        // the porch and the bell tower at the west
        const n = [-36, -22, -15, 15];
        mass(K, n, 0, 14, ST);
        K.ink(CU).slab(-36, -22, 14, 16, -15, 15, { t: [3, 3], skip: '-y' });
        B.face(K, n, 'l', () => {
          for (const x of [-8, 0, 8]) hole(K, x, 0, 4.4, 9, 'round', 0.15, DKO);
        });
        const t = box(-27, 0, 11.5, 11.5);
        mass(K, t, 0, 38, ST);
        for (const y of [20, 30, 37.2]) B.band(K, t, y, 0.8, S2, 0.4);
        for (const s of 'lf')
          B.face(K, t, s, () => {
            hole(K, 0, 21.5, 3.8, 7.6, 'round', 0.15, DKO);
            for (const X of [-2.4, 2.4]) hole(K, X, 31.4, 1.8, 5, 'round', 0.15, DKO);
          });
        drum(K, -27, 0, 38.8, 5, 6.2, 12, ST);
        for (let i = 0; i < 12; i++)
          out(K, -27, 0, 39.6, 4.85, (i / 12) * TAU, () => hole(K, 0, 0, 1.1, 4.2, 'round', 0.15, DKO));
        gold(-27, 0, 45, 5.3, 4.6, 12);
        cross(K, -27, 49.5, 0, 3.5, GOLD, 0.2);
      }),
  });
  /* the Church of Saint Sava, Belgrade: 91 × 81 m, white marble under green copper; the dome 70 m, its gilded cross
     12 m more; four arms under half domes, a bell tower of 44 m in each corner between them */
  LMK.def('belgrade', {
    city: 'Belgrade|RS',
    title: 'the Church of Saint Sava',
    h: 82,
    w: 91,
    budget: 6000,
    build: K => {
      const WH = [0xf0eee6, 2, RIB.y, 0.08],
        W2 = 0xd6d3c8,
        CU = 0x5f9a8c,
        GOLD = 0xe0a93a,
        DKO = 0x34302b;
      const RW = { arch: 'round', frame: W2, fw: 0.35, off: 0.15 };
      const c = box(0, 0, 44, 44);
      mass(K, c, 0, 38, WH);
      B.band(K, c, 37, 1, W2, 0.5);
      for (let q = 0; q < 4; q++)
        K.at([0, 0, 0, (q * Math.PI) / 2], () => {
          const a = [-18, 18, 20, q % 2 ? 44.9 : 40.4];
          mass(K, a, 0, 27, WH);
          B.band(K, a, 26, 1, W2, 0.5);
          LMK.dome(K, 0, a[3] - 19, 27, 18.4, 12, 20, CU);
          if (q === 2) return;
          B.face(K, a, 'f', () => {
            hole(K, 0, 0, 4.4, 8.5, 'round', 0.15, DKO);
            for (const x of [-10.5, 0, 10.5]) B.win(K, x, 11.5, 3.4, 12, RW);
          });
          wins(K, a, 'lr', 6, 22, 1, 2, 2.6, 13, { ...RW, in: 6 });
        });
      for (const x of [-25, 25])
        for (const z of [-25, 25]) {
          const t = box(x, z, 10, 10);
          mass(K, t, 0, 40, WH);
          B.band(K, t, 39, 1, W2, 0.4);
          for (const s of (z > 0 ? 'f' : '') + (x < 0 ? 'l' : 'r'))
            B.face(K, t, s, () => {
              hole(K, 0, 29, 2.6, 7, 'round', 0.15, DKO);
              B.win(K, 0, 8, 1.6, 6, RW);
              B.win(K, 0, 18, 1.6, 6, RW);
            });
          drum(K, x, z, 40, 4.2, 3, 10, WH);
          LMK.dome(K, x, z, 43, 4.6, 4, 10, CU);
          cross(K, x, 46.8, z, 3.2, GOLD, 0.2);
        }
      drum(K, 0, 0, 38, 16.5, 14, 24, WH);
      for (let i = -3; i <= 15; i++)
        out(K, 0, 0, 41, 16.35, ((i + 0.5) / 24) * TAU, () => B.win(K, 0, 0, 1.7, 8.4, RW));
      LMK.turned(
        K,
        0,
        0,
        51.4,
        [
          [16.5, 0],
          [17.3, 0.3],
          [17.3, 1.2],
          [16.5, 1.4],
        ],
        24,
        W2,
        { caps: 'both' }
      );
      LMK.dome(K, 0, 0, 52.6, 17, 17, 24, CU, { m: 6 });
      cross(K, 0, 69.4, 0, 12.6, GOLD, 0.45);
    },
  });

  /* Petrovaradin Fortress, Novi Sad: the Upper Fortress on its rock 40 m over the Danube — brick ramparts in
     bastions, the long barracks under red roofs, the white clock tower on a bastion */
  LMK.def('novi-sad', {
    city: 'Novi Sad|RS',
    title: 'Petrovaradin Fortress',
    h: 66,
    w: 455,
    build: K => {
      const GR = 0x55733f,
        WL = [0xb89f72, 1.2, RIB.y, 0.3],
        TOP = 0x6f8a4c,
        WH = 0xe9e2cf,
        RT = [0xa8543c, 1.4, RIB.y, 0.4],
        Y = 42;
      LMK.hill(
        K,
        0,
        0,
        225,
        95,
        [
          [1, 0],
          [0.94, 10],
          [0.9, 22],
          [0.88, 24],
        ],
        GR,
        { n: 16, rough: 0.06 }
      );
      const plan = [
        [-190, 30],
        [-150, 52],
        [-112, 30],
        [-45, 30],
        [-10, 56],
        [30, 30],
        [95, 30],
        [130, 54],
        [165, 30],
        [190, 30],
        [190, -45],
        [-190, -45],
      ];
      ink(K, WL).loft(
        [
          [1.04, 18],
          [1, Y],
        ].map(([k, y]) => ({ pts: plan.map(([x, z]) => [x * k, y, z * k]) })),
        { crease: 1 }
      );
      K.ink(TOP).cap(
        [
          [-190, Y, 30],
          [190, Y, 30],
          [190, Y, -45],
          [-190, Y, -45],
        ],
        [0, 1, 0]
      );
      for (const i of [0, 3, 6])
        K.cap(
          plan.slice(i, i + 3).map(([x, z]) => [x, Y, z]),
          [0, 1, 0]
        );
      for (const [b, h, rh] of [
        [[-120, 60, -22, -8], 11, 5],
        [[80, 150, -18, -4], 9, 4],
        [[-172, -138, -12, 2], 8, 4],
        [[-30, 20, 4, 16], 7, 3.5],
      ]) {
        mass(K, b, Y, Y + h, WH);
        pitch(K, b[0] - 0.5, b[1] + 0.5, b[2] - 0.5, b[3] + 0.5, Y + h, rh, RT, WH, 5, 5);
        wins(K, b, 'f', Y + 1.5, Y + h - 0.5, Math.round(h / 4.5), Math.round((b[1] - b[0]) / 6), 1.3, 2);
      }
      const t = box(128, 41, 7, 7);
      mass(K, t, Y, Y + 15, WH);
      B.band(K, t, Y + 14.4, 0.6, 0xcfc8b6, 0.3);
      for (const s of 'flr')
        B.face(K, t, s, () => {
          K.ink(0x23262b).circ(0, Y + 10.4, 2.5, 0.15, 12);
          K.ink(0xf3efe2).circ(0, Y + 10.4, 2.1, 0.3, 12);
        });
      LMK.turned(
        K,
        128,
        41,
        Y + 15,
        [
          [5.2, 0],
          [3.4, 2],
          [2.2, 3],
          [2.2, 5],
          [2.7, 5.4],
          [1.2, 7.4],
          [0, 9],
        ],
        8,
        0x4a4e52
      );
    },
  });

  /* Zagreb Cathedral: 77 m long, 46 m wide; two neo-Gothic towers whose spires reach 108 m; pale stone */
  LMK.def('zagreb', {
    city: 'Zagreb|HR',
    title: 'Zagreb Cathedral',
    h: 108,
    w: 74,
    budget: 6000,
    build: K =>
      turnR(K, 0, 4, 0.85, () => {
        const ST = [0xd3cab4, 2.2, RIB.y, 0.12],
          S2 = 0xe2dccb,
          RF = [0x8a5a44, 1.4, RIB.y, 0.4],
          FR = 0xefeadc,
          DKO = 0x34302b;
        const WN = { arch: 'pointed', frame: FR, fw: 0.35, off: 0.15 };
        mass(K, [-23, 30, -17, 17], 0, 16, ST);
        ink(K, RF).slab(-23, 30, 16, 19.5, -17, 17, { t: [0, 8.5], skip: '-y' });
        mass(K, [-23, 30, -8, 8], 0, 27, ST);
        pitch(K, -36, 30, -8.6, 8.6, 27, 12, RF, ST);
        drum(K, 30, 0, 0, 8, 27, 10, ST);
        cone(K, 30, 0, 27, 8.6, 12, 10, RF);
        wins(K, [-23, 30, -17, 17], 'f', 4, 15, 1, 6, 2.8, 9, WN);
        wins(K, [-23, 30, -8, 8], 'f', 20, 26.5, 1, 6, 2.4, 5.6, WN);
        for (const a of [-0.2, 0, 0.2, 0.4]) out(K, 30, 0, 8, 7.65, a * Math.PI, () => B.win(K, 0, 0, 2.2, 16, WN));
        for (let i = 1; i <= 6; i++) {
          const x = -23 + (53 * i) / 6;
          ink(K, ST).slab(x - 0.8, x + 0.8, 0, 19, 17, 19, { skip: '-y' });
          cone(K, x, 18, 19, 1.3, 5, 4, S2);
        }
        const c = [-36.5, -23, -5.8, 5.8];
        mass(K, c, 0, 38, ST);
        B.face(K, c, 'l', () => {
          hole(K, 0, 0, 5, 10, 'pointed', 0.15, DKO);
          K.ink(S2).poly(
            [
              [-4.4, 10.6],
              [4.4, 10.6],
              [0, 17],
            ],
            0.15
          );
          K.ink(FR).circ(0, 25, 4, 0.15, 14);
          K.glass(GLASS.room, 21).circ(0, 25, 3.4, 0.3, 14);
        });
        for (const s of [-1, 1]) {
          const x = -30,
            z = s * 12.3,
            t = box(x, z, 13, 13);
          mass(K, t, 0, 52, ST);
          B.corners(K, t, 0, 52, S2, 1.8, 0.6);
          for (const y of [18, 35, 51]) B.band(K, t, y, 0.8, S2, 0.4);
          for (const sd of s > 0 ? 'lf' : 'l')
            B.face(K, t, sd, () => {
              B.win(K, 0, 5, 2.4, 9, WN);
              B.win(K, 0, 21, 2.6, 11, WN);
              for (const X of [-2.4, 2.4]) hole(K, X, 38, 2.2, 10.5, 'pointed', 0.15, DKO);
            });
          drum(K, x, z, 52, 6, 14, 8, ST, { facet: true });
          for (let i = 0; i < 8; i++)
            out(K, x, z, 54, 5.55, (i / 8) * TAU, () => hole(K, 0, 0, 2.2, 10, 'pointed', 0.15, DKO));
          for (const dx of [-5.4, 5.4])
            for (const dz of [-5.4, 5.4]) {
              mass(K, box(x + dx, z + dz, 2.4, 2.4), 52, 60, ST);
              cone(K, x + dx, z + dz, 60, 1.7, 10, 4, S2);
            }
          LMK.turned(
            K,
            x,
            z,
            66,
            [
              [6.1, 0],
              [0.5, 38],
              [0, 39],
            ],
            8,
            [0xdcd5c2, 2, RIB.y, 0.3],
            { facet: true }
          );
          cross(K, x, 104.8, z, 3.2, 0xd9ae3c, 0.15);
        }
      }),
  });

  /* Ljubljana Castle on Castle Hill, 78 m over the old town: ranges of pale walls and red roofs round a five-sided
     court, round towers, the outlook tower with its flag */
  LMK.def('ljubljana', {
    city: 'Ljubljana|SI',
    title: 'Ljubljana Castle',
    h: 112,
    w: 427,
    build: K => {
      const GR = 0x3f6238,
        WH = 0xe8e2d2,
        W2 = 0xcfc8b6,
        RT = [0xa8543c, 1.4, RIB.y, 0.4],
        Y = 78;
      LMK.hill(
        K,
        0,
        0,
        210,
        120,
        [
          [1, 0],
          [0.88, 26],
          [0.68, 52],
          [0.5, 70],
          [0.42, 78],
          [0.41, 78.2],
        ],
        GR,
        { n: 16, rough: 0.09 }
      );
      mass(K, box(0, 4, 122, 86), 66, Y, W2, { t: [2, 2] });
      for (const [b, h, rh, zr] of [
        [[-50, 50, 30, 43], 13, 6, 0],
        [[-58, -44, -32, 32], 12, 6, 1],
        [[44, 58, -32, 38], 14, 6, 1],
        [[-50, 50, -38, -26], 12, 6, 0],
      ]) {
        mass(K, b, Y, Y + h, WH);
        (zr ? pitchZ : pitch)(K, b[0] - 0.5, b[1] + 0.5, b[2] - 0.5, b[3] + 0.5, Y + h, rh, RT, WH, 4, 4);
        wins(K, b, zr ? (b[0] < 0 ? 'l' : 'r') : 'f', Y + 2, Y + h - 0.5, 2, zr ? 0 : 14, 1.4, 2.4, { side: 9 });
      }
      drum(K, 53, 41, 66, 8.5, 28, 12, WH);
      cone(K, 53, 41, Y + 16, 9.2, 8, 12, RT, { facet: false });
      drum(K, -52, 41, 66, 7, 24, 5, WH, { facet: true });
      cone(K, -52, 41, Y + 12, 7.6, 6, 5, RT);
      // the outlook tower
      const t = box(-32, 24, 9, 9);
      mass(K, t, Y, Y + 27, WH);
      B.band(K, t, Y + 25.6, 1.4, W2, 0.6);
      crown(K, t, Y + 27, 4, 4, 1.2, 1.5, WH);
      wins(K, t, 'fl', Y + 15, Y + 24, 2, 1, 1.2, 2.2);
      K.ink(0x8a8a86, KIND.metal).cyl([-32, Y + 27, 24], [-32, 112, 24], 0.16, 0.08, 4);
      K.ink(0x4a9a4e).quadO([-32, 109, 24], [-27.4, 109, 24], [-27.4, 111.8, 24], [-32, 111.8, 24], [0, 0, 1]);
      K.quadO([-32, 109, 23.9], [-27.4, 109, 23.9], [-27.4, 111.8, 23.9], [-32, 111.8, 23.9], [0, 0, -1]);
    },
  });

  /* the City Hall (Vijećnica), Sarajevo: three-sided, about 56 m along its river front; walls in bands of ochre and
     terracotta, a loggia of arches in the middle of the front between two towers, merlons, a six-sided dome: 32 m */
  LMK.def('sarajevo', {
    city: 'Sarajevo|BA',
    title: 'the City Hall (Vijećnica)',
    h: 32,
    w: 58,
    build: K => {
      const OC = [0xd99a52, 1.5, RIB.y, 0.6],
        TC = 0xb5653a,
        LT = 0xedd9a6,
        DKO = 0x3a2e26,
        DM = 0x6f8088;
      const RW = { arch: 'round', frame: LT, fw: 0.3, off: 0.15 };
      ink(K, OC).loft(
        [0, 20].map(y => ({
          pts: [
            [-28, y, 16],
            [28, y, 16],
            [0, y, -33],
          ],
        })),
        { caps: 'front', crease: 1 }
      );
      K.ink(TC).slab(-28.3, 28.3, 19, 20.4, 15.4, 16.5);
      B.merlons(K, [-28, 28, 16, 16.5], 20.4, LT, { w: 0.9, h: 1.3 });
      const bays = (x0, x1, n) =>
        B.row(x0, x1, n, x => {
          B.win(K, x, 2.5, 1.7, 4.4, RW);
          B.win(K, x, 9.4, 1.7, 3.8, RW);
          B.win(K, x, 14.8, 1.5, 2.8, { arch: 'round', off: 0.15 });
        });
      K.at([0, 0, 16], () => {
        bays(-20.6, -11, 3);
        bays(11, 20.6, 3);
      });
      // the middle of the front: arches below, the glazed loggia above; a tower at each end of the front
      const m = box(0, 19, 22, 6);
      B.arcade(K, -11, 11, 22, 0, 9.6, 5, OC, { pw: 0.9, ya: 8.6, th: 1.2 });
      for (const s of [-1, 1]) ink(K, OC).slab(s * 10.5 - 0.5, s * 10.5 + 0.5, 0, 9.6, 16, 20.8, { skip: '-y' });
      mass(K, m, 9.6, 23, OC);
      B.band(K, m, 22.2, 1.2, TC, 0.4);
      B.merlons(K, m, 23.4, LT, { w: 0.9, h: 1.3 });
      B.face(K, m, 'f', () => B.row(-10, 10, 5, x => B.win(K, x, 11.2, 2.6, 8, { ...RW, fw: 0.4 })));
      for (const s of [-1, 1]) {
        const t = box(s * 24.4, 14.6, 7.6, 7.6);
        mass(K, t, 0, 25, OC);
        B.band(K, t, 23.8, 1.2, TC, 0.3);
        B.merlons(K, t, 25, LT, { w: 0.9, h: 1.3 });
        for (const sd of 'f' + (s < 0 ? 'l' : 'r'))
          B.face(K, t, sd, () => {
            B.win(K, 0, 2.5, 1.7, 4.4, RW);
            B.win(K, 0, 9.4, 1.7, 3.8, RW);
            B.win(K, 0, 15.5, 2.4, 5.6, RW);
          });
      }
      drum(K, 0, -3, 20, 9.5, 4.5, 6, OC, { facet: true });
      LMK.turned(K, 0, -3, 24.5, P.dome(9.8, 5.5, 4), 6, DM, { facet: true });
      K.ink(0x8a8a86, KIND.metal).cyl([0, 29.8, -3], [0, 32, -3], 0.3, 0.06, 5);
    },
  });

  /* the Old Bridge (Stari Most), Mostar: one arch of pale stone spanning 28.7 m and rising 12 m, its crown 21 m over
     the river, 4 m wide, the roadway peaked over it; a tower on each bank — Tara and Halebija */
  LMK.def('mostar', {
    city: 'Mostar|BA',
    title: 'the Old Bridge (Stari Most)',
    h: 38,
    w: 120,
    build: K => {
      const ST = [0xdbd5c5, 0.8, RIB.y, 0.2],
        RK = [0xa39b86, 3, RIB.y, 0.12],
        SL = 0x8d8a82,
        DKO = 0x3a352e,
        PL = 0xe6dfcd;
      const R = 14.58,
        CY = 6.44,
        HS = 14.35,
        N = 16,
        ZH = 2,
        BANK = 16.5;
      const top = x => Math.max(BANK, 22.9 - 0.44 * Math.abs(x)),
        arc = x => CY + Math.sqrt(Math.max(0, R * R - x * x));
      for (const s of [-1, 1]) mass(K, s > 0 ? [HS, 60, -16, 16] : [-60, -HS, -16, 16], 0, BANK, RK, { t: [0, 2] });
      ink(K, ST);
      for (let i = 0; i < N; i++) {
        const xa = -HS + (2 * HS * i) / N,
          xb = -HS + (2 * HS * (i + 1)) / N,
          ya = arc(xa),
          yb = arc(xb),
          ta = top(xa),
          tb = top(xb);
        K.quadO([xa, ya, ZH], [xb, yb, ZH], [xb, tb, ZH], [xa, ta, ZH], [0, 0, 1]);
        K.quadO([xa, ya, -ZH], [xb, yb, -ZH], [xb, tb, -ZH], [xa, ta, -ZH], [0, 0, -1]);
        K.quadO([xa, ya, -ZH], [xb, yb, -ZH], [xb, yb, ZH], [xa, ya, ZH], [-(xa + xb) / 2, CY - (ya + yb) / 2, 0]);
        K.quadO([xa, ta, -ZH], [xb, tb, -ZH], [xb, tb, ZH], [xa, ta, ZH], [0, 1, 0]);
      }
      // the towers and the houses beside them, under roofs of stone slabs
      drum(K, -24, -3, 0, 6, 33, 12, ST);
      cone(K, -24, -3, 33, 6.7, 4, 12, SL, { facet: false });
      for (const a of [0.3, 0.5, 0.7])
        out(K, -24, -3, 27, 6, a * Math.PI, () => hole(K, 0, 0, 0.8, 1.6, '', 0.15, DKO));
      const t = box(23.5, -2, 9, 9);
      mass(K, t, 0, 32, ST);
      LMK.pyramid(K, 23.5, -2, 32, 10.2, 6, SL);
      for (const s of 'fl')
        B.face(K, t, s, () => {
          for (const y of [20, 26.5]) hole(K, 0, y, 0.9, 1.8, '', 0.15, DKO);
        });
      for (const [x, w, h] of [
        [-41, 15, 7],
        [43, 17, 8],
        [-55, 9, 5],
      ]) {
        const b = box(x, -5, w, 11);
        mass(K, b, BANK - 1, BANK + h, PL);
        pitch(K, b[0] - 0.4, b[1] + 0.4, b[2] - 0.4, b[3] + 0.4, BANK + h, 3, SL, PL);
        wins(K, b, 'f', BANK + 1.5, BANK + h - 0.3, Math.round(h / 3.4), Math.round(w / 3.5), 0.9, 1.5);
      }
    },
  });

  /* the Parthenon on the Acropolis, Athens: the rock about 300 × 150 m and 72 m over the city round it, walls along
     its edge; the temple 69.5 × 30.9 m, 8 by 17 columns of 10.4 m, 18 m to the tip of its pediments */
  LMK.def('athens', {
    city: 'Athens|GR',
    title: 'the Parthenon on the Acropolis',
    h: 91.6,
    w: 446,
    budget: 6000,
    build: K => {
      const OL = 0x6f7f52,
        RK = [0xbfb294, 3, RIB.y, 0.25],
        WL = [0xcdbf9f, 1.2, RIB.y, 0.3],
        MB = 0xe8dcc0,
        M2 = 0xd2c5a6,
        Y = 72;
      LMK.hill(
        K,
        0,
        0,
        220,
        125,
        [
          [1, 0],
          [0.84, 22],
          [0.7, 40],
          [0.62, 46],
        ],
        OL,
        { n: 16, rough: 0.08 }
      );
      LMK.hill(
        K,
        0,
        0,
        152,
        76,
        [
          [1, 36],
          [0.98, 54],
          [0.94, 66],
          [0.92, Y],
          [0.9, Y + 0.2],
        ],
        RK,
        { n: 14, rough: 0.05, seed: 2 }
      );
      mass(K, [-95, 95, 58, 68], 46, Y + 1, WL, { t: [0, 1] });
      // the gateway at the west end, a small temple behind
      mass(K, box(-112, 6, 26, 20), Y - 6, Y + 8, MB);
      pitchZ(K, -125.4, -98.6, -4.4, 16.4, Y + 8, 3, M2, MB);
      B.columns(K, [-121, -115, -109, -103], 17.6, Y - 3, Y + 7, 0.8, MB, { n: 6 });
      mass(K, box(-20, -34, 22, 11), Y, Y + 8, MB);
      pitch(K, -31.4, -8.6, -39.9, -28.1, Y + 8, 2.4, M2, MB);
      K.at([18, Y, 24, 0.2], () => {
        K.ink(M2).slab(-36.2, 36.2, 0, 0.8, -16.9, 16.9, { skip: '-y' });
        K.ink(MB).slab(-34.75, 34.75, 0.8, 1.6, -15.45, 15.45);
        K.ink(M2).slab(-24, 24, 1.6, 11.6, -8, 8);
        const col = (x, z) => K.cyl([x, 1.6, z], [x, 12, z], 0.95, 0.75, 6, false);
        K.ink(MB);
        for (let i = 0; i < 17; i++) for (const z of [-14.3, 14.3]) col(-33.6 + (67.2 * i) / 16, z);
        for (let j = 1; j < 7; j++) for (const x of [-33.6, 33.6]) col(x, -14.3 + (28.6 * j) / 7);
        for (const s of [-1, 1]) {
          K.slab(-34.7, 34.7, 12, 15.3, s * 14.3 - 1.1, s * 14.3 + 1.1);
          K.slab(s * 33.6 - 1.1, s * 33.6 + 1.1, 12, 15.3, -13.2, 13.2);
          K.prism(
            [
              [15.3, -15.4],
              [15.3, 15.4],
              [19.6, 0],
            ],
            s * 33.6 - 1.1,
            s * 33.6 + 1.1
          );
        }
      });
    },
  });
})();
