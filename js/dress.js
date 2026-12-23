'use strict';
/* What only some countries have beside the line (stage 5, part 3): the models (`dress-*`, group `dress`) and where each
   belongs (`DRESS.at(P, style)`). js/country.js lays them out in its stretches — terraces of rice up a hillside, an
   oasis, a camp of yurts, reeds at the water's edge, termites' mounds —; the mesas of the dry lands stand far off, by
   themselves (`update`: a few instanced meshes over cells of the line, like js/weather.js's clouds). */
const DRESS = (() => {
  const TAU = Math.PI * 2;

  /* ---------- the models ---------- */
  /* a hillside of rice terraces, 100 m of it along the line, its foot at z = 0: STEPS treads that wind along the slope,
     each under water or in leaf. Its edges meet the next piece's; `left` and `right` run out into the plain */
  // (its top under the camera's eye, some 20 m up: from below one would see the banks alone)
  const STEPS = 10,
    RISE = 1.7,
    TREAD = 11,
    TOP = STEPS * RISE;
  INFRA.def('dress-terrace', {
    group: 'dress',
    title: 'Rice terraces, 100 m',
    under: 1.2,
    place: 'side',
    z: 20,
    variants: ['mid', 'left', 'right'],
    liveries: {
      green: { rice: 0x7cb342, bank: 0x86a24a },
      young: { rice: 0x9ccc52, bank: 0x8ca650 },
      gold: { rice: 0xd6b548, bank: 0xa39a4c },
      bare: { rice: 0x8a7450, bank: 0x94875a },
    },
    budget: 2600,
    len: 100,
    clean: 1,
    build(K, o) {
      const N = 20,
        X = i => -50 + (i * 100) / N,
        end = x =>
          o.variant === 'left' ? smoothstep(-52, 40, x) : o.variant === 'right' ? 1 - smoothstep(-40, 52, x) : 1,
        // the front edge of tread j at x (it repeats every 100 m)
        edge = (j, x) => {
          const a = (x / 100) * TAU;
          return (
            -j * TREAD +
            (4.6 * Math.sin(a + j * 0.3) + 2.4 * Math.sin(2 * a + j * 0.7) + 1 * Math.sin(3 * a - j * 0.6)) *
              Math.min(1, j * 0.5 + 0.3)
          );
        },
        y = (j, x) => j * RISE * end(x);
      for (let j = 0; j < STEPS; j++) {
        for (let i = 0; i < N; i++) {
          const a = X(i),
            b = X(i + 1),
            za = edge(j, a),
            zb = edge(j, b),
            // (the hill's top reaches back under its wood)
            wa = j === STEPS - 1 ? -150 : edge(j + 1, a),
            wb = j === STEPS - 1 ? -150 : edge(j + 1, b),
            ya = y(j + 1, a),
            yb = y(j + 1, b);
          // the bank, a lip along its edge
          K.ink('bank').quadO([a, y(j, a), za], [b, y(j, b), zb], [b, yb, zb], [a, ya, za], [0, 0, 1]);
          K.ink('bank*1.35').quadO(
            [a, ya + 0.02, za],
            [b, yb + 0.02, zb],
            [b, yb + 0.02, zb - 0.7],
            [a, ya + 0.02, za - 0.7],
            [0, 1, 0]
          );
          // under water, or in leaf: by the tread and by the piece of it
          const wet = (j * 7 + Math.floor(i / 5) * 3) % 5;
          if (j === STEPS - 1) K.ink('bank*1.1');
          else if (wet < 2) K.glass(GLASS.dark, 0, 0x47696c);
          else K.crop(wet === 2 ? 'rice*0.88' : 'rice', 0, 0.3, 0.8);
          K.quadO([a, ya, za - 0.7], [b, yb, zb - 0.7], [b, yb, wb], [a, ya, wa], [0, 1, 0]);
        }
      }
      return { len: 100 };
    },
  });

  /* rock left standing over a plain: a skirt of rubble, cliffs in bands, a flat top. a: a mesa, b: a butte, c: a
     group of spires */
  INFRA.def('dress-mesa', {
    group: 'dress',
    title: 'Mesa',
    under: 8,
    place: 'side',
    z: 900,
    variants: ['a', 'b', 'c'],
    liveries: {
      red: { rock: 0xb0603a, pale: 0xc98a5c, foot: 0xb87848 },
      sand: { rock: 0xb08a5a, pale: 0xceac78, foot: 0xc4a06c },
      orange: { rock: 0xb8562e, pale: 0xc46a3a, foot: 0xbc6e42 },
    },
    budget: 1400,
    len: 535,
    clean: 1,
    build(K, o) {
      const stack = (cx, cz, r, h, sq, seed, n = 18) => {
        const rnd = seeded(seed),
          w = Array.from({ length: n }, () => 0.76 + 0.48 * rnd()),
          ring = (k, y, rough) =>
            Array.from({ length: n }, (_, i) => {
              const a = (i / n) * TAU,
                q = (r * Math.min(k, 1.08) + (k > 1.08 ? (k - 1.08) * h * 0.95 : 0)) * (1 + (w[i] - 1) * rough);
              return [cx + Math.cos(a) * q * sq, y, cz + Math.sin(a) * q];
            }),
          // [share of the radius, share of the height, how rough, colour of what is under it]
          R = [
            [1.75, -0.06, 0.6, 'foot'],
            [1.28, 0.2, 0.8, 'foot*0.94'],
            [1.08, 0.36, 1, 'foot*0.9'],
            [1.0, 0.4, 1, 'pale'],
            [0.97, 0.56, 1, 'rock'],
            [0.93, 0.6, 1, 'pale'],
            [0.9, 0.93, 1, 'rock*0.92'],
            [0.84, 1, 1, 'pale*1.05'],
          ].map(([k, y, f, c]) => ({ p: ring(k, y * h, f), c }));
        for (let j = 1; j < R.length; j++) {
          K.ink(R[j].c);
          for (let i = 0; i < n; i++) {
            const m = (i + 1) % n,
              a = ((i + 0.5) / n) * TAU;
            K.quadO(R[j - 1].p[i], R[j - 1].p[m], R[j].p[m], R[j].p[i], [Math.cos(a), 0.2, Math.sin(a)]);
          }
        }
        K.ink('foot*1.08');
        const top = R[R.length - 1].p;
        for (let i = 0; i < n; i++) K.quadO([cx, h, cz], top[i], top[(i + 1) % n], [cx, h, cz], [0, 1, 0]);
      };
      if (o.variant === 'a') stack(0, 0, 88, 82, 1.7, 5, 22);
      else if (o.variant === 'b') {
        stack(0, 0, 42, 104, 1.25, 11);
        stack(98, -30, 15, 72, 1, 12, 10);
      } else {
        stack(-46, 0, 17, 96, 1, 21, 11);
        stack(0, -12, 12, 78, 1.2, 22, 9);
        stack(42, 8, 21, 60, 1.3, 23, 11);
      }
      return { len: 535 };
    },
  });

  /* karst: towers of limestone under woods, their bare cliffs in tall streaks from the foot to near the crown. a: one,
     b: two, c: a low group */
  INFRA.def('dress-karst', {
    group: 'dress',
    title: 'Karst hills',
    under: 12,
    place: 'side',
    z: 700,
    variants: ['a', 'b', 'c'],
    liveries: { green: { wood: 0x3f7030, rock: 0x9c9682 } },
    budget: 2600,
    len: 420,
    clean: 1,
    build(K, o) {
      const tower = (cx, cz, r, h, sq, seed, n = 30) => {
        const rnd = seeded(seed),
          t0 = rnd() * TAU,
          // (its plan: a few buttresses, each running up it)
          plan = a => 1 + 0.12 * Math.sin(3 * a + t0) + 0.07 * Math.sin(7 * a + 2 * t0),
          // where the rock shows, round it
          bare = a => Math.sin(2 * a + t0) + 0.8 * Math.sin(5 * a + 3 * t0) > 0.15,
          R = [
            [1.55, -0.06],
            [1.2, 0.08],
            [1.02, 0.2],
            [0.96, 0.36],
            [0.9, 0.52],
            [0.82, 0.67],
            [0.68, 0.81],
            [0.44, 0.93],
          ].map(([k, y], j) =>
            Array.from({ length: n }, (_, i) => {
              const a = (i / n) * TAU,
                q = r * k * (1 + (plan(a) - 1) * (j < 7 ? 1.2 : 0.6)) * (1 + 0.05 * (rnd() - 0.5));
              return [
                cx + Math.cos(a) * q * sq,
                (y + (j > 1 ? 0.045 * Math.sin(2 * a + j * 0.8 + t0) : 0)) * h,
                cz + Math.sin(a) * q,
              ];
            })
          );
        for (let j = 1; j < R.length; j++)
          for (let i = 0; i < n; i++) {
            const m = (i + 1) % n,
              a = ((i + 0.5) / n) * TAU,
              // (the streaks are longer here, shorter there)
              rock = bare(a) && j >= 3 - (i % 3 === 0) && j <= 5 + (i % 4 === 1);
            K.ink(
              rock
                ? `rock*${(0.88 + 0.06 * (i % 4)).toFixed(2)}`
                : `wood*${(0.84 + 0.04 * j + 0.05 * (i % 2)).toFixed(2)}`
            );
            K.quadO(R[j - 1][i], R[j - 1][m], R[j][m], R[j][i], [Math.cos(a), 0.35, Math.sin(a)]);
          }
        K.ink('wood*1.16');
        const top = R[R.length - 1];
        for (let i = 0; i < n; i++) K.quadO([cx, h, cz], top[i], top[(i + 1) % n], [cx, h, cz], [0, 1, 0]);
      };
      if (o.variant === 'a') tower(0, 0, 50, 186, 1.1, 5);
      else if (o.variant === 'b') {
        tower(-44, 0, 40, 156, 1.05, 11, 26);
        tower(48, -36, 36, 116, 1.2, 14, 26);
      } else {
        tower(-92, 0, 40, 88, 1.3, 21, 22);
        tower(0, -20, 30, 130, 1, 22, 22);
        tower(88, 6, 44, 74, 1.35, 23, 22);
      }
      return { len: 420 };
    },
  });

  /* a pool of a marsh, flat in the sedge: black water, a rim of moss, tussocks in it */
  INFRA.def('dress-mere', {
    group: 'dress',
    title: 'Pool of a marsh',
    place: 'side',
    z: 40,
    variants: ['a', 'b'],
    liveries: {
      green: { moss: 0x7c8a3c, sedge: 0x93984a },
      dry: { moss: 0x94823e, sedge: 0xb8a05a },
      snow: { moss: 0xc4c4b4, sedge: 0xcfc6a6 },
    },
    budget: 420,
    len: 47,
    clean: 1,
    build(K, o) {
      const n = 20,
        s = o.variant === 'b' ? 2.3 : 0.4,
        ring = (k, y) =>
          Array.from({ length: n }, (_, i) => {
            const a = (i / n) * TAU,
              q = k * (1 + 0.2 * Math.sin(2 * a + s) + 0.13 * Math.sin(3 * a + 2 * s) + 0.07 * Math.sin(5 * a));
            return [Math.cos(a) * 17 * q, y, Math.sin(a) * 9 * q];
          }),
        A = ring(1.2, 0.02),
        C = ring(1.04, 0.26),
        D = ring(0.98, 0.12);
      for (let i = 0; i < n; i++) {
        const m = (i + 1) % n;
        K.ink('moss').quadO(A[i], A[m], C[m], C[i], [0, 1, 0]);
        K.ink('moss*0.7').quadO(C[i], C[m], D[m], D[i], [0, 1, 0]);
        K.glass(GLASS.dark, 0, 0x27383a).tri([0, 0.12, 0], D[m], D[i]);
      }
      const rnd = seeded(o.variant === 'b' ? 31 : 17);
      for (let i = 0; i < 6; i++) {
        const a = rnd() * TAU,
          q = 0.25 + rnd() * 0.5,
          [x, z] = [Math.cos(a) * 17 * q, Math.sin(a) * 9 * q],
          r = 0.5 + rnd() * 0.6;
        K.ink('sedge').cyl([x, 0.05, z], [x, 0.6 + rnd() * 0.4, z], r, r * 0.55, 6, true);
      }
      return { len: 47 };
    },
  });

  /* reeds: blades and brown heads out of the shallows */
  INFRA.def('dress-reeds', {
    group: 'dress',
    title: 'Reeds',
    under: 0.6,
    place: 'side',
    z: 14,
    variants: ['a', 'b'],
    liveries: {
      green: { reed: 0x7c8f42 },
      dry: { reed: 0xb89f62 },
      snow: { reed: 0xcfc8b0 },
    },
    budget: 260,
    len: 4,
    clean: 2,
    build(K, o) {
      const rnd = seeded(o.variant === 'b' ? 8 : 3),
        n = o.variant === 'b' ? 22 : 15;
      for (let i = 0; i < n; i++) {
        const a = rnd() * TAU,
          q = Math.sqrt(rnd()) * 2,
          x = Math.cos(a) * q,
          z = Math.sin(a) * q * 0.7,
          h = 1.6 + rnd() * 1.3,
          l = (rnd() - 0.5) * 0.9,
          w = 0.07;
        K.ink(i % 3 ? 'reed' : 'reed*0.86');
        // (a blade seen from both sides)
        K.quadO([x - w, -0.4, z], [x + w, -0.4, z], [x + l + 0.02, h, z], [x + l - 0.02, h, z], [0, 0, 1]);
        K.quadO([x - w, -0.4, z], [x + w, -0.4, z], [x + l + 0.02, h, z], [x + l - 0.02, h, z], [0, 0, -1]);
        if (i % 3 === 0) K.ink(0x5a3e26).slab(x + l - 0.06, x + l + 0.06, h - 0.1, h + 0.34, z - 0.06, z + 0.06);
      }
      return { len: 4 };
    },
  });

  /* a yurt: felt on a lattice wall, a low roof, the ring at its crown, a painted door */
  INFRA.def('dress-yurt', {
    group: 'dress',
    title: 'Yurt',
    under: 0.3,
    place: 'side',
    z: 24,
    liveries: {
      white: { felt: 0xe6e0d2, band: 0xb03a2a },
      grey: { felt: 0xb8ab94, band: 0x7a4a2c },
      blue: { felt: 0xe0dccf, band: 0x2f6a9a },
    },
    budget: 520,
    len: 7,
    clean: 1,
    build(K) {
      const B = BUILD,
        n = 14;
      K.ink('felt');
      B.turned(
        K,
        0,
        0,
        -0.2,
        [
          [3.1, 0],
          [3.15, 1.8],
          [2.5, 2.45],
          [1.35, 3.1],
          [0.55, 3.35],
        ],
        n,
        null,
        { caps: 'none' }
      );
      // the woven band under the eaves, ropes over the roof, the crown
      K.ink('band');
      B.turned(
        K,
        0,
        0,
        1.18,
        [
          [3.19, 0],
          [3.19, 0.34],
        ],
        n,
        null,
        { caps: 'none' }
      );
      K.ink(0x6a4a30).cyl([0, 3.1, 0], [0, 3.32, 0], 0.62, 0.55, 10, true);
      K.ink(0x2a211a).cyl([0, 3.3, 0], [0, 3.34, 0], 0.4, 0.4, 10, true);
      K.at(K.frame(0, 0, 0, 0), () => {
        K.ink('band').slab(-0.62, 0.62, -0.1, 1.75, 2.9, 3.2);
        K.ink(0xc98a3a).slab(-0.44, 0.44, 0, 1.6, 3.2, 3.24);
      });
      return { len: 7 };
    },
  });

  /* a termites' mound */
  INFRA.def('dress-termites', {
    group: 'dress',
    title: "Termites' mound",
    under: 0.3,
    place: 'side',
    z: 14,
    variants: ['a', 'b'],
    liveries: { red: { clay: 0xa8623c }, brown: { clay: 0x8f6a48 } },
    budget: 160,
    len: 3,
    clean: 1,
    build(K, o) {
      const cone = (x, z, r, h, t) =>
        BUILD.turned(
          K.ink('clay'),
          x,
          z,
          -0.2,
          [
            [r, 0],
            [r * 0.8, h * 0.4],
            [r * 0.42, h * 0.78],
            [r * 0.12, h],
          ],
          6,
          null,
          { caps: 'both', turn: t }
        );
      if (o.variant === 'b') {
        cone(0, 0, 0.9, 3.1, 0.3);
        cone(0.8, 0.3, 0.5, 1.7, 1);
        cone(-0.6, 0.4, 0.45, 1.3, 2);
      } else cone(0, 0, 0.7, 2.1, 0.8);
      return { len: 3 };
    },
  });

  /* the water of an oasis: a pool in a rim of trodden earth and grass */
  INFRA.def('dress-pool', {
    group: 'dress',
    title: 'Pool of an oasis',
    place: 'side',
    z: 40,
    budget: 260,
    len: 60,
    clean: 1,
    build(K) {
      const n = 22,
        ring = (k, y) =>
          Array.from({ length: n }, (_, i) => {
            const a = (i / n) * TAU,
              q = k * (1 + 0.1 * Math.sin(3 * a + 1) + 0.06 * Math.sin(5 * a));
            return [Math.cos(a) * 25 * q, y, Math.sin(a) * 11 * q];
          }),
        A = ring(1.14, 0.02),
        C = ring(1.02, 0.34),
        D = ring(0.94, 0.16);
      for (let i = 0; i < n; i++) {
        const m = (i + 1) % n;
        K.ink(0x7a8f42).quadO(A[i], A[m], C[m], C[i], [0, 1, 0]);
        K.ink(0x9a8458).quadO(C[i], C[m], D[m], D[i], [0, 1, 0]);
        K.glass(GLASS.dark, 0, 0x3f6f74).tri([0, 0.16, 0], D[m], D[i]);
      }
      return { len: 60 };
    },
  });

  /* ---------- where ---------- */
  const inBox = (P, la0, la1, lo0, lo1) => P.lat > la0 && P.lat < la1 && P.lon > lo0 && P.lon < lo1;
  /* a stretch's own kind, or '': `u` its chance 0 … 1 */
  function kindOf(P, style, u) {
    const K = BIOME.KOPPEN[P.k] || '';
    // rice up the hillsides of the rainy East: southern China, Indochina, Japan, the islands
    if (
      (K[0] === 'A' || K[0] === 'C') &&
      P.near > 150 &&
      P.lon > 90 &&
      P.lat < 37 &&
      P.lat > -11 &&
      style !== 'russian'
    )
      return u < 0.34 ? 'terraces' : '';
    // pools among the sedge
    if (P.a === 'marsh') return u < 0.62 ? 'mere' : '';
    // palms round a pool: the Old World's hot deserts
    if (K === 'BWh' && P.lon > -20 && P.lat > 5 && P.lat < 40) return u < 0.09 ? 'oasis' : '';
    // herders' camps, from the grass of spring till autumn
    if (inBox(P, 36, 53, 48, 122) && (P.a === 'steppe' || P.a === 'colddesert' || P.a === 'puna'))
      return P.S.snow < 0.2 && P.S.bare < 0.6 && u < 0.16 ? 'camp' : '';
    return '';
  }
  /* the trees of a land in place of its biome's (js/biome.js knows no continents) */
  function trees(P, list) {
    // (a marsh of the hot lands has palms for its birches)
    if (P.a === 'marsh' && Math.abs(P.lat) < 30) return list.map(t => (t === 'birch' || t === 'pine' ? 'palm' : t));
    if (inBox(P, -45, -10, 112, 155))
      return list.map(t => (t === 'shrub' || t === 'palm' || t === 'cypress' ? t : 'eucalyptus'));
    if (P.a === 'savanna' && inBox(P, -27, 16, -18, 51)) return [...list, 'baobab'];
    // (the monsoon lands of Indochina and the islands: no acacias there)
    if (P.a === 'savanna' && inBox(P, -12, 24, 92, 135))
      return list.map((t, i) => (t === 'acacia' ? ['oak', 'bamboo', 'palm'][i % 3] : t));
    if (P.a === 'mediterranean' && P.lon > -20 && P.lon < 45) return list.map(t => (t === 'oak' ? 'olive' : t));
    if (P.a === 'desert' && P.lon > -20 && P.lon < 75) return [...list, 'date'];
    return list;
  }
  const mounds = P =>
    (P.a === 'savanna' || P.a === 'scrub') && (inBox(P, -30, 16, -18, 51) || inBox(P, -30, -10, 112, 155));
  /* what is planted where it is known for it, all over the world — [crop, or a tree in rows; boxes of latitude and
     longitude]: in place of some of the region's own fields */
  // prettier-ignore
  const PLANTS = [
    ['tea', [24, 28, 88, 96], [6, 8.5, 79.5, 82], [8.5, 12.5, 76, 77.8], [21, 27.5, 98, 108], [24, 30.5, 116, 121], [31, 35.5, 129.5, 139], [-4, 1.5, 29, 36.5], [-8.5, -6, 105, 113], [40.6, 42.3, 39.5, 42.2]],
    ['coffee', [-23.5, -17, -49, -41], [1.5, 8, -77, -72.5], [6, 10, 35, 39.5], [11, 15, 107, 109], [8, 16, -93, -82]],
    ['cane', [-24, -5, -52, -34.5], [17, 23.3, -85, -60], [17, 23, -99, -94.5], [25, 30.5, 76, 85], [16, 20.5, 73.5, 77], [13, 18, 99, 104.5], [-28, -16, 145, 154], [25.5, 27.5, -82, -80], [-30.5, -26.5, 30.5, 33], [9.5, 11.5, 122, 124], [21.5, 24.5, 106.5, 111]],
    ['tree:palm', [-6, 7.5, 95, 119], [4, 8, -10, 10], [-2, 5, -80.5, -76.5], [13, 16, -89, -84]],
  ];
  /* a block of fields: is it a plantation (u: its chance, w: which, where several grow)? → a crop, 'tree:…', or '' */
  function plant(P, u, w) {
    if (P.S.bare > 0.5 || P.a === 'desert' || P.a === 'redland' || u > 0.4) return '';
    const l = PLANTS.filter(([, ...b]) => b.some(q => inBox(P, ...q)));
    return l.length ? l[Math.floor(w * l.length)][0] : '';
  }
  const groves = P => P.a === 'mediterranean' && P.lon > -20 && P.lon < 45;
  /* the mesas: how many of a land's places for one are taken (0 … 1), and their stone */
  function mesas(P) {
    // the towers of southern China and the north of Vietnam, the bay below them, the coast of Siam
    if (inBox(P, 22, 27, 104, 112.5) || inBox(P, 19.3, 23, 103.5, 108) || inBox(P, 7.3, 10, 98, 99.6))
      return { many: 0.85, col: 'karst' };
    const dry = P.a === 'redland' || P.a === 'desert' || P.a === 'scrub' || P.a === 'colddesert' || P.a === 'steppe';
    if (!dry) return null;
    // Colorado's plateau and what is round it; Arabia, Jordan, the middle of the Sahara; Australia's heart
    if (inBox(P, 30, 41.5, -116, -103.5)) return { many: 0.62, col: 'red' };
    if (inBox(P, 15, 31, 5, 50) && P.a === 'desert') return { many: 0.34, col: 'sand' };
    if (inBox(P, -30, -15, 118, 142)) return { many: 0.24, col: 'orange' };
    return null;
  }

  /* ---------- the mesas far off ---------- */
  const CELL = 420,
    MAX = 20,
    sets = new Map(); // by the stone's colour: three instanced meshes
  let scene = null,
    laid = NaN,
    was = '';
  function setOf(col) {
    let s = sets.get(col);
    if (!s) {
      s = ['a', 'b', 'c'].map((v, i) => {
        const name = col === 'karst' ? 'dress-karst' : 'dress-mesa',
          d = INFRA.DEFS[name],
          m = KIT.instances(INFRA.template(name, v), d.liveries[col === 'karst' ? 'green' : col], MAX, i * 0.31);
        m.userData.kitA.z = 1;
        m.count = 0;
        m.frustumCulled = false;
        m.castShadow = false;
        scene.add(m);
        return m;
      });
      sets.set(col, s);
    }
    return s;
  }
  const _m = new THREE.Matrix4(),
    _q = new THREE.Quaternion(),
    _p = new THREE.Vector3(),
    _s = new THREE.Vector3(),
    UP = new THREE.Vector3(0, 1, 0);
  function update(cam) {
    const cx = cam.position.x + ORIGIN.x,
      at = Math.floor(cx / 200) + ORIGIN.x * 1e-7;
    // (the land under them may have been built anew since: looked at every 200 m)
    if (at === laid) return;
    laid = at;
    const here = mesas(CLIME.at(cx)) || mesas(CLIME.at(cx + 2500));
    if (was && (!here || was !== here.col)) for (const m of sets.get(was)) ((m.count = 0), (m.visible = false));
    was = here ? here.col : '';
    if (!here) return;
    const S = setOf(here.col),
      n = [0, 0, 0],
      half = Math.tan((cam.fov * Math.PI) / 360) * cam.aspect,
      reach = 2700 * half + 900,
      // (karst stands in crowds)
      cell = here.col === 'karst' ? CELL * 0.45 : CELL;
    for (let i = Math.floor((cx - reach) / cell); i <= Math.floor((cx + reach) / cell); i++) {
      const r = seeded(((i * 2654435761) ^ 0x51ed27) >>> 0),
        x = (i + r()) * cell,
        // (karst stands in the fields themselves, some of it quite near)
        z = here.col === 'karst' ? -(580 + 1800 * Math.pow(r(), 1.1)) : -(760 + 1800 * Math.pow(r(), 0.8)),
        M = mesas(CLIME.at(x)),
        g = Math.floor(r() * 3),
        k = 0.7 + 0.75 * r();
      if (!M || r() > M.many || n[g] >= MAX) continue;
      // (none over a town, none in water)
      if (LAND.zones.some(q => !q.soft && q.depth + 260 > -z && x > q.x0 - 300 && x < q.x1 + 300)) continue;
      if (!BORDER.clear(x, z, 110 * k)) continue;
      const h = Math.min(LAND.height(x, z), LAND.height(x - 90 * k, z), LAND.height(x + 90 * k, z));
      if (h < -4) continue;
      _m.compose(
        _p.set(x - ORIGIN.x, h - 2, z),
        _q.setFromAxisAngle(UP, r() * TAU),
        _s.set(k, k * (0.75 + 0.4 * r()), k)
      );
      S[g].setMatrixAt(n[g]++, _m);
    }
    S.forEach((m, i) => {
      m.count = n[i];
      m.visible = n[i] > 0;
      m.instanceMatrix.needsUpdate = true;
    });
  }
  function init(sc) {
    scene = sc;
    // (made hidden, for the warm-up)
    for (const m of setOf('red')) m.visible = false;
  }
  function reset() {
    laid = NaN;
  }
  return { STEPS, RISE, TREAD, TOP, kindOf, trees, mounds, plant, groves, mesas, init, update, reset, sets };
})();
