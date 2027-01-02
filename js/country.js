'use strict';
/* The country between the towns (stage 4): what stands along the line where no town does — fields, meadows with
   cattle, woods, villages, wind turbines — and the road beside the railway.

   The line is cut into **stretches** of 400 m by their number k (world metres / 400). A stretch is *laid* far ahead
   of the camera (what it is, from its own seed; the land under it: `LAND.zone`) and *built* when the camera comes
   near (`make`: one group, an instanced mesh a kind and colour), let go behind it. Kinds:
   - farm: blocks of fields two or three deep, hedgerows, a farmstead, here and there a road over the line;
   - meadow: grass, hay, a herd, trees standing alone;
   - village: 400 m of `CITY`'s village — at the line, a road over it from its street, or set back behind a field;
   - wind: farmland with three turbines on it;
   - wild: the land's own hills and woods, a grove of the region's trees before them;
   - terraces, oasis, camp, mere: what only some countries have (js/dress.js: `kindOf`, the models too).
   Farmland and woods come in runs (`farmed`), not by the coin. Where a town is laid over a stretch (js/line.js) only
   its free 100 m pieces are dressed; it is made again when that changes.

   On the camera's side everything is low: fields, shrubs; by a town streets of low houses, industry, shops (js/front.js) — and the **road** along the line
   (most stretches; always by a town), with cars that drive with the train and against it. The road ends by turning
   away, toward the camera. */
