'use strict';
/* Where one country's railway meets another's (see js/place.js for what the places share):
   - `border-post`: the line through a border — the customs house, low platforms to inspect a train from, a gantry
     to look down on its roofs, a barrier across both tracks (`st.open`: 1 lifted) with its signal (green by
     `st.go`, or by the barrier), two masts, the boundary's posts, the fence, a watchtower: in the manner of its
     country (seven families, `FAM`), by how strict it is (`KINDS`). What tells which countries they are — the flags,
     the posts' stripes, the names on the board — is not the model's: it returns where they go (`dress`),
     js/border.js paints them.
   - `border-land`: what stands about a post by the land it lies in: on a pass, in a desert, in woods.
   - `border-open`: where nobody stops any more: a sign, two masts, the posts, the old customs hut boarded up.
   - `border-guard`: who looks at the train (`guard`, or with a `dog`), walking by `st.walk`.
   - `gauge-shed`: where the gauge changes. `jacks`: the hall in which a train is lifted off its bogies — cut open
     toward the camera: the far wall and the far half of the roof, the rest of it in frames, so the train in it is
     seen from any height; a row of jacks each side of both tracks, ours on bones (`st.lift` 0–1: their arms come in
     under the cars, then go up), spare bogies on a track of their own. `changer`: the small shed a train with
     variable-gauge axles runs through. Units of the hall join (`ends`: its end walls only where the row ends). */
