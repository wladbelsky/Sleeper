'use strict';
/* What stands on the camera's side of the line by a town (the user, 2026-12-22: "why only fields before a town? now
   and then roads, houses, industry"): group `front`, all of it **low** — nothing may come between the camera and the
   train (js/country.js sets each thing as far from the line as it is tall: `COUNTRY.HEAD`). The style's own houses
   that are low enough stand there too; here is what else there is: paved yards (one a car park), a terrace of
   garages, a workshop under a saw-tooth roof, a depot with loading doors, tanks lying in a row, containers in store,
   bays of sand and gravel, pipes and timber in piles, a filling station, a bungalow (for the styles whose houses are
   all tall). Each stands on its own foot with its front at z = 0 toward the camera and reaches back, like a house. */
const FRONT = (() => {
  const TAU = Math.PI * 2,
    CONC = 0xaba89d,
    WHITE = 0xe4e2d9,
    DARK = 0x2a2c2e,
    ROOF = 0x55585a,
    STEEL = 0x9aa0a4,
    BRICK = [0x8f5140, 0.25, RIB.y, 0.4];
  const front = (name, len, budget, d) =>
    INFRA.def(name, { group: 'front', place: 'side', z: 50, clean: 1, len, budget, ...d });
  const paint = (K, c) => (Array.isArray(c) ? K.ribs(...c) : K.ink(c));
  /* walls round x0 … x1, z0 … z1 up to y1, no roof */
  const shell = (K, x0, x1, y1, z0, z1, col) => paint(K, col).slab(x0, x1, 0, y1, z0, z1, { skip: '-y+y' });
  /* a flat roof with its edge */
  const lid = (K, x0, x1, y, z0, z1, col = ROOF, edge = WHITE) => {
    K.ink(edge).slab(x0 - 0.2, x1 + 0.2, y, y + 0.35, z0 - 0.2, z1 + 0.2);
    K.ink(col).quadO([x0, y + 0.36, z0], [x1, y + 0.36, z0], [x1, y + 0.36, z1], [x0, y + 0.36, z1], [0, 1, 0]);
  };
  /* a room's window and a rolling door on the front at z */
  const pane = (K, x0, y0, x1, y1, z = 0) => {
    K.ink(WHITE).rect(x0 - 0.08, y0 - 0.08, x1 + 0.08, y1 + 0.08, z + 0.02);
    K.glass(GLASS.room, y0).rect(x0, y0, x1, y1, z + 0.04);
  };
  const shutter = (K, x0, x1, h, col, z = 0) => K.ribs(col, 0.32, RIB.y, 0.7).rect(x0, 0.05, x1, h, z + 0.03);

  front('front-yard', 50, 420, {
    title: 'Paved yard, 50 × 40 m',
    variants: ['asphalt', 'concrete', 'gravel', 'parking'],
    build(K, o) {
      const v = o.variant,
        col = { asphalt: 0x4b4d50, concrete: 0x98968d, gravel: 0x8d8474, parking: 0x4b4d50 }[v];
      K.ink(col).slab(-25, 25, 0, 0.08, -40, 0, { skip: '-y' });
      if (v === 'concrete') {
        // its slabs' joints
        K.ink(0x7f7d75);
        for (let x = -20; x < 25; x += 5) K.slab(x - 0.04, x + 0.04, 0.08, 0.09, -40, 0, { skip: '-y-z+z' });
        for (let z = -35; z < 0; z += 5) K.slab(-25, 25, 0.08, 0.09, z - 0.04, z + 0.04, { skip: '-y-x+x' });
      } else if (v === 'parking') {
        // two double rows of bays across, 2.6 m each
        K.ink(WHITE);
        const line = (x0, x1, z0, z1) =>
          K.quadO([x0, 0.09, z0], [x1, 0.09, z0], [x1, 0.09, z1], [x0, 0.09, z1], [0, 1, 0]);
        for (const z of [-10, -30]) {
          line(-23.5, 23.5, z - 0.06, z + 0.06);
          for (let i = 0; i <= 18; i++) line(-23.4 + i * 2.6 - 0.06, -23.4 + i * 2.6 + 0.06, z - 5, z + 5);
        }
      }
      return { len: 50 };
    },
  });

  front('front-garages', 28, 420, {
    title: 'Garages in a row',
    variants: ['brick', 'panel'],
    build(K, o) {
      const doors = [0x6b7f6a, 0x7a3b30, 0x4c6a86, 0x8a8f92, 0x6b7f6a, 0xa8743c, 0x5d6468, 0x4c6a86];
      shell(K, -13.6, 13.6, 2.6, -6, 0, o.variant === 'brick' ? BRICK : 0xbdb9ad);
      lid(K, -13.6, 13.6, 2.6, -6, 0, 0x45474a, CONC);
      for (let i = 0; i < 8; i++) {
        const x = -13.6 + 1.7 + i * 3.4;
        K.ink(CONC).rect(x - 1.42, 0, x + 1.42, 2.3, 0.02);
        K.ribs(doors[(i * 5 + (o.variant === 'brick' ? 0 : 3)) % 8], 0.5, RIB.x, 0.6).rect(
          x - 1.3,
          0.05,
          x + 1.3,
          2.2,
          0.04
        );
      }
      return { len: 28 };
    },
  });

  front('front-workshop', 32, 420, {
    title: 'Workshop, saw-tooth roof',
    variants: ['brick', 'render'],
    build(K, o) {
      const wall = o.variant === 'brick' ? BRICK : 0xcfc6ae,
        H = 3.5,
        n = 5,
        w = 6;
      shell(K, -15, 15, H, -14, 0, wall);
      // the teeth: a steep glazed face toward −x, a long slope back
      for (let i = 0; i < n; i++) {
        const x = -15 + i * w;
        K.ribs(0x6a5a50, 0.5, RIB.z, 0.4).quadO(
          [x, H + 1.7, -14],
          [x + w, H, -14],
          [x + w, H, 0],
          [x, H + 1.7, 0],
          [0.3, 1, 0]
        );
        K.glass(GLASS.dark, H).quadO([x, H, -14], [x, H + 1.7, -14], [x, H + 1.7, 0], [x, H, 0], [-1, 0, 0]);
        paint(K, wall);
        K.at([0, 0, 0], () =>
          K.poly(
            [
              [x, H],
              [x + w, H],
              [x, H + 1.7],
            ],
            0
          )
        );
        K.at([0, 0, -14, Math.PI], () =>
          K.poly(
            [
              [-x - w, H],
              [-x, H],
              [-x, H + 1.7],
            ],
            0
          )
        );
      }
      for (let i = 0; i < 6; i++) if (i !== 1 && i !== 4) pane(K, -13.7 + i * 5, 1.1, -11.3 + i * 5, 2.9);
      for (const x of [-7.5, 7.5]) shutter(K, x - 1.8, x + 1.8, 3.1, 0x4c6a86);
      return { len: 32 };
    },
  });

  front('front-depot', 38, 420, {
    title: 'Depot, loading doors',
    liveries: {
      blue: { wall: 0x5b7f9d },
      sand: { wall: 0xcdbf9c },
      green: { wall: 0x6f8f76 },
      white: { wall: 0xd6d8d6 },
    },
    build(K) {
      const H = 4.3;
      K.ribs('wall', 0.5, RIB.x, 0.7).slab(-18, 18, 0, H, -15, 0, { skip: '-y+y' });
      // a low gable along x
      for (const [z0, z1] of [
        [-15.4, -7.5],
        [0.4, -7.5],
      ])
        K.ribs(0x8d9497, 0.6, RIB.x, 0.6).quadO(
          [-18.4, H, z0],
          [18.4, H, z0],
          [18.4, H + 1, z1],
          [-18.4, H + 1, z1],
          [0, 1, z0 - z1 > 0 ? 0.13 : -0.13]
        );
      K.ribs('wall', 0.5, RIB.z, 0.7);
      for (const s of [-1, 1]) {
        const a = [s * 18, H, -15],
          b = [s * 18, H, 0],
          c = [s * 18, H + 0.98, -7.5];
        if (s > 0) K.tri(b, a, c);
        else K.tri(a, b, c);
      }
      K.ink(WHITE).rect(-18, 3.5, 18, 3.9, 0.03);
      for (let i = 0; i < 5; i++) {
        const x = -14 + i * 5.4;
        K.ink(DARK).rect(x - 1.6, 0, x + 1.6, 3.2, 0.03);
        shutter(K, x - 1.4, x + 1.4, 3, i === 2 ? 0xc24a34 : 0xdadcd8, 0.03);
      }
      pane(K, 12.4, 1, 14, 2.4);
      K.ink(0x44607a).rect(15, 0.05, 16.2, 2.2, 0.03);
      pane(K, 16.5, 1, 17.6, 2.4);
      return { len: 38 };
    },
  });

  front('front-tanks', 26, 700, {
    title: 'Tanks lying in a row',
    build(K) {
      K.ink(CONC);
      // the wall round them, should one leak
      for (const z of [-12, -0.2]) K.slab(-12.5, 12.5, 0, 0.8, z, z + 0.2, { skip: '-y' });
      for (const x of [-12.5, 12.3]) K.slab(x, x + 0.2, 0, 0.8, -11.8, -0.2, { skip: '-y-z+z' });
      for (let i = 0; i < 5; i++) {
        const x = -9.6 + i * 4.8;
        K.ink(CONC);
        for (const z of [-9, -3]) K.slab(x - 1.1, x + 1.1, 0, 1, z - 0.25, z + 0.25, { skip: '-y' });
        K.ink([0xd9d9d2, 0xd9d9d2, 0xc9b04a, 0xd9d9d2, 0x9fb0b8][i]);
        K.at([x, 2.1, -6, Math.PI / 2], () =>
          K.lathe(
            [
              [-4.9, 0],
              [-4.7, 0.8],
              [-4.2, 1.3],
              [4.2, 1.3],
              [4.7, 0.8],
              [4.9, 0],
            ],
            10
          )
        );
        K.ink(STEEL).cyl([x, 3.3, -6], [x, 3.8, -6], 0.35, 0.35, 6);
      }
      K.ink(STEEL).tube(
        [
          [-11, 0.9, -1.2],
          [11, 0.9, -1.2],
        ],
        0.12,
        5
      );
      return { len: 26 };
    },
  });

  front('front-boxes', 26, 1500, {
    title: 'Containers in store',
    variants: ['a', 'b'],
    build(K, o) {
      const cols = [0xa8442f, 0x2f6a8f, 0x4d7a4a, 0xc08a2e, 0x7d8488, 0x8a3a52, 0xd0cfc6],
        b = o.variant === 'b';
      let n = b ? 3 : 0;
      // plain boxes, ribbed: seen from above and afar (js/cargo.js has the ones a wagon carries)
      const box = (x, y, z, L) => {
        const c = cols[(n += b ? 3 : 2) % cols.length];
        K.ribs(c, 0.27, RIB.x, 1).slab(x, x + L, y + 0.02, y + 2.57, z - 1.2, z + 1.2, { skip: '-y' });
        K.ink(KIT.shade(c, 0.75));
        for (const e of [x + 0.08, x + L - 0.08]) K.slab(e - 0.1, e + 0.1, y + 0.02, y + 2.6, z - 1.24, z + 1.24);
      };
      for (let r = 0; r < 4; r++) {
        const z = -1.4 - r * 2.9;
        for (const [x, L] of r % 2 === (b ? 0 : 1)
          ? [
              [-12.8, 6.06],
              [-6.5, 12.2],
              [6, 6.06],
            ]
          : [
              [-12.8, 12.2],
              [0.2, 12.2],
            ]) {
          box(x, 0, z, L);
          if ((r * 3 + Math.round(x)) % 4 !== 0) box(x, 2.6, z, L);
        }
      }
      return { len: 26 };
    },
  });

  front('front-heaps', 26, 420, {
    title: 'Bays of sand and gravel',
    build(K) {
      const cols = [0xc9ab6e, 0x8b8a86, 0x5a4a3c, 0xb58a5a];
      for (let i = 0; i < 4; i++) {
        const x = -9.6 + i * 6.4;
        K.ink(cols[i]);
        const g = [
          [3.0, 0.01],
          [1.7, 1.5],
          [0.5, 2.3],
        ].map(([r, y]) =>
          Array.from({ length: 9 }, (_, j) => {
            const a = (j / 9) * TAU;
            return [x + Math.cos(a) * r, y, -5.4 + Math.sin(a) * r * 1.35];
          })
        );
        K.surf(g, { closed: true, crease: 60 });
        K.cap(g[2], [0, 1, 0]);
      }
      K.ink(CONC);
      for (let i = 0; i <= 4; i++) K.slab(-13 + i * 6.4, -12.6 + i * 6.4, 0, 1.8, -10, -1.5, { skip: '-y' });
      K.slab(-13, 13, 0, 2.2, -10.4, -10, { skip: '-y' });
      return { len: 27 };
    },
  });

  front('front-piles', 26, 900, {
    title: 'Pipes and timber in piles',
    build(K) {
      const pile = (x0, x1, z, r, n, col, inside) => {
        for (let k = 0; k < n; k++)
          for (let j = 0; j < n - k; j++) {
            const zz = z + (j + k / 2) * 2 * r,
              y = 0.2 + r + k * r * 1.74;
            K.ink(col).cyl([x0, y, zz], [x1, y, zz], r, r, 7, false);
            K.ink(inside);
            for (const [x, d] of [
              [x0, -1],
              [x1, 1],
            ])
              K.cap(
                Array.from({ length: 7 }, (_, i) => [
                  x,
                  y + r * Math.cos((i / 7) * TAU),
                  zz + r * Math.sin((i / 7) * TAU),
                ]),
                [d, 0, 0]
              );
          }
      };
      pile(-12.5, -2.5, -7, 0.55, 4, 0x8d9296, 0x2f3032);
      pile(-0.5, 5.5, -6.4, 0.42, 4, 0x6a4f38, 0xc7a068);
      // sawn boards, stacked
      K.ribs(0xcdaa70, 0.24, RIB.y, 0.9);
      for (const [x, h] of [
        [7, 1.8],
        [10.2, 1.2],
      ])
        K.slab(x, x + 2.6, 0.15, h, -7, -2, { skip: '-y' });
      return { len: 26 };
    },
  });

  front('front-fuel', 30, 420, {
    title: 'Filling station',
    liveries: {
      red: { sign: 0xc23a2a },
      green: { sign: 0x3a8a4a },
      blue: { sign: 0x2f62a8 },
      yellow: { sign: 0xe0b02a },
    },
    build(K) {
      // the canopy on its posts, the pumps under it
      K.ink('sign').slab(-13, 1, 4.1, 4.8, -9, -1);
      K.ink(WHITE).slab(-13.05, 1.05, 4.3, 4.42, -9.05, -0.95);
      K.ink(WHITE);
      for (const x of [-10, -2]) K.slab(x - 0.2, x + 0.2, 0, 4.1, -5.2, -4.8, { skip: '-y+y' });
      K.ink(CONC);
      for (const x of [-10, -2]) K.slab(x - 1.8, x + 1.8, 0, 0.2, -5.7, -4.3, { skip: '-y' });
      for (const x of [-11.2, -8.8, -3.2, -0.8]) {
        K.ink('sign').slab(x - 0.35, x + 0.35, 0.2, 1.8, -5.3, -4.7, { skip: '-y' });
        K.glass(GLASS.bright, 1.2).rect(x - 0.25, 1.2, x + 0.25, 1.6, -4.68);
      }
      // its shop
      shell(K, 4, 14, 3.3, -10, -3, 0xdcdad2);
      lid(K, 4, 14, 3.3, -10, -3, ROOF, 0xe4e2d9);
      K.ink('sign').rect(4, 2.7, 14, 3.2, -2.97);
      K.at([0, 0, -3], () => {
        pane(K, 4.8, 0.5, 8, 2.4);
        pane(K, 10.2, 0.5, 13.3, 2.4);
        K.glass(GLASS.room, 0.1).rect(8.5, 0.1, 9.7, 2.4, 0.04);
      });
      // the sign with its prices
      K.ink(DARK).slab(-14.6, -14.3, 0, 4.4, -1, -0.7, { skip: '-y' });
      K.ink('sign').slab(-14.55, -13.4, 2.4, 4.4, -0.95, -0.75);
      return { len: 30 };
    },
  });

  front('front-bungalow', 13, 420, {
    title: 'Bungalow',
    variants: ['a', 'b'],
    liveries: {
      white: { wall: 0xe2ddd0, roof: 0x7a4034 },
      brick: { wall: 0x9a5a45, roof: 0x4a4e54 },
      cream: { wall: 0xd9c79c, roof: 0x6a4a3c },
      grey: { wall: 0xb9bcb8, roof: 0x3f4448 },
    },
    build(K, o) {
      const b = o.variant === 'b',
        X = b ? 6 : 5.4,
        D = 8.4,
        H = 2.7,
        R = 5;
      shell(K, -X, X, H, -D, 0, 'wall');
      // the roof: hipped, or a gable at each end
      const h = b ? 0 : 2.6,
        e = 0.45,
        z = -D / 2;
      K.ribs('roof', 0.36, RIB.z, 0.7);
      K.quadO(
        [-X - e, H - 0.1, e],
        [X + e, H - 0.1, e],
        [X + e * (b ? 1 : 0) - h, R, z],
        [-X - e * (b ? 1 : 0) + h, R, z],
        [0, 1, 1]
      );
      K.quadO(
        [-X - e, H - 0.1, -D - e],
        [X + e, H - 0.1, -D - e],
        [X + e * (b ? 1 : 0) - h, R, z],
        [-X - e * (b ? 1 : 0) + h, R, z],
        [0, 1, -1]
      );
      if (b) {
        K.ink('wall').tri([X, H, 0], [X, H, -D], [X, R - 0.12, z]);
        K.tri([-X, H, -D], [-X, H, 0], [-X, R - 0.12, z]);
      } else {
        K.ribs('roof', 0.36, RIB.x, 0.7).tri([X + e, H - 0.1, e], [X + e, H - 0.1, -D - e], [X - h, R, z]);
        K.tri([-X - e, H - 0.1, -D - e], [-X - e, H - 0.1, e], [-X + h, R, z]);
      }
      K.ink(0x7a4a3c).slab(X * 0.35, X * 0.35 + 0.7, R - 1.2, R + 0.5, z - 1.4, z - 0.8, { skip: '-y' });
      pane(K, -X + 0.9, 0.9, -X + 2.9, 2.1);
      pane(K, X - 3, 0.9, X - 1, 2.1);
      K.ink(0x4a5a48).rect(-0.9, 0.05, 0.1, 2.1, 0.03);
      pane(K, 0.6, 1, 1.4, 2.1);
      return { len: 13 };
    },
  });
  return {};
})();
