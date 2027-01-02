'use strict';
/* Animals, and what is in the sky (MODELS.md §6, "Animals", "Sky things") — the land kit's fourth part. An animal is
   a thing in the register (`animal-<kind>`, group `fauna`): a body, a neck and a head, four legs, in a hundred or
   two triangles; two stances (variants `stand`, `graze`: the head down), coats as liveries (the slot `coat`). Its
   legs and its head are bones: `st.walk` (0 … 1) sets it walking with `st.t` — a herd that stands is instanced
   (no bones move there), one that crosses a field is a mesh an animal. +X its head, the origin on the ground under
   its middle. `bird-flock`: seven birds in a skein, their wings beating.
   Group `sky`: an airliner, a helicopter whose rotors turn, a hot-air balloon — built with their lowest point at
   y = 0; whoever places them gives them their height. */
const FAUNA = (() => {
  const { bar } = INFRA,
    B = BUILD,
    TAU = Math.PI * 2,
    DARK = 0x2a2623,
    KINDS = [];
  /* a four-legged animal. o: { L: body length, H: its back's height, W: width, deep: body's depth, leg: a leg's
     thickness, legCol, neck: [length, angle up from level when it stands], head: [length, height, width], headCol,
     tail: length, extra(K, at): what only it has — at(dx, dy): a point on its head, in the head's bone } */
  function beast(K, o, graze) {
    const { L, H, W } = o,
      belly = H - o.deep,
      lt = o.leg,
      bones = {};
    K.ink('coat').slab(-L / 2, L / 2, belly, H, -W / 2, W / 2, { t: [L * 0.07, W * 0.14] });
    for (const [name, sx, sz] of [
      ['fl', 1, 1],
      ['fr', 1, -1],
      ['hl', -1, 1],
      ['hr', -1, -1],
    ]) {
      const x = sx * (L / 2 - lt * 0.9),
        z = sz * (W / 2 - lt * 0.6);
      bones[name] = K.bone(name, [x, belly + 0.05, z]);
      K.rig(bones[name], () =>
        K.ink(o.legCol ?? 'coat*0.85').slab(x - lt / 2, x + lt / 2, 0, belly + 0.1, z - lt / 2, z + lt / 2, {
          t: [0, 0],
          skip: '+y',
        })
      );
    }
    // the neck and the head: up and ahead, or down to the grass
    const [nl, na] = o.neck,
      a = graze ? (o.down ?? -0.95) : na,
      p0 = [L / 2 - 0.12 * L, H - o.deep * 0.3, 0],
      p1 = [p0[0] + nl * Math.cos(a), p0[1] + nl * Math.sin(a), 0],
      [hl, hh, hw] = o.head,
      ha = graze ? (o.downHead ?? -1.25) : -0.35;
    bones.head = K.bone('head', p0);
    K.rig(bones.head, () => {
      K.ink('coat');
      bar(K, p0, p1, o.deep * 0.5, W * 0.55);
      K.at(K.frame(p1[0], p1[1], 0, 0, ha), () => {
        K.ink(o.headCol ?? 'coat*0.92').slab(-hl * 0.25, hl * 0.75, -hh / 2, hh / 2, -hw / 2, hw / 2, {
          t: [0, hw * 0.12],
        });
        // (and which way the neck goes from it, how far)
        if (o.extra) o.extra(K, hl, hh, hw, a - ha, nl);
      });
    });
    if (o.tail) {
      K.ink(o.tailCol ?? 'coat*0.8');
      bar(K, [-L / 2 + 0.03, H - 0.08, 0], [-L / 2 - o.tail * 0.25, H - o.tail, 0], lt * 0.5, lt * 0.5);
    }
    return bones;
  }
  function animal(name, title, len, coats, o) {
    KINDS.push(name);
    INFRA.def('animal-' + name, {
      group: 'fauna',
      title,
      place: 'side',
      z: 12,
      variants: ['stand', 'graze'],
      liveries: Object.fromEntries(Object.entries(coats).map(([k, c]) => [k, { coat: c }])),
      budget: 420,
      len,
      clean: 1,
      build(K, v) {
        const bones = beast(K, o, v.variant === 'graze');
        if (o.body) o.body(K);
        return {
          len,
          pose(b, st) {
            const w = st.walk ?? 0,
              // (`way`: the angle its legs are at, by the way it has gone; `graze` 0 … 1: its head down)
              a = st.way ?? (st.t || 0) * (o.pace ?? 5) + (st.phase || 0),
              s = Math.sin(a) * 0.5 * w;
            b[bones.fl].rz = b[bones.hr].rz = s;
            b[bones.fr].rz = b[bones.hl].rz = -s;
            b[bones.head].rz =
              Math.sin(a * 2) * 0.05 * w +
              Math.sin((st.t || 0) * 0.6 + (st.phase || 0)) * 0.04 -
              (st.graze || 0) * (o.neck[1] - (o.down ?? -0.95));
          },
        };
      },
    });
  }
  const horns =
      (len, col = 0xd9d2bc, up = 0.5) =>
      (K, hl, hh, hw) => {
        K.ink(col);
        for (const s of [-1, 1])
          bar(K, [0, hh / 2, s * hw * 0.4], [-len * 0.4, hh / 2 + len * up, s * (hw * 0.4 + len * 0.6)], 0.05, 0.05);
      },
    ears = (K, hl, hh, hw, size = 0.14, col = 'coat*0.8') => {
      K.ink(col);
      for (const s of [-1, 1])
        K.slab(-0.06, 0.04, hh / 2 - 0.03, hh / 2 + size, s * hw * 0.5 - 0.04, s * hw * 0.5 + 0.04);
    },
    antlers = (len, n) => (K, hl, hh, hw) => {
      ears(K, hl, hh, hw, 0.1);
      K.ink(0x8a7458);
      for (const s of [-1, 1]) {
        const tip = [-len * 0.35, hh / 2 + len, s * (hw * 0.3 + len * 0.45)];
        bar(K, [0, hh / 2, s * hw * 0.3], tip, 0.05, 0.05);
        for (let k = 1; k <= n; k++) {
          const u = k / (n + 1),
            p = [-len * 0.35 * u, hh / 2 + len * u, s * (hw * 0.3 + len * 0.45 * u)];
          bar(K, p, [p[0] + len * 0.32, p[1] + len * 0.2, p[2]], 0.04, 0.04);
        }
      }
    };

  animal(
    'cow',
    'Cow',
    2.6,
    { brown: 0x7a4a2e, black: 0x2a2623, white: 0xe6e2d6, red: 0x9a4a2a },
    {
      L: 2.1,
      H: 1.4,
      W: 0.72,
      deep: 0.78,
      leg: 0.16,
      neck: [0.5, 0.25],
      head: [0.5, 0.3, 0.28],
      tail: 0.8,
      extra: (K, hl, hh, hw) => {
        horns(0.22)(K, hl, hh, hw);
        ears(K, hl, hh, hw);
      },
      // (a cow's udder; a patch of white on its flank)
      body: K => {
        K.ink(0xd9a8a0).slab(-0.75, -0.35, 0.5, 0.64, -0.18, 0.18);
        K.ink(0xe6e2d6).slab(-0.5, 0.3, 0.85, 1.41, -0.365, 0.365, { t: [0.2, 0.06] });
      },
      pace: 4,
    }
  );
  animal(
    'horse',
    'Horse',
    2.8,
    { bay: 0x6a3a22, black: 0x24201e, grey: 0xb4b0a8, chestnut: 0x9a5a2e },
    {
      L: 2.1,
      H: 1.55,
      W: 0.6,
      deep: 0.62,
      leg: 0.13,
      neck: [0.85, 0.85],
      head: [0.58, 0.26, 0.22],
      tail: 1.0,
      tailCol: DARK,
      legCol: 'coat*0.7',
      extra: (K, hl, hh, hw, r, nl) => {
        ears(K, hl, hh, hw, 0.13);
        // (its mane: along the neck's upper edge, not out of the back of its head)
        const at = d => [-Math.cos(r) * d - Math.sin(r) * 0.17, -Math.sin(r) * d + Math.cos(r) * 0.17, 0];
        K.ink(DARK);
        bar(K, at(-0.06), at(nl * 0.86), 0.09, 0.13);
      },
      pace: 6,
    }
  );
  animal(
    'sheep',
    'Sheep',
    1.5,
    { white: 0xe9e5d8, grey: 0xb8b2a4, black: 0x35302c },
    {
      L: 1.1,
      H: 0.82,
      W: 0.56,
      deep: 0.5,
      leg: 0.09,
      legCol: DARK,
      neck: [0.25, 0.4],
      head: [0.3, 0.2, 0.18],
      headCol: DARK,
      tail: 0.25,
      extra: (K, hl, hh, hw) => ears(K, hl, hh, hw, 0.02, DARK),
      pace: 7,
    }
  );
  animal(
    'goat',
    'Goat',
    1.5,
    { white: 0xe2ddd0, brown: 0x7a5a3e, black: 0x2e2a27 },
    {
      L: 1.05,
      H: 0.78,
      W: 0.38,
      deep: 0.36,
      leg: 0.08,
      neck: [0.32, 0.9],
      head: [0.3, 0.18, 0.15],
      tail: 0.18,
      extra: (K, hl, hh, hw) => {
        horns(0.3, 0x55504a, 0.9)(K, hl, hh, hw);
        K.ink('coat*0.8').slab(hl * 0.3, hl * 0.42, -hh / 2 - 0.16, -hh / 2, -0.03, 0.03);
      },
      pace: 7,
    }
  );
  animal(
    'camel',
    'Camel',
    3.2,
    { sand: 0xc9a66a, brown: 0x9a7448, pale: 0xdcc79a },
    {
      L: 2.3,
      H: 1.85,
      W: 0.66,
      deep: 0.72,
      leg: 0.15,
      neck: [1.15, 1.05],
      head: [0.55, 0.26, 0.22],
      tail: 0.7,
      extra: (K, hl, hh, hw) => ears(K, hl, hh, hw, 0.08),
      body: K =>
        B.turned(
          K,
          -0.1,
          0,
          1.8,
          [
            [0.52, 0],
            [0.44, 0.3],
            [0.2, 0.52],
          ],
          6,
          'coat*0.95',
          { caps: 'both' }
        ),
      pace: 4,
    }
  );
  animal(
    'deer',
    'Deer',
    2,
    { red: 0x9a6238, fallow: 0xb8895a, dark: 0x6a4a34 },
    {
      L: 1.45,
      H: 1.1,
      W: 0.4,
      deep: 0.42,
      leg: 0.08,
      neck: [0.6, 1.05],
      head: [0.36, 0.18, 0.15],
      tail: 0.16,
      tailCol: 0xe6e2d6,
      extra: antlers(0.55, 2),
      pace: 8,
    }
  );
  animal(
    'reindeer',
    'Reindeer',
    2.2,
    { grey: 0x8a8278, brown: 0x6f5a48, pale: 0xb9b2a4 },
    {
      L: 1.7,
      H: 1.15,
      W: 0.48,
      deep: 0.5,
      leg: 0.1,
      neck: [0.5, 0.7],
      head: [0.42, 0.22, 0.18],
      tail: 0.14,
      tailCol: 0xe6e2d6,
      headCol: 'coat*1.15',
      extra: antlers(0.85, 3),
      pace: 6,
    }
  );
  animal(
    'elephant',
    'Elephant',
    6,
    { grey: 0x7c7872, dark: 0x625e5a, dust: 0x8f8474 },
    {
      L: 3.6,
      H: 2.9,
      W: 1.6,
      deep: 1.6,
      leg: 0.5,
      neck: [0.7, 0.2],
      head: [1.1, 1.2, 1.1],
      tail: 1.2,
      down: -0.2,
      downHead: -0.35,
      extra: (K, hl, hh, hw) => {
        // the ears, the trunk, the tusks
        K.ink('coat*0.92');
        for (const s of [-1, 1])
          K.slab(
            -0.3,
            0.1,
            -hh * 0.45,
            hh * 0.5,
            Math.min(s * hw * 0.5, s * (hw * 0.5 + 0.9)),
            Math.max(s * hw * 0.5, s * (hw * 0.5 + 0.9))
          );
        K.ink('coat');
        bar(K, [hl * 0.75, -hh * 0.1, 0], [hl * 0.75 + 0.5, -hh * 0.1 - 1.6, 0], 0.34, 0.34);
        K.ink(0xe9e2cc);
        for (const s of [-1, 1])
          bar(K, [hl * 0.6, -hh * 0.4, s * 0.3], [hl * 0.6 + 0.9, -hh * 0.4 - 0.5, s * 0.36], 0.1, 0.1);
      },
      pace: 2.5,
    }
  );

  animal(
    'buffalo',
    'Water buffalo',
    2.8,
    { slate: 0x5a5652, dark: 0x45403d, rust: 0x6b564a },
    {
      L: 2.3,
      H: 1.42,
      W: 0.86,
      deep: 0.86,
      leg: 0.18,
      neck: [0.55, 0.05],
      head: [0.6, 0.32, 0.3],
      tail: 0.8,
      extra: (K, hl, hh, hw) => {
        // (its horns: out and back in a wide crescent)
        K.ink(0x6a645c);
        for (const s of [-1, 1]) {
          const at = [-0.1, hh / 2 - 0.02, s * (hw * 0.45 + 0.36)];
          bar(K, [0, hh / 2, s * hw * 0.45], at, 0.1, 0.09);
          bar(K, at, [-0.62, hh / 2 + 0.02, s * (hw * 0.45 + 0.44)], 0.07, 0.06);
        }
        ears(K, hl, hh, hw, 0.02);
      },
      pace: 4,
    }
  );
  /* a kangaroo: upright on its hind legs and its tail (no bones: it stands, or sits up) */
  INFRA.def('animal-kangaroo', {
    group: 'fauna',
    title: 'Kangaroo',
    place: 'side',
    z: 12,
    variants: ['stand', 'graze'],
    liveries: { red: { coat: 0xb8703e }, grey: { coat: 0x8a8278 } },
    budget: 300,
    len: 2.4,
    clean: 1,
    build(K, o) {
      const up = o.variant === 'stand',
        hip = [0, 0.75, 0],
        sh = up ? [0.45, 1.55, 0] : [0.85, 0.9, 0];
      K.ink('coat');
      bar(K, hip, sh, 0.5, 0.42);
      bar(K, sh, [sh[0] + (up ? 0.12 : 0.3), sh[1] + (up ? 0.32 : -0.25), 0], 0.2, 0.18);
      K.at(K.frame(sh[0] + (up ? 0.14 : 0.34), sh[1] + (up ? 0.42 : -0.34), 0, 0, up ? -0.2 : -1.0), () => {
        K.ink('coat*0.94').slab(-0.08, 0.3, -0.1, 0.1, -0.09, 0.09, { t: [0, 0.02] });
        for (const s of [-1, 1]) K.slab(-0.08, -0.02, 0.1, 0.28, s * 0.07 - 0.025, s * 0.07 + 0.025);
      });
      K.ink('coat*0.88');
      for (const s of [-1, 1]) {
        bar(K, [0, 0.72, s * 0.2], [0.35, 0.3, s * 0.24], 0.2, 0.16);
        bar(K, [0.35, 0.32, s * 0.24], [0.02, 0.07, s * 0.24], 0.11, 0.11);
        K.slab(-0.05, 0.6, 0, 0.12, s * 0.24 - 0.07, s * 0.24 + 0.07);
        bar(K, [sh[0] - 0.05, sh[1] - 0.15, s * 0.2], [sh[0] + 0.25, sh[1] - 0.5, s * 0.2], 0.07, 0.07);
      }
      bar(K, [-0.1, 0.7, 0], [-1.2, 0.1, 0], 0.2, 0.18);
      return { len: 2.4 };
    },
  });

  /* seven birds in a skein: every wing a bone, beating; the lowest bird at y = 0 */
  INFRA.def('bird-flock', {
    group: 'fauna',
    title: 'Birds in a skein',
    place: 'side',
    z: 12,
    liveries: { grey: { coat: 0x55585c }, white: { coat: 0xe9e7df }, black: { coat: 0x1f2022 } },
    budget: 300,
    len: 14,
    clean: 1,
    build(K) {
      const wings = [];
      for (let i = 0; i < 7; i++) {
        const k = Math.ceil(i / 2),
          s = i % 2 ? 1 : -1,
          x = 5.5 - k * 2.9,
          y = 0.4 + (i % 3) * 0.25,
          z = s * k * 2.3;
        K.ink('coat').slab(x - 0.42, x + 0.36, y, y + 0.16, z - 0.09, z + 0.09, { t: [0.1, 0.02] });
        for (const w of [-1, 1]) {
          const b = K.bone('w' + i + (w > 0 ? 'r' : 'l'), [x, y + 0.1, z + w * 0.08]);
          wings.push([b, w, i]);
          K.rig(b, () => {
            K.ink('coat*0.9');
            // (a wing: seen from above and from below)
            const p = [
              [x + 0.18, y + 0.1, z + w * 0.08],
              [x - 0.25, y + 0.1, z + w * 0.08],
              [x - 0.1, y + 0.1, z + w * 1.05],
            ];
            K.tri(...p).tri(p[0], p[2], p[1]);
          });
        }
      }
      return {
        len: 14,
        pose(bones, st) {
          for (const [b, w, i] of wings) bones[b].rx = w * Math.sin((st.t || 0) * 7 + i * 0.9 + (st.phase || 0)) * 0.6;
        },
      };
    },
  });

  /* ---------- the sky ---------- */
  const sky = (name, d) => INFRA.def(name, { group: 'sky', place: 'side', z: 40, clean: 1, ...d });
  sky('sky-airliner', {
    title: 'Airliner',
    liveries: {
      blue: { tail: 0x2f5a94 },
      red: { tail: 0xa82a24 },
      green: { tail: 0x2f6e52 },
      orange: { tail: 0xd8822a },
    },
    budget: 700,
    len: 40,
    build(K) {
      const Y = 3.2;
      K.at([0, Y, 0], () => {
        K.ink(0xe9e9e4).lathe(
          [
            [-19, 0.25],
            [-15, 1.5],
            [-8, 1.95],
            [12, 1.95],
            [16.5, 1.5],
            [19, 0.3],
          ],
          10
        );
        // the windows: a dark line along each side; the flight deck's glass
        K.glass(GLASS.saloon, Y + 0.3);
        K.at([0, 0, 1.96], () => K.rect(-9, 0.3, 13, 0.62, 0));
        K.at(K.frame(0, 0, -1.96, Math.PI), () => K.rect(-13, 0.3, 9, 0.62, 0));
        K.glass(GLASS.dark, 0).slab(16.4, 17.6, 0.55, 1.1, -1.0, 1.0, { t: [0.3, 0.2], skip: '-y' });
        // the wings, swept back; the tailplane; the fin in the airline's colour
        K.ink(0xdcdcd8);
        for (const s of [-1, 1]) {
          K.at(K.frame(1, -0.9, s * 1.6, s * -0.42), () =>
            K.slab(-2.6, 2.6, -0.16, 0.16, Math.min(0, s * 16), Math.max(0, s * 16))
          );
          K.at(K.frame(-16.5, 0.5, s * 0.8, s * -0.5), () =>
            K.slab(-1.2, 1.2, -0.08, 0.08, Math.min(0, s * 5.4), Math.max(0, s * 5.4))
          );
          K.ink(0xcfd2d4).cyl([0.5 + 0, -1.95, s * 5.6], [4.4, -1.95, s * 5.6], 0.95, 0.85, 8, true);
          K.ink(0xdcdcd8);
        }
        K.ink('tail').plate(
          [
            [-18.6, 1.2],
            [-13, 1.6],
            [-17.2, 7.2],
            [-19.4, 7.2],
          ],
          -0.16,
          0.16
        );
        K.lampInk(0xff2a1a, LAMP.night, 3).slab(-0.2, 0.2, 1.95, 2.15, -0.2, 0.2);
        K.lampInk(0xffffff, LAMP.night, 3).slab(-19.3, -19.1, 0.2, 0.5, -0.15, 0.15);
      });
      return { len: 40 };
    },
  });
  sky('sky-helicopter', {
    title: 'Helicopter',
    liveries: {
      red: { body: 0xb23026 },
      blue: { body: 0x2f5a94 },
      yellow: { body: 0xe0a82a },
      white: { body: 0xe6e6e0 },
    },
    budget: 500,
    len: 15,
    build(K) {
      K.at([0, 1.7, 0], () => {
        K.ink('body').lathe(
          [
            [-2.2, 0.5],
            [-1, 1.25],
            [1.2, 1.3],
            [2.6, 0.5],
          ],
          8
        );
        K.glass(GLASS.dark, 0).slab(1.3, 2.5, -0.2, 0.9, -0.95, 0.95, { t: [0.5, 0.35] });
      });
      K.ink('body*0.9');
      bar(K, [-2, 2, 0], [-7.6, 2.5, 0], 0.4, 0.5);
      K.plate(
        [
          [-7.8, 2.2],
          [-6.8, 2.3],
          [-7.6, 4.1],
          [-8.1, 4.1],
        ],
        -0.06,
        0.06
      );
      K.ink(DARK);
      for (const s of [-1, 1]) {
        K.slab(-1.6, 2.2, 0, 0.1, s * 1.1 - 0.06, s * 1.1 + 0.06);
        for (const x of [-0.9, 1.4]) bar(K, [x, 0.1, s * 1.1], [x, 0.9, s * 0.7], 0.07, 0.07);
      }
      K.cyl([0, 3, 0], [0, 3.5, 0], 0.16, 0.12, 6, true);
      const rotor = K.bone('rotor', [0, 3.5, 0]),
        tail = K.bone('tail', [-7.8, 3.3, 0.2]);
      K.rig(rotor, () => {
        K.ink(0x35383b);
        for (let i = 0; i < 3; i++)
          K.at(K.frame(0, 3.5, 0, (i / 3) * TAU), () => K.slab(0.2, 5.6, 0, 0.05, -0.16, 0.16));
      });
      K.rig(tail, () =>
        K.ink(0x35383b).slab(-7.85, -7.75, 2.4, 4.2, 0.18, 0.24).slab(-8.7, -6.9, 3.25, 3.35, 0.18, 0.24)
      );
      return {
        len: 15,
        pose(bones, st) {
          bones[rotor].ry = (st.t || 0) * 26;
          bones[tail].rz = (st.t || 0) * 40;
        },
      };
    },
  });
  sky('sky-balloon', {
    title: 'Hot-air balloon',
    liveries: {
      red: { a: 0xc8382a, b: 0xf0d24a },
      blue: { a: 0x2f6aa8, b: 0xe9e7df },
      green: { a: 0x3f8a52, b: 0xe0a82a },
      rainbow: { a: 0xd8622a, b: 0x7a4a9a },
    },
    budget: 500,
    len: 18,
    build(K) {
      // the envelope in bands of its two colours; the basket under it on its lines
      const P = [
        [0.9, 3.2],
        [3.6, 7],
        [7.2, 12.5],
        [8.6, 17],
        [8.2, 21],
        [6, 24.5],
        [2.4, 26.4],
        [0.2, 26.8],
      ];
      for (let k = 0; k < P.length - 1; k++)
        B.turned(
          K,
          0,
          0,
          P[k][1],
          [
            [P[k][0], 0],
            [P[k + 1][0], P[k + 1][1] - P[k][1]],
          ],
          12,
          k % 2 ? 'b' : 'a',
          { caps: k === P.length - 2 ? 'both' : 'none' }
        );
      K.ink(0x8a6a44).slab(-0.75, 0.75, 0, 1.2, -0.75, 0.75);
      K.ink(DARK);
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) bar(K, [sx * 0.7, 1.2, sz * 0.7], [sx * 0.85, 3.3, sz * 0.85], 0.04, 0.04);
      K.lampInk(0xffb04a, LAMP.night, 2).slab(-0.2, 0.2, 2.5, 2.9, -0.2, 0.2);
      return { len: 18 };
    },
  });

  return { KINDS, beast };
})();
