'use strict';
/* Passenger cars of the European / 1435 mm theme (see js/stock-european.js for the theme): the long-distance coach in
   its three kinds — 26.4 m, big windows in a belt of their own colour under a roof that comes over in one round
   curve from just above them, plug doors at the ends — and the double-deck
   coach of a push-pull train, with and without a driver's cab. */
(() => {
  const G = EUR.G;
  const LIVERIES = {
    white: { body: 0xe4e6e5, belt: 0xe4e6e5, band: 0xb9261f, roof: 0x8f9396, frame: 0x3a3d40, trim: 0xc8cacb },
    blue: { body: 0x1c2f5e, belt: 0x1c2f5e, band: 0xd8d8d0, roof: 0x7a7e82, frame: 0x30333a, trim: 0xc8cacb },
    red: { body: 0x9c2826, belt: 0xe9dfbf, band: 0x9c2826, roof: 0x7a7e82, frame: 0x30333a, trim: 0xc8cacb },
    green: { body: 0x2f5d43, belt: 0x2f5d43, band: 0xe0c040, roof: 0x7a7e82, frame: 0x30333a, trim: 0xc8cacb },
    two: { body: 0x2a5a94, belt: 0xe4e6e5, band: 0x2a5a94, roof: 0x8f9396, frame: 0x3a3d40, trim: 0xc8cacb },
  };
  const GASKET = 0x1c1d1f;
  const zoneInk = K => z => {
    if (z === 'roof') K.ribs('roof', 0.55, RIB.x, 0.35);
    else if (z === 'floor' || z === 0) K.ink('frame');
    else if (z === 2) K.ink('band');
    else if (z === 3) K.ink('belt');
    else K.ink('body');
  };
  /* the end of a coach (in an `end` frame): the gangway in its rubber tubes, two red lamps */
  function gangway(K, red, y0, y1) {
    K.ink(0x121416, KIND.dark).rect(-0.45, y0, 0.45, y1, 0.01);
    K.ink(0x1c1c1d, KIND.dark);
    K.slab(-0.7, -0.47, y0 - 0.1, y1 + 0.12, 0, 0.3)
      .slab(0.47, 0.7, y0 - 0.1, y1 + 0.12, 0, 0.3)
      .slab(-0.7, 0.7, y1 - 0.04, y1 + 0.2, 0, 0.3);
    K.lamp(-1.1, y0 + 0.25, 0.07, 0xff2a1a, red, 1);
    K.lamp(1.1, y0 + 0.25, 0.07, 0xff2a1a, red, 1);
  }
  /* a plug door on a side wall: the doorway, then the leaf (two if `wide`) on a bone that steps out and slides toward
     the car's middle; its step `step` m under the sill. `list` gets what `pose` needs. */
  function door(K, s, x0, x1, y0, y1, list, step = 0.52) {
    const b = K.bone('door', [0, 0, 0]),
      mid = (x0 + x1) / 2;
    list.push({ b, dx: (mid > 0 ? -1 : 1) * (x1 - x0 + 0.04), dz: s * 0.07 });
    K.glass(GLASS.doorway, y0).rect(x0, y0, x1, y1, 0.008);
    K.rig(b, () => {
      K.ink('body*0.96').rect(x0, y0, x1, y1, 0.02);
      const n = x1 - x0 > 1.1 ? 2 : 1;
      for (let k = 0; k < n; k++) {
        const a = x0 + ((x1 - x0) * k) / n,
          c = x0 + ((x1 - x0) * (k + 1)) / n;
        K.pane(a + 0.12, y0 + 0.95, c - 0.12, y1 - 0.12, {
          mode: GLASS.vestibule,
          r: 0.07,
          frame: GASKET,
          fw: 0.025,
          off: 0.022,
        });
      }
      K.ink(GASKET)
        .rect(x0 - 0.02, y0, x0, y1, 0.022)
        .rect(x1, y0, x1 + 0.02, y1, 0.022);
    });
    K.ink('frame').slab(x0 - 0.05, x1 + 0.05, y0 - step, y0 - step + 0.06, -0.3, 0.04);
  }
  Object.assign(EUR, { door, gangway });
  const row = (n, pitch, w, { x = 0, ...o } = {}) =>
    Array.from({ length: n }, (_, k) => ({ x: x + (k - (n - 1) / 2) * pitch, w, ...o }));

  /* ---------- the long-distance coach ---------- */
  const X = 12.58,
    hw = 1.41,
    Y = { f: 0.98, sole: 1.25, s0: 2.0, s1: 2.12, w1: 3.24, cant: 3.3, top: 4.08 };
  /* o: win(s) → [{ x, w, y0, y1, mode }]; ends: which ends have doors ([-1, 1]); accent: [x0, x1] a stretch of the
     belt in the band's colour (a bistro says so); roof(K, ring); under(K) */
  function coach(K, o) {
    const ring = K.section({
        hw,
        y0: Y.f,
        y1: Y.cant,
        y2: Y.top,
        ys: [Y.sole, Y.s0, Y.s1, Y.w1],
        n: 7,
        pow: 2,
        tumble: 0.1,
        tumbleY: 1.9,
      }),
      ink = zoneInk(K),
      doors = [];
    PARTS.hood(K, ring, -X, X, (z, end) => (end && z !== 'roof' && z !== 0 ? K.ink('body*0.93') : ink(z)));
    for (const s of [-1, 1])
      K.side(s, hw, () => {
        if (o.accent) K.ink('band').rect(o.accent[0], Y.s1, o.accent[1], Y.w1, 0.011);
        for (const w of o.win(s))
          K.pane(w.x - w.w / 2, w.y0 ?? 2.24, w.x + w.w / 2, w.y1 ?? 3.14, {
            mode: w.mode,
            r: 0.12,
            frame: GASKET,
            fw: 0.03,
            off: 0.013,
          });
        for (const e of o.ends || [-1, 1]) door(K, s, e > 0 ? 11.3 : -12.15, e > 0 ? 12.15 : -11.3, 1.3, 3.22, doors);
        if (o.side) o.side(K, s, doors);
      });
    for (const s of [-1, 1]) {
      K.end(s, X, () => gangway(K, s > 0 ? LAMP.fr : LAMP.rr, 1.32, 3.3));
      EUR.end(K, s, X);
    }
    o.roof(K, ring);
    o.under(K);
    PARTS.bogieCoach(K, -9.5, G);
    PARTS.bogieCoach(K, 9.5, G);
    const CP = X + EUR.BUF;
    return {
      couplers: [-CP, CP],
      bogies: [-9.5, 9.5],
      /* the doors step out and slide */
      pose(b, st) {
        for (const d of doors) {
          b[d.b].z = d.dz * Math.min(1, st.doors * 4);
          b[d.b].x = d.dx * Math.max(0, (st.doors - 0.2) / 0.8);
        }
      },
    };
  }
  /* a low housing on the roof (air conditioning) */
  function cooler(K, x, l = 1.3) {
    K.ribs('roof*0.84', 0.09, RIB.x, 1).slab(x - l, x + l, Y.top - 0.2, Y.top + 0.1, -0.66, 0.66, { t: [0.1, 0.14] });
  }
  /* what hangs under the floor between the bogies: long boxes behind a skirt, a tank */
  function under(K, more) {
    K.ink('frame');
    K.sym(() => K.slab(-6.4, -1.2, 0.42, Y.f, 0.6, 1.34).slab(0.6, 5.2, 0.5, Y.f, 0.6, 1.34));
    K.ink(0x2c2e30);
    PARTS.tank(K, -0.9, 0.4, 0.72, 0, 0.2);
    if (more) more();
  }
  const lavatory = x => ({ x, w: 0.5, y0: 2.62, mode: GLASS.frosted });

  STOCK.def('eur-coach', {
    theme: 'european',
    kind: 'pass',
    title: 'Long-distance coach',
    gauge: G,
    liveries: LIVERIES,
    build: K =>
      coach(K, {
        win: () => [...row(11, 1.86, 1.4), lavatory(-10.75), lavatory(10.75)],
        roof(K) {
          cooler(K, -6);
          cooler(K, 6);
        },
        under: K => under(K),
      }),
  });
  STOCK.def('eur-couchette', {
    theme: 'european',
    kind: 'pass',
    title: 'Couchette car',
    gauge: G,
    liveries: LIVERIES,
    build: K =>
      coach(K, {
        ends: [1],
        win: s => [
          ...(s > 0 ? row(11, 1.9, 0.95, { x: -0.7 }) : row(10, 2.05, 1.2, { x: -0.6 })),
          lavatory(-11.7),
          lavatory(10.75),
        ],
        roof(K) {
          cooler(K, 0, 1.6);
        },
        under: K => under(K, () => K.sym(() => K.ink('frame').slab(5.6, 7.0, 0.5, Y.f, 0.6, 1.34))),
      }),
  });
  STOCK.def('eur-bistro', {
    theme: 'european',
    kind: 'pass',
    title: 'Bistro car',
    gauge: G,
    liveries: LIVERIES,
    build: K =>
      coach(K, {
        ends: [1],
        accent: [0.4, 11.0],
        win: s => [
          ...row(4, 2.35, 1.95, { x: 5.5, mode: GLASS.bright }),
          // the galley: small windows on one side, the corridor's on the other
          ...(s > 0 ? row(2, 2.4, 0.7, { x: -4.2, y0: 2.6, mode: GLASS.frosted }) : row(4, 2.0, 1.2, { x: -5.0 })),
          lavatory(-11.7),
        ],
        // the galley's own door for its stores, on its side
        side(K, s, doors) {
          if (s > 0) door(K, s, -9.9, -9.0, 1.3, 3.22, doors);
        },
        roof(K) {
          cooler(K, 5.5, 1.8);
          cooler(K, -5.0, 1.0);
          K.ink('roof*0.8');
          for (const x of [-7.6, -2.6]) K.cyl([x, Y.top - 0.1, 0.3], [x, Y.top + 0.16, 0.3], 0.2, 0.2, 8, true);
        },
        under: K => under(K, () => K.sym(() => K.ink('frame').slab(-9.0, -7.0, 0.46, Y.f, 0.6, 1.34))),
      }),
  });

  /* ---------- the double-deck coach of a push-pull train; with a cab, it leads the train when it is pushed ---------- */
  function double(K, cab) {
    const XD = 12.78,
      hwd = 1.39,
      D = { f: 1.05, sole: 1.3, s0: 2.2, s1: 2.32, w1: 3.45, cant: 3.8, top: 4.64 },
      ring = K.section({ hw: hwd, y0: D.f, y1: D.cant, y2: D.top, ys: [D.sole, D.s0, D.s1, D.w1], n: 7, pow: 2 }),
      NOSE = {
        ring,
        hw: hwd,
        XF: XD - 1.25,
        R: 1.15,
        nk: 8,
        wy: D.s1,
        rake: 13,
        bulge: 0.5,
        chin: 0.16,
        chinY: D.sole,
      },
      ink = zoneInk(K),
      plain = z => (z === 'roof' ? K.ink('roof') : ink(z)),
      doors = [];
    if (cab) {
      PARTS.body(K, {
        ...NOSE,
        XR: XD,
        screen: 3,
        wrap: 4,
        cols: [0, 0.06, 0.94, 1],
        paint: (z, where) => (where === 'end' && z !== 'roof' && z !== 0 ? K.ink('body*0.93') : plain(z)),
      });
      EUR.cornerLamps(K, 1, NOSE, LAMP.fw, LAMP.fr, 1.75, 4, 6);
      K.at(K.frame(XD - 0.09 - PARTS.lean(NOSE)(3.62), 3.62, 0, Math.PI / 2), () =>
        K.lamp(0, 0, 0.08, 0xfff1cf, LAMP.fw, 0.9, 0.03)
      );
      for (const s of [-1, 1]) K.side(s, hwd, () => EUR.cabSide(K, 9.92, D.sole + 0.02, 2.44, 3.3));
    } else PARTS.hood(K, ring, -XD, XD, (z, end) => (end && z !== 'roof' && z !== 0 ? K.ink('body*0.93') : plain(z)));
    // the well between the bogies: the lower deck rides low
    K.ink('body').plate(
      [
        [-7.6, D.f + 0.01],
        [-7.0, 0.42],
        [7.0, 0.42],
        [7.6, D.f + 0.01],
      ],
      -hwd,
      hwd
    );
    for (const s of [-1, 1])
      K.side(s, hwd, () => {
        K.ink('frame').rect(-7.0, 0.42, 7.0, 0.56, 0.01);
        for (const x of row(7, 1.9, 1.52)) {
          K.pane(x.x - 0.76, 1.24, x.x + 0.76, 2.0, { r: 0.1, frame: GASKET, fw: 0.03, off: 0.013 });
          K.pane(x.x - 0.76, 2.94, x.x + 0.76, 3.74, { r: 0.12, frame: GASKET, fw: 0.03, off: 0.013 });
        }
        // over each bogie: a wide door, and (where there is no cab) a window beyond it
        for (const e of [-1, 1]) {
          door(K, s, e > 0 ? 8.35 : -9.75, e > 0 ? 9.75 : -8.35, 1.32, 3.3, doors);
          if (!(cab && e > 0))
            K.pane(e * 11.3 - 0.6, 2.44, e * 11.3 + 0.6, 3.3, { r: 0.1, frame: GASKET, fw: 0.03, off: 0.013 });
        }
      });
    for (const s of cab ? [-1] : [-1, 1]) K.end(s, XD, () => gangway(K, s > 0 ? LAMP.fr : LAMP.rr, 1.36, 3.3));
    EUR.end(K, -1, XD);
    EUR.end(K, 1, XD);
    K.ribs('roof*0.84', 0.09, RIB.x, 1);
    for (const x of [-10.6, cab ? 8.6 : 10.6])
      K.slab(x - 1.1, x + 1.1, D.top - 0.2, D.top + 0.05, -0.62, 0.62, { t: [0.1, 0.12] });
    K.ink('frame');
    K.sym(() => K.slab(-12.2, -11.0, 0.5, D.f, 0.6, 1.3));
    PARTS.bogieCoach(K, -10.0, G);
    PARTS.bogieCoach(K, 10.0, G);
    const CP = XD + EUR.BUF;
    return {
      couplers: [-CP, CP],
      bogies: [-10.0, 10.0],
      pose(b, st) {
        for (const d of doors) {
          b[d.b].z = d.dz * Math.min(1, st.doors * 4);
          b[d.b].x = d.dx * Math.max(0, (st.doors - 0.2) / 0.8) * 0.5;
        }
      },
    };
  }
  STOCK.def('eur-double', {
    theme: 'european',
    kind: 'pass',
    title: 'Double-deck coach',
    gauge: G,
    liveries: LIVERIES,
    build: K => double(K, false),
  });
  STOCK.def('eur-control', {
    theme: 'european',
    kind: 'pass',
    cab: true,
    title: 'Double-deck driving trailer',
    gauge: G,
    liveries: LIVERIES,
    build: K => double(K, true),
  });
})();
