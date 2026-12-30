'use strict';
/* Passenger cars of the Soviet / 1520 mm theme (see js/stock-soviet.js for the theme): one body — 23.6 m, ribbed
   under the windows, an arched ribbed roof, a vestibule at each end — and what is behind its windows. */
(() => {
  const G = SOV.G;
  const LIVERIES = {
    green: { body: 0x2e5a44, band: 0xd8c36a, roof: 0x8a8e90, frame: 0x27292a, trim: 0xbfc3c4 },
    blue: { body: 0x27507f, band: 0xe6e0c8, roof: 0x868b8f, frame: 0x27292a, trim: 0xc8cccd },
    maroon: { body: 0x7a2a2a, band: 0xe2c36b, roof: 0x7c7f80, frame: 0x27292a, trim: 0xc9c3b0 },
    grey: { body: 0xb4b8ba, band: 0xb3342b, roof: 0x6a6f73, frame: 0x27292a, trim: 0xe0e2e2 },
  };
  const X = 11.8,
    CP = 12.27,
    hw = 1.55,
    Y = { f: 1.08, sole: 1.3, r0: 1.44, r1: 2.1, b0: 2.16, b1: 2.25, u0: 3.44, u1: 3.52, cant: 3.72, top: 4.3 };

  /* A coach. o:
     win(s) → the windows of side s (1: the bays' side, −1: the corridor's): [{ x, w, y0, y1, mode, bar, r }]
     vestibule(e, s) → whether end e (±1) has a door on side s (default: all four), `swing`: whether they open
     wide: [{ x0, x1 }] loading doors that slide (a baggage car), on both sides
     band2: a second thin line under the windows (first class)
     roof(K, ring): what stands on the roof;  under(K): what hangs under the floor */
  function coach(K, o) {
    const ring = K.section({
        hw,
        y0: Y.f,
        y1: Y.cant,
        y2: Y.top,
        ys: [Y.sole, Y.r0, Y.r1, Y.b0, Y.b1, Y.u0, Y.u1],
        n: 6,
        pow: 2.4,
      }),
      doors = [],
      slides = [];
    K.loft(
      [
        { x: -X, ring },
        { x: X, ring },
      ],
      {
        crease: 30,
        cell(i, j) {
          const z = ring.zone(j);
          if (z === 'roof') K.ribs('roof', 0.21, RIB.z, 0.55);
          else if (z === 'floor' || z === 0) K.ink('frame');
          else if (z === 2) K.ribs('body', 0.132, RIB.y, 0.8);
          else if (z === 4 || z === 6) K.ink('band');
          else K.ink('body');
        },
      }
    );
    for (const s of [-1, 1])
      K.capSym(
        ring.map(([y, z]) => [s * X, y, z]),
        [s, 0, 0],
        [0, 1],
        { cell: k => (K.ink(k === 0 ? 'frame' : k < 8 ? 'body*0.9' : 'roof'), true) }
      );

    for (const s of [-1, 1])
      K.side(s, hw, () => {
        for (const w of o.win(s)) {
          const y0 = w.y0 ?? 2.42,
            y1 = w.y1 ?? 3.32;
          K.pane(w.x - w.w / 2, y0, w.x + w.w / 2, y1, { mode: w.mode, r: w.r ?? 0.1, frame: 'trim', fw: 0.035 });
          // the top of a window that opens: its bar
          if (w.bar) K.ink('trim').rect(w.x - w.w / 2, y1 - 0.28, w.x + w.w / 2, y1 - 0.25, 0.026);
        }
        if (o.band2) K.ink('band').rect(-X, Y.r1 - 0.2, X, Y.r1 - 0.14, 0.012);
        for (const e of [-1, 1]) {
          if (o.vestibule && !o.vestibule(e, s)) continue;
          const x0 = e > 0 ? 10.72 : -11.44,
            x1 = x0 + 0.72,
            hinge = e > 0 ? x1 : x0,
            b = K.bone('door', [hinge, 0, 0]);
          if (o.swing !== false) doors.push({ b, turn: -e * s });
          K.glass(GLASS.doorway, 1.34).rect(x0, 1.34, x1, 3.3, 0.008);
          K.rig(b, () => {
            K.ink('body').rect(x0, 1.34, x1, 3.3, 0.02);
            K.pane(x0 + 0.16, 2.5, x1 - 0.16, 3.2, { mode: GLASS.vestibule, r: 0.06, frame: 'trim', off: 0.022 });
          });
          K.ink('trim', KIND.metal);
          PARTS.grab(K, x0 - 0.09, 1.55, 2.75);
          PARTS.grab(K, x1 + 0.09, 1.55, 2.75);
          K.ink('frame');
          K.slab(x0 - 0.02, x1 + 0.02, 0.6, 0.66, -0.3, 0.05).slab(x0 - 0.02, x1 + 0.02, 0.9, 0.96, -0.3, 0.03);
        }
        /* a loading door: a ribbed leaf hung from a rail, sliding toward the car's middle; the dark of the van
           behind it */
        for (const d of o.wide || []) {
          const b = K.bone('loading door', [0, 0, 0]),
            mid = (d.x0 + d.x1) / 2;
          slides.push({ b, dx: (mid > 0 ? -1 : 1) * (d.x1 - d.x0 - 0.1) });
          K.glass(GLASS.doorway, 1.34).rect(d.x0, 1.34, d.x1, 3.3, 0.008);
          K.ink('frame').slab(d.x0 - 2.0, d.x1 + 2.0, 3.32, 3.38, 0.01, 0.07);
          K.rig(b, () => {
            K.ribs('body*0.94', 0.22, RIB.x, 0.7).slab(d.x0 - 0.04, d.x1 + 0.04, 1.32, 3.32, 0.02, 0.06);
            K.pane(mid - 0.3, 2.75, mid + 0.3, 3.15, { mode: GLASS.dark, r: 0.05, frame: 'trim', off: 0.062 });
            K.ink('trim', KIND.metal);
            PARTS.grab(K, d.x0 + 0.15, 1.9, 2.5, 0.12);
          });
          K.ink('frame').slab(d.x0 - 0.1, d.x1 + 0.1, 1.2, 1.3, -0.2, 0.12);
        }
        // the rain strip along the cantrail
        K.ink('roof*0.85').slab(-X, X, Y.cant - 0.02, Y.cant + 0.03, -0.02, 0.035);
      });

    /* the ends: the gangway in its rubber frame, three red lamps, rungs up to the roof, buffers, coupler */
    for (const s of [-1, 1]) {
      K.end(s, X, () => {
        K.ink(0x15181a, KIND.dark).rect(-0.42, 1.3, 0.42, 3.25, 0.01);
        K.ink(0x1c1c1d, KIND.dark);
        K.slab(-0.62, -0.44, 1.2, 3.42, 0, 0.3)
          .slab(0.44, 0.62, 1.2, 3.42, 0, 0.3)
          .slab(-0.62, 0.62, 3.26, 3.44, 0, 0.3);
        const red = s > 0 ? LAMP.fr : LAMP.rr;
        K.lamp(-1.22, 3.4, 0.075, 0xff2a1a, red, 1);
        K.lamp(1.22, 3.4, 0.075, 0xff2a1a, red, 1);
        K.lamp(1.22, 1.75, 0.075, 0xff2a1a, red, 1);
        K.ink('trim', KIND.metal);
        for (let i = 0; i < 6; i++)
          K.tube(
            [
              [-1.3, 1.5 + i * 0.4, 0.06],
              [-0.9, 1.5 + i * 0.4, 0.06],
            ],
            0.016,
            4
          );
      });
      K.ink('frame').slab(s * X - 0.1, s * X + 0.1, 0.86, 1.1, -1.35, 1.35);
      for (const z of [-0.87, 0.87]) PARTS.buffer(K, s, X + 0.1, z, 1.06, 0.34);
      PARTS.couplerSA3(K, s, CP);
    }
    for (const x of [-10.0, 10.0]) K.ink('roof*0.9').slab(x - 0.35, x + 0.35, Y.top - 0.05, Y.top + 0.05, -0.3, 0.3);
    o.roof(K, ring);
    o.under(K);
    // the heating and brake pipes along the sills
    K.ink(0x33302e, KIND.metal);
    K.sym(() =>
      K.tube(
        [
          [-7.0, 1.02, 1.3],
          [7.0, 1.02, 1.3],
        ],
        0.03,
        4
      )
    );
    PARTS.bogiePass(K, -8.5, G);
    PARTS.bogiePass(K, 8.5, G);
    return {
      couplers: [-CP, CP],
      bogies: [-8.5, 8.5],
      /* the vestibules' doors swing in, the loading doors slide */
      pose(b, st) {
        for (const d of doors) b[d.b].ry = d.turn * st.doors * 1.45;
        for (const d of slides) b[d.b].x = d.dx * st.doors;
      },
    };
  }

  /* ---------- what stands on a roof ---------- */
  /* a mushroom ventilator at (x, z) */
  function vent(K, ring, x, z, r = 0.1) {
    const y = ring.roofY(z) - 0.02;
    K.ink('roof*0.9');
    K.cyl([x, y, z], [x, y + 0.13, z], r, r, 7, false);
    K.cyl([x, y + 0.13, z], [x, y + 0.19, z], r * 2, r * 1.7, 7, true);
  }
  /* a stove's or a kitchen's chimney */
  function chimney(K, ring, x, z, h = 0.42, r = 0.07) {
    const y = ring.roofY(z) - 0.03;
    K.ink(0x3a3a3a);
    K.cyl([x, y, z], [x, y + h, z], r, r, 6, false);
    K.cyl([x, y + h, z], [x, y + h + 0.1, z], r * 1.7, 0.02, 6, true);
    K.smoke(x, y + h + 0.1, z, 'coach', r * 3);
  }
  /* an air conditioner's low housing, louvred along its sides */
  function cooler(K, x) {
    K.ribs('roof*0.82', 0.09, RIB.x, 1).slab(x - 1.2, x + 1.2, Y.top - 0.12, Y.top + 0.2, -0.72, 0.72, {
      t: [0.1, 0.12],
    });
    K.ink(0x1a1b1c, KIND.dark);
    for (const dx of [-0.55, 0.55]) K.cyl([x + dx, Y.top + 0.2, 0], [x + dx, Y.top + 0.22, 0], 0.36, 0.36, 10, true);
  }
  /* ---------- what hangs under a floor ---------- */
  function underSleeper(K) {
    // battery boxes, the generator and its shaft, air tanks, the brake cylinder
    K.ink('frame');
    K.sym(() => K.slab(-3.3, -1.3, 0.46, 1.08, 0.72, 1.42));
    K.slab(0.3, 1.9, 0.5, 1.08, 0.8, 1.42);
    K.slab(4.3, 5.3, 0.55, 1.08, -1.4, -0.85);
    K.ink(0x2c2e30);
    PARTS.tank(K, 2.3, 4.1, 0.74, -0.95, 0.23);
    PARTS.tank(K, -0.9, 0.1, 0.78, -1.0, 0.17);
    K.cyl([-1.0, 0.72, 0.3], [-0.2, 0.72, 0.3], 0.17, 0.17, 8, true);
    K.slab(-5.9, -5.2, 0.5, 0.92, -0.35, 0.35);
    K.ink(0x33302e, KIND.metal).cyl([-6.9, 0.6, 0], [-5.9, 0.7, 0], 0.05, 0.05, 5, false);
  }
  /* n windows `pitch` apart about x = o.x; the rest of `o` goes to every one */
  const row = (n, pitch, w, { x = 0, ...o } = {}) =>
    Array.from({ length: n }, (_, k) => ({ x: x + (k - (n - 1) / 2) * pitch, w, bar: k % 2 === 0, ...o }));
  const lavatory = e => ({ x: e * 10.0, w: 0.52, y0: 2.84, mode: GLASS.frosted, r: 0.06 });

  /* ---------- the open sleeper: 54 berths behind nine big windows, a lavatory and a vestibule at each end ---------- */
  STOCK.def('sov-sleeper', {
    theme: 'soviet',
    kind: 'pass',
    title: 'Open-plan sleeper',
    gauge: G,
    liveries: LIVERIES,
    build: K =>
      coach(K, {
        win: s => [...(s > 0 ? row(9, 1.9, 1.1) : row(10, 1.75, 1.1)), lavatory(-1), lavatory(1)],
        roof(K, ring) {
          for (let k = 0; k < 9; k++) vent(K, ring, (k - 4) * 1.9, -0.62);
          chimney(K, ring, -10.9, 0.8);
        },
        under: underSleeper,
      }),
  });

  /* ---------- the compartment sleeper: nine compartments, air-conditioned ---------- */
  STOCK.def('sov-compartment', {
    theme: 'soviet',
    kind: 'pass',
    title: 'Compartment sleeper',
    gauge: G,
    liveries: LIVERIES,
    build: K =>
      coach(K, {
        win: s => [...(s > 0 ? row(9, 1.9, 0.95) : row(9, 1.9, 1.2, { x: 0.45 })), lavatory(-1), lavatory(1)],
        roof(K, ring) {
          cooler(K, -5.2);
          cooler(K, 5.2);
          for (const x of [-8.6, 0, 8.6]) vent(K, ring, x, -0.62);
          chimney(K, ring, -10.9, 0.8);
        },
        under(K) {
          underSleeper(K);
          // the conditioner's machinery in a long box
          K.ink('frame').slab(5.6, 7.2, 0.44, 1.08, 0.7, 1.42);
        },
      }),
  });

  /* ---------- the first-class sleeper: eight wide windows, two berths behind each, a second gold line ---------- */
  STOCK.def('sov-first', {
    theme: 'soviet',
    kind: 'pass',
    title: 'First-class sleeper',
    gauge: G,
    liveries: LIVERIES,
    build: K =>
      coach(K, {
        band2: true,
        win: s => [
          ...(s > 0 ? row(8, 2.14, 1.3, { bar: false }) : row(9, 1.9, 1.2, { x: 0.3 })),
          lavatory(-1),
          lavatory(1),
        ],
        roof(K, ring) {
          cooler(K, -6.4);
          cooler(K, 0);
          cooler(K, 6.4);
          chimney(K, ring, -10.9, 0.8);
        },
        under(K) {
          underSleeper(K);
          K.ink('frame').slab(5.6, 7.6, 0.44, 1.08, 0.7, 1.42);
        },
      }),
  });

  /* ---------- the dining car: a saloon of six big windows, always lit; a kitchen behind small high ones ---------- */
  STOCK.def('sov-diner', {
    theme: 'soviet',
    kind: 'pass',
    title: 'Dining car',
    gauge: G,
    liveries: LIVERIES,
    build: K =>
      coach(K, {
        swing: false,
        win: s => [
          ...row(6, 1.78, 1.42, { x: 5.2, mode: GLASS.bright, bar: false }),
          // the kitchen: small windows up high on its side, the corridor's windows on the other
          ...(s > 0
            ? row(3, 1.9, 0.7, { x: -5.6, y0: 2.86, mode: GLASS.frosted, bar: false, r: 0.06 })
            : row(4, 1.9, 1.1, { x: -5.0 })),
          ...(s > 0 ? [{ x: -9.3, w: 0.6, y0: 2.7, mode: GLASS.frosted, r: 0.06 }] : [lavatory(-1)]),
        ],
        // the kitchen's own door for its stores, on its side only
        wide: [],
        roof(K, ring) {
          for (const x of [-8.2, -6.2, -4.2]) vent(K, ring, x, 0.55, 0.16);
          chimney(K, ring, -7.2, -0.5, 0.55, 0.1);
          chimney(K, ring, -3.0, 0.7, 0.4, 0.07);
          for (const x of [1.6, 5.2, 8.8]) vent(K, ring, x, -0.62);
          cooler(K, 5.2);
        },
        under(K) {
          underSleeper(K);
          // cold stores and water under the kitchen
          K.ink('frame');
          K.sym(() => K.slab(-7.6, -4.4, 0.46, 1.08, 0.72, 1.42));
          K.ink(0x2c2e30);
          PARTS.tank(K, 5.0, 7.0, 0.76, 0.95, 0.25);
        },
      }),
  });

  /* ---------- the baggage and mail car: two wide sliding doors a side, an office at one end ---------- */
  STOCK.def('sov-baggage', {
    theme: 'soviet',
    kind: 'pass',
    title: 'Baggage and mail car',
    gauge: G,
    liveries: LIVERIES,
    build: K =>
      coach(K, {
        vestibule: e => e > 0,
        win: () => [
          { x: 8.3, w: 1.0, bar: true },
          { x: 6.5, w: 0.7, y0: 2.6, bar: false },
          ...[-9.6, -1.9, -0.1, 1.7].map(x => ({ x, w: 0.62, y0: 2.92, mode: GLASS.dark, r: 0.05 })),
          lavatory(1),
        ],
        wide: [
          { x0: -7.9, x1: -5.9 },
          { x0: 3.1, x1: 5.1 },
        ],
        roof(K, ring) {
          for (const x of [-8.6, -3.0, 2.0, 8.0]) vent(K, ring, x, -0.62);
          chimney(K, ring, 10.2, 0.8);
        },
        under(K) {
          K.ink('frame');
          K.sym(() => K.slab(-2.6, -0.8, 0.46, 1.08, 0.72, 1.42));
          K.ink(0x2c2e30);
          PARTS.tank(K, 0.4, 2.2, 0.74, -0.95, 0.23);
          K.cyl([-0.6, 0.72, 0.3], [0.2, 0.72, 0.3], 0.17, 0.17, 8, true);
          K.slab(-5.9, -5.2, 0.5, 0.92, -0.35, 0.35);
        },
      }),
  });
})();