(() => {
  const { RT, BT, TZ, G, bar, lattice, head, post, CH, COL, DIM } = INFRA,
    B = BUILD,
    { face, walls, roof, P, win, door } = B,
    { ground, mast, hall, fence, FAR, PAVE, CONC, STEEL, DARK, WHITE, YELLOW, GLOW } = PLACE,
    PE = TZ + 1.9,
    L = 50,
    show = (bone, v) => (bone.sx = bone.sy = bone.sz = v ? 1 : 0);

  /* a boundary post's foot and its shield (js/border.js paints the post) → where it stands: [x, z, side, height] */
  const foot = (K, x, z, side) => {
    K.ink(0x8a8a84).slab(x - 0.25, x + 0.25, 0, 0.3, z - 0.25, z + 0.25, { skip: '-y' });
    K.ink(0xd8b23a).slab(x - 0.16, x + 0.16, 1.7, 2.05, z + 0.12, z + 0.15);
    return [x, z, side, 2.28];
  };
  /* a mast for a flag whose top is at y → [x, y, z] */
  const flagpole = (K, x, z, y) => {
    K.ink(0xd9d9d6, KIND.metal).cyl([x, 0, z], [x, y + 0.3, z], 0.09, 0.05, 6, false);
    K.ink(0xd8b23a).cyl([x, y + 0.3, z], [x, y + 0.5, z], 0.1, 0.02, 6, true);
    return [x, y, z];
  };

  INFRA.def('border-open', {
    group: 'border',
    title: 'Open border',
    place: 'line',
    len: 60,
    budget: 1500,
    clean: 0.5,
    build(K) {
      const flags = [-3.4, 3.4].map(x => flagpole(K, x, -9.4, 10.6)),
        posts = [];
      for (const i of [0, 1]) posts.push(foot(K, i ? 0.6 : -0.6, -5.5, i), foot(K, i ? 0.6 : -0.6, 5.7, i));
      // the sign of the country ahead
      K.ink(0x8f9396, KIND.metal);
      for (const x of [10.2, 13.8]) K.slab(x - 0.09, x + 0.09, 0, 7.1, -9.16, -8.98, { skip: '-y' });
      K.ink(0x17458f).slab(9.3, 14.7, 4.4, 7.1, -8.98, -8.9);
      // what is left of the customs: a hut with its windows boarded up, a platform the grass has nearly taken
      const cu = [-24, -13, -15.5, -10.4];
      K.ink(0x8f8d80).slab(-27, -9.5, 0, 0.32, -9.9, -7.4, { skip: '-y' });
      hall(K, cu, 0.1, 3.3, 0xc4bca6, { rh: 1.5, roof: 0x7a5a4a, ov: 0.6 });
      face(K, cu, 'f', w => {
        B.row(-w / 2 + 0.6, w / 2 - 0.6, 5, (x, i) => {
          if (i === 2) door(K, x, 0.14, 1.1, 2.2, { col: 0x5a5348, frame: 0xa8a294, leaves: 1 });
          else {
            K.ink(0x8a7a60).rect(x - 0.6, 1.1, x + 0.6, 2.3, 0.03);
            for (const y of [1.3, 1.7, 2.1]) K.ink(0x6f6250).rect(x - 0.7, y - 0.07, x + 0.7, y + 0.07, 0.05);
          }
        });
      });
      return {
        len: 60,
        dress: { flags, fw: 3.6, posts, board: { x: 12, y: 5.75, z: -8.88, w: 5.2, h: 2.6, one: true } },
      };
    },
  });

  INFRA.def('border-guard', {
    group: 'border',
    title: 'Border guard',
    place: 'side',
    z: 8,
    variants: ['guard', 'dog'],
    liveries: Object.fromEntries(
      Object.entries({ green: 0x2f4438, navy: 0x26344e, khaki: 0x8a7a54, grey: 0x4e565c, black: 0x24272b }).map(
        ([k, coat]) => [k, { coat }]
      )
    ),
    len: 2,
    budget: 420,
    clean: 1,
    build(K, o) {
      const COAT = 'coat',
        LEG = 0x23292c,
        SKIN = 0xc99a78,
        bones = {};
      for (const [n, s] of [
        ['legL', -1],
        ['legR', 1],
      ]) {
        bones[n] = K.bone(n, [s * 0.1, 0.9, 0]);
        K.rig(bones[n], () => {
          K.ink(LEG).slab(s * 0.1 - 0.08, s * 0.1 + 0.08, 0.08, 0.92, -0.09, 0.09, { skip: '+y' });
          K.ink(0x15171a).slab(s * 0.1 - 0.085, s * 0.1 + 0.085, 0, 0.12, -0.1, 0.17);
        });
      }
      K.ink(COAT).slab(-0.22, 0.22, 0.8, 1.48, -0.13, 0.13, { t: [0.03, 0.015] });
      // (a bright vest over it)
      K.ink(0xd8e03a).slab(-0.235, 0.235, 0.98, 1.4, -0.145, 0.145, { t: [0.03, 0.01], skip: '-y' });
      K.ink(0xe8e8e0).slab(-0.24, 0.24, 1.12, 1.18, -0.15, 0.15, { skip: '-y+y' });
      for (const [n, s] of [
        ['armL', -1],
        ['armR', 1],
      ]) {
        bones[n] = K.bone(n, [s * 0.27, 1.42, 0]);
        K.rig(bones[n], () => {
          K.ink(COAT).slab(s * 0.27 - 0.05, s * 0.27 + 0.05, 0.84, 1.46, -0.07, 0.07);
          if (s > 0) {
            // a torch in the right hand, lit by night
            K.ink(0x15171a).slab(0.23, 0.31, 0.72, 0.86, -0.04, 0.16);
            K.lampInk(GLOW, LAMP.night, 3).slab(0.235, 0.305, 0.73, 0.85, 0.16, 0.2);
          }
        });
      }
      K.ink(SKIN).slab(-0.1, 0.1, 1.49, 1.72, -0.105, 0.105, { t: [0.015, 0.015], skip: '-y' });
      K.ink(COAT).slab(-0.14, 0.14, 1.7, 1.8, -0.15, 0.15, { t: [-0.02, -0.02] });
      K.ink(0x15171a).slab(-0.1, 0.1, 1.685, 1.71, 0.1, 0.22);
      if (o.variant === 'dog') {
        // at its left: a shepherd dog on a lead
        const X = -0.62,
          fur = 0x4a3a2a;
        K.ink(0x8a6a42).slab(X - 0.12, X + 0.12, 0.36, 0.64, -0.42, 0.4, { t: [0.02, 0.03] });
        K.ink(fur).slab(X - 0.125, X + 0.125, 0.52, 0.66, -0.44, 0.36, { t: [0.02, 0.03] });
        for (const [n, z] of [
          ['dogF', 0.3],
          ['dogH', -0.32],
        ]) {
          bones[n] = K.bone(n, [X, 0.4, z]);
          K.rig(bones[n], () => {
            for (const s of [-1, 1])
              K.ink(0x8a6a42).slab(X + s * 0.08 - 0.03, X + s * 0.08 + 0.03, 0, 0.42, z - 0.04, z + 0.04, {
                skip: '+y',
              });
          });
        }
        K.ink(0x8a6a42).slab(X - 0.07, X + 0.07, 0.6, 0.84, 0.32, 0.5);
        K.ink(fur).slab(X - 0.08, X + 0.08, 0.76, 0.94, 0.4, 0.62, { t: [0.01, 0.01] });
        K.ink(0x1b1a19).slab(X - 0.045, X + 0.045, 0.76, 0.86, 0.62, 0.78);
        for (const s of [-1, 1]) K.ink(fur).slab(X + s * 0.055 - 0.02, X + s * 0.055 + 0.02, 0.93, 1.04, 0.42, 0.46);
        bar(K, [X, 0.58, -0.42], [X, 0.3, -0.62], 0.07, 0.07);
        K.ink(0x15171a).cyl([X, 0.72, 0.42], [-0.27, 0.86, 0.02], 0.012, 0.012, 3, false);
      }
      return {
        pose(b, st) {
          const w = st.walk ?? 0,
            // (its legs go by the ground it has covered, `gone` m: a turn of them is two steps, each as long as the
            // swing of a leg 0.9 m long — the dog's 0.4 m; without it, in the showroom, at its own pace)
            m = st.gone ?? (st.t || 0) * 1.25,
            turn = (leg, swing) => Math.sin((m * Math.PI) / (2 * leg * Math.sin(swing))) * swing * w,
            a = turn(0.9, 0.36),
            d = turn(0.4, 0.42);
          b[bones.legL].rx = a;
          b[bones.legR].rx = -a;
          b[bones.armL].rx = o.variant === 'dog' ? -0.25 : -a * 0.8;
          // (standing before a wagon: the torch held up to it)
          b[bones.armR].rx = -1.15 * (1 - w) + a * 0.6;
          if (bones.dogF !== undefined) {
            b[bones.dogF].rx = d;
            b[bones.dogH].rx = -d;
          }
        },
      };
    },
  });

  /* ---------- in whose manner ---------- */
  /* The customs of a country are built in its own manner (js/border.js `MANNER`: which town style builds in which):
     seven **families**, each a `rule` for `BUILD.block` in the livery's four colours — `wall`, `trim`, `roof`,
     `accent` —, a lid for whatever is small (a booth, a tower's cabin, a canopy), and what marks it:
       slab      concrete under flat roofs, panels of colour between the storeys;
       gable     brick or plaster under steep tiles: a cross gable, dormers, chimneys;
       south     plaster, a loggia, shutters, a low hip of round tiles, a bell tower;
       east      roofs that sweep out to upturned eaves, one over the other, on red posts;
       desert    white walls with merlons, pointed arches, round corner towers, a dome;
       american  one storey of glass and stone under a deep flat canopy, a pylon;
       indian    sandstone, pointed arches, small domes on pillars.
     Low things hide behind the train: what tells them apart is what stands over 5 m. */
  const TILE = ['roof', 0.34, RIB.y, 0.5],
    PAN = ['roof', 0.34, RIB.x, 0.75],
    IRON = 0x55595c,
    GOLD = 0xd8b23a,
    small = b => Math.min(b[1] - b[0], b[3] - b[2]),
    grow = (b, g) => [b[0] - g, b[1] + g, b[2] - g, b[3] + g],
    plate = (K, b, y0, y1, g = 0, o) => K.slab(b[0] - g, b[1] + g, y0, y1, b[2] - g, b[3] + g, o),
    glazed = (K, b, y0, y1, faces = 'flrb', m = 0.15) => {
      for (const f of faces)
        face(K, b, f, w => K.pane(-w / 2 + m, y0, w / 2 - m, y1, { frame: DARK, fw: 0.08, mode: GLASS.room }));
    };
  /* merlons along the front of a wall and its two ends */
  function crown(K, b, y, w = 0.7, h = 0.7, col = 'wall') {
    K.ink(col);
    const run = (n, fn) => {
      for (let i = 0; i < n; i++) fn(i / Math.max(1, n - 1));
    };
    run(Math.max(2, Math.round((b[1] - b[0]) / (2 * w))), t => {
      const x = b[0] + (b[1] - b[0] - w) * t;
      K.slab(x, x + w, y, y + h, b[3] - 0.3, b[3], { t: [w * 0.18, 0], skip: '-y' });
    });
    run(Math.max(2, Math.round((b[3] - b[2]) / (2 * w))), t => {
      const z = b[2] + (b[3] - b[2] - w) * t;
      if (z + w > b[3] - 0.35) return;
      for (const x of [b[0], b[1] - 0.3]) K.slab(x, x + 0.3, y, y + h, z, z + w, { t: [0, w * 0.18], skip: '-y' });
    });
  }
  /* a roof that sweeps out to its eaves, its four corners drawn up, a ridge with turned-up ends */
  function sweeping(K, b, y, h, ov) {
    const e = grow(b, ov),
      along = b[1] - b[0] >= b[3] - b[2],
      top = roof(K, b, y, P.sweep(h, 0.12), PAN, { ov, crease: 30 }),
      r = 0.05 + Math.min(0.11, small(b) * 0.011);
    K.ink('trim');
    for (const sx of [0, 1])
      for (const sz of [0, 1]) {
        const x = e[sx],
          z = e[2 + sz],
          dx = sx ? 1 : -1,
          dz = sz ? 1 : -1,
          l = 0.1 + ov * 0.5;
        bar(K, [x - dx * l * 1.6, y + 0.24, z - dz * l * 1.6], [x, y + 0.2, z], r * 1.6, r * 1.6);
        bar(K, [x, y + 0.2, z], [x + dx * l * 0.5, y + 0.2 + l * 0.75, z + dz * l * 0.5], r * 1.3, r * 1.3);
      }
    // (the ridge: as long as the roof is longer than wide)
    const half = Math.max(0.25, (Math.max(e[1] - e[0], e[3] - e[2]) - small(e)) / 2),
      cx = (b[0] + b[1]) / 2,
      cz = (b[2] + b[3]) / 2,
      at = u => (along ? [cx + u, cz] : [cx, cz + u]);
    for (const s of [-1, 1]) {
      const [xa, za] = at(0),
        [xb, zb] = at(s * half),
        [xc, zc] = at(s * (half + r * 3));
      bar(K, [xa, top + 0.1, za], [xb, top + 0.1, zb], r * 2, r * 3);
      bar(K, [xb, top + 0.1, zb], [xc, top + 0.1 + r * 3.4, zc], r * 1.8, r * 2);
    }
    return top + 0.5;
  }
  const dome = (K, x, z, y, r, h, col = 'roof', n = 12) => {
    B.turned(K, x, z, y, P.dome(r, h), n, col);
    K.ink(GOLD, KIND.metal).cyl([x, y + h - 0.05, z], [x, y + h + 0.35 + r * 0.25, z], 0.05, 0.015, 4, false);
    return y + h + 0.35 + r * 0.25;
  };
  /* the roof of something small — box b, from y — in a family's manner; → its top */
  const LID = {
    slab(K, b, y) {
      plate(K.ink('roof'), b, y, y + 0.22, 0.45);
      return y + 0.22;
    },
    gable: (K, b, y) =>
      roof(K, b, y, P.gable(Math.min(3, small(b) * 0.75)), TILE, { gable: true, wall: 'wall', ov: 0.4, ovg: 0.3 }),
    south: (K, b, y) => roof(K, b, y, P.gable(small(b) * 0.27), PAN, { ov: 0.6 }),
    east: (K, b, y) => sweeping(K, b, y, small(b) * 0.42, 0.5 + small(b) * 0.09),
    desert(K, b, y) {
      plate(K.ink('trim'), b, y, y + 0.16, 0.14);
      plate(K.ink('wall'), b, y + 0.16, y + 0.5);
      crown(K, b, y + 0.5, 0.42, 0.42);
      if (small(b) > 6) return y + 1;
      return dome(K, (b[0] + b[1]) / 2, (b[2] + b[3]) / 2, y + 0.5, small(b) * 0.33, small(b) * 0.34);
    },
    american(K, b, y) {
      plate(K.ink('trim'), b, y, y + 0.34, 0.9);
      plate(K.ink('accent'), b, y + 0.09, y + 0.25, 0.92, { skip: '-y+y' });
      return y + 0.34;
    },
    indian(K, b, y) {
      const s = small(b);
      plate(K.ink('trim'), b, y, y + 0.14, 0.42 + s * 0.05);
      plate(K.ink('wall'), b, y + 0.14, y + 0.5);
      if (s <= 6) return dome(K, (b[0] + b[1]) / 2, (b[2] + b[3]) / 2, y + 0.5, s * 0.38, s * 0.4);
      for (const t of [0.12, 0.5, 0.88])
        B.kiosk(K, b[0] + (b[1] - b[0]) * t, (b[2] + b[3]) / 2, y + 0.5, t === 0.5 ? 1.5 : 1.1, 'wall', 'roof', 4);
      return y + 4;
    },
  };
  const FRAMED = { frame: 'trim', fw: 0.1, bars: [2, 2], barCol: WHITE },
    LEAF = { col: 0x3a3c3e, fw: 0.1 };
  const FAM = {
    slab: {
      rule: {
        storey: 3.7,
        ground: 4.2,
        bay: 3.4,
        wall: 'wall',
        trim: 'trim',
        plinthCol: 0x6f7477,
        course: false,
        cornice: 0.03,
        win: { w: 1.8, h: 1.8, y: 1.1, o: FRAMED },
        door: { w: 1.8, h: 2.6, o: LEAF },
      },
      cap: [0.6, 0.3],
      pier: 0xb9b7ae,
      main(K, b, y) {
        face(K, b, 'f', w => {
          // (panels of colour between the storeys; the board and the arms over the door)
          K.ink('accent');
          B.row(-w / 2 + 0.5, w / 2 - 0.5, 8, x => K.rect(x - 1.2, 4.05, x + 1.2, 5.05, 0.02));
          K.ink(GOLD).circ(0, 7.6, 0.42, 0.05, 12);
        });
        // (a stair of glass that stands out of the wall and over the roof)
        const s = [b[0] + 4.6, b[0] + 8.4, b[3] - 4, b[3] + 0.9];
        walls(K, s, 0.1, y + 2.2, 'wall');
        face(K, s, 'f', w => K.pane(-w / 2 + 0.5, 1, w / 2 - 0.5, y + 1.4, { frame: DARK, mode: GLASS.room }));
        plate(K.ink('roof'), s, y + 2.2, y + 2.45, 0.35);
        K.ink('accent').slab(b[0] + 9.4, b[1] - 2, 3.6, 3.8, b[3], b[3] + 2.6);
        K.ink(STEEL, KIND.metal);
        for (let x = b[0] + 9.7; x < b[1] - 2; x += 4.05)
          K.slab(x - 0.06, x + 0.06, 0.1, 3.6, b[3] + 2.4, b[3] + 2.52, { skip: '-y+y' });
        K.cyl([b[1] - 4, y, b[2] + 4], [b[1] - 4, y + 5, b[2] + 4], 0.05, 0.02, 4, false);
      },
      arch(K, a) {
        plate(K.ink('accent'), a, 11.2, 11.7, 0.25);
      },
    },
    gable: {
      rule: {
        storey: 3.4,
        ground: 3.9,
        bay: 2.9,
        wall: ['wall', 0.3, RIB.y, 0.3],
        trim: 'trim',
        quoin: 0.4,
        win: { w: 1.1, h: 1.8, y: 0.9, o: { ...FRAMED, arch: 'segment', sill: 'trim' } },
        door: { w: 1.6, h: 2.8, o: { fw: 0.1, col: 'accent', arch: 'round', fan: 0.7, leaves: 1 } },
        roof: { prof: P.gable(5), ink: TILE, gable: true, ov: 0.5 },
      },
      small: { prof: P.gable(3.6), ink: TILE, gable: true, ov: 0.5 },
      pier: ['wall', 0.3, RIB.y, 0.3],
      main(K, b, y) {
        const mx = (b[0] + b[1]) / 2,
          zr = (b[2] + b[3]) / 2,
          slope = 5 / ((b[3] - b[2]) / 2 + 0.5),
          on = z => y + (b[3] + 0.5 - z) * slope; // the roof's height at z
        // the cross gable with its clock, stepped out of the front
        const g = [mx - 3.7, mx + 3.7, b[3] - 4, b[3] + 0.5];
        walls(K, g, 0.1, y, this.rule.wall);
        B.corners(K, g, 0.7, y, 'trim', 0.4, 0.05);
        roof(K, [g[0], g[1], zr, g[3]], y, P.gable(4.4), TILE, {
          gable: true,
          ridge: 'z',
          wall: 'wall',
          ov: 0.35,
          ovg: 0.25,
        });
        face(K, g, 'f', () => {
          door(K, 0, 0.14, 1.8, 3, { col: 'accent', frame: 'trim', arch: 'round', fan: 0.8 });
          for (const x of [-2.2, 0, 2.2]) win(K, x, 4.7, 1.1, 1.8, { ...FRAMED, sill: 'trim' });
          B.clock(K, 0, y + 1.7, 0.75, 0.04);
        });
        for (const x of [b[0] + 3.4, b[0] + 7.4, b[1] - 7.4, b[1] - 3.4]) {
          const z = b[3] - 1.4,
            d = [x - 0.85, x + 0.85, z - 2.4, z];
          walls(K, d, on(z) - 0.2, on(z) + 1.5, 'wall');
          face(K, d, 'f', () => win(K, 0, on(z) + 0.3, 1, 1.05, FRAMED));
          roof(K, d, on(z) + 1.5, P.gable(0.95), TILE, { gable: true, ridge: 'z', wall: 'wall', ov: 0.2, ovg: 0.15 });
        }
        for (const x of [b[0] + 1.6, b[1] - 5.4])
          B.chimney(K, x, zr - 0.8, y + 3, y + 6.6, 0.95, ['wall', 0.3, RIB.y, 0.3]);
        for (const [x0, x1] of [
          [b[0] + 0.6, g[0] - 0.6],
          [g[1] + 0.6, b[1] - 0.6],
        ])
          B.canopy(K, [x0, x1, b[3], b[3] + 2.4], 0.1, 3.5, { col: 'accent', post: 'accent', n: 3, brackets: true });
      },
      arch(K, a) {
        for (const y of [3, 6])
          for (const s of [-1, 1])
            K.ink('trim').slab(a[0] - 0.1, a[1] + 0.1, y, y + 0.35, s * 6.6 - 1.1, s * 6.6 + 1.1);
        roof(K, a, 11.2, P.gable(2.6), TILE, { gable: true, ridge: 'z', wall: 'wall', ov: 0.5, ovg: 0.5 });
      },
    },
    south: {
      rule: {
        storey: 3.6,
        ground: 4.4,
        bay: 3.1,
        wall: 'wall',
        trim: 'trim',
        win: { w: 1.05, h: 1.9, y: 0.9, o: { frame: 'trim', fw: 0.1, shutters: 'accent', sill: 'trim' } },
        door: { w: 1.6, h: 2.9, o: { fw: 0.1, arch: 'round', col: 0x5a4634, fan: 0.8 } },
        roof: { prof: P.gable(2.2), ink: PAN, ov: 0.9 },
      },
      pier: 'wall',
      main(K, b, y) {
        // the loggia before it, a slope of tiles over it
        const z = b[3] + 2.5;
        B.arcade(K, b[0] + 1, b[1] - 1, z, 0.1, 4, 7, 'trim', { pw: 0.55, ya: 3.5, th: 0.35 });
        K.ribs(...PAN).prism(
          [
            [3.9, z + 0.5],
            [4.05, z + 0.5],
            [5.1, b[3]],
            [4.95, b[3]],
          ],
          b[0] + 0.5,
          b[1] - 0.5
        );
        // the bell tower
        const t = [b[1] - 6.4, b[1] - 2.2, b[2] + 1.5, b[2] + 5.7];
        B.tower(K, this, t, 0.1, 15.8, { belfry: 2.3, clock: 12, head: { kind: 'none' } });
        roof(K, t, 15.86, P.gable(1.7), PAN, { ov: 0.5 });
        K.ink(GOLD, KIND.metal).cyl(
          [(t[0] + t[1]) / 2, 17.5, (t[2] + t[3]) / 2],
          [(t[0] + t[1]) / 2, 18.7, (t[2] + t[3]) / 2],
          0.05,
          0.02,
          4,
          false
        );
      },
      arch(K, a) {
        // (a gable of a bell over the middle, tiles over the rest)
        roof(K, a, 11.2, P.gable(0.9), PAN, { ridge: 'z', ov: 0.55 });
        for (const s of [-1, 1]) {
          const c = [a[0] - 0.3, a[1] + 0.3, s * 6.6 - 1.2, s * 6.6 + 1.2];
          walls(K, c, 11.2, 13, 'wall');
          B.band(K, c, 12.7, 0.3, 'trim', 0.12);
          face(K, c, 'f', () => K.ink(0x2a2622, KIND.dark).poly(B.outline(0, 11.6, 1, 1, 'round'), 0.02));
          roof(K, c, 13, P.gable(0.9), PAN, { ov: 0.35 });
        }
      },
    },
    east: {
      rule: {
        storey: 3.4,
        ground: 4.1,
        bay: 3.2,
        wall: 'wall',
        trim: 'trim',
        course: false,
        win: { w: 1.9, h: 1.5, y: 1.1, o: { frame: 'accent', fw: 0.09, bars: [4, 2], barCol: 'accent' } },
        door: { w: 2, h: 2.8, o: { fw: 0.1, col: 'accent', frame: 'trim' } },
        roof: false,
      },
      top: (K, b, y) => sweeping(K, b, y, small(b) * 0.4, 1.4),
      pier: 'accent',
      storeys: 1,
      main(K, b, y) {
        // a skirt of tiles over the ground floor, the smaller storey out of it, the great roof
        const u = [b[0] + 5, b[1] - 5, b[2] + 2.6, b[3] - 2.6];
        roof(K, b, y, P.sweep(3.4, 0.12), PAN, { ov: 1.9, crease: 30 });
        walls(K, u, y + 0.8, y + 5.1, 'wall');
        face(K, u, 'f', w => B.row(-w / 2 + 0.6, w / 2 - 0.6, 5, x => win(K, x, y + 2.5, 2.2, 1.6, this.rule.win.o)));
        B.band(K, u, y + 4.7, 0.4, 'accent', 0.1);
        sweeping(K, u, y + 5.1, 3.1, 1.9);
        B.columns(
          K,
          Array.from({ length: 7 }, (_, i) => b[0] + 1 + (i * (b[1] - b[0] - 2)) / 6),
          b[3] + 1.35,
          0.1,
          y + 0.15,
          0.2,
          'accent',
          { cap: 0x8f8d86 }
        );
        // (its corners drawn up)
        K.ink('trim');
        for (const sx of [-1, 1])
          for (const sz of [-1, 1]) {
            const x = sx < 0 ? b[0] - 1.9 : b[1] + 1.9,
              z = sz < 0 ? b[2] - 1.9 : b[3] + 1.9;
            bar(K, [x - sx * 1.6, y + 0.26, z - sz * 1.6], [x, y + 0.22, z], 0.26, 0.26);
            bar(K, [x, y + 0.22, z], [x + sx * 0.55, y + 1, z + sz * 0.55], 0.2, 0.2);
          }
      },
      arch(K, a) {
        sweeping(K, [a[0] + 0.3, a[1] - 0.3, -4.6, 4.6], 12.3, 1.5, 1.3);
        walls(K, [a[0] + 0.3, a[1] - 0.3, -4.6, 4.6], 11.2, 12.3, 'accent');
        for (const s of [-1, 1])
          roof(K, [a[0], a[1], s * 6.6 - 1, s * 6.6 + 1], 11.2, P.sweep(1.2, 0.12), PAN, { ov: 1.1, ridge: 'z' });
      },
    },
    desert: {
      rule: {
        storey: 3.7,
        ground: 4.2,
        bay: 3.3,
        wall: 'wall',
        trim: 'trim',
        plinthCol: 'trim',
        course: false,
        cornice: 0.05,
        win: {
          w: 0.9,
          h: 2.1,
          y: 0.9,
          o: { arch: 'pointed', frame: 'trim', fw: 0.12, bars: [2, 3], barCol: 'accent' },
        },
        door: { w: 1.6, h: 3, o: { fw: 0.1, arch: 'pointed', col: 'accent' } },
        roof: { flat: true, h: 0.5 },
      },
      top: (K, b, y) => crown(K, b, y + 0.6),
      pier: 'wall',
      main(K, b, y) {
        const mx = (b[0] + b[1]) / 2;
        // round towers at the front's corners
        for (const x of [b[0] + 0.4, b[1] - 0.4]) {
          K.ink('wall').cyl([x, 0.1, b[3] - 0.6], [x, y + 2, b[3] - 0.6], 2.1, 1.75, 14, false);
          B.turned(
            K,
            x,
            b[3] - 0.6,
            y + 1.7,
            [
              [1.76, 0],
              [2, 0.15],
              [2, 0.45],
              [1.7, 0.46],
            ],
            14,
            'trim'
          );
          dome(K, x, b[3] - 0.6, y + 2.1, 1.6, 1.9);
        }
        // the portal: a tall frame round a pointed niche, tiles in it
        const g = [mx - 3.4, mx + 3.4, b[3] - 2, b[3] + 0.9];
        walls(K, g, 0.1, y + 2.3, 'wall');
        crown(K, g, y + 2.3);
        face(K, g, 'f', () => {
          K.ink('accent').rect(-2.75, 0.2, 2.75, y + 1.8, 0.02);
          K.ink('trim').poly(B.outline(0, 0.45, 4, y + 0.25, 'pointed', 0.35), 0.035);
          K.ink(0x4a4034, KIND.dark).poly(B.outline(0, 0.1, 4, y + 0.6, 'pointed'), 0.05);
          door(K, 0, 0.14, 1.8, 3, { col: 'accent', arch: 'pointed', off: 0.07 });
        });
        // the dome on its drum
        B.turned(
          K,
          mx,
          b[2] + 4.6,
          y,
          [
            [3.1, 0],
            [3.1, 1.9],
            [3.3, 1.95],
            [3.3, 2.2],
          ],
          16,
          'wall'
        );
        dome(K, mx, b[2] + 4.6, y + 2.2, 3.2, 3.3, 'roof', 16);
      },
      arch(K, a) {
        plate(K.ink('accent'), a, 9.3, 10.4, 0.03, { skip: '-y+y' });
        crown(K, grow(a, 0.1), 11.2, 0.6, 0.6);
        for (const s of [-1, 1]) {
          const c = [a[0] - 0.4, a[1] + 0.4, s * 6.6 - 1, s * 6.6 + 1];
          walls(K, c, 0.1, 12.8, 'wall');
          face(K, c, 'f', () => {
            K.ink('trim').poly(B.outline(0, 4.4, 1.5, 4.2, 'pointed', 0.18), 0.02);
            K.ink('accent').poly(B.outline(0, 4.4, 1.5, 4.2, 'pointed'), 0.035);
          });
          B.band(K, c, 12.5, 0.3, 'trim', 0.12);
          crown(K, c, 12.8, 0.5, 0.6);
        }
      },
    },
    american: {
      rule: {
        storey: 3.6,
        ground: 4.6,
        bay: 3.3,
        wall: ['wall', 0.55, RIB.y, 0.45],
        trim: 'trim',
        plinth: 0.8,
        cornice: 0.05,
        win: { w: 2.5, h: 2.6, y: 1, o: { frame: DARK, fw: 0.08, bars: [2, 1], barCol: DARK } },
        door: { w: 2.2, h: 2.9, o: { fw: 0.1, col: DARK, fan: 0.7 } },
      },
      cap: [1.2, 0.4],
      storeys: 1,
      pier: ['wall', 0.55, RIB.y, 0.45],
      main(K, b, y) {
        // the deep canopy before it, lit from under
        const c = [b[0] - 1, b[1] + 1, b[3] + 1.2, b[3] + 3.6];
        plate(K.ink('trim'), c, y, y + 0.42);
        K.ink('accent').slab(c[0], c[1], y + 0.1, y + 0.32, c[3], c[3] + 0.03);
        K.ink(DARK);
        for (let k = 0; k < 6; k++) {
          const x = c[0] + 1 + (k * (c[1] - c[0] - 2)) / 5;
          K.slab(x - 0.14, x + 0.14, 0.1, y, c[3] - 0.9, c[3] - 0.62, { skip: '-y+y' });
        }
        K.lampInk(GLOW, LAMP.night, 1.6);
        for (let k = 0; k < 4; k++)
          K.slab(b[0] + 3 + k * 7.2, b[0] + 4.2 + k * 7.2, y - 0.05, y - 0.01, b[3] + 1.4, b[3] + 1.8);
        // the hall's upper lights, a pylon of stone with its sign
        const u = [b[0] + 4, b[1] - 9, b[2] + 1.5, b[3] - 2.5];
        walls(K, u, y + 0.4, y + 1.2, 'wall');
        walls(K, u, y + 1.2, y + 3.6, DARK, '-y+y');
        face(K, u, 'f', w =>
          B.row(-w / 2 + 0.2, w / 2 - 0.2, 5, x => K.pane(x - 1.3, y + 1.3, x + 1.3, y + 3.5, { mode: GLASS.room }))
        );
        for (const f of 'lr')
          face(K, u, f, w => K.pane(-w / 2 + 0.3, y + 1.3, w / 2 - 0.3, y + 3.5, { mode: GLASS.room }));
        LID.american(K, u, y + 3.6);
        const p = [b[1] - 6.6, b[1] - 3, b[3] - 3.4, b[3] - 2.3];
        walls(K, p, 0.1, 12.2, this.rule.wall);
        face(K, p, 'f', () => {
          K.ink('accent').rect(-1.3, 9.2, 1.3, 11.6, 0.03);
          K.ink(WHITE).circ(0, 10.4, 0.8, 0.045, 14);
        });
      },
      arch(K, a) {
        // (a gantry of steel boxes with green signs for either way)
        plate(K.ink('trim'), a, 11.2, 11.5, 0.4);
        for (const [x, ry] of [
          [a[0] - 0.05, -Math.PI / 2],
          [a[1] + 0.05, Math.PI / 2],
        ])
          K.at(K.frame(x, 0, 0, ry), () => {
            for (const s of [-1, 1]) B.board(K, s * 3.4, 9.8, 4.6, 1.9, 0x1f6a44, WHITE, 0.03);
          });
      },
    },
    indian: {
      rule: {
        storey: 3.8,
        ground: 4.3,
        bay: 3.1,
        wall: 'wall',
        trim: 'trim',
        plinth: 0.9,
        win: {
          w: 1.2,
          h: 2.2,
          y: 0.9,
          o: { arch: 'pointed', frame: 'trim', fw: 0.13, bars: [2, 3], barCol: 'accent' },
        },
        door: { w: 1.7, h: 3, o: { fw: 0.1, arch: 'pointed', col: 'accent' } },
        roof: { flat: true, h: 0.7 },
      },
      pier: 'wall',
      top(K, b, y) {
        // (the eave of stone that keeps the sun off the wall)
        K.ink('trim');
        for (const s of [1, -1]) {
          const z = s > 0 ? b[3] : b[2];
          K.prism(
            [
              [y - 0.05, z],
              [y + 0.1, z],
              [y - 0.3, z + s * 1.1],
              [y - 0.42, z + s * 1.1],
            ],
            b[0] - 0.6,
            b[1] + 0.6
          );
        }
      },
      main(K, b, y) {
        const mx = (b[0] + b[1]) / 2,
          R = y + 0.8;
        for (const x of [b[0] + 1.6, b[1] - 1.6])
          for (const z of [b[2] + 1.6, b[3] - 1.5]) B.kiosk(K, x, z, R, 1.45, 'wall', 'roof', 8);
        // the middle of the front, higher, a pair of little domes on it; the great dome behind
        const g = [mx - 4, mx + 4, b[3] - 3, b[3] + 0.7];
        walls(K, g, 0.1, y + 1.9, 'wall');
        B.band(K, g, y + 1.6, 0.4, 'trim', 0.16);
        face(K, g, 'f', () => {
          K.ink('trim').poly(B.outline(0, 0.5, 3.4, y - 1, 'pointed', 0.4), 0.02);
          K.ink(0x4a3a30, KIND.dark).poly(B.outline(0, 0.1, 3.4, y - 0.6, 'pointed'), 0.035);
          door(K, 0, 0.14, 1.8, 3, { col: 'accent', arch: 'pointed', off: 0.05 });
          for (const s of [-1, 1]) win(K, s * 2.95, 5.2, 0.9, 2, this.rule.win.o);
        });
        for (const s of [-1, 1]) B.kiosk(K, mx + s * 2.9, b[3] - 1, y + 2, 1.05, 'wall', 'roof', 4);
        B.turned(
          K,
          mx,
          b[2] + 4.4,
          y,
          [
            [2.9, 0],
            [2.9, 2.6],
            [3.2, 2.65],
            [3.2, 2.9],
          ],
          12,
          'wall'
        );
        dome(K, mx, b[2] + 4.4, y + 2.9, 2.9, 2.9, 'roof', 14);
        // (a window that stands out of the wall under its own small dome, each side)
        for (const s of [-1, 1]) {
          const j = [mx + s * 8.4 - 1.1, mx + s * 8.4 + 1.1, b[3], b[3] + 1.1];
          walls(K, j, 4.5, 7.3, 'trim', '');
          face(K, j, 'f', () => win(K, 0, 5.2, 1.3, 1.6, { arch: 'pointed', frame: 'wall' }));
          LID.indian(K, j, 7.3);
        }
      },
      arch(K, a) {
        plate(K.ink('trim'), a, 11.2, 11.5, 0.5);
        for (const s of [-1, 1]) {
          const c = [a[0], a[1], s * 6.6 - 1, s * 6.6 + 1];
          face(K, c, 'f', () => {
            for (const y of [1.4, 5]) {
              K.ink('trim').poly(B.outline(0, y, 1.2, 2.8, 'pointed', 0.16), 0.02);
              K.ink('accent').poly(B.outline(0, y, 1.2, 2.8, 'pointed'), 0.035);
            }
          });
          B.kiosk(K, (a[0] + a[1]) / 2, s * 6.6, 11.5, 1.35, 'wall', 'roof', 8);
        }
        B.kiosk(K, (a[0] + a[1]) / 2, 0, 11.5, 1.6, 'wall', 'roof', 8);
      },
    },
  };
  /* a block of n storeys on box b in a family's manner, its door in the middle */
  function wing(K, f, b, n, o = {}) {
    const F = FAM[f],
      y = B.block(K, F, b, n, {
        y0: 0.1,
        door: (i, nb) => i === Math.floor(nb / 2),
        ...(F.cap ? { roof: false } : o.hut && F.small ? { roof: F.small } : {}),
        ...o,
      });
    if (F.cap && o.roof !== false) plate(K.ink('roof'), b, y, y + F.cap[1], F.cap[0]);
    if (F.top && o.roof !== false) F.top(K, b, y);
    return y;
  }
  /* a lamp that is turned about by night (its bone: `search…`, js/lamps.js knows it by that) on a mast up to y */
  function searchlight(K, name, x, y0, y, z) {
    K.ink(DARK, KIND.metal).cyl([x, y0, z], [x, y - 0.4, z], 0.09, 0.09, 5, false);
    const b = K.bone(name, [x, y, z]);
    K.rig(b, () => {
      K.ink(DARK).slab(x - 0.5, x + 0.5, y - 0.45, y - 0.33, z - 0.12, z + 0.12);
      for (const s of [-1, 1]) K.slab(x + s * 0.5 - 0.05, x + s * 0.5 + 0.05, y - 0.4, y + 0.1, z - 0.1, z + 0.1);
      // (it looks down at the line, 40 m off)
      K.at(K.frame(x, y, z, 0, 0, 0.36), () => {
        K.ink(0x3a4246).cyl([0, 0, -0.5], [0, 0, 0.4], 0.3, 0.46, 10, true);
        K.lampInk(0xf4f6ff, LAMP.night, 4).circ(0, 0, 0.4, 0.42, 12);
      });
    });
    return b;
  }
  /* the tower of a guarded border: a shaft, a cabin of glass, the family's lid → its top */
  const KEEP = {
    slab: { n: 4, r: [2.1, 2.1], h: 9.8, w: 2.6 },
    gable: { n: 4, r: [2.6, 2.2], h: 9.6, w: 2.1 },
    south: { n: 14, r: [2.1, 1.9], h: 9.8, w: 1.8 },
    east: { n: 4, r: [3.4, 2.5], h: 9, w: 2 },
    desert: { n: 14, r: [2.7, 1.9], h: 9.8, w: 1.75 },
    american: { n: 4, r: [1.7, 1.7], h: 10.4, w: 2.5 },
    indian: { n: 8, r: [2.5, 2.1], h: 9.6, w: 1.9 },
  };
  function keep(K, f, x, z) {
    const T = KEEP[f],
      w = T.w,
      c = [x - w, x + w, z - w, z + w];
    B.turned(
      K,
      x,
      z,
      0.1,
      [
        [T.r[0], 0],
        [T.r[1], T.h],
      ],
      T.n,
      FAM[f].pier === 'accent' ? 'wall' : FAM[f].pier,
      { facet: T.n < 9 }
    );
    plate(K.ink('trim'), c, T.h - 0.1, T.h + 0.2, 0.3);
    walls(K, c, T.h + 0.2, T.h + 1.1, 'wall', '-y+y');
    walls(K, c, T.h + 1.1, T.h + 2.6, 0x3a3c3e, '-y+y');
    glazed(K, c, T.h + 1.15, T.h + 2.45);
    return LID[f](K, c, T.h + 2.6);
  }

  /* ---------- the post ---------- */
  /* A variant is `<kind>-<family>[-b][-r]` — still one template, one mesh:
       house   the customs house, a gantry over the line, a lookout, the board;
       halt    far from anywhere: a hut and a lookout;
       gate    guarded: an arch over the line, barracks, a tower, a second fence, a second boom, blocks of concrete,
               two searchlights that sweep by night (`st.t`);
       light   a formality: a booth under a canopy, a boom, a few stones along the boundary;
     `-b`: its buildings are laid out the other way round (the barrier, the train's stop and the flags stay), `-r`: the
     boundary runs in the middle of the river ahead (js/border.js lays it): flags and posts at the bridge's end. */
  const KINDS = ['house', 'gate', 'halt', 'light'],
    POSTS = KINDS.flatMap(k => Object.keys(FAM).flatMap(f => ['', '-b', '-r', '-b-r'].map(e => k + '-' + f + e)));
  /* a barrier across both tracks at x, its weight on the far side, written lifted */
  function barrier(K, name, x) {
    K.ink(IRON).slab(x - 0.3, x + 0.3, 0, 1.9, -5.7, -5.1, { skip: '-y' });
    const b = K.bone(name, [x, 1.5, -5.4]);
    K.rig(b, () => {
      for (let k = 0; k < 10; k++)
        K.ink(k % 2 ? WHITE : 0xc8281e).slab(x - 0.07, x + 0.07, 1.5 + k * 1.03, 2.53 + k * 1.03, -5.49, -5.31, {
          skip: k ? '-y' : '',
        });
      K.ink(0x3a3c3e).slab(x - 0.2, x + 0.2, 0.5, 1.5, -5.6, -5.2);
      for (const y of [5, 9.4])
        K.lampInk(KIT.shade(COL.red, DIM), CH.red, 1.4 / DIM).slab(x - 0.1, x + 0.1, y, y + 0.2, -5.3, -5.24);
    });
    return b;
  }
  /* the platforms a train is inspected from, x0 … x1 */
  function decks(K, x0, x1, y) {
    for (const s of [-1, 1]) {
      const [z0, z1] = s < 0 ? [-9.4, -PE] : [PE, PE + 2.8],
        e = s * PE;
      K.ink(0x9a9890).slab(x0, x1, 0, y, z0, z1, { skip: '-y' });
      K.ink(WHITE).quadO(
        [x0, y + 0.012, e + s * 0.3],
        [x1, y + 0.012, e + s * 0.3],
        [x1, y + 0.012, e + s * 0.45],
        [x0, y + 0.012, e + s * 0.45],
        [0, 1, 0]
      );
    }
  }
  /* the gantry at x: a tower each side, a deck over both tracks with a cabin on it, lamps that look down */
  function gantry(K, f, x) {
    for (const z of [-6.2, 6.2]) {
      K.ink(IRON, KIND.metal);
      lattice(K, x, z, 0.3, 7.6, 1.6, 1.6, 3, 0.05);
      K.ink(0x8a8a84).slab(x - 1, x + 1, 0, 0.32, z - 1, z + 1, { skip: '-y' });
    }
    K.ink(IRON, KIND.metal).slab(x - 0.9, x + 0.9, 7.5, 7.64, -7.1, 7.1);
    for (const s of [-0.9, 0.9]) {
      K.cyl([x + s, 8.7, -7.1], [x + s, 8.7, 7.1], 0.03, 0.03, 4, false);
      for (let z = -7.1; z <= 7.11; z += 2.84) K.cyl([x + s, 7.64, z], [x + s, 8.7, z], 0.025, 0.025, 4, false);
    }
    const c = [x - 0.95, x + 0.95, -1.3, 1.3];
    walls(K, c, 7.64, 8.5, 'wall', '-y+y');
    walls(K, c, 8.5, 9.7, 0x3a3c3e, '-y+y');
    glazed(K, c, 8.5, 9.6, 'flrb', 0.1);
    LID[f](K, c, 9.7);
    for (const z of [-TZ, TZ]) K.lampInk(GLOW, LAMP.night, 2.2).slab(x - 0.5, x + 0.5, 7.4, 7.5, z - 0.5, z + 0.5);
    K.ink(DARK, KIND.metal).at(K.frame(x, 0, -7.02, Math.PI), () =>
      PARTS.ladder(K, -0.2, 0.2, 0.4, 7.6, 22, 0.02, 0.016)
    );
  }
  /* a lookout on four splayed legs, its cabin at y: glass all round, or open under its roof → the roof's top */
  function lookout(K, f, x, z, y, open) {
    const w = open ? 1.3 : 1.5,
      c = [x - w, x + w, z - w, z + w],
      s = open ? 0.5 : 0.7,
      at = (sx, sz, yy) => [x + sx * (w + s * (1 - yy / y)), yy, z + sz * (w + s * (1 - yy / y))];
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const p = at(sx, sz, 0.2);
        K.ink(0x8a8a84).box(p[0], 0.2, p[2], 0.6, 0.4, 0.6, { skip: '-y' });
        K.ink(0x5a4634).cyl(
          at(sx, sz, 0.3),
          open ? [p[0] - sx * s, y + 2.4, p[2] - sz * s] : at(sx, sz, y),
          0.13,
          0.11,
          5,
          false
        );
      }
    K.ink(0x5a4634);
    for (const [a, b] of [
      [
        [-1, 1],
        [1, 1],
      ],
      [
        [1, 1],
        [1, -1],
      ],
    ])
      for (let k = 0; k < 2; k++)
        for (const [p, q] of [
          [a, b],
          [b, a],
        ])
          K.cyl(at(p[0], p[1], 0.6 + (k * y) / 2.2), at(q[0], q[1], y / 2.1 + (k * y) / 2.2), 0.05, 0.05, 3, false);
    plate(K.ink(0x5a4634), c, y, y + 0.2, 0.4);
    walls(K, c, y + 0.2, y + 1.15, 'accent', '-y+y');
    if (!open) {
      walls(K, c, y + 1.15, y + 2.4, 0x3a3c3e, '-y+y');
      glazed(K, c, y + 1.15, y + 2.3);
    }
    K.ink(DARK, KIND.metal).at(K.frame(x, 0, z + w + s + 0.35), () =>
      PARTS.ladder(K, -0.2, 0.2, 0.4, y + 0.1, Math.round(y * 2.8), 0.02, 0.016)
    );
    return LID[f](K, c, y + 2.4);
  }
  /* what of a kind stands where, in the frame of the plan (`-b`: mirrored) */
  const SITE = {
    house(K, f) {
      const b = [-31, -3, -22, -10.5],
        n = FAM[f].storeys ?? 2;
      FAM[f].main(K, b, wing(K, f, b, n, f === 'east' ? { roof: false } : {}));
      gantry(K, f, 10);
      const y = lookout(K, f, 29, -28, 9);
      K.lampInk(GLOW, LAMP.night, 2.4).slab(28.7, 29.3, 11.05, 11.35, -26.44, -26.4);
      mast(K, -44, -33, 0.1, 22, { lattice: true, n: 4 });
      mast(K, 46, -14, 0.1, 18, { n: 3, ry: 0.6 });
      return { top: y };
    },
    gate(K, f) {
      const F = FAM[f],
        a = [-15.2, -12.8, -7.6, 7.6];
      // the arch: two piers, a beam over both tracks, a lamp under it
      B.ink(K, F.pier);
      for (const s of [-1, 1]) K.slab(a[0], a[1], 0, 11.2, s * 6.6 - 1, s * 6.6 + 1, { skip: '-y' });
      B.ink(K, F.pier === 'accent' ? 'accent' : F.pier);
      K.slab(a[0] + 0.2, a[1] - 0.2, 8.4, 11.2, -5.6, 5.6);
      for (const z of [-TZ, TZ]) K.lampInk(GLOW, LAMP.night, 2.2).slab(-14.5, -13.5, 8.32, 8.38, z - 0.5, z + 0.5);
      for (const [x, ry] of [
        [a[0] + 0.18, -Math.PI / 2],
        [a[1] - 0.18, Math.PI / 2],
      ])
        K.at(K.frame(x, 0, 0, ry), () => {
          K.ink(GOLD).circ(0, 9.9, 0.85, 0.02, 14);
          K.ink(f === 'american' ? 'trim' : DARK)
            .greek(-5, 9.4, 3.4, 0.9, 1, 0.02)
            .greek(1.6, 9.4, 3.4, 0.9, 1, 0.02);
        });
      F.arch(K, a);
      // the barracks, the tower behind them, the fence within the fence
      wing(K, f, [-46, -21, -25, -14], F.storeys ?? 2, { hut: true });
      const top = Math.max(14.4, keep(K, f, -37, -29.6) + 0.9),
        low = Math.max(14.4, lookout(K, f, 29, -28, 9.6) + 0.9);
      fence(
        K,
        [
          [-49.5, -33.2],
          [-41, -33.2],
        ],
        0.1,
        3
      );
      fence(
        K,
        [
          [-32, -31.5],
          [49.5, -31.5],
        ],
        0.1,
        3
      );
      mast(K, 46, -14, 0.1, 18, { n: 3, ry: 0.6 });
      return {
        lights: [
          [-37, top, -29.6],
          [29, low, -28],
        ],
      };
    },
    halt(K, f) {
      wing(K, f, [-17, -6, -17.5, -10.5], 1, { hut: true });
      if (f === 'gable' || f === 'slab') B.chimney(K, -8.5, -14.6, 5, 8.4, 0.6, 0x8a4a3a);
      // (their firewood)
      K.ribs(0xb48a5a, 0.3, RIB.y, 0.8).slab(-22.5, -18.4, 0.1, 1.5, -13.6, -12.6);
      lookout(K, f, 14, -13, 5.6, true);
      mast(K, -44, -31, 0.1, 18, { n: 3 });
      mast(K, 46, -14, 0.1, 16, { n: 3, ry: 0.6 });
    },
    light(K, f) {
      const c = [12, 34, -14.6, -7.6];
      wing(K, f, [-31, -20, -19.5, -12.5], 1, { hut: true });
      // the booth, the canopy over it on its posts, the lamps under that
      const b = [20.6, 24.4, -11.8, -9.2];
      walls(K, b, 0.1, 1.5, 'accent', '-y+y');
      glazed(K, b, 1.5, 2.8, 'flrb', 0.1);
      walls(K, b, 1.5, 2.9, 0x3a3c3e, '-y+y');
      plate(K.ink('trim'), b, 2.9, 3.1, 0.2);
      if (f === 'south' || f === 'desert' || f === 'indian') {
        for (const z of [c[3], c[2] + 0.4])
          B.arcade(K, c[0], c[1], z, 0.1, 5.6, 4, 'wall', {
            pw: 0.6,
            ya: 4.9,
            th: 0.4,
            arch: f === 'south' ? 'round' : 'pointed',
          });
        plate(K.ink('trim'), c, 5.5, 5.62, 0.05);
      } else {
        for (const z of [c[2] + 0.5, c[3] - 0.5])
          B.columns(
            K,
            [0, 1, 2, 3].map(i => c[0] + 0.7 + i * 6.87),
            z,
            0.1,
            5.4,
            0.17,
            'accent',
            { taper: 1 }
          );
        plate(K.ink('trim'), c, 5.4, 5.62, 0.1);
      }
      K.lampInk(GLOW, LAMP.night, 1.8);
      for (const x of [16, 22.5, 29]) K.slab(x - 0.7, x + 0.7, 5.34, 5.39, -11.3, -10.9);
      LID[f](K, c, 5.6);
      // the boundary: a row of white stones off into the country, no wire
      B.lamp(K, 5, -10.4, 0.1, 'box');
      B.lamp(K, -14, -10.4, 0.1, 'box');
    },
  };

  INFRA.def('border-post', {
    group: 'border',
    title: 'Border post',
    place: 'line',
    len: 100,
    budget: 9000,
    clean: 0.6,
    variants: POSTS,
    /* what they are painted in: `<family>-<name>`, the family's own (js/border.js picks) */
    liveries: {
      'slab-concrete': { wall: 0xd9d6cc, trim: 0xe6e6e0, roof: 0x6f7477, accent: 0x2f5f9c },
      'slab-green': { wall: 0xcfd6c4, trim: 0xf0efe6, roof: 0x5f6a62, accent: 0x3f7a55 },
      'slab-ochre': { wall: 0xe3cf9a, trim: 0xf4efdf, roof: 0x7a5a4a, accent: 0xa8492e },
      'slab-blue': { wall: 0xc4d3dc, trim: 0xf0f0ea, roof: 0x55626c, accent: 0xd09a2c },
      'gable-brick': { wall: 0x9a4f3a, trim: 0xd9cba6, roof: 0x3f434a, accent: 0x2f4f3f },
      'gable-plaster': { wall: 0xe8dfc6, trim: 0x8a5a3c, roof: 0xa04c34, accent: 0x5a3c28 },
      'gable-red': { wall: 0x8e3428, trim: 0xf0ece0, roof: 0x4a4d52, accent: 0x2c3a44 },
      'gable-stone': { wall: 0xb0a48c, trim: 0xe6ddc6, roof: 0x4d5a66, accent: 0x1f3f6a },
      'south-ochre': { wall: 0xe2b063, trim: 0xf4ead6, roof: 0xb5563a, accent: 0x3f6b52 },
      'south-rose': { wall: 0xdc9478, trim: 0xf6eede, roof: 0xa84e36, accent: 0x3a5f6e },
      'south-blue': { wall: 0x5a9cb4, trim: 0xf6f3e8, roof: 0xb5563a, accent: 0x7a3f2a },
      'south-white': { wall: 0xf0ebdc, trim: 0x3f76a8, roof: 0xb8603c, accent: 0x2f5f94 },
      'east-red': { wall: 0xe4dfd2, trim: 0xb9b19c, roof: 0x46584f, accent: 0xa8322a },
      'east-gold': { wall: 0xd9cdb4, trim: 0xe0c878, roof: 0xb8862e, accent: 0x8e2a22 },
      'east-wood': { wall: 0xe9e4d6, trim: 0x6a5644, roof: 0x4d5661, accent: 0x5a4032 },
      'east-teak': { wall: 0xe8dcc0, trim: 0xd8b04a, roof: 0x9a4428, accent: 0x6e3a22 },
      'desert-white': { wall: 0xeee6d4, trim: 0xd9c49a, roof: 0x3f8f96, accent: 0x2f7a8a },
      'desert-sand': { wall: 0xd8b98a, trim: 0xf0e4c8, roof: 0xe8dcc0, accent: 0x7a4a2c },
      'desert-earth': { wall: 0xb9744a, trim: 0xe6cfa8, roof: 0xc98a5a, accent: 0x3f6b52 },
      'desert-turquoise': { wall: 0xd9c08e, trim: 0xf0e8d2, roof: 0x2a9aa4, accent: 0x1f7f94 },
      'american-stone': { wall: 0xb8a686, trim: 0xe8e2d2, roof: 0x6a6256, accent: 0x1f5a48 },
      'american-brick': { wall: 0x9a5c42, trim: 0xece6d8, roof: 0x5a4e44, accent: 0x24486e },
      'indian-sandstone': { wall: 0xc87a54, trim: 0xf0dfc0, roof: 0xf2ebdc, accent: 0x3f6b52 },
      'indian-honey': { wall: 0xe2bd7e, trim: 0x9a4a34, roof: 0xf4ecd8, accent: 0x2f5f6a },
    },
    build(K, o) {
      const [kind, f, ...ext] = (o.variant || POSTS[0]).split('-'),
        turned = ext.includes('b'),
        river = ext.includes('r'),
        guarded = kind === 'gate',
        light = kind === 'light',
        YP = RT + 0.25,
        side = turned ? -1 : 1;
      if (light) ground(K, turned ? -40 : -36, 46, -22, -FAR, PAVE);
      else ground(K, -L, L, -35, -FAR, PAVE);
      if (light) decks(K, turned ? -36 : 6, 42, YP);
      else if (kind !== 'halt') decks(K, -42, guarded ? 45 : 42, YP);
      let site;
      INFRA.handed(K, turned, () => (site = SITE[kind](K, f)));
      const boom = barrier(K, 'boom', 38),
        second = guarded ? barrier(K, 'boom2', 47) : null;
      // the signal, a sentry's box
      post(K, 35.5, -6.2, 4.6, 0xb9bcbb, 0.08);
      head(
        K,
        35.34,
        4.3,
        -6.2,
        0.44,
        1,
        [
          { u: 0, v: 0.22, r: 0.11, col: COL.green, ch: CH.green },
          { u: 0, v: -0.22, r: 0.11, col: COL.red, ch: CH.red },
        ],
        { round: 0.2 }
      );
      if (!light) {
        const b = [40.3, 41.7, -7.9, -6.5];
        walls(K, b, 0.1, 2.5, WHITE);
        plate(K.ink('accent'), b, 0.9, 1.5, 0.02, { skip: '-y+y' });
        K.ink(0x1b1a19, KIND.dark).at([0, 0, -6.48], () => K.rect(40.65, 0.15, 41.35, 2.1, 0.01));
        LID[f](K, b, 2.5);
      }
      const lights = [];
      if (guarded) {
        // blocks of concrete, set so that nothing drives straight through
        K.ink(0xa9a79e);
        for (let k = 0; k < 7; k++) {
          const z = k % 2 ? -12.6 : -10.9;
          K.at([20 + k * 4, 0.1, z], () =>
            K.slab(-1.3, 1.3, 0, 0.34, -0.42, 0.42, { skip: '-y' }).slab(-1.3, 1.3, 0.34, 0.95, -0.3, 0.3, {
              t: [0, 0.16],
              skip: '-y',
            })
          );
        }
        for (let k = 0; k < 9; k++)
          K.at([-38 + k * 9.4 + (k > 3 ? 4 : 0), 0, PE + 4], () =>
            K.slab(-1.3, 1.3, 0, 0.34, -0.42, 0.42, { skip: '-y' }).slab(-1.3, 1.3, 0.34, 0.95, -0.3, 0.3, {
              t: [0, 0.16],
              skip: '-y',
            })
          );
        for (const [i, [x, y, z]] of site.lights.entries())
          lights.push(searchlight(K, 'search' + i, x * side, y - 1.6, y, z));
      }
      // the boundary: a striped post of each country on both sides of the line, the fence along it and behind
      const posts = [],
        xb = river ? 48.6 : 0;
      for (const z of [-5.5, PE + 3.4]) for (const i of [0, 1]) posts.push(foot(K, xb + (i ? 0.6 : -0.6), z, i));
      if (light) {
        for (const z of river ? [] : [-26, -34, -43, -54, 13, 21, 30]) {
          K.ink(0xeceae2).slab(-0.16, 0.16, 0, 1.05, z - 0.16, z + 0.16, { t: [0.03, 0.03], skip: '-y' });
          K.ink('accent').slab(-0.18, 0.18, 0.72, 0.9, z - 0.18, z + 0.18);
        }
      } else {
        fence(
          K,
          [
            [-49.5, -34.5],
            [49.5, -34.5],
          ],
          0.1,
          3
        );
        fence(
          K,
          [
            [river ? 49.7 : 0, -34.5],
            [river ? 49.7 : 0, -9.6],
          ],
          0.1,
          3
        );
        if (!river)
          fence(
            K,
            [
              [0, PE + 4.2],
              [0, PE + 9],
            ],
            0,
            3
          );
      }
      // the masts: the country one leaves, the country ahead
      const flags = (river ? [42.6, 48.2] : [-2.8, 2.8]).map(x => flagpole(K, x, -8.6, YP + (light ? 11.4 : 13.6)));
      // the board with the two names
      let board = null;
      if (kind !== 'halt') {
        const x = (light ? -10 : 20.5) * side,
          w = light ? 9.6 : 11.6,
          h = light ? 2.4 : 2.9,
          y = light ? 5.9 : 6.2;
        K.ink(STEEL, KIND.metal);
        for (const s of [-1, 1])
          K.slab(x + s * (w * 0.37) - 0.09, x + s * (w * 0.37) + 0.09, 0.1, y + h / 2, -10.12, -9.94, { skip: '-y' });
        K.ink(0x17458f).slab(x - w / 2 - 0.1, x + w / 2 + 0.1, y - h / 2 - 0.05, y + h / 2 + 0.05, -9.94, -9.86);
        board = { x, y, z: -9.84, w, h };
      }
      return {
        len: 100,
        dress: { flags, fw: light ? 4.2 : 4.8, posts, board },
        lamps: st => ((st.go ?? st.open ?? 0) >= 0.97 ? [1, 0, 0, 0] : [0, 0, 1, 0]),
        pose(bones, st) {
          const up = st.open ?? 0;
          bones[boom].rx = (1 - (guarded ? Math.min(1, up / 0.7) : up)) * (Math.PI / 2);
          // (the second one after the first)
          if (second) bones[second].rx = (1 - Math.max(0, (up - 0.3) / 0.7)) * (Math.PI / 2);
          lights.forEach(
            (b, i) => (bones[b].ry = (i ? -0.25 : 0.35) + 0.85 * Math.sin((st.t || 0) * (i ? 0.31 : 0.26) + i * 2))
          );
        },
      };
    },
  });

  /* ---------- the land a post lies in ---------- */
  /* What stands about a post by its land (js/border.js `landOf`), laid over it in the same frame, on the ground no post
     has built on (x 32 … 49 behind the barrier, behind the board, beyond the back fence; `-b`: mirrored as it is). Trees and
     boulders are js/border.js's: hundreds of one model.
       pass     walls of rough stone, a wooden house on a stone foot, snow poles along the line, fences that hold drifts;
       desert   roofs for shade, a tank on legs, rows of pales before drifts of sand;
       woods    timber in stacks, stumps in the cleared strip, a hide on legs. */
  INFRA.def('border-land', {
    group: 'border',
    title: 'About a border post',
    place: 'line',
    len: 100,
    budget: 4000,
    clean: 1,
    variants: ['pass', 'pass-b', 'desert', 'desert-b', 'woods', 'woods-b'],
    liveries: {
      grey: { stone: 0x8f8a80, soil: 0x9a9384 },
      sand: { stone: 0xb99c70, soil: 0xceae74 },
      red: { stone: 0xa86c48, soil: 0xb2653a },
    },
    build(K, o) {
      const [land, b] = o.variant.split('-');
      INFRA.handed(K, !!b, () => LANDS[land](K));
      return { len: 100 };
    },
  });
  const LANDS = {
    pass(K) {
      const stone = ['stone', 0.42, RIB.y, 0.4];
      // the wall that holds the slope, in steps, with its buttresses
      for (const [x0, x1, h] of [
        [-49, -34, 2.6],
        [-34, -18, 3.8],
        [-18, -3, 3.0],
        [24, 36, 3.4],
        [36, 49, 2.4],
      ]) {
        B.ink(K, stone).slab(x0, x1, 0, h, -38, -36.6, { t: [0, 0.18], skip: '-y' });
        K.ink('stone*1.18').slab(x0, x1, h, h + 0.22, -38, -36.7);
        for (let x = x0 + 2; x < x1; x += 5)
          B.ink(K, stone).slab(x - 0.5, x + 0.5, 0, h - 0.5, -36.7, -35.8, { t: [0, 0.35], skip: '-y' });
      }
      // the house: stone below, dark boards above, a wide low roof with stones on it
      const c = [34.6, 44.6, -30, -21.5],
        wood = [0x5f3f28, 0.26, RIB.y, 0.6];
      walls(K, c, 0.1, 2.9, stone);
      walls(K, grow(c, 0.18), 2.9, 5.7, wood);
      face(K, c, 'f', () => {
        door(K, -3.4, 0.14, 1.2, 2.2, { col: 0x4a3020, frame: 0xd9cba6, leaves: 1 });
        for (const x of [-0.6, 1.4, 3.4]) win(K, x, 1.1, 0.8, 1, { frame: 0xe6ddc6 });
      });
      face(K, grow(c, 0.18), 'f', () => {
        for (const x of [-3, 0, 3]) win(K, x, 3.7, 1, 1.2, { frame: 0xe6ddc6, bars: [2, 2], shutters: 0xa83a2a });
        K.ribs(0x6f4a30, 0.22, RIB.x, 0.8).slab(-4.9, 4.9, 3, 3.75, 1.0, 1.08);
        K.ink(0x5a3a26).slab(-5, 5, 2.85, 3, 0, 1.1);
      });
      const yr = roof(K, grow(c, 0.18), 5.7, P.gable(2.7), [0x6a5a4c, 0.4, RIB.x, 0.7], {
        gable: true,
        ridge: 'z',
        wall: wood,
        ov: 1.3,
        ovg: 1.5,
      });
      B.chimney(K, 42, -27, 6.4, yr + 1.1, 0.8, stone);
      // snow poles, fences that stop the drifts
      const pole = (x, z) => {
        for (let k = 0; k < 4; k++)
          K.ink(k % 2 ? 0xe8e6de : 0xc8361e).cyl([x, k * 0.75, z], [x, k * 0.75 + 0.75, z], 0.06, 0.06, 4, k === 3);
      };
      for (const x of [-47, 33.5, 48]) pole(x, -10.6);
      for (let x = -44; x < 48; x += 15) pole(x, PE + 5.4);
      K.ink(0x7a6248);
      for (const [x, z] of [
        [-42, -46],
        [-28, -49],
        [-13, -47],
        [38, -47],
        [24, -51],
        [-36, -60],
        [-20, -62],
      ]) {
        for (const s of [-5, 0, 5]) bar(K, [x + s, 0.06, z], [x + s, 2.9, z - 0.8], 0.16, 0.16);
        for (let k = 0; k < 5; k++)
          K.slab(x - 5.4, x + 5.4, 0.45 + k * 0.52, 0.75 + k * 0.52, z - 0.05 - k * 0.14, z + 0.06 - k * 0.14);
      }
    },
    desert(K) {
      // shade: three bays of light roof on thin posts, benches under it
      for (const [x0, x1, z0, z1] of [
        [6, 20, -31, -24.5],
        [33.4, 44.4, -21.4, -15.6],
      ]) {
        K.ribs(0xe6dfcc, 0.5, RIB.x, 0.5).prism(
          [
            [3.5, z0 - 0.6],
            [3.62, z0 - 0.6],
            [4.32, z1 + 0.6],
            [4.2, z1 + 0.6],
          ],
          x0,
          x1
        );
        K.ink(0x7a6a52);
        for (let x = x0 + 0.5; x <= x1; x += (x1 - x0 - 1) / 3)
          for (const [z, y] of [
            [z0, 3.55],
            [z1, 4.16],
          ])
            K.slab(x - 0.09, x + 0.09, 0.1, y, z - 0.09, z + 0.09, { skip: '-y+y' });
        for (const x of [x0 + 3, x1 - 3]) B.bench(K, x, (z0 + z1) / 2, 0.1);
      }
      // the water: a tank on tall legs
      const [x, z] = [40, -28];
      K.ink(0x7d8386, KIND.metal);
      lattice(K, x, z, 0.1, 9, 4.4, 3, 3, 0.09);
      K.ink(IRON).slab(x - 2, x + 2, 9, 9.2, z - 2, z + 2);
      K.ribs(0xd9d6cc, 1.1, RIB.y, 0.5).cyl([x, 9.2, z], [x, 12.4, z], 2.2, 2.2, 14, false);
      B.turned(K, x, z, 12.4, P.cone(2.4, 0.9), 14, 0x7f97a0);
      K.ink(0x7d8386).cyl([x, 0.1, z], [x, 9, z], 0.16, 0.16, 6, false);
      // sand blown against whatever stands, and what is to hold it
      const drift = (x, z, r, h) => {
        K.ink('soil').at(new THREE.Matrix4().makeScale(1, 1, 0.36).setPosition(x, 0, z), () =>
          B.turned(
            K,
            0,
            0,
            0,
            [
              [r, 0],
              [r * 0.8, h * 0.45],
              [r * 0.45, h * 0.88],
              [0, h],
            ],
            10,
            null
          )
        );
      };
      for (const [x, z, r, h] of [
        [-40, -37.5, 9, 1.5],
        [-22, -38.5, 12, 1.9],
        [31, -38, 11, 1.7],
        [44, -33, 5, 0.9],
      ])
        drift(x, z, r, h);
      for (const [x, z, n] of [
        [-44, -44, 5],
        [-14, -46, 4],
        [-32, -52, 6],
        [26, -45, 5],
        [33, -53, 4],
      ])
        for (let k = 0; k < n; k++) {
          K.ribs(0x8a6a44, 0.42, RIB.x, 1).slab(
            x + k * 4,
            x + k * 4 + 3.7,
            0,
            1.25 + 0.2 * (k % 2),
            z - k * 0.9,
            z - k * 0.9 + 0.07,
            { skip: '-y' }
          );
        }
    },
    woods(K) {
      const BARK = 0x6a5038,
        END = 0xc9a878,
        log = (x0, x1, y, z, r) => {
          K.ink(BARK).cyl([x0, y, z], [x1, y, z], r, r * 0.94, 7, false);
          K.ink(END);
          for (const [x, s] of [
            [x0, -1],
            [x1, 1],
          ])
            K.cyl([x - s * 0.02, y, z], [x, y, z], r * 0.99, r * 0.94, 7, true);
        };
      for (const [x0, x1, z, n] of [
        [33.5, 39.5, -29.5, 5],
        [41, 48, -28.5, 5],
        [34, 40, -20.5, 4],
      ]) {
        PLACE.pile(K, x0, x1, z, 0.35, 0.36, n, log);
        K.ink(0x4a3a2a);
        for (const x of [x0 + 1, x1 - 1])
          K.slab(x - 0.12, x + 0.12, 0.1, 0.35, z - n * 0.38, z + n * 0.38, { skip: '-y' });
      }
      // sawn boards under a lean-to
      K.ribs(0xd0ac74, 0.18, RIB.y, 0.7).slab(42, 47.4, 0.2, 1.6, -21.6, -19.6, { skip: '-y' });
      K.ribs(0x7a6a5a, 0.4, RIB.x, 0.6).prism(
        [
          [2.6, -22.2],
          [2.7, -22.2],
          [3.3, -18.8],
          [3.2, -18.8],
        ],
        41.4,
        48
      );
      K.ink(BARK);
      for (const x of [41.8, 47.6])
        for (const [z, y] of [
          [-22, 2.65],
          [-19, 3.2],
        ])
          K.slab(x - 0.08, x + 0.08, 0.1, y, z - 0.08, z + 0.08, { skip: '-y+y' });
      // the strip that was cleared: stumps, a trunk left lying
      const rnd = seeded(77);
      for (let k = 0; k < 26; k++) {
        const x = -48 + rnd() * 96,
          z = -38 - rnd() * 24,
          r = 0.22 + rnd() * 0.2;
        // (none where a fence's strip may run)
        if (Math.abs(x) < 25) continue;
        const h = 0.35 + rnd() * 0.3;
        K.ink(BARK).cyl([x, 0, z], [x, h, z], r * 1.2, r, 7, false);
        K.ink(END).cyl([x, h - 0.05, z], [x, h + 0.02, z], r * 0.96, r * 0.96, 7, true);
      }
      log(-34, -26, 0.36, -41, 0.34);
      log(30, 37, 0.32, -43, 0.3);
    },
  };

  /* ---------- the change of gauge ---------- */
  /* what moves the bogies: a battery tug, remote-controlled, so low that it passes under a car on the jacks (2 m) */
  INFRA.def('gauge-tug', {
    group: 'border',
    title: 'Bogie tug',
    place: 'side',
    z: 0,
    len: 5,
    budget: 700,
    clean: 0.6,
    build(K) {
      const y = RT + 0.3;
      K.ink(0x2a2c2e).slab(-2.1, 2.1, y, y + 0.22, -1.05, 1.05);
      // (its two boxes of batteries, the lower deck between them, a rail round it)
      K.ink(YELLOW);
      for (const s of [-1, 1])
        K.slab(s * 1.35 - 0.7, s * 1.35 + 0.7, y + 0.22, y + 1.0, -1.05, 1.05, { t: [0.06, 0.06] });
      K.slab(-0.65, 0.65, y + 0.22, y + 0.5, -1.05, 1.05);
      K.ink(DARK);
      for (const s of [-1, 1])
        for (const k of [-0.36, 0, 0.36]) K.slab(s * 1.35 + k - 0.1, s * 1.35 + k + 0.1, y + 0.4, y + 0.8, 1.03, 1.06);
      // the ends: striped beams with a pad that meets the bogies' frames
      for (const s of [-1, 1]) {
        const x = s * 2.1;
        for (let k = 0; k < 6; k++)
          K.ink(k % 2 ? DARK : YELLOW).slab(x - 0.09, x + 0.09, y + 0.05, y + 0.42, -1.05 + k * 0.35, -0.7 + k * 0.35);
        K.ink(0x17181a, KIND.dark).slab(s > 0 ? x : x - 0.35, s > 0 ? x + 0.35 : x, y + 0.08, y + 0.36, -0.3, 0.3);
        K.lampInk(GLOW, LAMP.night, 2.4);
        for (const z of [-0.8, 0.8])
          K.slab(x + s * 0.02 - 0.05, x + s * 0.02 + 0.05, y + 0.6, y + 0.74, z - 0.1, z + 0.1);
      }
      // wheels, and the beacon that flashes while it works
      for (const x of [-1.15, 1.15])
        for (const s of [-1, 1])
          K.ink(0x55595c, KIND.metal).cyl([x, RT + 0.36, s * 0.7], [x, RT + 0.36, s * 0.82], 0.36, 0.36, 10, true);
      K.ink(DARK).cyl([0, y + 0.5, 0], [0, y + 1.1, 0], 0.05, 0.05, 5, false);
      K.lampInk(0xffa21c, LAMP.fw, 5).cyl([0, y + 1.1, 0], [0, y + 1.28, 0], 0.1, 0.08, 7, true);
      return { len: 5, lamps: st => [(st.t || 0) % 0.9 < 0.28 ? 1 : 0.06, 0, 0, 0] };
    },
  });

  INFRA.def('gauge-shed', {
    group: 'border',
    title: 'Gauge-change shed',
    place: 'line',
    variants: ['jacks', 'changer'],
    join: 'gauge',
    ends: true,
    len: 100,
    budget: 16000,
    clean: 0.9,
    build(K, o) {
      const FL = RT - 0.05, // the floor: the rails stand just proud of it
        floor = (x0, x1, zn, zf) => {
          K.ink(0x9a9890);
          for (const [z0, z1] of [
            [TZ + 0.92, zn],
            [-TZ + 0.92, TZ - 0.92],
            [zf, -TZ - 0.92],
          ])
            K.slab(x0, x1, 0, FL, z0, z1, { skip: '-y' });
          for (const z of [-TZ, TZ]) K.slab(x0, x1, BT, FL - 0.02, z - 0.62, z + 0.62, { skip: '-y' });
        };
      if (o.variant === 'changer') {
        // a shed of sheet over both tracks, open at its ends; what moves the wheels is under its floor
        const b = [-13, 13, -5.4, 5.4],
          wall = 0x7f97a8;
        floor(-22, 22, 7, -7);
        K.ribs(wall, 0.3, RIB.x, 0.5);
        for (const s of [-1, 1]) K.slab(b[0], b[1], FL, 7.2, s * 5.25 - 0.15, s * 5.25 + 0.15, { skip: '-y' });
        K.ribs(wall, 0.3, RIB.z, 0.5);
        for (const x of [b[0], b[1] - 0.3])
          for (const [z0, z1, y0] of [
            [-5.4, -4.2, FL],
            [4.2, 5.4, FL],
            [-4.2, 4.2, 6.4],
          ])
            K.slab(x, x + 0.3, y0, 7.2, z0, z1, { skip: y0 > 1 ? '' : '-y' });
        roof(K, b, 7.2, P.gable(2.4), [0x5f7180, 0.4, RIB.x, 0.5], {
          gable: true,
          ridge: 'x',
          wall,
          ov: 0.4,
          ovg: 0.3,
        });
        face(K, b, 'f', w => {
          B.row(-w / 2 + 2, w / 2 - 2, 6, x =>
            K.pane(x - 1.3, 3.4, x + 1.3, 5, { frame: DARK, fw: 0.08, mode: GLASS.room })
          );
          B.board(K, 0, 6.1, 7, 0.8, WHITE, DARK, 0.04);
        });
        K.ink(YELLOW);
        for (const z of [-TZ, TZ])
          for (const s of [-1, 1]) K.slab(-9, 9, RT - 0.12, RT + 0.04, z + s * 1.2 - 0.06, z + s * 1.2 + 0.06);
        // a slow board at each end, the tank of what is sprayed on the axles, a cabin, lamps
        for (const x of [-18, 18]) {
          K.ink(0x8f9396, KIND.metal).cyl([x, 0, 6.2], [x, 3, 6.2], 0.05, 0.05, 5, false);
          K.at(K.frame(x, 3.3, 6.2, x < 0 ? -Math.PI / 2 : Math.PI / 2), () => {
            K.ink(0xc8281e).circ(0, 0, 0.42, 0.02, 12);
            K.ink(WHITE).circ(0, 0, 0.32, 0.03, 12);
            K.ink(DARK).greek(-0.2, -0.14, 0.4, 0.28, 1, 0.04);
          });
        }
        B.tank(K, 17, -9, 0, 1.5, 3.4, 0xd9d6cc);
        hall(K, [-22, -15, -11.5, -7.2], 0, 3.1, 0xd9d6cc, { rh: 0.9, roof: 0x55595c });
        face(K, [-22, -15, -11.5, -7.2], 'f', () => {
          door(K, -2, 0.14, 1, 2.1, { col: 0x55595c, leaves: 1 });
          win(K, 1, 1.1, 2, 1.2, { frame: WHITE, bars: [3, 1] });
        });
        for (const x of [-9, 0, 9]) K.lampInk(GLOW, LAMP.night, 2).slab(x - 0.5, x + 0.5, 7, 7.08, 5.45, 5.9);
        mast(K, 30, -8, 0, 16, { n: 3, ry: 0.5 });
        return { len: 100 };
      }
      const ZN = 7.6, // the near side: columns only
        ZF = -10, // the far wall
        YE = 11,
        YR = 14.6,
        ZR = -1.2, // the ridge
        ZJ = TZ + 2.05, // a row of jacks
        steel = 0x4f6b5a;
      floor(-L, L, ZN + 0.6, ZF);
      // the rails of both gauges, a pair each, on our track (`st.g`: how wide, mm), dark in the pale floor — the old
      // ones rusty, and on past the hall's end to the points (`st.on` m) —, the far track's second rail; the track the
      // spare bogies stand on
      K.ink(0xb9b6ac).slab(-L, L, FL - 0.02, FL + 0.012, TZ - 1.2, TZ + 1.2, { skip: '-y-x+x' });
      const pairs = ['railA', 'railB', 'railOn'].map((n, i) => {
        const b = K.bone(n, [i > 1 ? L : 0, 0, TZ]);
        K.rig(b, () => {
          K.ink(i === 1 ? 0x24282c : 0x7a3a1a);
          for (const s of [-0.5, 0.5])
            if (i < 2) K.slab(-L, L, FL, RT + 0.012, TZ + s - 0.05, TZ + s + 0.05, { skip: '-y' });
            // (built inside the hall, turned about its end: a unit is 100 m long)
            else K.slab(L - 10, L, RT - 0.08, RT + 0.012, TZ + s - 0.05, TZ + s + 0.05, { skip: '-y' });
        });
        return b;
      });
      K.ink(0x7d838a, KIND.metal);
      K.slab(-L, L, FL, RT, -TZ - G / 2 + 0.09, -TZ - G / 2 + 0.16);
      for (const s of [-1, 1]) K.slab(-L, L, FL, RT, -7.4 + (s * G) / 2 - 0.04, -7.4 + (s * G) / 2 + 0.04);
      // the far wall with its band of windows, the roof's far half
      const fw = [-L, L, ZF - 0.3, ZF];
      K.ribs(0xb9c0c4, 0.3, RIB.x, 0.5).slab(fw[0], fw[1], 0, YE, fw[2], fw[3], { skip: '-y' });
      K.ink(0x8a4a3a).slab(-L, L, 0, 2.2, ZF, ZF + 0.06, { skip: '-y' });
      face(K, fw, 'f', w =>
        B.row(-w / 2, w / 2, 16, x => K.pane(x - 2.4, 5.2, x + 2.4, 8.6, { frame: DARK, fw: 0.1, mode: GLASS.room }))
      );
      K.ribs(0x8f9aa0, 0.6, RIB.x, 0.5).prism(
        [
          [YE, ZF - 0.7],
          [YE + 0.16, ZF - 0.7],
          [YR + 0.16, ZR],
          [YR, ZR],
        ],
        -L,
        L
      );
      // the frames: a column on the near side, the rafters, a tie with its struts; the beams along
      for (let k = 0; k < 8; k++) {
        const x = -43.75 + k * 12.5;
        K.ink(steel).slab(x - 0.2, x + 0.2, 0, YE, ZN - 0.2, ZN + 0.2, { skip: '-y' });
        bar(K, [x, YR - 0.1, ZR], [x, YE - 0.1, ZN], 0.24, 0.4, { skip: '-x+x' });
        bar(K, [x, YE - 0.3, ZF], [x, YR - 0.3, ZR], 0.24, 0.4, { skip: '-x+x' });
        K.slab(x - 0.07, x + 0.07, YE - 0.5, YE - 0.3, ZF, ZN);
        K.slab(x - 0.07, x + 0.07, YE - 0.3, YR - 0.4, ZR - 0.07, ZR + 0.07);
        bar(K, [x, YE - 0.4, ZR], [x, (YE + YR) / 2 - 0.3, (ZR + ZN) / 2], 0.1, 0.1, { skip: '-x+x' });
        bar(K, [x, YE - 0.4, ZR], [x, (YE + YR) / 2 - 0.5, (ZR + ZF) / 2], 0.1, 0.1, { skip: '-x+x' });
        K.lampInk(GLOW, LAMP.night, 2.2).slab(x - 0.6, x + 0.6, YE - 0.62, YE - 0.5, TZ - 0.3, TZ + 0.3);
      }
      K.ink(steel);
      K.slab(-L, L, YE - 0.5, YE, ZN - 0.14, ZN + 0.14).slab(-L, L, YR - 0.1, YR + 0.2, ZR - 0.12, ZR + 0.12);
      for (const t of [0.33, 0.66])
        K.slab(
          -L,
          L,
          YR + (YE - YR) * t - 0.02,
          YR + (YE - YR) * t + 0.14,
          ZR + (ZN - ZR) * t - 0.07,
          ZR + (ZN - ZR) * t + 0.07
        );
      // the crane that runs the length of the hall on its two rails
      K.slab(-L, L, 8.3, 8.6, ZN - 0.75, ZN - 0.45).slab(-L, L, 8.3, 8.6, ZF + 0.3, ZF + 0.6);
      K.ink(YELLOW);
      for (const x of [17, 19]) K.slab(x - 0.25, x + 0.25, 8.6, 9.5, ZF + 0.2, ZN - 0.35);
      K.ink(DARK).slab(16.6, 19.4, 9.5, 10.1, -8.2, -6.6);
      K.ink(0x1c1d1f, KIND.metal).cyl([18, 9.5, -7.4], [18, 7.2, -7.4], 0.03, 0.03, 3, false);
      K.ink(YELLOW).slab(17.8, 18.2, 6.8, 7.2, -7.6, -7.2);
      // the end walls (where the row of units ends): the far side's, a beam over the tracks
      const ends = [-1, 1].map(s => {
        const b = K.bone(s < 0 ? 'endW' : 'endE', [s * L, 0, 0]),
          x0 = s < 0 ? -L : L - 0.3;
        K.rig(b, () => {
          K.ribs(0xb9c0c4, 0.3, RIB.z, 0.5).slab(x0, x0 + 0.3, 0, YE, ZF, -4.4, { skip: '-y' });
          K.prism(
            [
              [YE, ZF],
              [YE, ZR],
              [YR, ZR],
            ],
            x0,
            x0 + 0.3
          );
        });
        return b;
      });
      // the jacks: a column at every six metres each side of both tracks; our track's arms on two bones
      const near = K.bone('near', [0, RT + 0.6, ZJ + 0.28]),
        midb = K.bone('mid', [0, RT + 0.6, -0.28]),
        arm = z => K.ink(0x3a3c3e).slab(-0.24, 0.24, RT + 0.6, RT + 1.05, z - 0.28, z + 0.28);
      for (let j = 0; j < 17; j++) {
        const x = -48 + j * 6;
        K.at([x, 0, 0], () => {
          for (const z of [ZJ, 0, -ZJ]) {
            K.ink(YELLOW).slab(-0.16, 0.16, FL, RT + 3.3, z - 0.22, z + 0.22, { skip: '-y' });
            K.ink(DARK).slab(-0.2, 0.2, RT + 3.3, RT + 3.6, z - 0.24, z + 0.24);
          }
          K.rig(near, () => arm(ZJ));
          K.rig(midb, () => arm(0));
          arm(-ZJ);
        });
      }
      // spare bogies on their track
      for (let k = 0; k < 14; k++) {
        const x = -44 + k * 5.6 + (k > 9 ? 12 : 0);
        if (x > 46) continue;
        K.at([x, RT, -7.4], () => {
          K.ink(0x2a2c2e).slab(-1.5, 1.5, 0.42, 0.72, -1.08, -0.92).slab(-1.5, 1.5, 0.42, 0.72, 0.92, 1.08);
          K.slab(-0.25, 0.25, 0.4, 0.8, -1, 1);
          for (const dx of [-0.92, 0.92]) {
            K.ink(0x3a3c3e).cyl([dx, 0.475, -0.8], [dx, 0.475, 0.8], 0.08, 0.08, 5, false);
            for (const s of [-1, 1])
              K.ink(0x55595c, KIND.metal).cyl([dx, 0.475, s * 0.7], [dx, 0.475, s * 0.83], 0.475, 0.475, 10, true);
          }
        });
      }
      // the foreman's box against the far wall
      walls(K, [-48, -44, -9.9, -8.4], FL, FL + 2.7, 0xd9d6cc, '-y');
      face(K, [-48, -44, -9.9, -8.4], 'f', () =>
        K.pane(-1.6, FL + 1, 1.6, FL + 2.2, { frame: DARK, mode: GLASS.room })
      );
      return {
        len: 100,
        pose(bones, st) {
          const lift = st.lift ?? 0,
            inn = smoothstep(0, 0.15, lift),
            up = 1.7 * smoothstep(0.15, 1, lift),
            e = st.end ?? 'we',
            [g0, g1] = st.g ?? [1435, 1520],
            // (4 cm from rail to rail, as they lie in truth, would be one rail to the eye: the pairs are drawn a hand
            // further apart — the user, 2026-12-23: "it still looks like one gauge")
            far = Math.max(0, 640 - Math.abs(g0 - g1)) / 2,
            wide = (g, o) => (g + (g < o ? -far : far)) / 1000;
          bones[pairs[0]].sz = wide(g0, g1);
          bones[pairs[1]].sz = wide(g1, g0);
          bones[pairs[2]].sz = e.includes('e') && st.on ? wide(g0, g1) : 0;
          bones[pairs[2]].sx = (st.on ?? 0) / 10;
          bones[pairs[2]].ry = Math.PI;
          for (const b of [near, midb]) {
            bones[b].sz = 1 + 0.8 * inn;
            bones[b].y = up;
          }
          show(bones[ends[0]], e.includes('w'));
          show(bones[ends[1]], e.includes('e'));
        },
      };
    },
  });
})();
