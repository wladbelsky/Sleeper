'use strict';
/* Landmarks: South Asia — India, Pakistan, Bangladesh, Sri Lanka, Nepal (the Taj Mahal and the Charminar are in
   js/landmark-first.js). */
(() => {
  const B = BUILD,
    P = BUILD.P,
    TAU = Math.PI * 2,
    { wins, box, ring, mass, drum, dome, onion, hole } = LMK,
    GOLD = { m: 0xdaa536 };
  /* an ink: a colour, [colour, pitch, RIB, depth] a ribbed one, { m: colour } bare metal (gold) */
  const ink = (K, c) => (c && c.m != null ? K.ink(c.m, KIND.metal) : Array.isArray(c) ? K.ribs(...c) : K.ink(c));
  const rdrum = (K, x, z, y, r, h, n, c, o) => {
    ink(K, c);
    return drum(K, x, z, y, r, h, n, null, o);
  };
  const rdome = (K, x, z, y, r, h, n, c, o) => {
    ink(K, c);
    return dome(K, x, z, y, r, h, n, null, o);
  };
  /* a chhatri — a dome on posts: at (x, z) from y, r its radius, hp the posts' height, n posts (o.onion: an onion
     for a dome, o.dh: the dome's height in radii, o.pr: a post's radius in radii); gives back its top */
  function chhatri(K, x, z, y, r, hp, col, top, n = 8, o = {}) {
    const pr = r * (o.pr ?? 0.09),
      dh = r * (o.dh ?? 0.72),
      yd = y + hp + r * 0.3;
    ink(K, col);
    ring(n, r * 0.85, (px, pz) => K.cyl([x + px, y, z + pz], [x + px, y + hp, z + pz], pr, pr, 4, false), Math.PI / n);
    drum(K, x, z, y + hp, r * 1.15, r * 0.12, n, null);
    drum(K, x, z, y + hp + r * 0.12, r * 0.8, r * 0.18, n, null);
    ink(K, top);
    (o.onion ? onion : dome)(K, x, z, yd, r * (o.onion ? 0.95 : 0.8), dh, 8, null, { m: 3 });
    ink(K, o.fin ?? GOLD).cyl([x, yd + dh - 0.05, z], [x, yd + dh + r * 0.4, z], r * 0.07, r * 0.02, 4, false);
    return yd + dh + r * 0.4;
  }
  /* a number 0…1 of its own for i: the same every time */
  const rnd = i => {
    const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
    return v - Math.floor(v);
  };

  /* the Red Fort, Delhi: the Lahori Gate — a block of three storeys about 27 m high between two half-octagonal
     towers with open pavilions (33 m to their domes and more; 41 with the flagstaff), seven small marble domes in a
     row over the arch between two slim minarets; the walls of red sandstone 18 m high on the city's side, with
     bastions */
  LMK.def('delhi', {
    city: 'Delhi|IN',
    title: 'the Red Fort',
    h: 41,
    w: 220,
    budget: 6000,
    build: K => {
      const RS = [0x9f4a37, 0.9, RIB.y, 0.3],
        R2 = 0xb25c46,
        WH = 0xe9e4d6,
        DK = 0x45261f;
      for (const s of [-1, 1]) {
        const b = s < 0 ? [-101.5, -11, -4, 0] : [11, 101.5, -4, 0];
        mass(K, b, 0, 18, RS);
        B.band(K, b, 13, 0.8, R2, 0.3);
        B.merlons(K, b, 18, R2, { w: 1.3, h: 1.9, point: true });
        for (const [x, r, hh] of [
          [s * 101.5, 8, 21],
          [s * 56, 6, 20],
        ]) {
          rdrum(K, x, 0, 0, r, hh, 12, RS);
          rdrum(K, x, 0, hh - 2.4, r + 0.4, 0.9, 12, R2);
          chhatri(K, x, 0, hh, r * 0.62, 3.2, R2, WH, 8);
        }
        // the gate's towers and their pavilions
        rdrum(K, s * 15, 11, 0, 5.6, 29, 8, RS);
        for (const y of [9.5, 19, 28.2]) rdrum(K, s * 15, 11, y, 6, 0.8, 8, R2);
        chhatri(K, s * 15, 11, 29, 4.6, 4.2, R2, WH, 8);
        // a slim minaret at each end of the row of domes
        rdrum(K, s * 9.6, 9.5, 27, 0.75, 9.5, 6, RS, { r1: 0.55 });
        ink(K, WH);
        onion(K, s * 9.6, 9.5, 36.5, 1, 2.2, 6, null);
      }
      const g = [-12, 12, -5, 11];
      mass(K, g, 0, 27, RS);
      B.band(K, g, 26.2, 0.8, R2, 0.4);
      B.face(K, g, 'f', () => {
        K.ink(R2).slab(-8.5, 8.5, 0, 22.5, 0, 0.9, { skip: '-y' });
        hole(K, 0, 0, 9, 15.5, 'pointed', 1.1, DK);
        B.row(-7.5, 7.5, 5, x => hole(K, x, 18.2, 1.5, 3.2, 'pointed', 1.1, DK));
        B.row(-9, 9, 7, x => hole(K, x, 23.2, 1.3, 2.4, 'pointed', 0.2, DK));
      });
      // seven small domes of marble over the arch
      B.row(-8, 8, 7, x => {
        K.ink(R2).slab(x - 0.6, x + 0.6, 27, 28.5, 8.9, 10.1, { skip: '-y' });
        K.slab(x - 0.95, x + 0.95, 28.5, 28.7, 8.55, 10.45);
        rdome(K, x, 9.5, 28.7, 0.8, 0.9, 6, WH, { m: 2 });
      });
      // the flagstaff and the flag
      K.ink(0xcfd2d4, KIND.metal).cyl([0, 27, 4], [0, 41, 4], 0.22, 0.12, 5);
      [0xe8862a, 0xf0efe8, 0x2f8a3c].forEach((c, i) => K.ink(c).slab(0.2, 5, 39.6 - i, 40.6 - i, 3.92, 4.08));
    },
  });

  /* the Gateway of India, Mumbai: 26 m high, of yellow basalt; the middle arch about 12 m wide under a low dome
     15 m across, four turrets at its corners; a lower hall with one arch either side — some 48 m in all */
  LMK.def('mumbai', {
    city: 'Mumbai|IN',
    title: 'the Gateway of India',
    h: 26,
    w: 48,
    budget: 5000,
    build: K => {
      const ST = [0xb9a27a, 0.8, RIB.y, 0.14],
        S2 = 0xcdb88f,
        DK = 0x4a4032;
      for (const ry of [0, Math.PI])
        K.at([0, 0, 0, ry], () =>
          B.arcade(K, -10.5, 10.5, 11, 0, 20, 1, ST, { pw: 4.6, ya: 17, th: 3, arch: 'pointed' })
        );
      for (const ry of [Math.PI / 2, -Math.PI / 2])
        K.at([0, 0, 0, ry], () =>
          B.arcade(K, -10.9, 10.9, 10.65, 0, 20, 1, ST, { pw: 6.4, ya: 12.5, th: 2, arch: 'pointed' })
        );
      K.ink(S2).slab(-11.3, 11.3, 20, 20.9, -11.8, 11.8);
      const at = box(0, 0, 21, 22);
      mass(K, at, 20.9, 23.5, ST);
      B.face(K, at, 'f', () => B.row(-8, 8, 9, x => hole(K, x, 21.3, 1, 1.7, 'pointed', 0.15, DK)));
      B.band(K, at, 23.5, 0.5, S2, 0.3);
      rdome(K, 0, 0, 24, 7.5, 1.6, 16, S2, { m: 3 });
      for (const x of [-10.5, 10.5])
        for (const z of [-11, 11]) {
          rdrum(K, x, z, 0, 2.2, 22.6, 8, ST);
          for (const y of [11.5, 20]) rdrum(K, x, z, y, 2.6, 0.9, 8, S2);
          rdrum(K, x, z, 22.6, 1.7, 1.6, 8, ST);
          rdome(K, x, z, 24.2, 1.9, 1.5, 8, S2, { m: 3 });
          ink(K, GOLD).cyl([x, 25.6, z], [x, 26, z], 0.12, 0.04, 4, false);
        }
      for (const s of [-1, 1]) {
        for (const ry of [0, Math.PI])
          K.at([s * 17, 0, 0, ry], () => {
            B.arcade(K, -6.5, 6.5, 8, 0, 14.5, 1, ST, { pw: 3.3, ya: 9.6, th: 2, arch: 'pointed' });
            for (const x of [-2.6, 0, 2.6]) hole(K, x, 10.9, 1.3, 2.6, 'pointed', 8.15, DK);
          });
        const e = s < 0 ? [-23.5, -22.2, -7.9, 7.9] : [22.2, 23.5, -7.9, 7.9];
        mass(K, e, 0, 14.5, ST);
        B.face(K, e, s < 0 ? 'l' : 'r', () => hole(K, 0, 0, 5, 9, 'pointed', 0.15, DK));
        const r = s < 0 ? [-23.5, -10.5, -8, 8] : [10.5, 23.5, -8, 8];
        K.ink(S2).slab(r[0] - 0.3, r[1] + 0.3, 14.5, 15.3, -8.4, 8.4);
        mass(K, r, 15.3, 16.4, ST);
        for (const z of [-7.6, 7.6]) {
          rdrum(K, s * 22.9, z, 0, 1.05, 17, 6, ST);
          rdome(K, s * 22.9, z, 17, 1.15, 1.1, 6, S2, { m: 2 });
        }
      }
    },
  });

  /* the Victoria Memorial, Kolkata: 103 m by 69 m, 56 m to the head of the Angel of Victory (4.9 m) on the dome; of
     white marble: a great dome on a drum, four domed pavilions round it, a domed tower at each corner, a portal with
     a great arch in the middle of the front */
  LMK.def('kolkata', {
    city: 'Kolkata|IN',
    title: 'the Victoria Memorial',
    h: 56,
    w: 110,
    budget: 7000,
    build: K => {
      const WH = [0xece8dc, 1.2, RIB.y, 0.15],
        W2 = 0xdcd7c8,
        SH = 0xcbc5b6,
        DK = 0x6f6a5e;
      mass(K, box(0, 0, 110, 76), 0, 3, SH);
      const b = box(0, 0, 96, 60);
      mass(K, b, 3, 20, WH);
      B.band(K, b, 20, 1.4, W2, 0.6);
      wins(K, b, 'lr', 5.5, 19, 1, 6, 2.6, 9, { arch: 'round', frame: W2, fw: 0.5, in: 10 });
      B.face(K, b, 'f', () => {
        for (const s of [-1, 1])
          B.row(s * 15, s * 37, 4, x => B.win(K, x, 5.5, 2.6, 9, { arch: 'round', frame: W2, fw: 0.5, off: 0.15 }));
      });
      // the corner towers
      for (const x of [-45, 45])
        for (const z of [-27, 27]) {
          const t = box(x, z, 14, 14);
          mass(K, t, 3, 27, WH);
          B.band(K, t, 27, 1.2, W2, 0.5);
          if (z > 0) wins(K, t, x < 0 ? 'fl' : 'fr', 7, 25, 2, 2, 2.2, 6, { arch: 'round', frame: W2, fw: 0.4 });
          rdrum(K, x, z, 28.2, 5.2, 3.4, 8, WH);
          rdome(K, x, z, 31.6, 5.4, 5, 12, W2, { m: 4 });
          ink(K, GOLD).cyl([x, 36.4, z], [x, 38.4, z], 0.25, 0.06, 4, false);
        }
      // the portal
      const p = box(0, 33, 28, 10);
      mass(K, p, 3, 27, WH);
      B.band(K, p, 27, 1.4, W2, 0.6);
      mass(K, box(0, 33, 18, 8), 28.4, 31.4, WH);
      B.face(K, p, 'f', () => {
        hole(K, 0, 3, 11, 20, 'round', 0.2, DK);
        for (const x of [-10.5, 10.5]) hole(K, x, 6, 2.4, 8, 'round', 0.2, DK);
      });
      for (const x of [-11, 11]) {
        rdrum(K, x, 33, 28.4, 2.4, 2.6, 8, WH);
        rdome(K, x, 33, 31, 2.6, 2.6, 8, W2, { m: 3 });
      }
      // the square under the dome, the drum, the dome, the Angel
      const q = box(0, 0, 40, 40);
      mass(K, q, 20, 31, WH);
      B.band(K, q, 31, 1.2, W2, 0.5);
      wins(K, q, 'flr', 23, 30, 1, 5, 2.2, 5, { arch: 'round', frame: W2, fw: 0.4, in: 3 });
      for (const x of [-16, 16])
        for (const z of [-16, 16]) {
          rdrum(K, x, z, 32.2, 3.4, 3.4, 8, WH);
          rdome(K, x, z, 35.6, 3.7, 3.4, 8, W2, { m: 3 });
        }
      rdrum(K, 0, 0, 32.2, 13.5, 7.4, 24, WH);
      LMK.glazed(K, 0, 0, 33.4, 38.6, 13.5, 13.5, 10, 9, { a0: 0, a1: Math.PI, pw: 0.34, gap: 0, off: 0.2 });
      rdrum(K, 0, 0, 39.6, 14.3, 1, 24, W2);
      rdome(K, 0, 0, 40.6, 13.2, 9.8, 24, W2, { m: 6 });
      LMK.ball(K, 0, 50.7, 0, 0.9, 0x3a3832, 8, 5);
      LMK.figure(K, 0, 51.1, 0, 4.9, 0x35332e, { arms: [[0.5, 1, 0.5]] });
    },
  });

  /* the Hawa Mahal, Jaipur: 15 m high, five storeys of pink sandstone lined in white, the upper three drawing in
     like a crown; every bay a small half-octagonal window box under a dome (953 windows in all); some 36 m along
     the street with its lower wings (the width is a guess) */
  LMK.def('jaipur', {
    city: 'Jaipur|IN',
    title: 'the Hawa Mahal',
    h: 15.1,
    w: 36,
    budget: 7000,
    build: K => {
      const PK = 0xc96b56,
        P2 = 0xb35a48,
        WH = 0xf1e7d8,
        TINT = 0x2b1b18,
        SH = 2.6,
        BW = 2.4,
        R = 0.95;
      /* a window box: a half octagon on a bracket, a dome on it; k: its size */
      const oct = (x, y, k = 1) => {
        const r = R * k,
          yd = y + 2 * k;
        B.turned(
          K,
          x,
          0,
          y + 0.05,
          [
            [0.3 * k, 0],
            [r, 0.5 * k],
          ],
          8,
          P2,
          { caps: 'none', facet: true }
        );
        B.turned(
          K,
          x,
          0,
          y + 0.05 + 0.5 * k,
          [
            [r, 0],
            [r, 1.5 * k],
          ],
          8,
          PK,
          { caps: 'none', facet: true }
        );
        LMK.glazed(K, x, 0, y + 0.85 * k, y + 1.75 * k, r * 0.924, r * 0.924, 3, 9, {
          a0: Math.PI / 8,
          a1: (7 * Math.PI) / 8,
          off: 0.15,
          pw: 0.5,
          gap: 0,
          tint: TINT,
        });
        drum(K, x, 0, yd + 0.05, r + 0.22, 0.12, 8, WH);
        dome(K, x, 0, yd + 0.17, r + 0.05, 0.75 * k, 8, PK, { m: 2 });
        ink(K, GOLD).cyl([x, yd + 0.17 + 0.7 * k, 0], [x, yd + 0.17 + 1.25 * k, 0], 0.07 * k, 0.02, 3, false);
      };
      /* a flat bay: a window lined in white under an eave */
      const flat = (x, y, eave = true) => {
        B.win(K, x, y + 0.65, 0.9, 1.3, { arch: 'round', frame: WH, fw: 0.13, off: 0.15, tint: TINT });
        if (eave) K.ink(P2).slab(x - 0.95, x + 0.95, y + 2.1, y + 2.25, 0, 0.45);
      };
      const tier = (n, y, isOct) => {
        for (let i = 0; i < n; i++) (isOct(i) ? oct : flat)((i - (n - 1) / 2) * BW, y);
      };
      mass(K, [-18, 18, -5, 0], 0, 2 * SH, PK);
      mass(K, [-10.8, 10.8, -3, 0], 2 * SH, 3 * SH, PK);
      mass(K, [-8.4, 8.4, -2.5, 0], 3 * SH, 4 * SH, PK);
      mass(K, [-3.6, 3.6, -2, 0], 4 * SH, 5 * SH, PK);
      for (const [y, x] of [
        [SH, 18],
        [2 * SH, 18],
        [3 * SH, 10.8],
        [4 * SH, 8.4],
        [5 * SH, 3.6],
      ])
        K.ink(WH).slab(-x, x, y - 0.09, y + 0.09, 0, 0.2);
      for (let i = 0; i < 15; i++) flat((i - 7) * BW, 0, false);
      tier(15, SH, i => i === 0 || i === 14 || (i > 2 && i < 12 && i % 2 === 1));
      tier(9, 2 * SH, i => i % 2 === 0);
      tier(7, 3 * SH, i => i % 2 === 0);
      flat(-BW, 4 * SH);
      flat(BW, 4 * SH);
      oct(0, 4 * SH, 1.4);
      for (const x of [-BW, BW]) {
        dome(K, x, -1, 5 * SH, 0.95, 0.75, 8, PK, { m: 2 });
        ink(K, GOLD).cyl([x, 5 * SH + 0.7, -1], [x, 5 * SH + 1.3, -1], 0.07, 0.02, 3, false);
      }
      for (const s of [-1, 1])
        B.merlons(K, s < 0 ? [-18, -11, -5, 0] : [11, 18, -5, 0], 2 * SH, WH, { w: 0.4, h: 0.5 });
    },
  });

  /* the Golden Temple (Harmandir Sahib), Amritsar: the sanctum 12.25 m square on a platform of 20 m in the middle
     of the pool (about 150 m square) — its lower storey of white marble, the upper and the low fluted dome gilded,
     some 17 m above the walk (a guess; the towers of the ranges behind stand higher); the causeway of 60 m from the gate house on the west bank; the white
     ranges round the walk behind */
  LMK.def('amritsar', {
    city: 'Amritsar|IN',
    title: 'the Golden Temple',
    h: 22.1,
    w: 166,
    budget: 6000,
    build: K => {
      const MB = 0xeeeae0,
        M2 = 0xd6d1c3,
        WATER = 0x3f6a69,
        DK = 0x5a5346,
        gold = () => K.ink(GOLD.m, KIND.metal);
      // the pool and the walk round it
      K.ink(WATER).slab(-75, 75, 0, 0.5, -75, 75, { skip: '-y' });
      mass(K, [-83, 83, 75, 83], 0, 1.3, MB);
      mass(K, [-83, 83, -83, -75], 0, 1.3, MB);
      mass(K, [-83, -75, -75, 75], 0, 1.3, MB);
      mass(K, [75, 83, -75, 75], 0, 1.3, MB);
      // the ranges behind, the clock tower's gate in their middle
      const n = [-83, 83, -91, -83];
      mass(K, n, 0, 9, MB);
      B.band(K, n, 9, 0.5, M2, 0.3);
      wins(K, n, 'f', 2.2, 8.6, 2, 30, 1.6, 2.2, { in: 12 });
      const ct = box(0, -86, 18, 12);
      mass(K, ct, 0, 14, MB);
      B.band(K, ct, 14, 0.5, M2, 0.3);
      B.face(K, ct, 'f', () => hole(K, 0, 1.3, 5, 8, 'pointed', 0.15, DK));
      rdrum(K, 0, -86, 14.5, 4.2, 1.5, 12, MB);
      rdome(K, 0, -86, 16, 4.2, 3.6, 12, MB, { m: 4 });
      for (const x of [-7, 7]) chhatri(K, x, -82, 14.5, 1.6, 1.6, MB, MB, 4);
      for (const x of [-78.5, 78.5]) {
        mass(K, box(x, -87, 9, 8), 0, 15, MB);
        chhatri(K, x, -87, 15, 3.2, 2.6, MB, MB, 8);
      }
      // the causeway, its lamps, the gate house at its head
      mass(K, [-70, -10, -3.2, 3.2], 0, 1.6, MB);
      for (let i = 0; i < 7; i++)
        for (const z of [-3, 3]) {
          const x = -64 + i * 8.4;
          gold().cyl([x, 1.6, z], [x, 3.9, z], 0.1, 0.1, 3, false);
          K.slab(x - 0.28, x + 0.28, 3.9, 4.6, z - 0.28, z + 0.28);
        }
      const dd = box(-76, 0, 10, 18);
      mass(K, dd, 0, 9.4, MB);
      B.band(K, dd, 9.4, 0.5, M2, 0.3);
      B.face(K, dd, 'r', () => hole(K, 0, 1.6, 3.4, 5.6, 'pointed', 0.15, DK));
      wins(K, dd, 'f', 2.5, 8.6, 2, 3, 1.2, 2, { arch: 'round' });
      gold();
      dome(K, -76, 0, 9.9, 3.2, 2.4, 10, null, { m: 3 });
      for (const z of [-7, 7]) chhatri(K, -72.6, z, 9.9, 1.3, 1.4, MB, GOLD, 4, { onion: true });
      // the temple
      mass(K, box(0, 0, 20, 20), 0, 1.6, MB);
      const s = box(0, 0, 12.4, 12.4);
      mass(K, s, 1.6, 7.6, MB);
      for (const f of 'flr')
        B.face(K, s, f, () => {
          hole(K, 0, 1.6, 2, 3.7, 'pointed', 0.15, DK);
          for (const x of [-3.9, 3.9]) B.win(K, x, 2.8, 1.2, 2.3, { arch: 'round', frame: M2, fw: 0.15, off: 0.15 });
        });
      gold().slab(-7, 7, 7.6, 7.9, -7, 7);
      K.slab(-6.2, 6.2, 7.9, 11.4, -6.2, 6.2);
      wins(K, s, 'flr', 8.7, 11, 1, 5, 0.9, 1.7, { arch: 'round', in: 0.6 });
      gold().slab(-7.1, 7.1, 11.4, 11.7, -7.1, 7.1);
      K.slab(-6.2, 6.2, 11.7, 12.5, -6.2, 6.2);
      // the window bay of the upper storey, the small domes along the parapet
      for (const ry of [0, Math.PI / 2, -Math.PI / 2])
        K.at([0, 0, 0, ry], () => {
          gold().slab(-1.7, 1.7, 8.2, 11.1, 6.2, 7.1);
          dome(K, 0, 6.3, 11.1, 1.7, 1, 8, null, { m: 2 });
          K.glass(GLASS.room, 8.8).rect(-1, 8.8, 1, 10.6, 7.25);
          gold();
          B.row(-4.6, 4.6, 7, x => dome(K, x, 5.75, 12.5, 0.42, 0.55, 6, null, { m: 2 }));
        });
      for (const x of [-5.5, 5.5])
        for (const z of [-5.5, 5.5]) chhatri(K, x, z, 12.5, 1.15, 1.25, GOLD, GOLD, 4, { onion: true, pr: 0.11 });
      gold().slab(-3.4, 3.4, 12.5, 14.4, -3.4, 3.4);
      K.slab(-3.9, 3.9, 14.4, 14.6, -3.9, 3.9);
      wins(K, box(0, 0, 6.8, 6.8), 'flr', 12.9, 14.2, 1, 3, 0.8, 1.1, { arch: 'round' });
      gold();
      B.turned(
        K,
        0,
        0,
        14.6,
        [
          [3.1, 0],
          [3.5, 0.5],
          [3.3, 1.3],
          [2.3, 2.1],
          [1, 2.6],
          [0.3, 2.7],
        ],
        12,
        null
      );
      K.cyl([0, 17.2, 0], [0, 18.6, 0], 0.3, 0.05, 6);
      LMK.ball(K, 0, 17.7, 0, 0.42, null, 6, 4);
    },
  });

  /* the Meenakshi Temple, Madurai: a walled rectangle of 254 m by 237 m with a gateway tower in the middle of each
     side — the south one the highest, 51.9 m, the others 49 m —, each a granite base and nine tiers crowded with
     painted figures, drawing in to a barrel roof with a row of gilded finials; smaller towers and two gilded
     shrines inside, over flat roofs */
  LMK.def('madurai', {
    city: 'Madurai|IN',
    title: 'the Meenakshi Temple',
    h: 51.9,
    w: 276,
    budget: 8000,
    build: K => {
      const GR = [0xa2988a, 1.2, RIB.y, 0.3],
        CR = 0xddd0ac,
        DK = 0x3a3028,
        TC = [0x8ea6b4, 0xc9987c, 0x9fb38e, 0xcbb47e, 0xb195ae];
      /* a gateway tower: its long side W toward +z, D deep, H to the finials, n tiers */
      const gop = (x, z, ry, W, D, H, n, sd, big) =>
        K.at([x, 0, z, ry], () => {
          const rr = (D / 2) * 0.38 + 0.6,
            kal = big ? 2 : 1.2,
            yt = H - rr * 1.5 - kal,
            hb = H * 0.2,
            ax = Math.abs(Math.sin(ry)) > 0.5 ? RIB.z : RIB.x,
            hx = u => (W / 2) * (1 - 0.58 * u ** 0.85),
            hz = u => (D / 2) * (1 - 0.62 * u ** 0.85);
          mass(K, box(0, 0, W, D), 0, hb, GR);
          for (const r of [0, Math.PI])
            K.at([0, 0, 0, r], () => hole(K, 0, 0, W * 0.13, hb * 0.72, null, D / 2 + 0.15, DK));
          for (let i = 0; i < n; i++) {
            const y0 = hb + ((yt - hb) * i) / n,
              y1 = hb + ((yt - hb) * (i + 1)) / n,
              a0 = hx(i / n),
              c0 = hz(i / n),
              a1 = hx((i + 1) / n) - 0.35,
              c1 = hz((i + 1) / n) - 0.35;
            K.ink(CR).slab(-a0 - 0.45, a0 + 0.45, y0, y0 + 0.5, -c0 - 0.45, c0 + 0.45);
            K.ribs(TC[(i + sd) % TC.length], 1.1, ax, 0.8).slab(-a0, a0, y0 + 0.5, y1, -c0, c0, {
              t: [a0 - a1, c0 - c1],
              skip: '-y',
            });
            if (big)
              for (const r of [0, Math.PI])
                K.at([0, 0, 0, r], () => {
                  K.ink(CR).slab(-a0 * 0.13, a0 * 0.13, y0 + 0.5, y1 - 0.3, 0, c0 - 0.1, { skip: '-y-z' });
                  K.ink(DK).rect(-a0 * 0.07, y0 + 0.9, a0 * 0.07, y1 - 0.8, c0 + 0.06);
                });
          }
          // the barrel roof, the great horseshoe at each of its ends, the finials
          const L = hx(1) + 0.45,
            yc = yt + rr * 0.35;
          K.ink(0xb98e6c).prism(
            Array.from({ length: 9 }, (_, k) => {
              const a = -0.35 + (k / 8) * (Math.PI + 0.7);
              return [yc + rr * 1.15 * Math.sin(a), rr * Math.cos(a)];
            }),
            -L,
            L
          );
          for (const s of [-1, 1])
            K.ink(CR).cyl([s * L, yc + rr * 0.1, 0], [s * (L + 0.5), yc + rr * 0.1, 0], rr * 1.22, rr * 1.22, 10, true);
          B.row(-L, L, Math.max(3, Math.round(L / 0.9)), xk =>
            ink(K, GOLD).cyl([xk, yc + rr * 1.1, 0], [xk, yc + rr * 1.15 + kal, 0], kal * 0.2, 0.06, 4, false)
          );
        });
      // the outer wall, the flat roofs of the halls inside
      mass(K, [-127, 127, 116.5, 118.5], 0, 6.5, [0xd8c4aa, 3, RIB.x, 0.9]);
      mass(K, [-127, 127, -118.5, -116.5], 0, 6.5, [0xd8c4aa, 3, RIB.x, 0.9]);
      mass(K, [-127, -125, -116.5, 116.5], 0, 6.5, [0xd8c4aa, 3, RIB.z, 0.9]);
      mass(K, [125, 127, -116.5, 116.5], 0, 6.5, [0xd8c4aa, 3, RIB.z, 0.9]);
      mass(K, [-112, 112, -104, 104], 0, 5.6, 0xb7ac98);
      gop(0, 117.5, 0, 33, 21, 51.9, 9, 0, true);
      gop(0, -117.5, Math.PI, 32, 20.5, 48.8, 9, 2, true);
      gop(127, 0, Math.PI / 2, 32, 20.5, 49, 9, 1, true);
      gop(-127, 0, -Math.PI / 2, 32, 20.5, 49.7, 9, 3, true);
      gop(-58, 46, 0, 17, 11, 30, 6, 2, false);
      gop(48, 34, Math.PI / 2, 18, 12, 33, 6, 4, false);
      gop(-8, -34, 0, 16, 10.5, 27, 5, 1, false);
      gop(74, -52, Math.PI / 2, 15, 10, 24, 5, 3, false);
      gop(-84, -44, -Math.PI / 2, 15, 10, 24, 5, 0, false);
      // the two gilded shrines
      for (const [x, z, k] of [
        [-40, -6, 1],
        [22, -44, 0.8],
      ]) {
        ink(K, GOLD).slab(x - 5 * k, x + 5 * k, 5.6, 5.6 + 5 * k, z - 5 * k, z + 5 * k, {
          t: [1.2 * k, 1.2 * k],
          skip: '-y',
        });
        dome(K, x, z, 5.6 + 5 * k, 3.6 * k, 4 * k, 8, null, { m: 3 });
        K.cyl([x, 5.6 + 8.8 * k, z], [x, 5.6 + 10.4 * k, z], 0.3, 0.05, 4, false);
      }
    },
  });

  /* Gwalior Fort: a table of sandstone about 100 m over the town (91 m here) and near 3 km long — some 600 m of it
     —, ramparts along its edge; in the middle the Man Mandir palace: a front of 91 m and 24 m high with six round
     towers under domed pavilions, banded with blue and yellow tiles; the Teli ka Mandir (24 m here) to the left */
  LMK.def('gwalior', {
    city: 'Gwalior|IN',
    title: 'Gwalior Fort',
    h: 123,
    w: 684,
    budget: 8000,
    build: K => {
      const SC = 0x7f7a56,
        CL = [0xb69c76, 7, RIB.y, 0.4],
        WL = [0xc2a57a, 1.5, RIB.y, 0.25],
        SS = 0xcbae80,
        S2 = 0xd9c198,
        BLUE = 0x2c7da0,
        YEL = 0xd8b23c,
        DK = 0x4a3a2a,
        ZF = 115;
      LMK.hill(
        K,
        0,
        0,
        330,
        168,
        [
          [1, 0],
          [0.93, 22],
          [0.88, 48],
          [0.86, 58],
        ],
        SC,
        { n: 22, rough: 0.07 }
      );
      LMK.hill(
        K,
        0,
        0,
        280,
        140,
        [
          [1, 48],
          [0.985, 72],
          [0.97, 91],
        ],
        CL,
        { n: 22, rough: 0.07, seed: 3.9, crease: 60 }
      );
      // the ramparts along the edge, a bastion at every turn; the palace stands between 102° and 78°
      const pt = d => [236 * Math.cos((d * Math.PI) / 180), 118 * Math.sin((d * Math.PI) / 180)];
      for (let d = 174; d > 12; d -= 12) {
        const a = pt(d),
          b = pt(d - 12),
          L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (d !== 90) rdrum(K, a[0], a[1], 84, 4.5, 18.5, 8, WL);
        if (d === 18) rdrum(K, b[0], b[1], 84, 4.5, 18.5, 8, WL);
        if (d === 102 || d === 90) continue;
        K.at([(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, Math.atan2(-(b[1] - a[1]), b[0] - a[0])], () => {
          ink(K, WL).slab(-L / 2, L / 2, 86, 100, -1.5, 1.5);
          B.merlons(K, [-L / 2, L / 2, -1.5, 1.5], 100, S2, { w: 2.4, h: 2 });
        });
      }
      // the Man Mandir
      const p = [-46, 46, ZF - 30, ZF];
      mass(K, p, 86, 113, SS);
      B.merlons(K, p, 113, S2, { w: 1.6, h: 1.5, point: true });
      K.ink(BLUE).slab(-46, 46, 107.6, 109.6, ZF, ZF + 0.25);
      K.ink(YEL).slab(-46, 46, 105, 106.3, ZF, ZF + 0.25);
      K.ink(S2).slab(-46, 46, 100.5, 101.3, ZF, ZF + 0.4);
      B.row(-46, 46, 10, x => hole(K, x, 94.5, 1.6, 3.4, 'pointed', ZF + 0.2, DK));
      for (let i = 0; i < 6; i++) {
        const x = -46 + 18.4 * i;
        rdrum(K, x, ZF, 86, 5, 28, 10, SS);
        rdrum(K, x, ZF, 107.6, 5.25, 2, 10, BLUE);
        rdrum(K, x, ZF, 105, 5.25, 1.3, 10, YEL);
        rdrum(K, x, ZF, 100.5, 5.4, 0.8, 10, S2);
        chhatri(K, x, ZF, 114, 4.2, 3, SS, S2, 8);
      }
      // the Teli ka Mandir: a tall shrine under a barrel roof
      mass(K, box(-150, 30, 16, 20), 88, 108, SS, { t: [1.5, 1.5] });
      K.at([-150, 108, 30], () =>
        K.ink(S2).prism(
          Array.from({ length: 7 }, (_, k) => [7 * Math.sin((k / 6) * Math.PI), 6.5 * Math.cos((k / 6) * Math.PI)]),
          -6,
          6
        )
      );
    },
  });

  /* Mehrangarh, Jodhpur: on a rock 122 m over the town; walls up to 36 m high rise from the cliff, with round
     bastions; the palaces stand on them at the south end, their fronts full of windows and window boxes; the blue
     houses of the old town at the rock's foot */
  LMK.def('jodhpur', {
    city: 'Jodhpur|IN',
    title: 'Mehrangarh Fort',
    h: 157,
    w: 620,
    budget: 8000,
    build: K => {
      const RK = [0x8f6548, 8, RIB.y, 0.3],
        WL = [0xb4875c, 1.6, RIB.y, 0.25],
        W2 = 0xc69a6c,
        PAL = 0xd3ae7e,
        DK = 0x4a3324;
      LMK.hill(
        K,
        0,
        0,
        300,
        150,
        [
          [1, 0],
          [0.88, 30],
          [0.76, 65],
          [0.7, 95],
          [0.66, 116],
          [0.64, 122],
        ],
        RK,
        { n: 20, rough: 0.06, seed: 3 }
      );
      mass(K, [-165, 165, -40, 46], 96, 128, WL, { t: [2.5, 2.5] });
      B.merlons(K, [-162.5, 5, -37.5, 43.5], 128, W2, { w: 2.2, h: 2.4 });
      for (const x of [-150, -98, -46]) {
        rdrum(K, x, 44, 92, 15, 39, 12, WL, { r1: 13.5 });
        rdrum(K, x, 44, 131, 14.2, 1.4, 12, W2);
      }
      rdrum(K, 156, 32, 92, 17, 46, 12, WL, { r1: 15.5 });
      rdrum(K, 156, 32, 138, 16.2, 1.4, 12, W2);
      // the palaces
      const p = [5, 152, -30, 47];
      mass(K, p, 128, 144, PAL);
      B.band(K, p, 143.2, 0.8, W2, 0.5);
      wins(K, p, 'f', 130, 143, 3, 26, 1.5, 2.6, { off: 0.3 });
      for (const x of [25, 53, 81, 109, 137]) {
        K.ink(W2).slab(x - 2.4, x + 2.4, 134.5, 140.5, 47, 48.6);
        rdome(K, x, 47.8, 140.5, 2.6, 1.8, 8, W2, { m: 2 });
        hole(K, x, 135.8, 2.4, 3.4, 'pointed', 48.9, DK);
      }
      const q = [35, 105, -20, 45];
      mass(K, q, 144, 149.5, PAL);
      wins(K, q, 'f', 145, 149, 1, 12, 1.6, 2.6, { arch: 'pointed', off: 0.3 });
      for (const x of [37.5, 102.5]) chhatri(K, x, 42.5, 149.5, 2.6, 2.3, PAL, W2, 6);
      chhatri(K, 70, 38, 149.5, 3.4, 2.8, PAL, W2, 8);
      // the blue town at the foot
      for (let i = 0; i < 44; i++) {
        const a = ((40 + 100 * rnd(i)) * Math.PI) / 180,
          f = 1.08 + 0.12 * rnd(i + 50),
          w = 6 + 5 * rnd(i + 100);
        mass(
          K,
          box(300 * f * Math.cos(a), 150 * f * Math.sin(a), w, w * 0.9),
          0,
          4 + 6 * rnd(i + 150),
          [0x6f9fd0, 0x86b2dc, 0x5f8cc6, 0xe4dfd2][i % 4]
        );
      }
    },
  });

  /* the Faisal Mosque, Islamabad: the hall a tent of eight white concrete faces on a square of about 66 m, 40 m
     high, its sides glazed triangles under the shell's edge; four pencil minarets of 90 m at its corners */
  LMK.def('islamabad', {
    city: 'Islamabad|PK',
    title: 'the Faisal Mosque',
    h: 92,
    w: 88,
    build: K => {
      const WH = 0xf1eee6,
        W2 = 0xd9d5ca,
        TINT = 0x24413f,
        Y0 = 2,
        A = [0, Y0 + 40, 0],
        HW = 33,
        YM = 25,
        ZW = 30;
      mass(K, box(0, 0, 88, 88), 0, Y0, W2);
      for (let k = 0; k < 4; k++)
        K.at([0, 0, 0, (k * Math.PI) / 2], () => {
          const M = [0, YM, HW];
          for (const s of [-1, 1]) {
            const C = [s * HW, Y0, HW];
            K.ink(WH).quadO(A, M, C, C, [s, 3, 2]);
            // the edge beam's underside, back to the glazed wall
            K.ink(W2).quadO(C, M, [0, YM, ZW], [s * HW, Y0, ZW], [-s * 2, -3, 0]);
          }
          K.ink(WH).poly(
            [
              [-HW, Y0],
              [HW, Y0],
              [0, YM],
            ],
            ZW
          );
          for (let r = 0; r < 5; r++) {
            const ya = Y0 + 1 + r * 4.4,
              yb = ya + 3.4,
              hw = (HW * (YM - yb)) / (YM - Y0) - 1,
              n = Math.floor((2 * hw) / 4.2);
            for (let i = 0; i < n; i++) {
              const x = (i - (n - 1) / 2) * 4.2;
              K.glass(GLASS.room, 0, TINT).rect(x - 1.7, ya, x + 1.7, yb, ZW + 0.25);
            }
          }
        });
      ink(K, GOLD).cyl([0, Y0 + 39.6, 0], [0, Y0 + 43, 0], 0.5, 0.08, 5);
      for (const x of [-37, 37])
        for (const z of [-37, 37]) {
          B.turned(
            K,
            x,
            z,
            Y0,
            [
              [4.6, 0],
              [3.5, 58],
              [4.2, 58.4],
              [4.2, 60.5],
              [3.1, 60.9],
              [2.7, 70],
              [0.3, 88],
            ],
            4,
            WH,
            { facet: true }
          );
          ink(K, GOLD).cyl([x, Y0 + 87.6, z], [x, Y0 + 90, z], 0.3, 0.05, 4);
        }
    },
  });

  /* the National Parliament House (Jatiya Sangsad Bhaban), Dhaka: eight blocks 33.5 m (110 ft) high round an
     octagon of 47 m (155 ft), of concrete banded with white marble every 1.5 m, their walls cut with great circles,
     triangles and tall slots; the prayer hall with four round towers in front; about 125 m across (a guess) on a
     plinth of red brick */
  LMK.def('dhaka', {
    city: 'Dhaka|BD',
    title: 'the National Parliament House',
    h: 47,
    w: 140,
    build: K => {
      const CON = [0xa19c91, 1.52, RIB.y, 0.2],
        C2 = 0x8f8a80,
        DK = 0x2a2826,
        IN = 0x6f6b63,
        BR = 0x9a5c47,
        H = 33.5;
      mass(K, [-70, 70, -73, 77], 0, 2.5, BR);
      rdrum(K, 0, 0, 0, 36, 44, 8, CON);
      rdrum(K, 0, 0, 44, 31, 3, 8, C2);
      // the office blocks on the diagonals: a great circle cut in each
      for (const [sx, sz] of [
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1],
      ])
        K.at([sx * 35, 0, sz * 35, Math.atan2(sx, sz)], () => {
          const b = box(0, 0, 34, 18);
          mass(K, b, 0, H, CON);
          if (sz > 0)
            B.face(K, b, 'f', () => {
              K.ink(DK).circ(0, 17.5, 10.5, 0.3, 20);
              K.ink(IN).rect(-6.4, 10, 6.4, 25, 0.5);
              for (const y of [11, 16, 21])
                for (const x of [-4.2, 0, 4.2]) K.glass(GLASS.room, y).rect(x - 1.5, y, x + 1.5, y + 3, 0.7);
              for (const x of [-14.5, 14.5]) K.ink(DK).rect(x - 0.9, 6, x + 0.9, 29, 0.3);
            });
        });
      // the blocks at the sides: a tall triangle cut in the end that looks this way
      for (const s of [-1, 1])
        K.at([s * 52, 0, 0, (s * Math.PI) / 2], () => {
          const b = box(0, 0, 28, 18);
          mass(K, b, 0, H, CON);
          B.face(K, b, s > 0 ? 'l' : 'r', () =>
            K.ink(DK).poly(
              [
                [-6, 5],
                [6, 5],
                [0, 29],
              ],
              0.3
            )
          );
          B.face(K, b, 'f', () => K.ink(DK).circ(0, 17.5, 9, 0.3, 16));
        });
      mass(K, box(0, -52, 26, 18), 0, H, CON);
      // the prayer hall: a cube between four round towers, a tall slot in each
      mass(K, box(0, 54, 22, 22), 0, H, CON);
      K.ink(DK).rect(-1.6, 6, 1.6, 30, 65.3);
      for (const x of [-11, 11])
        for (const z of [43, 65]) {
          rdrum(K, x, z, 0, 7.5, H, 14, CON);
          if (z > 60)
            K.at([x, 0, z + 7.5], () => {
              K.ink(DK).rect(-1.1, 6, 1.1, 27, 0.3);
              K.circ(0, 27, 2.1, 0.3, 10);
            });
        }
    },
  });

  /* the Lotus Tower, Colombo: 351.5 m; a podium of six floors as two inverted trapezoids about 70 m across, a green
     stem, the bud of seven floors — magenta petals — from about 215 m to 266 m, some 43 m across (the heights of
     its parts are read off pictures), and the lattice mast */
  LMK.def('colombo', {
    city: 'Colombo|LK',
    title: 'the Lotus Tower',
    h: 351.5,
    w: 72,
    build: K => {
      const GRN = 0x5e9c7c,
        PK1 = 0xb83c86,
        PK2 = 0x9a2f74,
        POD = 0xcdb3c6,
        WHT = 0xe6e4de,
        TINT = 0x27323e,
        N = 24;
      LMK.turned(
        K,
        0,
        0,
        0,
        [
          [29, 0],
          [35.5, 12],
          [31, 12.6],
          [36, 25],
          [22, 27.5],
          [8.5, 33],
        ],
        N,
        POD,
        { caps: 'none' }
      );
      LMK.glazed(K, 0, 0, 2, 11, 30.1, 35, N, 4.5, { off: 0.4, tint: TINT, pw: 0.7 });
      LMK.glazed(K, 0, 0, 14, 24, 31.5, 35.6, N, 5, { off: 0.4, tint: TINT, pw: 0.7 });
      LMK.turned(
        K,
        0,
        0,
        33,
        [
          [8.5, 0],
          [7.6, 182],
        ],
        16,
        GRN,
        { caps: 'none' }
      );
      LMK.glazed(K, 0, 0, 43, 208, 8.45, 7.63, 3, 16.5, {
        a0: Math.PI / 2 - 1.2,
        a1: Math.PI / 2 + 1.2,
        pw: 0.12,
        gap: 0.1,
        off: 0.5,
        tint: TINT,
      });
      // the bud: sepals, then petals of two shades; two floors of windows round its widest
      const prof = [
        [7.6, 215],
        [11, 220],
        [16.5, 227],
        [20.5, 235],
        [21.6, 243],
        [20, 251],
        [16, 258],
        [10.5, 263],
        [6, 266],
      ];
      K.loft(
        prof.map(([r, y]) => ({
          pts: Array.from({ length: N }, (_, j) => [r * Math.cos((j / N) * TAU), y, r * Math.sin((j / N) * TAU)]),
        })),
        { crease: 40, cell: (i, j) => void K.ink(i < 2 ? GRN : (j + (i > 4 ? 1 : 0)) % 4 < 2 ? PK1 : PK2) }
      );
      LMK.glazed(K, 0, 0, 236.5, 242, 20.7, 21.46, N, 6, { off: 0.5, tint: TINT, pw: 0.7, gap: 0 });
      LMK.glazed(K, 0, 0, 244, 250, 21.4, 20.2, N, 6, { off: 0.5, tint: TINT, pw: 0.7, gap: 0 });
      rdrum(K, 0, 0, 266, 6, 5, 12, WHT);
      // the mast: open steelwork, then a needle
      LMK.frame(
        K,
        [
          [271, 3],
          [300, 2.1],
          [322, 1.3],
        ].map(([y, r]) => [
          [-r, y, -r],
          [r, y, -r],
          [r, y, r],
          [-r, y, r],
        ]),
        WHT,
        { pitch: 3, bar: 0.16, chord: 0.3 }
      );
      K.ink(0xc8493a).cyl([0, 322, 0], [0, 351.5, 0], 1, 0.25, 6);
    },
  });

  /* the Boudhanath Stupa, Kathmandu: 36 m high; three terraces in the plan of a mandala about 84 m across, a white
     dome some 37 m across (the plan's sizes are a guess), the gilded cube with the eyes on each side, a spire of
     thirteen steps, the parasol; lines of prayer flags from the spire down to the ground all round */
  LMK.def('kathmandu', {
    city: 'Kathmandu|NP',
    title: 'the Boudhanath Stupa',
    h: 36,
    w: 84,
    budget: 5000,
    build: K => {
      const WH = 0xf0ede4,
        W2 = [0xdcd8cc, 1.6, RIB.x, 0.8],
        RD = 0x8c3a2c,
        SAF = 0xe3c476,
        GP = 0xd9a93a;
      /* a terrace: a square S with a porch of two steps in the middle of each side */
      const terr = (S, a1, p1, a2, p2, y0, y1) => {
        mass(K, box(0, 0, S, S), y0, y1, WH);
        for (let k = 0; k < 4; k++)
          K.at([0, 0, 0, (k * Math.PI) / 2], () => {
            K.ink(WH).slab(-a1 / 2, a1 / 2, y0, y1, S / 2, S / 2 + p1, { skip: '-y-z' });
            K.slab(-a2 / 2, a2 / 2, y0, y1, S / 2 + p1, S / 2 + p1 + p2, { skip: '-y-z' });
            K.ink(RD);
            for (const [w, z] of [
              [S, S / 2],
              [a1, S / 2 + p1],
              [a2, S / 2 + p1 + p2],
            ])
              K.rect(-w / 2, y0, w / 2, y0 + 0.55, z + 0.15);
          });
      };
      terr(60, 44, 6, 28, 6, 0, 2.6);
      terr(50, 36, 5, 22, 5, 2.6, 5.4);
      terr(40, 28, 4, 16, 4, 5.4, 8);
      rdrum(K, 0, 0, 8, 20.5, 1.6, 24, W2);
      // the dome, the saffron washed over it in arcs
      const N = 24;
      K.loft(
        P.dome(18.5, 11.5, 6).map(([r, dy]) => ({
          pts: Array.from({ length: N }, (_, j) => [
            Math.max(r, 0.02) * Math.cos((j / N) * TAU),
            9.6 + dy,
            Math.max(r, 0.02) * Math.sin((j / N) * TAU),
          ]),
        })),
        { crease: 40, cell: (i, j) => void K.ink(i === 3 || (i === 2 && j % 2) ? SAF : WH) }
      );
      // the cube and the eyes
      K.ink(GP).slab(-2.6, 2.6, 20.5, 25, -2.6, 2.6);
      for (let k = 0; k < 4; k++)
        K.at([0, 0, 0, (k * Math.PI) / 2], () => {
          for (const s of [-1, 1]) {
            const cx = s * 1.2;
            K.ink(0xf6f4ec).poly(
              [
                [cx - 0.85, 23.2],
                [cx, 22.92],
                [cx + 0.85, 23.2],
                [cx, 23.5],
              ],
              2.75
            );
            K.ink(0x1f2f52).circ(cx, 23.22, 0.25, 2.9, 8);
            K.rect(cx - 0.9, 23.72, cx + 0.9, 23.9, 2.75);
          }
          K.ink(0xb23a2c).rect(-0.14, 22.1, 0.14, 22.95, 2.75);
          K.circ(0, 24.3, 0.2, 2.75, 6);
        });
      // thirteen steps, the parasol, the pinnacle
      for (let i = 0; i < 13; i++) {
        const hw = 2.3 - (1.6 * i) / 12;
        K.ink(GP, KIND.metal).slab(-hw, hw, 25 + i * 0.63, 25.63 + i * 0.63, -hw, hw, { skip: '-y' });
      }
      rdrum(K, 0, 0, 33.2, 1.6, 0.5, 10, GOLD);
      K.cyl([0, 33.7, 0], [0, 36, 0], 0.45, 0.05, 6);
      // the prayer flags: eight lines from under the parasol to poles on the ground
      const FL = [0x2f5fb0, 0xf0f0ea, 0xc23a30, 0x2f8f4a, 0xe6c22e];
      for (let k = 0; k < 8; k++) {
        const a = Math.PI / 8 + (k * Math.PI) / 4,
          T = [0, 33.2, 0],
          E = [41 * Math.cos(a), 4.2, 41 * Math.sin(a)],
          nrm = [-Math.sin(a), 0, Math.cos(a)],
          at = u => [E[0] * u, T[1] + (E[1] - T[1]) * u - 12 * u * (1 - u), E[2] * u];
        K.ink(0x6a5a48).cyl([E[0], 0, E[2]], [E[0], 4.4, E[2]], 0.12, 0.08, 4, false);
        LMK.cable(K, T, E, 3, 0x8a8478, { n: 6, r: 0.05, sides: 3 });
        for (let i = 0; i < 20; i++) {
          const p = at((i + 1.2) / 21.5),
            q = at((i + 1.75) / 21.5),
            d = 0.03;
          K.ink(FL[(i + k) % 5]);
          for (const s of [-1, 1]) {
            const o = [nrm[0] * d * s, 0, nrm[2] * d * s];
            K.quadO(
              [p[0] + o[0], p[1], p[2] + o[2]],
              [q[0] + o[0], q[1], q[2] + o[2]],
              [q[0] + o[0], q[1] - 0.8, q[2] + o[2]],
              [p[0] + o[0], p[1] - 0.8, p[2] + o[2]],
              [nrm[0] * s, 0, nrm[2] * s]
            );
          }
        }
      }
    },
  });
})();
