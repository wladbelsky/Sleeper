'use strict';
/* Animals that move (stage 7, part 4). What stands about in the meadows is a stretch's own (js/country.js), and so are
   the wild ones that graze where no farmland is (`wild`: who lives in a land, `graze`: a few of them in a stretch).
   Here is the one herd at a time that lives: a mesh an animal, its legs and its head moved.
   - **run**: along the line, beside the train — horses, deer, kangaroos in leaps — till the way is barred, then they
     stand, look round and graze;
   - **walk**: the same, slowly: cattle, sheep, camels, elephants;
   - **start**: wild ones grazing by the line look up as the train comes and are off, away from it.
   They keep to the strip between the telegraph poles and the first field (`LANE`), where nothing stands; not in a
   town, over a road or a river, by a loop or the sea (`room`). Made out of sight, one a step. */
const HERD = (() => {
  const TAU = Math.PI * 2,
    WAIT = [35, 100], // s between herds
    LANE = [-10.6, -16.2], // z: from the poles to the meadows' fences
    OUT = 45, // m beyond the frame's edge they are set down, and let go
    REACH = 700; // m they go at most
  /* v: m/s at a walk and at a run (0: it does not); step: m of the way a turn of its legs takes; hop: how high it
     leaps; n: how many; gap: m between two */
  const GAIT = {
    horse: { walk: 1.5, run: 13, step: 1.05, hop: 0.16, n: [4, 9], gap: 3.4 },
    deer: { walk: 1.3, run: 12, step: 0.95, hop: 0.5, n: [3, 6], gap: 3.2 },
    reindeer: { walk: 1.3, run: 9.5, step: 0.9, hop: 0.16, n: [6, 11], gap: 2.8 },
    kangaroo: { walk: 3.2, run: 11, step: 1.15, hop: 1.0, n: [3, 7], gap: 3.8 },
    camel: { walk: 1.5, run: 0, step: 0.9, hop: 0, n: [4, 8], gap: 4.6 },
    elephant: { walk: 1.6, run: 0, step: 1.0, hop: 0, n: [3, 6], gap: 6.2 },
    cow: { walk: 1.0, run: 0, step: 0.6, hop: 0, n: [4, 9], gap: 3.6 },
    sheep: { walk: 0.9, run: 4.6, step: 0.45, hop: 0.08, n: [7, 12], gap: 1.7 },
    goat: { walk: 1.0, run: 5, step: 0.45, hop: 0.12, n: [5, 9], gap: 1.9 },
    buffalo: { walk: 0.9, run: 0, step: 0.6, hop: 0, n: [3, 6], gap: 4.0 },
  };
  /* turns of its legs a second at v: at a walk by the way a step takes; the faster it goes the longer its strides, so
     that a gallop is two and a bit a second, a small beast's three (the user, 2026-12-23: they shook and jerked — at a
     run they went in walking steps, six turns a second, and hopped at each half of one) */
  function cadence(G, v) {
    const most = clamp(3.1 - G.step, 1.9, 2.8);
    return most * (1 - Math.exp(-v / (2 * G.step) / most));
  }
  const inBox = (P, la0, la1, lo0, lo1) => P.lat > la0 && P.lat < la1 && P.lon > lo0 && P.lon < lo1;
  /* who lives wild in a land (js/biome.js knows no continents) */
  function wild(P) {
    const a = P.a;
    if (inBox(P, -45, -10, 112, 155)) return ['kangaroo'];
    if (a === 'tundra' || (a === 'taiga' && P.lat > 60)) return ['reindeer'];
    if (inBox(P, -30, 16, -18, 51)) return ['savanna', 'scrub', 'steppe'].includes(a) ? ['elephant', 'deer'] : [];
    if (inBox(P, -8, 29, 68, 110))
      return ['savanna', 'humid', 'rainforest'].includes(a) ? ['elephant', 'deer'] : ['deer'];
    if (a === 'desert') return P.lon > -18 && P.lon < 80 && P.lat > 10 ? ['camel'] : [];
    if (a === 'colddesert') return P.lon > 45 ? ['camel', 'horse'] : ['deer'];
    if (a === 'steppe' || a === 'prairie') return ['horse', 'deer'];
    if (a === 'puna') return ['goat'];
    if (a === 'rainforest') return [];
    return ['deer'];
  }
  /* a few of them grazing in a stretch of wild land: `put` as in js/country.js's plan */
  function graze(s, P, near, len, put) {
    const rnd = seeded((s.seed ^ 0x3c6ef372) >>> 0),
      who = wild(P);
    if (!who.length || rnd() > 0.42) return;
    const kind = who[Math.floor(rnd() * who.length)],
      G = GAIT[kind],
      name = 'animal-' + kind,
      lv = Object.keys(INFRA.DEFS[name].liveries),
      coat = lv[Math.floor(rnd() * lv.length)],
      n = G.n[0] + Math.floor(rnd() * (G.n[1] - G.n[0] + 1)),
      cx = 50 + rnd() * (len - 100),
      cz = near + 14 + rnd() * 34,
      r = G.gap * Math.sqrt(n);
    for (let i = 0; i < n; i++)
      put(
        name,
        rnd() < 0.62 ? 'graze' : 'stand',
        rnd() < 0.75 ? coat : lv[Math.floor(rnd() * lv.length)],
        cx + (rnd() - 0.5) * 2.4 * r,
        -(cz + (rnd() - 0.5) * 1.3 * r),
        // (one in five is young)
        { ry: rnd() * TAU, s: rnd() < 0.2 ? 0.62 : 0.92 + rnd() * 0.16 }
      );
  }

  /* ---------- the one that lives ---------- */
  let scene = null,
    rnd = null,
    wait = 20,
    job = null, // the next one, being made
    herd = null,
    force = null;
  const count = {};

  function init(sc) {
    scene = sc;
    rnd = seeded(CFG.seed * 4241 + 19);
  }
  /* may they go from a to b (world x) */
  function room(a, b) {
    if (LINE.places.some(p => a < p.x + p.half + 30 && b > p.x - p.half - 30)) return false;
    if (WATER.over(a - 25, b + 25) || STRAIT.over(a - 60, b + 60)) return false;
    for (const l of LOOP.list) if (l.x1 > a - 20 && l.x0 < b + 20) return false;
    for (const s of COUNTRY.stretches.values()) {
      if (s.x0 > b || s.x0 + 400 < a) continue;
      if (s.sea || s.river || ['village', 'terraces', 'oasis'].includes(s.kind)) return false;
      if (s.cross && s.x0 + s.cross > a - 9 && s.x0 + s.cross < b + 9) return false;
    }
    return true;
  }
  /* the herd to come: whose land it is at x */
  function choose(x, runs) {
    const P = CLIME.at(x),
      s = COUNTRY.stretches.get(Math.floor(x / 400)),
      tame = s && ['farm', 'meadow', 'wind'].includes(s.kind),
      R = BIOME.rowOf(P, rnd()),
      // (on farmland what is kept there; but a deer comes to the fields too)
      own = wild(P),
      list =
        force && force.kind
          ? [force.kind]
          : tame && (rnd() < 0.6 || !own.length)
            ? R.herd || (COUNTRY.FARM[s.style] || {}).herd || ['cow', 'horse', 'sheep']
            : own;
    if (!list.length) return null;
    const kind = list[Math.floor(rnd() * list.length)],
      G = GAIT[kind],
      feral = !tame && kind !== 'camel' && kind !== 'elephant';
    let how = G.run && runs && rnd() < 0.75 ? 'run' : 'walk';
    if (feral && runs && rnd() < 0.45 && G.run) how = 'start';
    if (force && force.how) how = force.how;
    return { kind, how, G };
  }
  function call(dt, cx, half) {
    if (!job) {
      if ((wait -= dt) > 0 && !force) return;
      const v = TRAIN.st.v,
        runs = v > 9,
        // (a train that stands: they come into the frame by themselves, from either side)
        dir = runs || rnd() < 0.5 ? 1 : -1,
        x = runs || dir < 0 ? cx + half + OUT : cx - half - OUT,
        q = choose(x, runs);
      wait = 6;
      if (!q) return;
      const n = q.G.n[0] + Math.floor(rnd() * (q.G.n[1] - q.G.n[0] + 1)),
        long = n * q.G.gap;
      if (!room(dir > 0 ? x - (runs ? 0 : long) : x - 60, x + (dir > 0 ? 60 : long) + (runs ? long : 0))) return;
      const lv = Object.keys(INFRA.DEFS['animal-' + q.kind].liveries);
      job = { ...q, n, dir, runs, coat: lv[Math.floor(rnd() * lv.length)], lv, units: [] };
      return;
    }
    const j = job;
    if (j.units.length < j.n) {
      const u = INFRA.staged(() =>
        INFRA.make('animal-' + j.kind, {
          variant: 'stand',
          livery: j.kind === 'cow' || j.kind === 'horse' ? j.lv[Math.floor(rnd() * j.lv.length)] : j.coat,
          seed: rnd(),
        })
      );
      if (!u) return;
      SKY.moving(u.mesh);
      j.units.push(u);
      return;
    }
    job = null;
    // (the frame has gone on meanwhile)
    const ahead = j.runs || j.dir < 0,
      x = ahead ? cx + half + OUT : cx - half - OUT,
      long = j.n * j.G.gap;
    if (!room(x - (ahead ? 10 : long), x + (ahead ? long + 40 : 40))) return void free(j.units);
    herd = { ...j, x, on: j.how !== 'start', gone: 0, went: 0, far: REACH * (0.6 + 0.4 * rnd()), v: 0, t: 0 };
    const G = j.G,
      top = j.how === 'walk' ? G.walk : G.run;
    herd.top = top;
    herd.v = j.how === 'start' ? 0 : top;
    herd.beasts = j.units.map((u, i) => {
      const s = 0.92 + rnd() * 0.16,
        young = i && rnd() < 0.18,
        z = lerp(LANE[0], LANE[1], (0.5 + i * 0.618) % 1);
      scene.add(u.mesh);
      u.mesh.scale.setScalar(young ? 0.62 : s);
      return {
        u,
        // (in a row, two or three abreast; those that graze: strewn about, further from the line)
        x: j.how === 'start' ? x + rnd() * long * 1.3 : x + (ahead ? 1 : -1) * (i * G.gap + rnd() * G.gap * 0.5),
        z: j.how === 'start' ? z - 1.5 - rnd() * 5 : z,
        ry: j.how === 'start' ? rnd() * TAU : j.dir > 0 ? 0 : Math.PI,
        v: herd.v,
        t: rnd() * 9,
        phase: rnd() * TAU,
        graze: j.how === 'start' ? 1 : 0,
        look: rnd() * 5,
        late: rnd() * 0.7,
        bend: rnd(),
      };
    });
    count[j.kind] = (count[j.kind] || 0) + 1;
    force = null;
    move(0);
  }
  function free(units) {
    for (const u of units) {
      scene.remove(u.mesh);
      forget(u.mesh);
    }
  }
  function drop() {
    if (herd) free(herd.units);
    if (job) free(job.units);
    herd = job = null;
  }

  /* dt s on */
  function move(dt) {
    const h = herd,
      G = h.G;
    h.t += dt;
    const lead = h.beasts.reduce((a, b) => (h.dir > 0 ? Math.max(a, b.x) : Math.min(a, b.x)), h.beasts[0].x);
    // (the way is barred, or it is enough: they come to a stand)
    if (h.how !== 'start' && h.on) {
      const a = h.dir > 0 ? lead : lead - 55,
        b = h.dir > 0 ? lead + 55 : lead;
      if (h.went > h.far || !room(a, b)) h.on = false;
      h.went += Math.abs(h.v) * dt;
    }
    if (h.how === 'start' && !h.on && TRAIN.st.x > h.x - 34 && TRAIN.st.v > 3) {
      h.on = true;
      h.t = 0;
    }
    h.v += clamp((h.on ? h.top : 0) - h.v, -3.2 * dt, 7 * dt);
    for (const b of h.beasts) {
      const off = h.how === 'start',
        go = !off || h.t > b.late,
        to = h.on && go ? h.v * (0.94 + 0.12 * Math.sin(h.t * 0.33 + b.phase)) : off ? 0 : h.v;
      b.v = to;
      // (off with it, aslant: away from the line and along it)
      let ry = h.dir > 0 ? 0 : Math.PI;
      if (off) ry = h.on ? 0.42 + 0.5 * b.bend : b.ry;
      const d = ((ry - b.ry + Math.PI * 3) % TAU) - Math.PI;
      if (b.v > 0.3) b.ry += clamp(d, -3.2 * dt, 3.2 * dt);
      b.x += Math.cos(b.ry) * b.v * dt;
      b.z -= Math.sin(b.ry) * b.v * dt;
      b.t += (cadence(G, b.v) + 0.01) * dt;
      // their heads: down to graze when they stand, up now and then; up at once when the train is there
      const stands = b.v < 0.25;
      if ((b.look -= dt) < 0) {
        b.up = stands ? !b.up : false;
        b.look = b.up ? 1.5 + 2.5 * bit(b) : 4 + 7 * bit(b);
      }
      const near = off && TRAIN.st.x > h.x - 75 && TRAIN.st.v > 3,
        down = stands && !b.up && !near ? 1 : 0;
      b.graze += clamp(down - b.graze, -2.4 * dt, 1.1 * dt);
      const run = smoothstep(G.walk * 1.5, Math.max(G.walk * 2, G.run * 0.8), b.v),
        a = b.t * TAU + b.phase,
        // (one leap a turn of its legs, a little up and down of its back)
        hop = G.hop * run * (0.5 - 0.5 * Math.cos(a)),
        m = b.u.mesh;
      m.position.set(b.x - ORIGIN.x, LAND.height(b.x, b.z) + hop - 0.03, b.z);
      m.rotation.set(0, b.ry, run * 0.06 * Math.sin(a), 'YXZ');
      b.u.set({
        way: a,
        walk: clamp(b.v / (G.walk * 1.2), 0, 1) * (1 + 0.5 * run),
        t: h.t,
        phase: b.phase,
        graze: b.graze,
      });
    }
  }
  const bit = b => (b.bit = ((b.bit ?? b.phase) * 7.13 + 0.37) % 1);

  function update(dt, cam) {
    const half = (cam.position.z - LANE[0]) * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect,
      cx = cam.position.x + ORIGIN.x;
    if (!herd) return call(dt, cx, half);
    move(dt);
    // gone: out of the frame, and the train going further from them
    const seen = herd.beasts.some(
        b => Math.abs(b.x - cx) < half + 30 + Math.max(0, LANE[1] - b.z) * 0.36 && b.z > -230
      ),
      behind = herd.beasts.every(b => b.x < cx);
    herd.gone = seen || !(behind || TRAIN.st.v < 1 || herd.t > 60) ? 0 : herd.gone + dt;
    if (herd.gone > 3) {
      drop();
      wait = lerp(WAIT[0], WAIT[1], rnd());
    }
  }
  function reset() {
    drop();
    wait = clamp(wait, 4, 20);
  }

  return {
    GAIT,
    cadence,
    init,
    update,
    reset,
    wild,
    graze,
    room,
    count,
    /* none from now on (tests that count what is in the scene) */
    rest() {
      reset();
      wait = Infinity;
    },
    /* the next one, now (tests, previews): what, and what it does */
    ask(kind, how) {
      drop();
      force = { kind, how };
    },
    get herd() {
      return herd;
    },
  };
})();
