'use strict';
/* What grows (MODELS.md §6, "Vegetation"), and what a garden is fenced with — the land kit's first part. Every
   species is a thing in the register (`tree-<species>`, group `flora`): two shapes (variants `a`, `b`), a few
   greens (liveries: the slot `leaf`; an oak's also autumn and blossom), a hundred or two triangles, its foot at
   the origin. They are made to stand by the thousand: `KIT.instances`, turned and scaled a little each (js/city.js
   plants them along a town's streets and in its gardens; the land of stage 4 will take them for its woods in
   place of js/land.js's two shapes).
   `town-fence` (4 m of a fence: a garden's pickets, boards, wall, hedge or rails; `panel`: the concrete fence
   between a town and the railway), `town-garden` (a plot of beds)
   and `town-cross` (10 m of a side street, stretched to fit between two streets) are what a town's plots are
   dressed with. */
const FLORA = (() => {
  const B = BUILD,
    { bar } = INFRA,
    TAU = Math.PI * 2,
    BARK = 0x5b4432,
    GREENS = { green: 0x4f8a34, dark: 0x356b2a, light: 0x79a83e },
    SPECIES = [];
  /* a crown: a round body about the upright through (x, z) from y, `pts` [[radius, dy], …] */
  const crown = (K, x, z, y, pts, n = 7, col = 'leaf', turn = 0) => {
    // (foliage: the kit's material lays the leaves' clumps on it)
    K.leaf(col);
    return B.turned(K, x, z, y, pts, n, null, { caps: 'both', turn });
  };
  const blob = (K, x, y, z, r, h, col = 'leaf', n = 6) =>
    crown(
      K,
      x,
      z,
      y,
      [
        [r * 0.45, 0],
        [r, h * 0.32],
        [r * 0.88, h * 0.66],
        [r * 0.3, h],
      ],
      n,
      col,
      x + z
    );
  const trunk = (K, h, r = 0.18, col = BARK, x = 0, z = 0) =>
    K.ink(col).cyl([x, 0, z], [x, h, z], r, r * 0.7, 5, false);
  /* a tree that has shed its leaves: a trunk h high, boughs that fork from it, twigs at their ends */
  function bare(K, h, col = BARK, spread = 0.5, r = 0.2) {
    K.ink(col).cyl([0, 0, 0], [0, h * 0.55, 0], r, r * 0.6, 5, false);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.4,
        y0 = h * (0.3 + 0.08 * i),
        p = [Math.cos(a) * h * spread * 0.5, y0 + h * 0.3, Math.sin(a) * h * spread * 0.5],
        q = [p[0] * 1.5, Math.min(h, p[1] + h * 0.2), p[2] * 1.5];
      bar(K, [0, y0, 0], p, r * 0.5, r * 0.5);
      bar(K, p, q, r * 0.28, r * 0.28);
      bar(K, p, [p[0] * 0.7 + p[2] * 0.3, p[1] + h * 0.22, p[2] * 0.7 - p[0] * 0.3], r * 0.25, r * 0.25);
    }
    bar(K, [0, h * 0.5, 0], [0.1, h, -0.1], r * 0.4, r * 0.4);
  }
  /* o: { autumn: its leaves' colour in autumn (a tree that turns), bare: (K) → the tree without them (a third
     variant, `bare`: winter) }; every species has the livery `snow` */
  function species(name, title, len, liveries, build, o = {}) {
    liveries = { ...liveries, ...(o.autumn ? { autumn: o.autumn } : {}), snow: o.snow ?? 0xdfe6e6 };
    SPECIES.push(name);
    INFRA.def('tree-' + name, {
      group: 'flora',
      title,
      place: 'side',
      z: 14,
      variants: o.bare ? ['a', 'b', 'bare'] : ['a', 'b'],
      liveries: Object.fromEntries(Object.entries(liveries).map(([k, c]) => [k, { leaf: c }])),
      budget: 420,
      len,
      clean: 2, // (2: it sways — the kit's material)
      build: (K, v) => {
        if (v.variant === 'bare') o.bare(K);
        else build(K, v.variant === 'b');
        return { len };
      },
    });
  }

  // a spruce: tiers of dark cones; b: taller and slimmer
  species(
    'spruce',
    'Spruce',
    6,
    { dark: 0x2f5f2c, green: 0x3b6f33, blue: 0x3a6a4a },
    (K, b) => {
      const h = b ? 15 : 11,
        r = b ? 2.3 : 2.8,
        n = b ? 5 : 4;
      trunk(K, 2.2, 0.2);
      for (let i = 0; i < n; i++) {
        const t = i / n,
          y = 1.6 + t * (h - 3.4),
          rr = r * (1 - t * 0.72);
        crown(
          K,
          0,
          0,
          y,
          [
            [rr, 0],
            [rr * 0.55, (h - 1.6) / n],
            [0.06, ((h - 1.6) / n) * (i === n - 1 ? 1.9 : 1.5)],
          ],
          7,
          i % 2 ? 'leaf*0.9' : 'leaf',
          i * 0.4
        );
      }
    },
    { snow: 0xc9d8d2 }
  );
  // a pine: a long bare trunk, its crown high up in two or three flat clouds
  species(
    'pine',
    'Pine',
    7,
    { green: 0x4a7a3a, dark: 0x3a6a34, grey: 0x5a8050 },
    (K, b) => {
      const h = b ? 16 : 12;
      trunk(K, h - 2, 0.26, 0x8a5a3a);
      blob(K, 0, h - 4.4, 0, 3.1, 3);
      blob(K, b ? 1.2 : -0.9, h - 2.6, 0.5, 2.2, 2.6, 'leaf*0.92');
      if (b) {
        bar(K.ink(0x8a5a3a), [0, h - 7, 0], [-2.4, h - 5.6, 0.6], 0.14, 0.14);
        blob(K, -2.6, h - 6.2, 0.7, 1.7, 1.9, 'leaf*0.95');
      }
    },
    { snow: 0xc9d8d2 }
  );
  // a birch: a white trunk, a light crown that hangs
  species(
    'birch',
    'Birch',
    5,
    { light: 0x86b04a, green: 0x6a9c3c, fresh: 0x9ab84c },
    (K, b) => {
      const h = b ? 13 : 10;
      trunk(K, h * 0.7, 0.14, 0xe6e2d6);
      K.ink(0x2a2a28);
      for (const y of [1.1, 2.3, 3.2]) K.slab(-0.15, 0.15, y, y + 0.12, -0.15, 0.15);
      crown(
        K,
        0,
        0,
        h * 0.3,
        [
          [0.9, 0],
          [2.1, h * 0.2],
          [1.8, h * 0.45],
          [0.4, h * 0.7],
        ],
        7
      );
      if (b) blob(K, 1.1, h * 0.28, -0.4, 1.4, 3.2, 'leaf*0.93');
    },
    { autumn: 0xd2ac34, bare: K => bare(K, 11, 0xe6e2d6, 0.28, 0.14) }
  );
  // an oak (any broad-leaved tree): a short trunk, a wide crown in two or three clouds
  species(
    'oak',
    'Broad-leaved tree',
    9,
    { ...GREENS, blossom: 0xf0b8c8 },
    (K, b) => {
      const h = b ? 12 : 9;
      trunk(K, h * 0.42, 0.3);
      blob(K, 0, h * 0.3, 0, 3.6, h * 0.62);
      blob(K, 1.9, h * 0.26, 1.2, 2.5, h * 0.48, 'leaf*0.92');
      blob(K, -1.8, h * 0.3, -1.0, 2.3, h * 0.44, 'leaf*1.06');
      if (b) blob(K, 0.3, h * 0.66, -0.4, 2.4, h * 0.36, 'leaf*1.04');
    },
    { autumn: 0xc9862e, bare: K => bare(K, 10, BARK, 0.55, 0.3) }
  );
  // a poplar: a column
  species(
    'poplar',
    'Poplar',
    4,
    { green: 0x5a8f3a, dark: 0x46793a, light: 0x7aa544 },
    (K, b) => {
      const h = b ? 19 : 14;
      trunk(K, 2, 0.22);
      crown(
        K,
        0,
        0,
        1.4,
        [
          [0.7, 0],
          [1.5, h * 0.25],
          [1.3, h * 0.6],
          [0.25, h - 1.4],
        ],
        7
      );
    },
    { autumn: 0xd6b23a, bare: K => bare(K, 16, BARK, 0.16, 0.22) }
  );
  // a cypress: a dark spindle
  species('cypress', 'Cypress', 3, { dark: 0x2c4f2c, green: 0x355c30, olive: 0x4a6238 }, (K, b) => {
    const h = b ? 14 : 10;
    trunk(K, 1, 0.16);
    crown(
      K,
      0,
      0,
      0.6,
      [
        [0.5, 0],
        [1.05, h * 0.22],
        [0.8, h * 0.62],
        [0.1, h - 0.6],
      ],
      6
    );
  });
  // a palm: a trunk that leans, a head of fronds
  species('palm', 'Palm', 8, { green: 0x4f8f3c, dark: 0x3f7a38, dry: 0x8a9a48 }, (K, b) => {
    const h = b ? 12 : 8.5,
      lean = b ? 1.3 : 0.6;
    K.ink(0x8c7a5a).tube(
      [
        [0, 0.02, 0],
        [0, 0.5, 0],
        [lean * 0.25, h * 0.35, 0],
        [lean * 0.7, h * 0.75, 0],
        [lean, h, 0],
      ],
      0.19,
      5
    );
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + (b ? 0.3 : 0),
        droop = i % 2 ? 0.42 : 0.2;
      K.at(K.frame(lean, h, 0, a, -droop), () => {
        K.leaf(i % 2 ? 'leaf*0.9' : 'leaf').slab(0.1, 2.2, -0.04, 0.04, -0.42, 0.42, { t: [0, 0.12] });
        K.at(K.frame(2.2, 0, 0, 0, -0.55), () => K.slab(0, 1.9, -0.04, 0.04, -0.4, 0.4, { t: [0, 0.3] }));
      });
    }
    K.ink(0x6a5a3a).cyl([lean, h - 0.5, 0], [lean, h + 0.1, 0], 0.32, 0.2, 6, true);
  });
  // an acacia: a forked trunk under a flat umbrella
  species('acacia', 'Acacia', 10, { green: 0x6a8f3a, dry: 0x8a9440, dark: 0x4f7a34 }, (K, b) => {
    const h = b ? 8 : 6;
    K.ink(0x6a5540);
    K.cyl([0, 0, 0], [0, 0.4, 0], 0.24, 0.22, 5, false);
    bar(K, [0, 0.3, 0], [0.3, h * 0.5, 0], 0.3, 0.3);
    for (const [x, z] of [
      [2.2, 0.6],
      [-1.8, 1],
      [0.2, -2],
    ])
      bar(K, [0.3, h * 0.45, 0], [x, h * 0.86, z], 0.16, 0.16);
    crown(
      K,
      0.2,
      0,
      h * 0.8,
      [
        [2.4, 0],
        [4.6, h * 0.1],
        [3.8, h * 0.2],
        [0.8, h * 0.26],
      ],
      8
    );
    if (b) blob(K, -2.6, h * 0.74, 1.4, 2.2, h * 0.2, 'leaf*0.94', 7);
  });
  // bamboo: a clump of canes
  species('bamboo', 'Bamboo', 4, { green: 0x6f9c3e, light: 0x8ab04a, dark: 0x557f38 }, (K, b) => {
    const n = b ? 8 : 6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU,
        r = 0.5 + (i % 3) * 0.35,
        h = 6 + ((i * 7) % 5) * 0.9,
        x = r * Math.cos(a),
        z = r * Math.sin(a);
      K.ink(0x9aa85a);
      bar(K, [x, 0.1, z], [x * 1.5, h * 0.6, z * 1.5], 0.09, 0.09);
      blob(K, x * 1.6, h * 0.5, z * 1.6, 0.8, h * 0.5, i % 2 ? 'leaf*0.92' : 'leaf', 5);
    }
  });
  // a shrub: boughs of unequal height that lean out of one another (one round body looked like a sweet: v=130)
  species('shrub', 'Shrub', 3, { green: 0x567a38, dark: 0x3f602e, light: 0x748c46, dry: 0x958a54 }, (K, b) => {
    blob(K, -0.15, 0.05, 0, 0.85, 1.35, 'leaf', 7);
    blob(K, 0.7, 0, 0.3, 0.7, 0.95, 'leaf*0.9', 6);
    blob(K, -0.8, 0, 0.35, 0.55, 0.7, 'leaf*1.08', 6);
    if (b) {
      blob(K, 0.25, 0, -0.55, 0.75, 1.6, 'leaf*0.86', 6);
      blob(K, 1.3, 0, 0.05, 0.45, 0.55, 'leaf*1.05', 5);
    }
  });
  /* What stands low before the camera in open country (js/biome.js `low`): blades from one root, `n` of them, h high, out
     by `out` of it; `sag`: their tips hang */
  const fan = (K, n, h, out, w, sag = 0, seed = 1) => {
    const r = seeded(seed * 97 + n);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + r() * 0.8,
        l = h * (0.65 + 0.35 * r()),
        o = out * h * (0.35 + 0.65 * r()),
        c = Math.cos(a),
        s = Math.sin(a),
        p = [c * o * 0.4, l * (0.62 + 0.2 * sag), s * o * 0.4];
      K.ink(i % 3 ? 'leaf' : 'leaf*0.84');
      // (a leaning blade's foot is cut aslant: it begins its own width over the ground)
      K.cyl([c * 0.05, w, s * 0.05], p, w, w * 0.8, 3, false);
      K.cyl(p, [c * o, l * (1 - 0.55 * sag), s * o], w * 0.8, 0.004, 3, false);
    }
  };
  // a tussock of steppe grass
  species('tussock', 'Tussock', 1.4, { green: 0xa0a45c, pale: 0xc6b878, straw: 0xbba662, dry: 0xc6ae6c }, (K, b) => {
    fan(K, b ? 22 : 16, b ? 1.05 : 0.8, 0.6, 0.045, 0.15, b ? 3 : 1);
  });
  // a fern, a broad-leaved herb: of woods and wet lands
  species('fern', 'Fern', 2, { green: 0x4f7f38, dark: 0x3d6a30, light: 0x6c9544, dry: 0x8d7a44 }, (K, b) => {
    fan(K, b ? 13 : 10, b ? 0.95 : 0.75, 1.15, 0.075, 0.75, b ? 5 : 2);
  });
  // an agave, an aloe
  species('agave', 'Agave', 1.8, { grey: 0x7f977c, green: 0x6c8a5a, blue: 0x7c9690, dry: 0x958f64 }, (K, b) => {
    fan(K, b ? 14 : 11, b ? 1.1 : 0.85, 0.9, 0.1, 0, b ? 7 : 4);
  });
  // heather, sage: a low cushion
  species('heather', 'Heather', 1.8, { purple: 0x86567a, rose: 0x9a6a84, brown: 0x6e5a44, dry: 0x7e6a4c }, (K, b) => {
    blob(K, 0, 0, 0, 0.7, 0.55, 'leaf', 7);
    blob(K, 0.65, 0, 0.2, 0.5, 0.42, 'leaf*0.9', 6);
    if (b) blob(K, -0.6, 0, 0.25, 0.55, 0.45, 'leaf*1.1', 6);
  });
  // sagebrush, saltwort: many short stiff twigs from one root, grey-green (round it looked like a stone)
  species('sage', 'Sagebrush', 1.6, { grey: 0xa2aa82, pale: 0xb4b790, olive: 0x8b9562, dry: 0xb0a474 }, (K, b) => {
    fan(K, b ? 24 : 18, b ? 0.8 : 0.62, 0.95, 0.06, 0, b ? 9 : 6);
    fan(K, 8, b ? 0.95 : 0.75, 0.35, 0.05, 0, b ? 10 : 8);
  });
  // flowers of a meadow: thin stems, their heads in the livery's colour
  species(
    'flower',
    'Meadow flowers',
    1.4,
    { yellow: 0xd8b63a, white: 0xdedccb, violet: 0x8470b4, dry: 0xa8935a },
    (K, b) => {
      const r = seeded(b ? 31 : 13);
      for (let i = 0; i < (b ? 12 : 9); i++) {
        const x = (r() - 0.5) * 1.1,
          z = (r() - 0.5) * 1.1,
          h = 0.4 + r() * 0.4;
        K.ink(0x5f7d3a).cyl([x, 0.02, z], [x * 1.15, h, z * 1.15], 0.018, 0.014, 3, false);
        K.ink('leaf').cyl([x * 1.15, h - 0.03, z * 1.15], [x * 1.15, h + 0.05, z * 1.15], 0.075, 0.05, 5, true);
      }
    }
  );

  // a cactus of the American deserts: a ribbed column, arms bent upward
  species('cactus', 'Cactus', 2, { green: 0x5e7a42, dark: 0x4c6a3a, light: 0x748a50 }, (K, b) => {
    const h = b ? 5.5 : 4,
      arm = (s, y, top, z = 0) => {
        bar(K, [0, y, 0], [s * 0.85, y + 0.12, z], 0.34, 0.34);
        K.cyl([s * 0.85, y, z], [s * 0.85, top, z], 0.19, 0.15, 6, true);
      };
    K.ink('leaf').cyl([0, 0, 0], [0, h, 0], 0.27, 0.2, 7, true);
    arm(1, h * 0.42, h * 0.8, 0.15);
    if (b) arm(-1, h * 0.52, h * 0.88, -0.1);
  });
  /* How a tree stands on a day where the land is P (js/clime.js), by two chances of its own → { variant, livery }: in
     leaf, turned, bare, under snow, parched */
  function wear(sp, P, u, v) {
    const d = INFRA.DEFS['tree-' + sp],
      S = P.S,
      lv = Object.keys(d.liveries),
      out = { variant: v < 0.5 ? 'a' : 'b', livery: lv[Math.floor(u * Math.min(3, lv.length))] },
      w = (u * 7.31 + v * 3.17) % 1;
    if (d.variants.includes('bare')) {
      // (the savanna's stand bare in the dry season)
      if (w < (sp === 'baobab' ? S.dry * 0.9 : S.bare)) out.variant = 'bare';
      else if (d.liveries.autumn && w < S.turn) out.livery = 'autumn';
    } else if (
      S.snow > 0.35 &&
      w < S.snow &&
      !['palm', 'bamboo', 'acacia', 'cactus', 'olive', 'date', 'eucalyptus'].includes(sp)
    )
      out.livery = 'snow';
    else if (d.liveries.dry && w < Math.max(S.dry, P.bare, sp === 'shrub' ? S.bare * 0.8 : 0)) out.livery = 'dry';
    return out;
  }

  // a boulder or a few: what lies about where little grows
  // a baobab: a trunk like a barrel, a few boughs with tufts at their ends (its leaves fall in the dry season)
  const boughs = (K, h, leaves) => {
    K.ink(0x94826c);
    B.turned(
      K,
      0,
      0,
      0,
      [
        [1.9, 0],
        [1.55, h * 0.12],
        [1.6, h * 0.45],
        [1.05, h * 0.66],
        [0.5, h * 0.74],
      ],
      9,
      null,
      { caps: 'both' }
    );
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.3,
        r = 2.6 + (i % 3) * 0.8,
        y = h * (0.86 + 0.05 * (i % 3)),
        p = [Math.cos(a) * r, y, Math.sin(a) * r];
      K.ink(0x94826c);
      bar(K, [Math.cos(a) * 0.5, h * 0.62, Math.sin(a) * 0.5], p, 0.42, 0.42);
      if (leaves) {
        blob(K, p[0] * 1.15, y - 0.1, p[2] * 1.15, 1.6, 1.3, i % 2 ? 'leaf' : 'leaf*0.92', 5);
        continue;
      }
      bar(K, p, [p[0] * 1.35, y + 0.5, p[2] * 1.35], 0.2, 0.2);
      bar(K, p, [p[0] * 1.1 - p[2] * 0.2, y + 0.9, p[2] * 1.1 + p[0] * 0.2], 0.18, 0.18);
    }
  };
  species(
    'baobab',
    'Baobab',
    10,
    { green: 0x6f8f3c, dark: 0x587a34, light: 0x86a048 },
    (K, b) => boughs(K, b ? 13 : 10, true),
    { bare: K => boughs(K, 12, false) }
  );
  // an olive tree: a short twisted trunk, a crown of grey-green clouds
  species('olive', 'Olive tree', 6, { green: 0x7f8f62, dark: 0x6d7f56, light: 0x909c70 }, (K, b) => {
    K.ink(0x7a6a55);
    bar(K, [0, 0.1, 0], [0.25, 0.9, 0.1], 0.5, 0.5);
    bar(K, [0.25, 0.9, 0.1], [-0.6, 1.9, 0], 0.28, 0.28);
    bar(K, [0.25, 0.9, 0.1], [0.9, 1.9, -0.2], 0.28, 0.28);
    blob(K, -0.8, 1.4, 0.2, 1.5, 1.9);
    blob(K, 0.9, 1.5, -0.3, 1.6, 2.1, 'leaf*0.92');
    if (b) blob(K, 0.1, 2.3, 0.3, 1.3, 1.6, 'leaf*1.06');
  });
  // a date palm: a straight rough trunk, a full round head
  species('date', 'Date palm', 8, { green: 0x5f8348, dark: 0x4d723e, dry: 0x7f8a4c }, (K, b) => {
    const h = b ? 12.5 : 9;
    K.ink(0x7a6246).cyl([0, 0.02, 0], [0.15, h, 0], 0.32, 0.24, 7, false);
    K.ink(0xb9853a).cyl([0.15, h - 1.1, 0], [0.15, h - 0.3, 0], 0.62, 0.34, 7, true);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU,
        up = i % 3 === 0 ? 0.75 : i % 3 === 1 ? 0.25 : -0.3;
      K.at(K.frame(0.15, h, 0, a, up), () => {
        K.leaf(i % 2 ? 'leaf*0.9' : 'leaf').slab(0.1, 2.1, -0.03, 0.03, -0.32, 0.32, { t: [0, 0.1] });
        K.at(K.frame(2.1, 0, 0, 0, -0.7), () => K.slab(0, 1.8, -0.03, 0.03, -0.3, 0.3, { t: [0, 0.24] }));
      });
    }
  });
  // a gum tree: a pale bare trunk that forks, thin clouds of leaves high up
  species('eucalyptus', 'Eucalyptus', 8, { green: 0x6f8a55, dark: 0x5c7a4a, grey: 0x84957a }, (K, b) => {
    const h = b ? 15 : 11;
    K.ink(0xcfc4b0);
    K.cyl([0, 0.02, 0], [0.2, h * 0.45, 0], 0.3, 0.22, 6, false);
    bar(K, [0.2, h * 0.43, 0], [1.6, h * 0.78, 0.4], 0.26, 0.26);
    bar(K, [0.2, h * 0.43, 0], [-1.4, h * 0.72, -0.3], 0.24, 0.24);
    bar(K, [0.2, h * 0.43, 0], [0.1, h * 0.86, -0.6], 0.2, 0.2);
    blob(K, 1.9, h * 0.68, 0.5, 2, h * 0.2);
    blob(K, -1.7, h * 0.62, -0.4, 1.8, h * 0.18, 'leaf*0.92');
    blob(K, 0.1, h * 0.78, -0.7, 1.9, h * 0.22, 'leaf*1.05');
  });

  INFRA.def('land-rock', {
    group: 'flora',
    title: 'Boulders',
    under: 0.2,
    place: 'side',
    z: 14,
    variants: ['a', 'b'],
    liveries: { grey: { stone: 0x8a857c }, sand: { stone: 0xb09068 }, red: { stone: 0xa06a4a } },
    budget: 160,
    len: 5,
    clean: 1,
    build(K, o) {
      const rock = (x, z, r, h, t) =>
        B.turned(
          K,
          x,
          z,
          -0.2,
          [
            [r, 0],
            [r * 1.05, h * 0.35],
            [r * 0.7, h * 0.8],
            [r * 0.25, h],
          ],
          5,
          null,
          { caps: 'both', turn: t }
        );
      K.ink('stone');
      if (o.variant === 'b') {
        rock(0, 0, 1.5, 1.7, 0.4);
        rock(1.9, 0.8, 0.8, 0.8, 1.2);
        rock(-1.7, 0.9, 0.5, 0.5, 2);
      } else rock(0, 0, 0.8, 0.8, 0.9);
      return { len: 5 };
    },
  });

  /* 4 m of a garden's fence along x (z = 0 its line): what it is, by the variant */
  INFRA.def('town-fence', {
    group: 'flora',
    title: 'Garden fence, 4 m',
    place: 'side',
    z: 14,
    variants: ['picket', 'board', 'wall', 'hedge', 'rail', 'panel', 'clay'],
    len: 4,
    budget: 260,
    clean: 1,
    build(K, o) {
      const v = o.variant;
      if (v === 'picket') {
        // (the pickets are drawn: ribs on one board — a fence stands by the hundred in a village)
        K.ribs(0xe8e6dc, 0.3, RIB.x, 1).slab(-2, 2, 0.1, 1.1, -0.02, 0.02, { skip: '-y' });
        K.ink(0xd9d6cc);
        for (const x of [-1.95, 1.95]) K.slab(x - 0.05, x + 0.05, 0, 1.2, -0.05, 0.05, { skip: '-y' });
      } else if (v === 'board') {
        K.ribs(0x7a6248, 0.16, RIB.x, 0.5).slab(-2, 2, 0.05, 1.7, -0.03, 0.03, { skip: '-y' });
        K.ink(0x5a4634);
        for (const x of [-1.95, 0, 1.95]) K.slab(x - 0.07, x + 0.07, 0, 1.8, -0.09, -0.03, { skip: '-y' });
      } else if (v === 'wall') {
        K.ink(0xd9d2c0).slab(-2, 2, 0, 1.5, -0.14, 0.14, { skip: '-y' });
        K.ink(0xa8644a).slab(-2, 2, 1.5, 1.62, -0.2, 0.2);
      } else if (v === 'panel') {
        // the railway's own: panels of concrete between posts, 2.4 m high
        K.ribs(0xb4b1a6, 0.5, RIB.y, 0.35).slab(-2, 2, 0.15, 2.3, -0.05, 0.05, { skip: '-y' });
        K.ink(0x9a978c);
        for (const x of [-1.93, 1.93]) K.slab(x - 0.09, x + 0.09, 0, 2.45, -0.09, 0.09, { skip: '-y' });
        K.slab(-2, 2, 0, 0.18, -0.07, 0.07, { skip: '-y' });
      } else if (v === 'hedge') {
        K.ink(0x3f6f30).slab(-2, 2, 0, 1.3, -0.4, 0.4, { t: [0, 0.12], skip: '-y' });
      } else if (v === 'clay') {
        // of beaten clay, in courses, its top rounded off
        K.ribs(0xcdb084, 0.55, RIB.y, 0.3).slab(-2, 2, 0, 1.7, -0.2, 0.2, { t: [0, 0.02], skip: '-y+y' });
        K.ink(0xbf9f72).slab(-2, 2, 1.7, 1.85, -0.18, 0.18, { t: [0, 0.12], skip: '-y' });
      } else {
        K.ink(0x6a5540);
        for (const x of [-1.9, 0, 1.9]) K.slab(x - 0.07, x + 0.07, 0, 1.2, -0.07, 0.07, { skip: '-y' });
        for (const y of [0.45, 0.95]) K.slab(-2, 2, y, y + 0.09, -0.03, 0.03);
      }
      return { len: 4 };
    },
  });
  /* a plot of garden beds, 8 m by 10 */
  INFRA.def('town-garden', {
    group: 'flora',
    title: 'Garden plot',
    place: 'side',
    z: 14,
    variants: ['beds', 'crop'],
    len: 8,
    budget: 120,
    clean: 1,
    build(K, o) {
      const crop = o.variant === 'crop';
      K.ribs(crop ? 0x7f9a3c : 0x5f4a34, crop ? 0.7 : 1.1, RIB.x, 0.9).slab(-4, 4, 0, 0.14, -5, 5, { skip: '-y' });
      if (!crop) {
        // (a crop: in winter it is under the snow, its sides too)
        K.crop(0x4f8a34, 0, 0.36, 0.6);
        for (const x of [-2.75, -0.55, 1.65]) K.slab(x, x + 0.5, 0.14, 0.5, -4.4, 4.4, { t: [0.1, 0.2] });
      }
      return { len: 8 };
    },
  });
  /* a piece of a park, 25 m by 18 (z = 0 its middle), laid one behind another down the way to a landmark: the
     walk — gravel between borders of flowers, benches, lamps —, the same with a round basin, or lawn alone */
  INFRA.def('town-park', {
    group: 'flora',
    title: 'Park, 25 m',
    place: 'side',
    z: 18,
    variants: ['walk', 'basin', 'lawn'],
    len: 25,
    budget: 700,
    clean: 1,
    build(K, o) {
      const v = o.variant;
      K.ink(0x6d9a45).slab(-12.5, 12.5, 0, 0.1, -9, 9, { skip: '-y' });
      if (v === 'lawn') {
        K.ink(0x5a8a3a).slab(-12.5, 12.5, 0.1, 0.12, -3, 3, { skip: '-y' });
        return { len: 25 };
      }
      K.ink(0xcbb994).slab(-3, 3, 0, 0.16, -9, 9, { skip: '-y' });
      if (v === 'basin') {
        K.ink(0xcbb994).cyl([0, 0, 0], [0, 0.18, 0], 7.4, 7.4, 20, true);
        K.ink(0xb9b4a8).cyl([0, 0, 0], [0, 0.65, 0], 4.6, 4.6, 20, true);
        K.ink(0x5f8f9e).cyl([0, 0.6, 0], [0, 0.68, 0], 4.1, 4.1, 20, true);
        K.ink(0xb9b4a8).cyl([0, 0.6, 0], [0, 1.7, 0], 0.5, 0.3, 8, false);
        K.cyl([0, 1.6, 0], [0, 1.9, 0], 0.5, 1.3, 10, true);
      }
      for (const s of [-1, 1]) {
        const cols = [0xc8414b, 0xe6b93a, 0xd985b5];
        for (let i = 0; i < 3; i++)
          if (v === 'walk' || i !== 1)
            K.ink(cols[(i + (s > 0 ? 1 : 0)) % 3]).slab(s * 4.6 - 0.8, s * 4.6 + 0.8, 0.1, 0.42, i * 6 - 8, i * 6 - 4, {
              skip: '-y',
              t: [0.12, 0.12],
            });
        // a clipped hedge at the lawn's edge, a lamp
        K.ink(0x3f6b33).slab(s * 11.6 - 0.5, s * 11.6 + 0.5, 0.1, 1.1, -8.6, 8.6, { skip: '-y' });
        BUILD.lamp(K, s * 3.4, s * 8, 0.1, 'lantern');
        // a bench toward the walk
        if (v === 'walk') {
          K.ink(0x7a5a3a).slab(s * 3.7 - 0.25, s * 3.7 + 0.25, 0.42, 0.5, -s * 3 - 1, -s * 3 + 1);
          K.slab(s * 3.98 - 0.04, s * 3.98 + 0.04, 0.5, 0.95, -s * 3 - 1, -s * 3 + 1);
          K.ink(0x33363a).slab(s * 3.7 - 0.2, s * 3.7 + 0.2, 0.1, 0.42, -s * 3 - 0.8, -s * 3 - 0.7);
          K.slab(s * 3.7 - 0.2, s * 3.7 + 0.2, 0.1, 0.42, -s * 3 + 0.7, -s * 3 + 0.8);
        }
      }
      return { len: 25 };
    },
  });
  /* 10 m of a side street along x (z = 0 its middle): the generator turns it across and stretches it between two
     streets */
  INFRA.def('town-cross', {
    group: 'town',
    title: 'Side street, 10 m',
    place: 'side',
    z: 16,
    len: 10,
    budget: 120,
    clean: 1,
    build(K) {
      K.road(0x4a4b4d).slab(-5, 5, 0, 0.07, -3.4, 3.4, { skip: '-y-x+x' });
      for (const s of [-1, 1]) {
        const z0 = s < 0 ? -5.5 : 3.4;
        K.ink(0x9a988f).slab(-5, 5, 0, 0.2, z0, z0 + 2.1, { skip: '-y-x+x' });
      }
      return { len: 10 };
    },
  });

  /* where a street can go no further: a round place to turn over its pavements, posts across its end (x = 0 its middle,
     +x: what it cannot go on to) */
  INFRA.def('town-turn', {
    group: 'town',
    title: 'Turning place',
    place: 'side',
    z: 16,
    len: 11,
    budget: 200,
    clean: 1,
    build(K) {
      K.road(0x4a4b4d).cyl([0, 0, 0], [0, 0.215, 0], 5.45, 5.45, 20, true);
      for (let i = -2; i <= 2; i++) {
        const a = i * 0.42,
          [x, z] = [5.1 * Math.cos(a), 5.1 * Math.sin(a)];
        K.ink(0xe6e4dc).slab(x - 0.09, x + 0.09, 0.2, 1, z - 0.09, z + 0.09, { skip: '-y' });
        K.ink(0xb23026).slab(x - 0.095, x + 0.095, 0.7, 0.86, z - 0.095, z + 0.095, { skip: '-y' });
      }
      return { len: 11 };
    },
  });
  /* where a side street comes out on a street: its asphalt goes on over the pavement (`kerb`, let down a little to
     each side) or over a country road's verge (`verge`) into the roadway, so that nothing parts the two. Laid like
     the side street, its end at x = 0, the other road ahead (+x) */
  INFRA.def('town-mouth', {
    group: 'town',
    title: 'Side street, its mouth',
    place: 'side',
    z: 16,
    variants: ['kerb', 'verge'],
    len: 4,
    budget: 30,
    clean: 1,
    build(K, o) {
      const way = o.variant === 'kerb' ? [[-0.7, 0.075], [0, 0.215], [2.1, 0.215], [2.9, 0.085]] : [[-0.3, 0.1], [1.9, 0.1]]; // prettier-ignore
      K.road(0x4a4b4d);
      for (let i = 1; i < way.length; i++) {
        const [[x0, y0], [x1, y1]] = [way[i - 1], way[i]],
          l = Math.hypot(x1 - x0, y1 - y0);
        K.quadO([x0, y0, -3.4], [x1, y1, -3.4], [x1, y1, 3.4], [x0, y0, 3.4], [(y0 - y1) / l, (x1 - x0) / l, 0]);
      }
      return { len: 4 };
    },
  });

  /* A field, 50 m along the line and 50 m back (its front at z = 0): what grows in it by the variant — the rows
     run away from the line, so that they open and close as the train passes. Wheat ripe and green, maize, rape in
     flower, stubble, ploughed earth; a vineyard on its wires; a paddy under water between its bunds; a meadow
     with its hay in bales */
  INFRA.def('field', {
    group: 'field',
    title: 'Field, 50 m',
    place: 'side',
    z: 14,
    variants: [
      'wheat',
      'green',
      'maize',
      'rape',
      'stubble',
      'ploughed',
      'vineyard',
      'paddy',
      'hay',
      'tea',
      'coffee',
      'cane',
      'cotton',
    ],
    len: 50,
    budget: 950,
    clean: 1,
    build(K, o) {
      const v = o.variant,
        // (h: its height; rows `pitch` apart, `deep` to the earth between them — the shader's: KIT.crop)
        crop = (col, h, pitch, deep, ragged) =>
          K.crop(col, pitch, deep, ragged).slab(-25, 25, 0, h, -50, 0, { skip: '-y' });
      if (v === 'wheat') crop(0xdcbb60, 0.9, 0.5, 0.34, 1);
      else if (v === 'green') crop(0x74a03e, 0.5, 0.7, 0.4, 0.9);
      else if (v === 'maize') crop(0x568f38, 2.3, 1.1, 1.3, 0.9);
      else if (v === 'rape') crop(0xecd22e, 1.2, 0, 0.7, 1);
      else if (v === 'stubble') crop(0xc2a464, 0.18, 0.6, 0.16, 0.6);
      else if (v === 'ploughed') crop(0x67503c, 0.3, 1.1, 0.34, 0.5);
      // (clipped hedges to the waist; bushes in rows, darker, taller; a wall of canes)
      else if (v === 'tea') crop(0x4a8a34, 0.95, 1.5, 0.75, 0.35);
      else if (v === 'coffee') crop(0x35602c, 1.7, 2.6, 1.5, 0.8);
      else if (v === 'cane') crop(0x9db552, 2.7, 1.3, 0.8, 1);
      else if (v === 'cotton') {
        // in the boll: white rows over what is left of the leaves
        crop(0x86814a, 0.7, 1.2, 0.35, 1);
        K.crop(0xf4eed8, 0, 0.35, 1);
        for (let x = -24.4; x < 24.7; x += 1.2)
          K.quadO(
            [x - 0.33, 0.74, -49.8],
            [x + 0.33, 0.74, -49.8],
            [x + 0.33, 0.74, -0.1],
            [x - 0.33, 0.74, -0.1],
            [0, 1, 0]
          );
      } else if (v === 'vineyard') {
        K.ink(0x8a7a52).slab(-25, 25, 0, 0.05, -50, 0, { skip: '-y' });
        for (let x = -23.8; x < 25; x += 2.4) {
          K.ink(0x4f7f34).slab(x - 0.3, x + 0.3, 0.55, 1.7, -48.5, -1.5, { t: [0.08, 0] });
          K.ink(0x6a5540);
          for (const z of [-49, -25, -1]) K.slab(x - 0.06, x + 0.06, 0.05, 1.8, z - 0.06, z + 0.06, { skip: '-y' });
        }
      } else if (v === 'paddy') {
        K.ink(0x6f6248).slab(-25, 25, 0, 0.3, -50, 0, { skip: '-y' });
        K.glass(GLASS.dark, 0, 0x3a5a5a).quadO(
          [-24, 0.31, -49],
          [24, 0.31, -49],
          [24, 0.31, -1],
          [-24, 0.31, -1],
          [0, 1, 0]
        );
        K.ink(0x6fae3e);
        for (let x = -23; x < 24; x += 1.6) K.slab(x - 0.12, x + 0.12, 0.31, 0.55, -48.5, -1.5, { skip: '-y' });
      } else {
        // (no sides: no snow lies on those, green threads ran between the pieces of a white meadow)
        K.crop(0x8fb150, 0, 0.12, 0.8).quadO(
          [-25, 0.12, -50],
          [25, 0.12, -50],
          [25, 0.12, 0],
          [-25, 0.12, 0],
          [0, 1, 0]
        );
        K.ink(0xc9b26a);
        for (const [x, z, a] of [
          [-16, -12, 0.3],
          [-4, -30, 1.2],
          [9, -9, 2],
          [15, -38, 0.8],
          [-19, -42, 1.7],
          [2, -20, 2.6],
        ])
          K.at(K.frame(x, 0.75, z, a), () => K.cyl([-0.6, 0, 0], [0.6, 0, 0], 0.63, 0.63, 8, true));
      }
      return { len: 50 };
    },
  });

  return { SPECIES, GREENS, bare, wear };
})();
