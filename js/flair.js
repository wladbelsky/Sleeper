'use strict';
/* What the awards give the train (stage 8, part 2; js/awards.js says which): a paint for all of it, ornaments on it.
   Both belong to the train whatever pulls it (`CFG.train.paint`, `CFG.train.deco`: { on: [keys], name, flag }): where
   the locomotive is changed the next one wears them too.
   - A **paint** is a livery like any other: the colours of `AWARDS.PAINTS` put in the place of a vehicle's own
     (`livery`); its locomotives and coaches wear it, the wagons only one that is for them (`all`).
   - The **ornaments** hang on the first vehicle, one model (a template of the kit's for each locomotive and choice, a
     draw call); lights and route boards on the coaches as well. Nobody knows here what a locomotive looks like: the
     places are felt for with rays on its model — how far its nose reaches, where its side and its roof are.
   - What is written or changes — the route, the name, the flags — is on one canvas: a mesh of planes a vehicle.
   All in the train's own frame: +X ahead, whichever way the vehicle is turned. */
const FLAIR = (() => {
  const NAMES = [
      'Sleeper',
      'Meridian',
      'Polar Star',
      'Night Swallow',
      'Silver Birch',
      'Wanderer',
      'Morning Mail',
      'Blue Horizon',
      'Long Way Home',
      'Lantern',
      'Northwind',
      'Aurora',
      'Magnolia',
      'Quiet Hours',
    ],
    W = 1024,
    H = 512,
    // on the canvas: the route board, the name plate, the country's flag, the chosen one
    AREA = { board: [0, 0, 1024, 96], plate: [0, 100, 768, 100], land: [0, 208, 432, 288], flag: [440, 208, 432, 288] };
  const deco = () => (CFG.train.deco && typeof CFG.train.deco === 'object' ? CFG.train.deco : (CFG.train.deco = {})),
    /* worn: chosen, and earned */
    on = k => Array.isArray(deco().on) && deco().on.includes(k) && AWARDS.extra(k),
    paint = () => (AWARDS.PAINTS[CFG.train.paint] && AWARDS.paint(CFG.train.paint) ? CFG.train.paint : ''),
    nameOf = () => (NAMES.includes(deco().name) ? deco().name : NAMES[0]),
    flagOf = () => {
      const l = AWARDS.whole();
      return l.includes(deco().flag) ? deco().flag : l[0] || '';
    };

  /* ---------- paint ---------- */
  const PAINTED = new Map();
  /* a vehicle's livery, as the train wears it: a key of its own, or { slot: colour } */
  function livery(name, own) {
    const d = STOCK.DEFS[name],
      k = paint(),
      P = k && AWARDS.PAINTS[k],
      worn = P && (d.kind !== 'freight' || P.all),
      gold = d.kind !== 'freight' && on('gold'),
      stripe = d.kind !== 'freight' && !worn && on('stripe');
    if (!worn && !gold && !stripe) return own;
    const base = typeof own === 'string' && d.liveries[own] ? own : Object.keys(d.liveries)[0],
      key = [name, base, worn ? k : '', gold, stripe].join('|');
    let l = PAINTED.get(key);
    if (l) return l;
    l = { ...d.liveries[base] };
    const put = (s, c) => s in l && (l[s] = c);
    if (worn) {
      put('body', P.body);
      put('wall', P.body);
      put('belt', P.belt ?? P.body);
      put('band', P.band);
      put('roof', P.roof);
      put('trim', P.trim);
      put('art1', P.body);
      put('art2', P.body);
      put('art3', P.belt ?? P.body);
    }
    if (stripe) put('band', 0xf4f4ee);
    if (gold) {
      put('trim', 0xd8a62a);
      put('band', 0xd8a62a);
    }
    PAINTED.set(key, l);
    return l;
  }
  const painted = list => list.map(q => ({ ...q, livery: livery(q.name, q.livery) }));

  /* ---------- where things go: rays on the model ---------- */
  const RAY = new THREE.Raycaster(),
    BARE = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
    SHAPE = new Map(),
    _o = new THREE.Vector3(),
    _d = new THREE.Vector3();
  function shape(v) {
    // (f: which way ahead is in the vehicle's own frame)
    const f = v.flip ? -1 : 1,
      key = v.name + '|' + v.cargo + '|' + f;
    if (SHAPE.has(key)) return SHAPE.get(key);
    const m = new THREE.Mesh(v.mesh.geometry, BARE),
      t = v.mesh.userData.tpl;
    m.updateMatrixWorld();
    const cast = (x, y, z, dx, dy, dz) => {
        RAY.set(_o.set(f * x, y, f * z), _d.set(f * dx, dy, f * dz));
        const h = RAY.intersectObject(m, false)[0];
        return h ? [f * h.point.x, h.point.y, f * h.point.z] : null;
      },
      memo = new Map(),
      once = (k, fn) => (memo.has(k) || memo.set(k, fn()), memo.get(k));
    const q = {
      top: t.max[1],
      half: Math.max(t.max[0], -t.min[0]),
      /* the nose at a height; a side (s: ±1, + the camera's); the roof: → metres, or null where there is nothing */
      front: (y, z = 0) => once(`f${y}|${z}`, () => (cast(60, y, z, -1, 0, 0) || [null])[0]),
      side: (x, y, s) => once(`s${x}|${y}|${s}`, () => (cast(x, y, s * 9, 0, 0, -s) || [0, 0, null])[2]),
      roof: (x, z = 0) => once(`r${x}|${z}`, () => (cast(x, 14, z, 0, -1, 0) || [0, null])[1]),
    };
    SHAPE.set(key, q);
    return q;
  }
  /* the wall behind a thing w × h about (x, y): the farthest out of it */
  function wall(q, x, y, w, h, s) {
    let z = null;
    for (const i of [-0.5, 0, 0.5])
      for (const j of [-0.5, 0, 0.5]) {
        const k = q.side(x + i * w, y + j * h, s);
        if (k !== null && (z === null || s * k > s * z)) z = k;
      }
    return z;
  }

  /* where on the roof near x a thing may stand: not on a pantograph, a horn or a fan → [x, y], or null */
  function stand(q, x, z = 0) {
    const flank = [-0.6, -0.2, 0.2, 0.6].map(d => q.roof(x + d, 0.85)).filter(y => y !== null);
    if (!flank.length) return null;
    flank.sort((a, b) => a - b);
    const most = flank[flank.length >> 1] + 0.75;
    for (const d of [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6]) {
      const y = q.roof(x + d, z);
      if (y !== null && y < most) return [x + d, y];
    }
    return null;
  }

  /* ---------- the ornaments ---------- */
  const RED = 0xc62a22,
    GOLD = 0xd8a62a,
    YELLOW = 0xf2c012,
    DARK = 0x22262a;
  const TAU = Math.PI * 2;
  let lost = []; // those there was no place for on a model (tests)
  const PIECES = {
    /* a ring of leaves with a bow, on the nose and on both sides behind it */
    wreath(K, q, F) {
      const ring = r => {
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * TAU,
            b = ((i + 1.25) / 18) * TAU;
          K.ink(i % 3 ? 0x2c6b34 : 0x3f8a44).cyl(
            [r * Math.cos(a), r * Math.sin(a), 0.05],
            [r * Math.cos(b), r * Math.sin(b), 0.09],
            0.12,
            0.05,
            5,
            true
          );
        }
        K.ink(RED);
        for (const s of [-1, 1]) {
          K.box(s * 0.14, -r, 0.16, 0.24, 0.17, 0.07);
          K.box(s * 0.1, -r - 0.24, 0.13, 0.1, 0.36, 0.03);
        }
        K.ink(GOLD).box(0, -r, 0.19, 0.1, 0.12, 0.08);
      };
      const x = Math.max(...[-0.3, 0, 0.3].map(d => q.front(1.6 + d) ?? -99));
      if (x > 0) K.at(K.frame(x + 0.02, 1.6, 0, Math.PI / 2), () => ring(0.36));
      for (const s of [-1, 1]) {
        const z = wall(q, F * 0.7, 1.9, 0.8, 0.8, s);
        if (z !== null) K.at(K.frame(F * 0.7, 1.9, z, s > 0 ? 0 : Math.PI), () => ring(0.44));
      }
    },
    /* a beam striped yellow and black: the nose's, and round its corners */
    buffer(K, q, F) {
      const w = 0.24;
      for (const s of [-1, 1])
        for (let i = 0; i < 9; i++) {
          const x = F - 0.25 - i * w,
            z = wall(q, x, 1.12, w * 0.8, 0.2, s);
          if (z === null || Math.abs(z) < 0.9) continue;
          K.ink(i % 2 ? YELLOW : DARK).box(x, 1.12, z + s * 0.012, w, 0.26, 0.03);
        }
      for (let i = -5; i <= 5; i++) {
        const x = q.front(1.12, i * w);
        if (x !== null && x > F - 1.2) K.ink(i % 2 ? YELLOW : DARK).box(x + 0.012, 1.12, i * w, 0.03, 0.26, w);
      }
    },
    /* a wedge before the wheels */
    plough(K, q, F) {
      const b = F - 0.35,
        n = F + 0.75;
      for (const s of [-1, 1]) {
        const p = [
          [n, 0.16, 0],
          [b, 0.16, s * 1.45],
          [b, 0.98, s * 1.45],
          [n - 0.3, 0.84, 0],
        ];
        K.ink(0xb5281f).quadO(...p, [0.6, 0.1, s]);
        K.ink(0x5a1a16).quadO(...p, [-0.6, -0.1, -s]);
        K.ink(YELLOW).tube([p[0], p[1]], 0.035, 4);
        K.ink(DARK).tube(
          [
            [b, 0.6, s * 1.3],
            [b - 0.8, 0.75, s * 1.1],
          ],
          0.05,
          5
        );
      }
    },
    /* a ring on each side, white and red by turns */
    buoy(K, q, F) {
      const x = -F * 0.55,
        r = 0.36;
      for (const s of [-1, 1]) {
        const z = wall(q, x, 1.95, 0.8, 0.8, s);
        if (z === null) continue;
        K.at(K.frame(x, 1.95, z + s * 0.09, s > 0 ? 0 : Math.PI), () => {
          for (let i = 0; i < 16; i++) {
            const a = (i / 16) * TAU,
              b = ((i + 1) / 16) * TAU;
            K.ink(i % 4 < 2 ? 0xf4f4ee : 0xe2492a).cyl(
              [r * Math.cos(a), r * Math.sin(a), 0],
              [r * Math.cos(b), r * Math.sin(b), 0],
              0.095,
              0.095,
              6,
              false
            );
          }
        });
      }
    },
    /* a five-pointed star on its stand over the nose, broadside to the camera */
    star(K, q, F) {
      const at = stand(q, F * 0.86);
      if (!at) return void lost.push('star');
      const [x, y] = at;
      const c = Math.min(y + 0.62, 5.1),
        pts = Array.from({ length: 10 }, (_, i) => {
          const a = Math.PI / 2 + (i / 10) * TAU,
            r = i % 2 ? 0.19 : 0.48;
          return [x + r * Math.cos(a), c + r * Math.sin(a)];
        });
      K.ink(DARK, KIND.metal).cyl([x, y - 0.1, 0], [x, c, 0], 0.03, 0.03, 5, false);
      for (const s of [-1, 1])
        pts.forEach((p, i) => {
          const n = pts[(i + 1) % 10],
            m = [x, c, s * 0.13],
            a = [p[0], p[1], 0],
            b = [n[0], n[1], 0];
          K.ink(i % 2 ? GOLD : 0xf0c64a);
          if (s > 0) K.tri(m, a, b);
          else K.tri(m, b, a);
        });
    },
    /* an old camera on three legs, looking out at the land */
    camera(K, q, F) {
      const at = stand(q, F * 0.7, 0.5);
      if (!at) return void lost.push('camera');
      const [x, y] = at;
      K.ink(0x6b4a2c);
      for (const [dx, dz] of [
        [-0.28, 0.2],
        [0.28, 0.2],
        [0, 0.95],
      ])
        K.cyl([x, y + 0.62, 0.5], [x + dx, y - 0.05, dz], 0.025, 0.025, 4, false);
      K.ink(DARK).box(x, y + 0.78, 0.45, 0.42, 0.34, 0.22);
      K.ink(0x7a3322).box(x, y + 0.78, 0.62, 0.32, 0.26, 0.14);
      K.ink(0xb9bcc0, KIND.metal).cyl([x, y + 0.78, 0.68], [x, y + 0.78, 0.84], 0.1, 0.1, 10, true);
      K.ink(0x0e1012, KIND.dark).cyl([x, y + 0.78, 0.84], [x, y + 0.78, 0.85], 0.075, 0.075, 10, true);
      K.ink(GOLD).box(x - 0.12, y + 0.99, 0.45, 0.12, 0.08, 0.12);
    },
    /* a long three-cornered flag that streams back from its staff */
    pennant(K, q, F) {
      const foot = stand(q, F * 0.52);
      if (!foot) return void lost.push('pennant');
      const [x, y] = foot,
        // (under the wire)
        t = Math.min(y + 1, 5.5),
        n = 6,
        L = 1.5,
        at = i => {
          const u = i / n;
          return [x - L * u, t - 0.25, 0.1 * Math.sin(u * 7) * u, 0.25 * (1 - u)];
        };
      K.ink(0xb9bcc0, KIND.metal).cyl([x, y - 0.1, 0], [x, t + 0.05, 0], 0.028, 0.02, 5, true);
      K.ink(GOLD).box(x, t + 0.09, 0, 0.09, 0.09, 0.09);
      for (let i = 0; i < n; i++) {
        const [xa, ya, za, ha] = at(i),
          [xb, yb, zb, hb] = at(i + 1);
        for (const s of [-1, 1]) {
          K.ink(RED).quadO([xa, ya, za], [xb, yb, zb], [xb, yb + hb, zb], [xa, ya + ha, za], [0, 0, s]);
          K.ink(0xf4f0e4).quadO([xa, ya - ha, za], [xb, yb - hb, zb], [xb, yb, zb], [xa, ya, za], [0, 0, s]);
        }
      }
    },
    /* the staffs of the two flags at its front corners (their cloth: `cloth`) */
    flags(K, q, F) {
      for (const s of [-1, 1]) {
        const [a, b] = staff(F, s);
        K.ink(0xc9ced4, KIND.metal).cyl(a, b, 0.028, 0.02, 5, true);
        K.ink(GOLD).box(b[0], b[1], b[2], 0.08, 0.08, 0.08);
      }
    },
    garland: (K, q) => lights(K, q),
  };
  const staff = (F, s) => [
    [F - 0.25, 1.25, s * 1.3],
    [F + 0.45, 2.95, s * 1.5],
  ];
  /* coloured lamps on a sagging wire along both edges of a roof, whatever the roof is like */
  const BULBS = [0xff4a3a, 0xffd24a, 0x54e07a, 0x5aa8ff, 0xff8ad0];
  function lights(K, q) {
    const n = Math.max(4, Math.round((q.half * 2 - 1) / 0.95));
    for (const s of [-1, 1]) {
      let was = null;
      for (let i = 0; i <= n; i++) {
        const x = -q.half + 0.5 + (i / n) * (q.half * 2 - 1);
        let y = q.top - 0.3,
          z = null;
        for (; y > 1.6; y -= 0.2) {
          z = q.side(x, y, s);
          if (z !== null && s * z > 0.75) break;
        }
        if (!(y > 1.6)) {
          was = null;
          continue;
        }
        const p = [x, y - (i % 2 ? 0.13 : 0), z + s * 0.09];
        if (was && Math.abs(was[1] - p[1]) < 0.7) K.ink(DARK).cyl(was, p, 0.014, 0.014, 3, false);
        K.lampInk(BULBS[(i + (s > 0 ? 0 : 2)) % BULBS.length], LAMP.night, 1.5);
        K.box(p[0], p[1] - 0.09, p[2], 0.13, 0.17, 0.13);
        was = p;
      }
    }
  }

  /* ---------- what is written ---------- */
  let cv, g, tex, mat, scene;
  /* planes as one geometry: [{ a, b, c, d: corners as one looks at it, lower left, lower right, upper right, upper
     left; of: the area of the canvas }] */
  function planes(list) {
    const P = [],
      N = [],
      U = [],
      I = [];
    for (const { a, b, c, d, of } of list) {
      const [x, y, w, h] = AREA[of],
        i = P.length / 3,
        e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
        n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
        l = Math.hypot(...n) || 1,
        [u0, u1, v0, v1] = [x / W, (x + w) / W, 1 - (y + h) / H, 1 - y / H];
      for (const p of [a, b, c, d]) {
        P.push(...p);
        N.push(n[0] / l, n[1] / l, n[2] / l);
      }
      U.push(u0, v0, u1, v0, u1, v1, u0, v1);
      I.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
    const o = new THREE.BufferGeometry();
    o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    o.setIndex(I);
    return o;
  }
  /* a plane w × h flat on a side, about (x, y) */
  const flat = (x, y, w, h, z, s, of) => ({
    a: [x - (s * w) / 2, y - h / 2, z],
    b: [x + (s * w) / 2, y - h / 2, z],
    c: [x + (s * w) / 2, y + h / 2, z],
    d: [x - (s * w) / 2, y + h / 2, z],
    of,
  });
  /* a flag that streams back from its staff, seen from both sides */
  function cloth(F, s) {
    const [a, b] = staff(F, s),
      at = u => a.map((v, i) => v + (b[i] - v) * u),
      top = at(0.97),
      low = at(0.55),
      far = p => [p[0] - 1.05, p[1] - 0.12, p[2] + s * 0.12];
    return [
      { a: far(low), b: low, c: top, d: far(top), of: 'land' },
      { a: low, b: far(low), c: far(top), d: top, of: 'land' },
    ];
  }
  let said = '';
  /* the canvas painted anew, if what it says is another */
  function write(force) {
    const r = JOURNEY.route,
      C = WORLD.cities,
      from = r ? C[r.from].name : '',
      to = r ? C[r.to].name : '',
      iso = r ? (WORLD.countries[WORLD.countryAt(r, JOURNEY.st.km)] || {}).iso || '' : '',
      sig = [from, to, iso, nameOf(), flagOf()].join('|');
    if (sig === said && !force) return;
    said = sig;
    const text = (t, [x, y, w, h], px, col) => {
      g.font = `700 ${px}px "Bahnschrift", "DIN Alternate", "Segoe UI", system-ui, sans-serif`;
      const k = Math.min(1, (w - 50) / g.measureText(t).width);
      g.save();
      g.translate(x + w / 2, y + h / 2 + px * 0.04);
      g.scale(k, 1);
      g.fillStyle = col;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(t, 0, 0);
      g.restore();
    };
    const card = ([x, y, w, h], back, edge) => {
      g.fillStyle = back;
      g.fillRect(x, y, w, h);
      g.strokeStyle = edge;
      g.lineWidth = 8;
      g.strokeRect(x + 6, y + 6, w - 12, h - 12);
    };
    g.clearRect(0, 0, W, H);
    card(AREA.board, '#f4f1e6', '#1d3a6b');
    text((from === to ? from : `${from} – ${to}`).toUpperCase(), AREA.board, 62, '#1d3a6b');
    card(AREA.plate, '#7a1a18', '#e2b64a');
    text(nameOf().toUpperCase(), AREA.plate, 62, '#f0cf78');
    if (iso) FLAGS.paint(g, iso, ...AREA.land);
    if (flagOf()) FLAGS.paint(g, flagOf(), ...AREA.flag);
    tex.needsUpdate = true;
  }

  /* ---------- on the train ---------- */
  const TPL = new Map(), // the models made: the last few are kept
    KEEP = 12;
  let worn = []; // the meshes on the train now
  /* a model, or a mesh of planes, by what it is on and what of; an old one is let go, never one that is worn */
  function kept(key, make) {
    let t = TPL.get(key);
    if (t) return t;
    t = make();
    if (TPL.size >= KEEP)
      for (const [k, q] of TPL)
        if (!worn.some(m => m.userData.from === q)) {
          TPL.delete(k);
          if (q.geos) for (const o of q.geos.values()) o.dispose();
          else q.dispose();
          break;
        }
    TPL.set(key, t);
    return t;
  }
  function model(key, build) {
    const t = kept(key, () => {
      lost = [];
      build(KIT.open(11));
      return Object.assign(KIT.close(), { dim: true, lost: lost.join() });
    });
    if (!t.tris) return null;
    const m = SKY.moving(KIT.mesh(t, {}, 0.3));
    m.userData.kitA.z = 1;
    m.userData.from = t;
    return m;
  }
  function paper(key, list) {
    const o = kept(key, () => planes(list()));
    if (!o.index.count) return null;
    const m = new THREE.Mesh(o, mat);
    m.receiveShadow = true;
    m.userData.from = o;
    return m;
  }
  /* `ahead`: in the train's frame — a vehicle turned round is turned back */
  function hang(v, m, ahead) {
    if (!m) return;
    if (ahead && v.flip) m.rotation.y = Math.PI;
    v.mesh.add(m);
    worn.push(m);
  }
  const noseOf = q => Math.max(...[0.7, 1.1, 1.6].map(y => q.front(y) ?? -99), q.half - 1.5);
  function dress(train) {
    for (const m of worn) {
      m.removeFromParent();
      forget(m);
    }
    worn = [];
    if (!scene || !train) return;
    const v = train.vehicles[0],
      set = Object.keys(PIECES).filter(on),
      ink = ['plate', 'flag', 'flags'].filter(on);
    if (set.length || ink.length) {
      const q = shape(v),
        F = noseOf(q),
        id = `${v.name}|${v.cargo}|${v.flip}|`;
      if (set.length)
        hang(
          v,
          model(id + set.join(), K => set.forEach(k => PIECES[k](K, q, F))),
          true
        );
      const list = () => {
        const l = [];
        for (const s of [-1, 1]) {
          const put = (x, y, w, h, of) => {
            const z = wall(q, x, y, w, h, s);
            if (z !== null) l.push(flat(x, y, w, h, z + s * 0.03, s, of));
          };
          if (on('plate')) put(0, 2.02, 3.0, 0.39, 'plate');
          if (on('flag') && flagOf()) put(F * 0.42, 2.02, 1.35, 0.9, 'flag');
          if (on('flags')) l.push(...cloth(F, s));
        }
        return l;
      };
      if (ink.length) hang(v, paper(id + 'ink' + ink.join(), list), true);
    }
    for (const c of train.vehicles.slice(1)) {
      if (c.def.kind === 'freight') continue;
      const q = () => shape({ name: c.name, cargo: c.cargo, mesh: c.mesh, flip: false });
      if (on('garland'))
        hang(
          c,
          model(`${c.name}|${c.cargo}|lights`, K => lights(K, q()))
        );
      if (on('boards') && c.def.kind === 'pass') {
        const y = 1.62,
          list = () =>
            [-1, 1].flatMap(s => {
              const z = wall(q(), 0, y, 3.4, 0.32, s);
              return z === null ? [] : [flat(0, y, 3.4, 0.32, z + s * 0.03, s, 'board')];
            });
        hang(c, paper(c.name + '|board', list));
      }
    }
    write();
  }
  let at = -1;
  function update() {
    if (T - at < 1 && T >= at) return;
    at = T;
    if (worn.length) write();
  }
  function init(sc) {
    scene = sc;
    cv = Object.assign(document.createElement('canvas'), { width: W, height: H });
    g = cv.getContext('2d');
    tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    mat = new THREE.MeshStandardNodeMaterial({ map: tex, roughness: 0.75, metalness: 0 });
    write(true);
    // (for the warm-up: the material must have been seen)
    const m = new THREE.Mesh(planes([flat(0, 2, 1, 1, 0, 1, 'board')]), mat);
    m.receiveShadow = true;
    m.visible = false;
    scene.add(m);
    dress({ vehicles: TRAIN.vehicles() });
  }

  /* ---------- chosen by a click (js/depot.js) ---------- */
  function wear(k) {
    const l = Array.isArray(deco().on) ? deco().on : [];
    deco().on = l.includes(k) ? l.filter(q => q !== k) : [...l, k];
    // (what changes the colours needs the train made anew)
    if (k === 'gold' || k === 'stripe') TRAIN.set();
    else dress({ vehicles: TRAIN.vehicles() });
    TRAIN.keep();
  }
  function colour(k) {
    CFG.train.paint = AWARDS.PAINTS[k] ? k : '';
    TRAIN.set();
    TRAIN.keep();
  }
  const next = (l, x) => l[(l.indexOf(x) + 1) % l.length];
  function rename() {
    deco().name = next(NAMES, nameOf());
    write();
    TRAIN.keep();
  }
  function reflag() {
    if (!AWARDS.whole().length) return;
    deco().flag = next(AWARDS.whole(), flagOf());
    write();
    TRAIN.keep();
  }

  return {
    init,
    update,
    painted,
    livery,
    dress,
    wear,
    colour,
    rename,
    reflag,
    on,
    paint,
    name: nameOf,
    flag: flagOf,
    shape,
    TPL,
    worn: () => worn,
    said: () => said,
  };
})();
