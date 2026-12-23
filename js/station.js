'use strict';
/* Stations (see js/build.js for the building kit and the styles, js/infra.js for the register). A station is a row
   of units along the line, each `place: 'line'` (z = 0 the middle of the double track), joined end to end, all of
   one style (the unit's variant):
   - `station-platform`: 25 m of both platforms — the far one (the station's side) and the near one, lower things
     only on the camera's side — with their lamps and a bench;
   - `station-small`: the station of a town (< 300k people), 50 m: the platforms, and the building behind the far
     one in the region's style, the name boards, benches.
   A platform's edge stands 1.9 m from its track's middle; its height over the rail is the style's (`plat`).
   The buildings are written in their own frame: y = 0 the platform, z = 0 its back edge, the front toward +z. */
const STATION = (() => {
  const { RT, TZ, bar, lattice } = INFRA,
    B = BUILD,
    { face, walls, band, corners, row, win, door, roof, P } = B,
    PE = TZ + 1.9, // a platform's edge
    PB = 8.9, // the far platform's back
    PN = 7.0, // the near platform's
    WHITE = 0xf0eee4,
    DARK = 0x2a2c2e;

  /* a platform from x0 to x1 between z0 and z1: a wall, the paving on it, and along every side that has a track
     (`tr`: 1 toward +z, −1 toward −z, 0 both) a coping and the line one keeps behind */
  function platform(K, S, x0, x1, z0, z1, tr) {
    const y = RT + S.plat,
      e0 = tr <= 0 ? z0 - 0.1 : z0,
      e1 = tr >= 0 ? z1 + 0.1 : z1;
    K.ink(KIT.shade(S.edge, 0.7)).slab(x0, x1, 0, y - 0.12, z0, z1, { skip: '-y+y' });
    K.ink(S.pave).slab(x0, x1, y - 0.12, y, e0, e1);
    for (const [e, t] of [
      [e1, 1],
      [e0, -1],
    ]) {
      if (tr && tr !== t) continue;
      K.ink(S.edge).quadO(
        [x0, y + 0.02, e],
        [x1, y + 0.02, e],
        [x1, y + 0.02, e - t * 0.5],
        [x0, y + 0.02, e - t * 0.5],
        [0, 1, 0]
      );
      K.ink(S.line).quadO(
        [x0, y + 0.035, e - t * 0.62],
        [x1, y + 0.035, e - t * 0.62],
        [x1, y + 0.035, e - t * 0.8],
        [x0, y + 0.035, e - t * 0.8],
        [0, 1, 0]
      );
    }
    return y;
  }
  /* the two platforms of a small station: the far one (the station's side) and the near one */
  function platforms(K, S, x0, x1) {
    platform(K, S, x0, x1, -PB, -PE, 1);
    return platform(K, S, x0, x1, PE, PN, -1);
  }
  /* a lamp of the style's kind at (x, z) on the platform, its arm toward the track */
  const lampAt = (K, S, x, z) =>
    K.at(K.frame(x, RT + S.plat, z, z > 0 ? Math.PI : 0), () => B.lamp(K, 0, 0, 0, S.lamp));
  /* the ground under a building up to the platform's level */
  const base = (K, b, Y, col) => K.ink(col).slab(b[0] - 0.12, b[1] + 0.12, -Y, 0, b[2] - 0.12, b[3], { skip: '-y' });
  /* the boards along the edges of a gable that looks toward +z: from the eaves at x0 and x1, y, to the apex h up */
  const verge = (K, x0, x1, z, y, h, col) => {
    B.ink(K, col);
    for (const x of [x0, x1]) bar(K, [x, y - 0.05, z], [(x0 + x1) / 2, y + h - 0.05, z], 0.1, 0.24);
  };
  const brick = (c = 0x8a4a3a) => [c, 0.25, RIB.y, 0.4];
  /* a roof of glass from x0 to x1 that falls from [y, z] `a` to [y, z] `b`, its bars on it */
  function glazing(K, x0, x1, a, b, col = 0xe6dfcc) {
    // (paint, not the kit's glass: a clear pane lying flat is all sky, a frosted one all white)
    K.ink(0x8fa5aa);
    for (const up of [1, -1])
      K.quadO([x0, a[0], a[1]], [x1, a[0], a[1]], [x1, b[0], b[1]], [x0, b[0], b[1]], [0, up, 0]);
    const n = Math.round((x1 - x0) / 1.25);
    K.ink(col);
    for (let i = 0; i <= n; i++) {
      const x = clamp(x0 + ((x1 - x0) * i) / n, x0 + 0.05, x1 - 0.05),
        p = (dx, q) => [x + dx, q[0] + 0.03, q[1]];
      K.quadO(p(-0.05, a), p(0.05, a), p(0.05, b), p(-0.05, b), [0, 1, 0]);
    }
  }
  /* the board hung along a canopy's edge at z under y, looking the way of `s` (±1 along z): boards cut to points */
  function valance(K, x0, x1, z, y, s = 1, col = 0xeee8d6) {
    K.ribs(col, 0.24, RIB.x, 0.8).slab(x0, x1, y - 0.3, y, z - 0.025, z + 0.025);
    const n = Math.round((x1 - x0) / 0.48),
      w = (x1 - x0) / n,
      zf = z + s * 0.025;
    for (let i = 0; i < n; i++) {
      const [a, m, b] = [0, 0.5, 1].map(u => x0 + (i + u) * w);
      if (s > 0) K.tri([a, y - 0.3, zf], [m, y - 0.56, zf], [b, y - 0.3, zf]);
      else K.tri([b, y - 0.3, zf], [m, y - 0.56, zf], [a, y - 0.3, zf]);
    }
  }
  /* a canopy of iron and glass before a building: box b, its floor at y0, its gutter at y, against the wall `slope`
     higher; columns with brackets along its front, `n` bays */
  function glassCanopy(K, b, y0, y, o = {}) {
    const [x0, x1, z0, z1] = b,
      n = o.n ?? Math.round((x1 - x0) / 4.4),
      zc = z1 - 0.7,
      iron = o.iron ?? 0x7a2a26;
    for (let i = 0; i <= n; i++) {
      const x = x0 + 0.3 + ((x1 - x0 - 0.6) * i) / n;
      K.ink(iron).slab(x - 0.16, x + 0.16, y0, y0 + 0.5, zc - 0.16, zc + 0.16, { skip: '-y' });
      K.cyl([x, y0 + 0.5, zc], [x, y, zc], 0.09, 0.075, 6, false);
      K.ink(0xeee8d6);
      for (const s of [-1, 1])
        if (i + s >= 0 && i + s <= n) {
          bar(K, [x, y - 1.05, zc], [x + s * 0.4, y - 0.4, zc], 0.07, 0.07, { skip: '-x+x' });
          bar(K, [x + s * 0.4, y - 0.4, zc], [x + s * 1.1, y - 0.08, zc], 0.07, 0.07, { skip: '-x+x' });
        }
    }
    K.ink(iron).slab(x0, x1, y - 0.1, y + 0.08, zc - 0.07, zc + 0.07);
    glazing(K, x0, x1, [y + (o.slope ?? 0.7), z0], [y + 0.1, z1]);
    valance(K, x0, x1, z1, y + 0.16);
    // (its ends)
    for (const [x, s] of [
      [x0, -1],
      [x1, 1],
    ])
      K.at(K.frame(x, 0, (z0 + z1) / 2, (s * Math.PI) / 2), () =>
        valance(K, -(z1 - z0) / 2, (z1 - z0) / 2, 0, y + 0.16)
      );
  }

  /* ---------- the station of a town, style by style: (K, S, Y: the platform over the ground) → [its left end, its
     right end] ---------- */
  const SMALL = {
    // of wood: boards in colour, carved white frames round the windows, the middle forward under a gable
    russian(K, S, Y) {
      const b = [-11, 11, -7, 0],
        c = [-3, 3, -7, 0.9],
        wood = [S.wall, 0.17, RIB.y, 0.55],
        W = S.trim,
        iron = [S.roof, 0.5, RIB.x, 0.5],
        w = { frame: W, fw: 0.13, bars: [2, 3], sill: W, pediment: W };
      base(K, [-11, 11, -7, 0.9], Y, 0x8a8a84);
      walls(K, b, 0, 3.6, wood);
      band(K, b, 0, 0.45, 0x8a8a84, 0.06);
      band(K, b, 3.42, 0.18, W, 0.1);
      corners(K, b, 0.45, 3.42, W, 0.22, 0.04);
      roof(K, b, 3.6, P.gable(2.5), iron, { ov: 0.6 });
      walls(K, c, 0, 4.5, wood);
      band(K, c, 0, 0.45, 0x8a8a84, 0.06);
      corners(K, c, 0.45, 4.5, W, 0.22, 0.04);
      roof(K, c, 4.5, P.gable(2.1), iron, { gable: true, ridge: 'z', wall: wood, ov: 0.5, ovg: 0.03 });
      verge(K, -3.5, 3.5, 1.0, 4.5, 2.1, W);
      face(K, c, 'f', () => {
        door(K, 0, 0, 1.7, 2.7, { col: 0x6a4a34, frame: W, fan: 0.6 });
        for (const s of [-1, 1]) win(K, s * 2.05, 1.0, 0.8, 1.6, w);
        B.board(K, 0, 3.6, 3.6, 0.6, S.sign[0], S.sign[1]);
        win(K, 0, 4.75, 0.9, 1.0, { arch: 'round', frame: W, fw: 0.13, off: 0.06 });
      });
      face(K, b, 'f', () => {
        for (const s of [-1, 1]) row(s * 3.6, s * 10.4, 3, x => win(K, x, 1.0, 1.0, 1.6, w));
      });
      for (const sd of ['l', 'r'])
        face(K, b, sd, wd => row(-wd / 2 + 0.8, wd / 2 - 0.8, 2, x => win(K, x, 1.0, 1.0, 1.6, w)));
      for (const x of [-6.5, 6.5]) B.chimney(K, x, -3.5, 4.4, 6.9, 0.7, brick());
      // a board fence along the back of the platform
      B.fence(K, -24.8, -11.3, -0.2, -Y, Y + 1.3, WHITE, 0.2);
      B.fence(K, 11.3, 24.8, -0.2, -Y, Y + 1.3, WHITE, 0.2);
      return [-11, 11];
    },
    // of brick with stone dressings: two storeys under a steep slate roof, a gable with the clock, a wing, a
    // canopy on iron posts along the platform
    northern(K, S, Y) {
      const b = [-9, 9, -8, 0],
        c = [-2.7, 2.7, -8, 0.35],
        g = [9, 15.5, -6.5, -0.4],
        bk = [S.wall, 0.3, RIB.y, 0.35],
        st = S.trim,
        slate = [S.roof, 0.36, RIB.y, 0.45],
        w0 = { arch: 'segment', frame: st, fw: 0.14, bars: [2, 3], barCol: WHITE, sill: st },
        w1 = { frame: st, fw: 0.12, bars: [2, 2], barCol: WHITE, sill: st };
      base(K, [-9, 15.5, -8, 0.35], Y, 0x8a857a);
      walls(K, b, 0, 6.6, bk);
      band(K, b, 0, 0.6, st, 0.07);
      band(K, b, 3.35, 0.2, st, 0.06);
      band(K, b, 6.42, 0.2, st, 0.1);
      corners(K, b, 0.6, 6.42, st, 0.45, 0.05);
      roof(K, b, 6.6, P.gable(4.3), slate, { gable: true, wall: bk, ov: 0.45, ovg: 0.03 });
      walls(K, c, 0, 6.6, bk);
      corners(K, c, 0.6, 6.6, st, 0.35, 0.05);
      roof(K, c, 6.6, P.gable(3.0), slate, { gable: true, ridge: 'z', wall: bk, ov: 0.4, ovg: 0.03 });
      verge(K, -3.1, 3.1, 0.45, 6.6, 3.0, st);
      face(K, c, 'f', () => {
        door(K, 0, 0, 1.8, 3.0, { arch: 'round', col: 0x2f4f3f, frame: st, fw: 0.16, fan: 0.9 });
        win(K, 0, 3.95, 1.2, 1.9, { ...w1, arch: 'round' });
        B.clock(K, 0, 7.55, 0.6, 0.06);
      });
      face(K, b, 'f', () => {
        for (const s of [-1, 1])
          row(s * 3.3, s * 8.6, 2, x => {
            win(K, x, 0.95, 1.15, 1.9, w0);
            win(K, x, 4.15, 1.05, 1.6, w1);
          });
      });
      face(K, b, 'l', wd =>
        row(-wd / 2 + 1, wd / 2 - 1, 2, x => {
          win(K, x, 0.95, 1.15, 1.9, w0);
          win(K, x, 4.15, 1.05, 1.6, w1);
        })
      );
      face(K, b, 'r', wd => row(-wd / 2 + 1, wd / 2 - 1, 2, x => win(K, x, 4.15, 1.05, 1.6, w1)));
      walls(K, g, 0, 3.4, bk);
      band(K, g, 0, 0.6, st, 0.07);
      roof(K, g, 3.4, P.gable(2.4), slate, { gable: true, wall: bk, ov: 0.4, ovg: 0.03 });
      face(K, g, 'f', () => {
        door(K, -1.5, 0, 1.2, 2.3, { col: 0x2f4f3f, frame: st, leaves: 1 });
        win(K, 1.3, 0.95, 1.1, 1.6, w0);
      });
      B.canopy(K, [-9, 9, 0, 3.2], 0, 3.25, {
        col: [0x6f7a76, 0.6, RIB.x, 0.5],
        post: 0x2f4f3f,
        brackets: true,
        valance: 0xe6dcc0,
        slope: 0.5,
      });
      for (const x of [-7.4, 7.4]) B.chimney(K, x, -4, 8.6, 12.1, 0.8, bk);
      return [-9, 15.5];
    },
    // stucco in ochre under low roofs of red tile: the middle of two storeys over a loggia of three arches, a wing
    // each side, green shutters
    mediterranean(K, S, Y) {
      const m = [-6, 6, -8, 0],
        g0 = [-6, 6, -8, -2.4],
        L = [-14, -6, -7, -0.6],
        R = [6, 14, -7, -0.6],
        st = S.wall,
        W = S.trim,
        tile = [S.roof, 0.32, RIB.x, 0.75],
        sh = 0x3f6b52,
        w = { frame: W, fw: 0.1, shutters: sh, sill: W };
      base(K, [-14, 14, -8, 0], Y, 0xa39a86);
      walls(K, g0, 0, 3.5, st);
      walls(K, m, 3.5, 6.7, st, '');
      B.arcade(K, -6, 6, 0, 0, 3.5, 3, st, { pw: 0.7, ya: 3.0, th: 0.5 });
      band(K, m, 3.42, 0.18, W, 0.08);
      band(K, m, 6.56, 0.2, W, 0.12);
      roof(K, m, 6.76, P.gable(1.5), tile, { ov: 0.75 });
      for (const q of [L, R]) {
        walls(K, q, 0, 3.6, st);
        band(K, q, 3.45, 0.18, W, 0.1);
        roof(K, q, 3.63, P.gable(1.3), tile, { ov: 0.6 });
        face(K, q, 'f', wd => {
          row(-wd / 2 + 0.6, wd / 2 - 0.6, 3, (x, i) =>
            i === 1 ? door(K, x, 0, 1.2, 2.5, { col: 0x5a4634, frame: W, leaves: 1 }) : win(K, x, 1.0, 1.0, 1.6, w)
          );
        });
      }
      face(K, L, 'l', () => win(K, 0, 1.0, 1.0, 1.6, w));
      face(K, R, 'r', () => win(K, 0, 1.0, 1.0, 1.6, w));
      face(K, m, 'f', () => {
        row(-4.4, 4.4, 3, x => win(K, x, 4.25, 1.0, 1.7, w));
        B.board(K, 0, 6.25, 4.6, 0.42, S.sign[0], S.sign[1]);
        // a balcony under the middle window
        K.ink(W).slab(-1.0, 1.0, 4.05, 4.17, 0, 0.75);
        K.ribs(DARK, 0.14, RIB.x, 0.9).slab(-1.0, 1.0, 4.17, 5.0, 0.7, 0.74, { skip: '-y' });
      });
      face(K, g0, 'f', () => {
        door(K, 0, 0, 1.6, 2.8, { arch: 'round', col: 0x5a4634, frame: W, fan: 0.8 });
        for (const s of [-1, 1]) win(K, s * 3.7, 1.0, 1.0, 1.7, { frame: W, sill: W });
      });
      return [-14, 14];
    },
    // a depot of clapboard: one storey under a wide roof on brackets, the operator's bay, the freight door
    american(K, S, Y) {
      const b = [-10, 10, -6.5, 0],
        bay = [-1.7, 1.7, 0, 1.0],
        sid = [S.wall, 0.2, RIB.y, 0.5],
        T = S.trim,
        sh = [S.roof, 0.3, RIB.y, 0.5],
        w = { frame: T, fw: 0.12, bars: [2, 2], barCol: T, sill: T };
      base(K, [-10, 10, -6.5, 1.0], Y, 0x6a5a48);
      walls(K, b, 0, 3.5, sid);
      walls(K, [-10.03, 10.03, -6.53, 0.03], 0, 1.1, [0x8a5a3a, 0.16, RIB.x, 0.5]);
      band(K, b, 1.1, 0.1, T, 0.07);
      corners(K, b, 1.2, 3.5, T, 0.2, 0.04);
      roof(K, b, 3.5, P.bell(3.0, 0.32), sh, { ov: 2.1 });
      K.ink(T);
      for (let x = -9.4; x <= 9.41; x += 2.35) bar(K, [x, 2.0, 0.03], [x, 3.42, 1.7], 0.12, 0.14);
      for (const e of [-1, 1])
        for (const z of [-1.2, -5.3]) bar(K, [e * 10.03, 2.0, z], [e * 11.7, 3.42, z], 0.12, 0.14);
      walls(K, bay, 0, 3.2, sid);
      band(K, bay, 3.2, 0.12, T, 0.08);
      face(K, bay, 'f', () => win(K, 0, 1.1, 2.2, 1.5, { frame: T, bars: [3, 2], barCol: T }));
      for (const sd of ['l', 'r']) face(K, bay, sd, () => win(K, 0, 1.1, 0.55, 1.5, { frame: T, fw: 0.08 }));
      face(K, b, 'f', () => {
        door(K, -4.2, 0, 1.1, 2.3, { col: T, frame: WHITE, leaves: 1 });
        win(K, -7.4, 1.2, 1.0, 1.7, w);
        win(K, 3.3, 1.2, 1.0, 1.7, w);
        // the freight door on its rail
        K.ribs(0x7a4a34, 0.2, RIB.x, 0.6).rect(5.4, 0, 8.6, 2.7, 0.05);
        K.ink(DARK).rect(5.0, 2.7, 9.0, 2.8, 0.06);
      });
      for (const sd of ['l', 'r'])
        face(K, b, sd, () => {
          B.board(K, 0, 2.85, 3.8, 0.56, S.sign[0], S.sign[1]);
          win(K, 0, 0.0 + 1.2, 1.0, 1.2, w);
        });
      B.chimney(K, 2.5, -3.2, 5.6, 7.6, 0.7, brick());
      return [-12.1, 12.1];
    },
    // stucco in strong colour with white dressings: a flat roof behind a parapet, a false front of curves with a
    // bell in it over the door, a veranda of tiles on thin posts, grilles in the windows
    latin(K, S, Y) {
      const b = [-10, 10, -7, 0],
        col = S.wall,
        W = S.trim,
        tile = [S.roof, 0.3, RIB.x, 0.75];
      base(K, b, Y, 0x8a8478);
      walls(K, b, 0, 4.3, col);
      walls(K, [-10.02, 10.02, -7.02, 0.02], 0, 1.0, KIT.shade(col, 0.72));
      band(K, b, 4.15, 0.2, W, 0.1);
      B.parapet(K, b, 4.3, 0.55, col, W);
      K.ink(col).plate(
        [
          [-3.6, 4.3],
          [3.6, 4.3],
          [3.6, 5.3],
          [2.6, 5.6],
          [2.2, 6.6],
          [1.2, 6.9],
          [0.8, 7.7],
          [-0.8, 7.7],
          [-1.2, 6.9],
          [-2.2, 6.6],
          [-2.6, 5.6],
          [-3.6, 5.3],
        ],
        -0.45,
        0.02
      );
      K.at(K.frame(0, 0, 0.02), () => {
        K.ink(W).poly(B.outline(0, 5.75, 0.9, 1.4, 'round', 0.12), 0.012);
        K.ink(0x23262a, KIND.dark).poly(B.outline(0, 5.75, 0.9, 1.4, 'round'), 0.024);
        K.ink(0xb08d3a, KIND.metal).circ(0, 6.4, 0.27, 0.036, 8);
        B.board(K, 0, 4.9, 4.6, 0.56, S.sign[0], S.sign[1]);
      });
      B.canopy(K, [-10, 10, 0, 2.8], 0, 3.0, { col: tile, post: W, slope: 0.7, n: 7, pr: 0.07, ov: 0.3 });
      face(K, b, 'f', () =>
        row(-9, 9, 6, (x, i) =>
          i === 1 || i === 4
            ? door(K, x, 0, 1.3, 2.8, { arch: 'round', col: 0x5a3a2a, frame: W })
            : win(K, x, 1.0, 1.0, 1.7, { frame: W, bars: [3, 4], barCol: DARK, sill: W })
        )
      );
      for (const sd of ['l', 'r'])
        face(K, b, sd, wd =>
          row(-wd / 2 + 1, wd / 2 - 1, 2, x => win(K, x, 1.0, 1.0, 1.7, { frame: W, bars: [3, 4], barCol: DARK }))
        );
      B.tank(K, 6.5, -4.6, 4.36, 0.7, 1.3, 0x23262a);
      return [-10, 10];
    },
    // grey brick behind a row of red columns, a sweeping roof of glazed tiles with eaves that turn up, a second
    // tier over the middle, round windows, red lanterns by the door
    chinese(K, S, Y) {
      const b = [-11, 11, -7.5, -1.3],
        u = [-4.6, 4.6, -6.2, -1.9],
        bk = [S.wall, 0.22, RIB.y, 0.3],
        red = S.trim,
        tile = [S.roof, 0.3, RIB.x, 0.85],
        W = 0xe9e6dc;
      base(K, [-11.6, 11.6, -7.5, 0], Y, 0x9a968c);
      walls(K, b, 0, 4.0, bk);
      band(K, b, 0, 0.5, 0x9a968c, 0.08);
      band(K, b, 3.2, 0.8, W, 0.03);
      B.columns(K, [-10.2, -7.3, -4.4, -1.5, 1.5, 4.4, 7.3, 10.2], -0.35, 0, 3.6, 0.2, red, {
        taper: 1,
        cap: KIT.shade(red, 0.7),
      });
      K.ink(red).slab(-10.7, 10.7, 3.6, 4.0, -0.55, -0.15);
      roof(K, [-11, 11, -7.5, -0.2], 4.0, P.sweep(2.3), tile, { ov: 1.3, crease: 30 });
      walls(K, u, 5.0, 7.2, W);
      band(K, u, 6.9, 0.3, red, 0.05);
      face(K, u, 'f', () =>
        row(-4, 4, 5, x => win(K, x, 5.95, 1.1, 0.8, { frame: red, fw: 0.08, bars: [3, 2], barCol: red }))
      );
      const top = roof(K, u, 7.2, P.sweep(1.9), tile, { ov: 1.2, crease: 30 }),
        zr = (u[2] + u[3]) / 2;
      // the ridge and the horns at its ends
      K.ink(KIT.shade(S.roof, 0.75)).slab(-3.6, 3.6, top - 0.1, top + 0.22, zr - 0.13, zr + 0.13);
      for (const s of [-1, 1]) bar(K, [s * 3.5, top + 0.1, zr], [s * 4.25, top + 0.8, zr], 0.14, 0.22);
      face(K, b, 'f', () => {
        door(K, 0, 0, 2.2, 3.0, { col: red, frame: 0x6a1f1a, fw: 0.14 });
        for (const s of [-1, 1]) {
          K.ink(red).circ(s * 5.8, 2.0, 0.95, 0.02, 14);
          K.glass(GLASS.room, 1.2).circ(s * 5.8, 2.0, 0.8, 0.032, 14);
          K.ink(red).rect(s * 5.8 - 0.8, 1.97, s * 5.8 + 0.8, 2.03, 0.044);
          K.rect(s * 5.8 - 0.03, 1.2, s * 5.8 + 0.03, 2.8, 0.044);
        }
        B.board(K, 0, 3.6, 3.2, 0.6, 0x1f3f66, 0xd8b23a);
      });
      for (const s of [-1, 1]) {
        K.ink(DARK).cyl([s * 1.5, 3.6, 0.0], [s * 1.5, 3.05, 0.0], 0.015, 0.015, 3, false);
        K.lampInk(0xff4a2a, LAMP.night, 1.3);
        B.turned(
          K,
          s * 1.5,
          0,
          2.5,
          [
            [0.08, 0],
            [0.24, 0.12],
            [0.28, 0.3],
            [0.24, 0.48],
            [0.08, 0.6],
          ],
          8,
          null,
          { caps: 'both' }
        );
      }
      return [-12.3, 12.3];
    },
    // small and of wood: dark boards under white plaster, sliding doors of glass, a low roof of grey tile with wide
    // eaves, a porch; a drinks machine, a post box, a pole with its transformer at the corner
    japanese(K, S, Y) {
      const b = [-8, 8, -6, 0],
        D = S.trim,
        wood = [D, 0.14, RIB.x, 0.5],
        tile = [S.roof, 0.28, RIB.x, 0.75];
      base(K, b, Y, 0x8a8a84);
      walls(K, b, 1.05, 3.0, S.wall);
      walls(K, [-8.03, 8.03, -6.03, 0.03], 0, 1.05, wood);
      roof(K, b, 3.0, P.gable(2.1), tile, { gable: true, wall: wood, ov: 1.3, ovg: 0.03 });
      face(K, b, 'f', wd => {
        K.ink(D);
        for (let x = -wd / 2 + 0.07; x <= wd / 2; x += (wd - 0.14) / 8) K.rect(x - 0.07, 1.05, x + 0.07, 3.0, 0.02);
        K.rect(-wd / 2, 2.52, wd / 2, 2.64, 0.02);
        win(K, 0, 0.06, 3.6, 2.3, { frame: D, fw: 0.1, bars: [4, 3], barCol: D, off: 0.03 });
        for (const s of [-1, 1])
          win(K, s * 5.3, 1.3, 2.4, 1.05, { frame: D, fw: 0.08, bars: [4, 2], barCol: D, off: 0.03 });
        B.clock(K, 2.75, 2.86, 0.3, 0.05);
      });
      for (const sd of ['l', 'r'])
        face(K, b, sd, () => win(K, 0, 1.3, 2.4, 1.05, { frame: D, fw: 0.08, bars: [4, 2], barCol: D }));
      // the porch
      roof(K, [-2.3, 2.3, 0, 1.9], 2.75, P.gable(1.0), tile, {
        gable: true,
        ridge: 'z',
        wall: S.wall,
        ov: 0.35,
        ovg: 0.03,
      });
      K.ink(D);
      for (const s of [-1, 1]) K.slab(s * 2.1 - 0.09, s * 2.1 + 0.09, 0, 2.75, 1.61, 1.79, { skip: '-y+y' });
      K.at(K.frame(0, 0, 1.93), () => {
        B.board(K, 0, 3.2, 2.2, 0.4, S.sign[0], S.sign[1], 0.02);
        K.ink(0x3f8f5a).rect(-1.1, 2.94, 1.1, 3.0, 0.02);
      });
      // a drinks machine lit from within, a post box, a bench under the eaves
      K.ink(0xe9e9e4).slab(5.9, 6.9, 0, 1.85, 0.05, 0.75, { skip: '-y' });
      K.at(K.frame(6.4, 0, 0.75), () => {
        K.lampInk(0xdfeeff, LAMP.night, 0.8).rect(-0.42, 0.75, 0.42, 1.7, 0.01);
        K.ink(0xc2261c).rect(-0.42, 0.1, 0.42, 0.6, 0.01);
      });
      K.ink(0xc2261c).slab(-6.9, -6.4, 0, 1.2, 0.1, 0.55, { t: [0.04, 0.04], skip: '-y' });
      B.bench(K, -4.4, 0.35, 0, 0x4a6a8a);
      // the pole
      K.ink(0x8a8a84).cyl([-9.3, -Y, -0.6], [-9.3, 8.6, -0.6], 0.16, 0.12, 7, true);
      for (const y of [7.9, 7.2]) K.slab(-9.36, -9.24, y, y + 0.1, -1.5, 0.3);
      K.ink(0x9a9ea1).cyl([-9.3, 5.6, -0.15], [-9.3, 6.5, -0.15], 0.28, 0.28, 8, true);
      return [-9.6, 9.3];
    },
    // plaster in cream with maroon: a veranda of pointed arches along the platform, a flat roof with a domed kiosk
    // at each corner and a dome on its drum over the middle
    indian(K, S, Y) {
      const b = [-12, 12, -9, -2.8],
        all = [-12.3, 12.3, -9, 0],
        cream = S.wall,
        M = S.trim,
        W = S.roof;
      base(K, all, Y, 0x9a8f80);
      walls(K, b, 0, 4.7, cream);
      walls(K, [-12.02, 12.02, -9.02, -2.78], 0, 1.0, M);
      B.arcade(K, -12.3, 12.3, 0, 0, 4.3, 7, cream, { arch: 'pointed', pw: 0.6, ya: 3.7, th: 0.5 });
      K.ink(cream).slab(-12.3, 12.3, 4.3, 4.7, -2.8, 0);
      band(K, all, 4.7, 0.18, M, 0.12);
      B.parapet(K, all, 4.88, 0.6, cream, M);
      for (const s of [-1, 1]) B.kiosk(K, s * 11, -1.3, 5.58, 1.1, cream, W);
      B.turned(
        K,
        0,
        -5,
        4.95,
        [
          [2.6, 0],
          [2.6, 1.4],
        ],
        8,
        cream,
        { facet: true }
      );
      B.turned(K, 0, -5, 6.35, P.dome(2.5, 2.3), 12, W);
      K.ink(0xd8b23a, KIND.metal).cyl([0, 8.6, -5], [0, 9.5, -5], 0.07, 0.01, 4, false);
      face(K, b, 'f', () =>
        row(-10.5, 10.5, 7, (x, i) =>
          i % 3 === 0
            ? door(K, x, 0, 1.4, 2.9, { arch: 'pointed', col: 0x3f6b52, frame: M })
            : win(K, x, 1.1, 1.0, 1.9, { frame: M, shutters: 0x3f6b52 })
        )
      );
      B.tank(K, 9, -7.2, 5.5, 1.0, 1.4, 0x23262a);
      return [-12.3, 12.3];
    },
    // cubes of sand-coloured plaster with merlons along their roofs: a gate of turquoise tiles with a tall pointed
    // arch, a dome on its drum, an arcade, a square tower with the clock
    arabian(K, S, Y) {
      const m = [-7, 7, -8, 0],
        L = [-13.6, -7, -6.5, -0.5],
        R = [7, 12.5, -6.5, -2.4],
        Ra = [7, 12.5, -6.5, -0.5],
        t = [-13.6, -11, -3.1, -0.4],
        sand = S.wall,
        W = S.trim,
        tq = S.roof,
        w = { arch: 'pointed', frame: W, fw: 0.1, bars: [3, 5], barCol: 0x6a4a34 };
      base(K, [-13.6, 12.5, -8, 0.3], Y, 0xb4a88e);
      walls(K, m, 0, 5.2, sand);
      B.parapet(K, m, 5.2, 0.5, sand);
      B.merlons(K, m, 5.7, W, { point: true });
      walls(K, L, 0, 3.7, sand);
      B.parapet(K, L, 3.7, 0.45, sand);
      B.merlons(K, [-11, -7, -6.5, -0.5], 4.15, W, { point: true });
      walls(K, R, 0, 3.7, sand);
      B.arcade(K, 7, 12.5, -0.5, 0, 3.7, 3, sand, { arch: 'pointed', pw: 0.45, ya: 3.1, th: 0.4 });
      K.ink(sand).slab(7, 12.5, 3.3, 3.7, -2.4, -0.9);
      B.parapet(K, Ra, 3.7, 0.45, sand);
      B.merlons(K, Ra, 4.15, W, { point: true });
      // the dome
      B.turned(
        K,
        0,
        -4,
        5.3,
        [
          [3.4, 0],
          [3.4, 1.2],
        ],
        8,
        W,
        { facet: true }
      );
      B.turned(
        K,
        0,
        -4,
        6.5,
        [
          [3.3, 0],
          [3.2, 0.8],
          [2.7, 1.7],
          [1.8, 2.5],
          [0.8, 3.1],
          [0, 3.5],
        ],
        14,
        tq
      );
      K.ink(0xd8b23a, KIND.metal).cyl([0, 9.9, -4], [0, 10.9, -4], 0.07, 0.01, 4, false);
      // the gate
      K.ribs(tq, 0.3, RIB.y, 0.3).slab(-2.6, 2.6, 0, 6.0, -0.2, 0.3, { skip: '-y' });
      K.at(K.frame(0, 0, 0.3), () => {
        K.ink(W).poly(B.outline(0, 0, 3.2, 4.8, 'pointed', 0.16), 0.012);
        K.ink(KIT.shade(sand, 0.5)).poly(B.outline(0, 0, 3.2, 4.8, 'pointed'), 0.024);
        door(K, 0, 0, 1.8, 2.9, { arch: 'pointed', col: 0x5a3a2a, off: 0.03 });
        B.board(K, 0, 5.35, 3.6, 0.5, S.sign[0], S.sign[1]);
      });
      face(K, m, 'f', () => {
        for (const s of [-1, 1]) win(K, s * 5, 1.2, 0.9, 2.3, w);
      });
      face(K, L, 'f', wd => win(K, wd / 2 - 2, 1.2, 0.9, 2.0, w));
      face(K, R, 'f', wd => {
        door(K, 0, 0, 1.2, 2.6, { arch: 'pointed', col: 0x5a3a2a, frame: W, leaves: 1 });
        for (const s of [-1, 1]) win(K, s * (wd / 2 - 0.9), 1.2, 0.7, 1.8, w);
      });
      // the tower
      walls(K, t, 0, 9.0, sand);
      band(K, t, 9.0, 0.2, W, 0.16);
      const o = [-13.3, -11.3, -2.8, -0.7];
      walls(K, o, 9.2, 10.7, sand);
      for (const sd of ['f', 'l', 'r', 'b'])
        face(K, o, sd, () => K.ink(KIT.shade(sand, 0.4)).poly(B.outline(0, 9.4, 0.8, 1.1, 'pointed'), 0.012));
      B.turned(
        K,
        -12.3,
        -1.75,
        10.7,
        [
          [1.2, 0],
          [1.1, 0.5],
          [0.7, 1.1],
          [0, 1.7],
        ],
        10,
        tq
      );
      K.ink(0xd8b23a, KIND.metal).cyl([-12.3, 12.3, -1.75], [-12.3, 13.0, -1.75], 0.05, 0.01, 4, false);
      face(K, t, 'f', () => {
        B.clock(K, 0, 7.5, 0.7);
        win(K, 0, 3.6, 0.5, 1.4, w);
      });
      return [-13.6, 12.5];
    },
    // a low house inside a deep veranda under one wide roof of corrugated iron; louvred shutters; a goods shed of
    // the same iron; the water tank on its tower
    african(K, S, Y) {
      const core = [-8, 8, -8.5, -2.6],
        ver = [-10.5, 10.5, -10.5, 0],
        shed = [10.5, 18, -8, -1.4],
        wl = S.wall,
        G = S.trim,
        iron = [S.roof, 0.2, RIB.x, 0.9],
        silver = [0xa9adaf, 0.2, RIB.x, 0.85],
        xs = [-10.2, -7.3, -4.4, -1.5, 1.5, 4.4, 7.3, 10.2];
      base(K, [-10.5, 18, -10.5, 0], Y, 0x9a8a72);
      walls(K, core, 0, 3.7, wl);
      walls(K, [-8.02, 8.02, -8.52, -2.58], 0, 0.9, KIT.shade(wl, 0.78));
      roof(K, ver, 3.7, P.gable(2.7), iron, { ov: 0.4 });
      K.ink(WHITE);
      for (const x of xs) {
        K.slab(x - 0.08, x + 0.08, 0, 3.7, -0.33, -0.17, { skip: '-y+y' });
        for (const s of [-1, 1]) bar(K, [x, 3.0, -0.25], [x + s * 0.6, 3.68, -0.25], 0.1, 0.1, { skip: '-x+x' });
      }
      for (let i = 0; i < xs.length - 1; i++) {
        if (i === 3) continue;
        K.ink(WHITE).slab(xs[i], xs[i + 1], 0.9, 0.98, -0.3, -0.2);
        K.ribs(WHITE, 0.2, RIB.x, 0.9).slab(xs[i], xs[i + 1], 0.12, 0.9, -0.27, -0.23);
      }
      face(K, core, 'f', () => {
        row(-7, 7, 5, (x, i) =>
          i === 2
            ? door(K, x, 0, 1.6, 2.7, { col: G, frame: WHITE })
            : win(K, x, 1.0, 1.0, 1.7, { frame: WHITE, shutters: G })
        );
        B.board(K, 0, 3.2, 3.6, 0.46, S.sign[0], S.sign[1]);
      });
      for (const sd of ['l', 'r'])
        face(K, core, sd, wd =>
          row(-wd / 2 + 1, wd / 2 - 1, 2, x => win(K, x, 1.0, 1.0, 1.7, { frame: WHITE, shutters: G }))
        );
      walls(K, shed, 0, 3.3, silver);
      roof(K, shed, 3.3, P.gable(1.6), [0x9aa0a4, 0.2, RIB.x, 0.9], { gable: true, wall: silver, ov: 0.3, ovg: 0.03 });
      face(K, shed, 'f', () => {
        K.ribs(0x7a4a34, 0.2, RIB.x, 0.6).rect(-1.6, 0, 1.6, 2.7, 0.04);
        K.ink(DARK).rect(-2.0, 2.7, 2.0, 2.8, 0.05);
      });
      K.ink(0x6a6e72, KIND.metal);
      lattice(K, -15, -5, -Y + 0.06, 5.2, 3.0, 2.6, 4, 0.06);
      K.ink(0x6a6e72).slab(-16.7, -13.3, 5.2, 5.35, -6.7, -3.3);
      B.tank(K, -15, -5, 5.35, 1.55, 2.2, 0xa9adaf);
      K.ink(0x6a6e72, KIND.metal).cyl([-15, -Y, -5], [-15, 5.2, -5], 0.06, 0.06, 5, false);
      return [-16.8, 18];
    },
    // pale plaster under a strip of tiles: a portal with a pointed niche, a ribbed dome behind it, windows framed in
    // blue; along one wing a gallery on carved wooden posts
    turan(K, S, Y) {
      const b = [-11.5, 11.5, -7.5, 0],
        BLUE = 0x2f7fb0,
        WOOD = 0x8a5a34,
        w = { arch: 'pointed', frame: BLUE, fw: 0.12, bars: [2, 3], barCol: WHITE };
      base(K, [-11.5, 11.5, -7.5, 1.3], Y, 0xa89a80);
      walls(K, b, 0, 4.3, S.wall);
      band(K, b, 0, 0.5, 0xa89a80, 0.06);
      B.parapet(K, b, 4.3, 0.5, S.wall, S.trim);
      for (const sd of ['f', 'l', 'r'])
        face(K, b, sd, wd => {
          B.frieze(K, -wd / 2, wd / 2, 3.72, 4.2);
          if (sd !== 'f') row(-wd / 2 + 0.6, wd / 2 - 0.6, 2, x => win(K, x, 0.95, 1.1, 2.2, w));
        });
      face(K, b, 'f', () => {
        for (const s of [-1, 1])
          row(s * 3.7, s * 11.2, 3, (x, i) =>
            s < 0 && i === 1
              ? door(K, x, 0, 1.3, 2.5, { arch: 'pointed', col: WOOD, frame: BLUE })
              : win(K, x, 0.95, 1.1, 2.2, w)
          );
      });
      B.portal(K, 1.3, { w: 6.6, h: 7.2, ow: 3.3, oh: 4.9, d: 1.2, wall: S.wall, sign: S.sign, door: [1.6, 2.5] });
      for (const s of [-1, 1]) B.turret(K, s * 3.75, 0.7, 0, 7.6, 0.42, S.wall);
      B.ribbed(K, 0, -4, 4.4, 2.7, 1.9, S.roof, { wall: S.trim, n: 12, wins: true });
      // the gallery
      K.ribs(0x4f8fa8, 0.5, RIB.x, 0.5).prism(
        [
          [3.55, 0.02],
          [3.65, 0.02],
          [3.2, 2.7],
          [3.1, 2.7],
        ],
        -11.6,
        -4.3
      );
      K.ink(WOOD).slab(-11.5, -4.4, 2.96, 3.14, 2.28, 2.46);
      for (const x of [-11.2, -8.95, -6.7, -4.6]) {
        K.ink(WOOD).cyl([x, 0.4, 2.37], [x, 2.8, 2.37], 0.09, 0.12, 6, false);
        K.slab(x - 0.17, x + 0.17, 0, 0.4, 2.2, 2.54, { skip: '-y' });
        K.slab(x - 0.45, x + 0.45, 2.78, 2.96, 2.27, 2.47);
      }
      B.bench(K, -7.8, 0.5, 0, BLUE);
      B.fence(K, -24.8, -11.8, -0.2, -Y, Y + 1.2, 0xe6e0d0, 0.3);
      B.fence(K, 11.8, 24.8, -0.2, -Y, Y + 1.2, 0xe6e0d0, 0.3);
      return [-11.7, 11.5];
    },
    // open to the air: a hall of white columns between two rooms with shutters, a wide roof of tiles in two tiers
    // with upturned corners, louvres between them; plants in pots
    tropical(K, S, Y) {
      const all = [-12, 12, -9, 0],
        T = S.trim,
        G = 0x4f8378,
        W = 0xf6f2e6,
        xs = [-11.6, -7.9, -4.2, -1.45, 1.45, 4.2, 7.9, 11.6];
      base(K, all, Y, 0x9a9488);
      for (const [xa, xb] of [
        [-11.4, -4.2],
        [4.2, 11.4],
      ]) {
        const b = [xa, xb, -8.6, -2.5];
        walls(K, b, 0, 3.7, S.wall);
        band(K, b, 0, 0.95, T, 0.03);
        face(K, b, 'f', wd =>
          row(-wd / 2 + 0.3, wd / 2 - 0.3, 3, (x, i) =>
            i === 1
              ? door(K, x, 0, 1.3, 2.6, { col: G, frame: W })
              : win(K, x, 1.1, 1.0, 1.6, { frame: W, shutters: G, bars: [2, 2] })
          )
        );
        for (const sd of 'lr')
          face(K, b, sd, () => {
            for (const x of [-1.6, 1.6]) win(K, x, 1.1, 1.0, 1.6, { frame: W, shutters: G, bars: [2, 2] });
          });
      }
      // the hall between them: the ticket window in its back wall, benches, lamps under the beams
      walls(K, [-4.2, 4.2, -8.6, -8.3], 0, 3.7, S.wall);
      K.at(K.frame(0, 0, -8.3), () => {
        win(K, 0, 1.0, 3.2, 1.3, { frame: T, fw: 0.12, bars: [4, 1], barCol: W });
        B.board(K, 0, 2.85, 3.6, 0.5, S.sign[1], S.sign[0]);
      });
      for (const s of [-1, 1]) B.bench(K, s * 2.2, -5.2, 0, 0x6a4630);
      K.lampInk(0xffe9c0, LAMP.night, 1.5);
      for (const x of [-9.75, 0, 9.75]) K.slab(x - 0.35, x + 0.35, 3.5, 3.58, -1.5, -1.3);
      for (const x of xs) {
        K.ink(W).slab(x - 0.17, x + 0.17, 0, 3.7, -0.57, -0.23, { skip: '-y+y' });
        K.ink(T).slab(x - 0.23, x + 0.23, 0, 0.8, -0.63, -0.17, { skip: '-y' });
        for (const s of [-1, 1])
          bar(K, [x + s * 0.12, 3.0, -0.4], [x + s * 0.62, 3.66, -0.4], 0.09, 0.09, { skip: '-x+x' });
      }
      K.ink(W).slab(-12, 12, 3.66, 3.95, -0.62, -0.18);
      const tile = S.rule.roof.ink,
        lo = B.tier(K, all, 3.95, 3.1, tile, { ov: 1.1, up: 0.5, k: 0.56, edge: T });
      walls(K, lo.b, lo.y - 0.4, lo.y + 0.75, S.wall);
      face(K, lo.b, 'f', wd =>
        row(-wd / 2 + 0.3, wd / 2 - 0.3, 9, x => win(K, x, lo.y + 0.1, 1.35, 0.42, { frame: T, fw: 0.06 }))
      );
      const hi = B.tier(K, lo.b, lo.y + 0.72, 2.0, tile, { ov: 0.95, up: 0.45, edge: T }),
        zr = (hi.b[2] + hi.b[3]) / 2;
      K.ink(KIT.shade(S.roof, 0.7)).slab(hi.b[0], hi.b[1], hi.y - 0.08, hi.y + 0.18, zr - 0.12, zr + 0.12);
      for (const s of [-1, 1]) {
        const x = s > 0 ? hi.b[1] : hi.b[0];
        bar(K, [x - s * 0.1, hi.y + 0.05, zr], [x + s * 0.5, hi.y + 0.95, zr], 0.12, 0.2);
      }
      // the clock and the name in a gable over the way in
      roof(K, [-2.7, 2.7, -4, 0.5], 4.3, P.bell(2.3, 0.4), tile, {
        gable: true,
        ridge: 'z',
        wall: S.wall,
        ov: 0.5,
        ovg: 0.25,
      });
      K.at(K.frame(0, 0, 0.75), () => {
        B.clock(K, 0, 5.3, 0.46, 0.04);
        K.ink(T);
        for (const s of [-1, 1]) {
          bar(K, [s * 3.24, 4.26, 0.04], [s * 1.9, 4.72, 0.04], 0.1, 0.18);
          bar(K, [s * 1.9, 4.72, 0.04], [-s * 0.14, 6.85, 0.04], 0.1, 0.18);
        }
      });
      K.at(K.frame(0, 0, -0.16), () => B.board(K, 0, 3.8, 4.6, 0.52, S.sign[0], S.sign[1], 0.02));
      for (const x of [-9.75, -5.9, 5.9, 9.75]) {
        K.ink(0x9a4f34).cyl([x, 0, 0.35], [x, 0.45, 0.35], 0.2, 0.28, 7, false);
        K.ink(0x4a8a3c).slab(x - 0.42, x + 0.42, 0.42, 1.15, -0.02, 0.72, { t: [-0.1, -0.1], skip: '-y' });
      }
      return [-12.6, 12.6];
    },
    // of the coffee railways: plaster in salmon with white round every opening, two storeys in the middle under a hip
    // of tile, a roof of iron on brackets all along the platform with a fringe of boards, a tall palm at each end
    brazilian(K, S, Y) {
      const c = [-4.6, 4.6, -7.6, 0.4],
        W = S.trim,
        col = S.wall,
        low = KIT.shade(col, 0.72),
        tile = [S.roof, 0.3, RIB.x, 0.75],
        iron = 0x2f5a4a,
        w = { arch: 'round', frame: W, fw: 0.16, bars: [2, 3], barCol: W, sill: W };
      base(K, [-12.5, 12.5, -7.6, 0.4], Y, 0x8f887c);
      for (const s of [-1, 1]) {
        const b = s < 0 ? [-12.5, -4.6, -7, 0] : [4.6, 12.5, -7, 0];
        walls(K, b, 0, 4.5, col);
        band(K, b, 0, 0.8, low, 0.05);
        corners(K, b, 0.8, 4.4, W, 0.3, 0.05);
        band(K, b, 4.25, 0.28, W, 0.16);
        roof(K, b, 4.5, P.gable(1.9), tile, { ov: 0.45, ridge: 'x' });
        face(K, b, 'f', wd =>
          row(-wd / 2 + 0.4, wd / 2 - 0.4, 3, (x, i) =>
            i === 1
              ? door(K, x, 0, 1.4, 3, { arch: 'round', col: iron, frame: W, fw: 0.16, fan: 0.8 })
              : win(K, x, 1.05, 1.1, 1.9, w)
          )
        );
        face(K, b, s < 0 ? 'l' : 'r', wd => row(-wd / 2 + 0.6, wd / 2 - 0.6, 2, x => win(K, x, 1.05, 1.1, 2.1, w)));
      }
      walls(K, c, 0, 8.3, col);
      band(K, c, 0, 0.8, low, 0.05);
      corners(K, c, 0.8, 8.1, W, 0.4, 0.06);
      band(K, c, 4.7, 0.22, W, 0.1);
      band(K, c, 8, 0.34, W, 0.24);
      roof(K, c, 8.3, P.bell(2.7, 0.3), tile, { ov: 0.7, ridge: 'x' });
      face(K, c, 'f', () => {
        door(K, 0, 0, 1.8, 3.2, { arch: 'round', col: iron, frame: W, fw: 0.2, fan: 1 });
        for (const s of [-1, 1]) {
          win(K, s * 2.9, 1.05, 1.1, 2.1, w);
          win(K, s * 2.9, 5.6, 1, 1.9, w);
        }
        B.board(K, 0, 5.35, 3.4, 0.52, S.sign[0], S.sign[1]);
        B.clock(K, 0, 6.75, 0.72, 0.05);
      });
      for (const s of ['l', 'r']) face(K, c, s, () => win(K, 0, 6.1, 1, 1.5, w));
      B.canopy(K, [-14.4, 14.4, 0, 3], 0, 3.65, {
        col: [0x8a9a94, 0.3, RIB.x, 0.7],
        post: iron,
        slope: 0.55,
        n: 9,
        pr: 0.06,
        ov: 0.25,
        brackets: true,
      });
      // (the fringe: boards cut to points)
      K.ink(W);
      for (let i = 0; i < 48; i++) {
        const x = -14.6 + i * 0.609;
        K.at([x, 0, 3.27], () =>
          K.poly(
            [
              [0, 3.44],
              [0.3, 3.18],
              [0.609, 3.44],
              [0.609, 3.72],
              [0, 3.72],
            ],
            0
          )
        );
      }
      for (const s of [-1, 1]) {
        const [x, z, h] = [s * 17.6, -3.4, 11];
        K.ink(0xa39a86).cyl([x, -Y + 0.02, z], [x, h, z], 0.3, 0.17, 7, false);
        K.ink(0x5f8a3a).cyl([x, h, z], [x, h + 1.1, z], 0.18, 0.12, 6, false);
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2,
            [p, q] = [Math.cos(a), Math.sin(a)],
            m = [x + p * 1.6, h + (i % 3 ? 1.6 : 2.4), z + q * 1.6];
          K.ink(i % 2 ? 0x3f7a32 : 0x4f8a3a);
          bar(K, [x, h + 1, z], m, 0.62, 0.07);
          bar(K, m, [x + p * 2.7, h + (i % 3 ? 0.6 : 1.3), z + q * 2.7], 0.42, 0.06);
        }
      }
      return [-14.6, 14.6];
    },
    // of brick with pale dressings: the master's house of two storeys, its gable to the platform, a long low range
    // under a canopy of iron and glass with a valance of pointed boards, a gabled pavilion at its other end; pots on
    // every chimney, tubs of flowers
    british(K, S, Y) {
      const h = [-15, -7.6, -8.6, 0.3],
        m = [-7.6, 9, -7.4, 0],
        e = [9, 14.6, -8, 0.3],
        bk = [S.wall, 0.15, RIB.y, 0.16],
        st = S.trim,
        slate = [S.roof, 0.3, RIB.y, 0.45],
        green = 0x1f4a38,
        w0 = { arch: 'segment', frame: st, fw: 0.14, bars: [2, 2], barCol: WHITE, sill: st },
        w1 = { frame: WHITE, fw: 0.07, bars: [2, 2], sill: st, lintel: st },
        stack = (x, z, y0, y1, n) => {
          B.ink(K, bk).slab(x - 0.35, x + 0.35, y0, y1, z - n * 0.24, z + n * 0.24, { skip: '-y' });
          K.ink(st).slab(x - 0.44, x + 0.44, y1 - 0.26, y1, z - n * 0.24 - 0.09, z + n * 0.24 + 0.09);
          K.ink(0xb5673f);
          row(z - n * 0.24, z + n * 0.24, n, pz => K.cyl([x, y1, pz], [x, y1 + 0.55, pz], 0.14, 0.11, 6, true));
          K.smoke(x, y1 + 0.6, z, 'hearth', 0.3);
        };
      base(K, [h[0], e[1], -8.6, 0.3], Y, 0x8a857a);
      for (const [q, y1, rh] of [
        [h, 6.4, 3.3],
        [e, 3.9, 2.5],
      ]) {
        walls(K, q, 0, y1, bk);
        band(K, q, 0, 0.5, st, 0.06);
        band(K, q, y1 - 0.2, 0.2, st, 0.08);
        corners(K, q, 0.5, y1 - 0.2, st, 0.35, 0.04);
        roof(K, q, y1, P.gable(rh), slate, { gable: true, ridge: 'z', wall: bk, ov: 0.4, ovg: 0.25 });
        verge(K, q[0] - 0.4, q[1] + 0.4, q[3] + 0.3, y1, rh, 0xeee8d6);
      }
      walls(K, m, 0, 3.9, bk);
      band(K, m, 0, 0.5, st, 0.06);
      roof(K, m, 3.9, P.gable(2.9), slate, { gable: true, ridge: 'x', wall: bk, ov: 0.3, ovg: 0.02 });
      face(K, h, 'f', () => {
        door(K, -2.2, 0, 1.1, 2.7, { col: green, frame: st, leaves: 1, fan: 0.5 });
        win(K, 1.1, 0.9, 1.9, 1.9, { ...w0, bars: [3, 2] });
        for (const s of [-1, 1]) win(K, s * 1.7, 4, 1.1, 1.7, w1);
        B.clock(K, 0, 7.35, 0.6, 0.31);
      });
      face(K, h, 'l', () => {
        for (const x of [-2.2, 2.2]) for (const y of [0.95, 4]) win(K, x, y, 1.1, 1.7, w1);
      });
      face(K, e, 'f', () => {
        for (const s of [-1, 1]) win(K, s * 1.35, 0.95, 1.2, 2, w0);
        K.ink(st).circ(0, 4.75, 0.55, 0.3, 12);
        K.glass(GLASS.room, 4).circ(0, 4.75, 0.4, 0.315, 12);
      });
      face(K, e, 'r', () => {
        for (const x of [-2, 2]) win(K, x, 0.95, 1.2, 2, w0);
      });
      face(K, m, 'f', wd =>
        row(-wd / 2 + 0.6, wd / 2 - 0.6, 7, (x, i) => {
          if (i % 2) door(K, x, 0, 1.3, 2.9, { col: green, frame: st, fan: 0.55 });
          else win(K, x, 0.95, 1.25, 1.9, w0);
        })
      );
      glassCanopy(K, [m[0] + 0.3, m[1] - 0.3, 0, 3.7], 0, 3.45);
      stack(-9.1, -5.2, 7.4, 10.8, 4);
      for (const x of [-3.2, 4.6]) stack(x, -3.7, 6.2, 8.4, 3);
      stack(13.2, -5, 4.8, 7.6, 2);
      // tubs of flowers under the windows of the house
      for (const x of [-10.2, 10.2, 13.2]) {
        K.ink(0x6a4a34).slab(x - 0.45, x + 0.45, 0, 0.42, 0.5, 1.05, { skip: '-y', t: [-0.05, -0.04] });
        K.leaf(0x4a7a34).slab(x - 0.46, x + 0.46, 0.42, 0.7, 0.5, 1.05, { skip: '-y', t: [0.06, 0.06] });
        K.leaf(0xd0405a).slab(x - 0.34, x + 0.34, 0.7, 0.84, 0.58, 0.97, { skip: '-y', t: [0.06, 0.06] });
      }
      // a fence of pales along the back of the platform
      B.fence(K, -24.8, -15.2, -0.2, -Y, Y + 1.15, 0xeee8d6, 0.18);
      B.fence(K, 14.8, 24.8, -0.2, -Y, Y + 1.15, 0xeee8d6, 0.18);
      return [-15, 14.6];
    },
  };

  /* what stands on the platforms of a station's 50 m: lamps, the name, benches — clear of the building, whose ends
     are xl and xr */
  function furniture(K, S, xl, xr) {
    const y = RT + S.plat,
      far = new Set([-22.5, xl - 2.4, xr + 2.4, 22.5].map(x => clamp(Math.round(x * 2) / 2, -23.5, 23.5)));
    for (const x of far) if (x < xl - 1 || x > xr + 1) lampAt(K, S, x, -PB + 0.5);
    for (const x of [-17, 0, 17]) lampAt(K, S, x, PN - 0.45);
    for (const x of [clamp(xl - 6, -21, -16), clamp(xr + 6, 16, 21)])
      if (x < xl - 1.6 || x > xr + 1.6) B.nameSign(K, x, -PB + 0.35, y, S.sign[0], S.sign[1]);
    B.nameSign(K, -8.5, PN - 0.3, y, S.sign[0], S.sign[1]);
    B.bench(K, 8.5, PN - 0.5, y, 0x6a5a48, Math.PI);
    for (const x of [xl - 4.2, xr + 4.2]) if (Math.abs(x) < 23.5) B.bench(K, x, -PB + 0.5, y);
  }

  INFRA.def('station-small', {
    group: 'station',
    title: 'Station of a town',
    place: 'line',
    variants: STYLES,
    len: 50,
    budget: 7000,
    clean: 0.6,
    build(K, o) {
      const S = STYLE[o.variant],
        y = platforms(K, S, -25, 25);
      let ends;
      K.at([0, y, -PB], () => (ends = SMALL[o.variant](K, S, y)));
      furniture(K, S, ends[0], ends[1]);
      return { len: 50 };
    },
  });
  INFRA.def('station-platform', {
    group: 'station',
    title: 'Platforms, 25 m',
    place: 'line',
    variants: STYLES,
    len: 25,
    budget: 900,
    clean: 0.6,
    build(K, o) {
      const S = STYLE[o.variant],
        y = platforms(K, S, -12.5, 12.5);
      for (const x of [-6.25, 6.25]) lampAt(K, S, x, -PB + 0.5);
      lampAt(K, S, 0, PN - 0.45);
      B.bench(K, 0, -PB + 0.5, y);
      return { len: 25 };
    },
  });
  /* what the bigger stations (js/station-city.js) share with these */
  return { platform, lampAt, base, verge, brick, glazing, valance, glassCanopy, PE, PB, PN };
})();
