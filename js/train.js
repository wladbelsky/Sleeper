'use strict';
/* The visible train (what else runs: js/traffic.js): a consist of the models (js/stock.js), put together by
   js/consist.js from `CFG.train` — a theme, a preset, a number of cars (or a list made by hand).
   `x` is the locomotive's nose in world metres along the line (float64); in the scene it is x − ORIGIN.x. The visible
   speed follows the journey: under way the geographic speed, kept believable (≤ VMAX); at a stop it brakes to a stand.

   **What pulls it** is by the railway it is on (js/rails.js `dress`: wires or none, whose country). Where that
   changes the train stops, and the locomotive is changed before one's eyes (`sh`): it is uncoupled and runs on ahead
   out of the frame, another backs onto the train; the coaches stand where they stood. A train that is to be the
   country's (`CFG.train.auto`) is another altogether when a trip begins in another theme's country: the whole of it
   leaves, the other draws in from behind. The journey's clock waits for it.

   **Its gauge** (`st.gauge`, mm) is that of the rails it is on. In the hall where that changes (js/gauge.js) the
   locomotive goes into the siding beyond it, the cars are lifted; a tug comes from behind, gathers the bogies one
   after another and pushes them all out into the siding, out of the frame; it comes back on the line with the others
   behind it and leaves each under its car (the same meshes, of the new gauge; those behind the frame are changed
   unseen); the cars are let down, the next locomotive comes. In a changer each bogie changes as it passes.

   **Beside a yard** (`tl`, `exchange`: js/line.js decides) a goods train leaves its last wagons and is given others:
   the yard's diesel comes up from behind, draws them away out of the frame, comes back with the new ones. */

