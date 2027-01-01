'use strict';
/* What else runs on the line (stage 7, part 3): trains on the far track, one at a time, each another, and the block
   signals that follow them and us.

   **A train** is of the railway it is met on (the user, 2026-12-22: "in Europe, European trains" — whatever one's own
   is): coaches and wagons by the country's share, sleepers by night, what pulls it by the wires. What it does there
   (`KINDS`) is drawn from what fits the moment:
   - meet: it comes the other way and is gone;
   - call: a passenger train that stops at the platform of a town — it stands a while, it goes on —, met there
     or run past;
   - held: a freight that waits at a red signal, the other way; the signal clears, it sets off;
   - over: it runs our way and is faster: ours goes into a passing loop (js/loop.js) and it passes on our track;
   - slow: a freight that runs our way stands in a loop till we are past;
   - aside: a freight the other way stands in a loop of its own side, a faster train the other way passes it while we do.
   (The user, 2026-12-23: nobody overtakes on the track of those who come the other way.) The last two not where the line
   comes to a sea, to a border or to rails of another gauge (`open`).
   It is made while nobody sees it: its models one a step, then the train at once (a few ms).

   `st`: on, kind, dir (1: our way, −1 the other), x: its nose (world m), v ≥ 0; `span()` → [its rear end or nose with
   the lesser x, the other, its speed along x], for whoever must know where it is (barriers: js/crossing.js,
   js/border.js).

   **Signals**: one for each track every `BLOCK` m, where nothing else stands. Red behind a train until it is a block
   away, then yellow, then green; ours is yellow before a stop. */
