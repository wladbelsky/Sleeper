'use strict';
/* Railway infrastructure: the register of what stands on and beside the line (`INFRA.def`) and what its builders
   share. Models are written through the kit like the rolling stock: one template a (name, variant), one mesh, one
   draw call, the one material.

   Frame of a model: metres, +X along the line the way our train runs, +Y up, **y = 0 the ground of the formation**
   (the rail top is at `INFRA.RT`, the ballast's top at `INFRA.BT`), +Z the camera's side. What `place` says z = 0 is:
     'line'    the middle of the double track (the tracks at ±`INFRA.TZ`): catenary, a crossover;
     'track'   the centre of one track: a track panel, a turnout's own track, a buffer stop;
     'side'    the thing's own foot, the line toward +Z (it stands on the far side, its face to the camera).
   A signal looks toward −X (at the train that comes to it).

   A definition: { group, title, place, variants?: [keys], liveries?, budget, len (m along the line), build(K, o) →
   meta }; meta: { len?, pose?(bones, st), lamps?(st) → [a, b, c, d] }. A thing made: { mesh, set(st), tick(dt, st) };
   `st`: { aspect: 'clear' | 'caution' | 'stop' | 'double' | 'off' (signals), open: 0–1 (points thrown; a level
   crossing open to the road; a border's barrier lifted), t (s, for what flashes), depth, pier, seat (bridges:
   js/infra-bridge.js), crowd, canopy, end (stations), work, lift, turn (railway places: js/place.js) }.
   `join`: units with the same key stand end to end; `ends`: a unit is told where its row ends (`st.end`).
   `over`: how far a thing may reach beyond its length (a pier under a span's end), `under`: how far below the ground
   (a bridge), `depth` and `seat`: see the bridges; `clean` 0–1: how little of the line's dust lies on it low down
   (the kit dusts what is near the rails: right for a sleeper, wrong for a pier or a road).
   A signal's four lamp channels (the kit's `LAMP.fw, fr, rw, rr`) are green, yellow, red and one more. */
