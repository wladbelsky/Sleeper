'use strict';
/* The train ferry and its slip (see js/infra.js). Where the sea is too wide for a bridge the train rolls on to a
   ship: a double-ended ferry with an **open** rail deck — both of the line's tracks along it, a railing and not a
   wall on the camera's side, so the train aboard stays in sight — its houses along the far side, the bridge across
   the ship on legs over the trains, a ramp at each end. The train comes aboard over the stern and leaves over the
   bow.
   - The ship is a row of units joined end to end, as long as the train needs: `ferry-end:stern`, `ferry-deck` × n
     (`house`: a deckhouse and a lifeboat along the far side; `open`), `ferry-bridge`, `ferry-deck` × n,
     `ferry-end:bow`. They are one body (stage 6 moves them together on the swell). Its rails are its own, their
     top at `INFRA.RT` when it lies at the slip; its waterline 9 m under y = 0 (the sea of the scene: `WATER.LEVEL`). One livery for all of a ship's
     units: slots `hull`, `boot` (under the waterline), `super`, `funnel`, `band`.
   - `ferry-slip`: the quay's head with the track paved into it, the link span on its hinge, the gantry it hangs
     from, the fender walls the ship's end comes in between. The sea at x = +len / 2, where the ship's first unit
     begins; turned round (π about y) it is the slip on the other shore.
   `st.open` 1: the ramps and the span are down, a train may roll over them; 0: up, the ship is free. `st.t` turns
   the radar. */
