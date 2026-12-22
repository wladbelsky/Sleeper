'use strict';
/* The visible train, and what comes the other way: consists of the models (js/stock.js), put together by
   js/consist.js from `CFG.train` — a theme, a preset, a number of cars (or a list made by hand).
   `x` is the locomotive's nose in world metres along the line (float64); in the scene it is x − ORIGIN.x. The visible
   speed follows the journey: under way the geographic speed, kept believable (≤ VMAX); at a stop it brakes to a stand. */

const TRAIN = (() => {
  const VMAX = 120 / 3.6; // m/s on screen, whatever the time scale
  const ACC = { pass: 0.45, freight: 0.22 }; // m/s²: a freight gathers way slowly
  const BRAKE = { pass: 0.8, freight: 0.5 }; // m/s²
  const DOORS = 0.6; // 1/s: how fast the doors open and close
  const SLACK = { pass: 0.05, freight: 0.11 }; // m of play in a coupling
  const RUN = 6; // 1/s: how fast one coupling runs in or out; the next follows it
  const SWAY = 0.0045; // rad: how far a vehicle rolls on its springs at speed
  const st = { x: 0, v: 0, doors: 0, pull: 1, stretch: 0, t: 0 };
  let train,
    scene,
    kind = 'pass',
    gen = 0,
    slack = [];

  /* the consist asked for (CFG.train: { theme, preset, cars } — or a list made by hand in the depot) */
  function listed() {
    const c = CFG.train.custom && CONSIST.custom(CFG.train.custom);
    return c && c.ok ? c.list : CONSIST.list(CFG.train, CFG.seed);
  }
  function build() {
    const list = listed().map((q, item) => ({ ...q, item }));
    kind = CONSIST.kindOf(list);
    train = STOCK.consist(list, { seed: CFG.seed });
    gen++;
    // every coupling stretched: a train that stands was brought to a stand under power
    slack = train.vehicles.map(() => 1);
    st.pull = 1;
    scene.add(train.group);
  }
  function init(sc) {
    scene = sc;
    build();
  }
  /* another train: the same place on the line, the same speed; the old one's meshes are let go (their templates
     and geometries stay: the next train of the theme uses them again) */
  function set(o = {}) {
    Object.assign(CFG.train, o);
    if (!train) return;
    scene.remove(train.group);
    train.dispose();
    build();
    update(0);
    // (the stations ahead are laid by what the train is: js/line.js)
    if (typeof LINE !== 'undefined') LINE.refit();
  }

  /* the speed the journey asks for, in m/s on screen */
  function want() {
    const cruise = Math.min(VMAX, JOURNEY.speed() / 3.6),
      sx = LINE.stopX();
    // a station ahead (js/line.js): the train brakes to the point its nose is to stand at, and stands there
    // whatever the journey's clock says — till it is under way to another city
    if (sx != null) {
      const d = sx - st.x;
      if (d <= 0.05) return 0;
      return Math.min(cruise || VMAX * 0.6, Math.sqrt(2 * BRAKE[kind] * 0.7 * d) + 0.15);
    }
    return JOURNEY.st.phase === 'run' ? cruise : 0;
  }

  function update(dt) {
    const w = want(),
      v0 = st.v;
    st.v = st.v < w ? Math.min(w, st.v + ACC[kind] * dt) : Math.max(w, st.v - BRAKE[kind] * dt);
    st.x += st.v * dt;
    train.group.position.set(st.x - ORIGIN.x, LAND.RAIL_Y, LAND.TRACKS.ours);
    /* the couplings' play: under power the train is drawn out, on the brake it runs in — one coupling after another
       from the locomotive back (a long freight takes seconds to do it) */
    if (dt > 0) {
      const a = (st.v - v0) / dt;
      if (a > 0.02) st.pull = 1;
      else if (a < -0.02) st.pull = -1;
      const gap = SLACK[kind];
      let off = 0;
      for (let i = 1; i < slack.length; i++) {
        if (i === 1 || Math.abs(slack[i - 1] - st.pull) < 0.25)
          slack[i] += Math.max(-RUN * dt, Math.min(RUN * dt, st.pull - slack[i]));
        off += (slack[i] * 0.5 + 0.5) * gap;
        train.vehicles[i].mesh.position.x = train.vehicles[i].x - off;
      }
      st.stretch = off;
      /* every vehicle rolls a little on its springs, each in its own time, the faster the more (and nods as the
         train brakes or gathers way) */
      st.t += dt * (0.4 + st.v / 30);
      const k = Math.min(1, st.v / 12);
      train.vehicles.forEach((v, i) => {
        const p = i * 1.7;
        v.mesh.rotation.x = (Math.sin(st.t * 3.1 + p) + 0.5 * Math.sin(st.t * 7.3 + p * 2.1)) * SWAY * k;
        v.mesh.rotation.z = (v.flip ? -1 : 1) * Math.max(-0.004, Math.min(0.004, -a * 0.006));
      });
    }
    // a passenger train's doors open once it stands at a station, and close before it leaves
    const open =
      kind === 'pass' && JOURNEY.st.phase === 'dwell' && st.v < 0.01 && LINE.stopX() != null && !LINE.border() ? 1 : 0;
    st.doors = open ? Math.min(1, st.doors + DOORS * dt) : Math.max(0, st.doors - DOORS * dt);
    train.tick(dt, { v: st.v, night: KIT.U.night.value, doors: st.doors, pantograph: 1 });
  }

  return {
    init,
    set,
    update,
    st,
    length: () => train.length,
    head: () => st.x - ORIGIN.x,
    vehicles: () => train.vehicles,
    kind: () => kind,
    /* the list it was built from (a copy), and how many times it has been built */
    list: () => listed().map(q => ({ ...q })),
    gen: () => gen,
    VMAX,
    brake: () => BRAKE[kind] * 0.7,
  };
})();

