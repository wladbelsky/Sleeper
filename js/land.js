'use strict';
/* The land along the line: a corridor along +X (the way the train runs), the track at z = 0, the camera on the +Z
   side. Three bands of segments, each at its own scale — near (fields, trees, the track), mid (hills, woods), far
   (ridges): a segment is built from its own index (the same land every time it is passed... within a journey), ahead
   of the camera, and let go behind it. Every segment is a slot of a fixed pool: geometry is rewritten in place, never
   made or dropped at run time (a wallpaper runs for days). Positions are world metres minus ORIGIN.x (floating origin):
   a slot's group sits at its segment's start.
   What it is like — how hilly, how high the mountains behind it, its colours, trees and snow — is the place's own
   (`CLIME.at(x)`, js/clime.js); its shapes are noise. The mountains stand as high over the horizon as they do there:
   a wall 3 km high 35 km off is drawn 11 km off, some 800 m high (`FOOT`, `WALL`). */

const ORIGIN = { x: 0, STEP: 2000 };

const LAND = (() => {
  const RAIL_Y = 0.9; // top of the rails above the ground at the line
  const G0 = 1.52; // m between the rails where nothing says otherwise (js/gauge.js: each country's own)
  const FLAT = 11; // half-width of the formation: the ground is level here
  /* a double-track line: the train keeps right (the camera's side), what comes the other way runs on the far track.
     (Left-hand running — Japan, India, Britain… — swaps them: stage 6, with the regions.) */
  const TRACKS = { ours: 2.05, other: -2.05 };
  const BANDS = [
    // z range (− far side … + camera side), segment length, grid step x / z, trees
    {
      key: 'near',
      z0: -320,
      z1: 140,
      len: 100,
      dx: 4,
      dz: 4,
      pool: 14,
      trees: 420,
      tree: 7,
      track: true,
      shadow: true,
      apron: 9,
      // (its front edge is drawn out to here, behind the camera from however far off it looks)
      out: 420,
    },
    { key: 'mid', z0: -2600, z1: -300, len: 500, dx: 20, dz: 25, pool: 12, trees: 1000, tree: 26, apron: 40 },
    { key: 'far', z0: -16000, z1: -2500, len: 2500, dx: 50, dz: 100, pool: 12, trees: 0, apron: 300 },
  ];
  let seed = 1;

  /* ---------- the land itself (pure functions of world x, z) ---------- */
  function hash(i, j, k) {
    let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul((k | 0) + seed, 2147483647);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function vnoise(x, z, k) {
    const i = Math.floor(x),
      j = Math.floor(z),
      fx = x - i,
      fz = z - j,
      u = fx * fx * (3 - 2 * fx),
      v = fz * fz * (3 - 2 * fz),
      a = hash(i, j, k),
      b = hash(i + 1, j, k),
      c = hash(i, j + 1, k),
      d = hash(i + 1, j + 1, k);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, z, oct, k) {
    let s = 0,
      a = 0.5,
      f = 1,
      n = 0;
    for (let o = 0; o < oct; o++) {
      s += a * vnoise(x * f, z * f, k + o * 17);
      n += a;
      a *= 0.5;
      f *= 2.03;
    }
    return s / n;
  }
  /* ridges: noise folded at its middle, sharp above, each finer fold only where the one before stands high; 0 … 1 */
  function ridge(x, z, oct, k) {
    let s = 0,
      a = 0.5,
      w = 1,
      n = 0;
    for (let o = 0; o < oct; o++) {
      let v = 1 - Math.abs(2 * vnoise(x, z, k + o * 17) - 1);
      v *= v;
      s += a * v * w;
      n += a;
      w = Math.min(1, v * 1.6);
      a *= 0.5;
      x = x * 2.03 + 11.3;
      z = z * 2.03 + 5.7;
    }
    return s / n;
  }
  /* how high the hills beside the line and the mountains behind them are drawn, by their true height over it: under
     the frame's upper edge, the hills lower than the mountains whatever they are, so that these are seen over them */
  const FOOT = m => 230 * (1 - Math.exp(-m / 550)),
    WALL = m => 1000 * (1 - Math.exp(-m / 1100));
  /* where a town stands (js/line.js) the land is level and bare: zones { x0, x1, depth } in world metres — the
     hills fade out toward a zone's ends and its back. A zone that is `soft` is farmland (js/country.js): the hills
     are nearly smoothed away and the land rises evenly from the line (`tilt`), so that the fields lie open to the
     camera; `poles`: the telegraph line runs on through it */
  const zones = [],
    NEAR = 1500; // m from the camera: nearer than this the land under a new zone is laid at once
  const SOFT = 0.88; // how much of the hills farmland smooths away
  const tilt = x => 0.075 * vnoise(x / 1100, 0, 71);
  function zoneK(x, z, soft = false) {
    let k = 0;
    for (const q of zones) {
      if (!!q.soft !== soft) continue;
      if (x < q.x0 - 200 || x > q.x1 + 200) continue;
      const a =
        smoothstep(q.x0 - 200, q.x0, x) *
        (1 - smoothstep(q.x1, q.x1 + 200, x)) *
        (1 - smoothstep(q.depth, q.depth + 250, -z));
      if (a > k) k = a;
    }
    return k;
  }
  function zone(q) {
    zones.push(q);
    JOB.it = null;
    // (what is already built there is built again in place: all of it is stale first, so that none takes over the edge of
    // one that is to go — `mend`)
    const l = slots.filter(s => {
      const x0 = s.seg * s.band.len;
      return s.seg !== null && s.band.z1 >= -q.depth - 250 && x0 + s.band.len > q.x0 - 200 && x0 < q.x1 + 200;
    });
    for (const s of l) s.stale = true;
    // (what is far from the camera yet can wait for its turn, `update`: a town's land all at once was a hitch)
    const cx = CAM.view ? CAM.view.position.x + ORIGIN.x : 0;
    for (const s of l) if (Math.abs((s.seg + 0.5) * s.band.len - cx) < NEAR + s.band.len / 2) build(s, s.seg);
    return q;
  }
  /* the land between x0 and x1 is another: what stands there is built again, a few a frame (`far`: the mountains too) */
  function relay(x0, x1, far = false) {
    JOB.it = null;
    for (const s of slots) {
      const a = s.seg === null ? NaN : s.seg * s.band.len;
      if (a < x1 && a + s.band.len > x0 && (far || s.band.key !== 'far')) s.stale = true;
    }
  }
  /* the land is another: every segment is built again, a few a frame, the nearest first */
  function renew() {
    JOB.it = null;
    for (const s of slots) if (s.seg !== null) s.stale = true;
  }
  const unzone = q => {
    const i = zones.indexOf(q);
    if (i >= 0) zones.splice(i, 1);
    JOB.it = null;
  };
  /* P: the land there, if the caller has it (`CLIME.at(x)`) */
  function height(x, z, P = CLIME.at(x)) {
    const az = Math.abs(z),
      ks = zones.length ? zoneK(x, z, true) : 0,
      kt = zones.length ? 1 - zoneK(x, z) : 1,
      rise = smoothstep(FLAT, 140, az) * kt * (1 - SOFT * ks),
      // (the small hills: up to where the mountains begin)
      small = rise * (1 - smoothstep(4500, 6000, az)),
      hills =
        (small > 0 ? (fbm(x / 600, z / 600, 4, 1) - 0.42) * 38 * P.hill * small : 0) +
        (z < -16 && ks > 0 ? tilt(x) * (-z - 16) * ks * kt : 0),
      dunes =
        P.dune > 0.01 && small > 0
          ? P.dune * small * (7 + 42 * smoothstep(120, 1500, -z)) * ridge(x / 620, z / 300, 2, 13)
          : 0,
      // the hills beside the line, the mountains behind them (nor do they stand before a landmark further off than
      // they begin)
      foot =
        z < -450 && z > -9500 ? smoothstep(450, 4500, -z) * (1 - smoothstep(6000, 9500, -z)) * FOOT(P.near) * kt : 0,
      wall = z < -4500 ? smoothstep(4500, 11500, -z) * WALL(P.far) * kt : 0,
      // walls of rock close behind the line, or over the water of a fjord
      sheer =
        P.steep > 0.01 && z < -260
          ? P.steep *
            smoothstep(260, 1500, -z) *
            (1 - smoothstep(6000, 9500, -z)) *
            kt *
            (1 - 0.8 * ks) *
            (60 + 420 * ridge(x / 1500, z / 1700, 4, 21))
          : 0,
      far =
        (foot > 1 ? foot * (0.15 + 1.1 * fbm(x / 1500, z / 1500, 5, 7)) : 0) +
        (wall > 1 ? wall * (0.24 + 1.05 * ridge(x / 3600, z / 3600, 5, 9)) : 0) +
        sheer +
        dunes;
    let h = hills + far;
    // the camera's side stays low: it must never stand between the camera and the train
    if (z > 0) h = Math.min(h, 2 + (z - FLAT) * 0.04) * rise;
    // the formation a little lower than the land round it where that rises (a cutting), never above it
    // … but where water lies (js/water.js)
    const g = WATER.cut(x, z, Math.max(h, -6), P);
    // (models.html has no journey: no straits)
    return typeof STRAIT === 'undefined' ? g : STRAIT.cut(x, z, g);
  }
  const forest = (x, z) => fbm(x / 340 + 50, z / 340, 3, 3);
  /* the metres above the sea a point stands for: what is drawn far off is drawn smaller */
  const above = (P, z, h) =>
    P.elev +
    Math.max(0, h) *
      lerp(
        1,
        lerp(P.near / Math.max(1, FOOT(P.near)), P.far / Math.max(1, WALL(P.far)), smoothstep(5000, 8500, -z)),
        smoothstep(400, 2500, -z)
      );
  /* is it woods there? 0 … 1 at the edge of one: by the biome's share, and in a belt below the tree line on the
     mountains of a dry land; none above it */
  function woods(P, x, z, up) {
    const belt = P.dune > 0.5 ? 0 : 0.6 * smoothstep(-1500, -1100, up - P.S.trees) * smoothstep(400, 900, up - P.elev),
      w = Math.max(P.wood, belt) * (1 - smoothstep(-250, 50, up - P.S.trees));
    if (w < 0.02) return 0;
    const at = 0.76 - 0.5 * w;
    return smoothstep(at - 0.03, at + 0.03, forest(x, z));
  }
  const COL = { verge: new THREE.Color('#6a7a45') };
  const _c = new THREE.Color();
  const tint = (out, c, t) => {
    out.r += (c[0] - out.r) * t;
    out.g += (c[1] - out.g) * t;
    out.b += (c[2] - out.b) * t;
  };
  function groundColor(x, z, h, slope, out, P) {
    const az = Math.abs(z),
      S = P.S,
      up = above(P, z, h),
      n = hash(Math.floor(x / 40), Math.floor(z / 40), 5),
      fi = Math.floor(x / 160),
      fj = Math.floor((z + 1e4) / 110);
    if (az < FLAT + 3) {
      out.copy(COL.verge);
      tint(out, P.grass, 0.6);
    } else {
      out.setRGB(P.grass[0], P.grass[1], P.grass[2]);
      // farmland: a patchwork of fields, one crop each; by winter most of them ploughed or stubble
      // (beside the line the fields are real ones: js/country.js)
      // (nor is a steep slope farmed: its fields were upright stripes of colour down the face of it)
      const open = smoothstep(120, 260, az) * (1 - smoothstep(0.06, 0.2, slope));
      if (open > 0 && hash(fi, fj, 12) < P.field) {
        const F = BIOME.rowOf(P, hash(fi, fj, 13)).fields;
        tint(out, F[Math.floor(hash(fi, fj, 11) * F.length)], open * (1 - smoothstep(1500, 6000, az)));
        if (S.bare > 0.1 && hash(fi, fj, 14) < 0.6) tint(out, P.soil, 0.55 * S.bare * open);
      }
    }
    tint(out, P.dry, S.dry * 0.85);
    if (P.bare > 0.02) tint(out, P.soil, clamp(P.bare * 1.5 - 1 + fbm(x / 90, z / 60, 2, 15) * 1.1, 0, 1) * 0.9);
    // (near the line the ground under a wood is a meadow's: its trees there are js/country.js's, and stand apart)
    const w = az < 110 ? 0 : woods(P, x, z, up) * smoothstep(110, 190, az);
    if (w > 0) {
      tint(out, P.woods, w);
      // (a wood that has turned, or stands bare, seen from far off)
      if (P.wood > 0.1) {
        tint(out, TURNED, w * S.turn * 0.45);
        tint(out, TWIGS, w * S.bare * 0.4);
      }
    }
    // where the land goes down to the water: sand, mud
    if (h < -6) tint(out, P.soil, 0.75 * smoothstep(-6.1, -7.4, h));
    // stones: where it is steep, and on the heights where nothing grows
    tint(out, P.rock, Math.max(smoothstep(0.3, 0.7, slope), 0.8 * smoothstep(0, 900, up - S.trees + n * 300)));
    // snow: on the ground in winter (less of it in a wood), and above the snow line — not where it is too steep to lie
    const lies = S.snow * (0.94 - 0.45 * w) * (0.9 + 0.1 * n),
      cap = smoothstep(-350, 350, up - S.line + n * 260 - 130) * (1 - 0.85 * smoothstep(0.34, 0.6, slope));
    // (how much of it: the pixels lay it — `KIT.cover`)
    return Math.max(az < FLAT + 3 ? lies * 0.75 : lies, cap);
  }
  const TURNED = BIOME.hex(0xb87a2c),
    TWIGS = BIOME.hex(0x6e6052),
    BOUGHS = BIOME.hex(0x5a4c3e),
    WHITE = BIOME.hex(0xe2e8ee);

  /* ---------- shared geometry ---------- */
  function box(P, N, Cc, cx, cy, cz, sx, sy, sz, col) {
    const x0 = cx - sx / 2,
      x1 = cx + sx / 2,
      y0 = cy,
      y1 = cy + sy,
      z0 = cz - sz / 2,
      z1 = cz + sz / 2;
    const F = [
      [
        [x0, y1, z0],
        [x0, y1, z1],
        [x1, y1, z1],
        [x1, y1, z0],
        [0, 1, 0],
      ],
      [
        [x0, y0, z1],
        [x1, y0, z1],
        [x1, y1, z1],
        [x0, y1, z1],
        [0, 0, 1],
      ],
      [
        [x1, y0, z0],
        [x0, y0, z0],
        [x0, y1, z0],
        [x1, y1, z0],
        [0, 0, -1],
      ],
      [
        [x0, y0, z0],
        [x0, y0, z1],
        [x0, y1, z1],
        [x0, y1, z0],
        [-1, 0, 0],
      ],
      [
        [x1, y0, z1],
        [x1, y0, z0],
        [x1, y1, z0],
        [x1, y1, z1],
        [1, 0, 0],
      ],
    ];
    for (const [a, b, c, d, n] of F) quad(P, N, Cc, a, b, c, d, n, col);
  }
  function quad(P, N, Cc, a, b, c, d, n, col) {
    for (const p of [a, b, c, a, c, d]) {
      P.push(p[0], p[1], p[2]);
      N.push(n[0], n[1], n[2]);
      Cc.push(col.r, col.g, col.b);
    }
  }
  function geom(P, N, Cc) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
    return g;
  }
  /* 100 m of straight double track: ballast, sleepers, rails, a line of telegraph poles; one geometry for every
     segment */
  function trackGeometry(len, gauge = G0) {
    const P = [],
      N = [],
      Cc = [];
    const ballast = new THREE.Color('#7a7266'),
      shoulder = new THREE.Color('#6d665c'),
      sleeper = new THREE.Color('#4a3c30'),
      rail = new THREE.Color('#7d838a'),
      head = new THREE.Color('#b8bec4');
    const top = 0.55,
      wt = 1.9 + TRACKS.ours,
      wb = 3.4 + TRACKS.ours;
    // the ballast: a trapezoid along x (top, two slopes)
    quad(P, N, Cc, [0, top, -wt], [0, top, wt], [len, top, wt], [len, top, -wt], [0, 1, 0], ballast);
    const s = (wb - wt) / top,
      nl = Math.hypot(1, s);
    quad(P, N, Cc, [0, 0, wb], [len, 0, wb], [len, top, wt], [0, top, wt], [0, s / nl, 1 / nl], shoulder);
    quad(P, N, Cc, [len, 0, -wb], [0, 0, -wb], [0, top, -wt], [len, top, -wt], [0, s / nl, -1 / nl], shoulder);
    for (const tz of [TRACKS.ours, TRACKS.other]) {
      for (let x = 0.3; x < len; x += 0.6) box(P, N, Cc, x, top, tz, 0.24, 0.16, 2.6, sleeper);
      for (const zr of [tz - gauge / 2, tz + gauge / 2]) {
        box(P, N, Cc, len / 2, top + 0.16, zr, len, 0.17, 0.08, rail);
        box(P, N, Cc, len / 2, top + 0.33, zr, len, 0.02, 0.075, head);
      }
    }
    return geom(P, N, Cc);
  }
  /* the line of telegraph poles beside it: a geometry of its own, so that a stretch can be without (a bridge, a
     tunnel) */
  function poleGeometry(len) {
    const P = [],
      N = [],
      Cc = [],
      pole = new THREE.Color('#5a4634');
    for (let x = 25; x < len; x += 50) {
      box(P, N, Cc, x, 0, -8.5, 0.25, 8, 0.25, pole);
      box(P, N, Cc, x, 7.2, -8.5, 0.12, 0.12, 1.6, pole);
    }
    return geom(P, N, Cc);
  }
  /* The trees further off: a trunk and a crown of a few rings (white: an instance brings its colour); `bare`: a
     broad-leaved tree without its leaves; a palm; `lite`: fewer sides, for the band where they are a few pixels */
  // prettier-ignore
  const SHAPES = {
    cone: [[2.2, 1.4], [1.6, 3.6], [1.05, 5.6], [0, 8]],
    round: [[1.8, 1.6], [2.6, 3.4], [2.2, 5.4], [0.9, 6.8], [0, 7.4]],
    umbrella: [[0.5, 3.1], [3.6, 3.9], [3.1, 4.6], [0, 5.0]],
    bush: [[0.9, 0.05], [1.1, 0.6], [0.6, 1.15], [0, 1.3]],
  };
  function treeGeometry(kind, lite) {
    const P = [],
      N = [],
      Cc = [];
    const trunk = new THREE.Color('#5b4432'),
      crown = new THREE.Color('#ffffff'),
      seg = lite ? 5 : 7,
      v = (a, b, c) => new THREE.Vector3(a, b, c),
      tri = (a, b, c, n, col) => {
        for (const p of [a, b, c]) {
          P.push(p[0], p[1], p[2]);
          N.push(n.x, n.y, n.z);
          Cc.push(col.r, col.g, col.b);
        }
      };
    const tall = { cone: 1.8, round: 2.2, umbrella: 3.4, palm: 6.6, bare: 3.2, bush: 0 }[kind];
    if (tall) box(P, N, Cc, 0, 0, 0, 0.35, tall, 0.35, kind === 'bare' ? crown : trunk);
    if (kind === 'bare') {
      // boughs: thin blades that spread upward, seen from either side
      const n = lite ? 6 : 11;
      for (let i = 0; i < n; i++) {
        const a = i * 2.4,
          r = 1.1 + 1.5 * ((i * 0.618) % 1),
          y = 5.2 + 2.2 * ((i * 0.382) % 1),
          c = Math.cos(a),
          s = Math.sin(a),
          foot = 1.7 + 1.5 * ((i * 0.27) % 1),
          w = lite ? 0.32 : 0.16;
        tri([-s * w, foot, c * w], [s * w, foot, -c * w], [c * r, y, s * r], v(c, 0.6, s).normalize(), crown);
        tri([s * w, foot, -c * w], [-s * w, foot, c * w], [c * r, y, s * r], v(-c, 0.6, -s).normalize(), crown);
        if (lite) continue;
        const m = [c * r * 0.55, foot + (y - foot) * 0.55, s * r * 0.55];
        for (const d of [0.7, -0.8]) {
          const q = [Math.cos(a + d) * r * 0.95, y - 0.6, Math.sin(a + d) * r * 0.95];
          tri([m[0], m[1] - 0.1, m[2]], [m[0], m[1] + 0.12, m[2]], q, v(c, 0.6, s).normalize(), crown);
          tri([m[0], m[1] + 0.12, m[2]], [m[0], m[1] - 0.1, m[2]], q, v(-c, 0.6, -s).normalize(), crown);
        }
      }
      return geom(P, N, Cc);
    }
    if (kind === 'palm') {
      const n = lite ? 5 : 8;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283,
          c = Math.cos(a),
          s = Math.sin(a),
          w = 0.5,
          mid = [c * 1.5, 7.3, s * 1.5];
        tri(
          [0, 6.6, 0],
          [mid[0] - s * w, mid[1], mid[2] + c * w],
          [mid[0] + s * w, mid[1], mid[2] - c * w],
          v(0, 1, 0),
          crown
        );
        tri(
          [0, 6.6, 0],
          [mid[0] + s * w, mid[1], mid[2] - c * w],
          [mid[0] - s * w, mid[1], mid[2] + c * w],
          v(0, 0.4, 0),
          crown
        );
        tri(
          [mid[0] - s * w, mid[1], mid[2] + c * w],
          [c * 3, 6.1, s * 3],
          [mid[0] + s * w, mid[1], mid[2] - c * w],
          v(c, 0.8, s).normalize(),
          crown
        );
        tri(
          [mid[0] + s * w, mid[1], mid[2] - c * w],
          [c * 3, 6.1, s * 3],
          [mid[0] - s * w, mid[1], mid[2] + c * w],
          v(c, 0.3, s).normalize(),
          crown
        );
      }
      return geom(P, N, Cc);
    }
    const ring = (r, y) =>
      Array.from({ length: seg }, (_, i) => [r * Math.cos((i / seg) * 6.283), y, r * Math.sin((i / seg) * 6.283)]);
    let shape = SHAPES[kind];
    if (lite && shape.length > 3) shape = shape.filter((_, i) => i !== shape.length - 2);
    let prev = ring(0.2, shape[0][1]);
    for (const [r, y] of shape) {
      const cur = ring(r, y);
      for (let i = 0; i < seg; i++) {
        const a = prev[i],
          b = prev[(i + 1) % seg],
          c = cur[(i + 1) % seg],
          d = cur[i],
          mx = (a[0] + b[0] + c[0] + d[0]) / 4,
          mz = (a[2] + b[2] + c[2] + d[2]) / 4,
          l = Math.hypot(mx, mz) || 1,
          ny = Math.max(0.25, (prev[0][0] - cur[0][0]) / Math.max(0.3, y - prev[0][1]));
        const n = new THREE.Vector3(mx / l, ny, mz / l).normalize();
        quad(P, N, Cc, a, d, c, b, [n.x, n.y, n.z], crown);
      }
      prev = cur;
    }
    return geom(P, N, Cc);
  }
  const TREE_GEO = {};
  const treeGeo = (kind, lite) => TREE_GEO[kind + !!lite] || (TREE_GEO[kind + !!lite] = treeGeometry(kind, lite));

  /* ---------- the pools ---------- */
  let root, mats;
  const slots = [];
  const KINDS = 3; // shapes of tree in one segment
  const _m = new THREE.Matrix4(),
    _q = new THREE.Quaternion(),
    _s = new THREE.Vector3(),
    _p = new THREE.Vector3(),
    _e = new THREE.Euler(),
    _tc = new THREE.Color();

  /* The segments of a band and those of the next meet at their edges only as well as their grids do — a coarse one's
     edge is a straight line where a fine one's follows the land —, and two neighbours laid at different paces do not meet
     at all: through the crack one saw what is behind the land (the user, 2026-12-23: "a field did not meet the other").
     So every segment has an **apron** all round: its outermost row again, `apron` m lower */
  function makeSlot(b) {
    const nx = Math.round(b.len / b.dx) + 3,
      nz = Math.round((b.z1 - b.z0) / b.dz) + 3,
      g = new THREE.BufferGeometry(),
      n = nx * nz,
      idx = [];
    for (let j = 0; j < nz - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const a = j * nx + i;
        idx.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1);
      }
    g.setIndex(idx);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('snow', new THREE.BufferAttribute(new Float32Array(n), 1));
    const group = new THREE.Group(),
      ground = new THREE.Mesh(g, mats.ground);
    ground.receiveShadow = !!b.shadow;
    group.add(ground);
    const s = { band: b, seg: null, group, ground, nx, nz, trees: [] };
    if (b.trees)
      for (let k = 0; k < KINDS; k++) {
        const t = new THREE.InstancedMesh(treeGeo('cone', b.key === 'mid'), mats.tree, b.trees);
        t.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(b.trees * 3), 3);
        t.count = 0;
        // (they stand further off than the shadows reach)
        t.castShadow = false;
        group.add(t);
        s.trees.push(t);
      }
    if (b.track) {
      s.track = new THREE.Mesh(TRACK_GEO.get(1520), mats.track);
      s.track.castShadow = s.track.receiveShadow = true;
      group.add(s.track);
      s.poles = new THREE.Mesh(POLE_GEO, mats.track);
      s.poles.castShadow = true;
      group.add(s.poles);
    }
    group.visible = false;
    root.add(group);
    return s;
  }

  /* What stands already beside a segment was laid at another pace perhaps, or before a town had its land levelled there:
     the edges are up to some metres apart. The new one takes over the edge of the one that stands, and the difference runs
     out over two fifths of its length. H: its heights, nx × nz */
  function mend(s, seg, H, nx, nz) {
    const b = s.band;
    for (const side of [-1, 1]) {
      const o = slots.find(q => q !== s && q.band === b && q.seg === seg + side && !q.stale && q.done === q.seg);
      if (!o) continue;
      const y = o.ground.geometry.attributes.position,
        own = side < 0 ? 0 : nx - 1,
        at = side < 0 ? o.nx - 2 : 1;
      for (let j = 0; j < nz; j++) {
        const d = y.getY((j + 1) * o.nx + at) - H[j * nx + own];
        if (Math.abs(d) < 0.004) continue;
        for (let i = 0; i < nx; i++) {
          const k = 1 - smoothstep(0, 0.4 * (nx - 1), Math.abs(i - own));
          if (k > 0) H[j * nx + i] += d * k;
        }
      }
    }
  }
  /* A segment is a job of many steps (whole, it was 20 ms, some two dozen hitches an hour: 2026-12-24): `raise` yields
     after every row how many points it did, `work` takes so many of them a call. What is written into the slot's buffers
     is not shown until the end; the trees are the last step, in one. When the ground is to be another — a zone, the
     season, a road round it — the job under way is dropped and begun anew */
  const JOB = { it: null, s: null, seg: 0, QUOTA: 1500 };
  function work(points) {
    while (JOB.it && points > 0) {
      const r = JOB.it.next();
      if (r.done) JOB.it = null;
      else points -= r.value;
    }
  }
  function build(s, seg) {
    if (JOB.s === s) JOB.it = null;
    for (const it = raise(s, seg); !it.next().done;);
  }
  function* raise(s, seg) {
    const b = s.band,
      x0 = seg * b.len,
      pos = s.ground.geometry.attributes.position,
      nor = s.ground.geometry.attributes.normal,
      col = s.ground.geometry.attributes.color,
      sno = s.ground.geometry.attributes.snow,
      nx = s.nx - 2,
      nz = s.nz - 2;
    const H = new Float32Array(nx * nz),
      L = [];
    // (the land of each column, and of the one before the first and after the last)
    for (let i = -1; i <= nx; i++) L[i + 1] = CLIME.at(x0 + i * b.dx);
    for (let j = 0; j < nz; j++) {
      const z = b.z0 + j * b.dz;
      for (let i = 0; i < nx; i++) H[j * nx + i] = height(x0 + i * b.dx, z, L[i + 1]);
      yield nx;
    }
    s.done = null;
    mend(s, seg, H, nx, nz);
    for (let v = 0, q = 0; v < s.nz; v++) {
      // (the outermost rows and columns: the apron)
      const j = Math.min(nz - 1, Math.max(0, v - 1)),
        z = b.z0 + j * b.dz,
        front = b.out && v === s.nz - 1;
      for (let u = 0; u < s.nx; u++, q++) {
        const i = Math.min(nx - 1, Math.max(0, u - 1)),
          rim = u === 0 || v === 0 || u === s.nx - 1 || v === s.nz - 1,
          k = j * nx + i,
          x = x0 + i * b.dx,
          h = H[k],
          hx = (i < nx - 1 ? H[k + 1] : height(x + b.dx, z, L[i + 2])) - (i > 0 ? H[k - 1] : height(x - b.dx, z, L[i])),
          hz =
            (j < nz - 1 ? H[k + nx] : height(x, z + b.dz, L[i + 1])) -
            (j > 0 ? H[k - nx] : height(x, z - b.dz, L[i + 1])),
          n = _p.set(-hx / (2 * b.dx), 1, -hz / (2 * b.dz)).normalize();
        pos.setXYZ(q, i * b.dx, front && u > 0 && u < s.nx - 1 ? h : rim ? h - b.apron : h, front ? b.out : z);
        nor.setXYZ(q, n.x, n.y, n.z);
        sno.setX(q, groundColor(x, z, h, 1 - n.y, _c, L[i + 1]));
        // a little grain, so a field is not one flat colour
        const gr = 0.92 + 0.16 * hash(Math.floor(x / 9), Math.floor(z / 9), 21);
        col.setXYZ(q, _c.r * gr, _c.g * gr, _c.b * gr);
      }
      yield s.nx;
    }
    pos.needsUpdate = nor.needsUpdate = col.needsUpdate = sno.needsUpdate = true;
    s.ground.geometry.computeBoundingSphere();
    s.done = seg; // (its ground is that one's)
    s.stale = false;
    if (s.trees.length) yield JOB.QUOTA;
    // trees: on a jittered grid, in the woods and along the edges of the fields
    if (s.trees.length) {
      const st = b.tree,
        cnt = s.trees.map(() => 0),
        // the shapes that stand in it: the biome's at its middle (js/biome.js: `far`)
        kinds = [];
      const shapeOf = (P, u, v) => {
        const l = BIOME.rowOf(P, u).far,
          f = l[Math.floor(v * l.length)],
          leaves =
            f.shape === 'round' && P.S.bare > hash(Math.floor(u * 1e6), Math.floor(v * 1e6), 61) ? 'bare' : f.shape;
        let k = kinds.indexOf(leaves);
        if (k < 0 && kinds.length < KINDS) k = kinds.push(leaves) - 1;
        return [Math.max(0, k), f, leaves];
      };
      for (let gx = 0; gx < b.len / st; gx++)
        for (let gz = 0; gz < (b.z1 - b.z0) / st; gz++) {
          const x = x0 + (gx + hash(gx + seg * 997, gz, 31)) * st,
            z = b.z0 + (gz + hash(gx + seg * 997, gz, 37)) * st;
          // nothing tall on the camera's side: it would stand between the camera and the train
          // (nor do these stand near: there js/country.js plants its own, which are made to be looked at)
          if (z > -(b.key === 'near' ? 165 : FLAT + 6)) continue;
          if (zones.length && (zoneK(x, z) > 0.05 || zoneK(x, z, true) > 0.4)) continue;
          if (!BORDER.clear(x, z, 3)) continue;
          const P = CLIME.at(x),
            h = height(x, z, P),
            up = above(P, z, h),
            fo = woods(P, x, z, up),
            edge = Math.abs(((x / 160) % 1) - 0.5) > 0.47 || Math.abs((((z + 1e4) / 110) % 1) - 0.5) > 0.46;
          // (a hedgerow along the fields, a tree or a bush by itself; in a wood far off the ground's colour does)
          const p =
            fo > 0.5
              ? 0.85 - (b.key === 'mid' ? 0.45 * smoothstep(1200, 2600, -z) : 0)
              : edge
                ? 0.22 * P.field + 0.05 * P.shrub
                : 0.01 + 0.06 * P.shrub * (b.key === 'mid' ? 0.4 : 1);
          if (hash(Math.floor(x), Math.floor(z), 41) > p * (P.wet > 0 && z > -WATER.shoreAt(x, P) ? WATER.open(P) : 1))
            continue;
          if (up > P.S.trees + 100 || h < -5) continue;
          const u = hash(Math.floor(x), Math.floor(z), 43),
            [kind, f, shape] = shapeOf(P, u, hash(Math.floor(x), Math.floor(z), 44)),
            t = s.trees[kind];
          if (cnt[kind] >= b.trees) continue;
          const sc =
            (0.75 + 0.6 * hash(Math.floor(x), Math.floor(z), 47)) *
            (b.key === 'mid' ? (shape === 'bush' ? 1.8 : 2.4) : 1);
          _e.set(0, hash(Math.floor(x), Math.floor(z), 53) * 6.28, 0);
          _m.compose(_p.set(x - x0, h - 0.2, z), _q.setFromEuler(_e), _s.set(sc, sc, sc));
          t.setMatrixAt(cnt[kind], _m);
          _tc.setRGB(f.col[0], f.col[1], f.col[2]);
          if (shape === 'bare') _tc.setRGB(...BOUGHS);
          else if (shape === 'round') tint(_tc, TURNED, P.S.turn * (0.35 + 0.65 * u));
          if (shape === 'bush' || shape === 'umbrella') tint(_tc, P.dry, 0.45 * P.S.dry);
          tint(_tc, WHITE, P.S.snow * (shape === 'bare' ? 0.12 : 0.42));
          _tc.multiplyScalar(0.8 + 0.4 * hash(Math.floor(x), Math.floor(z), 59));
          t.setColorAt(cnt[kind], _tc);
          cnt[kind]++;
        }
      s.trees.forEach((t, k) => {
        if (kinds[k]) t.geometry = treeGeo(kinds[k], b.key === 'mid');
        t.visible = cnt[k] > 0 || k === 0;
        t.count = cnt[k];
        t.instanceMatrix.needsUpdate = true;
        t.instanceColor.needsUpdate = true;
        if (cnt[k]) t.computeBoundingSphere();
        else if (k === 0) {
          // (one always drawn, if of nothing: its shaders are there when the first tree comes)
          t.count = 1;
          t.setMatrixAt(0, _m.makeScale(0, 0, 0));
          t.boundingSphere = (t.boundingSphere || new THREE.Sphere()).copy(s.ground.geometry.boundingSphere);
        }
      });
    }
    // (no telegraph poles through a station's platforms)
    if (s.poles) {
      const mx = x0 + b.len / 2;
      s.poles.visible =
        !zones.some(q => !q.soft && !q.poles && mx > q.x0 - 100 && mx < q.x1 + 100) &&
        !WATER.over(x0 + 20, x0 + b.len - 20) &&
        !(typeof LOOP !== 'undefined' && LOOP.near(mx, 50, -1)) &&
        !(typeof STRAIT !== 'undefined' && STRAIT.over(x0 + 20, x0 + b.len - 20));
    }
    s.seg = seg;
    s.stale = false;
    s.group.position.x = x0 - ORIGIN.x;
    s.group.visible = true;
    STATS.built++;
  }

  const STATS = { built: 0 };

  function init(scene) {
    root = new THREE.Group();
    scene.add(root);
    mats = {
      ground: new THREE.MeshStandardNodeMaterial({ roughness: 1, metalness: 0 }),
      tree: new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 1, metalness: 0 }),
      track: new THREE.MeshStandardNodeMaterial({ roughness: 0.85, metalness: 0.05 }),
    };
    // (darker while it is wet: js/weather.js; puddles where it lies level: js/kit.js)
    const pool = THREE.TSL.property('float', 'vPool');
    mats.ground.colorNode = THREE.TSL.Fn(() => {
      const { If, vec3, mix, attribute, positionWorld, normalWorldGeometry } = THREE.TSL,
        c = KIT.sward(positionWorld, attribute('color', 'vec3')).toVar(),
        lies = attribute('snow', 'float').toVar();
      If(KIT.U.white.greaterThan(0.5), () => {
        c.assign(mix(c, vec3(0.81, 0.855, 0.896), KIT.cover(positionWorld, lies).mul(0.96)));
      });
      pool.assign(KIT.pools(positionWorld, normalWorldGeometry, 0.3));
      return c.mul(KIT.U.wet.mul(-0.28).add(1)).mul(pool.mul(-0.5).add(1));
    })();
    // the track: snow on it in winter, as on every other (js/kit.js `trackSnow`), none on the rails
    mats.track.colorNode = THREE.TSL.Fn(() => {
      const { attribute, texture, vec2, vec3, mix, step, positionGeometry: P, normalGeometry: N } = THREE.TSL,
        n = texture(KIT.noise, vec2(P.x.mul(0.08).add(P.z.mul(0.05)), P.z.mul(0.071))).r,
        k = KIT.trackSnow(n, step(0.6, P.y)).mul(step(0.5, N.y)).mul(step(P.y, 0.8));
      return mix(attribute('color', 'vec3'), vec3(0.86, 0.89, 0.92), k);
    })();
    // (the light of lamps: js/lamps.js)
    {
      const { Fn, positionWorld, normalWorld, diffuseColor, cameraPosition, normalize } = THREE.TSL;
      for (const k in mats)
        mats[k].emissiveNode = Fn(() => {
          const wet = k === 'tree' ? 0 : k === 'track' ? 0.6 : 0.25,
            V = normalize(cameraPosition.sub(positionWorld)),
            l = LAMPS.shine(positionWorld, normalWorld, V),
            e = diffuseColor.rgb.mul(l.d);
          if (k !== 'ground') return e.add(l.s.mul(KIT.U.wet.mul(wet)));
          return e.add(l.s.mul(KIT.U.wet.mul(pool.mul(1.2).add(wet)))).add(KIT.mirror(normalWorld, V, pool).mul(pool));
        })();
    }
    TRACK_GEO.set(1520, trackGeometry(100));
    POLE_GEO = poleGeometry(100);
    for (const b of BANDS) for (let i = 0; i < b.pool; i++) slots.push(makeSlot(b));
  }
  let POLE_GEO;
  /* a stretch of track, by the width of its rails (mm): six of them in the world */
  const TRACK_GEO = new Map(),
    trackGeo = mm => {
      if (!TRACK_GEO.has(mm)) TRACK_GEO.set(mm, trackGeometry(100, mm / 1000));
      return TRACK_GEO.get(mm);
    };
  /* every stretch has the rails of where it lies */
  function regauge() {
    if (typeof GAUGE === 'undefined') return;
    for (const s of slots) {
      if (!s.track || s.seg === null) continue;
      const x = (s.seg + 0.5) * s.band.len;
      s.track.geometry = trackGeo(GAUGE.at(x));
      // (none where a ferry goes)
      s.track.visible = !STRAIT.ferry(x);
    }
  }

  /* the segments a band needs: those the camera can see at the band's far edge, and one more each way */
  function need(b, cam) {
    const tanH = Math.tan(((cam.fov / 2) * Math.PI) / 180) * cam.aspect,
      d = cam.position.z - b.z0,
      cx = cam.position.x + ORIGIN.x,
      half = d * tanH * 1.15 + b.len;
    return [Math.floor((cx - half) / b.len), Math.floor((cx + half) / b.len)];
  }

  /* keep every band covered: `budget` shares of work a call (Infinity: all there is to do) */
  function update(cam, budget = 2) {
    if (JOB.it && budget !== Infinity) {
      const [a, z] = need(JOB.s.band, cam);
      if (JOB.seg < a || JOB.seg > z) JOB.it = null;
      else work(budget * JOB.QUOTA);
      if (JOB.it) return;
      budget = 0;
    }
    JOB.it = null;
    /* the next one: done here and now, or begun */
    const go = (s, seg) => {
      if (budget === Infinity) return build(s, seg);
      Object.assign(JOB, { it: raise(s, seg), s, seg });
      work(budget * JOB.QUOTA);
      budget = 0;
    };
    for (const b of BANDS) {
      const [a, z] = need(b, cam),
        mine = slots.filter(s => s.band === b);
      for (const s of mine) if (s.seg !== null && (s.seg < a || s.seg > z)) ((s.seg = null), (s.group.visible = false));
      // nearest to the camera first
      const cx = (cam.position.x + ORIGIN.x) / b.len;
      const want = [];
      for (let i = a; i <= z; i++) if (!mine.some(s => s.seg === i)) want.push(i);
      want.sort((p, q) => Math.abs(p - cx) - Math.abs(q - cx));
      for (const i of want) {
        if (budget <= 0) return;
        const free = mine.find(s => s.seg === null);
        if (!free) break;
        go(free, i);
      }
      // (the land became another: what stands is built again in its place)
      for (const s of mine
        .filter(q => q.stale && q.seg !== null)
        .sort((p, q) => Math.abs(p.seg - cx) - Math.abs(q.seg - cx))) {
        if (budget <= 0) return;
        go(s, s.seg);
      }
    }
  }

  function rebase(dx) {
    for (const s of slots) if (s.seg !== null) s.group.position.x -= dx;
  }

  function reseed(n) {
    JOB.it = null;
    seed = n | 0;
    for (const s of slots) ((s.seg = null), (s.group.visible = false));
  }

  return {
    init,
    update,
    regauge,
    rebase,
    renew,
    relay,
    noise: vnoise,
    reseed,
    height,
    zone,
    unzone,
    zones,
    RAIL_Y,
    GAUGE: G0,
    TRACKS,
    BANDS,
    slots,
    STATS,
  };
})();
