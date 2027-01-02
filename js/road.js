'use strict';
/* Roads and what runs on them (MODELS.md §6, "Roads and road vehicles") — the land kit's second part. A vehicle
   is a thing in the register (`car-<kind>`, group `road`): generic forms, no marque — a body, a cabin of dark
   glass under its roof, four wheels, white lamps ahead and red behind that burn by night; its liveries are a few
   paints (the slot `body`). +X its front, the origin on the road under its middle. Made to be instanced: a town's
   traffic and its parked cars are a draw a kind and paint (js/city.js moves them along its streets).
   `road-country`: 100 m of a road through the land — asphalt, earth, a highway of four lanes. */
const ROADS = (() => {
  const DARK = 0x1b1c1e,
    PAINTS = { white: 0xe9e9e4, silver: 0xa9aeb2, black: 0x2a2c30, red: 0xa82a24, blue: 0x2f5a94, green: 0x3f6e52 },
    KINDS = [];
  /* a wheel at (x, z: its outer face), radius r */
  const wheel = (K, x, z, r, w = 0.24) =>
    K.ink(DARK, KIND.dark).cyl([x, r, z - Math.sign(z) * w], [x, r, z], r, r, 8, true);
  const wheels = (K, xs, hw, r, w) => {
    for (const x of xs) for (const s of [-1, 1]) wheel(K, x, s * hw, r, w);
  };
  /* lamps: white on the front face at x1, red on the rear at x0, at height y, half-width hw */
  const lamps = (K, x0, x1, y, hw, h = 0.14) => {
    for (const s of [-1, 1]) {
      const z0 = s < 0 ? -hw : hw - 0.34;
      K.lampInk(0xfff4d8, LAMP.night, 2.4).slab(x1, x1 + 0.02, y, y + h, z0, z0 + 0.34, { skip: '-x' });
      K.lampInk(0xff2a1a, LAMP.night, 1.4).slab(x0 - 0.02, x0, y, y + h, z0, z0 + 0.34, { skip: '+x' });
    }
  };
  /* a cabin of dark glass from x0 to x1 on y0, its roof at y1 in the body's paint; t: how far its ends lean in */
  const cabin = (K, x0, x1, y0, y1, hw, t = 0.35, roof = 'body') => {
    K.glass(GLASS.dark, y0).slab(x0, x1, y0, y1 - 0.07, -hw, hw, { t: [t, 0.1], skip: '-y+y' });
    K.ink(roof).slab(x0 + t, x1 - t, y1 - 0.07, y1, -hw + 0.1, hw - 0.1);
  };
  function vehicle(name, title, len, liveries, build, budget = 420) {
    KINDS.push(name);
    INFRA.def('car-' + name, {
      group: 'road',
      title,
      place: 'side',
      z: 12,
      liveries: Object.fromEntries(Object.entries(liveries).map(([k, c]) => [k, { body: c }])),
      budget,
      len,
      clean: 0.5,
      build: K => ({ len, ...build(K) }),
    });
  }
  /* a car: a body L long and 2·hw wide from the sills to its waist, a cabin from xa to xb */
  const car =
    (L, hw, waist, top, xa, xb, o = {}) =>
    K => {
      const r = o.r ?? 0.31,
        y0 = o.sill ?? 0.3;
      K.ink('body').slab(-L / 2, L / 2, y0, waist, -hw, hw, { t: [0.08, 0.05] });
      cabin(K, xa, xb, waist, top, hw - 0.05, o.lean ?? 0.4);
      if (o.bed) {
        // an open bed behind the cab: its sides
        K.ink('body*0.9');
        for (const s of [-1, 1])
          K.slab(-L / 2 + 0.05, xa, waist, waist + 0.3, s * hw - 0.06 * s - 0.03, s * hw - 0.06 * s + 0.03);
        K.slab(-L / 2 + 0.02, -L / 2 + 0.1, waist, waist + 0.3, -hw + 0.06, hw - 0.06);
      }
      K.ink(DARK).slab(-L / 2 - 0.06, L / 2 + 0.06, y0, y0 + 0.2, -hw + 0.1, hw - 0.1);
      wheels(K, [L / 2 - (o.fo ?? 0.85), -L / 2 + (o.ro ?? 0.85)], hw + 0.01, r);
      lamps(K, -L / 2, L / 2, waist - 0.24, hw - 0.12);
    };
  const TAXI = { ...PAINTS, yellow: 0xe2b21c };

  vehicle('sedan', 'Saloon car', 4.6, PAINTS, car(4.5, 0.86, 0.92, 1.42, -1.2, 0.85));
  vehicle('hatch', 'Small car', 4, TAXI, car(3.8, 0.84, 0.92, 1.46, -1.75, 0.75, { lean: 0.32 }));
  vehicle('wagon', 'Estate car', 4.8, PAINTS, car(4.6, 0.86, 0.92, 1.45, -2.15, 0.85, { lean: 0.3 }));
  vehicle('suv', 'Off-roader', 4.9, PAINTS, car(4.7, 0.95, 1.12, 1.78, -2.2, 0.75, { lean: 0.3, r: 0.38, sill: 0.42 }));
  vehicle(
    'pickup',
    'Pick-up',
    5.6,
    PAINTS,
    car(5.4, 0.96, 1.12, 1.8, -0.3, 1.25, { lean: 0.3, r: 0.38, sill: 0.42, bed: true, ro: 1.1 })
  );
  // a van: a box with a cab's glass at its front
  vehicle('van', 'Van', 5.5, { white: 0xe9e9e4, silver: 0xa9aeb2, blue: 0x2f5a94, yellow: 0xe2b21c }, K => {
    K.ink('body').slab(-2.6, 1.5, 0.4, 2.25, -0.98, 0.98, { t: [0.04, 0.08] });
    K.ink('body').slab(1.5, 2.6, 0.4, 1.15, -0.98, 0.98, { t: [0.05, 0.05] });
    cabin(K, 1.2, 2.6, 1.15, 2.1, 0.93, 0.5);
    K.ink(DARK).slab(-2.66, 2.66, 0.4, 0.6, -0.9, 0.9);
    wheels(K, [1.75, -1.7], 0.99, 0.36);
    lamps(K, -2.6, 2.6, 0.82, 0.86);
  });
  // a minibus: a van with windows down its sides
  vehicle('minibus', 'Minibus', 6.6, { white: 0xe9e9e4, yellow: 0xe2b21c, blue: 0x2f5a94, green: 0x3f6e52 }, K => {
    K.ink('body').slab(-3.2, 3.2, 0.42, 1.3, -1.02, 1.02, { t: [0.04, 0.03] });
    cabin(K, -3.15, 3.2, 1.3, 2.5, 1.0, 0.18);
    K.ink(DARK).slab(-3.26, 3.26, 0.42, 0.62, -0.94, 0.94);
    wheels(K, [2.2, -2.1], 1.03, 0.38);
    lamps(K, -3.2, 3.2, 0.9, 0.9);
  });
  /* a bus's glass from y up: all of it with one number, so that its windows and its doors are lit together (the user,
     2026-12-30: the doors alone shone in a dark bus) */
  const busGlass = (K, y, n = 0.37) => K.ink(0x0c1418, KIND.glass, n, GLASS.room, y);
  /* a bus: a skirt, a band of dark glass parted by pillars, a roof thick enough to be told from it (the user,
     2026-12-23: "it seems to have no windows"); doors on the kerb's side, a board over the windscreen */
  vehicle(
    'bus',
    'Bus',
    11.8,
    { red: 0xb23026, blue: 0x2f6aa8, green: 0x3f7a58, yellow: 0xe0a82a, white: 0xe6e6e0 },
    K => {
      const [y0, y1, hw] = [1.3, 2.5, 1.25];
      K.ink('body').slab(-5.8, 5.8, 0.4, y0, -hw, hw, { t: [0.03, 0.02] });
      busGlass(K, y0).slab(-5.72, 5.74, y0, y1, -hw + 0.06, hw - 0.06, {
        t: [0.05, 0.02],
        skip: '-y+y',
      });
      // the pillars, the corners, the band over the windows, the roof with its boxes
      K.ink('body');
      for (const x of [-5.62, -4.25, -2.85, -1.45, -0.05, 1.35, 2.75, 4.15, 5.35])
        for (const z of [-1, 1])
          K.slab(x - 0.09, x + 0.09, y0 - 0.02, y1 + 0.02, z * (hw - 0.05) - 0.04, z * (hw - 0.05) + 0.04);
      K.slab(-5.78, 5.78, y1, y1 + 0.42, -hw + 0.02, hw - 0.02, { t: [0.06, 0.04] });
      K.ink(0xdedfda).slab(-5.6, 5.55, y1 + 0.42, y1 + 0.52, -hw + 0.12, hw - 0.12);
      for (const x of [-3.2, 1.6])
        K.ink(0xc4c6c4).slab(x - 1.1, x + 1.1, y1 + 0.52, y1 + 0.74, -0.8, 0.8, { t: [0.12, 0.1] });
      K.ink(0x14181b).slab(5.74, 5.79, y1 + 0.06, y1 + 0.36, -0.85, 0.85, { skip: '-x' });
      K.lampInk(0xffb648, LAMP.night, 1.2).slab(5.79, 5.8, y1 + 0.13, y1 + 0.29, -0.6, 0.6, { skip: '-x' });
      // the doors: glass down to the step
      busGlass(K, 0.55);
      for (const x of [4.75, -0.75])
        for (const z of [-1, 1]) K.slab(x - 0.5, x + 0.5, 0.5, y0, z * hw - 0.02, z * hw + 0.02);
      K.ink(DARK).slab(-5.86, 5.86, 0.4, 0.62, -1.18, 1.18);
      wheels(K, [3.6, -3.3], 1.26, 0.48, 0.3);
      lamps(K, -5.8, 5.8, 0.9, 1.1, 0.18);
    },
    900
  );
  /* a bus of two decks: a band between two rows of windows, a rounded roof; its door on the left, behind the front
     axle's overhang (it runs where one keeps left) */
  vehicle(
    'decker',
    'Double-decker bus',
    10.9,
    { red: 0xb8261e, crimson: 0x8f1f22, green: 0x2f6648 },
    K => {
      const [a, b, hw] = [-5.35, 5.35, 1.25];
      K.ink('body').slab(a, b, 0.36, 1.2, -hw, hw, { t: [0.02, 0.01] });
      // each deck: glass, its pillars, the panels over it
      for (const [y0, y1, y2, front] of [
        [1.2, 2.15, 2.72, 0.02],
        [2.72, 3.6, 3.98, 0.12],
      ]) {
        busGlass(K, y0).slab(a + 0.08, b - 0.05, y0, y1, -hw + 0.06, hw - 0.06, {
          t: [front, 0.02],
          skip: '-y+y',
        });
        K.ink('body');
        for (const x of [-5.2, -3.7, -2.25, -0.8, 0.65, 2.1, 3.55, 4.95])
          for (const z of [-1, 1])
            K.slab(x - 0.07, x + 0.07, y0 - 0.02, y1 + 0.02, z * (hw - 0.05) - 0.04, z * (hw - 0.05) + 0.04, {
              skip: '-y+y',
            });
        K.slab(a + 0.02, b - 0.02, y1, y2, -hw + 0.02, hw - 0.02, { t: y2 > 3 ? [0.22, 0.2] : [0, 0] });
      }
      K.ink(0xe9e2cc);
      for (const z of [-1, 1]) K.slab(a + 0.05, b - 0.05, 2.18, 2.26, z * hw - 0.02, z * hw + 0.005);
      K.ink(0xdedfda).slab(a + 0.5, b - 0.5, 3.98, 4.06, -0.85, 0.85, { skip: '-y' });
      // the board over the windscreen
      K.ink(0x14181b).slab(b - 0.03, b + 0.02, 2.24, 2.64, -0.8, 0.8, { skip: '-x' });
      K.lampInk(0xffb648, LAMP.night, 1.2).slab(b + 0.02, b + 0.03, 2.32, 2.54, -0.6, 0.6, { skip: '-x' });
      busGlass(K, 0.5).slab(3.75, 4.75, 0.46, 1.2, -hw - 0.012, -hw + 0.02);
      K.ink(DARK).slab(a - 0.05, b + 0.05, 0.36, 0.56, -1.18, 1.18);
      wheels(K, [2.75, -2.9], 1.26, 0.48, 0.3);
      lamps(K, a, b, 0.84, 1.1, 0.18);
    },
    900
  );
  // a lorry: a cab and a box body on a frame
  vehicle('truck', 'Lorry', 8.4, { white: 0xe9e9e4, blue: 0x2f5a94, red: 0xa82a24, green: 0x3f6e52 }, K => {
    K.ink(DARK).slab(-4.1, 4.0, 0.55, 0.9, -0.5, 0.5);
    K.ink('body').slab(2.1, 4.1, 0.6, 1.7, -1.2, 1.2, { t: [0.04, 0.04] });
    cabin(K, 2.1, 4.1, 1.7, 2.85, 1.15, 0.22);
    K.ribs(0xaeb0ac, 1.2, RIB.x, 0.25).slab(-4.1, 1.9, 0.95, 3.5, -1.25, 1.25);
    wheels(K, [3.1, -2.1, -3.2], 1.25, 0.5, 0.32);
    lamps(K, -4.1, 4.1, 0.95, 1.08, 0.16);
  });
  /* an articulated lorry: a tractor unit of two axles, a trailer of three under a curtain or a box. As stiff as one
     piece: on the road along the line and in yards only, never round a street's corner */
  vehicle(
    'semi',
    'Articulated lorry',
    16.2,
    // (no white one: as large as it is it was the brightest thing in the frame, before the train)
    { grey: 0x8f9599, blue: 0x2f4f80, red: 0x8c2d27, green: 0x3a5f4c, navy: 0x2a3444, sand: 0xa98a55 },
    K => {
      K.ink(DARK).slab(2.2, 7.9, 0.5, 0.95, -0.5, 0.5);
      K.ink('body').slab(5.9, 8, 0.6, 1.85, -1.24, 1.24, { t: [0.04, 0.03] });
      cabin(K, 5.9, 8, 1.85, 2.85, 1.2, 0.16);
      K.ink('body').slab(5.85, 7.4, 2.85, 3.75, -1.16, 1.16, { t: [0.5, 0.08] });
      for (const z of [-1, 1])
        K.ink(0x9aa0a4, KIND.metal).cyl([4, 0.75, z * 0.95], [5.4, 0.75, z * 0.95], 0.3, 0.3, 8, true);
      // the trailer: its floor, its curtain in folds between a rail above and one below
      K.ink(DARK).slab(-8, 5, 0.95, 1.2, -1.1, 1.1);
      K.ribs('body*0.92', 0.62, RIB.x, 0.4).slab(-8, 5.5, 1.3, 3.8, -1.25, 1.25);
      K.ink(0xc9ccca).slab(-8.04, 5.54, 1.2, 1.32, -1.28, 1.28);
      K.slab(-8.04, 5.54, 3.78, 3.9, -1.28, 1.28);
      for (const x of [2.9, 1.7]) K.ink(DARK).slab(x - 0.05, x + 0.05, 0.15, 1, -0.8, 0.8);
      wheels(K, [7, 3.5, -4.4, -5.7, -7], 1.27, 0.5, 0.34);
      lamps(K, -8.04, 8, 0.95, 1.1, 0.18);
    },
    700
  );
  /* what comes with a blue light: its lamps burn in turn while it is called (`st.call`, `st.t`), dark otherwise */
  const beacons = (K, x, y, hw, col = [0x2a6bff, 0x2a6bff], w = 0.3) => {
      K.ink(0x23262a).slab(x - w / 2, x + w / 2, y, y + 0.05, -hw, hw);
      [-1, 1].forEach((s, i) => {
        K.ink([0x27406e, 0x6e2727][col[i] === 0xff2a22 ? 1 : 0]).slab(
          x - w / 2 + 0.02,
          x + w / 2 - 0.02,
          y + 0.05,
          y + 0.15,
          s * (hw / 2) - hw / 2 + 0.03,
          s * (hw / 2) + hw / 2 - 0.03
        );
        K.lampInk(col[i], i ? LAMP.fr : LAMP.fw, 5).slab(
          x - w / 2,
          x + w / 2,
          y + 0.05,
          y + 0.17,
          s * (hw / 2) - hw / 2 + 0.01,
          s * (hw / 2) + hw / 2 - 0.01
        );
      });
    },
    called = {
      lamps: st => {
        if (!st.call) return [0, 0, 0, 0];
        // (two quick flashes one side, two the other)
        const u = ((st.t || 0) * 1.6) % 1,
          on = a => (u >= a && u < a + 0.5 && (u - a) % 0.2 < 0.12 ? 1 : 0);
        return [on(0), on(0.5), 0, 0];
      },
    };
  // a police car: a saloon with a band down its sides; in America black with white doors
  vehicle('police', 'Police car', 4.6, { white: 0xeeeeea, silver: 0xb4babd }, K => {
    car(4.5, 0.86, 0.92, 1.42, -1.2, 0.85)(K);
    for (const z of [-1, 1]) {
      K.ink(0x1f4fa0).slab(-2.1, 2.1, 0.6, 0.78, z * 0.866 - 0.006, z * 0.866 + 0.006);
      K.ink(0xe2c62a).slab(-2.1, 2.1, 0.55, 0.6, z * 0.866 - 0.006, z * 0.866 + 0.006);
    }
    beacons(K, -0.15, 1.42, 0.55);
    return called;
  });
  vehicle('police-us', 'Police car, American', 5, { black: 0x202225 }, K => {
    car(4.9, 0.94, 1.0, 1.56, -1.5, 0.9, { r: 0.34 })(K);
    for (const z of [-1, 1]) K.ink(0xeeeeea).slab(-1.25, 0.85, 0.42, 0.95, z * 0.94 - 0.012, z * 0.94 + 0.012);
    beacons(K, -0.3, 1.56, 0.6, [0x2a6bff, 0xff2a22]);
    return called;
  });
  // an ambulance: a cab and a tall body, a band down its sides
  vehicle(
    'ambulance',
    'Ambulance',
    6.2,
    { white: 0xf2f2ee, yellow: 0xe6d430 },
    K => {
      K.ink('body').slab(-3, 1.25, 0.45, 2.7, -1.05, 1.05, { t: [0.04, 0.06] });
      K.ink('body').slab(1.25, 3, 0.45, 1.2, -0.98, 0.98, { t: [0.06, 0.05] });
      cabin(K, 0.95, 2.95, 1.2, 2.15, 0.94, 0.55);
      for (const z of [-1, 1]) {
        K.ink(0xc8322a).slab(-2.95, 1.2, 1.1, 1.4, z * 1.052 - 0.008, z * 1.052 + 0.008);
        for (let x = -2.8; x < 1; x += 0.8)
          K.ink(0x2c6a45).slab(x, x + 0.4, 0.8, 1.02, z * 1.056 - 0.006, z * 1.056 + 0.006);
        K.glass(GLASS.dark, 1.6).slab(-1.6, -0.5, 1.65, 2.25, z * 1.04 - 0.012, z * 1.04 + 0.012);
      }
      K.ink(DARK).slab(-3.06, 3.06, 0.45, 0.62, -0.96, 0.96);
      beacons(K, 0.7, 2.7, 0.85);
      wheels(K, [2.05, -1.8], 1.05, 0.38);
      lamps(K, -3, 3, 0.86, 0.9);
      return called;
    },
    500
  );
  // a tractor: big wheels behind, a narrow bonnet, a cab of glass
  vehicle('tractor', 'Tractor', 4.2, { red: 0xb23026, green: 0x3f7a3a, blue: 0x2f6aa8, yellow: 0xe0a82a }, K => {
    K.ink('body').slab(0.1, 1.9, 0.9, 1.55, -0.36, 0.36, { t: [0.05, 0.04] });
    K.ink(DARK).slab(-1.4, 1.9, 0.6, 0.9, -0.3, 0.3);
    cabin(K, -1.5, 0.15, 1.3, 2.7, 0.62, 0.1);
    K.ink('body').slab(-1.5, 0.15, 0.9, 1.3, -0.62, 0.62);
    wheels(K, [-0.75], 1.02, 0.8, 0.42);
    wheels(K, [1.45], 0.8, 0.42, 0.22);
    K.ink(0x3a3c3e).cyl([1.2, 1.55, 0.2], [1.2, 2.5, 0.2], 0.05, 0.05, 5, true);
    lamps(K, -1.5, 1.9, 1.2, 0.34, 0.1);
  });
  // an auto-rickshaw: three wheels under a canopy
  vehicle(
    'rickshaw',
    'Auto-rickshaw',
    2.8,
    { yellow: 0xe2b21c, green: 0x2f7a4a, black: 0x2a2c30, blue: 0x2f5a94 },
    K => {
      K.ink('body').slab(-1.3, 0.7, 0.35, 0.95, -0.66, 0.66, { t: [0.04, 0.04] });
      K.ink('body').slab(0.7, 1.3, 0.35, 0.85, -0.34, 0.34, { t: [0.12, 0.08] });
      cabin(K, -1.25, 0.9, 0.95, 1.75, 0.62, 0.3, 0x2a2c30);
      wheels(K, [-0.85], 0.67, 0.24, 0.14);
      K.ink(DARK, KIND.dark).cyl([1.0, 0.24, -0.07], [1.0, 0.24, 0.07], 0.24, 0.24, 8, true);
      lamps(K, -1.3, 1.3, 0.6, 0.3, 0.1);
    }
  );

  /* 100 m of a road through the land, along x (z = 0 its middle) */
  INFRA.def('road-country', {
    group: 'road',
    title: 'Country road, 100 m',
    place: 'side',
    z: 14,
    variants: ['asphalt', 'earth', 'highway'],
    len: 100,
    budget: 900,
    clean: 1,
    build(K, o) {
      const v = o.variant,
        hw = v === 'highway' ? 8.2 : v === 'earth' ? 2.2 : 3.4,
        dash = (z, long) => {
          K.ink(0xdedbcd);
          if (long) K.slab(-50, 50, 0.1, 0.11, z - 0.07, z + 0.07, { skip: '-y-x+x' });
          else for (let x = -49; x < 46; x += 10) K.slab(x, x + 4, 0.1, 0.11, z - 0.07, z + 0.07, { skip: '-y' });
        };
      // (its verge: a bank of earth each side, the roadway on top)
      K.ink(v === 'earth' ? 0x7f7055 : 0x8a8672).slab(-50, 50, 0, 0.06, -hw - 1.2, hw + 1.2, { skip: '-y-x+x' });
      K.road(v === 'earth' ? 0x9a8866 : 0x4a4b4d, hw).slab(-50, 50, 0.06, 0.1, -hw, hw, { skip: '-y-x+x' });
      if (v === 'asphalt') {
        dash(0);
        for (const s of [-1, 1]) dash(s * (hw - 0.25), true);
      } else if (v === 'highway') {
        K.ink(0x6f8c3e).slab(-50, 50, 0.1, 0.16, -0.9, 0.9, { skip: '-y-x+x' });
        K.ink(0x9aa0a4, KIND.metal);
        for (const s of [-1, 1]) K.slab(-50, 50, 0.5, 0.78, s * 0.8 - 0.03, s * 0.8 + 0.03, { skip: '-x+x' });
        for (let x = -48; x < 50; x += 4)
          for (const s of [-1, 1]) K.slab(x - 0.04, x + 0.04, 0.16, 0.6, s * 0.8 - 0.05, s * 0.8 + 0.05);
        for (const s of [-1, 1]) {
          dash(s * 4.55);
          dash(s * (hw - 0.25), true);
          dash(s * 1.15, true);
        }
      }
      return { len: 100 };
    },
  });

  /* where the road leaves the line: a piece of a bend of radius BEND.R toward +z (its middle at z = 0 there); its ends
     lie along the radii, so that pieces laid BEND.STEP apart round the circle meet without a gap */
  const BEND = { R: 450, STEP: 1 / 22 };
  INFRA.def('road-bend', {
    group: 'road',
    title: 'Country road, a piece of a bend',
    place: 'side',
    z: 14,
    len: 21,
    budget: 60,
    clean: 1,
    build(K) {
      const h = BEND.STEP / 2,
        hw = 3.4,
        // (o: from the road's middle toward the bend's; u: −1 … 1 along the piece)
        p = (o, u, y) => [(BEND.R - o) * Math.sin(u * h), y, BEND.R - (BEND.R - o) * Math.cos(u * h)],
        top = (o0, o1, y, a = -1, b = 1) => K.quadO(p(o0, a, y), p(o0, b, y), p(o1, b, y), p(o1, a, y), [0, 1, 0]);
      K.ink(0x8a8672);
      top(-hw - 1.2, hw + 1.2, 0.06);
      for (const s of [-1, 1]) {
        const o = s * (hw + 1.2);
        K.quadO(p(o, -1, 0), p(o, 1, 0), p(o, 1, 0.06), p(o, -1, 0.06), [0, 0, s]);
      }
      K.road(0x4a4b4d, hw);
      top(-hw, hw, 0.1);
      K.ink(0xdedbcd);
      for (const s of [-1, 1]) top(s * (hw - 0.25) - 0.07, s * (hw - 0.25) + 0.07, 0.11);
      for (const a of [-0.95, 0.05]) top(-0.07, 0.07, 0.11, a, a + 0.4);
      return { len: 21 };
    },
  });

  /* which vehicles a style's streets carry (weights), and on which side they keep */
  const COMMON = { sedan: 4, hatch: 3, wagon: 1, suv: 2, van: 1, bus: 0.5, truck: 0.6, police: 0.12, ambulance: 0.1 },
    FLEET = {
      russian: {
        sedan: 5,
        hatch: 2,
        wagon: 1,
        suv: 2,
        van: 1,
        minibus: 1.5,
        bus: 0.6,
        truck: 1,
        police: 0.15,
        ambulance: 0.12,
      },
      northern: { ...COMMON, wagon: 3 },
      mediterranean: { ...COMMON, hatch: 6, van: 1.5 },
      american: { sedan: 3, suv: 4, pickup: 4, van: 1, bus: 0.3, truck: 1, 'police-us': 0.2, ambulance: 0.1 },
      latin: { ...COMMON, hatch: 5, pickup: 1.5, minibus: 1, bus: 1 },
      chinese: { ...COMMON, suv: 3, van: 2, bus: 1 },
      japanese: {
        hatch: 6,
        sedan: 2,
        wagon: 1,
        van: 2,
        minibus: 1,
        bus: 0.5,
        truck: 0.5,
        police: 0.15,
        ambulance: 0.1,
      },
      indian: {
        rickshaw: 5,
        hatch: 4,
        sedan: 1,
        suv: 1,
        minibus: 1,
        bus: 1.2,
        truck: 1.2,
        police: 0.12,
        ambulance: 0.1,
      },
      arabian: { ...COMMON, suv: 4, pickup: 2 },
      african: {
        minibus: 3,
        pickup: 3,
        hatch: 2,
        sedan: 2,
        suv: 1.5,
        truck: 1,
        bus: 0.4,
        police: 0.12,
        ambulance: 0.08,
      },
      turan: {
        sedan: 5,
        suv: 3,
        hatch: 2,
        minibus: 2.5,
        van: 1,
        pickup: 0.5,
        truck: 1.2,
        bus: 0.8,
        police: 0.15,
        ambulance: 0.12,
      },
      tropical: {
        hatch: 3,
        sedan: 2,
        suv: 1.5,
        pickup: 3,
        minibus: 1.5,
        van: 1,
        rickshaw: 1.5,
        bus: 0.8,
        truck: 1,
        police: 0.12,
        ambulance: 0.1,
      },
      brazilian: { ...COMMON, hatch: 7, pickup: 2, minibus: 0.6, bus: 1.6, truck: 1 },
      british: { ...COMMON, hatch: 6, sedan: 2.5, wagon: 1.5, van: 2, bus: 0.2, decker: 1 },
    },
    LEFT = { japanese: true, indian: true, british: true },
    // … and countries that do, of styles that do not
    LEFT_IN =
      'TH MY SG ID BN TL AU NZ PG FJ KE TZ UG ZM ZW MW MZ BW NA ZA LS SZ MU MV CY MT HK MO JM TT BB BS GY SR'.split(
        ' '
      ),
    // (Korea keeps right in towns that look like Japan's; Burma though it once was of the Raj)
    RIGHT_IN = 'KR KP MM'.split(' '),
    left = (style, iso) => !RIGHT_IN.includes(iso) && (!!LEFT[style] || LEFT_IN.includes(iso));
  return { KINDS, FLEET, LEFT, left, PAINTS, BEND };
})();