const INFRA = (() => {
  const DEFS = {},
    TPL = new Map(),
    RT = LAND.RAIL_Y,
    BT = 0.55,
    TZ = LAND.TRACKS.ours,
    G = LAND.GAUGE;
  /* lamp channels and colours of a signal */
  const CH = { green: LAMP.fw, yellow: LAMP.fr, red: LAMP.rw, extra: LAMP.rr },
    COL = { green: 0x35e07a, yellow: 0xffc21a, red: 0xff2a1a, white: 0xeef2ff, blue: 0x3a7aff };
  /* a lens that is not lit is dark: its colour is kept low and its gain high */
  const DIM = 0.28;
  const ASPECT = {
    off: [0, 0, 0, 0],
    clear: [1, 0, 0, 0],
    caution: [0, 1, 0, 0],
    stop: [0, 0, 1, 0],
    double: [0, 1, 0, 1],
  };

  function def(name, d) {
    DEFS[name] = { name, place: 'side', budget: 3000, len: 4, ...d };
  }
  function seedOf(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  /* what needs many templates that may not be there yet, a template a step: `staged(fn)` runs fn and gives back what
     it does — or null, when it asked for a second one that has to be made: then it is to be run again the next step
     (fn: changes nothing until it is done). A template takes 5 – 40 ms: a town's station all at once is a hitch */
  const LATER = {};
  let left = Infinity;
  function staged(fn) {
    left = 1;
    try {
      return fn();
    } catch (e) {
      if (e !== LATER) throw e;
      return null;
    } finally {
      left = Infinity;
    }
  }
  function template(name, variant = '', fresh = false) {
    const key = name + '|' + variant;
    let t = TPL.get(key);
    if (t && !fresh) return t;
    if (left <= 0) throw LATER;
    // (what a builder itself asks for is part of it)
    const was = left;
    left = Infinity;
    const d = DEFS[name];
    if (!d) throw new Error('no such thing: ' + name);
    const K = KIT.open(seedOf(key)),
      meta = d.build(K, { variant }) || {};
    t = KIT.close();
    left = was - 1;
    t.meta = meta;
    if (!fresh) TPL.set(key, t);
    return t;
  }
  /* a template that will not be asked for soon (a landmark whose city is behind): built anew if it is */
  const release = (name, variant = '') => TPL.delete(name + '|' + variant);
  /* o = { variant, livery, seed } */
  /* where tracks end in a row of things laid along the line: row = [{ def, variant, x0, x1, joinPrev, joinNext }]
     (join…: it stands end to end with its neighbour). A def with `tracks(variant)` → { w, e } says which tracks
     (their z) reach its west and its east edge; a track that meets none at the same z over the joint ends there →
     [{ x, z, d, def }], d = 1: the track comes from −x, def: whose track it is. Whoever lays the row sets a
     `track-buffer` at each: `stopKind(end)` says which — a bank of earth with buffers where wagons roll free or
     stand in long rows (a yard's own tracks), a frame where an engine creeps up to the end (a depot, a fuelling
     point, a terminal's siding); `stopAt(end, kind)` where its origin goes */
  const stopKind = e => (e.def.group === 'yard' ? 'mound' : 'frame'),
    stopAt = (e, kind) => e.x - e.d * (kind === 'mound' || kind === 'striped' ? 3.5 : 2);
  function deadEnds(row) {
    const out = [],
      tr = t => (t && t.def.tracks ? t.def.tracks(t.variant) : null),
      has = (l, z) => !!l && l.some(v => Math.abs(v - z) < 0.05);
    row.forEach((t, i) => {
      const a = tr(t);
      if (!a) return;
      const p = t.joinPrev ? tr(row[i - 1]) : null,
        n = t.joinNext ? tr(row[i + 1]) : null;
      for (const z of a.w) if (!has(p && p.e, z)) out.push({ x: t.x0, z, d: -1, def: t.def });
      for (const z of a.e) if (!has(n && n.w, z)) out.push({ x: t.x1, z, d: 1, def: t.def });
    });
    return out;
  }
  function make(name, o = {}) {
    const d = DEFS[name],
      variant = d.variants ? (d.variants.includes(o.variant) ? o.variant : d.variants[0]) : '',
      t = template(name, variant),
      keys = d.liveries ? Object.keys(d.liveries) : [],
      lk = keys.includes(o.livery) ? o.livery : keys[0] || '',
      mesh = KIT.mesh(t, d.liveries ? d.liveries[lk] : {}, o.seed ?? 0),
      meta = t.meta;
    mesh.userData.kitA.z = d.clean ?? 0;
    const v = {
      name,
      def: d,
      mesh,
      variant,
      livery: lk,
      tris: t.tris,
      len: meta.len ?? d.len,
      depth: meta.depth ?? d.depth ?? 0,
      seat: meta.seat ?? d.seat ?? 0,
      dress: meta.dress || null,
      set(st = {}) {
        const L = st.lamps || (meta.lamps ? meta.lamps(st) : ASPECT[st.aspect] || ASPECT.off);
        mesh.userData.kitL.set(L[0] || 0, L[1] || 0, L[2] || 0, L[3] || 0);
        if (meta.pose) {
          meta.pose(mesh.userData.bones, st);
          KIT.pose(mesh);
        }
      },
      tick(dt, st) {
        v.set(st);
      },
    };
    v.set({});
    return v;
  }

  /* ---------- what the builders share ---------- */
  /* a ribbed insulator from a to b */
  const insulator = (K, a, b, r = 0.06, col = 0x8a4a34) => K.ribs(col, 0.07, RIB.y, 1).cyl(a, b, r, r * 0.8, 6, true);
  /* a wire through points: a thin three-sided bar (thick enough to hold a pixel at the camera's distance) */
  const wire = (K, pts, r = 0.02, col = 0x2a2c2e) => {
    K.ink(col, KIND.metal);
    for (let i = 0; i < pts.length - 1; i++) K.cyl(pts[i], pts[i + 1], r, r, 3, false);
    return K;
  };
  /* a lattice mast of four legs from y0 to y1 at (x, z): w0 wide at its foot, w1 at its top, braced in `n` bays */
  const lattice = (K, x, z, y0, y1, w0, w1, n, r = 0.035) => {
    const at = (k, sx, sz) => {
      const t = k / n,
        w = (w0 + (w1 - w0) * t) / 2;
      return [x + sx * w, y0 + (y1 - y0) * t, z + sz * w];
    };
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      K.cyl(at(0, sx, sz), at(n, sx, sz), r, r, 4, true);
    // (bracing on the two faces the camera sees, and across)
    for (let k = 0; k < n; k++) {
      const d = k % 2 ? 1 : -1;
      K.cyl(at(k, -d, 1), at(k + 1, d, 1), r * 0.6, r * 0.6, 3, false);
      K.cyl(at(k, -d, -1), at(k + 1, d, -1), r * 0.6, r * 0.6, 3, false);
      K.cyl(at(k, 1, -d), at(k + 1, 1, d), r * 0.6, r * 0.6, 3, false);
      K.cyl(at(k, -1, -d), at(k + 1, -1, d), r * 0.6, r * 0.6, 3, false);
    }
    return K;
  };
  /* a square bar from a to b: `w` across (level), `h` deep; o as a box's (faces left out) */
  const bar = (K, a, b, w, h = w, o) => {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      l = Math.hypot(dx, dy, dz);
    return K.at(
      K.frame(
        (a[0] + b[0]) / 2,
        (a[1] + b[1]) / 2,
        (a[2] + b[2]) / 2,
        -Math.atan2(dz, dx),
        Math.atan2(dy, Math.hypot(dx, dz))
      ),
      () => K.slab(-l / 2, l / 2, -h / 2, h / 2, -w / 2, w / 2, o)
    );
  };
  /* write `fn` as it is, or mirrored along the line (a road that drives on the left, a ship's other end) → what a
     bone's turn about y or z is to be multiplied by */
  const handed = (K, mirror, fn) => {
    if (mirror) K.at(new THREE.Matrix4().makeScale(-1, 1, 1), fn);
    else fn();
    return mirror ? -1 : 1;
  };
  /* a signal's head, looking toward −X from (x, y, z) (o.ry: another way — 0 toward +Z): a board w × h with its
     back, a lens and a visor for every lamp [{ u, v (on the board, from its middle), col, ch, r }]; o.round: the
     board's corners; o.rim: a pale edge */
  const head = (K, x, y, z, w, h, lamps, o = {}) =>
    K.at(K.frame(x, y, z, o.ry ?? -Math.PI / 2), () => {
      const r = o.round ?? 0.08;
      K.ink(0x17181a).slab(-w / 2 + 0.02, w / 2 - 0.02, -h / 2 + 0.02, h / 2 - 0.02, -0.1, 0);
      if (o.rim) K.ink(0xe6e6e0).rrect(-w / 2 - 0.035, -h / 2 - 0.035, w / 2 + 0.035, h / 2 + 0.035, r + 0.035, 0.004);
      K.ink(0x101113, KIND.dark).rrect(-w / 2, -h / 2, w / 2, h / 2, r, 0.014);
      for (const l of lamps) {
        const lr = l.r ?? 0.1;
        if (l.ch === undefined) K.ink(0x0a0a0b, KIND.dark).circ(l.u, l.v, lr, 0.024, 10);
        else K.lampInk(KIT.shade(l.col, DIM), l.ch, (l.gain ?? 1.4) / DIM).circ(l.u, l.v, lr, 0.024, 10);
        K.ink(0x101113, KIND.dark).slab(l.u - lr - 0.02, l.u + lr + 0.02, l.v + lr, l.v + lr + 0.025, 0.014, 0.26);
      }
    });
  /* a signal's post at (x, z) up to y: a base, the post, a ladder up its back, a relay box at its foot */
  const post = (K, x, z, y, col = 0xb9bcbb, r = 0.085) => {
    K.ink(0x8a8a84).slab(x - 0.3, x + 0.3, 0, 0.25, z - 0.3, z + 0.3);
    K.ink(col).cyl([x, 0.25, z], [x, y, z], r, r * 0.85, 8, true);
    K.ink(0x2a2c2e, KIND.metal).at(K.frame(x + 0.12, 0, z, Math.PI / 2), () =>
      PARTS.ladder(K, -0.16, 0.16, 0.5, y - 0.1, Math.round(y / 0.33), 0.1, 0.014)
    );
    K.ink(0xa9adaf).slab(x - 0.2, x + 0.2, 0.2, 1.1, z - 0.75, z - 0.4);
    return K;
  };

  return {
    def,
    make,
    deadEnds,
    stopKind,
    stopAt,
    template,
    staged,
    release,
    DEFS,
    TPL,
    names: () => Object.keys(DEFS),
    RT,
    BT,
    TZ,
    G,
    CH,
    COL,
    DIM,
    ASPECT,
    insulator,
    wire,
    lattice,
    bar,
    handed,
    head,
    post,
  };
})();
