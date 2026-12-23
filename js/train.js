'use strict';
/* The visible train, and what comes the other way: consists of the models (js/stock.js), put together by
   js/consist.js from `CFG.train` — a theme, a preset, a number of cars (or a list made by hand).
   `x` is the locomotive's nose in world metres along the line (float64); in the scene it is x − ORIGIN.x. The visible
   speed follows the journey: under way the geographic speed, kept believable (≤ VMAX); at a stop it brakes to a stand.

   **What pulls it** is by the railway it is on (js/rails.js `dress`: wires or none, whose country). Where that
   changes the train stops, and the locomotive is changed before one's eyes (`sh`): it is uncoupled and runs on ahead
   out of the frame, another backs onto the train; the coaches stand where they stood. A train that is to be the
   country's (`CFG.train.auto`) is another altogether when a trip begins in another theme's country: the whole of it
   leaves, the other draws in from behind. The journey's clock waits for it.

   **Its gauge** (`st.gauge`, mm) is that of the rails it is on. In the hall where that changes (js/gauge.js) the
   locomotive goes, the cars are lifted, their bogies roll out ahead of them and the others in from behind — what is
   in the frame of them: one that has left it on the right comes in again on the left, of the new gauge —, the cars
   are let down, the next locomotive comes. In a changer each bogie changes as it passes.

   **Beside a yard** (`tl`, `exchange`: js/line.js decides) a goods train leaves its last wagons and is given others:
   the yard's diesel comes up from behind, draws them away out of the frame, comes back with the new ones. */