(() => {
  const { RT, TZ, G, CH, COL, bar, head, post, lattice, column, railing, handed } = INFRA,
    B = 8, // half the beam
    DK = RT - 0.04, // the rail deck: the rails stand a hand's breadth out of it
    WL = -9, // the water: as far under the line as js/water.js has it
    KEEL = -13.2,
    RISE = 9.4, // m: how much higher than amidships the bottom is at the ship's ends
    HZ0 = -B + 0.25, // the houses along the far side, from here …
    HZ1 = -5.4, // … to here: a walkway's width from the far track's wagons
    RAIL = 0x7d838a,
    DECK = 0x56665f,
    WOOD = 0x6f6050,
    WHITE = 0xe9e6dc,
    CONCRETE = 0xa6a49c;
  const LIVERY = {
    black: { hull: 0x1f2326, boot: 0x8a2f25, super: 0xe9e6dc, funnel: 0xd8b23a, band: 0x1f2326 },
    blue: { hull: 0x1f3f66, boot: 0x8a2f25, super: 0xeeece4, funnel: 0xeeece4, band: 0x1f3f66 },
    white: { hull: 0xe4e2da, boot: 0x2f5f8a, super: 0xeeece4, funnel: 0xc2261c, band: 0xeeece4 },
    green: { hull: 0x2f5a46, boot: 0x8a2f25, super: 0xe6dcc0, funnel: 0x2f5a46, band: 0xe6dcc0 },
    red: { hull: 0x8f2a22, boot: 0x23262a, super: 0xeeece4, funnel: 0x23262a, band: 0x8f2a22 },
  };
  const ship = (name, d) =>
    INFRA.def(name, { group: 'ferry', place: 'line', clean: 1, liveries: LIVERY, depth: 9, under: 13.4, ...d });

  /* the hull's section, `w` half its beam, its bottom at `bot` (the keel amidships; it rises toward an end): from
     the deck's edge on the far side down to the waterline, the bilge, across the bottom and up again */
  function ring(w, bot) {
    const t = (bot - KEEL) / RISE,
      yb = bot + 1.4 - 0.95 * t,
      yw = Math.max(WL, yb + 0.45),
      kw = Math.max(0.3, w - 1.5 + 1.1 * t);
    return [
      [DK, -w],
      [yw, -w],
      [yb, -w],
      [bot, -kw],
      [bot, kw],
      [yb, w],
      [yw, w],
      [DK, w],
    ];
  }
  /* the hull through stations [{ x, w, bot }]: its topsides in the hull's colour, the boot under the waterline, the
     deck over it; closed at both ends */
  function hull(K, st) {
    K.loft(
      st.map(s => ({ x: s.x, ring: ring(s.w, s.bot) })),
      {
        // (a part of the side or the bottom is the boot's only where it is under the waterline: toward an end
        // the bottom comes up out of the water)
        cell(i, j) {
          if (j === 7) return void K.ink(DECK);
          // (its upper edge: the ring's point above it, on either side)
          const k = j < 3 ? j : j + 1,
            top =
              j === 3
                ? (st[i].bot + st[i + 1].bot) / 2
                : (ring(st[i].w, st[i].bot)[k][0] + ring(st[i + 1].w, st[i + 1].bot)[k][0]) / 2;
          K.ink(top > WL + 0.05 ? 'hull' : 'boot');
        },
      }
    );
    K.ink('hull');
    for (const [s, out] of [
      [st[0], st[0].x - st[1].x],
      [st[st.length - 1], st[st.length - 1].x - st[st.length - 2].x],
    ])
      K.cap(
        ring(s.w, s.bot).map(([y, z]) => [s.x, y, z]),
        [out, 0, 0]
      );
  }
  /* both tracks along the deck from x0 to x1: planks under them, the rails */
  function tracks(K, x0, x1, y = DK) {
    for (const tz of [-TZ, TZ]) {
      K.ribs(WOOD, 0.3, RIB.x, 0.4).quadO(
        [x0, y + 0.02, tz - 1.2],
        [x1, y + 0.02, tz - 1.2],
        [x1, y + 0.02, tz + 1.2],
        [x0, y + 0.02, tz + 1.2],
        [0, 1, 0]
      );
      K.ink(RAIL, KIND.metal);
      for (const s of [-1, 1])
        K.slab(x0, x1, y, y + RT - DK, tz + (s * G) / 2 - 0.0375, tz + (s * G) / 2 + 0.0375, { skip: '-y' });
    }
  }
  /* a deckhouse along the far side, x0 to x1, y0 to y1: a row of windows toward the tracks (o.door: which of them is
     a door), its roof's edge */
  function house(K, x0, x1, y0, y1, o = {}) {
    K.ink('super').slab(x0, x1, y0, y1, HZ0, HZ1, { skip: '-y' });
    K.at(K.frame(0, 0, HZ1), () => {
      const n = Math.floor((x1 - x0) / 2.5);
      for (let i = 0; i < n; i++) {
        const x = x0 + ((x1 - x0) * (i + 0.5)) / n;
        if (o.door === i) {
          K.ink('super*0.82').rect(x - 0.42, y0 + 0.05, x + 0.42, y0 + 2.1, 0.012);
          K.pane(x - 0.2, y0 + 1.35, x + 0.2, y0 + 1.75, { mode: GLASS.vestibule, r: 0.2, off: 0.014 });
        } else K.pane(x - 0.72, y0 + 1.1, x + 0.72, y0 + 2.0, { frame: 'super*0.86', mode: GLASS.saloon, r: 0.14 });
      }
    });
    K.ink('super*0.9').slab(x0, x1, y1, y1 + 0.08, HZ0 - 0.1, HZ1 + 0.3);
  }
  /* a floodlight on a post at (x, z) from y, `h` high, its lamp toward the tracks */
  function flood(K, x, z, y, h) {
    K.ink(WHITE).cyl([x, y, z], [x, y + h, z], 0.06, 0.045, 5, false);
    bar(K, [x, y + h, z], [x, y + h + 0.15, z + 0.9], 0.05);
    K.lampInk(0xffe9c0, LAMP.night, 1.7).slab(x - 0.22, x + 0.22, y + h + 0.06, y + h + 0.14, z + 0.6, z + 1.0);
  }
  /* along both sides: a rubbing strake, and under it two rows of portholes (lit by night, here and there) */
  const belt = (K, x0, x1) =>
    K.sym(() => {
      K.ink(0x23262a).slab(x0, x1, -0.4, -0.1, B - 0.02, B + 0.1);
      K.at(K.frame(0, 0, B), () => {
        for (let x = x0 + 1.25; x < x1; x += 2.5) {
          K.ink('hull*1.5').circ(x, -1.25, 0.24, 0.006, 8);
          K.glass(GLASS.saloon, -1.45).circ(x, -1.25, 0.17, 0.014, 8);
        }
        // (the lower deck's: fewer; a line along the hull between the two)
        for (let x = x0 + 2.5; x < x1; x += 5) {
          K.ink('hull*1.5').circ(x, -5.4, 0.24, 0.006, 8);
          K.glass(GLASS.saloon, -5.6).circ(x, -5.4, 0.17, 0.014, 8);
        }
        K.ink('super*0.95').rect(x0, -3.5, x1, -3.15, 0.008);
      });
    });
  /* an ellipse in plan about (x, z) */
  const ell = (x, z, rx, rz, n = 12) =>
    Array.from({ length: n }, (_, i) => [
      x + rx * Math.cos((i / n) * 2 * Math.PI),
      z + rz * Math.sin((i / n) * 2 * Math.PI),
    ]);

  /* ---------- a length of deck ---------- */
  ship('ferry-deck', {
    title: 'Train ferry: a length of deck, 25 m',
    variants: ['house', 'open'],
    len: 25,
    budget: 2400,
    build(K, o) {
      const L = 12.5,
        Y1 = DK + 2.7;
      hull(K, [
        { x: -L, w: B, bot: KEEL },
        { x: L, w: B, bot: KEEL },
      ]);
      belt(K, -L, L);
      tracks(K, -L, L);
      railing(K, -L, L, B - 0.15, DK, 1.1, WHITE);
      // a lifebuoy on the railing
      K.at(K.frame(4, DK + 0.75, B - 0.09), () => {
        K.ink(0xe8641e).circ(0, 0, 0.36, 0, 12);
        K.ink(WHITE).circ(0, 0, 0.2, 0.006, 10);
      });
      if (o.variant === 'house') {
        // a saloon along the far side, a walk on its roof, a boat in its chocks under two davits, floodlights
        house(K, -L, L, DK, Y1, { door: 2 });
        railing(K, -L, L, HZ1 + 0.2, Y1 + 0.08, 1.0, WHITE);
        K.at(K.frame(0, Y1 + 1.2, -6.7), () =>
          K.ink(0xe8641e).lathe(
            [
              [-3.3, 0.04],
              [-2.9, 0.62],
              [-1.9, 1.0],
              [1.9, 1.0],
              [2.9, 0.62],
              [3.3, 0.04],
            ],
            10
          )
        );
        for (const x of [-2.2, 2.2]) {
          K.ink(0x4a4d50).slab(x - 0.12, x + 0.12, Y1 + 0.08, Y1 + 0.5, -7.5, -5.9);
          K.ink(WHITE).tube(
            [
              [x + 0.3, Y1 + 0.08, -7.55],
              [x + 0.3, Y1 + 2.5, -7.55],
              [x + 0.3, Y1 + 2.9, -6.7],
            ],
            0.07,
            5
          );
        }
        for (const x of [-9, 9]) flood(K, x, HZ1 + 0.15, Y1 + 0.08, 3.2);
      } else {
        // open to both sides: a railing, tall floodlights, a ventilator, a winch under its cover
        railing(K, -L, L, -B + 0.15, DK, 1.1, WHITE);
        for (const x of [-7, 7]) flood(K, x, -B + 0.5, DK, 7.5);
        K.ink(WHITE).cyl([0, DK, -6.6], [0, DK + 1.9, -6.6], 0.28, 0.28, 8, false);
        K.cyl([0, DK + 1.9, -6.6], [0.55, DK + 2.3, -6.6], 0.3, 0.42, 8, true);
        K.ink(0x4a5560).slab(-4.6, -3.2, DK, DK + 0.9, -7.2, -6.0, { t: [0.12, 0.12], skip: '-y' });
      }
      return { len: 25 };
    },
  });

  /* ---------- the bridge ---------- */
  ship('ferry-bridge', {
    title: 'Train ferry: the bridge, 30 m',
    len: 30,
    budget: 4200,
    build(K) {
      const L = 15,
        Y1 = DK + 2.7,
        Y2 = 6.2,
        Y3 = 7.2, // the bridge deck, over a train's roof
        W0 = Y3 + 0.3,
        W1 = W0 + 2.6;
      hull(K, [
        { x: -L, w: B, bot: KEEL },
        { x: L, w: B, bot: KEEL },
      ]);
      belt(K, -L, L);
      tracks(K, -L, L);
      railing(K, -L, L, B - 0.15, DK, 1.1, WHITE);
      // two storeys of house along the far side; under the bridge it goes up to it
      house(K, -L, L, DK, Y1, { door: 3 });
      house(K, -13, 13, Y1 + 0.08, Y2);
      K.ink('super').slab(-7, 7, Y2, Y3, HZ0, HZ1);
      // the bridge deck across the ship, on the house and on two braced legs at the camera's side
      K.ink('super*0.92').slab(-7, 7, Y3, W0, -B - 0.4, B + 0.4);
      for (const e of [-1, 1]) {
        K.ink('super').slab(e * 6.4 - 0.25, e * 6.4 + 0.25, DK, Y3, B - 0.8, B - 0.3, { skip: '-y+y' });
        bar(K, [e * 6.4, Y3 - 2.4, B - 0.55], [e * 6.4, Y3, B - 3.2], 0.3, 0.3);
        bar(K, [e * 6.4, Y3 - 2.2, B - 0.55], [e * 4.2, Y3, B - 0.55], 0.3, 0.3);
      }
      K.slab(-6.4, 6.4, Y3 - 0.35, Y3, B - 0.7, B - 0.4);
      for (const s of [-1, 1]) railing(K, -7, 7, s * (B + 0.3), W0, 1.0, WHITE);
      K.ink(WHITE);
      for (const e of [-1, 1])
        for (const [z0, z1] of [
          [-B - 0.3, -5.6],
          [5.6, B + 0.3],
        ]) {
          K.slab(e * 6.9 - 0.03, e * 6.9 + 0.03, W0 + 0.97, W0 + 1.03, z0, z1);
          K.slab(e * 6.9 - 0.03, e * 6.9 + 0.03, W0, W0 + 1.0, (z0 + z1) / 2 - 0.03, (z0 + z1) / 2 + 0.03);
        }
      // the wheelhouse: glass all round, a roof that stands out over it
      K.ink('super').slab(-3.5, 3.5, W0, W1, -5.5, 5.5, { skip: '-y' });
      K.ink('super*0.9').slab(-3.95, 3.95, W1, W1 + 0.12, -5.95, 5.95);
      const glass = (n, w) => {
        for (let i = 0; i < n; i++) {
          const u = -w + ((2 * w) / n) * (i + 0.5);
          K.pane(u - w / n + 0.09, W0 + 1.05, u + w / n - 0.09, W0 + 2.15, {
            frame: 0x2a2c2e,
            mode: GLASS.cab,
            fw: 0.05,
          });
        }
      };
      for (const e of [-1, 1]) K.at(K.frame(e * 3.5, 0, 0, (e * Math.PI) / 2), () => glass(8, 5.2));
      for (const s of [-1, 1]) K.at(K.frame(0, 0, s * 5.5, s > 0 ? 0 : Math.PI), () => glass(5, 3.2));
      // the side lights at the ends of the bridge: green to starboard (the camera's side), red to port
      for (const [s, col] of [
        [1, 0x35e07a],
        [-1, 0xff2a1a],
      ]) {
        K.ink(0x1c1d1f, KIND.dark).slab(-0.3, 0.3, W0 + 1.0, W0 + 1.45, s * (B + 0.3) - 0.12, s * (B + 0.3) + 0.12);
        K.lampInk(col, LAMP.night, 1.8).slab(
          -0.16,
          0.16,
          W0 + 1.1,
          W0 + 1.35,
          s * (B + 0.42) - 0.04,
          s * (B + 0.42) + 0.04
        );
      }
      // the mast: a yard, the masthead light; the radar turning on its pedestal
      K.ink(WHITE).cyl([0, W1, 0], [0, W1 + 6.5, 0], 0.16, 0.08, 6, true);
      K.slab(-0.05, 0.05, W1 + 4.5, W1 + 4.6, -2.1, 2.1);
      K.lampInk(0xfff2d8, LAMP.night, 1.8).slab(-0.2, 0.2, W1 + 5.5, W1 + 5.72, -0.2, 0.2);
      K.ink(WHITE).cyl([1.9, W1 + 0.12, 0], [1.9, W1 + 1.3, 0], 0.13, 0.1, 6, false);
      const radar = K.bone('radar', [1.9, W1 + 1.3, 0]);
      K.rig(radar, () => K.ink(WHITE).slab(1.81, 1.99, W1 + 1.3, W1 + 1.5, -1.25, 1.25));
      // a funnel fore and aft of the bridge on the house: its colour, a band, a black top
      for (const e of [-1, 1]) {
        const p = ell(e * 10.5, -6.6, 1.5, 0.98);
        K.ink('funnel');
        column(K, p, Y2 + 0.08, p, 10.4, 40);
        K.ink('band');
        column(K, p, 10.4, p, 11.3, 40);
        K.ink(0x1c1d1f);
        column(K, p, 11.3, p, 12.0, 40);
      }
      for (const x of [-12.5, 12.5]) flood(K, x, HZ1 + 0.15, Y2 + 0.08, 2.4);
      return {
        len: 30,
        smoke: [
          [-10.5, 12, -6.6],
          [10.5, 12, -6.6],
        ],
        pose(bones, st) {
          bones[radar].ry = (st.t || 0) * 2.4;
        },
      };
    },
  });

  /* ---------- an end of the ship ---------- */
  ship('ferry-end', {
    title: 'Train ferry: an end and its ramp',
    variants: ['stern', 'bow'],
    len: 24,
    budget: 2600,
    over: 6.4,
    build(K, o) {
      // (written as the stern: the ship's end at −x; the bow is its mirror)
      const L = 12,
        NS = 7,
        st = [];
      for (let i = 0; i <= NS; i++) {
        const u = i / NS;
        st.push({ x: L - 2 * L * u, w: B * (1 - 0.45 * u ** 2.2), bot: KEEL + RISE * u ** 2 });
      }
      let ramp;
      const mx = handed(K, o.variant === 'bow', () => {
        hull(K, st);
        tracks(K, -L + 0.1, L);
        // along the narrowing sides: the strake and a railing, from station to station
        K.sym(() => {
          for (let i = 0; i < NS; i++) {
            const a = st[i],
              b = st[i + 1];
            K.ink(0x23262a);
            bar(K, [a.x, -0.25, a.w + 0.03], [b.x, -0.25, b.w + 0.03], 0.14, 0.3, { skip: '-x+x' });
            if (i === NS - 1) continue;
            K.ink(WHITE, KIND.metal);
            bar(K, [a.x, DK + 1.1, a.w - 0.15], [b.x, DK + 1.1, b.w - 0.15], 0.06, 0.06, { skip: '-x+x' });
            bar(K, [a.x, DK + 0.55, a.w - 0.15], [b.x, DK + 0.55, b.w - 0.15], 0.045, 0.045, { skip: '-x+x' });
            for (const f of [0.25, 0.75]) {
              const x = a.x + (b.x - a.x) * f,
                z = a.w + (b.w - a.w) * f - 0.15;
              K.slab(x - 0.03, x + 0.03, DK, DK + 1.1, z - 0.03, z + 0.03, { skip: '-y+y' });
            }
          }
          // a king post each side of the tracks, bitts, the ship's name on her side
          K.ink('super').slab(-L + 0.5, -L + 0.95, DK, DK + 6.4, 3.95, 4.4, { skip: '-y' });
          K.ink(0x23262a);
          for (const x of [-9.6, -9.0]) K.cyl([x, DK, 4.5], [x, DK + 0.5, 4.5], 0.13, 0.16, 6, true);
          K.at(K.frame(10.2, -1.0, B + 0.012), () => K.ink('super').greek(-2.2, -0.25, 4.4, 0.5, 1, 0));
        });
        // the beam between the posts that the ramp is hoisted to, the stern light on it
        K.ink('super').slab(-L + 0.5, -L + 0.95, DK + 5.9, DK + 6.4, -3.95, 3.95);
        K.lampInk(0xfff2d8, LAMP.night, 1.6).slab(-L + 0.6, -L + 0.85, DK + 6.4, DK + 6.62, -0.13, 0.13);
        // a capstan, a locker
        K.ink(0x4a4d50).cyl([-6.5, DK, 4.6], [-6.5, DK + 0.9, 4.6], 0.45, 0.32, 8, true);
        K.ink('super').slab(-5.5, -3.4, DK, DK + 1.3, -6.2, -5.0, { skip: '-y' });
        // the ramp, down: from its hinge at the ship's end out over the link span
        ramp = K.bone('ramp', [-L + 0.1, DK, 0]);
        K.rig(ramp, () => {
          K.ink(0x4a5560).slab(-L - 6.0, -L + 0.1, DK - 0.22, DK, -3.95, 3.95);
          // (its kerbs stand clear of a wagon's sides)
          K.sym(() => K.ink(0xd8b23a).slab(-L - 6.0, -L + 0.1, DK, DK + 0.35, 3.82, 3.95, { skip: '-y' }));
          tracks(K, -L - 6.0, -L + 0.1);
        });
      });
      return {
        len: 24,
        pose(bones, st2) {
          bones[ramp].rz = -mx * 1.35 * (1 - (st2.open ?? 0));
        },
      };
    },
  });

  /* ---------- the slip ---------- */
  ship('ferry-slip', {
    title: 'Ferry slip: the quay, the link span, its gantry',
    liveries: null,
    len: 60,
    budget: 4600,
    under: 13.6,
    over: 0.4,
    build(K) {
      const QX = -8, // the quay's face, and the hinge
        SX = 24, // the span's end: where the ship's ramp comes down
        HW = 4.6,
        STEEL = 0x55636e;
      // the quay's head: a block of concrete, a coping, a yellow line along its edges
      K.ribs(CONCRETE, 1.25, RIB.y, 0.18).slab(-30, QX, -13.5, 0, -9, 9, { skip: '-y' });
      K.ink(0xb9b7ae).slab(-30, QX + 0.12, -0.3, 0.02, -9.12, 9.12, { skip: '-y' });
      K.ink(0xd8b23a);
      for (const s of [-1, 1])
        K.quadO([-30, 0.03, s * 8.5], [QX, 0.03, s * 8.5], [QX, 0.03, s * 8.8], [-30, 0.03, s * 8.8], [0, 1, 0]);
      // the track paved into it
      K.ink(0x8f8d86).prism(
        [
          [0.02, -5.4],
          [DK, -4.3],
          [DK, 4.3],
          [0.02, 5.4],
        ],
        -30,
        QX
      );
      tracks(K, -30, QX);
      // fenders down its sides, bollards along its edges
      K.sym(() => {
        K.ink(0x23262a, KIND.dark);
        for (const x of [-27, -21, -15, -10]) K.slab(x - 0.35, x + 0.35, -8.6, -0.4, 9, 9.3);
        for (const x of [-26, -12]) {
          K.ink(0x2e3032).cyl([x, 0.02, 7.9], [x, 0.55, 7.9], 0.2, 0.2, 7, false);
          K.cyl([x, 0.55, 7.9], [x, 0.7, 7.9], 0.3, 0.3, 7, true);
        }
      });
      // the berthing master's hut on the far side, floodlights, and the signal that lets a train aboard
      K.ink(0xcfc8b4).slab(-25, -21.4, 0.02, 2.6, -8.2, -5.9, { skip: '-y' });
      K.ink(0x6a6e72).slab(-25.3, -21.1, 2.6, 2.75, -8.5, -5.6);
      K.at(K.frame(-23.2, 0, -5.9), () => K.pane(-1.1, 1.2, 1.1, 2.1, { frame: WHITE, mode: GLASS.vestibule }));
      for (const x of [-28, -17]) flood(K, x, -8.3, 0.02, 9);
      post(K, -11, -6.6, 4.6, 0xb9bcbb, 0.08);
      head(
        K,
        -11.16,
        4.3,
        -6.6,
        0.44,
        1.0,
        [
          { u: 0, v: 0.22, r: 0.11, col: COL.green, ch: CH.green },
          { u: 0, v: -0.22, r: 0.11, col: COL.red, ch: CH.red },
        ],
        { round: 0.2 }
      );
      // the link span: two girders, the deck between them, hinged on the quay; stripes across its sea end
      const span = K.bone('span', [QX, DK - 0.5, 0]);
      K.rig(span, () => {
        K.ink(0x4a5560).slab(QX, SX, DK - 0.3, DK, -HW, HW);
        K.sym(() => {
          K.ink(STEEL).slab(QX, SX, DK - 1.5, DK + 1.0, HW, HW + 0.2);
          K.ink(KIT.shade(STEEL, 0.9));
          K.slab(QX, SX, DK + 1.0, DK + 1.1, HW - 0.15, HW + 0.35);
          K.slab(QX, SX, DK - 1.6, DK - 1.5, HW - 0.15, HW + 0.35);
          for (let x = QX + 1; x < SX; x += 2)
            K.slab(x - 0.04, x + 0.04, DK - 1.5, DK + 1.0, HW - 0.12, HW + 0.32, { skip: '-y+y' });
        });
        K.ink(KIT.shade(STEEL, 0.8));
        for (let x = QX + 2; x < SX; x += 4) K.slab(x - 0.15, x + 0.15, DK - 1.3, DK - 0.3, -HW, HW);
        tracks(K, QX, SX);
        for (let k = 0; k < 8; k++)
          K.ink(k % 2 ? 0x1c1d1f : 0xd8b23a).quadO(
            [SX - 0.5, DK + 0.034, -HW + (k * 2 * HW) / 8],
            [SX, DK + 0.034, -HW + (k * 2 * HW) / 8],
            [SX, DK + 0.034, -HW + ((k + 1) * 2 * HW) / 8],
            [SX - 0.5, DK + 0.034, -HW + ((k + 1) * 2 * HW) / 8],
            [0, 1, 0]
          );
      });
      // the gantry it hangs from: a lattice tower each side on its own pier, a girder across, the ropes, the weights
      for (const s of [-1, 1]) {
        K.ribs(CONCRETE, 1.25, RIB.y, 0.18).slab(15.6, 18.4, -13.5, 0.3, s * 7.3 - 1.4, s * 7.3 + 1.4, { skip: '-y' });
        K.ink(0x9aa0a4, KIND.metal);
        lattice(K, 17, s * 7.3, 0.3, 15, 1.9, 1.5, 8, 0.06);
        K.ink(0x3a3c3e).slab(16.6, 17.4, 5.2, 7.4, s * 7.3 - 0.45, s * 7.3 + 0.45);
        K.ink(0x2a2c2e, KIND.metal);
        for (const dx of [-0.5, 0.5])
          K.cyl([17 + dx, 14.4, s * (HW + 0.1)], [17 + dx, DK + 1.1, s * (HW + 0.1)], 0.03, 0.03, 3, false);
        K.cyl([17, 14.6, s * 7.3], [17, 7.4, s * 7.3], 0.03, 0.03, 3, false);
      }
      K.ink(0x9aa0a4, KIND.metal);
      for (const y of [14.2, 15.0])
        for (const dx of [-0.7, 0.7]) bar(K, [17 + dx, y, -8.0], [17 + dx, y, 8.0], 0.14, 0.14);
      for (let k = 0; k < 8; k++)
        for (const dx of [-0.7, 0.7])
          bar(K, [17 + dx, k % 2 ? 14.2 : 15.0, -8 + k * 2], [17 + dx, k % 2 ? 15.0 : 14.2, -6 + k * 2], 0.07, 0.07, {
            skip: '-x+x',
          });
      for (const z of [-3, 3]) K.lampInk(0xffe9c0, LAMP.night, 1.7).slab(16.75, 17.25, 14.02, 14.1, z - 0.3, z + 0.3);
      // the berth: a wall of piles each side that the ship's end comes in between
      K.sym(() => {
        K.ink(0x4a3c30);
        for (let k = 0; k < 4; k++)
          K.cyl([21.6 + k * 2.7, -13.5, 5.7 + k * 0.72], [21.6 + k * 2.7, 1.7, 5.7 + k * 0.72], 0.3, 0.3, 7, true);
        for (const y of [1.2, -2.6, -6.4]) bar(K, [21.2, y, 5.26], [30, y, 7.6], 0.26, 0.34);
      });
      return {
        len: 60,
        lamps: st => ((st.open ?? 0) >= 0.97 ? [1, 0, 0, 0] : [0, 0, 1, 0]),
        pose(bones, st) {
          bones[span].rz = 0.085 * (1 - (st.open ?? 0));
        },
      };
    },
  });
})();
