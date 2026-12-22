'use strict';
/* The land's nature along the scene's line (stage 5): BIOME's samples laid out in the scene's metres. The route's km
   and the scene's metres run at different speeds (js/line.js: at a high time scale the stretch between two cities is
   compressed), so what the land is like is *laid*, a node a kilometre, when something first asks for it — at the km
   the train will be at there (`LINE.kmAt`: by the places laid ahead, then by the speed it runs at now) — and stays: the segments of js/land.js and the stretches of
   js/country.js, whenever they are built, find the same land. When the train is not where its nodes say (made up a
   long gap; the time scale changed) all of it is laid anew.
   `at(x)` → BIOME.mix's object at world x; `here` → at the train; `?biome=savanna&relief=<near>,<far>&month=1` for
   review sheets. */
const CLIME = (() => {
  const D = 1000, // m between two nodes
    STEP = 10, // m: what lies closer together is given the same land
    KEEP = 30000, // m behind the train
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
    const kmh = JOURNEY.speed() || 70 * CFG.timeScale;
    return kmh / (Math.min(TRAIN.VMAX, kmh / 3.6) * 3600);
  }
  function node(i) {
    let n = nodes.get(i);
    if (!n) {
      const r = JOURNEY.route,
        k = pace();
      n = r ? BIOME.mix(BIOME.at(r, LINE.kmAt(i * D, k), k * D), day()) : BIOME.mix(BIOME.plain('mixed'), day());
      n.span = k * D;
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
  function reset() {
    nodes.clear();
    cache.clear();
  }
  /* does the scene still show where the train is? */
  function lost() {
    const r = JOURNEY.route;
    if (!r || forced()) return false;
    const n = nodes.get(Math.round(TRAIN.st.x / D));
    if (!n) return false;
    const p = WORLD.along(r, JOURNEY.st.km),
      span = Math.max(n.span, pace() * D);
    return WORLD.gcKm(p.lat, p.lon, n.lat, n.lon) > Math.max(30, 6 * span);
  }
  /* a new trip: what was laid ahead of the train was the last one's way (or, before the first, the city it stood in):
     from 6 km on (out of sight as far as the mountains are) it is laid anew */
  let of = null;
  function turn() {
    const r = JOURNEY.route;
    if (of === r) return;
    if (of && nodes.size && !forced()) {
      const a = Math.ceil((TRAIN.st.x + 6000) / D);
      for (const i of nodes.keys()) if (i >= a) nodes.delete(i);
      cache.clear();
      LAND.relay((a - 1) * D, Infinity, true);
    }
    of = r;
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
    if (SKY.U.fogFar) {
      SKY.U.fogFar.value = lerp(SKY.U.fogFar.value, far, k);
      SKY.U.fogNear.value = SKY.U.fogFar.value * 0.1;
    }
    checked += dt;
    if (checked < CHECK) return false;
    checked = 0;
    for (const i of nodes.keys()) if (i * D < TRAIN.st.x - KEEP) nodes.delete(i);
    if (!lost()) return false;
    reset();
    return true;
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
    day,
    nodes,
    get here() {
      return at(typeof TRAIN === 'undefined' ? 0 : TRAIN.st.x);
    },
  };
})();
