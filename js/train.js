'use strict';
/* The visible train, and what comes the other way: consists of the models (js/stock.js). Stage 3 brings the consist
   editor and the themes by region; until then one passenger train and one freight, both of the Soviet theme.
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
    train = STOCK.consist(['sov-electric', ...Array(9).fill('sov-sleeper')], { seed: CFG.seed });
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
    // a mixed freight: gondolas of coal and ore, flats with whatever was lashed to them
    const cars = [],
      flats = STOCK.DEFS['sov-flat'].cargo.filter(c => c !== 'none'),
      heaps = ['coal', 'coal', 'ore', 'gravel', 'sand'],
      colours = Object.keys(STOCK.DEFS['sov-gondola'].liveries);
    for (let i = 0; i < 18; i++) {
      if (rnd() < 0.55) {
        const cargo = heaps[Math.floor(rnd() * heaps.length)];
        cars.push({ name: 'sov-gondola', cargo, livery: colours[Math.floor(rnd() * colours.length)] });
      } else cars.push({ name: 'sov-flat', cargo: flats[Math.floor(rnd() * flats.length)] });
    }
    train = STOCK.consist([{ name: 'sov-electric', livery: 'blue' }, ...cars], { seed: CFG.seed + 50 });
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
