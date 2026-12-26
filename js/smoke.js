'use strict';
/* Smoke and steam (stage 7, part 2; the user, 2026-12-22: "the diesels' smoke"). One pool of puffs, made at the start,
   one draw call. A puff is written once, when it is born: where, how fast, how large it gets, how dark it is — the
   shader works out the rest from its age, so nothing is moved here.
   - **What smokes is read off the models**: a chimney says so where it is written (`K.smoke`, js/kit.js: its place, its
     kind, its width), a vehicle by `meta.smoke`. Whatever stands in the scene with such a template smokes (`look`), as
     the lamps do (js/lamps.js): a new model's chimney needs no word more.
   - **A diesel** (ours, the yard's, the other way's): a wisp under way, dark and thick when it sets a train going, next
     to nothing at a stand; none in a hall or aboard a ship. An electric has no such point.
   - **Hearths** smoke in the cold, some of a street's; works' stacks and cooling towers always; yurts do not (the
     user, 2026-12-23).
   - It drifts by `WEATHER`'s wind and is lit as the clouds are.
   `step(dt, camera)` after everything has moved. A source that comes into the frame has its plume already: what it gave
   off in the last seconds is made up for. */
const SMOKE = (() => {
  const CAP = 1600, // puffs
    EVERY = 0.5, // s between looks at what there is in the scene
    AHEAD = 40, // m beyond the frame's edges
    HEARTHS = 22; // houses that smoke at a time
  /* kinds: rate (1/s), life (s), grow: how many times its width a puff becomes, jet (m/s): how hard it comes out,
     shade: 0 soot … 1 steam, dense: 0 … 1; wind: how much of it there is at that height; far: m behind the line at most */
  const KIND = {
    hearth: { rate: 3, life: 8, grow: 8, jet: 0.9, shade: 0.85, dense: 0.55, wind: 0.45, far: 260 },
    stack: { rate: 1.7, life: 17, grow: 6, jet: 2.6, shade: 0.55, dense: 0.42, wind: 0.95, far: 1200 },
    steam: { rate: 1.1, life: 24, grow: 2.3, jet: 4.5, shade: 1.15, dense: 0.5, wind: 0.9, far: 1600 },
    coach: { rate: 1.6, life: 5, grow: 5, jet: 0.6, shade: 0.6, dense: 0.4, wind: 0.5, far: 60 }, // a coach's stove
    // (what the snow plough throws: js/stock-special.js; only while its wheel turns, `unit.blow`)
    snow: { rate: 5, life: 1.5, grow: 5, jet: 0.4, shade: 1.25, dense: 0.62, wind: 0.5, far: 60 },
    // (a samovar's chimney, a yurt's crown: js/stock-award.js; always, not only in the cold)
    stove: { rate: 1.8, life: 5, grow: 5, jet: 0.6, shade: 0.95, dense: 0.42, wind: 0.5, far: 60 },
    funnel: { rate: 6, life: 6, grow: 6, jet: 2.4, shade: 0.3, dense: 0.26, wind: 0.8, far: 1600 },
  };
  const WRAP = 4096; // s: the puffs' clock starts again (a float has no room for days)
  let scene = null,
    mesh = null,
    U = null,
    A,
    B,
    C,
    dies = null, // on the clock: when each puff is gone
    clock = 0,
    top = 0, // the slots in use end here
    seen = -Infinity,
    born = false,
    hint = 0,
    rnd = seeded(515);
  const list = [], // what smokes: { mesh, i, p, kind, w, key, unit }
    states = new Map(), // key → { next, x, v, load, at }
    stats = { sources: 0, active: 0, puffs: 0, lost: 0 };

  function init(sc) {
    scene = sc;
    const {
        Fn,
        attribute,
        uniform,
        float,
        vec3,
        vec4,
        vec2,
        mix,
        max,
        min,
        length,
        exp,
        dot,
        texture,
        varying,
        instanceIndex,
      } = THREE.TSL,
      { positionGeometry, cameraWorldMatrix, fract, sin, normalize, smoothstep: ss, step: st } = THREE.TSL;
    const g = new THREE.InstancedBufferGeometry(),
      attr = n => {
        const a = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4);
        g.setAttribute(n, a);
        return a;
      };
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    A = attr('puffA'); // where it was born (the scene's metres), when
    B = attr('puffB'); // its speed along the line, the wind's, how hard it rises, how long it lives
    C = attr('puffC'); // its radius at first and at last, shade, dense
    g.instanceCount = 0;
    dies = new Float64Array(CAP).fill(-1);
    U = { now: uniform(0) };
    const a = attribute('puffA', 'vec4'),
      b = attribute('puffB', 'vec4'),
      c = attribute('puffC', 'vec4'),
      q = positionGeometry.xy,
      age = max(U.now.sub(a.w), 0),
      u = min(age.div(b.w), 1),
      lives = st(u, 0.9999),
      seed = fract(float(instanceIndex).mul(0.61803).add(a.w.mul(0.37))),
      R = mix(c.x, c.y, u.sqrt()).mul(lives),
      // (it leaves with the speed of what gave it off; the air takes it in half a second)
      run = b.y.mul(age).add(
        b.x
          .sub(b.y)
          .mul(0.45)
          .mul(float(1).sub(exp(age.div(-0.45))))
      ),
      tj = b.w.mul(0.35),
      rise = b.z.mul(tj).mul(float(1).sub(exp(age.negate().div(tj)))),
      sway = sin(age.mul(seed.mul(0.8).add(0.7)).add(seed.mul(40)))
        .mul(R)
        .mul(0.22),
      at = a.xyz.add(vec3(run.add(sway), rise.add(sway.mul(0.5)), seed.sub(0.5).mul(age).mul(0.5))),
      mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
    mat.positionNode = at.add(cameraWorldMatrix.mul(vec4(q.mul(R), 0, 0)).xyz);
    const o = varying(q, 'vPuff'),
      s = varying(vec4(seed, u, c.z, c.w), 'vPuffS'),
      r = length(o),
      // (wisps: two sizes of them, turning over as it ages)
      n = texture(KIT.noise, o.mul(0.028).add(vec2(s.x.mul(7.7), s.x.mul(3.1).add(s.y.mul(0.03)))))
        .r.mul(0.62)
        .add(texture(KIT.noise, o.mul(0.066).add(vec2(s.x.mul(5.3), s.y.mul(-0.05)))).g.mul(0.38)),
      ball = cameraWorldMatrix.mul(vec4(o.add(n.sub(0.5).mul(0.9)), max(float(1).sub(r.mul(r)), 0).sqrt(), 0)).xyz,
      l = dot(normalize(ball), SKY.U.dir).mul(0.5).add(0.5),
      W = WEATHER.light(),
      // (by night: what the sky gives, and the lamps about it — looked up once a corner, not a pixel)
      lamps = varying(
        Fn(() =>
          LAMPS.shine(at, vec3(0, 1, 0))
            .d.mul(0.8)
            .min(0.6)
        )(),
        'vPuffL'
      ),
      dim = vec3(0.05, 0.06, 0.085).mul(KIT.U.night).add(lamps);
    // (soot is brown rather than blue)
    mat.colorNode = mix(W.shade, W.lit, ss(0.2, 0.9, l))
      .mul(s.z)
      .mul(mix(vec3(1.1, 1, 0.9), vec3(1), ss(0.1, 0.6, s.z)))
      .add(dim.mul(s.z.add(0.25)));
    mat.opacityNode = ss(1.0, 0.25, r.add(n.sub(0.5).mul(1.1)))
      .mul(ss(1, 0.86, r))
      .mul(s.w)
      // (thick where it comes out)
      .mul(ss(0.25, 0, s.y).mul(0.7).add(1))
      .mul(float(1).sub(s.y).pow(1.4));
    mesh = new THREE.Mesh(g, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 12;
    mesh.visible = false;
    scene.add(mesh);
  }

  /* one puff, born `ago` seconds since at x, y, z (scene): o = { v: m/s along the line, wind, jet, life, r0, r1, shade,
     dense } */
  function puff(x, y, z, ago, o) {
    while (hint < CAP && dies[hint] > clock) hint++;
    if (hint >= CAP) return void stats.lost++;
    const i = hint++;
    dies[i] = clock - ago + o.life;
    A.setXYZW(i, x, y, z, clock - ago);
    B.setXYZW(i, o.v, o.wind, o.jet, o.life);
    C.setXYZW(i, o.r0, o.r1, o.shade, o.dense);
    if (i >= top) top = i + 1;
    born = true;
  }

  /* ---------- what smokes ---------- */
  const _m = new THREE.Matrix4(),
    _p = new THREE.Vector3(),
    share = (x, z) => {
      const h = Math.imul(Math.round(x * 2), 374761393) ^ Math.imul(Math.round(z * 2), 668265263);
      return ((Math.imul(h ^ (h >>> 13), 1274126177) >>> 0) % 4096) / 4096;
    };
  /* a template's points: its own list (`K.smoke`), or a vehicle's exhaust */
  function of(t) {
    if (t.smokes && t.smokes.length) return t.smokes;
    const s = t.meta && t.meta.smoke;
    if (!s) return null;
    return (t.exhaust ||= (Array.isArray(s[0]) ? s : [s]).map(p => ({ p, kind: 'diesel', w: 0.4 })));
  }
  /* which of them have a fire: a coach by itself, a house by where it stands */
  const keyed = s => (s.unit ? (parseInt(s.key.slice(0, 6), 16) % 97) / 97 : share(s.x, s.z)),
    fire = k => k === 'hearth' || k === 'coach';
  /* how cold it is: 0 … 1, the share of the houses with a fire (js/biome.js's season) */
  const cold = () => {
    const S = CLIME.here.S;
    return clamp(0.75 * Math.max(S.snow, S.frost, S.flakes * 0.8) + 0.15 * S.bare, 0, 0.8);
  };
  function look() {
    list.length = 0;
    const fires = cold();
    scene.traverseVisible(o => {
      const t = o.isMesh && o.userData.tpl,
        P = t && of(t);
      if (!P) return;
      const unit = o.userData.unit;
      P.forEach((q, k) => {
        if (q.kind === 'diesel' && !unit) return;
        if (!o.isInstancedMesh) return void list.push({ mesh: o, i: k, q, unit, key: o.uuid + k, x: 0, y: 0, z: 0 });
        o.updateWorldMatrix(true, false);
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, _m);
          _p.fromArray(q.p).applyMatrix4(_m.premultiply(o.matrixWorld));
          const x = _p.x + ORIGIN.x;
          if (q.kind === 'hearth' && share(x, _p.z) >= fires) continue;
          // (known by where it stands: the stretch may be built again)
          list.push({ mesh: null, i: k, q, key: `${Math.round(x)},${Math.round(_p.z)},${k}`, x, y: _p.y, z: _p.z });
        }
      });
    });
    for (const s of list)
      if (s.mesh && fire(s.q.kind)) {
        place(s);
        s.out = keyed(s) >= fires;
      }
    stats.sources = list.length;
    for (const [k, s] of states) if (Math.abs(clock - s.at) > 40) states.delete(k);
  }
  /* where it is now (x: the world's) */
  function place(s) {
    if (!s.mesh) return;
    s.mesh.updateWorldMatrix(true, false);
    _p.fromArray(s.q.p).applyMatrix4(s.mesh.matrixWorld);
    s.x = _p.x + ORIGIN.x;
    s.y = _p.y;
    s.z = _p.z;
  }
  /* what a diesel gives off: v its speed, load 0 … 1.2 what is asked of it */
  function exhaust(v, load) {
    const k = Math.min(1, Math.abs(v) / 30);
    return {
      rate: 6 + 12 * k + 8 * load,
      life: 2.6 + 2.2 * load + 0.8 * k,
      r0: 0.28 + 0.22 * load,
      r1: 1.3 + 2 * load,
      jet: 1.4 + 3.4 * load,
      shade: lerp(0.5, 0.1, Math.min(1, load * 1.1)),
      dense: Math.min(0.72, 0.1 + 0.62 * load),
    };
  }

  /* ---------- the step ---------- */
  function step(dt, cam) {
    if (!mesh) return;
    clock += dt;
    if (clock > WRAP) wrap();
    U.now.value = clock;
    if (clock - seen >= EVERY || clock < seen) {
      seen = clock;
      look();
    }
    hint = 0;
    const cx = cam.position.x + ORIGIN.x,
      tan = Math.tan((cam.fov * Math.PI) / 360) * cam.aspect,
      wind = WEATHER.wind * 4.5,
      // (a diesel puffs on the low notes of what is played: js/audio.js)
      low = AUDIO.bass,
      puffs = {
        rate: AUDIO.mix(0.3, 2.4, low),
        big: AUDIO.mix(0.65, 1.5, low),
        jet: AUDIO.mix(0.8, 1.7, low),
        dense: AUDIO.mix(0.45, 1.4, low),
      };
    let active = 0,
      hearths = 0;
    for (const s of list) {
      const q = s.q,
        diesel = q.kind === 'diesel',
        D = KIND[q.kind];
      if (s.out || (s.mesh && (!s.mesh.visible || !inScene(s.mesh)))) continue;
      place(s);
      const half = (cam.position.z - s.z) * tan + AHEAD + (diesel ? 40 : 0);
      if (half < 0 || Math.abs(s.x - cx) > half) continue;
      if (D && s.z < -D.far) continue;
      if (q.kind === 'snow' && !(s.unit && s.unit.blow)) continue;
      if (q.kind === 'hearth' && ++hearths > HEARTHS) continue;
      active++;
      let S = states.get(s.key);
      if (!S) states.set(s.key, (S = { next: -Infinity, x: s.x, v: 0, load: 0.1, at: clock }));
      // its speed, from where it was (none, if it was put somewhere else)
      if (s.mesh && dt > 0) {
        const v = (s.x - S.x) / dt,
          jump = Math.abs(v) > 70 || clock - S.at > 1.5 * dt + 0.01,
          a = jump ? 0 : (v - S.v) / dt;
        S.v = jump ? S.v : v;
        if (diesel) {
          const w = Math.abs(v),
            pull = a * Math.sign(v || 1),
            // (0 … 1 of what it can, if its train knows: js/traction.js)
            work = s.unit && s.unit.work,
            to = jump
              ? S.load
              : work != null
                ? Math.max(0.04, Math.sqrt(work) * lerp(1.2, 0.75, Math.min(1, w / 20)))
                : pull > 0.04
                  ? lerp(1.2, 0.55, Math.min(1, w / 16))
                  : pull < -0.04 || w < 0.2
                    ? 0.04
                    : 0.3;
          S.load += (to - S.load) * (1 - Math.exp(-dt / (to > S.load ? 0.7 : 2.5)));
        }
        S.x = s.x;
      }
      S.at = clock;
      // (in a hall, on a ship: its engine is off)
      if (diesel && s.unit && (s.unit.lit > 0.9 || s.unit.cold)) continue;
      // (what moves leaves a trail: more of them, each for a shorter time)
      const E = diesel ? exhaust(S.v, S.load) : D,
        w = diesel ? 0 : Math.abs(S.v),
        life = E.life / (1 + w / 20),
        rate = E.rate * (1 + w / 6) * (diesel ? puffs.rate : 1);
      if (diesel) {
        E.r1 *= puffs.big;
        E.jet *= puffs.jet;
        E.dense = Math.min(0.8, E.dense * puffs.dense);
        if (AUDIO.beat) S.next = Math.min(S.next, clock);
      }
      S.next = Math.max(S.next, clock - life * 0.98);
      while (S.next <= clock) {
        const ago = clock - S.next,
          j = 0.75 + 0.5 * rnd(),
          r0 = diesel ? E.r0 : Math.max(0.26, q.w * 0.6);
        puff(s.x - ORIGIN.x - S.v * ago, s.y + r0 * 0.4, s.z, ago, {
          v: S.v * (diesel ? 0.55 : 1),
          wind: diesel ? wind * 0.6 : wind * D.wind,
          jet: E.jet * j,
          life: life * (0.8 + 0.4 * rnd()),
          r0,
          r1: (diesel ? E.r1 : Math.max(1.5, q.w * 0.5 * D.grow)) * (0.75 + 0.5 * rnd()),
          shade: E.shade,
          dense: E.dense * (0.8 + 0.4 * rnd()),
        });
        S.next += (0.7 + 0.6 * rnd()) / rate;
      }
    }
    while (top > 0 && dies[top - 1] <= clock) top--;
    if (born) A.needsUpdate = B.needsUpdate = C.needsUpdate = true;
    born = false;
    mesh.geometry.instanceCount = top;
    mesh.visible = top > 0;
    stats.active = active;
    stats.puffs = top;
  }
  const wrap = () => shift(-WRAP / 2);
  /* its clock put on by t, and everything that was read off it: no puff is older or younger */
  function shift(t) {
    const d = -t;
    clock -= d;
    seen -= d;
    for (let i = 0; i < CAP; i++) {
      dies[i] -= d;
      A.setW(i, A.getW(i) - d);
    }
    for (const s of states.values()) {
      s.next -= d;
      s.at -= d;
    }
    born = true;
  }
  /* the origin has moved by dx */
  function rebase(dx) {
    for (let i = 0; i < top; i++) A.setX(i, A.getX(i) - dx);
    born = true;
  }
  /* the scene is another: no smoke of the old one */
  function reset() {
    if (!dies) return;
    dies.fill(-1);
    states.clear();
    top = 0;
    seen = -Infinity;
  }
  return {
    CAP,
    KIND,
    init,
    step,
    rebase,
    reset,
    of,
    exhaust,
    list,
    states,
    stats,
    get mesh() {
      return mesh;
    },
    shift,
    get clock() {
      return clock;
    },
  };
})();
