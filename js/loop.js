'use strict';
/* Passing loops (the user, 2026-12-23: nobody overtakes on the other line's track — the slower one goes into a loop
   and waits): a third track beside the line that leaves it by points and comes back to it, laid far ahead when it is
   wanted — anywhere on the open line, or at the edge of a town —, let go behind.
   - ours goes in: it slows down to `SLOW`, runs in, stands before the signal at its end; a faster one passes on the
     track it has left (js/traffic.js `over`); the signal clears, it goes on. Meanwhile the journey's clock runs as fast
     as the train does (`JOURNEY.pace`);
   - a freight stands in it and lets us pass (`slow`), then follows.
   Each way has its loops on its own right hand (the user, 2026-12-23: nobody who runs our way is sent to the other
   side): ours lie on the camera's side (side 1) — what stands in one hides our train while it goes by: let it —, those
   beyond the far track (side −1) are for who comes the other way: a freight stands there (`guest`), a faster one passes
   it (js/traffic.js `aside`).
   A loop: { side, a, b: where it lies beside the line, x0, x1: with its points, stop: where a nose stands,
   hold: its signal is red, guest }. `z(l, x)` is the way into it, over it and out of it.
   Who keeps clear of it: the country's crossings (js/country.js), rivers (`LINE.towns`), block signals, the masts of
   the overhead line (js/wires.js), the telegraph poles (js/land.js). */
