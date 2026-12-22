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
      build: K => {
        build(K);
        return { len };
      },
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
  // a bus: a long box, a band of glass, a skirt
  vehicle(
    'bus',
    'Bus',
    11.8,
    { red: 0xb23026, blue: 0x2f6aa8, green: 0x3f7a58, yellow: 0xe0a82a, white: 0xe6e6e0 },
    K => {
      K.ink('body').slab(-5.8, 5.8, 0.4, 1.45, -1.25, 1.25, { t: [0.03, 0.02] });
      cabin(K, -5.75, 5.8, 1.45, 3.05, 1.23, 0.12, 0xe6e6e0);
      K.ink('body*0.85').slab(-5.8, 5.8, 1.42, 1.5, -1.26, 1.26);
      K.ink(DARK).slab(-5.86, 5.86, 0.4, 0.62, -1.18, 1.18);
      wheels(K, [3.6, -3.3], 1.26, 0.48, 0.3);
      lamps(K, -5.8, 5.8, 0.9, 1.1, 0.18);
    },
    300
  );
  // a lorry: a cab and a box body on a frame
  vehicle('truck', 'Lorry', 8.4, { white: 0xe9e9e4, blue: 0x2f5a94, red: 0xa82a24, green: 0x3f6e52 }, K => {
    K.ink(DARK).slab(-4.1, 4.0, 0.55, 0.9, -0.5, 0.5);
    K.ink('body').slab(2.1, 4.1, 0.6, 1.7, -1.2, 1.2, { t: [0.04, 0.04] });
    cabin(K, 2.1, 4.1, 1.7, 2.85, 1.15, 0.22);
    K.ribs(0xd9d7cf, 1.2, RIB.x, 0.25).slab(-4.1, 1.9, 0.95, 3.5, -1.25, 1.25);
    wheels(K, [3.1, -2.1, -3.2], 1.25, 0.5, 0.32);
    lamps(K, -4.1, 4.1, 0.95, 1.08, 0.16);
  });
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
  const COMMON = { sedan: 4, hatch: 3, wagon: 1, suv: 2, van: 1, bus: 0.5, truck: 0.6 },
    FLEET = {
      russian: { sedan: 5, hatch: 2, wagon: 1, suv: 2, van: 1, minibus: 1.5, bus: 0.6, truck: 1 },
      northern: { ...COMMON, wagon: 3 },
      mediterranean: { ...COMMON, hatch: 6, van: 1.5 },
      american: { sedan: 3, suv: 4, pickup: 4, van: 1, bus: 0.3, truck: 1 },
      latin: { ...COMMON, hatch: 5, pickup: 1.5, minibus: 1, bus: 1 },
      chinese: { ...COMMON, suv: 3, van: 2, bus: 1 },
      japanese: { hatch: 6, sedan: 2, wagon: 1, van: 2, minibus: 1, bus: 0.5, truck: 0.5 },
      indian: { rickshaw: 5, hatch: 4, sedan: 1, suv: 1, minibus: 1, bus: 1.2, truck: 1.2 },
      arabian: { ...COMMON, suv: 4, pickup: 2 },
      african: { minibus: 3, pickup: 3, hatch: 2, sedan: 2, suv: 1.5, truck: 1, bus: 0.4 },
    },
    LEFT = { japanese: true, indian: true };
  return { KINDS, FLEET, LEFT, PAINTS, BEND };
})();
