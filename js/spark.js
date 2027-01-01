'use strict';
/* What burns and flies (stage 12): one pool of glowing points for the sparks of pantographs (here) and for fireworks
   (js/fireworks.js) — one draw call, made at the start.
   - **A point** is written once, at its birth: where, how fast, what pulls and brakes it, its colour, how long it burns.
     The shader moves it by its age (`U.now`: the pool's own clock), draws it out along its way by its speed, and lets it
     go out. `fly(x, y, z, o)`.
   - **Pantographs**: where a strip leaves the wire for a moment there is an arc — a blue-white flash that lights the
     roof and the ground — and a handful of drops of copper that fall behind. Rare, or it draws the eye all the time (the
     user, 2027-01-01): one a minute for a whole train in frost, with rime on the wire, one in three minutes else. Music
     (js/audio.js) has them about twice as often, no more, and picks the moment: a high note. */
const SPARKS = (() => {
  const WRAP = 2048, // s: the clock goes back by this (a float must stay fine)
    RIME = 60, // s between two arcs of a train at speed, in frost …
    THAW = 180, // … and without it
    FROST = 0; // °C
  let CAP = 0,
    mesh = null,
    at,
    way,
    ink,
    how,
    U = null,
    clock = 0,
    head = 0,
    top = 0,
    last = -1, // when the last of them goes out
    born = false,
    rnd = seeded(8080),
    looked = -1e9,
    cold = 0;
  const count = { arcs: 0, points: 0 };

  function init(scene) {
    CAP = QUALITY.p.sparks;
    const {
        uniform,
        attribute,
        positionGeometry,
        varying,
        vec2,
        vec3,
        vec4,
        float,
        max,
        min,
        mix,
        exp,
        sin,
        step,
        dot,
        length,
        distance,
        cameraPosition,
        smoothstep: ss,
      } = THREE.TSL,
      g = new THREE.InstancedBufferGeometry(),
      attr = n => {
        const a = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4);
        g.setAttribute(n, a);
        return a;
      };
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    at = attr('spA'); // where it was born (the scene's metres), when
    way = attr('spB'); // its velocity, how long it burns
    ink = attr('spC'); // its light, its radius
    how = attr('spD'); // the air's brake (1/s), what pulls it down (m/s²), its tail (s of its way), twinkle (< 0: a glow)
    g.instanceCount = 0;
    U = {
      now: uniform(0),
      right: uniform(new THREE.Vector3(1, 0, 0)),
      up: uniform(new THREE.Vector3(0, 1, 0)),
    };
    const a = attribute('spA', 'vec4'),
      b = attribute('spB', 'vec4'),
      c = attribute('spC', 'vec4'),
      d = attribute('spD', 'vec4'),
      q = positionGeometry.xy,
      age = max(U.now.sub(a.w), 0),
      u = min(age.div(b.w), 1),
      lives = step(age, b.w).mul(step(a.w, U.now)),
      k = max(d.x, 0.01),
      // (falling with the air's brake: what it ends at is g / k)
      fall = vec3(0, d.y.div(k).negate(), 0),
      e = exp(age.mul(k).negate()),
      p = a.xyz.add(fall.mul(age)).add(b.xyz.sub(fall).mul(float(1).sub(e)).div(k)),
      v = fall.add(b.xyz.sub(fall).mul(e)),
      // (its way as it is seen)
      s = vec2(dot(v, U.right), dot(v, U.up)),
      sp = length(s).add(1e-4),
      ax = s.div(sp),
      far = distance(cameraPosition, p),
      R = max(c.w, far.mul(0.00036)),
      long = sp
        .mul(d.z)
        .mul(min(age.mul(6), 1))
        .mul(0.5),
      x = q.x.mul(R.add(long)).sub(long),
      y = q.y.mul(R),
      mat = new THREE.MeshBasicNodeMaterial({
        transparent: true,
        depthWrite: false,
        fog: false,
        blending: THREE.AdditiveBlending,
      });
    mat.positionNode = p
      .add(U.right.mul(ax.x.mul(x).sub(ax.y.mul(y))).mul(lives))
      .add(U.up.mul(ax.y.mul(x).add(ax.x.mul(y))).mul(lives));
    const o = varying(vec4(q.x, q.y, long.div(R.add(long)), step(d.w, -0.5)), 'vSpO'),
      twinkle = mix(float(1), step(0, sin(U.now.mul(47).add(a.w.mul(911)).add(a.x.mul(13)))).mul(1.7), max(d.w, 0)),
      l = varying(c.xyz.mul(float(1).sub(u.mul(u))).mul(mix(twinkle, float(1).sub(u), step(d.w, -0.5))), 'vSpL'),
      // (round at both ends; the tail fades)
      body = ss(1, 0.35, o.y.abs())
        .mul(ss(-1, float(1).sub(o.z).sub(0.4), o.x))
        .mul(ss(1, 0.7, o.x)),
      disc = max(float(1).sub(length(o.xy)), 0),
      dot2 = mix(disc.mul(1.6).min(1), body, step(0.3, o.z));
    mat.colorNode = vec3(l).mul(mix(dot2, disc.mul(disc).mul(disc), o.w));
    mesh = new THREE.Mesh(g, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 14;
    mesh.visible = false;
    scene.add(mesh);
  }

  /* one point: at (x, y, z) of the scene, o = { v: [x, y, z] m/s, life s, col: [r, g, b] (light), r m, brake, g, tail,
     twinkle, glow, late: born so many s from now } */
  function fly(x, y, z, o) {
    if (!mesh) return;
    const i = head,
      t = clock + (o.late || 0);
    head = (head + 1) % CAP;
    top = Math.max(top, i + 1);
    at.setXYZW(i, x, y, z, t);
    way.setXYZW(i, o.v ? o.v[0] : 0, o.v ? o.v[1] : 0, o.v ? o.v[2] : 0, o.life);
    ink.setXYZW(i, o.col[0], o.col[1], o.col[2], o.r);
    how.setXYZW(i, o.brake || 0, o.g ?? 9.8, o.tail || 0, o.glow ? -1 : o.twinkle || 0);
    last = Math.max(last, t + o.life);
    born = true;
    count.points++;
  }

  /* ---------- pantographs ---------- */
  const HEADS = new WeakMap(), // a template → its pantographs' heads: { bone, p }
    ON = new WeakMap(), // a mesh → { x, v }
    OWN = { due: 0.5 }, // the next arc, in shares of the time between two
    OTHER = { due: 0.5 },
    _m = new THREE.Matrix4(),
    _b = new THREE.Matrix4(),
    _p = new THREE.Vector3();
  function heads(t) {
    let l = HEADS.get(t);
    if (!l)
      HEADS.set(
        t,
        (l = t.bones.map((b, i) => ({ bone: i, name: b.name, p: b.pivot })).filter(b => b.name === 'panto head'))
      );
    return l;
  }
  /* the flash of an arc: it lights what is about it for as long as it burns */
  const flash = {
    on: 0,
    M: new THREE.Matrix4(),
    L: {
      p: new THREE.Vector3(),
      d: new THREE.Vector3(0, -1, 0),
      col: [0.55, 0.75, 1],
      I: 95,
      R: 34,
      cone: -2,
      wrap: 0.35,
      halo: null,
      k: 'arc',
      ch: 1, // (its own strength: not the hour's)
    },
  };
  /* k: how strong, 0 … 1 */
  function arc(x, y, z, v, k) {
    const night = KIT.U.night.value,
      s = lerp(0.35, 1, night) * (0.55 + 0.45 * k),
      few = Math.round((3 + 9 * k) * (QUALITY.low ? 0.5 : 1));
    count.arcs++;
    // (the arc itself, twice: it flickers)
    for (const [late, life, m] of [
      [0, 0.09 + 0.07 * k, 1],
      [0.1, 0.05 + 0.05 * k, 0.6],
    ]) {
      fly(x + v * late, y, z, {
        late,
        life,
        v: [v, 0, 0],
        g: 0,
        col: [3.2 * s * m, 4.4 * s * m, 7 * s * m],
        r: 0.16 + 0.12 * k,
      });
      fly(x + v * late, y, z, {
        late,
        life: life * 1.3,
        v: [v, 0, 0],
        g: 0,
        col: [0.5 * s * m, 0.8 * s * m, 1.5 * s * m],
        r: lerp(0.9, 2.6, night) * (0.6 + 0.6 * k),
        glow: true,
      });
    }
    for (let i = 0; i < few; i++) {
      const w = rnd(),
        c = s * (1.6 + 2.6 * w);
      fly(x, y, z, {
        life: 0.35 + 0.75 * rnd() * (0.5 + 0.5 * k),
        v: [v * (0.55 + 0.3 * rnd()) + (rnd() - 0.5) * 3, 0.4 + 2.6 * rnd(), (rnd() - 0.4) * 3],
        brake: 0.9,
        col: [c, c * (0.5 + 0.35 * w), c * (0.14 + 0.4 * w * w)],
        r: 0.022,
        tail: 0.035,
      });
    }
    flash.on = Math.max(flash.on, (0.5 + 0.5 * k) * night);
    flash.M.makeTranslation(x, y, z);
  }
  /* one train: when its next arc is due, and where */
  function strikes(W, vehicles, dt, cam, half) {
    let v = null,
      n = 0;
    for (const w of vehicles) {
      if (!w.electric || !(w.panto > 0.98)) continue;
      const x = (w.mesh.updateWorldMatrix(true, false), w.mesh.matrixWorld.elements[12]) + ORIGIN.x;
      let S = ON.get(w.mesh);
      if (!S) ON.set(w.mesh, (S = { x, v: 0 }));
      if (dt > 0) S.v = Math.abs(x - S.x) / dt < 70 ? (x - S.x) / dt : S.v;
      S.x = x;
      // (any of those in the frame)
      if (Math.abs(x - ORIGIN.x - cam.position.x) < half && rnd() * ++n < 1) v = w;
    }
    if (!v) return;
    const speed = ON.get(v.mesh).v;
    W.due -= ((dt * smoothstep(3, 17, Math.abs(speed))) / lerp(THAW, RIME, cold)) * AUDIO.mix(1.5, 3, AUDIO.high);
    // (music: with the next high note, if there is one soon)
    if (W.due > 0 || Math.abs(speed) < 3 || (AUDIO.on > 0.3 && !AUDIO.tick && W.due > -0.3)) return;
    const u = v.mesh.userData,
      up = heads(u.tpl).filter(h => {
        _b.fromArray(u.kitB, h.bone * 16);
        return _p.set(...h.p).applyMatrix4(_b).y > 5.4;
      });
    if (!up.length) return;
    const h = up[Math.floor(rnd() * up.length)];
    _b.fromArray(u.kitB, h.bone * 16);
    _p.set(h.p[0], h.p[1] + 0.12, h.p[2] + (rnd() - 0.5) * 0.4).applyMatrix4(
      _m.multiplyMatrices(v.mesh.matrixWorld, _b)
    );
    if (!WIRES.at(_p.x + ORIGIN.x)) return;
    W.due = 0.6 + 0.8 * rnd();
    arc(_p.x, _p.y, _p.z, speed, 0.25 + 0.75 * Math.max(rnd() * rnd(), AUDIO.tick * rnd()));
  }
  function pantographs(dt, cam) {
    if (T - looked > 5 || T < looked) {
      looked = T;
      cold = 1 - smoothstep(FROST - 3, FROST + 1.5, WEATHER.here());
    }
    const half = Math.tan((cam.fov * Math.PI) / 360) * cam.aspect * Math.abs(cam.position.z) + 12;
    strikes(OWN, TRAIN.vehicles(), dt, cam, half);
    if (TRAFFIC.train) strikes(OTHER, TRAFFIC.train.vehicles, dt, cam, half);
  }

  function step(dt, cam) {
    if (!mesh) return;
    clock += dt;
    if (clock > WRAP) {
      clock -= WRAP;
      last -= WRAP;
      for (let i = 0; i < top; i++) at.setW(i, at.getW(i) - WRAP);
      born = true;
    }
    flash.on = flash.on > 0.02 ? flash.on * Math.exp(-dt * 13) : 0;
    pantographs(dt, cam);
    U.now.value = clock;
    if (clock > last && !born) head = top = 0;
    if (born) at.needsUpdate = way.needsUpdate = ink.needsUpdate = how.needsUpdate = true;
    born = false;
    mesh.geometry.instanceCount = top;
    mesh.visible = top > 0;
  }
  /* the camera's own axes: a point is drawn along its way as it is seen (before each frame) */
  const _f = new THREE.Vector3();
  function place(cam) {
    if (U) cam.matrixWorld.extractBasis(U.right.value, U.up.value, _f);
  }
  /* the origin has moved */
  function rebase(dx) {
    for (let i = 0; i < top; i++) at.setX(i, at.getX(i) - dx);
    born = top > 0;
  }
  function reset() {
    if (!mesh) return;
    for (let i = 0; i < top; i++) way.setW(i, 0);
    way.needsUpdate = true;
    head = top = 0;
    last = -1;
    flash.on = 0;
    looked = -1e9;
    OWN.due = OTHER.due = 0.5;
  }
  return {
    init,
    step,
    place,
    rebase,
    reset,
    fly,
    arc,
    count,
    flash,
    get live() {
      return clock <= last ? top : 0;
    },
    get cold() {
      return cold;
    },
    get mesh() {
      return mesh;
    },
  };
})();
