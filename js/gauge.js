'use strict';
/* Where the gauge changes (stage 6, part 2b). The rails of the world are not of one width (`WORLD.gauge`); a route has
   an event of the kind 'gauge' a little after such a border (js/world.js), and the line a place there:
   - at a guarded or a looked-at border, and after a crossing of the sea: the hall (`gauge-shed` `jacks`, as many
     units as the train's cars are long). The train stands in it, its locomotive runs off ahead; the cars are lifted
     off their bogies, those roll out ahead, the others come in under them from behind; the cars are let down, a
     locomotive of the new gauge backs on (js/train.js: the stages lift, roll, down between the two locomotives);
   - at an open border: the changer (`gauge-shed` `changer`), run through at a walk, every bogie changed as it passes.
   The rails before and after it are of their own width (`at`: js/land.js asks for every 100 m of track), and so are
   the bogies under the train (`STOCK.make` → `rail`).
   A place as js/line.js has them: { gauge: true, border: the event, n: units of the hall, … }; the interface is
   js/border.js's (idOf, halfOf, noseAt, draft, prepare, claim, leave, update). */
const GAUGE = (() => {
  const U = 100, // m: a unit of the hall
    SLOW = 5.5, // m/s: into the hall, through the changer
    LIFT = 1.7, // m: how high the cars are lifted
    HALF = 130; // m: the changer's own ground
  /* the cars that go into the hall, and the locomotives that stand before it (m) */
  const long = eng =>
    TRAIN.ready()
      ? TRAIN.vehicles()
          .filter(v => !!v.eng === eng)
          .reduce((a, v) => a + v.length, 0)
      : eng
        ? 20
        : 240;
  const units = () => Math.max(1, Math.min(9, Math.ceil((long(false) + 6) / U)));
  const idOf = ev => 'g' + ev.from + '-' + ev.to + '@' + Math.round(ev.km * 10),
    halfOf = ev => (ev.jacks ? (units() * U) / 2 + 80 : HALF),
    /* where the nose stands, from the hall's middle: the last coupling just inside its end */
    noseAt = (ev, p) => ((p ? p.n : units()) * U) / 2 - 4 + long(true),
    /* the hall's units stand on the hundreds, so that the overhead line ends where it begins */
    snap = (ev, x) => (ev.jacks ? Math.ceil((x + (units() * U) / 2) / U - 1e-6) * U - (units() * U) / 2 : x);
  function draft(ev, x) {
    const n = ev.jacks ? units() : 1,
      p = {
        id: idOf(ev),
        gauge: true,
        border: ev,
        city: -1,
        x,
        n,
        half: halfOf(ev),
        name: 'gauge-shed',
        variant: ev.jacks ? 'jacks' : 'changer',
        stops: ev.jacks,
        group: new THREE.Group(),
        lay: { rows: [], people: [] },
        units: null,
        chunks: new Map(),
        fars: new Map(),
      };
    // (the building itself; no wires in the hall: the cars are lifted there)
    p.x0 = x - (ev.jacks ? (n * U) / 2 : 13);
    p.x1 = x + (ev.jacks ? (n * U) / 2 : 13);
    if (ev.jacks) p.gap = [p.x0, p.x1];
    return p;
  }
  const prepare = p => INFRA.template(p.name, p.variant);
  function build(p) {
    p.units = Array.from({ length: p.n }, (_, i) => {
      const u = INFRA.make(p.name, { variant: p.variant });
      u.mesh.position.x = (i - (p.n - 1) / 2) * U;
      u.end = (i ? '' : 'w') + (i === p.n - 1 ? 'e' : '');
      // (lit by night, as a post is)
      u.mesh.userData.kitA.y = 1.6;
      p.group.add(u.mesh);
      return u;
    });
    if (typeof SKY.fresh === 'function') SKY.fresh();
  }
  function unbuild(p) {
    for (const u of p.units || []) {
      p.group.remove(u.mesh);
      forget(u.mesh);
    }
    p.units = null;
  }
  function update(p, dt, o) {
    const cx = CAM.view.position.x + ORIGIN.x,
      near = Math.abs(cx - p.x) < 1500 + p.half;
    if (near && !p.units) build(p);
    else if (!near && p.units && Math.abs(cx - p.x) > 1900 + p.half) unbuild(p);
    const sh = o.coming ? TRAIN.shunting : null;
    for (const u of p.units || []) u.tick(dt, { t: T, lift: (sh && sh.lift) || 0, end: u.end });
  }
  /* how high the cars are at `lift` 0 … 1 of the jacks (their arms swing in first: js/place-border.js) */
  const up = lift => LIFT * smoothstep(0.15, 1, lift);

  /* the light of the hall on what stands in it by night (as `kitA.y` of js/kit.js), at world x */
  function lit(x) {
    let k = 0;
    for (const p of LINE.places)
      if (p.gap)
        k = Math.max(k, smoothstep(p.gap[0] - 4, p.gap[0] + 16, x) * (1 - smoothstep(p.gap[1] - 16, p.gap[1] + 4, x)));
    return k * 1.5;
  }

  const places = () => LINE.places.filter(p => p.gauge);
  /* the width of the rails at world x (mm): by the places laid where it changes, else by the journey */
  function at(x) {
    let last = null,
      next = null;
    for (const p of LINE.places) {
      if (!p.gauge) continue;
      if (p.x <= x) last = !last || p.x > last.x ? p : last;
      else next = !next || p.x < next.x ? p : next;
    }
    if (last) return last.border.g[1];
    if (next) return next.border.g[0];
    return JOURNEY.route ? WORLD.gaugeAt(JOURNEY.route, JOURNEY.st.km) : 1520;
  }
  /* the changer the train is to run through or is running through, or null */
  const changer = () => places().find(p => !p.stops && TRAIN.st.x - TRAIN.length() < p.x) || null;
  /* how fast the train may run here (m/s): slowly up to its stand in the hall, slowly till all of it is through the
     changer; `brake` m/s² on the way there */
  function limit(brake) {
    let v = Infinity;
    const nose = TRAIN.st.x;
    for (const p of places()) {
      if (p.stops ? nose > p.x1 : nose - TRAIN.length() > p.x1) continue;
      v = Math.min(v, Math.sqrt(SLOW * SLOW + 2 * brake * Math.max(0, p.x0 - 12 - nose)));
    }
    return v;
  }
  /* what the frame is centred on while the train is at the hall (world x): the end of it where the locomotives are
     changed; while the cars are lifted, the cars */
  function frameX(p) {
    const s = TRAIN.shunting;
    return p.x1 + (s && /off|on|couple/.test(s.stage) ? 8 : -26);
  }
  /* the change going on, or null: the event */
  function now() {
    if (JOURNEY.gauge) return JOURNEY.gauge;
    const p = changer();
    return p && TRAIN.st.x > p.x0 ? p.border : null;
  }
  return {
    idOf,
    halfOf,
    noseAt,
    snap,
    draft,
    prepare,
    claim() {},
    leave: unbuild,
    update,
    up,
    lit,
    at,
    changer,
    limit,
    frameX,
    now,
    units,
  };
})();