const TRAFFIC = (() => {
  const EVERY = [45, 140], // s between trains, where the line is neither busy nor empty
    IN = 120, // m beyond the frame's edge a train is set down
    OUT = 220, // … and taken away
    BRAKE = { pass: 0.65, freight: 0.4 },
    DWELL = [28, 55],
    BLOCK = 1200,
    AT = 750, // where in a block its signals stand (between two masts, and clear of the crossings)
    SZ = LAND.TRACKS.ours + 3.4;
  const st = {
    on: false,
    kind: '',
    dir: -1,
    x: 0,
    v: 0,
    wait: 25,
    to: 0,
    stop: null,
    t: 0,
    doors: 0,
    pass: false,
    lost: 0,
    loop: null, // the passing loop it stands in
  };
  let scene,
    rnd = null,
    train = null,
    tr = null, // what it weighs and what pulls it (js/traction.js)
    job = null, // the next one, being made
    force = '',
    seen = 0;
  const count = {};

  function init(sc) {
    scene = sc;
    rnd = seeded(CFG.seed * 7717 + 3);
  }
  const span = () =>
    !st.on ? null : st.dir < 0 ? [st.x, st.x + train.length, -st.v] : [st.x - train.length, st.x, st.v];

  /* ---------- what comes ---------- */
  const rail = () => {
    const r = JOURNEY.route,
      m = r ? RAILS.at(r, JOURNEY.st.km) : { wire: true, theme: 'soviet' };
    // (the theme of the country, not of our own train: a mark runs on to the next city)
    return {
      wire: m.wire,
      theme: r ? RAILS.themeOf(WORLD.countryAt(r, JOURNEY.st.km)) : 'soviet',
      gauge: r ? WORLD.gaugeAt(r, JOURNEY.st.km) : 1520,
    };
  };
  /* the hour by the sun where the train is */
  const hour = () => {
    const p = JOURNEY.where();
    return p ? (((skyMs(p.lon) / 3600e3 + p.lon / 15) % 24) + 24) % 24 : 12;
  };
  /* how long till the next: a line between great cities is busier */
  function pause() {
    const r = JOURNEY.route,
      leg = r && r.legs.find((l, i) => JOURNEY.st.km <= r.legs.slice(0, i + 1).reduce((a, q) => a + q.e.km, 0)),
      pop = leg ? Math.sqrt(WORLD.cities[leg.e.a].pop * WORLD.cities[leg.e.b].pop) : 1e6;
    return lerp(EVERY[0], EVERY[1], rnd()) * clamp(1.45 - 0.4 * Math.log10(pop / 1e5), 0.55, 1.5);
  }
  /* nothing in the way of a train that runs our way: `m` metres of the same railway */
  function open(m) {
    const r = JOURNEY.route;
    if (!r) return false;
    if (LINE.places.some(p => p.border && p.x + p.half > TRAIN.st.x - 700 && p.x - p.half < TRAIN.st.x + m))
      return false;
    if (STRAIT.list.some(l => l.x1 > TRAIN.st.x - 700 && l.x0 < TRAIN.st.x + m)) return false;
    return !r.events.some(e => {
      const d = LINE.metres(e.km - JOURNEY.st.km);
      return ['gauge', 'shore', 'border'].includes(e.kind) && d > -700 && d < m;
    });
  }
  /* the station a train could stop at on its way, near enough for us to see it there: { x0, x1: its platforms,
     mid: where the middle of the train is best — in the frame, if we stand there ourselves } */
  function stationAt(cx, half) {
    let best = null;
    for (const p of LINE.places) {
      const r = !p.border && p.units && p.lay.rows.find(q => q.kind === 'station');
      if (!r) continue;
      const x0 = p.x + r.x0,
        x1 = p.x + r.x1;
      if (x1 < cx - half * 0.3 || x0 > cx + 2200 || (best && best.x0 < x0)) continue;
      best = { x0, x1, mid: (x0 + x1) / 2, len: x1 - x0 };
    }
    if (!best) return null;
    const stop = LINE.stopX();
    // (we run past before it has come to a stand: no use)
    if (TRAIN.st.v > 1 && stop == null && best.mid - cx < 700) return null;
    if (stop != null && stop > best.x0 - 60 && stop < best.x1 + 200) best.mid = stop + cx - TRAIN.st.x;
    return best;
  }
  /* a signal of the far track ahead, out of the frame, with `len` m behind it where a train may stand: on no
     crossing, in no town */
  function heldAt(cx, half, len) {
    for (let k = Math.floor((cx + half) / BLOCK); k * BLOCK < cx + 2300; k++) {
      const x = k * BLOCK + AT;
      if (x < cx + half + IN || !clear(x)) continue;
      const a = x - 25,
        b = x + len + 40;
      if (LINE.places.some(p => p.x + p.half > a && p.x - p.half < b)) continue;
      if (STRAIT.over(a, b)) continue;
      if ([...COUNTRY.stretches.values()].some(s => s.cross && s.x0 + s.cross > a && s.x0 + s.cross < b)) continue;
      return x;
    }
    return null;
  }
  /* what may be asked for now, and how likely each is */
  function chances(cx, half) {
    const v = TRAIN.st.v,
      stop = LINE.stopX(),
      runs = v > 15 && (stop == null || stop - TRAIN.st.x > 2600),
      freight = TRAIN.kind() === 'freight',
      room = (len, ours, side) => {
        const at = runs && LOOP.find(len, ours, side);
        return !!at && open(at[1] + 1000 - TRAIN.st.x);
      };
    return {
      meet: 5,
      call: stationAt(cx, half) ? 7 : 0,
      over: !LOOP.list.length && room(TRAIN.length(), true) ? (freight ? 1.4 : 0.6) : 0,
      slow: !LOOP.list.length && room(450) ? 1.3 : 0,
      aside: !LOOP.list.length && room(450, false, -1) ? 1.5 : 0,
      held: runs && heldAt(cx, half, 420) !== null ? 1 : 0,
    };
  }
  /* a train of the country for a kind of duty: { list, pass, v: m/s } */
  function draw(kind, station, by) {
    const R = rail(),
      h = hour(),
      night = h > 21.5 || h < 5.5,
      share = { american: 0.22, soviet: 0.45, european: 0.62, asian: 0.6, indian: 0.6 }[R.theme] ?? 0.5,
      pass = by || kind === 'call' || (kind === 'over' && rnd() < 0.85) || (kind === 'meet' && rnd() < share),
      quick = R.theme === 'asian' || R.theme === 'european',
      preset = pass
        ? night && rnd() < 0.75
          ? 'night'
          : quick && rnd() < (kind === 'over' ? 0.6 : 0.4)
            ? 'fast'
            : // (a suburban one stops and is met, but overtakes nobody; without wires it is a short diesel set)
              kind !== 'over' && rnd() < 0.4
              ? !R.wire && CONSIST.THEMES[R.theme].railcar && rnd() < 0.8
                ? 'railcar'
                : 'local'
              : 'express'
        : ['mixed', 'mixed', 'bulk', 'tank', 'box', 'box'][Math.floor(rnd() * 6)],
      // (no longer than the platform)
      room = station ? Math.max(3, Math.floor(station.len / 27) - 2) : 30,
      cars =
        preset === 'railcar'
          ? R.theme === 'soviet'
            ? 3 + Math.round(rnd())
            : 2
          : Math.min(room, pass ? 7 + Math.floor(rnd() * 7) : 14 + Math.floor(rnd() * 11)),
      seed = Math.floor(rnd() * 1e6),
      all = CONSIST.list({ theme: R.theme, preset, cars }, seed),
      // (a railcar with a cab at both its ends may run alone)
      list = RAILS.dress(preset === 'railcar' && all[0].name === 'asia-dmu' && rnd() < 0.5 ? all.slice(0, 1) : all, R, {
        seed,
      }),
      hs = list.some(q => /-hs-/.test(q.name)),
      ours = TRAIN.st.v,
      own = pass
        ? hs
          ? 50 + rnd() * 8
          : preset === 'local' || preset === 'railcar'
            ? 22 + rnd() * 7
            : 27 + rnd() * 11
        : 16 + rnd() * 8,
      v = {
        // (faster than ours is under way)
        over: Math.max(own, ours + 5),
        slow: 11,
      }[kind];
    return { list, pass, seed, gauge: R.gauge, theme: R.theme, v: v ?? own };
  }

  /* ---------- it is made, and set down out of sight ---------- */
  function make(j) {
    // (its models first, one a step)
    for (const q of j.list) {
      const d = STOCK.DEFS[q.name];
      for (const u of d.unit || [{}]) {
        const name = u.name || q.name,
          D = STOCK.DEFS[name],
          key = name + '|' + (D.cargo ? (q.cargo ?? D.cargo[0]) : '');
        if (STOCK.TPL.has(key)) continue;
        STOCK.template(name, D.cargo ? (q.cargo ?? D.cargo[0]) : '');
        return false;
      }
    }
    j.train = STOCK.consist(j.list, { seed: (j.seed % 97) + 50 });
    for (const v of j.train.vehicles) {
      v.wheels.forEach((w, k) => v.rail(k, j.gauge / 1000));
      v.panto = v.electric ? 1 : 0;
    }
    return true;
  }
  /* cx: the frame's middle, half: half its width at the far track */
  function place(j, cx, half) {
    const L = j.train.length,
      dir = j.kind === 'over' || j.kind === 'slow' ? 1 : -1,
      right = cx + half + IN,
      left = cx - half - IN,
      s = {
        on: true,
        kind: j.kind,
        dir,
        signal: null,
        v: j.v,
        to: j.v,
        stop: null,
        t: 0,
        doors: 0,
        pass: j.pass,
        lost: 0,
        loop: null,
      };
    s.x = dir < 0 ? right : left;
    if (j.kind === 'aside') {
      // (it only stands there; who passes it comes next, when we are beside it)
      const l = LOOP.plan(L, false, -1);
      if (!l) return false;
      LOOP.host(l, j.train);
      count.aside = (count.aside || 0) + 1;
      job = { kind: 'meet', ...draw('meet', null, true), by: l };
      return true;
    }
    if (j.kind === 'slow') {
      const l = LOOP.plan(L);
      if (!l) return false;
      if (!open(l.x1 + 700 - TRAIN.st.x)) return false;
      l.used = true;
      Object.assign(s, { x: l.stop, v: 0, loop: l, t: 3 + rnd() * 5 });
    }
    if (j.kind === 'call') {
      const q = stationAt(cx, half);
      if (!q) return false;
      const mid = L + 12 > q.len ? (q.x0 + q.x1) / 2 : clamp(q.mid, q.x0 + L / 2 + 6, q.x1 - L / 2 - 6);
      s.stop = mid + (dir * L) / 2;
      // (as much room as it needs to brake)
      const need = (j.v * j.v) / (2 * BRAKE.pass) + 60;
      s.x = dir < 0 ? Math.max(right, s.stop + need) : Math.min(left, s.stop - need);
      s.t = lerp(DWELL[0], DWELL[1], rnd());
    }
    if (j.kind === 'held') {
      const x = heldAt(cx, half, L);
      if (x === null) return false;
      Object.assign(s, { x: x + 9, v: 0, signal: x, t: 3 + rnd() * 14 });
    }
    Object.assign(st, s);
    train = j.train;
    tr = TRACTION.of(train.vehicles, () => true);
    train.group.rotation.y = dir < 0 ? Math.PI : 0;
    scene.add(train.group);
    stand();
    count[j.kind] = (count[j.kind] || 0) + 1;
    return true;
  }
  function stand() {
    const z = st.dir > 0 ? LAND.TRACKS.ours : LAND.TRACKS.other;
    train.group.position.set(st.x - ORIGIN.x, LAND.RAIL_Y, z);
    if (st.loop) LOOP.lay(train.vehicles, st.x, z, st.loop);
  }
  function drop() {
    if (train) {
      scene.remove(train.group);
      train.dispose();
    }
    train = null;
    st.on = false;
    if (st.loop) st.loop.used = false;
    st.loop = null;
  }
  /* none passes a train that is being looked at at a border; nor comes through where the gauge changes (its bogies
     would be the wrong ones on one side of it), or where the line goes aboard a ship */
  const barred = (cx, half) =>
    !!LINE.border() ||
    LINE.places.some(p => p.gauge && Math.abs(p.x - cx) < p.half + half + 700) ||
    STRAIT.list.some(L => L.kind === 'ferry' && L.x0 < cx + half + 900 && L.x1 > cx - half - 300);

  function call(dt, cx, half) {
    if (barred(cx, half)) st.wait = Math.max(st.wait, 12);
    if ((st.wait -= dt) > 0 && !job) return;
    if (!job) {
      const c = force ? { [force]: 1 } : chances(cx, half);
      let v = rnd() * Object.values(c).reduce((a, b) => a + b, 0);
      const kind = Object.keys(c).find(k => (v -= c[k]) < 0) || 'meet',
        station = kind === 'call' ? stationAt(cx, half) : null,
        loop = kind === 'over' ? LOOP.plan(TRAIN.length(), true) : null;
      if ((kind === 'call' && !station) || (kind === 'over' && !loop)) return void (st.wait = 5);
      job = { kind, ...draw(kind, station), loop };
      return;
    }
    if (!job.train && !make(job)) return;
    if (job.loop) {
      // (ours is to stand in the loop first; it has changed its mind: nobody comes)
      if (LOOP.own !== job.loop || !job.loop.hold) {
        job.train.dispose();
        job = null;
        return void (st.wait = 10);
      }
      if (LOOP.stood() < 10) return;
    } else if (job.by) {
      if (LOOP.list.includes(job.by) && TRAIN.st.x < job.by.a + 60) return;
    } else if (st.wait > 0) return;
    const j = job;
    job = null;
    if (barred(cx, half) || !place(j, cx, half)) {
      j.train.dispose();
      st.wait = 6;
    } else force = '';
  }

  /* ---------- it runs ---------- */
  function update(dt, cam) {
    const tanH = Math.tan(((cam.fov / 2) * Math.PI) / 180) * cam.aspect,
      half = (cam.position.z - LAND.TRACKS.other) * tanH,
      cx = cam.position.x + ORIGIN.x;
    LOOP.update(dt, cx, half);
    if (!st.on) call(dt, cx, half);
    if (st.on) run(dt, cx, half);
    if ((seen -= dt) < 0) {
      seen = 0.3;
      signals(cx, half);
    }
  }
  function run(dt, cx, half) {
    const k = st.pass ? 'pass' : 'freight',
      ours = TRAIN.st.v;
    let to = st.to;
    if (st.kind === 'held') {
      // (it is let go when we have come up to it — or when nobody comes)
      if (st.signal !== null) {
        to = 0;
        if (TRAIN.st.x > st.x + 12 || ours < 1) st.t -= dt;
        if (st.t < 0) st.signal = null;
      }
    } else if (st.stop !== null) {
      const d = (st.stop - st.x) * st.dir;
      to = Math.min(to, Math.sqrt(2 * BRAKE.pass * 0.8 * Math.max(0, d)));
      if (d < 0.4) {
        to = 0;
        st.v = 0;
        st.t -= dt;
        const out = st.t > 0 ? 1 : 0;
        st.doors = clamp(st.doors + (out ? dt : -dt) * 0.6, 0, 1);
        if (!out && !st.doors) st.stop = null;
      } else to = Math.max(to, 0.35);
    } else if (st.kind === 'over') {
      // (it is by: ours may go on)
      if (LOOP.own && st.x - train.length > LOOP.own.x1 + 150) LOOP.own.hold = false;
    } else if (st.loop && st.loop.hold) {
      to = 0;
      if (TRAIN.st.x - TRAIN.length() > st.x + 40) st.t -= dt;
      if (st.t < 0) st.loop.hold = false;
    }
    st.v = to > st.v ? Math.min(to, st.v + TRACTION.pull(tr, st.v) * dt) : Math.max(to, st.v - BRAKE[k] * 1.5 * dt);
    st.x += st.dir * st.v * dt;
    stand();
    for (const v of train.vehicles)
      if (v.electric) {
        const up = WIRES.at(st.x + st.dir * v.mesh.position.x) ? 1 : 0;
        v.panto = clamp(v.panto + (up ? dt : -dt) * 0.5, 0, 1);
      }
    // (its doors stay shut: they would open on our side, away from its platform — the user, 2026-12-23)
    train.tick(dt, { v: st.v, night: KIT.U.night.value, doors: 0 });
    // gone: out of the frame, and going further from it
    const [a, b, v] = span(),
      rel = v - ours,
      off = b < cx - half - OUT ? -1 : a > cx + half + OUT ? 1 : 0;
    st.lost =
      off && (rel * off > 0 || (Math.abs(rel) < 0.5 && st.stop === null && !st.signal && !st.loop)) ? st.lost + dt : 0;
    if (st.lost > 2) {
      if (st.kind === 'over' && LOOP.own) LOOP.own.hold = false;
      drop();
      st.wait = pause();
    }
  }

  /* ---------- the signals ---------- */
  const sigs = new Map(); // block → { x, ours, theirs }
  /* is there room for a signal at x */
  function clear(x) {
    if (WATER.over(x - 8, x + 8) || STRAIT.over(x - 40, x + 40) || LOOP.near(x, 90)) return false;
    return !LINE.places.some(p => {
      const d = x - p.x;
      if (Math.abs(d) > p.half + 25) return false;
      if (p.border) return true;
      if (p.lay.rows.some(r => d > r.x0 - 25 && d < r.x1 + 25)) return true;
      return ['out', 'in'].some(w => p.forks && p.forks[w] && d > p.forks[w].x0 - 130 && d < p.forks[w].x1 + 130);
    });
  }
  /* what a signal at x shows to trains that run toward d: occ: the trains on its track, [a, b] each, stop: where the
     next one it speaks to is to stand */
  function aspect(x, d, occ, stop) {
    let k = 'clear';
    for (const [a, b] of occ) {
      // (how far beyond it the train's rear end is; its nose: has it passed)
      const nose = d > 0 ? b - x : x - a,
        rear = d > 0 ? a - x : x - b;
      if (nose < 3) continue;
      if (rear < BLOCK) return 'stop';
      if (rear < 2 * BLOCK) k = 'caution';
    }
    if (k === 'clear' && stop != null && (stop - x) * d > 0 && (stop - x) * d < BLOCK * 1.2) k = 'caution';
    return k;
  }
  function signals(cx, half) {
    const a = cx - half - 200,
      b = cx + half + 260;
    for (const [k, s] of sigs)
      if (s.x < a - 60 || s.x > b + 200 || !clear(s.x)) {
        for (const u of [s.ours, s.theirs]) {
          scene.remove(u.mesh);
          forget(u.mesh);
        }
        sigs.delete(k);
      }
    for (let k = Math.floor((a - AT) / BLOCK); k * BLOCK + AT < b; k++) {
      const x = k * BLOCK + AT;
      if (x < a || sigs.has(k) || !clear(x)) continue;
      const kind = JUNCTION.SIGNAL[RAILS.themeOf(BORDER.countryAt(x))] || JUNCTION.SIGNAL.european,
        one = z => {
          const u = INFRA.make(kind, {});
          u.mesh.rotation.y = z < 0 ? Math.PI : 0;
          u.mesh.position.set(0, 0, z);
          u.st = { aspect: '' };
          scene.add(u.mesh);
          return u;
        };
      sigs.set(k, { x, ours: one(SZ), theirs: one(-SZ) });
      SKY.fresh();
    }
    const o = span(),
      T0 = TRAIN.st,
      other = o && st.dir < 0 ? [[o[0], o[1]]] : [],
      mine = [[T0.x - TRAIN.length(), T0.x], ...(o && st.kind === 'over' ? [[o[0], o[1]]] : [])];
    for (const s of sigs.values()) {
      s.ours.mesh.position.x = s.theirs.mesh.position.x = s.x - ORIGIN.x;
      show(s.ours, aspect(s.x, 1, mine, LINE.stopX()));
      show(s.theirs, o && st.signal === s.x ? 'stop' : aspect(s.x, -1, other, other.length ? st.stop : null));
    }
  }
  function show(u, k) {
    if (u.st.aspect === k) return;
    u.st.aspect = k;
    u.set(u.st);
    // (a semaphore's arm)
    SKY.fresh();
  }

  /* the origin has moved */
  function rebase() {
    if (st.on) stand();
    for (const s of sigs.values()) s.ours.mesh.position.x = s.theirs.mesh.position.x = s.x - ORIGIN.x;
  }
  /* the scene is another */
  function reset() {
    drop();
    if (job && job.train) job.train.dispose();
    job = null;
    force = '';
    st.wait = clamp(st.wait, 5, 20);
  }

  return {
    KINDS: ['meet', 'call', 'over', 'slow', 'aside', 'held'],
    init,
    update,
    rebase,
    reset,
    make,
    draw,
    span,
    st,
    count,
    sigs,
    /* the next one, now, of a kind (tests, previews) */
    ask(kind) {
      force = kind;
      drop();
      if (job && job.train) job.train.dispose();
      job = null;
      st.wait = 0;
    },
    get train() {
      return train;
    },
    length: () => (train ? train.length : 0),
    theme: () => (train ? CONSIST.themeBy(train.vehicles[0].name) : ''),
  };
})();
