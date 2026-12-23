'use strict';
/* The water of the land (stage 5, part 2): the rivers the line crosses, on bridges, and the sea or a lake beside it.
   One level for all of it, `LEVEL` under the formation — lower than any land js/land.js draws by itself —, so that
   a sheet of water lies under everything and is seen where the land is cut down to it: `cut(x, z, h, P)` is what
   js/land.js asks of every height.
   - **Rivers**: the real ones (js/data/water.js: the lines' crossings with Natural Earth's rivers, by name and
     width) laid at their km like a city — but never in a town: what flows through one is crossed at its edge, where
     the bridge has room —, and small streams without a name, by chance, the more the wetter the land. A river is laid
     `AHEAD` of the train: the land's cut, the bridge (a row of js/infra-bridge.js's spans between two abutments, by
     the river's width), its boats. A stretch of country with a river in it is wild and has no road.
   - **The shore**: how much of the country beside the line is water there (`P.wet`) → how far off it lies: 100 m
     where the line runs along it, over the horizon where there is none; never nearer than a town or its fields are
     deep. `P.shut`: a lake, a fjord — another shore, the mountains behind it.
   Its colour is the sky's by the angle one looks at it and its own under that; in a hard winter rivers and lakes are
   ice. */
const WATER = (() => {
  const LEVEL = -9, // m under the formation
    BED = -12.5,
    AHEAD = 4200, // m ahead of the train a river is laid: before the country's stretches are
    SEEN = 1900, // … and never nearer to the camera than this: the land there is built
    TOWN = 260, // m between a town's edge and a river's bank
    APART = 700, // m between two rivers
    HILL = 330, // … and from a hill with a tunnel through it (js/tube.js)
    STEP = 400; // m: a stream or none in each (js/country.js's stretches)
  const rivers = [],
    boats = [],
    done = new Set(); // the real ones of this route that were laid or left out
  let scene,
    of = null,
    looked = -1,
    near = null,
    wide = null,
    U = null;

  /* ---------- the land's cut ---------- */
  const NONE = 17000;
  /* how far from the line the water begins at x (a place's depth is kept clear of it: `LAND.zones`) */
  function shoreAt(x, P) {
    // (a lake is a narrow thing: as much of it stands nearer)
    const s = smoothstep(0.1, 0.45, P.wet * (1 + 0.45 * P.shut));
    if (s <= 0) return NONE;
    let d = 105 * Math.pow(NONE / 105, Math.pow(1 - s, 1.5));
    d *= 0.75 + 0.9 * LAND.noise(x / 760, 3.5, 81) + 0.35 * LAND.noise(x / 170, 7.5, 82);
    for (const q of LAND.zones) {
      if (x < q.x0 - 300 || x > q.x1 + 300 || q.depth + 90 < d) continue;
      d = lerp(d, q.depth + 90, smoothstep(q.x0 - 300, q.x0, x) * (1 - smoothstep(q.x1, q.x1 + 300, x)));
    }
    return d;
  }
  /* how open the country is toward the water: 1 inland, less where it is to be seen through the trees */
  const open = P => 1 - 0.75 * smoothstep(0.12, 0.35, P.wet);
  /* where the middle of a river is at z: straight under its bridge, then winding away */
  const midOf = (r, z) => {
    const d = Math.abs(z),
      k = smoothstep(45, 700, d);
    return r.x + k * r.bend * Math.sin((z - r.phase) / r.wind) + (z < 0 ? 1 : -1) * r.lean * Math.max(0, d - 45);
  };
  /* the height h of the land at x, z → with the water's bed and banks cut into it */
  function cut(x, z, h, P) {
    for (const r of rivers) {
      if (z < -2700 || Math.abs(x - r.x) > r.reach) continue;
      const d = Math.abs(z),
        bank = r.bank + 0.22 * Math.max(0, d - 40),
        t = Math.abs(x - midOf(r, z)) - r.w / 2;
      if (t >= bank) continue;
      let g;
      if (t <= 0) g = Math.max(BED, LEVEL + t * 0.5 - 0.4);
      else {
        const u = t / bank;
        g = lerp(LEVEL - 0.4, h, d < 60 ? Math.pow(u, 1.6) : u * u * (3 - 2 * u));
        // (under the bridge it falls off at once: the wall of the abutment stands in it)
        if (d < 14 && t < bank - 1) g = Math.min(g, -3.2);
      }
      h = Math.min(h, g);
    }
    if (P.wet > 0.1 && z < -80) {
      const s = shoreAt(x, P),
        t = -z - s;
      if (t > 0) {
        let c = smoothstep(0, 75, t);
        const far = -z;
        const shut = smoothstep(0.35, 0.65, P.shut);
        if (shut > 0) {
          // the other shore: a lake's, a fjord's
          // (between walls it is narrow)
          const w = lerp(1100, 520, P.steep) + lerp(2600, 900, P.steep) * LAND.noise(x / 2600, 9.5, 83);
          c *= 1 - shut * smoothstep(w, w + 260, t);
        } else if (far > 4000 && far < 13000)
          // a cape, an island far out, now and then; the horizon itself is free
          c *=
            1 -
            smoothstep(0.84, 0.92, LAND.noise(x / 3400, z / 2100, 84)) *
              smoothstep(4000, 5500, far) *
              (1 - smoothstep(10500, 12500, far));
        if (c > 0) h = lerp(h, BED - 14 * smoothstep(1500, 4000, far), c);
      }
    }
    return h;
  }
  /* a river (its banks too) between xa and xb, or null */
  const over = (xa, xb) => rivers.find(r => xa < r.x1 && xb > r.x0) || null;

  /* ---------- the bridge ---------- */
  /* the spans for a river w metres wide: [name, variant, m] by chance u, and by what goes over so wide a one */
  function spansFor(w, u) {
    const pick = l => l[Math.floor(u * l.length)];
    if (w < 20)
      return pick([
        ['bridge-girder', 'deck', 30],
        ['bridge-girder', 'through', 30],
        ['bridge-viaduct', 'beam', 30],
        ['bridge-arch', 'stone', 20],
        ['bridge-arch', 'brick', 20],
      ]);
    if (w < 60)
      return pick([
        ['bridge-arch', 'stone', 20],
        ['bridge-truss', 'warren', 80],
        ['bridge-girder', 'through', 30],
        ['bridge-viaduct', 'beam', 30],
        ['bridge-truss', 'arch', 80],
        ['bridge-arch', 'brick', 20],
      ]);
    if (w < 170)
      return pick([
        ['bridge-truss', 'parker', 80],
        ['bridge-viaduct', 'box', 40],
        ['bridge-truss', 'warren', 80],
        ['bridge-arch', 'stone', 20],
        ['bridge-truss', 'arch', 80],
        ['bridge-girder', 'deck', 30],
      ]);
    return pick([
      ['bridge-truss', 'parker', 80],
      ['bridge-truss', 'warren', 80],
      ['bridge-sea', 'span', 60],
      ['bridge-truss', 'arch', 80],
      ['bridge-viaduct', 'box', 40],
      ['bridge-truss', 'parker', 80],
    ]);
  }
  function lay(x, w, name, seed, own = null) {
    const rnd = seeded(seed),
      [span, variant, len] = own ? own.span : spansFor(w, rnd()),
      n = Math.max(1, Math.ceil((w + 22) / len)),
      L = n * len;
    if (own) x = own.x0 + 6 + L / 2;
    // (the bridge's ends on the land's grid)
    const x0 = Math.round((x - L / 2) / 4) * 4,
      mid = x0 + L / 2,
      small = w < 20,
      r = {
        name,
        seed,
        w: Math.min(w, L - 16),
        x: mid,
        x0: x0 - 6,
        x1: x0 + L + 6,
        L,
        n,
        span,
        variant,
        len,
        bend: (small ? 26 : 45 + w * 0.25) * (0.6 + 0.6 * rnd()),
        wind: (small ? 90 : 260 + w) * (0.8 + 0.5 * rnd()),
        lean: (rnd() - 0.5) * 0.5,
        phase: rnd() * 400,
        steel: rnd(),
        own: own && own.of,
        group: null,
        units: [],
        built: 0,
      };
    r.bank = (L - r.w) / 2;
    r.reach = r.w / 2 + r.bank + 0.22 * 2700 + r.bend + Math.abs(r.lean) * 2700;
    rivers.push(r);
    LAND.relay(r.x - r.w / 2 - 700, r.x + r.w / 2 + 700);
    COUNTRY.relay(r.x0 - 10, r.x1 + 10);
    return r;
  }
  /* The river a border runs along (js/border.js): laid with its post, part of that place's own ground, let go with it —
     nobody else's to move or clear. Its bridge begins at x0 (an abutment, then the valley); at most ROOM m of it, so that
     it ends where the post's ground does */
  const ROOM = 92;
  function along(of, x0, w, name, seed) {
    // (so wide that a truss of 80 m still spans it: a Mekong is no wider here)
    w = Math.min(w, ROOM - 34);
    const fits = [1, 2, 3, 4, 5]
      .map(k => spansFor(w, (k - 0.5) / 5))
      .filter(s => Math.ceil((w + 22) / s[2]) * s[2] <= ROOM);
    return lay(0, w, name, seed, { of, x0: Math.ceil(x0 / 4) * 4, span: fits[seed % fits.length] });
  }
  /* where its near bank begins at z: x in the scene */
  const bankOf = (r, z) => midOf(r, z) - r.w / 2 - r.bank - 0.22 * Math.max(0, Math.abs(z) - 40);
  /* what the bridge is made of, from its west end: [name, variant, middle, turned round] */
  function parts(r) {
    const stone = r.span === 'bridge-arch' || r.span === 'bridge-girder',
      end = stone ? 'stone' : 'concrete',
      a = r.x0 + 6,
      out = [['bridge-abutment', end, a - 3, false]];
    for (let i = 0; i < r.n; i++) out.push([r.span, r.variant, a + (i + 0.5) * r.len, false]);
    out.push(['bridge-abutment', end, a + r.L + 3, true]);
    return out;
  }
  /* one unit a step (its template may have to be made first) */
  function buildOne(r) {
    const list = parts(r);
    if (r.built >= list.length) return false;
    if (!r.group) {
      r.group = new THREE.Group();
      r.group.position.x = r.x - ORIGIN.x;
      scene.add(r.group);
    }
    const [name, variant, x, turned] = list[r.built],
      lv = Object.keys(INFRA.DEFS[name].liveries || {}),
      u = INFRA.make(name, { variant, livery: lv[Math.floor(r.steel * lv.length)], seed: r.steel });
    u.st = { depth: -BED };
    if (name === 'bridge-abutment') u.st.seat = INFRA.template(r.span, r.variant).meta.seat ?? INFRA.DEFS[r.span].seat;
    else if (r.built === 1) u.st.pier = 0;
    u.set(u.st);
    u.mesh.position.x = x - r.x;
    u.mesh.rotation.y = turned ? Math.PI : 0;
    r.group.add(u.mesh);
    r.units.push(u);
    r.built++;
    if (r.built === list.length) SKY.fresh();
    return true;
  }
  function drop(r) {
    if (r.group) {
      scene.remove(r.group);
      for (const u of r.units) forget(u.mesh);
    }
    rivers.splice(rivers.indexOf(r), 1);
  }

  /* ---------- which rivers, and where ---------- */
  const hash = (a, b) => {
    let h = (Math.imul(a ^ 0x2f6e2b1, 0x9e3779b1) ^ Math.imul(b + 0x51ed, 0x85ebca6b)) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
    return (h ^ (h >>> 12)) >>> 0;
  };
  /* x, or the nearest edge of the town it falls into, clear of other rivers; null: no room for it yet, or at all */
  function room(x, half, towns, min) {
    for (let i = 0; i < 4; i++) {
      const t = towns.find(t => Math.abs(x - t.x) < t.half + half + TOWN);
      if (t) {
        const [a, b] = [t.x - t.half - half - TOWN - 5, t.x + t.half + half + TOWN + 5];
        x = a > min && x - a < b - x ? a : b;
        continue;
      }
      const r =
        rivers.find(r => Math.abs(x - r.x) < half + r.L / 2 + APART) ||
        TUBE.hills.find(r => Math.abs(x - r.x) < half + r.L / 2 + HILL);
      if (!r) return x;
      x = r.x + half + r.L / 2 + (r.kind === 'hill' ? HILL : APART) + 5;
    }
    return null;
  }
  let nextK = null;
  /* the way is another from the city `x` on ({ km, x: where it lies }): the rivers before it are the same ones */
  function joined(old, r, x) {
    if (of !== old) return;
    of = r;
    for (const i of [...done]) if (old.rivers[i].km > x.km) done.delete(i);
    // (one that was laid beyond it, out of sight: it is not on this way)
    const cx = CAM.view.position.x + ORIGIN.x;
    for (const q of [...rivers]) if (q.name && q.x > x.x && q.x - q.L / 2 > cx + 2600) drop(q);
  }
  function plan(cx) {
    const r = JOURNEY.route,
      js = JOURNEY.st;
    if (!r) return;
    if (of !== r) {
      of = r;
      done.clear();
      nextK = null;
    }
    const x0 = TRAIN.st.x,
      towns = LINE.towns(AHEAD + 2000),
      min = Math.max(cx, x0) + SEEN,
      max = x0 + AHEAD;
    if (js.phase === 'run' || js.phase === 'dwell')
      for (let i = 0; i < r.rivers.length; i++) {
        const q = r.rivers[i];
        if (done.has(i)) continue;
        // (a border runs along it: it is laid with the post)
        if (BORDER.takes(q)) {
          done.add(i);
          continue;
        }
        const d = LINE.metres(q.km - js.km);
        if (d > AHEAD + 14000) break;
        // (behind the train, or in the town it is just leaving: that one is crossed at the town's edge)
        if (d < 0 && !towns.some(t => Math.abs(x0 + d - t.x) < t.half + TOWN && t.x + t.half > x0)) {
          done.add(i);
          continue;
        }
        const w = DATA_WATER.width[q.river],
          at = Math.max(min + w, x0 + d);
        // (none in a strait; beyond one whose far shore is not laid yet: later)
        const sea = STRAIT.sea(at - w - TOWN, at + w + TOWN);
        if (sea && sea.x1 === Infinity) continue;
        const x = sea ? null : room(at, w / 2 + 40, towns, min);
        if (x === null) {
          done.add(i);
          continue;
        }
        if (x > max) continue;
        done.add(i);
        lay(x, w, DATA_WATER.names[q.river], hash(q.river, Math.round(q.km)));
      }
    // the streams
    const last = Math.floor(max / STEP);
    if (nextK === null) nextK = Math.ceil(min / STEP);
    for (; nextK < last; nextK++) {
      const x = (nextK + 0.5) * STEP,
        rnd = seeded(hash(nextK, (js.from * 31 + js.to * 7 + CFG.seed) | 0)),
        P = CLIME.at(x),
        p = 0.13 * clamp(1.05 - 1.3 * P.bare - 0.3 * P.S.dry, 0.04, 1) * (0.7 + 0.5 * smoothstep(100, 700, P.near));
      if (rnd() > p || x < min || STRAIT.over(x - 300, x + 300)) continue;
      const w = rnd() < 0.7 ? 7 + rnd() * 9 : 20 + rnd() * 30;
      if (room(x, w, towns, min) === x) lay(x, w, '', hash(nextK, 77));
    }
  }

  /* ---------- boats ---------- */
  const FLEET = [
    // name, variant, m/s, from … to m off the shore, how often
    ['boat-small', 'sail', 2.4, 60, 900, 3],
    ['boat-small', 'motor', 6, 40, 500, 1.4],
    ['boat-fishing', '', 3.2, 90, 1300, 2.4],
    ['boat-ship', '', 5, 900, 3200, 1.6],
  ];
  const AFLOAT = 7; // at a time
  let cell = null;
  const free = P => P.S.frost < 0.5;
  function launch(name, variant, x, z, dir, along, v, rnd) {
    const lv = Object.keys(INFRA.DEFS[name].liveries || {}),
      u = INFRA.make(name, { variant, livery: lv[Math.floor(rnd() * lv.length)], seed: rnd() });
    u.mesh.castShadow = false;
    // (its bow is at +x)
    u.mesh.rotation.y = along ? (dir > 0 ? 0 : Math.PI) : dir > 0 ? -Math.PI / 2 : Math.PI / 2;
    scene.add(u.mesh);
    boats.push({ u, x, z, vx: along ? dir * v : 0, vz: along ? 0 : dir * v, rock: rnd() * 6 });
  }
  function sail(dt, cx) {
    for (const b of [...boats]) {
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      const t = T * 0.9 + b.rock;
      b.u.mesh.position.set(b.x - ORIGIN.x, LEVEL + 0.07 * Math.sin(t), b.z);
      b.u.mesh.rotation.x = 0.02 * Math.sin(t * 0.8);
      if (b.x < cx - 700 - 0.42 * Math.abs(b.z) || b.z > -14) {
        scene.remove(b.u.mesh);
        forget(b.u.mesh);
        boats.splice(boats.indexOf(b), 1);
      }
    }
    // one looked for in every 260 m along the shore, as it comes into reach
    const k = Math.floor((cx + 1900) / 260);
    if (cell === null || k < cell - 1) cell = k - 12;
    if (cell >= k) return;
    cell++;
    const x = cell * 260,
      P = CLIME.at(x);
    const strait = STRAIT.sea(x - 500, x + 500);
    if ((P.wet < 0.3 && !strait) || !free(P) || boats.length >= AFLOAT) return;
    const rnd = seeded(hash(cell, 1213));
    if (rnd() > 0.5) return;
    let v = rnd() * FLEET.reduce((a, f) => a + f[5], 0);
    const f = FLEET.find(q => (v -= q[5]) < 0) || FLEET[0],
      z = (strait ? 0 : shoreAt(x, P)) + 80 + f[3] + (f[4] - f[3]) * rnd() * rnd();
    if (LAND.height(x, -z, P) > LEVEL - 1.5) return;
    launch(f[0], f[1], x, -z, rnd() < 0.5 ? 1 : -1, true, f[2] * (0.8 + 0.4 * rnd()), rnd);
  }
  /* on a wide river: a barge under way, a boat or two at anchor */
  function man(r) {
    r.manned = true;
    if (r.w < 60 || !free(CLIME.at(r.x))) return;
    const rnd = seeded(r.seed + 9),
      put = (name, variant, z, side, v) =>
        launch(name, variant, midOf(r, z) + side * r.w * 0.5, z, rnd() < 0.5 ? 1 : -1, false, v, rnd);
    if (r.w >= 120 && rnd() < 0.75) {
      const v = 'coal sand empty'.split(' ')[Math.floor(rnd() * 3)];
      put('boat-barge', v, -260 - rnd() * 300, 0.25, 0);
      if (rnd() < 0.5) put('boat-barge', 'tug', -150 - rnd() * 100, -0.3, 0);
    }
    for (let i = 0; i < 2; i++)
      if (rnd() < 0.6) put('boat-small', rnd() < 0.5 ? 'row' : 'motor', -45 - rnd() * 160, i ? 0.32 : -0.36, 0);
  }

  /* ---------- the sheets ---------- */
  function material() {
    const T3 = THREE.TSL,
      { uniform, vec3, float, positionWorld, cameraPosition, normalize, mix, pow, max, dot, sin, fwidth } = T3,
      soft = T3.smoothstep,
      cl = T3.clamp;
    U = {
      body: uniform(new THREE.Color()),
      ice: uniform(0),
      swept: uniform(0), // how much of the ice is bare: little snow falls on it
      light: uniform(new THREE.Color()),
    };
    const x = positionWorld.x,
      z = positionWorld.z,
      t = KIT.U.time,
      foot = max(fwidth(x), fwidth(z)),
      sx = float(0).toVar(),
      sz = float(0).toVar();
    // ripples: a few waves of their own lengths and ways, each gone where it is finer than a pixel. (Their lengths
    // along x go into OX whole times: nothing jumps when the origin moves)
    // prettier-ignore
    const WAVES = [[40, 0.9, 0.035, 0.5], [97, -1.7, 0.045, 0.9], [211, 2.3, 0.05, 1.5], [390, -4.1, 0.05, 2.1], [730, 5.2, 0.04, 2.9]];
    const mat = new THREE.MeshBasicNodeMaterial();
    mat.colorNode = T3.Fn(() => {
      const gusts = t =>
          sin(x.mul((7 * TAU) / OX).add(z.mul(0.011)))
            .mul(
              sin(
                z
                  .mul(0.017)
                  .sub(x.mul((13 * TAU) / OX))
                  .add(t)
              )
            )
            .mul(0.35)
            .add(0.75),
        wind = gusts(t.mul(0.05));
      for (const [n, kz, a, w] of WAVES) {
        const kx = (n * TAU) / OX,
          k = Math.hypot(kx, kz),
          ph = x
            .mul(kx)
            .add(z.mul(kz))
            .add(t.mul(w))
            .add(sin(z.mul(kz * 0.31).add(x.mul(((n % 17) * TAU) / OX))).mul(1.4)),
          s = T3.cos(ph)
            .mul(a)
            .mul(wind)
            .mul(soft(0.35, 1.2, foot.mul(k)).oneMinus());
        sx.addAssign(s.mul(kx / k));
        sz.addAssign(s.mul(kz / k));
      }
      const n = normalize(vec3(sx.negate(), 1, sz.negate())),
        v = normalize(cameraPosition.sub(positionWorld)),
        up = max(dot(n, v), 0),
        // (rough water never mirrors wholly, however low one looks at it)
        f = pow(up.oneMinus(), 5).mul(0.78).add(0.03),
        r = n.mul(up.mul(2)).sub(v),
        sky = mix(SKY.U.hor, SKY.U.zen, pow(cl(r.y.add(0.08), 0, 1), float(0.45))),
        s = max(dot(normalize(vec3(r.x, max(r.y, 0.02), r.z)), SKY.U.dir), 0),
        glint = pow(s, float(420))
          .mul(2.6)
          .add(pow(s, float(40)).mul(0.22))
          .mul(SKY.U.glow),
        // (lamps over it: streaks of their light on the ripples)
        lamps = LAMPS.shine(positionWorld, n, v, 60),
        open = mix(U.body, sky, f.mul(wind.mul(0.25).add(0.8)))
          .add(SKY.U.sun.mul(glint))
          .add(lamps.s.mul(1.3))
          .add(lamps.d.mul(U.body).mul(1.5)),
        // ice: snow on it, blown off in streaks — wide ones where the winter is dry (Baikal's blue ice)
        bare = soft(mix(0.72, 0.3, U.swept), mix(0.95, 0.75, U.swept), gusts(float(0))).mul(U.swept.mul(0.4).add(0.6)),
        ice = U.light
          .mul(mix(vec3(0.8, 0.85, 0.9), mix(vec3(0.5, 0.62, 0.7), vec3(0.3, 0.5, 0.6), U.swept), bare))
          .add(lamps.d.mul(0.6));
      return mix(open, ice, U.ice);
    })();
    return mat;
  }
  const TAU = Math.PI * 2,
    OX = 2000; // = ORIGIN.STEP: what the ripples repeat in
  function init(sc) {
    scene = sc;
    const mat = material(),
      sheet = (hx, z0, z1) => {
        const g = new THREE.PlaneGeometry(2 * hx, z1 - z0, 1, 1);
        g.rotateX(-Math.PI / 2);
        g.translate(0, LEVEL, (z0 + z1) / 2);
        const m = new THREE.Mesh(g, mat);
        m.frustumCulled = false;
        m.visible = false;
        // (after the land: most of it lies under that)
        m.renderOrder = 5;
        scene.add(m);
        return m;
      };
    near = sheet(3500, -2900, 170);
    wide = sheet(26000, -34000, -2900);
  }
  /* its own colour: a sea's blue, a lake's green, a river's brown */
  const DEEP = { sea: BIOME.hex(0x1f5068), lake: BIOME.hex(0x2a5c60), river: BIOME.hex(0x3e5648) };
  let frozen = -1,
    flat = false; // is there any near water
  function light(P, dt) {
    const strait = STRAIT.sea(TRAIN.st.x - 400, TRAIN.st.x + 700),
      sea = strait ? 1 : smoothstep(0.1, 0.4, P.wet),
      shut = strait ? 0 : P.shut,
      day = lerp(0.05, 1, SKY.state.day),
      c = [0, 1, 2].map(i => lerp(DEEP.river[i], lerp(DEEP.sea[i], DEEP.lake[i], shut), sea) * day);
    U.body.value.setRGB(c[0], c[1], c[2]);
    // (what snow is lit by: the sky and the sun on level ground)
    const L = SKY.P,
      sun = 0.62 * smoothstep(-1, 20, SKY.state.el);
    U.light.value.setRGB(
      ...['r', 'g', 'b'].map(k => L.sky[k] * lerp(0.35, 0.42, SKY.state.day) * lerp(0.6, 1, day) + L.sun[k] * sun)
    );
    // the sea stays open but in the far north
    const cold = smoothstep(0.3, 0.8, P.S.frost),
      ice = cold * (!strait && (P.shut > 0.5 || P.wet < 0.1) ? 1 : smoothstep(58, 63, Math.abs(P.lat)));
    frozen = frozen < 0 ? ice : lerp(frozen, ice, 1 - Math.exp(-dt / 6));
    U.ice.value = frozen;
    U.swept.value = smoothstep(0.97, 0.75, P.S.snow);
  }

  /* ---------- the step ---------- */
  function update(dt, cam) {
    const cx = cam.position.x + ORIGIN.x,
      P = CLIME.here;
    if (looked < 0 || T - looked > 0.5 || T < looked) {
      looked = T;
      plan(cx);
      let wet = P.wet;
      for (let d = -4000; d <= 12000; d += 2000) wet = Math.max(wet, CLIME.at(cx + d).wet);
      wide.visible = wet > 0.1 || STRAIT.list.length > 0;
      flat = wide.visible || rivers.length > 0;
    }
    // (before a tunnel the land is cut down deeper than the water lies)
    near.visible = flat && !TUBE.shown;
    near.position.x = wide.position.x = cam.position.x;
    light(P, dt);
    let budget = 1;
    for (const r of [...rivers]) {
      if (cx > r.x1 + 1100 + r.w) {
        drop(r);
        continue;
      }
      if (r.group) r.group.position.x = r.x - ORIGIN.x;
      if (r.x0 - cx > 2600) continue;
      if (budget > 0 && buildOne(r)) budget--;
      if (!r.manned && r.x0 - cx < 1300) man(r);
    }
    sail(dt, cx);
  }
  function reset() {
    // (a border's goes with its post)
    for (const r of [...rivers]) if (!r.own) drop(r);
    for (const b of boats) {
      scene.remove(b.u.mesh);
      forget(b.u.mesh);
    }
    boats.length = 0;
    of = null;
    looked = -1;
    cell = null;
    frozen = -1;
  }
  /* the river the train is on, by its name, or '' */
  const crossing = () => {
    const x = TRAIN.st.x,
      r = rivers.find(r => r.name && x > r.x0 && x - 140 < r.x1);
    return r ? r.name : '';
  };

  return {
    joined,
    LEVEL,
    BED,
    get U() {
      return U;
    },
    init,
    update,
    reset,
    cut,
    over,
    shoreAt,
    open,
    drop,
    along,
    bankOf,
    crossing,
    rivers,
    boats,
  };
})();
