'use strict';
/* The overhead line over the scene (stage 6, part 2): laid along the track where the line is electrified
   (js/rails.js), from the parts of js/infra-catenary.js — a support every 50 m, the wires in stretches of 100 m —,
   instanced, only what the camera can see. How it is held up is the country's (`KIND`).
   - Where it begins and ends: at a place where the locomotive is changed (js/line.js gives it `p.wire`): the wires
     reach `RUN` beyond the train that stands there, so that the electric can run out under them, or begin before it.
   - A support stands only where it has room: not in a platform's roof, a building, a yard's ladder of tracks
     (`stands`): then one mast with an arm over both tracks, on the far side or on the near one; if that has no room
     either the wires hang from the roof there is. */
const WIRES = (() => {
  const { RT, TZ } = INFRA,
    SEG = 100,
    MZ = TZ + 3.3,
    RUN = 450,
    SIDE = 330, // m of it to each side of the camera, at the least
    MAX = 24;
  const KIND = {
    soviet: 'cat-portal',
    european: 'cat-arm',
    american: 'cat-tube',
    asian: 'cat-fast',
    indian: 'cat-lattice',
  };
  const BY_ISO = {
    JP: 'cat-tube',
    TW: 'cat-tube',
    CH: 'cat-tube',
    FR: 'cat-lattice',
    IT: 'cat-lattice',
    ES: 'cat-lattice',
  };
  const sets = new Map(); // 'name|variant' → { mesh, list: [[x, turned round]] }
  let scene,
    look = 0,
    sig = '',
    at0 = NaN,
    ox = NaN;

  /* (none in the hall where the trains are lifted: js/gauge.js; none over a ferry: js/strait.js) */
  const gap = x => LINE.places.some(p => p.gap && x > p.gap[0] && x < p.gap[1]) || STRAIT.ferry(x);
  /* is there a wire over the line at world x: by the places laid where that changes, else by the journey */
  function at(x) {
    if (gap(x)) return false;
    let last = null,
      next = null;
    for (const p of LINE.places) {
      const w = p.wire;
      if (!w) continue;
      if (w.x <= x) last = !last || w.x > last.x ? w : last;
      else next = !next || w.x < next.x ? w : next;
    }
    if (last) return last.after;
    if (next) return next.before;
    const r = JOURNEY.route;
    return !!r && RAILS.at(r, JOURNEY.st.km).wire;
  }
  /* where the wires change at a place whose stop is at world x `nose`, the train `len` long */
  const edge = (nose, len, after) => Math.round((after ? nose - len - 250 : nose + RUN) / SEG) * SEG;

  /* ---------- room for a support ---------- */
  /* what of a template stands where a mast or a beam would: for the near mast, the far one and what is between them
     over the tracks, the stretches of x that are taken (each triangle by its box) */
  const TAKEN = new WeakMap();
  function taken(t, group, tracks) {
    let o = TAKEN.get(t);
    if (o) return o;
    o = { near: [], far: [], beam: [] };
    const P = t.attr.position.array,
      I = t.index.array || t.index,
      low = group === 'bridge' ? 3 : 1.7,
      box = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < I.length; i += 3) {
      for (let a = 0; a < 3; a++) {
        const p = P[I[i] * 3 + a],
          q = P[I[i + 1] * 3 + a],
          s = P[I[i + 2] * 3 + a];
        box[a] = Math.min(p, q, s);
        box[a + 3] = Math.max(p, q, s);
      }
      const [x0, y0, z0, x1, y1, z1] = box,
        hits = (ya, yb, za, zb) => y1 > ya && y0 < yb && z1 > za && z0 < zb;
      if (hits(low, RT + 9, MZ - 0.35, MZ + 0.35)) o.near.push([x0, x1]);
      if (hits(low, RT + 9, -MZ - 0.35, -MZ + 0.35)) o.far.push([x0, x1]);
      // (tracks that run out sideways: none through a mast)
      else if (tracks && hits(0.6, 1, -MZ - 1.9, -MZ + 1.9)) o.far.push([x0, x1]);
      if (hits(RT + 7.6, RT + 10, -MZ, MZ)) o.beam.push([x0, x1]);
    }
    for (const k in o) {
      const m = [];
      for (const [p, q] of o[k].sort((e, f) => e[0] - f[0])) {
        const e = m[m.length - 1];
        if (e && p <= e[1] + 0.5) e[1] = Math.max(e[1], q);
        else m.push([p, q]);
      }
      o[k] = m;
    }
    TAKEN.set(t, o);
    return o;
  }
  /* what stands on the line between world x0 and x1: [{ x (its middle), t, group, tracks }] */
  function things(x0, x1) {
    const out = [],
      put = (u, gx, half) => {
        const x = gx + u.mesh.position.x;
        if (u.def.place === 'line' && u.name !== 'station-people' && x + half > x0 && x - half < x1)
          out.push({ x, t: u.mesh.userData.tpl, group: u.def.group, tracks: /throat|turnout/.test(u.name) });
      };
    for (const p of LINE.places) {
      for (const u of p.units || []) put(u, p.x, 180);
      for (const u of JUNCTION.units(p)) put(u, p.x, 290);
      for (const u of (p.post && p.post.units) || []) put(u, p.post.x, 60);
    }
    for (const r of WATER.rivers) for (const u of r.units) if (!/abutment/.test(u.name)) put(u, r.x, 60);
    for (const u of STRAIT.spans()) put(u, ORIGIN.x, 130);
    return out;
  }
  function stands(x, all) {
    // (a passing loop lies where the mast would stand)
    // (in a tunnel the wires hang from its roof)
    if (TUBE.inside(x)) return { near: false, far: false, beam: false };
    const o = { near: !LOOP.near(x, 2, 1), far: !LOOP.near(x, 2, -1), beam: true };
    for (const q of all) {
      const d = x - q.x,
        t = taken(q.t, q.group, q.tracks);
      for (const k in o) if (o[k] && t[k].some(e => d > e[0] - 0.6 && d < e[1] + 0.6)) o[k] = false;
    }
    return o;
  }

  /* ---------- laying it ---------- */
  function put(name, variant, turned, x) {
    const key = name + '|' + variant;
    let s = sets.get(key);
    if (!s) {
      const m = KIT.instances(INFRA.template(name, variant), {}, MAX);
      m.receiveShadow = false;
      m.castShadow = variant !== 'w';
      m.userData.kitA.z = 1;
      scene.add(m);
      sets.set(key, (s = { mesh: m, list: [] }));
    }
    if (s.list.length < MAX) s.list.push([x, turned]);
  }
  const _m = new THREE.Matrix4(),
    UP = new THREE.Vector3(0, 1, 0);
  /* the stretches a … b */
  function lay(a, b) {
    for (const s of sets.values()) s.list.length = 0;
    const all = things(a * SEG - 50, b * SEG + 150),
      kinds = new Map();
    for (let k = a; k <= b; k++) {
      const x = (k + 0.5) * SEG;
      if (gap(x)) continue; // (they are tied to the hall)
      if (!at(x)) {
        if (at(x - SEG)) put('cat-end', '', false, x);
        if (at(x + SEG)) put('cat-end', '', true, x);
        continue;
      }
      const c = BORDER.countryAt(x);
      if (!kinds.has(c)) kinds.set(c, BY_ISO[(WORLD.countries[c] || {}).iso] || KIND[RAILS.themeOf(c)]);
      const kind = kinds.get(c);
      let whole = true;
      for (const [v, dx] of [
        ['a', -25],
        ['b', 25],
      ]) {
        const o = stands(x + dx, all);
        if (o.far && o.beam && (o.near || kind === 'cat-arm')) {
          put(kind, v, false, x);
          continue;
        }
        whole = false;
        if (o.far && o.beam) put('cat-arm', v, false, x);
        // (turned round it stands on the near side: at the other support of the unit)
        else if (o.near && o.beam) put('cat-arm', v === 'a' ? 'b' : 'a', true, x);
      }
      put(whole ? kind : 'cat-arm', 'w', false, x);
    }
  }
  function update(dt, cam) {
    look -= dt;
    const cx = cam.position.x + ORIGIN.x,
      tan = Math.tan(((cam.fov / 2) * Math.PI) / 180) * cam.aspect,
      side = Math.max(SIDE, cam.position.z * tan * 1.3 + 150),
      a = Math.floor((cx - side) / SEG),
      b = Math.floor((cx + side) / SEG);
    // (what stands on the line changes now and then: looked at twice a second)
    if (look > 0 && a === at0 && ORIGIN.x === ox) return;
    look = 0.5;
    at0 = a;
    ox = ORIGIN.x;
    lay(a, b);
    const now = ox + ':' + [...sets].map(([k, s]) => k + s.list.join(';')).join('/');
    if (now === sig) return;
    sig = now;
    for (const s of sets.values()) {
      s.mesh.count = s.list.length;
      s.mesh.visible = s.list.length > 0;
      s.list.forEach(([x, turned], i) => {
        _m.makeRotationAxis(UP, turned ? Math.PI : 0).setPosition(x - ORIGIN.x, 0, 0);
        s.mesh.setMatrixAt(i, _m);
      });
      s.mesh.instanceMatrix.needsUpdate = true;
    }
    if (typeof SKY.fresh === 'function') SKY.fresh();
  }
  function init(sc) {
    scene = sc;
  }

  return {
    init,
    update,
    at,
    edge,
    RUN,
    /* what is laid: [{ k: 'name|variant', x, turned }] */
    list: () => [...sets].flatMap(([k, s]) => s.list.map(([x, turned]) => ({ k, x, turned }))),
  };
})();
