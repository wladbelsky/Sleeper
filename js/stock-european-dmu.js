'use strict';
/* The branch lines' diesel train of the European / 1435 mm theme (see js/stock-european.js for the theme): a low light
   car with a round nose, one great windscreen, a dark ribbon of windows, two wide doors a side on a floor let down
   between the bogies; its engine and its radiators ride on the roof behind. Two of them back to back are a train;
   trains of two run coupled. An original design: no class, works or operator is copied. */
(() => {
  const G = EUR.G,
    X = 10.4,
    hw = 1.42,
    REAR = 0.34, // m from its rear wall to the coupling
    Y = { f: 1.02, sole: 1.24, b0: 2.24, b1: 2.36, w1: 3.3, cant: 3.5, top: 4.06 },
    WELL = { x: 5.3, y: 0.46 },
    GASKET = 0x1c1d1f;
  const LIVERIES = {
    red: { body: 0xb5261f, band: 0xd9dbda, roof: 0x8f9396, frame: 0x3a3d40, trim: 0xc8cacb },
    green: { body: 0xe4e6e3, band: 0x2f8a4e, roof: 0x8f9396, frame: 0x3a3d40, trim: 0xc8cacb },
    blue: { body: 0x1f4b8c, band: 0xf0c52a, roof: 0x7a7e82, frame: 0x30333a, trim: 0xc8cacb },
    yellow: { body: 0xeab81e, band: 0x24272a, roof: 0x8f9396, frame: 0x3a3d40, trim: 0xc8cacb },
  };
  function build(K) {
    const ring = K.section({ hw, y0: Y.f, y1: Y.cant, y2: Y.top, ys: [Y.sole, Y.b0, Y.b1, Y.w1], n: 6, pow: 2.3 }),
      NOSE = { ring, hw, XF: X - 1.3, R: 1.2, nk: 8, wy: Y.b1, rake: 17, bulge: 0.34, chin: 0.16, chinY: Y.sole },
      lean = PARTS.lean(NOSE),
      doors = [],
      XN = PARTS.body(K, {
        ...NOSE,
        XR: X,
        screen: 3,
        wrap: 4,
        cols: [0, 0.03, 0.97, 1],
        paint(z, where) {
          if (z === 'roof') K.ink('roof');
          else if (z === 'floor' || z === 0) K.ink('frame');
          else if (where === 'end') K.ink('body*0.93');
          else if (z === 2) K.ink('band');
          else if (z === 3) K.ink(0x15181a, KIND.dark);
          else K.ink('body');
        },
      });
    EUR.cornerLamps(K, 1, NOSE, LAMP.fw, LAMP.fr, 1.74, 4, 6);
    K.at(K.frame(XN + 0.01 - lean(3.64), 3.64, 0, Math.PI / 2), () => K.lamp(0, 0, 0.08, 0xfff1cf, LAMP.fw, 0.9, 0.03));
    // where it goes, lit, in the top of the windscreen; the number on its nose
    K.at(K.frame(XN + 0.02 - lean(3.15), 0, 0, Math.PI / 2), () => {
      K.lampInk(0xf6b23a, LAMP.night, 0.6).rect(-0.5, 3.11, 0.5, 3.25, 0);
      K.ink(0x1a1a1a).greek(-0.42, 3.14, 0.84, 0.08, 1, 0.008);
    });
    K.end(1, XN, () => K.ink('trim').greek(-0.26, 1.7, 0.52, 0.12, 1, 0.014));
    EUR.end(K, 1, X - 0.28);

    // the floor let down between the bogies
    K.ink('body').plate(
      [
        [-WELL.x - 0.5, Y.f + 0.01],
        [-WELL.x, WELL.y],
        [WELL.x, WELL.y],
        [WELL.x + 0.5, Y.f + 0.01],
      ],
      -hw,
      hw
    );
    for (const s of [-1, 1])
      K.side(s, hw, () => {
        // (what the body's sill would draw over the let-down side)
        K.ink('body').rect(-WELL.x - 0.3, Y.f - 0.02, WELL.x + 0.3, Y.sole + 0.01, 0.006);
        K.ink('frame').rect(-WELL.x, WELL.y, WELL.x, WELL.y + 0.14, 0.01);
        for (const x of [-9.3, -7.75, -6.2, -4.65, -1.5, 0, 1.5, 4.65, 6.2])
          K.pane(x - 0.7, 2.43, x + 0.7, 3.22, { r: 0.1, frame: GASKET, fw: 0.025, off: 0.013 });
        for (const m of [-3.08, 3.08]) EUR.door(K, s, m - 0.68, m + 0.68, 0.66, 3.32, doors, 0.1);
        EUR.cabSide(K, 7.35, Y.sole + 0.02, 2.46, 3.18);
        // the engine's louvres, its stores' doors
        K.ribs('body*0.74', 0.075, RIB.y, 1).rect(-9.95, 1.36, -8.5, 1.84, 0.012);
        K.ink('body*0.94').rect(5.95, 1.34, 7.1, 1.84, 0.012).rect(-8.2, 1.34, -6.4, 1.84, 0.012);
      });
    K.end(-1, X, () => EUR.gangway(K, LAMP.rr, 1.3, 3.2));
    K.ink('frame').slab(-X - REAR, -X + 0.2, 0.72, 0.98, -0.3, 0.3);

    /* the roof: the radiators and the engine in two long hoods, the exhaust between them, the cooler of the saloon */
    K.ribs('roof*0.84', 0.09, RIB.x, 1);
    K.slab(-9.9, -7.4, Y.top - 0.2, Y.top + 0.3, -0.84, 0.84, { t: [0.12, 0.16] });
    K.slab(-6.3, -3.9, Y.top - 0.2, Y.top + 0.26, -0.84, 0.84, { t: [0.12, 0.16] });
    K.slab(1.2, 3.6, Y.top - 0.2, Y.top + 0.16, -0.7, 0.7, { t: [0.12, 0.16] });
    K.ink(0x1a1b1c, KIND.dark).cyl([-8.65, Y.top + 0.2, 0], [-8.65, Y.top + 0.32, 0], 0.5, 0.5, 14, true);
    K.ink(0x6d7072, KIND.metal).cyl([-6.85, Y.top - 0.1, 0.3], [-6.85, Y.top + 0.42, 0.3], 0.13, 0.12, 9, true);
    K.ink('roof*0.8').slab(7.2, 7.9, Y.top - 0.1, Y.top + 0.08, -0.5, 0.5, { t: [0.1, 0.1] });
    PARTS.bogieCoach(K, -7.55, G, { wb: 2.0 });
    PARTS.bogieCoach(K, 7.55, G, { wb: 2.0 });
    return {
      couplers: [-X - REAR, X - 0.28 + EUR.BUF],
      bogies: [-7.55, 7.55],
      smoke: [-6.85, Y.top + 0.45, 0.3],
      pose(b, st) {
        for (const d of doors) {
          b[d.b].z = d.dz * Math.min(1, st.doors * 4);
          b[d.b].x = d.dx * Math.max(0, (st.doors - 0.2) / 0.8);
        }
      },
    };
  }
  STOCK.def('eur-dmu-end', {
    theme: 'european',
    kind: 'loco',
    power: 'diesel',
    set: true, // (it drives itself: nothing is uncoupled from it)
    title: 'Branch line diesel car',
    gauge: G,
    liveries: LIVERIES,
    build,
  });
})();
