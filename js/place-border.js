'use strict';
/* Where one country's railway meets another's (see js/place.js for what the places share):
   - `border-post`: the line through a border — the customs house, low platforms to inspect a train from, a gantry
     to look down on its roofs, a barrier across both tracks (`st.open`: 1 lifted) with its signal (green by
     `st.go`, or by the barrier), two masts, the boundary's posts, the fence, a watchtower. What tells which
     countries they are — the flags, the posts' stripes, the names on the board — is not the model's: it returns
     where they go (`dress`), js/border.js paints them.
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
    len: 2,
    budget: 420,
    clean: 1,
    build(K, o) {
      const COAT = 0x2f4438,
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

  INFRA.def('border-post', {
    group: 'border',
    title: 'Border post',
    place: 'line',
    len: 100,
    budget: 9000,
    clean: 0.6,
    variants: ['house', 'gate', 'halt'],
    build(K, o) {
      const v = o.variant,
        YP = RT + 0.25,
        cu = [-31, -3, -22, -10.5];
      ground(K, -L, L, -35, -FAR, PAVE);
      if (v !== 'halt') {
        // the platforms a train is inspected from
        for (const [z0, z1] of [
          [-9.4, -PE],
          [PE, PE + 2.8],
        ]) {
          K.ink(0x9a9890).slab(-42, 42, 0, YP, z0, z1, { skip: '-y' });
          const e = z0 < 0 ? z1 : z0,
            s = z0 < 0 ? -1 : 1;
          K.ink(WHITE).quadO(
            [-42, YP + 0.012, e + s * 0.3],
            [42, YP + 0.012, e + s * 0.3],
            [42, YP + 0.012, e + s * 0.45],
            [-42, YP + 0.012, e + s * 0.45],
            [0, 1, 0]
          );
        }
      }
      if (v === 'house') {
        // the customs house: two storeys under a flat roof, a porch along its front, the board over the door
        walls(K, cu, 0.1, 8.2, 0xd9d6cc);
        B.band(K, cu, 0.1, 0.9, 0x6f7477, 0.05);
        K.ink(0x6f7477).slab(cu[0] - 0.6, cu[1] + 0.6, 8.2, 8.5, cu[2] - 0.6, cu[3] + 0.6);
        face(K, cu, 'f', w => {
          B.row(-w / 2 + 1, w / 2 - 1, 8, (x, i) => {
            if (i === 4) door(K, x, 0.14, 1.8, 2.6, { col: 0x3a3c3e, frame: WHITE, fan: 0.5 });
            else win(K, x, 1.2, 1.7, 1.8, { frame: WHITE, bars: [2, 2] });
            win(K, x, 4.9, 1.7, 1.8, { frame: WHITE, bars: [2, 2] });
          });
          const xd = -w / 2 + 1 + ((w - 2) * 4.5) / 8;
          B.board(K, xd, 3.3, 5.6, 0.7, 0x1f4f9c, WHITE, 0.06);
          K.ink(0xd8b23a).circ(xd, 7.4, 0.5, 0.05, 12);
        });
        K.ink(0x6f7477).slab(cu[0] + 2, cu[1] - 2, 3.9, 4.05, cu[3], cu[3] + 2.6);
        K.ink(0x8f9396, KIND.metal);
        for (let x = cu[0] + 2.3; x < cu[1] - 2; x += 4.68)
          K.slab(x - 0.06, x + 0.06, 0.1, 3.9, cu[3] + 2.4, cu[3] + 2.52, { skip: '-y+y' });
        K.ink(STEEL, KIND.metal).cyl([-27, 8.5, -18], [-27, 13.5, -18], 0.05, 0.02, 4, false);
        // the gantry: a tower each side, a deck over both tracks with a cabin on it, lamps that look down
        K.ink(0x55595c, KIND.metal);
        for (const z of [-6.2, 6.2]) lattice(K, 10, z, 0.3, 7.6, 1.6, 1.6, 3, 0.05);
        for (const z of [-6.2, 6.2]) K.ink(0x8a8a84).slab(9, 11, 0, 0.32, z - 1, z + 1, { skip: '-y' });
        K.ink(0x55595c, KIND.metal).slab(9.1, 10.9, 7.5, 7.64, -7.1, 7.1);
        for (const x of [9.1, 10.9]) {
          K.tube(
            [
              [x, 8.7, -7.1],
              [x, 8.7, 7.1],
            ],
            0.03,
            4
          );
          for (let z = -7.1; z <= 7.11; z += 2.84) K.cyl([x, 7.64, z], [x, 8.7, z], 0.025, 0.025, 4, false);
        }
        walls(K, [9.2, 10.8, -1.1, 1.1], 7.64, 8.5, 0xd9d6cc, '-y+y');
        for (const f of 'flrb')
          face(K, [9.2, 10.8, -1.1, 1.1], f, w =>
            K.pane(-w / 2 + 0.1, 8.5, w / 2 - 0.1, 9.6, { frame: DARK, fw: 0.06, mode: GLASS.room })
          );
        walls(K, [9.2, 10.8, -1.1, 1.1], 8.5, 9.7, 0x3a3c3e, '-y+y');
        K.ink(0x6f7477).slab(9, 11, 9.7, 9.85, -1.3, 1.3);
        for (const z of [-TZ, TZ]) K.lampInk(GLOW, LAMP.night, 2.2).slab(9.5, 10.5, 7.4, 7.5, z - 0.5, z + 0.5);
        K.ink(DARK, KIND.metal).at(K.frame(10, 0, -7.02, Math.PI), () =>
          PARTS.ladder(K, -0.2, 0.2, 0.4, 7.6, 22, 0.02, 0.016)
        );
      }
      // the barrier: its post and weight on the far side, the boom across both tracks, the signal beside it
      K.ink(0x55595c).slab(37.7, 38.3, 0, 1.9, -5.7, -5.1, { skip: '-y' });
      const boom = K.bone('boom', [38, 1.5, -5.4]);
      K.rig(boom, () => {
        for (let k = 0; k < 10; k++)
          K.ink(k % 2 ? WHITE : 0xc8281e).slab(37.93, 38.07, 1.5 + k * 1.03, 2.53 + k * 1.03, -5.49, -5.31, {
            skip: k ? '-y' : '',
          });
        K.ink(0x3a3c3e).slab(37.8, 38.2, 0.5, 1.5, -5.6, -5.2);
        for (const y of [5, 9.4])
          K.lampInk(KIT.shade(COL.red, DIM), CH.red, 1.4 / DIM).slab(37.9, 38.1, y, y + 0.2, -5.3, -5.24);
      });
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
      // a sentry's box by it
      K.ink(WHITE).slab(40.3, 41.7, 0.1, 2.5, -7.9, -6.5, { skip: '-y' });
      K.ink(0xc8281e).slab(40.28, 41.72, 1, 1.5, -7.92, -6.48, { skip: '-y+y' });
      B.turned(K, 41, -7.2, 2.5, P.cone(1.15, 0.8), 4, 0x55595c, { facet: true });
      K.ink(0x1b1a19, KIND.dark).at([0, 0, -6.48], () => K.rect(40.65, 0.15, 41.35, 2.1, 0.01));
      // the boundary: a striped post of each country on both sides of the line, the fence along it and behind
      const posts = [];
      for (const z of [-5.5, PE + 3.4]) for (const i of [0, 1]) posts.push(foot(K, i ? 0.6 : -0.6, z, i));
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
          [0, -34.5],
          [0, -9.6],
        ],
        0.1,
        3
      );
      fence(
        K,
        [
          [0, PE + 4.2],
          [0, PE + 9],
        ],
        0,
        3
      );
      // the masts: the country one leaves, the country ahead
      const flags = [-2.8, 2.8].map(x => flagpole(K, x, -8.6, YP + 13.6));
      if (v !== 'halt') {
        // the board with the two names, the watchtower, floodlights
        K.ink(0x8f9396, KIND.metal);
        for (const x of [16.2, 24.8]) K.slab(x - 0.09, x + 0.09, 0.1, 7.7, -10.12, -9.94, { skip: '-y' });
        K.ink(0x17458f).slab(14.6, 26.4, 4.7, 7.7, -9.94, -9.86);
        const wt = [27.5, 30.5, -29.5, -26.5];
        K.ink(0x5a4634);
        for (const [sx, sz] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          K.ink(0x8a8a84).box(29 + sx * 2.2, 0.2, -28 + sz * 2.2, 0.7, 0.4, 0.7, { skip: '-y' });
          K.ink(0x5a4634).cyl(
            [29 + sx * 2.2, 0.3, -28 + sz * 2.2],
            [29 + sx * 1.5, 9, -28 + sz * 1.5],
            0.14,
            0.12,
            5,
            false
          );
        }
        for (const [a, b2] of [
          [
            [-1, 1],
            [1, 1],
          ],
          [
            [1, 1],
            [1, -1],
          ],
        ])
          for (let k = 0; k < 2; k++) {
            const at = (c, yy) => [29 + c[0] * (2.2 - (0.7 * yy) / 9), yy, -28 + c[1] * (2.2 - (0.7 * yy) / 9)];
            K.cyl(at(a, 0.6 + k * 4.2), at(b2, 4.6 + k * 4.2), 0.05, 0.05, 3, false);
            K.cyl(at(b2, 0.6 + k * 4.2), at(a, 4.6 + k * 4.2), 0.05, 0.05, 3, false);
          }
        K.slab(wt[0] - 0.5, wt[1] + 0.5, 9, 9.2, wt[2] - 0.5, wt[3] + 0.5);
        walls(K, wt, 9.2, 10.2, 0x6a7a5a, '-y+y');
        for (const f of 'flrb')
          face(K, wt, f, w =>
            K.pane(-w / 2 + 0.15, 10.2, w / 2 - 0.15, 11.3, { frame: DARK, fw: 0.08, mode: GLASS.room })
          );
        walls(K, wt, 10.2, 11.4, 0x3a3c3e, '-y+y');
        B.turned(K, 29, -28, 11.4, P.cone(2.9, 1.3), 4, 0x55595c, { facet: true });
        K.ink(DARK).slab(28.7, 29.3, 12.6, 13, -26.5, -26.1);
        K.lampInk(GLOW, LAMP.night, 2.4).slab(28.75, 29.25, 12.63, 12.97, -26.1, -26.06);
        K.ink(DARK, KIND.metal).at(K.frame(29, 0, -25.75), () => PARTS.ladder(K, -0.2, 0.2, 0.4, 9.1, 26, 0.02, 0.016));
      }
      if (v === 'halt') {
        // a small crossing far from anywhere: the guards' hut of boards, their woodpile, a lookout on four poles
        const hb = [-15, -6, -15.5, -10];
        hall(K, hb, 0.1, 3.2, [0x6a7a5a, 0.18, RIB.y, 0.5], { rh: 1.4, roof: 0x55595c, ov: 0.6 });
        face(K, hb, 'f', () => {
          door(K, -2.6, 0.14, 1, 2.1, { col: 0x4a3c30, frame: WHITE, leaves: 1 });
          for (const x of [0.2, 2.6]) win(K, x, 1.1, 1.1, 1.2, { frame: WHITE, bars: [2, 2] });
        });
        B.chimney(K, -8, -13, 3.4, 5.4, 0.5, 0x8a4a3a);
        K.ribs(0xb48a5a, 0.3, RIB.y, 0.8).slab(-19.5, -16.5, 0.1, 1.3, -13.4, -12.6);
        K.ink(0x5a4634);
        for (const sx of [-1, 1])
          for (const sz of [-1, 1])
            K.slab(14 + sx * 1.1 - 0.08, 14 + sx * 1.1 + 0.08, 0, 6.6, -12 + sz * 1.1 - 0.08, -12 + sz * 1.1 + 0.08, {
              skip: '-y',
            });
        K.slab(12.6, 15.4, 4.2, 4.35, -13.4, -10.6);
        K.ribs(0x6a7a5a, 0.18, RIB.y, 0.5).slab(12.7, 15.3, 4.35, 5.3, -13.3, -10.7, { skip: '-y+y' });
        K.ink(0x55595c).slab(12.3, 15.7, 6.6, 6.75, -13.7, -10.3);
        K.ink(DARK, KIND.metal).at(K.frame(14, 0, -10.86), () => PARTS.ladder(K, -0.2, 0.2, 0.2, 4.2, 12, 0.02, 0.016));
      }
      if (v === 'gate') {
        // a guarded frontier: an arch over the line with the country's arms, the guards' barracks, a tower of
        // concrete, a second fence behind the first
        K.ink(0xb9b7ae);
        for (const s of [-1, 1]) K.slab(-15.2, -12.8, 0, 11.6, s * 6.6 - 1, s * 6.6 + 1, { skip: '-y' });
        K.slab(-15, -13, 8.4, 11.2, -7.6, 7.6);
        K.ink(0x8a3a34).slab(-15.25, -12.75, 11.2, 11.7, -7.8, 7.8);
        for (const [x, ry] of [
          [-15.02, -Math.PI / 2],
          [-12.98, Math.PI / 2],
        ])
          K.at(K.frame(x, 0, 0, ry), () => {
            K.ink(0xd8b23a).circ(0, 9.9, 0.85, 0, 14);
            K.ink(DARK).greek(-6, 9.4, 4, 0.9, 1, 0.002).greek(2, 9.4, 4, 0.9, 1, 0.002);
          });
        const bk = [-46, -22, -25, -14];
        hall(K, bk, 0.1, 4, 0xd9d6cc, { rh: 1.6, roof: 0x55595c });
        face(K, bk, 'f', w => {
          B.row(-w / 2 + 1, w / 2 - 1, 8, (x, i) =>
            i === 3
              ? door(K, x, 0.14, 1.4, 2.4, { col: 0x3a3c3e, frame: WHITE })
              : win(K, x, 1.2, 1.5, 1.5, { frame: WHITE, bars: [2, 2] })
          );
        });
        const tw = [-37.5, -34.5, -32, -29],
          tc = [-38.6, -33.4, -33.1, -27.9];
        walls(K, tw, 0.1, 10, 0xb9b7ae);
        K.ink(0x8f8d86).slab(tc[0], tc[1], 9.7, 10, tc[2], tc[3]);
        walls(K, tc, 10, 10.9, 0xb9b7ae, '-y+y');
        for (const f of 'flrb')
          face(K, tc, f, w =>
            K.pane(-w / 2 + 0.2, 10.9, w / 2 - 0.2, 12.4, { frame: DARK, fw: 0.08, mode: GLASS.room })
          );
        walls(K, tc, 10.9, 12.5, 0x3a3c3e, '-y+y');
        K.ink(0x6f7477).slab(tc[0] - 0.5, tc[1] + 0.5, 12.5, 12.75, tc[2] - 0.5, tc[3] + 0.5);
        fence(
          K,
          [
            [-49.5, -31.5],
            [-39, -31.5],
          ],
          0.1,
          3
        );
        fence(
          K,
          [
            [-33, -31.5],
            [49.5, -31.5],
          ],
          0.1,
          3
        );
      }
      mast(K, -44, -33, 0.1, 22, { lattice: true, n: 4 });
      mast(K, 46, -10, 0.1, 18, { n: 3, ry: 0.8 });
      return {
        len: 100,
        dress: {
          flags,
          fw: 4.8,
          posts,
          board: v === 'halt' ? null : { x: 20.5, y: 6.2, z: -9.84, w: 11.6, h: 2.9 },
        },
        lamps: st => ((st.go ?? st.open ?? 0) >= 0.97 ? [1, 0, 0, 0] : [0, 0, 1, 0]),
        pose(bones, st) {
          bones[boom].rx = (1 - (st.open ?? 0)) * (Math.PI / 2);
        },
      };
    },
  });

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
