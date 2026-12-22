'use strict';
/* Landmarks: Australia, New Zealand and North Africa. */
(() => {
  const B = BUILD,
    P = BUILD.P,
    TAU = Math.PI * 2,
    { wins, box, ring } = LMK;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len = a => Math.hypot(a[0], a[1], a[2]),
    unit = a => mul(a, 1 / (len(a) || 1)),
    mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  /* a flat triangle that faces `out` */
  const tri = (K, a, b, c, out) => K.quadO(a, b, c, c, out);

  /* a lozenge net (sebka) on a wall that faces +z of the frame: a panel of the net's colour between x0 and x1, y0
     and y1, nx × ny lozenges of shade in it */
  const sebka = (K, x0, x1, y0, y1, nx, ny, net, shade, off = 0.15) => {
    const w = (x1 - x0) / nx,
      h = (y1 - y0) / ny;
    K.ink(net).rect(x0, y0, x1, y1, off);
    K.ink(shade);
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        const x = x0 + w * (i + 0.5),
          y = y0 + h * (j + 0.5);
        K.poly(
          [
            [x - w * 0.4, y],
            [x, y - h * 0.44],
            [x + w * 0.4, y],
            [x, y + h * 0.44],
          ],
          off * 2
        );
      }
  };
  /* merlons round all four sides of a square tower of side w about (x, z), from y */
  const crown = (K, x, z, w, y, col, o) => {
    for (let q = 0; q < 4; q++) K.at([x, 0, z, (q * Math.PI) / 2], () => B.merlons(K, box(0, 0, w, w), y, col, o));
  };
  /* the finial of a Maghrebi minaret: gilded balls on a spike, from y to y1 */
  const jamour = (K, x, z, y, y1, r) => {
    const GOLD = 0xd2a63c,
      h = y1 - y;
    K.ink(GOLD, KIND.metal).cyl([x, y, z], [x, y1, z], r * 0.16, r * 0.05, 5);
    LMK.ball(K, x, y + h * 0.2, z, r, null, 8, 5);
    LMK.ball(K, x, y + h * 0.47, z, r * 0.72, null, 8, 5);
    LMK.ball(K, x, y + h * 0.68, z, r * 0.5, null, 6, 4);
  };

  /* the Sydney Opera House: 183 m long, 120 m wide, its podium 12 m, the highest shell 67 m over the water; every
     shell a piece of one sphere of radius 75.2 m. Seen from the east: the opera theatre's shells before the taller
     concert hall's, the restaurant's at the southern end. Behind it the Harbour Bridge: an arch of 503 m, its top
     134 m up, the deck 55 m, four granite pylons of 89 m */
  LMK.def('sydney', {
    city: 'Sydney|AU',
    title: 'the Sydney Opera House and the Harbour Bridge',
    h: 134,
    w: 560,
    budget: 6000,
    build: K => {
      const TILE = 0xf0eadb,
        TILE2 = 0xcfc8b6,
        POD = 0xb49c88,
        GL = 0x3a2a20,
        Y0 = 12,
        NI = 5,
        NJ = 5;
      /* a shell: two halves that meet in a ridge over the hall's axis z = zc, each the skin of a sphere between its
         foot (at xf, hw from the axis), the peak T and the tail Bk of the ridge ([x, y]); glass under its mouth */
      const shell = (zc, hw, xf, T, Bk, R = 75.2) => {
        const M = [xf, Y0, zc],
          fwd = Math.sign(T[0] - xf);
        for (const s of [1, -1]) {
          const F = [xf, Y0, zc + s * hw],
            t = [T[0], T[1], zc],
            b = [Bk[0], Bk[1], zc],
            u = sub(t, F),
            v = sub(b, F),
            w = cross(u, v),
            O = add(F, mul(add(mul(cross(w, u), dot(v, v)), mul(cross(v, w), dot(u, u))), 1 / (2 * dot(w, w)))),
            n = mul(unit(w), dot(w, [0, 0.4, s]) < 0 ? -1 : 1),
            rc = len(sub(O, F)),
            Rs = Math.max(R, rc * 1.04),
            C = sub(O, mul(n, Math.sqrt(Rs * Rs - rc * rc))),
            on = p => add(C, mul(unit(sub(p, C)), Rs)),
            c2 = [C[0], C[1], zc],
            rho = len(sub(t, c2)),
            g = [];
          for (let i = 0; i <= NI; i++) {
            const rp = add(c2, mul(unit(sub(mix(t, b, i / NI), c2)), rho));
            g.push(Array.from({ length: NJ + 1 }, (_, j) => (j === 0 ? F : j === NJ ? rp : on(mix(F, rp, j / NJ)))));
          }
          K.ink(TILE).surf(g, { out: [0, 0.5, s], crease: 50 });
          for (let j = 0; j < NJ; j++) {
            tri(K.glass(GLASS.room, Y0, GL), M, g[0][j], g[0][j + 1], [fwd, 0, 0]);
            tri(K.ink(TILE2), M, g[NI][j], g[NI][j + 1], [-fwd, -0.5, 0]);
          }
        }
      };
      /* a hall's four shells: one looks south, three north, each smaller than the last; k its size, dx its place */
      const hall = (zc, k, dx) => {
        const q = (x, y) => [dx + k * x, Y0 + k * (y - Y0)];
        shell(zc, 15 * k, dx - 30 * k, q(-56, 45), q(-22, 33));
        shell(zc, 19 * k, dx + 2 * k, q(22, 67), q(-24, 35));
        shell(zc, 16 * k, dx + 36 * k, q(52, 52), q(14, 38));
        shell(zc, 12 * k, dx + 63 * k, q(78, 38), q(48, 28));
      };
      K.at([-100, 0, 0], () => {
        // the podium, its broad stair at the southern end, the windows of its eastern side
        const pod = box(-2, 0, 188, 110);
        LMK.mass(K, pod, 0, Y0, POD);
        K.ink(0xc4ad98).plate(
          [
            [-108, 0],
            [-96, 0],
            [-96, Y0 - 0.2],
          ],
          -46,
          46
        );
        wins(K, pod, 'f', 4.5, 9.5, 1, 26, 5, 2.6, { tint: GL });
        hall(-25, 1, -6);
        hall(24, 0.85, -8);
        shell(-34, 9, -80, [-90, 31], [-72, 23], 34);
        shell(-34, 8, -68, [-60, 27], [-74, 22], 34);
      });
      // the bridge behind: two trussed arches, the deck hung from them, a pair of pylons at each end
      K.at([0, 0, -330], () => {
        const ST = 0x6d7376,
          GR = [0xb9ad9a, 3, RIB.y, 0.35],
          S = 251.5,
          N = 28,
          DK = 55,
          yb = x => 8 + 110 * (1 - (x / S) ** 2),
          yt = x => 134 - 67 * (x / S) ** 2,
          X = i => -S + (2 * S * i) / N;
        // (the arches' webs are open ironwork; the chords, the posts and the hangers solid)
        for (const z of [-15, 15])
          for (let i = 0; i < N; i++) {
            const x0 = X(i),
              x1 = X(i + 1);
            LMK.web(K, [x0, yb(x0), z], [x1, yb(x1), z], [x1, yt(x1), z], [x0, yt(x0), z], [0, 0, 1], ST, {
              pitch: (2 * S) / N,
              bar: 0.075,
            });
            K.ink(ST).cyl([x0, yb(x0), z], [x1, yb(x1), z], 1.7, 1.7, 4, false);
            K.cyl([x0, yt(x0) - 1.5, z], [x1, yt(x1) - 1.5, z], 1.5, 1.5, 4, false);
            if (i) K.rect(x0 - 0.7, yb(x0), x0 + 0.7, yt(x0) - 1.5, z + 0.3);
            if (i && yb(x0) > DK + 4) K.rect(x0 - 0.4, DK, x0 + 0.4, yb(x0), z + 0.3);
          }
        K.ink(0x5c6165).slab(-S - 26, S + 26, DK - 4, DK, -24.5, 24.5);
        for (const s of [-1, 1]) {
          const x = s * (S + 14);
          K.ribs(...GR).slab(x - 14, x + 14, 0, DK - 4, -29, 29, { skip: '-y' });
          for (const z of [-21, 21]) {
            K.ribs(...GR).slab(x - 9, x + 9, DK - 4, 83, z - 7.5, z + 7.5, { t: [1.2, 1], skip: '-y' });
            K.ribs(...GR).slab(x - 7, x + 7, 83, 89, z - 5.6, z + 5.6, { t: [1.6, 1.3], skip: '-y' });
          }
        }
      });
    },
  });

  /* Flinders Street Station, Melbourne: the building along Flinders Street, some 250 m of it, of three and four
     storeys (about 21 m); the copper dome over the entrance at the Swanston Street corner (taken as 44 m with its
     finial), the clock tower at the Elizabeth Street end (42 m); yellow walls banded in red */
  LMK.def('melbourne', {
    city: 'Melbourne|AU',
    title: 'Flinders Street Station',
    h: 44,
    w: 250,
    build: K => {
      const Y = 0xd9a84c,
        RD = 0x8e4332,
        BS = 0x77726c,
        CU = 0x5f9c86,
        RF = 0x5e6866,
        CR = 0xe8dcb8,
        GOLD = 0xc8a040;
      /* a block of the building: a stone ground floor, yellow walls banded in red up to y1, a cornice */
      const blk = (b, y1) => {
        B.walls(K, b, 0, 5, BS);
        B.walls(K, b, 5, y1, Y);
        for (let y = 5; y < y1 - 3; y += 5.2) B.band(K, b, y, 0.6, RD, 0.25);
        B.band(K, b, y1 - 0.6, 1.2, CR, 0.5);
      };
      // the long wing along the street
      const wing = box(-3, 0, 190, 16);
      blk(wing, 21);
      wins(K, wing, 'f', 6.4, 20.4, 3, 36, 2.3, 3.1, { frame: RD, fw: 0.4 });
      wins(K, wing, 'f', 0.7, 5, 1, 24, 5, 3.4, {});
      B.roof(K, wing, 21.6, P.gable(4.6), RF, { ov: 0.3 });
      // its middle: an arch under a mansard
      const mid = box(0, 1.5, 24, 19);
      blk(mid, 25);
      B.face(K, mid, 'f', () => {
        B.win(K, 0, 6.5, 9, 13, { arch: 'round', frame: RD, fw: 0.8, off: 0.2 });
        LMK.hole(K, 0, 0, 9, 5, null, 0.2, 0x2e2a26);
        for (const x of [-8.6, 8.6])
          for (const y of [7, 12.2, 17.4]) B.win(K, x, y, 2.3, 3.1, { frame: RD, fw: 0.4, off: 0.15 });
      });
      B.roof(K, mid, 25.6, P.mansard(6.5, 1.5), RF, { ov: -0.5 });
      // the clock tower at the western end, and the building beyond it
      const base = box(100, 1.5, 17, 19),
        tw = box(100, 1.5, 9.6, 9.6),
        bel = box(100, 1.5, 7.2, 7.2);
      blk(base, 22);
      wins(K, base, 'f', 6.4, 20.4, 3, 3, 2.3, 3.1, { frame: RD, fw: 0.4 });
      B.face(K, base, 'f', () => LMK.hole(K, 0, 0, 6, 5, 'round', 0.2, 0x2e2a26));
      B.walls(K, tw, 22.6, 33, Y);
      B.band(K, tw, 24.5, 0.6, RD, 0.25);
      B.band(K, tw, 33, 1, CR, 0.6);
      for (const s of 'flr') B.face(K, tw, s, () => B.clock(K, 0, 29, 2.5, 0.2));
      B.walls(K, bel, 34, 37.4, Y);
      wins(K, bel, 'flr', 34.4, 37, 1, 1, 2.6, 2.4, { arch: 'round', mode: GLASS.dark });
      B.band(K, bel, 37.4, 0.6, CR, 0.4);
      LMK.dome(K, 100, 1.5, 38, 3.9, 3, 10, CU);
      K.ink(GOLD, KIND.metal).cyl([100, 40.8, 1.5], [100, 42, 1.5], 0.25, 0.06, 5);
      const west = box(116.5, 0, 16, 16);
      blk(west, 17);
      wins(K, west, 'fr', 6.4, 16.4, 2, 3, 2.3, 3.1, { frame: RD, fw: 0.4 });
      B.roof(K, west, 17.6, P.gable(3.6), RF, { ov: 0.3 });
      // the wing down Swanston Street
      const sw = box(-116, -36, 16, 56);
      blk(sw, 18);
      wins(K, sw, 'l', 6.4, 17.4, 2, 12, 2.3, 3.1, { frame: RD, fw: 0.4 });
      B.roof(K, sw, 18.6, P.gable(3.6), RF, { ov: 0.3 });
      // the entrance across the corner: the great arch between two turrets, the dome over it
      K.at([-105, 0, 3, -Math.PI / 4], () => {
        const b = box(0, 0, 27, 26);
        blk(b, 24);
        B.face(K, b, 'f', () => {
          B.win(K, 0, 6.5, 13, 13.5, { arch: 'round', frame: RD, fw: 1, off: 0.2 });
          LMK.hole(K, 0, 0, 13, 5.4, null, 0.2, 0x2e2a26);
          K.ink(CR).rect(-6.5, 5.5, 6.5, 6.9, 0.3);
        });
        wins(K, b, 'lr', 6.4, 22, 3, 4, 2.3, 3.1, { frame: RD, fw: 0.4 });
        K.ink(Y).slab(-8.5, 8.5, 24.6, 27.6, 9, 13, { t: [2.5, 0] });
        for (const x of [-11, 11]) {
          const t = box(x, 11, 5.4, 5.4);
          B.walls(K, t, 0, 29, Y);
          for (const y of [10.2, 15.4, 20.6, 25.8]) B.band(K, t, y, 0.6, RD, 0.25);
          B.band(K, t, 29, 0.7, CR, 0.4);
          wins(K, t, 'f', 26.4, 28.8, 1, 1, 1.8, 2.2, { arch: 'round', mode: GLASS.dark });
          LMK.dome(K, x, 11, 29.7, 2.9, 2.8, 8, CU);
          K.ink(GOLD, KIND.metal).cyl([x, 32.3, 11], [x, 33.8, 11], 0.2, 0.05, 4, false);
        }
        LMK.drum(K, 0, 0, 24.6, 10, 5.6, 8, Y);
        ring(
          8,
          9.3,
          (x, z, a) =>
            K.at([x, 25.4, z, -a + Math.PI / 2], () =>
              B.win(K, 0, 0, 2.4, 3.6, { arch: 'round', frame: RD, fw: 0.35, off: 0.15 })
            ),
          Math.PI / 8
        );
        LMK.drum(K, 0, 0, 30.2, 10.5, 0.8, 16, CR);
        LMK.dome(K, 0, 0, 31, 9.6, 8.4, 16, CU);
        LMK.drum(K, 0, 0, 39.2, 2, 1.8, 8, CU);
        LMK.dome(K, 0, 0, 41, 2.1, 1.6, 8, CU);
        K.ink(GOLD, KIND.metal).cyl([0, 42.4, 0], [0, 44, 0], 0.25, 0.06, 5);
      });
    },
  });

  /* the Story Bridge, Brisbane: a steel cantilever bridge, the main span 282 m, its towers 74 m, the deck 30.4 m
     over the river and 24 m wide; the anchor arms taken as 115 m */
  LMK.def('brisbane', {
    city: 'Brisbane|AU',
    title: 'the Story Bridge',
    h: 74,
    w: 600,
    build: K => {
      const ST = 0x8b8d86,
        CON = 0xaaa598,
        DK = 30.4,
        T = 141,
        A = 256,
        SP = 47,
        Z = 12.4,
        top = x => {
          const a = Math.abs(x);
          return a <= SP
            ? 46 - 2.5 * (a / SP) ** 2
            : a <= T
              ? 43.5 + 30.5 * ((a - SP) / (T - SP)) ** 1.3
              : 74 - 31 * ((a - T) / (A - T)) ** 0.85;
        },
        bot = x => {
          const d = Math.abs(Math.abs(x) - T);
          return d < SP ? DK - 16 * (1 - d / SP) : DK;
        },
        xs = [];
      for (let i = 0; i < 7; i++) xs.push(-A + ((A - T) * i) / 7);
      for (let i = 0; i < 18; i++) xs.push(-T + (2 * T * i) / 18);
      for (let i = 0; i <= 7; i++) xs.push(T + ((A - T) * i) / 7);
      // (the trusses' webs are open ironwork; the chords and the posts solid)
      for (const z of [-Z, Z])
        for (let i = 0; i < xs.length; i++) {
          const x0 = xs[i],
            tower = Math.abs(Math.abs(x0) - T) < 1;
          if (tower) K.ink(ST).cyl([x0, bot(x0), z], [x0, top(x0), z], 1.5, 1.1, 4, false);
          else K.ink(ST).rect(x0 - 0.5, bot(x0), x0 + 0.5, top(x0), z + 0.3);
          if (i === xs.length - 1) break;
          const x1 = xs[i + 1];
          LMK.web(K, [x0, bot(x0), z], [x1, bot(x1), z], [x1, top(x1), z], [x0, top(x0), z], [0, 0, 1], ST, {
            pitch: (2 * T) / 18,
            bar: 0.07,
          });
          K.ink(ST).cyl([x0, bot(x0), z], [x1, bot(x1), z], 0.9, 0.9, 4, false);
          K.cyl([x0, top(x0) - 0.9, z], [x1, top(x1) - 0.9, z], 0.9, 0.9, 4, false);
        }
      for (const s of [-1, 1])
        for (const y of [52, 73]) K.ink(ST).cyl([s * T, y, -Z], [s * T, y, Z], 0.7, 0.7, 4, false);
      K.ink(0x6c6e70).slab(-300, 300, DK, DK + 2.6, -11.6, 11.6);
      for (const s of [-1, 1]) {
        K.ink(CON).slab(s * T - 5, s * T + 5, 0, DK - 16, -16, 16, { skip: '-y', t: [1, 2.5] });
        K.slab(s * A - 3, s * A + 3, 0, DK, -14, 14, { skip: '-y', t: [0.6, 2] });
        K.slab(s * 288 - 2, s * 288 + 2, 0, DK, -11, 11, { skip: '-y', t: [0.4, 2] });
      }
    },
  });

  /* Parliament House, Canberra, in Capital Hill: the flag mast of stainless steel on four legs, 81 m over the roof,
     its top 107 m over the forecourt; the forecourt taken as 16 m over the foot of the hill, the grassed roof 42 m.
     The white Great Verandah between two curved walls of granite 460 m long, the two chambers either side */
  LMK.def('canberra', {
    city: 'Canberra|AU',
    title: 'Parliament House on Capital Hill',
    h: 123,
    w: 480,
    build: K => {
      const GRASS = 0x6f9a52,
        PAVE = 0xc7a487,
        GRAN = 0xd6cab6,
        WH = 0xeeeae0,
        FY = 16,
        TOP = 42,
        n = 40,
        RS = [
          [240, 0],
          [212, 5],
          [180, 11],
          [148, 19],
          [118, 27],
          [90, 35],
          [58, 40],
          [38, TOP],
        ];
      // the hill; the forecourt is cut into it toward the camera (sectors 6 to 13 of the forty)
      K.ink(GRASS).loft(
        RS.map(([r, H]) => ({
          pts: Array.from({ length: n }, (_, j) => {
            const a = (j / n) * TAU;
            return [r * Math.cos(a), r >= 118 && j >= 6 && j <= 14 ? Math.min(H, FY) : H, r * Math.sin(a)];
          }),
        })),
        {
          caps: 'front',
          crease: 40,
          cell: (i, j) => void K.ink(j >= 6 && j < 14 && i < 5 ? (i < 4 ? PAVE : GRAN) : GRASS),
        }
      );
      // the two curved walls: nearest each other under the mast, apart at the front and the back
      const xw = z => 40 + 110 * (z / 230) ** 2,
        yw = z => TOP + 6 - Math.max(0, Math.abs(z) - 100) * 0.36;
      for (const s of [-1, 1])
        K.ink(GRAN).loft(
          LMK.path(16, u => -170 + 375 * u).map(z => {
            const x = s * xw(z),
              t = yw(z),
              b = Math.max(0.2, Math.min(FY - 4, t - 8) - (z > 150 ? 8 : 0));
            return {
              pts: [
                [x - 2, b, z],
                [x + 2, b, z],
                [x + 2, t, z],
                [x - 2, t, z],
              ],
            };
          }),
          { caps: 'both', crease: 1 }
        );
      // the Great Verandah
      const v = box(0, 103, 92, 18);
      B.walls(K, v, FY - 3, FY + 19, WH);
      K.ink(WH).slab(-46, 46, FY + 19, FY + 20, 94, 112);
      B.face(K, v, 'f', () => {
        B.row(-43, 43, 12, (x, i) => LMK.hole(K, x, FY + 1, i === 5 || i === 6 ? 5.4 : 4.4, 14.5, null, 0.2, 0x3d4348));
      });
      // the chambers either side, their roofs tiled; the glass over the middle
      for (const s of [-1, 1]) {
        const c = box(s * 120, 10, 76, 96);
        B.walls(K, c, 8, 32, 0xe4ded0);
        B.band(K, c, 32, 1, WH, 0.6);
        wins(K, c, s < 0 ? 'fl' : 'fr', 25.5, 31.5, 1, 12, 3.4, 4.2, { side: 14 });
        B.roof(K, box(s * 120, 10, 52, 66), 33, P.gable(7), s < 0 ? 0xa9573c : 0x7d8f7a, { ov: 0.5 });
      }
      LMK.pyramid(K, 0, 0, TOP, 26, 7, 0x9fb6c2);
      // the mast: four legs from the walls, the flag
      K.ink(0xc6cbd0, KIND.metal);
      for (const sx of [-1, 1])
        for (const sz of [-1, 1])
          LMK.sweep(
            K,
            LMK.path(8, u => [sx * (xw(50) - (xw(50) - 1.2) * u), TOP + 6.4 + 45.6 * u ** 1.5, sz * (50 - 48.8 * u)]),
            u => 2.4 - 1.2 * u,
            null,
            3,
            { facet: true }
          );
      K.cyl([0, 92, 0], [0, 123, 0], 1.3, 0.4, 6);
      K.ink(0x1f2f7c).slab(0.7, 13.5, 109, 115.4, -0.12, 0.12);
    },
  });

  /* the Sky Tower, Auckland: 328 m; a concrete shaft 12 m across on eight legs, the pod at 182–198 m, the sky deck
     at 220 m, the mast from 248 m */
  LMK.def('auckland', {
    city: 'Auckland|NZ',
    title: 'the Sky Tower',
    h: 328,
    w: 80,
    build: K => {
      const CON = 0xcfcdc6,
        AL = 0xb4bcc2,
        TINT = 0x1e4350,
        MST = 0xd4d6d6;
      // the casino and hotel at its foot
      const pod = box(0, -6, 79, 46),
        hot = box(-22, -12, 30, 26);
      LMK.mass(K, pod, 0, 16, 0xb9b3a8);
      LMK.curtain(K, pod, 'flr', 2, 15, 16, 4.3, { tint: TINT, off: 0.3, side: 9 });
      LMK.mass(K, hot, 16, 58, 0xc3beb4);
      LMK.curtain(K, hot, 'flr', 17, 57, 8, 3.4, { tint: TINT, off: 0.3, side: 6 });
      // the legs and the shaft
      ring(
        8,
        1,
        (x, z) => K.ink(CON).cyl([x * 13.5, 0.4, z * 13.5], [x * 6.6, 46, z * 6.6], 1.6, 1.3, 6, false),
        Math.PI / 8
      );
      LMK.drum(K, 0, 0, 0, 6, 176, 16, CON);
      LMK.drum(K, 0, 0, 44, 8.6, 3, 16, CON);
      // the pod: its cone, three glazed floors, the hood over them
      LMK.turned(
        K,
        0,
        0,
        171,
        [
          [6, 0],
          [9, 5],
          [14.6, 10],
        ],
        24,
        AL
      );
      LMK.drum(K, 0, 0, 181, 15, 16.5, 24, AL);
      LMK.glazed(K, 0, 0, 181.8, 197, 15, 15, 24, 5, { tint: TINT, off: 0.3, pw: 0.84, gap: 0.3 });
      LMK.turned(
        K,
        0,
        0,
        197.5,
        [
          [15.6, 0],
          [15.6, 1.4],
          [10, 8],
          [5.4, 14],
        ],
        24,
        AL
      );
      LMK.drum(K, 0, 0, 211, 5, 26, 12, CON);
      LMK.drum(K, 0, 0, 216.5, 8.2, 5.5, 16, AL);
      LMK.glazed(K, 0, 0, 217.3, 221.4, 8.2, 8.2, 16, 4.2, { tint: TINT, off: 0.3, pw: 0.84, gap: 0.2 });
      LMK.turned(
        K,
        0,
        0,
        222,
        [
          [8.6, 0],
          [8.6, 0.8],
          [4.6, 5],
        ],
        16,
        AL
      );
      // the crown of aerials and the mast
      for (const y of [237, 245]) LMK.drum(K, 0, 0, y, 6.2, 1.6, 12, MST);
      ring(6, 5.6, (x, z) => K.ink(MST).cyl([x, 237, z], [x, 246, z], 0.35, 0.35, 4, false));
      K.ink(MST, KIND.metal).cyl([0, 237, 0], [0, 262, 0], 3.4, 2.6, 10, false);
      K.cyl([0, 262, 0], [0, 296, 0], 2.2, 1.5, 8, false);
      K.cyl([0, 296, 0], [0, 328, 0], 1, 0.3, 6);
      for (const y of [262, 279, 296]) LMK.drum(K, 0, 0, y, 3.4, 0.9, 10, MST);
    },
  });

  /* the Beehive, Wellington: the round executive wing of Parliament, 72 m, ten storeys stepping in over a podium
     (taken as 66 m across; the drum 50 m at its foot), a roof of brown copper; Parliament House beside it, of grey
     stone, some 96 m long and 25 m high */
  LMK.def('wellington', {
    city: 'Wellington|NZ',
    title: 'the Beehive and Parliament House',
    h: 72,
    w: 175,
    build: K => {
      const CON = 0xd3ccbc,
        CU = 0x7b5a42,
        TINT = 0x2a2824,
        ST = 0xb7b6ae,
        BX = -54,
        A0 = -0.35,
        A1 = Math.PI + 0.35,
        prof = [];
      // the podium, two steps of it
      LMK.drum(K, BX, 0, 0, 33, 6.5, 28, 0xc3bcac);
      LMK.glazed(K, BX, 0, 1.2, 5.6, 33, 33, 30, 4.4, { a0: A0, a1: A1, tint: TINT, off: 0.15, pw: 0.6, gap: 0.05 });
      LMK.drum(K, BX, 0, 6.5, 29, 6.5, 28, CON);
      LMK.glazed(K, BX, 0, 7.6, 12, 29, 29, 30, 4.4, { a0: A0, a1: A1, tint: TINT, off: 0.15, pw: 0.6, gap: 0.05 });
      // seven floors of the drum: a ring of concrete, a band of windows set back under it
      for (let i = 0; i < 7; i++) {
        const r = 25 - i * 1.1,
          y = i * 4.5;
        prof.push([r + 1.3, y], [r + 1.3, y + 1.4], [r - 0.5, y + 1.4], [r - 0.5, y + 4.5]);
        LMK.glazed(K, BX, 0, 13 + y + 1.6, 13 + y + 4.4, r - 0.5, r - 0.5, 34, 3, {
          a0: A0,
          a1: A1,
          tint: TINT,
          off: 0.15,
          pw: 0.66,
          gap: 0,
        });
      }
      LMK.turned(K, BX, 0, 13, prof, 28, CON);
      // the copper roof, the cabinet room's drum, its cap, the flagstaff
      LMK.turned(
        K,
        BX,
        0,
        44.5,
        [
          [19.6, 0],
          [19.6, 1.2],
          [11.6, 9.4],
          [10.4, 10],
        ],
        28,
        CU
      );
      LMK.drum(K, BX, 0, 54.5, 9.6, 7.5, 20, CON);
      LMK.glazed(K, BX, 0, 55.4, 61.4, 9.6, 9.6, 20, 6, { a0: A0, a1: A1, tint: TINT, off: 0.15, pw: 0.7, gap: 0.05 });
      LMK.turned(
        K,
        BX,
        0,
        62,
        [
          [10.6, 0],
          [10.6, 1.4],
          [7, 3.6],
          [2.4, 4.6],
          [0, 4.8],
        ],
        20,
        CU
      );
      K.ink(0xdedede, KIND.metal).cyl([BX, 66.6, 0], [BX, 72, 0], 0.3, 0.12, 5);
      // Parliament House: a basement of granite, two storeys behind a colonnade, an attic
      const ph = box(39, 0, 96, 28),
        at = box(39, 0, 90, 22);
      B.walls(K, ph, 0, 7, 0x8f8e88);
      B.walls(K, ph, 7, 21, ST);
      B.band(K, ph, 21, 1.4, 0xc9c8c0, 0.6);
      B.walls(K, at, 22.4, 25, ST);
      wins(K, ph, 'fr', 8.6, 20.4, 2, 23, 1.9, 3.6, { side: 6 });
      wins(K, ph, 'fr', 1.6, 6.4, 1, 23, 1.9, 2.8, { side: 6 });
      K.ink(0xc9c8c0).slab(-8, 86, 7, 8, 14, 17.4);
      K.slab(-8, 86, 19.4, 21, 14, 17.4);
      B.columns(
        K,
        [
          ...Array.from({ length: 8 }, (_, i) => -5.5 + i * 4.7),
          ...Array.from({ length: 8 }, (_, i) => 50.6 + i * 4.7),
        ],
        16.2,
        8,
        19.4,
        0.75,
        0xc4c3bb,
        { n: 6 }
      );
      // the entrance in the middle: its steps, four columns, a block over them
      K.ink(0xa9a8a0).prism(
        [
          [0, 17.4],
          [0, 31],
          [8, 17.4],
        ],
        32,
        46
      );
      B.columns(K, [33.5, 37.2, 40.8, 44.5], 16.4, 8, 19.4, 0.85, 0xc4c3bb, { n: 6 });
      K.ink(ST).slab(31.5, 46.5, 21, 26.4, 12, 17.6);
    },
  });

  /* the Zaytuna Mosque, Tunis: some 70 m by 60 (5000 m²); the square minaret of 1894, 43 m, at the far corner of
     the courtyard, lozenge nets of pale limestone on ochre; the prayer hall's two ribbed domes on striped drums;
     the arcaded loggia of the eastern side toward the camera */
  LMK.def('tunis', {
    city: 'Tunis|TN',
    title: 'the Zaytuna Mosque',
    h: 43,
    w: 70,
    build: K => {
      const ST = [0xd8c59c, 0.7, RIB.y, 0.3],
        WH = 0xf2eee3,
        OC = [0xc79f62, 0.8, RIB.y, 0.3],
        PALE = 0xece2c8,
        DK = 0x8a6a3c,
        GRN = 0x3e7c5b,
        RED = 0xa9553e,
        hall = box(-20, 0, 30, 58),
        court = box(12, 0, 34, 58);
      LMK.mass(K, hall, 0, 10, ST);
      B.band(K, hall, 10, 0.7, PALE, 0.3);
      LMK.mass(K, court, 0, 8.4, ST);
      B.band(K, court, 8.4, 0.6, PALE, 0.3);
      K.ink(0xe6dfcc).slab(0, 25, 8.4, 9.1, -24, 24, { t: [2, 2] });
      // the loggia: a terrace, eleven arches on columns, steps up to it
      K.ribs(...ST).slab(-34.5, 28.5, 0, 2.6, 29, 34.6, { skip: '-y' });
      K.ink(0x9c8c6e).rect(-34, 2.6, 28, 9.4, 29.2);
      B.arcade(K, -34, 28, 34.4, 2.6, 9.4, 11, WH, { pw: 0.8, ya: 8.4, th: 0.7 });
      K.ink(WH).slab(-34.5, 28.5, 9.4, 10.1, 29, 34.8);
      B.steps(K, -9, 3, 34.6, 0, 2.6, PALE);
      // the two domes of the prayer hall: over the mihrab and over the door from the courtyard
      for (const [x, r] of [
        [-31, 3.3],
        [-7, 3.8],
      ]) {
        LMK.mass(K, box(x, 0, r * 2.5, r * 2.5), 10.6, 13.6, WH);
        B.band(K, box(x, 0, r * 2.5, r * 2.5), 11.6, 0.7, RED, 0.2);
        LMK.drum(K, x, 0, 13.6, r * 1.08, 2.4, 8, WH);
        LMK.drum(K, x, 0, 14.3, r * 1.14, 0.7, 8, RED);
        LMK.dome(K, x, 0, 16, r, r * 1.15, 12, WH, { facet: true });
        K.ink(0xd2a63c, KIND.metal).cyl([x, 16 + r * 1.1, 0], [x, 17.6 + r * 1.15, 0], 0.16, 0.04, 4, false);
      }
      // the minaret
      const mx = 24.5,
        mz = -24,
        t = box(mx, mz, 8.6, 8.6),
        l = box(mx, mz, 4.4, 4.4);
      LMK.mass(K, t, 0, 30.4, OC);
      for (const s of 'flr')
        B.face(K, t, s, () => {
          sebka(K, -3.4, 3.4, 12.5, 27, 3, 5, PALE, DK);
          LMK.hole(K, 0, 28, 1.4, 1.6, 'round', 0.15, 0x4a3a28);
        });
      B.band(K, t, 29.2, 0.6, PALE, 0.25);
      crown(K, mx, mz, 8.6, 30.4, PALE, { w: 0.8, h: 1.3, point: true });
      LMK.mass(K, l, 30.4, 37.4, OC);
      for (const s of 'flr')
        B.face(K, l, s, () => {
          K.ink(PALE).rect(-1.7, 31.6, 1.7, 36.6, 0.15);
          LMK.hole(K, 0, 32, 1.7, 3.8, 'round', 0.3, 0x4a3a28);
        });
      B.band(K, l, 37.4, 0.5, PALE, 0.3);
      LMK.pyramid(K, mx, mz, 37.9, 5.2, 2.7, [GRN, 0.5, RIB.y, 0.5]);
      jamour(K, mx, mz, 40.4, 43, 0.42);
    },
  });

  /* the Martyrs' Memorial (Maqam Echahid), Algiers: 92 m; three palm leaves of concrete that lean together and join
     half-way up, a turret 10 m across and 7.6 m high with a dome of 6 m at their top; a bronze soldier at the foot
     of each leaf */
  LMK.def('algiers', {
    city: 'Algiers|DZ',
    title: "the Martyrs' Memorial",
    h: 92,
    w: 76,
    build: K => {
      const CON = 0xdcd7c9,
        H = 76.4,
        Y0 = 2,
        ro = y => 3.2 + 28 * (1 - y / H) ** 2.3,
        ri = y => (y < 38 ? 17.5 * (1 - (y / 38) ** 1.7) : 0),
        th = y => 5 - 3.2 * (y / H);
      LMK.drum(K, 0, 0, 0, 38, Y0, 28, 0xbfb9aa);
      for (let k = 0; k < 3; k++)
        K.at([0, Y0, 0, -(Math.PI / 6 + (k * TAU) / 3)], () => {
          K.ink(CON).loft(
            LMK.path(22, u => H * u ** 1.15).map(y => ({
              pts: [
                [ri(y), y, -th(y) / 2],
                [ro(y), y, -th(y) / 2],
                [ro(y), y, th(y) / 2],
                [ri(y), y, th(y) / 2],
              ],
            })),
            { caps: 'front', crease: 30 }
          );
          // the soldier before the leaf
          LMK.mass(K, box(34, 0, 3, 3), 0, 3.4, 0xa9a394);
          LMK.figure(K, 34, 3.4, 0, 7, 0x5c4a36, {
            arms: [
              [0.3, -1, 0.2],
              [-0.3, -1, 0.2],
            ],
            turn: Math.PI / 2,
          });
        });
      // the turret and its dome
      LMK.drum(K, 0, 0, Y0 + H - 0.6, 5.6, 1, 14, CON);
      LMK.drum(K, 0, 0, Y0 + H, 5, 7.6, 14, CON);
      LMK.glazed(K, 0, 0, Y0 + H + 1.4, Y0 + H + 6.4, 5, 5, 14, 5, { tint: 0x26323a, off: 0.15, pw: 0.6, gap: 0 });
      LMK.dome(K, 0, 0, Y0 + H + 7.6, 4.7, 5.4, 14, CON);
      K.ink(0xc9cdd0, KIND.metal).cyl([0, 91, 0], [0, 92, 0], 0.2, 0.05, 4, false);
    },
  });

  /* the Sidi M'Cid Bridge, Constantine: a suspension bridge of 164 m, its deck 175 m over the Rhumel, between the
     rock of the Casbah and the hill of Sidi M'Cid; stone towers at its ends (taken as 21 m) */
  LMK.def('constantine', {
    city: 'Constantine|DZ',
    title: "the Sidi M'Cid Bridge over the Rhumel gorge",
    h: 196,
    w: 436,
    build: K => {
      const RK = 0xa9977a,
        ST = [0xd2c5a8, 1.2, RIB.y, 0.3],
        IR = 0x4c5154,
        D = 175,
        N = 16;
      /* a rock: steep toward the gorge, easier away from it; levels [toward the gorge, away, in depth, y] */
      const rock = (s, seed) =>
        K.ribs(RK, 12, RIB.y, 0.45).loft(
          [
            [50, 88, 96, 0],
            [46, 74, 86, 55],
            [44, 60, 76, 120],
            [42, 48, 68, 168],
            [41, 44, 64, D],
          ].map(([xi, xo, zl, y], i) => ({
            pts: Array.from({ length: N }, (_, j) => {
              const a = (j / N) * TAU,
                u = 1 + (y < D ? 0.07 : 0.02) * Math.sin(j * 2.4 + i * 1.7 + seed),
                c = Math.cos(a);
              return [s * 124 + c * (c * s < 0 ? xi : xo) * u, y, -8 + Math.sin(a) * zl * u];
            }),
          })),
          { caps: 'front', crease: 40 }
        );
      rock(-1, 0);
      rock(1, 2);
      // the town on the rock of the Casbah, the hill of Sidi M'Cid over the other
      for (const [x, z, w, d, h] of [
        [-112, 26, 22, 16, 13],
        [-140, 30, 26, 18, 9],
        [-128, -14, 30, 24, 16],
        [-158, -4, 18, 30, 11],
        [-104, -40, 16, 20, 8],
        [-150, -44, 24, 18, 13],
      ]) {
        LMK.mass(K, box(x, z, w, d), D, D + h, 0xe6dcc6);
        wins(
          K,
          box(x, z, w, d),
          'f',
          D + 1.5,
          D + h - 0.6,
          Math.max(1, Math.round((h - 2) / 3.2)),
          Math.round(w / 4),
          1.3,
          1.7,
          {}
        );
      }
      LMK.hill(
        K,
        140,
        -22,
        32,
        40,
        [
          [1, D],
          [0.7, D + 8],
          [0.3, D + 13],
          [0.1, D + 14],
        ],
        0x8c8a5c,
        { n: 10, seed: 1 }
      );
      // the deck and its railing, the towers with their archways, the cables and the stays
      K.ink(0x6a6c6c).slab(-88, 88, D - 1.6, D, -3.2, 3.2);
      for (const z of [-3.2, 3.2])
        LMK.web(K, [-82, D, z], [82, D, z], [82, D + 2.6, z], [-82, D + 2.6, z], [0, 0, 1], IR, {
          pitch: 2.6,
          bar: 0.12,
        });
      for (const s of [-1, 1]) {
        const t = box(s * 85, 0, 5.4, 11);
        LMK.mass(K, t, D, D + 19.6, ST);
        B.band(K, t, D + 19.6, 1.4, 0xdcd0b6, 0.5);
        for (const f of 'lr') B.face(K, t, f, () => LMK.hole(K, 0, D, 4.6, 9, 'round', 0.15, 0x3c362e));
        for (const z of [-3.6, 3.6]) {
          const top = [s * 85, D + 20.4, z];
          K.ink(IR).cyl(top, [s * 112, D + 1, z], 0.3, 0.3, 4, false);
          LMK.stays(K, top, s * 78, s * 38, D + 1, z, 4, IR, 0.2);
        }
      }
      for (const z of [-3.6, 3.6])
        LMK.cable(K, [-85, D + 20.4, z], [85, D + 20.4, z], 17, IR, { n: 14, r: 0.3, deck: D + 0.5 });
    },
  });

  /* the Hassan II Mosque, Casablanca: the prayer hall 200 m by 100 and 60 m to the ridge of its green roof; the
     minaret 210 m, 25 m square, at one end; cream stone, green tiles, turquoise zellige */
  LMK.def('casablanca', {
    city: 'Casablanca|MA',
    title: 'the Hassan II Mosque',
    h: 210,
    w: 226,
    budget: 6000,
    build: K => {
      const ST = 0xe8ddc4,
        ST2 = 0xd6c8a8,
        GRN = [0x2f7f5c, 1.6, RIB.x, 0.5],
        TQ = 0x4a9f92,
        DK = 0x3a3d3c,
        hall = box(-12.5, 0, 200, 100),
        cl = box(-12.5, 0, 150, 50),
        mn = box(100, 0, 25, 25),
        ln = box(100, 0, 12.6, 12.6);
      // the hall: its aisles, their roofs, the nave over them under its hipped roof
      LMK.mass(K, hall, 0, 26, [ST, 2, RIB.y, 0.2]);
      B.band(K, hall, 0, 3, ST2, 0.4);
      B.band(K, hall, 24.6, 1.4, TQ, 0.3);
      B.merlons(K, hall, 26, ST, { w: 2.2, h: 2, point: true });
      B.face(K, hall, 'f', W =>
        B.row(-W / 2 + 4, W / 2 - 4, 12, x => {
          K.ink(ST2).rect(x - 6, 3, x + 6, 23.4, 0.15);
          B.win(K, x, 3.4, 7.4, 16.5, { arch: 'pointed', frame: TQ, fw: 0.7, off: 0.3, tint: DK });
        })
      );
      wins(K, hall, 'l', 3.4, 20, 1, 6, 7.4, 16.5, { arch: 'pointed', frame: TQ, fw: 0.7, off: 0.3, tint: DK });
      B.roof(
        K,
        hall,
        26.4,
        [
          [0.04, 0],
          [0.5, 7],
        ],
        GRN,
        { ov: 0 }
      );
      B.walls(K, cl, 26.4, 42, ST);
      B.band(K, cl, 40.8, 1.2, TQ, 0.3);
      wins(K, cl, 'flr', 34.4, 40, 1, 18, 3, 5, { arch: 'pointed', tint: DK, side: 6 });
      B.merlons(K, cl, 42, ST, { w: 2, h: 1.6, point: true });
      B.roof(K, cl, 42.4, P.gable(17.6), GRN, { ov: -1 });
      // the minaret: a doorway, three pairs of windows, a net of zellige, a band of it under the merlons
      LMK.mass(K, mn, 0, 162, [ST, 3, RIB.y, 0.2]);
      for (const s of 'flr')
        B.face(K, mn, s, () => {
          B.win(K, 0, 2, 9, 19, { arch: 'pointed', frame: TQ, fw: 0.9, off: 0.3, tint: DK });
          for (const y of [36, 60, 84]) {
            K.ink(ST2).rect(-8, y - 2, 8, y + 14, 0.3);
            for (const x of [-3.4, 3.4]) B.win(K, x, y, 4, 10, { arch: 'pointed', off: 0.5, tint: DK });
          }
          sebka(K, -9.5, 9.5, 106, 148, 4, 7, ST, TQ, 0.3);
          K.ink(TQ).rect(-11.5, 151, 11.5, 158, 0.3);
        });
      B.band(K, mn, 160, 2, ST2, 0.8);
      crown(K, 100, 0, 25, 162, ST, { w: 2.2, h: 3.4, point: true });
      // its lantern, the dome, the three gilded balls
      LMK.mass(K, ln, 162, 190, ST);
      for (const s of 'flr')
        B.face(K, ln, s, () => {
          B.win(K, 0, 165, 4.4, 9, { arch: 'pointed', frame: TQ, fw: 0.5, off: 0.3, tint: DK });
          sebka(K, -4.8, 4.8, 176, 186, 3, 2, ST, TQ, 0.3);
        });
      B.band(K, ln, 188.4, 1.6, ST2, 0.5);
      crown(K, 100, 0, 12.6, 190, ST, { w: 1.4, h: 2.2, point: true });
      LMK.drum(K, 100, 0, 190, 4.4, 2.4, 12, ST);
      LMK.dome(K, 100, 0, 192.4, 4.4, 5, 12, [0x2f7f5c, 0, 0, 0]);
      jamour(K, 100, 0, 197, 210, 2);
    },
  });

  /* the Hassan Tower, Rabat: the unfinished minaret of red sandstone, 44 m and 16 m square, before it the columns
     left of the mosque of 183 m by 139 (some of the two hundred, in five rows) */
  LMK.def('rabat', {
    city: 'Rabat|MA',
    title: 'the Hassan Tower',
    h: 45.5,
    w: 140,
    build: K => {
      const RS = [0xb9775a, 1.1, RIB.y, 0.35],
        LT = 0xcd9672,
        DK = 0x74452f,
        COL = 0xd6cab2,
        Y0 = 1.5,
        b = box(0, -10, 16.2, 16.2);
      K.ink(0xd8cdb6).slab(-70, 70, 0, Y0, -20, 76, { skip: '-y' });
      LMK.mass(K, b, Y0, 45.5, RS);
      for (const s of 'flr')
        B.face(K, b, s, () => {
          // an arched window in its frame, a pair of blind arches, the net over them
          K.ink(LT).rect(-4.4, 7, 4.4, 18, 0.15);
          LMK.hole(K, 0, 8, 4.6, 8.6, 'pointed', 0.3, DK);
          K.ink(LT).rect(-6.4, 20.5, 6.4, 31, 0.15);
          for (const x of [-3.1, 3.1]) LMK.hole(K, x, 21.4, 4.6, 8.6, 'pointed', 0.3, DK);
          sebka(K, -6.4, 6.4, 33, 44, 4, 4, LT, DK);
        });
      // what is left of the mosque's northern wall, either side of the tower
      for (const s of [-1, 1])
        K.ribs(0xb5805e, 1.1, RIB.y, 0.35).slab(Math.min(s * 12, s * 68), Math.max(s * 12, s * 68), Y0, 7.5, -12, -10, {
          skip: '-y',
        });
      // the columns: drums of stone, no two of one height
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 15; i++) {
          const q = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453,
            h = 2.6 + 4.2 * (q - Math.floor(q));
          LMK.drum(K, -63 + i * 9, 8 + j * 15, Y0, 0.8, h, 6, COL);
        }
    },
  });

  /* the Koutoubia, Marrakesh: the minaret 12.8 m square, 69 m to the top of its lantern and 77 m with the finial of
     gilded balls, a band of turquoise tiles under its merlons; the mosque 90 m by 60 beside it, of pink stone under
     rows of tiled roofs */
  LMK.def('marrakesh', {
    city: 'Marrakesh|MA',
    title: 'the Koutoubia',
    h: 77,
    w: 91,
    build: K => {
      const ST = [0xc98b66, 0.9, RIB.y, 0.3],
        LT = 0xdcaa86,
        DK = 0x6f4230,
        TQ = 0x3f9c94,
        RT = [0x8b6249, 0.8, RIB.x, 0.5],
        m = box(0, 0, 90, 60),
        tx = 38.9,
        tz = 24.6,
        t = box(tx, tz, 12.8, 12.8),
        l = box(tx, tz, 6.8, 6.8);
      // the mosque: its walls, four doors, the roofs of its aisles
      LMK.mass(K, m, 0, 11, ST);
      B.merlons(K, m, 11, LT, { w: 1.3, h: 1.3, point: true });
      B.face(K, m, 'f', () => {
        for (const x of [-36, -22, -8, 6, 20]) {
          K.ink(LT).rect(x - 3.2, 0.3, x + 3.2, 9, 0.15);
          LMK.hole(K, x, 0.3, 3.6, 7, 'pointed', 0.3, DK);
        }
      });
      for (let i = 0; i < 8; i++)
        B.roof(K, box(-39.5 + i * 9.2, -2, 8.6, 50), 11, P.gable(3.4), RT, { ridge: 'z', ov: 0 });
      for (const x of [-30, -2]) {
        LMK.mass(K, box(x, 22, 6, 6), 11, 14, 0xe9dcc6);
        LMK.pyramid(K, x, 22, 14, 6.6, 3, 0xe9dcc6);
      }
      // the minaret: windows in their panels, each stage its own; blind arches, the tiles, the merlons
      LMK.mass(K, t, 0, 54.5, ST);
      for (const s of 'flr')
        B.face(K, t, s, () => {
          K.ink(LT).rect(-3.6, 9, 3.6, 18, 0.15);
          LMK.hole(K, 0, 10, 2.6, 6.4, 'pointed', 0.3, DK);
          K.ink(LT).rect(-5, 21, 5, 31, 0.15);
          for (const x of [-2.3, 2.3]) LMK.hole(K, x, 22, 2.6, 7, 'pointed', 0.3, DK);
          K.ink(LT).rect(-5, 33.5, 5, 42.5, 0.15);
          LMK.hole(K, 0, 34.5, 4.4, 6.8, 'round', 0.3, DK);
          sebka(K, -5.4, 5.4, 44.2, 50, 5, 2, LT, DK);
          K.ink(TQ).rect(-6.3, 50.8, 6.3, 53.4, 0.2);
        });
      crown(K, tx, tz, 12.8, 54.5, LT, { w: 1, h: 2.3, point: true });
      LMK.mass(K, l, 54.5, 65.6, ST);
      for (const s of 'flr')
        B.face(K, l, s, () => {
          K.ink(LT).rect(-2.7, 56.5, 2.7, 63.6, 0.15);
          LMK.hole(K, 0, 57.2, 2.2, 5.4, 'pointed', 0.3, DK);
        });
      B.band(K, l, 64.4, 0.9, TQ, 0.2);
      crown(K, tx, tz, 6.8, 65.6, LT, { w: 0.8, h: 1.4, point: true });
      LMK.dome(K, tx, tz, 65.6, 2.9, 3.4, 12, LT, { facet: true });
      jamour(K, tx, tz, 68.8, 77, 1.05);
    },
  });

  /* the Corinthia Hotel, Khartoum (the Burj al-Fateh, "Gaddafi's egg"): 85 m, eighteen floors of rooms in an egg
     of blue glass banded in white, on a podium; the egg taken as 62 m across at its widest */
  LMK.def('khartoum', {
    city: 'Khartoum|SD',
    title: 'the Corinthia Hotel',
    h: 85,
    w: 112,
    build: K => {
      const WH = 0xecece6,
        TINT = 0x2b6088,
        Y0 = 9,
        H = 85 - Y0,
        A = 31,
        T0 = 0.38,
        N = 24,
        FL = 20,
        hw = t => A * Math.sqrt(Math.max(0, 1 - (t < T0 ? (T0 - t) / 0.6 : (t - T0) / (1 - T0)) ** 2)),
        ys = [];
      const pod = box(0, 0, 111.4, 46);
      LMK.mass(K, pod, 0, Y0, WH);
      LMK.curtain(K, pod, 'flr', 1, 8.2, 24, 3.6, { tint: TINT, off: 0.15, side: 9 });
      // every floor a band of white and a band of glass; the last rings close the top
      for (let f = 0; f < FL; f++) ys.push((f / FL) * 0.97, ((f + 0.24) / FL) * 0.97);
      ys.push(0.97, 0.992);
      K.loft(
        ys.map(t => {
          const a = Math.max(0.6, hw(t)),
            b = a * 0.36 + 2.2 * (1 - t);
          return {
            pts: Array.from({ length: N }, (_, j) => [
              a * Math.cos((j / N) * TAU),
              Y0 + H * t,
              b * Math.sin((j / N) * TAU),
            ]),
          };
        }),
        {
          caps: 'front',
          crease: 30,
          // (glass between the floors' bands, on the two long sides; the narrow ends are white)
          cell: (i, j) =>
            void (i % 2 && i < 2 * FL && j % 12 !== 0 && j % 12 !== 11 ? K.glass(GLASS.room, 0, TINT) : K.ink(WH)),
        }
      );
      K.ink(0xd8d8d4, KIND.metal).cyl([0, 84, 0], [0, 85, 0], 0.3, 0.1, 4, false);
    },
  });
})();