/* Now and then a train the other way, on the far track: made once, shown while it passes. Stage 7 brings the real
   traffic (passenger and freight, overtaking, waiting in loops). */
const ONCOMING = (() => {
  const EVERY = [70, 220]; // s between trains
  const SPEED = [55, 100]; // km/h
  const st = { on: false, x: 0, v: 0, wait: 30 };
  let group,
    train,
    scene,
    theme = '',
    rnd = null;

  function init(sc) {
    scene = sc;
    rnd = seeded(CFG.seed * 7717 + 3);
    make();
  }
  /* what comes the other way is of the country the train is in (the user, 2026-12-22: "in Europe, European
     trains" — whatever one's own train is): a freight of one of four kinds, now and then a passenger train; made
     anew, out of sight, when the line has come into another theme's country */
  function region() {
    const r = JOURNEY.route,
      c = r && WORLD.countries[WORLD.countryAt(r, JOURNEY.st.km)];
    return c ? CONSIST.themeOf(c.iso, c.cont) : 'soviet';
  }
  function make() {
    if (train) {
      scene.remove(group);
      train.dispose();
    }
    const preset = ['mixed', 'bulk', 'tank', 'box', 'mixed', 'express'][Math.floor(rnd() * 6)];
    theme = region();
    train = STOCK.consist(
      CONSIST.list({ theme, preset, cars: preset === 'express' ? 10 : 20 }, CFG.seed + 50 + Math.floor(rnd() * 99)),
      { seed: CFG.seed + 50 }
    );
    group = train.group;
    // it runs the other way: the group turned round, the nose at its origin facing −X
    group.rotation.y = Math.PI;
    group.visible = false;
    scene.add(group);
  }

  function update(dt, cam) {
    const tanH = Math.tan(((cam.fov / 2) * Math.PI) / 180) * cam.aspect,
      half = (cam.position.z - LAND.TRACKS.other) * tanH,
      cx = cam.position.x + ORIGIN.x;
    if (!st.on) {
      if (theme !== region()) make();
      st.wait -= dt;
      // (none passes a train that is being looked at at a border)
      if (LINE.border()) st.wait = Math.max(st.wait, 12);
      if (st.wait > 0) return;
      // it comes in from beyond the right edge of the frame
      st.on = true;
      st.x = cx + half + 200;
      st.v = (SPEED[0] + (SPEED[1] - SPEED[0]) * rnd()) / 3.6;
      group.visible = true;
    }
    st.x -= st.v * dt;
    group.position.set(st.x - ORIGIN.x, LAND.RAIL_Y, LAND.TRACKS.other);
    train.tick(dt, { v: st.v, night: KIT.U.night.value, pantograph: 1 });
    // gone past the left edge, its last car too
    if (st.x + train.length < cx - half - 200) {
      st.on = false;
      group.visible = false;
      st.wait = EVERY[0] + (EVERY[1] - EVERY[0]) * rnd();
    }
  }

  function rebase() {
    if (st.on) group.position.x = st.x - ORIGIN.x;
  }

  return { init, update, rebase, st, theme: () => theme, length: () => train.length };
})();
