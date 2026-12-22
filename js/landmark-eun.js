'use strict';
/* Landmarks: Northern Europe, Britain and Ireland, France and the Benelux. */
(() => {
  const B = BUILD,
    P = BUILD.P,
    TAU = Math.PI * 2,
    { wins, box, ring, mass, hole } = LMK,
    GOLD = 0xd9a93a,
    SHADE = 0x2c2a27,
    ink = (K, c) => (Array.isArray(c) ? K.ribs(...c) : K.ink(c));

  /* a church's vessel along z from z0 (its east end) to z1: the nave hw to each side with walls up to yn and a roof
     with gables up to yr; aisles ha wide with walls up to ya under lean-to roofs (ha 0: none); windows with pointed
     heads down both sides, o.bays of them; o.butt: piers that deep against the aisles, with pinnacles and flyers */
  function vessel(K, z0, z1, hw, yn, yr, ha, ya, wall, roofc, o = {}) {
    const n = [-hw, hw, z0, z1],
      bays = o.bays ?? Math.max(1, Math.round((z1 - z0) / 7)),
      rise = ha ? (o.lean ?? ha * 0.45) : 0,
      arch = o.arch ?? 'pointed';
    if (ha) {
      const a = [-hw - ha, hw + ha, z0, z1];
      B.walls(K, a, 0, ya, wall);
      for (const s of [-1, 1])
        ink(K, roofc).loft(
          [z0, z1].map(z => ({
            pts: [
              [s * (hw + ha + 0.3), ya, z],
              [s * hw, ya, z],
              [s * hw, ya + rise, z],
            ],
          })),
          { caps: 'both', crease: 1 }
        );
      wins(K, a, 'lr', ya * 0.22, ya * 0.9, 1, bays, o.aw ?? 1.8, ya * 0.62, { arch, side: bays });
      if (o.butt)
        for (const s of [-1, 1])
          for (let i = 0; i <= bays; i++) {
            const z = z0 + ((z1 - z0) * i) / bays,
              x = s * (hw + ha + o.butt / 2),
              yt = ya + rise + 3;
            ink(K, wall).slab(x - o.butt / 2, x + o.butt / 2, 0, yt, z - 0.7, z + 0.7, { skip: '-y' });
            LMK.pyramid(K, x, z, yt, 1.5, 4.5, o.pin ?? wall);
            K.cyl([x, yt - 2.5, z], [s * hw, yn - 3, z], 0.45, 0.45, 4, false);
          }
    }
    B.walls(K, n, 0, yn, wall);
    wins(K, n, 'lr', ya + rise + 1.2, yn - 0.8, 1, bays, o.cw ?? 2, (yn - ya - rise - 2.4) * 0.9, { arch, side: bays });
    return B.roof(K, n, yn, P.gable(yr - yn), roofc, { gable: true, wall, ridge: 'z', ov: 0.3, ovg: 0.15 });
  }
  /* a clock's face on a wall that faces +z of the frame it is written in: a dark rim and the dial */
  function clock(K, x, y, r, off, face = 0xeeeadc, rim = 0x2a2c2e) {
    K.ink(rim).circ(x, y, r * 1.16, off, 14);
    K.ink(face).circ(x, y, r, off + 0.15, 14);
    K.ink(rim).rect(x - r * 0.06, y, x + r * 0.06, y + r * 0.8, off + 0.3);
    return K.rect(x, y - r * 0.06, x + r * 0.55, y + r * 0.06, off + 0.3);
  }
  /* a small tower's point: a square block and a pyramid on it */
  function pinnacle(K, x, z, y, w, h, wall, top = wall) {
    mass(K, box(x, z, w, w), y, y + h * 0.4, wall);
    LMK.pyramid(K, x, z, y + h * 0.4, w * 1.15, h * 0.6, top);
  }

  /* Stockholm City Hall (Stadshuset): dark red brick round two courts, about 106 m along the water; the tower at
     its south-east corner 106 m to the three crowns; green copper roofs, an arcade toward the water */
  LMK.def('stockholm', {
    city: 'Stockholm|SE',
    title: 'Stockholm City Hall',
    h: 106,
    w: 106,
    build: K => {
      const BR = [0x8c4a37, 1.6, RIB.y, 0.3],
        CU = 0x6c9c88,
        ST = 0xb3a48e,
        b = [-53.5, 35, -30, 26],
        tx = 43.5,
        tz = 18,
        t = box(tx, tz, 17, 17);
      B.walls(K, b, 0, 19, BR);
      B.band(K, b, 19, 0.8, ST, 0.3);
      // the wings round the two courts under their steep roofs
      for (const [w, ridge] of [
        [[-53.5, 35, 12, 26], 'x'],
        [[-53.5, 35, -30, -16], 'x'],
        [[-53.5, -39.5, -17, 13], 'z'],
        [[21, 35, -17, 13], 'z'],
        [[-12, 2, -17, 13], 'z'],
      ])
        B.roof(K, w, 19.8, P.gable(9), CU, { gable: true, wall: BR, ridge, ov: 0.3, ovg: 0.1 });
      // the front to the water: the arcade, the tall windows of the gallery over it
      B.face(K, b, 'f', W => B.row(-W / 2 + 3, W / 2 - 3, 13, x => hole(K, x, 0.6, 4.4, 7, 'round', 0.2, SHADE)));
      wins(K, b, 'f', 10.5, 18.5, 1, 15, 2.2, 6, { arch: 'round', in: 3 });
      wins(K, b, 'lr', 3, 18, 2, 8, 1.8, 4.5, {});
      // a turret at the west corner, a flèche on the south wing
      mass(K, box(-50, 22, 6, 6), 19, 27, BR);
      LMK.cone(K, -50, 22, 27, 3.6, 9, 8, CU);
      K.ink(GOLD, KIND.metal).cyl([-50, 36, 22], [-50, 39, 22], 0.25, 0.08, 5);
      LMK.drum(K, -14, 19, 28, 1.4, 3, 8, CU);
      LMK.cone(K, -14, 19, 31, 1.6, 9, 8, CU);
      // the tower: its brick shaft drawn in toward the top, the open lantern of copper, the three crowns
      mass(K, t, 0, 73, BR, { t: [1.7, 1.7] });
      B.band(K, box(tx, tz, 13.6, 13.6), 73, 1.2, ST, 0.5);
      for (const s of 'flr') B.face(K, t, s, () => B.row(-5, 5, 3, x => hole(K, x, 2, 1.6, 5, 'round', 0.2, SHADE)));
      const u = box(tx, tz, 10.4, 10.4);
      B.walls(K, u, 74.2, 83, BR);
      for (const s of 'flr') B.face(K, u, s, () => B.row(-4.4, 4.4, 3, x => hole(K, x, 75.4, 1.7, 5.8, 'round', 0.2, SHADE)));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) pinnacle(K, tx + sx * 5.9, tz + sz * 5.9, 74.2, 1.7, 8, BR, CU);
      B.band(K, u, 83, 0.7, ST, 0.4);
      ring(8, 3.7, (x, z) => K.ink(CU).cyl([tx + x, 83.7, tz + z], [tx + x, 91, tz + z], 0.4, 0.4, 5, false));
      LMK.drum(K, tx, tz, 83.7, 2.2, 7.3, 8, 0x4a6a60);
      LMK.turned(
        K,
        tx,
        tz,
        91,
        [
          [4.7, 0],
          [4.3, 1.2],
          [2.3, 3.6],
          [1.3, 5.4],
          [0.9, 8.6],
          [0.2, 11.6],
        ],
        8,
        CU
      );
      K.ink(GOLD, KIND.metal).cyl([tx, 102, tz], [tx, 106, tz], 0.16, 0.16, 4);
      for (const [dx, y] of [
        [-1.1, 102.6],
        [1.1, 102.6],
        [0, 104.4],
      ])
        LMK.drum(K, tx + dx, tz, y, 0.85, 1.1, 6, null);
    },
  });

  /* the Turning Torso, Malmö: 190 m; nine cubes of five floors about a round core, each turned a little further —
     a quarter turn from the ground to the top; a steel spine with struts up the pointed side */
  LMK.def('malmo', {
    city: 'Malmö|SE',
    title: 'the Turning Torso',
    h: 190,
    w: 38,
    build: K => {
      const WH = 0xe6e7e4,
        TINT = 0x22323e,
        H = 190,
        UNIT = 21.1,
        CUBE = 17.5,
        Y0 = 3.7,
        PL = [
          [-9, -11],
          [6, -11],
          [19, 0],
          [6, 11],
          [-9, 11],
        ],
        pt = (u, v, y, k = 1) => {
          const a = (y / H) * (Math.PI / 2),
            c = Math.cos(a),
            s = Math.sin(a);
          return [k * (u * c - v * s), y, k * (u * s + v * c)];
        },
        at = (y, k) => ({ pts: PL.map(([u, v]) => pt(u, v, y, k)) });
      // what is between the cubes: the core and the set-back floors
      K.ink(0x5d676d).loft(
        Array.from({ length: 10 }, (_, i) => at(((H - 1) * i) / 9, 0.8)),
        { caps: 'front', crease: 30 }
      );
      for (let k = 0; k < 9; k++) {
        const y0 = Y0 + k * UNIT,
          F = CUBE / 5,
          rings = [];
        for (let f = 0; f < 5; f++) rings.push(at(y0 + f * F), at(y0 + f * F + 1.7));
        rings.push(at(y0 + CUBE - 0.5), at(y0 + CUBE));
        K.loft(rings, {
          caps: 'both',
          crease: 30,
          cell: i => void (i % 2 ? K.glass(GLASS.room, 0, TINT) : K.ink(WH)),
        });
        // the spine's struts to this cube
        K.ink(WH);
        for (const v of [-7.4, 7.4]) {
          K.cyl(pt(22.5, 0, y0 + CUBE - 1), pt(9, v, y0 + CUBE - 1), 0.4, 0.4, 3, false);
          K.cyl(pt(22.5, 0, y0 + 1), pt(9, v, y0 + CUBE - 1), 0.4, 0.4, 3, false);
        }
      }
      LMK.sweep(
        K,
        LMK.path(18, u => pt(22.5, 0, 2 + (H - 6) * u)),
        0.8,
        WH,
        5
      );
    },
  });

  /* the Oslo Opera House: 207 m by 110, white marble; the roof comes down to the water as a slope one walks up,
     the foyer's glass front 15 m high under it, the stage tower in aluminium to 32 m */
  LMK.def('oslo', {
    city: 'Oslo|NO',
    title: 'the Oslo Opera House',
    h: 32,
    w: 207,
    build: K => {
      const MB = 0xe9e8e2,
        AL = [0xc4c7c7, 2.4, RIB.x, 0.3],
        f = [-52, 28, -55, 20];
      // the plaza up from the water's edge, the roof's ramp at the west end, the one down the east side
      K.ink(MB).prism(
        [
          [0, 55],
          [0.3, 55],
          [3, 20],
          [0, 20],
        ],
        -103.5,
        103.5
      );
      K.ink(MB).plate(
        [
          [-103.5, 0],
          [-52, 0],
          [-52, 17.4],
          [-103.5, 0.4],
        ],
        -55,
        23
      );
      K.ink(MB).plate(
        [
          [28, 0],
          [80, 0],
          [80, 3],
          [28, 17.4],
        ],
        -4,
        23
      );
      // the foyer behind its glass, the roof's edge over it
      K.ink(0xb39a72).slab(f[0], f[1], 0, 15.9, f[2], f[3], { skip: '-y' });
      LMK.curtain(K, f, 'f', 3.3, 15.7, 20, 13, { pw: 0.88, gap: 0.03, off: 0.2, tint: 0x1d2b30 });
      K.ink(MB).slab(-52, 28, 15.9, 17.4, -55, 23);
      // the east wing, the stage's block and its tower
      const e = [28, 103.5, -55, -4];
      B.walls(K, e, 0, 13, AL);
      wins(K, e, 'fr', 2, 12, 2, 12, 3, 3, { side: 8 });
      B.walls(K, [-30, 42, -50, -4], 17.4, 23, MB);
      B.walls(K, [-12, 30, -44, -10], 23, 32, AL);
    },
  });

  /* Nidaros Cathedral, Trondheim: 102 m long, 50 m across the transept; the west front a screen of sculpture
     between two towers, a rose window over it; the central tower's spire 98 m; grey-green soapstone, copper roofs */
  LMK.def('trondheim', {
    city: 'Trondheim|NO',
    title: 'Nidaros Cathedral',
    h: 98,
    w: 50,
    build: K => {
      const ST = [0x8d9389, 1.4, RIB.y, 0.25],
        LT = 0xa7ac9f,
        CU = 0x6fa38f;
      vessel(K, -8, 38, 6, 25, 33.5, 5, 12, ST, CU, { bays: 6 });
      vessel(K, -52, -20, 6, 25, 33.5, 5, 12, ST, CU, { bays: 4 });
      const tr = [-24.8, 24.8, -20, -8];
      B.walls(K, tr, 0, 25, ST);
      B.roof(K, tr, 25, P.gable(8.5), CU, { gable: true, wall: ST, ridge: 'x', ov: 0.3, ovg: 0.1 });
      wins(K, tr, 'lr', 5, 24, 1, 1, 4, 15, { arch: 'pointed', frame: LT, fw: 0.4 });
      B.face(K, tr, 'f', () => {
        for (const x of [-18, 18]) B.win(K, x, 5, 2.4, 14, { arch: 'pointed', off: 0.15 });
      });
      // the central tower and its spire, four turrets at its corners
      const ct = box(0, -14, 12, 12);
      B.walls(K, ct, 25, 55, ST);
      B.band(K, ct, 55, 1, LT, 0.4);
      for (const s of 'flr') B.face(K, ct, s, () => B.row(-5, 5, 2, x => hole(K, x, 40, 2.4, 12, 'pointed', 0.2)));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) pinnacle(K, sx * 5.4, -14 + sz * 5.4, 56, 2.2, 12, ST, CU);
      LMK.cone(K, 0, -14, 56, 5.6, 40, 8, CU);
      K.ink(GOLD, KIND.metal).cyl([0, 95, -14], [0, 98, -14], 0.3, 0.06, 4);
      // the octagon at the east end
      LMK.drum(K, 0, -58, 0, 9, 20, 8, ST);
      LMK.turned(
        K,
        0,
        -58,
        20,
        [
          [9.4, 0],
          [7, 6],
          [3, 11],
          [1, 14],
          [0.1, 26],
        ],
        8,
        CU
      );
      // the west front: the screen with its three rows of figures, the rose, the gable, the two towers
      K.ink(ST[0]).slab(-10.5, 10.5, 0, 31, 38, 41, { skip: '-y' });
      K.ink(ST[0]).plate(
        [
          [-10.5, 31],
          [10.5, 31],
          [0, 41],
        ],
        38,
        41
      );
      for (const y of [9.5, 16, 22.5, 31]) K.ink(LT).slab(-10.6, 10.6, y, y + 0.7, 40.6, 41.4);
      for (const [y, n] of [
        [10.8, 9],
        [17.3, 9],
      ])
        B.row(-10, 10, n, x => hole(K, x, y, 1.2, 4.4, 'pointed', 41.2));
      K.ink(LT).circ(0, 27, 4.4, 41.2, 14);
      K.glass(GLASS.room, 0).circ(0, 27, 3.6, 41.4, 14);
      hole(K, 0, 0.4, 4.6, 8.2, 'pointed', 41.2);
      for (const s of [-1, 1]) {
        hole(K, s * 6.6, 0.4, 2.8, 6.4, 'pointed', 41.2);
        const x = s * 15.5,
          w = box(x, 36, 10, 10);
        B.walls(K, w, 0, 50, ST);
        for (const y of [9.5, 16, 22.5, 31, 39, 50]) B.band(K, w, y, 0.7, LT, 0.4);
        B.face(K, w, 'f', () => {
          B.row(-4.5, 4.5, 4, X => hole(K, X, 10.8, 1.2, 4.4, 'pointed', 0.2));
          B.row(-4.5, 4.5, 4, X => hole(K, X, 17.3, 1.2, 4.4, 'pointed', 0.2));
          hole(K, 0, 1, 2.6, 6, 'pointed', 0.2);
        });
        for (const q of 'flr') B.face(K, w, q, () => B.row(-4, 4, 2, X => hole(K, X, 40.5, 1.9, 8.4, 'pointed', 0.2)));
        LMK.pyramid(K, x, 36, 50.7, 9.4, 16, CU);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) pinnacle(K, x + sx * 4.6, 36 + sz * 4.6, 50.7, 1.5, 7, ST, CU);
      }
    },
  });

  /* Helsinki Cathedral: a Greek cross about 52 m across on a terrace 10 m over the square, a stair up to it; white,
     a portico of six columns on each arm, the great green dome 62 m over the terrace, four small ones round it */
  LMK.def('helsinki', {
    city: 'Helsinki|FI',
    title: 'Helsinki Cathedral',
    h: 72,
    w: 77,
    budget: 6000,
    build: K => {
      const WH = 0xeeece4,
        SH = 0xd6d3c8,
        GR = 0x5f907c,
        T = 10,
        cz = -4,
        ew = box(0, cz, 50, 24),
        ns = box(0, cz, 24, 50);
      mass(K, box(0, -4, 76, 58), 0, T, 0x9f9a90);
      for (let i = 0; i < 12; i++)
        K.ink(i % 2 ? 0xaca79d : 0x99948a).slab(-27, 27, 0, T * (1 - (i + 1) / 13), 25 + i * 1.5, 26.5 + i * 1.5, {
          skip: '-y-z',
        });
      for (const b of [ew, ns]) {
        B.walls(K, b, T, T + 20, WH);
        B.band(K, b, T + 20, 1.2, SH, 0.5);
      }
      B.roof(K, ew, T + 21.2, P.gable(3.4), 0x56766b, { gable: true, wall: WH, ridge: 'x', ov: 0.2, ovg: 0 });
      B.roof(K, ns, T + 21.2, P.gable(3.4), 0x56766b, { gable: true, wall: WH, ridge: 'z', ov: 0.2, ovg: 0 });
      B.face(K, ew, 'f', () => {
        for (const x of [-18.5, 18.5]) B.win(K, x, T + 4, 2.4, 10, { arch: 'round', off: 0.15 });
      });
      for (const s of 'lr')
        B.face(K, ns, s, () => {
          for (const x of [-18.5, 18.5]) B.win(K, x, T + 4, 2.4, 10, { arch: 'round', off: 0.15 });
        });
      // the porticoes: six columns, a pediment, the apostles on it
      for (const ry of [0, Math.PI / 2, -Math.PI / 2])
        K.at([0, 0, cz, ry], () => {
          const z = 25;
          K.ink(SH).slab(-11.6, 11.6, T, T + 1, z, z + 5.6);
          B.columns(
            K,
            Array.from({ length: 6 }, (_, i) => -10 + i * 4),
            z + 4.3,
            T + 1,
            T + 17,
            0.85,
            WH,
            { n: 8 }
          );
          K.ink(WH).slab(-11.6, 11.6, T + 17, T + 20, z, z + 5.4);
          K.ink(SH).plate(
            [
              [-12.2, T + 20],
              [12.2, T + 20],
              [0, T + 25.6],
            ],
            z - 3,
            z + 5.7
          );
          for (const [x, y] of [
            [-11.2, T + 20.4],
            [11.2, T + 20.4],
            [0, T + 25.4],
          ])
            K.ink(0x6c7470).slab(x - 0.5, x + 0.5, y, y + 3.2, z + 4.4, z + 5.4, { t: [0.2, 0.2] });
          for (const x of [-6, 0, 6]) B.win(K, x, T + 2, 2.2, 8, { arch: 'round', off: z + 0.15 });
        });
      // the four small towers in the corners of the cross
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          const x = sx * 18,
            z = cz + sz * 18;
          B.walls(K, box(x, z, 11, 11), T, T + 23.5, WH);
          B.band(K, box(x, z, 11, 11), T + 23.5, 0.9, SH, 0.4);
          LMK.drum(K, x, z, T + 24.4, 3.8, 5.6, 12, WH);
          ring(6, 3.8, (dx, dz, a) =>
            K.at([x + dx, T + 25, z + dz, -a + Math.PI / 2], () => B.win(K, 0, 0, 1.2, 3.6, { arch: 'round', off: 0.15 }))
          );
          LMK.dome(K, x, z, T + 30, 4.1, 4.8, 12, GR);
          K.ink(GOLD, KIND.metal).cyl([x, T + 34.6, z], [x, T + 37.5, z], 0.25, 0.06, 4);
        }
      // the drum with its colonnade, the dome, the lantern
      B.walls(K, box(0, cz, 23, 23), T + 21, T + 27.5, WH);
      LMK.drum(K, 0, cz, T + 27.5, 7.6, 13, 20, WH);
      LMK.glazed(K, 0, cz, T + 30, T + 38, 7.6, 7.6, 10, 8, { pw: 0.3, gap: 0.1, off: 0.15 });
      ring(16, 9, (x, z) => K.ink(WH).cyl([x, T + 27.5, cz + z], [x, T + 38, cz + z], 0.55, 0.5, 6, false));
      LMK.turned(
        K,
        0,
        cz,
        T + 38,
        [
          [7.6, 0],
          [9.8, 0.2],
          [9.8, 2],
          [8.8, 2.2],
          [8.8, 3.6],
        ],
        20,
        SH
      );
      LMK.dome(K, 0, cz, T + 41.4, 9, 11.6, 20, GR, { m: 6 });
      LMK.drum(K, 0, cz, T + 52.6, 2, 4.4, 8, WH);
      LMK.dome(K, 0, cz, T + 57, 2.3, 2, 8, GR, { m: 3 });
      K.ink(GOLD, KIND.metal).cyl([0, T + 58.8, cz], [0, T + 62, cz], 0.35, 0.08, 5);
      // the two pavilions at the terrace's corners
      for (const s of [-1, 1]) {
        const p = box(s * 32, 19, 10, 10);
        B.walls(K, p, T, T + 8, WH);
        B.band(K, p, T + 8, 0.7, SH, 0.3);
        B.roof(K, p, T + 8.7, P.gable(2.6), GR, { ov: 0.2 });
        B.face(K, p, 'f', () => B.win(K, 0, T + 1.5, 2, 4.6, { arch: 'round', off: 0.15 }));
      }
    },
  });

  /* the Church of Our Saviour, Copenhagen: a brick Greek cross about 48 m across, the tower at its west arm; the
     black and gold spire 90 m with its stair winding four times round the outside, a gilt globe and a figure on top */
  LMK.def('copenhagen', {
    city: 'Copenhagen|DK',
    title: 'the Church of Our Saviour',
    h: 90,
    w: 48,
    build: K => {
      const BR = [0x9a5a3c, 1.2, RIB.y, 0.3],
        SS = 0xc9b999,
        RF = 0x303135,
        SP = 0x2d2b28,
        a = box(0, -24, 47.2, 20),
        c = box(0, -24, 20, 47.2),
        t = box(0, 5.2, 11, 11),
        tz = 5.2;
      for (const b of [a, c]) {
        B.walls(K, b, 0, 21, BR);
        B.band(K, b, 21, 1, SS, 0.3);
      }
      B.roof(K, a, 22, P.gable(9), RF, { ov: 0.1, ridge: 'x' });
      B.roof(K, c, 22, P.gable(9), RF, { ov: 0.1, ridge: 'z' });
      wins(K, a, 'lr', 5, 19, 1, 3, 2.2, 12, { arch: 'round', frame: SS, fw: 0.4, side: 3, in: 1.5 });
      B.face(K, a, 'f', () => {
        for (const x of [-17, 17]) B.win(K, x, 5, 2.2, 12, { arch: 'round', frame: SS, fw: 0.4, off: 0.15 });
      });
      B.face(K, c, 'f', () => {
        for (const x of [-7.8, 7.8]) B.win(K, x, 5, 1.8, 12, { arch: 'round', frame: SS, fw: 0.3, off: 0.15 });
      });
      for (const s of 'lr')
        B.face(K, c, s, () => B.win(K, s === 'r' ? -17 : 17, 5, 2.2, 12, { arch: 'round', frame: SS, fw: 0.4, off: 0.15 }));
      // the tower: three stages of brick between bands of sandstone
      B.walls(K, t, 0, 48, BR);
      for (const y of [21, 34, 48]) B.band(K, t, y, 0.9, SS, 0.4);
      for (const s of 'flr')
        B.face(K, t, s, () => {
          hole(K, 0, 24, 2.6, 7.5, 'round', 0.2);
          clock(K, 0, 42, 2.2, 0.2, 0x2a2c2e, GOLD);
          if (s === 'f') hole(K, 0, 0.4, 3, 6.5, 'round', 0.2);
        });
      // the spire: an eight-sided foot, the cone and the stair round it, the globe and the figure
      LMK.drum(K, 0, tz, 48.9, 5.2, 8.6, 8, SP);
      for (const y of [49.6, 57.5]) LMK.turned(K, 0, tz, y, [[5.3, 0], [5.9, 0.1], [5.9, 0.8], [5.3, 0.9]], 8, GOLD);
      ring(8, 5.3, (x, z, an) => K.at([x * 0.93, 51.5, tz + z * 0.93, -an + Math.PI / 2], () => hole(K, 0, 0, 1.5, 4, 'round', 0.45, 0x8a7a52)));
      LMK.turned(K, 0, tz, 57.5, [[4.7, 0], [1.1, 25.5]], 12, SP);
      const helix = (dr, dy) =>
        LMK.path(64, u => {
          const an = -u * 4 * TAU + Math.PI / 2,
            r = 4.7 - 3.6 * u + dr;
          return [r * Math.cos(an), 58.4 + 24 * u + dy, tz + r * Math.sin(an)];
        });
      LMK.sweep(K, helix(0.35, 0), 0.5, SP, 4);
      K.ink(GOLD, KIND.metal);
      LMK.sweep(K, helix(0.75, 0.9), 0.24, null, 4);
      LMK.drum(K, 0, tz, 83, 1.1, 0.8, 8, SP);
      K.ink(GOLD, KIND.metal);
      LMK.ball(K, 0, 84.9, tz, 1.3, null, 10, 6);
      LMK.figure(K, 0, 86.1, tz, 3.6, GOLD, { arms: [[0.6, 0.8, 0.2]] });
      K.ink(GOLD, KIND.metal).cyl([0.5, 86.6, tz], [0.5, 90, tz], 0.09, 0.09, 4);
    },
  });
  /* Hallgrímskirkja, Reykjavík: 74.5 m; the tower between two wings of concrete columns like basalt, stepping
     down in a curve to each side, about 46 m across; a long nave and a round sanctuary behind */
  LMK.def('reykjavik', {
    city: 'Reykjavík|IS',
    title: 'Hallgrímskirkja',
    h: 74.5,
    w: 46,
    build: K => {
      const CO = 0xd0cec7,
        RB = [0xd0cec7, 1.4, RIB.x, 0.55],
        RF = 0x7f8a86,
        N = 14,
        CW = 1.25;
      for (const s of [-1, 1])
        for (let i = 0; i < N; i++) {
          const u = (i + 0.5) / N,
            x = s * (5.5 + (i + 0.5) * CW),
            h = 6.5 + 41 * (1 - u) ** 2.3,
            dz = i % 2 ? 0.4 : 0;
          K.ink(i % 2 ? CO : 0xbfbdb5).slab(x - CW / 2, x + CW / 2, 0, h, -3 + dz, 0.4 + dz, { skip: '-y', t: [0.25, 1] });
        }
      // the tower: ribbed all the way up, the belfry with its clocks, the spire
      mass(K, [-5.5, 5.5, -10.4, 1.6], 0, 52, RB, { t: [0.9, 0.9] });
      const bel = [-4.6, 4.6, -9.5, 0.7];
      B.walls(K, bel, 52, 61, CO);
      for (const s of 'flr')
        B.face(K, bel, s, () => {
          B.row(-3.6, 3.6, 3, x => hole(K, x, 53, 1.1, 4.6, null, 0.2));
          clock(K, 0, 59.2, 0.95, 0.2);
        });
      LMK.turned(K, 0, -4.4, 61, [[6.5, 0], [4.2, 2.4], [0.1, 12.5]], 4, CO, { facet: true });
      K.ink(0xe2e0d8).slab(-0.12, 0.12, 73.2, 74.5, -4.52, -4.28);
      K.slab(-0.5, 0.5, 73.85, 74.05, -4.5, -4.3);
      K.glass(GLASS.room, 0).poly(B.outline(0, 11, 1.8, 26, 'pointed'), 1.8);
      hole(K, 0, 0.3, 3.4, 6.4, 'pointed', 1.8);
      // the nave and the sanctuary under its dome
      vessel(K, -60, -10, 5.5, 20, 27, 3.5, 12, CO, RF, { bays: 9, aw: 1.1, cw: 1.1 });
      LMK.drum(K, 0, -64, 0, 9.4, 19, 14, CO);
      LMK.dome(K, 0, -64, 19, 9.4, 9, 14, RF);
    },
  });

  /* Tallinn: St Olaf's Church — its copper spire 123.7 m on a white tower — behind a stretch of the Old Town's
     limestone wall with its round towers under red cones, the two slim towers of the Viru Gate in the middle */
  LMK.def('tallinn', {
    city: 'Tallinn|EE',
    title: "St Olaf's Church and the towers of the Old Town",
    h: 123.7,
    w: 160,
    build: K => {
      const LS = [0xb7b1a2, 1.2, RIB.y, 0.3],
        WH = 0xdbd7ca,
        TL = [0xb4553a, 0.7, RIB.y, 0.4],
        CU = 0x5f7d6e,
        RF = 0x5a6a62,
        tx = -18,
        tz = -14,
        t = box(tx, tz, 15, 15);
      ink(K, LS).slab(-79.5, 79.5, 0, 12.5, 28, 30.4, { skip: '-y' });
      ink(K, TL).prism(
        [
          [12.5, 27.4],
          [12.5, 31],
          [14.8, 29.2],
        ],
        -79.5,
        79.5
      );
      hole(K, 0, 0, 5, 7.4, 'round', 30.6);
      for (const [x, r, h, hc] of [
        [-72, 5.6, 23, 11],
        [-40, 4.6, 20, 9.5],
        [38, 5, 25, 10.5],
        [71, 8, 17, 9],
        [-6.5, 3, 15, 9],
        [6.5, 3, 15, 9],
      ]) {
        const z = r < 4 ? 33.5 : 31;
        LMK.drum(K, x, z, 0, r, h, 12, LS);
        LMK.turned(K, x, z, h, P.cone(r + 0.7, hc), 12, TL);
        ring(3, r * 0.966, (dx, dz, a) => K.at([x + dx, h - 4.5, z + dz, -a + Math.PI / 2], () => hole(K, 0, 0, 0.8, 2, null, 0.2)), 0.45);
      }
      // St Olaf's: the tower, four turrets, the spire
      B.walls(K, t, 0, 60, WH);
      for (const y of [22, 41, 60]) B.band(K, t, y, 0.9, 0xc3beb0, 0.4);
      for (const s of 'flr')
        B.face(K, t, s, () => {
          hole(K, 0, 44, 2.6, 12, 'pointed', 0.2);
          hole(K, 0, 25, 1.8, 10, 'pointed', 0.2);
        });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) pinnacle(K, tx + sx * 6.6, tz + sz * 6.6, 60.9, 1.8, 11, WH, CU);
      LMK.cone(K, tx, tz, 60.9, 7.6, 60.6, 8, CU);
      K.ink(GOLD, KIND.metal).cyl([tx, 121, tz], [tx, 123.7, tz], 0.3, 0.06, 4);
      // its nave, far higher than the aisles, and the choir
      K.at([tx + 7.5, 0, tz, Math.PI / 2], () => vessel(K, 0, 44, 6.5, 33, 43, 6, 17, WH, RF, { bays: 6 }));
      K.at([tx + 51.5, 0, tz, Math.PI / 2], () => vessel(K, 0, 17, 6.5, 22, 30, 0, 0, WH, RF, { bays: 2 }));
    },
  });

  /* St Peter's Church, Riga: brick, about 35 m across its west front with three portals; the tower 123.3 m, its
     steeple of three cupolas and two open galleries, a gilt cock on the needle */
  LMK.def('riga', {
    city: 'Riga|LV',
    title: "St Peter's Church",
    h: 123.3,
    w: 36,
    build: K => {
      const BR = [0x9c523a, 1.2, RIB.y, 0.3],
        SS = 0xd0c2a2,
        TL = [0xa9503a, 0.8, RIB.x, 0.35],
        SP = 0x424e48,
        tz = -3,
        t = box(0, tz, 13, 13);
      vessel(K, -62, 0, 6.5, 29, 40, 10.5, 17, BR, TL, { bays: 8, lean: 6 });
      // the west front: a wall with shoulders up to the tower, the three portals
      K.ink(BR[0]).slab(-17.5, 17.5, 0, 22, 0, 2.6, { skip: '-y' });
      for (const s of [-1, 1])
        K.ink(BR[0]).plate(
          s > 0
            ? [
                [6.5, 22],
                [17.5, 22],
                [6.5, 37],
              ]
            : [
                [-17.5, 22],
                [-6.5, 22],
                [-6.5, 37],
              ],
          0,
          2.6
        );
      for (const [x, w, h] of [
        [0, 5.4, 12],
        [-12, 3.8, 8.5],
        [12, 3.8, 8.5],
      ]) {
        K.ink(SS).rect(x - w / 2, 0.2, x + w / 2, h, x ? 2.8 : 3.75);
        hole(K, x, 0.2, w * 0.5, h * 0.6, 'round', x ? 3 : 3.95);
      }
      B.walls(K, t, 0, 57, BR);
      for (const y of [22, 37, 47, 57]) B.band(K, t, y, 0.9, SS, 0.4);
      for (const s of 'flr')
        B.face(K, t, s, () => {
          hole(K, 0, 39, 2.4, 6.6, 'pointed', 0.2);
          hole(K, 0, 25, 2, 9, 'pointed', 0.2);
          clock(K, 0, 52.2, 2.4, 0.2, 0x2a2c2e, GOLD);
        });
      // the steeple
      const st = (y, pts) => LMK.turned(K, 0, tz, y, pts, 8, SP);
      st(57.9, [
        [7, 0],
        [7.3, 1],
        [6.5, 4],
        [4.6, 8],
        [3.7, 10],
        [3.7, 10.4],
      ]);
      const gallery = (y, h, r) => {
        LMK.drum(K, 0, tz, y, r * 0.55, h, 8, 0x2f3733);
        ring(8, r, (x, z) => K.ink(SP).cyl([x, y, tz + z], [x, y + h, tz + z], 0.32, 0.32, 4, false));
      };
      gallery(68.3, 7.7, 3.3);
      st(76, [
        [3.5, 0],
        [4.5, 0.3],
        [4.3, 2],
        [3.1, 5.5],
        [2.5, 8],
        [2.5, 8.4],
      ]);
      gallery(84.4, 6.1, 2.2);
      st(90.5, [
        [2.4, 0],
        [3.1, 0.3],
        [2.9, 1.6],
        [1.8, 4.5],
        [1, 7.2],
        [0.5, 14],
        [0.1, 30],
      ]);
      K.ink(GOLD, KIND.metal);
      LMK.ball(K, 0, 121, tz, 0.7, null, 8, 5);
      K.slab(-0.9, 0.9, 121.9, 123.3, tz - 0.1, tz + 0.1, { t: [0.5, 0] });
    },
  });

  /* Gediminas' Tower, Vilnius: a tower of three storeys, eight-sided, 20 m — stone below, red brick above — on its
     hill 48 m over the river; a length of the upper castle's wall beside it; the flag on its roof */
  LMK.def('vilnius', {
    city: 'Vilnius|LT',
    title: "Gediminas' Tower",
    h: 74,
    w: 182,
    build: K => {
      const BRK = [0xa3553c, 0.8, RIB.y, 0.35],
        STN = [0x9b9284, 0.9, RIB.y, 0.4],
        tx = -12,
        tz = 6,
        ap = Math.cos(Math.PI / 8);
      LMK.hill(
        K,
        0,
        0,
        88,
        66,
        [
          [1, 0],
          [0.84, 16],
          [0.66, 33],
          [0.5, 44],
          [0.42, 48],
          [0.4, 48.1],
        ],
        0x5f8a4a,
        { n: 16, rough: 0.07 }
      );
      LMK.drum(K, tx, tz, 46.5, 6.9, 8.5, 8, STN);
      LMK.drum(K, tx, tz, 55, 6.4, 11.6, 8, BRK);
      LMK.turned(K, tx, tz, 66.6, [[6.4, 0], [7, 0.2], [7, 1.4], [6.2, 1.4]], 8, 0xb4664c, { caps: 'none' });
      K.ink(0x6f675c).cyl([tx, 67.2, tz], [tx, 68, tz], 6.4, 6.4, 8);
      ring(
        8,
        6.4 * ap,
        (x, z, a) => {
          if (z > -1)
            K.at([tx + x, 0, tz + z, -a + Math.PI / 2], () => {
              B.win(K, 0, 57.4, 1.3, 2.8, { arch: 'pointed', off: 0.15 });
              B.win(K, 0, 62, 1.3, 2.8, { arch: 'pointed', off: 0.15 });
            });
        },
        0
      );
      K.ink(0xd8d6d0).cyl([tx, 68, tz], [tx, 74, tz], 0.14, 0.1, 4);
      [0xc1272d, 0x006a44, 0xfdb913].forEach((c, i) => K.ink(c).slab(tx + 0.14, tx + 3.7, 71.6 + i * 0.75, 72.35 + i * 0.75, tz - 0.08, tz + 0.08));
      // what is left of the upper castle beside it
      for (const [x0, x1, h] of [
        [14, 22, 9],
        [22, 31, 12],
        [31, 38, 6.5],
      ]) {
        ink(K, STN).slab(x0, x1, 46.5, 48 + h, -6, -3.4);
        hole(K, (x0 + x1) / 2, 50.5, 1.6, 3, 'pointed', -3.2);
      }
    },
  });

  /* the Palace of Westminster, London: the river front 266 m; the Elizabeth Tower (Big Ben) 96 m at its north end,
     the dials 7 m across, 55 m up; the Victoria Tower 98.5 m at the south-west corner; the Central Tower's
     eight-sided spire 91 m */
  LMK.def('london', {
    city: 'London|GB',
    title: 'Big Ben and the Palace of Westminster',
    h: 98.5,
    w: 268,
    budget: 8000,
    build: K => {
      const C = 0xbba67c,
        LS = [C, 3.2, RIB.x, 0.45],
        LT = 0xcfbd96,
        RF = 0x5b6064,
        DK = 0x474c51,
        f = [-133, 133, 22, 40];
      // the river front on its terrace, its parapet's pinnacles
      B.walls(K, f, 0, 23, LS);
      B.band(K, f, 23, 1.2, LT, 0.3);
      wins(K, f, 'f', 4, 22.5, 3, 56, 1.9, 4.2, { in: 3 });
      B.roof(K, f, 24.2, P.gable(6), RF, { ov: -0.6 });
      K.ink(0xa39274).slab(-133, 133, 0, 3.4, 40, 47, { skip: '-y' });
      B.row(-131, 131, 30, x => pinnacle(K, x, 39.4, 24.2, 0.9, 4.6, LT));
      // the pavilions at its ends and in the middle, each between two turrets
      for (const [x, w] of [
        [-124, 18],
        [124, 18],
        [0, 36],
      ]) {
        const p = box(x, 31.5, w, 19);
        B.walls(K, p, 0, 29, LS);
        B.band(K, p, 29, 1, LT, 0.3);
        wins(K, p, 'f', 4, 28.5, 4, Math.round(w / 4.5), 1.9, 4.2, { in: 2.5 });
        B.roof(
          K,
          p,
          30,
          [
            [0, 0],
            [0.5, 9],
            [1, 9.6],
          ],
          RF,
          { ov: -0.6 }
        );
        for (const s of [-1, 1]) {
          const X = x + (s * w) / 2;
          if (Math.abs(X) > 132) continue;
          LMK.drum(K, X, 41, 0, 1.9, 33, 8, C);
          LMK.cone(K, X, 41, 33, 2.3, 7.5, 8, LT);
        }
      }
      // the palace behind the front, three long roofs on it, small spires among them
      const body = [-126, 122, -52, 22];
      B.walls(K, body, 0, 21, LS);
      wins(K, body, 'lr', 4, 20.5, 3, 12, 1.9, 4, { in: 3 });
      for (const z of [-40, -15, 8]) B.roof(K, [-124, 120, z - 7, z + 7], 21, P.gable(7), RF, { ov: 0 });
      for (const [x, z, h] of [
        [-62, -2, 26],
        [58, -2, 26],
        [-36, -34, 20],
        [30, -34, 20],
        [92, 10, 18],
      ]) {
        LMK.drum(K, x, z, 21, 2.6, h * 0.45, 8, C);
        LMK.cone(K, x, z, 21 + h * 0.45, 3, h * 0.55, 8, LT);
      }
      // the Victoria Tower: four turrets at its corners, an iron roof
      const vx = -119,
        vz = -40,
        v = box(vx, vz, 23, 23);
      B.walls(K, v, 0, 82, LS);
      for (const y of [22, 44, 63, 82]) B.band(K, v, y, 1.1, LT, 0.4);
      for (const s of 'flr')
        B.face(K, v, s, () =>
          B.row(-9.6, 9.6, 3, x => {
            for (const y of [25.5, 47, 66]) B.win(K, x, y, 3, 13.5, { arch: 'pointed', off: 0.3 });
          })
        );
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          LMK.drum(K, vx + sx * 11.5, vz + sz * 11.5, 0, 2.6, 88, 8, C);
          LMK.cone(K, vx + sx * 11.5, vz + sz * 11.5, 88, 3, 10.5, 8, LT);
        }
      B.roof(
        K,
        v,
        82,
        [
          [0, 0],
          [0.7, 8],
          [1, 8.6],
        ],
        DK,
        { ov: -1.2 }
      );
      // the Central Tower: an eight-sided lantern and a spire of stone
      LMK.drum(K, -4, -14, 21, 10, 21, 8, C);
      ring(8, 10 * Math.cos(Math.PI / 8), (x, z, a) => {
        if (z > -1) K.at([-4 + x, 0, -14 + z, -a + Math.PI / 2], () => B.win(K, 0, 26, 2.6, 13, { arch: 'pointed', off: 0.3 }));
        pinnacle(K, -4 + x * 1.06, -14 + z * 1.06, 42, 1.5, 9, LT);
      });
      LMK.turned(
        K,
        -4,
        -14,
        42,
        [
          [9.6, 0],
          [5.2, 13],
          [2.4, 29],
          [0.15, 49.4],
        ],
        8,
        LT,
        { facet: true }
      );
      // the Elizabeth Tower: the shaft, the clock's stage standing out over it, the belfry, the roof in two parts
      const ex = 126.6,
        ez = -26,
        e = box(ex, ez, 12, 12),
        c = box(ex, ez, 13.6, 13.6),
        bl = box(ex, ez, 12.4, 12.4);
      B.walls(K, e, 0, 49, [C, 1.7, RIB.x, 0.55]);
      for (const y of [12, 24, 36]) B.band(K, e, y, 0.6, LT, 0.3);
      B.walls(K, c, 48.5, 62.5, 0xb39e74, '');
      for (const s of 'flr')
        B.face(K, c, s, () => {
          K.ink(GOLD).rect(-5.2, 50.4, 5.2, 60.8, 0.3);
          clock(K, 0, 55.6, 3.5, 0.6, 0xf3f0e0, 0x2a2c2e);
        });
      B.band(K, c, 62.5, 0.9, LT, 0.4);
      B.walls(K, bl, 63.4, 68.6, C);
      for (const s of 'flr') B.face(K, bl, s, () => B.row(-5.4, 5.4, 5, x => hole(K, x, 64, 1.1, 3.8, 'pointed', 0.3)));
      B.band(K, bl, 68.6, 0.6, GOLD, 0.4);
      LMK.turned(
        K,
        ex,
        ez,
        69.2,
        [
          [8.9, 0],
          [3.9, 8.4],
          [3.9, 8.5],
        ],
        4,
        DK,
        { facet: true }
      );
      mass(K, box(ex, ez, 5.2, 5.2), 77.6, 82, 0xb7964a);
      for (const s of 'flr') B.face(K, box(ex, ez, 5.2, 5.2), s, () => B.row(-2.3, 2.3, 3, x => hole(K, x, 78.2, 0.8, 3, 'pointed', 0.3)));
      LMK.pyramid(K, ex, ez, 82, 6.6, 10.4, DK);
      K.ink(GOLD, KIND.metal).cyl([ex, 91.6, ez], [ex, 96, ez], 0.4, 0.08, 5);
    },
  });

  /* Edinburgh Castle: the Castle Rock about 62 m over the gardens under it, cliffs to the north, west and south,
     the esplanade's slope to the east; on it the Half Moon Battery, the palace with its tower, the war memorial,
     the great block of the New Barracks to the west */
  LMK.def('edinburgh', {
    city: 'Edinburgh|GB',
    title: 'Edinburgh Castle on its rock',
    h: 90,
    w: 400,
    build: K => {
      const RK = 0x66655a,
        ST = [0x8f8876, 1.1, RIB.y, 0.3],
        SL = 0x4d5358,
        Y = 60;
      LMK.hill(
        K,
        0,
        0,
        186,
        104,
        [
          [1, 0],
          [0.86, 14],
          [0.72, 30],
          [0.64, 35],
        ],
        0x5d7f48,
        { n: 16, rough: 0.07 }
      );
      LMK.hill(
        K,
        -4,
        0,
        126,
        72,
        [
          [1, 20],
          [0.95, 38],
          [0.88, 51],
          [0.81, 59],
          [0.78, 62],
          [0.76, 62.1],
        ],
        RK,
        { n: 16, rough: 0.1, seed: 3, crease: 20 }
      );
      K.ink(0x6f705e).plate(
        [
          [-178, 0.3],
          [-92, 0.3],
          [-92, 56],
          [-178, 30],
        ],
        -15,
        15
      );
      // the wall round the rock's edge
      const wp = Array.from({ length: 15 }, (_, i) => {
        const a = (i / 14) * TAU;
        return [-4 + 90 * Math.cos(a), 50 * Math.sin(a)];
      });
      for (let i = 0; i < 14; i++) {
        const [ax, az] = wp[i],
          [bx, bz] = wp[i + 1],
          L = Math.hypot(bx - ax, bz - az);
        K.at([(ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(-(bz - az), bx - ax)], () =>
          ink(K, ST).slab(-L / 2 - 0.6, L / 2 + 0.6, 54, 66.5, -1.2, 1.2)
        );
      }
      const block = (b, y1, rh, o = {}) => {
        B.walls(K, b, 54, y1, ST);
        B.roof(K, b, y1, P.gable(rh), SL, { gable: !o.hip, wall: ST, ov: 0.3, ovg: 0.1, ridge: o.ridge });
        if (o.cols) wins(K, b, o.sides ?? 'f', Y + 2.5, y1 - 0.4, o.rows, o.cols, 1.3, 2.2, { in: 1.5, side: o.side ?? 2 });
      };
      // the Half Moon Battery and the gatehouse under it
      LMK.drum(K, -74, 16, 50, 17, 25, 14, ST);
      block([-108, -94, 6, 18], 66, 4, { ridge: 'z', rows: 2, cols: 2, sides: 'fl' });
      // the palace and its tower, the great hall behind, the war memorial along the north side of the square
      block([-62, -48, -30, 6], 80, 5, { ridge: 'z', rows: 4, cols: 2, sides: 'fl', side: 7 });
      LMK.drum(K, -64, -8, 54, 3.6, 33, 8, ST);
      K.ink(0xd8d6d0).cyl([-64, 87, -8], [-64, 90, -8], 0.14, 0.1, 4);
      K.ink(0x1f3c8a).slab(-63.86, -61, 88.3, 89.9, -8.08, -7.92);
      block([-44, -10, -38, -26], 76, 6, { rows: 2, cols: 6, sides: 'f' });
      block([-42, -6, 2, 16], 78, 6, { rows: 2, cols: 7, sides: 'f' });
      mass(K, box(-24, 17.5, 12, 5), 54, 82, ST[0]);
      // the governor's house, the New Barracks, the hospital
      block([8, 26, 14, 25], 70, 4.5, { rows: 3, cols: 5, sides: 'f' });
      block([32, 86, -14, 2], 82, 5, { hip: 1, rows: 5, cols: 15, sides: 'fr', side: 4 });
      block([44, 72, 18, 30], 71, 4.5, { rows: 3, cols: 8, sides: 'fr', side: 3 });
      block([-22, -10, 30, 37], 66, 3, { rows: 1, cols: 3, sides: 'f' });
    },
  });
  /* the Royal Liver Building, Liverpool: 98.2 m to the tops of the Liver Birds; a block of grey granite about 54 m
     to the river by 90, thirteen floors; two clock towers, the river one with dials 7.6 m across on three sides */
  LMK.def('liverpool', {
    city: 'Liverpool|GB',
    title: 'the Royal Liver Building',
    h: 98.2,
    w: 54,
    budget: 6000,
    build: K => {
      const C = 0xaaa79d,
        G = [C, 4.1, RIB.y, 0.2],
        LT = 0xc0bdb2,
        DM = 0x8c948e,
        BIRD = 0x5fa08a,
        b = [-26.5, 26.5, -90, 0];
      B.walls(K, b, 0, 48, G);
      B.band(K, b, 48, 1.2, LT, 0.4);
      B.band(K, b, 8.6, 0.7, LT, 0.25);
      wins(K, b, 'f', 2.4, 47.4, 11, 11, 2.3, 2.7, { in: 3 });
      wins(K, b, 'lr', 2.4, 47.4, 11, 18, 2.3, 2.7, { in: 3, side: 18 });
      B.walls(K, [-24, 24, -88, -2], 49.2, 54, C);
      // a domed turret at each corner
      for (const sx of [-1, 1])
        for (const z of [-5, -85]) {
          const t = box(sx * 21.8, z, 9, 9);
          B.walls(K, t, 49.2, 58, C);
          B.band(K, t, 58, 0.7, LT, 0.3);
          for (const s of 'flr') B.face(K, t, s, () => hole(K, 0, 50.5, 2.4, 6, 'round', 0.2));
          LMK.drum(K, sx * 21.8, z, 58.7, 3.4, 4.2, 10, C);
          LMK.dome(K, sx * 21.8, z, 62.9, 3.7, 4.4, 10, DM);
          K.ink(DM).cyl([sx * 21.8, 67.2, z], [sx * 21.8, 70, z], 0.3, 0.08, 4);
        }
      // the two towers: a square stage of arches, the clock's, an eight-sided one, the dome, the bird
      const tower = (z, front) => {
        const a = box(0, z, 18, 18),
          c = box(0, z, 14, 14);
        B.walls(K, a, 49.2, 64, G);
        B.band(K, a, 64, 0.9, LT, 0.4);
        for (const s of 'flr') B.face(K, a, s, () => B.row(-7.5, 7.5, 3, x => hole(K, x, 51, 2.6, 11, 'round', 0.2)));
        B.walls(K, c, 64.9, 79, C);
        B.band(K, c, 79, 0.9, LT, 0.4);
        for (const s of front ? 'flr' : 'lr')
          B.face(K, c, s, () => (front ? clock(K, 0, 72, 3.8, 0.2, 0xf0ede0, 0x3a3c3e) : hole(K, 0, 67, 3, 9.5, 'round', 0.2)));
        for (const sx of [-1, 1])
          for (const sz of [-1, 1]) {
            pinnacle(K, sx * 7.9, z + sz * 7.9, 64.9, 2.4, 9, C);
            pinnacle(K, sx * 6, z + sz * 6, 79.9, 1.7, 6.5, C);
          }
        LMK.drum(K, 0, z, 79.9, 6, 5.3, 8, C);
        ring(8, 6 * Math.cos(Math.PI / 8), (x, dz, an) => K.at([x, 80.7, z + dz, -an + Math.PI / 2], () => hole(K, 0, 0, 1.6, 3.6, 'round', 0.2)));
        LMK.dome(K, 0, z, 85.2, 6.2, 5.6, 12, DM);
        LMK.drum(K, 0, z, 90.4, 1.5, 2.3, 8, C);
        // the Liver Bird: wings lifted, looking out
        const f = front ? 1 : -1;
        K.ink(BIRD).slab(-0.75, 0.75, 92.7, 95.8, z - 0.6, z + 0.6, { t: [0.25, 0.2] });
        for (const sx of [-1, 1]) K.cyl([sx * 0.5, 94.4, z], [sx * 3.5, 97.2, z - f * 0.4], 0.75, 0.2, 4);
        K.cyl([0, 95.4, z], [0, 97.6, z + f * 0.3], 0.4, 0.3, 5);
        K.cyl([0, 97.5, z + f * 0.1], [0, 97.9, z + f * 1.5], 0.34, 0.1, 4);
      };
      tower(-11, true);
      tower(-78, false);
    },
  });

  /* the Tyne Bridge, Newcastle: a steel arch of 162 m through which the deck passes 26 m up, the crown 59 m over
     the river; two ribs 13.7 m apart; granite towers at both abutments; green */
  LMK.def('newcastle-upon-tyne', {
    city: 'Newcastle upon Tyne|GB',
    title: 'the Tyne Bridge',
    h: 59,
    w: 380,
    build: K => {
      const GN = 0x4f7d5e,
        GR = [0xb7ab95, 1.5, RIB.y, 0.3],
        DK = 26,
        S = 81,
        N = 24,
        ZR = 6.85,
        top = x => 3.5 + 55 * (1 - (x / S) ** 2),
        bot = x => top(x) - 4.6 + 2.6 * (x / S) ** 2;
      for (let i = 0; i < N; i++) {
        const x0 = -S + (2 * S * i) / N,
          x1 = -S + (2 * S * (i + 1)) / N;
        for (const z of [-ZR, ZR]) {
          LMK.web(K, [x0, bot(x0), z], [x1, bot(x1), z], [x1, top(x1), z], [x0, top(x0), z], [0, 0, 1], GN, { pitch: 4.4, bar: 0.17 });
          K.ink(GN).cyl([x0, top(x0), z], [x1, top(x1), z], 0.5, 0.5, 4, false);
          K.cyl([x0, bot(x0), z], [x1, bot(x1), z], 0.5, 0.5, 4, false);
        }
        LMK.web(K, [x0, top(x0), -ZR], [x1, top(x1), -ZR], [x1, top(x1), ZR], [x0, top(x0), ZR], [0, 1, 0], GN, { pitch: 6.85, bar: 0.1 });
      }
      // hangers where the arch is over the deck, posts where it is under it
      for (let x = -72; x <= 72; x += 8)
        for (const z of [-ZR, ZR]) {
          if (bot(x) > DK + 1) K.ink(GN).cyl([x, DK, z], [x, bot(x), z], 0.22, 0.22, 3, false);
          else if (top(x) < DK - 3) K.ink(GN).slab(x - 0.5, x + 0.5, top(x), DK - 2, z - 0.5, z + 0.5);
        }
      K.ink(GN).slab(-190, 190, DK - 2, DK, -8.5, 8.5);
      K.ink(0x55585c).slab(-190, 190, DK, DK + 0.3, -7.4, 7.4);
      for (const s of [-1, 1]) {
        const X = s * (S + 8);
        mass(K, [X - 9, X + 9, -12, 12], 0, DK - 2, GR);
        for (const z of [-11.8, 11.8]) {
          const t = box(X, z, 16, 6.4);
          B.walls(K, t, 0, 43, GR);
          B.band(K, t, 43, 1, 0xc8bda8, 0.4);
          B.band(K, t, DK, 0.7, 0xc8bda8, 0.3);
          wins(K, t, z > 0 ? 'f' : 'b', DK + 3, 41, 3, 3, 1.3, 2.6, { in: 2 });
          wins(K, t, s > 0 ? 'r' : 'l', DK + 3, 41, 3, 1, 1.3, 2.6, { side: 1 });
        }
        // the approach on its steel posts
        for (const x of [110, 132, 154, 176]) for (const z of [-5.5, 5.5]) K.ink(GN).slab(s * x - 0.8, s * x + 0.8, 0, DK - 2, z - 0.8, z + 0.8, { skip: '-y' });
        mass(K, [Math.min(s * 186, s * 190), Math.max(s * 186, s * 190), -8.5, 8.5], 0, DK - 2, GR);
      }
    },
  });

  /* the Samuel Beckett Bridge, Dublin: 123 m; a white steel spar 48 m high arching forward over the main span, 25
     stays from it to the deck like a harp's strings, two sets of back stays to the short span behind it */
  LMK.def('dublin', {
    city: 'Dublin|IE',
    title: 'the Samuel Beckett Bridge',
    h: 48,
    w: 123,
    build: K => {
      const WH = 0xe9eaea,
        CON = 0xb5b2a8,
        px = -33.5,
        spar = u => [px + 2 * u * (1 - u) * -9 + u * u * 31, 5.5 * (1 - u) ** 2 + 34 * 2 * u * (1 - u) + 47.4 * u * u, 0];
      K.ink(WH).prism(
        [
          [6.4, -13.5],
          [5.6, -13.5],
          [4.4, -6],
          [4.4, 6],
          [5.6, 13.5],
          [6.4, 13.5],
        ],
        -61.5,
        61.5
      );
      K.ink(0x5b5e61).slab(-61.5, 61.5, 6.4, 6.55, -9.5, 9.5);
      LMK.drum(K, px, 0, 0, 5, 4.7, 12, CON);
      for (const x of [-59.5, 59.5]) mass(K, box(x, 0, 4, 27), 0, 4.6, CON);
      LMK.sweep(K, LMK.path(16, spar), u => 1.7 - 1.25 * u, WH, 8);
      K.ink(0xd3d6d8);
      for (let i = 0; i < 25; i++) K.cyl(spar(0.3 + (0.7 * i) / 24), [px + 12 + (76 * i) / 24, 6.5, 0], 0.16, 0.16, 3, false);
      for (const s of [-1, 1]) for (let j = 0; j < 3; j++) K.cyl(spar(0.84 + 0.07 * j), [px - 19 - 3 * j, 6.5, s * 12.6], 0.2, 0.2, 3, false);
    },
  });

  /* Notre-Dame de la Garde, Marseille: the basilica on its old fort at the top of its hill (the summit's rock only
     is modelled, 28 m under the church's floor); the tower 41 m, on it a belfry of 12.5 m and the gilt statue of
     11.2 m; the church 52 m long, striped stone, a dome over the choir */
  LMK.def('marseille', {
    city: 'Marseille|FR',
    title: 'Notre-Dame de la Garde',
    h: 92.7,
    w: 172,
    build: K => {
      const C = 0xddd5c2,
        ST = [C, 1.7, RIB.y, 0.8],
        LT = 0xe8e1cf,
        RF = 0x9c917e,
        DM = 0xa7ab9c,
        F = 28,
        tx = 22.5,
        n = [-20, 17.8, -8.5, 8.5],
        t = box(tx, 0, 9.4, 9.4);
      LMK.hill(
        K,
        0,
        0,
        80,
        56,
        [
          [1, 0],
          [0.82, 7],
          [0.66, 13],
          [0.6, 15],
        ],
        0x98a07a,
        { n: 16, rough: 0.07 }
      );
      LMK.hill(
        K,
        -2,
        0,
        50,
        31,
        [
          [1, 10],
          [0.93, 17],
          [0.88, 20],
        ],
        0xbdb7a4,
        { n: 12, rough: 0.1, seed: 2, crease: 20 }
      );
      // the fort: battered walls, a bastion toward the town
      mass(K, [-40, 34, -19, 19], 14, F, [0xcfc6b0, 2, RIB.y, 0.3], { t: [2, 2] });
      mass(K, [18, 40, 2, 22], 14, F - 3, [0xcfc6b0, 2, RIB.y, 0.3], { t: [1.5, 1.5] });
      // the church: the lower one in the rock's level, the upper nave, the dome over the choir, the apse
      B.walls(K, [-18, 16, -11.5, 11.5], F, F + 7, ST);
      wins(K, [-18, 16, -11.5, 11.5], 'f', F + 1.6, F + 6.4, 1, 6, 1.4, 3, { arch: 'round' });
      B.walls(K, n, F, F + 15, ST);
      B.band(K, n, F + 15, 0.7, LT, 0.3);
      B.roof(K, n, F + 15.7, P.gable(4), RF, { gable: true, wall: C, ridge: 'x', ov: 0.3, ovg: 0 });
      wins(K, n, 'f', F + 8.4, F + 14.4, 1, 5, 1.9, 4.6, { arch: 'round', frame: LT, fw: 0.3, in: 3 });
      B.walls(K, box(-13, 0, 13, 17.4), F + 15, F + 19.5, C);
      LMK.drum(K, -13, 0, F + 19.5, 5.8, 4.5, 12, C);
      LMK.glazed(K, -13, 0, F + 20.2, F + 23.4, 5.8, 5.8, 12, 4, { pw: 0.35, gap: 0.05, off: 0.15 });
      LMK.dome(K, -13, 0, F + 24, 5.9, 6, 12, DM);
      K.ink(GOLD, KIND.metal).cyl([-13, F + 29.8, 0], [-13, F + 32.5, 0], 0.22, 0.06, 4);
      LMK.drum(K, -20, 0, F, 6.4, 13, 10, ST);
      LMK.dome(K, -20, 0, F + 13, 6.4, 3.4, 10, DM, { m: 3 });
      // the tower, its belfry, the statue
      B.walls(K, t, F, F + 41, ST);
      for (const y of [10, 20, 30, 41]) B.band(K, t, F + y, 0.8, LT, 0.4);
      for (const s of 'flr')
        B.face(K, t, s, () => {
          B.row(-3.6, 3.6, 2, x => hole(K, x, F + 31.6, 2, 7.6, 'round', 0.2));
          hole(K, 0, F + 21.5, 1.6, 6, 'round', 0.2);
          hole(K, 0, F + (s === 'f' ? 11.5 : 0.6), 2.6, 6.6, 'round', 0.2);
        });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.ink(LT).slab(tx + sx * 4.2 - 0.5, tx + sx * 4.2 + 0.5, F + 41.8, F + 45, sz * 4.2 - 0.5, sz * 4.2 + 0.5, { t: [0.3, 0.3] });
      LMK.drum(K, tx, 0, F + 41.8, 3.1, 10.4, 10, LT);
      ring(5, 3.1 * Math.cos(Math.PI / 10), (x, z, a) => K.at([tx + x, F + 43.5, z, -a + Math.PI / 2], () => hole(K, 0, 0, 1, 6, 'round', 0.2)), Math.PI / 10);
      LMK.turned(K, tx, 0, F + 52.2, [[3.1, 0], [3.5, 0.2], [3.5, 0.8], [1.9, 1.3]], 10, LT);
      LMK.figure(K, tx, F + 53.5, 0, 11.2, 0xe0b040, { arms: [[0.3, -0.5, 0.8]] });
      LMK.ball(K, tx - 1.5, F + 62.2, 1, 0.75, 0xe0b040, 8, 5);
    },
  });

  /* Reims Cathedral: 149 m long, 61 m across the transept; the west front 48 m wide — three gabled portals, the
     great rose, the gallery of kings — under two towers of 81.5 m with flat tops; the angel's turret over the
     apse 87 m; lead roofs, the nave's ridge 56 m */
  LMK.def('reims', {
    city: 'Reims|FR',
    title: 'Reims Cathedral',
    h: 87,
    w: 61,
    budget: 7000,
    build: K => {
      const C = 0xc8bea6,
        ST = [C, 1.6, RIB.y, 0.25],
        LT = 0xdad1ba,
        RF = 0x7c898c,
        tr = [-30.4, 30.4, -74, -60];
      vessel(K, -60, 2, 7.5, 40, 56, 8.5, 18, ST, RF, { bays: 9, butt: 4, cw: 2.6, aw: 2.4 });
      vessel(K, -100, -74, 7.5, 40, 56, 8.5, 18, ST, RF, { bays: 3, butt: 4, cw: 2.6, aw: 2.4 });
      B.walls(K, tr, 0, 40, ST);
      B.roof(K, tr, 40, P.gable(16), RF, { gable: true, wall: ST, ridge: 'x', ov: 0.3, ovg: 0 });
      for (const s of 'lr')
        B.face(K, tr, s, () => {
          K.ink(LT).circ(0, 31, 4.7, 0.15, 14);
          K.glass(GLASS.room, 0).circ(0, 31, 4, 0.3, 14);
          B.row(-5.4, 5.4, 3, x => B.win(K, x, 6, 2, 14, { arch: 'pointed', off: 0.15 }));
        });
      // the apse: the ring of chapels, the choir's round end over it, the angel's turret
      LMK.drum(K, 0, -100, 0, 17.5, 18, 12, ST);
      LMK.cone(K, 0, -100, 18, 17.8, 8, 12, RF);
      LMK.drum(K, 0, -100, 0, 7.5, 40, 12, C);
      LMK.cone(K, 0, -100, 40, 7.8, 16, 12, RF);
      LMK.cone(K, 0, -98, 55, 1.7, 30, 6, RF);
      K.ink(GOLD, KIND.metal).cyl([0, 84.6, -98], [0, 87, -98], 0.3, 0.08, 4);
      // the west front: the two towers
      for (const s of [-1, 1]) {
        const x = s * 16.5,
          w = box(x, 9, 15, 14);
        B.walls(K, w, 0, 79.5, ST);
        for (const y of [21, 43, 51, 79.5]) B.band(K, w, y, 0.8, LT, 0.4);
        for (const q of 'flr')
          B.face(K, w, q, () =>
            B.row(-5.6, 5.6, 2, X => {
              hole(K, X, 23, 2.6, 18, 'pointed', 0.25);
              hole(K, X, 52.5, 2.9, 25, 'pointed', 0.25);
            })
          );
        for (const sx of [-1, 1])
          for (const sz of [-1, 1]) {
            LMK.drum(K, x + sx * 7, 9 + sz * 6.5, 51, 1.7, 27, 8, C);
            LMK.cone(K, x + sx * 7, 9 + sz * 6.5, 78, 2, 3.5, 8, LT);
          }
      }
      // between them: the rose, the gable; the gallery of kings across it all; the three portals
      K.ink(C).slab(-9, 9, 0, 51, 2, 14, { skip: '-y' });
      K.ink(C).plate(
        [
          [-9, 51],
          [9, 51],
          [0, 59],
        ],
        11,
        14
      );
      K.ink(LT).circ(0, 33.5, 6.8, 14.15, 16);
      K.glass(GLASS.room, 0).circ(0, 33.5, 5.9, 14.3, 16);
      K.ink(LT).slab(-24.3, 24.3, 43.4, 50.6, 13.4, 16.6);
      B.row(-23.4, 23.4, 21, x => hole(K, x, 44.4, 1.2, 5.2, 'pointed', 16.8));
      for (const [x, w, h1, h2] of [
        [0, 13, 16, 27],
        [-16.5, 11.6, 14, 23],
        [16.5, 11.6, 14, 23],
      ]) {
        K.ink(LT).plate(
          [
            [x - w / 2, 0],
            [x + w / 2, 0],
            [x + w / 2, h1],
            [x, h2],
            [x - w / 2, h1],
          ],
          14,
          18.6
        );
        hole(K, x, 0.3, w * 0.56, h1 * 0.84, 'pointed', 18.8);
      }
    },
  });

  /* Rouen Cathedral: the west front 61 m wide between two unlike towers — Saint-Romain (82 m, a slate roof like an
     axe's blade) to the left and the Butter Tower (75 m, an eight-sided crown) to the right; the lantern tower's
     openwork spire of cast iron 151 m, four copper spirelets round its foot; 137 m long, copper roofs */
  LMK.def('rouen', {
    city: 'Rouen|FR',
    title: 'Rouen Cathedral',
    h: 151,
    w: 61,
    budget: 7000,
    build: K => {
      const C = 0xcfc6ae,
        ST = [C, 1.6, RIB.y, 0.25],
        LT = 0xdfd7c0,
        BUT = 0xd8c794,
        CU = 0x7fa391,
        SL = 0x4b5056,
        IR = 0x56645f,
        tr = [-27, 27, -66, -52],
        lz = -59,
        lt = box(0, lz, 14, 14);
      vessel(K, -52, 4, 6, 28, 39, 7, 14, ST, CU, { bays: 8, butt: 3 });
      vessel(K, -100, -66, 6, 28, 39, 7, 14, ST, CU, { bays: 5, butt: 3 });
      B.walls(K, tr, 0, 28, ST);
      B.roof(K, tr, 28, P.gable(11), CU, { gable: true, wall: ST, ridge: 'x', ov: 0.3, ovg: 0 });
      for (const s of 'lr')
        B.face(K, tr, s, () => {
          K.ink(LT).circ(0, 21, 4.2, 0.15, 14);
          K.glass(GLASS.room, 0).circ(0, 21, 3.5, 0.3, 14);
          hole(K, 0, 0.3, 4, 9, 'pointed', 0.2);
        });
      LMK.drum(K, 0, -100, 0, 13.5, 14, 12, ST);
      LMK.cone(K, 0, -100, 14, 13.8, 6, 12, CU);
      LMK.drum(K, 0, -100, 0, 6, 28, 12, C);
      LMK.cone(K, 0, -100, 28, 6.3, 11, 12, CU);
      vessel(K, -132, -110, 4.5, 15, 22, 0, 0, ST, CU, { bays: 3 });
      // the lantern tower, the four spirelets, the iron spire
      B.walls(K, lt, 28, 56, ST);
      for (const y of [41, 56]) B.band(K, lt, y, 0.8, LT, 0.4);
      for (const s of 'flr')
        B.face(K, lt, s, () =>
          B.row(-5.6, 5.6, 2, x => {
            hole(K, x, 43, 2.6, 11, 'pointed', 0.25);
            if (s !== 'f') hole(K, x, 41 - 9.5, 2.2, 7.5, 'pointed', 0.25);
          })
        );
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          LMK.drum(K, sx * 6.6, lz + sz * 6.6, 56.8, 1.5, 5, 8, CU);
          LMK.cone(K, sx * 6.6, lz + sz * 6.6, 61.8, 1.8, 21, 8, CU);
        }
      const SPY = [56.8, 64, 74, 86, 100, 116, 132, 147.5];
      LMK.frame(
        K,
        SPY.map(y => {
          const r = 6.4 * (1 - (y - 56.8) / 95.5);
          return Array.from({ length: 8 }, (_, j) => [r * Math.cos((j / 8) * TAU + Math.PI / 8), y, lz + r * Math.sin((j / 8) * TAU + Math.PI / 8)]);
        }),
        IR,
        { pitch: i => Math.max(1.2, 4.6 * (1 - (SPY[i] - 56.8) / 95.5)), bar: 0.2, mode: LATTICE.x, chord: i => (i < 4 ? 0.4 : 0.28) }
      );
      K.ink(IR).cyl([0, 147.2, lz], [0, 151, lz], 0.34, 0.06, 4);
      // the west front between the towers: three portals under gables, the rose, four turrets of open stonework
      K.ink(C).slab(-16.6, 16.6, 0, 36, 4, 10, { skip: '-y' });
      K.ink(C).plate(
        [
          [-9, 36],
          [9, 36],
          [0, 48],
        ],
        7.6,
        10
      );
      K.ink(LT).circ(0, 29.5, 5.6, 10.15, 16);
      K.glass(GLASS.room, 0).circ(0, 29.5, 4.8, 10.3, 16);
      for (const [x, w, h1, h2] of [
        [0, 9.6, 13, 23],
        [-11.4, 6.6, 9.5, 16],
        [11.4, 6.6, 9.5, 16],
      ]) {
        K.ink(LT).plate(
          [
            [x - w / 2, 0],
            [x + w / 2, 0],
            [x + w / 2, h1],
            [x, h2],
            [x - w / 2, h1],
          ],
          10,
          12.4
        );
        hole(K, x, 0.3, w * 0.6, h1 * 0.86, 'pointed', 12.6);
      }
      for (const s of [-1, 1]) {
        B.row(s * 15.6, s * 7, 5, x => hole(K, x, 17.5, 1.1, 5, 'pointed', 10.2));
        B.row(s * 15.6, s * 7, 5, x => hole(K, x, 25.5, 1.1, 6.5, 'pointed', 10.2));
        for (const [x, h] of [
          [5.4, 55],
          [16.4, 60],
        ]) {
          mass(K, box(s * x, 10.6, 2.6, 2.6), 0, h - 9, LT);
          LMK.pyramid(K, s * x, 10.6, h - 9, 3, 9, LT);
        }
      }
      // Saint-Romain's tower
      const a = box(-23.5, 3, 13.4, 13.4);
      B.walls(K, a, 0, 62, [0xc3bba6, 1.6, RIB.y, 0.25]);
      for (const y of [14, 28, 42, 52, 62]) B.band(K, a, y, 0.7, LT, 0.35);
      for (const s of 'flr')
        B.face(K, a, s, () =>
          B.row(-5, 5, 2, x => {
            for (const y of [16, 30, 43.2]) hole(K, x, y, 1.7, 8, 'pointed', 0.2);
            hole(K, x, 53.2, 2.6, 7.6, 'pointed', 0.2);
          })
        );
      B.roof(
        K,
        [-29.7, -17.3, -1.4, 7.4],
        62.7,
        [
          [0, 0],
          [0.9, 18.3],
          [1, 19.3],
        ],
        SL,
        { ov: 0.3, ridge: 'x' }
      );
      // the Butter Tower and its crown
      const bt = box(23.5, 3, 13.4, 13.4);
      B.walls(K, bt, 0, 60, [BUT, 1.6, RIB.y, 0.25]);
      for (const y of [16, 31, 46, 60]) B.band(K, bt, y, 0.7, 0xe6dab0, 0.35);
      for (const s of 'flr')
        B.face(K, bt, s, () =>
          B.row(-5, 5, 2, x => {
            for (const y of [18, 33]) hole(K, x, y, 1.9, 10.5, 'pointed', 0.2);
            hole(K, x, 47.5, 2.6, 10.5, 'pointed', 0.2);
          })
        );
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) pinnacle(K, 23.5 + sx * 5.8, 3 + sz * 5.8, 60.7, 1.8, 11, BUT);
      LMK.drum(K, 23.5, 3, 60.7, 5.6, 10.6, 8, BUT);
      ring(8, 5.6 * Math.cos(Math.PI / 8), (x, z, an) => {
        K.at([23.5 + x, 0, 3 + z, -an + Math.PI / 2], () => hole(K, 0, 62, 1.8, 7.6, 'pointed', 0.2));
      });
      ring(8, 5.5, (x, z) => LMK.pyramid(K, 23.5 + x, 3 + z, 71.3, 1.3, 3.7, BUT), Math.PI / 8);
    },
  });
  /* the Atomium, Brussels: 102 m; nine spheres of 18 m — a cube stood on one corner, edges of 47 m, and its
     middle — joined by tubes 3.3 m thick; stainless steel; three pairs of legs under the lower spheres */
  LMK.def('brussels', {
    city: 'Brussels|BE',
    title: 'the Atomium',
    h: 102,
    w: 95,
    budget: 5000,
    build: K => {
      const R = 9,
        A = 47,
        D = A * Math.sqrt(3),
        y0 = 102 - R - D,
        RR = A * Math.sqrt(2 / 3),
        ST = 0xc3c8cd,
        bot = [0, y0, 0],
        top = [0, y0 + D, 0],
        mid = [0, y0 + D / 2, 0],
        lo = [],
        hi = [];
      for (let k = 0; k < 3; k++) {
        const a = (k * TAU) / 3;
        lo.push([RR * Math.cos(a), y0 + D / 3, RR * Math.sin(a)]);
        hi.push([RR * Math.cos(a + Math.PI / 3), y0 + (2 * D) / 3, RR * Math.sin(a + Math.PI / 3)]);
      }
      const tube = (a, b, r = 1.65) => K.ink(ST, KIND.metal).cyl(a, b, r, r, 8, false),
        sphere = ([x, y, z]) =>
          K.loft(
            Array.from({ length: 9 }, (_, i) => {
              const a = -Math.PI / 2 + (i / 8) * Math.PI,
                q = Math.max(0.02, R * Math.cos(a));
              return { pts: Array.from({ length: 14 }, (_, j) => [x + q * Math.cos((j / 14) * TAU), y + R * Math.sin(a), z + q * Math.sin((j / 14) * TAU)]) };
            }),
            { crease: 40, cell: (i, j) => void (i === 4 && j % 2 ? K.glass(GLASS.room, 0, 0x26313b) : K.ink(ST, KIND.metal)) }
          );
      tube(bot, top, 1.5);
      for (let k = 0; k < 3; k++) {
        tube(bot, lo[k]);
        tube(top, hi[k]);
        tube(mid, lo[k], 1.5);
        tube(mid, hi[k], 1.5);
        tube(lo[k], hi[k]);
        tube(lo[k], hi[(k + 2) % 3]);
        // the legs under a lower sphere
        const a = (k * TAU) / 3,
          t = [-Math.sin(a), Math.cos(a)];
        for (const s of [-1, 1])
          K.ink(0xb3b8bc).cyl(
            [lo[k][0] * 0.97 + s * t[0] * 1.5, lo[k][1] - 7.4, lo[k][2] * 0.97 + s * t[1] * 1.5],
            [lo[k][0] * 1.05 + s * t[0] * 7, 0.7, lo[k][2] * 1.05 + s * t[1] * 7],
            1.2,
            1.2,
            6
          );
      }
      for (const p of [bot, top, mid, ...lo, ...hi]) sphere(p);
      LMK.drum(K, 0, 0, 0, 13, 4.4, 16, 0xb5b9bd);
      LMK.glazed(K, 0, 0, 0.8, 3.8, 13, 13, 16, 3, { pw: 0.8, gap: 0.1, off: 0.15 });
    },
  });

  /* the Cathedral of Our Lady, Antwerp: the north tower 123 m, stage on stage of open stonework; the south tower
     left at 65 m under a small roof; seven aisles, 119 m long, about 66 m across the transept; an onion over the
     crossing */
  LMK.def('antwerp', {
    city: 'Antwerp|BE',
    title: 'the Cathedral of Our Lady',
    h: 123,
    w: 66,
    budget: 7000,
    build: K => {
      const C = 0xbfb7a4,
        ST = [C, 1.6, RIB.y, 0.25],
        WT = 0xd8d3c6,
        LT = 0xe4dfd2,
        SL = 0x4d5359,
        tr = [-32.7, 32.7, -62, -48],
        tz = 8;
      vessel(K, -48, 6, 7, 28, 40, 19, 14, ST, SL, { bays: 7, lean: 7 });
      vessel(K, -96, -62, 7, 28, 40, 14, 14, ST, SL, { bays: 4, lean: 6, butt: 3 });
      B.walls(K, tr, 0, 28, ST);
      B.roof(K, tr, 28, P.gable(12), SL, { gable: true, wall: ST, ridge: 'x', ov: 0.3, ovg: 0 });
      for (const s of 'lr') B.face(K, tr, s, () => B.win(K, 0, 9, 5, 22, { arch: 'pointed', frame: LT, fw: 0.5, off: 0.15 }));
      LMK.drum(K, 0, -96, 0, 20, 14, 12, ST);
      LMK.cone(K, 0, -96, 14, 20.3, 7, 12, SL);
      LMK.drum(K, 0, -96, 0, 7, 28, 12, C);
      LMK.cone(K, 0, -96, 28, 7.3, 12, 12, SL);
      LMK.drum(K, 0, -55, 36, 6.4, 10.5, 8, C);
      LMK.onion(K, 0, -55, 46.5, 7.6, 13, 8, SL);
      K.ink(SL).cyl([0, 59, -55], [0, 65, -55], 0.4, 0.08, 4);
      // the west front between the towers: the portal, the great window, the gable
      K.ink(C).slab(-9.3, 9.3, 0, 40, 6, 14.5, { skip: '-y' });
      K.ink(C).plate(
        [
          [-9.3, 40],
          [9.3, 40],
          [0, 50],
        ],
        11.5,
        14.5
      );
      B.win(K, 0, 15, 8.4, 22, { arch: 'pointed', frame: LT, fw: 0.6, off: 14.65 });
      K.ink(LT).plate(
        [
          [-4.6, 0],
          [4.6, 0],
          [4.6, 9],
          [0, 14],
          [-4.6, 9],
        ],
        14.5,
        16
      );
      hole(K, 0, 0.3, 5.4, 8, 'pointed', 16.2);
      const tower = (x, wall, full) => {
        const t = box(x, tz, 16.5, 16.5),
          W = [wall, 1.6, RIB.y, 0.2];
        B.walls(K, t, 0, 55, W);
        for (const y of [14, 28, 41, 55]) B.band(K, t, y, 0.8, LT, 0.4);
        for (const s of 'flr')
          B.face(K, t, s, () => {
            B.row(-6, 6, 2, X => {
              for (const y of [16, 30, 43]) hole(K, X, y, 2.2, 10, 'pointed', 0.25);
            });
            if (s === 'f') hole(K, 0, 0.3, 3.6, 8, 'pointed', 0.25);
          });
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) pinnacle(K, x + sx * 7.3, tz + sz * 7.3, 55.8, 2, 12, wall);
        if (!full) {
          B.walls(K, box(x, tz, 13.4, 13.4), 55.8, 59.5, W);
          return LMK.pyramid(K, x, tz, 59.5, 13.8, 5.8, SL);
        }
        // the north tower: a narrower square stage, two eight-sided ones ringed with pinnacles, the spire
        const u = box(x, tz, 13.4, 13.4),
          ap = Math.cos(Math.PI / 8);
        B.walls(K, u, 55.8, 76, W);
        B.band(K, u, 76, 0.8, LT, 0.4);
        for (const s of 'flr') B.face(K, u, s, () => B.row(-5, 5, 2, X => hole(K, X, 58, 2.3, 15.5, 'pointed', 0.25)));
        for (const [y, r, h, pw, ph] of [
          [76.8, 6, 15.5, 1.5, 12],
          [92.3, 4.3, 11.7, 1.2, 9],
        ]) {
          LMK.drum(K, x, tz, y, r, h, 8, wall);
          ring(8, r * ap, (dx, dz, a) => K.at([x + dx, y + 1.5, tz + dz, -a + Math.PI / 2], () => hole(K, 0, 0, r * 0.36, h - 3.5, 'pointed', 0.25)));
          ring(8, r + 1, (dx, dz) => pinnacle(K, x + dx, tz + dz, y, pw, ph, LT), Math.PI / 8);
        }
        ring(8, 3.7, (dx, dz) => pinnacle(K, x + dx, tz + dz, 104, 0.9, 6.5, LT), Math.PI / 8);
        LMK.turned(
          K,
          x,
          tz,
          104,
          [
            [3.9, 0],
            [2.4, 6],
            [1.1, 12],
            [0.12, 17.2],
          ],
          8,
          wall,
          { facet: true }
        );
        K.ink(GOLD, KIND.metal).cyl([x, 121, tz], [x, 123, tz], 0.25, 0.06, 4);
      };
      tower(-17.5, WT, true);
      tower(17.5, 0xc9c3b3, false);
    },
  });

  /* Amsterdam: a row of canal houses — narrow fronts of dark brick 14–18 m to the eaves under stepped, neck, bell
     and spout gables — and behind them the Westerkerk (58 m by 29) with the Westertoren, 87 m, the blue imperial
     crown on its top */
  LMK.def('amsterdam', {
    city: 'Amsterdam|NL',
    title: 'the Westerkerk and the canal houses',
    h: 87,
    w: 103,
    budget: 6000,
    build: K => {
      const WH = 0xf0ede4,
        TILE = 0x4a4340,
        BR = 0x8a4c38,
        SS = 0xbdb5a2,
        LEAD = 0x8f9590,
        ZF = 18,
        HS = [
          [7, 15, 0x6a3a2c, 1],
          [8, 17.5, 0x3a2a26, 2],
          [6.5, 14, 0x7d4a36, 0],
          [7.5, 16.5, 0x55352b, 3],
          [8.5, 18, 0x2e2826, 2],
          [7, 15.5, 0x8a5540, 1],
          [6.5, 13.5, 0x6b3f30, 3],
          [8, 17, 0x432f29, 2],
          [7.5, 16, 0x7a4634, 0],
          [7, 14.5, 0x5a3328, 2],
          [8, 18, 0x35292a, 3],
          [6.5, 15, 0x80503a, 1],
          [7.5, 16.5, 0x633a2d, 2],
          [7.5, 14, 0x4a302a, 0],
        ];
      let x = -51.5;
      HS.forEach(([w, e, col, g], i) => {
        const b = [x + 0.1, x + w - 0.1, 5, ZF],
          cx = x + w / 2,
          rh = w * 0.55,
          z0 = ZF - 0.6,
          z1 = ZF + 0.3;
        B.walls(K, b, 0, e, col);
        B.roof(K, b, e, P.gable(rh), TILE, { gable: true, wall: col, ridge: 'z', ov: 0, ovg: 0 });
        K.ink(WH).slab(b[0], b[1], e - 0.35, e + 0.15, ZF, ZF + 0.45);
        if (g === 0) K.ink(WH).slab(cx - 0.45, cx + 0.45, e + rh - 0.6, e + rh + 1.1, z0, z1);
        else if (g === 1)
          for (let k = 0; k < 4; k++) {
            const hw = (w / 2 - 0.1) * (1 - k / 4.4),
              s = (rh + 1) / 4;
            K.ink(col).slab(cx - hw, cx + hw, e + 0.15 + k * s, e + 0.15 + (k + 1) * s, z0, z1);
            K.ink(WH).slab(cx - hw, cx + hw, e + (k + 1) * s, e + 0.3 + (k + 1) * s, z0, z1 + 0.15);
          }
        else if (g === 2) {
          K.ink(col).slab(cx - w * 0.2, cx + w * 0.2, e + 0.15, e + rh + 1.6, z0, z1);
          K.ink(WH).slab(cx - w * 0.2 - 0.3, cx + w * 0.2 + 0.3, e + rh + 1.6, e + rh + 2.2, z0, z1 + 0.15);
          for (const s of [-1, 1])
            K.ink(WH).plate(
              s > 0
                ? [
                    [cx + w * 0.2, e + 0.15],
                    [cx + w * 0.45, e + 0.15],
                    [cx + w * 0.2, e + rh * 0.8],
                  ]
                : [
                    [cx - w * 0.45, e + 0.15],
                    [cx - w * 0.2, e + 0.15],
                    [cx - w * 0.2, e + rh * 0.8],
                  ],
              z0,
              z1 - 0.15
            );
        } else {
          K.ink(col).plate(
            [
              [cx - w / 2 + 0.1, e + 0.15],
              [cx + w / 2 - 0.1, e + 0.15],
              [cx + w * 0.27, e + rh * 0.75],
              [cx + w * 0.16, e + rh + 1.2],
              [cx - w * 0.16, e + rh + 1.2],
              [cx - w * 0.27, e + rh * 0.75],
            ],
            z0,
            z1
          );
          K.ink(WH).slab(cx - w * 0.2, cx + w * 0.2, e + rh + 1.2, e + rh + 1.7, z0, z1 + 0.15);
        }
        const fl = Math.floor((e - 0.6) / 3.5);
        for (let f = 0; f < fl; f++)
          for (let k = 0; k < 3; k++) {
            const wx = x + (w * (k + 0.5)) / 3;
            if (!f && k === i % 3) hole(K, wx, 0.2, 1.3, 2.7, null, ZF + 0.2, 0x2a2320);
            else B.win(K, wx, 1 + f * 3.5, w * 0.17, 2.4 - f * 0.12, { frame: WH, fw: 0.2, off: ZF + 0.18 });
          }
        x += w;
      });
      // the Westerkerk behind them
      const ch = [-9, 49, -33, -5];
      B.walls(K, ch, 0, 21, BR);
      B.roof(K, ch, 21, P.gable(9), 0x565c60, { gable: true, wall: BR, ridge: 'x', ov: 0.3, ovg: 0.1 });
      wins(K, ch, 'f', 6, 20, 1, 7, 2.4, 11, { arch: 'round', in: 2 });
      for (const cx of [6, 34]) {
        const g = [cx - 7, cx + 7, -5, -1.5];
        B.walls(K, g, 0, 21, BR);
        B.roof(K, g, 21, P.gable(8), 0x565c60, { gable: true, wall: BR, ridge: 'z', ov: 0.2, ovg: 0.1 });
      }
      // the Westertoren: brick, then stages of stone and of lead, the crown
      const tx = -15,
        tz = -19,
        t = box(tx, tz, 9.6, 9.6),
        u = box(tx, tz, 7.6, 7.6);
      B.walls(K, t, 0, 47, [BR, 1.2, RIB.y, 0.3]);
      for (const y of [16, 32, 47]) B.band(K, t, y, 0.8, SS, 0.35);
      B.walls(K, u, 47.8, 57.6, SS);
      B.band(K, u, 57.6, 0.6, WH, 0.35);
      for (const s of 'flr') {
        B.face(K, t, s, () => {
          clock(K, 0, 41.2, 2.3, 0.2, 0x26282b, GOLD);
          hole(K, 0, 20, 1.8, 8, 'round', 0.2);
          hole(K, 0, 34, 1.4, 3.6, 'round', 0.2);
        });
        B.face(K, u, s, () => B.row(-3, 3, 2, X => hole(K, X, 49, 1.5, 6.4, 'round', 0.2)));
      }
      for (const [y, r, h] of [
        [58.2, 3.6, 8.6],
        [67.2, 2.6, 7.3],
      ]) {
        LMK.drum(K, tx, tz, y, r, h, 8, LEAD);
        ring(8, r * Math.cos(Math.PI / 8), (dx, dz, a) => K.at([tx + dx, y + 1, tz + dz, -a + Math.PI / 2], () => hole(K, 0, 0, r * 0.4, h - 2.4, 'round', 0.2)));
        LMK.turned(K, tx, tz, y + h, [[r, 0], [r + 0.5, 0.1], [r + 0.5, 0.4], [r - 0.6, 0.4]], 8, WH, { caps: 'none' });
      }
      LMK.turned(K, tx, tz, 74.5, [[1.7, 0], [1.9, 0.1], [1.9, 0.6], [1.6, 0.6]], 8, GOLD, { caps: 'none' });
      LMK.turned(
        K,
        tx,
        tz,
        74.9,
        [
          [1.6, 0],
          [2.7, 1.4],
          [3, 3.2],
          [2.3, 5.4],
          [0.9, 6.9],
          [0.4, 7.3],
        ],
        8,
        0x2a4fa0
      );
      K.ink(GOLD, KIND.metal);
      LMK.ball(K, tx, 83, tz, 0.9, null, 8, 5);
      K.cyl([tx, 83.8, tz], [tx, 87, tz], 0.16, 0.05, 4);
      K.slab(tx - 0.8, tx + 0.8, 85.2, 85.45, tz - 0.08, tz + 0.08);
    },
  });

  /* the Erasmus Bridge, Rotterdam: 802 m; the pale blue pylon 139 m, kinked half-way up and leaning back from the
     main span of 284 m, sixteen pairs of stays to it and the back stays to the short span behind; a bascule span
     of 89 m beyond that; the deck 12.5 m clear of the river */
  LMK.def('rotterdam', {
    city: 'Rotterdam|NL',
    title: 'the Erasmus Bridge',
    h: 139,
    w: 802,
    build: K => {
      const BL = 0xa9c6da,
        CON = 0xb3b1a9,
        CAB = 0xdfe4e8,
        DY = 16.5,
        px = -75,
        knee = [-88, 72, 0],
        top = [-116, 138.2, 0],
        mast = u => [knee[0] + (top[0] - knee[0]) * u, knee[1] + (top[1] - knee[1]) * u, 0];
      K.ink(BL).slab(-401, 401, DY - 2.6, DY, -16.5, 16.5);
      K.ink(0x5c6064).slab(-401, 401, DY, DY + 0.3, -13, 13);
      for (const x of [-399, -350, -300, 258, 306, 354, 399]) mass(K, box(x, 0, 4, 26), 0, DY - 2.6, CON);
      for (const x of [-239, -150, 209]) mass(K, box(x, 0, 10, 36), 0, DY - 2.6, CON, { t: [1, 2] });
      mass(K, box(px, 0, 18, 48), 0, 6, CON);
      // the pylon: two legs up to the kink, one mast from it
      for (const s of [-1, 1])
        LMK.sweep(
          K,
          [
            [px, 5.6, s * 19],
            [knee[0], knee[1], s * 1.6],
          ],
          u => 3.6 - 0.8 * u,
          BL,
          4,
          { facet: true, turn: Math.PI / 4 }
        );
      LMK.sweep(K, [mast(-0.06), mast(0.5), top], u => 3.9 - 2.3 * u, BL, 4, { facet: true, turn: Math.PI / 4 });
      K.ink(CAB);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 16; i++) K.cyl(mast(0.2 + (0.78 * i) / 15), [px + 28 + (i / 15) * 232, DY, s * 14], 0.35, 0.35, 3, false);
        for (let j = 0; j < 4; j++) K.cyl(mast(0.88 + 0.035 * j), [-152 + j * 3, DY, s * (7 + j * 1.5)], 0.5, 0.5, 3, false);
      }
      // the bascule span's house
      B.walls(K, box(-239, 21, 7, 6), 0, DY + 6, 0x8fa9ba);
    },
  });
})();