const COUNTRY = (() => {
  const LEN = 400,
    SEG = 100,
    LAY = 2900, // metres ahead of the camera a stretch is laid: beyond what the land has built
    AHEAD = 750, // … and built
    BEHIND = 450,
    ROAD_Z = 24, // the road's middle, on the camera's side
    NEAR = 14, // where the land beside the line begins to be used, either side
    CARS = 15;
  const stretches = new Map();
  let scene,
    cars = null;

  /* what a style's farmland grows, its cattle, how its roads cross the line, what they are made of */
  const FARM = {
    russian: {
      crops: 'wheat wheat green rape ploughed stubble hay',
      herd: ['cow', 'horse'],
      cross: 'cross-manned:plates',
    },
    northern: { crops: 'wheat green rape maize stubble hay', herd: ['cow', 'sheep', 'horse'], cross: 'cross-half:red' },
    mediterranean: {
      crops: 'vineyard vineyard wheat stubble ploughed',
      herd: ['sheep', 'goat'],
      cross: 'cross-half:red',
    },
    american: { crops: 'maize maize wheat green stubble', herd: ['cow', 'horse'], cross: 'cross-half:american' },
    latin: { crops: 'maize green ploughed vineyard hay', herd: ['cow', 'horse'], cross: 'cross-open:buck' },
    chinese: { crops: 'paddy paddy green rape maize', herd: ['cow', 'goat'], cross: 'cross-manned:gates' },
    japanese: { crops: 'paddy paddy green', herd: ['cow'], cross: 'cross-half:yellow' },
    indian: { crops: 'paddy wheat green ploughed rape', herd: ['cow', 'goat'], cross: 'cross-manned:lifting' },
    arabian: { crops: 'stubble ploughed wheat', herd: ['camel', 'goat', 'sheep'], cross: 'cross-open:cross' },
    african: { crops: 'maize ploughed green stubble', herd: ['cow', 'goat'], cross: 'cross-open:cross' },
    // (`south`: below 43° N but for the mountains, where the summer is long and the water comes by channels, whatever the land is like)
    turan: {
      crops: 'wheat wheat stubble ploughed hay',
      south: 'cotton cotton wheat ploughed green',
      herd: ['sheep', 'horse', 'sheep', 'camel'],
      cross: 'cross-manned:plates',
    },
    tropical: { crops: 'paddy paddy paddy green maize', herd: ['buffalo', 'cow'], cross: 'cross-manned:gates' },
    // (cane, coffee in rows, red earth, zebu)
    brazilian: {
      crops: 'maize maize green ploughed vineyard hay',
      herd: ['cow', 'cow', 'horse'],
      cross: 'cross-open:cross',
    },
    british: {
      crops: 'green green green wheat rape hay',
      herd: ['sheep', 'sheep', 'cow', 'horse'],
      cross: 'cross-manned:gates',
    },
  };
  const hash = (a, b) => {
    let h = (Math.imul(a ^ 0x5bd1e995, 0x9e3779b1) ^ Math.imul(b + 0x7f4a, 0x85ebca6b)) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
    return (h ^ (h >>> 12)) >>> 0;
  };
  const u01 = (a, b) => seeded(hash(a, b))();
  /* the style of the country at world x */
  function style(x) {
    const c = WORLD.countries[BORDER.countryAt(x)];
    return c ? LINE.styleOf(c.iso, c.cont) : 'northern';
  }
  /* … and which side its roads keep to */
  function keepsLeft(x) {
    const c = WORLD.countries[BORDER.countryAt(x)];
    return ROADS.left(style(x), c && c.iso);
  }

  /* ---------- laid: what a stretch is ---------- */
  function lay(k) {
    // (the journey's own salt: another trip, another country)
    const salt = (JOURNEY.st.from * 31 + JOURNEY.st.to * 7 + CFG.seed) | 0,
      rnd = seeded(hash(k, salt)),
      // (how farmed the land is hereabouts: runs of a few kilometres)
      n = k / 6,
      i = Math.floor(n),
      f = smoothstep(0, 1, n - i),
      farmed = lerp(u01(i, salt + 1), u01(i + 1, salt + 1), f),
      // (what the land is like there: how much of it is farmed, js/biome.js)
      P = CLIME.at((k + 0.5) * LEN),
      few = Math.min(1, P.farm * 2.5),
      r = rnd(),
      // (a river runs through it: js/water.js; along a shore more of it is left wild: the water comes near)
      // (… or it lies on a strait's shore, or in it: js/strait.js)
      river = !!WATER.over(k * LEN - 10, (k + 1) * LEN + 10) || !!STRAIT.over(k * LEN - 10, (k + 1) * LEN + 10),
      sea = !!STRAIT.within(k * LEN - 60, (k + 1) * LEN + 60),
      own = style((k + 0.5) * LEN),
      // (a hillside of terraces is two stretches long at the least)
      only = river || P.wet > 0.2 ? '' : DRESS.kindOf(P, own, u01(k >> 1, salt + 6)),
      kind =
        river || (P.wet > 0.2 && u01(k >> 1, salt + 4) < 0.6)
          ? 'wild'
          : only && !(only !== 'terraces' && only !== 'mere' && k & 1)
            ? only
            : farmed < 1 - P.farm
              ? r < 1 - 0.28 * few
                ? 'wild'
                : r < 1 - 0.1 * few
                  ? 'meadow'
                  : 'village'
              : r < 0.5
                ? 'farm'
                : r < 0.68
                  ? 'meadow'
                  : r < 0.86
                    ? 'village'
                    : r < 0.92
                      ? 'wind'
                      : 'wild';
    const s = {
      k,
      x0: k * LEN,
      kind,
      style: own,
      left: keepsLeft((k + 0.5) * LEN),
      P,
      seed: hash(k, salt + 2),
      // (the road beside the line comes and goes by the kilometre)
      road: !river && u01(Math.floor(k / 4), salt + 3) < 0.25 + 0.5 * few,
      river,
      sea,
      zones: [],
      made: null,
      sig: '',
    };
    if (kind === 'village') {
      // at the line, or set back behind a field
      s.back = rnd() < 0.45 ? 0 : 62 + 10 * Math.floor(rnd() * 4);
      s.zones.push(LAND.zone({ x0: s.x0, x1: s.x0 + LEN, depth: s.back + 420, poles: true }));
    } else if (kind !== 'wild') s.zones.push(LAND.zone({ x0: s.x0, x1: s.x0 + LEN, depth: 360, soft: true }));
    // (a road over the line: every village at the line, a farm here and there)
    s.cross = kind === 'village' ? (s.back ? 0 : 205.5) : kind === 'farm' && rnd() < 0.4 ? 200 : 0;
    stretches.set(k, s);
    return s;
  }
  /* how tall a thing may stand whose far side is z from the line on the camera's side: under the line of sight from
     the camera at its lowest to our rails (the train is never hidden; the road before it may be) */
  const HEAD = z => 0.9 + 0.14 * (z - 2);
  /* the style's own houses that are low enough to stand before the train, or the bungalow */
  const LOW = new Map();
  function lowHouses(style) {
    let l = LOW.get(style);
    if (!l) {
      l = ['house-a', 'house-b', 'house-c'].filter(k => INFRA.template('town-' + style, k).max[1] < 7.7);
      l = l.map(k => ({ name: 'town-' + style, variant: k }));
      if (l.length < 2) for (const v of ['a', 'b']) l.push({ name: 'front-bungalow', variant: v });
      LOW.set(style, l);
    }
    return l;
  }
  /* the stretch's 100 m pieces that no town covers */
  function free(s) {
    return [0, 1, 2, 3].map(i => {
      const a = s.x0 + i * SEG,
        b = a + SEG;
      return !LINE.places.some(p => a < p.x + p.half + 5 && b > p.x - p.half - 5);
    });
  }
  /* the town whose land piece i of a stretch is */
  const placeAt = (s, i) =>
    LINE.places.find(p => !p.border && s.x0 + i * SEG < p.x + p.half + 5 && s.x0 + (i + 1) * SEG > p.x - p.half - 5);
  /* what stands on the camera's side, a piece of 100 m each: by a town more than fields (the user, 2026-12-22) —
     streets of low houses, industry, car parks and a filling station; the bigger the town and the nearer its station,
     the less land is left. Two pieces are mostly of one kind, so that a street runs on; a village at the line has a few
     houses too. All of it lives by the road along the line: where there is none, none of it. From a seed of its own:
     a stretch asks what its neighbours have */
  function builtOver(s, fr) {
    const what = ['', '', '', ''],
      rnd = seeded(hash(s.seed, 611));
    if (s.sea || !roadAt(s.k)) return what;
    for (let i = 0; i < 4; i++) {
      const p = fr[i] ? null : placeAt(s, i),
        u = rnd(),
        keep = i % 2 === 1 && rnd() < 0.75;
      if (p) {
        const far = Math.abs(s.x0 + (i + 0.5) * SEG - p.x) / p.half,
          mix =
            p.size === 'village'
              ? { homes: 5, '': 5 }
              : p.size === 'town'
                ? { homes: 5, works: 2, shops: 1.3, '': 1 + far * 2 }
                : { homes: 3.6, works: 3, shops: 2.4, '': far * 2.4 };
        let v = u * Object.values(mix).reduce((a, b) => a + b, 0);
        what[i] = keep && !fr[i - 1] ? what[i - 1] : Object.keys(mix).find(q => (v -= mix[q]) < 0) || '';
      } else if (s.kind === 'village' && !s.back) what[i] = keep ? what[i - 1] : u < 0.4 ? 'homes' : '';
      // (where the road turns away at the stretch's end there is no room)
      if ((i === 0 && corner(s.k, -1)) || (i === 3 && corner(s.k, 1))) what[i] = '';
    }
    return what;
  }
  /* does the farmland, and its earth road, go on beyond this stretch's end (d: −1, 1) */
  const farmsOn = (s, d) => {
    const q = stretches.get(s.k + d);
    return !!q && (q.kind === 'farm' || q.kind === 'wind') && free(q)[d < 0 ? 3 : 0];
  };
  /* The road beside the line: where the stretch wants one, and by a town. It never just stops: the stretch after its
     last one carries it away from the line in a wide bend, under the camera and out of the frame (`bends`; the user,
     2026-12-22: it broke off, the cars turned on the spot). So a stretch by a river has none unless a town makes it —
     the bend has to go somewhere —, and one stretch without a road between two with one has it too. Only by a town
     that ends at a river's bank does it turn off short (`corner`) */
  // (by a border, as by a river, there is no road beside the line: js/border.js)
  const postAt = k => LINE.places.some(p => p.border && k * LEN < p.x + p.half + 5 && (k + 1) * LEN > p.x - p.half - 5),
    riverAt = k => !!stretches.get(k)?.river || postAt(k),
    wants = k => {
      const s = stretches.get(k);
      if (!s || s.river || postAt(k)) return false;
      return free(s).some(f => !f) || (s.road && !riverAt(k - 1) && !riverAt(k + 1));
    },
    roadAt = k => wants(k) || (stretches.has(k) && !riverAt(k) && wants(k - 1) && wants(k + 1)),
    // the bends in stretch k: 1 from its west end on, −1 from its east end back
    bends = k => (!stretches.has(k) || riverAt(k) || roadAt(k) ? [] : [1, -1].filter(d => roadAt(k - d))),
    corner = (k, d) => roadAt(k) && !roadAt(k + d) && riverAt(k + d),
    { R: BEND, STEP: TURN } = ROADS.BEND,
    BENT = 17, // pieces of a bend
    SHARP = 12, // m: the corner's radius
    // the middle of a bend's road, a angle round it
    onBend = (d, a) => [(d > 0 ? 0 : LEN) + d * BEND * Math.sin(a), ROAD_Z + BEND * (1 - Math.cos(a))];

  /* ---------- built: what stands in it ---------- */
  /* → items { name, variant, livery, x (from the stretch's start), z (the world's: the far side negative), ry, sx,
     sz, s, fit: half its size along and across — it is laid on the land's slope }, and what is not instanced */
  function plan(s, fr) {
    if (s.sea) return { items: [], singles: [], cross: 0 };
    const items = [],
      singles = [],
      rnd = seeded(s.seed),
      F = FARM[s.style] || FARM.northern,
      P = s.P,
      R = BIOME.rowOf(P, (s.seed % 101) / 101),
      G = CITY.greens({ style: s.style, trees: R.town }),
      // (the region's crops, or what grows in such a land at all; by winter the fields are bare)
      crops = (
        P.S.bare > 0.5
          ? 'ploughed stubble green ploughed'
          : (P.lat < 43 && P.a !== 'puna' && F.south) || R.crops || F.crops
      ).split(' '),
      herds = R.herd || F.herd,
      wilds = DRESS.trees(P, P.lon < -30 ? R.west : R.trees).filter(t => t !== 'shrub'),
      any = l => l[Math.floor(rnd() * l.length)],
      open = (a, b) => {
        for (let i = Math.max(0, Math.floor(a / SEG)); i <= Math.min(3, Math.floor((b - 0.01) / SEG)); i++)
          if (!fr[i]) return false;
        return true;
      },
      put = (name, variant, livery, x, z, o = {}) => {
        const w = o.w ?? 1;
        // (a town keeps the far side to itself; what lies on the camera's side goes past it)
        if (z > NEAR || open(x - w, x + w))
          items.push({ name, variant, livery, x, z, ry: 0, sx: 1, sz: 1, s: 1, ...o });
      },
      liveries = (name, n = 9) => Object.keys(INFRA.DEFS[name].liveries).slice(0, n),
      tree = (sp, x, z, k = 1) =>
        ((w, o) => put('tree-' + sp, w.variant, w.livery, x, z, o))(FLORA.wear(sp, P, rnd(), rnd()), {
          ry: rnd() * 6.283,
          s: (0.8 + rnd() * 0.5) * k,
          up: sp === 'shrub' ? -0.3 : -0.05,
        }),
      // (planted by the houses, grown by itself further off)
      wood = () => (wilds.length && rnd() < 0.6 ? any(wilds) : any(G.garden)),
      shrub = (x, z) => tree('shrub', x, z, 1.1),
      // (none over a passing loop: js/loop.js)
      cross = s.cross && open(s.cross - 14, s.cross + 14) && !LOOP.near(s.x0 + s.cross, 15) ? s.cross : 0,
      road = roadAt(s.k),
      // the fields between xa and xb, zf … zf + 50·rows from the line, of one crop
      field = (crop, xa, xb, zf, rows, side = -1) => {
        const n = Math.max(1, Math.round((xb - xa) / 50)),
          w = (xb - xa) / n;
        for (let j = 0; j < rows; j++)
          for (let i = 0; i < n; i++)
            put('field', crop, '', xa + (i + 0.5) * w, side * (zf + 50 * j), {
              ry: side < 0 ? 0 : Math.PI,
              sx: w / 50,
              w: w / 2,
              fit: [w / 2, 50],
              up: 0.12,
            });
      },
      // along the line or away from it: a hedgerow of trees and shrubs
      hedge = (xa, za, xb, zb, thick) => {
        const l = Math.hypot(xb - xa, zb - za);
        for (let d = 2 + rnd() * 5; d < l; d += 5 + rnd() * 7) {
          const u = d / l,
            x = xa + (xb - xa) * u,
            z = za + (zb - za) * u;
          // (none on a road)
          if (legs.some(l => Math.abs(x - l) < 3.6) || (cross && Math.abs(x - cross) < 5.5)) continue;
          if (rnd() < thick) tree(wood(), x + rnd(), z + rnd());
          else if (rnd() < 0.6) shrub(x, z);
        }
      },
      earth = (xa, xb, z) => {
        const n = Math.max(1, Math.round((xb - xa) / 50));
        for (let i = 0; i < n; i++)
          put('road-country', 'earth', '', xa + ((i + 0.5) * (xb - xa)) / n, z, {
            sx: (xb - xa) / n / 100,
            sz: 0.7,
            w: (xb - xa) / n / 2,
            fit: [(xb - xa) / n / 2, 2],
            up: 0.1,
          });
      };
    /* the earth road between the fields runs on from farm to farm; where that ends it turns back between two fields, to
       the wood behind them: where along the stretch (`legs`) */
    const legs = [];
    if (s.kind === 'farm' || s.kind === 'wind')
      for (let i = 0; i < 4; i++) {
        if (!fr[i]) continue;
        if (i ? !fr[i - 1] : !farmsOn(s, -1)) legs.push(i * SEG + 0.9);
        if (i < 3 ? !fr[i + 1] : !farmsOn(s, 1)) legs.push((i + 1) * SEG - 0.9);
      }
    /* a farmstead between xa and xb, its yard's front at z: a house, a barn, garden, fence, a tractor, trees */
    const farmstead = (xa, xb, z) => {
      const T = 'town-' + s.style,
        lv = liveries(T),
        m = (xa + xb) / 2,
        c = any(lv);
      put(T, any(['house-a', 'house-b']), c, m - 12, -(z + 14), { up: -0.2 });
      put(T, 'house-c', any(lv), m + 12, -(z + 24), { up: -0.2 });
      put('town-garden', 'beds', '', m + 14, -(z + 8), { fit: [4, 5], up: 0.1 });
      put('car-tractor', '', any(liveries('car-tractor')), m + 1, -(z + 16), { ry: rnd() * 6 });
      for (let x = xa + 4; x < xb - 3; x += 4) if (Math.abs(x - m) > 3) put('town-fence', G.fence, '', x, -(z + 1));
      for (let i = 0; i < 9; i++) tree(wood(), xa + 3 + rnd() * (xb - xa - 6), -(z + 30 + rnd() * 18));
      tree(wood(), xa + 4, -(z + 10));
    };

    /* ----- the far side ----- */
    if (s.kind === 'farm' || s.kind === 'wind' || (s.kind === 'village' && s.back)) {
      const deep = s.kind === 'village' ? 1 : 3;
      // the blocks: 100 or 150 m along the line, a gap where the road crosses
      const cuts = [0];
      while (cuts[cuts.length - 1] < LEN) {
        const at = cuts[cuts.length - 1];
        let w = rnd() < 0.55 ? 100 : 150;
        if (LEN - at - w < 100) w = LEN - at;
        if (at < 200 && at + w > 200) w = 200 - at;
        cuts.push(at + w);
      }
      let last = '';
      for (let b = 0; b + 1 < cuts.length; b++) {
        const xa = cuts[b] + (cross && cuts[b] === 200 ? 7 : 2.5),
          xb = cuts[b + 1] - (cross && cuts[b + 1] === 200 ? 7 : 2.5);
        for (let j = 0; j < deep; j++) {
          const z = NEAR + 6 + j * 110;
          if (s.kind === 'farm' && j === 0 && xb - xa < 110 && rnd() < 0.22) {
            farmstead(xa, xb, z + 4);
            continue;
          }
          let crop = any(crops);
          if (crop === last) crop = any(crops);
          last = crop;
          // (what the region is known for: tea, coffee, sugar cane, palms in rows)
          const known = DRESS.plant(P, rnd(), rnd());
          if (known.startsWith('tree:')) {
            const rows = s.kind === 'village' ? 1 : 2,
              sp = known.slice(5);
            field('green', xa, xb, z, rows);
            for (let x = xa + 4; x < xb - 2; x += 8.8)
              for (let d = 4; d < rows * 50 - 2; d += 8.8) tree(sp, x + rnd() * 0.6, -(z + d + rnd() * 0.6), 0.95);
            continue;
          }
          if (known) crop = known;
          if (crop === 'vineyard' && rnd() < 0.5 && DRESS.groves(P)) {
            // (a grove of olives in place of a vineyard)
            const rows = s.kind === 'village' ? 1 : 2;
            field('ploughed', xa, xb, z, rows);
            for (let x = xa + 4; x < xb - 2; x += 8.4)
              for (let d = 4; d < rows * 50 - 2; d += 8.4) tree('olive', x + rnd() * 0.8, -(z + d + rnd() * 0.8), 1.05);
          } else field(crop, xa, xb, z, s.kind === 'village' ? 1 : 2);
        }
        if (rnd() < 0.55 && !(cross && cuts[b + 1] === 200))
          hedge(cuts[b + 1], -(NEAR + 60 + rnd() * 60), cuts[b + 1], -(NEAR + deep * 110), 0.5);
      }
      if (deep > 1) {
        // between the first fields and the second: an earth road; behind the second a hedgerow; a wood at the back
        earth(0, LEN, -(NEAR + 111));
        for (const x of legs)
          for (let i = 0; i < 4; i++)
            put('road-country', 'earth', '', x, -(NEAR + 109.5 + (i + 0.5) * 57), {
              ry: Math.PI / 2,
              sx: 0.57,
              sz: 0.7,
              w: 0.4,
              fit: [2, 28.5],
              up: 0.1,
            });
        hedge(0, -(NEAR + 220), LEN, -(NEAR + 220), 0.45);
        hedge(0, -(NEAR + 335), LEN, -(NEAR + 335), 0.8);
      }
      if (s.kind === 'wind')
        [70, 200, 330].forEach((x, i) => {
          if (open(x - 5, x + 5))
            singles.push({ name: 'works-turbine', x, z: -(NEAR + 225 + (i % 2) * 70), t: rnd() * 9 });
        });
      if (rnd() < 0.5) {
        const x = 40 + rnd() * 320;
        if (deep > 1)
          put('car-tractor', '', any(liveries('car-tractor')), x, -(NEAR + 111), {
            ry: rnd() < 0.5 ? 0 : Math.PI,
            up: 0.2,
          });
      }
    } else if (s.kind === 'meadow') {
      // grass and hay; the herd round a point of its own, all of one kind; trees standing alone, a wood behind
      const hay = rnd() < 0.45,
        hx = 80 + rnd() * 240,
        hz = 32 + rnd() * 30,
        beast = 'animal-' + any(herds),
        lv = liveries(beast);
      if (hay) field('hay', rnd() < 0.5 ? 2 : 202, rnd() < 0.5 ? 198 : 398, NEAR + 8, 2);
      const n = 8 + Math.floor(rnd() * 9);
      for (let i = 0; i < n; i++)
        put(
          beast,
          rnd() < 0.7 ? 'graze' : 'stand',
          rnd() < 0.7 ? lv[0] : any(lv),
          hx + (rnd() - 0.5) * 90,
          -(hz + (rnd() - 0.5) * 34),
          {
            ry: rnd() * 6.283,
            up: hay ? 0.1 : 0,
          }
        );
      for (let x = 2; x < LEN; x += 4) put('town-fence', 'rail', '', x, -(NEAR + 3));
      for (let i = 0; i < 12; i++) tree(wood(), rnd() * LEN, -(NEAR + 70 + rnd() * 120));
      for (let i = 0; i < 16; i++) shrub(rnd() * LEN, -(NEAR + 8 + rnd() * 160));
      hedge(0, -(NEAR + 215), LEN, -(NEAR + 215), 0.8);
      hedge(0, -(NEAR + 300), LEN, -(NEAR + 300), 0.9);
    } else if (s.kind === 'terraces') {
      /* a hillside of rice from the line up; the hill's wood on its top */
      const joins = d => (stretches.get(s.k + d) || {}).kind === 'terraces',
        foot = NEAR + 9,
        // (set out in spring, ripe in autumn: by the month, half a year off in the south)
        m = ((CLIME.day() / 30.4 + (P.lat < 0 ? 6 : 0)) % 12) + 1,
        lv = m < 3.5 || m > 11.5 ? 'bare' : m < 6 ? 'young' : m < 9.3 ? 'green' : 'gold';
      for (let i = 0; i < 4; i++) {
        // (it runs out where a town or a post has the next piece, too; one piece alone is no hill)
        const on = d => (i + d < 0 ? joins(-1) : i + d > 3 ? joins(1) : !!fr[i + d]);
        if (!fr[i] || (!on(-1) && !on(1))) continue;
        const v = !on(-1) ? 'left' : !on(1) ? 'right' : 'mid';
        put('dress-terrace', v, lv, 50 + i * SEG, -foot, { w: 49, y: 0.1 });
        for (let n = 0; n < 26; n++) {
          const x = i * SEG + rnd() * SEG,
            // (the hill runs out toward its ends)
            u = v === 'left' ? smoothstep(-2, 90, x) : v === 'right' ? 1 - smoothstep(310, 402, x) : 1,
            sp = wood(),
            w = FLORA.wear(sp, P, rnd(), rnd());
          if (u > 0.05)
            put('tree-' + sp, w.variant, w.livery, x, -(foot + DRESS.STEPS * DRESS.TREAD - 2 + rnd() * 44), {
              ry: rnd() * 6.283,
              s: 0.8 + rnd() * 0.5,
              y: DRESS.TOP * u - 0.1,
            });
        }
      }
    } else if (s.kind === 'oasis') {
      /* a pool, date palms round it thinning out into the sand, gardens, a few houses, camels at the water */
      const cx = 150 + rnd() * 100,
        cz = NEAR + 46,
        T = 'town-' + s.style,
        lv = liveries(T);
      put('dress-pool', '', '', cx, -cz, { w: 26, up: 0 });
      for (let i = 0; i < 95; i++) {
        const a = rnd() * 6.283,
          q = 1.15 + 3 * Math.pow(rnd(), 1.6),
          x = cx + Math.cos(a) * 26 * q,
          z = cz + Math.sin(a) * 15 * q;
        if (z > NEAR + 6) rnd() < 0.8 ? tree('date', x, -z) : shrub(x, -z);
      }
      for (let i = 0; i < 5; i++)
        put(T, any(['house-a', 'house-b', 'house-c']), any(lv), cx + 62 + i * 19, -(cz - 8 + rnd() * 26), {
          up: -0.2,
          ry: (rnd() - 0.5) * 0.3,
        });
      for (let i = 0; i < 6; i++)
        put('town-garden', rnd() < 0.5 ? 'crop' : 'beds', '', cx - 48 - (i % 3) * 10, -(cz - 8 + 11 * (i >> 1)), {
          up: 0.05,
        });
      const L = liveries('animal-camel');
      for (let i = 0; i < 7; i++)
        put('animal-camel', rnd() < 0.5 ? 'graze' : 'stand', any(L), cx - 26 + rnd() * 52, -(cz - 17 - rnd() * 8), {
          ry: rnd() * 6.283,
        });
      for (let i = 0; i < 26; i++) shrub(rnd() * LEN, -(NEAR + 8 + rnd() * 150));
    } else if (s.kind === 'mere') {
      /* a marsh: pools, reeds round them, birches thin and few, sedge */
      const wear = P.S.snow > 0.4 ? 'snow' : P.S.bare > 0.4 || P.S.dry > 0.6 ? 'dry' : 'green',
        pools = [];
      for (let i = 0; i < 46; i++) {
        const x = 24 + rnd() * (LEN - 48),
          z = NEAR + 12 + Math.pow(rnd(), 1.5) * 190,
          k = 0.6 + rnd() * 0.75;
        if (pools.some(q => Math.hypot((q[0] - x) / 1.7, q[1] - z) < 16 * (q[2] + k) * 0.75)) continue;
        pools.push([x, z, k]);
        put('dress-mere', rnd() < 0.5 ? 'a' : 'b', wear, x, -z, {
          ry: (rnd() - 0.5) * 0.7,
          s: k,
          fit: [17 * k, 9 * k],
          w: 20 * k,
          up: 0.02,
        });
        for (let j = 0; j < 16; j++) {
          const a = rnd() * 6.283,
            q = 1.02 + rnd() * 0.3;
          put(
            'dress-reeds',
            rnd() < 0.5 ? 'a' : 'b',
            wear,
            x + Math.cos(a) * 17 * k * q,
            -(z + Math.sin(a) * 9 * k * q),
            {
              ry: rnd() * 6.283,
              s: 0.7 + rnd() * 0.5,
            }
          );
        }
      }
      const dry = (x, z) => !pools.some(q => Math.hypot((q[0] - x) / 1.8, q[1] - z) < 11 * q[2]);
      for (let i = 0; i < 70; i++) {
        const x = rnd() * LEN,
          z = NEAR + 8 + Math.pow(rnd(), 0.8) * 210;
        if (dry(x, z)) rnd() < 0.42 && wilds.length ? tree(any(wilds), x, -z, 0.62) : shrub(x, -z);
      }
    } else if (s.kind === 'camp') {
      /* a few yurts, a car beside them, the herds round about */
      const cx = 120 + rnd() * 160,
        cz = NEAR + 26 + rnd() * 22,
        n = 2 + Math.floor(rnd() * 3),
        lv = liveries('dress-yurt');
      for (let i = 0; i < n; i++)
        put('dress-yurt', '', rnd() < 0.7 ? lv[0] : any(lv), cx + i * 12.5 + rnd() * 2, -(cz + rnd() * 9), {
          w: 4,
          up: -0.05,
          ry: (rnd() - 0.5) * 1.2,
        });
      put('car-pickup', '', any(liveries('car-pickup')), cx - 11, -(cz + 2), { ry: rnd() * 6, up: 0.05 });
      for (const [beast, m, bx] of [
        ['animal-horse', 9, cx - 62],
        ['animal-sheep', 22, cx + 96],
      ]) {
        const L = liveries(beast);
        for (let i = 0; i < m; i++)
          put(beast, rnd() < 0.7 ? 'graze' : 'stand', any(L), bx + (rnd() - 0.5) * 60, -(cz + 8 + (rnd() - 0.5) * 34), {
            ry: rnd() * 6.283,
          });
      }
      for (let i = 0; i < 40; i++) if (rnd() < P.shrub) shrub(rnd() * LEN, -(NEAR + 8 + rnd() * 160));
    } else if (s.kind === 'wild') {
      // a grove before the land's own woods: thick here, open there
      const lone = Math.max(clamp(P.wood * 1.7, 0, 1), wilds.includes('cactus') ? 0.35 : 0) * WATER.open(P),
        deep = P.wood > 0.7 ? 0.45 : 0,
        rocks = P.bare > 0.3 || P.near > 500;
      for (let i = 0; i < 110 + 110 * smoothstep(0.4, 0.9, P.wood); i++) {
        const x = rnd() * LEN,
          z = NEAR + 8 + Math.pow(rnd(), 0.8) * 150,
          thick = 0.5 + 0.5 * Math.sin(x / 47 + s.seed) * Math.sin(z / 29 + x / 90);
        if (wilds.length && rnd() < Math.min(1, 0.25 + deep + thick * 0.75) * lone) tree(any(wilds), x, -z, 1.1);
        else if (rnd() < P.shrub * 0.9 + 0.1 * lone) shrub(x, -z);
        else if (rocks && rnd() < 0.3)
          put(
            'land-rock',
            rnd() < 0.5 ? 'a' : 'b',
            P.dune > 0.5 ? 'sand' : P.k === 3 || P.k === 6 ? 'red' : 'grey',
            x,
            -z,
            {
              ry: rnd() * 6.283,
              s: 0.5 + rnd() * 1.1,
            }
          );
      }
    }

    if (s.kind === 'wild' && !s.river) HERD.graze(s, P, NEAR, LEN, put);

    // termites' mounds in the grass of Africa and Australia; reeds along the water
    if ((s.kind === 'wild' || s.kind === 'meadow') && DRESS.mounds(P))
      for (let i = 0; i < 7; i++)
        put(
          'dress-termites',
          rnd() < 0.5 ? 'a' : 'b',
          P.lon > 100 ? 'red' : 'brown',
          rnd() * LEN,
          -(NEAR + 10 + rnd() * 120),
          {
            ry: rnd() * 6.283,
            s: 0.7 + rnd() * 0.7,
          }
        );
    if (s.kind === 'wild' && (s.river || P.wet > 0.2)) {
      const lv = P.S.snow > 0.4 ? 'snow' : P.S.bare > 0.4 || P.S.dry > 0.6 ? 'dry' : 'green';
      for (let i = 0; i < 1500; i++) {
        const x = rnd() * LEN,
          z = i % 4 ? -(12 + rnd() * 170) : 12 + rnd() * 60,
          h = LAND.height(s.x0 + x, z),
          thick = 0.5 + 0.5 * Math.sin((s.x0 + x) / 19) * Math.sin(z / 23 + 1);
        if (h < WATER.LEVEL + 0.9 && h > WATER.LEVEL - 0.7 && rnd() < thick)
          put('dress-reeds', rnd() < 0.5 ? 'a' : 'b', lv, x, z, {
            ry: rnd() * 6.283,
            s: 0.8 + rnd() * 0.5,
            y: Math.max(h, WATER.LEVEL - 0.3),
            wet: true,
          });
      }
    }

    /* ----- the road over the line ----- */
    if (cross) {
      // (half barriers stand on the side one keeps to: the yellow ones are the left hand's)
      const by = F.cross.startsWith('cross-half') ? s.left : null,
        [name, variant] = (by === null ? F.cross : by ? 'cross-half:yellow' : F.cross.replace('yellow', 'red')).split(
          ':'
        ),
        kind = name === 'cross-open' ? 'earth' : 'asphalt',
        // (to the village's street; past the first fields; on the camera's side out of the frame)
        end = s.kind === 'village' && fr.every(Boolean) ? CITY.FIRST - CITY.ROAD + 2.4 : NEAR + 335;
      singles.push({ name, variant, x: cross, z: 0, cross: true });
      const leg = (za, zb) => {
        const n = Math.max(1, Math.round(Math.abs(zb - za) / 60));
        for (let i = 0; i < n; i++)
          put('road-country', kind, '', cross, za + ((i + 0.5) * (zb - za)) / n, {
            ry: Math.PI / 2,
            sx: Math.abs(zb - za) / n / 100,
            fit: [2, Math.abs(zb - za) / n / 2],
            up: 0.03,
            w: 5,
          });
      };
      leg(-12.4, -end);
      // (it runs into the road along the line and out of it again: nothing of its edges over that)
      if (road) leg(12.4, ROAD_Z - 2.6);
      leg(road ? ROAD_Z + 2.6 : 12.4, 136);
    }

    /* ----- the camera's side: nothing tall ----- */
    const town = i => i >= 0 && i < 4 && !fr[i],
      // (so far behind the road that a crop does not hide the cars' wheels)
      zf = road ? ROAD_Z + 11 : NEAR + 3,
      placeOf = i => placeAt(s, i),
      what = builtOver(s, fr),
      // (what stands on either side of piece i, in the next stretch too)
      beside = i => {
        if (i >= 0 && i < 4) return what[i];
        const q = stretches.get(s.k + (i < 0 ? -1 : 1));
        return q ? builtOver(q, free(q))[i < 0 ? 3 : 0] : '';
      };
    /* one piece built over. Everything goes in at the distance its height asks for (`HEAD`) */
    const fleet = [];
    for (let n = 0; n < 4; n++) {
      // (few makes a stretch: each is a draw of its own)
      const mix = Object.keys(ROADS.FLEET[s.style] || ROADS.FLEET.russian).filter(
          c => !['bus', 'decker', 'truck', 'tractor', 'rickshaw', 'police', 'police-us', 'ambulance'].includes(c)
        ),
        c = 'car-' + any(mix);
      fleet.push([c, any(liveries(c))]);
    }
    const back = (name, variant, sc = 1) => {
      // the nearest to the line a thing's front may be
      const t = INFRA.template(name, variant);
      return Math.max(ROAD_Z + 9, 2 + (t.max[1] * sc - 0.9) / 0.14 + 0.3) - t.min[2] * sc;
    };
    function built(kind, i, low, bush) {
      const xa = i * SEG,
        style = placeOf(i)?.style || s.style,
        clear = (a, b) => !cross || b < cross - 8 || a > cross + 8,
        put1 = (name, variant, livery, x, z, o) => {
          const t = INFRA.template(name, variant);
          if (clear(xa + x + t.min[0], xa + x + t.max[0])) low(name, variant, livery, xa + x, z, { up: -0.05, ...o });
        },
        // a young tree: as tall as its place allows
        sapling = (x, z) => {
          const sp = any(G.garden),
            w = FLORA.wear(sp, P, rnd(), rnd()),
            t = INFRA.template('tree-' + sp, w.variant),
            // (its crown reaches toward the line, whichever way it is turned)
            wide = Math.hypot(Math.max(t.max[0], -t.min[0]), Math.max(t.max[2], -t.min[2])),
            sc = Math.min(0.95, HEAD(z) / (t.max[1] + 0.14 * wide)) * (0.75 + rnd() * 0.24);
          low('tree-' + sp, w.variant, w.livery, xa + x, z, { ry: rnd() * 6, s: sc, up: -0.05 });
        },
        car = (x, z, ry) => {
          const c = any(fleet);
          put1(c[0], '', c[1], x, z, { ry, up: 0.09 });
        };
      // a yard's way in from the road
      const gateway = x => {
        const [za, zb] = [ROAD_Z + 4.4, zf + 1];
        put1('town-cross', '', '', x, (za + zb) / 2, { ry: Math.PI / 2, sx: (zb - za) / 10, up: 0.03 });
        put1('town-mouth', 'verge', '', x, za, { ry: Math.PI / 2, up: 0.03 });
      };
      if (kind === 'homes') {
        const H = lowHouses(style),
          lv = H.map(h => liveries(h.name)),
          front = Math.max(...H.map(h => back(h.name, h.variant))) + 1,
          st = front + 5.5, // the street before the houses, its middle
          // (the crossing's own road leads to it; else a way of its own: at every other piece, and at the street's ends)
          at = cross ? cross - xa : -99,
          side = (i % 2 === 0 || beside(i - 1) !== 'homes') && !(at > -4 && at < CITY.CROSS + 4),
          tail = beside(i + 1) !== 'homes' && !(at > SEG - CITY.CROSS - 4 && at < SEG + 8),
          x0 = side || (at > -4 && at < CITY.CROSS + 4) ? CITY.CROSS : 1,
          x1 = tail ? SEG - CITY.CROSS : SEG,
          za = ROAD_Z + 4.4,
          zb = st - 5.4;
        // the street, as far as the road over the line and on beyond it
        for (const [a, b] of at > 0 && at < SEG
          ? [
              [0, at - 3.4],
              [at + 3.4, SEG],
            ]
          : [[0, at >= SEG && at < SEG + 8 ? at - 3.4 : SEG]])
          if (b - a > 3)
            items.push({
              name: 'town-street',
              variant: style,
              livery: '',
              x: xa + (a + b) / 2,
              z: st,
              ry: 0,
              sx: (b - a) / SEG,
              sz: 1,
              s: 1,
              fit: [(b - a) / 2, 5.5],
              up: 0.03,
            });
        for (const x of [side && CITY.CROSS / 2, tail && SEG - CITY.CROSS / 2])
          if (x) {
            put1('town-cross', '', '', x, (za + zb) / 2, { ry: Math.PI / 2, sx: (zb - za) / 10, up: 0.02 });
            put1('town-mouth', 'verge', '', x, za, { ry: Math.PI / 2, up: 0.03 });
            put1('town-mouth', 'kerb', '', x, zb, { ry: -Math.PI / 2, up: 0.04 });
          }
        for (const row of [front, st + 5.5 + 11]) {
          let x = x0 + 2 + rnd() * 3;
          for (let n = 0; n < 12; n++) {
            const h = Math.floor(rnd() * H.length),
              t = INFRA.template(H[h].name, H[h].variant),
              w = t.max[0] - t.min[0];
            if (x + w > x1 - 2) break;
            if (rnd() < 0.88) {
              put1(H[h].name, H[h].variant, any(lv[h].slice(0, 3)), x - t.min[0], row);
              if (rnd() < 0.4) car(x + w + 1.7, row - 2.5, Math.PI / 2);
            }
            x += w + 3.6 + rnd() * 3;
          }
        }
        // the gardens behind them, toward the line: beds, young trees; a fence along the road
        for (let x = x0 + 6; x < x1 - 5; x += 9.5) {
          const u = rnd();
          if (u < 0.35 && front - 12 > zf + 6)
            put1('town-garden', rnd() < 0.7 ? 'beds' : 'crop', '', x, (zf + front - 9) / 2, { up: 0 });
          else if (u < 0.75) sapling(x + rnd() * 3, zf + 2 + rnd() * 3);
          else bush(xa + x, zf + 1 + rnd() * 3);
        }
        for (let x = x0 + 2; x < x1; x += 4) if (rnd() < 0.93) low('town-fence', G.fence, '', xa + x, zf - 1.6);
        for (let x = x0 + 4; x < x1; x += 14) if (rnd() < 0.6) sapling(x, st + 5);
      } else if (kind === 'works') {
        const y = rnd() < 0.5 ? 'concrete' : rnd() < 0.5 ? 'asphalt' : 'gravel';
        for (const x of [25, 75]) put1('front-yard', y, '', x, zf + 40, { fit: [25, 20], up: 0.02 });
        const all = [
          ['front-workshop', rnd() < 0.5 ? 'brick' : 'render'],
          ['front-depot', ''],
          ['front-garages', rnd() < 0.5 ? 'brick' : 'panel'],
          ['front-tanks', ''],
          ['front-boxes', 'a'],
          ['front-boxes', 'b'],
          ['front-heaps', ''],
          ['front-piles', ''],
        ];
        // two lines of them, no thing twice
        for (const z of [0, 24]) {
          let x = 3 + rnd() * 5;
          for (let n = 0; n < 6 && all.length; n++) {
            const [name, v] = all.splice(Math.floor(rnd() * all.length), 1)[0],
              t = INFRA.template(name, v),
              w = t.max[0] - t.min[0];
            if (x + w > SEG - 2) continue;
            const lv = INFRA.DEFS[name].liveries ? any(liveries(name)) : '';
            put1(name, v, lv, x - t.min[0], Math.max(back(name, v), zf + 13) + z + rnd() * 3, { up: 0.06 });
            x += w + 5 + rnd() * 5;
          }
        }
        for (const x of [25, 75]) put1('front-yard', y, '', x, zf + 60, { sz: 0.5, fit: [25, 10], up: 0.02 });
        for (let n = 0; n < 5; n++) car(8 + n * 2.8 + (i % 2) * 22, zf + 4, Math.PI / 2);
        // (a lorry on its yard, or a long one)
        const lorry = rnd() < 0.5 ? 'car-truck' : 'car-semi';
        if (rnd() < 0.8) put1(lorry, '', any(liveries(lorry)), 68 + rnd() * 18, zf + 4.5, { up: 0.09 });
        // (its fence, open where one drives in)
        for (const x of [11, 33, 67, 89]) put1('side-fence', 'mesh', '', x, zf - 1.8, { sx: 0.88 });
        gateway(50);
      } else {
        // shops: a car park with its cars, a flat store behind it, a filling station by the road
        const fuel = rnd() < 0.55,
          x0 = fuel ? 50 : 0;
        if (fuel) {
          put1('front-yard', 'asphalt', '', 25, zf + 40 - 4, { fit: [25, 20], up: 0.02 });
          put1('front-fuel', '', any(liveries('front-fuel')), 24, back('front-fuel', '') + 1, { up: 0.08 });
          put1('front-yard', 'asphalt', '', 25, zf + 56, { sz: 0.5, fit: [25, 10], up: 0.02 });
          for (const x of [14, 21]) car(x, back('front-fuel', '') - 1.2, 0);
          put1('front-depot', '', any(liveries('front-depot')), 25, zf + 40, { up: 0.08 });
        }
        for (let x = x0 + 25; x < SEG; x += 50) {
          put1('front-yard', 'parking', '', x, zf + 36, { fit: [25, 20], up: 0.02 });
          put1('front-yard', 'asphalt', '', x, zf + 56, { sz: 0.5, fit: [25, 10], up: 0.02 });
          for (const z of [zf + 36 - 32.6, zf + 36 - 27.4, zf + 36 - 12.6, zf + 36 - 7.4])
            for (let b = 0; b < 18; b++)
              if (rnd() < 0.42) car(x - 22.1 + b * 2.6, z, rnd() < 0.5 ? Math.PI / 2 : -Math.PI / 2);
        }
        for (const x of [25, 75]) gateway(x);
        for (let x = x0 + 6; x < SEG; x += 12) if (rnd() < 0.7 && Math.abs((x % 50) - 25) > 8) sapling(x, zf - 2);
      }
    }
    const small = seeded(s.seed ^ 0x51f15e); // (a stream of its own for what is new: the rest stays where it was)
    for (let i = 0; i < 4; i++) {
      const xa = i * SEG,
        gap = x => cross && Math.abs(x - cross) < 8,
        // (what stands by a town is not kept out of it)
        low = (name, variant, livery, x, z, o = {}) => {
          if (!gap(x)) items.push({ name, variant, livery, x, z, ry: 0, sx: 1, sz: 1, s: 1, ...o });
        },
        // what the land has: a shrub, or something smaller, a few together
        bush = (x, z) => {
          const u = rnd(),
            v = rnd(),
            ry = rnd() * 6,
            k = rnd(),
            kinds = (P.t < 0.5 ? P.A : P.B).low,
            // (under snow only what stands out of it)
            sp = P.S.snow > 0.6 ? 'shrub' : kinds[Math.floor(small() * kinds.length)],
            one = (sp, x, z, u, v, ry, k) => {
              const w = FLORA.wear(sp, P, u, v);
              low('tree-' + sp, w.variant, w.livery, x, z, { ry, s: 0.8 + k * 0.6, up: sp === 'shrub' ? -0.3 : -0.05 });
            };
          one(sp, x, z, u, v, ry, k);
          if (sp !== 'shrub')
            for (let n = 2 + Math.floor(small() * 4); n > 0; n--)
              one(sp, x + (small() - 0.5) * 7, z + small() * 6, (u + 0.2 * small()) % 1, small(), small() * 6, small());
        };
      if (road) low('road-country', 'asphalt', '', xa + 50, ROAD_Z);
      const byTown = town(i);
      if (byTown && !placeOf(i)) {
        // (before a border post the land is left alone: js/border.js)
        // (nor does anything grow out of a ferry's quay)
        for (let n = 0; n < 14; n++) {
          const x = xa + rnd() * SEG,
            // (not on the road, where there is one)
            z = (road ? zf : NEAR + 6) + Math.pow(rnd(), 1.3) * 60;
          if (!LINE.places.some(p => p.port && Math.abs(s.x0 + x - p.x) < p.half + 3)) bush(x, z);
        }
      } else if (what[i]) built(what[i], i, low, bush);
      else if (byTown || !['wild', 'meadow', 'oasis', 'camp', 'mere'].includes(s.kind)) {
        // fields: up to 200 m of a crop, a low one before a high one; by a town a fence before them (no small
        // allotments there: the user, 2026-12-22 — the fields before a station were too small)
        if (byTown) for (let x = 2; x < SEG; x += 4) if (rnd() < 0.94) low('town-fence', G.fence, '', xa + x, zf + 0.6);
        const like = n => n >= 0 && n < 4 && !what[n] && town(n) === byTown;
        if (i % 2 === 0 || !like(i - 1)) {
          const two = i % 2 === 0 && like(i + 1),
            a = xa + 2.5,
            b = xa + (two ? 200 : 100) - 2.5,
            lowCrops = crops.filter(c => !['maize', 'vineyard', 'rape'].includes(c)),
            c0 = any(lowCrops);
          for (const [p, q] of cross && cross > a && cross < b + 10
            ? [
                [a, cross - 7],
                [cross + 7, b],
              ].filter(e => e[1] - e[0] > 20)
            : [[a, b]])
            field(c0, p, q, zf + (byTown ? 2 : 0), 2, 1);
        }
        for (let n = 0; n < 3; n++) bush(xa + rnd() * SEG, zf - 1.5);
      } else for (let n = 0; n < 16; n++) bush(xa + rnd() * SEG, zf + 2 + Math.pow(rnd(), 1.3) * 60);
    }
    /* the road's ends: a wide bend away from the line, a corner where there is no room for one; what would stand on
       them is not laid */
    const way = [],
      paved = [];
    for (const d of bends(s.k))
      for (let i = 0; i < BENT; i++) {
        const a = (i + 0.5) * TURN,
          [x, z] = onBend(d, a);
        way.push([x, z], onBend(d, i * TURN));
        paved.push({ name: 'road-bend', variant: '', livery: '', x, z, ry: -d * a, sx: 1, sz: 1, s: 1, up: 0.02 });
      }
    for (const d of [-1, 1])
      if (corner(s.k, d)) {
        const x = d < 0 ? 3.4 : LEN - 3.4;
        for (let z = ROAD_Z + 8; z < 130; z += 9) way.push([x, z]);
        for (const z of [ROAD_Z + 52.6, ROAD_Z + 152.6])
          paved.push({
            name: 'road-country',
            variant: 'asphalt',
            livery: '',
            x,
            z,
            ry: Math.PI / 2,
            sx: 1,
            sz: 1,
            s: 1,
            up: 0.02,
          });
      }
    // (what is small enough to stand in a border's fence does not: its fields end before it)
    const kept = items.filter(it => it.fit || BORDER.clear(s.x0 + it.x, it.z, 4));
    if (!way.length) return { items: kept, singles, cross };
    const M = new THREE.Matrix4(),
      B = new THREE.Box3(),
      blocks = it => {
        // (a field begins at its front edge, before the road, and reaches over it)
        if ((it.z < ROAD_Z && it.name !== 'field') || it.name === 'road-country') return false;
        const t = INFRA.template(it.name, it.variant);
        M.compose(_p.set(it.x, 0, it.z), _q.setFromAxisAngle(UP, it.ry), _v.set(it.s * it.sx, it.s, it.s * it.sz));
        B.min.set(...t.min);
        B.max.set(...t.max);
        B.applyMatrix4(M);
        return way.some(([x, z]) => x > B.min.x - 5.5 && x < B.max.x + 5.5 && z > B.min.z - 5.5 && z < B.max.z + 5.5);
      };
    // (where a field gave way to the bend: shrubs in the grass)
    const wild = kept
      .filter(it => it.name === 'field' && it.z > 0 && blocks(it))
      .flatMap(it =>
        Array.from({ length: 5 }, () => {
          const w = FLORA.wear('shrub', P, rnd(), rnd()),
            x = it.x + (rnd() - 0.5) * 100 * it.sx * 0.5,
            z = it.z + 4 + rnd() * 44;
          return {
            name: 'tree-shrub',
            variant: w.variant,
            livery: w.livery,
            x,
            z,
            ry: rnd() * 6,
            sx: 1,
            sz: 1,
            s: 0.8 + rnd() * 0.7,
            up: -0.3,
          };
        })
      )
      .filter(it => !(cross && Math.abs(it.x - cross) < 8));
    return {
      items: kept
        .concat(wild)
        .filter(it => !blocks(it))
        .concat(paved),
      singles,
      cross,
    };
  }

  const _m = new THREE.Matrix4(),
    _s = new THREE.Matrix4(),
    _q = new THREE.Quaternion(),
    _p = new THREE.Vector3(),
    _v = new THREE.Vector3(),
    UP = new THREE.Vector3(0, 1, 0);
  /* where an item goes: on the land's slope if it has a size (`fit`), else upright on it */
  function matrix(s, it) {
    const x = s.x0 + it.x,
      up = it.up || 0;
    _m.compose(_p.set(0, 0, 0), _q.setFromAxisAngle(UP, it.ry), _v.set(it.s * it.sx, it.s, it.s * it.sz));
    if (it.fit) {
      // (a field's origin is its front edge: its middle is half its depth behind)
      const [hx, hz] = it.fit,
        far = it.name === 'field' ? (it.ry ? 1 : -1) * hz : 0,
        za = far ? it.z : it.z - hz,
        zb = far ? it.z + far : it.z + hz,
        h = [
          [x - hx, za],
          [x + hx, za],
          [x - hx, zb],
          [x + hx, zb],
        ].map(p => LAND.height(p[0], p[1])),
        gx = (h[1] + h[3] - h[0] - h[2]) / (4 * hx),
        gz = (h[2] + h[3] - h[0] - h[1]) / (2 * (zb - za)),
        y = (h[0] + h[1] + h[2] + h[3]) / 4 + gz * (it.z - (za + zb) / 2);
      _s.set(1, 0, 0, it.x, gx, 1, gz, y + up, 0, 0, 1, it.z, 0, 0, 0, 1);
      return _m.premultiply(_s);
    }
    return _m.setPosition(it.x, it.y ?? LAND.height(x, it.z) + up, it.z);
  }

  function make(s) {
    const fr = free(s),
      group = new THREE.Group(),
      meshes = [],
      all = CITY.bunch(),
      P = plan(s, fr),
      out = { group, meshes, units: [], village: null, cross: null, queue: [], draws: 0 };
    for (const it of P.items) {
      // (nothing grows in the water)
      if (!it.wet && LAND.height(s.x0 + it.x, it.z) < -2.5) continue;
      all.put(it.name + '|' + it.variant, it.livery, it, () => ({ name: it.name, variant: it.variant }));
    }
    let n = 0;
    for (const g of all.groups()) {
      const d = INFRA.DEFS[g.name],
        m = all.mesh(g, d, (n++ * 0.37 + ((s.k % 7) + 7) * 0.113) % 1);
      all.things(g).forEach((it, i) => m.setMatrixAt(i, matrix(s, it)));
      m.instanceMatrix.needsUpdate = true;
      m.userData.kitA.z = d.clean ?? 1;
      if (g.name.startsWith('car-')) m.userData.kitA.y = -1; // (all of these stand: lamps out)
      m.computeBoundingSphere();
      m.frustumCulled = true;
      group.add(m);
      meshes.push(m);
    }
    for (const q of P.singles) {
      if (!q.cross && LAND.height(s.x0 + q.x, q.z) < -2.5) continue;
      const u = INFRA.make(q.name, { variant: q.variant, seed: (s.seed % 97) / 97 });
      u.mesh.position.set(q.x, q.cross ? 0 : LAND.height(s.x0 + q.x, q.z) - 0.3, q.z);
      u.st = q.cross ? { open: 1, t: 0 } : { t: q.t };
      u.t0 = q.t || 0;
      u.set(u.st);
      if (!q.cross) SKY.moving(u.mesh);
      group.add(u.mesh);
      meshes.push(u.mesh);
      out.units.push(u);
      // (what is known of it: js/crossing.js moves its barriers and the cars over it)
      if (q.cross)
        out.cross = {
          u,
          x: s.x0 + q.x,
          shut: null,
          held: false,
          style: s.style,
          left: s.left,
          village: s.kind === 'village' && fr.every(Boolean) ? CITY.FIRST : 0,
          end: NEAR + 330,
          road: roadAt(s.k),
          lane: q.name === 'cross-open' ? 1.15 : 1.7,
          stop: q.variant === 'plates' ? 9.3 : 8,
          top: q.name === 'cross-open' ? 6.5 : 10,
        };
    }
    // the village: CITY's, its middle at the stretch's
    if (s.kind === 'village' && fr.every(Boolean)) {
      const c = CITY.make(
        {
          style: s.style,
          left: s.left,
          size: 'village',
          seed: s.seed % 100000,
          back: s.back,
          gate: !!P.cross,
          season: s.P.S.name,
          turf: CLIME.turf(s.P),
          trees: (s.P.t < 0.5 ? s.P.A : s.P.B).town,
        },
        -2,
        1
      );
      c.group.position.set(LEN / 2, 0, -s.back);
      group.add(c.group);
      out.village = c;
    }
    out.draws = meshes.length + (out.village ? out.village.meshes.length : 0);
    return out;
  }
  function unmake(s) {
    const m = s.made;
    if (!m) return;
    scene.remove(m.group);
    for (const q of m.meshes) {
      forget(q);
      if (q.isInstancedMesh) q.dispose();
    }
    if (m.village) {
      for (const q of m.village.meshes) forget(q);
      m.village.dispose();
    }
    s.made = null;
  }
  function drop(s) {
    unmake(s);
    for (const z of s.zones) LAND.unzone(z);
    stretches.delete(s.k);
  }

  /* ---------- the cars on the road beside the line ---------- */
  /* a few cars for as long as the wallpaper runs: one that has left the frame comes in again at an edge of it, on
     its own side of the road, where there is a road; at the road's end a car turns off with it */
  function makeCars() {
    const fleet = [
        'sedan',
        'hatch',
        'suv',
        'van',
        'sedan',
        'truck',
        'wagon',
        'bus',
        'pickup',
        'hatch',
        'minibus',
        'suv',
        'semi',
        'hatch',
        'help',
      ],
      rnd = seeded(CFG.seed * 977 + 5);
    cars = [];
    for (let i = 0; i < CARS; i++) {
      // (the last one comes with a blue light: `help`)
      const name = fleet[i] === 'help' ? 'police' : fleet[i],
        lv = Object.keys(INFRA.DEFS['car-' + name].liveries),
        u = INFRA.make('car-' + name, { livery: lv[Math.floor(rnd() * lv.length)], seed: rnd() });
      SKY.moving(u.mesh);
      u.mesh.visible = false;
      scene.add(u.mesh);
      cars.push({
        u,
        dir: i % 2 ? 1 : -1,
        x: 0,
        z: 0,
        off: null,
        on: false,
        wait: i * 1.7,
        help: name !== fleet[i],
        st: {},
      });
    }
    cars.rnd = rnd;
  }
  /* What drives there is what the country's towns have (`ROADS.FLEET`), and not the same few for ever: before a car comes
     into the frame again it is, now and then, another one — always if it is one of another country's. One lorry with a
     trailer at a time. → is it there (a new kind's template is made in a step of its own) */
  const AGAIN = 0.35,
    SEMI = 0.7; // its weight among the others
  function renew(c) {
    const st = style();
    if (!c.next) {
      if (c.of === st && cars.rnd() > AGAIN) return true;
      const F = Object.entries(ROADS.FLEET[st] || ROADS.FLEET.northern).filter(([k]) => !/police|ambulance/.test(k));
      if (!cars.some(q => q !== c && q.on && q.u.name === 'car-semi')) F.push(['semi', SEMI]);
      let x = cars.rnd() * F.reduce((a, q) => a + q[1], 0);
      const name = 'car-' + (F.find(q => (x -= q[1]) <= 0) || F[0])[0],
        lv = Object.keys(INFRA.DEFS[name].liveries);
      c.next = { name, livery: lv[Math.floor(cars.rnd() * lv.length)], seed: cars.rnd() };
    }
    const { name, ...o } = c.next,
      u = INFRA.staged(() => INFRA.make(name, o));
    if (!u) return false;
    c.next = null;
    c.of = st;
    swap(c, u);
    return true;
  }
  function swap(c, u) {
    scene.remove(c.u.mesh);
    forget(c.u.mesh);
    SKY.moving(u.mesh);
    u.mesh.visible = false;
    scene.add(u.mesh);
    c.u = u;
  }
  /* the one with the blue light: seldom, a police car (the country's own) or an ambulance, called out or not. Another
     mesh each time, let go of the last; → is it to come */
  function helper(c) {
    if (cars.rnd() < 0.6) return ((c.wait = 20 + cars.rnd() * 40), false);
    const kind = cars.rnd() < 0.4 ? 'ambulance' : style() === 'american' ? 'police-us' : 'police';
    if (c.u.name !== 'car-' + kind) {
      const lv = Object.keys(INFRA.DEFS['car-' + kind].liveries),
        u = INFRA.staged(() =>
          INFRA.make('car-' + kind, { livery: lv[Math.floor(cars.rnd() * lv.length)], seed: cars.rnd() })
        );
      if (!u) return ((c.wait = 0), false);
      swap(c, u);
    }
    c.st.call = cars.rnd() < 0.65;
    return true;
  }
  const V = { 1: 21, '-1': 18 }; // m/s with the train and against it: a lane runs at one speed
  function drive(dt, cx, vx, half) {
    const left = keepsLeft() ? -1 : 1,
      edge = half + 40;
    for (const c of cars) {
      if (!c.on) {
        c.wait -= dt;
        if (c.wait > 0) continue;
        // (it comes in where it will drive into the frame: behind if it is the faster, ahead if not)
        const rel = c.dir * V[c.dir] - vx,
          x = cx + (rel > 0 ? -edge : edge);
        c.wait = 1.5 + cars.rnd() * 5;
        if (!roadAt(Math.floor(x / LEN))) continue;
        if (cars.some(q => q.on && q.dir === c.dir && Math.abs(q.x - x) < 14 + (q.u.len + c.u.len) / 2)) continue;
        if (c.help ? !helper(c) : !renew(c)) {
          // (its model is made: it comes the next step)
          if (c.next) c.wait = 0;
          continue;
        }
        Object.assign(c, { on: true, x, off: null });
      }
      if (c.off == null) {
        c.x += c.dir * V[c.dir] * dt;
        // the road ends before it: it goes off with it, round the bend or the corner
        const k = Math.floor(c.x / LEN),
          q = Math.floor((c.x + c.dir * (SHARP + 3.4)) / LEN),
          end = (c.dir > 0 ? k : k + 1) * LEN;
        if (q !== k && corner(k, c.dir)) Object.assign(c, { off: 0, x0: c.x, r: SHARP });
        else if (!roadAt(k)) Object.assign(c, { off: Math.abs(c.x - end), x0: end, r: BEND });
      } else c.off += V[c.dir] * (c.r === SHARP ? 0.6 : 1) * dt;
      const m = c.u.mesh,
        lane = 1.7 * c.dir * left,
        turn = c.off == null ? 0 : Math.min(Math.PI / 2, c.off / c.r);
      let z = ROAD_Z + lane;
      if (c.off != null) {
        // (its lane's own circle, then straight on)
        c.x = c.x0 + c.dir * (c.r - lane) * Math.sin(turn);
        z = ROAD_Z + c.r - (c.r - lane) * Math.cos(turn) + Math.max(0, c.off - (c.r * Math.PI) / 2);
      }
      if (Math.abs(c.x - cx) > edge + 30 || z > ROAD_Z + 110) {
        c.on = false;
        c.u.mesh.visible = false;
        c.wait = 1 + cars.rnd() * 6;
        continue;
      }
      m.visible = true;
      if (c.help) c.u.tick(dt, Object.assign(c.st, { t: T }));
      m.position.set(c.x - ORIGIN.x, 0.1, z);
      m.rotation.y = (c.dir > 0 ? 0 : Math.PI) - c.dir * turn;
    }
  }

  /* ---------- the frame's step ---------- */
  function update(dt, cam, budget = 1) {
    const cx = cam.position.x + ORIGIN.x,
      a = Math.floor((cx - BEHIND) / LEN),
      b = Math.floor((cx + AHEAD) / LEN),
      far = Math.floor((cx + LAY) / LEN);
    for (const s of [...stretches.values()])
      if (s.k < a - 3 || s.k > far + 1) drop(s);
      else if (s.k < a - 1) unmake(s);
    // (three behind what is built: whether the road goes on hangs on its neighbours' neighbours)
    for (let k = a - 3; k <= far; k++) if (!stretches.has(k)) lay(k);
    const over = []; // the crossings
    for (let k = a; k <= b; k++) {
      const s = stretches.get(k);
      if (budget > 0) {
        const sig = [
          free(s),
          roadAt(k),
          bends(k),
          corner(k, -1),
          corner(k, 1),
          !!s.cross && LOOP.near(s.x0 + s.cross, 15),
          // (how its streets and its earth road end hangs on what is beside it)
          farmsOn(s, -1),
          farmsOn(s, 1),
          ...[-1, 1].map(d =>
            stretches.has(k + d) ? builtOver(stretches.get(k + d), free(stretches.get(k + d)))[d < 0 ? 3 : 0] : ''
          ),
        ].join();
        if (!s.made || s.sig !== sig) {
          // (its models one a step, if they are new: js/line.js does the same with a town's; what stands there stays till then)
          const lay = () => make(s),
            made = budget === Infinity ? lay() : INFRA.staged(lay);
          if (made) {
            unmake(s);
            s.sig = sig;
            s.made = made;
            scene.add(made.group);
            SKY.fresh();
          }
          budget = made ? budget - 1 : 0;
        }
      }
      if (!s.made) continue;
      s.made.group.position.x = s.x0 - ORIGIN.x;
      if (s.made.cross) {
        CROSSING.bar(s.made.cross, dt);
        over.push(s.made.cross);
      }
      for (const u of s.made.units) {
        if (u.name === 'works-turbine') u.st.t = u.t0 + T;
        u.tick(dt, u.st);
      }
      if (s.made.village && Math.abs(s.x0 + LEN / 2 - cx) < 600) s.made.village.tick(dt);
    }
    const tanH = Math.tan(((cam.fov / 2) * Math.PI) / 180) * cam.aspect;
    CROSSING.update(dt, over, cx, cam.position.z * tanH);
    drive(dt, cx, CAM.mode !== 'cruise' && TRAIN.st.v < 1 ? 0 : TRAIN.st.v, (cam.position.z - 10) * tanH);
    return budget;
  }

  function init(sc) {
    scene = sc;
    makeCars();
    CROSSING.init(sc);
  }
  /* what is laid between x0 and x1 is laid again (a river has come through it: js/water.js) */
  function relay(x0, x1) {
    for (const s of [...stretches.values()]) if (s.x0 < x1 && s.x0 + LEN > x0) drop(s);
  }
  function reset() {
    for (const s of [...stretches.values()]) drop(s);
    CROSSING.reset();
    if (cars) for (const c of cars) ((c.on = false), (c.u.mesh.visible = false));
  }

  return {
    LEN,
    FARM,
    init,
    update,
    reset,
    relay,
    stretches,
    roadAt,
    bends,
    corner,
    get cars() {
      return cars;
    },
    stats: () => {
      const m = [...stretches.values()].filter(s => s.made);
      return { laid: stretches.size, made: m.length, draws: m.reduce((a, s) => a + s.made.draws, 0) };
    },
  };
})();
