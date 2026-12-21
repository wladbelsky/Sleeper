'use strict';
/* The visible train, and what comes the other way. Stage 1: stand-ins of boxes (a locomotive and its cars) so the
   camera has something to frame; the models stage brings the real rolling stock, stage 3 the consist editor.
   `x` is the locomotive's nose in world metres along the line (float64); in the scene it is x − ORIGIN.x. The visible
   speed follows the journey: under way the geographic speed, kept believable (≤ VMAX); at a stop it brakes to a stand. */

/* a stand-in consist: boxes, made once; `kinds` per vehicle ('loco', 'coach', 'box', 'tank', 'hopper') */
const STANDIN = (() => {
  let BOX, MAT;
  const LEN = { loco: 20, coach: 24.5, box: 15, tank: 13, hopper: 14 };
  const GAP = 1.4;
  function init() {
    BOX = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const m = (c, r = 0.6, me = 0.1) =>
      new THREE.MeshStandardNodeMaterial({ color: new THREE.Color(c), roughness: r, metalness: me });
    MAT = {
      green: m('#2f5e46'),
      red: m('#a8322a'),
      coach: m('#3d6b4f'),
      cream: m('#d9cfa8'),
      blue: m('#2c4f7a'),
      rust: m('#7a3e2a'),
      black: m('#2a2c30', 0.5, 0.3),
      grey: m('#8a8f94', 0.5, 0.4),
      roof: m('#6d7378', 0.7, 0.3),
      bogie: m('#24272b', 0.8, 0.4),
      glass: m('#1b2a33', 0.2, 0.6),
    };
  }
  function vehicle(kind, colours) {
    const g = new THREE.Group(),
      len = LEN[kind],
      add = (cx, cy, sx, sy, sz, col) => {
        const m = new THREE.Mesh(BOX, MAT[col]);
        m.position.set(cx, cy, 0);
        m.scale.set(sx, sy, sz);
        m.castShadow = m.receiveShadow = true;
        g.add(m);
      },
      y0 = 1.05;
    for (const bx of [-len * 0.18, -len * 0.82]) add(bx, 0.05, 3, 0.95, 2.5, 'bogie');
    if (kind === 'tank') {
      add(-len / 2, y0, len - 0.4, 0.35, 2.9, 'black');
      add(-len / 2, y0 + 0.35, len - 1, 2.6, 2.7, colours.tank || 'black');
    } else if (kind === 'hopper') {
      add(-len / 2, y0, len - 0.4, 3.1, 3.1, colours.hopper || 'grey');
    } else {
      add(-len / 2, y0, len - 0.4, 3.2, 3.1, colours.body);
      add(-len / 2, y0 + 3.2, len - 0.8, 0.45, 2.7, 'roof');
      if (kind !== 'box') add(-len / 2, y0 + 1.1, len - 0.38, 0.32, 3.12, colours.stripe);
      if (kind === 'loco') add(-0.9, y0 + 1.6, 1.7, 1.0, 3.14, 'glass');
      if (kind === 'coach') for (let x = -len + 2.4; x < -1.5; x += 2.2) add(x, y0 + 1.7, 1.3, 0.9, 3.14, 'glass');
    }
    g.userData.len = len;
    return g;
  }
  /* a consist: a group of vehicles, each placed by its offset behind the nose */
  function consist(kinds, colours) {
    const group = new THREE.Group();
    let off = 0;
    for (const k of kinds) {
      const v = vehicle(k, k === 'loco' ? colours.loco : colours);
      v.userData.off = off;
      off += v.userData.len + GAP;
      group.add(v);
    }
    group.userData.length = off - GAP;
    return group;
  }
  return { init, consist };
})();

const TRAIN = (() => {
  const VMAX = 120 / 3.6; // m/s on screen, whatever the time scale
  const ACC = 0.45; // m/s²
  const BRAKE = 0.8; // m/s²
  const st = { x: 0, v: 0 };
  let group;

  function init(scene) {
    STANDIN.init();
    group = STANDIN.consist(['loco', 'coach', 'coach', 'coach', 'coach', 'coach'], {
      body: 'coach',
      stripe: 'cream',
      loco: { body: 'green', stripe: 'red' },
    });
    scene.add(group);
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
    group.position.set(st.x - ORIGIN.x, LAND.RAIL_Y, LAND.TRACKS.ours);
    for (const c of group.children) c.position.x = -c.userData.off;
  }

  return { init, update, st, length: () => group.userData.length, head: () => st.x - ORIGIN.x };
})();

/* Now and then a train the other way, on the far track: made once, shown while it passes. Stage 7 brings the real
   traffic (passenger and freight, overtaking, waiting in loops). */
const ONCOMING = (() => {
  const EVERY = [70, 220]; // s between trains
  const SPEED = [55, 100]; // km/h
  const st = { on: false, x: 0, v: 0, wait: 30 };
  let group,
    rnd = null;

  function init(scene) {
    rnd = seeded(CFG.seed * 7717 + 3);
    group = STANDIN.consist(
      [
        'loco',
        'loco',
        'box',
        'box',
        'tank',
        'tank',
        'tank',
        'hopper',
        'hopper',
        'box',
        'hopper',
        'hopper',
        'box',
        'tank',
      ],
      { body: 'rust', stripe: 'rust', tank: 'black', hopper: 'grey', loco: { body: 'blue', stripe: 'cream' } }
    );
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
    for (const c of group.children) c.position.x = -c.userData.off;
    // gone past the left edge, its last car too
    if (st.x + group.userData.length < cx - half - 200) {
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
