'use strict';
/* The visible train, and what comes the other way: consists of the models (js/stock.js). Stage 3 brings the consist
   editor and the themes by region; until then one passenger train and one mixed freight, both of the Soviet theme.
   `x` is the locomotive's nose in world metres along the line (float64); in the scene it is x − ORIGIN.x. The visible
   speed follows the journey: under way the geographic speed, kept believable (≤ VMAX); at a stop it brakes to a stand. */

const TRAIN = (() => {
  const VMAX = 120 / 3.6; // m/s on screen, whatever the time scale
  const ACC = 0.45; // m/s²
  const BRAKE = 0.8; // m/s²
  const DOORS = 0.6; // 1/s: how fast the doors open and close
  const st = { x: 0, v: 0, doors: 0 };
  let train;

  function init(scene) {
    train = STOCK.consist(
      [
        'sov-electric',
        'sov-baggage',
        'sov-sleeper',
        'sov-sleeper',
        'sov-sleeper',
        'sov-diner',
        'sov-compartment',
        'sov-compartment',
        'sov-first',
        'sov-sleeper',
      ],
      { seed: CFG.seed }
    );
    scene.add(train.group);
  }

  /* the speed the journey asks for, in m/s on screen */
  function want() {
    if (JOURNEY.st.phase !== 'run') return 0;
    return Math.min(VMAX, JOURNEY.speed() / 3.6);
  }

  function update(dt) {
    const w = want();
    st.v = st.v < w ? Math.min(w, st.v + ACC * dt) : Math.max(w, st.v - BRAKE * dt);
    st.x += st.v * dt;
    train.group.position.set(st.x - ORIGIN.x, LAND.RAIL_Y, LAND.TRACKS.ours);
    // the doors open once it stands at a station, and close before it leaves
    const open = JOURNEY.st.phase === 'dwell' && st.v < 0.01 ? 1 : 0;
    st.doors = open ? Math.min(1, st.doors + DOORS * dt) : Math.max(0, st.doors - DOORS * dt);
    train.tick(dt, { v: st.v, night: KIT.U.night.value, doors: st.doors, pantograph: 1 });
  }

  return { init, update, st, length: () => train.length, head: () => st.x - ORIGIN.x };
})();

/* Now and then a train the other way, on the far track: made once, shown while it passes. Stage 7 brings the real
   traffic (passenger and freight, overtaking, waiting in loops). */
const ONCOMING = (() => {
  const EVERY = [70, 220]; // s between trains
  const SPEED = [55, 100]; // km/h
  const st = { on: false, x: 0, v: 0, wait: 30 };
  let group,
    train,
    rnd = null;

  function init(scene) {
    rnd = seeded(CFG.seed * 7717 + 3);
    // a mixed freight behind two sections of electric or diesel: whatever the yard had, in the order it came
    const cars = [],
      D = STOCK.DEFS,
      pick = list => list[Math.floor(rnd() * list.length)],
      kinds = Object.keys(D).filter(n => D[n].theme === 'soviet' && D[n].kind === 'freight');
    for (let i = 0; i < 20; i++) {
      const name = pick(kinds),
        cargo = D[name].cargo ? pick(D[name].cargo) : undefined;
      // (wagons of a kind often travel in twos and threes)
      for (let k = rnd() < 0.45 ? 2 : 1; k > 0 && cars.length < 20; k--)
        cars.push({ name, cargo, livery: pick(Object.keys(D[name].liveries)) });
    }
    train = STOCK.consist([pick(['sov-freight-electric', 'sov-freight-diesel']), ...cars], { seed: CFG.seed + 50 });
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
      st.wait -= dt;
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

  return { init, update, rebase, st };
})();