const TRAIN = (() => {
  const VMAX = 120 / 3.6; // m/s on screen, whatever the time scale
  const ACC = { pass: 0.45, freight: 0.22 }; // m/s²: a freight gathers way slowly
  const BRAKE = { pass: 0.8, freight: 0.5 }; // m/s²
  const DOORS = 0.6; // 1/s: how fast the doors open and close
  const SLACK = { pass: 0.05, freight: 0.11 }; // m of play in a coupling
  const RUN = 6; // 1/s: how fast one coupling runs in or out; the next follows it
  const SWAY = 0.0045; // rad: how far a vehicle rolls on its springs at speed
  const st = { x: 0, v: 0, doors: 0, pull: 1, stretch: 0, t: 0, gauge: 0 };
  let train,
    scene,
    kind = 'pass',
    gen = 0,
    slack = [],
    key = ''; // the locomotives at its head (`RAILS.headKey`)
  /* the change of locomotives: stage '' | wait | off | gap | (lift | roll | down) | on | couple, `off`: how far what
     moves is from its place (m, + ahead), its speed, `n`: how many vehicles move, `all`: the whole train changes;
     `to`: the gauge it is given in the hall (0: none), `lift` 0 … 1 of the jacks, `came`: the other locomotive is
     there; the bogies' way: `s` m of `len`, those from `a` on (world x) */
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
    s: 0,
    a: 0,
    len: 0,
  };
  /* wagons left at a yard, others put on: stage '' | come | tie | off | gap | on | untie | leave; `from`: the first of
     the vehicles that goes, `off`: how far they are from their place (m, never ahead of it), `d`: how far the yard's
     diesel (`sw`, a consist of its own) is behind what it couples to, `to`: the list afterwards, till they are on */
  const tl = { stage: '', from: 0, off: 0, d: 0, v: 0, t: 0, sw: null, to: null };
  const JACK = 9, // s: up, or down
    ROLL = 7; // m/s: the bogies on their cable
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
    dress = state => RAILS.dress(listed(), state, { auto: CFG.train.auto, made: !!CFG.train.made, seed: CFG.seed });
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
      rolls = sh.stage === 'roll';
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
          dx = 0;
        if (sh.to) {
          if (!car) g = sh.came ? sh.to : g;
          else if (sh.stage === 'down') g = sh.to;
          else if (rolls) {
            if (x > sh.a && x < sh.a + sh.len) dx = sh.s;
            if (!dx || x + dx > sh.a + sh.len) g = sh.to;
            if (x + dx > sh.a + sh.len) dx -= sh.len;
          }
        } else if (c && x > c.x) g = c.border.g[1];
        v.rail(k, g / 1000, v.flip ? -dx : dx, -y);
      });
    });
  }
  function build() {
    if (!st.gauge) st.gauge = rails();
    const state = railway(),
      list = dress(state).map(q => ({ ...q, n: q.eng ? 0 : q.item + 1 }));
    kind = CONSIST.kindOf(list);
    key = RAILS.headKey(list);
    train = STOCK.consist(list, { seed: CFG.seed });
    gen++;
    // every coupling stretched: a train that stands was brought to a stand under power
    slack = train.vehicles.map(() => 1);
    st.pull = 1;
    for (const v of train.vehicles) {
      v.electric = v.def.power === 'electric';
      v.panto = v.electric && state.wire ? 1 : 0;
    }
    scene.add(train.group);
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
    // (a train that is to be the country's, and none is kept: the one of the country it starts in)
    if (CFG.train.auto && !CFG.train.kept) CFG.train.theme = railway().theme;
    scene = sc;
    build();
  }
  /* another train: the same place on the line, the same speed; the old one's meshes are let go (their templates
     and geometries stay: the next train of the theme uses them again) */
  function set(o = {}) {
    Object.assign(CFG.train, o);
    // (`made`: put together by hand — a list may also be what a terminal or a yard made of a preset)
    if (o.custom !== undefined && o.made === undefined) CFG.train.made = !!o.custom;
    if (!train) return;
    untail();
    Object.assign(sh, { stage: '', to: 0, lift: 0, came: false });
    scene.remove(train.group);
    train.dispose();
    build();
    JOURNEY.refresh();
    update(0);
    // (the stations ahead are laid by what the train is: js/line.js)
    if (typeof LINE !== 'undefined') LINE.refit();
  }

  /* kept over a restart: what it is made of, and whether it is the country's */
  function keep() {
    const { theme, preset, cars, custom, auto, made } = CFG.train;
    STORE.set('train', { theme, preset, cars, custom, auto, made });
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
      Object.assign(sh, { stage: 'wait', t: 0, off: 0, v: 0, all: other(), need: false });
      Object.assign(sh, { to: due() ? JOURNEY.gauge.g[1] : 0, lift: 0, came: false, s: 0 });
      sh.n = sh.all ? train.vehicles.length : train.vehicles.filter(v => v.eng).length;
    }
    js.wait = Math.max(js.wait, 8);
    sh.t += dt;
    const top = sh.all ? PACE.all : PACE.one,
      len = train.vehicles.slice(0, sh.n).reduce((a, v) => a + v.length, 0),
      go = s => Object.assign(sh, { stage: s, t: 0 });
    if (sh.stage === 'wait') {
      if (sh.t > 3 && (!sh.all || st.doors < 0.01)) go('off');
    } else if (sh.stage === 'off') {
      // (nothing at the head of a set that drives itself: nothing goes)
      sh.v = Math.min(top, sh.v + PULL * dt);
      sh.off += sh.v * dt;
      if (!sh.n || sh.off > Math.max(120, frame()[1]) + len + 15) {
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
        // (the stretch of the line that is in the frame, and a bogie's length more each way)
        const [a, b] = frame();
        Object.assign(sh, { s: 0, v: 0, a: st.x + a - 6, len: b - a + 12 });
        go('roll');
      }
    } else if (sh.stage === 'roll') {
      const d = sh.len - sh.s;
      sh.v = Math.min(ROLL, sh.v + 0.8 * dt, Math.sqrt(2 * 0.6 * d) + 0.15);
      sh.s = Math.min(sh.len, sh.s + sh.v * dt);
      if (sh.s === sh.len) {
        sh.v = 0;
        go('down');
      }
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
    train.vehicles.forEach((v, i) => (v.run = i < sh.n === (sh.stage !== 'roll') ? way * sh.v : 0));
  }
  function done() {
    Object.assign(sh, { stage: '', off: 0, v: 0, t: 0, all: false, to: 0, lift: 0, came: false });
    for (const v of train.vehicles) v.run = undefined;
    JOURNEY.refresh();
    LINE.refit(true);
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

  /* the most there is to be seen of a speed: slower where the journey is (over a sea: js/strait.js), so that a
     kilometre of the route is as many metres everywhere */
  const cap = () => (VMAX * (JOURNEY.speed() || JOURNEY.KMH.land * CFG.timeScale)) / (JOURNEY.KMH.land * CFG.timeScale);
  /* the speed the journey asks for, in m/s on screen */
  function want() {
    const cruise = Math.min(
        cap(),
        JOURNEY.speed() / 3.6,
        GAUGE.limit(BRAKE[kind] * 0.7),
        STRAIT.limit(BRAKE[kind] * 0.7)
      ),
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
      w = sh.stage || tl.stage || carried !== null ? 0 : want(),
      v0 = st.v;
    st.v = st.v < w ? Math.min(w, st.v + ACC[kind] * dt) : Math.max(w, st.v - BRAKE[kind] * dt);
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
    // a passenger train's doors open once it stands at a station, and close before it leaves
    const open =
      kind === 'pass' &&
      JOURNEY.st.phase === 'dwell' &&
      st.v < 0.01 &&
      LINE.stopX() != null &&
      !LINE.border() &&
      !sh.all
        ? 1
        : 0;
    wheels();
    st.doors = open ? Math.min(1, st.doors + DOORS * dt) : Math.max(0, st.doors - DOORS * dt);
    train.tick(dt, { v: st.v, night: KIT.U.night.value, doors: st.doors });
  }

  return {
    init,
    set,
    keep,
    update,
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
    what = '',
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
    const r = JOURNEY.route;
    if (!r) return 'soviet |1520';
    // (under wires an electric, a diesel where there are none)
    return (
      RAILS.themeOf(WORLD.countryAt(r, JOURNEY.st.km)) +
      (RAILS.at(r, JOURNEY.st.km).wire ? '' : ' -') +
      ' |' +
      WORLD.gaugeAt(r, JOURNEY.st.km)
    );
  }
  function make() {
    if (train) {
      scene.remove(group);
      train.dispose();
    }
    const preset = ['mixed', 'bulk', 'tank', 'box', 'mixed', 'express'][Math.floor(rnd() * 6)];
    what = region();
    theme = what.split(' ')[0];
    const seed = CFG.seed + 50 + Math.floor(rnd() * 99),
      wire = !what.includes(' -'),
      gauge = +what.split('|')[1],
      list = CONSIST.list({ theme, preset, cars: preset === 'express' ? 10 : 20 }, seed);
    train = STOCK.consist(RAILS.dress(list, { wire, theme }, { seed }), { seed: CFG.seed + 50 });
    for (const v of train.vehicles) v.wheels.forEach((w, k) => v.rail(k, gauge / 1000));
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
      if (what !== region()) make();
      st.wait -= dt;
      // (none passes a train that is being looked at at a border)
      // (… nor comes through where the gauge changes: its bogies would be the wrong ones on one side of it)
      if (
        LINE.border() ||
        LINE.places.some(p => p.gauge && Math.abs(p.x - cx) < p.half + half + 500) ||
        STRAIT.list.some(L => L.kind === 'ferry' && L.x0 < cx + half + 700 && L.x1 > cx - half - 300)
      )
        st.wait = Math.max(st.wait, 12);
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
