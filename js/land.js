'use strict';
/* The land along the line: a corridor along +X (the way the train runs), the track at z = 0, the camera on the +Z
   side. Three bands of segments, each at its own scale — near (fields, trees, the track), mid (hills, woods), far
   (ridges): a segment is built from its own index (the same land every time it is passed... within a journey), ahead
   of the camera, and let go behind it. Every segment is a slot of a fixed pool: geometry is rewritten in place, never
   made or dropped at run time (a wallpaper runs for days). Positions are world metres minus ORIGIN.x (floating origin):
   a slot's group sits at its segment's start. Stage 1: one biome (temperate farmland and woods). */

const ORIGIN = { x: 0, STEP: 2000 };

const LAND = (() => {
  const RAIL_Y = 0.9; // top of the rails above the ground at the line
  const GAUGE = 1.52; // m between the rails (1520 mm; the themes bring theirs)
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
      trees: 260,
      tree: 7,
      track: true,
      shadow: true,
    },
    { key: 'mid', z0: -2600, z1: -300, len: 500, dx: 20, dz: 25, pool: 12, trees: 600, tree: 26 },
    { key: 'far', z0: -16000, z1: -2500, len: 2500, dx: 100, dz: 160, pool: 12, trees: 0 },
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
  /* where a town stands (js/line.js) the land is level and bare: zones { x0, x1, depth } in world metres — the
     hills fade out toward a zone's ends and its back. A zone that is `soft` is farmland (js/country.js): the hills
     are nearly smoothed away and the land rises evenly from the line (`tilt`), so that the fields lie open to the
     camera; `poles`: the telegraph line runs on through it */
  const zones = [];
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
    // (what is already built there is built again in place)
    for (const s of slots) {
      if (s.seg === null || s.band.z1 < -q.depth - 250) continue;
      const x0 = s.seg * s.band.len;
      if (x0 + s.band.len > q.x0 - 200 && x0 < q.x1 + 200) build(s, s.seg);
    }
    return q;
  }
  const unzone = q => {
    const i = zones.indexOf(q);
    if (i >= 0) zones.splice(i, 1);
  };
  function height(x, z) {
    const az = Math.abs(z),
      ks = zones.length ? zoneK(x, z, true) : 0,
      kt = zones.length ? 1 - zoneK(x, z) : 1,
      rise = smoothstep(FLAT, 140, az) * kt * (1 - SOFT * ks),
      hills = (fbm(x / 600, z / 600, 4, 1) - 0.42) * 38 * rise + (z < -16 ? tilt(x) * (-z - 16) * ks * kt : 0),
      // (nor do the far ridges stand before a landmark further off than they begin)
      far = smoothstep(3500, 10000, -z) * Math.max(0, fbm(x / 3200, z / 3200, 5, 7) - 0.36) * 1100 * kt;
    let h = hills + far;
    // the camera's side stays low: it must never stand between the camera and the train
    if (z > 0) h = Math.min(h, 2 + (z - FLAT) * 0.04) * rise;
    // the formation a little lower than the land round it where that rises (a cutting), never above it
    return Math.max(h, -6);
  }
  const forest = (x, z) => fbm(x / 340 + 50, z / 340, 3, 3);
  /* farmland: a patchwork of fields, one crop each */
  const FIELDS = ['#6f8c3e', '#a8994e', '#8c7a4a', '#7f9a44', '#c2ad5c', '#5f7d38'].map(h => new THREE.Color(h));
  const COL = {
    grass: new THREE.Color('#5f7f3a'),
    wood: new THREE.Color('#2f4a26'),
    rock: new THREE.Color('#7b766c'),
    snow: new THREE.Color('#eef1f4'),
    verge: new THREE.Color('#6a7a45'),
    far: new THREE.Color('#5d7050'),
  };
  const _c = new THREE.Color();
  function groundColor(x, z, h, slope, out) {
    const az = Math.abs(z);
    if (az < FLAT + 3) return out.copy(COL.verge);
    const fi = Math.floor(x / 160),
      fj = Math.floor((z + 1e4) / 110),
      f = FIELDS[Math.floor(hash(fi, fj, 11) * FIELDS.length)];
    out.copy(f).lerp(COL.grass, smoothstep(500, 3000, az));
    const w = smoothstep(0.55, 0.61, forest(x, z));
    out.lerp(COL.wood, w);
    out.lerp(COL.far, smoothstep(2500, 9000, az) * 0.6);
    out.lerp(COL.rock, smoothstep(0.35, 0.8, slope));
    out.lerp(COL.snow, smoothstep(1300, 1700, h + hash(Math.floor(x / 40), Math.floor(z / 40), 5) * 120));
    return out;
  }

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
  function trackGeometry(len) {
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
      for (const zr of [tz - GAUGE / 2, tz + GAUGE / 2]) {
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
  /* two kinds of tree, a few hundred triangles at most */
  function treeGeometry(kind) {
    const P = [],
      N = [],
      Cc = [];
    const trunk = new THREE.Color('#5b4432'),
      crown = new THREE.Color('#ffffff');
    box(P, N, Cc, 0, 0, 0, 0.35, kind ? 2.2 : 1.8, 0.35, trunk);
    const seg = 7;
    const ring = (r, y) =>
      Array.from({ length: seg }, (_, i) => [r * Math.cos((i / seg) * 6.283), y, r * Math.sin((i / seg) * 6.283)]);
    const shape = kind
      ? [
          [1.8, 1.6],
          [2.6, 3.4],
          [2.2, 5.4],
          [0.9, 6.8],
          [0, 7.4],
        ]
      : [
          [2.2, 1.4],
          [1.6, 3.6],
          [1.05, 5.6],
          [0, 8],
        ];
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

  /* ---------- the pools ---------- */
  let root, mats;
  const slots = [];
  const _m = new THREE.Matrix4(),
    _q = new THREE.Quaternion(),
    _s = new THREE.Vector3(),
    _p = new THREE.Vector3(),
    _e = new THREE.Euler(),
    _tc = new THREE.Color();

  function makeSlot(b) {
    const nx = Math.round(b.len / b.dx) + 1,
      nz = Math.round((b.z1 - b.z0) / b.dz) + 1,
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
    const group = new THREE.Group(),
      ground = new THREE.Mesh(g, mats.ground);
    ground.receiveShadow = !!b.shadow;
    group.add(ground);
    const s = { band: b, seg: null, group, ground, nx, nz, trees: [] };
    if (b.trees)
      for (const k of [0, 1]) {
        const t = new THREE.InstancedMesh(TREE_GEO[k], mats.tree, b.trees);
        t.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(b.trees * 3), 3);
        t.count = 0;
        t.castShadow = !!b.shadow;
        group.add(t);
        s.trees.push(t);
      }
    if (b.track) {
      s.track = new THREE.Mesh(TRACK_GEO, mats.track);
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

  function build(s, seg) {
    const b = s.band,
      x0 = seg * b.len,
      pos = s.ground.geometry.attributes.position,
      nor = s.ground.geometry.attributes.normal,
      col = s.ground.geometry.attributes.color,
      nx = s.nx,
      nz = s.nz;
    const H = new Float32Array(nx * nz);
    for (let j = 0; j < nz; j++) {
      const z = b.z0 + j * b.dz;
      for (let i = 0; i < nx; i++) H[j * nx + i] = height(x0 + i * b.dx, z);
    }
    for (let j = 0; j < nz; j++) {
      const z = b.z0 + j * b.dz;
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i,
          x = x0 + i * b.dx,
          h = H[k],
          hx = (i < nx - 1 ? H[k + 1] : height(x + b.dx, z)) - (i > 0 ? H[k - 1] : height(x - b.dx, z)),
          hz = (j < nz - 1 ? H[k + nx] : height(x, z + b.dz)) - (j > 0 ? H[k - nx] : height(x, z - b.dz)),
          n = _p.set(-hx / (2 * b.dx), 1, -hz / (2 * b.dz)).normalize();
        pos.setXYZ(k, i * b.dx, h, z);
        nor.setXYZ(k, n.x, n.y, n.z);
        groundColor(x, z, h, 1 - n.y, _c);
        // a little grain, so a field is not one flat colour
        const gr = 0.92 + 0.16 * hash(Math.floor(x / 9), Math.floor(z / 9), 21);
        col.setXYZ(k, _c.r * gr, _c.g * gr, _c.b * gr);
      }
    }
    pos.needsUpdate = nor.needsUpdate = col.needsUpdate = true;
    s.ground.geometry.computeBoundingSphere();
    // trees: on a jittered grid, in the woods and along the edges of the fields
    if (s.trees.length) {
      const st = b.tree,
        cnt = [0, 0];
      for (let gx = 0; gx < b.len / st; gx++)
        for (let gz = 0; gz < (b.z1 - b.z0) / st; gz++) {
          const x = x0 + (gx + hash(gx + seg * 997, gz, 31)) * st,
            z = b.z0 + (gz + hash(gx + seg * 997, gz, 37)) * st;
          // nothing tall on the camera's side: it would stand between the camera and the train
          if (z > -(FLAT + 6)) continue;
          if (zones.length && (zoneK(x, z) > 0.05 || zoneK(x, z, true) > 0.4)) continue;
          const fo = forest(x, z),
            edge = Math.abs(((x / 160) % 1) - 0.5) > 0.47 || Math.abs((((z + 1e4) / 110) % 1) - 0.5) > 0.46;
          const p = fo > 0.58 ? 0.8 : edge ? 0.22 : 0.01;
          if (hash(Math.floor(x), Math.floor(z), 41) > p) continue;
          const h = height(x, z);
          if (h > 1500) continue;
          const kind = hash(Math.floor(x), Math.floor(z), 43) < 0.35 + 0.5 * smoothstep(300, 1200, h) ? 1 : 0,
            t = s.trees[kind];
          if (cnt[kind] >= b.trees) continue;
          const sc = (0.75 + 0.6 * hash(Math.floor(x), Math.floor(z), 47)) * (b.key === 'mid' ? 2.4 : 1);
          _e.set(0, hash(Math.floor(x), Math.floor(z), 53) * 6.28, 0);
          _m.compose(_p.set(x - x0, h - 0.2, z), _q.setFromEuler(_e), _s.set(sc, sc, sc));
          t.setMatrixAt(cnt[kind], _m);
          _tc.set(kind ? '#2d4a2c' : '#3f6a2c').multiplyScalar(0.8 + 0.4 * hash(Math.floor(x), Math.floor(z), 59));
          t.setColorAt(cnt[kind], _tc);
          cnt[kind]++;
        }
      s.trees.forEach((t, k) => {
        t.count = cnt[k];
        t.instanceMatrix.needsUpdate = true;
        t.instanceColor.needsUpdate = true;
        t.computeBoundingSphere();
      });
    }
    // (no telegraph poles through a station's platforms)
    if (s.poles) {
      const mx = x0 + b.len / 2;
      s.poles.visible = !zones.some(q => !q.soft && !q.poles && mx > q.x0 - 100 && mx < q.x1 + 100);
    }
    s.seg = seg;
    s.group.position.x = x0 - ORIGIN.x;
    s.group.visible = true;
    STATS.built++;
  }

  const STATS = { built: 0 };

  function init(scene) {
    root = new THREE.Group();
    scene.add(root);
    mats = {
      ground: new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 1, metalness: 0 }),
      tree: new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 1, metalness: 0 }),
      track: new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.85, metalness: 0.05 }),
    };
    TRACK_GEO = trackGeometry(100);
    POLE_GEO = poleGeometry(100);
    TREE_GEO = [treeGeometry(0), treeGeometry(1)];
    for (const b of BANDS) for (let i = 0; i < b.pool; i++) slots.push(makeSlot(b));
  }
  let TRACK_GEO, POLE_GEO, TREE_GEO;

  /* the segments a band needs: those the camera can see at the band's far edge, and one more each way */
  function need(b, cam) {
    const tanH = Math.tan(((cam.fov / 2) * Math.PI) / 180) * cam.aspect,
      d = cam.position.z - b.z0,
      cx = cam.position.x + ORIGIN.x,
      half = d * tanH * 1.15 + b.len;
    return [Math.floor((cx - half) / b.len), Math.floor((cx + half) / b.len)];
  }

  /* keep every band covered; at most `budget` segments built per call (the first call builds all) */
  function update(cam, budget = 2) {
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
        build(free, i);
        budget--;
      }
    }
  }

  function rebase(dx) {
    for (const s of slots) if (s.seg !== null) s.group.position.x -= dx;
  }

  function reseed(n) {
    seed = n | 0;
    for (const s of slots) ((s.seg = null), (s.group.visible = false));
  }

  return { init, update, rebase, reseed, height, zone, unzone, zones, RAIL_Y, GAUGE, TRACKS, BANDS, slots, STATS };
})();
