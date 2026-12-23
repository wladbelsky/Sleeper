'use strict';
/* Special cars (stage 8; the user, 2026-12-23: "without any purpose, simply fun"): what some awards give instead of an
   ornament (js/awards.js `CARS`). Of no railway: they run in any train, a terminal and a yard leave them alone
   (`kind: 'special'`), a locomotive that is changed takes none of them with it — but for the snow plough, which is
   pushed ahead of it (js/flair.js `painted`).
   What moves by itself on them is `meta.live(bones, st, dt, v)`, called every step (js/stock.js); it may give back
   { fw }: how bright the lamps of that channel burn. Gauge 1435 mm; envelope 3.4 × 5.5 m. */
(() => {
  const G = 1.435,
    TAU = Math.PI * 2,
    WHITE = 0xe9e7de,
    DARK = 0x24272a,
    YELLOW = 0xf0b41c,
    BRASS = 0xc99a3c;
  const COAT = [0xb8402e, 0x2f5f8a, 0xe0b040, 0x4a7a4a, 0x7a4a7a, 0xd8d4c8, 0x35384a, 0xc8703a],
    SKIN = [0xe0b99a, 0xc99a78, 0x9a6a4a, 0x6a4632],
    HAIR = [0x2a2320, 0x5a4634, 0x1c1c1c, 0x8a8a84, 0xb08d3a];
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  /* somebody at (x, y, z) who looks `ry` (0: toward +z); o: sit, up (an arm raised: an umbrella, a tool) */
  function figure(K, r, x, y, z, ry, o = {}) {
    K.at(K.frame(x, y, z, ry), () => {
      const h = o.sit ? 0.42 : 0.84,
        coat = o.coat ?? pick(r, COAT);
      K.ink(0x2c2f3a);
      if (o.sit)
        for (const s of [-1, 1]) {
          K.slab(s * 0.1 - 0.07, s * 0.1 + 0.07, 0.34, 0.5, -0.08, 0.42);
          K.slab(s * 0.1 - 0.06, s * 0.1 + 0.06, 0, 0.36, 0.3, 0.42, { skip: '-y+y' });
        }
      else for (const s of [-1, 1]) K.slab(s * 0.1 - 0.07, s * 0.1 + 0.07, 0, 0.86, -0.08, 0.08, { skip: '-y+y' });
      K.ink(coat).slab(-0.21, 0.21, h - 0.04, h + 0.62, -0.125, 0.125, { t: [0.03, 0.015] });
      for (const s of [-1, 1])
        if (s > 0 && o.up)
          K.tube(
            [
              [0.24, h + 0.56, 0],
              [0.3, h + 0.5, 0.26],
              [0.22, h + 0.72, 0.34],
            ],
            0.05,
            4
          );
        else K.slab(s * 0.25 - 0.045, s * 0.25 + 0.045, h + 0.02, h + 0.58, -0.07, 0.07, { skip: '+y' });
      K.ink(pick(r, SKIN)).slab(-0.1, 0.1, h + 0.64, h + 0.89, -0.105, 0.105, { t: [0.015, 0.015], skip: '-y' });
      if (o.hat) {
        K.ink(o.hat).cyl([0, h + 0.86, 0], [0, h + 0.88, 0], 0.24, 0.24, 9, true);
        K.cyl([0, h + 0.88, 0], [0, h + 1.0, 0], 0.13, 0.11, 8, true);
      } else K.ink(pick(r, HAIR)).slab(-0.108, 0.108, h + 0.81, h + 0.93, -0.115, 0.07, { skip: '-y' });
      if (o.up === 'umbrella') {
        const c = pick(r, [0xc8402e, 0xe8b830, 0x2f7a9a, 0xe8e4d8, 0x6aa04a]),
          y1 = h + 1.18;
        K.ink(0x55595c).cyl([0.22, h + 0.62, 0.34], [0.1, y1 + 0.28, 0.1], 0.014, 0.014, 4, false);
        // (eight gores by turns, seen from above and from below)
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU,
            b = ((i + 1) / 8) * TAU,
            m = [0.1, y1 + 0.26, 0.1],
            p = [0.1 + 0.66 * Math.cos(a), y1, 0.1 + 0.66 * Math.sin(a)],
            q = [0.1 + 0.66 * Math.cos(b), y1, 0.1 + 0.66 * Math.sin(b)];
          K.ink(i % 2 ? c : WHITE).tri(m, q, p);
          K.ink(0x4a4640).tri(m, p, q);
        }
      }
    });
  }
  /* a body of one colour with an arched roof between x0 and x1 */
  function box(K, sec, x0, x1, body, roof, foot = 'frame') {
    PARTS.hood(K, K.section(sec), x0, x1, (z, end) => {
      if (z === 'roof') K.ink(roof);
      else if (z === 'floor') K.ink(foot);
      else K.ink(end ? body + '*0.92' : body);
    });
  }
  const chassis = (K, X, y0, y1) => {
    K.ink('frame');
    K.sym(() => K.slab(-X, X, y0, y1, 1.02, 1.2));
    K.plate(
      [
        [-X, y1 - 0.02],
        [-X, y0],
        [-X * 0.55, 0.62],
        [X * 0.55, 0.62],
        [X, y0],
        [X, y1 - 0.02],
      ],
      -0.18,
      0.18
    );
  };

  /* ---------- the rotary snow plough: pushed ahead of the locomotive; where there is snow on the line its wheel turns
     and throws it over the far side ---------- */
  STOCK.def('spec-rotary', {
    theme: 'special',
    kind: 'special',
    front: true,
    cab: true,
    title: 'Rotary snow plough',
    t: 62,
    gauge: G,
    liveries: { red: { body: 0xb5321f, roof: 0x4a4e52, frame: 0x26282a, trim: YELLOW } },
    build(K) {
      const XR = -6.28,
        CP = 6.9,
        hw = 1.45;
      K.ink('frame').slab(XR, 5.0, 0.95, 1.25, -1.2, 1.2);
      box(K, { hw, y0: 1.22, y1: 3.3, y2: 3.85, ys: [2.1, 2.25], n: 5, pow: 2.2 }, XR + 0.15, 4.7, 'body', 'roof');
      // the look-out over the roof, windows all round it
      box(K, { hw: 1.2, y0: 3.55, y1: 4.55, y2: 4.8, n: 4, pow: 2.4 }, 1.7, 4.1, 'body', 'roof');
      K.sym(() => {
        K.at([0, 0, hw], () => {
          K.ink('trim').rect(XR + 0.17, 2.12, 4.68, 2.24, 0.01);
          for (const x of [-4.9, -3.3, 0.2, 1.8])
            K.pane(x - 0.42, 2.45, x + 0.42, 3.15, { mode: GLASS.room, frame: WHITE, fw: 0.05, r: 0.05 });
          K.ink('body*0.8').rect(-2.3, 1.3, -1.4, 3.2, 0.014);
          K.pane(-2.15, 2.45, -1.55, 3.05, { mode: GLASS.room, frame: WHITE, fw: 0.04, off: 0.016 });
          PARTS.grab(K, -2.42, 1.5, 2.9);
          PARTS.grab(K, -1.28, 1.5, 2.9);
          // the louvres of what drives the wheel
          K.ribs('body*0.7', 0.09, RIB.y, 1).rect(2.75, 2.4, 4.4, 3.15, 0.012);
        });
        K.at([0, 0, 1.2], () => {
          for (const x of [2.15, 2.9, 3.65])
            K.pane(x - 0.3, 3.95, x + 0.3, 4.45, { mode: GLASS.cab, frame: WHITE, fw: 0.04, r: 0.04 });
        });
      });
      K.at(K.frame(4.1, 0, 0, Math.PI / 2), () => {
        for (const x of [-0.62, 0, 0.62])
          K.pane(x - 0.26, 3.95, x + 0.26, 4.45, { mode: GLASS.cab, frame: WHITE, fw: 0.04, r: 0.04 });
      });
      for (const z of [-0.8, 0.8])
        K.at(K.frame(4.72, 3.5, z, Math.PI / 2), () => K.lamp(0, 0, 0.15, 0xfff1cf, LAMP.fw, 1.2, 0.05));
      // the drum the wheel stands before, its hood drawn forward, the lip along the rails
      const drum = (x, r, col) => K.ink(col).cyl([x, 1.72, 0], [x + 0.75, 1.72, 0], r - 0.12, r, 20, true);
      drum(4.95, 1.62, 'body*0.85');
      K.ink('trim').cyl([5.62, 1.72, 0], [5.74, 1.72, 0], 1.66, 1.66, 20, true);
      K.ink(DARK, KIND.dark).cyl([5.74, 1.72, 0], [5.76, 1.72, 0], 1.5, 1.5, 20, true);
      K.ink('body*0.7').slab(5.0, 6.7, 0.1, 0.18, -1.55, 1.55);
      for (const s of [-1, 1]) K.ink('trim').slab(6.4, 6.72, 0.1, 0.9, s * 1.6 - 0.04, s * 1.6 + 0.04);
      K.sym(() => K.ink('body*0.7').slab(5.5, 6.72, 0.1, 0.42, 1.52, 1.6));
      // the chute that turns the snow over the far side
      K.ink('body*0.8');
      // (one bent pipe: the user, 2026-12-23, of the seam there was)
      const bend = Array.from({ length: 10 }, (_, i) => {
        const u = i / 9,
          a = Math.max(0, u - 0.25) * 1.75, // rad: how far it has turned over
          cy = 2.9 + Math.min(u, 0.25) * 2.4 + 0.75 * Math.sin(a),
          cz = -0.1 - 0.75 * (1 - Math.cos(a)) - 0.35 * a,
          rr = 0.38 + 0.08 * u;
        return {
          pts: Array.from({ length: 14 }, (_, j) => {
            const t = (j / 14) * TAU;
            return [5.3 + rr * Math.cos(t), cy + rr * Math.sin(t) * Math.sin(a), cz + rr * Math.sin(t) * Math.cos(a)];
          }),
        };
      });
      K.loft(bend, { crease: 70, caps: 'none' });
      const mouth = bend[9].pts;
      K.ink(DARK, KIND.dark).cap(mouth, [0, 0.25, -1]);
      const b = K.bone('wheel', [6.1, 1.72, 0]);
      K.rig(b, () => {
        for (let i = 0; i < 10; i++)
          K.at(K.frame(6.12, 1.72, 0, 0, 0, (i / 10) * TAU), () => {
            K.ink(i % 2 ? 0xd8dadb : 0xa8adb0, KIND.metal);
            K.at(K.frame(0, 0.86, 0, 0.55), () => K.box(0, 0, 0, 0.62, 1.22, 0.05));
            K.ink('trim').box(0, 1.45, 0, 0.3, 0.09, 0.22);
          });
        K.ink('trim').at([6.12, 1.72, 0], () =>
          K.lathe(
            [
              [-0.3, 0.38],
              [0.2, 0.34],
              [0.56, 0],
            ],
            10
          )
        );
      });
      EUR.end(K, -1, -XR);
      PARTS.bogieY25(K, -4.3, G);
      PARTS.bogieY25(K, 3.4, G);
      // where the arc of thrown snow is (js/smoke.js: only while it blows)
      for (let i = 0; i < 6; i++) {
        const u = i / 5;
        K.smoke(5.3 - 1.6 * u, 4.1 + 4.6 * u - 6.2 * u * u, -1.1 - 8.4 * u, 'snow', 0.5 + 0.9 * u);
      }
      let gone = 0;
      return {
        couplers: [-CP, CP],
        bogies: [-4.3, 3.4],
        live(bones, st, dt, v) {
          const deep =
              KIT.U.snow.value > 0.25 &&
              (st.v || 0) > 2.5 &&
              !(typeof TUBE !== 'undefined' && TUBE.dark > 0.3) &&
              !(typeof STRAIT !== 'undefined' && STRAIT.aboard()),
            to = deep ? 11 : 0;
          v.blow = !!deep;
          v.spin = (v.spin || 0) + (to - (v.spin || 0)) * (1 - Math.exp(-dt / 1.4));
          gone = (gone + v.spin * dt) % TAU;
          bones[b].rx = gone;
        },
      };
    },
  });

  /* ---------- the sightseeing car: a saloon below, an open deck with benches, umbrellas and a spyglass above ---------- */
  STOCK.def('spec-view', {
    theme: 'special',
    kind: 'special',
    title: 'Sightseeing car',
    t: 48,
    gauge: G,
    liveries: {
      cream: { body: 0x2f6f7a, belt: 0xefe4c6, roof: 0x8a6a48, frame: 0x26282a, trim: BRASS },
      red: { body: 0xa8322a, belt: 0xefe4c6, roof: 0x8a6a48, frame: 0x26282a, trim: BRASS },
      green: { body: 0x3a6a45, belt: 0xefe4c6, roof: 0x8a6a48, frame: 0x26282a, trim: BRASS },
    },
    build(K) {
      const X = 9.6,
        hw = 1.48,
        D = 3.12,
        r = seeded(4711);
      chassis(K, X, 0.98, 1.22);
      PARTS.hood(
        K,
        K.section({ hw, y0: 1.18, y1: 3.0, y2: D, ys: [1.95, 2.02], n: 2, flat: 1.4, pow: 3 }),
        -X,
        X,
        (z, end) => {
          if (z === 'roof') K.ribs('roof', 0.16, RIB.z, 0.5);
          else if (z === 'floor') K.ink('frame');
          else if (z === 1) K.ink('trim');
          else K.ink(z === 2 ? 'belt' : end ? 'body*0.92' : 'body');
        }
      );
      K.sym(() =>
        K.at([0, 0, hw], () => {
          for (let i = 0; i < 6; i++) {
            const x = -6.2 + i * 2.48;
            K.pane(x - 0.98, 2.12, x + 0.98, 2.86, { mode: GLASS.bright, frame: 'trim', fw: 0.05, r: 0.1 });
          }
          for (const x of [-8.6, 8.6]) {
            K.ink('body*0.85').rect(x - 0.42, 1.26, x + 0.42, 2.94, 0.012);
            K.pane(x - 0.28, 2.12, x + 0.28, 2.8, { mode: GLASS.vestibule, frame: 'trim', fw: 0.03, off: 0.014 });
            PARTS.grab(K, x - 0.55, 1.4, 2.7);
          }
          K.ink('belt').greek(-1.4, 1.46, 2.8, 0.3, 1, 0.012);
        })
      );
      // the deck's railing, its posts and three rails
      K.ink('trim', KIND.metal);
      const rail = [
        [-X + 0.1, hw - 0.06],
        [X - 0.1, hw - 0.06],
        [X - 0.1, -hw + 0.06],
        [-X + 0.1, -hw + 0.06],
      ];
      for (let i = 0; i < 4; i++) {
        const [a, b] = [rail[i], rail[(i + 1) % 4]],
          L = Math.hypot(b[0] - a[0], b[1] - a[1]),
          n = Math.max(2, Math.round(L / 1.6));
        for (const y of [0.45, 0.75, 1.05])
          K.cyl([a[0], D + y, a[1]], [b[0], D + y, b[1]], y > 1 ? 0.035 : 0.018, y > 1 ? 0.035 : 0.018, 4, false);
        for (let k = 0; k < n; k++) {
          const x = a[0] + ((b[0] - a[0]) * k) / n,
            z = a[1] + ((b[1] - a[1]) * k) / n;
          K.cyl([x, D - 0.02, z], [x, D + 1.05, z], 0.024, 0.024, 4, false);
        }
      }
      // benches back to back down the middle; who sits there and who stands at the rail
      for (let i = 0; i < 6; i++) {
        const x = -3.6 + i * 1.95;
        K.ink(0x9a6a3c);
        for (const s of [-1, 1]) K.slab(x - 0.72, x + 0.72, D + 0.36, D + 0.42, s * 0.28 - 0.2, s * 0.28 + 0.2);
        K.slab(x - 0.72, x + 0.72, D + 0.42, D + 0.85, -0.03, 0.03);
        K.ink(DARK);
        for (const sx of [-0.6, 0.6]) K.slab(x + sx - 0.03, x + sx + 0.03, D, D + 0.36, -0.4, 0.4, { skip: '-y+y' });
      }
      const seats = [
        [-3.9, 1, { up: 'umbrella' }],
        [-3.25, 1, { hat: 0xe6d6a8 }],
        [-1.6, 1, {}],
        [0.5, 1, { up: 'umbrella' }],
        [2.2, 1, { hat: 0xc8b070 }],
        [4.5, 1, { up: 'umbrella' }],
        [6.3, 1, {}],
        [-1.4, -1, { hat: 0xe6d6a8 }],
        [2.6, -1, {}],
      ];
      for (const [x, s, o] of seats) figure(K, r, x, D + 0.02, s * 0.3, s > 0 ? 0 : Math.PI, { sit: true, ...o });
      figure(K, r, 7.55, D, 0.95, 0.2, { up: true });
      figure(K, r, -4.9, D, 1.0, -0.3, {});
      figure(K, r, -8.8, D, 0.9, 0.4, { up: 'umbrella' });
      // the spyglass on its stand at the rail: it follows what is seen
      K.ink(0x5a4030);
      for (const a of [0.3, 2.4, 4.5])
        K.cyl([8.4, D + 1.02, 0.7], [8.4 + 0.3 * Math.cos(a), D, 0.7 + 0.3 * Math.sin(a)], 0.025, 0.025, 4, false);
      const glass = K.bone('glass', [8.4, D + 1.08, 0.7]);
      K.rig(glass, () => {
        K.ink(BRASS, KIND.metal).cyl([8.4, D + 1.08, 0.3], [8.4, D + 1.2, 1.0], 0.05, 0.075, 9, true);
        K.ink(0x3a2a20).cyl([8.4, D + 1.11, 0.5], [8.4, D + 1.15, 0.72], 0.075, 0.08, 9, false);
      });
      // a striped awning at the rear, its scalloped edge, a string of lamps under it
      for (const x of [-8.3, -5.5])
        for (const z of [-1.3, 1.3]) K.ink('trim', KIND.metal).cyl([x, D, z], [x, 4.95, z], 0.03, 0.03, 5, false);
      for (let i = 0; i < 8; i++) {
        const x0 = -8.5 + i * 0.4;
        K.ink(i % 2 ? 0xc8402e : 0xf4efe0);
        K.quadO([x0, 4.92, 1.42], [x0 + 0.4, 4.92, 1.42], [x0 + 0.4, 5.22, 0], [x0, 5.22, 0], [0, 1, 0.3]);
        K.quadO([x0, 4.92, -1.42], [x0 + 0.4, 4.92, -1.42], [x0 + 0.4, 5.22, 0], [x0, 5.22, 0], [0, 1, -0.3]);
        for (const s of [-1, 1])
          K.quadO(
            [x0 + 0.03, 4.74, s * 1.43],
            [x0 + 0.37, 4.74, s * 1.43],
            [x0 + 0.4, 4.93, s * 1.43],
            [x0, 4.93, s * 1.43],
            [0, 0, s]
          );
      }
      K.lampInk(0xffd88a, LAMP.night, 1.2);
      for (const x of [-7.9, -6.9, -5.9]) K.box(x, 4.62, 1.36, 0.1, 0.14, 0.1);
      for (const s of [-1, 1]) EUR.end(K, s, X);
      CARGO.brakes(K);
      PARTS.bogieCoach(K, -6.7, G);
      PARTS.bogieCoach(K, 6.7, G);
      const CP = X + EUR.BUF;
      return {
        couplers: [-CP, CP],
        bogies: [-6.7, 6.7],
        live(bones) {
          bones[glass].ry = 0.55 * Math.sin(T * 0.23) + 0.2 * Math.sin(T * 0.61);
          bones[glass].rx = 0.1 * Math.sin(T * 0.37);
        },
      };
    },
  });

  /* ---------- the workshop car: a shed, a little crane, wheelsets of every gauge there is; by night somebody welds ---------- */
  STOCK.def('spec-work', {
    theme: 'special',
    kind: 'special',
    title: 'Workshop car',
    t: 40,
    gauge: G,
    liveries: {
      ochre: { body: 0xb98a3a, roof: 0x5a5e60, frame: 0x2a2c2e, trim: 0x7a2f22 },
      grey: { body: 0x7d878c, roof: 0x4a4e52, frame: 0x2a2c2e, trim: YELLOW },
      green: { body: 0x4f6b4a, roof: 0x4a4e52, frame: 0x2a2c2e, trim: WHITE },
    },
    build(K) {
      const X = 8.6,
        D = 1.24,
        r = seeded(911);
      chassis(K, X, 0.96, D - 0.05);
      K.ribs(0x7a6448, 0.18, RIB.x, 0.6).slab(-X, X, D - 0.06, D, -1.4, 1.4);
      // the shed
      box(
        K,
        { hw: 1.38, y0: D, y1: 3.25, y2: 3.8, ys: [1.9, 2.0], n: 4, pow: 2.2 },
        -8.2,
        -2.4,
        'body',
        'roof',
        'frame'
      );
      K.sym(() =>
        K.at([0, 0, 1.38], () => {
          K.ink('trim').rect(-8.18, 1.91, -2.42, 1.99, 0.01);
          for (const x of [-7.2, -5.6])
            K.pane(x - 0.5, 2.2, x + 0.5, 3.05, { mode: GLASS.room, frame: WHITE, fw: 0.05, bars: [2, 1] });
          // (its door stands open)
          K.glass(GLASS.doorway, D).rect(-4.3, D + 0.04, -3.2, 3.1, 0.012);
          K.ink('body*0.8').slab(-3.18, -2.5, D + 0.04, 3.1, 0.03, 0.08);
          K.ink(DARK).slab(-4.4, -2.45, 3.12, 3.18, 0.02, 0.09);
          K.ink('trim').greek(-8.0, 1.4, 1.6, 0.34, 2, 0.012);
        })
      );
      K.ink(DARK).cyl([-7.4, 3.5, 0.4], [-7.4, 4.45, 0.4], 0.1, 0.1, 8, false);
      K.cyl([-7.4, 4.45, 0.4], [-7.4, 4.52, 0.4], 0.2, 0.06, 8, true);
      K.smoke(-7.4, 4.5, 0.4, 'coach', 0.3);
      // tools on the shed's end wall, a bench with a vice before it
      K.at(K.frame(-2.4, 0, 0, Math.PI / 2), () => {
        K.ink(0x4a3a2c).rect(-1.1, 1.95, 1.1, 3.0, 0.02);
        K.ink(0xb9bec2, KIND.metal);
        for (let i = 0; i < 6; i++) K.rect(-0.95 + i * 0.36, 2.1 + 0.1 * (i % 3), -0.86 + i * 0.36, 2.85, 0.035);
      });
      K.ink(0x6f5236).slab(-2.1, -1.35, D + 0.75, D + 0.83, -1.2, 0.3);
      for (const z of [-1.1, 0.2]) K.slab(-2.05, -1.4, D, D + 0.75, z - 0.05, z + 0.05);
      K.ink(0x35506a).box(-1.6, D + 0.95, 0.0, 0.3, 0.24, 0.2);
      /* the crane: at a stand it lifts a wheelset and swings about with it; under way the wheelset stands on the deck,
         the boom lies down on it (the user, 2026-12-23) */
      const PIVOT = [-0.2, 3.35, 0],
        TIP = [2.55, 4.2, 0],
        LOAD = D + 0.44, // the wheelset's axle, on the deck; UP: how far it is lifted
        UP = 0.72;
      K.ink(DARK).cyl([-0.2, D, 0], [-0.2, D + 0.2, 0], 0.5, 0.5, 12, true);
      const jib = K.bone('jib', [-0.2, D, 0]),
        boom = K.bone('boom', PIVOT, jib),
        line = K.bone('line', TIP, jib),
        load = K.bone('load', [TIP[0], LOAD + 0.5, 0], jib);
      K.rig(jib, () => {
        K.ink(YELLOW).cyl([-0.2, D + 0.2, 0], [-0.2, 3.5, 0], 0.2, 0.16, 10, true);
        K.box(-0.55, D + 0.7, 0, 0.6, 0.7, 0.8);
        K.ink(0x9fb4c0).box(-0.52, D + 0.88, 0.41, 0.4, 0.3, 0.02);
      });
      K.rig(boom, () => {
        K.ink(YELLOW);
        for (const z of [-0.12, 0.12]) K.cyl([PIVOT[0], PIVOT[1], z], [TIP[0], TIP[1], z * 0.5], 0.05, 0.04, 5, true);
        for (let i = 0; i < 6; i++) {
          const u = (i + 0.5) / 6;
          K.box(PIVOT[0] + 2.75 * u, PIVOT[1] + 0.85 * u, 0, 0.05, 0.05, 0.24 - 0.1 * u);
        }
        K.ink(DARK).cyl([TIP[0], TIP[1], -0.09], [TIP[0], TIP[1], 0.09], 0.11, 0.11, 10, true);
      });
      // (a line a metre long: drawn out by its bone)
      K.rig(line, () => K.ink(DARK).cyl(TIP, [TIP[0], TIP[1] - 1, 0], 0.016, 0.016, 4, false));
      const pair = (x, y, g, col, rr = 0.46) => {
        // (a wheelset that does not turn: it is cargo)
        K.ink(0x6a6560, KIND.metal).cyl([x, y, -g / 2 - 0.12], [x, y, g / 2 + 0.12], 0.075, 0.075, 7, true);
        for (const s of [-1, 1]) {
          const z = s * (g / 2 + 0.03);
          K.ink(0x5e564e).cyl([x, y, z - 0.065], [x, y, z + 0.065], rr, rr, 16, true);
          K.ink(col).cyl([x, y, z - 0.075], [x, y, z + 0.075], rr * 0.72, rr * 0.72, 14, true);
          K.ink(0x3c3834).cyl([x, y, z - 0.09], [x, y, z + 0.09], 0.13, 0.13, 8, true);
        }
      };
      K.rig(load, () => {
        K.ink(YELLOW).box(TIP[0], LOAD + 0.5, 0, 0.16, 0.18, 0.12);
        K.ink(DARK);
        for (const s of [-1, 1])
          K.cyl([TIP[0], LOAD + 0.45, 0], [TIP[0], LOAD + 0.05, s * 0.5], 0.012, 0.012, 4, false);
        pair(TIP[0], LOAD, 1.435, 0xc23a2a, 0.42);
      });
      // the row of them, one of every gauge the world's lines have, each in its colour, on wedges
      [
        [4.35, 1.0, 0xe0b040],
        [5.25, 1.067, 0x3a7a9a],
        [6.2, 1.52, 0x3f7a4a],
        [7.15, 1.676, 0xc8703a],
      ].forEach(([x, g, c]) => {
        pair(x, D + 0.46, g, c);
        K.ink(0x6f5236);
        for (const s of [-1, 1])
          for (const d of [-1, 1]) K.box(x + d * 0.34, D + 0.06, s * (g / 2 + 0.03), 0.16, 0.12, 0.2);
      });
      K.ink(0x6f5236).slab(3.5, 8.0, D, D + 0.05, -0.2, 0.2);
      // the welder on his knees at the last of them, his mask; the arc and its sparks
      figure(K, r, 8.05, D - 0.3, 1.0, -2.2, { sit: true, coat: 0x4a5a78 });
      K.at(K.frame(8.05, D - 0.3, 1.0, -2.2), () => K.ink(DARK).box(0, 1.2, 0.14, 0.24, 0.3, 0.06));
      const arc = K.bone('arc', [7.55, D + 0.5, 0.95]);
      K.rig(arc, () => {
        K.lampInk(0xcfe4ff, LAMP.fw, 2).box(7.55, D + 0.5, 0.95, 0.09, 0.09, 0.09);
        K.lampInk(0xffb24a, LAMP.fw, 1.6);
        for (let i = 0; i < 9; i++) {
          const a = r() * TAU,
            l = 0.25 + r() * 0.4,
            e = [7.55 + l * Math.cos(a), D + 0.5 - 0.25 * l + l * 0.8 * (r() - 0.3), 0.95 + 0.4 * l * Math.sin(a)];
          K.cyl([7.55, D + 0.5, 0.95], e, 0.012, 0.005, 3, false);
        }
      });
      K.ink(0x3a5a7a).cyl([7.95, D, -0.9], [7.95, D + 1.2, -0.9], 0.13, 0.13, 9, true);
      K.ink(0xa83226).cyl([7.65, D, -1.0], [7.65, D + 1.1, -1.0], 0.13, 0.13, 9, true);
      for (const s of [-1, 1]) EUR.end(K, s, X, 'frame', 0.86, 1.2);
      CARGO.brakes(K);
      PARTS.bogieY25(K, -6.2, G);
      PARTS.bogieY25(K, 6.2, G);
      const CP = X + EUR.BUF;
      return {
        couplers: [-CP, CP],
        bogies: [-6.2, 6.2],
        live(bones, st, dt, v) {
          // (0: folded … 1: at work; five seconds from the one to the other)
          v.crane = clamp((v.crane || 0) + ((st.v || 0) < 0.05 ? dt : -1.6 * dt) / 5, 0, 1);
          const q = smoothstep(0, 1, v.crane),
            up = smoothstep(0.45, 1, q),
            a = -0.72 * (1 - smoothstep(0, 0.6, q)),
            // where the boom's end is, turned by a about its foot
            [bx, by] = [TIP[0] - PIVOT[0], TIP[1] - PIVOT[1]],
            tx = PIVOT[0] + bx * Math.cos(a) - by * Math.sin(a),
            ty = PIVOT[1] + bx * Math.sin(a) + by * Math.cos(a),
            hang = LOAD + 0.55 + UP * up;
          bones[jib].ry = up * 0.34 * Math.sin(T * 0.21);
          bones[boom].rz = a;
          Object.assign(bones[line], { x: tx - TIP[0], y: ty - TIP[1], sy: Math.max(0.02, ty - hang) });
          Object.assign(bones[load], {
            y: UP * up,
            rx: up * 0.05 * Math.sin(T * 1.7),
            rz: up * 0.04 * Math.sin(T * 1.3),
          });
          // (bursts of welding of a few seconds, from dusk on)
          const at = (T * 0.11) % 1,
            on = (st.night || 0) > 0.2 && at < 0.45,
            f = on ? 0.55 + 0.45 * Math.sin(T * 71) * Math.sin(T * 43) : 0;
          bones[arc].sx = bones[arc].sy = bones[arc].sz = on ? 0.7 + 0.5 * f : 0;
          bones[arc].rx = T * 9;
          return { fw: f };
        },
      };
    },
  });
})();
