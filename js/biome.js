'use strict';
/* What the land is like at a point of a line (stage 5). PURE: no THREE, DOM, Date or Math.random. Reads the profiles
   tools/build_world.py baked along every edge (js/data/land.js, a sample every 8 km: the Köppen class, the height of
   the line, how high the hills beside it and the mountains behind stand over it).

   `at(route, km)` → the sample there, between its two neighbours: { a, b, t (biome a passing into b), k (the class),
   lat, elev, near, far (m over the line) }. `mix(sample, day)` → what the scene is made by: numbers and colours of the
   two biomes' rows, the season of the day of the year (`season`), the snow line and the tree line there. */
const BIOME = (() => {
  // prettier-ignore
  const KOPPEN = ['', 'Af', 'Am', 'Aw', 'BWh', 'BWk', 'BSh', 'BSk', 'Csa', 'Csb', 'Csc', 'Cwa', 'Cwb', 'Cwc', 'Cfa', 'Cfb',
    'Cfc', 'Dsa', 'Dsb', 'Dsc', 'Dsd', 'Dwa', 'Dwb', 'Dwc', 'Dwd', 'Dfa', 'Dfb', 'Dfc', 'Dfd', 'ET', 'EF'];
  const step01 = (a, b, x) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    },
    mixN = (a, b, t) => a + (b - a) * t,
    // (as the scene's light reckons: linear)
    lin = v => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)),
    hex = h => [lin((h >> 16) / 255), lin(((h >> 8) & 255) / 255), lin((h & 255) / 255)];

  /* The biomes. wood: how much of the land is woods; farm: how much of the line's side is farmland (and villages);
     field: how much of the ground further off is a patchwork of fields; bare: soil and stones between the grass;
     shrub: bushes standing about; hill: the small hills' height; steep: how high walls stand close behind the line (0); air: how far one sees (m).
     Colours: grass (in leaf), dry (parched, or before the snow), soil, woods, rock, fields.
     town: what is planted in towns and villages in place of the region's (its first tree along the streets).
     trees: what grows by the line (js/flora.js, by weight); far: the shapes of the trees further off (js/land.js:
     cone, round, umbrella, palm, bush) with their colours; crops: '' — the region's own (js/country.js) */
  // prettier-ignore
  const ROWS = {
    tundra: {
      town: 'shrub',
      wood: 0, farm: 0, field: 0, bare: 0.35, shrub: 0.35, hill: 0.8, air: 22000,
      grass: 0x7d8450, dry: 0x8f7a4c, soil: 0x8a8272, woods: 0x5e6440, rock: 0x7c7a74,
      fields: [0x7d8450, 0x87804c, 0x757c4e],
      trees: 'shrub', far: [['bush', 0x5e6a3c], ['bush', 0x7a6a3c]], crops: 'hay', herd: ['sheep'],
    },
    puna: {
      town: 'poplar shrub shrub',
      wood: 0, farm: 0.12, field: 0.05, bare: 0.5, shrub: 0.3, hill: 1, air: 28000,
      grass: 0x9c9456, dry: 0xb09a5e, soil: 0xa08c6c, woods: 0x7a7a48, rock: 0x86796a,
      fields: [0xa89a5e, 0x9c8e58, 0xb0a068],
      trees: 'shrub', far: [['bush', 0x7a7a42], ['bush', 0x948a50]], crops: 'stubble ploughed hay', herd: ['sheep', 'goat'],
    },
    taiga: {
      town: 'birch spruce pine shrub',
      wood: 0.85, farm: 0.12, field: 0.08, bare: 0.05, shrub: 0.4, hill: 0.9, air: 17000,
      grass: 0x667c40, dry: 0x8a7e4c, soil: 0x7a6e58, woods: 0x2b4428, rock: 0x77746c,
      fields: [0x6f8444, 0x7a8a48, 0x64783e],
      trees: 'spruce spruce spruce pine pine birch birch', far: [['cone', 0x2d4a2c], ['cone', 0x355434], ['round', 0x6a8a3c]],
      crops: 'hay green', herd: ['cow'],
    },
    mixed: {
      wood: 0.55, farm: 0.5, field: 0.6, bare: 0, shrub: 0.3, hill: 0.9, air: 16000,
      grass: 0x5f7f3a, dry: 0x8c8048, soil: 0x7e6c50, woods: 0x2f4a26, rock: 0x7b766c,
      fields: [0x6f8c3e, 0xa8994e, 0x8c7a4a, 0x7f9a44, 0xc2ad5c, 0x5f7d38],
      trees: 'birch birch spruce spruce pine oak', far: [['round', 0x4a722e], ['cone', 0x2d4a2c]], crops: '',
    },
    broadleaf: {
      wood: 0.4, farm: 0.68, field: 0.85, bare: 0, shrub: 0.35, hill: 0.9, air: 15000,
      grass: 0x5c8638, dry: 0x86824a, soil: 0x7e6c50, woods: 0x34522a, rock: 0x7b766c,
      fields: [0x6f9440, 0xb0a052, 0x86784a, 0x7fa046, 0xc8b45e, 0x5c843a],
      trees: 'oak oak oak birch spruce', far: [['round', 0x44702c], ['round', 0x37602a], ['cone', 0x2d4a2c]], crops: '',
    },
    prairie: {
      wood: 0.22, farm: 0.75, field: 0.95, bare: 0.02, shrub: 0.3, hill: 0.6, air: 18000,
      grass: 0x748a40, dry: 0xa8944e, soil: 0x7c6a4a, woods: 0x3a5628, rock: 0x7d776a,
      fields: [0x86964a, 0xc2ad5c, 0x8c7a4a, 0xb4a254, 0xd0bc68, 0x6c8a3c],
      trees: 'poplar poplar oak shrub', far: [['round', 0x4e7630], ['round', 0x5f8436]], crops: '',
    },
    steppe: {
      town: 'poplar poplar shrub birch',
      wood: 0.04, farm: 0.3, field: 0.3, bare: 0.2, shrub: 0.45, hill: 0.5, air: 22000,
      grass: 0x99954e, dry: 0xb8a062, soil: 0xa08e68, woods: 0x5c6a34, rock: 0x857a68,
      fields: [0xa89a52, 0xc4ae64, 0x9c8a54, 0xb8a45c, 0x98944e],
      trees: 'shrub shrub poplar', far: [['bush', 0x737a3c], ['bush', 0x8a8446]],
      crops: 'wheat stubble ploughed wheat', herd: ['horse', 'sheep', 'cow'],
    },
    scrub: {
      town: 'acacia palm shrub',
      wood: 0.12, farm: 0.28, field: 0.2, bare: 0.4, shrub: 0.8, hill: 0.8, air: 19000,
      grass: 0xa2944e, dry: 0xbc9e62, soil: 0xb08a5c, woods: 0x6a7038, rock: 0x94785a,
      fields: [0xb09a58, 0xa88a54, 0xc0a868, 0x98904c],
      trees: 'acacia shrub shrub shrub', far: [['bush', 0x6e7636], ['umbrella', 0x687a34]],
      crops: 'stubble ploughed wheat', herd: ['goat', 'sheep'],
    },
    desert: {
      town: 'palm acacia shrub',
      wood: 0, farm: 0.04, field: 0, bare: 0.95, shrub: 0.12, hill: 1, air: 17000,
      grass: 0xc2a46c, dry: 0xceae74, soil: 0xd2b07a, woods: 0xa88e5c, rock: 0xa0805c,
      fields: [0xd0b07a, 0xc8a670],
      trees: 'shrub', far: [['bush', 0x8a8448]], crops: 'stubble ploughed', herd: ['camel', 'goat'], dune: 1,
    },
    colddesert: {
      town: 'poplar shrub shrub',
      wood: 0, farm: 0.06, field: 0.02, bare: 0.8, shrub: 0.4, hill: 0.6, air: 22000,
      grass: 0xa89a68, dry: 0xb6a272, soil: 0xb8a27a, woods: 0x8a8458, rock: 0x8c7c68,
      fields: [0xb4a274, 0xaa986a],
      trees: 'shrub', far: [['bush', 0x7e7c4c], ['bush', 0x94885a]], crops: 'stubble ploughed', herd: ['camel', 'horse'],
    },
    mediterranean: {
      wood: 0.3, farm: 0.6, field: 0.7, bare: 0.12, shrub: 0.6, hill: 1.2, air: 18000,
      grass: 0x7e8e46, dry: 0xc6b06a, soil: 0xa88a5e, woods: 0x465c2c, rock: 0x9a8c78,
      fields: [0x8c9448, 0xc4ae62, 0xa88a5a, 0x7a8648, 0xb8a460],
      trees: 'pine cypress oak shrub shrub', far: [['round', 0x566c34], ['bush', 0x68763a], ['cone', 0x36502c]], crops: '',
    },
    humid: {
      wood: 0.5, farm: 0.62, field: 0.8, bare: 0, shrub: 0.4, hill: 0.9, air: 13000,
      grass: 0x5a8a3a, dry: 0x90884c, soil: 0x8a6c4a, woods: 0x2e5426, rock: 0x7a766a,
      fields: [0x6a983e, 0x7ea844, 0xa89c50, 0x5a8638, 0x94a04a],
      trees: 'oak oak pine oak shrub', far: [['round', 0x3f7030], ['round', 0x4f8034], ['cone', 0x34562e]], crops: '',
    },
    highland: {
      wood: 0.35, farm: 0.5, field: 0.55, bare: 0.08, shrub: 0.4, hill: 1.4, air: 19000,
      grass: 0x6e8c40, dry: 0xa8964e, soil: 0x9a704a, woods: 0x38562c, rock: 0x857862,
      fields: [0x7c9844, 0xa8a050, 0x94784a, 0x6a8a3e],
      trees: 'pine oak shrub', far: [['round', 0x4a6e32], ['cone', 0x36562c]], crops: '',
    },
    savanna: {
      town: 'acacia palm oak shrub',
      wood: 0.2, farm: 0.34, field: 0.25, bare: 0.12, shrub: 0.6, hill: 0.7, air: 17000,
      grass: 0x86984a, dry: 0xc0a256, soil: 0xa8714a, woods: 0x586e30, rock: 0x8c7258,
      fields: [0x98a04c, 0xb8a052, 0xa07a4c, 0x84944a],
      trees: 'acacia acacia acacia shrub shrub', far: [['umbrella', 0x5c7430], ['bush', 0x74803a], ['umbrella', 0x6c7e36]],
      crops: '',
    },
    rainforest: {
      town: 'palm oak bamboo shrub',
      wood: 0.92, farm: 0.3, field: 0.2, bare: 0, shrub: 0.7, hill: 1, air: 11000,
      grass: 0x4c8a34, dry: 0x6e9040, soil: 0x96603c, woods: 0x22481e, rock: 0x6c6c5c,
      fields: [0x5a9a3c, 0x4c8a34, 0x74a644],
      trees: 'palm palm oak oak bamboo shrub', far: [['round', 0x2c6426], ['round', 0x3a7a2c], ['palm', 0x4a8a34]],
      crops: 'paddy green maize',
    },
    /* lands a climate alone does not tell (`regional`). The moors: heather in patches (their `soil`), few trees */
    moor: {
      town: 'birch oak pine shrub',
      wood: 0.08, farm: 0.2, field: 0.05, bare: 0.62, shrub: 0.7, hill: 1.7, air: 16000, steep: 0.3,
      grass: 0x74803e, dry: 0x8e7c4c, soil: 0x7d5468, woods: 0x3c5230, rock: 0x74716a,
      fields: [0x74803e, 0x7e8a46, 0x86784c],
      trees: 'pine birch shrub shrub shrub', far: [['bush', 0x7d5468], ['bush', 0x66703a], ['cone', 0x36502e]],
      crops: 'hay green', herd: ['sheep'],
    },
    /* the coast of Norway: walls of rock over the water, birch and spruce up to half their height */
    fjord: {
      town: 'birch spruce pine shrub',
      wood: 0.6, farm: 0.2, field: 0.12, bare: 0.12, shrub: 0.4, hill: 1.6, air: 19000, steep: 1,
      grass: 0x648040, dry: 0x857c4a, soil: 0x7a7060, woods: 0x34502c, rock: 0x6c6d6c,
      fields: [0x6a8a42, 0x789448, 0x5e7c3a],
      trees: 'spruce spruce pine birch birch', far: [['cone', 0x2f4c2d], ['cone', 0x395a36], ['round', 0x64853c]],
      crops: 'hay green', herd: ['sheep', 'cow'],
    },
    /* red earth: the middle of Australia, the canyons of the American West */
    redland: {
      town: 'acacia poplar shrub',
      wood: 0.02, farm: 0.05, field: 0, bare: 0.85, shrub: 0.85, hill: 0.9, air: 24000,
      grass: 0xa9824c, dry: 0xb88c50, soil: 0xb2592e, woods: 0x7a7440, rock: 0x9c4e2e,
      fields: [0xb0733c, 0xa86a38],
      trees: 'shrub shrub acacia', far: [['bush', 0x7c8248], ['bush', 0x98904e]], crops: 'stubble ploughed',
      herd: ['cow', 'sheep'],
    },
    /* marshes and flood plains: pools among sedge, thin birches (js/country.js `mere`) */
    marsh: {
      town: 'birch poplar shrub',
      wood: 0.28, farm: 0.22, field: 0.12, bare: 0.06, shrub: 0.6, hill: 0.25, air: 14000,
      grass: 0x79893e, dry: 0xa8924c, soil: 0x5c5038, woods: 0x44582e, rock: 0x77746a,
      fields: [0x7f9040, 0x8f9444, 0x6c803a],
      trees: 'birch birch pine shrub shrub', far: [['round', 0x64803a], ['bush', 0x7c8440], ['cone', 0x3c5630]],
      crops: 'hay hay green', herd: ['cow'],
    },
  };
  // what stands low before the camera there (js/flora.js; `shrub` where a row is not named)
  const LOW = {
    tundra: 'tussock heather shrub',
    puna: 'tussock tussock tussock shrub',
    taiga: 'fern shrub flower heather',
    mixed: 'shrub shrub flower fern tussock',
    broadleaf: 'shrub shrub flower fern',
    prairie: 'tussock tussock flower shrub',
    steppe: 'tussock tussock tussock sage flower shrub',
    scrub: 'sage tussock agave shrub',
    desert: 'sage tussock',
    colddesert: 'sage sage tussock',
    mediterranean: 'agave shrub tussock sage flower',
    humid: 'shrub fern flower tussock',
    highland: 'tussock agave shrub flower',
    savanna: 'tussock tussock tussock shrub',
    rainforest: 'fern fern shrub',
    moor: 'heather heather heather tussock fern',
    fjord: 'shrub fern heather flower',
    redland: 'sage tussock tussock',
    marsh: 'tussock fern flower shrub',
  };
  const CROSS = { cactus: ['desert', 'scrub', 'redland'] }; // what grows only in the Americas, and where
  for (const k in ROWS) {
    const R = ROWS[k];
    R.key = k;
    R.steep ??= 0;
    for (const c of ['grass', 'dry', 'soil', 'woods', 'rock']) R[c] = hex(R[c]);
    R.fields = R.fields.map(hex);
    R.far = R.far.map(([shape, c]) => ({ shape, col: hex(c) }));
    R.trees = R.trees.split(' ');
    R.low = (LOW[k] || 'shrub').split(' ');
    if (R.town) R.town = R.town.split(' ');
    R.west = CROSS.cactus.includes(k) ? [...R.trees, 'cactus', 'cactus'] : R.trees;
  }
  /* a climate's biome: some mean another land high up, or in another part of the world */
  function biomeOf(k, lat, lon, elev) {
    const K = KOPPEN[k];
    // (no wood stands on a high plateau: Tibet, the Altiplano)
    if (elev > 3000 && Math.abs(lat) < 45) return 'puna';
    if (K[0] === 'A') return K === 'Aw' ? 'savanna' : 'rainforest';
    if (K === 'BWh') return 'desert';
    if (K === 'BWk') return 'colddesert';
    if (K === 'BSh') return 'scrub';
    if (K === 'BSk') return 'steppe';
    if (K[0] === 'E') return Math.abs(lat) < 45 ? 'puna' : 'tundra';
    if (K === 'Cfc') return 'tundra';
    // (the rainy north-west of America is a land of firs, whatever its dry summers)
    if (K.startsWith('Cs')) return lon < -115 && lat > 40 ? 'mixed' : 'mediterranean';
    if (K === 'Cfa' || K === 'Cwa') return 'humid';
    if (K === 'Cwb' || K === 'Cwc') return 'highland';
    if (K === 'Cfb') return elev > 1600 && Math.abs(lat) < 25 ? 'highland' : 'broadleaf';
    // (what Köppen does not tell: the forest steppe and the steppe from the Volga to the Altai, the plains of Canada)
    if (K[2] === 'b' && lat < 54.5 && lon > 45 && lon < 90) return lat < 52.5 && lon > 54 ? 'steppe' : 'prairie';
    if (K[2] === 'b' && lat > 43 && lon > -114 && lon < -96) return 'prairie';
    return K[2] === 'a' ? 'prairie' : K[2] === 'b' ? 'mixed' : 'taiga';
  }

  /* what a land is by where it lies, whatever its climate: boxes of latitude and longitude */
  // prettier-ignore
  const REGIONS = [
    ['moor', [55.4, 60.9, -8, -2.6], [51.7, 53.4, -4.6, -3.2], [54.2, 55.4, -3.2, -1.9], [51.7, 55.3, -10.6, -8.7], [63, 67, -25, -13]],
    ['fjord', [58.2, 62, 4.4, 8.4], [62, 66, 4.8, 14], [66, 69, 12, 18.5], [69, 71.5, 15, 26]],
    ['redland', [-34, -16, 113.5, 147], [30.5, 41.5, -116, -106.8]],
    ['marsh', [51.2, 52.9, 24.2, 30.6], [57.2, 63.5, 63, 84], [-21.5, -16, -58.8, -55.3], [6, 9.8, 29.5, 32], [25, 27.2, -81.8, -80.4], [44.7, 45.7, 28, 29.8]],
  ];
  function regional(key, lat, lon, near) {
    for (const [k, ...boxes] of REGIONS) {
      if (!boxes.some(b => lat > b[0] && lat < b[1] && lon > b[2] && lon < b[3])) continue;
      // (the red earth lies in dry lands only; a marsh between no hills; the moors above the farmland of the valleys)
      if (k === 'redland' && !['desert', 'colddesert', 'scrub', 'steppe'].includes(key)) continue;
      if (k === 'marsh' && near > 90) continue;
      if (k === 'moor' && near < 70 && lat < 57 && lat > 51) continue;
      return k;
    }
    return key;
  }

  /* ---------- where ---------- */
  const code = (s, i) => {
    const c = s.charCodeAt(i);
    return c - (c > 92 ? 36 : 35);
  };
  /* the open water beside it (js/data/water.js): `wet` 0 … 1 how much of the country that side is water, `shut` 1:
     another shore in sight */
  function shore(e, j) {
    const c = (DATA_WATER.w[e.id] || '').charCodeAt(j);
    return c > 96 ? { wet: (c - 96) / 9, shut: 1 } : c > 48 ? { wet: (c - 48) / 9, shut: 0 } : { wet: 0, shut: 0 };
  }
  /* sample j of an edge; `rev`: counted from its other end */
  function sample(e, j, rev) {
    const s = DATA_LAND.e[e.id],
      n = s.length / 4,
      q = 4 * (rev ? n - 1 - Math.min(n - 1, Math.max(0, j)) : Math.min(n - 1, Math.max(0, j)));
    return {
      k: code(s, q),
      elev: code(s, q + 1) * 60,
      near: code(s, q + 2) * DATA_LAND.ring[0],
      far: code(s, q + 3) * DATA_LAND.ring[1],
      ...shore(e, q / 4),
      n,
    };
  }
  /* where the train is at km k of a route; `span`: over how many km the heights are the mean (a line run at a high
     time scale passes a mountain range in a few hundred metres of the scene) */
  function at(r, k, span = 0) {
    const p = WORLD.along(r, k);
    let e = null,
      rev = false,
      u = 0;
    if (!r.legs.length) {
      e = WORLD.adj[r.from][0];
      rev = !!e && e.a !== r.from;
    } else {
      let k0 = 0;
      for (const l of r.legs) {
        e = l.e;
        rev = l.e.a !== l.from;
        u = Math.min(1, Math.max(0, (k - k0) / Math.max(1e-6, l.e.km)));
        if (k <= k0 + l.e.km) break;
        k0 += l.e.km;
      }
    }
    if (!e) return plain('mixed', p.lat);
    const n = sample(e, 0, rev).n,
      f = u * (n - 1),
      j = Math.floor(f),
      A = sample(e, j, rev),
      B = sample(e, j + 1, rev),
      t = f - j,
      out = {
        a: regional(biomeOf(A.k, p.lat, p.lon, A.elev), p.lat, p.lon, A.near),
        b: regional(biomeOf(B.k, p.lat, p.lon, B.elev), p.lat, p.lon, B.near),
        t: step01(0.2, 0.8, t),
        k: t < 0.5 ? A.k : B.k,
        lat: p.lat,
        lon: p.lon,
        elev: mixN(A.elev, B.elev, t),
        near: mixN(A.near, B.near, t),
        far: mixN(A.far, B.far, t),
        wet: mixN(A.wet, B.wet, t),
        // (no water there: as its neighbour)
        shut: A.wet && B.wet ? mixN(A.shut, B.shut, t) : Math.max(A.shut, B.shut),
      };
    // (the walls of a fjord stand over the very line: the profile's rings of 8 km and more see their mean)
    if (span > 16) {
      const w = Math.min(4, Math.floor(span / 16));
      let a = 0,
        b = 0;
      for (let i = -w; i <= w; i++) {
        const S = sample(e, j + i, rev);
        a += S.near;
        b += S.far;
      }
      out.near = a / (2 * w + 1);
      out.far = b / (2 * w + 1);
    }
    if (out.a === 'fjord' || out.b === 'fjord') {
      const q = out.a === out.b ? 1 : out.a === 'fjord' ? 1 - out.t : out.t;
      out.near = mixN(out.near, Math.max(480, out.near * 1.5), q);
      out.far = mixN(out.far, Math.max(1000, out.far * 1.3), q);
      // (its arms reach in to where the line runs low: water, and another shore over it)
      const arm = out.elev < 170 ? step01(-0.35, 0.25, Math.sin(k / 13 + p.lat)) : 0;
      out.wet = Math.max(out.wet, 0.6 * arm * q);
      out.shut = mixN(out.shut, 1, q);
    }
    return out;
  }
  /* a sample made up: one biome (review sheets, the showroom, a city no line reaches) */
  // prettier-ignore
  const FIRST = {
    tundra: 29, puna: 29, taiga: 27, mixed: 26, broadleaf: 15, prairie: 25, steppe: 7, scrub: 6, desert: 4,
    colddesert: 5, mediterranean: 8, humid: 14, highland: 12, savanna: 3, rainforest: 1, moor: 15, fjord: 27,
    redland: 4, marsh: 26,
  };
  const plain = (key, lat = 50, o = {}) => ({
    a: key,
    b: key,
    t: 0,
    k: FIRST[key],
    lat,
    lon: 20,
    elev: 200,
    near: 90,
    far: 300,
    wet: 0,
    shut: 0,
    ...o,
  });

  /* ---------- when ---------- */
  const line = (P, x) => {
    let i = 0;
    while (i < P.length - 2 && x > P[i + 1][0]) i++;
    return mixN(P[i][1], P[i + 1][1], Math.min(1, Math.max(0, (x - P[i][0]) / (P[i + 1][0] - P[i][0]))));
  };
  // m above the sea by the latitude: where snow lies the whole year, where trees end
  // prettier-ignore
  const SNOW = [[0, 5000], [25, 5400], [35, 4900], [43, 3900], [47, 3000], [60, 1700], [70, 800], [85, 0]];
  // prettier-ignore
  const TREES = [[0, 3900], [30, 3800], [43, 2800], [47, 2100], [60, 900], [69, 250], [75, 0]];
  /* The season of a climate on a day of the year (1 … 365): `name` (summer, autumn, winter: under snow, leafless: a
     winter without it, spring), snow 0 … 1 on the ground at the line, turn: how far the leaves have turned, bare: how
     many trees stand without them, dry: how parched the grass is, frost: how far rivers and lakes are frozen (a dry
     winter lays little snow and thick ice), flakes: 1 where what falls is snow, line: the snow line (m) */
  function season(k, lat, day) {
    const K = KOPPEN[k],
      al = Math.abs(lat),
      w = (2 * Math.PI * (day - 200)) / 365,
      side = lat < 0 ? -1 : 1,
      c = Math.cos(w) * side, // 1 at the height of summer, −1 in the depth of winter
      falling = Math.sin(w) * side > 0;
    // how cold it must get for the snow to stay, and how much of it there is
    let th = -2,
      much = 1,
      sheds = 0;
    if (K[0] === 'D') {
      th = { a: -0.6, b: -0.4, c: 0, d: 0.08 }[K[2]];
      much = K[1] === 'w' ? { a: 0.3, b: 0.65, c: 0.85, d: 0.9 }[K[2]] : 1;
      sheds = 1;
    } else if (K[0] === 'E') {
      th = K === 'EF' ? 2 : al > 45 ? 0.35 : -2;
      sheds = al > 45 ? 1 : 0;
    } else if (K === 'Cfc') ((th = -0.5), (much = 0.6), (sheds = 1));
    else if (K === 'Cfa' || K === 'Cfb' || K === 'Cwa') sheds = al > 28 ? 1 : 0;
    else if (K === 'BSk' || K === 'BWk') {
      sheds = 1;
      if (al > 40) ((th = -0.55), (much = K === 'BSk' ? 0.7 : 0.45));
    }
    const cold = th > -1.5 ? th : -0.45, // when the trees stand bare
      // (leaves turn and fall weeks before the snow stays where winters are long)
      early = K[0] === 'D' ? 0.2 : 0,
      snow = much * (1 - step01(th - 0.1, th + 0.1, c)),
      frost = K[0] === 'D' || K[0] === 'E' || (K[0] === 'B' && al > 44) ? 1 - step01(th - 0.25, th - 0.05, c) : 0,
      // (it snows some weeks before the snow stays)
      flakes = th > -1.5 ? 1 - step01(th + 0.02, th + 0.26, c) : 0,
      bare = sheds * (1 - step01(cold - 0.02 + early, cold + 0.2 + early, c)),
      turn = sheds && falling ? (1 - step01(cold + 0.35 + early, cold + 0.75 + early, c)) * (1 - 0.6 * bare) : 0;
    let dry = 0;
    if (K === 'Aw' || K === 'BSh') dry = (al < 8 ? 0.45 : 1) * (1 - step01(-0.6, 0.35, c));
    else if (K === 'Cwa' || K === 'Cwb' || K === 'Cwc') dry = 0.75 * (1 - step01(-0.7, 0.2, c));
    else if (K[1] === 's') dry = step01(-0.2, 0.5, c);
    else if (K === 'BSk') dry = Math.max(0.75 * step01(0.1, 0.7, c), 1 - step01(-0.5, 0.1, c));
    else if (K[0] === 'B') dry = 0.7;
    // (the grass is yellow in late autumn and under the snow, and where the trees are bare for long)
    if (K[0] === 'D' || K[0] === 'E') dry = Math.max(dry, 0.85 * (1 - step01(cold, cold + 0.4, c)));
    else if (sheds) dry = Math.max(dry, 0.45 * bare);
    let name = 'summer';
    if (snow > 0.35) name = 'winter';
    else if (bare > 0.5) name = 'leafless';
    else if (turn > 0.35) name = 'autumn';
    else if (sheds && !falling && c < cold + 0.7) name = 'spring';
    return {
      name,
      snow,
      frost,
      flakes,
      turn,
      bare,
      dry,
      line: line(SNOW, al) - 2600 * step01(20, 45, al) * ((1 - c) / 2) + (K[0] === 'B' ? 300 : 0),
      trees: line(TREES, al),
    };
  }

  /* what the scene is made by at a sample on a day (a new object; colours are [r, g, b], 0 … 1) */
  const NUM = ['wood', 'farm', 'field', 'bare', 'shrub', 'hill', 'air', 'steep'],
    COLS = ['grass', 'dry', 'soil', 'woods', 'rock'];
  const mix3 = (a, b, t) => [mixN(a[0], b[0], t), mixN(a[1], b[1], t), mixN(a[2], b[2], t)];
  function mix(s, day) {
    const A = ROWS[s.a],
      B = ROWS[s.b],
      out = { ...s, A, B, S: season(s.k, s.lat, day), dune: mixN(A.dune || 0, B.dune || 0, s.t) };
    for (const n of NUM) out[n] = mixN(A[n], B[n], s.t);
    for (const c of COLS) out[c] = mix3(A[c], B[c], s.t);
    // (a land of hills is wooded where it is not farmed: a valley's sides, not a plain's)
    // (dunes: the Old World's hot deserts; those of America and Australia are stony)
    if (s.lon < -30 || s.lat < -10) out.dune = 0;
    out.hill *= 0.45 + Math.min(1.6, s.near / 140);
    return out;
  }
  /* between two of them (the nodes of js/clime.js) */
  function between(P, Q, t) {
    if (t <= 0) return P;
    if (t >= 1) return Q;
    const N = t < 0.5 ? P : Q,
      // (which of the two rows a thing is taken from: four of them, passing into each other by the nearer node's)
      out = { ...N, S: { ...N.S } };
    for (const n of [...NUM, 'elev', 'near', 'far', 'lat', 'dune', 'wet', 'shut']) out[n] = mixN(P[n], Q[n], t);
    for (const c of COLS) out[c] = mix3(P[c], Q[c], t);
    for (const n of ['snow', 'frost', 'flakes', 'turn', 'bare', 'dry', 'line', 'trees'])
      out.S[n] = mixN(P.S[n], Q.S[n], t);
    return out;
  }
  /* the row a thing is taken from, by its own chance u */
  const rowOf = (P, u) => (u < P.t ? P.B : P.A);

  return { KOPPEN, ROWS, hex, at, plain, mix, between, season, biomeOf, regional, rowOf };
})();