const TRAIN = (() => {
  const VMAX = 120 / 3.6; // m/s on screen, whatever the time scale
  const DOORS = 0.6; // 1/s: how fast the doors open and close
  const SLACK = { pass: 0.05, freight: 0.11 }; // m of play in a coupling
  const RUN = 6; // 1/s: how fast one coupling runs in or out; the next follows it
  const SWAY = 0.0045; // rad: how far a vehicle rolls on its springs at speed
  const st = { x: 0, v: 0, doors: 0, pull: 1, stretch: 0, t: 0, gauge: 0 };
  let train,
    scene,
    kind = 'pass',
    tr = null, // what it weighs, what pulls it (js/traction.js), as it was `tr.at` seconds ago
    gen = 0,
    slack = [],
    key = ''; // the locomotives at its head (`RAILS.headKey`)
  /* the change of locomotives: stage '' | wait | off | gap | (lift | out | in | down) | on | couple, `off`: how far what
     moves is from its place (m, + ahead), its speed, `n`: how many vehicles move, `all`: the whole train changes;
     `to`: the gauge it is given in the hall (0: none), `lift` 0 … 1 of the jacks, `came`: the other locomotive is
     there; `tug`: where the tug is (world x), `from`: where it starts, `list`: the bogies it moves, from behind
     forward: { v, k: the vehicle and which of its bogies, x: its place, at: where it is } */
  const sh = {
    stage: '',
    off: 0,
    v: 0,
    t: 0,
    n: 0,
    all: false,
    late: 0,
    to: 0,
    lift: 0,
    came: false,
    tug: 0,
    from: 0,
    list: [],
  };
  /* wagons left at a yard, others put on: stage '' | come | tie | off | gap | on | untie | leave; `from`: the first of
     the vehicles that goes, `off`: how far they are from their place (m, never ahead of it), `d`: how far the yard's
     diesel (`sw`, a consist of its own) is behind what it couples to, `to`: the list afterwards, till they are on */
  const tl = { stage: '', from: 0, off: 0, d: 0, v: 0, t: 0, sw: null, to: null };
  const JACK = 9, // s: up, or down
    ROLL = 6, // m/s: the tug
    PITCH = 3.5, // m from bogie to bogie in the string it pushes
    TUG = 4; // m from its middle to that of the first of them
  const PACE = { one: 9, all: 15 }, // m/s
    PULL = 0.55, // m/s²
    PANTO = 0.5; // 1/s: how fast a pantograph goes up or down

  /* the consist asked for (CFG.train: { theme, preset, cars } — or a list made by hand in the depot) */
  function listed() {
    const c = CFG.train.custom && CONSIST.custom(CFG.train.custom);
    return c && c.ok ? c.list : CONSIST.list(CFG.train, CFG.seed);
  }
  /* the railway under it: wires or none, the theme of the country (a mark of `RAILS.along`) */
  const railway = () => (JOURNEY.route ? RAILS.at(JOURNEY.route, JOURNEY.st.km) : { wire: true, theme: 'soviet' }),
    dress = state =>
      RAILS.dress(listed(), state, {
        auto: CFG.train.auto,
        made: !!CFG.train.made,
        second: CFG.train.second,
        seed: CFG.seed,
      });
  const rails = () => (JOURNEY.route ? WORLD.gaugeAt(JOURNEY.route, JOURNEY.st.km) : 1520),
    /* is it to be lifted off its bogies where it is held */
    due = () => {
      const ev = JOURNEY.gauge;
      return !!ev && st.gauge !== ev.g[1];
    };
  /* every bogie as it is: its gauge, on its way out or in; the cars on the jacks */
  function wheels() {
    const c = GAUGE.changer(),
      up = GAUGE.up(sh.lift),
      rolls = sh.stage === 'out' || sh.stage === 'in',
      side = sh.stage === 'out' ? GAUGE.siding() : null,
      moved = rolls ? new Map(sh.list.map(q => [q.v.wheels[q.k], q])) : null;
    train.vehicles.forEach((v, i) => {
      const car = i >= sh.n,
        y = car ? up : 0;
      v.mesh.position.y = y;
      // (its bogies may be far from it)
      v.mesh.frustumCulled = !rolls;
      v.cold = STRAIT.aboard(); // (its engine is off)
      v.lit = Math.max(GAUGE.lit(st.x + v.mesh.position.x), STRAIT.lit(st.x + v.mesh.position.x));
      v.wheels.forEach((w, k) => {
        const x = st.x + v.mesh.position.x + (v.flip ? -w.x : w.x);
        let g = st.gauge,
          dx = 0,
          dz = 0,
          ry = 0;
        if (sh.to) {
          if (!car) g = sh.came ? sh.to : g;
          else if (sh.stage === 'down' || sh.stage === 'in') g = sh.to;
          const q = rolls && moved.get(w);
          if (q) {
            dx = q.at - x;
            if (side && dx) {
              const o = GAUGE.way(q.at, side);
              dz = o.z - LAND.TRACKS.ours;
              ry = o.ry;
            }
          }
        } else if (c && x > c.x) g = c.border.g[1];
        v.rail(k, g / 1000, v.flip ? -dx : dx, -y, v.flip ? -dz : dz, ry);
      });
    });
  }
  function build() {
    stale = false;
    if (!st.gauge) st.gauge = rails();
    const state = railway(),
      list = dress(state).map(q => ({ ...q, n: q.eng ? 0 : q.item + 1 }));
    kind = CONSIST.kindOf(list);
    key = RAILS.headKey(list);
    train = STOCK.consist(FLAIR.painted(list), { seed: CFG.seed });
    gen++;
    // every coupling stretched: a train that stands was brought to a stand under power
    slack = train.vehicles.map(() => 1);
    st.pull = 1;
    for (const v of train.vehicles) v.panto = v.electric && state.wire ? 1 : 0;
    scene.add(train.group);
    FLAIR.dress(train);
  }
  /* the vehicles where they are, from the play of their couplings */
  function place() {
    let off = 0;
    train.vehicles.forEach((v, i) => {
      if (i) off += (slack[i] * 0.5 + 0.5) * SLACK[kind];
      v.mesh.position.x = v.x - off + (sh.stage && i < sh.n ? sh.off : tl.stage && i >= tl.from ? tl.off : 0);
    });
    st.stretch = off;
  }
  /* what pulls it is another: its cars stay where they are */
  function rehead() {
    const cars = t => t.vehicles.filter(v => !v.eng),
      old = cars(train),
      i0 = train.vehicles.length - old.length,
      was = sh.stage,
      seen = CAM.focused == null ? null : train.vehicles[CAM.focused],
      nose = st.x;
    sh.stage = '';
    place();
    const keep = old.map((v, i) => ({ s: slack[i0 + i], up: v.panto })),
      x = old.length ? st.x + old[0].mesh.position.x : 0;
    scene.remove(train.group);
    train.dispose();
    build();
    const now = cars(train),
      j0 = train.vehicles.length - now.length;
    if (old.length && now.length === old.length) {
      keep.forEach((q, i) => {
        slack[j0 + i] = q.s;
        now[i].panto = q.up;
      });
      place();
      st.x = x - now[0].mesh.position.x;
      LINE.moved(st.x - nose);
      CAM.moved(st.x - nose);
    }
    // (the one looked at is another in the row; a locomotive's place is taken by one that is there now)
    if (seen) {
      const i = train.vehicles.findIndex(v => v.item === seen.item && !v.eng === !seen.eng);
      CAM.focus(i < 0 && seen.eng && j0 ? Math.min(CAM.focused, j0 - 1) : i);
    }
    sh.stage = was;
    sh.n = sh.all ? train.vehicles.length : j0;
  }
  function init(sc) {
    scene = sc;
    build();
    addEventListener('storage', elsewhere);
  }
  /* another train: the same place on the line, the same speed; the old one's meshes are let go (their templates
     and geometries stay: the next train of the theme uses them again) */
  function set(o = {}) {
    Object.assign(CFG.train, o);
    // (`made`: put together by hand — a list may also be what a terminal or a yard made of a preset)
    if (o.custom !== undefined && o.made === undefined) CFG.train.made = !!o.custom;
    if (!train) return;
    untail();
    Object.assign(sh, { stage: '', to: 0, lift: 0, came: false, list: [] });
    scene.remove(train.group);
    train.dispose();
    build();
    JOURNEY.refresh();
    update(0);
    // (the stations ahead are laid by what the train is: js/line.js)
    if (typeof LINE !== 'undefined') LINE.refit();
  }

  /* Kept over a restart: what it is made of, and whether it is the country's. `hand`: a click changed it. What changes it
     by itself — the country, a terminal, a yard — is written by the page that keeps the log only (`STORE.mine`): one that
     looks on threw away the train put together on the other. A train changed by hand goes to every page that is open. */
  let byHand = 0; // ms: when it last was
  function keep(hand) {
    if (!hand && !STORE.mine()) return;
    if (hand) byHand = Date.now();
    const { theme, preset, cars, custom, auto, made, second, paint, deco } = CFG.train;
    STORE.set('train', { theme, preset, cars, custom, auto, made, second, paint, deco, hand: byHand });
  }
  /* … and read back, as it may be (js/consist.js `kept`) → is there one */
  function recall() {
    const raw = STORE.get('train'),
      q = CONSIST.kept(raw);
    if (!q) return false;
    byHand = +raw.hand || 0;
    for (const k of ['theme', 'preset', 'cars', 'paint', 'second', 'deco']) if (q[k] !== undefined) CFG.train[k] = q[k];
    CFG.train.custom = q.custom;
    CFG.train.made = !!q.custom && (q.made ?? !q.auto);
    // (one kept from before there was such a choice was made by hand)
    CFG.train.auto = q.auto ?? !q.custom;
    return (CFG.train.kept = true);
  }
  function elsewhere(e) {
    if (e.key !== 'sleeper.train' || STORE.shut) return;
    const raw = STORE.get('train');
    if (!raw || !(+raw.hand > byHand) || !recall()) return;
    set();
  }

  /* ---------- the change of locomotives ---------- */
  /* is it to be another train altogether: at the start of a trip */
  const other = () => CFG.train.auto && JOURNEY.st.km < 1e-6 && railway().theme !== CFG.train.theme;
  /* does what pulls it not belong on the railway it is on */
  const wrong = () => other() || due() || RAILS.headKey(dress(railway())) !== key;
  /* where the frame ends at our track, from the nose: [left, right] (m) */
  function frame() {
    const c = CAM.view,
      h = Math.tan(((c.fov / 2) * Math.PI) / 180) * c.aspect * (c.position.z - LAND.TRACKS.ours),
      x = c.position.x + ORIGIN.x - st.x;
    return [x - h, x + h];
  }
  function becomeLocal() {
    Object.assign(CFG.train, { theme: railway().theme, custom: null, made: false });
    keep();
  }
  /* A trip begins while nobody looks (a gap made up, the wallpaper's start): a train that is to be the country's is that
     from the first kilometre on, as it would be if one had looked (js/journey.js). What stands in the scene is made
     anew afterwards (`settle`) */
  let stale = false;
  function adopt() {
    if (!CFG.train.auto || railway().theme === CFG.train.theme) return;
    becomeLocal();
    stale = true;
  }
  /* the bogies the tug is to move: all that are in the frame or ahead of it, and what it has gathered before it comes
     into the picture (of a long train the rest are changed behind it) */
  function gather() {
    const a = st.x + frame()[0] - 6,
      all = [];
    train.vehicles.forEach((v, i) => {
      if (i >= sh.n)
        v.wheels.forEach((w, k) => all.push({ v, k, x: st.x + v.mesh.position.x + (v.flip ? -w.x : w.x), at: 0 }));
    });
    all.sort((p, q) => p.x - q.x);
    const first = all.filter(q => q.x < a).length,
      n = Math.min(first, 14);
    sh.list = all.slice(first - n);
    sh.from = a - n * PITCH - TUG;
  }
  /* … where the tug has them now: each in its place till it comes to it — the same way back */
  function string() {
    sh.list.forEach((q, j) => (q.at = Math.max(q.x, sh.tug + TUG + PITCH * j)));
  }
  /* the train there will be once what is being changed is changed */
  function coming() {
    const own = CFG.train,
      state = railway();
    if (!sh.all) return FLAIR.painted(dress(state));
    const list = CONSIST.list({ ...own, theme: state.theme }, CFG.seed);
    return RAILS.dress(list, state, { auto: own.auto, made: false, second: own.second, seed: CFG.seed });
  }
  function shunt(dt) {
    const js = JOURNEY.st;
    if (!sh.stage) {
      // (looked at twice a second)
      sh.t -= dt;
      if (sh.t > 0 && !sh.need) return;
      sh.t = 0.5;
      sh.need = js.phase !== 'arrived' && js.phase !== 'idle' && wrong();
      if (!sh.need) return void (sh.late = 0);
      const stands = LINE.standing();
      // under way with the wrong one (a gap made up, a trip loaded): it is simply the right one
      sh.late += stands || st.v > 0.01 ? 0 : dt;
      if (js.phase !== 'dwell' || sh.late > 20) {
        if (other()) becomeLocal();
        st.gauge = rails();
        rehead();
        JOURNEY.refresh();
        sh.need = false;
        return;
      }
      js.wait = Math.max(js.wait, 8);
      if (!stands || LINE.working()) return;
      Object.assign(sh, { stage: 'wait', t: 0, off: 0, v: 0, all: other(), need: false, next: null });
      Object.assign(sh, { to: due() ? JOURNEY.gauge.g[1] : 0, lift: 0, came: false, list: [] });
      sh.n = sh.all ? train.vehicles.length : train.vehicles.filter(v => v.eng).length;
    }
    js.wait = Math.max(js.wait, 8);
    sh.t += dt;
    // (what comes instead is made while the old one leaves, a model a step)
    if (sh.stage === 'wait' || sh.stage === 'off') STOCK.ready(sh.next || (sh.next = coming()));
    const top = sh.all ? PACE.all : PACE.one,
      len = train.vehicles.slice(0, sh.n).reduce((a, v) => a + v.length, 0),
      go = s => Object.assign(sh, { stage: s, t: 0 });
    if (sh.stage === 'wait') {
      if (sh.t > 3 && (!sh.all || st.doors < 0.01)) go('off');
    } else if (sh.stage === 'off') {
      // (nothing at the head of a set that drives itself: nothing goes)
      sh.v = Math.min(top, sh.v + PULL * dt);
      sh.off += sh.v * dt;
      if (!sh.n || sh.off > (sh.to ? frame()[1] : Math.max(120, frame()[1])) + len + 15) {
        if (sh.all) becomeLocal();
        rehead();
        sh.came = true;
        // the other one, out of the frame: a train behind, a locomotive ahead
        sh.off = sh.all ? Math.min(-120, frame()[0]) - 15 : Math.max(120, frame()[1]) + 50;
        sh.v = 0;
        go('gap');
      }
    } else if (sh.stage === 'gap') {
      if (sh.t > 3) {
        if (sh.to) return go('lift');
        // (a set that was towed drives itself again: nothing comes)
        if (sh.n) go('on');
        else return done();
      }
    } else if (sh.stage === 'lift') {
      sh.lift = Math.min(1, sh.lift + dt / JACK);
      if (sh.lift === 1 && sh.t > JACK + 1) {
        gather();
        Object.assign(sh, { v: ROLL * 0.7, tug: sh.from });
        string();
        go('out');
      }
    } else if (sh.stage === 'out' || sh.stage === 'in') {
      const out = sh.stage === 'out',
        right = st.x + frame()[1];
      sh.v = Math.min(ROLL, sh.v + 0.8 * dt);
      sh.tug += (out ? 1 : -1) * sh.v * dt;
      if (out && sh.tug > right + 5) {
        // (out of the picture it changes over to the line, to the others; they stand ready there)
        sh.tug = right + 14;
        sh.v = 0;
        go('in');
      } else if (!out && sh.tug < sh.from) {
        sh.v = 0;
        sh.list = [];
        go('down');
      }
      if (sh.list.length) string();
    } else if (sh.stage === 'down') {
      sh.lift = Math.max(0, sh.lift - dt / JACK);
      if (!sh.lift) {
        st.gauge = sh.to;
        sh.to = 0;
        if (sh.n) go('on');
        else return done();
      }
    } else if (sh.stage === 'on') {
      const d = Math.abs(sh.off);
      sh.v = Math.min(top, sh.v + PULL * dt, Math.sqrt(2 * 0.3 * d) + 0.2);
      sh.off -= Math.sign(sh.off) * Math.min(d, sh.v * dt);
      if (Math.abs(sh.off) < 1e-3) {
        sh.off = sh.v = 0;
        go('couple');
      }
    } else if (sh.t > 3) return done();
    const way = sh.stage === 'on' ? -Math.sign(sh.off) : 1;
    train.vehicles.forEach((v, i) => (v.run = i < sh.n ? way * sh.v : 0));
    // (of a car on the jacks the wheels turn while the tug has them)
    for (const q of sh.list) if (q.at > q.x + 1e-3) q.v.run = sh.stage === 'out' ? sh.v : -sh.v;
  }
  function done() {
    sh.next = null;
    Object.assign(sh, { stage: '', off: 0, v: 0, t: 0, all: false, to: 0, lift: 0, came: false, list: [] });
    for (const v of train.vehicles) v.run = undefined;
    JOURNEY.refresh();
    LINE.refit(true);
  }

  /* A gap was made up and the train has moved on (`skip`, js/main.js): what was being changed — a locomotive, bogies on
     the jacks, wagons at a yard — was done meanwhile, and what pulls it is what belongs where it is now */
  function settle() {
    if (sh.stage) {
      Object.assign(sh, {
        stage: '',
        off: 0,
        v: 0,
        t: 0,
        all: false,
        to: 0,
        lift: 0,
        came: false,
        list: [],
        need: false,
      });
      for (const v of train.vehicles) v.run = undefined;
    }
    if (tl.stage) {
      if (tl.to) retail();
      untail();
    }
    if (!due()) st.gauge = rails();
    // (where it stands at a stop it is changed before one's eyes, as ever — but the cars it came with are its own)
    if (!stale && (JOURNEY.st.phase === 'dwell' || !wrong())) return;
    if (other()) becomeLocal();
    rehead();
    JOURNEY.refresh();
  }

  /* ---------- wagons left at a yard, others put on ---------- */
  /* q: { from: the first entry of the list that goes, list: the train afterwards } (js/terminal.js `swap`) */
  function exchange(q) {
    if (!q || sh.stage || tl.stage) return;
    const i = train.vehicles.findIndex(v => !v.eng && v.item >= q.from);
    if (i < 1) return;
    const own = CONSIST.themeBy(train.vehicles[i].name),
      sw = STOCK.consist(CONSIST.head(own, 'freight', false, seeded(CFG.seed + gen)).slice(0, 1), { seed: 0.4 });
    for (const v of sw.vehicles) v.wheels.forEach((w, k) => v.rail(k, st.gauge / 1000));
    scene.add(sw.group);
    Object.assign(tl, { stage: 'come', from: i, off: 0, v: 0, t: 0, sw, to: q.list });
    tl.d = Math.max(60, -frame()[0] - train.length) + 40;
    if (CAM.focused >= i) CAM.focus(null);
    stand();
  }
  function untail() {
    if (!tl.stage) return;
    scene.remove(tl.sw.group);
    tl.sw.dispose();
    for (const v of train.vehicles) v.run = undefined;
    Object.assign(tl, { stage: '', off: 0, v: 0, sw: null, to: null });
  }
  /* the other wagons are on: the train is made anew, what stands stays where it stands */
  function retail() {
    const was = slack.slice(0, tl.from),
      pull = st.pull,
      up = train.vehicles.map(v => v.panto);
    CFG.train.custom = tl.to;
    tl.to = null;
    keep();
    scene.remove(train.group);
    train.dispose();
    build();
    // (its couplings as they were: it does not stretch)
    st.pull = pull;
    slack = slack.map((s, i) => was[i] ?? pull);
    was.forEach((s, i) => (train.vehicles[i].panto = up[i]));
    place();
  }
  function tail(dt) {
    if (!tl.stage) return;
    const js = JOURNEY.st;
    // (sent on meanwhile: the train is as it will be)
    if (js.phase === 'run') {
      if (tl.to) retail();
      untail();
      LINE.refit(true);
      return;
    }
    js.wait = Math.max(js.wait, 8);
    tl.t += dt;
    const go = s => Object.assign(tl, { stage: s, t: 0, v: 0 }),
      // (up to a coupling: slowly at the end)
      near = d => Math.min(PACE.one * 0.8, tl.v + PULL * 0.7 * dt, Math.sqrt(2 * 0.25 * d) + 0.15);
    if (tl.stage === 'come') {
      tl.v = near(tl.d);
      tl.d = Math.max(0, tl.d - tl.v * dt);
      if (tl.d === 0) go('tie');
    } else if (tl.stage === 'tie') {
      if (tl.t > 5) go('off');
    } else if (tl.stage === 'off') {
      tl.v = Math.max(-PACE.one * 0.8, tl.v - PULL * 0.6 * dt);
      tl.off += tl.v * dt;
      // (all of them out of the frame on the left)
      const x = train.vehicles.slice(0, tl.from).reduce((a, v) => a + v.length, 0);
      if (tl.off - x < Math.min(frame()[0], -x - 60) - 12) {
        retail();
        go('gap');
      }
    } else if (tl.stage === 'gap') {
      if (tl.t > 6) go('on');
    } else if (tl.stage === 'on') {
      tl.v = near(-tl.off);
      tl.off = Math.min(0, tl.off + tl.v * dt);
      if (tl.off === 0) go('untie');
    } else if (tl.stage === 'untie') {
      if (tl.t > 5) go('leave');
    } else {
      tl.v = Math.max(-PACE.one, tl.v - PULL * dt);
      tl.d -= tl.v * dt;
      if (tl.d > Math.max(80, -frame()[0] - train.length) + 40) {
        untail();
        JOURNEY.refresh();
        LINE.refit(true);
        return;
      }
    }
    const moves = tl.stage === 'off' || tl.stage === 'on';
    train.vehicles.forEach((v, i) => (v.run = moves && i >= tl.from ? tl.v : 0));
    tl.sw.tick(dt, { v: tl.v, night: KIT.U.night.value, pantograph: 0 });
  }

  /* its mass, and the pull of the locomotives that have what they need: looked at twice a second — wagons are loaded,
     a pantograph goes up */
  function traction() {
    if (!tr || tr.of !== train || T - tr.at > 0.5 || T < tr.at)
      tr = Object.assign(TRACTION.of(train.vehicles), { of: train, at: T });
    return tr;
  }
  const brake = () => TRACTION.brake(traction());
  /* the most there is to be seen of a speed: slower where the journey is (over a sea: js/strait.js), so that a
     kilometre of the route is as many metres everywhere */
  const cap = () => (VMAX * (JOURNEY.speed() || JOURNEY.KMH.land * CFG.timeScale)) / (JOURNEY.KMH.land * CFG.timeScale);
  /* m it takes to come to a stand from the speed it has, as it brakes for a station (`want`) */
  const needs = () => (st.v * st.v) / (2 * brake() * 0.7);
  /* the speed the journey asks for, in m/s on screen */
  function want() {
    const cruise = Math.min(cap(), JOURNEY.speed() / 3.6, GAUGE.limit(brake() * 0.7), STRAIT.limit(brake() * 0.7)),
      sx = LINE.stopX();
    // a station ahead (js/line.js): the train brakes to the point its nose is to stand at, and stands there
    // whatever the journey's clock says — till it is under way to another city
    if (sx != null) {
      const d = sx - st.x;
      if (d <= 0.05) return 0;
      return Math.min(cruise || VMAX * 0.6, Math.sqrt(2 * brake() * 0.7 * d) + 0.15);
    }
    return JOURNEY.st.phase === 'run' ? cruise : 0;
  }
  /* … no faster than a passing loop allows (js/loop.js) */
  const allowed = () => Math.min(want(), LOOP.limit(brake() * 0.7));

  const stand = () => {
    train.group.position.set(st.x - ORIGIN.x, LAND.RAIL_Y, LAND.TRACKS.ours);
    train.group.rotation.set(0, 0, 0);
    if (tl.sw)
      tl.sw.group.position.set(
        st.x - ORIGIN.x - train.length - st.stretch + tl.off - tl.d,
        LAND.RAIL_Y,
        LAND.TRACKS.ours
      );
  };
  function update(dt) {
    if (dt > 0) {
      shunt(dt);
      tail(dt);
    }
    // (it is through a changer, or the change was not seen: it is on the rails there are)
    if (!sh.stage && st.gauge !== rails() && !due() && !GAUGE.changer()) st.gauge = rails();
    // (aboard a ferry it stands, and goes where the ship goes)
    const carried = STRAIT.ride(dt),
      // (nor does it leave with a door open)
      w = sh.stage || tl.stage || carried !== null || (st.v === 0 && st.doors > 0) ? 0 : allowed(),
      v0 = st.v;
    st.v = st.v < w ? Math.min(w, st.v + TRACTION.pull(traction(), st.v) * dt) : Math.max(w, st.v - brake() * dt);
    st.x += st.v * dt + (carried || 0);
    stand();
    /* the couplings' play: under power the train is drawn out, on the brake it runs in — one coupling after another
       from the locomotive back (a long freight takes seconds to do it) */
    if (dt > 0) {
      const a = (st.v - v0) / dt;
      if (a > 0.02) st.pull = 1;
      else if (a < -0.02) st.pull = -1;
      if (!sh.stage)
        for (let i = 1; i < slack.length; i++)
          if (i === 1 || Math.abs(slack[i - 1] - st.pull) < 0.25)
            slack[i] += Math.max(-RUN * dt, Math.min(RUN * dt, st.pull - slack[i]));
      // (how hard its diesels work: js/smoke.js; what is shunted looks after itself)
      const alone = !!sh.stage || !!tl.stage,
        work = alone ? null : TRACTION.work(traction(), st.v, a);
      for (const v of train.vehicles) v.work = work;
      place();
      // (each electric's pantograph is up where there is a wire over it, and will be till it could be down)
      for (const v of train.vehicles) {
        if (!v.electric) continue;
        const x = st.x + v.mesh.position.x,
          up = WIRES.at(x) && WIRES.at(x + 20 + (st.v * 1.1) / PANTO) ? 1 : 0;
        v.panto += Math.max(-PANTO * dt, Math.min(PANTO * dt, up - v.panto));
      }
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
    LOOP.lay(train.vehicles, st.x, LAND.TRACKS.ours, LOOP.own);
    // (the locomotives that leave the hall: into its siding)
    if (sh.stage === 'off' && sh.to && GAUGE.siding())
      LOOP.lay(train.vehicles.slice(0, sh.n), st.x, LAND.TRACKS.ours, GAUGE.siding());
    /* a passenger train's doors open once it stands at a station — at the end of its journey as well (the user,
       2026-12-23: never saw one open; they did at the stops on the way only) — and close before it leaves; a goods
       train's vans, while they are loaded */
    const js = JOURNEY.st,
      // (at the journey's end nothing leaves by itself: the clock there goes round and round)
      leaves = js.phase !== 'arrived' && js.wait > 0 && js.wait < 1.2 / DOORS,
      open =
        st.v < 0.01 &&
        LINE.standing() &&
        !LINE.border() &&
        !sh.all &&
        (kind === 'pass' ? js.phase !== 'run' && !leaves : LINE.job() === 'goods');
    wheels();
    st.doors = open ? Math.min(1, st.doors + DOORS * dt) : Math.max(0, st.doors - DOORS * dt);
    train.tick(dt, { v: st.v, night: KIT.U.night.value, doors: st.doors });
  }

  return {
    init,
    set,
    keep,
    recall,
    update,
    settle,
    adopt,
    exchange,
    /* wagons being left at a yard, others put on: null, or { stage, from, off, to } */
    get exchanging() {
      return tl.stage ? tl : null;
    },
    /* the origin has moved */
    rebase: stand,
    /* it lies on what moves: tilt(group, x, y, z) puts it there (js/strait.js) */
    carried: tilt => tilt(train.group, st.x - ORIGIN.x, LAND.RAIL_Y, LAND.TRACKS.ours),
    st,
    ready: () => !!train,
    traction,
    /* its locomotive (or all of it) being changed: null, or { stage, off, all } */
    get shunting() {
      return sh.stage ? sh : null;
    },
    wrong,
    /* where the locomotive that is being changed is coupled, from the nose (m); null: none is */
    couplingX() {
      if (!sh.stage || sh.all || sh.stage === 'couple') return null;
      const v = train.vehicles.find(q => !q.eng);
      return v ? v.mesh.position.x + v.length / 2 : null;
    },
    /* what is at its head now, and what would be in a state { wire, theme } */
    headKey: () => key,
    headIn: state => RAILS.headKey(dress(state)),
    length: () => train.length,
    head: () => st.x - ORIGIN.x,
    vehicles: () => train.vehicles,
    kind: () => kind,
    /* the list it was built from (a copy), and how many times it has been built */
    list: () => listed().map(q => ({ ...q })),
    gen: () => gen,
    VMAX,
    cap,
    brake: () => brake() * 0.7,
    needs,
  };
})();
