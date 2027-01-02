'use strict';
/* The light of lamps (the user, 2026-12-22: "lamps that light nothing leave the night unreadable"). Nothing here is a
   light of three's: a light that comes or goes would recompile every lit material, and a town has hundreds.
   - **What gives light is read off the models**: every lens written with `K.lampInk` (js/kit.js) and every pane of a
     saloon or a room is found in a template once (`of`): its place, the way it looks, its colour, the channel it burns
     on. What sort of lamp it is follows from that (`sort`): a street lamp, a floodlight on a mast, a headlight, a
     signal, a window. A new model's lamps shine without a word more.
   - **The field**: the lamps near the camera (255 at the most) lie in a small texture, and a grid of CELL m squares
     over the ground says which of them reach where (8 a square, the strongest there). A lit material adds
     `LAMPS.shine(P, N, V, wet)`: a pixel looks its square up and adds only those. By day a uniform's branch skips it.
   - **Halos**: a soft disc round every lamp that is seen, larger in fog and rain; signals have theirs by day too
     (they look at the train, not at the camera). One draw call.
   `update(camera)` is called before each frame: lamps move with what carries them; where those are that stand is kept
   (`placed`). */
const LAMPS = (() => {
  const MAX = 255, // lamps in the field (0 in the grid: none)
    CELL = 7, // m
    NX = 96,
    NZ = 50,
    Z0 = -200, // the grid's far edge
    HALOS = 1024,
    EVERY = 0.4, // s between looks at what there is in the scene
    AHEAD = 60, // m beyond the frame's edges
    CUT = 0.01; // a square leaves out what is weaker there than this
  /* sorts of lamps: E: the light on what lies under it (of the sun's scale), reach: m or × its height; halo: its
     radius (m) and strength */
  const SORT = {
    street: { E: 0.85, reach: 3.4, halo: [1.5, 0.55] },
    mast: { E: 0.7, reach: 3, halo: [5, 0.9] },
    head: { E: 26, reach: 150, halo: [3.2, 1.5] },
    car: { E: 5, reach: 30, halo: [1.1, 0.7] },
    signal: { E: 0.06, reach: 4, halo: [1.15, 1.1] },
    low: { E: 0.2, reach: 6, halo: [0.7, 0.4] },
    sign: { E: 0.12, reach: 6, halo: [1.2, 0.15] },
    beacon: { E: 0, reach: 0, halo: [2.4, 0.9] },
    search: { E: 220, reach: 95, halo: [3.6, 1.5] },
    window: { E: 0.3, reach: 9, halo: null },
    room: { E: 0.22, reach: 9, halo: null },
  };
  const U = {};
  let scene = null,
    halos = null,
    field = null, // lamps: 3 rows — place and reach; colour and wrap; the way it looks and its cone
    grid = null, // a square's lamps: two texels of four numbers
    spots = null, // halos: 2 rows — place and size; colour
    list = [], // what carries lamps: { mesh, i (an instance), lamps }
    seen = -Infinity;
  const stats = { lamps: 0, halos: 0, carriers: 0 };

  /* ---------- a template's lamps ---------- */
  const lin = b => {
    const x = b / 255;
    return x < 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  };
  const FRONT = 2.6; // m: the white lamps of a front are one light
  /* … but they shine from where they are (the user, 2026-12-23: the glow hung a metre under the headlight, between it
     and the marker lamps): the beam comes from the strongest of them — a pair at one height: from its middle —, and
     each has a halo of its own, the lesser ones a lesser one. → { p, eyes: [{ p, k }] } */
  function lenses(g) {
    const l = g.sub.map(s => ({ p: new THREE.Vector3(...s.p.map(v => v / s.w)), w: s.w })).sort((a, b) => b.w - a.w),
      top = l.filter(s => s.w > 0.6 * l[0].w && Math.abs(s.p.y - l[0].p.y) < 0.4),
      p = new THREE.Vector3();
    for (const s of top) p.addScaledVector(s.p, 1 / top.length);
    return {
      p,
      eyes: l.map(s => ({
        p: s.p,
        k: Math.sqrt(s.w / l[0].w) / Math.sqrt(l.filter(q => Math.abs(q.p.y - s.p.y) < 0.4).length),
      })),
    };
  }
  const CACHE = new WeakMap(),
    PANES = 60, // of a template at the most
    NONE = [];
  function of(t) {
    let r = CACHE.get(t);
    if (!r) CACHE.set(t, (r = read(t)));
    // (a string of small bulbs — js/flair.js —: they glow, but light nothing; there may be hundreds)
    if (t.dim && r.length && r[0].I) for (const l of r) Object.assign(l, { I: 0, halo: t.dim });
    return r;
  }
  function read(t) {
    const kit = t.attr.kit.array,
      pos = t.attr.position.array,
      nor = t.attr.normal.array,
      ix = t.index.array,
      B = 16,
      all = [],
      at = new Map();
    for (let i = 0; i < ix.length; i += 3) {
      const a = ix[i],
        bone = Math.floor(kit[a * 4] / B),
        kind = Math.round(kit[a * 4] - bone * B);
      if (kind !== KIND.lamp && kind !== KIND.glass) continue;
      const b = ix[i + 1],
        c = ix[i + 2],
        p = k => (pos[a * 3 + k] + pos[b * 3 + k] + pos[c * 3 + k]) / 3,
        q = [p(0), p(1), p(2)],
        e = k => pos[b * 3 + k] - pos[a * 3 + k],
        f = k => pos[c * 3 + k] - pos[a * 3 + k],
        A = 0.5 * Math.hypot(e(1) * f(2) - e(2) * f(1), e(2) * f(0) - e(0) * f(2), e(0) * f(1) - e(1) * f(0)),
        n = [nor[a * 3], nor[a * 3 + 1], nor[a * 3 + 2]];
      let key, col, ch, r, win;
      if (kind === KIND.glass) {
        const m = Math.round(kit[a * 4 + 2]),
          saloon = m === GLASS.saloon || m === GLASS.bright;
        // (a pane that looks up or down lights nothing one sees; a room's: the ground floor's)
        if ((!saloon && m !== GLASS.room) || Math.abs(n[1]) > 0.5 || (!saloon && q[1] > 4.4)) continue;
        win = saloon ? 'window' : 'room';
        const step = saloon ? 6 : 9,
          along = Math.abs(n[2]) > 0.6 ? 0 : 2;
        key = [win, bone, Math.sign(Math.round(n[2 - along])), along, Math.floor(q[along] / step)].join();
        ((col = [1, 0.74, 0.46]), (ch = 0), (r = 1e3));
      } else {
        const L = t.slot[a] ? [255, 240, 200] : [t.lit[a * 3], t.lit[a * 3 + 1], t.lit[a * 3 + 2]],
          c3 = L.map(lin),
          top = Math.max(...c3, 1e-4);
        // (a white lamp's light a little paler than its lens: pure yellow made the grass glow)
        col = c3.map(v => v / top);
        if (Math.min(...col) > 0.18) col = col.map(v => Math.pow(v, 0.6));
        ch = Math.round(kit[a * 4 + 1]);
        if (kit[a * 4 + 3] * top < 0.12) continue;
        key = [bone, ch, L.join('.')].join();
        // (what burns close together is one light: a headlight's lamps, a mast's frame)
        r = ch ? 0.4 : q[1] < 1.6 ? 1.2 : 0.7 + 0.07 * Math.min(q[1], 60);
        if (ch && col[2] > 0.4) r = FRONT;
      }
      const near = at.get(key) || (at.set(key, []), at.get(key));
      let g = near.find(g => Math.hypot(g.p[0] / g.A - q[0], g.p[1] / g.A - q[1], g.p[2] / g.A - q[2]) < 2 * r);
      if (!g) {
        g = { p: [0, 0, 0], n: [0, 0, 0], A: 0, bone, ch, col, win };
        near.push(g);
        all.push(g);
      }
      const w = Math.max(A, 1e-6);
      for (let k = 0; k < 3; k++) ((g.p[k] += q[k] * w), (g.n[k] += n[k] * w));
      g.A += w;
      if (r === FRONT) {
        // (a front's lenses, each where it is: `lenses`)
        const s = w * kit[a * 4 + 3];
        g.sub ??= [];
        let l = g.sub.find(l => Math.hypot(l.p[0] / l.w - q[0], l.p[1] / l.w - q[1], l.p[2] / l.w - q[2]) < 0.45);
        if (!l) g.sub.push((l = { p: [0, 0, 0], w: 0 }));
        for (let k = 0; k < 3; k++) l.p[k] += q[k] * s;
        l.w += s;
      }
    }
    if (!all.length) return NONE;
    let panes = 0;
    return (
      all
        .map(g => ({
          p: new THREE.Vector3(...g.p.map(v => v / g.A)),
          n: new THREE.Vector3(...g.n.map(v => v / g.A)),
          A: g.A,
          bone: g.bone,
          ch: g.ch,
          col: g.col,
          win: g.win,
          // (a bone named so carries a searchlight: js/place-border.js)
          search: /^search/.test(t.bones[g.bone] ? t.bones[g.bone].name : ''),
          ...(g.sub ? lenses(g) : null),
        }))
        .sort((a, b) => b.A - a.A)
        // (of its panes the largest; every lamp: a great station's panes are larger than the lanterns on its platforms, and
        // those were left out)
        .filter(g => !g.win || ++panes <= PANES)
        .map(sort)
        .filter(Boolean)
    );
  }
  /* what a lamp is, by where it is and how it looks: → its light: I, R (m), the cone (the cosine of its edge; −2: all
     round), `wrap` (how much of it falls on what is turned away) */
  function sort(g) {
    const y = g.p.y,
      side = Math.hypot(g.n.x, g.n.z),
      white = Math.min(...g.col) > 0.18,
      cool = g.col[2] >= 0.9 && g.col[0] < 0.4,
      red = !white || cool;
    let k;
    if (g.win) k = g.win;
    else if (g.search) k = 'search';
    // (a vehicle's white lamps look out of its own end; a signal looks toward −X whatever it shows)
    else if (g.ch) {
      // (a raked nose looks up more than ahead: by which way along the line it looks)
      const ahead = (g.n.x * (g.ch === LAMP.rw ? -1 : 1)) / Math.max(side, 0.05);
      k = white && !cool && ahead > 0.5 ? 'head' : 'signal';
    } else if (y > 45) k = 'beacon';
    else if (red) k = y > 9 ? 'beacon' : y < 1.6 && side > 0.5 ? 'low' : 'signal';
    else if (y < 1.6 && Math.abs(g.n.x) > 0.55) k = 'car';
    else if (side > 0.8 && y < 14) k = 'sign';
    else if (y > 13) k = 'mast';
    else k = y > 1.9 ? 'street' : 'low';
    const S = SORT[k],
      h = Math.max(1, y),
      down = k === 'street' || k === 'mast',
      R = down ? Math.min(100, Math.max(6, S.reach * h)) : S.reach,
      d = g.n.clone();
    // (a lantern that burns to all sides: a train's tail lamp)
    if (k === 'signal' && g.ch && side < 0.5) g.halo = [1.7, 1.7];
    if (k === 'low' && red) ((g.weak = true), (g.halo = [0.6, 0.3]));
    let cone = -2,
      wrap = 0.2,
      I = S.E * (g.weak ? 1.2 : 6);
    if (down) {
      // (as much light on the ground whatever its height; it looks down, a mast's the way its frame does)
      I = S.E * h * h;
      d.set(d.x * 0.5, -1, d.z * 0.5).normalize();
      cone = k === 'mast' ? 0.12 : -0.25;
    } else if (k === 'head' || k === 'car') {
      // (dipped a little; what lies flat before it is lit more than it would be: one has to see the track)
      I = S.E * 9;
      d.y = -0.05;
      d.normalize();
      cone = k === 'head' ? 0.94 : 0.86;
      wrap = 0.55;
    } else if (k === 'search') {
      // (a narrow beam the way it looks: the pool of its light wanders over the ground)
      I = S.E * 9;
      d.normalize();
      cone = 0.955;
      wrap = 0.35;
    } else if (g.win) {
      I = S.E * 5 * Math.min(1.4, 0.3 + g.A / 5);
      d.y -= 0.35;
      d.normalize();
      cone = -0.1;
    } else if (d.lengthSq() > 0.09) d.normalize();
    else d.set(0, -1, 0);
    return { ...g, k, d, I, R, cone, wrap, halo: g.halo || S.halo, lens: side > 0.5 ? g.n.clone().normalize() : null };
  }

  /* ---------- what there is ---------- */
  const _m = new THREE.Matrix4(),
    _w = new THREE.Matrix4(),
    _b = new THREE.Matrix4(),
    _p = new THREE.Vector3(),
    _d = new THREE.Vector3(),
    _c = new THREE.Vector3(),
    _r = new THREE.Vector3(),
    _u = new THREE.Vector3(),
    _f = new THREE.Vector3(),
    _e = new THREE.Vector3(),
    ONE = [{ p: null, k: 1 }], // (a lamp that is one lens)
    four = (A, o, a, b, c, d) => {
      A[o] = a;
      A[o + 1] = b;
      A[o + 2] = c;
      A[o + 3] = d;
    };
  function look() {
    list.length = 0;
    scene.traverseVisible(o => {
      const t = o.isMesh && o.userData.tpl;
      if (!t) return;
      const lamps = of(t);
      if (lamps.length) list.push({ mesh: o, lamps, own: lamps.some(l => l.ch) });
    });
    stats.carriers = list.length;
  }
  /* The lamps of a thing where they are in the world, STRIDE numbers each: the place, the way it looks, its lens' own
     way. Kept while the thing stands as it stood — a town has thousands of them, and all but the train's and the cars'
     never move */
  const STRIDE = 9,
    KEPT = new WeakMap();
  /* the matrix of the i-th of them, and of a bone of it */
  function matrix(m, i, bone) {
    const u = m.userData;
    let M = m.matrixWorld;
    if (m.isInstancedMesh) {
      m.getMatrixAt(i, _m);
      M = _m.premultiply(m.matrixWorld);
    }
    return u.tpl.bones.length && bone ? _w.multiplyMatrices(M, _b.fromArray(u.kitB, bone * 16)) : M;
  }
  function placed(m, lamps, count) {
    const W = m.matrixWorld.elements,
      iv = m.isInstancedMesh ? m.instanceMatrix.version : 0,
      bv = m.userData.kitB.v,
      n = count * lamps.length * STRIDE;
    let k = KEPT.get(m);
    if (k && k.n === n && k.iv === iv && k.bv === bv && k.lamps === lamps && k.W.every((x, i) => x === W[i]))
      return k.P;
    if (!k) KEPT.set(m, (k = { W: new Float64Array(16), P: null }));
    if (!k.P || k.P.length < n) k.P = new Float64Array(n);
    k.W.set(W);
    Object.assign(k, { n, iv, bv, lamps });
    const P = k.P;
    let at = 0;
    for (let i = 0; i < count; i++) {
      let bone = -1,
        M = null;
      for (const l of lamps) {
        if (l.bone !== bone) M = matrix(m, i, (bone = l.bone));
        _p.copy(l.p).applyMatrix4(M).toArray(P, at);
        _d.copy(l.d)
          .transformDirection(M)
          .toArray(P, at + 3);
        if (l.lens)
          _d.copy(l.lens)
            .transformDirection(M)
            .toArray(P, at + 6);
        at += STRIDE;
      }
    }
    return P;
  }
  const pool = Array.from({ length: 2048 }, () => ({
      p: new THREE.Vector3(),
      d: new THREE.Vector3(),
      L: null,
      on: 0,
      w: 0,
    })),
    picked = [],
    FLASH = new Float64Array(STRIDE);
  let ids, near;

  function update(cam, night = KIT.U.night.value) {
    if (!scene) return;
    if (Math.abs(T - seen) >= EVERY || seen === -Infinity) {
      seen = T;
      look();
    }
    cam.updateMatrixWorld();
    _c.setFromMatrixPosition(cam.matrixWorld);
    cam.matrixWorld.extractBasis(_r, _u, _f);
    U.right.value.copy(_r);
    U.up.value.copy(_u);
    const tan = Math.tan((cam.fov * Math.PI) / 360),
      wide = tan * cam.aspect,
      thick = WEATHER.cur ? clamp((WEATHER.cur.fog || 0) + 0.5 * (WEATHER.cur.rain || 0), 0, 1) : 0,
      x0 = Math.round((_c.x - (NX * CELL) / 2) / CELL) * CELL;
    let n = 0,
      h = 0;
    const H = spots.image.data,
      F = field.image.data;
    const V = cam.matrixWorldInverse.elements;
    picked.length = 0;
    /* (its places from `at` on in A; m, i: whose it is) */
    const put = (L, on, A, at, m, i) => {
      const x = A[at],
        y = A[at + 1],
        z = A[at + 2],
        depth = -(V[2] * x + V[6] * y + V[10] * z + V[14]),
        aside = Math.abs(V[0] * x + V[4] * y + V[8] * z + V[12]),
        half = Math.max(0, depth) * wide;
      if (aside > half + AHEAD + L.R || depth < -L.R) return;
      const q = pool[n];
      q.p.set(x, y, z);
      if (L.halo && depth > 1 && aside < half + 8)
        for (const e of L.k === 'head' && L.eyes ? L.eyes : ONE) {
          if (h >= HALOS) break;
          const P = e.p ? _e.copy(e.p).applyMatrix4(matrix(m, i, L.bone)) : q.p;
          // (a lens is seen from before it; a signal's glow from its side too)
          let f = 1;
          if (L.lens) {
            _d.fromArray(A, at + 6);
            const c = (_d.x * (_c.x - P.x) + _d.y * (_c.y - P.y) + _d.z * (_c.z - P.z)) / _c.distanceTo(P);
            f = L.k === 'signal' ? 0.65 + 0.35 * Math.max(0, c) : smoothstep(-0.12, 0.7, c);
            if (L.k === 'head' || L.k === 'car') f = 0.25 * smoothstep(-0.15, 0.05, c) + 0.75 * f * f;
          }
          const dark = L.ch ? 0.3 + 0.7 * night : night,
            air = SKY.air(depth),
            s = f * on * dark * air * L.halo[1] * (1 + 0.6 * thick) * e.k;
          if (s < 0.01) continue;
          four(H, h * 4, P.x, P.y, P.z, L.halo[0] * (0.6 + 0.4 * f) * (1 + 1.6 * thick) * (0.35 + 0.65 * e.k));
          four(H, (HALOS + h) * 4, L.col[0] * s, L.col[1] * s, L.col[2] * s, 0);
          h++;
        }
      // (the field: by night, what reaches the grid)
      if (night < 0.02 || !(L.I > 0) || n >= pool.length - 1) return;
      const g = L.R + 4;
      if (q.p.x < x0 - g || q.p.x > x0 + NX * CELL + g || q.p.z < Z0 - g || q.p.z > Z0 + NZ * CELL + g) return;
      q.d.fromArray(A, at + 3);
      q.L = L;
      q.on = on * (L.ch ? 1 : night) * night;
      q.w = (q.on * L.I) / (60 + Math.max(0, aside - half) * 4 + depth) / (L.win ? 3 : 1);
      n++;
      picked.push(q);
    };
    for (const o of list) {
      const m = o.mesh,
        u = m.userData;
      // (by day only what burns by day: signals, headlights)
      // (nor what was let go since the last look: a stretch of a town taken off it has lost the town's own place, and
      // its street lamps shone for a moment in the fields beside the train — the user, 2026-12-23)
      if (!m.visible || (night < 0.01 && !o.own) || !inScene(m)) continue;
      m.updateWorldMatrix(true, false);
      const L = u.kitL,
        count = m.isInstancedMesh ? m.count : 1,
        A = placed(m, o.lamps, count),
        out = u.kitA.y < -0.5; // (a car that stands: out)
      for (let i = 0, at = 0; i < count; i++)
        for (const l of o.lamps) {
          const on = l.ch ? L.getComponent(l.ch - 1) : out ? 0 : 1;
          // (far along the line: none of it is looked at)
          if (on >= 0.02 && Math.abs(A[at] - _c.x) < 1200) put(l, on, A, at, m, i);
          at += STRIDE;
        }
    }
    // (the arc of a pantograph: js/spark.js)
    if (typeof SPARKS !== 'undefined' && SPARKS.flash.on > 0.02) {
      const { L, M, on } = SPARKS.flash;
      _p.copy(L.p).applyMatrix4(M).toArray(FLASH, 0);
      _d.copy(L.d).transformDirection(M).toArray(FLASH, 3);
      if (L.lens) _d.copy(L.lens).transformDirection(M).toArray(FLASH, 6);
      put(L, on, FLASH, 0);
    }
    if (picked.length > MAX) {
      picked.sort((a, b) => b.w - a.w);
      picked.length = MAX;
    }
    // the squares
    ids.fill(0);
    near.fill(0);
    const G = grid.image.data;
    picked.forEach((q, i) => {
      const L = q.L,
        k = q.on * L.I;
      four(F, i * 4, q.p.x, q.p.y, q.p.z, L.R);
      four(F, (MAX + i) * 4, L.col[0] * k, L.col[1] * k, L.col[2] * k, L.wrap);
      four(F, (2 * MAX + i) * 4, q.d.x, q.d.y, q.d.z, L.cone);
      const beam = L.cone > 0.5,
        a = beam ? q.p.x + q.d.x * L.R : q.p.x,
        b = beam ? q.p.z + q.d.z * L.R : q.p.z,
        g = beam ? L.R * 0.28 : L.R,
        i0 = Math.max(0, Math.floor((Math.min(q.p.x, a) - g - x0) / CELL)),
        i1 = Math.min(NX - 1, Math.floor((Math.max(q.p.x, a) + g - x0) / CELL)),
        j0 = Math.max(0, Math.floor((Math.min(q.p.z, b) - g - Z0) / CELL)),
        j1 = Math.min(NZ - 1, Math.floor((Math.max(q.p.z, b) + g - Z0) / CELL));
      for (let j = j0; j <= j1; j++)
        for (let c = i0; c <= i1; c++) {
          const dx = x0 + (c + 0.5) * CELL - q.p.x,
            dz = Z0 + (j + 0.5) * CELL - q.p.z;
          let d2 = dx * dx + dz * dz;
          if (beam) {
            // (how far the square lies off the beam's middle)
            const s = clamp(dx * q.d.x + dz * q.d.z, 0, L.R),
              ox = dx - q.d.x * s,
              oz = dz - q.d.z * s,
              w = 0.3 * s + CELL;
            if (ox * ox + oz * oz > w * w) continue;
          } else {
            const e = Math.max(0, Math.sqrt(d2) - CELL * 0.71);
            if (e > L.R) continue;
            d2 = e * e;
          }
          const f = Math.max(0.02, 1 - d2 / (L.R * L.R)),
            v = (k * f * f) / (d2 + 12),
            o = (j * NX + c) * 8;
          // (kept with the strongest first)
          let s = 7;
          if (v <= near[o + 7] || v < CUT) continue;
          while (s > 0 && near[o + s - 1] < v) {
            near[o + s] = near[o + s - 1];
            ids[o + s] = ids[o + s - 1];
            s--;
          }
          near[o + s] = v;
          ids[o + s] = i + 1;
        }
    });
    if (picked.length || U.on.value) {
      G.set(ids);
      grid.needsUpdate = field.needsUpdate = true;
    }
    U.on.value = picked.length ? 1 : 0;
    U.org.value.set(x0, Z0);
    halos.count = h;
    halos.visible = h > 0;
    if (h) spots.needsUpdate = true;
    stats.lamps = picked.length;
    stats.halos = h;
  }

  /* ---------- the shader's part ---------- */
  /* inside a `Fn`: the lamps' light at P (the scene's metres) on a face looking along N → { d: on a dull face (× its
     colour), s: what a wet face sends back toward V (× how wet; `gloss`: how sharp) } */
  function shine(P, N, V, gloss = 90) {
    const {
        vec3,
        ivec2,
        int,
        float,
        floor,
        If,
        Loop,
        Break,
        textureLoad,
        dot,
        max,
        min,
        smoothstep,
        mix,
        normalize,
        inverseSqrt,
      } = THREE.TSL,
      d = vec3(0).toVar(),
      s = vec3(0).toVar();
    ready();
    const q = P.xz.sub(U.org).div(CELL).toVar();
    If(
      U.on
        .greaterThan(0.5)
        .and(q.x.greaterThanEqual(0))
        .and(q.y.greaterThanEqual(0))
        .and(q.x.lessThan(NX))
        .and(q.y.lessThan(NZ)),
      () => {
        const c = ivec2(floor(q)).toVar();
        Loop({ start: int(0), end: int(QUALITY.p.lamps), type: 'int', condition: '<' }, ({ i }) => {
          const t = textureLoad(grid, ivec2(c.x.mul(2).add(i.div(4)), c.y)).toVar(),
            id = int(floor(t.element(i.mod(4)).mul(255).add(0.5))).toVar();
          If(id.equal(0), () => {
            Break();
          });
          // (what each lamp costs is what is read for it: the next row only where the last did not rule it out)
          const a = textureLoad(field, ivec2(id.sub(1), 0)).toVar(),
            L = a.xyz.sub(P).toVar(),
            d2 = max(dot(L, L), 0.01).toVar(),
            r = d2.div(a.w.mul(a.w)).toVar();
          If(r.lessThan(1), () => {
            const e = textureLoad(field, ivec2(id.sub(1), 2)).toVar(),
              l = L.mul(inverseSqrt(d2)).toVar(),
              win = float(1).sub(r.mul(r)),
              cone = smoothstep(e.w, mix(e.w, float(1), 0.5), dot(l.negate(), e.xyz)),
              // (a strong lamp does not burn what is right beside it)
              f = win
                .mul(win)
                .mul(cone)
                .div(d2.add(a.w.mul(a.w).mul(0.004)).add(2))
                .toVar();
            If(f.greaterThan(1e-5), () => {
              const b = textureLoad(field, ivec2(id.sub(1), 1)).toVar();
              d.addAssign(b.xyz.mul(f).mul(max(dot(N, l).mul(float(1).sub(b.w)).add(b.w), 0)));
              const mirror = () => {
                const hv = max(dot(N, normalize(l.add(V))), 0);
                s.addAssign(b.xyz.mul(min(f.mul(3), 1.5)).mul(hv.pow(gloss)));
              };
              // (on low only wet ground shows them again)
              if (V && QUALITY.p.gloss) mirror();
              else if (V) If(KIT.U.wet.greaterThan(0.01), mirror);
            });
          });
        });
      }
    );
    return { d, s };
  }

  function ready() {
    if (field) return;
    const tex = (data, w, h, type) => {
      const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, type);
      t.minFilter = t.magFilter = THREE.NearestFilter;
      t.generateMipmaps = false;
      t.needsUpdate = true;
      return t;
    };
    field = tex(new Float32Array(MAX * 3 * 4), MAX, 3, THREE.FloatType);
    spots = tex(new Float32Array(HALOS * 2 * 4), HALOS, 2, THREE.FloatType);
    grid = tex(new Uint8Array(NX * 2 * NZ * 4), NX * 2, NZ, THREE.UnsignedByteType);
    ids = new Uint8Array(NX * NZ * 8);
    near = new Float32Array(NX * NZ * 8);
    const { uniform } = THREE.TSL;
    U.on = uniform(0);
    U.org = uniform(new THREE.Vector2());
    U.right = uniform(new THREE.Vector3(1, 0, 0));
    U.up = uniform(new THREE.Vector3(0, 1, 0));
    // (one copy for all: js/kit.js)
    for (const q in U) U[q].setGroup(THREE.TSL.renderGroup);
  }
  function init(sc) {
    scene = sc;
    ready();
    const {
        vec3,
        float,
        int,
        ivec2,
        instanceIndex,
        textureLoad,
        positionGeometry,
        varying,
        length,
        max,
        normalize,
        cameraPosition,
        distance,
      } = THREE.TSL,
      mat = new THREE.MeshBasicNodeMaterial({
        transparent: true,
        depthWrite: false,
        fog: false,
        blending: THREE.AdditiveBlending,
      }),
      id = int(instanceIndex),
      a = textureLoad(spots, ivec2(id, 0)),
      b = varying(textureLoad(spots, ivec2(id, 1)).xyz, 'vHaloC'),
      q = varying(positionGeometry.xy, 'vHaloQ'),
      // (never under a couple of pixels; a little before the lamp, out of its own housing)
      size = max(a.w, distance(cameraPosition, a.xyz).mul(0.0035)),
      out = normalize(cameraPosition.sub(a.xyz)).mul(0.5);
    mat.positionNode = a.xyz
      .add(out)
      .add(U.right.mul(positionGeometry.x.mul(size)))
      .add(U.up.mul(positionGeometry.y.mul(size)));
    const r = length(q),
      soft = max(float(1).sub(r), 0),
      core = max(float(1).sub(r.mul(4.5)), 0);
    mat.colorNode = vec3(b).mul(soft.mul(soft).mul(soft).mul(0.55).add(core.mul(core).mul(1.6)));
    const g = new THREE.PlaneGeometry(2, 2);
    halos = new THREE.InstancedMesh(g, mat, HALOS);
    for (let i = 0; i < HALOS; i++) halos.setMatrixAt(i, _m.identity());
    halos.frustumCulled = false;
    halos.renderOrder = 15;
    halos.count = 0;
    halos.visible = false;
    scene.add(halos);
  }
  return { init, update, shine, of, stats, U, SORT, picked, again: () => (seen = -Infinity) };
})();
