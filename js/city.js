'use strict';
/* The town round a station (MODELS.md §6, "Cities"): the generator that lays a village, a town, a city, a big city,
   a metropolis out of the kinds of js/town.js — the same nine templates of a style, thousands of times.

   A city lies along the line, its station at s = 0 (s: metres along the line), on the far side (toward −z; on the
   camera's side nothing stands: nothing may come between the camera and the train). It is cut into the land's
   100 m segments; `CITY.plan(o, i)` lays segment i (s from 100·i) **from its own seed alone** — the same every
   time, whatever was laid before, never looking at its neighbours:
   - its **layer** by how far it is from the station, as a share of the city's half-length: centre, inner, suburb,
     edge (a village is one layer of its own); the border between two layers wanders a little, so they mix;
   - **rows** of buildings behind one another, each row along a street parallel to the line, fronts toward the
     line: which kinds stand in a row and how much of its frontage is built is the layer's recipe for the city's
     size (`recipe`). The streets are one grid for the whole city (`grid`): as far apart as the deepest kind of the
     row needs in any of its layers, so that they run on from one layer into the next;
   - a **side street** across the rows at the start of every other segment: there the layers change (`rowsAt`: two
     segments are always of one), and where a street ends — a layer has fewer of them, a station stands in its way,
     the town is at its end — a side street leads on to the next;
   - behind the rows the **skyline**: tall blocks and towers standing apart, by size;
   - once a city its **landmark**, by the station.
   `CITY.make(o, i0, i1)` turns the plans of segments i0 … i1 into one group: an instanced mesh for every kind and
   colour used (`KIT.instances`: the budget is draw calls, not buildings), the streets, the ground.
   o: { style, size, seed, landmark: the city's own (a thing's name), half: its half-length if not its size's, station: { half, depth } — what the station
   takes of the centre's first rows; clear: [{ x0, x1, depth }] instead of it — what a station, a yard, a terminal
   take, wherever they stand along the line }.
   Nothing of it is placed in the wallpaper yet (stage 4); look at it in models.html?city=russian:city. */
