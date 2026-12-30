'use strict';
/* Passenger cars of the North American theme (see js/stock-american.js for the theme): the two-deck long-distance car
   in its four kinds — fluted steel, a low floor between the bogies with the door in its middle, the way through the
   train upstairs — and the old single-deck baggage car that runs ahead of them. */
(() => {
  const G = AMER.G;
  const LIVERIES = {
    silver: { body: 0xb9bdc0, belt: 0xc6cacc, band: 0xb9261f, roof: 0x8f9396, frame: 0x3a3d40, trim: 0xd0d2d2 },
    blue: { body: 0xb9bdc0, belt: 0x1f3f7a, band: 0xdcab1f, roof: 0x8f9396, frame: 0x3a3d40, trim: 0xd0d2d2 },
    green: { body: 0x2a4f3a, belt: 0x2a4f3a, band: 0xd9a441, roof: 0x3c4043, frame: 0x2c2e30, trim: 0xd0d2d2 },
    tuscan: { body: 0x6e2a22, belt: 0x6e2a22, band: 0xd9b45a, roof: 0x3c4043, frame: 0x2c2e30, trim: 0xd0d2d2 },
    orange: { body: 0xb9bdc0, belt: 0xd9641c, band: 0x7a2d1c, roof: 0x8f9396, frame: 0x3a3d40, trim: 0xd0d2d2 },
  };
  const GASKET = 0x1c1d1f;
  const flute = K => K.ribs('body', 0.085, RIB.y, 0.8);
  /* the end of a car (in an `end` frame): the way through in its rubber frame, two red lamps beside it */
  function gangway(K, red, y0, y1) {
    K.ink(0x121416, KIND.dark).rect(-0.42, y0, 0.42, y1, 0.01);
    K.ink(0x1c1c1d, KIND.dark);
    K.slab(-0.66, -0.44, y0 - 0.08, y1 + 0.1, 0, 0.3)
      .slab(0.44, 0.66, y0 - 0.08, y1 + 0.1, 0, 0.3)
      .slab(-0.66, 0.66, y1 - 0.04, y1 + 0.16, 0, 0.3)
      .slab(-0.66, 0.66, y0 - 0.14, y0 - 0.02, 0, 0.34);
    K.lamp(-1.12, y1 - 0.3, 0.07, 0xff2a1a, red, 1);
    K.lamp(1.12, y1 - 0.3, 0.07, 0xff2a1a, red, 1);
  }
  /* a door on a side wall: the doorway, then the leaf with its window on a bone that slides (dx) along the wall */
  function door(K, s, x0, x1, y0, y1, dx, list, o = {}) {
    const b = K.bone('door', [0, 0, 0]);
    list.push({ b, dx, dz: s * 0.05 });
    K.glass(GLASS.doorway, y0).rect(x0, y0, x1, y1, 0.008);
    K.rig(b, () => {
      if (o.flute) K.ribs('body*0.96', 0.085, RIB.y, 0.8).rect(x0, y0, x1, y1, 0.02);
      else K.ink('body*0.96').rect(x0, y0, x1, y1, 0.02);
      K.pane(x0 + 0.14, o.wy ?? y1 - 0.95, x1 - 0.14, y1 - 0.16, {
        mode: GLASS.vestibule,
        r: 0.06,
        frame: GASKET,
        fw: 0.025,
        off: 0.022,
      });
      K.ink(GASKET)
        .rect(x0 - 0.02, y0, x0, y1, 0.022)
        .rect(x1, y0, x1 + 0.02, y1, 0.022);
    });
  }
  const slide = doors => (b, st) => {
    for (const d of doors) {
      b[d.b].z = d.dz * Math.min(1, st.doors * 4);
      b[d.b].x = d.dx * Math.max(0, (st.doors - 0.2) / 0.8);
    }
  };
  const row = (n, pitch, w, { x = 0, ...o } = {}) =>
    Array.from({ length: n }, (_, k) => ({ x: x + (k - (n - 1) / 2) * pitch, w, ...o }));

  /* ---------- the two-deck car ---------- */
  const X = 12.5,
    hw = 1.55,
    Y = { low: 0.46, f: 1.22, s0: 1.36, s1: 2.36, b0: 2.9, b1: 3.2, w1: 4.14, cant: 4.44, top: 4.9 },
    NR = 4;
  /* o: up(s), low(s) → the windows of the upper and the lower deck [{ x, w, y0, y1, mode }]; door: false — none (a
     dining car); sky: [x0, x1] — the roof's shoulders glazed there (a sightseeing car); roof(K), side(K, s, doors) */
  function bilevel(K, o) {
    const ring = K.section({
        hw,
        y0: Y.f,
        y1: Y.cant,
        y2: Y.top,
        ys: [Y.s0, Y.s1, Y.b0, Y.b1, Y.w1],
        n: NR,
        pow: 3.2,
      }),
      NS = ring.sides,
      doors = [],
      ink = z => {
        if (z === 'roof') K.ribs('roof', 0.62, RIB.x, 0.3);
        else if (z === 'floor') K.ink('frame');
        else if (z === 3) K.ink('band');
        else if (z === 4 || z === 1) K.ink('belt');
        else if (z === 5) K.ink('body');
        else flute(K);
      },
      xs = o.sky ? [-X, o.sky[0], o.sky[1], X] : [-X, X];
    K.loft(
      xs.map(x => ({ x, ring })),
      {
        crease: 30,
        cell(i, j) {
          const z = ring.zone(j),
            e = z === 'roof' ? Math.min(j - NS, 2 * NR - 1 - (j - NS)) : -1;
          // (the shoulders of a sightseeing car's roof are glass over its saloon)
          if (o.sky && i === 1 && e >= 0 && e < 2) K.glass(GLASS.bright, Y.b1, 0x16262c);
          else ink(z);
        },
      }
    );
    for (const d of [-1, 1])
      K.capSym(
        ring.map(([y, z]) => [d * X, y, z]),
        [d, 0, 0],
        [0, 1],
        { cell: k => (k < NS ? K.ink('body*0.93') : K.ink('roof'), true) }
      );
    // the well between the bogies: the lower deck rides low
    flute(K).plate(
      [
        [-7.25, Y.f + 0.002],
        [-6.9, Y.low],
        [6.9, Y.low],
        [7.25, Y.f + 0.002],
      ],
      -hw,
      hw
    );
    for (const s of [-1, 1])
      K.side(s, hw, () => {
        K.ink('frame').rect(-6.9, Y.low, 6.9, Y.low + 0.12, 0.01);
        for (const w of o.up(s))
          K.pane(w.x - w.w / 2, w.y0 ?? 3.3, w.x + w.w / 2, w.y1 ?? 4.04, {
            mode: w.mode,
            r: 0.09,
            frame: GASKET,
            fw: 0.03,
            off: 0.013,
          });
        for (const w of o.low(s))
          K.pane(w.x - w.w / 2, w.y0 ?? 1.52, w.x + w.w / 2, w.y1 ?? 2.22, {
            mode: w.mode,
            r: 0.08,
            frame: GASKET,
            fw: 0.03,
            off: 0.013,
          });
        if (o.door !== false) {
          door(K, s, -0.48, 0.48, 0.64, 2.34, -1.0, doors);
          K.ink('frame').slab(-0.55, 0.55, 0.5, 0.56, -0.2, 0.05);
          K.ink('trim', KIND.metal);
          PARTS.grab(K, 0.62, 1.0, 1.9);
        }
        K.ink('band').greek(-10.6, 4.2, 1.6, 0.16, 1, 0.012);
        if (o.side) o.side(K, s, doors);
      });
    for (const s of [-1, 1]) {
      K.end(s, X, () => gangway(K, s > 0 ? LAMP.fr : LAMP.rr, 2.76, 4.5));
      AMER.end(K, s, X, 'frame', 0.74, Y.f);
    }
    if (o.sky) {
      // the bars between the roof's panes
      K.ink('roof*0.9');
      const n = Math.round((o.sky[1] - o.sky[0]) / 1.9);
      for (let k = 0; k <= n; k++) {
        const x = o.sky[0] + ((o.sky[1] - o.sky[0]) * k) / n;
        K.sym(() =>
          K.tube(
            [
              [x, ring[NS][0], -ring[NS][1]],
              [x, ring[NS + 1][0] + 0.01, -ring[NS + 1][1] + 0.01],
              [x, ring[NS + 2][0] + 0.02, -ring[NS + 2][1]],
            ],
            0.035,
            4
          )
        );
      }
    }
    if (o.roof) o.roof(K);
    // lockers under the floor beyond the bogies, tanks in the well's ends
    K.ink('frame');
    K.sym(() => K.slab(-12.3, -11.2, 0.56, Y.f, 0.5, 1.4).slab(11.2, 12.3, 0.56, Y.f, 0.5, 1.4));
    PARTS.bogiePass(K, -9.1, G);
    PARTS.bogiePass(K, 9.1, G);
    const CP = X + AMER.CPL;
    return { couplers: [-CP, CP], bogies: [-9.1, 9.1], pose: slide(doors) };
  }
  const vents = (K, list) => {
    K.ink('roof*0.82');
    for (const x of list) K.slab(x - 0.5, x + 0.5, Y.top - 0.03, Y.top + 0.07, -0.45, 0.45, { t: [0.06, 0.06] });
  };
  const frosted = (x, w = 0.5) => ({ x, w, y0: 1.78, mode: GLASS.frosted });

  STOCK.def('am-coach', {
    theme: 'american',
    kind: 'pass',
    title: 'Double-deck coach',
    gauge: G,
    liveries: LIVERIES,
    build: K =>
      bilevel(K, {
        up: () => row(14, 1.62, 1.24),
        low: () => [...row(3, 1.62, 1.24, { x: 3.9 }), frosted(-2.2), frosted(-3.4), frosted(-4.6), frosted(-5.8)],
        roof: K => vents(K, [-8, 0, 8]),
      }),
  });
  STOCK.def('am-sleeper', {
    theme: 'american',
    kind: 'pass',
    title: 'Double-deck sleeper',
    gauge: G,
    liveries: LIVERIES,
    build: K =>
      bilevel(K, {
        // bedrooms along one side, the corridor's windows along the other; small rooms at the far end and below
        up: s => [
          ...(s > 0 ? row(5, 2.1, 1.5, { x: 5.6 }) : row(6, 1.75, 1.1, { x: 5.4 })),
          ...row(9, 1.2, 0.8, { x: -6.0 }),
        ],
        low: s => [
          ...row(4, 1.2, 0.8, { x: s > 0 ? 3.8 : -3.8 }),
          frosted(s > 0 ? -2.4 : 2.4),
          frosted(s > 0 ? -4.4 : 4.4),
        ],
        roof: K => vents(K, [-9, -3, 3, 9]),
      }),
  });
  STOCK.def('am-diner', {
    theme: 'american',
    kind: 'pass',
    title: 'Double-deck dining car',
    gauge: G,
    liveries: LIVERIES,
    build: K =>
      bilevel(K, {
        door: false,
        up: () => row(12, 1.9, 1.5, { mode: GLASS.bright }),
        // the kitchen below: a few small windows, and on one side the door its stores come through
        low: s =>
          s > 0 ? [frosted(-4.6, 0.7), frosted(-2.6, 0.7), frosted(3.2, 0.7)] : row(3, 2.2, 0.7, { x: 3.2, y0: 1.78 }),
        side(K, s, doors) {
          if (s > 0) door(K, s, 0.5, 1.6, 0.64, 2.3, -1.14, doors, { wy: 1.6 });
        },
        roof(K) {
          vents(K, [-8, 8]);
          K.ink('roof*0.8');
          for (const x of [-2.2, 0, 2.2]) K.cyl([x, Y.top - 0.04, 0.5], [x, Y.top + 0.14, 0.5], 0.2, 0.2, 8, true);
        },
      }),
  });
  STOCK.def('am-lounge', {
    theme: 'american',
    kind: 'pass',
    title: 'Sightseeing lounge car',
    gauge: G,
    liveries: LIVERIES,
    build: K =>
      bilevel(K, {
        sky: [-9.5, 9.5],
        up: () => row(10, 1.9, 1.66, { y0: 3.28, y1: 4.36, mode: GLASS.bright }),
        low: s =>
          s > 0 ? row(3, 1.62, 1.24, { x: 3.9 }) : [...row(2, 1.62, 1.24, { x: -3.6 }), frosted(3.0), frosted(4.6)],
        roof: K => vents(K, [-11.2, 11.2]),
      }),
  });

  /* ---------- the baggage car: one deck, fluted from sill to eaves, two wide doors a side ---------- */
  STOCK.def('am-baggage', {
    theme: 'american',
    kind: 'pass',
    title: 'Baggage car',
    gauge: G,
    liveries: LIVERIES,
    build(K) {
      const XB = 11.0,
        hb = 1.52,
        B = { f: 1.2, s0: 1.36, b0: 3.26, b1: 3.42, cant: 3.72, top: 4.14 },
        ring = K.section({ hw: hb, y0: B.f, y1: B.cant, y2: B.top, ys: [B.s0, B.b0, B.b1], n: 5, pow: 2.2 }),
        doors = [];
      PARTS.hood(K, ring, -XB, XB, (z, end) => {
        if (z === 'roof') K.ribs('roof', 0.62, RIB.x, 0.3);
        else if (z === 'floor') K.ink('frame');
        else if (end) K.ink('body*0.93');
        else if (z === 2) K.ink('band');
        else if (z === 3) K.ink('belt');
        else flute(K);
      });
      for (const s of [-1, 1])
        K.side(s, hb, () => {
          for (const x of [-5.6, 5.6]) {
            door(K, s, x - 1.1, x + 1.1, B.s0, 3.24, x > 0 ? -2.24 : 2.24, doors, { flute: true, wy: 2.5 });
            // the rail the door hangs from, the step under it
            K.ink('frame').slab(x - 3.4, x + 3.4, 3.26, 3.32, 0.02, 0.09);
            K.slab(x - 1.2, x + 1.2, B.f - 0.06, B.f, -0.1, 0.1);
          }
          K.ink('band').greek(-1.0, 3.5, 2.0, 0.16, 1, 0.012);
        });
      for (const s of [-1, 1]) {
        K.end(s, XB, () => gangway(K, s > 0 ? LAMP.fr : LAMP.rr, 1.36, 3.3));
        AMER.end(K, s, XB, 'frame', 0.74, B.f);
      }
      K.ink('roof*0.82');
      for (const x of [-8.4, -2.8, 2.8, 8.4]) K.cyl([x, B.top - 0.04, 0], [x, B.top + 0.12, 0], 0.22, 0.2, 8, true);
      // under the floor: battery boxes, a tank, the brake's gear
      K.ink('frame');
      K.sym(() => K.slab(-4.6, -1.4, 0.5, B.f, 0.6, 1.36).slab(1.8, 3.6, 0.56, B.f, 0.6, 1.36));
      K.ink(0x2c2e30);
      PARTS.tank(K, -0.9, 1.2, 0.76, 0, 0.24);
      PARTS.bogiePass(K, -7.9, G);
      PARTS.bogiePass(K, 7.9, G);
      const CP = XB + AMER.CPL;
      return { couplers: [-CP, CP], bogies: [-7.9, 7.9], pose: slide(doors) };
    },
  });
})();
