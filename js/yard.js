'use strict';
/* The marshalling yards at work (stage 6, part 4). A yard is a row of modules a place has (js/place.js the models,
   js/terminal.js which and how long, js/line.js where); here is what stands on its tracks and what rolls:
   - **wagons standing** in cuts, on most of the tracks: on the nearest one and in the cuts still to go over the hump
     the country's own (js/stock-*.js), on the others a simple outline (`yard-wagon`), one draw call a kind;
   - **the hump**: a diesel pushes a cut up to the crest at a walk, the wagons go over it one by one, roll down through
     the fan — the retarders brake them —, each on to the track it is for, and stop against what stands there. The
     diesel goes back for the next cut: out at the yard's west end, over the ladder on to the next track, up to it from
     behind. When there is none left it stands and waits; nothing comes out of nowhere;
   - **a yard without a hump**: the diesel draws a few wagons up and down a free track.
   A way through the yard is a function of x: `z(x, k, j)`, on track k before the hump and on j beyond it.
   (What is done to one's own train beside a yard — wagons taken off, others put on — is js/train.js `exchange`.) */
const YARD = (() => {
  const RT = INFRA.RT,
    GAP = 0.15, // m between two wagons
    PUSH = 1.25, // m/s over the crest
    NEAR = 1300, // m: further off nothing moves
    SOON = 330, // m from the crest: the hump begins when the train is about to be there to see it
    CUT = [5, 9], // wagons in a cut for the hump
    CUTS = 6; // of them at the most
  const W = PLACE.ways,
    Q = new THREE.Quaternion(),
    P = new THREE.Vector3(),
    ONE = new THREE.Vector3(1, 1, 1),
    UP = new THREE.Vector3(0, 1, 0);
  const pick = (l, rnd) => l[Math.floor(rnd() * l.length)];

  /* the country's railway at a place */
  const themeOf = p => {
    const c = WORLD.cities[p.city];
    return RAILS.themeOf(c.country);
  };
  const rowOf = p => p.lay.rows.find(r => r.kind === 'yard') || null;
  /* what kinds of wagon there are in it: four of the country's own, seven outlines */
  function kinds(p) {
    const rnd = seeded(p.o.seed * 7 + 21),
      T = CONSIST.THEMES[themeOf(p)],
      names = Object.keys(STOCK.DEFS).filter(
        k => k.startsWith(T.prefix) && STOCK.DEFS[k].kind === 'freight' && k !== T.tail
      ),
      out = [];
    for (let i = 0; i < 4 && names.length; i++) {
      const name = names.splice(Math.floor(rnd() * names.length), 1)[0],
        d = STOCK.DEFS[name];
      out.push({
        own: true,
        name,
        cargo: d.cargo ? pick(d.cargo, rnd) : '',
        livery: pick(Object.keys(d.liveries), rnd),
      });
    }
    const v = [...INFRA.DEFS['yard-wagon'].variants],
      lv = Object.keys(INFRA.DEFS['yard-wagon'].liveries);
    for (let i = 0; i < 7; i++)
      out.push({
        own: false,
        name: v.splice(Math.floor(rnd() * v.length), 1)[0],
        livery: lv.splice(Math.floor(rnd() * lv.length), 1)[0],
      });
    return out;
  }
  const engine = p => CONSIST.head(themeOf(p), 'freight', false, seeded(p.o.seed * 7 + 22))[0].name;
  /* what it will ask for, a model a call → is all of it there */
  function prepare(p) {
    if (!rowOf(p)) return true;
    const l = kinds(p);
    for (const t of l) if (!t.own) INFRA.template('yard-wagon', t.name);
    for (const [n, c] of [...l.filter(t => t.own).map(t => [t.name, t.cargo]), [engine(p), '']])
      if (!STOCK.TPL.has(n + '|' + c)) {
        STOCK.template(n, c);
        return false;
      }
    return true;
  }

  /* the ways of a row: { n, hump: { XC, XF, XB, XR } or null, west, bowl: [from, to] where wagons may stand (x from
     the place's middle), z, y, sw(k): from where on its ladder track k is reached } */
  function waysOf(r) {
    const first = r.units.find(u => u.name === 'yard-tracks');
    if (!first) return null;
    const n = +first.variant,
      by = f => r.units.find(u => u.name === 'yard-throat' && u.variant.startsWith(f)),
      inn = by('in-'),
      out = by('out-'),
      neck = by('neck-'),
      hu = r.units.find(u => u.name === 'yard-hump'),
      tr = r.units.filter(u => u.name === 'yard-tracks'),
      a = tr[0].x - 25,
      b = tr[tr.length - 1].x + 25,
      H = hu ? W.humpOf(n) : null,
      ne = neck ? neck.x + neck.len / 2 - 4 : 0; // the neck's one track
    const z = (x, k, j) => {
      if (inn && x < inn.x + inn.len / 2) return W.ladderZ(n, k, x - inn.x);
      if (hu) {
        if (x < ne) return W.fanZ(n, k, ne - x);
        if (x < hu.x + H.XF) return W.ZH(n);
        if (x < hu.x + H.XF + H.FL) return W.fanZ(n, j, x - hu.x - H.XF);
      }
      if (out && x > out.x - out.len / 2) return W.ladderZ(n, j, out.x - x);
      return PLACE.YZ(hu ? j : k);
    };
    return {
      n,
      z,
      y: x => RT + (hu && Math.abs(x - hu.x) < H.L ? H.y(x - hu.x) : 0),
      hump: hu ? { XC: hu.x + H.XC, XF: hu.x + H.XF, XB: hu.x + H.XF + H.FL, XR: hu.x + H.XF + H.FL - 36 } : null,
      west: [a + 6, (hu ? neck.x - neck.len / 2 : b) - 8],
      bowl: hu ? [hu.x + H.XF + H.FL + 4, b - 8] : null,
      sw: k => (inn ? inn.x + W.ladderX(n, k) : a) - 16,
    };
  }

  /* ---------- a yard is laid ---------- */
  function build(p) {
    const r = rowOf(p),
      w = r && waysOf(r);
    if (!w) return;
    const rnd = seeded(p.o.seed * 7 + 23),
      types = kinds(p),
      Y = (p.yard = {
        w,
        rnd,
        group: new THREE.Group(),
        types: types.map(t => {
          const tpl = t.own ? STOCK.template(t.name, t.cargo) : INFRA.template('yard-wagon', t.name),
            c = t.own ? tpl.meta.couplers : [-7.3, 7.3];
          return { ...t, tpl, len: c[1] - c[0], mid: (c[0] + c[1]) / 2, at: [], cap: 0, mesh: null };
        }),
        cuts: [],
        end: [], // how far west what stands on a track of the bowl reaches
        moving: [], // over the crest
        cut: [], // before the diesel, the first over first
        eng: null,
        job: '',
        on: false,
        v: 0,
        t: 0,
        k: 0,
        free: 0,
        last: [],
        mid: (r.x0 + r.x1) / 2,
        half: (r.x1 - r.x0) / 2,
      });
    const own = types.map((t, i) => i).filter(i => types[i].own),
      simple = types.map((t, i) => i).filter(i => !types[i].own);
    // wagons from a to b on a track, a few of a kind together; where = 1: against b, −1: against a
    const fill = (a, b, share, list, side) => {
      const out = [],
        long = (b - a) * share;
      let used = 0;
      while (used < long) {
        const i = pick(list, rnd);
        for (let q = 1 + Math.floor(rnd() * 4); q > 0 && used < long; q--) {
          const l = Y.types[i].len + GAP;
          if (used + l > b - a) return { out, used };
          out.push({ i, x: side > 0 ? b - used - l / 2 : a + used + l / 2 });
          used += l;
        }
      }
      return { out, used };
    };
    const lay = (q, k, j) => q.forEach(o => add(Y, o.i, o.x, k, j));
    const [a, b] = w.west,
      H = w.hump,
      free = H ? -1 : Math.min(w.n - 1, 1 + Math.floor(rnd() * 2)); // (the track the diesel has to itself)
    Y.free = Math.max(0, free);
    // the cuts for the hump: on tracks here and there, as near it as they can stand
    const toGo = new Set();
    if (H) while (toGo.size < Math.min(CUTS, w.n - 2)) toGo.add(Math.floor(rnd() * w.n));
    for (let k = 0; k < w.n; k++) {
      if (k === free) continue;
      if (toGo.has(k)) {
        const cut = [];
        let x = b - rnd() * Math.min(30, (b - a) * 0.2);
        for (let q = CUT[0] + Math.floor(rnd() * (CUT[1] - CUT[0] + 1)); q > 0; q--) {
          const i = pick(own, rnd),
            l = Y.types[i].len + GAP;
          if (x - l < a) break;
          cut.push({ i, x: x - l / 2 });
          x -= l;
        }
        if (cut.length) Y.cuts.push({ k, cut, x0: x });
        continue;
      }
      if (rnd() < 0.18) continue;
      // (one row, or two with room between them)
      const list = k ? simple : own,
        two = b - a > 200 && rnd() < 0.5,
        m = two ? (a + b) / 2 - 12 : b;
      lay(fill(a, m, two ? 0.5 + rnd() * 0.4 : 0.3 + rnd() * 0.65, list, rnd() < 0.5 ? 1 : -1).out, k, k);
      if (two) lay(fill(m + 24, b, 0.4 + rnd() * 0.5, list, 1).out, k, k);
    }
    if (H)
      for (let j = 0; j < w.n; j++) {
        const [c, d] = w.bowl,
          q = fill(c, d, rnd() * 0.55, j ? simple : own, 1);
        lay(q.out, 0, j);
        Y.end[j] = d - q.used;
      }
    // (the wagons that roll take their places among those that stand: room for all of them)
    for (const c of Y.cuts) for (const o of c.cut) o.at = add(Y, o.i, o.x, c.k, 0);
    for (const t of Y.types) {
      t.cap = t.at.length;
      if (!t.cap) continue;
      const lv = t.own ? STOCK.DEFS[t.name].liveries[t.livery] : INFRA.DEFS['yard-wagon'].liveries[t.livery];
      t.mesh = KIT.instances(t.tpl, lv, t.cap, rnd());
      t.mesh.userData.kitA.z = 0.4;
      t.mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(Y.mid, 3, -45), Y.half + 60);
      t.mesh.frustumCulled = true;
      Y.group.add(t.mesh);
      write(t);
    }
    engineOf(p, Y);
    p.group.add(Y.group);
    pose(Y);
  }
  /* a wagon of kind i standing at x: its place in the kind's list (a matrix) */
  function add(Y, i, x, k, j) {
    const m = new THREE.Matrix4(),
      t = Y.types[i],
      q = where(Y.w, x, t.len, k, j);
    m.compose(P.set(x - t.mid, q.y, q.z), Q.setFromAxisAngle(UP, q.ry), ONE);
    t.at.push(m);
    return m;
  }
  /* where a vehicle `len` long whose middle is at x stands on its way: on two points of it */
  function where(w, x, len, k, j) {
    const h = len * 0.33,
      za = w.z(x - h, k, j),
      zb = w.z(x + h, k, j),
      ya = w.y(x - h),
      yb = w.y(x + h);
    return { z: (za + zb) / 2, y: (ya + yb) / 2, ry: -Math.atan2(zb - za, 2 * h), rz: Math.atan2(yb - ya, 2 * h) };
  }
  function write(t) {
    t.at.forEach((m, i) => t.mesh.setMatrixAt(i, m));
    t.mesh.count = t.at.length;
    t.mesh.visible = t.at.length > 0;
    t.mesh.instanceMatrix.needsUpdate = true;
    if (SKY.fresh) SKY.fresh();
  }
  /* a vehicle that moves: a model of its own */
  function roller(Y, name, o) {
    const v = STOCK.make(name, o);
    v.wheels.forEach((q, i) => v.rail(i, INFRA.G));
    Y.group.add(v.mesh);
    return { v, len: v.length, mid: (v.couplers[0] + v.couplers[1]) / 2, x: 0, k: 0, j: 0 };
  }
  const longOf = Y => Y.cut.reduce((s, q) => s + q.len + GAP, 0);
  function engineOf(p, Y) {
    const w = Y.w;
    Y.eng = roller(Y, engine(p), { seed: Y.rnd() });
    if (w.hump) {
      // (the first cut on its way already)
      const c = Y.cuts.shift();
      Y.eng.x = w.west[0] + Y.eng.len;
      if (!c) return void (Y.job = 'rest');
      take(Y, c);
      Y.eng.x = Math.max(c.x0 - Y.eng.len / 2, w.hump.XC - longOf(Y) - Y.eng.len / 2 - 14);
      Y.job = 'push';
      Y.v = PUSH;
    } else {
      // up and down a free track
      Y.k = Y.free;
      Y.eng.x = w.west[0] + 16;
      const own = Y.types.filter(t => t.own),
        n = Math.max(0, Math.min(4, Math.floor((w.west[1] - w.west[0] - 60) / 18)));
      for (let i = 0; i < n; i++) {
        const t = pick(own, Y.rnd);
        Y.cut.unshift(roller(Y, t.name, { cargo: t.cargo, livery: t.livery, seed: Y.rnd() }));
      }
      Object.assign(Y, { long: longOf(Y), job: 'wait', dir: 1, t: 4 });
    }
  }
  /* a cut that stands is taken by the diesel behind it: its wagons are models of their own from here on */
  function take(Y, c) {
    Y.k = c.k;
    Y.cut = c.cut.map(o => {
      const t = Y.types[o.i],
        q = roller(Y, t.name, { cargo: t.cargo, livery: t.livery, seed: t.mesh.userData.kitA.w });
      t.at.splice(t.at.indexOf(o.at), 1);
      write(t);
      q.i = o.i;
      return q;
    });
  }
  /* a track of the bowl for the next wagon: with room, not the one the last two went to */
  function track(Y, len) {
    const [c] = Y.w.bowl,
      l = Y.end.map((e, j) => j).filter(j => Y.end[j] - len > c + 8),
      m = l.filter(j => !Y.last.includes(j));
    return l.length ? pick(m.length ? m : l, Y.rnd) : -1;
  }

  /* ---------- it works ---------- */
  function work(Y, dt) {
    const w = Y.w,
      H = w.hump,
      E = Y.eng;
    if (!H) return shuttle(Y, dt);
    if (Y.job === 'push') {
      const lead = Y.cut[0];
      if (!lead) {
        Y.job = 'back';
        Y.next = Y.cuts.shift() || null;
        Y.sw = Math.min(w.sw(Y.k), Y.next ? w.sw(Y.next.k) : Infinity);
        return;
      }
      const x = E.x + E.len / 2 + longOf(Y) - lead.len / 2 - GAP / 2,
        d = H.XC - x,
        // (no room in the bowl: it stands before the crest)
        full = d < 6 && !Y.end.some(e => e - lead.len > w.bowl[0] + 8),
        to = full ? 0 : d > 45 ? 2.8 : PUSH;
      Y.v += clamp(to - Y.v, -0.4 * dt, 0.25 * dt);
      E.x += Y.v * dt;
      if (d < -2 && !full) {
        const j = track(Y, lead.len);
        Y.last = [Y.last[Y.last.length - 1], j];
        Y.end[j] -= lead.len + GAP;
        Object.assign(lead, { j, k: Y.k, x, vx: Y.v, to: Y.end[j] + (lead.len + GAP) / 2 });
        Y.moving.push(lead);
        Y.cut.shift();
      }
    } else if (Y.job === 'back') {
      const d = E.x - Y.sw;
      Y.v = Math.max(-5, -Math.sqrt(2 * 0.35 * Math.max(0, d)) - 0.1, Y.v - 0.35 * dt);
      E.x += Y.v * dt;
      if (E.x <= Y.sw) Object.assign(Y, { v: 0, t: 5, job: Y.next ? 'wait' : 'rest' });
    } else if (Y.job === 'wait') {
      if ((Y.t -= dt) < 0) Object.assign(Y, { k: Y.next.k, job: 'fetch' });
    } else if (Y.job === 'fetch') {
      const d = Y.next.x0 - E.x - E.len / 2;
      Y.v = Math.min(4, Math.sqrt(2 * 0.3 * Math.max(0, d)) + 0.25, Y.v + 0.3 * dt);
      E.x += Math.min(Y.v * dt, Math.max(0, d));
      if (d < 0.02) {
        take(Y, Y.next);
        Object.assign(Y, { v: 0, next: null, job: 'push' });
      }
    }
    // what is over the crest: down the slope, through the retarders, up to what stands
    for (const m of [...Y.moving]) {
      const d = m.to - m.x,
        most = m.x < H.XF - 26 ? 9 : m.x < H.XR ? 4.7 : Math.min(3.3, Math.sqrt(2 * 0.045 * Math.max(0, d)) + 0.7);
      m.vx += (m.x < H.XF ? 0.45 : -0.01) * dt;
      if (m.vx > most) m.vx = Math.max(most, m.vx - 1.3 * dt);
      m.vx = Math.max(m.vx, 0.6);
      m.x += Math.min(m.vx * dt, Math.max(0, d));
      if (d < 0.02) {
        lose(m.v.mesh);
        add(Y, m.i, m.to, 0, m.j);
        write(Y.types[m.i]);
        Y.moving.splice(Y.moving.indexOf(m), 1);
      }
    }
  }
  /* no hump: up and down the free track with a few wagons, a pause at either end */
  function shuttle(Y, dt) {
    const E = Y.eng,
      [a, b] = Y.w.west,
      lo = a + E.len / 2 + 2,
      hi = b - E.len / 2 - Y.long - 4;
    if (hi - lo < 25) return;
    if (Y.job === 'wait') {
      if ((Y.t -= dt) < 0) Y.job = 'draw';
      return;
    }
    const d = Y.dir > 0 ? hi - E.x : E.x - lo,
      v = Math.min(3.2, Math.sqrt(2 * 0.2 * Math.max(0, d)) + 0.08, Math.abs(Y.v) + 0.22 * dt);
    Y.v = Y.dir * v;
    E.x += Y.dir * Math.min(Math.max(0, d), v * dt);
    if (d < 0.02) Object.assign(Y, { v: 0, dir: -Y.dir, job: 'wait', t: 9 + Y.rnd() * 14 });
  }
  /* everything that moves where it is */
  function pose(Y) {
    const set = (m, x, k, j) => {
      const q = where(Y.w, x, m.len, k, j);
      m.v.mesh.position.set(x - m.mid, q.y, q.z);
      m.v.mesh.rotation.set(0, q.ry, q.rz, 'YZX');
    };
    set(Y.eng, Y.eng.x, Y.k, Y.k);
    let x = Y.eng.x + Y.eng.len / 2;
    for (let i = Y.cut.length - 1; i >= 0; i--) {
      const m = Y.cut[i];
      set(m, x + (m.len + GAP) / 2, Y.k, Y.k);
      x += m.len + GAP;
    }
    for (const m of Y.moving) set(m, m.x, m.k, m.j);
  }
  function update(p, dt) {
    const Y = p.yard;
    if (!Y) return;
    const far = Math.abs(CAM.view.position.x + ORIGIN.x - p.x - Y.mid) - Y.half;
    if (far > NEAR) return;
    if (!Y.on && Y.w.hump) Y.on = CAM.view.position.x + ORIGIN.x > p.x + Y.w.hump.XC - SOON;
    if (Y.on || !Y.w.hump) work(Y, dt);
    pose(Y);
    const night = KIT.U.night.value;
    const v = Y.on || !Y.w.hump ? Y.v : 0;
    Y.eng.v.tick(dt, { v, night, lights: { fw: 1, rw: 0, cab: night } });
    for (const m of Y.cut) m.v.tick(dt, { v, night, lights: {} });
    for (const m of Y.moving) m.v.tick(dt, { v: m.vx, night, lights: {} });
  }
  function lose(mesh) {
    mesh.removeFromParent();
    forget(mesh);
  }
  function drop(p) {
    const Y = p.yard;
    if (!Y) return;
    for (const m of [Y.eng, ...Y.cut, ...Y.moving]) if (m) lose(m.v.mesh);
    for (const t of Y.types)
      if (t.mesh) {
        lose(t.mesh);
        t.mesh.dispose();
      }
    Y.group.removeFromParent();
    p.yard = null;
  }

  return { build, drop, update, prepare, waysOf, rowOf, themeOf, engine };
})();
