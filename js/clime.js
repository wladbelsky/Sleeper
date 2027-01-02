'use strict';
/* The land's nature along the scene's line (stage 5): BIOME's samples laid out in the scene's metres. The route's km
   and the scene's metres run at different speeds (js/line.js: at a high time scale the stretch between two cities is
   compressed), so what the land is like is *laid*, a node a kilometre, when something first asks for it — at the km
   the train will be at there (`LINE.kmAt`: by the places laid ahead, then by the speed it runs at now) — and stays: the segments of js/land.js and the stretches of
   js/country.js, whenever they are built, find the same land. When the journey gets on faster or slower than was
   reckoned (another time scale, a heavy train slow to gather way, a long stop) the land out of sight, from `HIDDEN` on, is laid again
   for where the train will be; only when the train is at once somewhere else is everything laid anew.
   `at(x)` → BIOME.mix's object at world x; `here` → at the train; `?biome=savanna&relief=<near>,<far>&month=1` for
   review sheets. */
const CLIME = (() => {
  const D = 1000, // m between two nodes
    STEP = 10, // m: what lies closer together is given the same land
    KEEP = 30000, // m behind the train
    HIDDEN = 6000, // m before the train: from here on the land may become another (out of sight, mountains too)
    CHECK = 1; // s
  const nodes = new Map(),
    cache = new Map();
  let fixed = null,
    checked = 0;

  const day = () => {
    const d = dateNow();
    return (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5;
  };
  function forced() {
    if (fixed !== null) return fixed;
    fixed = false;
    const key = URLQ.get('biome');
    if (BIOME.ROWS[key] || typeof JOURNEY === 'undefined') {
      const [near, far, elev] = (URLQ.get('relief') || '90,300,200').split(',').map(Number);
      fixed = BIOME.mix(
        BIOME.plain(BIOME.ROWS[key] ? key : 'broadleaf', +(URLQ.get('lat') || 50), { near, far, elev: elev || 200 }),
        day()
      );
    }
    return fixed;
  }
  /* km of the route per metre of the scene */
  function pace() {
    return 1 / LINE.metres(1);
  }
  function node(i) {
    let n = nodes.get(i);
    if (!n) {
      const r = JOURNEY.route,
        k = pace();
      const km = r ? LINE.kmAt(i * D, k) : 0;
      n = r ? BIOME.mix(BIOME.at(r, km, k * D), day()) : BIOME.mix(BIOME.plain('mixed'), day());
      n.span = k * D;
      n.km = km;
      n.day = day();
      nodes.set(i, n);
    }
    return n;
  }
  function at(x) {
    if (forced()) return fixed;
    const q = Math.round(x / STEP);
    let P = cache.get(q);
    if (!P) {
      const u = (q * STEP) / D,
        i = Math.floor(u),
        t = u - i;
      P = BIOME.between(node(i), node(i + 1), t * t * (3 - 2 * t));
      if (cache.size > 4000) cache.clear();
      cache.set(q, P);
    }
    return P;
  }
  /* `far`: the train is at once somewhere else — what is shown there is what is there */
  function reset(far) {
    nodes.clear();
    cache.clear();
    was = null;
    if (far) shown = -1;
  }
  /* the land out of sight is laid again: for the way as it is now */
  function relay() {
    const a = Math.ceil((TRAIN.st.x + HIDDEN) / D);
    for (const i of nodes.keys()) if (i >= a) nodes.delete(i);
    cache.clear();
    LAND.relay((a - 1) * D, Infinity, true);
  }
  /* will the train be somewhere else, when it comes to the land out of sight, than that shows? (the user, 2026-12-23: it
     was found out only under the train, and all of the scene was laid anew before one's eyes, the cars on the road
     gone — some minutes after the time scale was changed, and at 20× after a train had gathered way) */
  function off() {
    const r = JOURNEY.route;
    if (!r || forced()) return false;
    const k = pace(),
      x = TRAIN.st.x + HIDDEN;
    for (const [i, n] of nodes)
      if (i * D >= x && Math.abs(LINE.kmAt(i * D, k) - n.km) > Math.max(10, 3 * Math.max(n.span, k * D))) return true;
    return false;
  }
  /* is the train at once somewhere else (a second ago it was far from here)? The land under it may well be some way off:
     what lies before HIDDEN was laid at another pace, perhaps — that is no reason */
  let was = null;
  function lost() {
    const r = JOURNEY.route;
    if (!r || forced()) return false;
    const p = WORLD.along(r, JOURNEY.st.km),
      q = was;
    was = p;
    return !!q && nodes.size > 0 && WORLD.gcKm(p.lat, p.lon, q.lat, q.lon) > Math.max(30, 6 * pace() * D);
  }
  /* a new trip: what was laid ahead of the train was the last one's way (or, before the first, the city it stood in):
     what is out of sight is laid anew */
  let of = null;
  function turn() {
    const r = JOURNEY.route;
    if (of === r) return;
    if (of && nodes.size && !forced()) relay();
    of = r;
  }
  /* The train has stood for days where it arrived, and the season has gone on: the land is as it was on the day it was
     laid (a page left open in autumn had green lawns in January) */
  const AGED = 3; // days
  function aged() {
    if (!nodes.size || forced() || !JOURNEY.route || JOURNEY.st.phase !== 'arrived') return false;
    const n = nodes.values().next().value,
      d = Math.abs(day() - n.day);
    return Math.min(d, 365 - d) >= AGED;
  }
  let shown = -1;
  function update(dt) {
    if (typeof JOURNEY !== 'undefined') turn();
    const P = at(TRAIN.st.x);
    // the snow on what stands (js/kit.js), and how far one sees: it changes as the train goes, not at once
    const k = shown < 0 ? 1 : 1 - Math.exp(-dt / 6),
      far = Math.max(420, (P.air + 14000 * smoothstep(300, 1500, P.far)) * WEATHER.cur.see);
    shown = shown < 0 ? P.S.snow : lerp(shown, P.S.snow, k);
    KIT.U.snow.value = shown;
    // (what stands over the line is drawn no higher than twice what it is: js/land.js `above`)
    KIT.U.white.value = shown > 0.002 || P.S.snow > 0 || P.elev + 2 * Math.max(P.near, P.far) + 900 > P.S.line ? 1 : 0;
    // (sand lies in ripples: js/kit.js `sward`)
    KIT.U.sand.value = lerp(KIT.U.sand.value, P.dune || 0, k);
    if (SKY.U.fogFar) {
      SKY.U.fogFar.value = lerp(SKY.U.fogFar.value, far, k);
      SKY.U.fogNear.value = SKY.U.fogFar.value * 0.1;
    }
    checked += dt;
    if (checked < CHECK) return false;
    checked = 0;
    for (const i of nodes.keys()) if (i * D < TRAIN.st.x - KEEP) nodes.delete(i);
    if (lost()) {
      reset();
      return true;
    }
    if (off()) relay();
    return false;
  }
  /* the ground under a town's lawns there, as a colour of the kit's: the grass as it is on that day */
  function turf(P) {
    const c = [0, 1, 2].map(i => lerp(lerp(P.grass[i], P.dry[i], P.S.dry * 0.8), P.soil[i], clamp(P.bare, 0, 1) * 0.8));
    return new THREE.Color(c[0], c[1], c[2]).getHex();
  }
  return {
    at,
    turf,
    reset,
    update,
    aged,
    day,
    nodes,
    get here() {
      return at(typeof TRAIN === 'undefined' ? 0 : TRAIN.st.x);
    },
  };
})();
