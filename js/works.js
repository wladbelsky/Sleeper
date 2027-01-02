'use strict';
/* Industry, and what floats (MODELS.md §6, "Industry", "Water") — the land kit's third part. All of it things in the
   register: group `works` — a factory in four kinds, a warehouse, a chimney, a cooling tower, a wind turbine whose
   rotor turns, a pumpjack whose beam nods, a harbour's crane that slews; group `water` — a barge and its tug, small
   boats, a fishing boat, a coaster, a length of quay. A works stands on its own foot with its front at z = 0 toward
   the line and reaches back (toward −z) — so that js/city.js sets it as it sets a far building. A vessel's y = 0 is
   the water: its hull reaches under it (`under`). What turns reads `st.t`. */
const WORKS = (() => {
  const B = BUILD,
    { walls, face, win, door, row } = B,
    { bar, lattice } = INFRA,
    { hall, tank, gallery, mast } = PLACE,
    TAU = Math.PI * 2,
    BRICK = [0x8a4a3a, 0.25, RIB.y, 0.4],
    CONC = 0xb4b1a6,
    STEEL = 0x9aa0a4,
    SHEET = 0xc3c7c9,
    DARK = 0x2a2c2e,
    WHITE = 0xe9e7df,
    RED = 0xb23b2a;
  const works = (name, d) => INFRA.def(name, { group: 'works', place: 'side', z: 30, clean: 1, ...d });
  /* a chimney on y at (x, z): of brick tapering to its cap, or of concrete in bands of red and white at its head */
  function chimney(K, x, z, y, h, r, kind = 'brick') {
    if (kind === 'brick') {
      B.turned(
        K,
        x,
        z,
        y,
        [
          [r, 0],
          [r * 0.9, h * 0.12],
          [r * 0.55, h * 0.97],
          [r * 0.66, h * 0.985],
          [r * 0.66, h],
        ],
        8,
        BRICK,
        { caps: 'both' }
      );
    } else {
      const n = 8;
      for (let k = 0; k < n; k++) {
        const ra = r * (1 - (0.45 * k) / n),
          rb = r * (1 - (0.45 * (k + 1)) / n);
        B.turned(
          K,
          x,
          z,
          y + (h * k) / n,
          [
            [ra, 0],
            [rb, h / n],
          ],
          10,
          k >= n - 4 ? (k % 2 ? WHITE : RED) : CONC,
          { caps: k === n - 1 ? 'both' : 'none' }
        );
      }
    }
    K.ink(0x1c1d1f, KIND.dark).cyl([x, y + h, z], [x, y + h + 0.05, z], r * 0.4, r * 0.4, 8, true);
    K.smoke(x, y + h, z, 'stack', r * 1.1);
  }
  /* a cooling tower: the waist of a hyperboloid, its rim on a ring of legs */
  function cooling(K, x, z, r, h) {
    const n = 14;
    // (its legs: a ring of struts in pairs under the rim, inside the shell's line — it stands on whatever ground it
    // is set on: its basin is the place's, not the model's)
    K.ink(0x8a8a84);
    for (let i = 0; i < n; i++)
      for (const s of [-1, 1]) {
        const a = ((i + 0.5) / n) * TAU,
          b = ((i + 0.5 + s * 0.42) / n) * TAU;
        K.cyl(
          [x + r * 0.93 * Math.cos(b), 0.3, z + r * 0.93 * Math.sin(b)],
          [x + r * 0.925 * Math.cos(a), 4.6, z + r * 0.925 * Math.sin(a)],
          0.3,
          0.3,
          5,
          false
        );
      }
    B.turned(
      K,
      x,
      z,
      4,
      [
        [r * 0.97, 0],
        [r * 0.78, h * 0.3],
        [r * 0.62, h * 0.62],
        [r * 0.6, h * 0.76],
        [r * 0.66, h * 0.92],
        [r * 0.68, h - 4],
      ],
      n,
      [0xbdb9ad, 6, RIB.y, 0.12],
      { caps: 'none' }
    );
    K.ink(0x55585a, KIND.dark).cyl([x, h - 0.4, z], [x, h - 0.3, z], r * 0.66, r * 0.66, n, true);
    K.smoke(x, h - 2, z, 'steam', r * 1.1);
  }

  works('works-factory', {
    title: 'Factory',
    variants: ['hall', 'plant', 'power', 'mill'],
    budget: 5200,
    len: 90,
    build(K, o) {
      const v = o.variant;
      if (v === 'hall') {
        // an old works: a brick hall under a saw-tooth roof with its lights to the north, an office, the chimney
        const b = [-34, 22, -30, 0];
        walls(K, b, 0, 9.5, BRICK);
        for (let x = b[0]; x < b[1] - 0.1; x += 8) {
          K.ink(0x5a6068).plate(
            [
              [x, 9.5],
              [x + 8, 9.5],
              [x, 13],
            ],
            b[2],
            b[3]
          );
          K.glass(GLASS.room, 9.8).quadO(
            [x - 0.02, 9.8, b[2] + 1],
            [x - 0.02, 9.8, b[3] - 1],
            [x - 0.02, 12.6, b[3] - 1],
            [x - 0.02, 12.6, b[2] + 1],
            [-1, 0, 0]
          );
        }
        face(K, b, 'f', w => {
          row(-w / 2 + 2, w / 2 - 2, 7, x =>
            win(K, x, 2, 3.2, 5.2, { arch: 'segment', frame: 0xc9b790, bars: [3, 4] })
          );
          door(K, w / 2 - 6, 0.3, 4.4, 5.4, { col: 0x3f5a4a, frame: 0xc9b790, fw: 0.25 });
        });
        hall(K, [24, 38, -16, -2], 0, 7, BRICK, { roof: [0x4a4f55, 0.4, RIB.x, 0.5], rh: 2.6 });
        face(K, [24, 38, -16, -2], 'f', w =>
          row(-w / 2 + 1, w / 2 - 1, 4, x => win(K, x, 1.4, 1.6, 2.2, { frame: 0xc9b790 }))
        );
        chimney(K, 30, -24, 0, 38, 2.3);
        return { len: 78 };
      }
      if (v === 'plant') {
        // a modern plant: a hall of sheet steel, tanks, a gallery of pipes between them, a steel stack
        hall(K, [-38, 6, -34, -2], 0, 13, SHEET, { roof: 0x8f9aa0, rh: 1.6, base: 0x8f8d86, bh: 1 });
        face(K, [-38, 6, -34, -2], 'f', w => {
          K.pane(-w / 2 + 2, 7, w / 2 - 2, 10.5, { frame: 0x3a6a9a, fw: 0.2, mode: GLASS.room });
          for (const x of [-12, 4]) K.ink(0x3a6a9a).rect(x, 0.4, x + 6, 6, 0.03);
        });
        K.ink(0xa6a49c).slab(10, 40, 0, 0.12, -33.5, -2, { skip: '-y' });
        tank(K, 18, -10, 0.12, 5.5, 11, 0xd9d6cc, { a0: 0.9 });
        tank(K, 32, -10, 0.12, 5.5, 11, 0xd9d6cc, { a0: 0.9 });
        tank(K, 25, -25, 0.12, 7, 9, 0xc9cdd0, { a0: 1.2 });
        gallery(K, [6, 8, -12], [13, 8, -10], 1.6, 1.4, STEEL, { step: 0 });
        gallery(K, [23.5, 9, -10], [26.5, 9, -10], 1.2, 1, STEEL, { step: 0 });
        K.ink(STEEL, KIND.metal).cyl([-28, 14, -18], [-28, 36, -18], 0.9, 0.8, 8, false);
        K.ink(RED).cyl([-28, 33, -18], [-28, 36, -18], 0.84, 0.8, 8, false);
        K.smoke(-28, 36, -18, 'stack', 1.5);
        return { len: 80 };
      }
      if (v === 'power') {
        // a power station: the boiler house, the turbine hall before it, two tall stacks; its cooling towers are
        // things of their own
        const bh = [-30, 10, -44, -18];
        walls(K, bh, 0, 30, [CONC, 5, RIB.x, 0.2]);
        K.ink(0x8f8d86).slab(bh[0] - 0.3, bh[1] + 0.3, 30, 30.8, bh[2] - 0.3, bh[3] + 0.3);
        face(K, bh, 'f', w =>
          row(-w / 2 + 3, w / 2 - 3, 5, x => K.pane(x - 1.6, 17, x + 1.6, 28, { frame: 0x55585a, mode: GLASS.room }))
        );
        hall(K, [-34, 14, -18, -2], 0, 14, [0xa9a69b, 4, RIB.x, 0.2], { roof: 0x6f7477, rh: 2.2 });
        face(K, [-34, 14, -18, -2], 'f', w =>
          row(-w / 2 + 3, w / 2 - 3, 6, x => K.pane(x - 2, 3, x + 2, 11, { frame: 0x55585a, mode: GLASS.room }))
        );
        chimney(K, 22, -34, 0, 78, 3.6, 'concrete');
        chimney(K, 34, -34, 0, 78, 3.6, 'concrete');
        // the yard of the switchgear: gantries of steel
        K.ink(STEEL, KIND.metal);
        for (const x of [20, 28, 36]) {
          lattice(K, x, -8, 0.3, 9, 1.2, 0.8, 3, 0.05);
          K.ink(0x8a8a84).slab(x - 0.9, x + 0.9, 0, 0.3, -8.9, -7.1, { skip: '-y' });
          K.ink(STEEL, KIND.metal);
        }
        bar(K, [20, 9, -8], [36, 9, -8], 0.3, 0.3);
        return { len: 76 };
      }
      // a mill: a bank of silos, the head house over them, the mill itself beside
      for (let i = 0; i < 6; i++)
        K.ink(0xd4cfc2).cyl(
          [-26 + (i % 3) * 8.2, 0, -8 - Math.floor(i / 3) * 8.2],
          [-26 + (i % 3) * 8.2, 26, -8 - Math.floor(i / 3) * 8.2],
          4,
          4,
          10,
          false
        );
      K.ink(0xbdb8aa).slab(-30.2, -5.4, 26, 26.5, -20.4, -3.8);
      hall(K, [-28, -8, -16, -8], 26.5, 31, 0xa9a69b, { rh: 1.6, roof: 0x6f7477 });
      walls(K, [0, 22, -22, -2], 0, 20, [0xc9c2b0, 4, RIB.y, 0.25]);
      K.ink(0x6a3f2c).slab(-0.3, 22.3, 20, 20.6, -22.3, -1.7);
      face(K, [0, 22, -22, -2], 'f', w => {
        for (const y of [3, 8, 13]) row(-w / 2 + 2, w / 2 - 2, 5, x => win(K, x, y, 1.6, 2.4, { frame: WHITE }));
      });
      gallery(K, [-6, 27, -12], [0, 19, -12], 2, 2, 0xa9a69b, { step: 0 });
      return { len: 56 };
    },
  });

  works('works-warehouse', {
    title: 'Warehouse',
    variants: ['steel', 'brick'],
    budget: 1200,
    len: 64,
    build(K, o) {
      const steel = o.variant === 'steel',
        b = [-30, 30, -24, 0];
      hall(K, b, 0, steel ? 9 : 7.5, steel ? 0xb9c2c6 : BRICK, {
        roof: steel ? 0x7f8a90 : [0x4a4f55, 0.4, RIB.x, 0.5],
        rh: steel ? 2 : 3.4,
        base: 0x8f8d86,
        bh: 1.1,
      });
      face(K, b, 'f', w =>
        row(-w / 2 + 6, w / 2 - 6, 4, x => K.ink(steel ? 0x3a6a9a : 0x3f5a4a).rect(x - 2.4, 1.1, x + 2.4, 5.4, 0.04))
      );
      K.ink(CONC).slab(-30, 30, 0, 1.1, 0, 3.2, { skip: '-y' });
      return { len: 64 };
    },
  });
  works('works-chimney', {
    title: 'Chimney',
    variants: ['brick', 'concrete'],
    budget: 400,
    len: 8,
    build(K, o) {
      chimney(K, 0, -4, 0, o.variant === 'brick' ? 42 : 90, o.variant === 'brick' ? 2.5 : 3.8, o.variant);
      return { len: 8 };
    },
  });
  works('works-cooling', {
    title: 'Cooling tower',
    budget: 500,
    len: 62,
    build(K) {
      cooling(K, 0, -30, 29, 86);
      return { len: 62 };
    },
  });

  /* a wind turbine: its rotor looks toward the line and turns (`st.t`; every one from its own angle: `st.phase`) */
  works('works-turbine', {
    title: 'Wind turbine',
    budget: 420,
    len: 84,
    build(K) {
      const H = 84,
        R = 41;
      K.ink(0x8a8a84).cyl([0, 0, 0], [0, 0.5, 0], 3.2, 3.2, 10, true);
      K.ink(0xe6e6e2).cyl([0, 0.5, 0], [0, H, 0], 2.1, 1.2, 10, false);
      K.ink(0xe6e6e2).slab(-1.5, 1.5, H - 0.4, H + 2.6, -5, 2.6, { t: [0.3, 0.4] });
      const rotor = K.bone('rotor', [0, H + 1.1, 3.2]);
      K.rig(rotor, () => {
        K.ink(0xdcdcd8).cyl([0, H + 1.1, 2.6], [0, H + 1.1, 4.4], 1.3, 0.5, 8, true);
        for (let i = 0; i < 3; i++)
          K.at(K.frame(0, H + 1.1, 3.4, 0, (i / 3) * TAU + Math.PI / 2), () =>
            K.ink(0xeeeeea)
              .slab(0.8, R, -0.9, 0.9, -0.16, 0.16, { t: [0, 0], skip: '' })
              .slab(R, R + 0.02, -0.3, 0.3, -0.1, 0.1)
          );
      });
      return {
        len: 84,
        pose(bones, st) {
          bones[rotor].rz = (st.t || 0) * 0.95 + (st.phase || 0);
        },
      };
    },
  });
  /* a pumpjack: the walking beam nods on its post, the crank and its weights go round */
  works('works-pumpjack', {
    title: 'Pumpjack',
    budget: 420,
    len: 13,
    build(K) {
      K.ink(0x8a8a84).slab(-6, 5.5, 0, 0.3, -1.6, 1.6, { skip: '-y' });
      K.ink(0x2f5a3a);
      for (const s of [-1, 1]) bar(K, [-1.4 * s + 0.2, 0.5, s * 1.1], [0.2, 5.6, s * 0.35], 0.24, 0.24);
      bar(K, [2.4, 0.5, 0], [0.2, 5.6, 0], 0.22, 0.22);
      K.ink(0xd8a82a).slab(-5.2, -3.4, 0.3, 2.2, -0.8, 0.8);
      K.ink(DARK).cyl([4.6, 0.3, 0], [4.6, 1.5, 0], 0.22, 0.22, 6, true);
      const beam = K.bone('beam', [0.2, 5.6, 0]);
      K.rig(beam, () => {
        K.ink(0x2f5a3a).slab(-4.2, 4.2, 5.45, 5.95, -0.2, 0.2);
        K.ink(0xb23b2a).plate(
          [
            [4.2, 3.9],
            [5.3, 4.6],
            [5.3, 6.6],
            [4.2, 6.2],
          ],
          -0.28,
          0.28
        );
      });
      const crank = K.bone('crank', [-3.4, 2.4, 0]);
      K.rig(crank, () => {
        for (const s of [-1, 1]) {
          K.ink(0x3a3c3e).slab(-3.6, -1.2, 2.2, 2.6, s * 1.0 - 0.1, s * 1.0 + 0.1);
          K.ink(0x55585a).slab(-2.0, -1.0, 1.6, 3.2, s * 1.0 - 0.16, s * 1.0 + 0.16);
        }
      });
      // (the rod from the crank to the beam's tail is the beam's own: it swings with it)
      K.rig(beam, () => K.ink(0x55585a).slab(-3.95, -3.75, 2.9, 5.5, -0.06, 0.06));
      return {
        len: 13,
        pose(bones, st) {
          const a = (st.t || 0) * 1.1 + (st.phase || 0);
          bones[beam].rz = Math.sin(a) * 0.22;
          bones[crank].rz = a;
        },
      };
    },
  });
  /* a harbour's crane: a portal that spans a track, the house that slews on it, its jib */
  works('port-crane', {
    title: 'Harbour crane',
    liveries: { green: { crane: 0x3f6e52 }, yellow: { crane: 0xd8a82a }, blue: { crane: 0x2f5a94 } },
    budget: 1800,
    len: 16,
    build(K) {
      K.ink('crane');
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) bar(K, [sx * 5.5, 0.6, -6 + sz * 5.5], [sx * 2.2, 12, -6 + sz * 2.2], 0.6, 0.6);
      for (const sx of [-1, 1])
        K.ink(0x8a8a84).slab(sx * 5.5 - 0.9, sx * 5.5 + 0.9, 0, 0.3, -12.4, 0.4, { skip: '-y' });
      K.ink('crane').slab(-3, 3, 12, 13, -9, -3);
      const slew = K.bone('slew', [0, 13, -6]);
      K.rig(slew, () => {
        K.ink('crane*0.92').slab(-3.2, 3.2, 13, 17.5, -9.4, -2.6);
        K.at([0, 0, -2.58], () => K.pane(-2.4, 14.8, 2.4, 16.8, { frame: DARK, mode: GLASS.room }));
        K.ink('crane');
        bar(K, [0, 17.5, -6], [0, 26, -8.5], 0.5, 0.5);
        // the jib out over the water (toward the line) and its stays
        bar(K, [0, 15.5, -2.6], [0, 33, 21], 0.9, 0.9);
        K.ink(DARK);
        bar(K, [0, 26, -8.5], [0, 33, 21], 0.1, 0.1);
        bar(K, [0, 26, -8.5], [0, 14, -9.4], 0.1, 0.1);
        K.cyl([0, 33, 21], [0, 12, 21], 0.05, 0.05, 4, false);
        K.ink(0xd8a82a).slab(-0.5, 0.5, 11, 12, 20.5, 21.5);
        K.ink(0x55585a).slab(-2.6, 2.6, 13.5, 16, -11.4, -9.4);
      });
      return {
        len: 16,
        pose(bones, st) {
          bones[slew].ry = st.turn ?? 0.5 * Math.sin((st.t || 0) * 0.15 + (st.phase || 0));
        },
      };
    },
  });

  /* ---------- what floats ---------- */
  const water = (name, d) => INFRA.def(name, { group: 'water', place: 'side', z: 30, clean: 1, under: 3.5, ...d });
  /* a hull L long along x, its bow toward +x: half-beam w, draught d under the water, freeboard f; `bow`: how
     much of its length the bow takes, `stern`: how round its stern is */
  function hull(K, L, w, d, f, col, bow = 0.25, stern = 0.08, sheer = 0) {
    const st = [];
    for (let i = 0; i <= 10; i++) {
      const u = i / 10,
        x = -L / 2 + L * u,
        k =
          u > 1 - bow
            ? Math.max(0.06, Math.cos((((u - (1 - bow)) / bow) * Math.PI) / 2))
            : u < stern
              ? 0.75 + (0.25 * u) / stern
              : 1,
        top = f + sheer * Math.pow(Math.abs(u - 0.4) / 0.6, 2);
      st.push({
        x,
        ring: [
          [-d, -w * k * 0.55],
          [top, -w * k],
          [top, w * k],
          [-d, w * k * 0.55],
        ],
      });
    }
    return K.ink(col).loft(st, { caps: 'both', crease: 30 });
  }
  water('boat-barge', {
    title: 'Barge and tug',
    variants: ['coal', 'sand', 'empty', 'tug'],
    budget: 900,
    len: 66,
    build(K, o) {
      const v = o.variant;
      if (v === 'tug') {
        hull(K, 18, 2.8, 1.4, 1.3, 0x2a3a4a, 0.3, 0.15, 0.6);
        K.ink(0x7a2a22).slab(-9, 9, 1.25, 1.4, -2.6, 2.6, { t: [1.2, 0.4] });
        K.ink(WHITE).slab(-3.5, 3, 1.4, 3.8, -1.8, 1.8);
        K.at([0, 0, 0], () => {
          K.ink(WHITE).slab(-1.5, 2.6, 3.8, 6, -1.6, 1.6);
          K.glass(GLASS.room, 4.6).slab(-1.52, 2.62, 4.6, 5.5, -1.62, 1.62, { skip: '-y+y' });
        });
        K.ink(DARK).cyl([-2.6, 3.8, 0], [-2.6, 7, 0], 0.5, 0.45, 8, true);
        K.ink(RED).cyl([-2.6, 6, 0], [-2.6, 6.6, 0], 0.52, 0.5, 8, false);
        K.smoke(-2.6, 7, 0, 'funnel', 0.7);
        return { len: 19 };
      }
      hull(K, 64, 4.8, 1.6, v === 'empty' ? 2.2 : 0.9, 0x3a3f46, 0.08, 0.05);
      const top = v === 'empty' ? 2.2 : 0.9;
      K.ink(0x6f7477).slab(-29, 28, top, top + 0.5, -4.4, 4.4, { t: [0.3, 0.3] });
      if (v !== 'empty')
        for (let i = 0; i < 4; i++)
          K.ink(v === 'coal' ? 0x1e1f21 : 0xc9b27a).slab(
            -27 + i * 13.6,
            -15 + i * 13.6,
            top + 0.5,
            top + 2.4,
            -3.6,
            3.6,
            { t: [4.2, 2.6] }
          );
      return { len: 66 };
    },
  });
  water('boat-small', {
    title: 'Small boat',
    variants: ['row', 'motor', 'sail'],
    liveries: {
      white: { hull: 0xe9e7df },
      blue: { hull: 0x2f5a94 },
      red: { hull: 0xa82a24 },
      green: { hull: 0x3f6e52 },
    },
    budget: 360,
    len: 9,
    build(K, o) {
      const v = o.variant;
      if (v === 'row') {
        hull(K, 4.6, 0.75, 0.25, 0.4, 'hull', 0.35, 0.2);
        K.ink(0x7a5a3a).slab(-0.9, -0.6, 0.3, 0.36, -0.7, 0.7).slab(0.5, 0.8, 0.3, 0.36, -0.6, 0.6);
        for (const s of [-1, 1]) bar(K, [0, 0.45, s * 0.7], [-1.4, 0.1, s * 2.2], 0.07, 0.03);
        return { len: 5 };
      }
      if (v === 'motor') {
        hull(K, 7, 1.2, 0.4, 0.75, 'hull', 0.4, 0.1);
        K.ink(WHITE).slab(-0.8, 1.6, 0.75, 1.5, -0.95, 0.95, { t: [0.3, 0.1] });
        K.glass(GLASS.dark, 1.5).slab(0.2, 1.3, 1.5, 2.0, -0.9, 0.9, { t: [0.2, 0.05], skip: '-y' });
        K.ink(DARK).slab(-3.6, -3.2, 0.2, 1.1, -0.3, 0.3);
        return { len: 7.5 };
      }
      hull(K, 8, 1.3, 0.9, 0.8, 'hull', 0.45, 0.12);
      K.ink(WHITE).slab(-1.6, 1.2, 0.8, 1.35, -0.9, 0.9, { t: [0.3, 0.15] });
      K.ink(0xc9c5ba, KIND.metal).cyl([0.6, 0.8, 0], [0.6, 11, 0], 0.07, 0.05, 5, true);
      bar(K, [0.6, 1.9, 0], [-3.4, 1.7, 0], 0.07, 0.07);
      // the mainsail and the jib: two faces each
      K.ink(0xf2efe4);
      for (const s of [-1, 1]) {
        // (the mainsail's corners go round the one way, the jib's the other)
        const sail = (a, b, c, e) => (e * s > 0 ? K.tri(a, b, c) : K.tri(a, c, b));
        sail([0.55, 2.0, 0.02 * s], [-3.3, 1.9, 0.02 * s], [0.55, 10.6, 0.02 * s], -1);
        sail([0.7, 1.4, 0.02 * s], [3.7, 1.0, 0.02 * s], [0.7, 9.4, 0.02 * s], 1);
      }
      return { len: 8.5 };
    },
  });
  water('boat-fishing', {
    title: 'Fishing boat',
    liveries: {
      blue: { hull: 0x2a4f7a },
      red: { hull: 0x8f2a24 },
      green: { hull: 0x2f6048 },
      white: { hull: 0xdedcd2 },
    },
    budget: 700,
    len: 20,
    build(K) {
      hull(K, 18, 2.9, 1.6, 1.5, 'hull', 0.32, 0.12, 0.8);
      K.ink(0x8a7a5a).slab(-8, 6.5, 1.45, 1.6, -2.5, 2.5, { t: [1, 0.5] });
      K.ink(WHITE).slab(-6.5, -2.5, 1.6, 4, -1.7, 1.7);
      K.glass(GLASS.room, 2.9).slab(-6.52, -2.48, 2.9, 3.7, -1.72, 1.72, { skip: '-y+y' });
      K.ink(0x6f7477).slab(-6.8, -2.2, 4, 4.15, -1.9, 1.9);
      K.ink(0x7a5a3a);
      K.cyl([1.5, 1.6, 0], [1.5, 8.5, 0], 0.12, 0.08, 5, true);
      bar(K, [1.5, 3, 0], [5.6, 6.4, 0], 0.1, 0.1);
      K.cyl([-4.5, 4.15, 0], [-4.5, 6.6, 0], 0.07, 0.05, 4, true);
      K.ink(0xd8a82a).slab(3, 5, 1.6, 2.2, -1.2, 1.2);
      return { len: 19 };
    },
  });
  water('boat-ship', {
    title: 'Coaster',
    liveries: {
      black: { hull: 0x23262b },
      blue: { hull: 0x1f3f66 },
      red: { hull: 0x7f2620 },
      grey: { hull: 0x6a7076 },
    },
    budget: 1400,
    len: 88,
    build(K) {
      hull(K, 84, 6.6, 3.2, 4.4, 'hull', 0.2, 0.08, 1.6);
      K.ink(0x6a3f2c).slab(-41, 34, 4.35, 4.5, -6.2, 6.2, { t: [6, 0.6] });
      // the hatches, the masts and their derricks
      for (const x of [-12, 4, 20]) K.ink(0x55585a).slab(x - 6, x + 6, 4.5, 5.6, -4.4, 4.4, { t: [0.2, 0.2] });
      K.ink(0xc9a82a);
      for (const x of [-4, 12]) {
        K.cyl([x, 4.5, 0], [x, 17, 0], 0.3, 0.2, 6, true);
        bar(K, [x, 6, 0], [x + 6.5, 12, 0], 0.2, 0.2);
        bar(K, [x, 6, 0], [x - 6.5, 12, 0], 0.2, 0.2);
      }
      // the house aft: three decks, the bridge's windows all round, the funnel
      K.ink(WHITE).slab(-38, -24, 4.5, 10, -5.6, 5.6);
      K.ink(WHITE).slab(-36.5, -25.5, 10, 12.6, -4.8, 4.8);
      K.glass(GLASS.room, 11).slab(-36.52, -25.48, 11, 12.1, -4.82, 4.82, { skip: '-y+y' });
      for (const y of [6, 8.2]) {
        K.glass(GLASS.room, y);
        K.at([0, 0, 5.62], () => K.rect(-37, y, -25, y + 0.8, 0));
        K.at(K.frame(0, 0, -5.62, Math.PI), () => K.rect(25, y, 37, y + 0.8, 0));
      }
      K.ink('hull').cyl([-33, 12.6, 0], [-33, 17, 0], 1.5, 1.3, 8, true);
      K.ink(WHITE).cyl([-33, 15.2, 0], [-33, 16, 0], 1.48, 1.44, 8, false);
      K.smoke(-33, 17, 0, 'funnel', 1.6);
      return { len: 86 };
    },
  });
  /* 50 m of a quay: its wall of stone or of sheet piles, the coping, bollards (the water toward +z) */
  water('port-quay', {
    title: 'Quay, 50 m',
    variants: ['stone', 'piles'],
    budget: 400,
    len: 50,
    build(K, o) {
      const stone = o.variant === 'stone';
      B.ink(K, stone ? [0x8a8478, 0.7, RIB.y, 0.4] : [0x6a4a3a, 0.6, RIB.x, 0.8]).slab(-25, 25, -2.5, 1.6, -1.2, 0, {
        skip: '-y-x+x',
      });
      K.ink(0xa6a49c).slab(-25, 25, 1.6, 1.9, -9, 0.15, { skip: '-y-x+x' });
      K.ink(DARK);
      for (let x = -20; x <= 20; x += 10) K.cyl([x, 1.9, -0.8], [x, 2.5, -0.8], 0.2, 0.28, 6, true);
      return { len: 50 };
    },
  });

  return { chimney, cooling, hull };
})();