const LOOP = (() => {
  const TZ = LAND.TRACKS.ours,
    ZS = TZ + 4.1, // the loop's middle
    P = 62, // m of points (`track-turnout`)
    SLOW = 40 / 3.6,
    NOSE = 25, // m from its end a nose stands
    SPARE = 40, // m it is longer than the train, at the least
    AWAY = 450, // m beyond the frame it is laid
    REACH = 3500;
  const list = [];
  let scene,
    own = null, // the one our train goes into
    t = 0; // s it has stood there

  const init = sc => void (scene = sc);

  /* ---------- where there is room for one ---------- */
  const near = (x, m = 0, side = 0) => list.some(l => (!side || l.side === side) && x > l.x0 - m && x < l.x1 + m);
  /* is nothing in the way between x0 and x1: no other place, water or loop; by a town only where it is known what
     stands along the line, and on the camera's side */
  function fits(side, x0, x1, towns) {
    if (near((x0 + x1) / 2, (x1 - x0) / 2 + 60) || STRAIT.over(x0 - 60, x1 + 60) || WATER.over(x0 - 30, x1 + 30))
      return false;
    return !towns.some(q => {
      if (q.x + q.half < x0 - 60 || q.x - q.half > x1 + 60) return false;
      const p = LINE.places.find(e => e.id === q.id);
      if (side < 0 || !p || p.border || !p.lay) return true;
      const hits = (a, b, m) => p.x + a - m < x1 && p.x + b + m > x0;
      return (
        p.lay.rows.some(r => hits(r.x0, r.x1, 40)) ||
        ['out', 'in'].some(w => p.forks && p.forks[w] && hits(p.forks[w].x0, p.forks[w].x1, 140))
      );
    });
  }
  /* the nearest room ahead for a loop that holds a train `len` long, ours or another → [a, b] or null */
  function find(len, ours, side = 1) {
    if (!JOURNEY.route || CFG.timeScale > 60) return null;
    const cam = CAM.view,
      half = (cam.position.z + TZ) * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect,
      nose = TRAIN.st.x,
      body = Math.ceil((len + SPARE) / 50) * 50,
      towns = LINE.towns(REACH + 2000).filter(q => !q.loop),
      stop = LINE.stopX(),
      // (out of the frame by a stretch of the country; ours: with the way it takes to slow down)
      brake = ours ? Math.max(0, (TRAIN.VMAX ** 2 - SLOW ** 2) / (2 * TRAIN.brake())) + 200 : 0,
      from = Math.max(cam.position.x + ORIGIN.x + half + AWAY, nose + brake) + P;
    if (body > 900) return null;
    for (let a = Math.ceil(from / 50) * 50; a < nose + REACH; a += 50) {
      if (stop != null && a + body + P > stop - 900) return null;
      if (fits(side, a - P, a + body + P, towns)) return [a, a + body];
    }
    return null;
  }
  const _specs = l => {
    const out = [],
      s = l.side,
      theme = RAILS.themeOf(BORDER.countryAt(l.a)),
      [into, back] = s > 0 ? ['near', 'far'] : ['far', 'near'],
      turn = s > 0 ? 0 : Math.PI,
      put = (name, variant, x, z = 0, ry = 0) => out.push({ name, variant, x, z, ry }),
      wire = WIRES.at(l.a) && WIRES.at(l.b);
    put('track-turnout', into, l.a - P / 2);
    // (turned round, the points of the other side)
    if (l.dead) put('track-buffer', 'striped', l.b, s * ZS);
    else put('track-turnout', back, l.b + P / 2, 0, Math.PI);
    for (let x = l.a + 25; x < l.b; x += 50) {
      put('track-panel', theme === 'european' || theme === 'asian' ? 'concrete' : 'wood', x, s * ZS);
      if (wire) put('cat-loop', 'mid', x, s * ZS, turn);
    }
    if (wire) {
      put('cat-loop', into, l.a - P / 2);
      if (!l.dead) put('cat-loop', back, l.b + P / 2, 0, Math.PI);
    }
    if (l.dead) return out;
    const sig = JUNCTION.SIGNAL[theme] || JUNCTION.SIGNAL.european;
    // (at its end, and before its points, for whoever runs that way)
    put(sig, '', l.stop + s * 13, s * (ZS + 3.4), turn);
    put(sig, '', s > 0 ? l.x0 - 50 : l.x1 + 50, s * (TZ + 3.4), turn);
    return out;
  };
  /* one is laid; ours: the train goes into it. → it, or null */
  function plan(len, ours, side = 1) {
    const at = find(len, ours, side);
    if (!at || (ours && own)) return null;
    const [a, b] = at,
      l = {
        side,
        a,
        b,
        x0: a - P,
        x1: b + P,
        stop: side > 0 ? b - NOSE : a + NOSE,
        hold: true,
        used: false,
        units: [],
        todo: null,
        guest: null,
      };
    list.push(l);
    if (side < 0) LAND.relay(l.x0, l.x1);
    l.todo = _specs(l);
    if (ours) {
      own = l;
      t = 0;
    }
    return l;
  }
  /* a siding on the camera's side whose points begin at x, `long` m to its buffer stop (the hall where the gauge
     changes: js/gauge.js). `open`: its points are thrown. Whoever lays it lets it go (`drop`) */
  function siding(x, long) {
    const l = {
      side: 1,
      dead: true,
      open: false,
      a: x + P,
      b: x + P + long,
      x0: x,
      x1: x + P + long + 5,
      stop: 0,
      hold: true,
      used: true,
      units: [],
      todo: null,
      guest: null,
    };
    list.push(l);
    l.todo = _specs(l);
    return l;
  }
  function drop(l) {
    if (!list.includes(l)) return;
    list.splice(list.indexOf(l), 1);
    for (const u of l.units) {
      scene.remove(u.mesh);
      forget(u.mesh);
    }
    if (l.guest) {
      scene.remove(l.guest.group);
      l.guest.dispose();
    }
    if (own === l) own = null;
    if (l.side < 0) LAND.relay(l.x0, l.x1);
  }
  /* a train is set down in one beyond the far track, its nose the other way, and stands there till it is out of sight */
  function host(l, train) {
    l.guest = train;
    train.group.rotation.y = Math.PI;
    train.group.position.set(l.stop - ORIGIN.x, LAND.RAIL_Y, -ZS);
    scene.add(train.group);
    SKY.fresh();
  }

  /* ---------- the way through it ---------- */
  const z = (l, x) =>
    l.side * (TZ + (ZS - TZ) * smoothstep(l.x0, l.a, x) * (l.dead ? 1 : 1 - smoothstep(l.b, l.x1, x)));
  /* a train's vehicles on that way: x its nose, base: the z its group stands at; l null: straight */
  function lay(vehicles, x, base, l) {
    for (const v of vehicles) {
      const m = v.mesh,
        c = x + m.position.x,
        h = v.length * 0.35,
        z0 = l ? z(l, c - h) : base,
        z1 = l ? z(l, c + h) : base;
      m.position.z = (z0 + z1) / 2 - base;
      m.rotation.y = (v.flip ? Math.PI : 0) - Math.atan2(z1 - z0, 2 * h);
    }
  }

  /* ---------- our train in it ---------- */
  /* how fast it may run: into the points slowly, to a stand before the signal while that is red */
  function limit(brake) {
    if (!own) return Infinity;
    const nose = TRAIN.st.x;
    let v = Math.sqrt(SLOW * SLOW + 2 * brake * Math.max(0, own.x0 - 8 - nose));
    if (own.hold) {
      const d = own.stop - nose;
      v = d <= 0.05 ? 0 : Math.min(v, Math.sqrt(2 * brake * d) + 0.15);
    }
    return v;
  }
  const inside = () => !!own && TRAIN.st.x - TRAIN.length() > own.a;
  function update(dt, cx, half) {
    for (const l of [...list])
      if (l !== own && !l.used && l.x1 < cx - half - 150 && l.x1 < TRAIN.st.x - TRAIN.length() - 20) drop(l);
    for (const l of list) {
      if (l.guest) {
        l.guest.group.position.x = l.stop - ORIGIN.x;
        l.guest.tick(dt, { v: 0, night: KIT.U.night.value, doors: 0 });
      }
      // (its models first, one a step; then one of them a step is set down)
      if (l.todo && l.todo.length) {
        const q = l.todo[0],
          u = INFRA.staged(() => INFRA.make(q.name, q.variant ? { variant: q.variant } : {}));
        if (u) {
          l.todo.shift();
          u.at = q.x;
          u.st = {};
          u.mesh.position.z = q.z;
          u.mesh.rotation.y = q.ry;
          scene.add(u.mesh);
          l.units.push(u);
          SKY.fresh();
        }
      }
      const nose = TRAIN.st.x,
        tail = nose - TRAIN.length(),
        ours = l === own;
      for (const u of l.units) {
        u.mesh.position.x = u.at - ORIGIN.x;
        // the blades, thrown for whoever goes in or out; the signals
        let s = null;
        if (u.name === 'track-turnout') {
          const open = l.dead ? +l.open : l.side < 0 ? 0 : u.at < l.a ? +(ours && tail < l.a) : +!l.hold;
          if (u.st.open !== open) s = { open };
        } else if (u.def.group === 'signal') {
          // (before the points: is it into the loop, or straight on)
          const k =
            l.side < 0
              ? 'stop'
              : u.at > l.a
                ? l.hold
                  ? 'stop'
                  : 'caution'
                : nose > u.at
                  ? 'stop'
                  : ours
                    ? 'caution'
                    : 'clear';
          if (u.st.aspect !== k) s = { aspect: k };
        }
        if (s) {
          u.set(Object.assign(u.st, s));
          SKY.fresh();
        }
      }
    }
    if (own) {
      const nose = TRAIN.st.x;
      t = own.hold && TRAIN.st.v < 0.01 && nose > own.stop - 2 ? t + dt : 0;
      // (made longer than the loop meanwhile, or nobody comes: it does not wait)
      if (TRAIN.length() + 30 > own.b - own.a) nose < own.x0 - 50 ? (own = null) : (own.hold = false);
      else if (t > 150) own.hold = false;
      if (own && nose - TRAIN.length() > own.x1 + 2) own = null;
    }
    const run = Math.min(TRAIN.cap(), JOURNEY.speed() / 3.6);
    JOURNEY.pace = own && run > 0 ? clamp(TRAIN.st.v / run, 0, 1) : 1;
  }
  function reset() {
    for (const l of [...list]) drop(l);
    JOURNEY.pace = 1;
  }

  return {
    init,
    update,
    reset,
    find,
    plan,
    siding,
    drop,
    host,
    near,
    z,
    lay,
    limit,
    list,
    ZS,
    /* the one our train is to go into, or is in */
    get own() {
      return own;
    },
    /* s our train has stood in it, wholly off the line */
    stood: () => (inside() ? t : 0),
    text: () => (own && TRAIN.st.x > own.x0 ? 'In a loop: a faster train goes first' : ''),
  };
})();
