'use strict';
/* The freight terminals (see js/place.js for what the places share): where a goods train of ours is loaded and
   unloaded, one terminal a kind of cargo — containers (a gantry crane that carries them between the stacks and the
   train), grain (an elevator: a battery of concrete silos, a wooden country elevator, steel bins), what is tipped
   in a heap (coal, ore, gravel, sand: a silo over the tracks or an old tipple by its headframe, the heaps in the
   cargo's colour by the livery), oil (a loading rack over the tracks, the tank farm), timber (a sawmill, log piles,
   a loader), cars (the park and its ramp), goods (a shed of brick or of boards, a warehouse, an open yard under a
   crane). Each is one unit of 100 m, `place: 'line'`: our train stands on the near track, what loads it reaches
   over the line from the far side or stands over it on slim legs. `st.work` runs the loading (see js/place.js). */
(() => {
  const { RT, TZ, bar, lattice } = INFRA,
    B = BUILD,
    { face, walls, band, roof, P, win, door } = B,
    {
      ground,
      siding,
      mast,
      hall,
      tank,
      gallery,
      lorry,
      pile,
      fence,
      FAR,
      PAVE,
      CONC,
      STEEL,
      DARK,
      WHITE,
      YELLOW,
      BRICK,
      GLOW,
    } = PLACE,
    L = 50,
    WALLS = {
      red: { wall: 0x8a3a2a },
      ochre: { wall: 0xc79a4a },
      green: { wall: 0x4f6b5a },
      grey: { wall: 0x9a9c98 },
    };
  const freight = (name, d) => INFRA.def(name, { group: 'freight', place: 'line', len: 100, clean: 0.6, ...d });
  /* a loading cycle → [which, where in it 0…1]; `on`: 1 while the loading is on in it, eased in and out */
  const cycle = st => {
      const w = st.work ?? 0;
      return [Math.floor(w), w - Math.floor(w)];
    },
    pulse = (a, b, c, d, f) => smoothstep(a, b, f) * (1 - smoothstep(c, d, f)),
    on = st => pulse(0.1, 0.2, 0.8, 0.9, cycle(st)[1]),
    show = (bone, v) => (bone.sx = bone.sy = bone.sz = v ? 1 : 0);
  /* a box of glass on box b from y0 to y1: a crane's cabin, a control room */
  const glazed = (K, b, y0, y1, col = YELLOW) => {
    walls(K, b, y0 - 0.5, y1 + 0.2, col, '');
    for (const f of 'flrb')
      face(K, b, f, w => K.pane(-w / 2 + 0.12, y0, w / 2 - 0.12, y1, { frame: DARK, fw: 0.06, mode: GLASS.room }));
  };
  /* what fills a wagon on our track from above: a pipe from (x, y, z) on the far side out over the line, and its
     end, which a bone lets down into the wagon (xs: one end for every x) → the bone */
  function spout(K, xs, y, z, col = STEEL) {
    const ye = RT + 6.5,
      b = K.bone('spout', [0, ye, TZ]);
    for (const x of xs) {
      K.ink(col, KIND.metal).cyl([x, y, z], [x, ye, TZ], 0.3, 0.25, 8, true);
      K.cyl([x, y + 3, z], [x, ye + 0.5, TZ - 0.5], 0.04, 0.04, 3, false);
      K.rig(b, () => K.ink(col, KIND.metal).cyl([x, ye, TZ], [x, RT + 4.95, TZ], 0.24, 0.2, 8, true));
    }
    return b;
  }
  /* a hut: the gate's, a weighbridge's, an office — a door and a window to the front */
  function hut(K, b, wall, o = {}) {
    hall(K, b, 0.1, o.h ?? 3.1, wall, { rh: o.rh ?? 0.9, roof: o.roof ?? 0x55595c });
    face(K, b, 'f', w => {
      door(K, -w / 2 + 1.4, 0.1, 1, 2.1, { col: o.door ?? 0x55595c, leaves: 1 });
      win(K, 1, 1.1, w - 5.4, 1.2, { frame: o.frame ?? WHITE, bars: [3, 1] });
    });
  }

  /* ---------- containers ---------- */
  freight('freight-container', {
    // (its siding is the yard's first track: it may stand in a row with a yard's units)
    join: 'yard',
    tracks: () => ({ w: [PLACE.YZ(0)], e: [PLACE.YZ(0)] }),
    title: 'Container terminal',
    budget: 26000,
    liveries: {
      yellow: { crane: 0xe0a82e },
      blue: { crane: 0x2f6b9c },
      red: { crane: 0xb23b2a },
      green: { crane: 0x3d7a58 },
    },
    build(K) {
      const ZA = -7.5,
        ZB = -30.5,
        YG = 17, // the girders' underside
        ROWS = [-17, -19.8, -22.6],
        ZT = ROWS[1], // where the trolley rests
        Y0 = 13, // the spreader's underside, up
        PICK = 0x2c5d8a;
      ground(K, -L, L, -37, -FAR, PAVE);
      siding(K, -L, L, -11.6);
      K.ink(0x7d838a, KIND.metal);
      for (const z of [ZA, ZB]) K.slab(-L, L, 0.1, 0.24, z - 0.06, z + 0.06, { skip: '-y' });
      K.ink(0xd8b23a);
      for (const z of [-15.3, -24.3])
        K.quadO([-L, 0.112, z - 0.07], [L, 0.112, z - 0.07], [L, 0.112, z + 0.07], [-L, 0.112, z + 0.07], [0, 1, 0]);
      // the stacks: three rows of seven bays, one to three high, a forty-footer or two twenties to a place
      let turn = Math.floor(K.rnd() * 9);
      const col = () => CARGO.BOXES[turn++ % CARGO.BOXES.length];
      for (let bay = 0; bay < 7; bay++) {
        const x = -39 + bay * 13;
        ROWS.forEach((z, r) => {
          const mine = bay === 3 && r === 1,
            n = mine ? 2 : 1 + Math.floor(K.rnd() * 3);
          for (let k = 0; k < n; k++)
            K.at([x, 0.1 + k * 2.59, z], () => {
              if (!mine && K.rnd() < 0.3) {
                CARGO.container(K, -6.09, -0.03, col());
                CARGO.container(K, 0.03, 6.09, col());
              } else CARGO.container(K, -6.09, 6.09, col());
            });
        });
      }
      // the one the crane takes: on its stack until it is taken
      const top = K.bone('top', [0, 0.1 + 2 * 2.59, ZT]);
      K.rig(top, () => K.at([0, 0.1 + 2 * 2.59, ZT], () => CARGO.container(K, -6.09, 6.09, PICK)));
      // the crane: two portals on their rails, two girders over them that reach out over the line, the trolley
      const crane = K.bone('crane', [0, 0, 0]);
      K.rig(crane, () => {
        for (const z of [ZA, ZB]) {
          for (const x of [-7, 7]) {
            K.ink(DARK).slab(x - 1.6, x + 1.6, 0.24, 1, z - 0.5, z + 0.5);
            K.ink('crane').slab(x - 0.45, x + 0.45, 1, YG, z - 0.45, z + 0.45, { skip: '-y+y' });
            bar(K, [x, YG - 5.5, z], [x - Math.sign(x) * 3.4, YG - 0.5, z], 0.4, 0.4, { skip: '-x+x' });
          }
          K.ink('crane*0.92').slab(-7, 7, 1, 1.9, z - 0.4, z + 0.4);
          K.slab(-7.45, 7.45, YG - 0.9, YG, z - 0.42, z + 0.42);
        }
        K.ink('crane');
        for (const x of [-4, 4]) K.slab(x - 0.5, x + 0.5, YG, YG + 1.9, -36, 6.8);
        K.ink('crane*0.92');
        for (const z of [-36, 6.6]) K.slab(-4.5, 4.5, YG + 0.3, YG + 1.6, z, z + 0.4);
        K.ink(WHITE).slab(-3.4, 3.4, YG + 1.9, YG + 4.4, -35.4, -31.2);
        K.ink(0x6f7477).slab(-3.6, 3.6, YG + 4.4, YG + 4.55, -35.6, -31);
        K.ink(DARK, KIND.metal).at(K.frame(-7.46, 0, ZA, -Math.PI / 2), () =>
          PARTS.ladder(K, -0.2, 0.2, 2, YG - 1, 40, 0.03, 0.02)
        );
        for (const x of [-4, 4])
          for (const z of [-27, -19, -11, -2, 4])
            K.lampInk(GLOW, LAMP.night, 2.2).slab(x - 0.3, x + 0.3, YG - 0.1, YG - 0.02, z - 0.4, z + 0.4);
      });
      const trolley = K.bone('trolley', [0, YG + 1.9, ZT], crane);
      K.rig(trolley, () => {
        K.ink(DARK).slab(-4.7, 4.7, YG + 1.9, YG + 2.4, ZT - 2.4, ZT + 2.4);
        K.ink('crane*0.85').slab(-2.6, 2.6, YG + 2.4, YG + 4.1, ZT - 1.8, ZT + 1.8);
        K.ink(DARK).slab(5.3, 5.7, YG - 0.3, YG + 1.9, ZT - 0.2, ZT + 0.2);
        glazed(K, [4.75, 6.6, ZT - 1.1, ZT + 1.1], YG - 2.1, YG - 0.5, 'crane');
      });
      const L0 = YG + 1.9 - (Y0 + 0.9),
        rope = K.bone('rope', [0, YG + 1.9, ZT], trolley);
      K.rig(rope, () => {
        K.ink(0x1c1d1f, KIND.metal);
        for (const x of [-3, 3])
          for (const z of [-0.9, 0.9]) K.cyl([x, YG + 1.9, ZT + z], [x, Y0 + 0.9, ZT + z], 0.035, 0.035, 3, false);
      });
      const hoist = K.bone('hoist', [0, Y0, ZT], trolley);
      K.rig(hoist, () => {
        K.ink(YELLOW).slab(-6.1, 6.1, Y0, Y0 + 0.4, ZT - 1.22, ZT + 1.22);
        K.ink(DARK).slab(-3.3, 3.3, Y0 + 0.4, Y0 + 0.9, ZT - 1.05, ZT + 1.05);
      });
      const box = K.bone('box', [0, Y0, ZT], hoist);
      K.rig(box, () => K.at([0, Y0 - 2.59, ZT], () => CARGO.container(K, -6.09, 6.09, PICK)));
      // lorries on the lane behind the stacks, the gate's hut, floodlights
      lorry(K, -22, -27.2, 0.1, 0, 0x2d5f9e, 0x2f6b4f);
      lorry(K, 14, -27.2, 0.1, Math.PI, 0xb23b2a, null);
      lorry(K, 33, -27.2, 0.1, 0, 0xd9d6cc, 0xc8742c);
      hut(K, [39, 47, -36.4, -32.8], 0xd9d6cc);
      for (const x of [-46, 0, 46]) mast(K, x, -36.2, 0.1, 27, { lattice: true, n: 5 });
      return {
        // a container from the stack to the train: down, up with it, across (the crane runs along meanwhile),
        // down onto the wagon, up without it, back
        pose(bones, st) {
          const [n, f] = cycle(st),
            go = smoothstep(0.26, 0.5, f) - smoothstep(0.76, 1, f),
            d =
              f < 0.26
                ? pulse(0.02, 0.13, 0.13, 0.24, f) * (Y0 - (0.1 + 3 * 2.59))
                : pulse(0.52, 0.63, 0.63, 0.74, f) * (Y0 - (RT + 1.3 + 2.59));
          bones[crane].x = [0, 13, -13, 26, -26][((n % 5) + 5) % 5] * go;
          bones[trolley].z = (TZ - ZT) * go;
          bones[hoist].y = -d;
          bones[rope].sy = (L0 + d) / L0;
          show(bones[box], f >= 0.13 && f < 0.63);
          show(bones[top], f < 0.13);
        },
      };
    },
  });

  /* ---------- grain ---------- */
  freight('freight-grain', {
    title: 'Grain elevator',
    variants: ['silo', 'wood', 'bins'],
    liveries: WALLS,
    budget: 9000,
    build(K, o) {
      const v = o.variant,
        C = 0xcfcabd,
        BIN = [0xb4b8ba, 0.7, RIB.y, 0.45];
      let sp;
      if (v === 'silo') {
        // a battery of twelve silos under their gallery, the tall head house at its end, the shed where the
        // lorries tip
        const gal = [-35.7, 8.7, -21.6, -13.8],
          hh = [9, 19, -23, -12],
          tip = [20, 34, -22, -13];
        ground(K, -L, L, -34, -FAR, CONC);
        for (let i = 0; i < 6; i++)
          for (const z of [-14, -21.4])
            K.ink(C).cyl([-32 + i * 7.4, 0.1, z], [-32 + i * 7.4, 27, z], 3.7, 3.7, 12, false);
        walls(K, gal, 27, 30, 0xc4bfb2, '');
        K.ink(0x8f8d86).slab(gal[0] - 0.3, gal[1] + 0.3, 30, 30.25, gal[2] - 0.3, gal[3] + 0.3);
        face(K, gal, 'f', w =>
          B.row(-w / 2 + 1, w / 2 - 1, 12, x => K.pane(x - 0.6, 27.9, x + 0.6, 29, { mode: GLASS.room }))
        );
        walls(K, hh, 0.1, 40, C);
        B.parapet(K, hh, 40, 0.8, C, 0x8f8d86);
        K.ink('wall').slab(hh[0] - 0.04, hh[1] + 0.04, 33.5, 36.5, hh[2] - 0.04, hh[3] + 0.04, { skip: '-y+y' });
        face(K, hh, 'f', () => {
          for (let r = 0; r < 6; r++)
            for (const x of [-3, 0, 3]) K.pane(x - 0.6, 3 + r * 5, x + 0.6, 4.4 + r * 5, { mode: GLASS.room });
          K.ink(WHITE).greek(-3.6, 34.2, 7.2, 1.6, 1, 0.06);
        });
        hall(K, tip, 0.1, 6, 0xb9b7ae, { rh: 1.6, roof: 0x6f7477 });
        face(K, tip, 'f', () => K.ink(0x1b1a19, KIND.dark).rect(-3.2, 0.1, 3.2, 4.8, 0.03));
        lorry(K, 27, -8.4, 0.1, 0, 0x3d7a48, null);
        // dust collectors on the head house's side, pipes down
        for (const z of [-20, -15]) {
          B.turned(
            K,
            20.4,
            z,
            22,
            [
              [0.25, 0],
              [1.2, 2.6],
              [1.2, 5],
              [0.3, 5.5],
            ],
            8,
            0xb4b8ba,
            { caps: 'none' }
          );
          K.ink(STEEL, KIND.metal).cyl([20.4, 22, z], [20.4, 7.6, z], 0.14, 0.14, 5, false);
        }
        sp = spout(K, [-21, 1], 12, -10.3);
      } else if (v === 'wood') {
        // a country elevator of boards: the tall crib under a roof, the cupola on top, a lower annex, the shed
        // a cart drives through, the office
        const wood = ['wall', 0.2, RIB.y, 0.5],
          tin = [0x8f9396, 0.5, RIB.x, 0.5],
          m = [-6, 6, -22, -10],
          cu = [-6, 6, -18.6, -13.4],
          an = [6, 20, -21, -11],
          dr = [-13, -6, -20.5, -10.5];
        ground(K, -L, L, -30, -FAR, 0x8f8a7c);
        walls(K, m, 0.1, 21, wood);
        roof(K, m, 21, P.gable(2.8), tin, { gable: true, ridge: 'x', wall: wood, ov: 0.5, ovg: 0.3 });
        walls(K, cu, 21, 27.5, wood);
        roof(K, cu, 27.5, P.gable(1.7), tin, { gable: true, ridge: 'x', wall: wood, ov: 0.4, ovg: 0.3 });
        walls(K, an, 0.1, 14, wood);
        roof(K, an, 14, P.gable(2.4), tin, { gable: true, ridge: 'x', wall: wood, ov: 0.5, ovg: 0.3 });
        walls(K, dr, 0.1, 5.5, wood);
        roof(K, dr, 5.5, P.gable(1.6), [0x8f9396, 0.5, RIB.z, 0.5], {
          gable: true,
          ridge: 'z',
          wall: wood,
          ov: 0.4,
          ovg: 0.3,
        });
        face(K, dr, 'f', () => K.ink(0x1b1a19, KIND.dark).rect(-1.9, 0.1, 1.9, 4.2, 0.03));
        K.ink(WHITE);
        for (const [b2, y] of [
          [m, 21],
          [an, 14],
        ])
          K.slab(b2[0] - 0.05, b2[1] + 0.05, y - 0.35, y, b2[3], b2[3] + 0.06);
        face(K, m, 'f', () => {
          K.ink(WHITE).greek(-4, 15.6, 8, 2.2, 2, 0.04);
          win(K, 0, 9, 0.9, 1.2, { frame: WHITE });
        });
        face(K, cu, 'f', () => {
          for (const x of [-3, 3]) win(K, x, 23.6, 0.9, 1.3, { frame: WHITE });
        });
        hut(K, [-23, -16, -18, -12], [0xe6e2d4, 0.2, RIB.y, 0.4], {
          rh: 1.3,
          roof: tin,
          door: 0x5a4634,
          frame: 0x5a4634,
        });
        B.tank(K, 30, -17, 0.1, 3.3, 7.5, BIN);
        B.tank(K, 38, -17, 0.1, 3.3, 7.5, BIN);
        K.ink(STEEL, KIND.metal).cyl([12, 16.2, -16], [30, 9.6, -17], 0.16, 0.16, 5, false);
        K.cyl([30, 9.6, -17], [38, 9.6, -17], 0.16, 0.16, 5, false);
        sp = spout(K, [0], 15, -10);
      } else {
        // four bins of corrugated steel under a catwalk, the leg that lifts the grain and the pipes down from its
        // head, a dryer, a bin on legs to load from
        ground(K, -L, L, -30, -FAR, CONC);
        for (let i = 0; i < 4; i++) {
          const x = -33 + i * 13.5;
          K.ribs(0xb4b8ba, 0.8, RIB.y, 0.45).cyl([x, 0.1, -17], [x, 13, -17], 6, 6, 16, false);
          B.turned(K, x, -17, 13, P.cone(6.15, 3.2), 16, 0xa9adaf);
          K.ink(0x9aa0a4).cyl([x, 16.1, -17], [x, 16.6, -17], 0.6, 0.6, 8, true);
          K.ink(STEEL, KIND.metal).cyl([17, 30.4, -17], [x, 16.6, -17], 0.22, 0.22, 6, false);
        }
        K.ink(STEEL, KIND.metal).slab(-33, 17, 16.6, 16.72, -17.6, -16.4);
        PARTS.handrail(K, -33, 17, 16.72, -16.4);
        K.ink(0x9aa0a4, KIND.metal);
        lattice(K, 17, -17, 0.3, 30, 2.4, 2.4, 9, 0.06);
        K.ink(0xb4b8ba).slab(16.6, 17.4, 0.3, 31, -17.4, -16.6);
        K.ink('wall').slab(15.9, 18.1, 30, 32.2, -18.1, -15.9);
        K.ribs('wall', 0.6, RIB.y, 0.5).slab(24, 30, 0.1, 18, -20, -14);
        K.ink(0x8f9396).slab(23.7, 30.3, 18, 18.3, -20.3, -13.7);
        K.ink(STEEL, KIND.metal).cyl([17, 26, -17], [27, 18.3, -17], 0.2, 0.2, 6, false);
        K.ink(0x7c8789);
        for (const [sx, sz] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ])
          K.slab(
            -13 + sx * 2.2 - 0.14,
            -13 + sx * 2.2 + 0.14,
            0.1,
            11,
            -9.5 + sz * 2.2 - 0.14,
            -9.5 + sz * 2.2 + 0.14,
            { skip: '-y+y' }
          );
        B.turned(
          K,
          -13,
          -9.5,
          8,
          [
            [0.35, 0],
            [2.7, 2.8],
            [2.7, 7],
            [0.3, 7.9],
          ],
          10,
          0xb4b8ba,
          { caps: 'none' }
        );
        K.ink(STEEL, KIND.metal).cyl([17, 29, -17], [-13, 15.9, -9.5], 0.2, 0.2, 6, false);
        hut(K, [34, 42, -19, -13], 0xd9d6cc, { rh: 1, roof: 0x6f7477 });
        sp = spout(K, [-13], 8.6, -9.5);
      }
      mast(K, -44, -7.5, 0.1, 16, { n: 3, ry: Math.PI });
      return {
        pose(bones, st) {
          bones[sp].sy = 1 + 0.95 * on(st);
        },
      };
    },
  });

  /* ---------- coal, ore, gravel, sand ---------- */
  freight('freight-coal', {
    title: 'Bulk loader',
    variants: ['silo', 'tipple'],
    liveries: Object.fromEntries(['coal', 'ore', 'gravel', 'sand'].map(k => [k, { pile: CARGO.HEAP[k] }])),
    budget: 9000,
    clean: 0.3,
    build(K, o) {
      const tin = 0x7a4a36,
        YC = RT + 6.7;
      ground(K, -L, L, -48, -FAR, 0x5d5a55);
      CARGO.heap(K, -48, -7, -44, -20, 0.1, 'pile', { h: 8, mounds: 2, nx: 21, rough: 0.5 });
      CARGO.heap(K, 6, 48, -42, -22, 0.1, 'pile', { h: 6, mounds: 3, nx: 21, rough: 0.5 });
      // the chute over each track; ours is let down into the wagon
      const b = K.bone('chute', [0, YC, TZ]),
        chutes = y => {
          for (const z of [-TZ, TZ]) {
            B.turned(
              K,
              0,
              z,
              YC,
              [
                [0.5, 0],
                [1.7, y - YC],
              ],
              8,
              0x3a3c3e,
              { caps: 'none' }
            );
            const end = () => K.ink(0x2a2c2e).cyl([0, YC, z], [0, RT + 4.95, z], 0.5, 0.45, 8, false);
            if (z > 0) K.rig(b, end);
            else end();
          }
        };
      if (o.variant === 'silo') {
        // a silo of concrete that stands over both tracks on four legs; the belt comes up to its top in a
        // gallery from the heaps
        K.ink(0xb9b7ae);
        for (const x of [-4.2, 4.2])
          for (const z of [-4.7, 4.7]) K.slab(x - 0.5, x + 0.5, 0, 10, z - 0.5, z + 0.5, { skip: '-y' });
        K.ink(0xa6a49c).slab(-5.3, 5.3, 10, 11.2, -5.8, 5.8);
        K.ribs(0xc4c0b4, 3, RIB.y, 0.15).cyl([0, 11.2, 0], [0, 31, 0], 6.2, 6.2, 16, false);
        B.turned(K, 0, 0, 31, P.cone(6.4, 1.2), 16, 0x8f8d86);
        chutes(10);
        K.ink(0x8fa39a).slab(-1.8, 1.8, 31.5, 34.6, -3, 1.4);
        gallery(K, [0, 3, -36], [0, 31.6, -2.6], 2.6, 2.4, 0x8fa39a, { step: 11 });
        hall(K, [-3.2, 3.2, -41, -35], 0.1, 5, 0x8fa39a, { rh: 1.2, roof: 0x55595c });
        gallery(K, [-3, 4.5, -38], [-27, 13, -33], 1.6, 1.4, 0x8fa39a, { step: 9 });
        glazed(K, [-5.9, -3.2, -7.8, -5.3], 5, 6.6, 0xb9b7ae);
        K.ink(0x8f8d86).slab(-6.1, -3.0, 6.8, 6.95, -8, -5.1);
        for (const z of [-TZ, TZ]) K.lampInk(GLOW, LAMP.night, 2).slab(-2.6, -2, 9.9, 9.98, z - 0.4, z + 0.4);
      } else {
        // an old tipple: a house of iron sheet on timber legs over the tracks, the belt down to it from the
        // screens by the pit's headframe with its two wheels
        const body = [-7, 7, -6.3, 5.7];
        K.ink(0x4a3c30);
        for (const z of [-5.6, 4.9]) {
          for (const x of [-6, -2, 2, 6]) K.slab(x - 0.2, x + 0.2, 0, 9, z - 0.2, z + 0.2, { skip: '-y+y' });
          for (const x of [-6, 2]) {
            bar(K, [x, 0.3, z], [x + 4, 8.6, z], 0.14, 0.14, { skip: '-x+x' });
            bar(K, [x + 4, 0.3, z], [x, 8.6, z], 0.14, 0.14, { skip: '-x+x' });
          }
          K.slab(-7, 7, 8.6, 9, z - 0.25, z + 0.25);
        }
        for (const x of [-6, -2, 2, 6]) K.slab(x - 0.2, x + 0.2, 8.6, 9, -5.6, 4.9);
        hall(K, body, 9, 15, tin, { rh: 2.4, roof: 0x55595c, ov: 0.5 });
        face(K, body, 'f', w =>
          B.row(-w / 2 + 1, w / 2 - 1, 5, x => win(K, x, 11.4, 1.2, 1.5, { frame: 0x3a3c3e, bars: [2, 2] }))
        );
        chutes(9);
        gallery(K, [0, 17.5, -33], [0, 12.2, -6.4], 2.4, 2.2, tin, { step: 9, legs: 0x4a3c30 });
        hall(K, [-3.5, 3.5, -37, -31], 0.1, 20, tin, { rh: 1.6, roof: 0x55595c });
        K.ink(0x55595c, KIND.metal);
        lattice(K, 0, -41.5, 0.3, 26, 5.2, 2.8, 7, 0.09);
        K.ink(0x8a8a84).slab(-3.2, 3.2, 0.1, 0.35, -44.7, -38.3, { skip: '-y' });
        for (const s of [-1, 1]) {
          K.ink(0x55595c, KIND.metal);
          bar(K, [s * 1.4, 24.5, -41.5], [s * 2.4, 0.5, -47.2], 0.3, 0.3, { skip: '-x+x' });
          K.ink(0x3a3c3e).cyl([s * 0.7 - 0.12, 27, -41.5], [s * 0.7 + 0.12, 27, -41.5], 2, 2, 14, true);
        }
        K.ink(0x55595c, KIND.metal).slab(-1.6, 1.6, 26, 26.3, -43, -40);
        hall(K, [7, 16, -47.5, -41], 0.1, 5, BRICK, { rh: 2, roof: 0x55595c });
        K.ink(0x1c1d1f, KIND.metal);
        for (const s of [-1, 1]) K.cyl([s * 0.7, 28.9, -41.3], [9 + s, 5, -44], 0.03, 0.03, 3, false);
      }
      mast(K, 40, -7.5, 0.1, 18, { n: 3, ry: Math.PI });
      mast(K, -44, -46, 0.1, 24, { lattice: true, n: 4 });
      return {
        pose(bones, st) {
          bones[b].sy = 1 + 0.9 * on(st);
        },
      };
    },
  });

  /* ---------- oil ---------- */
  freight('freight-oil', {
    title: 'Oil loading rack',
    liveries: { white: { tank: 0xe4e2da }, silver: { tank: 0xb4babd }, green: { tank: 0x6f8f7a } },
    budget: 12000,
    build(K) {
      const YW = RT + 5; // the walkway, over a tank wagon's top
      ground(K, -L, L, -41, -FAR, CONC);
      // the rack: bents over both tracks, a walkway hung between the tracks, the pipes along it
      for (let k = 0; k < 7; k++) {
        const x = -42 + k * 14;
        K.ink(0x4f6b5a);
        for (const z of [-5.1, 5.1]) K.slab(x - 0.16, x + 0.16, 0, 7.7, z - 0.16, z + 0.16, { skip: '-y' });
        K.slab(x - 0.16, x + 0.16, 7.3, 7.7, -5.1, 5.1);
        for (const z of [-0.6, 0.6]) K.slab(x - 0.05, x + 0.05, YW, 7.3, z - 0.05, z + 0.05, { skip: '-y+y' });
        K.lampInk(GLOW, LAMP.night, 2).slab(x - 0.5, x + 0.5, 7.2, 7.28, 1.4, 2.7);
      }
      K.ink(STEEL, KIND.metal).slab(-44, 44, YW - 0.08, YW, -0.6, 0.6);
      for (const z of [-0.6, 0.6]) PARTS.handrail(K, -44, 44, YW, z);
      K.ink(0xb9bdbd, KIND.metal).cyl([-44, YW + 0.45, -0.3], [44, YW + 0.45, -0.3], 0.11, 0.11, 6, true);
      K.ink(0xd8b23a).cyl([-44, YW + 0.45, 0.3], [44, YW + 0.45, 0.3], 0.09, 0.09, 6, true);
      // the stair up to it at the far side
      K.ink(STEEL, KIND.metal).slab(-44.6, -43.4, YW - 0.08, YW, -7.4, 0.6);
      bar(K, [-44, 0.3, -15], [-44, YW - 0.04, -7.4], 1, 0.1);
      K.tube(
        [
          [-43.5, 1.3, -15],
          [-43.5, YW + 1, -7.4],
          [-43.5, YW + 1, -0.6],
        ],
        0.03,
        4
      );
      K.slab(-44.5, -43.5, 0.1, YW - 0.08, -7.55, -7.25, { skip: '-y+y' });
      // a loading arm to every place: ours come down into the wagons, the far track's stand folded up
      const arms = K.bone('arms', [0, YW + 0.35, 0.6]),
        arm = () => {
          K.ink(0xb23b2a).slab(-0.14, 0.14, -0.25, 0.25, -0.1, 0.18);
          K.ink(0xb9bdbd, KIND.metal).cyl([0, 0, 0], [0, 0, 1.45], 0.07, 0.07, 6, false);
          K.cyl([0, 0.04, 1.45], [0, -0.42, 1.45], 0.07, 0.06, 6, true);
          K.ink(0x1c1d1f, KIND.dark).cyl([0, 0, 0.9], [0, 0, 1.15], 0.1, 0.1, 6, false);
        };
      for (let j = 0; j < 6; j++) {
        const x = -35 + j * 14;
        K.rig(arms, () => K.at([x, YW + 0.35, 0.6], arm));
        K.at(K.frame(x, YW + 0.35, -0.6, Math.PI, 0, -0.55), arm);
      }
      // the pipes on their sleepers along the far side, a riser up to the rack
      for (const [c, z] of [
        [0xb9bdbd, -8.4],
        [0xd8b23a, -8],
        [0x9c3b2e, -7.6],
      ])
        K.ink(c).cyl([-L, 1.5, z], [L, 1.5, z], 0.13, 0.13, 6, false);
      K.ink(0x8f8d86);
      for (let x = -45; x <= 45; x += 10) K.slab(x - 0.15, x + 0.15, 0.1, 1.36, -8.8, -7.2, { skip: '-y' });
      K.ink(0xb9bdbd, KIND.metal).tube(
        [
          [0, 1.5, -8.4],
          [0, 8, -8.4],
          [0, 8, -0.3],
          [0, YW + 0.45, -0.3],
        ],
        0.11,
        6
      );
      // the tank farm inside its bund
      K.ink(0x8f8d86);
      for (const [x0, x1, z0, z1] of [
        [-48, 28, -12.3, -12],
        [-48, 28, -39.3, -39],
        [-48.3, -48, -39.3, -12],
        [28, 28.3, -39.3, -12],
      ])
        K.slab(x0, x1, 0.1, 1.1, z0, z1, { skip: '-y' });
      for (const [x, z, r, h, a0] of [
        [-34, -25.5, 10.5, 13, 0.15],
        [-9.5, -25.5, 10.5, 13, 0.5],
        [15, -26, 8.5, 10.5, 0.3],
      ]) {
        tank(K, x, z, 0.1, r, h, 'tank', { a0 });
        K.ink(0x3a5f8a).cyl([x, h - 2.6, z], [x, h - 1.5, z], r + 0.04, r + 0.04, 20, false);
      }
      for (const z of [-17, -22]) {
        K.at([40, 2.8, z], () =>
          K.ink(WHITE).lathe(
            [
              [-6.6, 0],
              [-6.3, 1.2],
              [-5.6, 1.7],
              [5.6, 1.7],
              [6.3, 1.2],
              [6.6, 0],
            ],
            12
          )
        );
        K.ink(CONC);
        for (const x of [36, 44]) K.slab(x - 0.3, x + 0.3, 0.1, 2, z - 1.4, z + 1.4, { skip: '-y' });
      }
      hut(K, [33, 42, -37, -30.5], BRICK, { h: 3.4, rh: 1.4 });
      K.ink(0xb23b2a).cyl([46, 0.1, -34], [46, 3.2, -34], 1.2, 1.2, 10, true);
      mast(K, -47, -10, 0.1, 18, { n: 3, ry: 0.4 });
      mast(K, 30, -40, 0.1, 22, { lattice: true, n: 4 });
      return {
        pose(bones, st) {
          bones[arms].rx = 0.46 * on(st);
        },
      };
    },
  });

  /* ---------- timber ---------- */
  freight('freight-timber', {
    title: 'Sawmill and timber yard',
    budget: 12000,
    build(K) {
      const board = 0x8a6f4a,
        pale = 0xd9b97a,
        sm = [-46, -12, -30, -14];
      ground(K, -L, L, -44, -FAR, 0x8a8070);
      // the mill: a long shed open to the yard, its back and one end boarded, the saws inside; the log haul up
      // to it
      K.ribs(board, 0.22, RIB.x, 0.6).slab(sm[0], sm[1], 0.1, 6.5, sm[2], sm[2] + 0.2);
      K.ribs(board, 0.22, RIB.z, 0.6).slab(sm[0], sm[0] + 0.2, 0.1, 6.5, sm[2], sm[3]);
      K.ink(0x5a4634);
      for (let i = 0; i <= 6; i++) {
        const x = sm[0] + 0.2 + ((sm[1] - sm[0] - 0.4) * i) / 6;
        K.slab(x - 0.16, x + 0.16, 0.1, 6.5, sm[3] - 0.32, sm[3], { skip: '-y+y' });
        if (i < 6) bar(K, [x, 5, sm[3] - 0.16], [x + 1.4, 6.4, sm[3] - 0.16], 0.14, 0.14, { skip: '-x+x' });
      }
      roof(K, sm, 6.5, P.gable(3), [0x7a7f84, 0.5, RIB.x, 0.6], {
        gable: true,
        ridge: 'x',
        wall: board,
        ov: 0.8,
        ovg: 0.3,
      });
      K.ink(0x6a6258).slab(sm[0], sm[1], 0.1, 0.3, sm[2], sm[3]);
      for (const [x, c] of [
        [-40, 0x3d7a48],
        [-30, 0x3d7a48],
        [-20, 0x55595c],
      ])
        K.ink(c).slab(x - 2, x + 2, 0.3, 1.9, -24, -20);
      K.ink(0x55595c);
      bar(K, [-12, 2.2, -22], [-2, 0.5, -22], 1.6, 0.4);
      CARGO.log(K, -9.6, -4.6, 2.3, -22, 0.3);
      // packs of sawn timber by the line, bearers between them
      for (let i = 0; i < 7; i++)
        for (const z of [-8.3, -10.3]) {
          const x = -45 + i * 4.9,
            n = 1 + Math.floor(K.rnd() * 4);
          for (let k = 0; k < n; k++) {
            K.ribs(pale, 0.11, RIB.y, 0.5).slab(x, x + 4.2, 0.22 + k * 1.12, 1.22 + k * 1.12, z - 0.6, z + 0.6);
            K.ink(0x5a4634);
            for (const dx of [0.6, 3.6])
              K.slab(x + dx - 0.06, x + dx + 0.06, 0.1 + k * 1.12, 0.22 + k * 1.12, z - 0.6, z + 0.6);
          }
        }
      // the log piles between their stakes
      for (const x of [7, 20, 33])
        for (const z of [-13.5, -22.5]) {
          pile(K, x, x + 10, z, 0.1, 0.32, 6, (a, b2, y, zz, r) =>
            CARGO.log(K, a + (K.rnd() - 0.5) * 0.7, b2 + (K.rnd() - 0.5) * 0.7, y, zz, r * (0.9 + K.rnd() * 0.1))
          );
          K.ink(0x4a3c30);
          for (const dx of [1.5, 8.5])
            for (const s of [-1, 1])
              K.slab(x + dx - 0.1, x + dx + 0.1, 0.1, 3.4, z + s * 2.1 - 0.1, z + s * 2.1 + 0.1, { skip: '-y' });
        }
      // the loader: on its tracks, the cab, a boom and a stick, the grapple with its logs
      const slew = K.bone('slew', [2, 0, -8.6]);
      K.at([2, 0.1, -8.6], () => {
        K.ink(0x1c1d1f, KIND.dark);
        for (const z of [-1.3, 1.3]) K.slab(-2.4, 2.4, 0, 0.9, z - 0.35, z + 0.35);
        K.ink(0x3a3c3e).slab(-1.5, 1.5, 0.4, 1.1, -1, 1);
      });
      K.rig(slew, () =>
        K.at([2, 0.1, -8.6], () => {
          K.ink(YELLOW).slab(-2.6, 1.6, 1.1, 2.6, -1.4, 1.4);
          K.ink(0x3a3c3e).slab(-2.6, -1.4, 1.2, 2.2, -1.5, 1.5);
          glazed(K, [0.2, 1.8, 0.3, 1.5], 3.3, 4.5);
          K.ink(YELLOW);
          bar(K, [0.4, 2.5, -0.4], [5.4, 8.6, -0.4], 0.45, 0.5);
          bar(K, [5.4, 8.6, -0.4], [10.2, 7, -0.4], 0.35, 0.4);
          K.ink(0x1c1d1f, KIND.metal).cyl([10.2, 7, -0.4], [10.2, 5.6, -0.4], 0.07, 0.07, 5, false);
          K.ink(0x3a3c3e).slab(9.7, 10.7, 5.2, 5.6, -0.9, 0.1);
          for (const s of [-1, 1]) bar(K, [10.2 + s * 0.5, 5.3, -0.4], [10.2 + s * 0.75, 4.3, -0.4], 0.5, 0.12);
          for (const [dx, dy] of [
            [-0.3, 0],
            [0.3, 0],
            [0, 0.5],
          ])
            K.at(K.frame(10.2 + dx, 4.6 + dy, -0.4, Math.PI / 2), () => CARGO.log(K, -3, 3, 0, 0, 0.28));
        })
      );
      // the burner for the waste, its heap, the office
      B.turned(
        K,
        -30,
        -38,
        0.1,
        [
          [5.6, 0],
          [3.3, 12],
          [3.4, 12.4],
        ],
        14,
        [0x7a4a36, 1.5, RIB.y, 0.25],
        { caps: 'none' }
      );
      B.turned(K, -30, -38, 12.5, P.dome(3.4, 2.4, 4), 14, 0x3a3c3e);
      K.ink(STEEL, KIND.metal).cyl([-30, 6.4, -30.2], [-30, 11.5, -35], 0.25, 0.25, 6, false);
      CARGO.heap(K, -20, -8, -42, -34, 0.1, 0xc9a86a, { h: 3.2, mounds: 1, rough: 0.4 });
      hut(K, [38, 46, -40, -34.5], [0xe6e2d4, 0.2, RIB.y, 0.4], {
        rh: 1.2,
        roof: 0x7a7f84,
        door: 0x5a4634,
        frame: 0x5a4634,
      });
      mast(K, -48, -7.4, 0.1, 16, { n: 3, ry: Math.PI });
      mast(K, 48, -32, 0.1, 18, { n: 3 });
      return {
        // from the piles round to the train and back
        pose(bones, st) {
          bones[slew].ry = 0.45 - (0.45 + Math.PI / 2) * pulse(0.15, 0.4, 0.62, 0.9, cycle(st)[1]);
        },
      };
    },
  });

  /* ---------- cars ---------- */
  freight('freight-cars', {
    title: 'Car terminal',
    budget: 16000,
    build(K) {
      ground(K, -L, L, -41, -FAR, 0x5f6164);
      // the park: four rows nose to tail across, a line along each
      let turn = Math.floor(K.rnd() * 8);
      [-12.5, -18, -27, -32.5].forEach((z, r) => {
        K.ink(WHITE).quadO(
          [-47, 0.112, z - 2.5],
          [8, 0.112, z - 2.5],
          [8, 0.112, z - 2.38],
          [-47, 0.112, z - 2.38],
          [0, 1, 0]
        );
        for (let i = 0; i < 20; i++)
          if (K.rnd() < 0.86)
            K.at(K.frame(-45.4 + i * 2.72, 0.1, z, r % 2 ? Math.PI / 2 : -Math.PI / 2), () =>
              CARGO.car(K, 0, CARGO.CARS[(turn += 1 + Math.floor(K.rnd() * 3)) % CARGO.CARS.length])
            );
      });
      // the ramp at the end of its siding: of concrete up to a wagon's lower deck, of steel on trestles to the
      // upper one
      siding(K, 26, L, -9.6);
      K.ink(CONC).plate(
        [
          [13, 0.1],
          [26.2, 0.1],
          [26.2, RT + 1.2],
          [23, RT + 1.2],
        ],
        -11.2,
        -8
      );
      K.ink(0x4f6b5a);
      bar(K, [2, 0.4, -9.6], [22, RT + 3.1, -9.6], 3, 0.25);
      K.slab(22, 26.2, RT + 2.98, RT + 3.22, -11.1, -8.1);
      for (const x of [9, 15.5, 22, 26]) {
        const y = x >= 22 ? RT + 2.98 : 0.4 + ((RT + 2.7) * (x - 2)) / 20 - 0.15;
        for (const z of [-11, -8.2]) K.slab(x - 0.1, x + 0.1, 0.1, y, z - 0.1, z + 0.1, { skip: '-y+y' });
      }
      for (const z of [-11.1, -8.1])
        K.ink(YELLOW).tube(
          [
            [2, 1.3, z],
            [22, RT + 4, z],
            [26.2, RT + 4, z],
          ],
          0.04,
          4
        );
      // a transporter with two cars on it, the gate's hut, the fence, floodlights
      lorry(K, 30, -22, 0.1, Math.PI, 0xd9d6cc, null);
      for (const [x, c] of [
        [32.6, 0x9c2f28],
        [27.6, 0x2d4f7c],
      ])
        K.at(K.frame(x, 1.12, -22, Math.PI), () => CARGO.car(K, 0, c));
      hut(K, [38, 46, -38.5, -34], 0xd9d6cc);
      fence(K, [
        [-49.5, -6.4],
        [-49.5, -40.5],
        [49.5, -40.5],
        [49.5, -13],
      ]);
      for (const x of [-40, -10, 20]) mast(K, x, -22.5, 0.1, 16, { n: 3 });
      mast(K, 46, -12, 0.1, 16, { n: 3, ry: -1.2 });
      return { len: 100 };
    },
  });

  /* ---------- goods ---------- */
  freight('freight-goods', {
    title: 'Goods shed',
    variants: ['brick', 'wood', 'modern', 'yard'],
    liveries: WALLS,
    budget: 9000,
    build(K, o) {
      const v = o.variant,
        PH = RT + 1.15, // the loading platform: a wagon's floor
        st = 0xc9b790,
        crate = (x, z, y, s, c = 0x8a6f48) =>
          K.ribs(c, 0.25, RIB.y, 0.5).slab(x - s / 2, x + s / 2, y, y + s, z - s / 2, z + s / 2),
        dock = (x0, x1, zb) => {
          K.ink(0x9a9890).slab(x0, x1, 0, PH, zb, -3.95, { skip: '-y' });
          K.ink(WHITE).quadO(
            [x0, PH + 0.012, -4.35],
            [x1, PH + 0.012, -4.35],
            [x1, PH + 0.012, -4.2],
            [x0, PH + 0.012, -4.2],
            [0, 1, 0]
          );
          K.ink(0x9a9890).plate(
            [
              [x1, 0],
              [x1 + 9, 0],
              [x1, PH],
            ],
            zb,
            -3.95
          );
        };
      let pose;
      if (v === 'brick' || v === 'wood') {
        const brick = v === 'brick',
          b = [-32, 26, -19, -7.2],
          of = [26, 36, -17, -7.2],
          wall = brick ? BRICK : ['wall', 0.2, RIB.y, 0.5],
          trim = brick ? st : WHITE,
          slate = brick ? [0x4a4f55, 0.4, RIB.x, 0.5] : [0x7a7f84, 0.5, RIB.x, 0.6];
        ground(K, -L, L, -30, -FAR, 0x8a8070);
        dock(-38, 26, -7.2);
        walls(K, b, 0.1, PH + 5, wall);
        if (brick) {
          band(K, b, 0.1, PH, st, 0.05);
          band(K, b, PH + 4.75, 0.25, st, 0.1);
          roof(K, b, PH + 5, P.gable(3.4), slate, { gable: true, ridge: 'x', wall, ov: 0.3, ovg: 0.05 });
          B.canopy(K, [b[0], b[1], -7.2, -4.4], PH, PH + 3.95, {
            slope: 0.7,
            col: 0x4a4f55,
            post: 0x2f4f3f,
            n: 9,
            brackets: true,
            valance: 0xe6dcc0,
          });
        } else {
          // (its roof comes far out over the platform on brackets)
          roof(K, b, PH + 5, P.gable(3), slate, { gable: true, ridge: 'x', wall, ov: 2.6, ovg: 0.6 });
          K.ink(0x5a4634);
          B.row(b[0], b[1], 10, x => bar(K, [x, PH + 3.2, -7.2], [x, PH + 4.75, -5], 0.16, 0.16, { skip: '-x+x' }));
          K.ink(WHITE).slab(b[0] - 0.05, b[1] + 0.05, PH + 4.6, PH + 4.9, b[3], b[3] + 0.06);
        }
        face(K, b, 'f', w =>
          B.row(-w / 2 + 2, w / 2 - 2, 5, x => {
            door(K, x, PH, 3.2, 3.3, { col: brick ? 0x3f5a4a : 0x5a4634, frame: trim, fw: 0.16 });
            if (brick && x + 5.4 < w / 2)
              win(K, x + 5.4, PH + 2.7, 1.3, 1.2, { arch: 'segment', frame: st, bars: [2, 2] });
          })
        );
        // the office at its end
        walls(K, of, 0.1, 6.6, wall);
        roof(K, of, 6.6, P.gable(2.6), [slate[0], slate[1], RIB.z, slate[3]], {
          gable: true,
          ridge: 'z',
          wall,
          ov: 0.4,
          ovg: 0.05,
        });
        face(K, of, 'f', () => {
          door(K, -2.6, 0.24, 1.1, 2.3, { col: 0x5a4634, frame: trim, leaves: 1 });
          for (const x of [0.2, 2.9]) win(K, x, 1.2, 1.2, 1.7, { frame: trim, bars: [2, 3], sill: trim });
          win(K, 0, 6.9, 0.9, 1, { arch: 'round', frame: trim, off: 0.06 });
        });
        B.chimney(K, 33, -13, 6.6, 10.2, 0.7, BRICK);
        // what waits on the platform; a hand crane at its end
        for (const [x, s, yk] of [
          [-28, 1, 0],
          [-26.8, 0.8, 0],
          [-27.6, 0.8, 1],
          [-9, 1.1, 0],
          [4, 0.9, 0],
          [5, 0.9, 0],
          [18, 1, 0],
        ])
          crate(x, -6.2, PH + yk * 1, s);
        for (const [x, z] of [
          [-16, -6.3],
          [-15.2, -6.3],
          [-15.6, -5.6],
        ])
          K.ink(0x5a4634).cyl([x, PH, z], [x, PH + 0.9, z], 0.33, 0.3, 8, true);
        K.ink(0x2f4f3f).cyl([-35.5, PH, -5.6], [-35.5, PH + 3.6, -5.6], 0.14, 0.1, 6, true);
        bar(K, [-35.5, PH + 3.4, -5.6], [-33.2, PH + 4.4, -5.6], 0.12, 0.14);
        bar(K, [-35.5, PH + 1.6, -5.6], [-33.6, PH + 4.2, -5.6], 0.08, 0.08);
        K.ink(0x1c1d1f, KIND.metal).cyl([-33.2, PH + 4.4, -5.6], [-33.2, PH + 2.6, -5.6], 0.02, 0.02, 3, false);
        lorry(K, -10, -24, 0.1, 0, 0x3d7a48, null);
      } else if (v === 'modern') {
        // a warehouse of sheet steel: a band of colour under its roof, roller doors along the dock, a roof
        // out over it
        const b = [-44, 44, -36, -9];
        ground(K, -L, L, -40, -FAR, PAVE);
        dock(-44, 40, -9);
        K.ribs(0xd4d6d6, 0.3, RIB.x, 0.4).slab(b[0], b[1], 0.1, 10.2, b[2], b[3], { skip: '-y+y-x+x' });
        K.ribs(0xd4d6d6, 0.3, RIB.z, 0.4).slab(b[0], b[1], 0.1, 10.2, b[2], b[3], { skip: '-y+y-z+z' });
        K.ink('wall').slab(b[0] - 0.05, b[1] + 0.05, 10.2, 11.6, b[2] - 0.05, b[3] + 0.05, { skip: '-y+y' });
        K.ink(0x8f9396).slab(b[0] - 0.05, b[1] + 0.05, 11.5, 11.6, b[2] - 0.05, b[3] + 0.05);
        K.ink(0x8f9396);
        for (let x = -36; x <= 36; x += 12) K.slab(x - 1.2, x + 1.2, 11.6, 12.1, -24, -21);
        K.ink(0x6f7477).slab(-42, 42, PH + 4.3, PH + 4.5, -9, -4.3);
        K.ink(0x55595c);
        for (let x = -40; x <= 40; x += 10) bar(K, [x, PH + 6.6, -9], [x, PH + 4.5, -4.6], 0.1, 0.1, { skip: '-x+x' });
        face(K, b, 'f', w => {
          B.row(-w / 2 + 3, w / 2 - 3, 9, x => {
            K.ribs(0xb9bdbd, 0.16, RIB.y, 0.6).rect(x - 1.6, PH, x + 1.6, PH + 3.5, 0.03);
            K.ink(0x55595c).rect(x - 1.75, PH + 3.5, x + 1.75, PH + 3.68, 0.03);
            K.ink(DARK).greek(x - 0.5, PH + 3.75, 1, 0.5, 1, 0.03);
          });
          K.ink(WHITE).greek(-w / 2 + 4, 10.45, 12, 0.9, 1, 0.07);
        });
        for (const x of [-30, -8, 22]) crate(x, -6.4, PH, 1.1, 0xc9b98a);
        lorry(K, 46.8, -22, 0.1, Math.PI / 2, 0x2d5f9e, 0xb9b6ad);
      } else {
        // an open yard: what a flat wagon carries lies about it — pipes, coils, tractors, crates, cable drums,
        // a machine under its sheet; a gantry crane on its rails reaches out over the line
        const ZA = -8,
          ZB = -22,
          YG = 10.5,
          ZT = -15,
          Y0 = 7.6;
        ground(K, -L, L, -32, -FAR, PAVE);
        K.ink(0x7d838a, KIND.metal);
        for (const z of [ZA, ZB]) K.slab(-L, L, 0.1, 0.24, z - 0.06, z + 0.06, { skip: '-y' });
        pile(K, -46, -34, -15, 0.1, 0.55, 4, (a, b2, y, z, r) => {
          K.ink(0x5d6a70).cyl([a, y, z], [b2, y, z], r, r, 10, false);
          for (const [x, d] of [
            [a, -1],
            [b2, 1],
          ])
            K.at(K.frame(x, y, z, (d * Math.PI) / 2), () => K.ink(0x0e0f10, KIND.dark).circ(0, 0, r * 0.88, 0, 10));
        });
        for (let i = 0; i < 6; i++) K.at([-27 + i * 2.2, 0.1, -12], () => CARGO.coil(K, 0));
        for (let i = 0; i < 5; i++)
          K.at(K.frame(-26 + i * 4.2, 0.1, -18.5, -Math.PI / 2), () => CARGO.tractor(K, CARGO.TRACTORS[i]));
        for (const [x, z, s, yk] of [
          [30, -11.5, 2.2, 0],
          [33, -11.5, 2.2, 0],
          [31.5, -11.5, 2, 1.1],
          [38, -12, 1.6, 0],
          [30, -18, 2.6, 0],
        ])
          crate(x, z, 0.1 + yk * 2, s);
        for (const x of [36, 39.5, 43])
          K.at([x, 1.4, -18], () => {
            K.ink(0x8a6f48).cyl([0, 0, -0.9], [0, 0, 0.9], 0.8, 0.8, 12, false);
            for (const z of [-1, 0.9]) K.ink(0x6a5236).cyl([0, 0, z], [0, 0, z + 0.1], 1.3, 1.3, 14, true);
          });
        K.ink(0x4f6f8a).slab(8, 14.5, 0.1, 3, -19.5, -16.5, { t: [0.7, 0.5] });
        K.ink(0xb9b7ae);
        for (let k = 0; k < 6; k++) K.slab(40, 46, 0.1 + k * 0.28, 0.32 + k * 0.28, -28, -25);
        // the crane
        for (const z of [ZA, ZB]) {
          for (const x of [-3.4, 3.4]) {
            K.ink(DARK).slab(x - 0.9, x + 0.9, 0.24, 0.8, z - 0.35, z + 0.35);
            K.ink('wall');
            bar(K, [x, 0.8, z], [x * 0.35, YG, z], 0.3, 0.3, { skip: '-x+x' });
          }
          K.slab(-3.4, 3.4, 0.8, 1.3, z - 0.2, z + 0.2);
        }
        for (const x of [-1.1, 1.1]) K.slab(x - 0.18, x + 0.18, YG, YG + 1.3, -25.5, 5.2);
        for (const z of [-25.5, 5]) K.slab(-1.3, 1.3, YG + 0.2, YG + 1.1, z, z + 0.25);
        glazed(K, [1.5, 3.2, ZB - 0.9, ZB + 0.9], YG - 2.2, YG - 0.8, 'wall');
        const trolley = K.bone('trolley', [0, YG + 1.3, ZT]);
        K.rig(trolley, () => K.ink(DARK).slab(-1.5, 1.5, YG + 1.3, YG + 2.1, ZT - 1, ZT + 1));
        const L0 = YG + 1.3 - Y0,
          rope = K.bone('rope', [0, YG + 1.3, ZT], trolley);
        K.rig(rope, () => K.ink(0x1c1d1f, KIND.metal).cyl([0, YG + 1.3, ZT], [0, Y0, ZT], 0.03, 0.03, 3, false));
        const hook = K.bone('hook', [0, Y0, ZT], trolley);
        K.rig(hook, () => {
          K.ink(YELLOW).slab(-0.3, 0.3, Y0 - 0.6, Y0, ZT - 0.2, ZT + 0.2);
          K.ink(0x1c1d1f, KIND.metal).cyl([0, Y0 - 0.6, ZT], [0, Y0 - 1.1, ZT], 0.05, 0.05, 4, true);
        });
        const load = K.bone('load', [0, Y0, ZT], hook);
        K.rig(load, () => {
          crate(0, ZT, Y0 - 3.5, 2.2);
          K.ink(0x1c1d1f, KIND.metal);
          for (const s of [-1, 1]) K.cyl([0, Y0 - 1.1, ZT], [s * 1.05, Y0 - 1.3, ZT], 0.02, 0.02, 3, false);
        });
        lorry(K, 16, -27, 0.1, 0, 0xc8742c, null);
        pose = (bones, st0) => {
          const f = cycle(st0)[1],
            go = smoothstep(0.26, 0.5, f) - smoothstep(0.76, 1, f),
            d =
              f < 0.26
                ? pulse(0.02, 0.13, 0.13, 0.24, f) * (Y0 - 3.7)
                : pulse(0.52, 0.63, 0.63, 0.74, f) * (Y0 - (RT + 1.3 + 3.6));
          bones[trolley].z = (TZ - ZT) * go;
          bones[hook].y = -d;
          bones[rope].sy = (L0 + d) / L0;
          show(bones[load], f >= 0.13 && f < 0.63);
        };
      }
      mast(K, -47, v === 'yard' ? -30 : -24, 0.1, 16, { n: 3 });
      mast(K, 47, -24, 0.1, 16, { n: 3 });
      return { len: 100, pose };
    },
  });
})();
