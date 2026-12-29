'use strict';
/* What flies over the line (stage 7, part 4), one kind at a time: birds in a skein by day; by a great city an airliner
   that comes in to land, or climbs away, and a helicopter; hot-air balloons on a still, clear morning or evening.
   Each crosses the frame once, at a height the camera sees (`sky`: the frame's upper edge at that distance — the long
   lens shows seven degrees of sky, no more), and is let go. */
const ALOFT = (() => {
  const WAIT = [30, 95], // s between them
    /* … and before another of the same kind, min (the user, 2026-12-30: four airliners in five minutes, where by night
       there is nothing else to come); by a city of HUB people and more two thirds of it */
    QUIET = { airliner: [6, 12], helicopter: [8, 16] },
    HUB = 5e6,
    CITY = 5e5, // people: a city with an airport
    REACH = 75; // km from it
  let scene = null,
    rnd = null,
    wait = 14,
    force = '',
    clock = 0, // s
    job = null; // what is to be made, a mesh a step
  const list = [], // { u, kind, x, y, z, vx, vy, … }
    due = { airliner: 0, helicopter: 0 }, // by that clock: none before
    count = {};
  function init(sc) {
    scene = sc;
    rnd = seeded(CFG.seed * 911 + 5);
  }
  const any = l => l[Math.floor(rnd() * l.length)];
  /* the great city near by, or null */
  function city() {
    const p = JOURNEY.where();
    if (!p) return null;
    return WORLD.cities.find(
      c => c.pop >= CITY && Math.abs(c.lat - p.lat) < 1 && WORLD.gcKm(c.lat, c.lon, p.lat, p.lon) < REACH
    );
  }
  function chances() {
    const el = SKY.state.el,
      W = WEATHER.cur,
      P = CLIME.here,
      foul = W.storm > 0.2 || W.rain > 0.5,
      big = !!city() && W.fog < 0.4;
    return {
      birds: el > -2 && !foul ? (P.S.bare > 0.6 ? 1.5 : 3.5) : 0,
      airliner: big && W.storm < 0.4 && clock >= due.airliner ? 3 : 0,
      helicopter: big && !foul && clock >= due.helicopter ? 0.9 : 0,
      balloon:
        el > 1 && el < 24 && W.cover < 0.55 && W.rain < 0.02 && W.fog < 0.2 && W.wind < 1.3 && P.near < 350 ? 1.1 : 0,
    };
  }
  /* the height the frame ends at, d metres from the camera */
  const _d = new THREE.Vector3();
  function top(cam, d) {
    cam.getWorldDirection(_d);
    return cam.position.y + d * Math.tan((cam.fov * Math.PI) / 360 + Math.asin(clamp(_d.y, -1, 1)));
  }
  const KIND = {
    /* → what is laid out: [{ name, livery, z, vx, up: its height at the frame's middle as a share of the sky there,
       vy, scale }] */
    birds() {
      const n = rnd() < 0.35 ? 2 : 1,
        dir = rnd() < 0.5 ? 1 : -1,
        sea = CLIME.here.wet > 0.4,
        z = -70 - rnd() * 130,
        up = 0.35 + rnd() * 0.45;
      return Array.from({ length: n }, (_, i) => ({
        name: 'bird-flock',
        livery: sea ? 'white' : rnd() < 0.7 ? 'grey' : 'black',
        z: z - i * 22,
        vx: dir * (12 + rnd() * 3),
        up: up - i * 0.12,
        scale: 1.5,
        lag: i * 21,
      }));
    },
    airliner() {
      const lands = rnd() < 0.68,
        dir = rnd() < 0.5 ? 1 : -1;
      return [
        {
          name: 'sky-airliner',
          livery: any(Object.keys(INFRA.DEFS['sky-airliner'].liveries)),
          z: -430 - rnd() * 330,
          vx: dir * (lands ? 70 : 82),
          vy: lands ? -3.7 : 7,
          tilt: lands ? 0.045 : 0.15, // (its nose is up either way)
          up: 0.45 + rnd() * 0.25,
          scale: 1.15,
        },
      ];
    },
    helicopter() {
      const dir = rnd() < 0.5 ? 1 : -1;
      return [
        {
          name: 'sky-helicopter',
          livery: any(Object.keys(INFRA.DEFS['sky-helicopter'].liveries)),
          z: -190 - rnd() * 190,
          vx: dir * 48,
          tilt: -0.1,
          up: 0.4 + rnd() * 0.3,
        },
      ];
    },
    balloon() {
      const n = 2 + Math.floor(rnd() * 2),
        lv = Object.keys(INFRA.DEFS['sky-balloon'].liveries),
        a = Math.floor(rnd() * lv.length);
      return Array.from({ length: n }, (_, i) => ({
        name: 'sky-balloon',
        livery: lv[(a + i) % lv.length],
        z: -330 - i * 130 - rnd() * 90,
        vx: 1.5 + rnd(),
        vy: 0.15 * (rnd() - 0.4),
        up: 0.2 + rnd() * 0.4,
        lag: i * (35 + rnd() * 45),
      }));
    },
  };
  function call(dt, cam) {
    if (job) {
      const q = job.plan[job.made.length];
      if (q) {
        const u = INFRA.staged(() => INFRA.make(q.name, { livery: q.livery, seed: rnd() }));
        if (u) job.made.push(u);
        return;
      }
      const j = job;
      job = null;
      return launch(j, cam);
    }
    if ((wait -= dt) > 0) return;
    const c = force ? { [force]: 1 } : chances(),
      sum = Object.values(c).reduce((a, b) => a + b, 0);
    wait = 10;
    if (!(sum > 0)) return;
    let v = rnd() * sum;
    const kind = Object.keys(c).find(k => (v -= c[k]) < 0);
    // (the camera high over a station: hardly any sky)
    if (!kind || top(cam, 400) < LAND.height(cam.position.x + ORIGIN.x, -300) + 24) return;
    job = { kind, plan: KIND[kind](), made: [] };
  }
  function launch(j, cam) {
    const cx = cam.position.x + ORIGIN.x,
      tan = Math.tan((cam.fov * Math.PI) / 360) * cam.aspect;
    j.plan.forEach((q, i) => {
      const u = j.made[i],
        d = cam.position.z - q.z,
        half = d * tan,
        // (it comes in on the side the train and it meet at)
        rel = q.vx - TRAIN.st.v,
        s = rel > 0 ? -1 : 1,
        x = cx + s * (half + 40 + (q.lag || 0)),
        ground = LAND.height(cx, q.z),
        low = ground + (q.name === 'bird-flock' ? 9 : q.name === 'sky-airliner' ? 38 : 22),
        size = (u.mesh.geometry.boundingSphere.radius || 4) * (q.scale || 1),
        high = Math.max(low + 4, top(cam, d) - size * 0.7),
        y = lerp(low, high, clamp(q.up, 0, 1)),
        // (at its height when it is in the middle of the frame)
        t = Math.abs(rel) > 1 ? (half + 40) / Math.abs(rel) : 0;
      u.mesh.castShadow = false;
      u.mesh.scale.setScalar(q.scale || 1);
      scene.add(u.mesh);
      list.push({ ...q, u, kind: j.kind, x, y: y - (q.vy || 0) * t, t: rnd() * 9, gone: 0 });
    });
    count[j.kind] = (count[j.kind] || 0) + 1;
    if (QUIET[j.kind] && !force) {
      const c = city();
      due[j.kind] = clock + 60 * lerp(...QUIET[j.kind], rnd()) * (c && c.pop >= HUB ? 0.67 : 1);
    }
    force = '';
    for (const b of list) stand(b);
  }
  function stand(b) {
    const m = b.u.mesh,
      sway = b.kind === 'birds' ? 0.9 * Math.sin(b.t * 0.5) : b.kind === 'balloon' ? 1.2 * Math.sin(b.t * 0.13) : 0;
    m.position.set(b.x - ORIGIN.x, b.y + sway, b.z);
    m.rotation.set(0, b.vx < 0 ? Math.PI : 0, b.tilt || 0, 'YXZ');
    b.u.set({ t: b.t });
  }
  function drop(b) {
    scene.remove(b.u.mesh);
    forget(b.u.mesh);
    list.splice(list.indexOf(b), 1);
  }
  function update(dt, cam) {
    clock += dt;
    if (!list.length) call(dt, cam);
    const cx = cam.position.x + ORIGIN.x,
      tan = Math.tan((cam.fov * Math.PI) / 360) * cam.aspect;
    for (const b of [...list]) {
      b.t += dt;
      b.x += b.vx * dt;
      b.y += (b.vy || 0) * dt;
      stand(b);
      const half = (cam.position.z - b.z) * tan + 60,
        off = b.x < cx - half ? -1 : b.x > cx + half ? 1 : 0;
      b.gone = off && (b.vx - TRAIN.st.v) * off > -0.5 ? b.gone + dt : 0;
      if (b.gone > 2 || b.t > 400) drop(b);
      if (!list.length) wait = lerp(WAIT[0], WAIT[1], rnd());
    }
  }
  function reset() {
    for (const b of [...list]) drop(b);
    job = null;
    wait = clamp(wait, 4, 20);
  }
  return {
    KINDS: Object.keys(KIND),
    init,
    update,
    reset,
    chances,
    list,
    count,
    due,
    /* none from now on (tests that count what is in the scene) */
    rest() {
      reset();
      wait = Infinity;
    },
    /* the next one, now (tests, previews) */
    ask(kind) {
      reset();
      force = kind;
      wait = 0;
    },
  };
})();
