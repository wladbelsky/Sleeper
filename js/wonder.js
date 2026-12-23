'use strict';
/* The night sky and the rare wonders (stage 7, part 4).
   - **Stars** (`stars`): nine thousand of them on a sphere that turns as the sky does over the place and the hour; a
     clear night only. Not blurred by the lens (`WONDER.clear`, js/lens.js).
   - **Northern lights** (and southern): curtains low in the sky toward the pole, where the magnetic latitude is that of
     the oval — most clear nights there, once in a long while further south. The nights are drawn from the clock: the
     same for everybody.
   - **A meteor**: now and then by a clear night; often on the nights of the Perseids and the Geminids.
   - **A rocket's launch** beyond the horizon, within `NEAR` km of a real launch site: a flame that climbs out of the
     frame, the trail it leaves torn by the wind.
   - **The ghost train**: in the dead of night, far from any town, an old train runs along where there is no track, pale
     and without a sound, beside ours for a while, and is gone.
   Meshes and materials are made at the start, hidden. `?wonder=aurora|meteor|rocket|ghost`: that one, now. */
const WONDER = (() => {
  const TAU = Math.PI * 2,
    RAD = Math.PI / 180,
    R = 38000, // m: the sphere all of it is on
    NEAR = 330, // km from a launch site a launch is seen
    MANY = 9000;
  /* where rockets are launched: name, latitude, longitude */
  // prettier-ignore
  const SITES = [
    ['Baikonur', 45.96, 63.31], ['Plesetsk', 62.93, 40.58], ['Vostochny', 51.88, 128.33], ['Kapustin Yar', 48.57, 46.25],
    ['Cape Canaveral', 28.5, -80.6], ['Vandenberg', 34.74, -120.57], ['Wallops Island', 37.84, -75.48], ['Boca Chica', 25.99, -97.16],
    ['Kourou', 5.24, -52.77], ['Alcântara', -2.37, -44.4], ['Jiuquan', 40.96, 100.29], ['Xichang', 28.25, 102.03],
    ['Taiyuan', 38.85, 111.61], ['Wenchang', 19.61, 110.95], ['Sriharikota', 13.72, 80.23], ['Tanegashima', 30.4, 130.97],
    ['Naro', 34.43, 127.54], ['Mahia', -39.26, 177.86], ['Semnan', 35.23, 53.92], ['Kiruna', 67.89, 21.1], ['Andøya', 69.29, 16.02],
  ];
  const one = URLQ.get('wonder') || '';
  let scene = null,
    rnd = null,
    U = null,
    stars = null,
    aurora = null,
    streak = null,
    trail = null,
    flame = null,
    ghostly = null,
    clear = 0, // 0 … 1: how much of the starry sky is seen
    glow = 0,
    want = 0,
    asked = '',
    text = '';
  const M = { on: false, t: 0, long: 1, wait: 40 },
    F = { on: false, t: 0, wait: 90, name: '', x: 0, z: 0, y: 0 },
    G = { on: false, t: 0, wait: 600, job: null, train: null, x: 0, v: 0, k: 0 },
    count = {};

  /* ---------- made ---------- */
  function makeStars(T3) {
    const { attribute, varying, uv, vec3, smoothstep: ss, positionWorld, cameraPosition, normalize, sin, float } = T3,
      r = seeded(20261223),
      P = new Float32Array(MANY * 12),
      C = new Float32Array(MANY * 12),
      V = new Float32Array(MANY * 8),
      I = new Uint32Array(MANY * 6),
      d = new THREE.Vector3(),
      a = new THREE.Vector3(),
      b = new THREE.Vector3(),
      up = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < MANY; i++) {
      // (thicker along the Milky Way: a great circle leaning over)
      let u, ph;
      do {
        u = 2 * r() - 1;
        ph = r() * TAU;
        const s = Math.sqrt(1 - u * u);
        d.set(s * Math.cos(ph), s * Math.sin(ph), u);
      } while (r() > 0.45 + 0.55 * Math.exp(-Math.pow((d.x * 0.868 + d.y * 0.198 - d.z * 0.455) * 4.5, 2)));
      a.crossVectors(up, d).normalize();
      b.crossVectors(d, a);
      // few are bright; as many times more of each lesser class
      const m = Math.pow(r(), 3.2),
        size = (0.00034 + 0.0005 * m) * R,
        k = 0.2 + 1.5 * m,
        warm = r();
      for (let j = 0; j < 4; j++) {
        const x = j === 0 || j === 3 ? -1 : 1,
          y = j < 2 ? -1 : 1;
        for (let c = 0; c < 3; c++)
          P[i * 12 + j * 3 + c] = d.getComponent(c) * R + (a.getComponent(c) * x + b.getComponent(c) * y) * size;
        C[i * 12 + j * 3] = k * (warm < 0.2 ? 1.1 : 0.88);
        C[i * 12 + j * 3 + 1] = k * 0.95;
        C[i * 12 + j * 3 + 2] = k * (warm < 0.2 ? 0.72 : 1.12);
        V[i * 8 + j * 2] = (x + 1) / 2;
        V[i * 8 + j * 2 + 1] = (y + 1) / 2;
      }
      I.set(
        [0, 1, 2, 0, 2, 3].map(q => q + i * 4),
        i * 6
      );
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(V, 2));
    g.setAttribute('light', new THREE.BufferAttribute(C, 3));
    g.setIndex(new THREE.BufferAttribute(I, 1));
    const m = additive(),
      q = uv().sub(0.5).mul(2),
      v = normalize(positionWorld.sub(cameraPosition)),
      l = varying(attribute('light', 'vec3'), 'vStar');
    // (they twinkle, the lower the more; near the horizon the air takes them)
    m.colorNode = vec3(l)
      .mul(ss(1, 0.1, q.length()))
      .mul(ss(0.004, 0.07, v.y))
      .mul(
        sin(U.t.mul(5).add(l.x.mul(917)))
          .mul(0.22)
          .add(float(0.9))
      )
      .mul(U.stars);
    stars = add(new THREE.Mesh(g, m), -9);
    stars.matrixAutoUpdate = false;
  }
  function additive() {
    return new THREE.MeshBasicNodeMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
  }
  function add(mesh, order) {
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  }
  /* the curtains: a piece of a cylinder before the camera; each hangs from its own wavering foot, bright there, its rays
     fading upward from green into violet */
  function makeAurora(T3) {
    const { uv, vec2, vec3, mix, texture, smoothstep: ss, exp, max, sin } = T3,
      g = new THREE.CylinderGeometry(R * 0.95, R * 0.95, R * 0.34, 48, 1, true, Math.PI - 1, 2),
      m = additive(),
      az = uv().x.add(U.turn), // (it stays where it is as the line turns)
      e = uv().y.mul(0.34),
      n = (f, w, ch) =>
        texture(KIT.noise, vec2(az.mul(f).add(U.t.mul(w)), U.t.mul(w * 0.7).add(ch * 0.31)))[ch ? 'g' : 'r'];
    let sum = vec3(0);
    for (const [i, foot, wave, high, k] of [
      [0, 0.036, 0.022, 0.032, 0.85],
      [1, 0.064, 0.03, 0.048, 0.6],
    ]) {
      // (its foot in folds: waves of three lengths that go their own ways)
      const fold = (f, w, k) =>
          sin(
            az
              .mul(f + 5 * i)
              .add(U.t.mul(w))
              .add(i * 2.1)
          ).mul(k),
        b = fold(17, 0.05, 0.5)
          .add(fold(41, -0.083, 0.27))
          .add(fold(97, 0.13, 0.1))
          .mul(wave)
          .add(foot),
        h = max(e.sub(b), 0),
        rays = n(7.5 + 3 * i, 0.004, 1 - i)
          .mul(0.75)
          .add(n(19, -0.006, i).mul(0.45)),
        part = ss(0.32, 0.66, n(1.7, 0.0019 + i * 0.001, 1 - i)),
        a = ss(0, 0.007, e.sub(b))
          .mul(exp(h.div(-high)))
          .mul(rays.mul(rays).mul(1.7))
          .mul(part)
          .mul(k),
        c = mix(vec3(0.16, 1, 0.5), vec3(0.55, 0.2, 0.8), ss(0.008, 0.07, h));
      sum = sum.add(c.mul(a));
    }
    // (and the sky aglow behind them)
    sum = sum.add(
      vec3(0.05, 0.3, 0.16)
        .mul(ss(0.0, 0.05, e))
        .mul(ss(0.2, 0.06, e))
        .mul(0.32)
    );
    m.colorNode = sum
      .mul(ss(0, 0.1, uv().x))
      .mul(ss(1, 0.9, uv().x))
      .mul(U.aurora);
    aurora = add(new THREE.Mesh(g, m), -8);
  }
  function makeMeteor(T3) {
    const { uv, vec3, smoothstep: ss, mix, pow } = T3,
      m = additive(),
      x = uv().x,
      y = uv().y.sub(0.5).abs().mul(2),
      // (from its tail to its head; the head outruns the tail, then the tail comes after)
      on = ss(U.met.x, U.met.x.add(0.35), x).mul(ss(U.met.y.add(0.02), U.met.y, x));
    m.colorNode = mix(vec3(0.55, 0.75, 1), vec3(1, 1, 0.9), pow(x, 3))
      .mul(ss(x.mul(0.8).add(0.2), 0, y))
      .mul(on)
      .mul(U.met.z);
    streak = add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m), -7);
  }
  /* the rocket: its trail is a ribbon, a point of it for every height it has passed — how old that is says how wide it
     has grown and how far the wind has carried it */
  const PUSH = 5.2, // m/s²
    HIGH = 5200, // m
    WAY = 1100; // m it leans over by then
  function makeRocket(T3) {
    const {
        attribute,
        varying,
        vec2,
        vec3,
        vec4,
        min,
        max,
        sqrt,
        smoothstep: ss,
        texture,
        mix,
        exp,
        uv,
        float,
        sin,
      } = T3,
      N = 90,
      P = [],
      I = [];
    for (let i = 0; i <= N; i++) for (const s of [-1, 1]) P.push(Math.pow(i / N, 1.6), s, 0);
    for (let i = 0; i < N; i++) I.push(2 * i, 2 * i + 1, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 2);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    const p = attribute('position', 'vec3'),
      head = min(U.fly.mul(U.fly).mul(PUSH / 2), HIGH),
      h = min(p.x.mul(HIGH), head),
      age = max(U.fly.sub(sqrt(h.mul(2 / PUSH))), 0),
      wide = sqrt(age)
        .mul(9)
        .add(9)
        .add(ss(260, 0, h).mul(min(age, 14)).mul(5)),
      u = h.div(HIGH),
      gone = u.mul(u).mul(WAY),
      // (the wind is another at every height)
      wind = sin(h.mul(0.0021)).mul(0.6).add(0.7).mul(U.blow).mul(age),
      m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }),
      V = varying(vec4(h, age, p.y, u), 'vTrail');
    m.positionNode = vec3(gone.add(wind).add(p.y.mul(wide)), h, 0);
    const L = WEATHER.light(),
      n = texture(KIT.noise, vec2(V.z.mul(0.02).add(0.3), V.x.mul(0.00042)))
        .r.mul(0.6)
        .add(texture(KIT.noise, vec2(V.z.mul(0.05), V.x.mul(0.0013).add(V.y.mul(0.0015)))).g.mul(0.4)),
      near = exp(head.sub(V.x).div(-260)).mul(U.burn);
    m.colorNode = mix(mix(L.shade, L.lit, ss(-0.8, 0.9, V.z.mul(U.lee))), SKY.U.hor, 0.3)
      .mul(1.08)
      .add(vec3(1, 0.55, 0.22).mul(near.mul(1.3)))
      .add(vec3(0.05, 0.06, 0.09).mul(KIT.U.night));
    m.opacityNode = ss(1, 0.15, V.z.abs().add(n.sub(0.5).mul(1.3)))
      .mul(ss(150, 50, V.y))
      .mul(ss(0, 0.25, V.y).mul(0.9))
      .mul(float(1).sub(U.wane));
    trail = add(new THREE.Mesh(g, m), -4);
    const f = additive(),
      q = uv().sub(0.5).mul(2),
      r = q.length();
    f.colorNode = vec3(1, 0.62, 0.28)
      .mul(exp(r.mul(-4.5)).mul(0.9))
      .add(vec3(1, 0.93, 0.8).mul(exp(r.mul(r).mul(-420)).mul(5)))
      .mul(ss(1, 0.6, r))
      .mul(U.burn);
    flame = add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), f), -3);
  }
  /* what the ghost train is made of: the models' own shape and bones, but only their edges and a glimmer behind the
     panes are there */
  function makeGhost(T3) {
    const {
        attribute,
        vec3,
        floor,
        step: st,
        abs,
        float,
        normalize,
        normalWorld,
        cameraPosition,
        positionWorld,
        sin,
        dot,
        varying,
      } = T3,
      sample = KIT.mesh(INFRA.template('tail-lamp'), {}, 0),
      m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: true, fog: false }),
      kit = attribute('kit', 'vec4'),
      k = varying(kit.x.sub(floor(kit.x.div(16)).mul(16)), 'vGk'),
      pane = float(1).sub(st(0.5, abs(k.sub(KIND.glass)))),
      face = abs(dot(normalize(cameraPosition.sub(positionWorld)), normalWorld)),
      rim = float(1).sub(face).pow(1.6),
      waver = sin(positionWorld.y.mul(2.1).add(positionWorld.x.mul(0.23)).add(U.t.mul(1.7)))
        .mul(0.16)
        .add(0.92);
    m.positionNode = sample.material.positionNode;
    m.colorNode = vec3(0.42, 0.72, 0.8)
      .mul(rim.mul(0.75).add(0.2))
      .add(vec3(0.75, 0.95, 0.7).mul(pane).mul(0.5))
      .mul(waver);
    m.opacityNode = rim.mul(0.4).add(0.2).add(pane.mul(0.4)).mul(waver).mul(U.ghost);
    m.userData.shared = true;
    ghostly = m;
    // (compiled at the start, by one small thing that is never shown)
    sample.material = m;
    sample.castShadow = sample.receiveShadow = false;
    sample.userData.tpl = null;
    add(sample, 0);
  }

  function init(sc) {
    scene = sc;
    rnd = seeded(CFG.seed * 6203 + 11);
    const { uniform } = THREE.TSL;
    U = {
      t: uniform(0),
      stars: uniform(0),
      aurora: uniform(0),
      turn: uniform(0),
      met: uniform(new THREE.Vector3()), // tail, head (0 … 1 along it), brightness
      fly: uniform(0), // s since the launch
      blow: uniform(3),
      burn: uniform(0),
      wane: uniform(0),
      lee: uniform(1),
      ghost: uniform(0),
    };
    makeStars(THREE.TSL);
    makeAurora(THREE.TSL);
    makeMeteor(THREE.TSL);
    makeRocket(THREE.TSL);
    makeGhost(THREE.TSL);
    M.wait = 30 + rnd() * 120;
    F.wait = 60 + rnd() * 240;
    G.wait = 300 + rnd() * 1500;
  }

  /* ---------- the sky over the place and the hour ---------- */
  const m4 = new THREE.Matrix4();
  let place = { lat: 50, lon: 30, heading: 90, ms: 0 };
  function sky(ms, lat, lon, heading) {
    place = { lat, lon, heading, ms };
    if (!stars) return;
    // from the equator's frame to the scene's: +X the way we run, +Y up, +Z its right-hand side
    const d = ms / 86400000 + 2440587.5 - 2451545.0,
      a = ((18.697374558 + 24.06570982441908 * d) * 15 + lon) * RAD,
      la = lat * RAD,
      h = heading * RAD,
      up = [Math.cos(la) * Math.cos(a), Math.cos(la) * Math.sin(a), Math.sin(la)],
      no = [-Math.sin(la) * Math.cos(a), -Math.sin(la) * Math.sin(a), Math.cos(la)],
      ea = [-Math.sin(a), Math.cos(a), 0],
      x = no.map((v, i) => v * Math.cos(h) + ea[i] * Math.sin(h)),
      z = no.map((v, i) => ea[i] * Math.cos(h) - v * Math.sin(h));
    m4.set(x[0], x[1], x[2], 0, up[0], up[1], up[2], 0, z[0], z[1], z[2], 0, 0, 0, 0, 1);
  }
  /* the magnetic latitude: how far from the pole of the needle's north (80.7° N, 72.7° W) */
  const magnetic = (lat, lon) =>
    90 -
    Math.acos(
      clamp(
        Math.sin(lat * RAD) * Math.sin(80.7 * RAD) +
          Math.cos(lat * RAD) * Math.cos(80.7 * RAD) * Math.cos((lon + 72.7) * RAD),
        -1,
        1
      )
    ) /
      RAD;
  /* how strong the lights are there and then, 0 … 1: `away` is what the camera sees of the way to the pole */
  function lights(ms, lat, lon, heading) {
    const m = magnetic(lat, lon),
      a = Math.abs(m),
      // (what the sun does lasts for hours; a great storm once in thirty nights or so)
      k = Math.floor(ms / (3 * 3600e3)),
      u = seeded((k * 2654435761) >>> 0)(),
      storm = seeded((Math.floor(ms / 864e5) * 40503 + 7) >>> 0)() < 0.035,
      oval = smoothstep(56, 64, a) * (u < 0.62 ? 0.35 + 1.05 * u : 0.12),
      far = storm ? smoothstep(44, 54, a) * 0.8 : 0,
      // (the camera looks over the train's left side)
      toPole = Math.sin(heading * RAD) * Math.sign(m || 1),
      seen = lerp(smoothstep(-0.15, 0.45, toPole), 1, smoothstep(63, 67, a));
    return Math.min(1, Math.max(oval, far) * seen);
  }

  /* ---------- the step ---------- */
  function update(dt, cam) {
    const W = WEATHER.cur,
      el = SKY.state.el,
      open = (1 - smoothstep(0.3, 0.8, W.cover)) * (1 - smoothstep(0.1, 0.5, W.fog)) * (1 - 0.8 * W.dust);
    U.t.value = T % 4096;
    clear = (1 - smoothstep(-13, -6, el)) * open;
    U.stars.value = clear;
    stars.visible = clear > 0.01;
    if (stars.visible) {
      stars.matrix.copy(m4).setPosition(cam.position);
      stars.matrixWorldNeedsUpdate = true;
    }
    // the lights
    want = one === 'aurora' || asked === 'aurora' ? 1 : lights(place.ms, place.lat, place.lon, place.heading);
    want *= clear;
    glow += (want - glow) * (T < 3 ? 1 : 1 - Math.exp(-dt / 15));
    U.aurora.value = glow * (0.85 + 0.15 * Math.sin(T * 0.21));
    U.turn.value = -place.heading / 114.6; // (the piece of the cylinder is two radians)
    aurora.visible = glow > 0.02;
    if (aurora.visible) {
      aurora.position.copy(cam.position);
      aurora.position.y += R * 0.17;
    }
    meteor(dt, cam);
    rocket(dt, cam, open);
    ghost(dt, cam);
    text =
      F.on && F.t > 3 && F.t < 60
        ? `A launch from ${F.name}`
        : glow > 0.3
          ? (place.lat > 0 ? 'Northern' : 'Southern') + ' lights'
          : '';
  }

  /* ----- a meteor ----- */
  /* the share of the year's day the two great showers are near: 0 … 1 */
  const shower = ms => {
    const d = new Date(ms),
      n = (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
    return n === 812 || n === 813 || n === 1213 || n === 1214
      ? 1
      : (n > 808 && n < 817) || (n > 1210 && n < 1217)
        ? 0.5
        : 0;
  };
  const _t = new THREE.Vector3(),
    _s = new THREE.Vector3(),
    _n = new THREE.Vector3(),
    _b = new THREE.Matrix4();
  function meteor(dt, cam) {
    if (!M.on) {
      if (clear < 0.5 && asked !== 'meteor') return;
      if ((M.wait -= dt) > 0) return;
      const great = rnd() < 0.09,
        w = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect),
        a = (rnd() * 1.5 - 0.75) * w,
        e = 0.05 + rnd() * 0.05,
        fall = 0.25 + rnd() * 0.6,
        side = rnd() < 0.5 ? 1 : -1,
        l = (great ? 0.07 : 0.035) + rnd() * 0.03,
        D = R * 0.9;
      Object.assign(M, { on: true, t: 0, long: (great ? 1.1 : 0.55) + rnd() * 0.4, k: great ? 3.2 : 1.1 + rnd() });
      // (a plane that faces the camera, its x along the way it falls)
      _n.set(-Math.sin(a) * Math.cos(e), -Math.sin(e), Math.cos(a) * Math.cos(e));
      _t.set(side * Math.cos(fall), -Math.sin(fall), 0);
      _t.addScaledVector(_n, -_t.dot(_n)).normalize();
      _s.crossVectors(_n, _t);
      _b.makeBasis(_t, _s, _n);
      streak.quaternion.setFromRotationMatrix(_b);
      M.at = _n.clone().multiplyScalar(-D);
      streak.scale.set(l * D, (great ? 0.0034 : 0.0018) * D, 1);
      count.meteor = (count.meteor || 0) + 1;
      if (asked === 'meteor') asked = '';
      const s = shower(place.ms);
      M.wait = one === 'meteor' ? 3 : lerp(lerp(110, 25, s), lerp(420, 80, s), rnd());
    }
    M.t += dt;
    const u = M.t / M.long;
    U.met.value.set(Math.max(0, u - 0.45) * 1.7, Math.min(1, u * 1.35), M.k * (1 - smoothstep(0.75, 1.2, u)));
    streak.position.copy(M.at).add(cam.position);
    streak.visible = true;
    if (u >= 1.2) M.on = streak.visible = false;
  }

  /* ----- a launch ----- */
  const site = (lat, lon) =>
    SITES.map(s => [s, WORLD.gcKm(s[1], s[2], lat, lon)])
      .filter(q => q[1] < NEAR)
      .sort((a, b) => a[1] - b[1])[0]?.[0] || null;
  function rocket(dt, cam, open) {
    if (!F.on) {
      const now = asked === 'rocket' || (one === 'rocket' && F.wait > 9 && !count.rocket);
      if (now) F.wait = Math.min(F.wait, one ? 8 : 0);
      if ((F.wait -= dt) > 0) return;
      const s = site(place.lat, place.lon) || (now || one === 'rocket' ? SITES[0] : null);
      // (nor behind the houses of a town: nobody would see it)
      const town = LINE.places.some(p => !p.border && Math.abs(p.x - TRAIN.st.x) < p.half + 260);
      if (!s || ((open < 0.45 || town) && asked !== 'rocket')) return void (F.wait = 30);
      const z = -13000,
        half = (cam.position.z - z) * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect,
        cx = cam.position.x + ORIGIN.x;
      // (where the land's edge is lowest)
      let best = null;
      for (let i = 0; i < 7; i++) {
        const x = cx + half * (rnd() * 1.1 - 0.55),
          y = LAND.height(x, z);
        if (!best || y < best.y) best = { x, y };
      }
      Object.assign(F, { on: true, t: 0, name: s[0], z, x: best.x, y: best.y - 20 });
      U.blow.value = (2 + WEATHER.cur.wind * 3) * (rnd() < 0.5 ? 1 : -1);
      U.lee.value = SKY.sun.x < 0 ? -1 : 1;
      count.rocket = (count.rocket || 0) + 1;
      if (asked === 'rocket') asked = '';
      F.wait = 900 + rnd() * 1800;
    }
    F.t += dt;
    const h = 0.5 * PUSH * F.t * F.t,
      up = Math.min(h, HIGH) / HIGH,
      night = KIT.U.night.value;
    U.fly.value = F.t;
    U.burn.value = smoothstep(0, 1.2, F.t) * (h < HIGH ? 1 : 0) * (0.93 + 0.07 * Math.sin(F.t * 31));
    U.wane.value = smoothstep(120, 170, F.t);
    trail.visible = F.t > 0.3;
    trail.position.set(F.x - ORIGIN.x, F.y, F.z);
    flame.visible = h < HIGH;
    flame.scale.setScalar(lerp(620, 1500, night));
    flame.position.set(F.x - ORIGIN.x + up * up * WAY, F.y + h - 20, F.z + 30);
    if (F.t > 172) F.on = trail.visible = flame.visible = false;
  }

  /* ----- the ghost train ----- */
  const GZ = -37, // m: where it runs, over the fields
    LONG = 46; // s it is seen for
  const hour = () => (((place.ms / 3600e3 + place.lon / 15) % 24) + 24) % 24;
  const lonely = x =>
    !LINE.places.some(p => x + 1900 > p.x - p.half && x - 500 < p.x + p.half) && !STRAIT.over(x - 500, x + 1900);
  function ghost(dt, cam) {
    if (!G.on) {
      const now = asked === 'ghost' || (one === 'ghost' && !count.ghost);
      if (!now) {
        const h = hour();
        if (!(h > 23.4 || h < 4) || KIT.U.night.value < 0.9 || TRAIN.st.v < 10) return;
        if ((G.wait -= dt) > 0) return;
      }
      if (!lonely(TRAIN.st.x) || TRAIN.st.v < 10) return void (G.wait = Math.max(G.wait, 20));
      if (!G.job) {
        const seed = Math.floor(rnd() * 1e6),
          theme = RAILS.themeOf(WORLD.countryAt(JOURNEY.route, JOURNEY.st.km)),
          rail = { wire: false, theme, gauge: 1435 };
        G.job = {
          seed,
          gauge: 1435,
          list: RAILS.dress(CONSIST.list({ theme, preset: 'night', cars: 7 }, seed), rail, { seed }),
        };
      }
      if (!G.job.train && !TRAFFIC.make(G.job)) return;
      const t = (G.train = G.job.train);
      G.job = null;
      for (const v of t.vehicles)
        v.mesh.traverse(o => {
          if (!o.isMesh) return;
          o.material = ghostly;
          o.castShadow = o.receiveShadow = false;
          o.renderOrder = 5;
          // (no lamp of it shines, nothing smokes)
          o.userData.tpl = null;
        });
      if (t.lamp) t.lamp.visible = false;
      const half = (cam.position.z - GZ) * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect;
      Object.assign(G, { on: true, t: 0, k: 0, x: cam.position.x + ORIGIN.x - half * 0.85, v: 4.4 });
      scene.add(t.group);
      count.ghost = (count.ghost || 0) + 1;
      if (asked === 'ghost') asked = '';
      G.wait = 1500 + rnd() * 3000;
    }
    G.t += dt;
    G.x += (TRAIN.st.v + G.v) * dt;
    // (it is there, and then it is not: also when there is a town, or our train slows down)
    if (G.t < LONG - 7 && (!lonely(TRAIN.st.x) || TRAIN.st.v < 6)) G.t = LONG - 7;
    U.ghost.value = smoothstep(0, 7, G.t) * (1 - smoothstep(LONG - 7, LONG, G.t));
    G.train.group.position.set(G.x - ORIGIN.x, 0, GZ);
    for (const v of G.train.vehicles) {
      const x = G.x + v.mesh.position.x,
        h = (LAND.height(x - 9, GZ) + LAND.height(x, GZ) + LAND.height(x + 9, GZ)) / 3;
      v.mesh.position.y = Math.max(h, WATER.LEVEL) + 0.75 + 0.12 * Math.sin(G.t * 0.8 + x * 0.02);
    }
    if (G.t >= LONG) lay();
  }
  function lay() {
    if (G.train) {
      scene.remove(G.train.group);
      G.train.dispose();
    }
    G.train = null;
    G.on = false;
    U.ghost.value = 0;
  }

  function reset() {
    lay();
    if (G.job && G.job.train) G.job.train.dispose();
    G.job = null;
    M.on = F.on = false;
    streak.visible = trail.visible = flame.visible = false;
    glow = 0;
    asked = '';
  }
  return {
    SITES,
    init,
    update,
    reset,
    sky,
    lights,
    magnetic,
    site,
    count,
    get U() {
      return U;
    },
    ask(kind) {
      asked = kind;
      if (kind === 'meteor') M.wait = 0;
    },
    text: () => text,
    /* what of them is to be seen now (js/main.js: into the log) */
    seen: () => ({ aurora: glow > 0.3, rocket: F.on && F.t > 3 && F.t < 60, meteor: M.on && M.t > 0.2 }),
    get clear() {
      return clear;
    },
    /* how bright the northern lights are, 0 … 1 (js/sky.js: they light the snow a little) */
    get glow() {
      return glow;
    },
    get parts() {
      return { stars, aurora, streak, trail, flame, meteor: M, rocket: F, ghost: G };
    },
  };
})();