const CITY = (() => {
  const SEG = 100,
    SIZES = ['village', 'town', 'city', 'big', 'metropolis'],
    HALF = { village: 250, town: 1500, city: 3000, big: 6000, metropolis: 12500 }, // metres each way from the station
    EDGE = [0.08, 0.3, 0.7], // where the centre, the inner town and the suburbs end
    STATION = {
      village: { half: 0, depth: 0 },
      town: { half: 150, depth: 26 },
      city: { half: 250, depth: 46 },
      big: { half: 350, depth: 60 },
      metropolis: { half: 450, depth: 60 },
    },
    FIRST = 24, // the first street's middle, metres behind the line's middle
    ROAD = 5.5, // from a street's middle to the fronts along it
    YARD = 7; // behind a row, before the next street's pavement
  const hash = (a, b, c = 0) => {
    let h = (a ^ 0x9e3779b9) >>> 0;
    for (const v of [b, c]) {
      h = Math.imul(h ^ (v & 0xffff) ^ ((v >>> 16) * 31), 0x85ebca6b) >>> 0;
      h = (h ^ (h >>> 13)) >>> 0;
    }
    return h;
  };
  const HOUSES = { 'house-a': 3, 'house-b': 3, 'house-c': 2 };
  /* where a style's towns are mixed otherwise than the recipe has it — homes: which houses in which layer (cottages in
     the villages, terraces further in); lean: how much of a kind further in, as a share; plus: what else stands
     there; sky, far: how much of the skyline, how many of the blocks far off are houses instead */
  const BENT = {
    british: {
      homes: {
        village: { 'house-a': 1, 'house-b': 1, 'house-c': 6 },
        edge: { 'house-a': 2, 'house-b': 5, 'house-c': 1 },
        suburb: { 'house-a': 7, 'house-b': 3 },
      },
      lean: { shop: 1.3, 'block-low': 2, 'block-mid': 0.6, 'block-high': 0.45, tower: 0.3, 'house-c': 0 },
      plus: { inner: { 'house-a': 3 }, centre: { 'block-low': 4 } },
      sky: 0.4,
      far: 0.65,
    },
    // (tube houses in the suburbs; few towers where the towns are low)
    tropical: { homes: { suburb: { 'house-a': 1, 'house-c': 5 } } },
    turan: { lean: { tower: 0.3 }, sky: 0.45 },
  };
  /* what grows in a style's towns and what its gardens are fenced with (js/flora.js): the tree of its streets,
     the trees of its gardens, the fence; blossom: its broad-leaved trees stand in bloom here and there */
  const GREEN = {
    russian: { street: 'birch', garden: ['birch', 'oak', 'spruce', 'shrub'], fence: 'picket' },
    northern: { street: 'oak', garden: ['oak', 'spruce', 'birch', 'shrub'], fence: 'hedge' },
    mediterranean: { street: 'cypress', garden: ['cypress', 'pine', 'oak', 'shrub'], fence: 'wall' },
    american: { street: 'oak', garden: ['oak', 'pine', 'shrub'], fence: 'picket' },
    latin: { street: 'palm', garden: ['palm', 'oak', 'shrub'], fence: 'wall' },
    chinese: { street: 'poplar', garden: ['oak', 'bamboo', 'pine'], fence: 'wall' },
    japanese: { street: 'oak', garden: ['pine', 'oak', 'bamboo', 'shrub'], fence: 'hedge', blossom: 0.45 },
    indian: { street: 'palm', garden: ['oak', 'palm', 'shrub'], fence: 'wall' },
    arabian: { street: 'palm', garden: ['palm', 'acacia', 'shrub'], fence: 'wall' },
    african: { street: 'acacia', garden: ['acacia', 'palm', 'shrub'], fence: 'rail' },
    turan: { street: 'poplar', garden: ['poplar', 'oak', 'shrub'], fence: 'clay' },
    // (own: planted whatever the land's biome would say — a savanna's acacias are not Asia's)
    tropical: { street: 'palm', garden: ['palm', 'bamboo', 'oak', 'shrub'], fence: 'hedge', own: true },
    // (`keep`: its streets are planted with it wherever the land has it at all)
    brazilian: { street: 'palm', garden: ['palm', 'oak', 'oak', 'shrub'], fence: 'wall', keep: true },
    british: { street: 'oak', garden: ['oak', 'shrub', 'birch', 'oak'], fence: 'hedge' },
  };
  /* What a style's towns are over the recipes all of them share (`recipe`, `behind`, `far`); a village is as any other.
     By layer — `mix`: the weights of kinds in the rows from the second on, over the recipe's; `town`: those of a
     town (< 300k), in all of its rows; `sky`: how many more stand in a segment's skyline, and what; `points`: white
     towers of flats among what stands behind the rows (a town has a third of both). `climb`: the chance that a
     pair of segments is a hillside — its back rows, and what is behind them, a quarter that climbs a slope (the
     style's own kind `hill`, js/town.js `MORE`). Far off: `high`: towers by that factor, `hills`: the share of
     hillsides */
  const WIDE = new Set(['tall', 'hill', 'point']); // of the far buildings, what fills its cell
  const HILL = { hill: 3, 'hill-b': 2 };
  const OWN = {
    brazilian: {
      mix: {
        centre: { 'block-mid': 2, 'block-high': 2.5, 'point-b': 2, 'point-c': 1.5 },
        inner: { 'block-high': 2, 'point-b': 2.5, 'point-c': 1 },
        suburb: { 'block-low': 2, 'block-mid': 0.4, 'block-high': 0.3, 'point-b': 0.5 },
      },
      town: {
        centre: { shop: 5, 'house-b': 4, 'block-low': 2, 'block-mid': 0.7, 'block-high': 0.6, 'point-b': 1 },
        inner: { shop: 1, 'house-a': 3, 'house-b': 5, 'block-low': 3, 'block-mid': 0.4, 'point-b': 0.7 },
      },
      sky: { centre: 3, inner: 1.6 },
      skyMix: { 'block-high': 2, 'point-b': 2, 'point-c': 2 },
      points: { centre: 12, inner: 9, suburb: 2 },
      climb: { inner: 0.25, suburb: 0.45, edge: 0.35 },
      high: 2.4,
      hills: 0.22,
    },
  };
  /* the grass under it all: the place's own (`o.turf`, js/clime.js) */
  const turf = o => o.turf ?? 0x7a8450;
  /* a town's trees: the style's, or what grows in such a land at all (`o.trees`: js/biome.js, `town`) */
  const greens = o => {
    const G = GREEN[o.style] || GREEN.russian;
    if (!o.trees || G.own) return G;
    return { ...G, street: G.keep && o.trees.includes(G.street) ? G.street : o.trees[0], garden: o.trees, blossom: 0 };
  };
  const LINE = 16.5; // the fence between the railway and the town, metres behind the line's middle
  const CROSS = 11; // what a side street takes of a segment's frontage

  /* what a layer is made of in a city of rank r (0 a village … 4 a metropolis): rows from the line back, each
     { mix: kind → weight, fill: the share of its frontage that is built }; sky: how many stand in the skyline of
     one segment (a mean) and what; ground: the colour under it all */
  function recipe(r, layer, style) {
    const R = common(r, layer, style),
      W = r && OWN[style];
    if (!W) return R;
    const sky = (W.sky[layer] || 0) * (r > 1 ? 1 : 0.35),
      mix = (r > 1 ? W.mix : W.town)[layer],
      had = R.sky || { n: 0, mix: {} };
    return {
      ...R,
      rows: R.rows.map((row, k) =>
        k || r < 2
          ? {
              ...row,
              mix: { ...row.mix, ...mix },
              climb: W.climb[layer] && k > 1 ? { fill: 0.97, mix: HILL } : undefined,
            }
          : row
      ),
      sky: sky ? { n: had.n + sky, mix: { ...had.mix, ...W.skyMix } } : R.sky,
    };
  }
  function common(r, layer, style) {
    const own = BENT[style] || {},
      homes = own.homes?.[layer] || HOUSES,
      { lean = {}, plus = {}, sky = 1 } = own,
      row = (mix, fill) => ({ mix, fill }),
      only = m => Object.fromEntries(Object.entries(m).filter(e => e[1] > 0)),
      // (the style's own way with it)
      bend = m => {
        const o = {};
        for (const k in only(m)) o[k] = m[k] * (lean[k] ?? 1);
        return only({ ...plus[layer], ...only(o) });
      };
    // (five streets of a village, four to six of a town's houses: built in full — a house is a few hundred triangles
    // and a row of them one draw; what stands behind them is `BACK`)
    if (layer === 'village')
      return { lawn: true, ground: 0x7a8450, rows: [0.55, 0.5, 0.5, 0.45, 0.4, 0.3].map(f => row(homes, f)) };
    if (layer === 'edge')
      return {
        lawn: true,
        ground: 0x7a8450,
        rows: [0.45, 0.4, 0.35, 0.25].map(f => row(homes, f)),
      };
    if (layer === 'suburb') {
      const mid = only({ ...homes, 'block-low': r >= 2 ? 2 : 0 }),
        back = only({ ...homes, 'block-low': r >= 2 ? 4 : 0, 'block-mid': r >= 3 ? 2 : 0 });
      return {
        lawn: true,
        ground: 0x808654,
        rows: [row(homes, 0.75), row(mid, 0.7), row(back, 0.65), row(back, 0.6), row(back, 0.6), row(mid, 0.55)],
      };
    }
    if (layer === 'inner') {
      const front = bend({
          shop: 2,
          'block-low': 4,
          'house-c': r < 2 ? 3 : 0,
          'block-mid': r >= 2 ? 3 : 0,
        }),
        mid = bend({ 'block-low': 3, 'block-mid': r >= 1 ? 3 : 0, 'block-high': r >= 3 ? 3 : r === 2 ? 1 : 0 });
      return {
        ground: 0x88867a,
        rows: [
          row(front, 0.85),
          row(mid, 0.8),
          row(mid, 0.8),
          ...(r >= 2 ? [row(mid, 0.75)] : []),
          ...(r >= 3 ? [row(mid, 0.75), row(mid, 0.7)] : []),
        ],
        sky: r >= 3 ? { n: (r - 2) * sky, mix: { 'block-high': 3, tower: 1 } } : null,
      };
    }
    const front = bend({ shop: 5, 'block-low': r < 2 ? 3 : 1, 'block-mid': r >= 1 ? 3 : 0 }),
      mid = bend({
        'block-low': r < 2 ? 3 : 0,
        'block-mid': 3,
        'block-high': r >= 2 ? 3 : 0,
        tower: r >= 3 ? r - 2 : 0,
      });
    return {
      ground: 0x8d8a80,
      rows: [
        row(front, 0.95),
        row(mid, 0.9),
        row(mid, 0.9),
        ...(r >= 2 ? [row(mid, 0.85)] : []),
        ...(r >= 3 ? [row(mid, 0.85), row(mid, 0.8)] : []),
      ],
      sky: r >= 2 ? { n: [0, 0, 0.6, 2, 4][r] * sky, mix: { tower: r >= 3 ? 3 : 1, 'block-high': 2 } } : null,
    };
  }

  /* a kind's footprint in its own frame, from its template: { x0, x1, zf: its front, zb: its back, tris } */
  const FOOT = new Map();
  function foot(style, kind) {
    const key = style + '|' + kind;
    let f = FOOT.get(key);
    if (!f) {
      const t = INFRA.template('town-' + style, kind);
      FOOT.set(key, (f = { x0: t.min[0], x1: t.max[0], zf: t.max[2], zb: t.min[2], tris: t.tris }));
    }
    return f;
  }
  /* a city's own landmark (o.landmark: a thing of the register — js/landmark-*.js — in place of the style's generic
     one): its footprint */
  function lmFoot(o) {
    if (!o.landmark) return foot(o.style, 'landmark');
    const key = 'lm|' + o.landmark;
    let f = FOOT.get(key);
    if (!f) {
      const t = INFRA.template(o.landmark, (INFRA.DEFS[o.landmark].variants || [''])[0]);
      FOOT.set(key, (f = { x0: t.min[0], x1: t.max[0], zf: t.max[2], zb: t.min[2], tris: t.tris }));
    }
    return f;
  }
  /* the height of a thing */
  const TOP = new Map();
  function topOf(name, variant) {
    const key = name + '|' + variant;
    if (!TOP.has(key)) TOP.set(key, INFRA.template(name, variant).max[1]);
    return TOP.get(key);
  }
  /* The view of the city's own landmark (js/line.js: o.sight = { x, d, w, h, front, back }; the user, 2026-12-22:
     "only small houses or parks before a landmark, so that it is seen, yet looks natural"): how high a thing may be
     that stands from xa to xb (metres from the station's middle) z behind the line. The camera under way looks from
     19.7 m up, 132 m before the line: free are the lines from it, while it passes within `PASS` metres of level with
     the landmark, to an eighth of the way up it. Nothing stands round its foot (0), nor in the park that leads to
     it (`park`: its half-width; not where a quarter of houses lies across it: `s.built`) but the park; `zr`: the z
     that says which it is, for what stands in a row (a row is all park or all houses); what stands behind it does not rise over a third of it */
  const EYE = { y: 19.7, z: 132 },
    PASS = 300;
  const SIGHT = {
    park: s => clamp(s.w * 0.4, 18, 40),
    /* is it in the park, or on the open ground round the landmark? */
    houses: (s, z) => !!s.built && s.built.some(b => z >= b[0] && z < b[1]),
    open: (s, xa, xb, z, zr = z) =>
      !!s &&
      ((s.water && s.water((xa + xb) / 2 - s.x, z - s.d, 15)) ||
        (xb > s.x - SIGHT.park(s) && xa < s.x + SIGHT.park(s) && z < s.d - s.front && !SIGHT.houses(s, zr)) ||
        (xb > s.x - s.w / 2 - 20 && xa < s.x + s.w / 2 + 20 && z > s.d - s.front - 40 && z < s.d + s.back + 15)),
    cap(s, xa, xb, z, zr = z) {
      if (!s) return Infinity;
      if (SIGHT.open(s, xa, xb, z, zr)) return 0;
      const t = (EYE.z + z) / (EYE.z + s.d),
        half = (s.w / 2) * t + PASS * Math.abs(1 - t) + 10;
      if (xb < s.x - half || xa > s.x + half) return Infinity;
      return EYE.y + (s.h * (t >= 1 ? 0.33 : s.water ? 0.01 : 0.12) - EYE.y) * t;
    },
  };
  const LOW = ['house-a', 'house-b', 'house-c', 'shop', 'block-low'];
  const pick = (mix, u) => {
    const ks = Object.keys(mix),
      sum = ks.reduce((a, k) => a + mix[k], 0);
    let v = u * sum;
    for (const k of ks) if ((v -= mix[k]) < 0) return k;
    return ks[ks.length - 1];
  };
  const layerOf = (size, s, jitter = 0, half) => {
    if (size === 'village') return Math.abs(s) < HALF.village ? 'village' : null;
    // (half: the city's half-length as it is laid — shorter than its size's where the line's stretches are short)
    const h = half || HALF[size],
      a = Math.abs(s) + jitter * h;
    if (a >= h) return null;
    /* a city laid shorter than its size keeps what it is: its centre and its inner town as long as they are (up to
       400 m and 800 m each way), and only what is left for the suburbs and the edge — at a high time scale a
       metropolis is a kilometre of towers, not a kilometre of outskirts (the user, 2026-12-22) */
    const c = Math.max(EDGE[0] * h, Math.min(0.6 * h, 400)),
      n = Math.max(EDGE[1] * h, Math.min(0.85 * h, 800)),
      b = Math.max(EDGE[2] * h, Math.min(0.95 * h, 1200));
    return a < c ? 'centre' : a < n ? 'inner' : a < b ? 'suburb' : 'edge';
  };

  const stationOf = o => o.station || STATION[o.size] || STATION.town;
  /* the city's streets, the same in all its layers: { rows: [{ zs: the street's middle, front, deep }], end: behind
     the last row's yard, lm: the row a landmark stands in — the second (a village's first), or the first behind the
     station; every segment keeps room for it } */
  const GRID = new Map();
  function grid(o, r) {
    const st = stationOf(o),
      key = [o.style, r, o.landmark || '', st.depth].join('|');
    let g = GRID.get(key);
    if (g) return g;
    const deep = [];
    for (const l of r ? ['centre', 'inner', 'suburb', 'edge'] : ['village'])
      recipe(r, l, o.style).rows.forEach((row, k) => {
        for (const kd of [...Object.keys(row.mix), ...Object.keys(row.climb?.mix || {})]) {
          const f = foot(o.style, kd);
          deep[k] = Math.max(deep[k] || 0, f.zf - f.zb);
        }
      });
    const f = lmFoot(o);
    g = { rows: [], lm: -1 };
    let zs = FIRST;
    deep.forEach((d, k) => {
      if (g.lm < 0 && k >= Math.min(1, deep.length - 1) && zs - ROAD >= st.depth + 4) {
        g.lm = k;
        d = Math.max(d, f.zf - f.zb);
      }
      g.rows.push({ zs, front: zs + ROAD, deep: d });
      zs += 2 * ROAD + d + YARD;
    });
    g.end = zs - ROAD;
    GRID.set(key, g);
    return g;
  }
  /* how deep the railway's own ground reaches from xa to xb: the station's — or, laid by the line (js/line.js),
     whatever stands there: `o.clear` [{ x0, x1, depth }], metres from the station's middle */
  function needOf(o, xa, xb) {
    if (o.clear) return o.clear.reduce((m, c) => (c.x1 > xa && c.x0 < xb ? Math.max(m, c.depth) : m), 0);
    const st = stationOf(o);
    return xb > -st.half && xa < st.half ? st.depth : 0;
  }
  const taken = (g, k, need) => need > 0 && g.rows[k].zs - ROAD < need + 4;
  /* what segment i is of, and which rows of the grid it has: { layer, need, ks: [from, to) } — or null beyond the
     city's end. Two segments, from one side street to the next, are of one layer (and, `climb`, one hillside) */
  function rowsAt(o, i) {
    const size = SIZES.includes(o.size) ? o.size : 'town',
      r = SIZES.indexOf(size),
      pair = Math.floor(i / 2),
      mid = (2 * pair + 1) * SEG,
      jitter = (seeded(hash(o.seed >>> 0, pair + 0x8000, 40 + r))() - 0.5) * 0.05,
      own = layerOf(size, (i + 0.5) * SEG, 0, o.half);
    if (!own) return null;
    const layer = layerOf(size, mid, jitter, o.half) || own,
      g = grid(o, r),
      n = recipe(r, layer, o.style).rows.length,
      need = needOf(o, i * SEG, (i + 1) * SEG),
      to = Math.min(n, Math.max(1, Math.ceil(n * (0.2 + 0.8 * fadeOf(o, size, mid))))),
      W = r && OWN[o.style],
      climb = !!W && seeded(hash(o.seed >>> 0, pair + 0x8000, 55))() < (W.climb[layer] || 0);
    let from = 0;
    while (from < to && taken(g, from, need)) from++;
    return { size, r, layer, need, climb, style: o.style, g, from, to, has: k => k >= from && k < to };
  }
  /* what lies behind the rows of a segment (`rowsAt`): how far back it goes, how many of what stands there, and its
     lanes — one before every 26 m of it, whole lanes from the grid's own end, so that they run on from one layer into
     the next → { …, zs: the front of the first, z0: the first cell's, n lanes, first, last: their middles } */
  function behind(at) {
    const { r, layer, g } = at,
      W = r && OWN[at.style],
      B = {
        // (deep: a town is seen a long way in — the user, 2026-12-22: "it wants depth")
        village: { deep: 280, homes: 14, blocks: 0, tall: 0, trees: 40 },
        edge: { deep: 330, homes: 16, blocks: 0, tall: 0, trees: 34 },
        suburb: { deep: 440, homes: 28, blocks: r >= 2 ? 6 : 1, tall: 0, trees: 40 },
        inner: { deep: 520, homes: r < 2 ? 22 : 6, blocks: r < 2 ? 8 : 18, tall: r >= 3 ? 4 : 0, trees: 22 },
        centre: { deep: 560, homes: r < 1 ? 14 : 0, blocks: 18, tall: r >= 2 ? 5 : 0, trees: 16 },
      }[layer],
      rows = recipe(r, layer, at.style).rows.length,
      end = g.rows[rows] ? g.rows[rows].zs - ROAD : g.end,
      zs = g.end - 26 * Math.floor((g.end - end) / 26) + ROAD,
      z0 = zs - ROAD + 6,
      n = Math.floor(B.deep / 26),
      far = BENT[at.style]?.far || 0;
    // (a hillside: its houses climb on behind the rows)
    if (W) {
      B.points = Math.round((W.points[layer] || 0) * (r > 1 ? 1 : 0.35));
      B.hills = at.climb ? 18 : 3;
      if (at.climb) B.homes = Math.round(B.homes * 0.4);
    }
    B.homes += Math.round(B.blocks * far * 1.6);
    B.blocks = Math.round(B.blocks * (1 - far));
    B.tall = Math.round(B.tall * (1 - far));
    return { ...B, zs, z0, n, first: z0 - 7, last: z0 + (n - 1) * 26 - 7 };
  }
  /* a town does not end at a line (the user, 2026-12-22: "a very hard border"): over its last 300 m — or its last
     fifth — it thins out: fewer streets, fewer houses along them, fewer behind; its paved ground ends before
     that, and the land's own fields come in between the houses */
  const fadeOf = (o, size, s) => {
    const hh = size === 'village' ? HALF.village : o.half || HALF[size];
    return smoothstep(0, Math.max(0.2 * hh, Math.min(300, 0.5 * hh)), hh - Math.abs(s));
  };

  /* segment i of a city → { i, layer, items: [{ kind, livery, x: s along the line, z: its origin's distance behind
     the line (a positive number), front }], streets: [z of a street's middle], depth: how far back it reaches,
     ground } — or null beyond the city's end */
  function plan(o, i) {
    const at = rowsAt(o, i);
    if (!at) return null;
    const { size, r, layer, need, g } = at,
      rnd = seeded(hash(o.seed >>> 0, i + 0x8000, r)),
      fade = fadeOf(o, size, (i + 0.5) * SEG),
      R = recipe(r, layer, o.style),
      atStation = need > 0,
      liveries = Object.keys(INFRA.DEFS['town-' + o.style].liveries),
      items = [],
      streets = [],
      dress = [],
      laid = [],
      // (every other segment begins with a side street across its rows)
      X0 = i % 2 === 0 ? CROSS : 0,
      prev = rowsAt(o, i - 1),
      next = rowsAt(o, i + 1),
      had = (q, k) => !!q && q.has(k),
      // (a street of the segment before goes on into the side street of segment j, unless the railway's ground is there)
      meets = (j, k) => !taken(g, k, needOf(o, j * SEG, j * SEG + CROSS)),
      /* the side streets of this segment, each piece from row k's street to the next: at its start, and at its end */
      starts = k =>
        X0
          ? [k, k + 1].every(q => at.has(q) || (had(prev, q) && meets(i, q)))
          : at.has(k) && at.has(k + 1) && !(had(prev, k) && had(prev, k + 1)),
      ends = k =>
        at.has(k) && at.has(k + 1) && [k, k + 1].some(q => !had(next, q) && (X0 || !next || !meets(i + 1, q))),
      out = {
        i,
        layer,
        items,
        streets,
        dress,
        ground: o.season === 'winter' ? 0xe2e6e8 : R.lawn ? turf(o) : R.ground,
        depth: 0,
      },
      put = (kind, x, front) => {
        const f = kind === 'landmark' ? lmFoot(o) : foot(o.style, kind);
        items.push({
          kind,
          name: kind === 'landmark' && o.landmark ? o.landmark : undefined,
          livery: kind === 'landmark' ? liveries[0] : liveries[Math.floor(rnd() * liveries.length)],
          x: i * SEG + x - f.x0,
          z: front + f.zf,
          front,
          x0: x,
          x1: x + f.x1 - f.x0,
        });
      },
      // a stretch of a row's frontage from xa to xb, built by the row's mix
      fill = (row, xa, xb, front) => {
        let x = xa + rnd() * 3;
        for (let guard = 0; guard < 40; guard++) {
          let kind = pick(row.mix, rnd()),
            f = foot(o.style, kind),
            w = f.x1 - f.x0;
          if (x + w > xb) {
            // (what is left of the frontage: the longest of the row's kinds that still fits)
            const fits = Object.keys(row.mix)
              .map(kd => [kd, foot(o.style, kd).x1 - foot(o.style, kd).x0])
              .filter(e => x + e[1] <= xb)
              .sort((p, q) => q[1] - p[1])[0];
            if (!fits) break;
            kind = fits[0];
            f = foot(o.style, kind);
            w = f.x1 - f.x0;
          }
          // (before the city's landmark: what is low enough, or a gap)
          if (o.sight) {
            const X = i * SEG + x,
              low = (kd, l) => topOf('town-' + o.style, kd) <= SIGHT.cap(o.sight, X, X + l, front);
            if (!low(kind, w)) {
              const may = LOW.filter(kd => {
                const l = foot(o.style, kd).x1 - foot(o.style, kd).x0;
                return x + l <= xb && low(kd, l);
              });
              if (!may.length) {
                x += 6;
                continue;
              }
              kind = may[Math.floor(rnd() * may.length)];
              f = foot(o.style, kind);
              w = f.x1 - f.x0;
            }
          }
          if (rnd() < row.fill * (0.3 + 0.7 * fade)) put(kind, x, front);
          // (a hillside is built wall to wall)
          x += HILL[kind] ? w + 0.3 : w + 2 + rnd() * 4 + (kind === 'tower' ? 10 : 0);
        }
      };
    // (the style's generic one gives way to the city's own)
    const lmFits = (row, front) => {
      const f = lmFoot(o),
        w = f.x1 - f.x0,
        xa = Math.max(X0 + 4, (SEG - w) / 2);
      return (
        topOf(o.landmark || 'town-' + o.style, o.landmark ? '' : 'landmark') <= SIGHT.cap(o.sight, xa, xa + w, front)
      );
    };
    // (the station's building and its further tracks stand where the centre's first rows would: `at.from`)
    for (let k = at.from; k < at.to; k++) {
      const row = (at.climb && R.rows[k].climb) || R.rows[k],
        { zs, front, deep } = g.rows[k],
        // (no street ends in nothing — the user, 2026-12-23 —: at the town's own end a way leads round, `edgeWay`)
        x0 = X0 || starts(k) || !prev ? CROSS : 0,
        x1 = SEG - (ends(k) || !next ? CROSS : 0);
      streets.push(zs);
      // the landmark: once a city, in the first segment east of the station
      if (i === 0 && k === g.lm && lmFits(row, front)) {
        const f = lmFoot(o),
          w = f.x1 - f.x0,
          xa = Math.max(X0 + 4, (SEG - w) / 2);
        fill(row, x0, xa - 6, front);
        put('landmark', xa, front);
        fill(row, xa + w + 6, x1 - 2, front);
      } else fill(row, x0, x1 - 2, front);
      laid.push({ k, zs, front, deep, x0, x1 });
    }
    const BACK = behind(at),
      zs = BACK.zs;
    out.depth = zs - ROAD;
    // the skyline: towers and tall blocks standing apart behind the rows, each in a cell of its own
    if (R.sky) {
      const n = Math.floor(R.sky.n) + (rnd() < R.sky.n % 1 ? 1 : 0),
        cells = [];
      for (let cx = 0; cx < 2; cx++) for (let cz = 0; cz < 5; cz++) cells.push([cx, cz]);
      for (let k = 0; k < n && cells.length; k++) {
        const [cx, cz] = cells.splice(Math.floor(rnd() * cells.length), 1)[0],
          kind = pick(R.sky.mix, rnd()),
          f = foot(o.style, kind),
          w = f.x1 - f.x0;
        const tx = cx * 50 + rnd() * Math.max(0, 48 - w),
          tz = zs + 40 + cz * 80 + rnd() * 30;
        if (topOf('town-' + o.style, kind) > SIGHT.cap(o.sight, i * SEG + tx, i * SEG + tx + w, tz)) continue;
        put(kind, tx, tz);
        out.depth = Math.max(out.depth, zs + 40 + cz * 80 + 60);
      }
    }
    /* what the rows are dressed with — from a stream of its own, so that the buildings stay where they are whatever
       is planted: trees along the streets and in the gardens, fences and beds between the houses, the side street */
    const G = greens(o),
      rd = seeded(hash(o.seed >>> 0, i + 0x8000, 77)),
      homes = layer === 'village' || layer === 'edge' || layer === 'suburb',
      thing = (name, variant, livery, x, z, ry = 0, sx = 1, s = 1) =>
        dress.push({ name, variant, livery, x: i * SEG + x, z, ry, sx, s }),
      tree = (sp, x, z) => {
        const lv = Object.keys(INFRA.DEFS['tree-' + sp].liveries),
          bloom = sp === 'oak' && G.blossom && rd() < G.blossom;
        // (the season: leaves turned in autumn, shed in winter — the evergreens under snow —, blossom in spring;
        // the same draws from the stream whatever the season, so that a tree stands where it stood)
        const d = INFRA.DEFS['tree-' + sp],
          season = o.season || 'summer';
        let variant = rd() < 0.5 ? 'a' : 'b',
          livery = bloom ? 'blossom' : lv[Math.floor(rd() * Math.min(3, lv.length))];
        // (`leafless`: a winter without snow)
        if (season === 'winter' || season === 'leafless') {
          if (d.variants.includes('bare')) variant = 'bare';
          else if (season === 'winter' && sp !== 'palm' && sp !== 'bamboo' && sp !== 'acacia') livery = 'snow';
        } else if (season === 'autumn' && d.liveries.autumn && !(variant === 'a' && livery === lv[0]))
          livery = 'autumn';
        else if (season === 'spring' && d.liveries.blossom && variant === 'a') livery = 'blossom';
        thing('tree-' + sp, variant, livery, x, z, rd() * 6.283, 1, 0.8 + rd() * 0.45);
      },
      any = () => G.garden[Math.floor(rd() * G.garden.length)];
    /* before the city's landmark: whatever stands too high there, or in the park, is taken away again, and the park
       laid in its place — from the first street back to the landmark, a row of trees down each side */
    const park = () => {
      const S = o.sight,
        zb = zs - ROAD + 6,
        // (the row a thing stands in, by its front; behind the rows by the cell's)
        rowZ = z =>
          z >= zb - 7
            ? zb + Math.floor((z - zb + 7) / 26) * 26
            : laid.reduce((a, L) => (z >= L.zs - ROAD - 0.1 ? L.front : a), laid.length ? laid[0].front : z),
        keep = dress.filter(d => {
          const lane = d.name === 'town-far' && (d.variant === 'lane' || d.variant === 'track'),
            r = lane ? 0 : d.name.startsWith('works-') ? 40 : 1.5;
          if (d.name === 'town-cross' || d.name === 'town-mouth' || (d.name === 'town-fence' && d.z === LINE))
            return true;
          // (a lane before the landmark's foot, or through it)
          if (lane)
            return !(d.z > S.d - S.front - 40 && d.z < S.d + S.back + 15 && SIGHT.open(S, i * SEG, i * SEG + SEG, d.z));
          return topOf(d.name, d.variant) * d.s <= SIGHT.cap(S, d.x - r, d.x + r, d.z, rowZ(d.z));
        });
      dress.length = 0;
      for (const d of keep) dress.push(d);
      const pw = SIGHT.park(S),
        n = Math.max(1, 2 * Math.floor(pw / 25) + 1),
        W = (2 * pw) / n,
        end = S.d - Math.max(S.front + 30, S.water ? S.fore + 8 : 0);
      const lay = (z, deep, k) => {
        if (z + deep / 2 > end) return;
        for (let c = 0; c < n; c++) {
          const X = S.x - pw + (c + 0.5) * W,
            mid = c === (n - 1) / 2,
            s = deep / 18;
          if (Math.floor(X / SEG) !== i) continue;
          thing('town-park', mid ? (k % 3 === 1 ? 'basin' : 'walk') : 'lawn', '', X - i * SEG, z, 0, W / 25 / s, s);
        }
        for (const e of [-1, 1])
          for (const dz of [-deep / 4, deep / 4]) {
            const X = S.x + e * (pw - 3.5);
            if (Math.floor(X / SEG) !== i) continue;
            const at = dress.length;
            tree(G.street, X - i * SEG, z + dz);
            // (no higher than what may stand there)
            const t = dress[at],
              cap = SIGHT.cap(S, X + e * 60, X + e * 60, z);
            if (t) t.s = Math.min(t.s, Math.max(4, Math.min(cap, 9)) / topOf(t.name, t.variant));
          }
      };
      let k = 0;
      for (const L of laid) {
        if (SIGHT.houses(S, L.front)) continue;
        const m = Math.max(1, Math.round((L.deep + YARD - 2) / 20)),
          deep = (L.deep + YARD - 2) / m;
        for (let j = 0; j < m; j++) lay(L.front + 0.5 + (j + 0.5) * deep, deep, k++);
      }
      for (let cz = 0; cz < Math.floor(BACK.deep / 26); cz++)
        if (!SIGHT.houses(S, z0 + cz * 26)) lay(z0 + cz * 26 + 6, 19, k++);
    };
    laid.forEach(L => {
      const along = { centre: 0.8, inner: 0.8, suburb: 0.5 }[layer] || 0,
        back = { village: 0.6, edge: 0.5, suburb: 0.55, inner: 0.3, centre: 0.15 }[layer],
        beds = { village: 0.7, edge: 0.6, suburb: 0.3 }[layer] || 0;
      // along the street, on the pavement toward the line, between the lamps
      for (let x = 6.25; x < SEG; x += 12.5)
        if (x > L.x0 + 1 && x < L.x1 - 1 && rd() < along) tree(G.street, x, L.zs - 4.5);
      // the frontage that is not built: fenced gardens between houses, a tree or two between blocks
      const built = items.filter(it => it.front === L.front).sort((a, b) => a.x0 - b.x0),
        edges = [L.x0, ...built.flatMap(it => [it.x0, it.x1]), L.x1];
      for (let e = 0; e < edges.length; e += 2) {
        const a = edges[e] + 0.4,
          b = edges[e + 1] - 0.4,
          w = b - a;
        if (w < 3) continue;
        if (homes) {
          const m = Math.max(1, Math.round(w / 4));
          for (let j = 0; j < m; j++)
            thing('town-fence', G.fence, '', a + ((j + 0.5) * w) / m, L.front + 0.3, 0, w / (4 * m));
          if (w >= 10 && L.deep >= 12 && rd() < beds)
            thing('town-garden', rd() < 0.7 ? 'beds' : 'crop', '', a + 5 + rd() * (w - 10), L.front + 7.5);
          for (let j = 0; j < Math.floor(w / 9); j++)
            if (rd() < 0.7) tree(any(), a + 2 + rd() * (w - 4), L.front + 3 + rd() * Math.max(1, L.deep - 4));
        } else if (w >= 8 && rd() < 0.6) tree(any(), a + w / 2, L.front + 4 + rd() * 4);
      }
      // behind the row, in its yards
      for (let x = L.x0 + 3; x < L.x1 - 3; x += 9)
        if (rd() < back) tree(any(), x + rd() * 4, L.front + L.deep + 1.5 + rd() * (YARD - 3));
      // (a low house where the row is deep, for the blocks further in: its own garden behind it)
      if (homes)
        for (const it of built) {
          const f = foot(o.style, it.kind),
            zb = L.front + f.zf - f.zb,
            room = L.front + L.deep - zb;
          for (let j = 0; it.kind !== 'landmark' && j < Math.floor(room / 6); j++)
            if (rd() < 0.7) tree(any(), it.x0 + rd() * (it.x1 - it.x0), zb + 2 + rd() * (room - 2));
        }
    });
    /* the side streets: from street to street, into those that are here; across the end of one that comes from the
       segment before and does not go on */
    const cross = (x, za, zb) => thing('town-cross', '', '', x, (za + zb) / 2, Math.PI / 2, (zb - za) / 10),
      side = (x, k) => {
        const [a, b] = [g.rows[k].zs + ROAD, g.rows[k + 1].zs - ROAD];
        cross(x, a, b);
        if (at.has(k)) thing('town-mouth', 'kerb', '', x, a, -Math.PI / 2);
        if (at.has(k + 1)) thing('town-mouth', 'kerb', '', x, b, Math.PI / 2);
      };
    g.rows.forEach((L, k) => {
      const more = k + 1 < g.rows.length;
      if (more && starts(k)) side(CROSS / 2, k);
      if (more && ends(k)) side(SEG - CROSS / 2, k);
      if (X0 && !at.has(k) && had(prev, k) && ((more && starts(k)) || (k > 0 && starts(k - 1)))) {
        cross(CROSS / 2, L.zs - ROAD, L.zs + ROAD);
        thing('town-mouth', 'kerb', '', 0, L.zs);
      }
    });
    // (and from the last of them to the lanes behind the rows)
    if (X0 && at.to > at.from) {
      const l = Math.max(at.to, prev && !taken(g, prev.to - 1, needOf(o, i * SEG, i * SEG + CROSS)) ? prev.to : 0) - 1;
      cross(CROSS / 2, g.rows[l].zs + ROAD, Math.max(g.rows[l].zs + ROAD + 1, zs - ROAD - 2));
      if (at.has(l)) thing('town-mouth', 'kerb', '', CROSS / 2, g.rows[l].zs + ROAD, -Math.PI / 2);
    }
    // cars that stand: one before a house here and there, a row of them in the yard behind a block
    const carOf = (rr, moving) => {
      const fleet = ROADS.FLEET[o.style] || ROADS.FLEET.russian,
        mix = Object.fromEntries(
          Object.entries(fleet).filter(
            e => moving || !['bus', 'decker', 'truck', 'tractor', 'ambulance'].includes(e[0])
          )
        ),
        kind = pick(mix, rr()),
        lv = Object.keys(INFRA.DEFS['car-' + kind].liveries);
      return ['car-' + kind, '', lv[Math.floor(rr() * lv.length)]];
    };
    out.carOf = carOf;
    laid.forEach(L => {
      const built = items.filter(it => it.front === L.front).sort((a, b) => a.x0 - b.x0);
      if (homes) {
        for (const it of built)
          if (rd() < 0.4 && it.x0 - 3.4 > L.x0) thing(...carOf(rd), it.x0 - 1.9, L.front + 3.6, -Math.PI / 2);
      } else if (rd() < 0.75) {
        const n = 3 + Math.floor(rd() * 5),
          x = L.x0 + 6 + rd() * (L.x1 - L.x0 - 12 - n * 2.7);
        for (let j = 0; j < n; j++)
          if (rd() < 0.8)
            thing(...carOf(rd), x + j * 2.7, L.front + L.deep + 3.2, rd() < 0.5 ? Math.PI / 2 : -Math.PI / 2);
      }
    });
    // the railway is fenced off from the town: concrete panels (boards along a village), not before the station
    // (a village set back behind its fields has none; `o.gate`: the gap where the road over the line comes in)
    if (!atStation && fade > 0.35 && !o.back)
      for (let x = 2; x < SEG; x += 4)
        if (!(o.gate && i === 0 && x < CROSS))
          thing('town-fence', layer === 'village' ? 'board' : 'panel', '', x, LINE);
    /* behind the rows: the rest of the town, as far as one sees — buildings in a few faces (`town-far`) among
       trees, each in a cell of its own, fewer the further back; none where a tower of the skyline stands */
    const z0 = zs - ROAD + 6,
      towers = items.filter(it => it.front >= z0 - 1),
      way0 = X0 || !prev,
      cells = [];
    for (let cx = 0; cx < 4; cx++) for (let cz = 0; cz < Math.floor(BACK.deep / 26); cz++) cells.push([cx, cz]);
    const far = (variant, n) => {
      for (let k = 0; k < n && cells.length; k++) {
        // (two draws, the nearer cell of them: the town thins out toward its back)
        const pickCell = () => Math.floor(rd() * cells.length),
          [a, b] = [pickCell(), pickCell()],
          at = cells[a][1] <= cells[b][1] ? a : b,
          [cx, cz] = cells.splice(at, 1)[0],
          x =
            cx * 25 +
            3 +
            rd() * (cx === 0 && way0 ? 2 : 6) +
            (variant === 'block' ? 9 : WIDE.has(variant) ? 7 : 2) +
            (cx === 0 && way0 ? CROSS : 0),
          z = z0 + cz * 26 + rd() * 6;
        if ((variant === 'block' || (WIDE.has(variant) && !next)) && cx === 3) continue;
        if (towers.some(t => Math.abs(i * SEG + x - (t.x0 + t.x1) / 2 - i * SEG) < 40 && Math.abs(z - t.front) < 50))
          continue;
        // (before the landmark a house in place of a block)
        const X = i * SEG + x,
          as = [variant, 'house'].find(
            q => topOf('town-far', q) <= SIGHT.cap(o.sight, X - 12, X + 12, z, z0 + cz * 26)
          ),
          lv = o.style + '-' + 'abcd'[Math.floor(rd() * 4)];
        if (as) thing('town-far', as, lv, x + (as === 'block' ? 6 : 0), z);
      }
    };
    // a works on the edge of a town, here and there, where its nearest far houses would stand (js/works.js)
    if (layer === 'edge' && r >= 1 && ((i % 3) + 3) % 3 === 1) {
      thing('works-factory', ['hall', 'plant', 'mill'][Math.floor(rd() * 3)], '', 54, z0 + 10);
      if (rd() < 0.6) thing('works-warehouse', rd() < 0.5 ? 'steel' : 'brick', '', 54, z0 + 64);
      for (let k = cells.length - 1; k >= 0; k--) if (cells[k][1] < 4) cells.splice(k, 1);
    }
    // its roads: one before every row of cells, and the side street runs on through them
    const lane = homes && layer !== 'suburb' ? 'track' : 'lane';
    for (let cz = 0; cz < BACK.n; cz++) thing('town-far', lane, o.style + '-a', SEG / 2, z0 + cz * 26 - 7);
    /* the way across them, as far as the last lane of either side: at a side street, and round the town's own ends,
       there from the last of its streets on */
    const lanesOf = q => (q ? behind(q) : null),
      upright = (x, za, zb) =>
        thing('town-far', lane, o.style + '-a', x, (za + zb) / 2, Math.PI / 2, Math.max(1, zb - za) / 100),
      edgeWay = x => {
        const L = at.to > at.from ? g.rows[at.to - 1] : null;
        if (L) thing('town-mouth', 'kerb', '', x, L.zs + ROAD, -Math.PI / 2);
        upright(x, L ? L.zs + ROAD + 0.4 : BACK.first - 1, BACK.last + 2.6);
      };
    if (X0) upright(CROSS / 2, BACK.first - 1, Math.max(BACK.last, lanesOf(prev)?.last ?? 0) + 2.6);
    else if (!prev) edgeWay(CROSS / 2);
    if (!next) edgeWay(SEG - CROSS / 2);
    if (BACK.points) far('point', Math.round(BACK.points * fade));
    if (BACK.hills) far('hill', Math.round(BACK.hills * fade));
    far('tall', Math.round(BACK.tall * fade));
    far('block', Math.round(BACK.blocks * fade));
    far('house', Math.ceil(BACK.homes * 0.6 * (0.25 + 0.75 * fade)));
    far('house-b', Math.floor(BACK.homes * 0.4 * (0.25 + 0.75 * fade)));
    const stood = dress.filter(
      d => (d.name === 'town-far' && d.variant !== 'lane' && d.variant !== 'track') || d.name.startsWith('works-')
    );
    for (let k = 0; k < BACK.trees; k++) {
      const x = rd() * SEG,
        z = z0 + Math.pow(rd(), 1.4) * BACK.deep,
        X = i * SEG + x;
      // (not on a lane, nor on the way across them)
      if (Math.abs(((z - BACK.first + 13) % 26) - 13) < 3.4 || (way0 && x < CROSS) || (!next && x > SEG - CROSS))
        continue;
      // (not in a tower, not in a house)
      if (towers.some(t => X > t.x0 + i * SEG - 2 && X < t.x1 + i * SEG + 2 && z > t.front - 2 && z < t.front + 45))
        continue;
      if (
        stood.some(d => {
          const works = d.name.startsWith('works-');
          return (
            Math.abs(X - d.x) < (works ? 44 : d.variant === 'block' ? 19 : 12) &&
            z > d.z - 2 &&
            z < d.z + (works ? 48 : 20)
          );
        })
      )
        continue;
      tree(any(), x, z);
    }
    if (o.sight) park();
    /* another line leaves ours here (js/junction.js: `o.cuts`): nothing stands on its way */
    if (o.cuts && o.cuts.length) {
      const on = (xa, xb, za, zb, m = 8) => {
          for (let x = xa; ; x = Math.min(xb, x + 7)) {
            for (let z = za; ; z = Math.min(zb, z + 7)) {
              if (JUNCTION.near(o.cuts, x, z, m)) return true;
              if (z >= zb) break;
            }
            if (x >= xb) return false;
          }
        },
        free = d => {
          const far = d.name === 'town-far',
            road = far && (d.variant === 'lane' || d.variant === 'track');
          if (road || d.name === 'town-cross') {
            // (a road as long as it is, or across it)
            const l = (road ? 50 : 5) * d.sx,
              up = Math.abs(d.ry) > 1;
            return !on(d.x - (up ? 3 : l), d.x + (up ? 3 : l), d.z - (up ? l : 3), d.z + (up ? l : 3));
          }
          const r = d.name.startsWith('works-') ? 42 : far ? (d.variant === 'house' ? 8 : 15) : 2.5;
          return !on(d.x - r, d.x + r, d.z - 2, d.z + (r > 40 ? 46 : far ? 16 : 2));
        },
        keep = l => l.filter(free);
      const D = keep(dress);
      dress.length = 0;
      dress.push(...D);
      for (let k = items.length - 1; k >= 0; k--) {
        const it = items[k],
          f = it.kind === 'landmark' ? lmFoot(o) : foot(o.style, it.kind);
        if (on(i * SEG + it.x0, i * SEG + it.x1, it.front, it.front + f.zf - f.zb)) items.splice(k, 1);
      }
      for (let k = streets.length - 1; k >= 0; k--)
        if (on(i * SEG, (i + 1) * SEG, streets[k] - 4, streets[k] + 4)) streets.splice(k, 1);
      // (a side street that led to a street it has taken goes with it; a street or a lane that has lost what it went on
      // to ends in a place to turn)
      const cut = (j, z) => on(j * SEG, (j + 1) * SEG, z - 4, z + 4),
        gone = g.rows
          .filter((L, k) => (at.has(k) && cut(i, L.zs)) || (!at.has(k) && had(prev, k) && cut(i - 1, L.zs)))
          .map(L => L.zs);
      for (let k = dress.length - 1; k >= 0; k--) {
        const d = dress[k],
          half = d.name === 'town-cross' ? 5 * d.sx : d.name === 'town-mouth' ? 0 : -1;
        if (half >= 0 && gone.some(z => Math.abs(Math.abs(d.z - z) - half) < ROAD + 2)) dress.splice(k, 1);
      }
      const runs = (q, j, z, row) => {
          if (!q || cut(j, z)) return false;
          if (row) return g.rows.some((L, k) => L.zs === z && q.has(k));
          const B = behind(q);
          return z > B.first - 1 && z < B.last + 1;
        },
        // (what is left of the ways across, at this segment's start or its end)
        way = (z, x) =>
          dress.some(
            d =>
              d.ry &&
              Math.abs(d.x - x) < CROSS &&
              (d.name === 'town-cross' || d.name === 'town-far') &&
              Math.abs(d.z - z) < d.sx * (d.name === 'town-far' ? 50 : 5) + ROAD + 1
          ),
        ends2 = (z, row) => {
          if (!runs(prev, i - 1, z, row) && !way(z, 0)) thing('town-turn', '', '', 5.5, z, Math.PI);
          if (!runs(next, i + 1, z, row) && !way(z, SEG)) thing('town-turn', '', '', SEG - 5.5, z);
        };
      for (const z of streets) ends2(z, true);
      for (const d of [...dress])
        if (d.name === 'town-far' && (d.variant === 'lane' || d.variant === 'track') && !d.ry) ends2(d.z, false);
    }
    // (paved as far as the rows go, where the town is whole; the far houses stand in the land's own fields)
    out.paved = fade > 0.8 && layer !== 'edge' && layer !== 'village' ? z0 + 6 : 0;
    out.depth = Math.max(out.depth, z0 + BACK.deep + 10);
    return out;
  }

  /* what is of one kind (`key`) in as few draws as its liveries allow (`KIT.many`): put(key, livery's name, thing) → the
     group, whose `at` holds the things; `sorted(g)`: [[livery, how many], …] and the things in that order */
  function bunch() {
    const by = new Map();
    return {
      put(key, livery, thing, make) {
        let l = by.get(key);
        if (!l) by.set(key, (l = []));
        let g = l.find(q => q.liv.has(livery)) || l.find(q => q.liv.size < KIT.LIVERIES);
        if (!g) l.push((g = { ...make(), liv: new Map(), n: 0 }));
        if (!g.liv.has(livery)) g.liv.set(livery, []);
        g.liv.get(livery).push(thing);
        g.n++;
        return g;
      },
      groups: () => [...by.values()].flat(),
      mesh: (g, d, seed) =>
        KIT.many(
          INFRA.template(g.name, g.variant),
          [...g.liv].map(([k, l]) => [d.liveries ? d.liveries[k] : {}, l.length]),
          seed
        ),
      things: g => [...g.liv.values()].flat(),
    };
  }

  /* segments i0 … i1 of a city as one group: an instanced mesh a kind, the streets, the ground.
     → { group, stats: { segments, buildings, draws, tris }, plans, dispose() } */
  function make(o, i0, i1) {
    const plans = [],
      all = bunch(),
      // (`stands`: a car that is parked — no lamps, so a mesh of its own; c: the car that drives there)
      add = (name, variant, livery, x, z, ry = 0, sx = 1, s = 1, stands = false, c = null) =>
        all.put(name + '|' + variant + (stands ? '|stands' : ''), livery, { x, z, ry, sx, s, c }, () => ({
          name,
          variant,
          stands,
        }));
    for (let i = i0; i <= i1; i++) {
      const p = plan(o, i);
      if (!p) continue;
      plans.push(p);
      for (const it of p.items)
        if (it.name) {
          const d = INFRA.DEFS[it.name];
          add(it.name, (d.variants || [''])[0], Object.keys(d.liveries || {})[0] || '', it.x, it.z);
        } else add('town-' + o.style, it.kind, it.livery, it.x, it.z);
      for (const z of p.streets) add('town-street', o.style, '', (i + 0.5) * SEG, z);
      for (const d of p.dress) add(d.name, d.variant, d.livery, d.x, d.z, d.ry, d.sx, d.s, d.name.startsWith('car-'));
    }
    /* the traffic: along every street, as far as it runs through these segments at one depth, cars each way — on
       the right, or on the left where the country keeps left (`o.left`, else the style's way); at the street's end a car turns round.
       More of them the nearer the centre */
    const movers = [],
      rt = seeded(hash(o.seed >>> 0, i0 + 0x8000, 4242)),
      hand = (o.left ?? ROADS.LEFT[o.style]) ? -1 : 1,
      DENS = { centre: 1.1, inner: 0.8, suburb: 0.4, edge: 0.15, village: 0.12 },
      lanes = new Map();
    for (const p of plans)
      for (const z of p.streets) {
        const k = Math.round(z * 10);
        if (!lanes.has(k)) lanes.set(k, []);
        lanes.get(k).push(p);
      }
    for (const [k, ps] of lanes) {
      const runs = [];
      for (const p of ps.sort((a, b) => a.i - b.i)) {
        const last = runs[runs.length - 1];
        if (last && last[last.length - 1].i === p.i - 1) last.push(p);
        else runs.push([p]);
      }
      for (const run of runs) {
        const xa = run[0].i * SEG + 4,
          xb = (run[run.length - 1].i + 1) * SEG - 4,
          dens = run.reduce((a, p) => a + DENS[p.layer], 0) / run.length;
        if (xb - xa < 150) continue;
        for (const dir of [1, -1]) {
          const n = Math.round(((xb - xa) / 100) * dens * (0.6 + rt() * 0.8)),
            v = 7 + rt() * 6;
          for (let j = 0; j < n; j++) {
            const [name, variant, livery] = plans[0].carOf(rt, true),
              x = xa + rt() * (xb - xa),
              z = k / 10 - 1.7 * dir * hand;
            const c = { mesh: null, k: 0, x, zs: k / 10, dir, v, xa, xb, turn: 0 };
            add(name, variant, livery, x, z, dir > 0 ? 0 : Math.PI, 1, 1, false, c);
            movers.push(c);
          }
        }
      }
    }
    const group = new THREE.Group(),
      stats = { segments: plans.length, buildings: 0, decor: 0, cars: 0, moving: movers.length, draws: 0, tris: 0 },
      M = new THREE.Matrix4(),
      Q = new THREE.Quaternion(),
      UP = new THREE.Vector3(0, 1, 0),
      V = new THREE.Vector3(),
      SC = new THREE.Vector3(),
      meshes = [];
    for (const g of all.groups()) {
      const d = INFRA.DEFS[g.name],
        t = INFRA.template(g.name, g.variant),
        n = g.n,
        at = all.things(g),
        // (a seed of the stretch's own: the same kind's windows light otherwise alike in every stretch)
        m = all.mesh(g, d, (((stats.draws * 0.37 + i0 * 0.113) % 1) + 1) % 1);
      at.forEach(({ x, z, ry, sx, s, c }, k) => {
        m.setMatrixAt(k, M.compose(V.set(x, 0, -z), Q.setFromAxisAngle(UP, ry), SC.set(s * sx, s, s)));
        if (c) Object.assign(c, { mesh: m, k });
      });
      m.instanceMatrix.needsUpdate = true;
      // (its `clean`: a tree's 2 sets it swaying)
      m.userData.kitA.z = d.clean ?? 1;
      if (g.stands) m.userData.kitA.y = -1;
      // (culled as one: a stretch that is out of the camera's sight, or of the sun's shadow box, is not drawn)
      m.computeBoundingSphere();
      const drives = at.some(q => q.c);
      // (a mesh of cars that move: they drive hundreds of metres from where they were set — its sphere is the whole
      // stretch's, or a car would vanish in the frame; found on the RTX 5080, 2026-12-22)
      if (drives) m.boundingSphere.set(V.set((i0 + i1 + 1) * (SEG / 2), 0, -150), (i1 - i0 + 1) * (SEG / 2) + 350);
      m.frustumCulled = true;
      // (cars that drive: their shadows are drawn every frame, those of what stands are kept)
      if (drives) SKY.moving(m);
      group.add(m);
      meshes.push(m);
      stats.draws++;
      stats.tris += t.tris * n;
      if (g.name.startsWith('car-')) stats.cars += n;
      else if (g.name === 'town-' + o.style) stats.buildings += n;
      else if (g.name !== 'town-street') stats.decor += n;
    }
    // the ground under it: the land's fields end at a town
    if (plans.length) {
      const K = KIT.open(hash(o.seed >>> 0, i0, i1));
      for (const p of plans)
        if (p.paved || o.season === 'winter')
          K.ink(p.ground).quadO(
            [p.i * SEG, 0.04, -16],
            [(p.i + 1) * SEG, 0.04, -16],
            [(p.i + 1) * SEG, 0.04, -(p.paved || p.depth)],
            [p.i * SEG, 0.04, -(p.paved || p.depth)],
            [0, 1, 0]
          );
        else
          K.ink(turf(o)).quadO(
            [p.i * SEG, 0.02, -16],
            [p.i * SEG + 1, 0.02, -16],
            [p.i * SEG + 1, 0.02, -17],
            [p.i * SEG, 0.02, -17],
            [0, 1, 0]
          );
      // (under the far houses a town's greens, not the land's fields in strips between the lanes)
      for (const p of plans)
        if (p.paved && p.depth > p.paved && o.season !== 'winter') {
          const z1 = p.depth + 8,
            end =
              o.sight && o.sight.water && Math.abs((p.i + 0.5) * SEG - o.sight.x) < o.sight.w
                ? o.sight.d - o.sight.fore
                : z1;
          K.ink(turf(o)).quadO(
            [p.i * SEG, 0.03, -p.paved],
            [(p.i + 1) * SEG, 0.03, -p.paved],
            [(p.i + 1) * SEG, 0.03, -Math.max(p.paved, Math.min(z1, end))],
            [p.i * SEG, 0.03, -Math.max(p.paved, Math.min(z1, end))],
            [0, 1, 0]
          );
        }
      const gm = KIT.mesh(KIT.close(), {}, 0);
      gm.castShadow = false;
      gm.userData.kitA.z = 1;
      gm.userData.own = true;
      group.add(gm);
      meshes.push(gm);
      stats.draws++;
    }
    return {
      group,
      stats,
      plans,
      meshes,
      movers,
      /* the traffic moves: dt seconds on */
      tick(dt) {
        const touched = new Set();
        for (const c of movers) {
          const lane = d => c.zs - 1.7 * d * hand;
          let x = c.x,
            z = lane(c.dir),
            ry = c.dir > 0 ? 0 : Math.PI;
          if (c.turn > 0) {
            // (turning round at the street's end: half a circle onto the other lane)
            c.turn = Math.max(0, c.turn - dt / 1.8);
            const u = 1 - c.turn,
              e = u * u * (3 - 2 * u);
            x = c.x - c.dir * Math.sin(Math.PI * e) * 2.2;
            z = lane(-c.dir) + (lane(c.dir) - lane(-c.dir)) * e;
            ry = (c.dir > 0 ? Math.PI : 0) + Math.PI * e * hand;
          } else {
            c.x += c.dir * c.v * dt;
            if (c.x > c.xb || c.x < c.xa) {
              c.x = Math.min(c.xb, Math.max(c.xa, c.x));
              c.dir = -c.dir;
              c.turn = 1;
            }
            x = c.x;
            z = lane(c.dir);
            ry = c.dir > 0 ? 0 : Math.PI;
          }
          const m = c.mesh;
          m.setMatrixAt(c.k, M.compose(V.set(x, 0, -z), Q.setFromAxisAngle(UP, ry), SC.set(1, 1, 1)));
          touched.add(m);
          const b = (m.userData.span ||= [Infinity, -Infinity, Infinity, -Infinity]);
          b[0] = Math.min(b[0], x);
          b[1] = Math.max(b[1], x);
          b[2] = Math.min(b[2], -z);
          b[3] = Math.max(b[3], -z);
        }
        // (each kind's sphere is round where its cars are now: out of the picture and of the sun's box they are not drawn)
        for (const m of touched) {
          m.instanceMatrix.needsUpdate = true;
          const b = m.userData.span;
          m.boundingSphere.center.set((b[0] + b[1]) / 2, 0, (b[2] + b[3]) / 2);
          m.boundingSphere.radius = Math.hypot(b[1] - b[0], b[3] - b[2]) / 2 + 12;
          b[0] = b[2] = Infinity;
          b[1] = b[3] = -Infinity;
        }
      },
      dispose() {
        for (const m of meshes) {
          if (m.userData.own) m.geometry.dispose();
          if (m.isInstancedMesh) m.dispose();
        }
      },
    };
  }

  /* The town further on, to where the land's hills begin (the user, 2026-12-22: "the tower stands in a field where
     the town is long over; as there is the blur, draw a town of little detail into the distance"): from where
     `plan` ends, quarters of 100 m by 100 (`town-quarter`) in stretches of FAR.LEN — denser and taller toward the
     middle, thinning out toward the sides and the back. Before the city's landmark only what is low enough, a
     boulevard on from the park, lawn under its foot; none in the water under a bridge. */
  const FAR = {
    LEN: 800,
    DEPTH: { village: 0, town: 0, city: 1500, big: 2600, metropolis: 3500 },
    HIGH: { town: 0, city: 0.03, big: 0.09, metropolis: 0.16 },
  };
  /* how far back the town goes */
  function depthOf(o) {
    const s = o.sight,
      d = FAR.DEPTH[o.size] || 0;
    if (!s) return d;
    return s.hill ? Math.max(1200, Math.min(d, s.d - s.front - 60)) : Math.max(d, s.d + s.back + 500);
  }
  function far(o, k) {
    const D = depthOf(o),
      s = o.sight,
      half = o.half || HALF[o.size],
      rnd = seeded(hash(o.seed >>> 0, k + 0x4000, 91)),
      by = new Map(),
      add = (v, x, z, sc) => {
        if (!by.has(v)) by.set(v, []);
        by.get(v).push(x, z, sc);
      },
      // (the columns stand so that one of them is the boulevard)
      off = s ? ((s.x % 100) + 100) % 100 : 50,
      W = OWN[o.style],
      tops = Object.fromEntries(
        ['low', 'mid', 'high', ...(W ? ['hill'] : [])].map(q => [q, topOf('town-quarter', o.style + '-' + q + '-a')])
      ),
      // (hillsides: three quarters side by side)
      slope = (x, z) =>
        !!W && seeded(hash(o.seed >>> 0, Math.floor(x / 300) + 0x4000, Math.floor(z / 100) * 7 + 13))() < W.hills;
    for (let c = 0; c < FAR.LEN / 100 && D; c++) {
      const x = k * FAR.LEN + c * 100 + off,
        near = plan(o, Math.floor(x / SEG)),
        z0 = (near ? near.depth : 700) + 55,
        dx = s ? Math.abs(x - s.x) : Infinity;
      for (let z = z0; z < D; z += 100) {
        const u = rnd(),
          v = rnd(),
          l = rnd() < 0.5 ? 'a' : 'b',
          jx = rnd() * 16 - 8,
          jz = rnd() * 16 - 8;
        if (s) {
          if (s.water && s.water(x - s.x, z - s.d, 60)) continue;
          if (dx < s.w / 2 + 50 && z > s.d - s.front - 60 && z < s.d + s.back + 50) {
            if (!s.water && !s.hill) add('lawn', x, z, 1);
            continue;
          }
          if (dx < 1 && z < s.d - s.front && !s.hill && !SIGHT.houses(s, z)) {
            add('green', x, z, 1);
            continue;
          }
        }
        const e = (x / half) ** 2 + 0.85 * (z / D) ** 2;
        if (u > 1.02 - smoothstep(0.45, 1.05, e)) continue;
        const cap = SIGHT.cap(s && !SIGHT.open(s, x - 50, x + 50, z) ? s : null, x - 50, x + 50, z),
          high = FAR.HIGH[o.size] * (1.3 - e) * (W ? W.high : 1),
          mid = 0.75 - 0.6 * e,
          want = v < high ? 'high' : v < high + mid ? 'mid' : 'low',
          q =
            slope(x, z) && tops.hill <= cap
              ? 'hill'
              : ['high', 'mid', 'low']
                  .slice(['high', 'mid', 'low'].indexOf(want))
                  .find(t => tops[t] <= Math.max(cap, tops.low));
        if (q === 'hill') add(o.style + '-hill-' + l, x, z, 1);
        else add(o.style + '-' + q + '-' + l, x + jx, z + jz, 0.92 + (u % 0.1) * 1.6);
      }
    }
    const group = new THREE.Group(),
      meshes = [],
      M = new THREE.Matrix4(),
      stats = { quarters: 0, draws: 0, tris: 0 };
    for (const [v, at] of by) {
      const t = INFRA.template('town-quarter', v),
        n = at.length / 3,
        m = KIT.instances(t, {}, n, (meshes.length * 0.31 + Math.abs(k) * 0.17) % 1);
      for (let i = 0; i < n; i++)
        m.setMatrixAt(
          i,
          M.makeScale(at[3 * i + 2], at[3 * i + 2], at[3 * i + 2]).setPosition(at[3 * i], 0, -at[3 * i + 1])
        );
      m.instanceMatrix.needsUpdate = true;
      m.userData.kitA.z = 1;
      m.castShadow = m.receiveShadow = false;
      m.computeBoundingSphere();
      group.add(m);
      meshes.push(m);
      stats.quarters += n;
      stats.draws++;
      stats.tris += n * t.tris;
    }
    return { group, meshes, stats, dispose: () => meshes.forEach(m => m.dispose()) };
  }

  return {
    FAR,
    far,
    depthOf,
    SEG,
    bunch,
    SIZES,
    HALF,
    STATION,
    GREEN,
    greens,
    CROSS,
    FIRST,
    ROAD,
    recipe,
    layerOf,
    plan,
    make,
    foot,
    SIGHT,
    topOf,
  };
})();
