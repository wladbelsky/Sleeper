'use strict';
/* Passenger cars of the Indian theme (see js/stock-indian.js for the theme), one builder: the general coach (its
   doors stand open), the sleeper (bars across every window), the air-conditioned coach
   (sealed, tinted), the pantry car, the guard's and luggage van with the cross of a train's last vehicle on its end. */
(() => {
  const G = IND.G,
    GASKET = 0x1c1d1f;
  /* `art1`, `art2`: the two ribbons that wave along the foot of a side; `art3`: the slashes through the window belt
     at its ends. A plain livery gives them the colours of what they lie on, and they are gone. */
  const plain = (body, belt, band, roof = 0x9a9d9a) => ({
    body,
    belt,
    band,
    art1: body,
    art2: body,
    art3: belt,
    roof,
    frame: 0x26282a,
    trim: 0xc8cacb,
  });
  const LIVERIES = {
    wave: { ...plain(0x2456a6, 0x2456a6, 0xf2f2ec), art1: 0xf0861c, art2: 0x58b04a, art3: 0xf0861c },
    sun: { ...plain(0xf2c81c, 0xf2c81c, 0x2f7a4a), art1: 0x58b04a, art2: 0x2f7a4a, art3: 0x58b04a },
    fire: { ...plain(0xe2701c, 0xece4c8, 0x7a2d1c), art1: 0xf2c81c, art2: 0x7a2d1c, art3: 0xe2701c },
    blue: plain(0x2f4f8f, 0x8fbde6, 0xe6c84a),
    maroon: plain(0x6e2a22, 0x6e2a22, 0xe6c84a, 0x8a8d8a),
    red: plain(0xb9302a, 0xe6dcc0, 0xb9302a),
  };

  const X = 10.67,
    hw = 1.6,
    Y = { f: 1.22, sole: 1.44, b0: 2.08, b1: 2.18, w1: 3.06, cant: 3.3, top: 3.94 };
  const row = (n, pitch, w, { x = 0, ...o } = {}) =>
    Array.from({ length: n }, (_, k) => ({ x: x + (k - (n - 1) / 2) * pitch, w, ...o }));
  /* o: win(s) → the windows [{ x, w, y0, y1, mode, bars, tint }]; open: the doors stand open (else they are shut,
     and slide when asked); ends: which ends have doors; side(K, s, doors); tail: the cross of
     the last vehicle on the end at −X; roof(K, ring); under(K) */
  function coach(K, o) {
    const ring = K.section({
        hw,
        y0: Y.f,
        y1: Y.cant,
        y2: Y.top,
        ys: [Y.sole, Y.b0, Y.b1, Y.w1],
        n: 6,
        pow: 2.1,
        tumble: 0.06,
        tumbleY: Y.sole,
      }),
      doors = [];
    PARTS.hood(K, ring, -X, X, (z, end) => {
      if (z === 'roof') K.ribs('roof', 0.7, RIB.x, 0.3);
      else if (z === 'floor' || z === 0) K.ink('frame');
      else if (end) K.ink('body*0.9');
      else if (z === 2) K.ink('band');
      else if (z === 3) K.ink('belt');
      else K.ink('body');
    });
    for (const s of [-1, 1])
      K.side(s, hw, () => {
        /* the livery's drawing: two ribbons waving along the foot of the side, a pair of slashes through the window
           belt toward each end */
        const NW = 30,
          wave = (x, k) => (k ? 1.7 - 0.13 * Math.sin(x * 0.56 + 0.9) : 1.77 + 0.15 * Math.sin(x * 0.56)),
          half = [0.085, 0.06];
        for (const k of [0, 1]) {
          K.ink(k ? 'art2' : 'art1');
          for (let i = 0; i < NW; i++) {
            const x0 = -8.7 + (17.4 * i) / NW,
              x1 = -8.7 + (17.4 * (i + 1)) / NW,
              off = 0.007 + k * 0.002;
            K.quad(
              [x0, wave(x0, k) - half[k], off],
              [x1, wave(x1, k) - half[k], off],
              [x1, wave(x1, k) + half[k], off],
              [x0, wave(x0, k) + half[k], off]
            );
          }
        }
        K.ink('art3');
        for (const e of [-1, 1])
          for (const [x, w] of [
            [6.2, 0.5],
            [7.0, 0.22],
          ]) {
            const a = e * x - w / 2,
              lean = e * 0.5;
            K.poly(
              [
                [a, Y.b1],
                [a + w, Y.b1],
                [a + w + lean, Y.w1],
                [a + lean, Y.w1],
              ],
              0.007
            );
          }
        for (const w of o.win(s)) {
          const a = w.x - w.w / 2,
            c = w.x + w.w / 2,
            y0 = w.y0 ?? 2.32,
            y1 = w.y1 ?? 2.94;
          K.pane(a, y0, c, y1, { mode: w.mode, r: 0.05, frame: GASKET, fw: 0.03, off: 0.013, tint: w.tint });
          // an open window: a visor against the rain over it, now and then its louvred shutter half down, the bars
          if (w.bars) {
            K.ink('body*0.8').slab(a - 0.05, c + 0.05, y1 + 0.04, y1 + 0.075, 0, 0.075);
            if (K.rnd() < 0.36)
              K.ribs('body*0.9', 0.055, RIB.y, 1).rect(a, y0 + (y1 - y0) * (0.4 + 0.2 * K.rnd()), c, y1, 0.024);
            K.ink(0x3a3c3e, KIND.metal);
            for (let k = 1; k <= 3; k++)
              K.rect(a, y0 + ((y1 - y0) * k) / 4 - 0.012, c, y0 + ((y1 - y0) * k) / 4 + 0.012, 0.03);
          }
        }
        for (const e of o.ends || [-1, 1]) {
          const a = e > 0 ? 8.9 : -9.7,
            c = a + 0.8;
          K.glass(GLASS.doorway, Y.sole).rect(a, Y.sole + 0.02, c, 3.2, 0.008);
          // the steps under the door, a rail each side of it
          K.ink('frame')
            .slab(a - 0.06, c + 0.06, 0.96, 1.02, -0.2, 0.06)
            .slab(a - 0.06, c + 0.06, 0.56, 0.62, -0.1, 0.1);
          K.ink('trim', KIND.metal);
          PARTS.grab(K, a - 0.1, Y.sole + 0.3, Y.sole + 1.4);
          PARTS.grab(K, c + 0.1, Y.sole + 0.3, Y.sole + 1.4);
          if (!o.open) {
            const b = K.bone('door', [0, 0, 0]);
            doors.push({ b, dx: e > 0 ? -0.84 : 0.84, dz: s * 0.05 });
            K.rig(b, () => {
              K.ink('body*0.96').rect(a, Y.sole + 0.02, c, 3.2, 0.02);
              K.ink('belt').rect(a, Y.b1, c, Y.w1, 0.022);
              K.pane(a + 0.16, 2.4, c - 0.16, 2.9, {
                mode: GLASS.vestibule,
                r: 0.05,
                frame: GASKET,
                fw: 0.025,
                off: 0.024,
                tint: 0x06090c,
              });
            });
          }
        }
        if (o.side) o.side(K, s, doors);
        K.ink('band').greek(-0.9, 2.0, 1.2, 0.07, 1, 0.012);
      });
    for (const s of [-1, 1]) {
      if (s < 0 && o.tail)
        K.end(-1, X, () => {
          // the last vehicle: a cross on its end, the lamp, the guard's window
          K.ink('band')
            .poly(
              [
                [-0.62, 1.4],
                [-0.5, 1.28],
                [0.62, 2.3],
                [0.5, 2.42],
              ],
              0.012
            )
            .poly(
              [
                [-0.5, 2.42],
                [-0.62, 2.3],
                [0.5, 1.28],
                [0.62, 1.4],
              ],
              0.014
            );
          K.lamp(1.1, 1.66, 0.085, 0xff2a1a, LAMP.rr, 1);
          K.pane(-0.9, 2.56, -0.3, 3.04, { mode: GLASS.cab, r: 0.05, frame: GASKET, fw: 0.03 });
          K.pane(0.3, 2.56, 0.9, 3.04, { mode: GLASS.cab, r: 0.05, frame: GASKET, fw: 0.03 });
        });
      else
        K.end(s, X, () => {
          K.ink(0x121416, KIND.dark).rect(-0.42, 1.46, 0.42, 3.2, 0.01);
          K.ink(0x1c1c1d, KIND.dark);
          K.slab(-0.64, -0.44, 1.38, 3.3, 0, 0.3)
            .slab(0.44, 0.64, 1.38, 3.3, 0, 0.3)
            .slab(-0.64, 0.64, 3.16, 3.36, 0, 0.3);
          K.lamp(-1.15, 1.9, 0.07, 0xff2a1a, s > 0 ? LAMP.fr : LAMP.rr, 1);
          K.lamp(1.15, 1.9, 0.07, 0xff2a1a, s > 0 ? LAMP.fr : LAMP.rr, 1);
        });
      IND.end(K, s, X, 'frame', 0.9, Y.f);
    }
    if (o.roof) o.roof(K, ring);
    // under the floor: battery boxes, the dynamo's gear, an air tank
    K.ink('frame');
    K.sym(() => K.slab(-3.6, -1.4, 0.56, Y.f, 0.6, 1.4).slab(1.2, 2.6, 0.62, Y.f, 0.6, 1.4));
    K.ink(0x2c2e30);
    PARTS.tank(K, -1.0, 0.8, 0.86, 0, 0.22);
    if (o.under) o.under(K);
    PARTS.bogiePass(K, -7.39, G);
    PARTS.bogiePass(K, 7.39, G);
    const CP = X + IND.BUF;
    return {
      couplers: [-CP, CP],
      bogies: [-7.39, 7.39],
      pose(b, st) {
        for (const d of doors) {
          b[d.b].z = d.dz * Math.min(1, st.doors * 4);
          b[d.b].x = d.dx * Math.max(0, (st.doors - 0.2) / 0.8);
        }
      },
    };
  }
  /* two rows of ventilators, one along each edge of the roof */
  const vents = (K, ring, n) => {
    K.ink('roof*0.8');
    const y = ring.roofY(0.8);
    for (let k = 0; k < n; k++) {
      const x = (k - (n - 1) / 2) * (17 / n);
      K.sym(() => K.cyl([x, y - 0.05, 0.8], [x, y + 0.13, 0.8], 0.17, 0.12, 7, true));
    }
  };
  const lav = x => ({ x, w: 0.46, y0: 2.6, mode: GLASS.frosted });

  STOCK.def('ind-general', {
    theme: 'indian',
    kind: 'pass',
    title: 'General coach',
    gauge: G,
    liveries: LIVERIES,
    build: K =>
      coach(K, {
        open: true,
        win: () => [...row(13, 1.22, 0.78, { bars: true }), lav(-8.3), lav(8.3)],
        roof: (K, ring) => vents(K, ring, 9),
      }),
  });
  STOCK.def('ind-sleeper', {
    theme: 'indian',
    kind: 'pass',
    title: 'Sleeper coach',
    gauge: G,
    liveries: LIVERIES,
    build: K =>
      coach(K, {
        open: true,
        // the bays' windows along one side, the side berths' pairs along the other
        win: s => [
          ...(s > 0 ? row(9, 1.78, 1.0, { bars: true }) : row(18, 0.89, 0.6, { bars: true })),
          lav(-8.3),
          lav(8.3),
        ],
        roof: (K, ring) => vents(K, ring, 7),
      }),
  });
  STOCK.def('ind-ac', {
    theme: 'indian',
    kind: 'pass',
    title: 'Air-conditioned coach',
    gauge: G,
    liveries: LIVERIES,
    build: K =>
      coach(K, {
        win: () => row(9, 1.82, 1.36, { y0: 2.3, y1: 2.98, tint: 0x06090c }),
        // the coolers hang under the floor
        under(K) {
          K.ribs(0x3a3c3e, 0.12, RIB.x, 1);
          K.sym(() => K.slab(3.2, 5.4, 0.42, Y.f, 0.5, 1.42).slab(-5.8, -4.0, 0.42, Y.f, 0.5, 1.42));
        },
      }),
  });
  STOCK.def('ind-pantry', {
    theme: 'indian',
    kind: 'pass',
    title: 'Pantry car',
    gauge: G,
    liveries: LIVERIES,
    build: K =>
      coach(K, {
        ends: [1],
        win: s =>
          s > 0
            ? [...row(4, 2.0, 0.7, { x: -3.0, bars: true }), ...row(2, 1.6, 0.7, { x: 5.4, bars: true })]
            : row(6, 2.4, 1.0, { x: -1.0, bars: true }),
        side(K, s) {
          // the kitchen's shutters, where the stores come in
          if (s > 0) {
            K.ribs('body*0.86', 0.09, RIB.y, 1).rect(1.2, 2.3, 3.4, 3.0, 0.012);
            K.ink('frame').rect(1.14, 2.24, 3.46, 2.3, 0.014);
          }
        },
        roof(K) {
          K.ink('roof*0.8');
          for (const x of [-4.0, -2.0, 0, 2.0])
            K.cyl([x, Y.top - 0.05, 0.4], [x, Y.top + 0.24, 0.4], 0.17, 0.17, 8, true);
          K.ink(0x242424).cyl([3.4, Y.top - 0.05, -0.4], [3.4, Y.top + 0.34, -0.4], 0.1, 0.12, 8, true);
        },
      }),
  });
  STOCK.def('ind-guard', {
    theme: 'indian',
    kind: 'pass',
    title: "Guard's and luggage van",
    gauge: G,
    liveries: LIVERIES,
    build: K =>
      coach(K, {
        open: true,
        ends: [1],
        tail: true,
        win: () => [...row(5, 1.22, 0.78, { x: 4.6, bars: true }), { x: -8.9, w: 0.7 }],
        side(K, s) {
          // the luggage room's two wide shutters, the guard's door by the end
          for (const x of [-5.6, -2.4]) {
            K.ribs('body*0.88', 0.11, RIB.y, 1).rect(x - 1.0, Y.sole + 0.04, x + 1.0, 3.1, 0.012);
            K.ink('frame').rect(x - 1.05, 3.1, x + 1.05, 3.16, 0.014);
          }
          K.ink('body*0.94').rect(-10.2, Y.sole + 0.04, -9.5, 3.16, 0.012);
          K.ink('trim', KIND.metal);
          PARTS.grab(K, -9.4, Y.sole + 0.3, Y.sole + 1.4);
        },
        roof: (K, ring) => vents(K, ring, 4),
      }),
  });
})();
