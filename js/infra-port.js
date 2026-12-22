'use strict';
/* The harbour round a ferry's slip (the user, 2026-12-23: the quay looked empty and small; js/strait.js sets it out):
   group `port`.
   - `quay-apron`: the paved ground on both sides of the line, 125 m each way — `yard` (100 m of it), `sea` (its last
     22 m, the wall down to the water at x = +11). It is the same turned round (π about y): either shore's. The line's
     own strip is left free.
   - `port-terminal`: the passengers' hall, its front toward the line. `port-stuff`: what lies about on a quay.
   - `port-mole`: 50 m of a breakwater of stones along x, `port-light`: its end and the light on it.
   - What floats, y = 0 its water: `port-pontoon` (a landing stage, a stair down to it from the quay at its −x end),
     `port-buoy`.
   Ground is y = 0 as everywhere, the water 9 m under it. */
(() => {
  const { bar, railing } = INFRA,
    { turned } = BUILD,
    TAU = Math.PI * 2,
    WL = 9, // m from the quay down to the water
    BOT = -13.5,
    Z0 = 6.6, // the line's strip
    Z1 = 125,
    TOP = 0.1,
    CONC = 0xa09d93,
    JOINT = 0x87847b,
    ASPH = 0x4b4d50,
    COPE = 0xb9b7ae,
    YELLOW = 0xd8b23a,
    WHITE = 0xe9e6dc,
    DARK = 0x23262a,
    STEEL = 0x6a7278,
    STONE = 0x7d7a72,
    RED = 0xb23b2a,
    GREEN = 0x2f6e4e;
  const port = (name, d) => INFRA.def(name, { group: 'port', place: 'side', z: 30, clean: 1, ...d }),
    // the same number for the same three, 0 … 1
    any = (a, b, c = 0) => {
      const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
      return v - Math.floor(v);
    };

  /* ---------- the ground ---------- */
  port('quay-apron', {
    title: 'Quay: the paved ground, its wall to the sea',
    place: 'line',
    variants: ['yard', 'sea'],
    budget: 1500,
    len: 100,
    under: 13.6,
    over: 0.6,
    build(K, o) {
      const sea = o.variant === 'sea',
        X = sea ? 11 : 50,
        flat = (x0, x1, y, z0, z1) => K.quadO([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, 1, 0]);
      for (const s of [-1, 1]) {
        const f = (x0, x1, y, a, b) => flat(x0, x1, y, Math.min(s * a, s * b), Math.max(s * a, s * b));
        if (sea) {
          K.ribs(CONC, 1.25, RIB.y, 0.18).slab(-X, X, BOT, TOP, s > 0 ? 9.2 : -Z1, s > 0 ? Z1 : -9.2, { skip: '-y-x' });
          K.ink(COPE).slab(X - 1.1, X + 0.12, -0.5, TOP + 0.24, s > 0 ? 9.2 : -Z1, s > 0 ? Z1 : -9.2, { skip: '-y' });
          K.ink(YELLOW);
          f(X - 1.7, X - 1.35, TOP + 0.012, 9.2, Z1);
          // what a ship lies against, and is tied to
          for (let z = 15; z < Z1; z += 10) {
            K.ink(DARK, KIND.dark).slab(X + 0.12, X + 0.5, -8.4, -0.6, s * z - 0.4, s * z + 0.4, { skip: '-x' });
            if (z % 20 === 15) {
              K.ink(0x2e3032).cyl(
                [X - 0.5, TOP + 0.2, s * (z + 4)],
                [X - 0.5, TOP + 0.8, s * (z + 4)],
                0.24,
                0.24,
                7,
                false
              );
              K.cyl([X - 0.5, TOP + 0.8, s * (z + 4)], [X - 0.5, TOP + 1, s * (z + 4)], 0.36, 0.36, 7, true);
            }
          }
        } else {
          K.ink(CONC).slab(-X, X, -0.6, TOP, s > 0 ? Z0 : -Z1, s > 0 ? Z1 : -Z0, { skip: '-y-x+x' });
          // the road along the line: its edges, the dashes down its middle
          K.ink(ASPH);
          // (before the line further off: what stands on it is not to hide the train's wheels)
          const r = s > 0 ? 21 : 13;
          f(-X, X, TOP + 0.01, r, r + 7.4);
          K.ink(WHITE);
          for (const z of [r + 0.25, r + 7.05]) f(-X, X, TOP + 0.02, z, z + 0.12);
          for (let x = -47.5; x < X; x += 10) f(x, x + 4, TOP + 0.02, r + 3.65, r + 3.8);
        }
        // the slabs' joints, a slab here and there of another year
        K.ink(JOINT);
        for (let z = 30; z < Z1; z += 10) f(-X, sea ? X - 1.8 : X, TOP + 0.01, z - 0.07, z + 0.07);
        if (!sea) for (let x = -40; x <= X; x += 10) f(x - 0.07, x + 0.07, TOP + 0.01, s > 0 ? 28.6 : 20.6, Z1);
        for (let i = 0; i < (sea ? 0 : 9); i++) {
          const a = Math.floor(any(i, s, 1) * 9),
            b = Math.floor(any(i, s, 2) * 9);
          K.ink(i % 3 ? 0x949187 : 0xaaa79d);
          f(-39.9 + a * 10, -30.1 + a * 10, TOP + 0.006 + i * 0.0004, 30.1 + b * 10, 39.9 + b * 10);
        }
      }
      return { len: sea ? 22 : 100 };
    },
  });

  /* ---------- the hall ---------- */
  port('port-terminal', {
    title: 'Ferry terminal',
    liveries: {
      blue: { trim: 0x24527f },
      red: { trim: 0xa8322a },
      green: { trim: 0x2f6e5a },
      yellow: { trim: 0xd0982a },
    },
    budget: 1300,
    len: 60,
    build(K) {
      const H = 5,
        T = 8.6;
      // downstairs glass between piers under a canopy, upstairs the waiting room with one long window
      K.ink(0xcfcbbf).slab(-26, 26, 0, H, -15, 0, { skip: '-y+y' });
      K.ink(WHITE).slab(-27, 27, H, T, -16, 1.4);
      K.ink('trim').slab(-27.3, 27.3, T, T + 0.7, -16.3, 1.7);
      K.ink(0x6a6e72).quadO(
        [-27, T + 0.71, -16],
        [27, T + 0.71, -16],
        [27, T + 0.71, 1.4],
        [-27, T + 0.71, 1.4],
        [0, 1, 0]
      );
      for (let i = 0; i < 10; i++) {
        const x = -23.4 + i * 5.2,
          door = i % 4 === 1;
        K.ink(door ? 'trim' : 0x55595c).rect(x - 2.1, 0, x + 2.1, 3.9, 0.02);
        K.glass(GLASS.room, 0).rect(x - 1.9, door ? 0.1 : 0.5, x - 0.06, 3.7, 0.04);
        K.glass(GLASS.room, 0).rect(x + 0.06, door ? 0.1 : 0.5, x + 1.9, 3.7, 0.04);
      }
      for (let i = 0; i < 13; i++)
        K.glass(GLASS.room, H + 0.9).rect(-25.9 + i * 4, H + 0.9, -22.1 + i * 4, T - 0.6, 1.44);
      // the canopy over the forecourt
      K.ink('trim').slab(-22, 22, 4.1, 4.45, 0, 6.4);
      K.lampInk(0xffe9c0, LAMP.night, 1.5);
      for (let x = -18; x <= 18; x += 6) K.slab(x - 0.8, x + 0.8, 4.05, 4.1, 3, 3.4, { skip: '+y' });
      K.ink(STEEL);
      for (let x = -21; x <= 21; x += 7) K.cyl([x, 0, 5.8], [x, 4.1, 5.8], 0.13, 0.13, 6, false);
      // the tower: a clock over a sign that shows a ship on the waves
      K.ink(WHITE).slab(-23, -17, T, 17, -10, -5, { skip: '-y' });
      K.ink('trim').slab(-23.3, -16.7, 17, 17.6, -10.3, -4.7);
      K.at([-20, 0, -5], () => {
        K.ink(DARK).circ(0, 14.7, 1.55, 0.02, 14);
        K.lampInk(0xf6f0dc, LAMP.night, 0.9).circ(0, 14.7, 1.4, 0.04, 14);
        K.ink(DARK).rect(-0.07, 14.6, 0.07, 15.8, 0.06);
        K.rect(-0.1, 14.63, 0.85, 14.77, 0.06);
        K.ink('trim').rect(-2.4, 9.7, 2.4, 12.6, 0.02);
        K.ink(WHITE).poly(
          [
            [-1.5, 10.6],
            [1.4, 10.6],
            [1.9, 11.25],
            [-1.8, 11.25],
          ],
          0.04
        );
        K.rect(-1.1, 11.3, 0.7, 11.75, 0.04);
        K.rect(-0.5, 11.8, 0, 12.25, 0.04);
        for (let i = 0; i < 4; i++) K.rect(-1.9 + i, 10.1, -1.3 + i, 10.28, 0.04);
      });
      // three flagpoles by the doors, what is on the roof
      K.ink(0xc9c7bf, KIND.metal);
      for (const x of [21.6, 23.9, 26.2]) K.cyl([x, 0, 4], [x, 11, 4], 0.07, 0.04, 5, true);
      for (const [i, x] of [21.6, 23.9, 26.2].entries())
        K.ink(['trim', WHITE, YELLOW][i]).slab(x + 0.06, x + 1.36, 9.5, 10.6, 3.98, 4.02);
      K.ink(0x9aa0a4).slab(2, 6, T + 0.7, T + 2.1, -11, -7, { skip: '-y' });
      K.slab(12, 14.5, T + 0.7, T + 1.8, -9, -6, { skip: '-y' });
      return { len: 60 };
    },
  });

  /* ---------- what lies about ---------- */
  port('port-stuff', {
    title: 'What lies about on a quay',
    variants: ['crates', 'nets', 'drums', 'anchor', 'boat', 'cable'],
    budget: 900,
    len: 14,
    build(K, o) {
      const v = o.variant;
      if (v === 'crates') {
        // timber cases on their pallets, two under a sheet
        for (const [i, [x, z, w, h, d]] of [
          [-4.6, -4, 2.4, 2, 2],
          [-1.7, -4.4, 2, 1.6, 2],
          [-4.4, -1.4, 2, 1.4, 1.6],
          [1.8, -4, 2.8, 2.2, 2.2],
          [4.8, -3.6, 1.8, 1.8, 1.8],
          [2, -1.2, 1.8, 1.2, 1.6],
        ].entries()) {
          K.ink(0x6f5a3c).slab(x - w / 2, x + w / 2, 0, 0.18, z - d / 2, z + d / 2, { skip: '-y' });
          if (i % 3 === 0)
            K.ink(i ? GREEN : 0x3f6a94).slab(
              x - w / 2 - 0.05,
              x + w / 2 + 0.05,
              0.18,
              h,
              z - d / 2 - 0.05,
              z + d / 2 + 0.05,
              { t: [0.12, 0.12] }
            );
          else {
            K.ribs(0xa8865a, 0.3, RIB.y, 0.7).slab(x - w / 2, x + w / 2, 0.18, h, z - d / 2, z + d / 2);
            K.ink(0x8a6c46);
            for (const e of [-1, 1])
              K.slab(
                x + e * (w / 2 - 0.1) - 0.1,
                x + e * (w / 2 - 0.1) + 0.1,
                0.18,
                h + 0.03,
                z - d / 2 - 0.05,
                z + d / 2 + 0.05
              );
          }
        }
      } else if (v === 'nets') {
        // nets drying over a rail, floats on them; the traps in a stack
        K.ink(0x6f5a3c);
        for (const x of [-6, -2.5, 1])
          for (const e of [-1, 1]) bar(K, [x, 0.06, -4 + e * 0.8], [x, 2.1, -4], 0.12, 0.12);
        bar(K, [-6.3, 2.1, -4], [1.3, 2.1, -4], 0.14, 0.14);
        for (const [i, x] of [-5.8, -3.8, -1.4, -0.2].entries()) {
          K.ink([0x2f6a5a, 0x3a5f7a, 0x2f6a5a, 0xa8663a][i]);
          const w = i === 3 ? 1.1 : 1.8;
          K.slab(x, x + w, 0.35, 2.2, -4.35, -3.65, { t: [0.05, 0.28] });
        }
        for (let i = 0; i < 7; i++)
          K.ink(i % 2 ? 0xe07a2a : 0xe9e6dc).cyl(
            [-5.6 + i * 1.05, 0.5, -3.55],
            [-5.6 + i * 1.05, 0.85, -3.55],
            0.2,
            0.2,
            6,
            true
          );
        for (let i = 0; i < 6; i++) {
          const x = 3 + (i % 3) * 1.3 + (i > 2 ? 0.3 : 0),
            y = i > 2 ? 0.75 : 0;
          K.ribs(0x8a7a5a, 0.18, RIB.y, 1).slab(x, x + 1.15, y, y + 0.7, -4.4, -3.2, { t: [0.1, 0.1] });
        }
        K.ink(0xb9a274).cyl([4.6, 0, -1.2], [4.6, 0.35, -1.2], 0.75, 0.7, 10, true);
      } else if (v === 'drums') {
        const c = [0x2f5a94, RED, 0x5d6468, 0xc08a2e];
        for (let i = 0; i < 14; i++) {
          const x = -5 + (i % 7) * 0.72 + (i > 6 ? 0.36 : 0),
            z = -2.4 - (i > 6 ? 0.66 : 0);
          K.ink(c[Math.floor(any(i, 3) * 4)]).cyl([x, 0, z], [x, 0.9, z], 0.3, 0.3, 8, true);
        }
        // a hand cart, a winch on its bed with the rope on it
        K.ink(YELLOW).slab(1.2, 3.4, 0.35, 0.5, -3, -1.8);
        K.ink(DARK, KIND.dark);
        for (const x of [1.6, 3])
          for (const z of [-3, -1.8]) K.cyl([x, 0.18, z - 0.06], [x, 0.18, z + 0.06], 0.18, 0.18, 7, true);
        K.ink(YELLOW);
        bar(K, [1.2, 0.45, -2.4], [0.4, 1.2, -2.4], 0.06, 0.06);
        K.ink(GREEN).slab(4.4, 6.8, 0, 0.4, -3.6, -1.6, { skip: '-y' });
        for (const z of [-3.4, -1.8]) K.slab(5.2, 6, 0.4, 1.5, z - 0.08, z + 0.08);
        K.ribs(0xb9a274, 0.12, RIB.x, 1).cyl([5.6, 1.05, -3.3], [5.6, 1.05, -1.9], 0.55, 0.55, 10, false);
      } else if (v === 'cable') {
        // reels of cable on their sides, coils of rope
        for (const [i, [x, r]] of [
          [-4.6, 1.3],
          [-1.4, 1.5],
          [1.7, 1.1],
        ].entries()) {
          K.ink(0x9a7a4e);
          for (const z of [-3.6, -2.2]) K.cyl([x, r, z - 0.07], [x, r, z + 0.07], r, r, 14, true);
          K.ribs([DARK, 0x2f5a94, DARK][i], 0.12, RIB.x, 1).cyl(
            [x, r, -3.55],
            [x, r, -2.25],
            r * 0.72,
            r * 0.72,
            12,
            false
          );
        }
        for (const [x, z, r] of [
          [4.4, -3.2, 0.9],
          [5.6, -1.6, 0.7],
          [3.6, -1.4, 0.6],
        ]) {
          K.ink(0xb9a274).cyl([x, 0, z], [x, 0.4, z], r, r * 0.95, 11, true);
          K.ink(0x6f5a3c).cyl([x, 0.4, z], [x, 0.42, z], r * 0.4, r * 0.4, 9, true);
        }
      } else if (v === 'boat') {
        // a yacht laid up on her keel between props, her bottom red: the bow raked, the mast standing (the user,
        // 2026-12-23: a launch on trestles looked like a narrow pick-up)
        const n = 9,
          rows = [0, 0.38, 0.72, 1], // from the gunwale down: how far in the side is there
          ring = i => {
            const u = i / n,
              w = 1.35 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * u)), 0.62) * (u > 0.97 ? 0.12 : 1),
              top = 2.35 + 0.55 * u * u + 0.12 * (1 - u) * (1 - u),
              bot =
                1.0 +
                1.35 * Math.pow(Math.max(0, u - 0.45) / 0.55, 2.2) +
                0.5 * Math.pow(Math.max(0, 0.25 - u) / 0.25, 1.5);
            return rows.map(q => [-4.2 + 8.6 * u, lerp(top, bot, q), w * Math.sqrt(1 - Math.pow(q, 2.6))]);
          },
          R = Array.from({ length: n + 1 }, (_, i) => ring(i)),
          at = ([x, y, z], s) => [x, y, -2.5 + s * z];
        for (const s of [-1, 1])
          for (let i = 0; i < n; i++)
            for (let k = 0; k < 3; k++) {
              K.ink([0xf0ede4, 0x8f2a24, 0x7f2620][k]);
              const [a, b, c, d] = [R[i][k], R[i + 1][k], R[i + 1][k + 1], R[i][k + 1]].map(p => at(p, s));
              K.quadO(a, b, c, d, [0, k ? -0.4 : 0, s]);
            }
        for (let i = 0; i < n; i++)
          K.ink(0xa8865a).quadO(at(R[i][0], -1), at(R[i + 1][0], -1), at(R[i + 1][0], 1), at(R[i][0], 1), [0, 1, 0]);
        K.ink(0xf0ede4).quadO(at(R[0][0], -1), at(R[0][0], 1), at(R[0][2], 1), at(R[0][2], -1), [-1, 0, 0]);
        K.ink(0x7f2620).slab(-0.9, 1, 0.12, 1.1, -2.62, -2.38, { t: [0.25, 0] });
        K.slab(-3.7, -3.1, 0.7, 1.7, -2.55, -2.45);
        K.ink(WHITE).slab(-1.6, 1.3, 2.45, 3.0, -3.2, -1.8, { t: [0.4, 0.15], skip: '-y' });
        K.glass(GLASS.dark, 2.6).slab(-1.25, 0.95, 2.62, 2.84, -3.13, -1.87, { t: [0.12, 0.05], skip: '-y+y' });
        K.ink(0xc9c5ba, KIND.metal).cyl([0.9, 2.5, -2.5], [0.9, 10.6, -2.5], 0.07, 0.05, 5, true);
        bar(K, [0.9, 3.6, -2.5], [-3.2, 3.45, -2.5], 0.09, 0.09);
        K.ink(0x2f5a94).slab(-3, 0.7, 3.55, 3.8, -2.62, -2.38);
        for (const [a, b] of [
          [4.3, 2.95],
          [-4.1, 2.5],
        ])
          K.ink(DARK, KIND.metal).cyl([0.9, 10.5, -2.5], [a, b, -2.5], 0.02, 0.02, 3, false);
        // the props, the blocks under her keel, a ladder, the pots of paint
        K.ink(0x6f5a3c);
        for (const x of [-2.4, 0, 2.2])
          for (const s of [-1, 1]) bar(K, [x, 0.06, -2.5 + s * 1.9], [x, 1.75, -2.5 + s * 1.12], 0.1, 0.1);
        K.slab(-0.9, -0.5, 0, 0.14, -2.9, -2.1, { skip: '-y' }).slab(0.5, 0.9, 0, 0.14, -2.9, -2.1, { skip: '-y' });
        K.ink(0x9aa0a4)
          .cyl([5, 0, -2], [5, 0.35, -2], 0.18, 0.2, 7, true)
          .cyl([5.6, 0, -2.5], [5.6, 0.35, -2.5], 0.18, 0.2, 7, true);
      } else {
        // an old anchor on its stone, a chain round it on low posts
        K.ink(COPE).slab(-2.6, 2.6, 0, 0.35, -5, -1, { skip: '-y' });
        K.ink(0x8f8a7c).slab(-1.5, 1.5, 0.35, 0.95, -3.7, -2.3, { t: [0.15, 0.15], skip: '-y' });
        K.ink(DARK);
        bar(K, [0, 0.95, -3], [0, 3.5, -3], 0.26, 0.26);
        bar(K, [-0.95, 3, -3], [0.95, 3, -3], 0.16, 0.16);
        for (const s of [-1, 1]) {
          bar(K, [0, 1.05, -3], [s * 0.95, 1.4, -3], 0.26, 0.24);
          bar(K, [s * 0.95, 1.4, -3], [s * 1.35, 2.15, -3], 0.24, 0.2);
          K.slab(s * 1.3 - 0.22, s * 1.3 + 0.22, 1.75, 2.2, -3.3, -2.7);
        }
        K.cyl([0, 3.72, -3.05], [0, 3.72, -2.95], 0.26, 0.26, 8, true);
        const P = [
          [-2.4, -1.2],
          [0, -1.2],
          [2.4, -1.2],
          [2.4, -4.8],
          [0, -4.8],
          [-2.4, -4.8],
        ];
        for (const [i, [x, z]] of P.entries()) {
          K.ink(WHITE).cyl([x, 0.35, z], [x, 1.1, z], 0.09, 0.09, 6, true);
          const [a, b] = P[(i + 1) % 6];
          K.ink(DARK);
          bar(K, [x, 0.95, z], [(x + a) / 2, 0.72, (z + b) / 2], 0.05, 0.05);
          bar(K, [(x + a) / 2, 0.72, (z + b) / 2], [a, 0.95, b], 0.05, 0.05);
        }
      }
      return { len: 14 };
    },
  });

  /* ---------- lamps ---------- */
  port('port-lamp', {
    title: 'Lamp on the quay',
    variants: ['low', 'high'],
    budget: 160,
    len: 3,
    build(K, o) {
      // (a stout post with two arms: `low` by the road, `high` further off — neither hides the train)
      const h = o.variant === 'low' ? 4.6 : 8;
      K.ink(COPE).slab(-0.3, 0.3, 0, 0.35, -0.3, 0.3, { skip: '-y' });
      K.ink(STEEL).cyl([0, 0.35, 0], [0, h, 0], 0.09, 0.06, 6, false);
      bar(K, [-1.1, h, 0], [1.1, h, 0], 0.07, 0.07);
      for (const s of [-1, 1]) {
        K.ink(DARK).slab(s * 1.1 - 0.35, s * 1.1 + 0.35, h - 0.02, h + 0.12, -0.16, 0.16);
        K.lampInk(0xffe9c0, LAMP.night, 1.8).slab(s * 1.1 - 0.28, s * 1.1 + 0.28, h - 0.08, h - 0.02, -0.12, 0.12, {
          skip: '+y',
        });
      }
      return { len: 3 };
    },
  });

  /* ---------- a border on the quay ---------- */
  /* the cars' control: a roof over the road's two lanes (z ±3.7, the road along x), a booth to each, a barrier; the
     zone's fence goes on from its ends. `out` / `in`: which lane is let through */
  port('port-control', {
    title: 'Passport control on the road',
    variants: ['out', 'in'],
    budget: 900,
    len: 14,
    build(K, o) {
      K.ink(WHITE).slab(-5, 5, 3.9, 4.35, -5.6, 5.4);
      K.ink(0x24527f).slab(-5.06, 5.06, 4.02, 4.2, -5.66, 5.46);
      K.lampInk(0xffe9c0, LAMP.night, 1.6);
      for (const x of [-3, 3])
        for (const z of [-1.9, 1.7]) K.slab(x - 0.9, x + 0.9, 3.84, 3.9, z - 0.15, z + 0.15, { skip: '+y' });
      K.ink(STEEL);
      for (const x of [-4.2, 4.2]) for (const z of [-5.2, 5]) K.cyl([x, 0, z], [x, 3.9, z], 0.14, 0.14, 6, false);
      // the islands: a booth on each side of the road
      for (const [z, s] of [
        [-4.6, 1],
        [4.4, -1],
      ]) {
        K.ink(COPE).slab(-3, 3, 0, 0.18, z - 0.8, z + 0.8, { skip: '-y' });
        K.ink(0xe2ddd0).slab(-1.4, 1.4, 0.18, 1.1, z - 0.65, z + 0.65, { skip: '-y' });
        K.glass(GLASS.room, 1.1).slab(-1.38, 1.38, 1.1, 2.25, z - 0.63, z + 0.63, { skip: '-y+y' });
        K.ink(0x24527f).slab(-1.55, 1.55, 2.25, 2.45, z - 0.8, z + 0.8);
        // its barrier across the lane
        const up = (o.variant === 'out') === s < 0;
        K.ink(DARK).slab(2.2, 2.6, 0.18, 1.15, z + s * 0.45 - 0.18, z + s * 0.45 + 0.18, { skip: '-y' });
        for (let k = 0; k < 6; k++) {
          const at = q =>
            up ? [2.4, 1.05 + q * 0.62, z + s * (0.5 + q * 0.06)] : [2.4, 1.05, z + s * (0.5 + q * 0.62)];
          K.ink(k % 2 ? WHITE : 0xc8281e);
          bar(K, at(k), at(k + 1), 0.1, 0.1);
        }
        K.lampInk(up ? 0x4aff9a : 0xff4a2a, LAMP.night, 2.4).slab(-0.3, 0.3, 4.35, 4.75, z - 0.1, z + 0.1);
      }
      // the fence between it and the platforms, and on toward the camera
      K.ink(0x3f6b52);
      for (const [a, b] of [
        [-11.5, -5.6],
        [5.4, 9],
      ]) {
        const n = Math.round((b - a) / 2);
        for (let k = 0; k <= n; k++) K.cyl([0, 0, lerp(a, b, k / n)], [0, 1.9, lerp(a, b, k / n)], 0.03, 0.03, 4, true);
        for (let j = 0; j < 7; j++) K.cyl([0, 0.2 + j * 0.27, a], [0, 0.2 + j * 0.27, b], 0.012, 0.012, 3, false);
      }
      return { len: 14 };
    },
  });
  port('port-patrol', {
    title: 'Border guards’ launch',
    budget: 700,
    len: 19,
    under: 1.4,
    build(K) {
      WORKS.hull(K, 17, 2.3, 1.2, 1.5, 0x8d979e, 0.4, 0.1, 0.9);
      K.ink(0x55606a).slab(-7.6, 3.6, 1.48, 1.62, -2, 2);
      // a slanting band on her bow, both sides
      for (const s of [-1, 1])
        for (const [i, c] of [0x24527f, 0xc8281e].entries()) {
          const x = 1.2 - i * 1.15;
          K.ink(c).quadO(
            [x, 0.05, s * 2.34],
            [x + 0.75, 0.05, s * 2.34],
            [x + 1.35, 1.42, s * 2.34],
            [x + 0.6, 1.42, s * 2.34],
            [0, 0, s]
          );
        }
      K.ink(WHITE).slab(-4.6, 1.6, 1.6, 2.7, -1.6, 1.6, { t: [0.15, 0.05] });
      K.glass(GLASS.room, 2.7).slab(-3.2, 1.5, 2.7, 3.6, -1.5, 1.5, { t: [0.45, 0.12], skip: '-y+y' });
      K.ink(WHITE).slab(-2.9, 1, 3.6, 3.75, -1.5, 1.5);
      K.ink(DARK).cyl([-2, 3.75, 0], [-2, 6.6, 0], 0.07, 0.05, 5, true);
      K.slab(-2.1, -1.9, 5.4, 5.6, -0.9, 0.9);
      K.lampInk(0x4a8aff, LAMP.night, 2.4).slab(-0.3, 0.1, 3.75, 4.0, -0.4, 0.4);
      K.ink(DARK);
      for (const s of [-1, 1]) {
        bar(K, [2.6, 2.5, s * 1.7], [7.4, 3.05, s * 0.5], 0.05, 0.05);
        for (const [x, y, z] of [
          [2.6, 1.55, 1.7],
          [5, 1.85, 1.1],
          [7.3, 2.2, 0.5],
        ])
          bar(K, [x, y, s * z], [x, y + 0.88, s * z], 0.05, 0.05);
      }
      return { len: 19 };
    },
  });

  /* ---------- the breakwater ---------- */
  /* its section: [z, y] from the harbour's foot over the top to the sea's */
  const BANK = [
    [10.5, BOT],
    [7.4, -8.6],
    [4.8, -3.6],
    [2.6, 0.4],
  ];
  port('port-mole', {
    title: 'Breakwater, 50 m',
    budget: 700,
    len: 50,
    under: 14.4,
    over: 0.4,
    build(K) {
      const n = 13;
      // stones: a net of points pushed about, but at the ends, where the next piece goes on
      for (const s of [-1, 1]) {
        const at = (i, k) => {
          const [z, y] = BANK[k],
            m = i > 0 && i < n && k < 3 ? 1 : 0;
          return [
            -25 + (50 * i) / n + m * 1.5 * (any(i, k, s) - 0.5),
            y + m * 1.5 * (any(i, k, s + 5) - 0.5),
            s * (z + m * 1.7 * (any(i, k, s + 9) - 0.5)),
          ];
        };
        for (let k = 0; k < 3; k++)
          for (let i = 0; i < n; i++) {
            K.ink(KIT.shade(STONE, (k < 1 ? 0.62 : 0.86) + 0.26 * any(i, k, s + 3)));
            const [a, b, c, d] = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)],
              // (the triangles' own normals: a stone's faces)
              tri = (p, q, r) => (s > 0 ? K.tri(p, q, r) : K.tri(p, r, q));
            tri(a, b, c);
            tri(a, c, d);
          }
      }
      K.ink(COPE).slab(-25, 25, 0.2, 1.1, -2.7, 2.7, { skip: '-y-x+x' });
      K.ink(CONC).slab(-25, 25, 1.1, 2.1, -2.7, -2, { skip: '-y-x+x' });
      for (const x of [-12.5, 12.5]) {
        K.ink(STEEL).cyl([x, 1.1, -1.7], [x, 6, -1.7], 0.09, 0.06, 6, false);
        bar(K, [x, 6, -1.7], [x, 6.15, -0.8], 0.07, 0.07);
        K.lampInk(0xffe9c0, LAMP.night, 2.2).slab(x - 0.2, x + 0.2, 6.02, 6.14, -0.9, -0.3);
      }
      K.ink(JOINT);
      for (let x = -20; x <= 20; x += 10) K.slab(x - 0.06, x + 0.06, 1.1, 1.12, -2, 2.7, { skip: '-y' });
      return { len: 50 };
    },
  });
  port('port-light', {
    title: 'The breakwater’s end and its light',
    variants: ['red', 'green'],
    budget: 700,
    len: 22,
    under: 13.6,
    over: 1,
    build(K, o) {
      const col = o.variant === 'red' ? RED : GREEN;
      // (joined on at x = 0)
      turned(
        K,
        0,
        0,
        BOT,
        [
          [11, 0],
          [8.4, 5],
          [6.6, 10],
          [5.2, 14],
        ],
        11,
        KIT.shade(STONE, 0.86),
        { facet: true }
      );
      turned(
        K,
        0,
        0,
        0.2,
        [
          [4.8, 0],
          [4.8, 1.1],
        ],
        12,
        COPE,
        { facet: true, caps: 'both' }
      );
      const y = 1.3,
        bands = [WHITE, col, WHITE, col];
      bands.forEach((c, k) =>
        turned(
          K,
          0,
          0,
          y + k * 2.6,
          [
            [1.7 - k * 0.16, 0],
            [1.54 - k * 0.16, 2.6],
          ],
          12,
          c,
          { caps: 'none' }
        )
      );
      K.ink(DARK).cyl([0, 11.7, 0], [0, 11.95, 0], 1.75, 1.75, 12, true);
      for (let i = 0; i < 8; i++) {
        const a = ((i + 0.5) / 8) * TAU,
          b = ((i + 1.5) / 8) * TAU,
          p = [1.65 * Math.cos(a), 1.65 * Math.sin(a)],
          q = [1.65 * Math.cos(b), 1.65 * Math.sin(b)];
        bar(K, [p[0], 11.95, p[1]], [p[0], 12.95, p[1]], 0.05, 0.05);
        bar(K, [p[0], 12.95, p[1]], [q[0], 12.95, q[1]], 0.05, 0.05);
      }
      K.lampInk(o.variant === 'red' ? 0xff5a3a : 0x5affa0, LAMP.night, 3).cyl(
        [0, 11.95, 0],
        [0, 13.5, 0],
        0.75,
        0.75,
        9,
        false
      );
      turned(
        K,
        0,
        0,
        13.5,
        [
          [1.05, 0],
          [0.7, 0.55],
          [0.08, 0.9],
          [0.05, 1.7],
        ],
        10,
        col,
        { caps: 'both' }
      );
      K.ink(0x5d6468).rect(-0.45, y, 0.45, y + 2, 1.72);
      return { len: 22 };
    },
  });

  /* ---------- what floats ---------- */
  port('port-pontoon', {
    title: 'Landing stage, its stair from the quay',
    budget: 900,
    len: 46,
    under: 4.6,
    over: 1,
    build(K) {
      const D = 0.75;
      K.ribs(0x8a7a62, 0.3, RIB.x, 0.6).slab(-14, 22, D - 0.2, D, -1.5, 1.5);
      K.ink(0x55595c);
      for (let x = -12; x <= 20; x += 8) K.slab(x - 1.6, x + 1.6, -0.5, D - 0.2, -1.3, 1.3);
      // the piles it rides up and down on
      K.ink(0x4a3c30);
      for (let x = -10; x <= 20; x += 10) K.cyl([x, -4.5, -1.8], [x, 3.4, -1.8], 0.2, 0.2, 7, true);
      K.ink(WHITE);
      for (let x = -10; x <= 20; x += 10) K.cyl([x, 3.4, -1.8], [x, 3.6, -1.8], 0.24, 0.1, 7, true);
      // cleats, boxes, two lamps low down
      K.ink(DARK);
      for (let x = -7; x < 21; x += 4) K.slab(x - 0.25, x + 0.25, D, D + 0.16, 1.15, 1.35, { skip: '-y' });
      K.ink(WHITE)
        .slab(4, 5.2, D, D + 0.6, -1.3, -0.7, { skip: '-y' })
        .slab(14, 15.2, D, D + 0.6, -1.3, -0.7, { skip: '-y' });
      for (const x of [0, 18]) {
        K.ink(STEEL).cyl([x, D, -1.2], [x, D + 2.2, -1.2], 0.05, 0.05, 5, false);
        K.lampInk(0xffe9c0, LAMP.night, 2).slab(x - 0.16, x + 0.16, D + 2.2, D + 2.45, -1.36, -1.04);
      }
      // the stair up to the quay's edge, its rails
      const n = 22,
        a = [-24, WL + 0.1],
        b = [-9.5, D];
      K.ink(STEEL);
      for (const z of [-0.75, 0.75]) bar(K, [a[0], a[1] - 0.2, z], [b[0], b[1] + 0.05, z], 0.1, 0.32);
      K.ink(0x8a9094);
      for (let i = 1; i < n; i++) {
        const u = i / n,
          x = lerp(a[0], b[0], u),
          y = lerp(a[1], b[1], u);
        K.slab(x - 0.26, x + 0.26, y - 0.05, y, -0.72, 0.72);
      }
      K.ink(WHITE);
      for (const z of [-0.75, 0.75]) {
        bar(K, [a[0], a[1] + 0.95, z], [b[0], b[1] + 1, z], 0.06, 0.06);
        for (let i = 0; i <= 6; i++) {
          const x = lerp(a[0], b[0], i / 6),
            y = lerp(a[1], b[1], i / 6);
          bar(K, [x, y, z], [x, y + 0.98, z], 0.05, 0.05);
        }
      }
      return { len: 46 };
    },
  });
  port('port-buoy', {
    title: 'Buoy',
    variants: ['red', 'green'],
    budget: 320,
    len: 3,
    under: 1.2,
    build(K, o) {
      const col = o.variant === 'red' ? RED : GREEN;
      turned(
        K,
        0,
        0,
        -1,
        [
          [0.9, 0],
          [1.3, 0.8],
          [1.3, 1.5],
          [0.5, 1.8],
        ],
        10,
        col,
        { caps: 'both' }
      );
      K.ink(col);
      for (let i = 0; i < 4; i++) {
        const a = ((i + 0.5) / 4) * TAU;
        bar(
          K,
          [0.75 * Math.cos(a), 0.8, 0.75 * Math.sin(a)],
          [0.25 * Math.cos(a), 3.4, 0.25 * Math.sin(a)],
          0.08,
          0.08
        );
      }
      if (o.variant === 'red') K.slab(-0.42, 0.42, 2.1, 2.9, -0.42, 0.42);
      else
        turned(
          K,
          0,
          0,
          2,
          [
            [0.55, 0],
            [0.06, 1],
          ],
          8,
          col,
          { caps: 'both' }
        );
      K.ink(DARK).cyl([0, 3.35, 0], [0, 3.5, 0], 0.34, 0.34, 8, true);
      K.lampInk(o.variant === 'red' ? 0xff4a2a : 0x4aff9a, LAMP.night, 2.6).cyl(
        [0, 3.5, 0],
        [0, 3.8, 0],
        0.15,
        0.12,
        7,
        true
      );
      return { len: 3 };
    },
  });
})();
