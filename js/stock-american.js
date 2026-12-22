'use strict';
/* Rolling stock of the North American theme: big and square — hood units with walkways and handrails round them,
   knuckle couplers, trains higher than anywhere else (two containers one on the other, two-deck passenger cars).
   Original designs after the families that run there — no class, works or railroad is copied. Gauge 1435 mm, envelope
   3.25 × 6.2 m. This file: what the theme shares, and its locomotives. */
const AMER = { G: 1.435, CPL: 0.45 };
(() => {
  const G = AMER.G;

  /* an end: the end sill whose face is at s · X, and the coupler. A vehicle's coupling face: X + AMER.CPL. */
  AMER.end = (K, s, X, col = 'frame', y0 = 0.74, y1 = 1.1, hw = 1.4) => {
    K.ink(col).slab(s * X - (s > 0 ? 0.14 : 0), s * X + (s > 0 ? 0 : 0.14), y0, y1, -hw, hw);
    PARTS.couplerKnuckle(K, s, X + AMER.CPL);
  };
  /* a pair of sealed-beam headlights side by side on a wall (in a wall's frame), about (x, y) */
  AMER.twin = (K, x, y, channel, r = 0.085) => {
    K.ink(0x1b1d20, KIND.dark).rrect(x - 2.5 * r, y - 1.45 * r, x + 2.5 * r, y + 1.45 * r, 0.04, 0.014);
    K.lampInk(0xfff1cf, channel, 1.5);
    for (const d of [-1, 1]) K.circ(x + d * 1.15 * r, y, r, 0.024, 10);
  };
  /* number boards: lit from behind by night, the number in black (in a wall's frame) */
  AMER.board = (K, x0, y0, x1, y1) => {
    K.ink(0x1b1d20, KIND.dark).rect(x0 - 0.03, y0 - 0.03, x1 + 0.03, y1 + 0.03, 0.012);
    K.lampInk(0xe9e6da, LAMP.night, 0.3).rect(x0, y0, x1, y1, 0.02);
    K.ink(0x171717).greek(x0 + 0.05, y0 + 0.03, x1 - x0 - 0.1, y1 - y0 - 0.02, 1, 0.028);
  };
  /* the steps up to a deck at a corner: treads between the rail and the deck, at x0…x1 */
  AMER.steps = (K, x0, x1, D, z0 = 1.18, z1 = 1.53) => {
    K.ink('frame');
    for (const y of [0.42, 0.8, 1.16]) if (y < D - 0.2) K.slab(x0, x1, y, y + 0.05, z0, z1);
    K.slab(x0 - 0.04, x0, 0.42, D, z1 - 0.04, z1).slab(x1, x1 + 0.04, 0.42, D, z1 - 0.04, z1);
  };
  /* a plough under the end sill at +X (in the frame on top) */
  AMER.plough = (K, X, y1, hw = 1.42, col = 'frame') =>
    K.ink(col).plate(
      [
        [X - 0.22, y1],
        [X - 0.28, 0.32],
        [X + 0.26, 0.22],
        [X + 0.02, y1],
      ],
      -hw,
      hw
    );
  /* a fan under its grille on a roof at (x, y, z) */
  AMER.fan = (K, x, y, r, z = 0) => {
    K.ink(0x1a1b1c, KIND.dark).cyl([x, y - 0.02, z], [x, y + 0.05, z], r * 0.9, r * 0.9, 12, true);
    K.ink('roof*0.8').cyl([x, y - 0.12, z], [x, y + 0.1, z], r, r * 0.97, 12, false);
  };
  const hoodInk = K => (z, end) => {
    if (z === 'roof') K.ink('roof');
    else if (z === 'floor') K.ink('frame');
    else if (z === 1) K.ink('band');
    else K.ink(end ? 'body*0.95' : 'body');
  };
  const HOODS = {
    yellow: { body: 0xdcab1f, band: 0xb9261f, roof: 0x8a8e91, frame: 0x55585b, trim: 0xe8e8e0 },
    orange: { body: 0xd9641c, band: 0x1c1d1f, roof: 0x1c1d1f, frame: 0x2a2c2e, trim: 0xe0c040 },
    blue: { body: 0x1f3f7a, band: 0xdcab1f, roof: 0x1a3566, frame: 0x2a2c2e, trim: 0xe8e8e0 },
    black: { body: 0x26282a, band: 0xd8d8d0, roof: 0x202224, frame: 0x2a2c2e, trim: 0xd8d8d0 },
    red: { body: 0xa82620, band: 0xe0e0d8, roof: 0x55595c, frame: 0x2a2c2e, trim: 0xe8e8e0 },
    green: { body: 0x1f5b3f, band: 0xe0c040, roof: 0x1a4a34, frame: 0x2a2c2e, trim: 0xe8e8e0 },
  };

  /* ---------- the road diesel: six axles, a wide cab behind a short nose, a long hood that flares over the
     radiators at its rear; the cab's front a shallow V; made to run two or three together, one turned round ---------- */
  STOCK.def('am-road', {
    theme: 'american',
    kind: 'loco',
    power: 'diesel',
    title: 'Road diesel (C-C)',
    gauge: G,
    liveries: HOODS,
    build(K) {
      const XD = 10.7,
        CP = XD + AMER.CPL,
        hw = 1.55,
        D = 1.62,
        HW = 0.92,
        CW = 1.5,
        XC0 = 6.1,
        XC1 = 8.3,
        XN = 10.05,
        XH = 10.0,
        ink = hoodInk(K),
        hood = K.section({ hw: HW, y0: D, y1: 4.3, y2: 4.55, ys: [2.55, 2.8], n: 3, pow: 2.8 }),
        cab = K.section({ hw: CW, y0: D, y1: 4.3, y2: 4.68, ys: [2.55, 2.8], n: 4, pow: 2.2 }),
        nose = K.section({ hw: 1.12, y0: D, y1: 2.98, y2: 3.18, ys: [2.55, 2.8], n: 3, pow: 2.6 });
      // the frame: a deck from end to end, the hood, the cab and the nose standing on it
      K.ink('frame').slab(-XD, XD, 1.3, D, -hw, hw);
      PARTS.hood(K, hood, -XH, XC0, ink);
      /* the cab: a roof that is only just round, and a front that is a shallow V — each windscreen stands at a small
         angle to the track; the headlights and the number boards in a box at its top */
      const V = 0.3,
        back = cab.map(([y, z]) => [XC0, y, z]),
        vee = cab.map(([y, z]) => [XC1 + V * (1 - Math.abs(z) / CW), y, z]),
        NC = cab.length;
      K.loft([{ pts: back }, { pts: vee }], { crease: 30, cell: (i, j) => (ink(cab.zone(j), false), true) });
      K.capSym(back, [-1, 0, 0], [0, 1], { cell: k => (ink(k < cab.sides ? cab.zone(k) : 'roof', true), true) });
      for (let k = 0; k + 1 <= NC - 2 - k; k++) {
        const l0 = vee[k],
          r0 = vee[NC - 1 - k],
          l1 = vee[k + 1],
          r1 = vee[NC - 2 - k],
          c0 = [XC1 + V, l0[1], 0],
          c1 = [XC1 + V, l1[1], 0];
        if (k < cab.sides) ink(cab.zone(k), true);
        else K.ink('body*0.95');
        K.quadO(l0, c0, c1, l1, [1, 0, -1]).quadO(c0, r0, r1, c1, [1, 0, 1]);
      }
      for (const zs of [-1, 1])
        K.at(K.frame(XC1 + V / 2, 0, (zs * CW) / 2, Math.atan2(CW, zs * V)), () =>
          K.pane(-0.58, 3.34, 0.58, 4.06, { mode: GLASS.cab, r: 0.07, frame: 0x1c1d1f, fw: 0.03 })
        );
      K.ink('body*0.95').slab(XC1 + V - 0.2, XC1 + V + 0.1, 4.14, 4.44, -0.64, 0.64);
      K.end(1, XC1 + V + 0.1, () => {
        AMER.twin(K, 0, 4.29, LAMP.fw, 0.075);
        for (const z of [-1, 1]) AMER.board(K, z * 0.42 - 0.16, 4.22, z * 0.42 + 0.16, 4.36);
      });
      PARTS.hood(K, nose, XC1, XN, ink);
      // the radiators: the hood's top spread out over the walkways, air drawn in under the wings and at their sides
      K.ink('body').prism(
        [
          [3.7, -0.9],
          [4.04, -1.42],
          [4.6, -1.42],
          [4.68, -1.2],
          [4.68, 1.2],
          [4.6, 1.42],
          [4.04, 1.42],
          [3.7, 0.9],
        ],
        -XH + 0.06,
        -7.0
      );
      for (const x of [-9.15, -7.85]) AMER.fan(K, x, 4.7, 0.58);
      for (const s of [-1, 1]) {
        K.side(s, 1.42, () => K.ribs(0x1d1f21, 0.07, RIB.x, 1).rect(-XH + 0.2, 4.1, -7.14, 4.56, 0.012));
        K.side(s, HW, () => {
          K.ribs(0x1d1f21, 0.09, RIB.y, 1).rect(-9.8, 2.9, -7.1, 3.66, 0.012);
          // the engine room's doors, tall and narrow; the air intake behind the cab; the dynamic brake's grids
          K.ink('body*0.95');
          for (let k = 0; k < 12; k++) {
            const x = -6.7 + k * 0.74;
            K.rect(x, D + 0.1, x + 0.68, 2.5, 0.012).rect(x, 2.86, x + 0.68, 3.74, 0.012);
          }
          K.ribs(0x1d1f21, 0.08, RIB.y, 1).rect(2.5, 3.2, 5.8, 3.74, 0.012).rect(3.0, 3.86, 5.6, 4.24, 0.012);
          K.ink('band').greek(-5.6, 3.92, 4.4, 0.3, 1, 0.012);
        });
        K.side(s, CW, () => {
          // the cab: a sliding window, the number under it
          K.pane(6.5, 3.26, 7.9, 4.06, { mode: GLASS.cab, r: 0.06, frame: 0x1c1d1f, fw: 0.03 });
          K.ink(0x1c1d1f).rect(7.19, 3.26, 7.22, 4.06, 0.024);
          K.ink('trim').greek(6.7, 2.94, 1.0, 0.3, 1, 0.012);
        });
      }
      /* the dynamic brake's blister and its fan, the exhaust, hatches; on the cab: the air conditioner, horns, an
         aerial's dome */
      K.ink('roof*0.9').slab(2.9, 5.7, 4.44, 4.72, -0.78, 0.78, { t: [0.2, 0.16] });
      AMER.fan(K, 4.3, 4.74, 0.5);
      K.ink(0x2a2a2a).slab(0.2, 0.9, 4.46, 4.76, -0.26, 0.26, { t: [0.05, 0.05] });
      K.ink(0x0c0c0c, KIND.dark).slab(0.3, 0.8, 4.76, 4.77, -0.18, 0.18);
      K.ink('roof*0.9');
      for (const x of [-5.4, -3.2, -1.2]) K.slab(x - 0.8, x + 0.8, 4.48, 4.6, -0.5, 0.5);
      K.ink('roof*0.85').slab(6.5, 7.5, 4.58, 4.84, -0.5, 0.5, { t: [0.08, 0.08] });
      K.ink(0xc9cccd, KIND.metal);
      for (const z of [-0.26, 0, 0.26]) K.cyl([7.72, 4.86, z], [8.07, 4.9, z], 0.03, 0.07, 6, true);
      K.slab(7.8, 7.88, 4.62, 4.88, -0.32, 0.32);
      K.ink(0xe6e6e0).cyl([6.4, 4.58, -0.8], [6.4, 4.76, -0.8], 0.14, 0.06, 8, true);
      // the cab's back: a window and a door each side of the hood
      K.at(K.frame(XC0, 0, 0, -Math.PI / 2), () => {
        for (const z of [-1, 1]) {
          K.ink('body*0.93').rect(z * 1.2 - 0.26, D + 0.02, z * 1.2 + 0.26, 4.1, 0.012);
          K.pane(z * 1.2 - 0.18, 3.3, z * 1.2 + 0.18, 4.0, { mode: GLASS.cab, r: 0.04, frame: 0x1c1d1f, fw: 0.025 });
        }
      });
      // the nose: its door, a grab each side, sand filler lids on top
      K.end(1, XN, () => {
        K.ink('body*0.9').rect(-0.36, D + 0.04, 0.36, 2.94, 0.012);
        K.ink('trim', KIND.metal);
        for (const z of [-0.5, 0.5]) PARTS.grab(K, z, D + 0.4, D + 1.2);
      });
      K.ink('roof*0.85');
      K.sym(() => K.slab(9.3, 9.7, 3.0, 3.14, 0.5, 0.85));
      // the hood's rear: the headlights, number boards, a door
      K.end(-1, XH, () => {
        AMER.twin(K, 0, 3.95, LAMP.rw);
        for (const z of [-1, 1]) AMER.board(K, z * 0.52 - 0.24, 4.16, z * 0.52 + 0.24, 4.32);
        K.ink('body*0.9').rect(-0.34, D + 0.04, 0.34, 3.6, 0.012);
      });
      for (const s of [-1, 1]) {
        const white = s > 0 ? LAMP.fw : LAMP.rw;
        // ditch lights low on the end, the plough, steps at the corners, the end's rail
        K.end(s, XD, () => {
          for (const z of [-1, 1]) K.lamp(z * 1.06, 1.46, 0.085, 0xfff1cf, white, 1.2, 0.014);
          K.ink('band').greek(-0.5, 1.38, 1.0, 0.16, 1, 0.012);
        });
        PARTS.couplerKnuckle(K, s, CP, 0.88, 0);
        K.at(K.frame(0, 0, 0, s > 0 ? 0 : Math.PI), () => {
          AMER.plough(K, XD, 1.3);
          K.sym(() => AMER.steps(K, XD - 0.82, XD - 0.3, D));
          K.ink('trim', KIND.metal);
          for (const z of [-1, 1])
            K.tube(
              [
                [XD - 0.05, D, z * 1.5],
                [XD - 0.05, D + 1.05, z * 1.5],
                [XD - 0.05, D + 1.05, z * 0.42],
                [XD - 0.05, D, z * 0.42],
              ],
              0.02,
              4
            );
        });
      }
      K.ink('trim', KIND.metal);
      K.sym(() => {
        PARTS.handrail(K, -XD + 0.95, XC0 - 0.2, D, hw - 0.04);
        PARTS.handrail(K, XC1 + 0.15, XD - 0.95, D, hw - 0.04);
      });
      // the fuel tank between the bogies, an air reservoir each side over it
      K.ink('frame').prism(
        [
          [1.3, -1.3],
          [0.66, -1.3],
          [0.36, -1.0],
          [0.36, 1.0],
          [0.66, 1.3],
          [1.3, 1.3],
        ],
        -3.3,
        3.3
      );
      K.ink(0x3a3c3e);
      K.sym(() => PARTS.tank(K, -3.0, -0.2, 1.14, 1.43, 0.13, 8));
      PARTS.bogieLoco(K, -6.55, G, { wb: 2.0, r: 0.53, leaf: false });
      PARTS.bogieLoco(K, 6.55, G, { wb: 2.0, r: 0.53, leaf: false });
      return { couplers: [-CP, CP], bogies: [-6.55, 6.55], smoke: [0.55, 4.82, 0] };
    },
  });

  /* ---------- the streamliner: a passenger diesel of the old school — a blunt round nose under a raked windscreen,
     smooth sides with portholes under a long grille (the nose short and round, the windscreen a low band), a flat rear to couple a second unit or the train ---------- */
  STOCK.def('am-streamliner', {
    theme: 'american',
    kind: 'loco',
    power: 'diesel',
    title: 'Streamlined passenger diesel (A1A-A1A)',
    gauge: G,
    liveries: {
      silver: { body: 0xb9bdc0, band: 0xb9261f, roof: 0x5a5e62, frame: 0x2a2c2e, trim: 0xd8dada },
      blue: { body: 0x1f3f7a, band: 0xdcab1f, roof: 0x1a2f55, frame: 0x2a2c2e, trim: 0xd8dada },
      green: { body: 0x2a4f3a, band: 0xd9a441, roof: 0x23382c, frame: 0x2a2c2e, trim: 0xd8dada },
      tuscan: { body: 0x6e2a22, band: 0xd9b45a, roof: 0x3c2a27, frame: 0x2a2c2e, trim: 0xd8dada },
      orange: { body: 0xd9641c, band: 0x7a2d1c, roof: 0x55595c, frame: 0x2a2c2e, trim: 0xd8dada },
    },
    build(K) {
      const hw = 1.52,
        XR = 10.3,
        XC = 7.0,
        XW = 7.95,
        XM = XC + 0.14 + (XW - XC - 0.14) * 0.38,
        LN = 2.2,
        RISE = 0.75,
        ROUND = 2.2,
        round = u => Math.pow(1 - Math.pow(u, ROUND), 1 / ROUND),
        CP = XR + AMER.CPL,
        YC = 2.15,
        Y = { f: 1.12, sole: 1.42, b0: 2.0, b1: 2.34, w: 3.08, cant: 4.0, top: 4.5 },
        ring = K.section({ hw, y0: Y.f, y1: Y.cant, y2: Y.top, ys: [Y.sole, Y.b0, Y.b1, Y.w], n: 5, pow: 2.4 }),
        NS = ring.sides,
        NR = ring.length - 1 - 2 * NS,
        /* a ring of the front: what stands above the nose's deck drawn down to it by f (the windscreen is where f
           falls), then all of it drawn in toward the nose's middle by s */
        at = (x, f, s) =>
          ring.map(([y, z]) => {
            const yy = y <= Y.w ? y : Y.w + (y - Y.w) * f;
            return [x, yy >= YC ? YC + (yy - YC) * s : YC - (YC - yy) * (1 - (1 - s) * RISE), z * s];
          }),
        st = [
          { pts: at(-XR, 1, 1) },
          { pts: at(XC, 1, 1) },
          { pts: at(XC + 0.14, 0.94, 1) },
          { pts: at(XM, 0.62, 0.995) },
          { pts: at(XW, 0.1, 0.985) },
        ],
        APEX = Y.w + (Y.top - Y.w) * 0.1,
        // where the nose's top line is y high
        noseX = y => XW + LN * Math.pow(1 - Math.pow((y - YC) / (APEX - YC), ROUND), 1 / ROUND);
      for (const u of [0.3, 0.55, 0.75, 0.88, 0.96, 0.995]) st.push({ pts: at(XW + LN * u, 0.1, round(u)) });
      K.loft(st, {
        crease: 38,
        cell(i, j) {
          const z = ring.zone(j),
            // a roof cell's place counted in from the cantrail
            e = z === 'roof' ? Math.min(j - NS, NR - 1 - (j - NS)) : -1;
          if (z === 'roof') {
            // (the windscreen: the lower part of the front's slope, between two wide pillars)
            if (i === 3 && e >= 2) K.glass(GLASS.cab, Y.w);
            else K.ink(i === 2 || i === 3 ? 'body' : 'roof');
          } else if (z === 'floor') K.ink('frame');
          else if (z === 2) K.ink('band');
          else K.ink('body');
        },
      });
      K.capSym(st[st.length - 1].pts, [1, 0, 0], [0, 1], { cell: () => (K.ink('body*0.96'), true) });
      K.capSym(st[0].pts, [-1, 0, 0], [0, 1], {
        cell: k => (K.ink(k < NS ? (ring.zone(k) === 2 ? 'band' : 'body*0.93') : 'roof'), true),
      });
      // the windscreen's centre post; the headlight in the nose, a second lamp over it; the pilot
      K.ink('body').tube(
        [
          [XM - 0.01, Y.w + (Y.top - Y.w) * 0.62 + 0.01, 0],
          [XW + 0.02, Y.w + 0.16, 0],
        ],
        0.05,
        4
      );
      PARTS.headlight(K, noseX(2.76) - 0.2, 2.76, LAMP.fw, 'body', 0.19);
      PARTS.headlight(K, noseX(3.16) - 0.12, 3.16, LAMP.fw, 'roof', 0.15);
      // (the pilot: an apron that follows the nose round, from under it down to the rails)
      K.ink('body*0.9').loft(
        [0.7, 0.8, 0.88, 0.96, 0.995].map(u => {
          const s = round(u),
            x = XW + LN * u,
            w = hw * s * 0.97,
            top = YC - (YC - Y.f) * (1 - (1 - s) * RISE) + 0.12;
          return {
            pts: [
              [x, 0.3, -w],
              [x, top, -w],
              [x, top, w],
              [x, 0.3, w],
            ],
          };
        }),
        { crease: 40, caps: 'both' }
      );
      PARTS.couplerKnuckle(K, 1, CP, 0.88, 0);
      for (const s of [-1, 1])
        K.side(s, hw, () => {
          // the cab's window and door; four portholes; the grille along the top; the name
          K.pane(5.72, 3.2, 6.86, 3.88, { mode: GLASS.cab, r: 0.1, frame: 0x1c1d1f, fw: 0.03 });
          K.ink('body*0.94').rect(4.66, Y.sole, 5.36, 3.94, 0.012);
          K.pane(4.82, 3.22, 5.2, 3.84, { mode: GLASS.cab, r: 0.06, frame: 0x1c1d1f, fw: 0.025, off: 0.014 });
          K.ink('trim', KIND.metal);
          PARTS.grab(K, 4.56, Y.sole + 0.1, 3.0);
          PARTS.grab(K, 5.46, Y.sole + 0.1, 3.0);
          K.ribs(0x8d9296, 0.07, RIB.x, 1).rect(-9.7, 3.3, 4.2, 3.84, 0.012);
          K.ink('trim').rect(-9.74, 3.84, 4.24, 3.88, 0.014).rect(-9.74, 3.26, 4.24, 3.3, 0.014);
          for (const x of [-7.2, -4.2, -1.2, 1.8]) {
            K.ink('trim', KIND.metal).circ(x, 2.72, 0.33, 0.012, 14);
            K.glass(GLASS.dark, 2.4).circ(x, 2.72, 0.27, 0.02, 14);
          }
          K.ink('band').greek(2.5, 2.56, 1.8, 0.36, 1, 0.012);
          K.ink('frame');
          for (const y of [0.52, 0.86]) K.slab(4.62, 5.4, y, y + 0.05, -0.2, 0.06);
        });
      // the rear: a door in its rubber frame
      K.end(-1, XR, () => {
        K.ink(0x15181a, KIND.dark).rect(-0.4, 1.5, 0.4, 3.4, 0.01);
        K.ink(0x1c1c1d, KIND.dark);
        K.slab(-0.6, -0.42, 1.4, 3.5, 0, 0.24).slab(0.42, 0.6, 1.4, 3.5, 0, 0.24).slab(-0.6, 0.6, 3.36, 3.54, 0, 0.24);
      });
      AMER.end(K, -1, XR, 'frame', 0.74, Y.f, 1.3);
      /* the roof: four fans, two stacks between them, a hatch; the horns over the cab */
      for (const x of [-8.2, -6.4, 1.2, 3.0]) AMER.fan(K, x, Y.top + 0.02, 0.55);
      K.ink(0x2a2a2a);
      for (const x of [-3.6, -1.6])
        K.slab(x - 0.25, x + 0.25, Y.top - 0.04, Y.top + 0.2, -0.2, 0.2, { t: [0.04, 0.04] });
      K.ink(0x0c0c0c, KIND.dark);
      for (const x of [-3.6, -1.6]) K.slab(x - 0.16, x + 0.16, Y.top + 0.2, Y.top + 0.21, -0.12, 0.12);
      K.ink(0xc9cccd, KIND.metal);
      for (const z of [-0.45, 0.45]) K.cyl([6.0, Y.top + 0.02, z], [6.5, Y.top + 0.1, z], 0.03, 0.08, 6, true);
      // under the floor: the fuel and water tanks behind a skirt, battery boxes
      K.ink('frame').slab(-2.5, 2.5, 0.4, Y.f, -1.2, 1.2);
      K.sym(() => K.slab(-2.9, -2.5, 0.6, Y.f, 0.7, 1.3).slab(2.5, 2.9, 0.6, Y.f, 0.7, 1.3));
      PARTS.bogieLoco(K, -6.0, G, { wb: 2.15, r: 0.46 });
      PARTS.bogieLoco(K, 6.0, G, { wb: 2.15, r: 0.46 });
      return { couplers: [-CP, CP], bogies: [-6.0, 6.0], smoke: [-2.6, Y.top + 0.25, 0] };
    },
  });

  /* ---------- the switcher: a cab at the rear, a narrow hood ahead of it with the radiator in its front, footboards
     and rails all round ---------- */
  STOCK.def('am-switcher', {
    theme: 'american',
    kind: 'loco',
    power: 'diesel',
    title: 'Switcher (B-B)',
    gauge: G,
    liveries: HOODS,
    build(K) {
      const XD = 6.3,
        CP = XD + AMER.CPL,
        hw = 1.5,
        D = 1.45,
        HW = 0.86,
        CW = 1.46,
        XH = 5.55,
        XC0 = -5.9,
        XC1 = -3.6,
        ink = hoodInk(K),
        hood = K.section({ hw: HW, y0: D, y1: 3.5, y2: 3.72, ys: [2.3, 2.5], n: 3, pow: 2.4 }),
        cab = K.section({ hw: CW, y0: D, y1: 3.95, y2: 4.4, ys: [2.3, 2.5], n: 4, pow: 2 });
      K.ink('frame').slab(-XD, XD, 1.18, D, -hw, hw);
      PARTS.hood(K, hood, XC1, XH, ink);
      PARTS.hood(K, cab, XC0, XC1, ink);
      for (const s of [-1, 1]) {
        K.side(s, HW, () => {
          // the hood's doors, louvres in every other one
          for (let k = 0; k < 8; k++) {
            const x = -3.3 + k * 1.06;
            K.ink('body*0.95')
              .rect(x, D + 0.1, x + 0.98, 2.26, 0.012)
              .rect(x, 2.54, x + 0.98, 3.4, 0.012);
            if (k % 2) K.ribs(0x26282a, 0.07, RIB.y, 1).rect(x + 0.14, 2.7, x + 0.84, 3.2, 0.02);
          }
        });
        K.side(s, CW, () => {
          for (const x of [-5.62, -4.62])
            K.pane(x, 3.0, x + 0.74, 3.76, { mode: GLASS.cab, r: 0.05, frame: 0x1c1d1f, fw: 0.03 });
          K.ink('trim').greek(-5.3, 1.8, 1.1, 0.34, 1, 0.012);
        });
      }
      // the radiator in the hood's front, the headlights over it; the cab's windows each side of the hood
      K.end(1, XH, () => {
        K.ribs(0x1d1f21, 0.07, RIB.y, 1).rect(-0.66, 1.75, 0.66, 3.14, 0.012);
        K.ink('body*0.85').rect(-0.7, 3.14, 0.7, 3.18, 0.014).rect(-0.7, 1.71, 0.7, 1.75, 0.014);
        AMER.twin(K, 0, 3.38, LAMP.fw, 0.075);
      });
      K.at(K.frame(XC1, 0, 0, Math.PI / 2), () => {
        for (const z of [-1, 1])
          K.pane(z * 1.15 - 0.2, 3.0, z * 1.15 + 0.2, 3.76, { mode: GLASS.cab, r: 0.04, frame: 0x1c1d1f, fw: 0.025 });
      });
      // the cab's back: two windows, the door between them, the headlights over it
      K.end(-1, -XC0, () => {
        for (const z of [-1, 1])
          K.pane(z * 0.94 - 0.36, 3.0, z * 0.94 + 0.36, 3.76, { mode: GLASS.cab, r: 0.05, frame: 0x1c1d1f, fw: 0.03 });
        K.ink('body*0.93').rect(-0.34, D + 0.02, 0.34, 3.7, 0.012);
        K.pane(-0.22, 3.04, 0.22, 3.6, { mode: GLASS.cab, r: 0.04, frame: 0x1c1d1f, fw: 0.025, off: 0.014 });
        AMER.twin(K, 0, 4.0, LAMP.rw, 0.075);
      });
      /* on the hood: two stacks, the bell, sand lids, a fan by the radiator; a horn and a vent on the cab */
      for (const x of [0.6, 2.2]) {
        K.ink(0x242424).cyl([x, 3.68, 0], [x, 4.16, 0], 0.1, 0.12, 8, false);
        K.ink(0x0c0c0c, KIND.dark).cyl([x, 4.15, 0], [x, 4.16, 0], 0.1, 0.1, 8, true);
      }
      AMER.fan(K, 4.6, 3.74, 0.5);
      K.ink(0xb9a14a, KIND.metal).cyl([-1.2, 3.7, 0], [-1.2, 3.96, 0], 0.13, 0.03, 8, true);
      K.ink('roof*0.85');
      for (const x of [-2.6, 3.4]) K.slab(x - 0.3, x + 0.3, 3.66, 3.76, -0.3, 0.3);
      K.ink(0xc9cccd, KIND.metal).cyl([-4.4, 4.44, 0.5], [-4.0, 4.48, 0.5], 0.03, 0.07, 6, true);
      K.slab(-4.34, -4.28, 4.3, 4.46, 0.46, 0.54);
      for (const s of [-1, 1]) {
        // each end: the sill in the band's colour, a footboard, steps, the rail
        K.ink('band').slab(s * XD - (s > 0 ? 0.14 : 0), s * XD + (s > 0 ? 0 : 0.14), 0.74, 1.18, -hw, hw);
        PARTS.couplerKnuckle(K, s, CP, 0.88, 0);
        K.at(K.frame(0, 0, 0, s > 0 ? 0 : Math.PI), () => {
          K.ink('frame').slab(XD - 0.05, XD + 0.3, 0.3, 0.36, -1.4, -0.3);
          K.slab(XD - 0.05, XD + 0.3, 0.3, 0.36, 0.3, 1.4);
          K.sym(() => {
            K.slab(XD + 0.02, XD + 0.08, 0.36, 0.74, 0.5, 0.58);
            AMER.steps(K, XD - 0.78, XD - 0.26, D, 1.14, 1.49);
          });
          K.ink('trim', KIND.metal).tube(
            [
              [XD - 0.05, D, -1.45],
              [XD - 0.05, D + 1.0, -1.45],
              [XD - 0.05, D + 1.0, 1.45],
              [XD - 0.05, D, 1.45],
            ],
            0.02,
            4
          );
        });
      }
      K.ink('trim', KIND.metal);
      K.sym(() => PARTS.handrail(K, XC1 + 0.15, XD - 0.9, D, hw - 0.04));
      // the fuel tank under the middle, an air tank each side
      K.ink('frame').slab(-1.2, 1.2, 0.4, 1.18, -1.1, 1.1);
      K.ink(0x3a3c3e);
      K.sym(() => PARTS.tank(K, -1.15, 1.15, 0.95, 1.28, 0.16, 8));
      PARTS.bogieLoco(K, -3.6, G, { axles: 2, wb: 2.44, r: 0.51 });
      PARTS.bogieLoco(K, 3.6, G, { axles: 2, wb: 2.44, r: 0.51 });
      return { couplers: [-CP, CP], bogies: [-3.6, 3.6], smoke: [0.6, 4.2, 0] };
    },
  });
})();
