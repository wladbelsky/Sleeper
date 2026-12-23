'use strict';
/* Level crossings at work (stage 7, part 3): the barriers of the roads over the line (js/country.js lays them, the
   models are js/infra-crossing.js) and the cars that use them.
   - `bar(c, dt)`: a crossing shuts before a train — ours, or one on the far track — and opens behind its last car;
   - the cars: one pool, at work at the crossing nearest the frame (they are four hundred metres apart at least, the
     frame a hundred and fifty wide). Each follows a way of its own — from the fields, or round the corner from the
     village's street, over the line, over the road beside it and on toward the camera, or back —, keeps its distance
     to the one before it, stops at the barrier and at the road's edge. **None goes onto the rails, or onto the
     road, unless there is room for all of it beyond.** */
const CROSSING = (() => {
  const CARS = 12,
    GAP = 1.7, // m between two that stand
    ACC = 1.7, // m/s²
    BRAKE = 2.4,
    HARD = 6.5, // m/s²: what would take more than this to stop goes on
    R = 5, // m: the corner into the village's street
    ROAD_Z = 24, // the road beside the line, its middle (js/country.js)
    CLEAR = 5.2, // m from the line's middle: off the rails
    FOOT = 12.5, // where the ramps of a crossing begin
    TOP = INFRA.RT - 0.005,
    LEVEL = 4.3;
  let scene,
    pool = null,
    at = null, // the crossing the pool is at
    ways = null, // its two ways: { d, … } (`way`)
    rnd = null;

  /* ---------- the barriers ---------- */
  /* is a train on it, or about to be: [its rear end, its nose, its speed] along x, whichever way it runs */
  function near(x, a, b, v) {
    // (one that stands holds up nobody: it does not reach over the road)
    const lead = Math.abs(v) < 0.3 ? 10 : Math.max(120, Math.abs(v) * 14);
    return x > a - (v < 0 ? lead : 12) && x < b + (v < 0 ? 12 : lead);
  }
  function called(x) {
    const T0 = TRAIN.st,
      O = TRAFFIC.span();
    return near(x, T0.x - TRAIN.length(), T0.x, T0.v) || (!!O && near(x, O[0], O[1], O[2]));
  }
  function bar(c, dt) {
    c.held = called(c.x);
    // (one that has just been built is as it would be)
    c.shut = c.shut === null ? +c.held : clamp(c.shut + (c.held ? dt : -dt) / 5, 0, 1);
    c.u.st.open = 1 - smoothstep(0, 1, c.shut);
    c.u.st.t = T;
  }

  /* ---------- the ways over it ---------- */
  /* c: { x, village: the z of its street or 0, end: how far back its road goes, road: is there one beside the line,
     lane, stop }; d: 1 toward the camera, −1 away from it; e: which way along the street. A way: from A, by the
     corner K if there is one, to B; `s(z)`: how far along it a point of the road over the line is */
  function way(c, d, e) {
    const hand = (c.left ?? ROADS.LEFT[c.style]) ? -1 : 1,
      x = c.x - c.lane * d * hand,
      near = 136;
    let A = [x, d > 0 ? -c.end : near],
      B = [x, d > 0 ? near : -c.end],
      K = null;
    if (c.village) {
      // (along the street: the lane of whoever drives that way)
      const m = d > 0 ? -e : e;
      K = [x, -c.village + 1.7 * m * hand];
      const far = [c.x + e * 185, K[1]];
      if (d > 0) A = far;
      else B = far;
    }
    const u = (p, q) => {
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        return [(q[0] - p[0]) / l, (q[1] - p[1]) / l, l];
      },
      u1 = u(A, K || B),
      u2 = K ? u(K, B) : null,
      a = K ? u1[2] - R : u1[2],
      arc = K ? (R * Math.PI) / 2 : 0,
      len = K ? a + arc + u2[2] - R : a,
      s = z => (d > 0 && K ? a + arc - R + (z - K[1]) : d * (z - A[1])),
      gates = [];
    const rails = { at: s(-d * c.stop), out: s(d * CLEAR), rails: true },
      road = c.road && { at: s(d > 0 ? ROAD_Z - 4.6 : ROAD_Z + 4.6), out: s(d > 0 ? ROAD_Z + 4 : ROAD_Z - 4) };
    if (road && d < 0) gates.push(road);
    gates.push(rails);
    if (road && d > 0) gates.push(road);
    return {
      d,
      len,
      gates,
      // (slower round the corner)
      bend: K ? [a - 3, a + arc] : null,
      cars: [],
      wait: 0,
      at(q, out) {
        if (!K || q <= a)
          return ((out.x = A[0] + u1[0] * q), (out.z = A[1] + u1[1] * q), (out.dx = u1[0]), (out.dz = u1[1]));
        const t = (q - a) / R;
        if (q < a + arc) {
          const cs = Math.cos(t),
            sn = Math.sin(t);
          out.x = K[0] - u1[0] * R + u2[0] * R - u2[0] * R * cs + u1[0] * R * sn;
          out.z = K[1] - u1[1] * R + u2[1] * R - u2[1] * R * cs + u1[1] * R * sn;
          out.dx = u1[0] * cs + u2[0] * sn;
          out.dz = u1[1] * cs + u2[1] * sn;
        } else {
          const l = R + q - a - arc;
          out.x = K[0] + u2[0] * l;
          out.z = K[1] + u2[1] * l;
          out.dx = u2[0];
          out.dz = u2[1];
        }
      },
    };
  }
  /* the road's height at (x, z): the crossing's ramps, the land beyond them */
  function height(x, z) {
    const a = Math.abs(z);
    if (a >= FOOT) return LAND.height(x, z) + 0.13;
    return a < LEVEL ? TOP : lerp(TOP, 0.06, (a - LEVEL) / (FOOT - LEVEL));
  }

  /* ---------- the cars ---------- */
  function init(sc) {
    scene = sc;
    rnd = seeded(CFG.seed * 1319 + 11);
    pool = Array.from({ length: CARS }, () => ({ u: null, style: '', on: false }));
  }
  /* what a style's country roads carry (js/road.js), and a tractor now and then */
  function kind(style) {
    const F = { ...(ROADS.FLEET[style] || ROADS.FLEET.russian), tractor: 0.8 };
    let v = rnd() * Object.values(F).reduce((a, b) => a + b, 0);
    return Object.keys(F).find(k => (v -= F[k]) < 0) || 'sedan';
  }
  /* the pool is made over for another style, a car a step (none of them in use); → is it ready */
  function dressed(style) {
    const c = pool.find(q => q.style !== style);
    if (!c) return true;
    if (!c.next) c.next = 'car-' + kind(style);
    const lv = Object.keys(INFRA.DEFS[c.next].liveries),
      u = INFRA.staged(() => INFRA.make(c.next, { livery: lv[Math.floor(rnd() * lv.length)], seed: rnd() }));
    if (!u) return false;
    if (c.u) {
      scene.remove(c.u.mesh);
      forget(c.u.mesh);
    }
    SKY.moving(u.mesh);
    u.mesh.visible = false;
    // (its nose up on the ramp: turned first, tilted then)
    u.mesh.rotation.order = 'YZX';
    scene.add(u.mesh);
    Object.assign(c, { u, style, next: '', on: false });
    return false;
  }
  function add(w, s) {
    const free = pool.filter(q => !q.on);
    if (!free.length) return null;
    const c = free[Math.floor(rnd() * free.length)],
      slow = c.u.name === 'car-tractor';
    Object.assign(c, { on: true, s, v: 0, top: slow ? 5 : at.top * (0.85 + rnd() * 0.3), way: w, past: null });
    c.v = c.top;
    // (in its place in the row: the first ahead)
    const i = w.cars.findIndex(q => q.s < s);
    if (i < 0) w.cars.push(c);
    else w.cars.splice(i, 0, c);
    return c;
  }
  function off(c) {
    c.on = false;
    c.u.mesh.visible = false;
  }
  function leave() {
    if (pool) for (const c of pool) if (c.on) off(c);
    at = ways = null;
  }
  const every = () => (at.village ? 6 : 10) * (0.5 + rnd() * 1.2);
  function come(c) {
    const e = rnd() < 0.5 ? 1 : -1;
    at = c;
    ways = [way(c, 1, e), way(c, -1, -e)];
    for (const w of ways) {
      // (some are on their way already: before the first line they may have to stop at, or beyond the last)
      const g0 = w.gates[0].at,
        g1 = w.gates[w.gates.length - 1].out + 14;
      for (let s = g0 - rnd() * 25, n = 0; s > 8 && n < 3; s -= 14 + rnd() * 40, n++) add(w, s);
      if (g1 < w.len) add(w, g1 + rnd() * (w.len - g1));
      w.wait = every();
    }
  }
  /* may a car go past the line `g`: nothing coming, and room for all of it beyond */
  function free(g, c, ahead) {
    const gates = c.way.gates,
      next = gates[gates.indexOf(g) + 1];
    if (next) {
      // (whoever is between this line and the next may have to stand there: is there a place left behind them)
      let l = next.at - g.out - c.u.len - 0.5;
      for (const q of c.way.cars) if (q.s > c.s && q.past !== next && q.s - q.u.len / 2 < next.at) l -= q.u.len + GAP;
      if (l < 0) return false;
    } else if (ahead && ahead.s - ahead.u.len / 2 < g.out + c.u.len + 1 && ahead.v < 3) return false;
    if (g.rails) return !at.held && at.shut < 0.05;
    return !COUNTRY.cars.some(q => {
      const d = q.on && q.off == null ? (at.x - q.x) * q.dir : -99;
      return d > -9 && d < 84;
    });
  }
  function run(w, dt) {
    let ahead = null;
    for (const c of w.cars) {
      const half = c.u.len / 2,
        nose = c.s + half;
      let v = c.top;
      if (w.bend && c.s > w.bend[0] && c.s < w.bend[1]) v = Math.min(v, 4.5);
      if (ahead)
        v = Math.min(v, Math.sqrt(ahead.v * ahead.v + 2 * BRAKE * Math.max(0, ahead.s - ahead.u.len / 2 - GAP - nose)));
      for (const g of w.gates) {
        const l = g.at - nose;
        if (l < -0.4 || c.past === g) continue;
        if (l < 0.6 + c.v * 0.25 && free(g, c, ahead)) c.past = g;
        else if ((c.v * c.v) / (2 * Math.max(l, 0.05)) > HARD && c.v > 1.5) c.past = g;
        // (seen to be free from a way off: it need not slow down)
        else if (l < 30 && !free(g, c, ahead)) v = Math.min(v, Math.sqrt(2 * BRAKE * Math.max(0, l - 0.3)));
        break;
      }
      c.v = v < c.v ? Math.max(v, c.v - HARD * dt) : Math.min(v, c.v + ACC * dt);
      if (c.v < 0.05 && v < 0.1) c.v = 0;
      c.s += c.v * dt;
      ahead = c;
    }
    for (let i = w.cars.length - 1; i >= 0; i--) if (w.cars[i].s > w.len - 4) off(w.cars.splice(i, 1)[0]);
    if ((w.wait -= dt) < 0) {
      const last = w.cars[w.cars.length - 1];
      w.wait = every();
      if (w.cars.length < CARS / 2 && (!last || last.s > 22)) add(w, 5);
    }
  }
  const _a = {},
    _b = {};
  function show(c) {
    const m = c.u.mesh,
      l = c.u.len * 0.32;
    c.way.at(c.s + l, _a);
    c.way.at(c.s - l, _b);
    const ya = height(_a.x, _a.z),
      yb = height(_b.x, _b.z),
      dx = _a.x - _b.x,
      dz = _a.z - _b.z;
    m.visible = true;
    m.position.set((_a.x + _b.x) / 2 - ORIGIN.x, (ya + yb) / 2, (_a.z + _b.z) / 2);
    m.rotation.y = Math.atan2(-dz, dx);
    m.rotation.z = Math.atan2(ya - yb, Math.hypot(dx, dz));
  }
  /* list: the crossings that are built; half: half the frame's width at the line */
  function update(dt, list, cx, half) {
    // (built again: the same one)
    if (at) {
      const c = list.find(q => Math.abs(q.x - at.x) < 1);
      if (!c || c.x < cx - half - 60) leave();
      else if (c !== at) {
        if (c.road !== at.road || c.village !== at.village) leave();
        else at = c;
      }
    }
    if (!at) {
      const c = list.filter(q => q.x > cx - half - 20).sort((p, q) => p.x - q.x)[0];
      if (!c || !dressed(c.style)) return;
      come(c);
    }
    for (const w of ways) {
      run(w, dt);
      for (const c of w.cars) show(c);
    }
  }

  return {
    init,
    bar,
    update,
    reset: leave,
    get at() {
      return at;
    },
    get ways() {
      return ways;
    },
    /* the cars at work there */
    cars: () => (ways ? ways.flatMap(w => w.cars) : []),
  };
})();
